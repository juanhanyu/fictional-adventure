/**
 * js/world3d/layers/cafeteria/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 学院长厅食堂（cafeteria）— 英雄器物、生活烟火气、低模火焰精修与原著 [E] 微交互层（Props Layer）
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
 *      - 取餐口后墙描金画框《阿斯拉长厅今日特供菜单》（H.createOrnateFramePainting withPointLight:false + 高清程序化 Canvas）。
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


/** 程序化编织藤篮贴图（交错藤条横竖压纹，告别塑料桶感） */
function createWovenWickerTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#7e552c';
  ctx.fillRect(0, 0, sz, sz);

  const cell = 16;
  for (let row = 0; row < sz / cell; row++) {
    for (let col = 0; col < sz / cell; col++) {
      const x = col * cell;
      const y = row * cell;
      const horiz = (row + col) % 2 === 0;
      const grad = horiz
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0.0, '#7c5126');
      grad.addColorStop(0.32, '#c89555');
      grad.addColorStop(0.68, '#d4a363');
      grad.addColorStop(1.0, '#784c22');
      ctx.fillStyle = grad;
      if (horiz) {
        ctx.fillRect(x, y + 1.5, cell, cell - 3);
      } else {
        ctx.fillRect(x + 1.5, y, cell - 3, cell);
      }
      ctx.strokeStyle = 'rgba(56, 32, 12, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }
  const tex = createCanvasTex(THREE, tracker, c);
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
  }
  return tex;
}

/** 程序化手工法棍暖金撒粉烤皮与斜切裂口（Grignes）贴图（告别橙红胡萝卜色！） */
function createBaguetteCrustTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 暖麦金褐烘烤皮底色（低饱和温暖麦香金，绝不偏橙胡萝卜！）
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#a6763f');
  grad.addColorStop(0.28, '#cfa062');
  grad.addColorStop(0.55, '#dfc084');
  grad.addColorStop(0.84, '#c79658');
  grad.addColorStop(1.0, '#9c6e3a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 柔白手工撒粉云斑与微焦麦麸点
  for (let i = 0; i < 42; i++) {
    const fx = (i * 67) % w;
    const fy = (i * 113) % h;
    const fr = 14 + (i % 18);
    const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr);
    fg.addColorStop(0, 'rgba(255, 250, 238, 0.34)');
    fg.addColorStop(1, 'rgba(255, 250, 238, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 249, 236, 0.24)' : 'rgba(110, 68, 28, 0.14)';
    ctx.fillRect((i * 59) % w, (i * 97) % h, 4 + (i % 5), 3 + (i % 4));
  }

  // 4 道经典手工法棍斜弧裂口（微焦耳边 + 暖奶白麦芯）
  const slashYs = [105, 205, 305, 405];
  for (let i = 0; i < slashYs.length; i++) {
    const sy = slashYs[i];
    ctx.save();
    ctx.translate(w * 0.5, sy);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#7c4b1e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e4be';
    ctx.beginPath();
    ctx.ellipse(0, 1, 54, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.ellipse(0, 2, 40, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return createCanvasTex(THREE, tracker, c);
}

/** 程序化蓬松白米饭颗粒微浮雕贴图 */
function createRiceGrainTex(THREE, tracker) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 220; i++) {
    const rx = (i * 47) % sz;
    const ry = (i * 79) % sz;
    const ang = ((i * 31) % 360) * (Math.PI / 180);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang);
    ctx.fillStyle = i % 4 === 0 ? '#ede4d0' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = createCanvasTex(THREE, tracker, c);
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
  }
  return tex;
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
    if (!t.obj.geometry.boundingBox) t.obj.geometry.computeBoundingBox();
    const minYOff = t.obj.geometry.boundingBox ? t.obj.geometry.boundingBox.min.y : -t.height * 0.45;
    if (hostParent === t.obj.parent) {
      rig.position.set(t.obj.position.x, t.obj.position.y + minYOff, t.obj.position.z);
    } else {
      rig.position.set(t.worldPos.x, t.worldPos.y + minYOff, t.worldPos.z);
    }

    const inner = new THREE.Mesh(teardropGeo, t.isHearth ? hearthInnerMat : candleCoreMat);
    inner.scale.set(t.radius * 1.40, t.height * 0.90, t.radius * 1.40);
    const outer = new THREE.Mesh(teardropGeo, t.isHearth ? hearthOuterMat : candleOuterMat);
    outer.scale.set(t.radius * 2.05, t.height * 1.15, t.radius * 2.05);
    rig.add(inner, outer);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: t.isHearth ? 0xff9b42 : 0xffd27a,
        transparent: true,
        opacity: t.isHearth ? 0.42 : 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = t.height * 0.48;
      const hs = t.isHearth ? t.height * 1.75 : t.height * 3.1;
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
  drinkOffset = [0, 0],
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

  // 3. 左侧精雕蓬松白米饭团（带米粒纹理柔弧蛋形饭山 + 细密粒团轮廓 + 真实弧形欧芹叶片）
  const riceGroup = new THREE.Group();
  riceGroup.position.set(-0.072, 0.025, 0);
  const riceDomeProfile = [
    new THREE.Vector2(0.098, 0.000),
    new THREE.Vector2(0.094, 0.016),
    new THREE.Vector2(0.082, 0.036),
    new THREE.Vector2(0.058, 0.052),
    new THREE.Vector2(0.028, 0.060),
    new THREE.Vector2(0.002, 0.062),
  ];
  const riceMain = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(riceDomeProfile, 22)), mats.fluffyRice);
  riceMain.scale.set(0.92, 1.0, 1.24);
  riceGroup.add(riceMain);

  // 沿饭堆脊线簇生细腻颗粒微凸，呈现自然手盛蓬松感
  const grainClusterGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 6));
  const grainOffsets = [
    [-0.038, 0.028, 0.045, 1.15, 0.65, 1.05],
    [-0.028, 0.034, -0.048, 1.05, 0.68, 1.12],
    [0.012, 0.042, 0.026, 0.95, 0.62, 1.0],
    [0.014, 0.044, -0.024, 1.0, 0.60, 0.95],
    [-0.014, 0.052, 0.004, 1.1, 0.58, 1.2],
    [0.036, 0.022, 0.052, 0.85, 0.55, 0.9],
    [0.034, 0.022, -0.050, 0.85, 0.55, 0.9],
  ];
  for (let i = 0; i < grainOffsets.length; i++) {
    const [gx, gy, gz, sx, sy, sz] = grainOffsets[i];
    const gp = new THREE.Mesh(grainClusterGeo, mats.fluffyRice);
    gp.position.set(gx, gy, gz);
    gp.scale.set(sx, sy, sz);
    riceGroup.add(gp);
  }

  // 三片真实尖弧欧芹叶点缀饭顶（替代生硬多面体颗粒）
  const herbLeafShape = new THREE.Shape();
  herbLeafShape.moveTo(0, 0);
  herbLeafShape.quadraticCurveTo(0.010, 0.008, 0.008, 0.022);
  herbLeafShape.quadraticCurveTo(0.003, 0.030, 0, 0.034);
  herbLeafShape.quadraticCurveTo(-0.003, 0.030, -0.008, 0.022);
  herbLeafShape.quadraticCurveTo(-0.010, 0.008, 0, 0);
  const herbLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(herbLeafShape, { depth: 0.002, bevelEnabled: false }));
  for (let i = 0; i < 3; i++) {
    const leaf = new THREE.Mesh(herbLeafGeo, mats.freshHerb);
    leaf.position.set(-0.008, 0.062, 0.002);
    leaf.rotation.set(1.18, (i * Math.PI * 2) / 3 + 0.3, 0.2);
    riceGroup.add(leaf);
  }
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

  // 6. 可选配饮：透亮蜜桃冰茶玻璃高脚杯（含冰块折射微晶，支持独立微调杯距以留出呼吸净空）
  if (withDrink) {
    const dx = Array.isArray(drinkOffset) ? (drinkOffset[0] || 0) : 0;
    const dz = Array.isArray(drinkOffset) ? (drinkOffset[1] || 0) : 0;
    const gx = 0.24 + dx;
    const gz = -0.175 + dz;
    const glassProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.034, 0.000),
      new THREE.Vector2(0.030, 0.008),
      new THREE.Vector2(0.042, 0.118),
      new THREE.Vector2(0.038, 0.120),
      new THREE.Vector2(0.027, 0.014),
    ];
    const goblet = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(glassProfile, 14)), mats.clearGlass);
    goblet.position.set(gx, 0, gz);
    const teaFill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.026, 0.088, 12)), mats.peachTea);
    teaFill.position.set(gx, 0.054, gz);
    const iceCube = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.016, 0.018)), mats.iceCube);
    iceCube.position.set(gx - 0.004, 0.095, gz);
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
  // 奶油旋纹球 + Lathe 饱满心形鲜红草莓与绿萼托（彻底告别倒置尖锥！）+ 翠绿薄荷双叶
  const creamDot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(width * 0.18, 10, 8)), mats.cream);
  creamDot.position.set(0, height + width * 0.10, 0);
  const berryProf = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(width * 0.13, width * 0.04),
    new THREE.Vector2(width * 0.18, width * 0.11),
    new THREE.Vector2(width * 0.15, width * 0.20),
    new THREE.Vector2(width * 0.08, width * 0.28),
    new THREE.Vector2(0.001, width * 0.31),
  ];
  const berry = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(berryProf, 12)), mats.strawberry);
  berry.position.set(width * 0.05, height + width * 0.11, 0.005);
  berry.rotation.z = -0.18;
  const calyx = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(width * 0.12, width * 0.04, width * 0.03, 5)), mats.freshHerb);
  calyx.position.set(width * 0.05, height + width * 0.115, 0.005);
  const mintA = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(width * 0.14, 7, 6)), mats.freshHerb);
  mintA.scale.set(1.4, 0.22, 0.72);
  mintA.position.set(-width * 0.14, height + width * 0.15, -0.01);
  mintA.rotation.set(0.25, 0.5, 0.35);
  const mintB = mintA.clone();
  mintB.position.set(-width * 0.08, height + width * 0.14, 0.018);
  mintB.rotation.set(-0.2, -0.4, 0.25);
  sg.add(creamDot, berry, calyx, mintA, mintB);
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

  // 高脚雪瓷底盘（底面严格 y = 0.000，外径加宽至 0.215 完美承托闭合钟形玻璃罩！）
  const standProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.096, 0.000),
    new THREE.Vector2(0.084, 0.016),
    new THREE.Vector2(0.034, 0.044),
    new THREE.Vector2(0.038, 0.072),
    new THREE.Vector2(0.195, 0.084),
    new THREE.Vector2(0.215, 0.098),
    new THREE.Vector2(0.208, 0.102),
    new THREE.Vector2(0.184, 0.090),
    new THREE.Vector2(0.002, 0.088),
  ];
  const standMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standProfile, 26)), mats.porcelain);
  const standRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.211, 0.004, 6, 30)), mats.gold);
  standRim.rotation.x = Math.PI * 0.5;
  standRim.position.y = 0.100;
  root.add(standMesh, standRim);

  // 下层：完整分层圆柱提拉米苏主蛋糕（4 层鲜明叠加 + 可可顶面 + 草莓薄荷花环）
  const cakeY = 0.090;
  const cakeLayers = [
    { h: 0.022, r: 0.128, mat: mats.espressoBiscuit },
    { h: 0.032, r: 0.130, mat: mats.mascarpone },
    { h: 0.022, r: 0.128, mat: mats.espressoBiscuit },
    { h: 0.032, r: 0.130, mat: mats.mascarpone },
    { h: 0.010, r: 0.131, mat: mats.cocoaDust },
  ];
  let cy = cakeY;
  for (let i = 0; i < cakeLayers.length; i++) {
    const cl = cakeLayers[i];
    const disc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(cl.r, cl.r, cl.h, 22)), cl.mat);
    disc.position.y = cy + cl.h * 0.5;
    root.add(disc);
    cy += cl.h;
  }

  // 顶冠奶油花、Lathe 心形草莓与翠绿薄荷叶环（饱满润泽零尖锥！）
  const puffGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));
  const berryGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.011, 0.003),
    new THREE.Vector2(0.015, 0.010),
    new THREE.Vector2(0.013, 0.018),
    new THREE.Vector2(0.007, 0.024),
    new THREE.Vector2(0.001, 0.027),
  ], 12));
  const leafGeo = tracker.geo(new THREE.SphereGeometry(0.013, 7, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pr = 0.070;
    const puff = new THREE.Mesh(puffGeo, mats.cream);
    puff.position.set(Math.cos(a) * pr, cy + 0.009, Math.sin(a) * pr);
    const berry = new THREE.Mesh(berryGeo, mats.strawberry);
    berry.position.set(Math.cos(a) * pr, cy + 0.014, Math.sin(a) * pr);
    berry.rotation.z = Math.sin(a) * 0.18;
    const leaf = new THREE.Mesh(leafGeo, mats.freshHerb);
    leaf.scale.set(1.45, 0.24, 0.72);
    leaf.position.set(Math.cos(a + 0.35) * (pr - 0.014), cy + 0.011, Math.sin(a + 0.35) * (pr - 0.014));
    leaf.rotation.y = -a;
    root.add(puff, berry, leaf);
  }
  if (!twoTier) {
    const centerPuff = new THREE.Mesh(puffGeo, mats.cream);
    centerPuff.scale.setScalar(1.25);
    centerPuff.position.set(0, cy + 0.012, 0);
    const centerBerry = new THREE.Mesh(berryGeo, mats.strawberry);
    centerBerry.scale.setScalar(1.22);
    centerBerry.position.set(0, cy + 0.018, 0);
    const cLeafA = new THREE.Mesh(leafGeo, mats.freshHerb);
    cLeafA.scale.set(1.55, 0.24, 0.75);
    cLeafA.position.set(-0.018, cy + 0.014, 0.012);
    cLeafA.rotation.set(0.18, 0.65, 0.16);
    const cLeafB = cLeafA.clone();
    cLeafB.position.set(0.018, cy + 0.014, -0.012);
    cLeafB.rotation.set(-0.18, -2.45, 0.16);
    root.add(centerPuff, centerBerry, cLeafA, cLeafB);
  }

  // 可选双层雪瓷甜品架上层（仅在显式开启 twoTier 时构建；默认单层保持紧凑半球罩比例）
  if (twoTier) {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.22, 10)), mats.gold);
    rod.position.y = cy + 0.10;
    const upperPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.112, 0.096, 0.014, 22)), mats.porcelain);
    upperPlate.position.y = cy + 0.165;
    const upperRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.111, 0.0032, 6, 24)), mats.gold);
    upperRim.rotation.x = Math.PI * 0.5;
    upperRim.position.y = cy + 0.172;
    const handleLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.004, 8, 16)), mats.gold);
    handleLoop.position.y = cy + 0.258;
    root.add(rod, upperPlate, upperRim, handleLoop);

    const sliceA = buildTiramisuSlice(THREE, tracker, mats, { width: 0.062, depth: 0.074, height: 0.046 });
    sliceA.position.set(-0.036, cy + 0.172, 0.008);
    sliceA.rotation.y = 0.28;
    const sliceB = buildTiramisuSlice(THREE, tracker, mats, { width: 0.062, depth: 0.074, height: 0.046 });
    sliceB.position.set(0.038, cy + 0.172, -0.010);
    sliceB.rotation.y = -0.35;
    root.add(sliceA, sliceB);
  }

  // 低矮通透半球玻璃钟罩（FrontSide 低雾度水晶玻璃 + 清晰细亮底口玻璃环 + 晶莹顶珠提手，零 transmission！）
  let clocheGroup = null;
  if (withCloche) {
    clocheGroup = new THREE.Group();
    clocheGroup.position.y = 0.095;
    const clocheR = twoTier ? 0.196 : 0.188;
    const wallH = twoTier ? 0.320 : 0.072;
    const domeH = twoTier ? 0.140 : 0.138;
    const bellPts = [
      new THREE.Vector2(clocheR + 0.004, 0.000),
      new THREE.Vector2(clocheR, 0.012),
      new THREE.Vector2(clocheR, wallH * 0.50),
      new THREE.Vector2(clocheR, wallH),
    ];
    const domeSegs = 18;
    for (let s = 1; s <= domeSegs; s++) {
      const a = (s / domeSegs) * (Math.PI * 0.5);
      const r = Math.max(0.002, clocheR * Math.cos(a));
      const y = wallH + domeH * Math.sin(a);
      bellPts.push(new THREE.Vector2(r, y));
    }
    const dome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellPts, 32)), mats.clocheGlass);
    dome.renderOrder = 4;
    // 清晰细亮底口玻璃厚唇环 + 纤细香槟金嵌底丝线
    const glassLipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(clocheR + 0.001, 0.0046, 10, 36)), mats.clocheRimGlass);
    glassLipRing.rotation.x = Math.PI * 0.5;
    glassLipRing.position.y = 0.006;
    glassLipRing.renderOrder = 5;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(clocheR + 0.004, 0.0024, 8, 32)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.003;

    const topY = wallH + domeH;
    const finialNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.012, 0.0026, 8, 16)), mats.gold);
    finialNeck.rotation.x = Math.PI * 0.5;
    finialNeck.position.y = topY + 0.002;
    const glassFinial = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.000),
        new THREE.Vector2(0.010, 0.004),
        new THREE.Vector2(0.008, 0.012),
        new THREE.Vector2(0.020, 0.025),
        new THREE.Vector2(0.021, 0.034),
        new THREE.Vector2(0.012, 0.043),
        new THREE.Vector2(0.002, 0.046),
      ], 18)),
      mats.clocheRimGlass
    );
    glassFinial.position.y = topY + 0.002;
    glassFinial.renderOrder = 5;
    clocheGroup.add(dome, glassLipRing, baseRing, finialNeck, glassFinial);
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


