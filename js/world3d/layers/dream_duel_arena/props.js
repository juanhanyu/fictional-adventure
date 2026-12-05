/**
 * js/world3d/layers/dream_duel_arena/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 英雄级细致物品景与原著微交互层（Props Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放、DOM 无环境兜底）：
 *   1. R5 英雄级物品景：
 *      ① 悬浮法杖陈列柱群（x=-5.85, z=-3.65 主柱 + 左右辅柱）：
 *         精雕 LatheGeometry 雪瓷立柱 + 香槟金双轨悬环 + 3 支原著多部件法杖模型
 *         （「极北圣晶杖」「晦轮杖」「冰晶演武杖」），缓慢自转与呼吸悬浮；
 *      ② 梦境决斗谱录鎏金铭镜台（x=+5.95, z=-3.75）：
 *         H.createOrnateFramePainting（withPointLight: false）嵌入程序化星霜切磋战绩与
 *         四位宿敌（贝阿特丽丝 / 爱丽丝 / 诺艾儿 / 艾诺）徽记剪影 CanvasTexture；
 *      ③ 星瓷观战茶案与魔导战术手札（x=+7.25, z=+2.58）：
 *         雕花雪瓷金边观战小案 + 伴生鼓凳 + H.createTeaServiceSet + H.createDetailedBookstack +
 *         寒晶镇纸与悬浮微光批注符纹；
 *      ④ 4 盏对称银蓝棱镜晶柱灯（H.createCarvedLanternPost, withLight: false）+ 悬浮多面棱晶顶。
 *   2. R6 次级微细节（全底配 H.createContactShadowDecal）：
 *      6 簇寒晶霜花盆簇（H.createLayeredFoliageCluster frostBloom）、地面微光冰晶屑与星霜片
 *      （H.createGroundScatterCluster + InstancedMesh 冰屑光片）、4 面皇家蓝金流苏短旗
 *      （H.createDrapedFabricBanner）。
 *   3. R7/R8 联动与 3 处原著感 [E] 微交互（严格位于 walkBounds 内，距全部既有出口与交互 >= 3.1m）：
 *      - dream_staff_gallery (-5.85, -1.85)
 *      - dream_duel_chronicle_mirror (+5.95, -1.95)
 *      - dream_tactical_tea_table (+6.45, +1.65)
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
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function safeMarblePbr(worldTex) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return null;
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    return worldTex.pbrMaps('marble');
  } catch (_) {
    return null;
  }
}

/**
 * 程序化高清画作贴图：梦境决斗星霜谱录（四位宿敌徽记剪影 + 星霜增幅刻度）
 */
function createDuelChronicleTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深邃皇家蓝星海镜面基底
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#0a1638');
  bg.addColorStop(0.45, '#132c6b');
  bg.addColorStop(1.0, '#0c1c47');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 星海漫天微星点与星环光晕
  const glow = ctx.createRadialGradient(w * 0.5, 96, 10, w * 0.5, 96, 210);
  glow.addColorStop(0.0, 'rgba(125, 211, 252, 0.30)');
  glow.addColorStop(0.6, 'rgba(22, 88, 235, 0.14)');
  glow.addColorStop(1.0, 'rgba(10, 22, 56, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(14, 14, w - 28, h - 28);

  for (let i = 0; i < 48; i++) {
    const sx = 24 + ((i * 83) % (w - 48));
    const sy = 22 + ((i * 47) % (h - 44));
    ctx.fillStyle = i % 4 === 0 ? 'rgba(229, 193, 107, 0.80)' : 'rgba(238, 246, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.0 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 香槟金双线花框与四角冰棱角饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 顶部八芒霜星徽章与标题
  const cx = w * 0.5;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, 56, 24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, 56);
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 18 : 6.5;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('梦境虚拟决斗场 · 星霜切磋谱录', cx, 98);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.82)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('SYLVIA WESTERIA  ·  ASTRAL SPARRING CHRONICLE', cx, 118);

  // 四位宿敌独立徽记剪影铭牌（2×2 精致方格）
  const rivals = [
    { name: '贝阿特丽丝', tag: '绯金剑意 · 抢拍锋芒', accent: '#f59e0b', sub: '#fde68a', emblem: 'sword', x: 28, y: 136 },
    { name: '爱丽丝',     tag: '翠青疾风 · 绕翼灵步', accent: '#34d399', sub: '#a7f3d0', emblem: 'wing',  x: 262, y: 136 },
    { name: '诺艾儿',     tag: '圣银星羽 · 护壁共振', accent: '#dbeafe', sub: '#fef08a', emblem: 'halo',  x: 28, y: 232 },
    { name: '艾诺',       tag: '极寒霜理 · 六棱寒枪', accent: '#38bdf8', sub: '#bae6fd', emblem: 'lance', x: 262, y: 232 },
  ];

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    const cw = 222;
    const ch = 84;
    ctx.fillStyle = 'rgba(15, 31, 72, 0.84)';
    ctx.fillRect(rv.x, rv.y, cw, ch);
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rv.x, rv.y, cw, ch);

    // 左侧圆形徽记与人物剪影意象
    const mx = rv.x + 38;
    const my = rv.y + 42;
    ctx.fillStyle = 'rgba(22, 88, 235, 0.24)';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rv.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.stroke();

    // 优雅少女侧影 + 专属武器徽记
    ctx.fillStyle = rv.sub;
    ctx.beginPath();
    ctx.arc(mx - 4, my - 8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx - 12, my + 16);
    ctx.quadraticCurveTo(mx - 4, my - 2, mx + 4, my + 16);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rv.accent;
    ctx.lineWidth = 2.0;
    if (rv.emblem === 'sword') {
      ctx.beginPath();
      ctx.moveTo(mx + 12, my - 15); ctx.lineTo(mx + 4, my + 13);
      ctx.moveTo(mx + 3, my + 4); ctx.lineTo(mx + 13, my + 7);
      ctx.stroke();
    } else if (rv.emblem === 'wing') {
      ctx.beginPath();
      ctx.arc(mx + 6, my + 1, 12, -1.1, 1.3);
      ctx.moveTo(mx + 3, my - 10); ctx.lineTo(mx + 16, my - 2);
      ctx.stroke();
    } else if (rv.emblem === 'halo') {
      ctx.beginPath();
      ctx.arc(mx + 8, my - 4, 9, 0, Math.PI * 2);
      ctx.moveTo(mx + 8, my - 15); ctx.lineTo(mx + 8, my + 7);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx + 11, my - 16); ctx.lineTo(mx + 11, my + 15);
      ctx.moveTo(mx + 6, my - 8); ctx.lineTo(mx + 11, my - 16); ctx.lineTo(mx + 16, my - 8);
      ctx.stroke();
    }

    // 铭牌文字
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eef6ff';
    ctx.font = 'bold 15px "Microsoft YaHei", serif';
    ctx.fillText(rv.name, rv.x + 74, rv.y + 30);
    ctx.fillStyle = rv.sub;
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillText(rv.tag, rv.x + 74, rv.y + 52);

    // 切磋星标
    ctx.fillStyle = '#e5c16b';
    ctx.font = '11px Georgia, serif';
    ctx.fillText('✦ ✦ ✦  SYNC READY', rv.x + 74, rv.y + 70);
  }

  // 底部魔力增幅四阶标尺条
  ctx.fillStyle = 'rgba(22, 88, 235, 0.25)';
  ctx.fillRect(28, 328, w - 56, 30);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(28, 328, w - 56, 30);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillText('魔力增幅校准：0% 常规 · +20% 魔力盈溢 · +40% 极寒过载 · +60% 星霜极限', cx, 343);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建三支原著多部件法杖模型：
 *   'polar'   — 极北圣晶杖（雪银雕杖 + 双弯金银弧爪 + 悬浮圣晶棱核 + 迷你星环）
 *   'umbral'  — 晦轮杖（深邃蓝金转轴 + 双层日蚀轮环 + 暮金星核 + 放射金针）
 *   'sparring'— 冰晶演武杖（雪瓷皇家蓝演武杖 + 八面冰晶枪首 + 四瓣冰晶护萼）
 */
function buildCanonicalStaffModel(THREE, tracker, mats, kind) {
  const root = new THREE.Group();

  // 通用修长车削法杖主杆（LatheGeometry 渐变曲线 + 握柄浮雕）
  const shaftProfile = [
    new THREE.Vector2(0.004, -0.78),
    new THREE.Vector2(0.032, -0.70),
    new THREE.Vector2(0.019, -0.58),
    new THREE.Vector2(0.022, -0.10),
    new THREE.Vector2(0.028, 0.04),
    new THREE.Vector2(0.021, 0.16),
    new THREE.Vector2(0.024, 0.52),
    new THREE.Vector2(0.042, 0.62),
    new THREE.Vector2(0.026, 0.68),
  ];
  const shaftGeo = tracker.geo(new THREE.LatheGeometry(shaftProfile, 12));
  const shaftMat = kind === 'umbral' ? mats.midnightMetal : kind === 'sparring' ? mats.royalBlueLacquer : mats.silverPorcelain;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  root.add(shaft);

  // 握柄香槟金装饰箍环与底端冰晶配重锤
  [-0.58, -0.06, 0.14, 0.60].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 3 ? 0.044 : 0.027, 0.007, 6, 16)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  });
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), mats.iceCoreSoft);
  pommel.scale.set(0.82, 1.45, 0.82);
  pommel.position.y = -0.82;
  root.add(pommel);

  let coreMat = null;
  let accentRing = null;

  if (kind === 'polar') {
    // 极北圣晶杖：左右双弯弧月银金抱爪 + 中心切面极北圣晶 + 倾斜星环
    for (const side of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.64, 0),
        new THREE.Vector3(side * 0.14, 0.74, 0),
        new THREE.Vector3(side * 0.19, 0.96, 0),
        new THREE.Vector3(side * 0.09, 1.15, 0),
      ]);
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 16, 0.015, 8, false)), mats.gold);
      root.add(prong);

      const iceBlade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 5)), mats.icePrism);
      iceBlade.position.set(side * 0.18, 0.90, 0);
      iceBlade.rotation.z = -side * 0.26;
      root.add(iceBlade);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.15,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.003, -0.17),
      new THREE.Vector2(0.088, -0.02),
      new THREE.Vector2(0.072, 0.10),
      new THREE.Vector2(0.003, 0.22),
    ], 6)), coreMat);
    core.position.y = 0.93;
    root.add(core);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.010, 8, 28)), mats.gold);
    accentRing.position.y = 0.93;
    accentRing.rotation.set(0.55, 0.2, 0.35);
    root.add(accentRing);
  } else if (kind === 'umbral') {
    // 晦轮杖：双层香槟金晦轮外环 + 深蓝弦月内环 + 沉静暮金星核 + 6 道细金针
    const outerWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.018, 8, 32)), mats.gold);
    outerWheel.position.y = 0.90;
    const innerCrescent = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.135, 0.015, 8, 24, Math.PI * 1.45)),
      mats.royalBlueLacquer
    );
    innerCrescent.position.y = 0.90;
    innerCrescent.rotation.z = 0.45;
    root.add(outerWheel, innerCrescent);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.14, 4)), mats.gold);
      spoke.position.set(Math.cos(a) * 0.24, 0.90 + Math.sin(a) * 0.24, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      root.add(spoke);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xe5c16b),
      emissiveIntensity: 1.05,
      roughness: 0.10,
      metalness: 0.24,
      clearcoat: 1.0,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), coreMat);
    core.position.y = 0.90;
    root.add(core);

    accentRing = outerWheel;
  } else {
    // 冰晶演武杖：四瓣雪瓷金边护萼 + 细长八面寒晶演武矛尖
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const petal = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.19, 4)), mats.gold);
      petal.position.set(Math.cos(a) * 0.068, 0.72, Math.sin(a) * 0.068);
      petal.rotation.z = -Math.cos(a) * 0.45;
      petal.rotation.x = Math.sin(a) * 0.45;
      root.add(petal);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.98,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    }));
    const spear = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), coreMat);
    spear.scale.set(0.75, 2.35, 0.75);
    spear.position.y = 0.92;
    root.add(spear);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.009, 6, 22)), mats.gold);
    accentRing.rotation.x = Math.PI * 0.5;
    accentRing.position.y = 0.76;
    root.add(accentRing);
  }

  return { group: root, coreMat, accentRing };
}

