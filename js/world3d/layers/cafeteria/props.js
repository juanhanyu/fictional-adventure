/**
 * js/world3d/layers/cafeteria/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院长厅食堂（cafeteria）— 英雄器物、生活烟火气、低模火焰精修与原著 [E] 微交互层（Props Layer）
 *
 * 设计契约（严格零 import，纯 LF，只增不减，零新增 PointLight，全器物接触阴影，无 DOM 安全降级）：
 *   1. 1080p 纠偏专项：
 *      - 扫描基底 built.group，可逆隐藏全部硬边低模圆锥火焰（吊灯蜡烛、壁炉主焰、炉台烛台、长桌烛火），
 *        并在原世界坐标原位替换为 LatheGeometry 水滴柔焰芯 + 暖金柔和光晕，dispose() 100% 复原。
 *      - 餐桌鲜花与窗台香草绿植严守「清爽翠绿 × 雪白 × 冰蓝 × 香草调」，零突兀亮粉红叶簇！
 *   2. R5 英雄级招牌器物组：
 *      - 午后甜点与红茶取餐台（x=2.35, z=-3.30, 顶面 y=0.96）+ 左右中景阳光长餐桌（x=±3.85/+3.35, z=4.15, 顶面 y=0.875）；
 *      - 「学院招牌热咖喱套餐」× 8 份（LatheGeometry 宽边雪瓷深盘 + 蓬松白饭 + 暖琥珀光泽咖喱酱 + 炖菜香草 + 银匙 + 餐巾 + 蜜桃冰茶杯 + 袅袅热气微粒）；
 *      - 「学院人气提拉米苏与午后红茶组」（多层手指饼/马斯卡彭/可可粉分层蛋糕 + 草莓薄荷 + 玻璃甜点罩 + 双层雪瓷托盘 + H.createTeaServiceSet）；
 *      - 4 盏锻铁暖光柱灯（H.createCarvedLanternPost withLight:false）+ 6 盏垂挂黄铜玻璃吊灯（轻柔微晃，零 PointLight）；
 *      - 取餐口后墙描金画框《圣阿斯拉长厅今日特供菜单》（H.createOrnateFramePainting withPointLight:false + 高清程序化 Canvas）。
 *   3. R6 次级微细节与食堂烟火气：
 *      - 餐桌雪白/翠绿小花瓶与 5 处窗台香草盆栽（H.createLayeredFoliageCluster）、桌角课本笔记（H.createDetailedBookstack）、
 *        壁柱蓝金分院小旗（H.createDrapedFabricBanner）、取餐台旁藤编法棍餐篮与散落菜单卡片/暖白微瓣（H.createGroundScatterCluster）。
 *   4. R8 3 处克制西幻轻小说腔 [E] 微交互（与基底全交互/出口/NPC 间距 >= 3.85m，配 H.createFloorMarker 与暖光微粒反馈）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化高清绘制：《圣阿斯拉长厅 · 今日特供菜单》手绘描金黑板画（无 DOM 安全返回 null） */
function createSpecialMenuBoardTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深墨青板岩黑板底衬，带柔和暖粉笔拭痕
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#13242b');
  bg.addColorStop(0.5, '#1a3238');
  bg.addColorStop(1, '#101f24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(248, 244, 232, 0.028)';
    ctx.fillRect((i * 83) % w, (i * 127) % h, 24, 3);
  }

  // 香槟金双线花边与皇家蓝角饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // 顶部皇家蓝金横幅与圣阿斯拉星徽
  ctx.fillStyle = '#1646a8';
  ctx.fillRect(32, 30, w - 64, 52);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 30, w - 64, 52);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ 圣阿斯拉长厅 · 今日特供菜单 ✦', w * 0.5, 56);

  // 四道学院招牌菜品条目
  const items = [
    {
      name: '★ 学院招牌热咖喱套餐',
      desc: '慢炖暖琥珀香料酱 · 配蓬松白饭与银匙',
      price: '4 银币',
      color: '#fdba74',
    },
    {
      name: '★ 午后限定 · 分层提拉米苏',
      desc: '马斯卡彭鲜奶油 · 可可粉 · 佐草莓与鲜薄荷',
      price: '3 银币',
      color: '#fef08a',
    },
    {
      name: '✦ 奶油栗子蘑菇浓汤',
      desc: '现烤蒜香黄油法棍 · 温热暖胃',
      price: '2 银币',
      color: '#e2f2e9',
    },
    {
      name: '✦ 蜜桃冷萃冰茶 / 伯爵热红茶',
      desc: '附雪瓷茶具与午后小块黄油饼干',
      price: '2 银币',
      color: '#bae6fd',
    },
  ];

  ctx.textAlign = 'left';
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const yy = 114 + i * 56;
    ctx.fillStyle = it.color;
    ctx.font = 'bold 19px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(it.name, 42, yy);

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'right';
    ctx.font = 'bold 17px "Microsoft YaHei", sans-serif';
    ctx.fillText(it.price, w - 42, yy);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.84)';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('    ' + it.desc, 44, yy + 22);

    if (i < items.length - 1) {
      ctx.strokeStyle = 'rgba(229, 193, 107, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(42, yy + 36);
      ctx.lineTo(w - 42, yy + 36);
      ctx.stroke();
    }
  }

  // 底部手写暖心小字
  ctx.fillStyle = 'rgba(22, 88, 235, 0.24)';
  ctx.fillRect(36, 326, w - 72, 34);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(36, 326, w - 72, 34);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('午后晴光正暖 · 靠窗长桌与甜点茶座随时欢迎小憩', w * 0.5, 343);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 1080p 审图纠偏专项：可逆探测并隐藏 cafeteria.js 中全部硬边低模圆锥火焰
 * （3 盏吊灯 × 10 蜡烛、大壁炉 3 枚主焰圆锥、壁炉台 2 枚烛焰、4 张长桌烛焰），
 * 在原位替换为精雕 LatheGeometry 水滴暖焰 + 柔光 Halo，dispose() 时 100% 恢复 prevVisible。
 */
function upgradeLowPolyConeFlames(THREE, tracker, built, worldTex, parentGroup, restorers) {
  const upgraded = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return upgraded;
  }

  built.group.updateMatrixWorld(true);
  const targets = [];

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'ConeGeometry') return;
    if (!obj.material || !obj.material.isMeshBasicMaterial) return;
    const p = obj.geometry.parameters || {};
    const radius = p.radius || 0;
    const height = p.height || 0;
    // 识别两类硬边圆锥火焰：蜡烛小焰 (r<=0.06, h<=0.18) 与壁炉大焰 (r∈[0.12,0.34], h∈[0.45,0.90])
    const isCandleCone = radius > 0.01 && radius <= 0.06 && height > 0.05 && height <= 0.18;
    const isHearthCone = radius >= 0.12 && radius <= 0.34 && height >= 0.45 && height <= 0.92;
    if (!isCandleCone && !isHearthCone) return;

    const worldPos = new THREE.Vector3();
    obj.getWorldPosition(worldPos);
    targets.push({ obj, worldPos, isHearth: isHearthCone, radius, height });
  });

  if (targets.length === 0) return upgraded;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const teardropProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.38, 0.34),
    new THREE.Vector2(0.26, 0.62),
    new THREE.Vector2(0.11, 0.85),
    new THREE.Vector2(0.002, 1.0),
  ];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry(teardropProfile, 10));

  const candleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff7d6,
    transparent: true,
    opacity: 0.95,
  }));
  const candleOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc65c,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe48f,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff7828,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const prevVisible = t.obj.visible;
    t.obj.visible = false;
    restorers.push(() => {
      t.obj.visible = prevVisible;
    });

    const rig = new THREE.Group();
    const hostParent = t.obj.parent || parentGroup;
    if (hostParent === t.obj.parent) {
      rig.position.set(t.obj.position.x, t.obj.position.y - t.height * 0.45, t.obj.position.z);
    } else {
      rig.position.set(t.worldPos.x, t.worldPos.y - t.height * 0.45, t.worldPos.z);
    }

    const inner = new THREE.Mesh(teardropGeo, t.isHearth ? hearthInnerMat : candleCoreMat);
    inner.scale.set(t.radius * 1.45, t.height * 0.92, t.radius * 1.45);
    const outer = new THREE.Mesh(teardropGeo, t.isHearth ? hearthOuterMat : candleOuterMat);
    outer.scale.set(t.radius * 2.15, t.height * 1.18, t.radius * 2.15);
    rig.add(inner, outer);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: t.isHearth ? 0xff9b42 : 0xffdf8c,
        transparent: true,
        opacity: t.isHearth ? 0.52 : 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = t.height * 0.48;
      const hs = t.isHearth ? t.height * 1.85 : t.height * 3.6;
      halo.scale.set(hs, hs, 1);
      rig.add(halo);
    }

    hostParent.add(rig);
    if (hostParent !== parentGroup) {
      restorers.push(() => {
        if (rig.parent) rig.parent.remove(rig);
      });
    }
    upgraded.push({
      rig,
      inner,
      outer,
      halo,
      haloMat,
      isHearth: t.isHearth,
      baseR: t.radius,
      baseH: t.height,
      phase: i * 0.87,
    });
  }

  return upgraded;
}

