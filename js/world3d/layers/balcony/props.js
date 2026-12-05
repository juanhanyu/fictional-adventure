/**
 * js/world3d/layers/balcony/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 英雄级细致物品景与原著微交互层（Props Layer · R5 / R6 / R7 / R8）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceProps(THREE, ctx, built)
 *   - 新增 PointLight 严格 <= 2（仅两盏立式冰蓝星灯柱在非软渲染模式下启用；isSoftware 下为 0）
 *   - 每件落地家具与花钵均配置 H.createContactShadowDecal 接触阴影，彻底去悬浮
 *   - 新增 2 处原著感 [E] 微交互严格避开 balcony.js 既有 4 处交互与 2 处出口半径（数学零重叠）
 *   - 全部资源经 H.createTracker() 托管并于 dispose() 彻底释放
 */

const STAR_CHART_LINES = [
  '拂去羊皮纸角上的夜露，用冰晶镇纸压稳卷轴：纸面以银蓝细墨绘着北境冬夜的星轨，一旁还留着父亲当年教我辨认天霜星座时画下的小批注。',
  '指尖轻拨矮案上的黄铜寻星仪，三重刻度环在月色下缓缓转开细碎金芒——对照望远镜里的星海，今夜的北风比往年还要柔和些。',
  '卷轴边缘夹着一页被姐妹们画满小星星的观星手记，页尾潦草地记着“看完流星就去喝热白花茶”——果然，比起复杂的宫廷星占，还是这样最让人安心。',
];