/**
 * R5 ①：悬浮法杖陈列柱群（3 座精雕雪瓷 Lathe 立柱 + 香槟金双轨悬环 + 3 支原著悬浮法杖）
 */
function buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const colProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.54, 0.12),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.22, 1.08),
    new THREE.Vector2(0.30, 1.20),
    new THREE.Vector2(0.42, 1.32),
    new THREE.Vector2(0.36, 1.38),
    new THREE.Vector2(0.005, 1.40),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  const blueCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.255, 0.255, 0.16, 12));
  const neckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.022, 8, 24));
  const orbitOuterGeo = tracker.geo(new THREE.TorusGeometry(0.48, 0.016, 8, 32));
  const orbitInnerGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.012, 8, 28));

  const specs = [
    { kind: 'polar',    x: -5.85, z: -3.65, hScale: 1.08, ry: 0.12, haloCol: 0x7dd3fc },
    { kind: 'umbral',   x: -7.35, z: -4.15, hScale: 0.94, ry: 0.34, haloCol: 0xe5c16b },
    { kind: 'sparring', x: -4.45, z: -4.15, hScale: 0.94, ry: -0.14, haloCol: 0x93c5fd },
  ];

  const entries = specs.map((sp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0, sp.z);
    pg.rotation.y = sp.ry;

    // 必配接地接触阴影
    pg.add(H.createContactShadowDecal(tracker, {
      w: 1.54,
      d: 1.54,
      opacity: 0.46,
      y: 0.009,
      color: 0x0b1630,
      shape: 'oval',
    }));

    const col = new THREE.Mesh(colGeo, mats.porcelainMarble);
    col.scale.set(1, sp.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;

    const blueBelt = new THREE.Mesh(blueCollarGeo, mats.royalBlue);
    blueBelt.position.y = 0.78 * sp.hScale;
    const goldNeck = new THREE.Mesh(neckGoldGeo, mats.gold);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = 1.32 * sp.hScale;
    pg.add(col, blueBelt, goldNeck);

    // 悬浮法杖与双轨香槟金悬环容器
    const hoverBaseY = 1.40 * sp.hScale + 1.05;
    const hoverRig = new THREE.Group();
    hoverRig.position.y = hoverBaseY;

    const staff = buildCanonicalStaffModel(THREE, tracker, mats, sp.kind);
    staff.group.rotation.z = 0.14 * (idx === 1 ? 1 : idx === 2 ? -1 : 0.6);
    hoverRig.add(staff.group);

    const ringOuter = new THREE.Mesh(orbitOuterGeo, mats.gold);
    ringOuter.rotation.set(0.55, 0.25, 0.3);
    const ringInner = new THREE.Mesh(orbitInnerGeo, mats.icePrism);
    ringInner.rotation.set(-0.62, 0.4, -0.25);
    hoverRig.add(ringOuter, ringInner);

    let haloMat = null;
    let haloSp = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.haloCol,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      haloSp = new THREE.Sprite(haloMat);
      haloSp.position.y = 0.35;
      haloSp.scale.set(1.65, 2.25, 1);
      hoverRig.add(haloSp);
    }

    pg.add(hoverRig);
    root.add(pg);

    return {
      spec: sp,
      hoverRig,
      hoverBaseY,
      staff,
      ringOuter,
      ringInner,
      haloMat,
      haloSp,
      phase: idx * 1.85,
      focusBoost: 0,
    };
  });

  let activeFocus = -1;

  return {
    group: root,
    focusStaff(idx) {
      activeFocus = idx % entries.length;
      entries[activeFocus].focusBoost = 1.0;
    },
    update(dt, elapsed, env) {
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const flash = (env && env.lightningFlash) || 0;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.focusBoost > 0) e.focusBoost = Math.max(0, e.focusBoost - dt * 0.42);
        const boost = e.focusBoost;
        const spinGain = 1.0 + boost * 2.4;

        e.hoverRig.position.y = e.hoverBaseY + Math.sin(elapsed * 1.65 + e.phase) * 0.085 + boost * 0.22;
        e.staff.group.rotation.y = elapsed * 0.58 * spinGain + e.phase;
        if (e.staff.accentRing) {
          e.staff.accentRing.rotation.z = -elapsed * 0.95 * spinGain + e.phase;
        }
        e.ringOuter.rotation.z = elapsed * 0.62 * spinGain + e.phase;
        e.ringOuter.rotation.y = elapsed * 0.44;
        e.ringInner.rotation.x = -elapsed * 0.78 * spinGain;
        e.ringInner.rotation.z = elapsed * 0.52;

        if (e.staff.coreMat) {
          e.staff.coreMat.emissiveIntensity = 0.92 + nightF * 0.35 + boost * 1.15 + flash * 0.9;
        }
        if (e.haloMat && e.haloSp) {
          const breath = 0.86 + 0.14 * Math.sin(elapsed * 2.2 + e.phase);
          e.haloMat.opacity = Math.min(0.86, (0.34 + nightF * 0.14 + boost * 0.36) * breath);
          const hs = 1.60 + boost * 0.65;
          e.haloSp.scale.set(hs, hs * 1.38, 1);
        }
      }
    },
  };
}

