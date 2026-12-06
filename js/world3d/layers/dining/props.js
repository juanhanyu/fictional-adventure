/**
 * js/world3d/layers/dining/props.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」英雄级贵族器物、次级微细节与原著感微交互层（R5 / R6 / R7 / R8）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心内容：
 * 1. R5 英雄级定制贵族宴会器物组（严密对齐长餐桌 y=0.882/0.892 与对称前/后边台空位，零穿模）：
 *    - 冰雕水晶酒桶与醒酒器水晶高脚杯阵列（多面冰块、斜插北境冰酿、天鹅颈醒酒器与 4 支水晶高脚杯）；
 *    - 三座胡桃木雕花传菜侍酒边台（两座前景边台对称外移至 x=±5.60 让出中央红毯礼仪通道，下层配哑光象牙褶叠桌布与蓝丝带结），
 *      配可交互掀盖式镜面银质覆菜钟罩（Cloche）与切片酱汁鹿肉排、烤无花果与迷迭香枝主菜热盘；
 *    - 餐后雪瓷皇家蓝银边茶具组（H.createTeaServiceSet）、晚宴菜单礼仪册与公爵酒窖年份录（H.createDetailedBookstack）、
 *      7 幅庄园丰饶静物/领地风物巴洛克描金油画（H.createOrnateFramePainting，严选古典油画素材）、
 *      4 座大厅四角雪瓷大理石鎏金宫廷立式高烛台（Palace Floor Torchieres，全局新增 PointLight 严控为 1，isSoftware 时为 0）；
 * 2. R6 次级微细节：长形青花雪瓷层瓣白玫瑰弧叶花艺盆、平折丝绸餐巾金环与鎏金菜单牌，每件摆件均配 H.createContactShadowDecal；
 * 3. R7 动态呼吸：宫廷立式高烛台与桌面银烛火柔颤、银罩热菜与红茶雾气轻升、水晶酒器微光流转、光尘流动（零每帧 GC）；
 * 4. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（地标抬至 y=0.032 且闲置隐藏悬浮菱晶）。
 */

const CLOCHE_MENU_NOTES = [
  '掀开覆菜银罩，迷迭香与奶油白菌的香气立刻漫了出来。盘边压着今晚的家宴菜单：慢炖北境鹿肉、烤蜂蜜无花果，还有特意少糖的冰露白桃布丁。',
  '银罩内侧还留着厨房刚端上来时的细密水汽。管家大概记着我最近偏爱清淡些的汤品，把黑松露奶油浓汤换成了一盅清甜的百合鸡汤。',
  '菜单末行用细钢笔添了一句附注——“希尔维亚小姐今日课业辛苦，餐后红茶已换作安神的洋甘菊蜜茶。”光是看到这行字，就觉得晚饭会格外合胃口。',
];