/** 构建哥特落地青铜五头烛台（彻底替代室内户外黑铁街灯，0 死白爆光灯芯，典雅暖金摇曳烛焰） */
function buildGothicFloorCandelabrum(THREE, tracker, H, worldTex, mats, { height = 2.15, phase = 0 } = {}) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, {
    w: 0.92,
    d: 0.92,
    opacity: 0.40,
    y: 0.009,
    shape: 'oval',
    color: 0x1b1410,
  });
  g.add(sh);

  // 雕花青铜三足基座与车旋细长柱身（LatheGeometry）
  const colProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.16, 0.20),
    new THREE.Vector2(0.075, 0.34),
    new THREE.Vector2(0.056, height * 0.42),
    new THREE.Vector2(0.088, height * 0.46),
    new THREE.Vector2(0.052, height * 0.50),
    new THREE.Vector2(0.044, height - 0.38),
    new THREE.Vector2(0.082, height - 0.30),
    new THREE.Vector2(0.048, height - 0.18),
    new THREE.Vector2(0.095, height - 0.08),
    new THREE.Vector2(0.002, height - 0.05),
  ];
  const column = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 16)), mats.antiqueBronze);
  column.castShadow = true;
  g.add(column);

  // 三条涡卷青铜狮爪落地支脚
  const footCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.34, 0),
    new THREE.Vector3(0.20, 0.26, 0),
    new THREE.Vector3(0.28, 0.10, 0),
    new THREE.Vector3(0.32, 0.02, 0),
  ]);
  const footGeo = tracker.geo(new THREE.TubeGeometry(footCurve, 12, 0.024, 7, false));
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(footGeo, mats.antiqueBronze);
    f.rotation.y = (i / 3) * Math.PI * 2;
    g.add(f);
  }

  // 鎏金束腰环
  [0.20, height * 0.46, height - 0.30].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 0 ? 0.155 : 0.088, 0.013, 8, 18)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    g.add(ring);
  });

  // 4 条 S 弯哥特花枝烛臂 + 中央主烛（共 5 支温润蜜蜡长烛）
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, height - 0.32, 0),
    new THREE.Vector3(0.18, height - 0.40, 0),
    new THREE.Vector3(0.30, height - 0.28, 0),
    new THREE.Vector3(0.32, height - 0.14, 0),
  ]);
  const armGeo = tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.015, 7, false));
  const bobecheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.072, 0.022),
    new THREE.Vector2(0.068, 0.036),
    new THREE.Vector2(0.032, 0.028),
    new THREE.Vector2(0.002, 0.026),
  ], 14));
  const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.24, 10));
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.015, 0.016),
    new THREE.Vector2(0.018, 0.036),
    new THREE.Vector2(0.010, 0.068),
    new THREE.Vector2(0.001, 0.095),
  ], 10));
  const flameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe8a3 }));
  const flameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffa63d,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const candlePositions = [[0, height - 0.06, 0]];
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(armGeo, mats.antiqueBronze);
    arm.rotation.y = ang;
    g.add(arm);
    candlePositions.push([Math.cos(ang) * 0.32, height - 0.14, -Math.sin(ang) * 0.32]);
  }

  const flameRigs = [];
  for (let i = 0; i < candlePositions.length; i++) {
    const [cx, cy, cz] = candlePositions[i];
    const bob = new THREE.Mesh(bobecheGeo, mats.brass);
    bob.position.set(cx, cy, cz);
    const wax = new THREE.Mesh(waxGeo, mats.cream);
    wax.position.set(cx, cy + 0.14, cz);
    g.add(bob, wax);

    const rig = new THREE.Group();
    rig.position.set(cx, cy + 0.26, cz);
    const flIn = new THREE.Mesh(flameGeo, flameCoreMat);
    const flOut = new THREE.Mesh(flameGeo, flameOuterMat);
    flOut.scale.set(1.55, 1.24, 1.55);
    rig.add(flIn, flOut);

    let haloMat = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffc66b,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.05;
      halo.scale.set(0.36, 0.36, 1);
      rig.add(halo);
    }
    g.add(rig);
    flameRigs.push({ rig, haloMat, phase: phase + i * 1.3 });
  }

  return {
    group: g,
    update(elapsed, env) {
      const dusk = (env && env.duskFactor) || 0.6;
      const night = (env && env.nightFactor) || 0.1;
      for (let i = 0; i < flameRigs.length; i++) {
        const f = flameRigs[i];
        const w = 0.92 + 0.12 * Math.sin(elapsed * 7.8 + f.phase);
        f.rig.scale.set(1.0, w, 1.0);
        f.rig.rotation.z = Math.sin(elapsed * 4.8 + f.phase) * 0.055;
        if (f.haloMat) {
          f.haloMat.opacity = Math.min(0.28, (0.14 + dusk * 0.05 + night * 0.08) * w);
        }
      }
    },
  };
}