/** 构建单套精雕「学院招牌热咖喱套餐」：宽边雪瓷深盘 + 半侧白饭 + 半侧光泽咖喱酱 + 炖菜香草 + 银匙餐巾 + 蜜桃冰茶 + 袅袅热气 */
function buildHotCurryPlatter(THREE, tracker, H, worldTex, mats, {
  withDrink = true,
  withSteam = true,
  steamCount = 5,
  scale = 1.0,
  seed = 1,
} = {}) {
  const root = new THREE.Group();

  // 紧贴桌面接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.56,
    d: 0.42,
    opacity: 0.28,
    y: 0.003,
    shape: 'oval',
    color: 0x1b1410,
  });
  root.add(shadow);

  // 1. LatheGeometry 宽边雪瓷深盘（底面严格 y = 0.000）
  const dishProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.115, 0.000),
    new THREE.Vector2(0.132, 0.016),
    new THREE.Vector2(0.165, 0.036),
    new THREE.Vector2(0.205, 0.044),
    new THREE.Vector2(0.208, 0.048),
    new THREE.Vector2(0.162, 0.041),
    new THREE.Vector2(0.125, 0.018),
    new THREE.Vector2(0.002, 0.012),
  ];
  const dish = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(dishProfile, 24)), mats.porcelain);
  dish.scale.set(1.16, 1.0, 0.88);
  const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.204, 0.0032, 6, 26)), mats.gold);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.scale.set(1.16, 0.88, 1.0);
  dishRim.position.y = 0.046;
  root.add(dish, dishRim);

  // 2. 半侧浓郁暖琥珀咖喱酱（高光泽 clearcoat 酱汁面）
  const sauceGeo = tracker.geo(new THREE.CylinderGeometry(0.156, 0.132, 0.014, 22));
  const sauce = new THREE.Mesh(sauceGeo, mats.currySauce);
  sauce.scale.set(1.14, 1.0, 0.85);
  sauce.position.set(0.01, 0.024, 0);
  root.add(sauce);

  // 3. 左侧半圆蓬松雪白米饭团（多层柔化球体叠成自然饭堆 + 顶部香草碎）
  const riceGroup = new THREE.Group();
  riceGroup.position.set(-0.072, 0.026, 0);
  const riceMain = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.095, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    mats.fluffyRice
  );
  riceMain.scale.set(0.95, 0.68, 1.18);
  const ricePuffA = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 10, 8)), mats.fluffyRice);
  ricePuffA.position.set(-0.024, 0.032, 0.038);
  ricePuffA.scale.set(1.1, 0.55, 1.0);
  const ricePuffB = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 8)), mats.fluffyRice);
  ricePuffB.position.set(-0.015, 0.034, -0.042);
  ricePuffB.scale.set(1.0, 0.55, 1.1);
  // 一小撮翠绿欧芹叶点缀饭顶
  const herbSprig = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.014, 0)), mats.freshHerb);
  herbSprig.scale.set(1.3, 0.55, 1.1);
  herbSprig.position.set(-0.01, 0.064, 0.005);
  riceGroup.add(riceMain, ricePuffA, ricePuffB, herbSprig);
  root.add(riceGroup);

  // 4. 咖喱酱中精雕小块炖土豆、胡萝卜片、嫩炖肉块与鲜奶油拉花点缀
  const potatoGeo = tracker.geo(new THREE.DodecahedronGeometry(0.020, 0));
  const carrotGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 10));
  const meatGeo = tracker.geo(new THREE.BoxGeometry(0.034, 0.022, 0.028));
  const toppings = [
    { kind: 'potato', x: 0.062, z: -0.045, r: 0.4 },
    { kind: 'potato', x: 0.115, z: 0.028, r: 1.2 },
    { kind: 'carrot', x: 0.075, z: 0.056, r: 0.2 },
    { kind: 'carrot', x: 0.035, z: -0.078, r: -0.3 },
    { kind: 'meat', x: 0.095, z: -0.012, r: 0.5 },
    { kind: 'meat', x: 0.048, z: 0.018, r: -0.6 },
  ];
  for (let i = 0; i < toppings.length; i++) {
    const tp = toppings[i];
    const m = new THREE.Mesh(
      tp.kind === 'potato' ? potatoGeo : tp.kind === 'carrot' ? carrotGeo : meatGeo,
      tp.kind === 'potato' ? mats.potato : tp.kind === 'carrot' ? mats.carrot : mats.stewMeat
    );
    m.position.set(tp.x, 0.033, tp.z);
    m.rotation.set(tp.kind === 'carrot' ? 0.18 : 0.25, tp.r, 0.12);
    root.add(m);
  }
  // 细奶油点缀与香草碎
  const swirlCream = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.004, 6, 14, Math.PI * 1.4)), mats.cream);
  swirlCream.rotation.x = Math.PI * 0.5;
  swirlCream.position.set(0.072, 0.033, 0.008);
  const herbDot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.009, 6, 6)), mats.freshHerb);
  herbDot.scale.set(1.4, 0.4, 1.2);
  herbDot.position.set(0.074, 0.035, 0.012);
  root.add(swirlCream, herbDot);

  // 5. 右侧折叠亚麻餐巾 + 银质咖喱长柄匙
  const napkin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.092, 0.012, 0.22)), mats.linenNapkin);
  napkin.position.set(0.285, 0.006, 0.01);
  napkin.rotation.y = 0.06;
  const spoonHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.004, 0.145)), mats.silver);
  spoonHandle.position.set(0.285, 0.015, 0.035);
  spoonHandle.rotation.y = 0.06;
  const spoonBowl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 10, 8)), mats.silver);
  spoonBowl.scale.set(0.75, 0.26, 1.25);
  spoonBowl.position.set(0.280, 0.016, -0.055);
  root.add(napkin, spoonHandle, spoonBowl);

  // 6. 可选配饮：透亮蜜桃冰茶玻璃高脚杯（含冰块折射微晶）
  if (withDrink) {
    const glassProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.034, 0.000),
      new THREE.Vector2(0.030, 0.008),
      new THREE.Vector2(0.042, 0.118),
      new THREE.Vector2(0.038, 0.120),
      new THREE.Vector2(0.027, 0.014),
    ];
    const goblet = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(glassProfile, 14)), mats.clearGlass);
    goblet.position.set(0.24, 0, -0.175);
    const teaFill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.026, 0.088, 12)), mats.peachTea);
    teaFill.position.set(0.24, 0.054, -0.175);
    const iceCube = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.016, 0.018)), mats.iceCube);
    iceCube.position.set(0.236, 0.095, -0.175);
    iceCube.rotation.set(0.3, 0.5, 0.2);
    root.add(goblet, teaFill, iceCube);
  }

  // 7. 袅袅升腾的细柔暖白热气微粒（零每帧 GC 预分配 Sprite 池）
  const steamWisps = [];
  if (withSteam) {
    const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
    for (let i = 0; i < steamCount; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xfffaf0 : 0xffedd5,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set((i % 3 - 1) * 0.045, 0.08 + i * 0.05, ((i % 2) - 0.5) * 0.04);
      sp.scale.set(0.10, 0.14, 1);
      root.add(sp);
      steamWisps.push({
        sp,
        mat: sm,
        phase: (i / steamCount) + seed * 0.37,
        baseX: 0.03 + ((i % 3) - 1) * 0.048,
        baseZ: ((i % 2) - 0.5) * 0.042,
        speed: 0.28 + (i % 3) * 0.06,
      });
    }
  }

  if (scale !== 1.0) root.scale.setScalar(scale);

  let boostTimer = 0;

  return {
    group: root,
    triggerSteamBoost() {
      boostTimer = 2.8;
    },
    update(dt, elapsed) {
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
      const boost = boostTimer > 0 ? 1.0 + 0.85 * Math.sin(Math.min(1, boostTimer / 2.8) * Math.PI) : 1.0;
      for (let i = 0; i < steamWisps.length; i++) {
        const w = steamWisps[i];
        const cyc = (elapsed * w.speed * (0.85 + 0.35 * boost) + w.phase) % 1.0;
        w.sp.position.x = w.baseX + Math.sin(elapsed * 1.9 + w.phase * 6.28) * (0.024 + cyc * 0.032);
        w.sp.position.y = 0.065 + cyc * (0.36 + (boost - 1) * 0.18);
        w.sp.position.z = w.baseZ + Math.cos(elapsed * 1.5 + w.phase * 6.28) * 0.022;
        const sc = (0.075 + cyc * 0.14) * (0.9 + 0.2 * boost);
        w.sp.scale.set(sc, sc * 1.38, 1);
        w.mat.opacity = Math.sin(cyc * Math.PI) * Math.min(0.42, 0.22 * boost);
      }
    },
  };
}