const CELLAR_LEDGER_NOTES = [
  '翻开侍酒边台上的皮面年份录：最前几页工整记着南境赤霞珠与北境冰酿的窖藏编号，冰桶里正镇着一瓶十六年前秋收的霜葡萄白酿。',
  '夹在铜书签旁的那一页写着去年接待远客时的开瓶记录，父亲还在页角顺手勾了一行小字：“酸度偏高，下次家宴改配甜雪莉酒。”',
  '年份录最后几页反而记满了无酒精的果露与花茶配方——接骨木花汽水、白桃冰露、桂花蜂蜜酿，倒像是专程为了爱喝甜饮的姐妹们留的。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_props';

  const updaters = [];
  // 用于 dispose() 时 100% 无损恢复 dining.js 原始粗糙占位几何体与可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // 与 dining.js 长宴红木餐桌完全对齐的桌面基准常量
  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const TABLE_CZ = -1.42;
  const TABLE_H = 0.86;
  const CLOTH_Y = TABLE_H + 0.022;  // 0.882m（丝缎桌布顶面）
  const RUNNER_Y = TABLE_H + 0.032; // 0.892m（中轴酒红桌旗顶面）

  // =========================================================================
  // 共享精雕材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.55, '#edf4fc');
    bg.addColorStop(1.0, '#dae8f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 8, 256, 6);
    g.fillRect(0, 112, 256, 7);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 15, 256, 3);
    g.fillRect(0, 108, 256, 3);

    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const cx = 22 + i * 42;
      const cy = 62;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.72)' : 'rgba(96,165,250,0.56)';
        g.beginPath();
        g.ellipse(0, -11, 3.2, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.beginPath();
      g.arc(cx, cy, 3.5, 0, Math.PI * 2);
      g.fillStyle = '#fafdff';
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

  function makeMenuCardTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const g = c.getContext('2d');

    g.fillStyle = '#faf3e2';
    g.fillRect(0, 0, 192, 256);
    g.strokeStyle = '#d4aa52';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 176, 240);
    g.strokeStyle = '#1658eb';
    g.lineWidth = 1.6;
    g.strokeRect(16, 16, 160, 224);

    g.fillStyle = '#7f1d28';
    g.font = 'bold 20px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('MENU DU SOIR', 96, 52);

    g.fillStyle = '#d4aa52';
    g.fillRect(46, 66, 100, 2);

    g.fillStyle = '#473628';
    for (let r = 0; r < 6; r++) {
      const y = 92 + r * 22;
      const w = r % 2 === 0 ? 112 : 84;
      g.fillRect(96 - w * 0.5, y, w, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52291c,
      map: darkWoodTex || null,
      roughness: 0.4,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x381911,
      roughness: 0.42,
      metalness: 0.09,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf6f9fe,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.22,
      metalness: 0.9,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcf9e48,
      roughness: 0.3,
      metalness: 0.86,
    })),
    silverMirror: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf1f5fb,
      roughness: 0.1,
      metalness: 0.96,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.34,
      envMapIntensity: 1.4,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })),
    iceCube: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    })),
    frostWineBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1d6fa3,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    redWine: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6f0f26,
      emissive: new THREE.Color(0x300510),
      emissiveIntensity: 0.32,
      roughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(0x3d260b),
      emissiveIntensity: 0.14,
      roughness: 0.46,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    royalSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1847b2,
      roughness: 0.7,
      metalness: 0.06,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b1b27,
      roughness: 0.84,
      metalness: 0.04,
    })),
    menuCard: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeMenuCardTex(),
      color: 0xffffff,
      roughness: 0.72,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf6,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.05,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })),
    roseBlush: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdece8,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    roseCenter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7e1bf,
      roughness: 0.52,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b8f7a,
      roughness: 0.58,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    matteLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf3ede2,
      roughness: 0.91,
      metalness: 0.0,
    })),
    venisonCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c2716,
      roughness: 0.28,
      metalness: 0.06,
    })),
    venisonCenter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f3326,
      roughness: 0.36,
      metalness: 0.04,
    })),
    figSkin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d3b,
      roughness: 0.42,
      metalness: 0.05,
    })),
    figPulp: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd46a4e,
      roughness: 0.32,
      metalness: 0.04,
    })),
    shallotGlaze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc68a42,
      roughness: 0.30,
      metalness: 0.05,
    })),
    herbGarnish: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x356b40,
      roughness: 0.7,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // R5 定制招牌器物工厂 #1：五头鎏金雕花水晶枝形桌面大烛台（Lathe + Tube + 水晶垂饰）
  // =========================================================================
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.072, 0.052),
    new THREE.Vector2(0.036, 0.095),
    new THREE.Vector2(0.052, 0.145),
    new THREE.Vector2(0.028, 0.195),
    new THREE.Vector2(0.044, 0.27),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.038, 0.405),
    new THREE.Vector2(0.022, 0.45),
  ], 18));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.006),
    new THREE.Vector2(0.052, 0.026),
    new THREE.Vector2(0.044, 0.038),
    new THREE.Vector2(0.024, 0.032),
  ], 14));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.02, 0.21, 10));
  const candFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.028),
    new THREE.Vector2(0.018, 0.068),
    new THREE.Vector2(0.006, 0.105),
    new THREE.Vector2(0.001, 0.125),
  ], 8));
  const prismDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));

  const customCandleFlames = [];
  const crystalShimmerMeshes = [];

  function createFiveBranchCrystalCandelabra({ scale = 1.0, seed = 1 } = {}) {
    const cg = new THREE.Group();

    const stem = new THREE.Mesh(candBaseGeo, mats.gold);
    stem.castShadow = true;
    cg.add(stem);

    // 底座接触阴影（紧贴丝缎桌布/桌旗）
    cg.add(H.createContactShadowDecal(tracker, {
      w: 0.32,
      d: 0.32,
      opacity: 0.34,
      y: 0.004,
    }));

    // 中央水晶切面宝珠节
    const centerOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 1)), mats.crystal);
    centerOrb.position.y = 0.27;
    cg.add(centerOrb);
    crystalShimmerMeshes.push({ mesh: centerOrb, baseY: 0.27, phase: seed * 1.1 });

    // 4 条 S 形巴洛克卷草鎏金烛臂 + 中央高顶第 5 烛杯（总半径 <= 0.205m，绝不碰撞相邻器物）
    const branchSpecs = [{ x: 0, y: 0.45, z: 0, isCenter: true }];
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.026, 0.34, dz * 0.026),
        new THREE.Vector3(dx * 0.11, 0.295, dz * 0.11),
        new THREE.Vector3(dx * 0.195, 0.355, dz * 0.195),
        new THREE.Vector3(dx * 0.19, 0.415, dz * 0.19),
      ]);
      const armMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0095, 7, false)),
        mats.gold
      );
      cg.add(armMesh);

      // 烛臂下悬切面水晶泪滴垂饰
      const drop = new THREE.Mesh(prismDropGeo, mats.crystal);
      drop.scale.set(0.65, 1.65, 0.65);
      drop.position.set(dx * 0.14, 0.265, dz * 0.14);
      cg.add(drop);
      crystalShimmerMeshes.push({ mesh: drop, baseY: 0.265, phase: seed + b * 1.4 });

      branchSpecs.push({ x: dx * 0.19, y: 0.41, z: dz * 0.19, isCenter: false });
    }

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, bs.z);
      const wax = new THREE.Mesh(candWaxGeo, mats.wax);
      wax.position.set(bs.x, bs.y + 0.125, bs.z);

      const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: bs.isCenter ? 0xfff3b8 : 0xffd175,
        transparent: true,
        opacity: 0.95,
      }));
      const flame = new THREE.Mesh(candFlameGeo, flameMat);
      flame.position.set(bs.x, bs.y + 0.23, bs.z);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffc668,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bs.x, bs.y + 0.28, bs.z);
      halo.scale.set(0.26, 0.26, 1);

      cg.add(cup, wax, flame, halo);
      customCandleFlames.push({
        flame,
        halo,
        haloMat,
        phase: seed * 2.3 + i * 1.37,
        isCenter: bs.isCenter,
      });
    }

    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #2：冰雕水晶酒桶 + 醒酒器与水晶高脚杯阵列
  // =========================================================================
  const bucketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.032),
    new THREE.Vector2(0.122, 0.095),
    new THREE.Vector2(0.145, 0.225),
    new THREE.Vector2(0.156, 0.258),
    new THREE.Vector2(0.138, 0.264),
    new THREE.Vector2(0.125, 0.22),
    new THREE.Vector2(0.082, 0.055),
    new THREE.Vector2(0.002, 0.055),
  ], 22));
  const bottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.046, 0.175),
    new THREE.Vector2(0.036, 0.225),
    new THREE.Vector2(0.016, 0.265),
    new THREE.Vector2(0.015, 0.345),
    new THREE.Vector2(0.019, 0.355),
    new THREE.Vector2(0.014, 0.362),
  ], 14));
  const carafeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.105, 0.055),
    new THREE.Vector2(0.092, 0.12),
    new THREE.Vector2(0.032, 0.18),
    new THREE.Vector2(0.024, 0.255),
    new THREE.Vector2(0.038, 0.285),
    new THREE.Vector2(0.032, 0.288),
  ], 18));
  const fluteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.0055, 0.018),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.026, 0.125),
    new THREE.Vector2(0.034, 0.205),
    new THREE.Vector2(0.031, 0.208),
    new THREE.Vector2(0.022, 0.13),
    new THREE.Vector2(0.002, 0.115),
  ], 14));
  const iceShardGeo = tracker.geo(new THREE.DodecahedronGeometry(0.026, 0));

  function createCrystalWineChillerArray({ includeBucket = true, glasses = 4, scale = 1.0 } = {}) {
    const wg = new THREE.Group();

    // 银边托盘基底与接触阴影
    const trayW = includeBucket ? 0.68 : 0.42;
    const trayD = includeBucket ? 0.38 : 0.28;
    const tray = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(trayW * 0.5, trayW * 0.46, 0.016, 24)),
      mats.silverMirror
    );
    tray.scale.set(1.0, 1.0, trayD / trayW);
    tray.position.y = 0.008;
    const trayRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(trayW * 0.495, 0.006, 6, 28)),
      mats.gold
    );
    trayRim.rotation.x = Math.PI * 0.5;
    trayRim.scale.set(1.0, trayD / trayW, 1.0);
    trayRim.position.y = 0.016;
    wg.add(tray, trayRim);
    wg.add(H.createContactShadowDecal(tracker, {
      w: trayW + 0.12,
      d: trayD + 0.1,
      opacity: 0.34,
      y: 0.003,
    }));

    const baseY = 0.016;
    if (includeBucket) {
      // 冰雕水晶酒桶（含两侧鎏金兽耳提环 + 堆叠碎冰晶块 + 斜插北境霜葡萄冰酿）
      const bGroup = new THREE.Group();
      bGroup.position.set(-0.15, baseY, -0.01);
      const bucket = new THREE.Mesh(bucketGeo, mats.crystal);
      const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.0065, 8, 24)), mats.gold);
      rimGold.rotation.x = Math.PI * 0.5;
      rimGold.position.y = 0.258;
      const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.006, 8, 22)), mats.gold);
      baseGold.rotation.x = Math.PI * 0.5;
      baseGold.position.y = 0.012;
      bGroup.add(bucket, rimGold, baseGold);

      for (const side of [-1, 1]) {
        const earRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 6, 14)), mats.gold);
        earRing.rotation.y = Math.PI * 0.5;
        earRing.position.set(side * 0.152, 0.185, 0);
        bGroup.add(earRing);
      }

      // 桶内闪烁冰晶块
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const r = k === 0 ? 0 : 0.048 + (k % 3) * 0.024;
        const cube = new THREE.Mesh(iceShardGeo, mats.iceCube);
        cube.position.set(Math.cos(a) * r, 0.215 + (k % 2) * 0.024, Math.sin(a) * r);
        cube.rotation.set(k * 0.7, k * 1.1, k * 0.4);
        bGroup.add(cube);
      }

      // 斜插其中的北境冰酿酒瓶 + 鎏金锡封
      const bottleG = new THREE.Group();
      bottleG.position.set(0.02, 0.06, 0);
      bottleG.rotation.z = -0.24;
      const bBody = new THREE.Mesh(bottleGeo, mats.frostWineBottle);
      const bFoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.018, 0.065, 10)), mats.gold);
      bFoil.position.y = 0.325;
      bottleG.add(bBody, bFoil);
      bGroup.add(bottleG);

      // 冰桶微冷晶芒精灵
      const chillGlowMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const chillGlow = new THREE.Sprite(chillGlowMat);
      chillGlow.position.set(0, 0.24, 0.04);
      chillGlow.scale.set(0.55, 0.46, 1);
      bGroup.add(chillGlow);
      crystalShimmerMeshes.push({ mesh: chillGlow, mat: chillGlowMat, baseY: 0.24, phase: 2.2, isGlow: true });

      wg.add(bGroup);
    }

    // 优雅水晶醒酒器（内盛深红葡萄酒 + 金晶塞）
    const decX = includeBucket ? 0.09 : -0.07;
    const decG = new THREE.Group();
    decG.position.set(decX, baseY, -0.02);
    const decShell = new THREE.Mesh(carafeGeo, mats.crystal);
    const decWine = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.078, 12, 8)), mats.redWine);
    decWine.scale.set(1.0, 0.62, 1.0);
    decWine.position.y = 0.056;
    const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.gold);
    decStopper.position.y = 0.305;
    decG.add(decShell, decWine, decStopper);
    wg.add(decG);

    // 水晶高脚杯列阵
    const glassOffsets = includeBucket
      ? [[0.23, 0.06], [0.23, -0.06], [0.14, 0.1], [0.02, 0.11]]
      : [[0.07, 0.05], [0.11, -0.05]];
    const gCount = Math.min(glasses, glassOffsets.length);
    for (let i = 0; i < gCount; i++) {
      const [gx, gz] = glassOffsets[i];
      const fg = new THREE.Group();
      fg.position.set(gx, baseY, gz);
      const flute = new THREE.Mesh(fluteGeo, mats.crystal);
      const wineIn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.015, 0.052, 10)), mats.redWine);
      wineIn.position.y = 0.155;
      fg.add(flute, wineIn);
      wg.add(fg);
    }

    if (scale !== 1.0) wg.scale.setScalar(scale);
    return wg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #3：胡桃木雕花传菜侍酒边台 + 可交互掀盖式银质覆菜钟罩（Cloche）
  // =========================================================================
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.088),
    new THREE.Vector2(0.035, 0.24),
    new THREE.Vector2(0.048, 0.285),
    new THREE.Vector2(0.032, 0.335),
    new THREE.Vector2(0.04, 0.58),
    new THREE.Vector2(0.052, 0.66),
    new THREE.Vector2(0.044, 0.76),
  ], 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.0068, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.036, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedCredenza({ width = 2.08, depth = 0.66, height = 0.84, style = 'salon' } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.046;
    const apronH = 0.125;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (style === 'wall') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.lineTo(wHalf, dVal * 0.72);
        sh.quadraticCurveTo(wHalf, dVal, wHalf * 0.78, dVal);
        sh.lineTo(-wHalf * 0.78, dVal);
        sh.quadraticCurveTo(-wHalf, dVal, -wHalf, dVal * 0.72);
        sh.closePath();
      } else {
        const r = dVal * 0.5;
        const straight = Math.max(0.08, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 倒角胡桃木桌面边框 + 嵌入式雪瓷抛光大理石台面
    const topMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel),
      mats.walnut
    );
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const marbleInlay = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.snowMarble
    );
    marbleInlay.position.y = height - 0.002;
    marbleInlay.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.06, depth - 0.06), apronH, 0.008),
      mats.walnutDark
    );
    apronMesh.position.y = height - topThick - bevel - 0.006;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.14, depth - 0.14), 0.026, 0.006),
      mats.walnutDark
    );
    shelfMesh.position.y = 0.22;

    cg.add(topMesh, marbleInlay, apronMesh, shelfMesh);

    // 裙边鎏金玫瑰饰钉
    const apronY = height - topThick - bevel - apronH * 0.54;
    if (style === 'wall') {
      for (const ox of [-0.56, 0, 0.56]) {
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(ox, apronY, depth - 0.02);
        cg.add(ros);
      }
    } else {
      for (const sz of [-1, 1]) {
        for (const ox of [-0.52, 0, 0.52]) {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronY, sz * (depth * 0.5 - 0.018));
          cg.add(ros);
        }
      }
    }

    // 4 根车削胡桃木桌腿与上下黄铜套环
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legPos = style === 'wall'
      ? [[-hw + 0.16, 0.12], [hw - 0.16, 0.12], [-hw + 0.18, depth - 0.14], [hw - 0.18, depth - 0.14]]
      : [[-hw + 0.34, -depth * 0.32], [hw - 0.34, -depth * 0.32], [-hw + 0.34, depth * 0.32], [hw - 0.34, depth * 0.32]];
    for (let i = 0; i < legPos.length; i++) {
      const [lx, lz] = legPos[i];
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const rBot = new THREE.Mesh(legRingGeo, mats.gold);
      rBot.position.set(lx, 0.055 * legScaleY, lz);
      const rTop = new THREE.Mesh(legRingGeo, mats.gold);
      rTop.position.set(lx, 0.65 * legScaleY, lz);
      cg.add(leg, rBot, rTop);
    }

    // 下层搁板 4 层柔倒角哑光象牙锦缎叠放桌布（roughness 0.91）+ 皇家蓝丝带蝴蝶结 + 银托杯垫
    const shelfZ = style === 'wall' ? depth * 0.48 : 0;
    const linenFoldShape = new THREE.Shape();
    const lw = 0.21;
    const ld = 0.145;
    const lr = 0.028;
    linenFoldShape.moveTo(-lw + lr, -ld);
    linenFoldShape.lineTo(lw - lr, -ld);
    linenFoldShape.quadraticCurveTo(lw, -ld, lw, -ld + lr);
    linenFoldShape.lineTo(lw, ld - lr);
    linenFoldShape.quadraticCurveTo(lw, ld, lw - lr, ld);
    linenFoldShape.lineTo(-lw + lr, ld);
    linenFoldShape.quadraticCurveTo(-lw, ld, -lw, ld - lr);
    linenFoldShape.lineTo(-lw, -ld + lr);
    linenFoldShape.quadraticCurveTo(-lw, -ld, -lw + lr, -ld);
    linenFoldShape.closePath();
    const linenLayerGeo = tracker.geo(new THREE.ExtrudeGeometry(linenFoldShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 3,
      curveSegments: 10,
    }));
    linenLayerGeo.rotateX(Math.PI * 0.5);

    const linenGroup = new THREE.Group();
    linenGroup.position.set(-0.34, 0.236, shelfZ);
    const layerOffsets = [
      { dy: 0.008, dx: 0.0, dz: 0.0, ry: 0.02 },
      { dy: 0.036, dx: 0.005, dz: -0.004, ry: -0.025 },
      { dy: 0.064, dx: -0.004, dz: 0.003, ry: 0.018 },
      { dy: 0.092, dx: 0.002, dz: -0.002, ry: -0.012 },
    ];
    for (let li = 0; li < layerOffsets.length; li++) {
      const lo = layerOffsets[li];
      const fold = new THREE.Mesh(linenLayerGeo, mats.matteLinen);
      fold.position.set(lo.dx, lo.dy + 0.016, lo.dz);
      fold.rotation.y = lo.ry;
      linenGroup.add(fold);
    }
    // 环绕四层叠布的皇家蓝丝绒缎带与蝴蝶结
    const ribbonTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.008, ld * 2 + 0.028)), mats.royalSilk);
    ribbonTop.position.set(0, 0.122, 0);
    const ribbonSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.118, 0.008)), mats.royalSilk);
    ribbonSideF.position.set(0, 0.062, ld + 0.012);
    const ribbonSideB = ribbonSideF.clone();
    ribbonSideB.position.z = -(ld + 0.012);
    const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), mats.royalSilk);
    bowKnot.scale.set(1.2, 0.72, 0.9);
    bowKnot.position.set(0, 0.132, 0);
    const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 6, 14));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(bowLoopGeo, mats.royalSilk);
      loop.scale.set(1.25, 0.65, 0.8);
      loop.position.set(side * 0.036, 0.136, 0);
      loop.rotation.set(0.32, side * 0.25, -side * 0.22);
      linenGroup.add(loop);
    }
    linenGroup.add(ribbonTop, ribbonSideF, ribbonSideB, bowKnot);
    cg.add(linenGroup);

    // 搁板另一侧银质侍酒托盘与水晶小酒杯
    if (width >= 1.9) {
      const lowerTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.012, 20)), mats.silverMirror);
      lowerTray.position.set(0.34, 0.242, shelfZ);
      const lowerTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.178, 0.005, 6, 22)), mats.gold);
      lowerTrayRim.rotation.x = Math.PI * 0.5;
      lowerTrayRim.position.set(0.34, 0.248, shelfZ);
      cg.add(lowerTray, lowerTrayRim);
    }

    // 落地接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.012,
    });
    sh.position.z = shelfZ;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.003 };
  }

  // 可交互掀盖式银质覆菜钟罩（Cloche）+ 切片酱汁鹿肉排、烤蜂蜜无花果与迷迭香枝热盘
  function createHeroSilverCloche() {
    const cg = new THREE.Group();

    const platterGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.255, 0.018),
      new THREE.Vector2(0.278, 0.028),
      new THREE.Vector2(0.268, 0.032),
      new THREE.Vector2(0.215, 0.014),
      new THREE.Vector2(0.002, 0.014),
    ], 28));
    const platter = new THREE.Mesh(platterGeo, mats.silverMirror);
    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.272, 0.007, 8, 28)), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.03;
    cg.add(platter, goldRim);

    cg.add(H.createContactShadowDecal(tracker, {
      w: 0.62,
      d: 0.62,
      opacity: 0.36,
      y: 0.004,
    }));

    // 银罩内部精烹主菜：5 片斜叠焦香酱汁鹿肉排 + 3 颗对半烤蜂蜜无花果 + 焦糖珍珠葱 + 细枝迷迭香
    const dishGroup = new THREE.Group();
    dishGroup.position.y = 0.016;

    // 红酒酱汁镜面底盘
    const jusPool = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.145, 0.15, 0.005, 22)),
      mats.venisonCrust
    );
    jusPool.position.y = 0.004;
    dishGroup.add(jusPool);

    // 5 片斜叠炙烤鹿肉排（焦香外圈 + 嫩红芯肉）
    const sliceCrustGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.054, 0.018, 16));
    const sliceCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.041, 0.042, 0.019, 14));
    for (let s = 0; s < 5; s++) {
      const sliceG = new THREE.Group();
      const crust = new THREE.Mesh(sliceCrustGeo, mats.venisonCrust);
      crust.scale.set(1.22, 1.0, 0.84);
      const core = new THREE.Mesh(sliceCoreGeo, mats.venisonCenter);
      core.scale.set(1.18, 1.0, 0.80);
      sliceG.add(crust, core);
      sliceG.position.set(-0.072 + s * 0.036, 0.026 + (s % 2) * 0.004, -0.012 + (s - 2) * 0.006);
      sliceG.rotation.set(0.32, 0.14 * (s - 2), -0.44);
      dishGroup.add(sliceG);
    }

    // 3 颗对半烤蜂蜜无花果（紫褐果皮 + 琥珀红果肉切面）
    const figBodyGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.024, 0.008),
      new THREE.Vector2(0.028, 0.024),
      new THREE.Vector2(0.016, 0.042),
      new THREE.Vector2(0.002, 0.048),
    ], 12));
    const figCutGeo = tracker.geo(new THREE.CircleGeometry(0.023, 12));
    const figCoords = [[-0.085, 0.088, 0.4], [0.095, 0.075, -0.5], [0.02, -0.105, 0.8]];
    for (let f = 0; f < figCoords.length; f++) {
      const [fx, fz, fry] = figCoords[f];
      const fg = new THREE.Group();
      fg.position.set(fx, 0.014, fz);
      fg.rotation.set(0.55, fry, 0.25);
      const body = new THREE.Mesh(figBodyGeo, mats.figSkin);
      const pulp = new THREE.Mesh(figCutGeo, mats.figPulp);
      pulp.rotation.x = -Math.PI * 0.5;
      pulp.position.y = 0.026;
      fg.add(body, pulp);
      dishGroup.add(fg);
    }

    // 4 颗烤金褐珍珠葱球
    const shallotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 10, 8));
    [[-0.11, -0.055], [-0.045, -0.10], [0.115, -0.045], [0.045, 0.105]].forEach(([sx, sz]) => {
      const shM = new THREE.Mesh(shallotGeo, mats.shallotGlaze);
      shM.scale.set(1.15, 0.82, 0.95);
      shM.position.set(sx, 0.018, sz);
      dishGroup.add(shM);
    });

    // 3 支拱弯鲜翠迷迭香枝叶（纤细枝茎 + 对生细针叶，零多面体碎块）
    const needleGeo = tracker.geo(new THREE.BoxGeometry(0.004, 0.002, 0.024));
    for (let r = 0; r < 3; r++) {
      const sprig = new THREE.Group();
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.01, 0),
        new THREE.Vector3(0.0, 0.032, 0.008),
        new THREE.Vector3(0.065, 0.022, -0.005),
      ]);
      sprig.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0022, 5, false)), mats.herbGarnish));
      for (let n = 0; n < 7; n++) {
        const t = 0.12 + (n / 6) * 0.78;
        const pt = stemCurve.getPoint(t);
        for (const side of [-1, 1]) {
          const nd = new THREE.Mesh(needleGeo, mats.herbGarnish);
          nd.position.set(pt.x, pt.y + 0.002, pt.z + side * 0.009);
          nd.rotation.y = side * 0.65;
          sprig.add(nd);
        }
      }
      const ang = r * 2.1 + 0.35;
      sprig.position.set(Math.cos(ang) * 0.055, 0.028, Math.sin(ang) * 0.055);
      sprig.rotation.y = ang;
      dishGroup.add(sprig);
    }

    cg.add(dishGroup);

    // 掀盖式镜面银质圆顶钟罩（LatheGeometry + 顶部鎏金环柄）
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.03, 0);
    const domeGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.218, 0.0),
      new THREE.Vector2(0.222, 0.022),
      new THREE.Vector2(0.205, 0.088),
      new THREE.Vector2(0.165, 0.155),
      new THREE.Vector2(0.102, 0.205),
      new THREE.Vector2(0.038, 0.228),
      new THREE.Vector2(0.002, 0.232),
    ], 26));
    const dome = new THREE.Mesh(domeGeo, mats.silverMirror);
    const domeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.219, 0.006, 8, 28)), mats.gold);
    domeBand.rotation.x = Math.PI * 0.5;
    domeBand.position.y = 0.018;
    const crownBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.024, 12)), mats.gold);
    crownBase.position.y = 0.242;
    const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0075, 8, 16)), mats.gold);
    handleRing.position.y = 0.278;
    lidPivot.add(dome, domeBand, crownBase, handleRing);
    cg.add(lidPivot);

    // 盘旁精致晚宴菜单卡片与鎏金夹座
    const cardHolder = new THREE.Group();
    cardHolder.position.set(0.32, 0.0, 0.1);
    cardHolder.rotation.y = -0.35;
    const holderFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.016, 10)), mats.gold);
    holderFoot.position.y = 0.008;
    const cardMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.168, 0.006)), mats.menuCard);
    cardMesh.position.y = 0.095;
    cardMesh.rotation.x = -0.18;
    cardHolder.add(holderFoot, cardMesh);
    cg.add(cardHolder);

    // 轻升热菜香气雾气精灵
    const steamWisps = [];
    for (let i = 0; i < 4; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xfff6e5,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set((i - 1.5) * 0.05, 0.14 + i * 0.07, 0);
      sp.scale.set(0.16, 0.22, 1);
      cg.add(sp);
      steamWisps.push({ sprite: sp, mat: sm, phase: i * 1.65 });
    }

    return { group: cg, lidPivot, steamWisps };
  }

  // =========================================================================
  // R6 次级微细节子组件：青花雪瓷长形层瓣白玫瑰与弧形椭圆银叶花艺盆（零刺锥、零硬多面体）
  // =========================================================================
  const roseOuterCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.005),
    new THREE.Vector2(0.038, 0.020),
    new THREE.Vector2(0.043, 0.034),
    new THREE.Vector2(0.036, 0.038),
  ], 16));
  const roseMidCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.006),
    new THREE.Vector2(0.018, 0.012),
    new THREE.Vector2(0.027, 0.028),
    new THREE.Vector2(0.021, 0.038),
  ], 14));
  const roseInnerBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.013, 0.022),
    new THREE.Vector2(0.010, 0.036),
    new THREE.Vector2(0.002, 0.042),
  ], 12));

  // 柔弯自然植物椭圆叶片几何体（彻底取代尖刺五棱圆锥！）
  const curvedLeafGeo = (() => {
    const ls = new THREE.Shape();
    ls.moveTo(0, 0);
    ls.quadraticCurveTo(0.028, 0.036, 0.022, 0.088);
    ls.quadraticCurveTo(0.010, 0.118, 0, 0.132);
    ls.quadraticCurveTo(-0.010, 0.118, -0.022, 0.088);
    ls.quadraticCurveTo(-0.028, 0.036, 0, 0);
    const geo = tracker.geo(new THREE.ShapeGeometry(ls, 8));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const px = pos.getX(i);
      const t = py / 0.132;
      // 柔和外弧拱弯 + 中脉微凹
      pos.setZ(i, Math.sin(t * Math.PI) * 0.022 - Math.abs(px) * 0.18 - t * t * 0.028);
    }
    geo.computeVertexNormals();
    return geo;
  })();

  function createLayeredRoseRosette(scale = 1.0, blush = false) {
    const rg = new THREE.Group();
    const outer = new THREE.Mesh(roseOuterCupGeo, blush ? mats.roseBlush : mats.whiteRose);
    const mid = new THREE.Mesh(roseMidCupGeo, mats.whiteRose);
    mid.rotation.y = 0.55;
    const inner = new THREE.Mesh(roseInnerBudGeo, mats.roseCenter);
    rg.add(outer, mid, inner);
    if (scale !== 1.0) rg.scale.setScalar(scale);
    return rg;
  }

  function createElongatedFloralBasin({ width = 0.56, depth = 0.24, scale = 1.0, seed = 13 } = {}) {
    const fg = new THREE.Group();

    const bowlGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.092, 0.022),
      new THREE.Vector2(0.135, 0.075),
      new THREE.Vector2(0.156, 0.115),
      new THREE.Vector2(0.142, 0.122),
      new THREE.Vector2(0.105, 0.065),
    ], 22));
    const bowl = new THREE.Mesh(bowlGeo, mats.porcelain);
    bowl.scale.set(width / 0.31, 1.0, depth / 0.31);
    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.0055, 8, 24)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.scale.set(width / 0.31, depth / 0.31, 1.0);
    lipGold.position.y = 0.118;
    fg.add(bowl, lipGold);

    fg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.1,
      d: depth + 0.1,
      opacity: 0.32,
      y: 0.004,
    }));

    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'ivy',
      width: width * 0.86,
      height: 0.2,
      depth: depth * 1.02,
      layers: 5,
      color: 0xdceee2,
      swayAmp: 0.012,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.09, 0);
    fg.add(foliage);

    const bloomCrown = new THREE.Group();
    bloomCrown.position.y = 0.135;
    const roseCount = 7;
    for (let i = 0; i < roseCount; i++) {
      const t = (i / (roseCount - 1)) - 0.5;
      const rx = t * width * 0.64;
      const rz = (i % 2 === 0 ? 1 : -1) * depth * 0.16;
      const ry = 0.04 + (1 - Math.abs(t * 2)) * 0.055;
      const sc = 0.92 + (1 - Math.abs(t * 2)) * 0.25;
      const rose = createLayeredRoseRosette(sc, i % 3 === 1);
      rose.position.set(rx, ry, rz);
      rose.rotation.set(rz * 1.1, i * 0.9, -t * 0.35);
      bloomCrown.add(rose);
    }
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + 0.3;
      const lf = new THREE.Mesh(curvedLeafGeo, mats.silverLeaf);
      lf.position.set(Math.cos(a) * width * 0.32, 0.02, Math.sin(a) * depth * 0.34);
      lf.rotation.set(0.92, -a + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.95);
      bloomCrown.add(lf);
    }
    fg.add(bloomCrown);

    if (scale !== 1.0) fg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.25);
      bloomCrown.rotation.z = Math.sin(elapsed * 1.1 + seed) * 0.01;
    });
    return fg;
  }

  // =========================================================================
  // 0. 可逆升级 dining.js 既有粗糙低模占位物（硬圆锥火焰、球体壁龛花球、硬锥桌面插花）
  //    仅对视觉网格做可逆隐藏/替换几何体，dispose() 时 100% 复原，绝不触碰交互与出口！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    // 0a. 柔化 4 座银烛台(24枚)与 2 盏吊灯的硬圆锥火焰：
    //     可逆置换为平滑车削水滴火焰几何体 + 克制柔和光芯精灵，完美承接原波浪点火的 visible 与 scale 动画！
    function makeCenteredTeardropGeo(radius, height) {
      const hh = height * 0.5;
      const g = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(radius * 0.88, -hh + height * 0.22),
        new THREE.Vector2(radius * 0.96, -hh + height * 0.42),
        new THREE.Vector2(radius * 0.55, -hh + height * 0.72),
        new THREE.Vector2(radius * 0.16, -hh + height * 0.92),
        new THREE.Vector2(0.001, hh),
      ], 10));
      return g;
    }

    const softOuterFlameGeo = makeCenteredTeardropGeo(0.030, 0.152);
    const softInnerFlameGeo = makeCenteredTeardropGeo(0.016, 0.092);
    const softChandFlameGeo = makeCenteredTeardropGeo(0.032, 0.132);
    const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffe49a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    const flameTargets = [];
    const alcoveTargets = [];
    const tableCenterpieceGroups = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      // 银烛台 12 支内外硬圆锥火焰（z ≈ -1.42, y ∈ [1.4, 2.1]）
      if (gType === 'ConeGeometry' && Math.abs(tmpPos.z - TABLE_CZ) < 0.12 && tmpPos.y > 1.4 && tmpPos.y < 2.1) {
        if (Math.abs((p.height || 0) - 0.16) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softOuterFlameGeo, addHalo: true, haloSize: 0.22 });
          return;
        }
        if (Math.abs((p.height || 0) - 0.095) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softInnerFlameGeo, addHalo: false });
          return;
        }
      }

      // 两盏吊灯 20 支硬圆锥烛火（已随吊灯下调至 y ≈ 6.02，y > 5.5）
      if (gType === 'ConeGeometry' && Math.abs((p.height || 0) - 0.14) < 0.015 && Math.abs((p.radius || 0) - 0.045) < 0.008 && tmpPos.y > 5.5) {
        flameTargets.push({ mesh: obj, geo: softChandFlameGeo, addHalo: true, haloSize: 0.26 });
        return;
      }

      // 2 座鲜花壁龛内的简陋圆柱花瓶、扁球叶团与 18 枚亮玫红/黄多面体花球
      const nearWestAlcove = Math.abs(tmpPos.x - (-11.6)) < 0.75 && Math.abs(tmpPos.z - (BACK_Z + 0.52)) < 0.75;
      const nearEastAlcove = Math.abs(tmpPos.x - (HALL_W * 0.5 - 0.54)) < 0.75 && Math.abs(tmpPos.z - (-2.4)) < 0.75;
      if ((nearWestAlcove || nearEastAlcove) && tmpPos.y > 1.2 && tmpPos.y < 2.65) {
        if (
          (gType === 'CylinderGeometry' && Math.abs((p.height || 0) - 0.68) < 0.03) ||
          (gType === 'TorusGeometry' && Math.abs((p.radius || 0) - 0.145) < 0.02) ||
          (gType === 'SphereGeometry' && Math.abs((p.radius || 0) - 0.24) < 0.02) ||
          (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.085) < 0.01)
        ) {
          alcoveTargets.push(obj);
          return;
        }
      }

      // 长餐桌既有 3 组粗糙锥叶+多面体白玫瑰插花（x = -5.1, -0.35, +5.75, z ≈ -1.36）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.12) < 0.01 &&
        Math.abs((p.radiusTop || 0) - 0.16) < 0.01 &&
        Math.abs(tmpPos.y - (TABLE_H + 0.095)) < 0.06 &&
        obj.parent
      ) {
        tableCenterpieceGroups.add(obj.parent);
      }
    });

    // 执行火焰几何体可逆升级
    for (let i = 0; i < flameTargets.length; i++) {
      const ft = flameTargets[i];
      const prevGeo = ft.mesh.geometry;
      ft.mesh.geometry = ft.geo;
      let haloChild = null;
      if (ft.addHalo) {
        haloChild = new THREE.Sprite(softFlameHaloMat);
        haloChild.scale.set(ft.haloSize, ft.haloSize * 1.15, 1);
        haloChild.position.set(0, 0.01, 0);
        ft.mesh.add(haloChild);
      }
      restorers.push(() => {
        ft.mesh.geometry = prevGeo;
        if (haloChild && haloChild.parent) haloChild.parent.remove(haloChild);
      });
    }

    // 0b. 可逆替换两座鲜花壁龛：精工青花雪瓷高双耳花瓶 + 白玫瑰银叶多层次花艺
    if (alcoveTargets.length > 0) {
      for (let i = 0; i < alcoveTargets.length; i++) {
        hideTemporarily(alcoveTargets[i]);
      }

      const amphoraGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.132, 0.042),
        new THREE.Vector2(0.088, 0.11),
        new THREE.Vector2(0.185, 0.28),
        new THREE.Vector2(0.205, 0.42),
        new THREE.Vector2(0.152, 0.56),
        new THREE.Vector2(0.096, 0.64),
        new THREE.Vector2(0.128, 0.71),
        new THREE.Vector2(0.114, 0.725),
        new THREE.Vector2(0.082, 0.63),
      ], 24));

      const alcoveSpots = [
        { x: -11.6, z: BACK_Z + 0.52, rotY: 0, seed: 401 },
        { x: HALL_W * 0.5 - 0.54, z: -2.4, rotY: -Math.PI * 0.5, seed: 419 },
      ];
      for (let i = 0; i < alcoveSpots.length; i++) {
        const as = alcoveSpots[i];
        const ag = new THREE.Group();
        ag.position.set(as.x, 1.23, as.z);
        ag.rotation.y = as.rotY;

        const amp = new THREE.Mesh(amphoraGeo, mats.porcelain);
        const lipR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.008, 8, 22)), mats.gold);
        lipR.rotation.x = Math.PI * 0.5;
        lipR.position.y = 0.718;
        const footR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.008, 8, 22)), mats.gold);
        footR.rotation.x = Math.PI * 0.5;
        footR.position.y = 0.018;
        ag.add(amp, lipR, footR);

        // 双侧巴洛克鎏金耳柄
        for (const side of [-1, 1]) {
          const earCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.115, 0.64, 0),
            new THREE.Vector3(side * 0.245, 0.58, 0),
            new THREE.Vector3(side * 0.245, 0.44, 0),
            new THREE.Vector3(side * 0.188, 0.38, 0),
          ]);
          ag.add(new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(earCurve, 14, 0.012, 8, false)),
            mats.gold
          ));
        }

        ag.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.36, y: 0.005 }));

        const bouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.72,
          height: 0.56,
          depth: 0.72,
          layers: 7,
          color: 0xeef6ff,
          swayAmp: 0.018,
          withShadow: false,
          seed: as.seed,
        });
        bouquet.position.set(0, 0.66, 0);
        ag.add(bouquet);

        const crown = new THREE.Group();
        crown.position.y = 0.72;
        const rcCoords = [
          [0, 0.22, 0, 1.45],
          [-0.14, 0.14, 0.1, 1.2],
          [0.14, 0.15, 0.09, 1.2],
          [-0.11, 0.12, -0.12, 1.12],
          [0.12, 0.13, -0.11, 1.12],
          [0, 0.09, 0.16, 1.08],
          [0.02, 0.16, -0.14, 1.08],
        ];
        for (let k = 0; k < rcCoords.length; k++) {
          const [rx, ry, rz, rs] = rcCoords[k];
          const rose = createLayeredRoseRosette(rs, k % 2 === 1);
          rose.position.set(rx, ry, rz);
          rose.rotation.set(rz * 1.4, k * 0.9, -rx * 1.4);
          crown.add(rose);
        }
        for (let s = 0; s < 10; s++) {
          const a = (s / 10) * Math.PI * 2 + 0.2;
          const lf = new THREE.Mesh(curvedLeafGeo, mats.silverLeaf);
          lf.position.set(Math.cos(a) * 0.19, 0.07, Math.sin(a) * 0.19);
          lf.rotation.set(0.95, -a + Math.PI * 0.5, 0);
          lf.scale.setScalar(1.3);
          crown.add(lf);
        }
        ag.add(crown);
        group.add(ag);
        updaters.push((dt, elapsed) => {
          bouquet.sway(elapsed, 0.26);
          crown.rotation.z = Math.sin(elapsed * 1.1 + as.seed) * 0.012;
        });
      }
    }

    // 0c. 可逆替换长餐桌既有 3 组粗糙插花：改换精雕鎏金高脚果花杯 + 层瓣白玫瑰柔叶簇（零海胆尖刺！）
    if (tableCenterpieceGroups.size > 0) {
      const compoteGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.082, 0.018),
        new THREE.Vector2(0.034, 0.058),
        new THREE.Vector2(0.048, 0.088),
        new THREE.Vector2(0.148, 0.135),
        new THREE.Vector2(0.168, 0.162),
        new THREE.Vector2(0.154, 0.168),
        new THREE.Vector2(0.112, 0.115),
      ], 22));

      let cpIdx = 0;
      tableCenterpieceGroups.forEach((origGroup) => {
        hideTemporarily(origGroup);
        origGroup.getWorldPosition(tmpPos);
        const cg = new THREE.Group();
        cg.position.copy(tmpPos);
        const bowl = new THREE.Mesh(compoteGeo, mats.gold);
        cg.add(bowl);
        cg.add(H.createContactShadowDecal(tracker, { w: 0.3, d: 0.3, opacity: 0.32, y: 0.004 }));

        const foli = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'ivy',
          width: 0.38,
          height: 0.2,
          depth: 0.38,
          layers: 5,
          color: 0xdceee2,
          swayAmp: 0.012,
          withShadow: false,
          seed: 503 + cpIdx * 17,
        });
        foli.position.set(0, 0.135, 0);
        cg.add(foli);

        const cpCrown = new THREE.Group();
        cpCrown.position.y = 0.17;
        for (let k = 0; k < 7; k++) {
          const a = (k / 6) * Math.PI * 2;
          const r = k === 0 ? 0 : 0.088;
          const ry = k === 0 ? 0.095 : 0.042 + (k % 2) * 0.022;
          const rose = createLayeredRoseRosette(k === 0 ? 1.25 : 1.02, k % 2 === 1);
          rose.position.set(Math.cos(a) * r, ry, Math.sin(a) * r);
          rose.rotation.set(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35);
          cpCrown.add(rose);
        }
        for (let s = 0; s < 8; s++) {
          const a = (s / 8) * Math.PI * 2 + 0.3;
          const lf = new THREE.Mesh(curvedLeafGeo, mats.silverLeaf);
          lf.position.set(Math.cos(a) * 0.115, 0.02, Math.sin(a) * 0.115);
          lf.rotation.set(0.95, -a + Math.PI * 0.5, 0);
          lf.scale.setScalar(0.95);
          cpCrown.add(lf);
        }
        cg.add(cpCrown);
        group.add(cg);

        const seedLocal = 503 + cpIdx * 17;
        updaters.push((dt, elapsed) => {
          foli.sway(elapsed, 0.24);
          cpCrown.rotation.z = Math.sin(elapsed * 1.15 + seedLocal) * 0.01;
        });
        cpIdx++;
      });
    }
  }

  // =========================================================================
  // 1. 布置长宴餐桌新增英雄器物与微细节（已移除冲突的两座桌面五头烛台，绝不撞椅或挤占秘药瓶/银烛台！）
  // =========================================================================
  // 1a. 餐桌东段精美水晶醒酒器与高脚杯双杯组（位于 +5.48, -1.04，避开既有银烛台/花碗/摇铃）
  const tableCarafe = createCrystalWineChillerArray({ includeBucket: false, glasses: 2, scale: 0.92 });
  tableCarafe.position.set(5.48, CLOTH_Y, TABLE_CZ + 0.38);
  tableCarafe.rotation.y = -0.35;
  group.add(tableCarafe);

  // 1b. 餐桌前缘空位两座青花雪瓷长形层瓣白玫瑰弧叶花艺盆（避开秘药瓶/银盖盘/银烛台）
  const tableFloralWest = createElongatedFloralBasin({ width: 0.54, depth: 0.22, scale: 0.92, seed: 19 });
  tableFloralWest.position.set(-3.88, CLOTH_Y, TABLE_CZ + 0.4);
  const tableFloralEast = createElongatedFloralBasin({ width: 0.54, depth: 0.22, scale: 0.92, seed: 29 });
  tableFloralEast.position.set(4.22, CLOTH_Y, TABLE_CZ + 0.4);
  group.add(tableFloralWest, tableFloralEast);

  // 1c. 餐桌前缘 4 组平折皇家蓝锦缎餐巾穿套鎏金餐巾环与晚宴菜单卡片（彻底取代竖立尖锥餐巾！）
  const flatNapkinShape = new THREE.Shape();
  flatNapkinShape.moveTo(-0.072, -0.042);
  flatNapkinShape.lineTo(0.072, -0.042);
  flatNapkinShape.quadraticCurveTo(0.08, -0.042, 0.08, -0.034);
  flatNapkinShape.lineTo(0.08, 0.034);
  flatNapkinShape.quadraticCurveTo(0.08, 0.042, 0.072, 0.042);
  flatNapkinShape.lineTo(-0.072, 0.042);
  flatNapkinShape.quadraticCurveTo(-0.08, 0.042, -0.08, 0.034);
  flatNapkinShape.lineTo(-0.08, -0.034);
  flatNapkinShape.quadraticCurveTo(-0.08, -0.042, -0.072, -0.042);
  flatNapkinShape.closePath();
  const flatNapkinGeo = tracker.geo(new THREE.ExtrudeGeometry(flatNapkinShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  flatNapkinGeo.rotateX(Math.PI * 0.5);
  const napRingGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.0055, 8, 18));
  const smallCardGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.125, 0.005));
  const frontPlaceXs = [-0.95, 0.02, 2.02, 3.45];

  for (let i = 0; i < frontPlaceXs.length; i++) {
    const px = frontPlaceXs[i];
    const ng = new THREE.Group();
    ng.position.set(px, CLOTH_Y, TABLE_CZ + 0.46);
    const nap = new THREE.Mesh(flatNapkinGeo, mats.royalSilk);
    nap.position.set(0, 0.018, 0);
    // 金环竖向箍在平折餐巾腰部，呈现真实穿套质感
    const nRing = new THREE.Mesh(napRingGeo, mats.gold);
    nRing.rotation.y = Math.PI * 0.5;
    nRing.scale.set(1.28, 0.44, 1.0);
    nRing.position.set(0, 0.013, 0);
    const card = new THREE.Mesh(smallCardGeo, mats.menuCard);
    card.position.set(0.135, 0.056, -0.018);
    card.rotation.set(-0.22, -0.25, 0);
    ng.add(nap, nRing, card);
    ng.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.18, opacity: 0.26, y: 0.003 }));
    group.add(ng);
  }

  // =========================================================================
  // 2. 布置三座胡桃木雕花传菜侍酒边台（严格位于 walkBounds 通道之外，零阻塞！）
  // =========================================================================

  // 2A. 西前沿对称外侧·传菜银罩与餐后茶叙英雄边台（x = -5.60, z = +2.98，彻底敞开中央红毯主视角！）
  const servingCredenza = createCarvedCredenza({
    width: 2.08,
    depth: 0.66,
    height: 0.84,
    style: 'salon',
  });
  servingCredenza.group.position.set(-5.60, 0, 2.98);

  const heroCloche = createHeroSilverCloche();
  heroCloche.group.position.set(-0.42, servingCredenza.surfaceY, 0.0);
  servingCredenza.group.add(heroCloche.group);

  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.64,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5, // 典雅银边点缀
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(0.46, servingCredenza.surfaceY, 0.02);
  servingCredenza.group.add(heroTeaSet);

  // 掀开银罩交互时的柔和暖金光晕
  const clocheGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe29a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clocheGlow = new THREE.Sprite(clocheGlowMat);
  clocheGlow.position.set(-0.42, servingCredenza.surfaceY + 0.34, 0.0);
  clocheGlow.scale.set(1.0, 0.85, 1);
  servingCredenza.group.add(clocheGlow);

  group.add(servingCredenza.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
  });

  // 2B. 东前沿对称外侧·冰雕水晶酒桶与酒窖年份录侍酒边台（x = +5.60, z = +2.98，与西侧完全镜像对称！）
  const sommelierCredenza = createCarvedCredenza({
    width: 2.08,
    depth: 0.66,
    height: 0.84,
    style: 'salon',
  });
  sommelierCredenza.group.position.set(5.60, 0, 2.98);

  const heroWineChiller = createCrystalWineChillerArray({
    includeBucket: true,
    glasses: 4,
    scale: 1.05,
  });
  heroWineChiller.position.set(-0.4, sommelierCredenza.surfaceY, 0.0);
  sommelierCredenza.group.add(heroWineChiller);

  const cellarLedgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 11,
    withShadow: true,
  });
  cellarLedgerBooks.position.set(0.32, sommelierCredenza.surfaceY, 0.02);
  sommelierCredenza.group.add(cellarLedgerBooks);

  // 查阅年份录交互时的暖金书页光晕
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.46, sommelierCredenza.surfaceY + 0.34, 0.04);
  ledgerGlow.scale.set(1.0, 0.85, 1);
  sommelierCredenza.group.add(ledgerGlow);

  group.add(sommelierCredenza.group);
  updaters.push((dt, elapsed) => {
    cellarLedgerBooks.update(elapsed);
  });

  // 2C. 后墙纹章挂毯下方·极简雅致大理石靠墙玄关台（x = +3.50, z = -4.82，精简陈设仅配一座主花艺盆与双支瘦金烛杯，留出呼吸感）
  const backCredenza = createCarvedCredenza({
    width: 1.72,
    depth: 0.48,
    height: 0.82,
    style: 'wall',
  });
  backCredenza.group.position.set(3.5, 0, BACK_Z + 0.28);

  const backFloralBasin = createElongatedFloralBasin({ width: 0.56, depth: 0.22, scale: 0.94, seed: 37 });
  backFloralBasin.position.set(0.0, backCredenza.surfaceY, 0.24);
  backCredenza.group.add(backFloralBasin);

  const slimStickGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.044, 0.018),
    new THREE.Vector2(0.016, 0.055),
    new THREE.Vector2(0.022, 0.145),
    new THREE.Vector2(0.014, 0.225),
    new THREE.Vector2(0.036, 0.255),
    new THREE.Vector2(0.022, 0.265),
  ], 14));
  for (const side of [-1, 1]) {
    const stick = new THREE.Mesh(slimStickGeo, mats.gold);
    stick.position.set(side * 0.54, backCredenza.surfaceY, 0.24);
    const taper = new THREE.Mesh(candWaxGeo, mats.wax);
    taper.scale.set(0.85, 0.78, 0.85);
    taper.position.set(side * 0.54, backCredenza.surfaceY + 0.34, 0.24);
    backCredenza.group.add(stick, taper);
  }
  group.add(backCredenza.group);

  // =========================================================================
  // 3. 7 幅巴洛克描金油画（H.createOrnateFramePainting，严选古典油画静物/雪峰/海景/先祖肖像，零水彩画板！）
  // =========================================================================
  const paintingSpecs = [
    // 后墙百年酒柜正上方空墙（x=10.6, cabTop=4.61）-> painting_gallery_alpine
    { x: 10.6, y: 6.26, z: BACK_Z + 0.16, rotY: 0, w: 2.12, h: 1.38, subject: 'alpine', seed: 1 },
    // 后墙西鲜花壁龛正上方空墙（x=-11.6, alcoveTop=4.62）-> painting_gallery_stilllife
    { x: -11.6, y: 6.24, z: BACK_Z + 0.16, rotY: 0, w: 1.84, h: 1.32, subject: 'stilllife', seed: 6 },
    // 后墙最西翼与最东翼窄跨（壁柱 ±13.6 外侧）-> portrait_duke_1 / painting_gallery_alpine
    { x: -14.62, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.24, h: 1.54, subject: 'portrait', seed: 1 },
    { x: 14.62, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.24, h: 1.54, subject: 'alpine', seed: 2 },
    // 西墙南北两侧空墙段 -> painting_gallery_stilllife (偶数 seed!) / painting_gallery_seascape
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: 3.22, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'stilllife', seed: 8 },
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: -3.48, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'seascape', seed: 4 },
    // 东墙南侧空墙段 -> painting_gallery_stilllife (偶数 seed!)
    { x: HALL_W * 0.5 - 0.16, y: 3.45, z: 2.86, rotY: -Math.PI * 0.5, w: 1.52, h: 1.68, subject: 'stilllife', seed: 12 },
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
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 4. 4 座宫廷雪瓷大理石鎏金立式高烛台（Palace Floor Torchieres）
  //    彻底取代户外黑铁铸铁路灯，契合皇家宴会殿堂材质美学；全局仅 1 处 !isSoftware PointLight！
  // =========================================================================
  const torchPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.245, 0.07),
    new THREE.Vector2(0.205, 0.12),
    new THREE.Vector2(0.185, 0.24),
    new THREE.Vector2(0.215, 0.29),
    new THREE.Vector2(0.155, 0.34),
  ], 8));
  const torchColumnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.128, 0.34),
    new THREE.Vector2(0.105, 0.44),
    new THREE.Vector2(0.088, 0.62),
    new THREE.Vector2(0.115, 0.78),
    new THREE.Vector2(0.072, 0.96),
    new THREE.Vector2(0.068, 1.48),
    new THREE.Vector2(0.095, 1.62),
    new THREE.Vector2(0.138, 1.76),
    new THREE.Vector2(0.155, 1.84),
    new THREE.Vector2(0.115, 1.88),
  ], 18));
  const torchRingGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 8, 20));
  torchRingGeo.rotateX(Math.PI * 0.5);

  function createPalaceFloorTorchiere({ withLight = false, seed = 1 } = {}) {
    const tg = new THREE.Group();

    const plinth = new THREE.Mesh(torchPlinthGeo, mats.snowMarble);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const baseBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.228, 0.014, 8, 24)), mats.gold);
    baseBrass.rotation.x = Math.PI * 0.5;
    baseBrass.position.y = 0.075;
    const column = new THREE.Mesh(torchColumnGeo, mats.snowMarble);
    column.castShadow = true;
    const midRing = new THREE.Mesh(torchRingGeo, mats.gold);
    midRing.position.y = 0.78;
    const neckRing = new THREE.Mesh(torchRingGeo, mats.gold);
    neckRing.scale.setScalar(0.86);
    neckRing.position.y = 1.62;
    const capRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.014, 8, 22)), mats.gold);
    capRing.rotation.x = Math.PI * 0.5;
    capRing.position.y = 1.84;

    const crownCandelabra = createFiveBranchCrystalCandelabra({ scale: 0.94, seed });
    crownCandelabra.position.y = 1.87;
    tg.add(plinth, baseBrass, column, midRing, neckRing, capRing, crownCandelabra);

    if (withLight) {
      const pLight = new THREE.PointLight(0xffcf80, 1.35, 9.5, 1.6);
      pLight.position.set(0, 2.38, 0);
      tg.add(pLight);
    }

    tg.add(H.createContactShadowDecal(tracker, {
      w: 0.78,
      d: 0.78,
      opacity: 0.44,
      y: 0.012,
    }));

    return tg;
  }

  const torchiereSpecs = [
    { x: -8.4, z: 2.98, withLight: false, seed: 31 },
    { x: 8.4, z: 2.98, withLight: !isSoftware, seed: 37 },
    { x: -10.2, z: -3.72, withLight: false, seed: 41 },
    { x: 12.65, z: -3.72, withLight: false, seed: 43 },
  ];
  for (let i = 0; i < torchiereSpecs.length; i++) {
    const ts = torchiereSpecs[i];
    const torchiere = createPalaceFloorTorchiere({ withLight: ts.withLight, seed: ts.seed });
    torchiere.position.set(ts.x, 0, ts.z);
    group.add(torchiere);
  }

  // =========================================================================
  // 5. R6 / R7 宴会厅中央暖金浮光尘（H.createSunbeamDustMotes，已清除地板白色干花瓣碎点）
  // =========================================================================
  const dustMoteZones = [
    { x: -1.8, y: 2.15, z: -0.65, w: 4.8, h: 3.4, d: 3.0, count: isSoftware ? 24 : 34, seed: 211 },
    { x: 3.4, y: 2.15, z: -0.55, w: 4.8, h: 3.4, d: 3.0, count: isSoftware ? 24 : 34, seed: 317 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustMoteZones.length; i++) {
    const dz = dustMoteZones[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: dz.count,
      width: dz.w,
      height: dz.h,
      depth: dz.d,
      colors: [0xfff4c8, 0xffe299, 0xbae6fd, 0xfef3c7],
      size: 13,
      opacity: 0.34,
      speed: 0.22,
      seed: dz.seed,
    });
    dm.position.set(dz.x, dz.y, dz.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（与对称外移后的两座前景边台完全对齐！）
  // =========================================================================
  const interState = {
    clocheOpen: false,
    clocheAnim: 0,
    clocheIdx: 0,
    clochePulse: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'banquet_cloche_menu',
      label: '掀开银质钟罩查看今晚菜单',
      prompt: '按 [E] 掀开银质钟罩查看今晚菜单',
      x: -5.60,
      z: 2.25,
      radius: 1.5,
      markerColor: 0xe8c776,
      onInteract(api) {
        interState.clocheOpen = !interState.clocheOpen;
        interState.clochePulse = 1.0;
        const msg = CLOCHE_MENU_NOTES[interState.clocheIdx % CLOCHE_MENU_NOTES.length];
        interState.clocheIdx++;
        if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe29a, intensity: 4.0, x: -5.98, y: 1.35, z: 2.98 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'sommelier_cellar_ledger',
      label: '查阅侍酒边台上的公爵酒窖年份录',
      prompt: '按 [E] 查阅侍酒边台上的公爵酒窖年份录',
      x: 5.60,
      z: 2.25,
      radius: 1.5,
      markerColor: 0x93c5fd,
      onInteract(api) {
        interState.ledgerPulse = 1.0;
        const msg = CELLAR_LEDGER_NOTES[interState.ledgerIdx % CELLAR_LEDGER_NOTES.length];
        interState.ledgerIdx++;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: 5.60, y: 1.35, z: 2.98 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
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
    // 精确抬至 y = 0.032（绯红大地毯 y = 0.028 上方），闲置隐藏悬浮菱晶，走近才柔渐现
    mk.group.position.set(d.x, 0.032, d.z);
    if (mk.group.children[0]) mk.group.children[0].position.y = 0.004;
    const gemMesh = mk.group.children[1] || null;
    if (gemMesh) gemMesh.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, gem: gemMesh });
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
  // 7. 实时帧循环（R7 动态呼吸，全程零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.45,
    duskFactor: 0.5,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.14,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.44);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.14;

    // 7a. 宫廷立式高烛台 20 支独立烛焰柔和摇曳（低晕克制防过曝）
    const nightWarm = 0.9 + indoorEnv.duskFactor * 0.18 + indoorEnv.nightFactor * 0.24;
    for (let i = 0; i < customCandleFlames.length; i++) {
      const cf = customCandleFlames[i];
      const flk = 0.9 + 0.12 * Math.sin(elapsed * 10.2 + cf.phase) + 0.05 * Math.cos(elapsed * 16.4 + cf.phase);
      const sx = 0.94 + 0.08 * Math.cos(elapsed * 7.8 + cf.phase);
      cf.flame.scale.set(sx, flk * (cf.isCenter ? 1.06 : 0.94), sx);
      cf.haloMat.opacity = Math.min(0.24, 0.18 * nightWarm * flk);
      const hSc = (cf.isCenter ? 0.28 : 0.24) * (0.94 + 0.08 * flk);
      cf.halo.scale.set(hSc, hSc, 1);
    }

    // 7b. 水晶酒桶冰芒与烛台水晶垂饰轻盈微光
    for (let i = 0; i < crystalShimmerMeshes.length; i++) {
      const cs = crystalShimmerMeshes[i];
      if (cs.isGlow) {
        const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.4 + cs.phase) + interState.ledgerPulse * 0.65;
        cs.mat.opacity = Math.min(0.32, 0.16 * pulse);
      } else {
        cs.mesh.rotation.y = elapsed * 0.35 + cs.phase;
      }
    }
    mats.crystal.emissiveIntensity = 0.11 + 0.05 * Math.sin(elapsed * 2.8) + interState.ledgerPulse * 0.24;

    // 7c. 掀盖式银质覆菜钟罩平滑 3D 开合动画 + 热菜香气雾气轻升
    const targetOpen = interState.clocheOpen ? 1.0 : 0.0;
    interState.clocheAnim += (targetOpen - interState.clocheAnim) * Math.min(1, safeDt * 5.2);
    const oa = interState.clocheAnim;
    heroCloche.lidPivot.position.set(-oa * 0.16, 0.03 + oa * 0.21, -oa * 0.06);
    heroCloche.lidPivot.rotation.z = oa * 0.46;

    for (let i = 0; i < heroCloche.steamWisps.length; i++) {
      const sw = heroCloche.steamWisps[i];
      const cyc = (elapsed * (0.28 + oa * 0.14) + sw.phase) % 1.0;
      sw.sprite.position.y = 0.1 + cyc * (0.28 + oa * 0.22);
      sw.sprite.position.x = (i - 1.5) * 0.035 + Math.sin(elapsed * 1.6 + sw.phase) * 0.03;
      const wSc = 0.11 + cyc * (0.14 + oa * 0.08);
      sw.sprite.scale.set(wSc, wSc * 1.35, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.12 + oa * 0.24 + interState.clochePulse * 0.18);
    }

    // 7d. 巴洛克油画灯条、浮光尘、花艺茶具与近距淡显地标更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.5;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.9);
      if (im.gem) {
        const dist = Math.hypot(px - im.x, pz - im.z);
        const prox = THREE.MathUtils.clamp((1.85 - dist) / 0.8, 0, 1);
        im.gem.visible = prox > 0.02;
        if (im.gem.visible && im.gem.material) {
          im.gem.material.opacity *= prox;
        }
      }
    }

    // 7e. 两处微交互光脉动平滑衰减
    if (interState.clochePulse > 0.001) {
      interState.clochePulse = Math.max(0, interState.clochePulse - safeDt * 0.72);
      const p = Math.sin(interState.clochePulse * Math.PI);
      clocheGlowMat.opacity = p * 0.46;
      const sc = 1.1 + (1.0 - interState.clochePulse) * 0.45;
      clocheGlow.scale.set(sc, sc * 0.85, 1);
    } else if (clocheGlowMat.opacity > 0) {
      clocheGlowMat.opacity = 0;
    }

    if (interState.ledgerPulse > 0.001) {
      interState.ledgerPulse = Math.max(0, interState.ledgerPulse - safeDt * 0.72);
      const p = Math.sin(interState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.48;
      const sc = 1.1 + (1.0 - interState.ledgerPulse) * 0.42;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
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