/** 构建雪瓷小花瓶 + 真实立体弯曲叶茎与五瓣雪白/冰蓝花朵（彻底告别多面体花球与糊片！） */
function buildTableHerbFlowerVase(THREE, tracker, H, mats, { seed = 11 } = {}) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, { w: 0.18, d: 0.18, opacity: 0.26, y: 0.002, shape: 'oval', color: 0x1b1410 });
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.044, 0.000),
    new THREE.Vector2(0.058, 0.068),
    new THREE.Vector2(0.032, 0.132),
    new THREE.Vector2(0.042, 0.165),
    new THREE.Vector2(0.036, 0.168),
  ];
  const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 18)), mats.porcelain);
  const blueCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.004, 6, 16)), mats.royalBlue);
  blueCollar.rotation.x = Math.PI * 0.5;
  blueCollar.position.y = 0.132;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.041, 0.003, 6, 16)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.position.y = 0.166;
  g.add(sh, vase, blueCollar, goldRim);

  // 真实 3D 弯曲尖叶片几何（叶柄 + 尖弧双侧叶缘）
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.026, 0.028, 0.018, 0.068);
  leafShape.quadraticCurveTo(0.008, 0.088, 0, 0.098);
  leafShape.quadraticCurveTo(-0.008, 0.088, -0.018, 0.068);
  leafShape.quadraticCurveTo(-0.026, 0.028, 0, 0);
  const leafGeo = tracker.geo(new THREE.ExtrudeGeometry(leafShape, { depth: 0.0028, bevelEnabled: false }));
  const petalGeo = tracker.geo(new THREE.SphereGeometry(0.011, 7, 6));
  petalGeo.scale(1.0, 0.35, 1.45);
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.006, 6, 6));

  const bouquet = new THREE.Group();
  bouquet.position.y = 0.155;
  g.add(bouquet);

  // 8 片错落舒展的真实翠绿尖叶片
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + (seed % 7) * 0.17;
    const tilt = 0.52 + (i % 3) * 0.24;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.freshHerb : mats.deepLeaf);
    leaf.position.set(Math.cos(ang) * 0.014, 0.005 + (i % 2) * 0.012, Math.sin(ang) * 0.014);
    leaf.rotation.set(Math.cos(ang) * tilt, -ang, -Math.sin(ang) * tilt);
    const sc = 0.85 + (i % 3) * 0.16;
    leaf.scale.set(sc, sc, 1);
    bouquet.add(leaf);
  }

  // 5 支细弧花茎 + 5 瓣雪白/冰蓝铃兰花朵 + 金色花蕊
  const flowerSpecs = [
    { x: 0.0, y: 0.135, z: 0.0, white: true, sc: 1.05 },
    { x: -0.048, y: 0.105, z: 0.032, white: false, sc: 0.92 },
    { x: 0.052, y: 0.112, z: -0.028, white: true, sc: 0.95 },
    { x: 0.026, y: 0.095, z: 0.046, white: false, sc: 0.88 },
    { x: -0.038, y: 0.100, z: -0.042, white: true, sc: 0.90 },
  ];
  for (let i = 0; i < flowerSpecs.length; i++) {
    const fs = flowerSpecs[i];
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fs.x * 0.18, -0.01, fs.z * 0.18),
      new THREE.Vector3(fs.x * 0.65, fs.y * 0.58, fs.z * 0.65),
      new THREE.Vector3(fs.x, fs.y, fs.z),
    ]);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0032, 5, false)), mats.deepLeaf);
    bouquet.add(stem);

    const bloom = new THREE.Group();
    bloom.position.set(fs.x, fs.y, fs.z);
    bloom.rotation.set(fs.z * 3.8, i * 0.9, -fs.x * 3.8);
    bloom.scale.setScalar(fs.sc);
    const pMat = fs.white ? mats.snowFlower : mats.iceFlower;
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, pMat);
      pet.position.set(Math.cos(pa) * 0.012, 0.002, Math.sin(pa) * 0.012);
      pet.rotation.y = -pa;
      pet.rotation.x = 0.25;
      bloom.add(pet);
    }
    const core = new THREE.Mesh(stamenGeo, mats.gold);
    core.position.y = 0.005;
    bloom.add(core);
    bouquet.add(bloom);
  }

  return {
    group: g,
    update(elapsed) {
      bouquet.rotation.z = Math.sin(elapsed * 1.4 + seed) * 0.016;
      bouquet.rotation.x = Math.cos(elapsed * 1.1 + seed) * 0.012;
    },
  };
}