/** 构建单块分层提拉米苏切块（清晰可见手指饼干 / 马斯卡彭奶油 / 可可粉三叠层 + 鲜草莓 + 薄荷叶） */
function buildTiramisuSlice(THREE, tracker, mats, { width = 0.10, depth = 0.12, height = 0.072 } = {}) {
  const sg = new THREE.Group();
  const layerSpecs = [
    { h: 0.18, mat: mats.espressoBiscuit },
    { h: 0.28, mat: mats.mascarpone },
    { h: 0.18, mat: mats.espressoBiscuit },
    { h: 0.28, mat: mats.mascarpone },
    { h: 0.08, mat: mats.cocoaDust },
  ];
  let curY = 0;
  for (let i = 0; i < layerSpecs.length; i++) {
    const lh = height * layerSpecs[i].h;
    const slab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, lh, depth)),
      layerSpecs[i].mat
    );
    slab.position.y = curY + lh * 0.5;
    sg.add(slab);
    curY += lh;
  }
  // 奶油球 + 鲜红草莓 + 翠绿薄荷双叶
  const creamDot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(width * 0.18, 8, 8)), mats.cream);
  creamDot.position.set(0, height + width * 0.10, 0);
  const berry = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.19, width * 0.30, 10)), mats.strawberry);
  berry.rotation.x = Math.PI;
  berry.position.set(width * 0.06, height + width * 0.24, 0.005);
  const mintA = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(width * 0.14, 7, 6)), mats.freshHerb);
  mintA.scale.set(1.4, 0.22, 0.72);
  mintA.position.set(-width * 0.14, height + width * 0.15, -0.01);
  mintA.rotation.set(0.25, 0.5, 0.35);
  const mintB = mintA.clone();
  mintB.position.set(-width * 0.08, height + width * 0.14, 0.018);
  mintB.rotation.set(-0.2, -0.4, 0.25);
  sg.add(creamDot, berry, mintA, mintB);
  return sg;
}

/** 构建「学院人气提拉米苏展示架」（双层雪瓷金边托盘 + 完整分层提拉米苏 + 切块 + 玻璃甜点罩） */
function buildTiramisuShowcase(THREE, tracker, H, mats, { withCloche = true, twoTier = true } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.48,
    d: 0.48,
    opacity: 0.30,
    y: 0.003,
    shape: 'oval',
    color: 0x1b1410,
  });
  root.add(shadow);

  // 高脚雪瓷底盘（底面严格 y = 0.000）
  const standProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.092, 0.000),
    new THREE.Vector2(0.082, 0.016),
    new THREE.Vector2(0.032, 0.044),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.185, 0.084),
    new THREE.Vector2(0.205, 0.098),
    new THREE.Vector2(0.198, 0.102),
    new THREE.Vector2(0.175, 0.090),
    new THREE.Vector2(0.002, 0.088),
  ];
  const standMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standProfile, 24)), mats.porcelain);
  const standRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.201, 0.004, 6, 28)), mats.gold);
  standRim.rotation.x = Math.PI * 0.5;
  standRim.position.y = 0.100;
  root.add(standMesh, standRim);

  // 下层：完整分层圆柱提拉米苏主蛋糕（4 层鲜明叠加 + 可可顶面 + 草莓薄荷花环）
  const cakeY = 0.090;
  const cakeLayers = [
    { h: 0.022, r: 0.132, mat: mats.espressoBiscuit },
    { h: 0.032, r: 0.134, mat: mats.mascarpone },
    { h: 0.022, r: 0.132, mat: mats.espressoBiscuit },
    { h: 0.032, r: 0.134, mat: mats.mascarpone },
    { h: 0.010, r: 0.135, mat: mats.cocoaDust },
  ];
  let cy = cakeY;
  for (let i = 0; i < cakeLayers.length; i++) {
    const cl = cakeLayers[i];
    const disc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(cl.r, cl.r, cl.h, 22)), cl.mat);
    disc.position.y = cy + cl.h * 0.5;
    root.add(disc);
    cy += cl.h;
  }

  // 顶冠奶油花、草莓与翠绿薄荷叶环
  const puffGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));
  const berryGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.030, 8));
  const leafGeo = tracker.geo(new THREE.SphereGeometry(0.015, 7, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pr = 0.084;
    const puff = new THREE.Mesh(puffGeo, mats.cream);
    puff.position.set(Math.cos(a) * pr, cy + 0.010, Math.sin(a) * pr);
    const berry = new THREE.Mesh(berryGeo, mats.strawberry);
    berry.rotation.x = Math.PI;
    berry.position.set(Math.cos(a) * pr, cy + 0.028, Math.sin(a) * pr);
    const leaf = new THREE.Mesh(leafGeo, mats.freshHerb);
    leaf.scale.set(1.5, 0.24, 0.72);
    leaf.position.set(Math.cos(a + 0.35) * (pr - 0.015), cy + 0.012, Math.sin(a + 0.35) * (pr - 0.015));
    leaf.rotation.y = -a;
    root.add(puff, berry, leaf);
  }

  // 可选双层雪瓷甜品架上层（陈列 2 枚精致提拉米苏切块）
  if (twoTier) {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.25, 10)), mats.gold);
    rod.position.y = cy + 0.11;
    const upperPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.115, 0.016, 20)), mats.porcelain);
    upperPlate.position.y = cy + 0.20;
    const upperRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.134, 0.0035, 6, 22)), mats.gold);
    upperRim.rotation.x = Math.PI * 0.5;
    upperRim.position.y = cy + 0.208;
    const handleLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.005, 8, 16)), mats.gold);
    handleLoop.position.y = cy + 0.31;
    root.add(rod, upperPlate, upperRim, handleLoop);

    const sliceA = buildTiramisuSlice(THREE, tracker, mats, { width: 0.074, depth: 0.088, height: 0.056 });
    sliceA.position.set(-0.044, cy + 0.208, 0.01);
    sliceA.rotation.y = 0.28;
    const sliceB = buildTiramisuSlice(THREE, tracker, mats, { width: 0.074, depth: 0.088, height: 0.056 });
    sliceB.position.set(0.048, cy + 0.208, -0.012);
    sliceB.rotation.y = -0.35;
    root.add(sliceA, sliceB);
  }

  // 透明弧顶玻璃甜点罩（带黄铜圆柄，交互时优雅轻抬展示香气！）
  let clocheGroup = null;
  if (withCloche) {
    clocheGroup = new THREE.Group();
    clocheGroup.position.y = 0.095;
    const dome = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.188, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      mats.clearGlass
    );
    dome.scale.y = twoTier ? 2.15 : 1.15;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.188, 0.005, 8, 24)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), mats.gold);
    knob.position.y = twoTier ? 0.415 : 0.228;
    clocheGroup.add(dome, baseRing, knob);
    root.add(clocheGroup);
  }

  let liftTimer = 0;

  return {
    group: root,
    triggerLift() {
      liftTimer = 2.6;
    },
    update(dt) {
      if (!clocheGroup) return;
      if (liftTimer > 0) liftTimer = Math.max(0, liftTimer - dt);
      const lift = liftTimer > 0 ? Math.sin(Math.min(1, liftTimer / 2.6) * Math.PI) : 0;
      clocheGroup.position.y = 0.095 + lift * 0.16;
      clocheGroup.rotation.z = lift * 0.12;
    },
  };
}