/**
 * R5 ②：梦境决斗谱录鎏金铭镜台（H.createOrnateFramePainting, withPointLight: false + 接触阴影）
 */
function buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.75,
    d: 1.52,
    opacity: 0.46,
    y: 0.009,
    color: 0x0b1630,
    shape: 'rect',
  }));

  // 阶梯雪瓷底座与皇家蓝镶边
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.16, 0.98)), mats.porcelainMarble);
  plinthA.position.y = 0.08;
  plinthA.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.07, 0.84)), mats.royalBlue);
  plinthBlue.position.y = 0.195;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.12, 0.76)), mats.porcelainMarble);
  plinthB.position.y = 0.29;
  root.add(plinthA, plinthBlue, plinthB);

  // 左右雕花雪瓷柱与冰晶尖饰
  const pilGeo = tracker.geo(new THREE.CylinderGeometry(0.10, 0.13, 2.38, 8));
  const finGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [-1.02, 1.02].forEach((px) => {
    const pil = new THREE.Mesh(pilGeo, mats.porcelainMarble);
    pil.position.set(px, 1.52, 0);
    pil.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.10, 0.24)), mats.gold);
    cap.position.set(px, 2.74, 0);
    const fin = new THREE.Mesh(finGeo, mats.icePrism);
    fin.scale.set(0.8, 1.65, 0.8);
    fin.position.set(px, 2.96, 0);
    root.add(pil, cap, fin);
  });

  // 背板与香槟金顶拱横梁
  const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 1.48, 0.10)), mats.midnightMetal);
  backPanel.position.set(0, 1.82, -0.02);
  const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.10, 0.22)), mats.porcelainMarble);
  topBeam.position.set(0, 2.72, 0);
  const goldArchTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.028, 8, 24, Math.PI)), mats.gold);
  goldArchTrim.position.set(0, 2.74, 0.04);
  root.add(backPanel, topBeam, goldArchTrim);

  // 核心资产：H.createOrnateFramePainting（严格 withPointLight: false！）
  const ornateMirror = H.createOrnateFramePainting(tracker, {
    width: 1.86,
    height: 1.38,
    frameWidth: 0.11,
    subject: 'starry',
    seed: 45,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  ornateMirror.position.set(0, 1.82, 0.045);

  const chronicleTex = createDuelChronicleTexture(THREE, tracker);
  let faceMat = null;
  if (chronicleTex) {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chronicleTex,
      emissiveMap: chronicleTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.32,
      roughness: 0.30,
      metalness: 0.12,
    }));
    const faceMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 1.06)), faceMat);
    faceMesh.position.z = 0.036;
    ornateMirror.add(faceMesh);
  }
  root.add(ornateMirror);

  // 前侧星瓷托台与悬浮冰晶录笔
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.08, 0.30)), mats.porcelainMarble);
  ledge.position.set(0, 1.02, 0.20);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.026, 0.32)), mats.gold);
  ledgeGold.position.set(0, 1.065, 0.20);
  const stylus = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.icePrism);
  stylus.scale.set(0.65, 2.0, 0.65);
  stylus.position.set(0.56, 1.24, 0.22);
  root.add(ledge, ledgeGold, stylus);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let auraMat = null;
  if (glowTex) {
    auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 1.92, 0.26);
    aura.scale.set(2.1, 1.55, 1);
    root.add(aura);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateMirror.update(elapsed, env);
      if (inspectPulse > 0) inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.28;
      if (faceMat) {
        faceMat.emissiveIntensity = 0.22 + nightBoost + inspectPulse * 0.62;
      }
      stylus.position.y = 1.24 + Math.sin(elapsed * 2.4) * 0.045 + inspectPulse * 0.12;
      stylus.rotation.y = elapsed * (1.1 + inspectPulse * 4.2);
      if (auraMat) {
        auraMat.opacity = Math.min(0.76, 0.18 + nightBoost * 0.28 + inspectPulse * 0.44);
      }
    },
  };
}