/** 构建精雕哥特山墙腿橡木长餐桌 + 配套雕花长凳 + 阿斯拉蓝金桌旗（桌面严格 y = 0.875，彻底脱积木化！） */
function buildCozyRefectoryTable(THREE, tracker, H, mats, { length = 2.55, depth = 1.12 } = {}) {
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

  const benchOff = depth * 0.67;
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

  // 1. 倒角厚橡木桌面（精准人体工学顶面 y = 0.780m，含斜切边线脚与下裙框）
  const topShape = new THREE.Shape();
  const hw = length * 0.5;
  const hd = depth * 0.5;
  const ch = 0.04;
  topShape.moveTo(-hw + ch, -hd);
  topShape.lineTo(hw - ch, -hd);
  topShape.lineTo(hw, -hd + ch);
  topShape.lineTo(hw, hd - ch);
  topShape.lineTo(hw - ch, hd);
  topShape.lineTo(-hw + ch, hd);
  topShape.lineTo(-hw, hd - ch);
  topShape.lineTo(-hw, -hd + ch);
  topShape.closePath();
  const topGeo = tracker.geo(new THREE.ExtrudeGeometry(topShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  topGeo.rotateX(-Math.PI * 0.5);
  // 底面 0.688 + bevel(0.014) + depth(0.064) + bevel(0.014) = 0.780m 严格精准！
  const top = new THREE.Mesh(topGeo, mats.honeyOak);
  top.position.y = 0.702;
  top.castShadow = true;
  top.receiveShadow = true;
  const underMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.10, 0.032, depth - 0.10)), mats.darkOak);
  underMold.position.y = 0.672;
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.34, 0.10, depth - 0.26)), mats.darkOak);
  apron.position.y = 0.620;
  tg.add(top, underMold, apron);

  // 2. 雕花弧形哥特山墙桌腿（ExtrudeGeometry 束腰弧线 + 中央尖拱镂空 + 阶梯外展爪足）
  const legHalfZ = depth * 0.45;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-legHalfZ, 0.0);
  gableShape.lineTo(-legHalfZ, 0.068);
  gableShape.quadraticCurveTo(-legHalfZ * 0.88, 0.105, -legHalfZ * 0.52, 0.16);
  gableShape.bezierCurveTo(-legHalfZ * 0.26, 0.265, -legHalfZ * 0.24, 0.42, -legHalfZ * 0.54, 0.545);
  gableShape.lineTo(-legHalfZ * 0.78, 0.62);
  gableShape.lineTo(-legHalfZ * 0.78, 0.67);
  gableShape.lineTo(legHalfZ * 0.78, 0.67);
  gableShape.lineTo(legHalfZ * 0.78, 0.62);
  gableShape.lineTo(legHalfZ * 0.54, 0.545);
  gableShape.bezierCurveTo(legHalfZ * 0.24, 0.42, legHalfZ * 0.26, 0.265, legHalfZ * 0.52, 0.16);
  gableShape.quadraticCurveTo(legHalfZ * 0.88, 0.105, legHalfZ, 0.068);
  gableShape.lineTo(legHalfZ, 0.0);
  gableShape.lineTo(legHalfZ * 0.42, 0.0);
  gableShape.quadraticCurveTo(0, 0.09, -legHalfZ * 0.42, 0.0);
  gableShape.closePath();

  // 山墙桌腿中央哥特尖拱透空饰洞
  const cutout = new THREE.Path();
  cutout.moveTo(-0.082, 0.24);
  cutout.lineTo(-0.082, 0.38);
  cutout.quadraticCurveTo(-0.082, 0.47, 0, 0.515);
  cutout.quadraticCurveTo(0.082, 0.47, 0.082, 0.38);
  cutout.lineTo(0.082, 0.24);
  cutout.closePath();
  gableShape.holes.push(cutout);

  const gableLegGeo = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.092,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  gableLegGeo.translate(0, 0, -0.046);
  gableLegGeo.rotateY(Math.PI * 0.5);

  const kneeBraceCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.21, 0),
    new THREE.Vector3(0.09, 0.42, 0),
    new THREE.Vector3(0.24, 0.56, 0),
    new THREE.Vector3(0.42, 0.60, 0)
  );
  const kneeBraceGeo = tracker.geo(new THREE.TubeGeometry(kneeBraceCurve, 12, 0.028, 7, false));
  const wedgeGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.12, 0.045));

  const legSpan = length * 0.37;
  [-legSpan, legSpan].forEach((lx) => {
    const leg = new THREE.Mesh(gableLegGeo, mats.darkOak);
    leg.position.set(lx, 0.0, 0);
    leg.castShadow = true;
    const brace = new THREE.Mesh(kneeBraceGeo, mats.honeyOak);
    brace.position.set(lx, 0.0, 0);
    if (lx > 0) brace.rotation.y = Math.PI;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.115, 0.135)), mats.brass);
    collar.position.set(lx, 0.19, 0);
    const wedge = new THREE.Mesh(wedgeGeo, mats.honeyOak);
    wedge.position.set(lx + (lx > 0 ? 0.13 : -0.13), 0.19, 0);
    wedge.rotation.z = lx > 0 ? -0.16 : 0.16;
    tg.add(leg, brace, collar, wedge);
  });

  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.88, 0.088, 0.10)), mats.darkOak);
  stretcher.position.y = 0.19;
  tg.add(stretcher);

  // 3. 统一阿斯拉皇家蓝金桌旗（含两侧优雅垂坠下摆与金边流苏，精准贴合 y = 0.780m！）
  const runnerW = 0.34;
  const runnerBorder = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length + 0.01, runnerW + 0.05)), mats.royalBlue);
  runnerBorder.rotation.x = -Math.PI * 0.5;
  runnerBorder.position.y = 0.782;
  const runnerGold = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length - 0.04, runnerW + 0.015)), mats.gold);
  runnerGold.rotation.x = -Math.PI * 0.5;
  runnerGold.position.y = 0.783;
  const runner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(length - 0.08, runnerW - 0.03)), mats.linenNapkin);
  runner.rotation.x = -Math.PI * 0.5;
  runner.position.y = 0.784;
  tg.add(runnerBorder, runnerGold, runner);

  const dropH = 0.28;
  const dropW = runnerW + 0.05;
  const dropBlueGeo = tracker.geo(new THREE.PlaneGeometry(dropW, dropH, 12, 10));
  const dPos = dropBlueGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const px = dPos.getX(i);
    const py = dPos.getY(i);
    const u = px / dropW + 0.5;
    const downT = 0.5 - py / dropH;
    const rollOut = downT < 0.16 ? -Math.pow(1 - downT / 0.16, 2) * 0.018 : 0;
    const foldWave = Math.sin(u * Math.PI * 3.0 + 0.35) * 0.016 * downT * downT
      + Math.sin(u * Math.PI * 5.0) * 0.004 * downT;
    const swayOut = Math.sin(downT * Math.PI) * 0.008;
    dPos.setZ(i, rollOut + foldWave + swayOut);
  }
  dPos.needsUpdate = true;
  dropBlueGeo.computeVertexNormals();
  const fringePts = [];
  for (let k = 0; k <= 12; k++) {
    const u = k / 12;
    const lz = (u - 0.5) * (dropW + 0.005);
    const lx = Math.sin(u * Math.PI * 3.0 + 0.35) * 0.016 + Math.sin(u * Math.PI * 5.0) * 0.004;
    fringePts.push(new THREE.Vector3(lx, 0, lz));
  }
  const dropTrimGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fringePts), 14, 0.009, 6, false));
  [-1, 1].forEach((side) => {
    const drop = new THREE.Mesh(dropBlueGeo, mats.royalBlue);
    drop.rotation.y = side * Math.PI * 0.5;
    drop.position.set(side * (length * 0.5 + 0.018), 0.780 - dropH * 0.5, 0);
    const fringe = new THREE.Mesh(dropTrimGeo, mats.gold);
    fringe.position.set(side * (length * 0.5 + 0.018), 0.780 - dropH, 0);
    if (side < 0) fringe.scale.x = -1;
    tg.add(drop, fringe);
  });

  // 4. 前后配套哥特雕花弧腿橡木长凳（座顶精确校准 0.450m）
  const bLegShape = new THREE.Shape();
  bLegShape.moveTo(-0.175, 0);
  bLegShape.lineTo(-0.175, 0.042);
  bLegShape.quadraticCurveTo(-0.12, 0.13, -0.095, 0.26);
  bLegShape.lineTo(-0.145, 0.38);
  bLegShape.lineTo(0.145, 0.38);
  bLegShape.lineTo(0.095, 0.26);
  bLegShape.quadraticCurveTo(0.12, 0.13, 0.175, 0.042);
  bLegShape.lineTo(0.175, 0);
  bLegShape.lineTo(0.085, 0);
  bLegShape.quadraticCurveTo(0, 0.08, -0.085, 0);
  bLegShape.closePath();
  const benchLegGeo = tracker.geo(new THREE.ExtrudeGeometry(bLegShape, {
    depth: 0.066,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  benchLegGeo.translate(0, 0, -0.033);
  benchLegGeo.rotateY(Math.PI * 0.5);

  const bSeatGeo = tracker.geo(new THREE.BoxGeometry(length - 0.20, 0.058, 0.36));
  const bApronGeo = tracker.geo(new THREE.BoxGeometry(length - 0.36, 0.052, 0.24));
  const bStretcherGeo = tracker.geo(new THREE.BoxGeometry(length * 0.78, 0.048, 0.058));

  [-benchOff, benchOff].forEach((bz) => {
    const seat = new THREE.Mesh(bSeatGeo, mats.honeyOak);
    seat.position.set(0, 0.421, bz);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const seatApron = new THREE.Mesh(bApronGeo, mats.darkOak);
    seatApron.position.set(0, 0.368, bz);
    const bStr = new THREE.Mesh(bStretcherGeo, mats.darkOak);
    bStr.position.set(0, 0.135, bz);
    tg.add(seat, seatApron, bStr);
    [-legSpan * 0.90, legSpan * 0.90].forEach((blx) => {
      const bLeg = new THREE.Mesh(benchLegGeo, mats.darkOak);
      bLeg.position.set(blx, 0.0, bz);
      tg.add(bLeg);
    });
  });

  return tg;
}

/** 构建取餐口「午后甜点与红茶橡木取餐台」（宽 2.38, 深 1.12, 顶面严格 y = 0.96） */
function buildAfternoonServingCounter(THREE, tracker, H, mats) {
  const cg = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.86,
    d: 1.62,
    opacity: 0.44,
    y: 0.010,
    shape: 'rect',
    color: 0x1b1410,
  });
  cg.add(shadow);

  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.12, 1.10)), mats.darkOak);
  plinth.position.y = 0.06;
  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.76, 1.02)), mats.honeyOak);
  body.position.y = 0.50;
  body.castShadow = true;
  body.receiveShadow = true;

  // 正面雕花哥特尖拱实木饰框面板 + 车旋角柱 + 上排双抽屉与黄铜环拉手（彻底告别简陋方框贴片！）
  const sbColGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.76, 10));
  const sbColRingGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.010, 6, 16));
  [-1.12, 0, 1.12].forEach((px) => {
    const pil = new THREE.Mesh(sbColGeo, mats.darkOak);
    pil.position.set(px, 0.50, 0.52);
    const rTop = new THREE.Mesh(sbColRingGeo, mats.gold);
    rTop.rotation.x = Math.PI * 0.5;
    rTop.position.set(px, 0.83, 0.52);
    const rBot = new THREE.Mesh(sbColRingGeo, mats.gold);
    rBot.rotation.x = Math.PI * 0.5;
    rBot.position.set(px, 0.17, 0.52);
    cg.add(pil, rTop, rBot);
  });
  const sbPanelOuter = new THREE.Shape();
  sbPanelOuter.moveTo(-0.44, -0.21);
  sbPanelOuter.lineTo(0.44, -0.21);
  sbPanelOuter.lineTo(0.44, 0.21);
  sbPanelOuter.lineTo(-0.44, 0.21);
  sbPanelOuter.closePath();
  const sbArchHole = new THREE.Path();
  sbArchHole.moveTo(-0.33, -0.14);
  sbArchHole.lineTo(-0.33, 0.02);
  sbArchHole.quadraticCurveTo(-0.33, 0.12, 0, 0.155);
  sbArchHole.quadraticCurveTo(0.33, 0.12, 0.33, 0.02);
  sbArchHole.lineTo(0.33, -0.14);
  sbArchHole.closePath();
  sbPanelOuter.holes.push(sbArchHole);
  const sbReliefGeo = tracker.geo(new THREE.ExtrudeGeometry(sbPanelOuter, {
    depth: 0.030,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const sbPullGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 14, Math.PI));
  [-0.56, 0.56].forEach((px) => {
    // 下部雕花哥特拱柜门
    const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.38, 0.022)), mats.darkOak);
    recess.position.set(px, 0.38, 0.510);
    const relief = new THREE.Mesh(sbReliefGeo, mats.honeyOak);
    relief.position.set(px, 0.38, 0.515);
    const goldBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.44, 0.012)), mats.brass);
    goldBorder.position.set(px, 0.38, 0.512);
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), mats.gold);
    crest.scale.set(1.0, 1.32, 0.35);
    crest.position.set(px, 0.37, 0.542);
    // 上部实用抽屉与黄铜吊环拉手
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.15, 0.034)), mats.darkOak);
    drawer.position.set(px, 0.72, 0.518);
    const drawerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.10, 0.014)), mats.brass);
    drawerTrim.position.set(px, 0.72, 0.532);
    const pull = new THREE.Mesh(sbPullGeo, mats.gold);
    pull.rotation.z = Math.PI;
    pull.position.set(px, 0.715, 0.544);
    cg.add(goldBorder, recess, relief, crest, drawer, drawerTrim, pull);
  });

  // 奶油卡拉拉大理石倒角台面（顶面精确 y = 0.960m + 前缘古典圆弧线脚）
  const sbW = 1.24;
  const sbD = 0.59;
  const sbC = 0.038;
  const sbShape = new THREE.Shape();
  sbShape.moveTo(-sbW + sbC, -sbD);
  sbShape.lineTo(sbW - sbC, -sbD);
  sbShape.lineTo(sbW, -sbD + sbC);
  sbShape.lineTo(sbW, sbD - sbC);
  sbShape.lineTo(sbW - sbC, sbD);
  sbShape.lineTo(-sbW + sbC, sbD);
  sbShape.lineTo(-sbW, sbD - sbC);
  sbShape.lineTo(-sbW, -sbD + sbC);
  sbShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(sbShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  topSlabGeo.rotateX(-Math.PI * 0.5);
  const tsPos = topSlabGeo.attributes.position;
  const tsUv = topSlabGeo.attributes.uv;
  if (tsPos && tsUv) {
    for (let i = 0; i < tsPos.count; i++) {
      tsUv.setXY(i, ((tsPos.getX(i) + sbW) / (sbW * 2)) * 2.0, ((tsPos.getZ(i) + sbD) / (sbD * 2)) * 1.0);
    }
    tsUv.needsUpdate = true;
  }
  // y = 0.892 => 底面 0.880, 顶面精确 0.892 + 0.056 + 0.012 = 0.960m！
  const topSlab = new THREE.Mesh(topSlabGeo, mats.marbleTop);
  topSlab.position.y = 0.892;
  topSlab.receiveShadow = true;

  // 前缘古典倒角线脚（Ogee Bullnose Molding + 归一化卡拉拉石脉 UV，零横向拉伸！）
  const frontMoldShape = new THREE.Shape();
  frontMoldShape.moveTo(0.0, 0.0);
  frontMoldShape.lineTo(0.030, 0.008);
  frontMoldShape.quadraticCurveTo(0.042, 0.022, 0.028, 0.036);
  frontMoldShape.lineTo(0.036, 0.052);
  frontMoldShape.lineTo(0.0, 0.052);
  frontMoldShape.closePath();
  const frontMoldGeo = tracker.geo(new THREE.ExtrudeGeometry(frontMoldShape, {
    depth: 2.46,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  frontMoldGeo.rotateY(Math.PI * 0.5);
  frontMoldGeo.translate(-1.23, 0.884, 0.588);
  const fmPos = frontMoldGeo.attributes.position;
  const fmUv = frontMoldGeo.attributes.uv;
  if (fmPos && fmUv) {
    for (let i = 0; i < fmPos.count; i++) {
      fmUv.setXY(i, ((fmPos.getX(i) + 1.23) / 2.46) * 2.0, ((fmPos.getY(i) - 0.884) / 0.052) * 0.12);
    }
    fmUv.needsUpdate = true;
  }
  const frontMold = new THREE.Mesh(frontMoldGeo, mats.marbleTop);

  const topBrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.024, 1.20)), mats.brass);
  topBrass.position.y = 0.872;
  cg.add(plinth, body, topSlab, frontMold, topBrass);

  // 右前角精雕欧式高光釉面雪瓷水壶（32 段弧腹车旋壶身 + 皇家钴蓝釉带 + 香槟金细颈环 + 鹅颈倾倒壶嘴 + S 形单耳提手，彻底告别塑料灰圆柱！）
  const pitcher = new THREE.Group();
  pitcher.position.set(0.98, 0.96, 0.32);
  pitcher.rotation.y = 0.26;

  const pitcherShadow = H.createContactShadowDecal(tracker, {
    w: 0.24,
    d: 0.24,
    opacity: 0.30,
    y: 0.003,
    shape: 'oval',
    color: 0x1b1410,
  });
  pitcher.add(pitcherShadow);

  const pitcherProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.062, 0.000),
    new THREE.Vector2(0.066, 0.010),
    new THREE.Vector2(0.056, 0.022),
    new THREE.Vector2(0.046, 0.036),
    new THREE.Vector2(0.072, 0.068),
    new THREE.Vector2(0.092, 0.112),
    new THREE.Vector2(0.088, 0.152),
    new THREE.Vector2(0.062, 0.188),
    new THREE.Vector2(0.044, 0.214),
    new THREE.Vector2(0.046, 0.236),
    new THREE.Vector2(0.058, 0.262),
    new THREE.Vector2(0.054, 0.268),
    new THREE.Vector2(0.044, 0.262),
    new THREE.Vector2(0.036, 0.228),
    new THREE.Vector2(0.002, 0.215),
  ];
  const pitcherBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pitcherProfile, 32)), mats.glazedPorcelain);
  pitcher.add(pitcherBody);

  // 壶腹皇家钴蓝高光釉面饰带
  const cobaltBandProfile = [
    new THREE.Vector2(0.0844, 0.090),
    new THREE.Vector2(0.0934, 0.112),
    new THREE.Vector2(0.0914, 0.138),
    new THREE.Vector2(0.0894, 0.146),
  ];
  const cobaltBand = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cobaltBandProfile, 32)), mats.glazedCobalt);
  pitcher.add(cobaltBand);

  // 香槟金底座环、腰线双细环、纤细颈环与壶口金沿
  [
    { y: 0.010, r: 0.066, tr: 0.0036 },
    { y: 0.090, r: 0.0845, tr: 0.0028 },
    { y: 0.146, r: 0.0895, tr: 0.0028 },
    { y: 0.214, r: 0.046, tr: 0.0046 },
    { y: 0.265, r: 0.0565, tr: 0.0032 },
  ].forEach((rg) => {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rg.r, rg.tr, 10, 28)), mats.gold);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = rg.y;
    pitcher.add(ring);
  });

  // 优雅鹅颈倾倒壶嘴（自上腹平顺外挑上扬 + 鎏金壶嘴口环）
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.148, 0),
    new THREE.Vector3(-0.102, 0.182, 0),
    new THREE.Vector3(-0.116, 0.236, 0),
    new THREE.Vector3(-0.132, 0.258, 0),
  ]);
  const spoutMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 18, 0.0135, 12, false)), mats.glazedPorcelain);
  const spoutBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.017, 0.0030, 8, 16)), mats.gold);
  spoutBaseRing.position.set(-0.078, 0.156, 0);
  spoutBaseRing.rotation.set(0, Math.PI * 0.5, 0.62);
  const spoutTipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0145, 0.0026, 8, 16)), mats.gold);
  spoutTipRing.position.set(-0.133, 0.259, 0);
  spoutTipRing.rotation.set(0, Math.PI * 0.5, 0.68);
  pitcher.add(spoutMesh, spoutBaseRing, spoutTipRing);

  // 优雅 S 形弧线单耳提手（高挑拇指珠饰 + 上下鎏金接铆花结）
  const earHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.044, 0.234, 0),
    new THREE.Vector3(0.094, 0.254, 0),
    new THREE.Vector3(0.132, 0.204, 0),
    new THREE.Vector3(0.122, 0.134, 0),
    new THREE.Vector3(0.084, 0.098, 0),
  ]);
  const earHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earHandleCurve, 22, 0.0105, 10, false)), mats.glazedPorcelain);
  const thumbBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.0125, 10, 8)), mats.gold);
  thumbBead.position.set(0.094, 0.263, 0);
  const handleBossTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.012, 8, 8)), mats.gold);
  handleBossTop.position.set(0.047, 0.234, 0);
  const handleBossBot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 8)), mats.gold);
  handleBossBot.position.set(0.086, 0.098, 0);
  pitcher.add(earHandle, thumbBead, handleBossTop, handleBossBot);

  cg.add(pitcher);

  return cg;
}