/** 构建单盘精雕餐桌提拉米苏切片 + 甜点叉 */
function buildPlatedTiramisu(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.24, y: 0.002, shape: 'oval', color: 0x1b1410 });
  const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.088, 0.016, 18)), mats.porcelain);
  plate.position.y = 0.008;
  const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.114, 0.0026, 6, 20)), mats.gold);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.016;
  const slice = buildTiramisuSlice(THREE, tracker, mats, { width: 0.088, depth: 0.104, height: 0.064 });
  slice.position.set(-0.008, 0.016, 0.002);
  slice.rotation.y = 0.22;
  const fork = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.010, 0.003, 0.115)), mats.silver);
  fork.position.set(0.065, 0.018, 0.01);
  fork.rotation.y = -0.15;
  g.add(sh, plate, rim, slice, fork);
  return g;
}

/** 构建暖光锻铁玻璃吊挂灯（零 PointLight，暖金灯芯 + 柔光 Halo + 随室内暖流微晃） */
function buildHangingWarmPendant(THREE, tracker, worldTex, mats, { chainLen = 2.6, phase = 0 } = {}) {
  const pivot = new THREE.Group();

  const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, chainLen, 6)), mats.brass);
  chain.position.y = -chainLen * 0.5;
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.012, 6, 14)), mats.gold);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = -chainLen;

  const cageY = -chainLen - 0.30;
  const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.18, 6)), mats.iron);
  hood.position.y = cageY + 0.24;
  const baseCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.08, 0.09, 6)), mats.iron);
  baseCap.position.y = cageY - 0.19;
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff6dc,
    emissive: new THREE.Color(0xffc96b),
    emissiveIntensity: 1.55,
    roughness: 0.16,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.78,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.135, 0.36, 6)), glassMat);
  glass.position.y = cageY;

  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, mats.iron);
    rib.position.set(Math.cos(a) * 0.165, cageY, Math.sin(a) * 0.165);
    pivot.add(rib);
  }

  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  const core = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), coreMat);
  core.position.y = cageY;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = cageY;
  halo.scale.set(1.85, 1.85, 1);

  pivot.add(chain, collar, hood, baseCap, glass, core, halo);

  return {
    group: pivot,
    update(elapsed, env) {
      const dusk = (env && env.duskFactor) || 0.6;
      const night = (env && env.nightFactor) || 0.1;
      const wind = (env && env.windStrength) || 0.2;
      const sway = 0.018 + wind * 0.032;
      pivot.rotation.z = Math.sin(elapsed * 1.15 + phase) * sway;
      pivot.rotation.x = Math.cos(elapsed * 0.88 + phase) * sway * 0.65;
      const breath = 0.94 + 0.06 * Math.sin(elapsed * 5.4 + phase * 1.9);
      const level = 0.72 + dusk * 0.42 + night * 0.62;
      glassMat.emissiveIntensity = 1.35 * level * breath;
      haloMat.opacity = Math.min(0.84, 0.36 * level * breath);
    },
  };
}

/** 构建雪瓷小花瓶 + 清爽翠绿/雪白/冰蓝鲜花簇（严守 1080p 纠偏：零突兀亮粉红！） */
function buildTableHerbFlowerVase(THREE, tracker, H, mats, { seed = 11 } = {}) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, { w: 0.18, d: 0.18, opacity: 0.26, y: 0.002, shape: 'oval', color: 0x1b1410 });
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.044, 0.000),
    new THREE.Vector2(0.056, 0.068),
    new THREE.Vector2(0.032, 0.132),
    new THREE.Vector2(0.042, 0.165),
    new THREE.Vector2(0.036, 0.168),
  ];
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), mats.porcelain);
  const blueCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.004, 6, 16)), mats.royalBlue);
  blueCollar.rotation.x = Math.PI * 0.5;
  blueCollar.position.y = 0.132;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.041, 0.003, 6, 16)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.166;
  g.add(sh, vase, blueCollar, goldRim);

  // 清爽翠绿香草枝叶 + 雪白冰蓝铃兰小花（绝不用 pink/cherry）
  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'ivy',
    width: 0.24,
    height: 0.20,
    depth: 0.24,
    layers: 5,
    color: 0xdff7e4,
    swayAmp: 0.015,
    withShadow: false,
    seed,
  });
  foliage.position.set(0, 0.145, 0);
  g.add(foliage);

  const budGeo = tracker.geo(new THREE.DodecahedronGeometry(0.018, 0));
  const budOffsets = [
    [0.0, 0.255, 0.0, true],
    [-0.045, 0.225, 0.032, false],
    [0.048, 0.232, -0.028, true],
    [0.022, 0.215, 0.046, false],
    [-0.036, 0.220, -0.042, true],
  ];
  for (let i = 0; i < budOffsets.length; i++) {
    const [bx, by, bz, isWhite] = budOffsets[i];
    const bud = new THREE.Mesh(budGeo, isWhite ? mats.snowFlower : mats.iceFlower);
    bud.position.set(bx, by, bz);
    g.add(bud);
  }

  return {
    group: g,
    update(elapsed, env) {
      foliage.update(elapsed, env);
    },
  };
}

/** 构建精雕橡木午后长餐桌 + 双侧橡木长凳 + 亚麻桌旗 + 全接触阴影（桌面严格位于 y = 0.875） */
function buildCozyRefectoryTable(THREE, tracker, H, mats, { length = 2.5, depth = 1.12 } = {}) {
  const tg = new THREE.Group();

  // 桌体与前后两条长凳全配接触阴影
  const tblShadow = H.createContactShadowDecal(tracker, {
    w: length + 0.48,
    d: depth + 0.42,
    opacity: 0.42,
    y: 0.010,
    shape: 'rect',
    color: 0x1b1410,
  });
  tg.add(tblShadow);

  const benchOff = depth * 0.66;
  [-benchOff, benchOff].forEach((bz) => {
    const bsh = H.createContactShadowDecal(tracker, {
      w: length + 0.14,
      d: 0.58,
      opacity: 0.34,
      y: 0.009,
      shape: 'rect',
      color: 0x1b1410,
    });
    bsh.position.z = bz;
    tg.add(bsh);
  });

  // 桌面 y = 0.82, 厚 0.11 -> 顶面精确 y = 0.875m（与 cafeteria.js 原长桌完全齐平！）
  const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.11, depth)), mats.honeyOak);
  top.position.y = 0.82;
  top.castShadow = true;
  top.receiveShadow = true;
  const edgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.03, 0.032, depth + 0.03)), mats.darkOak);
  edgeTrim.position.y = 0.772;
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.30, 0.11, depth - 0.24)), mats.darkOak);
  apron.position.y = 0.71;
  tg.add(top, edgeTrim, apron);

  const legSpan = length * 0.39;
  [-legSpan, legSpan].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.76, depth - 0.24)), mats.darkOak);
    leg.position.set(lx, 0.38, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.09, depth - 0.08)), mats.darkOak);
    foot.position.set(lx, 0.045, 0);
    const goldBoss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.04, depth - 0.20)), mats.brass);
    goldBoss.position.set(lx, 0.68, 0);
    tg.add(leg, foot, goldBoss);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.80, 0.085, 0.11)), mats.darkOak);
  stretcher.position.y = 0.22;
  tg.add(stretcher);

  // 中央暖白亚麻桌旗（y = 0.879）+ 皇家蓝金细边
  const runner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length - 0.22, 0.34)), mats.linenNapkin);
  runner.rotation.x = -Math.PI * 0.5;
  runner.position.y = 0.879;
  const runnerBorder = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length - 0.18, 0.38)), mats.royalBlue);
  runnerBorder.rotation.x = -Math.PI * 0.5;
  runnerBorder.position.y = 0.877;
  tg.add(runnerBorder, runner);

  // 前后配套长凳
  [-benchOff, benchOff].forEach((bz) => {
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.22, 0.075, 0.34)), mats.honeyOak);
    seat.position.set(0, 0.455, bz);
    seat.castShadow = true;
    tg.add(seat);
    [-legSpan * 0.88, legSpan * 0.88].forEach((blx) => {
      const bLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.43, 0.30)), mats.darkOak);
      bLeg.position.set(blx, 0.215, bz);
      tg.add(bLeg);
    });
  });

  return tg;
}