const TERRACE_TEA_LINES = [
  '在雪瓷圆案旁落座，夜风里带着微凉的冰月季香气。端起温润的蓝金雪瓷茶杯轻抿一口白花红茶，清甜的余韵正好化开深夜的微寒。',
  '三层点心架上摆着厨房新烤的冰蓝莓与香草马卡龙，配着尚冒柔雾的红茶，抬头便是满天银河——能这样安安静静地发呆，真是不虚此生呀。',
  '翻开桌角那本夹着铜书签的夜话手记，烛火在防风玻璃杯里微微跳动。远处利维莫尔镇灯火如星，露台这一隅却静得只剩茶香与风声。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化北境星图羊皮纸卷轴高清贴图（深蓝星穹双球投影 + 金色黄道刻度 + 霜星连线） */
function createNorthernStarScrollTexture(THREE, tracker) {
  const w = 384;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  // 温润古羊皮纸基底
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#f4ecd8');
  bg.addColorStop(0.5, '#eadbc0');
  bg.addColorStop(1.0, '#dcc7a0');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 皇家蓝与香槟金双层装帧边框
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 4;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#b48735';
  g.lineWidth = 1.6;
  g.strokeRect(17, 17, w - 34, h - 34);

  // 左右两座深邃午夜蓝星象天球盘
  const drawHemisphere = (cx, cy, r) => {
    const sg = g.createRadialGradient(cx, cy, 4, cx, cy, r);
    sg.addColorStop(0.0, '#1d3d8f');
    sg.addColorStop(0.62, '#13285e');
    sg.addColorStop(1.0, '#0c193d');
    g.fillStyle = sg;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // 金色赤道/黄道网格环
    g.strokeStyle = 'rgba(232, 199, 118, 0.72)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.0;
    g.beginPath();
    g.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    g.stroke();

    // 经纬星轨线
    g.strokeStyle = 'rgba(147, 197, 253, 0.32)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      g.beginPath();
      g.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
    }
  };

  drawHemisphere(116, 128, 72);
  drawHemisphere(272, 128, 62);

  // 星座连线与银白/淡金星点
  const constellations = [
    [[78, 106], [104, 92], [134, 108], [148, 138], [118, 156], [88, 144]],
    [[242, 104], [268, 96], [296, 118], [284, 150], [254, 142]],
  ];
  for (let c = 0; c < constellations.length; c++) {
    const pts = constellations[c];
    g.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();

    for (let i = 0; i < pts.length; i++) {
      g.fillStyle = i % 2 === 0 ? '#fef3c7' : '#e0f2fe';
      g.beginPath();
      g.arc(pts[i][0], pts[i][1], i === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 雪瓷青花釉面花钵贴图（纯白雪瓷 + 皇家蓝冰莲纹 + 银金边线） */
function createSnowPorcelainUrnTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0.0, '#f8fbff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#dbe8f7');
  g.fillStyle = bg;
  g.fillRect(0, 0, sz, sz);

  g.fillStyle = '#1658eb';
  g.fillRect(0, 14, sz, 9);
  g.fillRect(0, 224, sz, 9);
  g.fillStyle = '#e5c16b';
  g.fillRect(0, 24, sz, 3);
  g.fillRect(0, 219, sz, 3);

  g.strokeStyle = 'rgba(22, 88, 235, 0.65)';
  g.lineWidth = 2.0;
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 128;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.stroke();
    }
    g.fillStyle = '#bfdbfe';
    g.beginPath();
    g.arc(cx, cy, 6, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 细致物品景与原著微交互主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_props_layer';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark').map : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const mats = {
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.10,
    })),
    porcelainUrn: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createSnowPorcelainUrnTexture(THREE, tracker),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      map: darkWoodMap,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382115,
      roughness: 0.40,
      metalness: 0.10,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202a3d,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.38,
      metalness: 0.84,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9ad56,
      roughness: 0.22,
      metalness: 0.92,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c678,
      roughness: 0.25,
      metalness: 0.88,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b459c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcbeeff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.55,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createNorthernStarScrollTexture(THREE, tracker),
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.18,
      roughness: 0.48,
    })),
    frostHydrangea: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ecaff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.28,
      roughness: 0.46,
    })),
    votiveGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0xffcf78),
      emissiveIntensity: 0.95,
      roughness: 0.14,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1.0,
    })),
    flameMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe49a,
    })),
  };

  // =========================================================================
  // R5-① 英雄级核心道具组：露台双人雪瓷茶案精雕组（位于 2.35, 0, 2.05）
  //      车削大理石圆桌 + 两把锻铁软垫靠背椅 + 蓝金雪瓷茶具组 + 桌角翻开手记 + 烛杯
  // =========================================================================
  const heroTeaSuite = new THREE.Group();
  heroTeaSuite.name = 'balcony_hero_porcelain_tea_suite';
  heroTeaSuite.position.set(2.35, 0, 2.05);
  group.add(heroTeaSuite);

  // 车削雪瓷大理石圆桌台座（LatheGeometry 柱身 + 斜边圆桌面 + 香槟金嵌边）
  const teaPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.18, 0.11),
    new THREE.Vector2(0.10, 0.18),
    new THREE.Vector2(0.072, 0.42),
    new THREE.Vector2(0.115, 0.48),
    new THREE.Vector2(0.068, 0.55),
    new THREE.Vector2(0.088, 0.68),
    new THREE.Vector2(0.22, 0.74),
    new THREE.Vector2(0.56, 0.745),
    new THREE.Vector2(0.58, 0.768),
    new THREE.Vector2(0.56, 0.785),
    new THREE.Vector2(0.002, 0.785),
  ], 28));
  const teaTableMesh = new THREE.Mesh(teaPedestalGeo, mats.snowMarble);
  teaTableMesh.castShadow = true;
  teaTableMesh.receiveShadow = true;
  heroTeaSuite.add(teaTableMesh);

  const teaTableGoldRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.576, 0.014, 8, 36)),
    mats.gold
  );
  teaTableGoldRim.rotation.x = Math.PI * 0.5;
  teaTableGoldRim.position.y = 0.772;
  const teaFootRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.27, 0.012, 8, 24)),
    mats.gold
  );
  teaFootRing.rotation.x = Math.PI * 0.5;
  teaFootRing.position.y = 0.032;
  heroTeaSuite.add(teaTableGoldRim, teaFootRing);

  heroTeaSuite.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.44,
    y: 0.008,
  }));

  // 两把锻铁丝绒软垫靠背椅（轻度斜向星夜远景）
  const chairBackArchGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 20));
  const chairInnerScrollGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.012, 6, 16));
  const chairLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.46, 8));
  function buildBalconyTeaChair(ox, oz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(ox, 0, oz);
    ch.rotation.y = rotY;
    const frame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 18)), mats.wroughtIron);
    frame.position.y = 0.46;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.235, 0.245, 0.065, 18)), mats.velvetBlue);
    cushion.position.y = 0.50;
    const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.008, 6, 20)), mats.gold);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.50;
    const back = new THREE.Mesh(chairBackArchGeo, mats.wroughtIron);
    back.position.set(0, 0.78, -0.24);
    back.scale.set(0.95, 1.24, 1.0);
    const scroll = new THREE.Mesh(chairInnerScrollGeo, mats.gold);
    scroll.position.set(0, 0.80, -0.24);
    ch.add(frame, cushion, trim, back, scroll);

    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(chairLegGeo, mats.wroughtIron);
      leg.position.set(lx, 0.23, lz);
      ch.add(leg);
    });
    ch.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.76, opacity: 0.38, y: 0.008 }));
    heroTeaSuite.add(ch);
  }
  buildBalconyTeaChair(-0.79, 0.07, 1.18);
  buildBalconyTeaChair(0.79, 0.07, -1.18);

  // 桌面雪瓷蓝金下午茶具组（H.createTeaServiceSet）+ 翻开夜话手记（H.createDetailedBookstack）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.74,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe6c678,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.08, 0.788, -0.02);
  heroTeaSuite.add(teaService);

  const teaDiary = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.48,
    seed: 19,
    withShadow: true,
  });
  teaDiary.position.set(0.32, 0.788, 0.16);
  teaDiary.rotation.y = -0.45;
  heroTeaSuite.add(teaDiary);

  // 桌面玻璃防风烛杯与互动暖金茶光柔晕
  const votive = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.036, 0.095, 12)), mats.votiveGlass);
  votive.position.set(0.06, 0.835, -0.34);
  const votiveFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.042, 6)), mats.flameMat);
  votiveFlame.position.set(0.06, 0.855, -0.34);
  heroTeaSuite.add(votive, votiveFlame);

  const teaPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaPulseHalo = new THREE.Sprite(teaPulseMat);
  teaPulseHalo.position.set(0.04, 1.02, -0.06);
  teaPulseHalo.scale.set(1.15, 1.05, 1);
  heroTeaSuite.add(teaPulseHalo);

  updaters.push((dt, elapsed) => {
    teaService.update(elapsed);
    teaDiary.update(elapsed);
    votiveFlame.scale.y = 0.88 + 0.18 * Math.sin(elapsed * 9.2);
  });

  // =========================================================================
  // R5-② 英雄级核心道具组：观星角星图矮案、黄铜寻星仪与北境星图卷轴（位于 -2.55, 0, 2.05）
  // =========================================================================
  const starDeskGroup = new THREE.Group();
  starDeskGroup.name = 'balcony_hero_starchart_desk';
  starDeskGroup.position.set(-2.55, 0, 2.05);
  starDeskGroup.rotation.y = 0.14;
  group.add(starDeskGroup);

  // 双弧形倒角胡桃木与雪瓷嵌面观星矮案
  const deskW = 1.44;
  const deskD = 0.68;
  const deskH = 0.78;
  function makeSalonTopGeo(wHalf, dVal, thick, bevel) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.06, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  const deskTop = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5, deskD, 0.042, 0.014), mats.walnut);
  deskTop.position.y = deskH - 0.014;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.05, deskD - 0.05, 0.010, 0.004), mats.snowMarble);
  deskInlay.position.y = deskH - 0.002;
  const deskShelf = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.16, deskD - 0.16, 0.022, 0.005), mats.walnutDark);
  deskShelf.position.y = 0.21;
  starDeskGroup.add(deskTop, deskInlay, deskShelf);

  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.036, 0.05),
    new THREE.Vector2(0.024, 0.12),
    new THREE.Vector2(0.034, 0.36),
    new THREE.Vector2(0.044, 0.62),
    new THREE.Vector2(0.038, 0.72),
  ], 10));
  const ferruleGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 14));
  ferruleGeo.rotateX(Math.PI * 0.5);
  [[-0.44, -0.21], [0.44, -0.21], [-0.44, 0.21], [0.44, 0.21]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const f1 = new THREE.Mesh(ferruleGeo, mats.brass);
    f1.position.set(lx, 0.06, lz);
    const f2 = new THREE.Mesh(ferruleGeo, mats.brass);
    f2.position.set(lx, 0.62, lz);
    starDeskGroup.add(leg, f1, f2);
  });

  starDeskGroup.add(H.createContactShadowDecal(tracker, {
    w: deskW + 0.32,
    d: deskD + 0.32,
    opacity: 0.45,
    y: 0.008,
  }));

  // 展开的北境星图羊皮纸卷轴 + 两端黄铜卷轴木柄 + 冰晶镇纸
  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.64, 0.42, 16, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const sPos = scrollGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const edgeCurl = Math.pow(Math.abs(sx) / 0.32, 3.0) * 0.022;
    sPos.setY(i, 0.006 + edgeCurl);
  }
  sPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  const scrollMesh = new THREE.Mesh(scrollGeo, mats.scrollPaper);
  scrollMesh.position.set(-0.08, deskH + 0.003, 0.02);
  scrollMesh.rotation.y = 0.08;
  starDeskGroup.add(scrollMesh);

  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 12));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  [-0.33, 0.33].forEach((rx) => {
    const roller = new THREE.Mesh(rollerGeo, mats.walnutDark);
    roller.position.set(-0.08 + rx, deskH + 0.026, 0.02);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(-0.08 + rx, deskH + 0.026, -0.22);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(-0.08 + rx, deskH + 0.026, 0.26);
    starDeskGroup.add(roller, k1, k2);
  });

  // 压在卷轴一角的冰晶镇纸（Translucent Frost Crystal Paperweight）
  const crystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), mats.iceCrystal);
  crystalWeight.scale.set(1.0, 1.38, 1.0);
  crystalWeight.position.set(0.18, deskH + 0.072, 0.16);
  starDeskGroup.add(crystalWeight);

  // 精雕黄铜浑天寻星仪（LatheGeometry 底座 + 双层互旋黄道/子午刻度环 + 星针）
  const astrolabe = new THREE.Group();
  astrolabe.position.set(0.46, deskH + 0.002, -0.06);
  const astroBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.095, 0.024),
    new THREE.Vector2(0.042, 0.055),
    new THREE.Vector2(0.028, 0.135),
    new THREE.Vector2(0.048, 0.155),
    new THREE.Vector2(0.002, 0.165),
  ], 16));
  astrolabe.add(new THREE.Mesh(astroBaseGeo, mats.brass));
  astrolabe.add(H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.34, y: 0.004 }));

  const astroOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.011, 8, 28)), mats.brass);
  astroOuterRing.position.y = 0.32;
  const astroPivot = new THREE.Group();
  astroPivot.position.y = 0.32;
  const astroMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.009, 8, 24)), mats.gold);
  astroMidRing.rotation.y = Math.PI * 0.35;
  const astroEcliptic = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.008, 8, 24)), mats.brass);
  astroEcliptic.rotation.x = 0.42;
  const astroAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 8)), mats.gold);
  astroAxis.rotation.z = 0.36;
  const astroCoreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.iceCrystal);
  astroPivot.add(astroMidRing, astroEcliptic, astroAxis, astroCoreStar);
  astrolabe.add(astroOuterRing, astroPivot);
  starDeskGroup.add(astrolabe);

  // 便携黄铜单筒观星小镜（平置案左，呼应主望远镜）
  const spyglass = new THREE.Group();
  spyglass.position.set(-0.48, deskH + 0.036, 0.14);
  spyglass.rotation.y = 0.62;
  const spTube1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.24, 14)), mats.brass);
  spTube1.rotation.z = Math.PI * 0.5;
  const spTube2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.018, 0.18, 12)), mats.gold);
  spTube2.rotation.z = Math.PI * 0.5;
  spTube2.position.x = 0.18;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.027, 0.005, 6, 14)), mats.gold);
  spBand.rotation.y = Math.PI * 0.5;
  spBand.position.x = 0.08;
  spyglass.add(spTube1, spTube2, spBand);
  starDeskGroup.add(spyglass);

  // 案头观星手札书叠（H.createDetailedBookstack）
  const astroBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.46,
    seed: 31,
    withShadow: true,
  });
  astroBooks.position.set(-0.48, deskH + 0.002, -0.14);
  astroBooks.rotation.y = 0.28;
  starDeskGroup.add(astroBooks);

  // 互动银蓝星芒柔光晕
  const scrollPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollPulseHalo = new THREE.Sprite(scrollPulseMat);
  scrollPulseHalo.position.set(0.04, deskH + 0.36, 0.02);
  scrollPulseHalo.scale.set(1.45, 1.15, 1);
  starDeskGroup.add(scrollPulseHalo);

  // =========================================================================
  // R5-③ 精工露台立式冰蓝星灯柱（H.createCarvedLanternPost）与描金观星挂画
  //      全三层合计新增 PointLight <= 2（仅两盏主冰蓝星灯柱启用；isSoftware 下为 0）
  // =========================================================================
  const lanternPosts = [];
  const lanternConfigs = [
    { x: -4.25, z: 2.22, h: 2.58, style: 'curved',   rotY: 0.0,     color: 0x93c5fd, withLight: !isSoftware },
    { x: 4.25,  z: 2.22, h: 2.58, style: 'curved',   rotY: Math.PI, color: 0x93c5fd, withLight: !isSoftware },
    { x: -10.8, z: -2.25, h: 1.94, style: 'standing', rotY: 0.0,     color: 0xbae6fd, withLight: false },
    { x: 10.8,  z: -2.25, h: 1.94, style: 'standing', rotY: 0.0,     color: 0xbae6fd, withLight: false },
  ];
  for (let i = 0; i < lanternConfigs.length; i++) {
    const lc = lanternConfigs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: lc.h,
      style: lc.style,
      color: lc.color,
      ironColor: 0x202a3d,
      goldTrim: true,
      withLight: lc.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(lc.x, 0, lc.z);
    post.rotation.y = lc.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // 露台左右出口内侧墙面描金星夜挂画 + 西拱旁观星画架（H.createOrnateFramePainting, subject: 'starry'）
  const starryPaintings = [];
  const wallPaintingSpecs = [
    { x: -15.08, y: 2.88, z: 2.24, ry: Math.PI * 0.5,  w: 1.02, h: 1.24, seed: 11 },
    { x: 15.08,  y: 2.88, z: 2.24, ry: -Math.PI * 0.5, w: 1.02, h: 1.24, seed: 23 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const painting = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.095,
      subject: 'starry',
      seed: wp.seed,
      frameColor: 0xe2be6c,
      withLightBar: true,
      withPointLight: false,
    });
    painting.position.set(wp.x, wp.y, wp.z);
    painting.rotation.y = wp.ry;
    group.add(painting);
    starryPaintings.push(painting);
  }

  // 西翼星藤拱旁便携观星油画木架（-6.25, 0, -2.18，面向中央视野，不挡望远镜与走道）
  const starEasel = new THREE.Group();
  starEasel.position.set(-6.25, 0, -2.18);
  starEasel.rotation.y = 0.34;
  starEasel.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 1.05, opacity: 0.42, y: 0.008 }));
  [-0.28, 0.28].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 1.96, 0.052)), mats.walnut);
    leg.position.set(lx * 0.85, 0.98, 0);
    leg.rotation.z = lx > 0 ? 0.12 : -0.12;
    starEasel.add(leg);
  });
  const eBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.88, 0.048)), mats.walnutDark);
  eBack.position.set(0, 0.92, -0.28);
  eBack.rotation.x = 0.26;
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.055, 0.14)), mats.walnut);
  eLedge.position.set(0, 0.84, 0.06);
  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 0.94,
    height: 1.12,
    frameWidth: 0.088,
    subject: 'starry',
    seed: 37,
    frameColor: 0xe6c678,
    withLightBar: true,
    withPointLight: false,
  });
  easelPainting.position.set(0, 1.44, 0.04);
  easelPainting.rotation.x = -0.10;
  starEasel.add(eBack, eLedge, easelPainting);
  group.add(starEasel);
  starryPaintings.push(easelPainting);

  // =========================================================================
  // R6. 次级微细节与星夜浪漫氛围
  //     雪瓷高脚花钵白月季与霜蓝绣球 + 栏杆星辰银边垂旗 + 冰白/浅蓝月季落瓣与微霜晶
  // =========================================================================
  const urnPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.095, 0.34),
    new THREE.Vector2(0.16, 0.42),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.35, 0.76),
    new THREE.Vector2(0.28, 0.77),
    new THREE.Vector2(0.24, 0.64),
  ], 20));
  const urnGoldLipGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.014, 8, 22));
  urnGoldLipGeo.rotateX(Math.PI * 0.5);
  const bloomSphereGeo = tracker.geo(new THREE.SphereGeometry(0.056, 8, 6));

  const floralClusters = [];
  const urnPlacements = [
    { x: -1.92, z: -2.52, sc: 0.94, seed: 101 },
    { x: 1.92,  z: -2.52, sc: 0.94, seed: 113 },
    { x: -6.05, z: 2.24,  sc: 0.98, seed: 127 },
    { x: 6.05,  z: 2.24,  sc: 0.98, seed: 139 },
    { x: -11.2, z: -2.42, sc: 0.92, seed: 151 },
    { x: 11.2,  z: -2.42, sc: 0.92, seed: 163 },
  ];
  for (let i = 0; i < urnPlacements.length; i++) {
    const up = urnPlacements[i];
    const ug = new THREE.Group();
    ug.position.set(up.x, 0, up.z);
    ug.scale.setScalar(up.sc);

    const bowl = new THREE.Mesh(urnPedestalGeo, mats.porcelainUrn);
    bowl.castShadow = true;
    const lip = new THREE.Mesh(urnGoldLipGeo, mats.gold);
    lip.position.y = 0.755;
    ug.add(bowl, lip);
    ug.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.42, y: 0.008 }));

    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.72,
      height: 0.52,
      depth: 0.72,
      layers: isSoftware ? 4 : 6,
      color: 0xeef6ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: up.seed,
    });
    bouquet.position.set(0, 0.72, 0);
    ug.add(bouquet);
    floralClusters.push(bouquet);

    // 盛放的白月季与霜蓝绣球花团（纯冰白与霜蓝，零刺眼荧光粉）
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2 + i * 0.5;
      const rad = b === 0 ? 0.02 : 0.16 + (b % 2) * 0.07;
      const bl = new THREE.Mesh(bloomSphereGeo, b % 2 === 0 ? mats.whiteRose : mats.frostHydrangea);
      bl.position.set(Math.cos(a) * rad, 0.86 + (b === 0 ? 0.11 : (b % 3) * 0.04), Math.sin(a) * rad);
      bl.scale.set(1.15, 0.82, 1.15);
      ug.add(bl);
    }

    group.add(ug);
  }

  // 栏杆与拱柱星辰纹银边垂旗（H.createDrapedFabricBanner · 皇家蓝 × 银霜冰莲）
  const banners = [];
  const bannerSpecs = [
    { x: -10.55, y: 2.52, z: -2.74, w: 0.60, h: 1.78, sw: true,  phase: 0.4 },
    { x: 10.55,  y: 2.52, z: -2.74, w: 0.60, h: 1.78, sw: true,  phase: 1.8 },
    { x: -6.0,   y: 0.58, z: -2.84, w: 0.78, h: 0.86, sw: false, phase: 3.1 },
    { x: 6.0,    y: 0.58, z: -2.84, w: 0.78, h: 0.86, sw: false, phase: 4.5 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: bs.sw ? 'banner' : 'tapestry',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1645a8',
      accentColor: '#dceeff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.055,
      swallowtail: bs.sw,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(bs.x, bs.y, bs.z);
    group.add(ban);
    banners.push({ handle: ban, phase: bs.phase });
  }

  // 微风吹落大理石砖缝的蓝白月季花瓣（H.createGroundScatterCluster，色彩纯化为冰白与浅霜蓝）
  const petalClusters = [];
  const coolPetalPalette = [0xf8fbff, 0xe0f2fe, 0xbfdbfe, 0xdbeafe, 0xf1f5f9];
  const coolTmp = new THREE.Color();
  const petalZones = [
    { x: 2.35,  z: 1.48, w: 2.2, d: 1.2, count: 14, seed: 41 },
    { x: -2.55, z: 1.42, w: 2.2, d: 1.2, count: 14, seed: 53 },
    { x: 0.0,   z: -2.32, w: 3.8, d: 0.9, count: 16, seed: 67 },
    { x: 7.4,   z: -2.18, w: 2.8, d: 1.0, count: 12, seed: 79 },
  ];
  for (let i = 0; i < petalZones.length; i++) {
    const pz = petalZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.74,
      color: 0xf4f9ff,
      y: 0.014,
      seed: pz.seed,
    });
    // 覆写花瓣实例色为纯雪瓷冰白与霜蓝（彻底杜绝任何暖粉色）
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < pz.count; k++) {
        coolTmp.setHex(coolPetalPalette[(k + i * 2) % coolPetalPalette.length]);
        pc.mesh.setColorAt(k, coolTmp);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // 砖缝细碎微霜晶粒（单批次 InstancedMesh，24 粒微光冰晶点缀地坪边缘）
  {
    const frostGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    const frostInst = new THREE.InstancedMesh(frostGeo, mats.iceCrystal, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const fx = -11.5 + (i / 23) * 23.0 + Math.sin(i * 2.7) * 0.45;
      const fz = (i % 2 === 0 ? -2.42 : 2.38) + Math.cos(i * 3.1) * 0.25;
      dummy.position.set(fx, 0.016, fz);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.3);
      dummy.scale.set(1.1, 0.48, 1.1);
      dummy.updateMatrix();
      frostInst.setMatrixAt(i, dummy.matrix);
    }
    frostInst.instanceMatrix.needsUpdate = true;
    group.add(frostInst);
  }

  // =========================================================================
  // R7. 体积银月冷蓝光尘束（H.createSunbeamDustMotes · 三拱门与案台区域）
  // =========================================================================
  const dustSpecs = [
    { x: 0.0,  y: 2.6, z: -0.35, w: 5.2, h: 4.8, d: 4.2, count: isSoftware ? 32 : 68, seed: 211 },
    { x: -7.8, y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 24 : 48, seed: 307 },
    { x: 7.8,  y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 24 : 48, seed: 401 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ds.count,
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 20,
      opacity: 0.68,
      speed: 0.26,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // R8. 新增 2 处原著感 [E] 微交互（与 balcony.js 既有 4 交互 & 双出口半径严格零重叠）
  //     ① star_chart_scroll (-1.45, 2.15, r=1.30)：展开观星案上的北境星图卷轴
  //     ② terrace_porcelain_tea (1.55, 2.05, r=1.35)：坐下享用露台白花红茶与马卡龙
  // =========================================================================
  const state = {
    chartIdx: 0,
    chartPulse: 0,
    teaIdx: 0,
    teaPulse: 0,
  };

  const interactDefs = [
    {
      id: 'star_chart_scroll',
      label: '北境星图卷轴与黄铜寻星仪',
      prompt: '按 [E] 展开观星案上的北境星图卷轴',
      x: -1.45,
      z: 2.15,
      radius: 1.30,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = STAR_CHART_LINES[state.chartIdx % STAR_CHART_LINES.length];
        state.chartIdx++;
        state.chartPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.55, y: 1.35, z: 2.05 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'terrace_porcelain_tea',
      label: '露台雪瓷茶案 · 白花红茶与马卡龙',
      prompt: '按 [E] 坐下享用露台白花红茶与马卡龙',
      x: 1.55,
      z: 2.05,
      radius: 1.35,
      markerColor: 0xe6c678,
      onInteract(api) {
        const msg = TERRACE_TEA_LINES[state.teaIdx % TERRACE_TEA_LINES.length];
        state.teaIdx++;
        state.teaPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffdf9a, intensity: 4.2, x: 2.35, y: 1.25, z: 2.05 });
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
      radius: 0.54,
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
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const fallbackEnv = { sunFactor: 0, duskFactor: 0, nightFactor: 1, fogDensity: 0, windStrength: 0.25 };
  let astroSpin = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || fallbackEnv;

    // 1. 冰蓝星灯柱与描金观星画灯呼吸
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.65, e);
    }
    for (let i = 0; i < starryPaintings.length; i++) {
      starryPaintings[i].update(elapsed + i * 0.5, e);
    }

    // 2. 花钵花丛、栏杆垂旗、花瓣微动与银月光尘
    for (let i = 0; i < floralClusters.length; i++) {
      floralClusters[i].update(elapsed + i * 0.6, e);
    }
    for (let i = 0; i < banners.length; i++) {
      banners[i].handle.update(elapsed + banners[i].phase, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }

    // 3. 黄铜寻星仪缓速星轨进动（互动展开星图时轻快旋转并泛起银蓝星辉）
    astroSpin += safeDt * (0.28 + state.chartPulse * 2.6);
    astroPivot.rotation.y = astroSpin;
    astroEcliptic.rotation.z = Math.sin(elapsed * 0.55) * 0.22;
    crystalWeight.rotation.y = elapsed * 0.4;

    if (state.chartPulse > 0.001) {
      state.chartPulse = Math.max(0, state.chartPulse - safeDt * 0.58);
      const pulse = Math.sin(state.chartPulse * Math.PI);
      scrollPulseMat.opacity = pulse * 0.54;
      const sc = 1.25 + (1.0 - state.chartPulse) * 0.45;
      scrollPulseHalo.scale.set(sc, sc * 0.82, 1);
      mats.iceCrystal.emissiveIntensity = 0.55 + pulse * 1.15;
    } else {
      if (scrollPulseMat.opacity > 0) scrollPulseMat.opacity = 0;
      mats.iceCrystal.emissiveIntensity = 0.42 + (e.nightFactor ?? 1) * 0.25 + Math.sin(elapsed * 1.8) * 0.06;
    }

    // 4. 茶案暖金微光脉动
    if (state.teaPulse > 0.001) {
      state.teaPulse = Math.max(0, state.teaPulse - safeDt * 0.62);
      const pulse = Math.sin(state.teaPulse * Math.PI);
      teaPulseMat.opacity = 0.22 + pulse * 0.46;
      const sc = 1.15 + pulse * 0.45;
      teaPulseHalo.scale.set(sc, sc * 0.9, 1);
      mats.votiveGlass.emissiveIntensity = 0.95 + pulse * 1.1;
    } else {
      const nightGlow = 0.14 + (e.nightFactor ?? 1) * 0.12 + (e.duskFactor ?? 0) * 0.08;
      teaPulseMat.opacity = nightGlow * (0.9 + 0.1 * Math.sin(elapsed * 4.5));
      teaPulseHalo.scale.set(1.12, 1.02, 1);
      mats.votiveGlass.emissiveIntensity = 0.72 + (e.nightFactor ?? 1) * 0.42;
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    starryPaintings.length = 0;
    floralClusters.length = 0;
    banners.length = 0;
    petalClusters.length = 0;
    dustMotes.length = 0;
    interactMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