/** 构建真实手工编织大号浅藤篮 + 斜躺圆润撒粉法棍（>=55° 自然斜卧，彻底告别直插胡萝卜！） */
function buildBaguetteWickerBasket(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  const sh = H.createContactShadowDecal(tracker, { w: 0.72, d: 0.56, opacity: 0.30, y: 0.003, shape: 'oval', color: 0x1b1410 });

  // 更宽敞的浅口手工编织藤篮（外扩浅盆，自然承托斜躺法棍）
  const basketProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.205, 0.000),
    new THREE.Vector2(0.248, 0.036),
    new THREE.Vector2(0.286, 0.105),
    new THREE.Vector2(0.305, 0.152),
    new THREE.Vector2(0.288, 0.160),
    new THREE.Vector2(0.198, 0.024),
    new THREE.Vector2(0.002, 0.020),
  ];
  const basket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketProfile, 26)), mats.wicker);
  basket.scale.set(1.16, 1.0, 0.84);
  const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.298, 0.020, 10, 28)), mats.wicker);
  rim.rotation.x = Math.PI * 0.5;
  rim.scale.set(1.16, 0.84, 1.0);
  rim.position.y = 0.154;
  // 褶皱奶油亚麻布衬沿篮口柔和翻折
  const cloth = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.278, 0.025, 8, 24)), mats.linenNapkin);
  cloth.rotation.x = Math.PI * 0.5;
  cloth.scale.set(1.13, 0.82, 1.0);
  cloth.position.y = 0.146;
  const clothFloor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.20, 0.018, 18)), mats.linenNapkin);
  clothFloor.scale.set(1.12, 1.0, 0.82);
  clothFloor.position.y = 0.032;
  g.add(sh, basket, rim, cloth, clothFloor);

  // 饱满加粗、两端圆润收弧的手工撒粉法棍（LatheGeometry 饱满圆柱+半球圆头，彻底告别尖头胡萝卜！）
  const bagProfile = [
    new THREE.Vector2(0.002, -0.240),
    new THREE.Vector2(0.028, -0.228),
    new THREE.Vector2(0.047, -0.200),
    new THREE.Vector2(0.056, -0.150),
    new THREE.Vector2(0.058, -0.055),
    new THREE.Vector2(0.058, 0.055),
    new THREE.Vector2(0.056, 0.150),
    new THREE.Vector2(0.047, 0.200),
    new THREE.Vector2(0.028, 0.228),
    new THREE.Vector2(0.002, 0.240),
  ];
  const bagGeo = tracker.geo(new THREE.LatheGeometry(bagProfile, 18));
  // 全部自然斜躺于浅藤篮边沿（倾角 62°~76°，绝不直挺挺竖插！）
  const bagSpecs = [
    [-0.03, 0.115, -0.05, 0.18, 0.22, 1.24],
    [0.02, 0.145, 0.04, -0.20, -0.28, 1.14],
    [-0.02, 0.185, -0.01, 0.14, 0.12, 1.08],
    [0.05, 0.132, -0.08, -0.16, 0.42, 1.28],
  ];
  for (let i = 0; i < bagSpecs.length; i++) {
    const [bx, by, bz, rx, ry, rz] = bagSpecs[i];
    const loaf = new THREE.Mesh(bagGeo, mats.breadCrust);
    loaf.position.set(bx, by, bz);
    loaf.rotation.set(rx, ry, rz);
    g.add(loaf);
  }
  return g;
}