/** 构建取餐口「午后甜点与红茶橡木取餐台」（宽 2.45, 深 1.12, 顶面严格 y = 0.96） */
function buildAfternoonServingCounter(THREE, tracker, H, mats) {
  const cg = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.95,
    d: 1.65,
    opacity: 0.44,
    y: 0.010,
    shape: 'rect',
    color: 0x1b1410,
  });
  cg.add(shadow);

  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.12, 1.10)), mats.darkOak);
  plinth.position.y = 0.06;
  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.76, 1.02)), mats.honeyOak);
  body.position.y = 0.50;
  body.castShadow = true;
  body.receiveShadow = true;

  // 正面双格皇家蓝金饰框面板
  [-0.56, 0.56].forEach((px) => {
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.54, 0.04)), mats.brass);
    outer.position.set(px, 0.50, 0.515);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.44, 0.048)), mats.darkOak);
    inner.position.set(px, 0.50, 0.518);
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.045, 0)), mats.gold);
    crest.scale.set(1.0, 1.3, 0.35);
    crest.position.set(px, 0.50, 0.548);
    cg.add(outer, inner, crest);
  });

  // 奶油雪瓷大理石台面（y = 0.92, 厚 0.08 -> 顶面精确 y = 0.960m！）
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.08, 1.18)), mats.marbleTop);
  topSlab.position.y = 0.92;
  topSlab.receiveShadow = true;
  const topBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.025, 1.20)), mats.brass);
  topBrass.position.y = 0.875;
  cg.add(plinth, body, topSlab, topBrass);

  // 左侧小巧镀银饮水壶（呼应 near.js 水壶区微光清渍）
  const jugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.088, 0.095),
    new THREE.Vector2(0.056, 0.215),
    new THREE.Vector2(0.068, 0.265),
    new THREE.Vector2(0.058, 0.268),
  ];
  const jug = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(jugProfile, 16)), mats.silver);
  jug.position.set(1.06, 0.96, 0.34);
  cg.add(jug);

  return cg;
}

/** 构建取餐台旁藤编大法棍面包篮（含多根酥脆金黄法棍 + 亚麻布衬 + 接触阴影） */
function buildBaguetteWickerBasket(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.38, y: 0.008, shape: 'oval', color: 0x1b1410 });
  const basketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.27, 0.44),
    new THREE.Vector2(0.25, 0.46),
    new THREE.Vector2(0.18, 0.04),
  ];
  const basket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketProfile, 16)), mats.wicker);
  const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.265, 0.022, 8, 20)), mats.wicker);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.45;
  const cloth = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.032, 8, 18)), mats.linenNapkin);
  cloth.rotation.x = Math.PI * 0.5;
  cloth.position.y = 0.445;
  g.add(sh, basket, rim, cloth);

  // 5 根饱满金黄法棍错落斜插篮中
  const bagGeo = tracker.geo(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.048, 0.46, 6, 10) : new THREE.CylinderGeometry(0.044, 0.048, 0.54, 10));
  const bagSpecs = [
    [-0.08, 0.48, 0.03, 0.14, 0.22],
    [0.07, 0.50, -0.05, -0.18, -0.16],
    [0.01, 0.53, 0.06, 0.08, -0.12],
    [-0.04, 0.46, -0.08, -0.15, 0.26],
    [0.10, 0.45, 0.05, 0.22, -0.24],
  ];
  for (let i = 0; i < bagSpecs.length; i++) {
    const [bx, by, bz, rx, rz] = bagSpecs[i];
    const loaf = new THREE.Mesh(bagGeo, mats.breadCrust);
    loaf.position.set(bx, by, bz);
    loaf.rotation.set(rx, i * 0.6, rz);
    g.add(loaf);
  }
  return g;
}