/**
 * R5 ③：星瓷观战茶案、伴生鼓凳、下午茶具（H.createTeaServiceSet）与魔导战术手札（H.createDetailedBookstack）
 */
function buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 桌底接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.08,
    d: 1.48,
    opacity: 0.46,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  // 雕花雪瓷柱脚 + 三爪香槟金弧足
  const legProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.07),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.095, 0.36),
    new THREE.Vector2(0.135, 0.44),
    new THREE.Vector2(0.088, 0.56),
    new THREE.Vector2(0.18, 0.68),
    new THREE.Vector2(0.005, 0.70),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(legProfile, 16)), mats.porcelainMarble);
  stem.castShadow = true;
  root.add(stem);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.10, 0.42, s * 0.10),
      new THREE.Vector3(c * 0.26, 0.22, s * 0.26),
      new THREE.Vector3(c * 0.40, 0.03, s * 0.40),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 12, 0.018, 6, false)), mats.gold);
    root.add(strut);
  }

  // 椭圆雪瓷桌面 + 皇家蓝与香槟金双层包边
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.72, 0.065, 28)), mats.porcelainMarble);
  tableTop.scale.set(1.18, 1.0, 0.82);
  tableTop.position.y = 0.725;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 8, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.scale.set(1.18, 0.82, 1.0);
  rimGold.position.y = 0.745;

  const apronBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.68, 0.045, 24)), mats.royalBlue);
  apronBlue.scale.set(1.18, 1.0, 0.82);
  apronBlue.position.y = 0.685;
  root.add(tableTop, rimGold, apronBlue);

  const surfaceY = 0.758;

  // 桌左：贵族雪瓷下午茶具（H.createTeaServiceSet）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    cups: 2,
    includeStand: true,
    laceDoily: true,
    withSteam: true,
  });
  teaSet.position.set(-0.22, surfaceY, 0.02);
  teaSet.rotation.y = 0.18;
  root.add(teaSet);

  // 桌右：精装魔导战术手札与摊开批注（H.createDetailedBookstack）
  const tacticsStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 73,
    withShadow: true,
  });
  tacticsStack.position.set(0.32, surfaceY, -0.02);
  tacticsStack.rotation.y = -0.42;
  root.add(tacticsStack);

  // 寒晶镇纸与微光符印（交互响应主体）
  const weightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8eeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), weightMat);
  paperweight.scale.set(0.95, 1.35, 0.95);
  paperweight.position.set(0.54, surfaceY + 0.085, 0.08);
  root.add(paperweight);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let noteGlintMat = null;
  let noteGlint = null;
  if (glowTex) {
    noteGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    noteGlint = new THREE.Sprite(noteGlintMat);
    noteGlint.position.set(0.50, surfaceY + 0.19, 0.08);
    noteGlint.scale.set(0.55, 0.55, 1);
    root.add(noteGlint);
  }

  // 旁侧雪瓷雕花观战鼓凳 + 皇家蓝绒垫 + 接触阴影
  const stool = new THREE.Group();
  stool.position.set(0.98, 0, 0.34);
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.78,
    d: 0.78,
    opacity: 0.42,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));
  const stoolProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.26, 0.20),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.20, 0.44),
    new THREE.Vector2(0.004, 0.45),
  ];
  const stoolBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stoolProfile, 14)), mats.porcelainMarble);
  const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.055, 16)), mats.royalBlue);
  cushion.position.y = 0.465;
  const stoolGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.012, 6, 20)), mats.gold);
  stoolGold.rotation.x = Math.PI * 0.5;
  stoolGold.position.y = 0.44;
  stool.add(stoolBody, cushion, stoolGold);
  root.add(stool);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      teaSet.update(elapsed);
      tacticsStack.update(elapsed);

      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.26;

      paperweight.position.y = surfaceY + 0.085 + lift * 0.14 + Math.sin(elapsed * 2.2) * 0.012;
      paperweight.rotation.y = elapsed * (0.95 + lift * 3.8);
      weightMat.emissiveIntensity = 0.58 + nightBoost + lift * 1.15;

      if (noteGlintMat && noteGlint) {
        noteGlintMat.opacity = Math.min(0.84, 0.22 + nightBoost * 0.32 + lift * 0.48);
        const sc = 0.52 + lift * 0.48 + 0.05 * Math.sin(elapsed * 3.0);
        noteGlint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * R5 ④：银蓝棱镜晶柱灯（H.createCarvedLanternPost, withLight: false + 顶悬折光冰晶 + 接触阴影）
 */
function buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.15, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 8)), mats.porcelainMarble);
  plinth.position.y = 0.12;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.40, 0.07, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.16;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 8, 12)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.position.y = 0.24;
  root.add(plinth, plinthBlue, plinthGold);

  // 严禁新增 PointLight：withLight: false
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x243e72,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  const anchorY = 0.24 + height + 1.08;
  const rig = new THREE.Group();
  rig.position.y = anchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), crystalMat);
  crystal.scale.set(0.82, 1.56, 0.82);
  const orbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 24)), mats.gold);
  orbit.rotation.x = Math.PI * 0.36;
  rig.add(crystal, orbit);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.55, 1.55, 1);
    rig.add(halo);
  }
  root.add(rig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.1 + idx * 1.4);

      rig.position.y = anchorY + Math.sin(elapsed * 2.1 + idx * 1.1) * 0.06;
      crystal.rotation.y = elapsed * 0.95 + idx;
      orbit.rotation.z = -elapsed * 0.82 + idx;
      orbit.rotation.y = elapsed * 0.56;
      crystalMat.emissiveIntensity = (0.72 + nightF * 0.55 + duskF * 0.25) * breath + flash * 1.2;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.86, (0.32 + nightF * 0.24 + duskF * 0.14) * breath);
        const hs = 1.45 + nightF * 0.28 + 0.10 * breath;
        halo.scale.set(hs, hs, 1);
      }
    },
  };
}