/** 构建经典横杆黄铜画廊射灯管（精致美术馆双短柄+半圆黄铜灯罩管+温润暖灯条，彻底告别双触须甲虫！） */
function buildVintageBrassGallerySconce(THREE, tracker, worldTex, mats, { width = 1.22, height = 0.98 } = {}) {
  const sg = new THREE.Group();
  const topY = height * 0.5;
  const barW = Math.min(width * 0.56, 0.72);
  const barY = topY + 0.125;
  const barZ = 0.20;

  // 紧凑矩形描金壁挂底座（严密贴附画框上方石墙）
  const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barW * 0.76, 0.052, 0.024)), mats.antiqueBronze);
  wallPlate.position.set(0, topY + 0.055, 0.002);
  const wallTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(barW * 0.80, 0.060, 0.014)), mats.brass);
  wallTrim.position.set(0, topY + 0.055, -0.004);
  sg.add(wallPlate, wallTrim);

  // 对称双根精致短弯黄铜支臂（流畅水平前伸托住横杆灯管，零突兀外岔触须）
  [-barW * 0.30, barW * 0.30].forEach((sx) => {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, topY + 0.055, 0.010),
      new THREE.Vector3(sx, topY + 0.118, 0.085),
      new THREE.Vector3(sx, barY + 0.010, barZ - 0.012),
    ]);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 12, 0.0085, 8, false)), mats.brass);
    const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.014, 12)), mats.gold);
    rosette.rotation.x = Math.PI * 0.5;
    rosette.position.set(sx, topY + 0.055, 0.014);
    sg.add(stem, rosette);
  });

  // 经典古典横杆半圆黄铜反射灯罩管 + 两端车旋小饰珠
  const hood = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, barW, 14, 1, false, 0, Math.PI * 1.22)),
    mats.brass
  );
  hood.rotation.z = Math.PI * 0.5;
  hood.rotation.x = -0.58;
  hood.position.set(0, barY, barZ);
  sg.add(hood);

  const capGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 12));
  capGeo.rotateZ(Math.PI * 0.5);
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.013, 10, 8));
  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(capGeo, mats.antiqueBronze);
    cap.position.set(side * (barW * 0.5 + 0.004), barY, barZ);
    const fin = new THREE.Mesh(finialGeo, mats.gold);
    fin.position.set(side * (barW * 0.5 + 0.018), barY, barZ);
    sg.add(cap, fin);
  });

  // 罩底内嵌柔暖琥珀灯管（克制博物馆暖光，绝不惨白刺眼）
  const stripMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffefd2,
    emissive: new THREE.Color(0xffc96b),
    emissiveIntensity: 0.95,
    roughness: 0.22,
  }));
  const strip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, barW * 0.88, 10)), stripMat);
  strip.rotation.z = Math.PI * 0.5;
  strip.position.set(0, barY - 0.010, barZ - 0.008);
  sg.add(strip);

  // 画幅上方柔和暖金洗墙光晕（极克制，烘托古典油画质感）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let washMat = null;
  if (glowTex) {
    washMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffd584,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wash = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width * 0.80, height * 0.54)), washMat);
    wash.position.set(0, height * 0.16, 0.042);
    sg.add(wash);
  }

  return {
    group: sg,
    update(elapsed, env) {
      const dusk = (env && env.duskFactor) || 0.6;
      const night = (env && env.nightFactor) || 0.1;
      const pulse = 0.97 + 0.03 * Math.sin(elapsed * 2.9);
      const lv = 0.72 + dusk * 0.26 + night * 0.40;
      stripMat.emissiveIntensity = Math.min(1.45, 0.86 * lv * pulse);
      if (washMat) washMat.opacity = Math.min(0.18, 0.095 * lv * pulse);
    },
  };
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

  const wovenWickerTex = createWovenWickerTex(THREE, tracker);
  const baguetteCrustTex = createBaguetteCrustTex(THREE, tracker);
  const riceGrainTex = createRiceGrainTex(THREE, tracker);

  const carraraWarmTex = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('warm') : null;
  const carraraNorm = (carraraWarmTex && carraraWarmTex.userData && carraraWarmTex.userData.normalMap) || (worldTex && worldTex.normals ? worldTex.normals.marble : null);
  const carraraRough = (carraraWarmTex && carraraWarmTex.userData && carraraWarmTex.userData.roughnessMap) || (worldTex && worldTex.roughness ? worldTex.roughness.marble : null);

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
      ...(carraraWarmTex ? { map: carraraWarmTex } : {}),
      ...(carraraNorm ? { normalMap: carraraNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      ...(carraraRough ? { roughnessMap: carraraRough } : {}),
      color: 0xf7f2ea,
      roughness: 0.34,
      metalness: 0.03,
      clearcoat: 0.38,
      clearcoatRoughness: 0.18,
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
      roughness: 0.42,
      metalness: 0.12,
      side: THREE.DoubleSide,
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
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b502c,
      roughness: 0.36,
      metalness: 0.84,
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
      side: THREE.DoubleSide,
    })),
    fluffyRice: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffdf6,
      ...(riceGrainTex ? { map: riceGrainTex, bumpMap: riceGrainTex, bumpScale: 0.008 } : {}),
      roughness: 0.82,
      metalness: 0.0,
    })),
    currySauce: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc97a16,
      emissive: new THREE.Color(0x7a4208),
      emissiveIntensity: 0.16,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })),
    potato: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf2c96b, roughness: 0.52 })),
    carrot: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe66424, roughness: 0.42 })),
    stewMeat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f3116, roughness: 0.38 })),
    freshHerb: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.58, side: THREE.DoubleSide })),
    deepLeaf: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e6142, roughness: 0.62, side: THREE.DoubleSide })),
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
      color: 0xf4fbff,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.95,
      transparent: true,
      opacity: 0.13,
      side: THREE.FrontSide,
      depthWrite: false,
    })),
    clocheRimGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })),
    glazedPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfcfaf5,
      roughness: 0.10,
      metalness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.45,
    })),
    glazedCobalt: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1b4ec8,
      roughness: 0.11,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.40,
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
    wicker: tracker.mat(new THREE.MeshStandardMaterial({
      color: wovenWickerTex ? 0xffffff : 0xb6854c,
      ...(wovenWickerTex ? { map: wovenWickerTex, bumpMap: wovenWickerTex, bumpScale: 0.018 } : {}),
      roughness: 0.84,
      side: THREE.DoubleSide,
    })),
    breadCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: baguetteCrustTex ? 0xffffff : 0xd49448,
      ...(baguetteCrustTex ? { map: baguetteCrustTex } : {}),
      roughness: 0.76,
    })),
    snowFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xeef6ff),
      emissiveIntensity: 0.06,
      roughness: 0.54,
    })),
    iceFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.10,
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
  // 2a. 午后甜点与红茶橡木取餐台（x = 2.05, z = -3.30, 台面 y = 0.96，无缝嵌于布丁圣地与咖喱灶台之间）
  const servingCounter = buildAfternoonServingCounter(THREE, tracker, H, mats);
  servingCounter.position.set(2.05, 0, -3.30);
  group.add(servingCounter);

  // 2b. 左中 & 右中阳光午后哥特雕花长餐桌（x = -3.65 / +3.55, z = 4.15, 严守中央通道与前景柱净空！）
  const leftCenterTable = buildCozyRefectoryTable(THREE, tracker, H, mats, { length: 2.60, depth: 1.12 });
  leftCenterTable.position.set(-3.65, 0, 4.15);
  group.add(leftCenterTable);

  const rightCenterTable = buildCozyRefectoryTable(THREE, tracker, H, mats, { length: 2.55, depth: 1.12 });
  rightCenterTable.position.set(3.55, 0, 4.15);
  group.add(rightCenterTable);

  // 2c. 9 份精雕「学院招牌热咖喱套餐」（严丝合缝贴合桌面 y = 0.96 / 0.875 / 0.880，绝不穿桌或悬浮！）
  const curryPlatters = [];
  const currySpecs = [
    // ① 取餐台刚盛出热气腾腾的招牌热咖喱（撤除多余冰茶杯并与法棍篮拉开净空 >=0.18m，绝不穿篮！）
    { x: 2.42, y: 0.960, z: -3.08, ry: -0.14, drink: false, steam: true, sc: 0.78, seed: 11 },
    // ② 右中主餐桌双人热咖喱（精炼至 0.78 真实餐盘比例，同步贴合 0.780m 人体工学桌面！）
    { x: 2.66, y: 0.780, z: 3.88, ry: 0.10, drink: true, drinkOffset: [0.098, -0.032], steam: true, sc: 0.78, seed: 23 },
    { x: 4.44, y: 0.780, z: 4.42, ry: Math.PI - 0.10, drink: true, steam: true, sc: 0.78, seed: 31 },
    // ③ 左中阳光餐桌热咖喱（伴桌角半本笔记，绑定交互 #3）
    { x: -3.08, y: 0.780, z: 3.84, ry: -0.12, drink: true, steam: true, sc: 0.78, seed: 41 },
    { x: -3.98, y: 0.780, z: 4.44, ry: Math.PI + 0.15, drink: false, steam: true, sc: 0.78, seed: 47 },
    // ④ 基底西前长桌（x=-9.6, z=4.35）与东前长桌（x=+9.6, z=4.35）精雕热咖喱
    { x: -8.35, y: 0.780, z: 4.00, ry: 0.08, drink: true, steam: true, sc: 0.78, seed: 59 },
    { x: 8.35, y: 0.780, z: 4.00, ry: -0.10, drink: true, steam: true, sc: 0.78, seed: 67 },
    { x: 10.65, y: 0.780, z: 4.66, ry: Math.PI + 0.12, drink: true, steam: true, sc: 0.78, seed: 71 },
    // ⑤ 基底西后长桌（x=-14.2, z=-3.25）中央共享咖喱盘
    { x: -13.58, y: 0.785, z: -3.25, ry: 0.20, drink: false, steam: true, sc: 0.78, seed: 73 },
  ];
  for (let i = 0; i < currySpecs.length; i++) {
    const cs = currySpecs[i];
    const platter = buildHotCurryPlatter(THREE, tracker, H, worldTex, mats, {
      withDrink: cs.drink,
      drinkOffset: cs.drinkOffset || [0, 0],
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

  // 2d. 「学院人气提拉米苏与午后红茶组」（餐罩精炼 0.78 比例 + 餐桌红茶茶具升至 0.98 饱满贵族瓷比例！）
  const counterTiramisu = buildTiramisuShowcase(THREE, tracker, H, mats, { withCloche: true, twoTier: false });
  counterTiramisu.group.position.set(1.24, 0.960, -3.16);
  counterTiramisu.group.scale.setScalar(0.78);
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
  counterTeaSet.position.set(1.90, 0.960, -3.32);
  group.add(counterTeaSet);

  // 右中主餐桌中央：午后红茶茶具（提升至 0.98 清晰精致茶具比例，精准贴合 0.784m 桌旗顶面！）
  const tableTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf9fbff,
    goldColor: 0xe6c36c,
    accentBlue: 0x1658eb,
  });
  tableTeaSet.position.set(3.55, 0.784, 4.15);
  group.add(tableTeaSet);

  const rightTiramisuA = buildPlatedTiramisu(THREE, tracker, H, mats);
  rightTiramisuA.position.set(4.48, 0.780, 3.84);
  const rightTiramisuB = buildPlatedTiramisu(THREE, tracker, H, mats);
  rightTiramisuB.position.set(2.64, 0.780, 4.46);
  rightTiramisuB.rotation.y = 2.4;
  group.add(rightTiramisuA, rightTiramisuB);

  // 左中阳光餐桌：0.78x 精致玻璃罩单层提拉米苏甜点盘
  const leftTiramisu = buildTiramisuShowcase(THREE, tracker, H, mats, { withCloche: true, twoTier: false });
  leftTiramisu.group.position.set(-3.56, 0.785, 4.16);
  leftTiramisu.group.scale.setScalar(0.78);
  group.add(leftTiramisu.group);

  // =========================================================================
  // 三、R5 哥特落地青铜五头烛台 + 取餐口后墙古典静物油画框与横杆黄铜画廊射灯
  //     （校准落地烛台高度 1.78–1.84m，与 1.65m 角色比例自然优雅！）
  // =========================================================================
  const candelabrumSpecs = [
    { x: -16.80, z: -4.15, h: 1.84, phase: 0.4 },
    { x: -12.10, z: -4.25, h: 1.78, phase: 1.8 },
    { x: 8.55, z: -3.95, h: 1.78, phase: 3.1 },
    { x: 17.00, z: -4.15, h: 1.84, phase: 4.5 },
  ];
  const floorCandelabra = [];
  for (let i = 0; i < candelabrumSpecs.length; i++) {
    const cs = candelabrumSpecs[i];
    const cand = buildGothicFloorCandelabrum(THREE, tracker, H, worldTex, mats, {
      height: cs.h,
      phase: cs.phase,
    });
    cand.group.position.set(cs.x, 0, cs.z);
    group.add(cand.group);
    floorCandelabra.push(cand);
  }

  // 3c. 取餐口后墙描金油画框：1:1 竖幅比例精确匹配 GPT 古典静物油画 painting_gallery_stilllife (640x700) + oil_canvas_n 法线！
  const menuFrame = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 1.14,
    frameWidth: 0.08,
    subject: 'stilllife',
    seed: 5,
    frameColor: 0xe3be68,
    withLightBar: false,
    withPointLight: false,
  });
  // 紧贴后壁石墙 z = -5.45（背后实木挂板填实零悬空缝，底缘 y = 3.25 远高于腰线 2.81，左右留白 0.49m / 0.35m！）
  menuFrame.position.set(2.52, 3.82, -5.39);
  const frameBackCleat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 1.08, 0.055)), mats.darkOak);
  frameBackCleat.position.z = -0.032;
  menuFrame.add(frameBackCleat);

  const stillLifeTex = worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_stilllife')
    : null;
  const stillLifeNorm = (stillLifeTex && stillLifeTex.userData && stillLifeTex.userData.normalMap) || null;
  let menuFaceMat = null;
  if (stillLifeTex) {
    // 隐藏 createOrnateFramePainting 内置旧画布面，单一绑定博物馆级 GPT painting_gallery_stilllife（0.83×0.91 严格匹配 640×700 零拉伸！）
    menuFrame.traverse((ch) => {
      if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'PlaneGeometry') {
        ch.visible = false;
      }
    });
    menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: stillLifeTex,
      ...(stillLifeNorm ? { normalMap: stillLifeNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
      emissiveMap: stillLifeTex,
      emissive: new THREE.Color(0xffe4b5),
      emissiveIntensity: 0.10,
      roughness: 0.44,
      metalness: 0.04,
    }));
    const menuFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.83, 0.91)), menuFaceMat);
    menuFace.name = 'cafeteria_painting_gallery_stilllife';
    menuFace.userData.artKey = 'painting_gallery_stilllife';
    menuFace.position.z = 0.032;
    menuFrame.add(menuFace);
  }

  const menuVintageSconce = buildVintageBrassGallerySconce(THREE, tracker, worldTex, mats, {
    width: 1.06,
    height: 1.14,
  });
  menuFrame.add(menuVintageSconce.group);
  group.add(menuFrame);

  // =========================================================================
  // 四、R6 次级微细节与食堂烟火气（真实立体叶瓣花瓶 + 雕花雪瓷窗台花箱 + 课本 + 蓝金院旗 + 法棍篮）
  // =========================================================================
  const foliages = [];

  // 4a. 餐桌雪瓷鲜花与真实叶片小花瓶（4 处，同步校准落于 0.785m 餐桌顶面，右桌留足 0.98 茶具净距！）
  const vaseCoords = [
    { x: -3.25, y: 0.785, z: 4.18, seed: 101 },
    { x: 2.94, y: 0.785, z: 4.30, seed: 113 },
    { x: -8.95, y: 0.785, z: 4.35, seed: 127 },
    { x: 8.95, y: 0.785, z: 4.35, seed: 139 },
  ];
  for (let i = 0; i < vaseCoords.length; i++) {
    const vc = vaseCoords[i];
    const v = buildTableHerbFlowerVase(THREE, tracker, H, mats, { seed: vc.seed });
    v.group.position.set(vc.x, vc.y, vc.z);
    group.add(v.group);
    foliages.push(v);
  }

  // 4b. 5 扇哥特高窗窗台：倒角雕花雪瓷长盆 + 黄铜卷沿 + 清晰翠绿垂蔓与白花叶片（紧贴石窗台坐实 y = 3.59, z = -5.12！）
  const windowXs = [-15.2, -7.6, 0.0, 7.6, 15.2];
  const troughShape = new THREE.Shape();
  const tw = 0.54, td = 0.11, tc = 0.022;
  troughShape.moveTo(-tw + tc, -td);
  troughShape.lineTo(tw - tc, -td);
  troughShape.lineTo(tw, -td + tc);
  troughShape.lineTo(tw, td - tc);
  troughShape.lineTo(tw - tc, td);
  troughShape.lineTo(-tw + tc, td);
  troughShape.lineTo(-tw, td - tc);
  troughShape.lineTo(-tw, -td + tc);
  troughShape.closePath();
  const planterBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(troughShape, {
    depth: 0.132,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  planterBodyGeo.rotateX(-Math.PI * 0.5);
  const planterFootGeo = tracker.geo(new THREE.BoxGeometry(1.00, 0.024, 0.19));
  const planterPanelBlueGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.068, 0.014));
  const planterPanelGoldGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.082, 0.010));
  const planterRimLongGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.13, 10));
  planterRimLongGeo.rotateZ(Math.PI * 0.5);
  const planterRimShortGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.25, 10));
  planterRimShortGeo.rotateX(Math.PI * 0.5);
  const planterCornerOrbGeo = tracker.geo(new THREE.SphereGeometry(0.020, 8, 8));
  const planterSoilGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.028, 0.165));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.94 }));

  // 共享 3D 清晰翠绿垂蔓叶片与五瓣白花几何体（告别低清糊块！）
  const ivyLeafShape = new THREE.Shape();
  ivyLeafShape.moveTo(0, 0);
  ivyLeafShape.quadraticCurveTo(0.036, 0.018, 0.028, 0.056);
  ivyLeafShape.quadraticCurveTo(0.012, 0.078, 0, 0.092);
  ivyLeafShape.quadraticCurveTo(-0.012, 0.078, -0.028, 0.056);
  ivyLeafShape.quadraticCurveTo(-0.036, 0.018, 0, 0);
  const ivyLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(ivyLeafShape, { depth: 0.0032, bevelEnabled: false }));
  const sillPetalGeo = tracker.geo(new THREE.SphereGeometry(0.013, 7, 6));
  sillPetalGeo.scale(1.0, 0.36, 1.45);
  const sillCoreGeo = tracker.geo(new THREE.SphereGeometry(0.0065, 6, 6));

  for (let i = 0; i < windowXs.length; i++) {
    const wx = windowXs[i];
    const pg = new THREE.Group();
    pg.position.set(wx, 3.59, -5.12);

    // 1. 倒角雕花雪瓷长盆 + 蓝金浮雕前饰板 + 黄铜卷沿
    const foot = new THREE.Mesh(planterFootGeo, mats.porcelain);
    foot.position.y = 0.012;
    const body = new THREE.Mesh(planterBodyGeo, mats.porcelain);
    body.position.y = 0.026;
    const panelGold = new THREE.Mesh(planterPanelGoldGeo, mats.gold);
    panelGold.position.set(0, 0.092, 0.122);
    const panelBlue = new THREE.Mesh(planterPanelBlueGeo, mats.royalBlue);
    panelBlue.position.set(0, 0.092, 0.125);
    const soil = new THREE.Mesh(planterSoilGeo, soilMat);
    soil.position.y = 0.150;
    pg.add(foot, body, panelGold, panelBlue, soil);

    [-0.122, 0.122].forEach((rz) => {
      const rBar = new THREE.Mesh(planterRimLongGeo, mats.brass);
      rBar.position.set(0, 0.168, rz);
      pg.add(rBar);
    });
    [-0.558, 0.558].forEach((rx) => {
      const sBar = new THREE.Mesh(planterRimShortGeo, mats.brass);
      sBar.position.set(rx, 0.168, 0);
      pg.add(sBar);
      [-0.122, 0.122].forEach((rz) => {
        const orb = new THREE.Mesh(planterCornerOrbGeo, mats.gold);
        orb.position.set(rx, 0.172, rz);
        pg.add(orb);
      });
    });

    // 2. 立体葱郁翠绿香草叶丛 + 沿前壁优雅垂落的翠绿常春藤垂蔓 + 五瓣雪白/冰蓝花朵
    const plantCanopy = new THREE.Group();
    plantCanopy.position.y = 0.158;
    pg.add(plantCanopy);

    // 18 片错落舒展的立体翡翠叶片
    for (let k = 0; k < 18; k++) {
      const lx = -0.44 + (k / 17) * 0.88 + Math.sin(k * 2.1 + i) * 0.03;
      const lz = ((k % 3) - 1) * 0.045;
      const leaf = new THREE.Mesh(ivyLeafGeo, k % 2 === 0 ? mats.freshHerb : mats.deepLeaf);
      leaf.position.set(lx, 0.008 + (k % 3) * 0.015, lz);
      leaf.rotation.set(0.32 + (k % 4) * 0.20, (k * 1.17 + i) % 6.28, (k % 2 === 0 ? 1 : -1) * 0.28);
      const sc = 0.92 + (k % 3) * 0.22;
      leaf.scale.set(sc, sc, 1);
      plantCanopy.add(leaf);
    }

    // 4 支沿雪瓷盆前缘优雅垂落的翠绿垂蔓枝 + 叶片
    [-0.38, -0.13, 0.14, 0.37].forEach((vx, vi) => {
      const dropLen = 0.15 + ((vi + i) % 3) * 0.045;
      const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(vx, 0.02, 0.04),
        new THREE.Vector3(vx + (vi % 2 === 0 ? 0.02 : -0.02), 0.03, 0.135),
        new THREE.Vector3(vx + (vi % 2 === 0 ? 0.045 : -0.04), -dropLen * 0.45, 0.152),
        new THREE.Vector3(vx + (vi % 2 === 0 ? 0.025 : -0.03), -dropLen, 0.144),
      ]);
      const vineStem = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(vineCurve, 10, 0.0045, 5, false)),
        mats.deepLeaf
      );
      plantCanopy.add(vineStem);
      for (let vl = 1; vl <= 3; vl++) {
        const pt = vineCurve.getPoint(vl * 0.28);
        const vLeaf = new THREE.Mesh(ivyLeafGeo, vl % 2 === 0 ? mats.freshHerb : mats.deepLeaf);
        vLeaf.position.copy(pt);
        vLeaf.rotation.set(2.35, (vl % 2 === 0 ? 0.45 : -0.45), (vl % 2 === 0 ? -0.35 : 0.35));
        vLeaf.scale.setScalar(0.76 - vl * 0.08);
        plantCanopy.add(vLeaf);
      }
    });

    // 7 朵清雅五瓣雪白与淡冰蓝小花（花茎 + 5 瓣 + 金蕊）
    for (let f = 0; f < 7; f++) {
      const fx = -0.38 + f * 0.126 + Math.sin(f * 1.9 + i) * 0.025;
      const fy = 0.095 + ((f + i) % 3) * 0.038;
      const fz = ((f % 2) - 0.5) * 0.065;
      const fStem = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.0032, 0.004, fy, 5)),
        mats.deepLeaf
      );
      fStem.position.set(fx, fy * 0.5, fz);
      plantCanopy.add(fStem);

      const bloom = new THREE.Group();
      bloom.position.set(fx, fy, fz);
      bloom.rotation.set(0.32, f * 0.8, (f % 2 === 0 ? 0.15 : -0.15));
      const pMat = (f + i) % 3 === 0 ? mats.iceFlower : mats.snowFlower;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(sillPetalGeo, pMat);
        pet.position.set(Math.cos(pa) * 0.014, 0.002, Math.sin(pa) * 0.014);
        pet.rotation.y = -pa;
        pet.rotation.x = 0.24;
        bloom.add(pet);
      }
      const core = new THREE.Mesh(sillCoreGeo, mats.gold);
      core.position.y = 0.005;
      bloom.add(core);
      plantCanopy.add(bloom);
    }

    group.add(pg);
    const seedPhase = i * 1.15;
    foliages.push({
      update(elapsed) {
        plantCanopy.rotation.z = Math.sin(elapsed * 1.35 + seedPhase) * 0.014;
      },
    });
  }

  // 4c. 桌角学生顺手压放的课本与摊开魔导笔记（H.createDetailedBookstack，精准落于桌面）
  const bookstacks = [];
  const bookSpecs = [
    // 左中阳光餐桌西角：半本摊开的魔导课堂笔记（同步 0.780m 桌面，绑定交互 #3！）
    { x: -4.56, y: 0.780, z: 4.18, ry: 0.26, sc: 0.64, count: 3, open: true, layout: 'top', seed: 31 },
    // 基底西前长桌左角课本堆
    { x: -11.25, y: 0.780, z: 4.52, ry: -0.32, sc: 0.62, count: 4, open: false, layout: 'beside', seed: 43 },
    // 取餐台后角大厨食谱账本（平整叠放 leaning: 0，彻底消除玻璃罩旁竖翘斜书翼！）
    { x: 0.96, y: 0.960, z: -3.62, ry: 0.16, sc: 0.50, count: 3, open: false, layout: 'beside', seed: 53 },
    // 诺艾儿靠窗长桌（x=9.8, z=-0.95）左后角补充课本小堆
    { x: 8.76, y: 0.780, z: -1.24, ry: 0.42, sc: 0.54, count: 2, open: false, layout: 'beside', seed: 61 },
  ];
  for (let i = 0; i < bookSpecs.length; i++) {
    const bs = bookSpecs[i];
    const stack = H.createDetailedBookstack(tracker, {
      count: bs.count,
      openBook: bs.open,
      openLayout: bs.layout,
      bookmark: true,
      leaning: 0,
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

  // 4d. 长厅后壁 6 根雪瓷簇柱院旗（若 near.js 已挂满 6 面 GPT 纹章壁柱旗则直接跳过旧版 Canvas2D 旗，零第 0 帧重叠与零冗余每帧顶点运算！）
  const wallBanners = [];
  const hasNearHeraldicPilasterBanners = !!(
    built &&
    built.group &&
    typeof built.group.getObjectByName === 'function' &&
    built.group.getObjectByName('cafeteria_heraldic_pilaster_banner_0')
  );
  if (!hasNearHeraldicPilasterBanners) {
    const pilasterBannerSpecs = [
      { x: -19.0, y: 5.65, key: 'banner_asra_combat', hem: 'straight', phase: 0.6 },
      { x: -11.4, y: 5.65, key: 'banner_asra_water',  hem: 'straight', phase: 1.9 },
      { x: -3.8,  y: 5.65, key: 'banner_asra_grand',  hem: 'straight', phase: 2.7 },
      { x: 3.8,   y: 5.65, key: 'banner_asra_ice',    hem: 'pointed',  phase: 3.6 },
      { x: 11.4,  y: 5.65, key: 'banner_asra_dorm',   hem: 'straight', phase: 4.5 },
      { x: 19.0,  y: 5.65, key: 'banner_asra_water',  hem: 'straight', phase: 5.3 },
    ];
    const wallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.44, 0.04));
    const outArmGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.055, 0.42));
    const scrollBraceCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, -0.32, -0.36),
      new THREE.Vector3(0, -0.24, -0.18),
      new THREE.Vector3(0, -0.06, -0.14),
      new THREE.Vector3(0, 0.0, -0.02)
    );
    const scrollBraceGeo = tracker.geo(new THREE.TubeGeometry(scrollBraceCurve, 12, 0.015, 6, false));
    const hangRingGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 12));

    for (let i = 0; i < pilasterBannerSpecs.length; i++) {
      const pb = pilasterBannerSpecs[i];
      const rig = new THREE.Group();
      // 旗帜外挑至 z = -4.44（距柱面 -4.82 外挑 0.38m，横杆与石柱完全零穿模！）
      rig.position.set(pb.x, pb.y, -4.44);

      // 锻铁壁挂背板 + 外挑水平铁臂 + S 形涡卷斜撑 + 黄铜吊环
      const plate = new THREE.Mesh(wallPlateGeo, mats.iron);
      plate.position.set(0, -0.14, -0.37);
      const arm = new THREE.Mesh(outArmGeo, mats.iron);
      arm.position.set(0, 0.03, -0.18);
      const brace = new THREE.Mesh(scrollBraceGeo, mats.iron);
      const ring = new THREE.Mesh(hangRingGeo, mats.gold);
      ring.position.set(0, 0.03, 0.0);
      rig.add(plate, arm, brace, ring);

      const ban = typeof H.createHeraldicBannerMesh === 'function'
        ? H.createHeraldicBannerMesh(tracker, {
            textureKey: pb.key,
            width: 0.70,
            height: 1.40,
            hemStyle: pb.hem,
            pleats: 3,
            foldDepth: 0.048,
            withRod: true,
            withFringe: false,
            withBrackets: false,
            goldColor: 0xdcb65e,
            anchor: 'top',
          })
        : H.createDrapedFabricBanner(tracker, {
            style: 'banner',
            width: 0.56,
            height: 1.56,
            primaryColor: '#1658eb',
            accentColor: '#e6c36c',
            emblem: 'crystal',
            pleats: 3,
            foldDepth: 0.050,
            swallowtail: true,
            fringe: true,
            withRod: true,
            anchor: 'top',
          });
      ban.position.set(0, 0, 0.01);
      rig.add(ban);
      group.add(rig);
      wallBanners.push({ handle: ban, phase: pb.phase });
    }
  }

  // 4e. 大号浅口手工编织法棍面包篮（优雅置于大理石取餐台右后角 y = 0.960，与热咖喱及银饮水壶均留出安全净空！）
  const baguetteBasket = buildBaguetteWickerBasket(THREE, tracker, H, mats);
  baguetteBasket.position.set(2.96, 0.960, -3.52);
  baguetteBasket.rotation.y = -0.34;
  baguetteBasket.scale.setScalar(0.76);
  group.add(baguetteBasket);

  // 清扫黑板与取餐口地面全部碎纸片，仅在东门雪庭入口保留极少量柔白雪瓣点缀
  const scatters = [];
  const scatterSpecs = [
    { type: 'petals', x: 17.6, z: 1.15, count: 7, radius: 1.35, scale: 0.72, color: 0xeef6ff, seed: 349 },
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
    '“先吃咸口热咖喱暖胃，再慢悠悠挖一勺冰凉提拉米苏收尾。”——这么安排午后餐点顺序，大概是阿斯拉学院里最值得认真贯彻的日常守则了。',
  ];

  const menuFrameLore = [
    '黄铜画廊射灯洒下温润暖光，描金竖框内挂着一幅古典静物油画：青花彩瓷瓶中盛开着雪白百合与冰蓝绣球，旁伴丰收金麦穗与雕金高脚圣杯，厚涂油彩笔触在暮光下温润典雅。',
    '画框正下方的大理石甜点台陈列着刚补齐的玻璃罩提拉米苏与热红茶——每日午后三点出炉，靠窗位阳光最足，总能看见三两结伴来歇脚的学院生。',
    '银壶边整齐斜放着撒粉现烤手工法棍与今日点单卡——没有繁琐的贵族宴席礼数，端起木盘选一份合心意的热菜与甜点，就是学院长厅最让人安心的烟火气。',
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
      x: 3.55,
      z: 2.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (curryPlatters[1]) curryPlatters[1].triggerSteamBoost();
        if (curryPlatters[2]) curryPlatters[2].triggerSteamBoost();
        burstWarmSparks(3.55, 1.15, 4.05);
        pulse({ color: 0xffd084, intensity: 3.6, x: 3.55, y: 1.6, z: 3.6 });
        msg(tableCurryLore[curryTableIdx % tableCurryLore.length], 4600);
        curryTableIdx++;
      },
    },
    {
      id: 'cafeteria_special_menu_frame',
      label: '《阿斯拉午后甜点静物》油画与甜点台',
      prompt: '按 [E] 细赏午后甜点静物油画与玻璃罩提拉米苏',
      x: 2.05,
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
        burstWarmSparks(2.05, 1.35, -3.20);
        pulse({ color: 0xffe4a0, intensity: 3.8, x: 2.05, y: 2.2, z: -3.4 });
        msg(menuFrameLore[menuFrameIdx % menuFrameLore.length], 4600);
        menuFrameIdx++;
      },
    },
    {
      id: 'cafeteria_sunlit_notes_seat',
      label: '阳光长桌与桌角半本笔记',
      prompt: '按 [E] 翻看阳光长桌角留下的半本课堂笔记',
      x: -3.65,
      z: 2.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        leftTiramisu.triggerLift();
        if (curryPlatters[3]) curryPlatters[3].triggerSteamBoost();
        burstWarmSparks(-4.05, 1.15, 4.15);
        pulse({ color: 0xbae6fd, intensity: 3.2, x: -3.65, y: 1.5, z: 3.6 });
        msg(sunlitNotesLore[sunlitNotesIdx % sunlitNotesLore.length], 4600);
        sunlitNotesIdx++;
      },
    },
  ];

  // 近距浮现地面符印（远观归零隐去，杜绝裸露淡黄咖啡渍圆环；主角靠近时柔辉渐显！）
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x60a5fa,
      radius: 0.44,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return { mk, x: item.x, z: item.z };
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
    const playerX = typeof e.playerX === 'number' ? e.playerX : 0;
    const playerZ = typeof e.playerZ === 'number' ? e.playerZ : 1.1;

    // 1. 替换后的精雕柔焰微颤呼吸
    for (let i = 0; i < upgradedFlames.length; i++) {
      const f = upgradedFlames[i];
      const wave = 0.90 + 0.14 * Math.sin(safeElapsed * (f.isHearth ? 9.8 : 7.6) + f.phase);
      const sway = Math.sin(safeElapsed * 5.2 + f.phase) * (f.isHearth ? 0.09 : 0.06);
      f.rig.rotation.z = sway;
      f.inner.scale.set(f.baseR * 1.40, f.baseH * 0.90 * wave, f.baseR * 1.40);
      f.outer.scale.set(f.baseR * 2.05, f.baseH * 1.15 * (0.94 + 0.12 * wave), f.baseR * 2.05);
      if (f.haloMat) {
        const baseOp = f.isHearth ? 0.40 : 0.22;
        f.haloMat.opacity = Math.min(0.62, (baseOp + dusk * 0.08 + night * 0.12) * (0.90 + 0.10 * wave));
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

    // 3. 哥特落地青铜烛台与午后静物油画框黄铜画廊射灯
    for (let i = 0; i < floorCandelabra.length; i++) {
      floorCandelabra[i].update(safeElapsed, e);
    }
    menuFrame.update(safeElapsed, e);
    menuVintageSconce.update(safeElapsed, e);
    if (menuGlowTimer > 0) menuGlowTimer = Math.max(0, menuGlowTimer - safeDt);
    if (menuFaceMat) {
      const pulseBoost = menuGlowTimer > 0 ? Math.sin(Math.min(1, menuGlowTimer / 2.6) * Math.PI) * 0.04 : 0;
      menuFaceMat.emissiveIntensity = Math.min(0.14, 0.06 + dusk * 0.04 + night * 0.04 + pulseBoost);
    }

    // 4. 花瓶鲜花、窗台香草、桌角书堆、壁柱分院小旗与散落雪瓣轻摆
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

    // 5. 交互地面符印（仅在主角靠近 3.2m 内柔辉显现，平时地面纯净零咖啡渍圆环）
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(safeElapsed + i * 0.55);
      const dist = Math.hypot(playerX - im.x, playerZ - im.z);
      const prox = Math.max(0, Math.min(1, (3.2 - dist) / 1.8));
      const ringMesh = im.mk.group.children[0];
      const gemMesh = im.mk.group.children[1];
      if (ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = prox * 0.22;
      }
      if (gemMesh && gemMesh.material) {
        gemMesh.material.opacity = 0.08 + prox * 0.42;
      }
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
