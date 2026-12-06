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

  // 与 dining.js 长宴红木餐桌完全对齐的桌面基准常量（精准校准至 TABLE_CZ = -1.10 与 0.78m 标准宴会桌高）
  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const TABLE_CZ = -1.10;
  const TABLE_H = 0.78;
  const CLOTH_Y = TABLE_H + 0.018;  // 0.798m（丝缎桌布顶面）
  const RUNNER_Y = TABLE_H + 0.028; // 0.808m（中轴皇家蓝桌旗顶面，与 dining.js 严格同步）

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

    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 24, 28, 144, 200, {
        size: 11,
        lineHeight: 20,
        lines: 5,
        color: '#473628',
        titleColor: '#7f1d28',
        accentColor: '#d4aa52',
        seed: 628,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: true,
        sealColor: '#9f1d2c',
      });
    } else {
      g.fillStyle = '#d4aa52';
      g.fillRect(46, 72, 100, 2);
      g.fillStyle = '#473628';
      for (let r = 0; r < 5; r++) {
        const y = 96 + r * 22;
        const w = r % 2 === 0 ? 108 : 80;
        g.fillRect(96 - w * 0.5, y, w, 3);
      }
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
      color: 0xf1e4ca,
      emissive: new THREE.Color(0x2b1806),
      emissiveIntensity: 0.04,
      roughness: 0.68,
    })),
    grapePurple: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x521d6b,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })),
    grapeGreen: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x89b35b,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.6,
      clearcoatRoughness: 0.24,
    })),
    peach: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf29f7c,
      roughness: 0.56,
      metalness: 0.0,
    })),
    pear: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9c264,
      roughness: 0.36,
      metalness: 0.02,
    })),
    appleRed: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xa62034,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    })),
    citrus: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe69538,
      roughness: 0.42,
      metalness: 0.0,
    })),
    fruitStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b311d,
      roughness: 0.82,
    })),
    bayLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6c4a,
      roughness: 0.54,
      metalness: 0.04,
    })),
    cardBack: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5ecd6,
      roughness: 0.74,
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

  function createFiveBranchCrystalCandelabra({ scale = 1.0, seed = 1, withShadow = true } = {}) {
    const cg = new THREE.Group();

    const stem = new THREE.Mesh(candBaseGeo, mats.gold);
    stem.castShadow = true;
    cg.add(stem);

    // 底座接触阴影（紧贴丝缎桌布/桌旗；立式高烛台柱顶调用时传 withShadow: false 消除悬空黑影）
    if (withShadow) {
      cg.add(H.createContactShadowDecal(tracker, {
        w: 0.32,
        d: 0.32,
        opacity: 0.34,
        y: 0.004,
      }));
    }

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
      const hScale = bs.isCenter ? 1.06 : (0.86 + ((seed + i * 3) % 4) * 0.055);
      const waxH = 0.21 * hScale;
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, bs.z);
      const wax = new THREE.Mesh(candWaxGeo, mats.wax);
      wax.scale.set(1.0, hScale, 1.0);
      wax.position.set(bs.x, bs.y + 0.02 + waxH * 0.5, bs.z);

      const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: bs.isCenter ? 0xf6c96c : 0xe88a2e,
        emissive: new THREE.Color(bs.isCenter ? 0xf5b84c : 0xe67c22),
        emissiveIntensity: bs.isCenter ? 1.10 : 1.00,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }));
      const flame = new THREE.Mesh(candFlameGeo, flameMat);
      const flameY = bs.y + 0.02 + waxH;
      flame.position.set(bs.x, flameY, bs.z);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffa848,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bs.x, flameY + 0.055, bs.z);
      halo.scale.set(0.20, 0.20, 1);

      cg.add(cup, wax, flame, halo);
      customCandleFlames.push({
        flame,
        flameMat,
        halo,
        haloMat,
        phase: seed * 2.3 + i * 1.37,
        freq: 8.8 + ((seed + i) % 5) * 0.9,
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

    // 下层搁板 3 层柔和交错哑光暖象牙褶叠桌布 + 细皇家蓝丝带蝴蝶结（柔和软叠彻底告别硬白礼盒感！）+ 银托杯垫
    const shelfZ = style === 'wall' ? depth * 0.48 : 0;
    const linenFoldShape = new THREE.Shape();
    const lw = 0.195;
    const ld = 0.132;
    const lr = 0.046;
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
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 3,
      curveSegments: 12,
    }));
    linenLayerGeo.rotateX(Math.PI * 0.5);

    const linenGroup = new THREE.Group();
    linenGroup.position.set(-0.32, 0.226, shelfZ);
    const layerOffsets = [
      { dy: 0.009, dx: 0.0, dz: 0.0, ry: 0.06, sc: 1.02 },
      { dy: 0.036, dx: 0.008, dz: -0.006, ry: -0.08, sc: 0.98 },
      { dy: 0.062, dx: -0.006, dz: 0.005, ry: 0.05, sc: 0.94 },
    ];
    for (let li = 0; li < layerOffsets.length; li++) {
      const lo = layerOffsets[li];
      const fold = new THREE.Mesh(linenLayerGeo, mats.matteLinen);
      fold.position.set(lo.dx, lo.dy + 0.012, lo.dz);
      fold.rotation.y = lo.ry;
      fold.scale.set(lo.sc, 1.0, lo.sc);
      linenGroup.add(fold);
    }
    // 纤细皇家蓝丝绒束带与小巧双环蝴蝶结
    const ribbonTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.006, ld * 2 + 0.022)), mats.royalSilk);
    ribbonTop.position.set(0, 0.088, 0);
    const ribbonSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.084, 0.006)), mats.royalSilk);
    ribbonSideF.position.set(0, 0.044, ld + 0.010);
    const ribbonSideB = ribbonSideF.clone();
    ribbonSideB.position.z = -(ld + 0.010);
    const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 10, 8)), mats.royalSilk);
    bowKnot.scale.set(1.15, 0.68, 0.85);
    bowKnot.position.set(0, 0.095, 0);
    const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.025, 0.0065, 6, 14));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(bowLoopGeo, mats.royalSilk);
      loop.scale.set(1.22, 0.62, 0.78);
      loop.position.set(side * 0.028, 0.098, 0);
      loop.rotation.set(0.30, side * 0.24, -side * 0.22);
      linenGroup.add(loop);
    }
    linenGroup.add(ribbonTop, ribbonSideF, ribbonSideB, bowKnot);
    cg.add(linenGroup);

    // 搁板另一侧银质侍酒托盘（厚 0.012m，底面精准坐落搁板顶面 0.226m，0mm 悬空）
    if (width >= 1.85) {
      const lowerTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.15, 0.012, 22)), mats.silverMirror);
      lowerTray.position.set(0.32, 0.232, shelfZ);
      const lowerTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.005, 6, 22)), mats.gold);
      lowerTrayRim.rotation.x = Math.PI * 0.5;
      lowerTrayRim.position.set(0.32, 0.238, shelfZ);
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

    // 大理石嵌板顶面精确位于 height + 0.002m
    return { group: cg, surfaceY: height + 0.002 };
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
      // 严密坐落于银盘内底红酒酱汁上方（彻底消除旧版斜切角穿透银盘与大理石台面 10mm 问题）
      sliceG.position.set(-0.072 + s * 0.036, 0.044 + (s % 2) * 0.004, -0.012 + (s - 2) * 0.006);
      sliceG.rotation.set(0.24, 0.14 * (s - 2), -0.32);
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
  // R6 次级微细节子组件：立体 3D 宫廷丰饶果盘 & 厚实实体 3D 层瓣白玫瑰果艺盆（严禁任何 alpha 纸片草叶！）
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

  // 厚实 3D 实体立体月桂/银叶几何体（带倒角实体厚度与优雅外弯弧度，零 alpha 裁切、零纸片锯齿！）
  const curvedLeafGeo = (() => {
    const ls = new THREE.Shape();
    ls.moveTo(0, 0);
    ls.quadraticCurveTo(0.026, 0.032, 0.020, 0.078);
    ls.quadraticCurveTo(0.009, 0.106, 0, 0.118);
    ls.quadraticCurveTo(-0.009, 0.106, -0.020, 0.078);
    ls.quadraticCurveTo(-0.026, 0.032, 0, 0);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(ls, {
      depth: 0.0045,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 8,
    }));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const t = Math.max(0, Math.min(1, py / 0.118));
      pos.setZ(i, pz + Math.sin(t * Math.PI) * 0.018 - Math.abs(px) * 0.12 - t * t * 0.022);
    }
    geo.computeVertexNormals();
    return geo;
  })();

  // 立体 3D 宫廷水果共享几何体（饱满葡萄珠、圆润蜜桃、香槟雪梨、脆苹果、木质果梗）
  const grapeBerryGeo = tracker.geo(new THREE.SphereGeometry(0.0145, 10, 8));
  const peachFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.039, 0.026),
    new THREE.Vector2(0.038, 0.048),
    new THREE.Vector2(0.024, 0.066),
    new THREE.Vector2(0.009, 0.074),
    new THREE.Vector2(0.002, 0.076),
  ], 16));
  const pearFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.031, 0.009),
    new THREE.Vector2(0.037, 0.030),
    new THREE.Vector2(0.030, 0.056),
    new THREE.Vector2(0.019, 0.076),
    new THREE.Vector2(0.014, 0.094),
    new THREE.Vector2(0.002, 0.100),
  ], 16));
  const appleFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.004),
    new THREE.Vector2(0.028, 0.002),
    new THREE.Vector2(0.038, 0.024),
    new THREE.Vector2(0.036, 0.050),
    new THREE.Vector2(0.024, 0.064),
    new THREE.Vector2(0.002, 0.058),
  ], 16));
  const citrusGeo = tracker.geo(new THREE.SphereGeometry(0.027, 12, 10));
  const stemMiniGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0032, 0.022, 6));

  function createGrapeCluster(matGrape, count = 15, scale = 1.0) {
    const gg = new THREE.Group();
    const layers = [
      { y: 0.0, r: 0.022, n: 6 },
      { y: -0.020, r: 0.018, n: 5 },
      { y: -0.038, r: 0.012, n: 3 },
      { y: -0.054, r: 0.0, n: 1 },
    ];
    let made = 0;
    for (let li = 0; li < layers.length && made < count; li++) {
      const ly = layers[li];
      for (let k = 0; k < ly.n && made < count; k++) {
        const a = (k / Math.max(1, ly.n)) * Math.PI * 2 + li * 0.55;
        const berry = new THREE.Mesh(grapeBerryGeo, matGrape);
        berry.position.set(Math.cos(a) * ly.r, ly.y, Math.sin(a) * ly.r);
        berry.scale.set(1.0, 1.12, 1.0);
        gg.add(berry);
        made++;
      }
    }
    const stem = new THREE.Mesh(stemMiniGeo, mats.fruitStem);
    stem.position.set(0, 0.018, 0);
    stem.rotation.z = 0.28;
    gg.add(stem);
    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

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

  // 青花雪瓷长形立体花果盆（100% 实体 3D 层瓣白玫瑰 + 厚实立体 3D 银叶 + 立体葡萄/蜜桃小果，彻底零 alpha 纸片！）
  function createElongatedFloralBasin({ width = 0.46, depth = 0.20, scale = 1.0, seed = 13 } = {}) {
    const fg = new THREE.Group();
    fg.name = 'dining_props_porcelain_floral_basin';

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
    // 盆内圆润立体苔绿花泥托垫（完全实体，杜绝透空与碎叶卡片）
    const mossMound = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.11, 14, 10)),
      mats.bayLeaf
    );
    mossMound.scale.set(width / 0.26, 0.32, depth / 0.26);
    mossMound.position.y = 0.105;
    fg.add(bowl, lipGold, mossMound);

    fg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.08,
      d: depth + 0.08,
      opacity: 0.30,
      y: 0.003,
    }));

    const bloomCrown = new THREE.Group();
    bloomCrown.position.y = 0.120;
    // 7 朵饱满立体 3D 层瓣白玫瑰/香槟浅粉玫瑰
    const roseCount = 7;
    for (let i = 0; i < roseCount; i++) {
      const t = (i / (roseCount - 1)) - 0.5;
      const rx = t * width * 0.62;
      const rz = (i % 2 === 0 ? 1 : -1) * depth * 0.15;
      const ry = 0.025 + (1 - Math.abs(t * 2)) * 0.048;
      const sc = 0.90 + (1 - Math.abs(t * 2)) * 0.24;
      const rose = createLayeredRoseRosette(sc, i % 3 === 1);
      rose.position.set(rx, ry, rz);
      rose.rotation.set(rz * 1.1, i * 0.9 + seed, -t * 0.32);
      bloomCrown.add(rose);
    }
    // 两侧垂挂小串立体青玉白葡萄与点缀金柑，丰富贵族宴会质感
    const miniClusterL = createGrapeCluster(seed % 2 === 0 ? mats.grapeGreen : mats.grapePurple, 8, 0.72);
    miniClusterL.position.set(-width * 0.38, 0.02, depth * 0.22);
    miniClusterL.rotation.set(0.55, 0.3, 0.52);
    const miniClusterR = createGrapeCluster(seed % 2 === 0 ? mats.grapePurple : mats.grapeGreen, 8, 0.72);
    miniClusterR.position.set(width * 0.38, 0.02, -depth * 0.18);
    miniClusterR.rotation.set(-0.48, -0.4, -0.52);
    bloomCrown.add(miniClusterL, miniClusterR);

    // 10 片厚实 3D 实体弧弯银叶环绕托衬花冠（零锯齿、零 alpha 卡片）
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.silverLeaf : mats.bayLeaf);
      lf.position.set(Math.cos(a) * width * 0.30, 0.012, Math.sin(a) * depth * 0.32);
      lf.rotation.set(0.92, -a + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.86);
      bloomCrown.add(lf);
    }
    fg.add(bloomCrown);

    if (scale !== 1.0) fg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bloomCrown.rotation.z = Math.sin(elapsed * 1.05 + seed) * 0.008;
    });
    return fg;
  }

  // 镀金雕花高脚 3D 宫廷丰饶果盘工厂（彻底替换沙拉碗锯齿碎叶，每座差异化配色组合与角度！）
  const compoteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.080, 0.018),
    new THREE.Vector2(0.032, 0.056),
    new THREE.Vector2(0.046, 0.086),
    new THREE.Vector2(0.146, 0.132),
    new THREE.Vector2(0.166, 0.158),
    new THREE.Vector2(0.152, 0.164),
    new THREE.Vector2(0.110, 0.112),
  ], 24));
  const compoteBeadGeo = tracker.geo(new THREE.SphereGeometry(0.0075, 8, 6));

  function createRoyalFruitCompote(variantIdx = 0) {
    const cg = new THREE.Group();
    cg.name = `dining_props_royal_fruit_compote_${variantIdx}`;
    const bowl = new THREE.Mesh(compoteGeo, mats.gold);
    cg.add(bowl);
    // 碗沿 14 颗雕花鎏金连珠
    for (let b = 0; b < 14; b++) {
      const a = (b / 14) * Math.PI * 2;
      const bead = new THREE.Mesh(compoteBeadGeo, mats.gold);
      bead.position.set(Math.cos(a) * 0.162, 0.159, Math.sin(a) * 0.162);
      cg.add(bead);
    }
    cg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.30, y: 0.003 }));

    // 碗内底部厚实 3D 实体月桂叶盘衬（零 alpha 纸片！）
    const leafRing = new THREE.Group();
    leafRing.position.y = 0.146;
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + variantIdx * 0.4;
      const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.bayLeaf : mats.silverLeaf);
      lf.position.set(Math.cos(a) * 0.105, 0.0, Math.sin(a) * 0.105);
      lf.rotation.set(1.08, -a + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.88);
      leafRing.add(lf);
    }
    cg.add(leafRing);

    // 立体 3D 宫廷丰饶水果堆叠（3 座采用不同配色、组合与偏角破除克隆）
    const fruitPile = new THREE.Group();
    fruitPile.position.y = 0.132;
    fruitPile.rotation.y = variantIdx * 1.15;

    // 底层主果：圆润蜜桃 + 黄金雪梨 + 红宝石苹果 / 金柑
    const mainSpecs = variantIdx === 0
      ? [
          { geo: peachFruitGeo, mat: mats.peach, x: -0.056, y: 0.008, z: 0.036, rx: 0.18, rz: 0.22 },
          { geo: pearFruitGeo, mat: mats.pear, x: 0.050, y: 0.004, z: 0.025, rx: -0.12, rz: -0.24 },
          { geo: appleFruitGeo, mat: mats.appleRed, x: -0.006, y: 0.010, z: -0.055, rx: -0.14, rz: 0.08 },
          { geo: peachFruitGeo, mat: mats.peach, x: 0.010, y: 0.052, z: -0.006, rx: 0.08, rz: -0.10 },
        ]
      : variantIdx === 1
        ? [
            { geo: appleFruitGeo, mat: mats.appleRed, x: -0.052, y: 0.008, z: 0.028, rx: 0.16, rz: 0.18 },
            { geo: peachFruitGeo, mat: mats.peach, x: 0.052, y: 0.010, z: 0.032, rx: 0.12, rz: -0.16 },
            { geo: pearFruitGeo, mat: mats.pear, x: 0.004, y: 0.012, z: -0.048, rx: -0.20, rz: 0.14 },
            { geo: pearFruitGeo, mat: mats.pear, x: -0.008, y: 0.046, z: 0.005, rx: 0.15, rz: 0.22 },
          ]
        : [
            { geo: pearFruitGeo, mat: mats.pear, x: -0.050, y: 0.006, z: -0.022, rx: -0.15, rz: 0.22 },
            { geo: appleFruitGeo, mat: mats.appleRed, x: 0.052, y: 0.008, z: -0.025, rx: -0.10, rz: -0.18 },
            { geo: peachFruitGeo, mat: mats.peach, x: 0.0, y: 0.010, z: 0.052, rx: 0.22, rz: 0.05 },
            { geo: appleFruitGeo, mat: mats.appleRed, x: 0.008, y: 0.054, z: -0.005, rx: -0.08, rz: 0.10 },
          ];

    for (let m = 0; m < mainSpecs.length; m++) {
      const ms = mainSpecs[m];
      const fMesh = new THREE.Mesh(ms.geo, ms.mat);
      fMesh.position.set(ms.x, ms.y, ms.z);
      fMesh.rotation.set(ms.rx, m * 1.3, ms.rz);
      const st = new THREE.Mesh(stemMiniGeo, mats.fruitStem);
      st.position.set(0, ms.geo === pearFruitGeo ? 0.104 : 0.072, 0);
      st.rotation.z = 0.2;
      fMesh.add(st);
      fruitPile.add(fMesh);
    }

    // 2 颗饱满琥珀金柑点缀空隙
    for (let c = 0; c < 2; c++) {
      const cit = new THREE.Mesh(citrusGeo, mats.citrus);
      cit.scale.set(1.04, 0.90, 1.04);
      cit.position.set(c === 0 ? -0.068 : 0.066, 0.028, c === 0 ? -0.044 : 0.042);
      fruitPile.add(cit);
    }

    // 双色立体葡萄串优雅垂挂碗沿（紫水晶黑提 + 翡翠青玉白提）
    const primaryGrape = variantIdx === 1 ? mats.grapeGreen : mats.grapePurple;
    const secondaryGrape = variantIdx === 1 ? mats.grapePurple : mats.grapeGreen;
    const grapeMain = createGrapeCluster(primaryGrape, 15, 0.96);
    grapeMain.position.set(0.088, 0.052, 0.068);
    grapeMain.rotation.set(0.58, 0.52, -0.45);
    const grapeSub = createGrapeCluster(secondaryGrape, 11, 0.84);
    grapeSub.position.set(-0.084, 0.046, -0.054);
    grapeSub.rotation.set(-0.54, -0.42, 0.48);
    fruitPile.add(grapeMain, grapeSub);

    cg.add(fruitPile);
    return cg;
  }

  // =========================================================================
  // 0. 可逆升级 dining.js 既有几何体（水滴烛火几何体、壁龛双耳花瓶、镀金立体宫廷果盘）
  //    仅对视觉网格做可逆隐藏/替换几何体，dispose() 时 100% 复原，绝不触碰交互与出口！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    // 0a. 柔化 4 座银烛台(24枚)与 2 盏吊灯的硬圆锥火焰：
    //     可逆置换为平滑车削水滴火焰几何体（银烛台不重复挂第二层 Additive 光晕，严防过曝死白！）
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

    const softOuterFlameGeo = makeCenteredTeardropGeo(0.020, 0.115);
    const softInnerFlameGeo = makeCenteredTeardropGeo(0.011, 0.068);
    const softChandFlameGeo = makeCenteredTeardropGeo(0.028, 0.120);
    const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd078,
      transparent: true,
      opacity: 0.12,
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

      // 银烛台 12 支内外火焰（z ≈ -1.44, 校准后 y ∈ [1.15, 2.2]）-> 仅升级平滑水滴曲面，不叠加二次 Additive 光晕
      if (gType === 'ConeGeometry' && Math.abs(tmpPos.z - TABLE_CZ) < 0.28 && tmpPos.y > 1.15 && tmpPos.y < 2.25) {
        if (Math.abs((p.height || 0) - 0.16) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softOuterFlameGeo, addHalo: false });
          return;
        }
        if (Math.abs((p.height || 0) - 0.095) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softInnerFlameGeo, addHalo: false });
          return;
        }
      }

      // 两盏吊灯 20 支硬圆锥烛火（y > 5.5）
      if (gType === 'ConeGeometry' && Math.abs((p.height || 0) - 0.14) < 0.015 && Math.abs((p.radius || 0) - 0.045) < 0.008 && tmpPos.y > 5.5) {
        flameTargets.push({ mesh: obj, geo: softChandFlameGeo, addHalo: true, haloSize: 0.18 });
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

      // 长餐桌既有 3 组中心碗（x = -5.10, -0.22, +5.34, z = -1.36）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.12) < 0.01 &&
        Math.abs((p.radiusTop || 0) - 0.16) < 0.01 &&
        Math.abs(tmpPos.y - (RUNNER_Y + 0.06)) < 0.08 &&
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

    // 0b. 可逆替换两座鲜花壁龛：精工青花雪瓷高双耳花瓶 + 100% 立体 3D 层瓣白玫瑰与厚实实体银叶簇（零 alpha 纸片）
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

        const crown = new THREE.Group();
        crown.position.y = 0.72;
        const baseMoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.17, 14, 10)), mats.bayLeaf);
        baseMoss.scale.set(1.15, 0.65, 1.15);
        baseMoss.position.y = 0.07;
        crown.add(baseMoss);

        const rcCoords = [
          [0, 0.24, 0, 1.50],
          [-0.14, 0.16, 0.11, 1.24],
          [0.14, 0.17, 0.10, 1.24],
          [-0.12, 0.14, -0.12, 1.16],
          [0.12, 0.15, -0.11, 1.16],
          [0, 0.10, 0.18, 1.12],
          [0.02, 0.18, -0.15, 1.10],
          [-0.18, 0.08, 0.0, 1.05],
          [0.18, 0.09, 0.0, 1.05],
        ];
        for (let k = 0; k < rcCoords.length; k++) {
          const [rx, ry, rz, rs] = rcCoords[k];
          const rose = createLayeredRoseRosette(rs, k % 2 === 1);
          rose.position.set(rx, ry, rz);
          rose.rotation.set(rz * 1.4, k * 0.9, -rx * 1.4);
          crown.add(rose);
        }
        for (let s = 0; s < 14; s++) {
          const a = (s / 14) * Math.PI * 2 + 0.2;
          const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.silverLeaf : mats.bayLeaf);
          lf.position.set(Math.cos(a) * 0.18, 0.06 + (s % 2) * 0.05, Math.sin(a) * 0.18);
          lf.rotation.set(0.95, -a + Math.PI * 0.5, 0);
          lf.scale.setScalar(1.38);
          crown.add(lf);
        }
        ag.add(crown);
        group.add(ag);
        updaters.push((dt, elapsed) => {
          crown.rotation.z = Math.sin(elapsed * 1.05 + as.seed) * 0.010;
        });
      }
    }

    // 0c. 可逆替换长餐桌 3 组中心碗：3 座 100% 立体 3D 镀金雕花宫廷丰饶果盘（立体葡萄串/蜜桃/雪梨/苹果/实体月桂叶，零纸片草叶！）
    if (tableCenterpieceGroups.size > 0) {
      let cpIdx = 0;
      tableCenterpieceGroups.forEach((origGroup) => {
        hideTemporarily(origGroup);
        origGroup.getWorldPosition(tmpPos);
        const compote = createRoyalFruitCompote(cpIdx);
        compote.position.copy(tmpPos);
        group.add(compote);
        cpIdx++;
      });
    }
  }

  // =========================================================================
  // 1. 布置长宴餐桌新增英雄器物与微细节（全部精确对齐 CAD 防碰撞坐标，最小水平净距 >= 0.10m！）
  // =========================================================================
  // 1a. 餐桌东段精美水晶醒酒器与高脚杯双杯组（x = +5.08, z = TABLE_CZ + 0.52，距桌布前缘留足 8cm 安全边且避开烛台/果盘/摇铃 >= 0.14m）
  const tableCarafe = createCrystalWineChillerArray({ includeBucket: false, glasses: 2, scale: 0.76 });
  tableCarafe.name = 'dining_props_east_carafe';
  tableCarafe.position.set(5.08, CLOTH_Y, TABLE_CZ + 0.52);
  tableCarafe.rotation.y = -0.25;
  group.add(tableCarafe);

  // 1b. 餐桌前缘空位两座青花雪瓷长形立体花果盆（-4.08 与 +3.58 @ z = TABLE_CZ + 0.54，严格避开横向蓝金桌带，零纸片、零碰撞）
  const tableFloralWest = createElongatedFloralBasin({ width: 0.44, depth: 0.19, scale: 0.90, seed: 19 });
  tableFloralWest.position.set(-4.08, CLOTH_Y, TABLE_CZ + 0.54);
  const tableFloralEast = createElongatedFloralBasin({ width: 0.44, depth: 0.19, scale: 0.90, seed: 29 });
  tableFloralEast.position.set(3.58, CLOTH_Y, TABLE_CZ + 0.54);
  group.add(tableFloralWest, tableFloralEast);

  // 1c. 餐桌前缘 4 组立体双层斜折皇家蓝锦缎折巾 + 鎏金餐巾环 + 带顶脊折角的 A 字形立式菜单名牌（彻底取代方块餐巾与单纸片！）
  const flatNapkinShape = new THREE.Shape();
  flatNapkinShape.moveTo(-0.062, -0.044);
  flatNapkinShape.lineTo(0.062, -0.044);
  flatNapkinShape.quadraticCurveTo(0.070, -0.044, 0.070, -0.035);
  flatNapkinShape.lineTo(0.070, 0.035);
  flatNapkinShape.quadraticCurveTo(0.070, 0.044, 0.062, 0.044);
  flatNapkinShape.lineTo(-0.062, 0.044);
  flatNapkinShape.quadraticCurveTo(-0.070, 0.044, -0.070, 0.035);
  flatNapkinShape.lineTo(-0.070, -0.035);
  flatNapkinShape.quadraticCurveTo(-0.070, -0.044, -0.062, -0.044);
  flatNapkinShape.closePath();
  const flatNapkinGeo = tracker.geo(new THREE.ExtrudeGeometry(flatNapkinShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  flatNapkinGeo.rotateX(Math.PI * 0.5);

  const foldPocketShape = new THREE.Shape();
  foldPocketShape.moveTo(-0.058, -0.036);
  foldPocketShape.lineTo(0.058, -0.036);
  foldPocketShape.lineTo(0.058, 0.008);
  foldPocketShape.lineTo(-0.058, 0.032);
  foldPocketShape.closePath();
  const foldPocketGeo = tracker.geo(new THREE.ExtrudeGeometry(foldPocketShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 2,
  }));
  foldPocketGeo.rotateX(Math.PI * 0.5);

  const napRingGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.005, 8, 18));
  const tentFaceGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.108, 0.004));
  const tentRidgeGeo = tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0032, 0.090, 8));
  tentRidgeGeo.rotateZ(Math.PI * 0.5);

  // 严格摆在烛台与果盘正前方的宽阔纯白桌布净空带（z = TABLE_CZ + 0.58），完全避开 3 条横向蓝金桌带与全部银罩/甜点架/烛台（净距 >= 0.18m！）
  const frontPlaceXs = [-1.00, -0.22, 1.68, 4.54];

  for (let i = 0; i < frontPlaceXs.length; i++) {
    const px = frontPlaceXs[i];
    const ng = new THREE.Group();
    ng.name = `dining_props_front_napkin_card_${i}`;
    ng.position.set(px, CLOTH_Y, TABLE_CZ + 0.58);

    // 立体双层斜折皇家蓝锦缎餐巾 + 鎏金镶边与雕花餐巾环
    const napBase = new THREE.Mesh(flatNapkinGeo, mats.royalSilk);
    napBase.position.set(-0.042, 0.013, 0.004);
    const napFlap = new THREE.Mesh(foldPocketGeo, mats.royalSilk);
    napFlap.position.set(-0.040, 0.024, 0.0);
    napFlap.rotation.z = -0.07;
    const napTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.114, 0.003, 0.0055)), mats.gold);
    napTrim.position.set(-0.040, 0.026, 0.018);
    napTrim.rotation.y = 0.20;
    const nRing = new THREE.Mesh(napRingGeo, mats.gold);
    nRing.rotation.y = Math.PI * 0.5;
    nRing.scale.set(1.24, 0.50, 1.0);
    nRing.position.set(-0.042, 0.016, 0.004);

    // 带顶脊折角的 A 字形立体人字名牌（前印刷面 + 后支撑面 + 顶脊圆折，补偿倾角底缘 +0.002m 做到 0mm 坐落零下陷）
    const tentCard = new THREE.Group();
    tentCard.position.set(0.088, 0.0, -0.006);
    tentCard.rotation.y = -0.26 + (i % 2) * 0.14;
    const tilt = 0.28;
    const halfSpan = Math.sin(tilt) * 0.054;
    const cardH = Math.cos(tilt) * 0.108;
    const cardLiftY = 0.002;
    const frontFace = new THREE.Mesh(tentFaceGeo, mats.menuCard);
    frontFace.position.set(0, cardH * 0.5 + cardLiftY, halfSpan);
    frontFace.rotation.x = -tilt;
    const backFace = new THREE.Mesh(tentFaceGeo, mats.cardBack);
    backFace.position.set(0, cardH * 0.5 + cardLiftY, -halfSpan);
    backFace.rotation.x = tilt;
    const topRidge = new THREE.Mesh(tentRidgeGeo, mats.gold);
    topRidge.position.set(0, cardH + cardLiftY + 0.001, 0);
    tentCard.add(frontFace, backFace, topRidge);

    ng.add(napBase, napFlap, napTrim, nRing, tentCard);
    ng.add(H.createContactShadowDecal(tracker, { w: 0.27, d: 0.16, opacity: 0.24, y: 0.003 }));
    group.add(ng);
  }

  // =========================================================================
  // 2. 布置三座胡桃木雕花传菜侍酒边台（严格位于 walkBounds 通道之外，零阻塞、零侵入椅前红毯视野！）
  // =========================================================================

  // 2A. 西前沿对称内收·传菜银罩与餐后茶叙英雄边台（x = -4.95, z = +3.02, w = 1.98, d = 0.66, h = 0.76；彻底避开前景左蓝窗帘并留 8m 中央红毯主道！）
  const servingCredenza = createCarvedCredenza({
    width: 1.98,
    depth: 0.66,
    height: 0.76,
    style: 'salon',
  });
  servingCredenza.group.name = 'dining_props_serving_credenza';
  servingCredenza.group.position.set(-4.95, 0, 3.02);

  const heroCloche = createHeroSilverCloche();
  heroCloche.group.name = 'dining_props_hero_cloche';
  heroCloche.group.scale.setScalar(0.78);
  heroCloche.group.position.set(-0.42, servingCredenza.surfaceY, 0.0);
  servingCredenza.group.add(heroCloche.group);

  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 1.0,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5,
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(0.42, servingCredenza.surfaceY, 0.02);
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
  clocheGlow.position.set(-0.42, servingCredenza.surfaceY + 0.28, 0.0);
  clocheGlow.scale.set(0.90, 0.76, 1);
  servingCredenza.group.add(clocheGlow);

  group.add(servingCredenza.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
  });

  // 2B. 东前沿对称内收·冰雕水晶酒桶与酒窖年份录侍酒边台（x = +4.95, z = +3.02, w = 1.98, d = 0.66, h = 0.76，与西侧完全镜像对称！）
  const sommelierCredenza = createCarvedCredenza({
    width: 1.98,
    depth: 0.66,
    height: 0.76,
    style: 'salon',
  });
  sommelierCredenza.group.name = 'dining_props_sommelier_credenza';
  sommelierCredenza.group.position.set(4.95, 0, 3.02);

  const heroWineChiller = createCrystalWineChillerArray({
    includeBucket: true,
    glasses: 4,
    scale: 0.88,
  });
  heroWineChiller.name = 'dining_props_hero_wine_chiller';
  heroWineChiller.position.set(-0.38, sommelierCredenza.surfaceY, 0.0);
  sommelierCredenza.group.add(heroWineChiller);

  const cellarLedgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 11,
    withShadow: true,
  });
  cellarLedgerBooks.name = 'dining_props_cellar_ledger';
  cellarLedgerBooks.position.set(0.28, sommelierCredenza.surfaceY + 0.003, -0.01);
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
  ledgerGlow.position.set(0.36, sommelierCredenza.surfaceY + 0.30, 0.02);
  ledgerGlow.scale.set(0.92, 0.78, 1);
  sommelierCredenza.group.add(ledgerGlow);

  group.add(sommelierCredenza.group);
  updaters.push((dt, elapsed) => {
    cellarLedgerBooks.update(elapsed);
  });

  // 2C. 后墙纹章挂毯下方·极简雅致大理石靠墙玄关台（前移至 BACK_Z + 0.42 = -4.68 彻底净避护墙板腰线 -4.76，零穿墙！）
  const backCredenza = createCarvedCredenza({
    width: 1.72,
    depth: 0.46,
    height: 0.78,
    style: 'wall',
  });
  backCredenza.group.position.set(3.5, 0, BACK_Z + 0.42);

  const backFloralBasin = createElongatedFloralBasin({ width: 0.54, depth: 0.21, scale: 0.90, seed: 37 });
  backFloralBasin.position.set(0.0, backCredenza.surfaceY, 0.23);
  backCredenza.group.add(backFloralBasin);

  const slimStickGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.038, 0.016),
    new THREE.Vector2(0.014, 0.050),
    new THREE.Vector2(0.020, 0.130),
    new THREE.Vector2(0.012, 0.205),
    new THREE.Vector2(0.032, 0.232),
    new THREE.Vector2(0.020, 0.242),
  ], 14));
  for (const side of [-1, 1]) {
    const stick = new THREE.Mesh(slimStickGeo, mats.gold);
    stick.position.set(side * 0.52, backCredenza.surfaceY, 0.23);
    const taper = new THREE.Mesh(candWaxGeo, mats.wax);
    taper.scale.set(0.80, 0.72, 0.80);
    taper.position.set(side * 0.52, backCredenza.surfaceY + 0.312, 0.23);
    backCredenza.group.add(stick, taper);
  }
  group.add(backCredenza.group);

  // =========================================================================
  // 3. 7 幅巴洛克描金油画（H.createOrnateFramePainting，7 幅全去重严选古典油画/先祖肖像/星图海景，零重复、零壁柱擦边！）
  // =========================================================================
  const paintingSpecs = [
    // 后墙百年酒柜正上方空墙（x=10.6, cabTop=4.61）-> painting_gallery_alpine（北境雪峰横幅）
    { x: 10.6, y: 6.26, z: BACK_Z + 0.16, rotY: 0, w: 2.12, h: 1.38, subject: 'alpine', seed: 1 },
    // 后墙西鲜花壁龛正上方空墙（x=-11.6, alcoveTop=4.62）-> painting_gallery_stilllife（偶数 seed，丰饶静物油画）
    { x: -11.6, y: 6.24, z: BACK_Z + 0.16, rotY: 0, w: 1.84, h: 1.32, subject: 'stilllife', seed: 6 },
    // 后墙最西翼与最东翼窄跨（壁柱 ±13.6 外侧）-> 收宽至 1.12m，净避壁柱外缘 >= 0.09m 雅致留白
    { x: -14.66, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.12, h: 1.48, subject: 'portrait', seed: 1 },
    { x: 14.66, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.12, h: 1.48, subject: 'portrait', seed: 2 },
    // 西墙南北两侧空墙段 -> painting_gallery_starchart（皇家蓝金古典星图） / painting_gallery_seascape（北境海景）
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: 3.22, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'starchart', seed: 5 },
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: -3.48, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'seascape', seed: 4 },
    // 东墙南侧空墙段 -> portrait_duke_3（维斯特利亚先祖竖幅油画肖像，全 7 幅无一重复且零年龄穿帮）
    { x: HALL_W * 0.5 - 0.16, y: 3.45, z: 2.86, rotY: -Math.PI * 0.5, w: 1.52, h: 1.68, subject: 'portrait', seed: 3 },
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
    if (p.lampMat) {
      p.lampMat.emissiveIntensity = Math.min(1.12, p.lampMat.emissiveIntensity);
    }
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

    const crownCandelabra = createFiveBranchCrystalCandelabra({ scale: 0.94, seed, withShadow: false });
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
      x: -4.95,
      z: 2.22,
      radius: 1.5,
      markerColor: 0xe8c776,
      onInteract(api) {
        interState.clocheOpen = !interState.clocheOpen;
        interState.clochePulse = 1.0;
        const msg = CLOCHE_MENU_NOTES[interState.clocheIdx % CLOCHE_MENU_NOTES.length];
        interState.clocheIdx++;
        if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe29a, intensity: 4.0, x: -5.29, y: 1.25, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'sommelier_cellar_ledger',
      label: '查阅侍酒边台上的公爵酒窖年份录',
      prompt: '按 [E] 查阅侍酒边台上的公爵酒窖年份录',
      x: 4.95,
      z: 2.22,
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
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: 4.95, y: 1.25, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
  ];

  const subtleGoldCol = new THREE.Color(0xdcb868);
  const subtleAccentCol = new THREE.Color(0xfbf0cc);
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0xdcb868,
      radius: 0.56,
      isPortal: false,
    });
    // 默认出生态完全隐退（仅主角极近距 < 1.30m 时柔和显影香槟金微光），悬浮菱晶永久隐藏
    mk.group.position.set(d.x, 0.013, d.z);
    const ringMesh = mk.ring || mk.group.children[0] || null;
    if (ringMesh) {
      ringMesh.position.y = 0.003;
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms) {
        if (ringMesh.material.uniforms.uColor) ringMesh.material.uniforms.uColor.value.copy(subtleGoldCol);
        if (ringMesh.material.uniforms.uAccent) ringMesh.material.uniforms.uAccent.value.copy(subtleAccentCol);
        if (ringMesh.material.uniforms.uOpacity) ringMesh.material.uniforms.uOpacity.value = 0.0;
      }
    }
    const gemMesh = mk.gem || mk.group.children[1] || null;
    if (gemMesh) gemMesh.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, ring: ringMesh, gem: gemMesh });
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

    // 7a. 宫廷立式高烛台 20 支独立烛焰柔和摇曳（emissiveIntensity 严格 <= 1.22，低晕防过曝）
    const nightWarm = 0.88 + indoorEnv.duskFactor * 0.14 + indoorEnv.nightFactor * 0.20;
    for (let i = 0; i < customCandleFlames.length; i++) {
      const cf = customCandleFlames[i];
      const fRate = cf.freq || 10.2;
      const flk = 0.91 + 0.10 * Math.sin(elapsed * fRate + cf.phase) + 0.04 * Math.cos(elapsed * (fRate * 1.55) + cf.phase);
      const sx = 0.94 + 0.07 * Math.cos(elapsed * 7.6 + cf.phase);
      cf.flame.scale.set(sx, flk * (cf.isCenter ? 1.04 : 0.94), sx);
      if (cf.flameMat) {
        cf.flameMat.emissiveIntensity = Math.min(1.22, (cf.isCenter ? 1.08 : 0.98) * (0.94 + 0.06 * flk));
      }
      cf.haloMat.opacity = Math.min(0.15, 0.11 * nightWarm * flk);
      const hSc = (cf.isCenter ? 0.22 : 0.18) * (0.94 + 0.07 * flk);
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

    // 7d. 巴洛克油画灯条（严控自发光 <= 1.15 防过曝）、浮光尘、花艺茶具与极近距(<1.30m)香槟金地标更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.5, indoorEnv);
      if (paintings[i].lampMat) {
        paintings[i].lampMat.emissiveIntensity = Math.min(1.12, paintings[i].lampMat.emissiveIntensity);
      }
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 0.0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 2.02;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      if (im.gem) im.gem.visible = false;
      const dist = Math.hypot(px - im.x, pz - im.z);
      if (dist < 1.30) {
        im.mk.update(elapsed + i * 0.9);
        const prox = THREE.MathUtils.clamp((1.30 - dist) / 0.55, 0, 1);
        const smooth = prox * prox * (3 - 2 * prox);
        if (im.ring) {
          im.ring.visible = smooth > 0.01;
          if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
            im.ring.material.uniforms.uOpacity.value = smooth * (0.18 + 0.02 * Math.sin(elapsed * 2.4));
          }
        }
      } else if (im.ring) {
        im.ring.visible = false;
        if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
          im.ring.material.uniforms.uOpacity.value = 0.0;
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