/**
 * R6：台边寒晶霜花盆簇（雪瓷八角矮盆 + H.createLayeredFoliageCluster frostBloom + 切面冰蕊 + 接触阴影）
 */
function buildFrostBloomPlanter(THREE, tracker, H, mats, { seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.45,
    d: 1.45,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const basin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.36, 0.26, 8)), mats.porcelainMarble);
  basin.position.y = 0.13;
  const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.022, 6, 16)), mats.gold);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.26;
  const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.40, 0.06, 8)), mats.royalBlue);
  band.position.y = 0.16;
  root.add(basin, rim, band);

  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.08,
    height: 0.68,
    depth: 1.02,
    layers: 7,
    seed: seed * 31 + 7,
    color: 0xeef8ff,
    swayAmp: 0.042,
    withShadow: false,
  });
  foliage.position.y = 0.24;
  root.add(foliage);

  // 3 枚从花丛中晶莹吐蕊的微光冰晶芽
  const budGeo = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const bud = new THREE.Mesh(budGeo, mats.icePrism);
    bud.scale.set(0.7, 1.75, 0.7);
    bud.position.set(Math.cos(a) * 0.18, 0.48 + (i % 2) * 0.08, Math.sin(a) * 0.18);
    bud.rotation.z = -Math.cos(a) * 0.22;
    root.add(bud);
  }

  return {
    group: root,
    update(elapsed, env) {
      foliage.update(elapsed, env);
    },
  };
}

/**
 * R6：皇家蓝金流苏短旗立杆（雪瓷柱础 + 银金立杆 + H.createDrapedFabricBanner + 接触阴影）
 */
function buildStandingRoyalBanner(THREE, tracker, H, mats, { phase = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.96,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.25, 0.16, 8)), mats.porcelainMarble);
  foot.position.y = 0.08;
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 2.55, 8)), mats.midnightMetal);
  pole.position.y = 1.38;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.gold);
  finial.scale.set(0.85, 1.5, 0.85);
  finial.position.y = 2.74;
  root.add(foot, pole, finial);

  const banner = H.createDrapedFabricBanner(tracker, {
    style: 'banner',
    width: 0.64,
    height: 1.52,
    primaryColor: '#1658eb',
    accentColor: '#e5c16b',
    emblem: 'crystal',
    pleats: 3,
    foldDepth: 0.055,
    swallowtail: true,
    fringe: true,
    withRod: true,
    anchor: 'top',
  });
  banner.position.set(0, 2.54, 0.055);
  root.add(banner);

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      banner.sway(elapsed + phase, 0.45 + wind * 1.35);
    },
  };
}