/* ============================================================================
 * 精细物品景层主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cafeteria_layer_props';
  const restorers = [];

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const warmWoodTex = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm').map : null;
  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark').map : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const mats = {
    honeyOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x94603a,
      ...(warmWoodTex ? { map: warmWoodTex } : {}),
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.52,
      metalness: 0.05,
    })),
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3a22,
      ...(darkWoodTex ? { map: darkWoodTex } : {}),
      bumpMap: walnutBump,
      bumpScale: 0.026,
      roughness: 0.64,
      metalness: 0.06,
    })),
    marbleTop: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7f2ea,
      roughness: 0.20,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf9fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.40,
      metalness: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36c,
      roughness: 0.24,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0a24b,
      roughness: 0.30,
      metalness: 0.86,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5ecf4,
      roughness: 0.18,
      metalness: 0.92,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x242630,
      roughness: 0.44,
      metalness: 0.82,
    })),
    linenNapkin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6eedf,
      roughness: 0.88,
      metalness: 0.02,
    })),
    fluffyRice: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf5,
      roughness: 0.84,
      metalness: 0.0,
    })),
    currySauce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb85614,
      emissive: new THREE.Color(0x6e2c05),
      emissiveIntensity: 0.18,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    potato: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf2c96b, roughness: 0.52 })),
    carrot: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe66424, roughness: 0.42 })),
    stewMeat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f3116, roughness: 0.38 })),
    freshHerb: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.62 })),
    cream: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffdf6, roughness: 0.44 })),
    mascarpone: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff7e2, roughness: 0.48 })),
    espressoBiscuit: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.78 })),
    cocoaDust: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2412, roughness: 0.94 })),
    strawberry: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd62828,
      roughness: 0.16,
      clearcoat: 0.92,
    })),
    clearGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fcff,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    peachTea: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe88b3a,
      emissive: new THREE.Color(0x9a4810),
      emissiveIntensity: 0.14,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    iceCube: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.74,
    })),
    wicker: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb6854c, roughness: 0.86 })),
    breadCrust: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd49448, roughness: 0.78 })),
    snowFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xeef6ff),
      emissiveIntensity: 0.08,
      roughness: 0.56,
    })),
    iceFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.14,
      roughness: 0.44,
    })),
  };

  // =========================================================================
  // 一、1080p 纠偏专项：可逆隐藏基底全部低模硬边圆锥火焰并原位替换为柔焰
  // =========================================================================
  const upgradedFlames = upgradeLowPolyConeFlames(THREE, tracker, built, worldTex, group, restorers);

  // =========================================================================
  // 二、R5 英雄级家具与招牌美食陈列：取餐台 + 左右中景阳光长餐桌 + 热咖喱 + 提拉米苏红茶
  // =========================================================================
  // 2a. 午后甜点与红茶橡木取餐台（x = 2.35, z = -3.30, 台面 y = 0.96，无缝嵌于布丁圣地与咖喱灶台之间）
  const servingCounter = buildAfternoonServingCounter(THREE, tracker, H, mats);
  servingCounter.position.set(2.35, 0, -3.30);
  group.add(servingCounter);

  // 2b. 左中 & 右中阳光午后长餐桌（x = -3.85 / +3.35, z = 4.15, 严守中央 4.7m 通道与主角视线 100% 通透！）
  const leftCenterTable = buildCozyRefectoryTable(THREE, tracker, H, mats, { length: 2.60, depth: 1.12 });
  leftCenterTable.position.set(-3.85, 0, 4.15);
  group.add(leftCenterTable);

  const rightCenterTable = buildCozyRefectoryTable(THREE, tracker, H, mats, { length: 2.40, depth: 1.12 });
  rightCenterTable.position.set(3.35, 0, 4.15);
  group.add(rightCenterTable);

  // 2c. 8 份精雕「学院招牌热咖喱套餐」（严丝合缝贴合桌面 y = 0.96 / 0.875 / 0.880，绝不穿桌或悬浮！）
  const curryPlatters = [];
  const currySpecs = [
    // ① 取餐台刚盛出热气腾腾的招牌热咖喱
    { x: 3.06, y: 0.960, z: -3.22, ry: -0.18, drink: true, steam: true, sc: 1.04, seed: 11 },
    // ② 右中主餐桌双人热咖喱（与提拉米苏红茶同席，绑定交互 #1）
    { x: 2.74, y: 0.875, z: 3.84, ry: 0.14, drink: true, steam: true, sc: 1.02, seed: 23 },
    { x: 3.84, y: 0.875, z: 4.44, ry: Math.PI - 0.18, drink: true, steam: true, sc: 1.00, seed: 31 },
    // ③ 左中阳光餐桌热咖喱（伴桌角半本笔记，绑定交互 #3）
    { x: -3.28, y: 0.875, z: 3.84, ry: -0.12, drink: true, steam: true, sc: 1.02, seed: 41 },
    { x: -4.18, y: 0.875, z: 4.44, ry: Math.PI + 0.15, drink: false, steam: true, sc: 0.98, seed: 47 },
    // ④ 基底西前长桌（x=-8.8, z=4.35, 桌面 y=0.875）与东前长桌（x=7.8, z=4.35）精雕热咖喱
    { x: -7.36, y: 0.875, z: 4.00, ry: 0.08, drink: true, steam: true, sc: 1.00, seed: 59 },
    { x: 6.38, y: 0.875, z: 4.00, ry: -0.10, drink: true, steam: true, sc: 1.00, seed: 67 },
    // ⑤ 基底西后长桌（x=-14.2, z=-3.25, 桌旗 y=0.880）中央共享咖喱盘
    { x: -13.58, y: 0.880, z: -3.25, ry: 0.20, drink: false, steam: true, sc: 1.00, seed: 73 },
  ];
  for (let i = 0; i < currySpecs.length; i++) {
    const cs = currySpecs[i];
    const platter = buildHotCurryPlatter(THREE, tracker, H, worldTex, mats, {
      withDrink: cs.drink,
      withSteam: cs.steam,
      steamCount: isSoftware ? 3 : 5,
      scale: cs.sc,
      seed: cs.seed,
    });
    platter.group.position.set(cs.x, cs.y, cs.z);
    platter.group.rotation.y = cs.ry;
    group.add(platter.group);
    curryPlatters.push(platter);
  }

  // 2d. 「学院人气提拉米苏与午后红茶组」（双层甜点展示架+玻璃罩 + H.createTeaServiceSet + 餐桌切片）
  const counterTiramisu = buildTiramisuShowcase(THREE, tracker, H, mats, { withCloche: true, twoTier: true });
  counterTiramisu.group.position.set(1.66, 0.960, -3.26);
  group.add(counterTiramisu.group);

  const counterTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.96,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf9fbff,
    goldColor: 0xe6c36c,
    accentBlue: 0x1658eb,
  });
  counterTeaSet.position.set(2.38, 0.960, -3.32);
  group.add(counterTeaSet);

  // 右中主餐桌中央：午后红茶茶具 + 精致双盘提拉米苏切块
  const tableTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf9fbff,
    goldColor: 0xe6c36c,
    accentBlue: 0x1658eb,
  });
  tableTeaSet.position.set(3.42, 0.880, 4.10);
  group.add(tableTeaSet);

  const rightTiramisuA = buildPlatedTiramisu(THREE, tracker, H, mats);
  rightTiramisuA.position.set(3.78, 0.875, 3.84);
  const rightTiramisuB = buildPlatedTiramisu(THREE, tracker, H, mats);
  rightTiramisuB.position.set(2.86, 0.875, 4.44);
  rightTiramisuB.rotation.y = 2.4;
  group.add(rightTiramisuA, rightTiramisuB);

  // 左中阳光餐桌：小玻璃罩单层提拉米苏甜点盘
  const leftTiramisu = buildTiramisuShowcase(THREE, tracker, H, mats, { withCloche: true, twoTier: false });
  leftTiramisu.group.position.set(-3.76, 0.880, 4.16);
  leftTiramisu.group.scale.setScalar(0.84);
  group.add(leftTiramisu.group);

  // =========================================================================
  // 三、R5 暖光锻铁柱灯/吊灯组（零 PointLight）+ 《圣阿斯拉长厅今日特供菜单》描金画框
  // =========================================================================
  // 3a. 4 盏锻铁雕花暖光柱灯（H.createCarvedLanternPost withLight:false）
  const lanternPostSpecs = [
    { x: -16.85, z: -3.72, h: 2.85, style: 'standing' },
    { x: -4.55, z: -3.55, h: 2.80, style: 'standing' },
    { x: 9.05, z: -3.88, h: 2.80, style: 'standing' },
    { x: 16.95, z: -3.72, h: 2.85, style: 'standing' },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternPostSpecs.length; i++) {
    const lp = lanternPostSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: lp.h,
      style: lp.style,
      color: 0xffd27d,
      ironColor: 0x26242b,
      goldTrim: true,
      withLight: false,
      withShadow: true,
    });
    post.position.set(lp.x, 0, lp.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // 3b. 6 盏垂挂暖光锻铁玻璃吊灯（沿取餐线与左右廊道，柔和微晃，零 PointLight）
  const pendantSpecs = [
    { x: -15.2, y: 9.8, z: -2.95, len: 3.15, phase: 0.4 },
    { x: -6.2, y: 9.8, z: -2.85, len: 3.05, phase: 1.5 },
    { x: -1.6, y: 9.8, z: -2.65, len: 2.95, phase: 2.4 },
    { x: 2.35, y: 9.8, z: -2.75, len: 3.00, phase: 3.2 },
    { x: 6.2, y: 9.8, z: -2.65, len: 2.95, phase: 4.3 },
    { x: 15.2, y: 9.8, z: -2.95, len: 3.15, phase: 5.1 },
  ];
  const pendants = [];
  for (let i = 0; i < pendantSpecs.length; i++) {
    const ps = pendantSpecs[i];
    const p = buildHangingWarmPendant(THREE, tracker, worldTex, mats, {
      chainLen: ps.len,
      phase: ps.phase,
    });
    p.group.position.set(ps.x, ps.y, ps.z);
    group.add(p.group);
    pendants.push(p);
  }

  // 3c. 取餐口后墙描金画框《圣阿斯拉长厅今日特供菜单》（H.createOrnateFramePainting withPointLight:false）
  // 精准落于中窗(x=0, 右缘1.25)与石柱(x=3.8, 左缘3.42)之间的空石壁（x=2.35, y=3.55, z=-5.16）
  const menuFrame = H.createOrnateFramePainting(tracker, {
    width: 1.72,
    height: 1.32,
    frameWidth: 0.10,
    subject: 'stilllife',
    seed: 5,
    frameColor: 0xe3be68,
    withLightBar: true,
    withPointLight: false,
  });
  menuFrame.position.set(2.35, 3.58, -5.16);

  const menuTex = createSpecialMenuBoardTex(THREE, tracker);
  let menuFaceMat = null;
  if (menuTex) {
    menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: menuTex,
      emissiveMap: menuTex,
      emissive: new THREE.Color(0xffe6b8),
      emissiveIntensity: 0.24,
      roughness: 0.48,
      metalness: 0.04,
    }));
    const menuFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.42, 1.02)), menuFaceMat);
    menuFace.position.z = 0.036;
    menuFrame.add(menuFace);
  }
  group.add(menuFrame);

  // =========================================================================
  // 四、R6 次级微细节与食堂烟火气（清爽翠绿/雪白/冰蓝花植 + 课本笔记 + 分院小旗 + 餐篮法棍 + 散落卡片）
  // =========================================================================
  const foliages = [];

  // 4a. 餐桌雪瓷鲜花与香草小花瓶（4 处，清爽翠绿 + 雪白 + 冰蓝，零亮粉！）
  const vaseCoords = [
    { x: -3.45, y: 0.880, z: 4.18, seed: 101 },
    { x: 2.96, y: 0.880, z: 4.16, seed: 113 },
    { x: -8.08, y: 0.880, z: 4.35, seed: 127 },
    { x: 7.08, y: 0.880, z: 4.35, seed: 139 },
  ];
  for (let i = 0; i < vaseCoords.length; i++) {
    const vc = vaseCoords[i];
    const v = buildTableHerbFlowerVase(THREE, tracker, H, mats, { seed: vc.seed });
    v.group.position.set(vc.x, vc.y, vc.z);
    group.add(v.group);
    foliages.push(v);
  }

  // 4b. 5 扇哥特高窗窗台香草绿植木花箱（清爽翠绿迷迭香/罗勒 + 冰白小花，y = 3.53 紧贴窗台）
  const windowXs = [-15.2, -7.6, 0.0, 7.6, 15.2];
  const planterBoxGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.16, 0.26));
  const planterSoilGeo = tracker.geo(new THREE.BoxGeometry(1.08, 0.04, 0.20));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.94 }));
  for (let i = 0; i < windowXs.length; i++) {
    const wx = windowXs[i];
    const pg = new THREE.Group();
    pg.position.set(wx, 3.53, -5.06);
    const box = new THREE.Mesh(planterBoxGeo, mats.darkOak);
    box.position.y = 0.08;
    const soil = new THREE.Mesh(planterSoilGeo, soilMat);
    soil.position.y = 0.15;
    const herbs = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: i % 2 === 0 ? 'ivy' : 'oak',
      width: 1.06,
      height: 0.44,
      depth: 0.26,
      layers: 6,
      color: 0xdff7e4,
      swayAmp: 0.022,
      withShadow: false,
      seed: 211 + i * 19,
    });
    herbs.position.y = 0.16;
    const frostAcc = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.68,
      height: 0.30,
      depth: 0.22,
      layers: 4,
      color: 0xf0f8ff,
      swayAmp: 0.024,
      withShadow: false,
      seed: 251 + i * 23,
    });
    frostAcc.position.set(0.18, 0.16, 0.02);
    pg.add(box, soil, herbs, frostAcc);
    group.add(pg);
    foliages.push(herbs, frostAcc);
  }

  // 4c. 桌角学生顺手压放的课本与摊开魔导笔记（H.createDetailedBookstack，精准落于桌面）
  const bookstacks = [];
  const bookSpecs = [
    // 左中阳光餐桌西角：半本摊开的魔导课堂笔记（绑定交互 #3！）
    { x: -4.76, y: 0.875, z: 4.18, ry: 0.26, sc: 0.64, count: 3, open: true, layout: 'top', seed: 31 },
    // 基底西前长桌左角课本堆
    { x: -10.82, y: 0.875, z: 4.52, ry: -0.32, sc: 0.62, count: 4, open: false, layout: 'beside', seed: 43 },
    // 取餐台后角大厨食谱账本
    { x: 1.32, y: 0.960, z: -3.66, ry: 0.18, sc: 0.56, count: 3, open: false, layout: 'beside', seed: 53 },
    // 诺艾儿靠窗长桌（x=9.8, z=-0.95）左后角补充课本小堆
    { x: 8.76, y: 0.875, z: -1.24, ry: 0.42, sc: 0.54, count: 2, open: false, layout: 'beside', seed: 61 },
  ];
  for (let i = 0; i < bookSpecs.length; i++) {
    const bs = bookSpecs[i];
    const stack = H.createDetailedBookstack(tracker, {
      count: bs.count,
      openBook: bs.open,
      openLayout: bs.layout,
      bookmark: true,
      leaning: bs.open ? 0 : 1,
      scale: bs.sc,
      seed: bs.seed,
      withShadow: false,
    });
    stack.position.set(bs.x, bs.y, bs.z);
    stack.rotation.y = bs.ry;
    const bsh = H.createContactShadowDecal(tracker, { w: 0.42, d: 0.42, opacity: 0.26, y: 0.002, shape: 'rect', color: 0x1b1410 });
    stack.add(bsh);
    group.add(stack);
    bookstacks.push(stack);
  }

  // 4d. 长厅后壁石柱壁挂圣阿斯拉皇家蓝金分院小旗（H.createDrapedFabricBanner）
  const wallBanners = [];
  const pilasterBannerSpecs = [
    { x: -19.0, y: 6.45, z: -4.74, emblem: 'crystal', phase: 0.6 },
    { x: -11.4, y: 6.45, z: -4.74, emblem: 'crest', phase: 1.9 },
    { x: 3.8, y: 6.45, z: -4.74, emblem: 'crystal', phase: 3.1 },
    { x: 19.0, y: 6.45, z: -4.74, emblem: 'crest', phase: 4.5 },
  ];
  for (let i = 0; i < pilasterBannerSpecs.length; i++) {
    const pb = pilasterBannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.56,
      height: 1.62,
      primaryColor: '#1658eb',
      accentColor: '#e6c36c',
      emblem: pb.emblem,
      pleats: 3,
      foldDepth: 0.052,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    ban.position.set(pb.x, pb.y, pb.z);
    group.add(ban);
    wallBanners.push({ handle: ban, phase: pb.phase });
  }

  // 4e. 取餐台旁藤编法棍面包篮 + 地面散落菜单小卡片与暖白落瓣（H.createGroundScatterCluster）
  const baguetteBasket = buildBaguetteWickerBasket(THREE, tracker, H, mats);
  baguetteBasket.position.set(3.86, 0, -3.12);
  group.add(baguetteBasket);

  const scatters = [];
  const scatterSpecs = [
    // 黑板与取餐口地面散落几张学院菜单小卡片
    { type: 'papers', x: -5.25, z: -2.55, count: 6, width: 1.8, depth: 0.9, scale: 0.85, color: 0x1658eb, seed: 301 },
    { type: 'papers', x: 1.15, z: -2.42, count: 5, width: 1.6, depth: 0.8, scale: 0.82, color: 0x1e40af, seed: 313 },
    // 高窗晴光斜洒处点缀极少量暖白/淡金干花微瓣（严禁亮粉！）
    { type: 'petals', x: -3.65, z: 2.42, count: 10, radius: 1.65, scale: 0.85, color: 0xfff8eb, seed: 331 },
    { type: 'petals', x: 16.4, z: 1.35, count: 10, radius: 1.65, scale: 0.85, color: 0xeef6ff, seed: 349 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sp = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sp.type,
      count: sp.count,
      ...(sp.width ? { width: sp.width, depth: sp.depth } : { radius: sp.radius }),
      scale: sp.scale,
      color: sp.color,
      seed: sp.seed,
      y: 0.014,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // =========================================================================
  // 五、互动暖光星尘爆发微粒池（预分配，严格零每帧 GC）
  // =========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const sparkCount = isSoftware ? 14 : 24;
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: i % 3 === 0 ? 0xfff8dc : i % 3 === 1 ? 0xfde68a : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.visible = false;
    group.add(sp);
    sparks.push({ sp, mat: sm, active: false, age: 0, maxAge: 1.4, vx: 0, vy: 0, vz: 0, baseScale: 0.22 });
  }

  function burstWarmSparks(ox, oy, oz) {
    for (let i = 0; i < sparkCount; i++) {
      const p = sparks[i];
      const ang = (i / sparkCount) * Math.PI * 2 + (i % 3) * 0.21;
      const spd = 0.55 + ((i * 19) % 10) * 0.11;
      p.active = true;
      p.age = 0;
      p.maxAge = 1.15 + (i % 4) * 0.22;
      p.vx = Math.cos(ang) * spd;
      p.vy = 0.85 + (i % 5) * 0.24;
      p.vz = Math.sin(ang) * spd * 0.75;
      p.baseScale = 0.16 + (i % 3) * 0.06;
      p.sp.position.set(ox, oy, oz);
      p.sp.scale.set(p.baseScale, p.baseScale, 1);
      p.sp.visible = true;
      p.mat.opacity = 0.9;
    }
  }

  // =========================================================================
  // 六、R8 3 处温暖治愈、原著克制西幻轻小说腔 [E] 微交互
  //     坐标全部严格在 walkBounds(x∈[-20,20], z∈[-2.6,2.8]) 内，
  //     且与基底全部 4 出口 + 5 交互 + 1 NPC 间距 >= 3.85m！
  // =========================================================================
  const tableCurryLore = [
    '刚端上长桌的热咖喱还冒着细软白气，暖琥珀色的酱汁里裹着炖得松软的土豆与胡萝卜——舀起半勺配着微甜的白米饭，连一上午演算魔导式的疲惫都化开了。',
    '旁边雪瓷小碟里切得方正的提拉米苏正散着微苦可可粉香，马斯卡彭奶油绵密不腻，配一口还带余温的伯爵红茶，倒真有几分在公爵府晒午后太阳的惬意。',
    '“先吃咸口热咖喱暖胃，再慢悠悠挖一勺冰凉提拉米苏收尾。”——这么安排午后餐点顺序，大概是圣阿斯拉学院里最值得认真贯彻的日常守则了。',
  ];

  const menuFrameLore = [
    '描金黑板画框下暖灯微亮，工整粉笔字依次列着今日特供：招牌热咖喱套餐、午后限定提拉米苏、奶油栗子蘑菇浓汤与蜜桃冷萃冰茶，每道旁都标着亲切的学生平价。',
    '菜单最下沿用冰蓝粉笔添了一行细小字迹：“刚出炉的提拉米苏每日午后三点补齐，靠窗位阳光最足，欢迎拼桌。”玻璃罩下的可可香气若有似无地飘过来。',
    '银壶边搁着几张印有圣阿斯拉蓝金星徽的今日点单卡——没有繁琐的贵族宴席礼数，端起木盘选一份合心意的热菜与甜点，就是学院长厅最让人安心的烟火气。',
  ];

  const sunlitNotesLore = [
    '高窗倾泻的午后暖阳正好落在橡木桌角，谁顺手压在热咖喱旁的半本笔记还夹着细铜书签——墨迹清秀地记着水系凝结回路的省力诀窍，页角还画了枚小小茶杯。',
    '笔记空白处另有一行轻快的圆润字迹回批：“下午理论课前一定记得先吃热饭，空着肚子可维持不好魔力平衡。”纸页间混着淡淡羊皮纸与香草热饭的味道。',
    '靠在晒得微暖的橡木长桌边小坐片刻，听着远方壁炉轻响与邻桌低声谈笑，窗外雪松晴光映在雪瓷花瓶的白瓣上，让人不由得放慢了呼吸。',
  ];

  let curryTableIdx = 0;
  let menuFrameIdx = 0;
  let sunlitNotesIdx = 0;
  let menuGlowTimer = 0;

  const interactables = [
    {
      id: 'cafeteria_curry_tiramisu_table',
      label: '长桌热咖喱与提拉米苏茶座',
      prompt: '按 [E] 品味长桌上的招牌热咖喱与提拉米苏红茶',
      x: 3.35,
      z: 2.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (curryPlatters[1]) curryPlatters[1].triggerSteamBoost();
        if (curryPlatters[2]) curryPlatters[2].triggerSteamBoost();
        burstWarmSparks(3.35, 1.15, 4.05);
        pulse({ color: 0xffd084, intensity: 3.6, x: 3.35, y: 1.6, z: 3.6 });
        msg(tableCurryLore[curryTableIdx % tableCurryLore.length], 4600);
        curryTableIdx++;
      },
    },
    {
      id: 'cafeteria_special_menu_frame',
      label: '《圣阿斯拉长厅今日特供菜单》与甜点台',
      prompt: '按 [E] 细看今日特供菜单画框与玻璃罩提拉米苏',
      x: 2.35,
      z: -1.65,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        menuGlowTimer = 2.6;
        counterTiramisu.triggerLift();
        if (curryPlatters[0]) curryPlatters[0].triggerSteamBoost();
        burstWarmSparks(2.35, 1.35, -3.20);
        pulse({ color: 0xffe4a0, intensity: 3.8, x: 2.35, y: 2.2, z: -3.4 });
        msg(menuFrameLore[menuFrameIdx % menuFrameLore.length], 4600);
        menuFrameIdx++;
      },
    },
    {
      id: 'cafeteria_sunlit_notes_seat',
      label: '阳光长桌与桌角半本笔记',
      prompt: '按 [E] 翻看阳光长桌角留下的半本课堂笔记',
      x: -3.85,
      z: 2.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        leftTiramisu.triggerLift();
        if (curryPlatters[3]) curryPlatters[3].triggerSteamBoost();
        burstWarmSparks(-4.25, 1.15, 4.15);
        pulse({ color: 0xbae6fd, intensity: 3.2, x: -3.85, y: 1.5, z: 3.6 });
        msg(sunlitNotesLore[sunlitNotesIdx % sunlitNotesLore.length], 4600);
        sunlitNotesIdx++;
      },
    },
  ];

  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0xfde68a,
      radius: 0.52,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // =========================================================================
  // 七、每帧动态呼吸 update(dt, elapsed, env) 与零泄漏 dispose()（零每帧 GC）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const e = env || {};
    const dusk = e.duskFactor ?? 0.6;
    const night = e.nightFactor ?? 0.1;
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;

    // 1. 替换后的精雕柔焰微颤呼吸
    for (let i = 0; i < upgradedFlames.length; i++) {
      const f = upgradedFlames[i];
      const wave = 0.90 + 0.14 * Math.sin(safeElapsed * (f.isHearth ? 9.8 : 7.6) + f.phase);
      const sway = Math.sin(safeElapsed * 5.2 + f.phase) * (f.isHearth ? 0.09 : 0.06);
      f.rig.rotation.z = sway;
      f.inner.scale.set(f.baseR * 1.45, f.baseH * 0.92 * wave, f.baseR * 1.45);
      f.outer.scale.set(f.baseR * 2.15, f.baseH * 1.18 * (0.94 + 0.12 * wave), f.baseR * 2.15);
      if (f.haloMat) {
        const baseOp = f.isHearth ? 0.46 : 0.28;
        f.haloMat.opacity = Math.min(0.76, (baseOp + dusk * 0.10 + night * 0.16) * (0.90 + 0.10 * wave));
      }
    }

    // 2. 热咖喱蒸气、提拉米苏玻璃罩与下午茶具蒸汽联动
    for (let i = 0; i < curryPlatters.length; i++) {
      curryPlatters[i].update(safeDt, safeElapsed);
    }
    counterTiramisu.update(safeDt);
    leftTiramisu.update(safeDt);
    counterTeaSet.update(safeElapsed);
    tableTeaSet.update(safeElapsed);

    // 3. 暖光锻铁柱灯、垂挂玻璃吊灯与今日菜单画框暖灯条
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(safeElapsed, e);
    }
    for (let i = 0; i < pendants.length; i++) {
      pendants[i].update(safeElapsed, e);
    }
    menuFrame.update(safeElapsed, e);
    if (menuGlowTimer > 0) menuGlowTimer = Math.max(0, menuGlowTimer - safeDt);
    if (menuFaceMat) {
      const pulseBoost = menuGlowTimer > 0 ? Math.sin(Math.min(1, menuGlowTimer / 2.6) * Math.PI) * 0.42 : 0;
      menuFaceMat.emissiveIntensity = 0.22 + dusk * 0.14 + night * 0.24 + pulseBoost;
    }

    // 4. 花瓶鲜花、窗台香草、桌角书堆、壁柱分院小旗与散落卡片轻摆
    for (let i = 0; i < foliages.length; i++) {
      foliages[i].update(safeElapsed, e);
    }
    for (let i = 0; i < bookstacks.length; i++) {
      bookstacks[i].update(safeElapsed);
    }
    draftEnv.windStrength = 0.16 + rawWind * 0.36;
    for (let i = 0; i < wallBanners.length; i++) {
      wallBanners[i].handle.update(safeElapsed + wallBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, e);
    }

    // 5. 交互地面符印与爆发暖星尘更新
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed + i * 0.55);
    }
    for (let i = 0; i < sparkCount; i++) {
      const p = sparks[i];
      if (!p.active) continue;
      p.age += safeDt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.sp.visible = false;
        continue;
      }
      const tn = p.age / p.maxAge;
      p.vy -= 1.05 * safeDt;
      p.sp.position.x += p.vx * safeDt;
      p.sp.position.y += p.vy * safeDt;
      p.sp.position.z += p.vz * safeDt;
      const sc = p.baseScale * (0.72 + 0.45 * (1 - tn));
      p.sp.scale.set(sc, sc, 1);
      p.mat.opacity = Math.sin(tn * Math.PI) * 0.85;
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