/* ============================================================================
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const marblePbr = safeMarblePbr(worldTex);

  // 严格统一色彩语言：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#e5c16b)
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.015,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    silverPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      roughness: 0.24,
      metalness: 0.52,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.20,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    royalBlueLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a4fd6,
      roughness: 0.26,
      metalness: 0.42,
    })),
    midnightMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2f59,
      roughness: 0.32,
      metalness: 0.76,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641b),
      emissiveIntensity: 0.12,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.70,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    iceCoreSoft: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.65,
      roughness: 0.14,
    })),
  };

  // ==========================================================================
  // 1. R5 ① 悬浮法杖陈列柱群（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）
  // ==========================================================================
  const staffTrio = buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats);
  group.add(staffTrio.group);

  // ==========================================================================
  // 2. R5 ② 梦境决斗谱录鎏金铭镜台（东后翼对称落位 x=+5.95, z=-3.75）
  // ==========================================================================
  const mirrorStand = buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats);
  mirrorStand.group.position.set(5.95, 0, -3.75);
  mirrorStand.group.rotation.y = -0.26;
  group.add(mirrorStand.group);

  // ==========================================================================
  // 3. R5 ③ 星瓷观战茶案与魔导战术手札（东前观战角 x=+7.25, z=+2.58）
  // ==========================================================================
  const teaTable = buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats);
  teaTable.group.position.set(7.25, 0, 2.58);
  teaTable.group.rotation.y = -0.34;
  group.add(teaTable.group);

  // ==========================================================================
  // 4. R5 ④ 4 盏银蓝棱镜晶柱灯（withLight: false，严格零新增 PointLight）
  // ==========================================================================
  const lanternSpecs = [
    { x: -11.4, z: -4.35, height: 3.15 },
    { x: 11.4,  z: -4.35, height: 3.15 },
    { x: -11.6, z: 3.75,  height: 2.95 },
    { x: 11.6,  z: 3.75,  height: 2.95 },
  ];
  const prismLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：寒晶霜花盆簇、皇家蓝金流苏短旗、星霜地景散落与冰晶屑
  // ==========================================================================
  const planterCoords = [
    [-8.55, -4.55],
    [8.55,  -4.55],
    [-3.85, -4.75],
    [3.85,  -4.75],
    [-12.6, 3.35],
    [12.6,  3.35],
  ];
  const planters = planterCoords.map(([px, pz], idx) => {
    const pl = buildFrostBloomPlanter(THREE, tracker, H, mats, { seed: idx + 1 });
    pl.group.position.set(px, 0, pz);
    group.add(pl.group);
    return pl;
  });

  const bannerSpecs = [
    { x: -8.15, z: -4.25, ry: 0.32,  phase: 0.0 },
    { x: -3.85, z: -4.35, ry: 0.14,  phase: 1.5 },
    { x: 4.05,  z: -4.35, ry: -0.14, phase: 2.8 },
    { x: 7.85,  z: -4.25, ry: -0.32, phase: 4.1 },
  ];
  const royalBanners = bannerSpecs.map((bs) => {
    const b = buildStandingRoyalBanner(THREE, tracker, H, mats, { phase: bs.phase });
    b.group.position.set(bs.x, 0, bs.z);
    b.group.rotation.y = bs.ry;
    group.add(b.group);
    return b;
  });

  // 地面散落星霜雪堆、寒晶石屑与战术手札纸页（严格环绕外围与道具旁，绝不遮盖中央八芒霜星法阵）
  const scatters = [];
  const snowScatterSpecs = [
    { x: -10.8, z: -4.2, count: 10, radius: 1.45, scale: 0.68, seed: 311 },
    { x: 10.8,  z: -4.2, count: 10, radius: 1.45, scale: 0.68, seed: 317 },
    { x: -11.2, z: 3.6,  count: 10, radius: 1.50, scale: 0.72, seed: 331 },
    { x: 11.2,  z: 3.6,  count: 10, radius: 1.50, scale: 0.72, seed: 337 },
  ];
  for (let i = 0; i < snowScatterSpecs.length; i++) {
    const sp = snowScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      seed: sp.seed,
      color: 0xe6f4ff,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  const crystalPebbleSpecs = [
    { x: -6.1, z: -3.5, count: 14, radius: 2.1, scale: 0.72, seed: 401 },
    { x: 6.0,  z: -3.6, count: 12, radius: 1.9, scale: 0.70, seed: 419 },
  ];
  for (let i = 0; i < crystalPebbleSpecs.length; i++) {
    const cp = crystalPebbleSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'stones',
      count: cp.count,
      radius: cp.radius,
      scale: cp.scale,
      seed: cp.seed,
      color: 0xbfe8ff,
    });
    sc.position.set(cp.x, 0, cp.z);
    group.add(sc);
    scatters.push(sc);
  }

  const tacticalPapers = H.createGroundScatterCluster(tracker, {
    type: 'papers',
    count: 6,
    width: 1.85,
    depth: 1.25,
    scale: 0.88,
    color: 0x1658eb,
    seed: 509,
    y: 0.015,
  });
  tacticalPapers.position.set(6.75, 0, 2.05);
  group.add(tacticalPapers);
  scatters.push(tacticalPapers);

  // 单批次 InstancedMesh：外圈地面 48 枚微光冰晶碎屑与星霜片
  const FLECK_COUNT = isSoftware ? 24 : 48;
  const fleckGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.82,
    roughness: 0.14,
    metalness: 0.28,
  }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, FLECK_COUNT);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const fleckPalette = [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xe5c16b];
  let fSeed = 6151;
  const fRnd = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };
  for (let i = 0; i < FLECK_COUNT; i++) {
    const a = (i / FLECK_COUNT) * Math.PI * 2 + fRnd() * 0.2;
    const rad = 10.6 + fRnd() * 5.2;
    const sc = 0.55 + fRnd() * 0.95;
    tmpDummy.position.set(Math.cos(a) * rad, 0.025 + fRnd() * 0.04, Math.sin(a) * rad);
    tmpDummy.rotation.set(fRnd() * 0.6, fRnd() * Math.PI * 2, fRnd() * 0.6);
    tmpDummy.scale.set(sc * 1.1, sc * 0.42, sc * 0.85);
    tmpDummy.updateMatrix();
    fleckInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(fleckPalette[i % fleckPalette.length]);
    fleckInst.setColorAt(i, tmpCol);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  if (fleckInst.instanceColor) fleckInst.instanceColor.needsUpdate = true;
  group.add(fleckInst);

  // ==========================================================================
  // 6. R7 局部螺旋晶尘流光（法杖陈列柱群 + 铭镜台上空）
  // ==========================================================================
  const staffMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 56,
    width: 4.2,
    height: 3.4,
    depth: 2.2,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b, 0xbae6fd],
    size: 18,
    opacity: 0.68,
    speed: 0.28,
    seed: 811,
  });
  staffMotes.position.set(-5.85, 2.35, -3.75);
  group.add(staffMotes);

  const mirrorMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 22 : 44,
    width: 3.0,
    height: 2.8,
    depth: 1.8,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b],
    size: 16,
    opacity: 0.60,
    speed: 0.24,
    seed: 827,
  });
  mirrorMotes.position.set(5.95, 2.25, -3.65);
  group.add(mirrorMotes);

  // ==========================================================================
  // 7. R8 3 处原著感 [E] 微交互（严格在 walkBounds 内，距所有既有出口/交互 >= 3.14m）
  // ==========================================================================
  const staffLore = [
    '极北圣晶杖静静悬在双金环间，杖首冰棱清澈得像冬晨初雪。在梦里握起它时，魔力流转比平日轻快许多，仿佛连增幅后的余韵也柔和了半分。',
    '左侧的晦轮杖泛着沉静的暮金微光。纵使杖名带着日蚀的旧典，落到希尔维亚手中却只余澄澈安稳的魔力回路——不必惊涛骇浪，够护住身边人便好。',
    '右侧的冰晶演武杖还留着圣阿斯拉结界场上的细微霜痕。从最初笨拙凝出第一颗水球，到能在梦境里从容接下众人的剑与风，原来已经走了这么远。',
  ];

  const chronicleLore = [
    '鎏金镜面上浮着几行细碎星纹：贝阿特丽丝的火凤剑锋总爱抢先半拍，爱丽丝的疾风步会在第三息绕向身侧——梦里的切磋，倒把她们的小习惯记得一清二楚。',
    '镜框下角记着几句短短的批注：诺艾儿的星辉护壁最怕沉不住气，艾诺导师的六棱寒枪讲究澄明借力。比起硬碰硬，留一分余地反而看得更真切。',
    '星霜谱录末页留着半幅空白，像是在等下一次心血来潮的夜半演武。毕竟切磋归切磋，打完这一场，醒来还是得好好睡个懒觉。',
  ];

  const teaTableLore = [
    '雪瓷茶壶里的伯爵红茶还冒着细细热气，三层茶点架摆得一丝不苟。就算身在梦境决斗场，希尔维亚也绝不肯亏待中场歇脚的下午茶。',
    '摊开的魔导战术手札上画着魔战循环的拍点记号，旁夹一枚寒晶镇纸：“一阶盈溢顺手就好，非到紧要关头，不必次次拉满星霜极限——省些魔力，才算悠闲。”',
    '书页一角沾着半片不知何时飘落的霜花，页脚用极小的字写着备忘：“明日醒后记得去花坊看看北极铃兰，再去食堂买布丁。”',
  ];

  let staffIdx = 0;
  let chronicleIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'dream_staff_gallery',
      label: '悬浮法杖陈列柱·极北圣晶杖',
      prompt: '按 [E] 细看悬浮法杖（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）',
      x: -5.85,
      z: -1.85,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        const idx = staffIdx % staffLore.length;
        const pulseCol = idx === 1 ? 0xe5c16b : idx === 2 ? 0x93c5fd : 0x7dd3fc;
        staffTrio.focusStaff(idx);
        sfx('crystal');
        pulse({ color: pulseCol, intensity: 3.6, x: -5.85, y: 2.4, z: -3.65 });
        msg(staffLore[idx], 4800);
        staffIdx++;
      },
    },
    {
      id: 'dream_duel_chronicle_mirror',
      label: '梦境决斗星霜谱录',
      prompt: '按 [E] 翻阅梦境决斗星霜谱录',
      x: 5.95,
      z: -1.95,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        mirrorStand.triggerInspect();
        sfx('chime');
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 5.95, y: 2.0, z: -3.75 });
        msg(chronicleLore[chronicleIdx % chronicleLore.length], 4800);
        chronicleIdx++;
      },
    },
    {
      id: 'dream_tactical_tea_table',
      label: '观战茶案上的战术批注',
      prompt: '按 [E] 翻看观战茶案上的战术手札与红茶',
      x: 6.45,
      z: 1.65,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        teaTable.triggerInspect();
        sfx('paper');
        pulse({ color: 0xe5c16b, intensity: 3.0, x: 7.25, y: 1.25, z: 2.58 });
        msg(teaTableLore[teaIdx % teaTableLore.length], 4800);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面星霜引导符印
  const markerColors = [0x7dd3fc, 0xe5c16b, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 8. 每帧联动更新 update(dt, elapsed, env) 与完整释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeEl = elapsed || 0;
    const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
    const flash = (env && env.lightningFlash) || 0;

    staffTrio.update(safeDt, safeEl, env);
    mirrorStand.update(safeDt, safeEl, env);
    teaTable.update(safeDt, safeEl, env);

    for (let i = 0; i < prismLanterns.length; i++) {
      prismLanterns[i].update(safeEl, env);
    }
    for (let i = 0; i < planters.length; i++) {
      planters[i].update(safeEl, env);
    }
    for (let i = 0; i < royalBanners.length; i++) {
      royalBanners[i].update(safeEl, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeEl, env);
    }

    fleckMat.emissiveIntensity = 0.65 + nightF * 0.35 + 0.16 * Math.sin(safeEl * 2.4) + flash * 0.9;
    staffMotes.update(safeDt, safeEl, env);
    mirrorMotes.update(safeDt, safeEl, env);

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeEl);
    }
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
