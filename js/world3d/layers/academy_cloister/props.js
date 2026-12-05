/**
 * js/world3d/layers/academy_cloister/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 英雄级学术器物、生活烟火气与原著微交互精修层（Props Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceProps(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R5 + R6 + R7 + R8 + 1080p 低模可逆替换）：
 *   1. 可逆隐藏并原位替换基底低模件（dispose() 100% 还原）：
 *      - 8 座窗台花箱中 64 枚低模 IcosahedronGeometry 冬青球与 40 枚硬锥风铃花（保留 x=-3.6 交互绽放冰花与水壶），
 *        原位换装冬日 snowPine + frostBloom 高精度 H.createLayeredFoliageCluster 与 Lathe/Tube 精雕冰蓝风铃草；
 *      - 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（ConeGeometry），原位换装 LatheGeometry 水滴柔焰与暖金辉晕。
 *   2. R5 英雄级学术招牌器物组：
 *      - 4 座雪瓷哥特壁龛学术雕塑组（LatheGeometry 大理石基座 + 鎏金铜牌 + 贤者半身雕像 + 星环）；
 *      - 窗下雕花雪瓷石凳（x=0, z=2.92）与学生遗落水/冰双修教材书堆（H.createDetailedBookstack + 牛皮书带）
 *        + 摊开手写双系魔法阵笔记 + 雕花鹅毛笔与钴蓝水晶墨水瓶；另丰富两张北侧木长凳书卷与讲义卷轴；
 *      - 4 幅廊道巴洛克描金框壁挂油画与「圣阿斯拉荣誉榜」（H.createOrnateFramePainting，withPointLight: false）；
 *      - 6 盏银蓝魔导水晶立柱灯（H.createCarvedLanternPost，withLight: false，晨昏星夜自动呼吸）。
 *   3. R6 次级微细节与生活烟火气：
 *      - 4 座窗台耐寒霜花银藤高脚石钵（严守冬日冷雅蓝银配色，零亮粉）；
 *      - 4 面壁挂褶皱皇家蓝金院旗（H.createDrapedFabricBanner）；
 *      - 墙根散落遗失草稿纸页与冬日冰白雪瓣（H.createGroundScatterCluster）。
 *   4. R7 沿哥特高窗斜切入廊的体积窗光金青浮尘（H.createSunbeamDustMotes），零每帧 GC。
 *   5. R8 3 处贴合原著第二卷圣阿斯拉课间氛围的 [E] 微交互（与基底 7 出口 + 4 交互距离均 >= 2.28m）。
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

/** 定制贴图 1：壁龛雕塑鎏金铜铭牌 */
function createPlaqueTex(THREE, tracker, title, sub) {
  const c = makeSafeCanvas(256, 80);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 256, 80);
  bg.addColorStop(0, '#13244a');
  bg.addColorStop(0.5, '#1d3770');
  bg.addColorStop(1, '#101f40');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 80);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 72);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(10, 10, 236, 60);

  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px "Microsoft YaHei", Georgia, serif';
  ctx.fillText(title, 128, 30);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(sub, 128, 56);

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 2：摊开的水/冰双系魔法阵手写笔记页 */
function createDualMagicNotesTex(THREE, tracker) {
  const w = 512;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润羊皮纸双页底色 + 中缝阴影
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(0, 0, w, h);
  const gutter = ctx.createLinearGradient(w * 0.5 - 24, 0, w * 0.5 + 24, 0);
  gutter.addColorStop(0, 'rgba(92, 68, 42, 0)');
  gutter.addColorStop(0.5, 'rgba(72, 52, 30, 0.34)');
  gutter.addColorStop(1, 'rgba(92, 68, 42, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.5 - 24, 0, 48, h);

  // 左右页纤细淡蓝页框
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w * 0.5 - 32, h - 32);
  ctx.strokeRect(w * 0.5 + 16, 16, w * 0.5 - 32, h - 32);

  // 左页：冰晶六芒构型与水系流转魔法阵手绘图
  const lcx = w * 0.25;
  const lcy = 148;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 58, 0, Math.PI * 2);
  ctx.stroke();

  // 六芒寒冰星阵
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI * 0.5 + tri * Math.PI;
      const px = lcx + Math.cos(a) * 56;
      const py = lcy + Math.sin(a) * 56;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = tri === 0 ? '#1d4ed8' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(lcx, lcy, 7, 0, Math.PI * 2);
  ctx.fill();

  // 左页标题与脚注
  ctx.fillStyle = '#142c63';
  ctx.font = 'bold 16px "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.fillText('水 / 冰双系共鸣构型', lcx, 44);
  ctx.fillStyle = '#475569';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillText('Ⅰ. 水核稳流 → Ⅱ. 零度晶化', lcx, 256);
  ctx.fillText('注：咏唱前需稳住魔力呼吸节拍', lcx, 282);

  // 右页：清秀工整手写课堂笔记与批注
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 16px "Microsoft YaHei", serif';
  ctx.textAlign = 'left';
  ctx.fillText('课间手记 · 圣阿斯拉回廊', w * 0.5 + 28, 46);

  const lines = [
    '• 安娜导师水系课要点：',
    '  凝水为镜，忌急躁耗蓝。',
    '• 艾诺导师冰系八座静室：',
    '  「冰非死寂，乃澄澈秩序」',
    '• 无咏唱过渡练习进度：',
    '  水弹 ✓  冰棱 ✓  霜步 ○',
    '• 下课后约定：',
    '  先去图书馆，再去食堂',
    '  抢黄昏限定的焦糖布丁！',
  ];
  ctx.fillStyle = '#2f3a4d';
  ctx.font = '13px "Microsoft YaHei", serif';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], w * 0.5 + 26, 78 + i * 26);
  }

  // 右下角细淡墨水渍与雪花小涂鸦
  ctx.fillStyle = 'rgba(22, 88, 235, 0.22)';
  ctx.beginPath();
  ctx.arc(w - 46, h - 38, 9, 0, Math.PI * 2);
  ctx.fill();

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 3：历届首席与优等生荣誉榜（嵌于巴洛克描金画框） */
function createHonorRollTex(THREE, tracker) {
  const w = 384;
  const h = 480;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝丝绒底衬 + 鎏金框线
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1f4b');
  bg.addColorStop(0.5, '#16357d');
  bg.addColorStop(1, '#0e2252');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // 顶部八芒雪晶校徽
  const cx = w * 0.5;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, 66, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 20 : 8;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 22px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('圣阿斯拉 · 荣誉首席榜', cx, 118);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('HONOR ROLL · ST. ASRA ACADEMY', cx, 140);

  // 羊皮纸名录面板
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(34, 158, w - 68, 286);
  ctx.strokeStyle = '#cfa968';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 158, w - 68, 286);

  const entries = [
    ['★ 冰系八座特修席', '艾诺导师审定 · 本届优等'],
    ['  希尔维亚·维斯特利亚', '水/冰双系 · 十二岁特招优等'],
    ['★ 炽焰魔导实践席', '高阶咏唱与实战优等'],
    ['  夏洛特·洛兰', '火系一班 · 演武连胜纪录'],
    ['★ 风系灵动测风席', '速咏与气流操控优等'],
    ['  诺艾儿·克莱尔', '风系二班 · 观测社干事'],
    ['★ 学院历代名言', '「静心观雪，真理自明」'],
  ];
  ctx.textAlign = 'left';
  for (let i = 0; i < entries.length; i++) {
    const y = 186 + i * 36;
    ctx.fillStyle = i % 2 === 0 ? '#1645a8' : '#1e293b';
    ctx.font = i % 2 === 0 ? 'bold 14px "Microsoft YaHei", serif' : 'bold 15px "Microsoft YaHei", serif';
    ctx.fillText(entries[i][0], 48, y);
    ctx.fillStyle = '#475569';
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillText(entries[i][1], 56, y + 16);
  }

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 4：圣阿斯拉冬日雪庭与钟塔古典油画（挂于廊道壁面） */
function createAcademyWinterPaintingTex(THREE, tracker) {
  const w = 384;
  const h = 288;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 冬日清澄蓝天与暖阳云霞
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#2c5ba8');
  sky.addColorStop(0.48, '#7eb4e8');
  sky.addColorStop(1, '#eaf4ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 远山雪峰
  ctx.fillStyle = '#bfd6f2';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.lineTo(68, 128);
  ctx.lineTo(140, 166);
  ctx.lineTo(228, 108);
  ctx.lineTo(318, 152);
  ctx.lineTo(384, 122);
  ctx.lineTo(384, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  // 雪庭地面
  const snow = ctx.createLinearGradient(0, 188, 0, h);
  snow.addColorStop(0, '#e8f3ff');
  snow.addColorStop(1, '#c8ddf5');
  ctx.fillStyle = snow;
  ctx.fillRect(0, 188, w, h - 188);

  // 圣阿斯拉蓝白主塔与钟楼剪影
  ctx.fillStyle = '#f2f7ff';
  ctx.fillRect(156, 78, 54, 124);
  ctx.fillRect(92, 134, 68, 68);
  ctx.fillRect(206, 138, 76, 64);

  // 皇家蓝尖顶屋面
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.moveTo(150, 78);
  ctx.lineTo(183, 24);
  ctx.lineTo(216, 78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(86, 134);
  ctx.lineTo(126, 98);
  ctx.lineTo(164, 134);
  ctx.closePath();
  ctx.fill();

  // 鎏金钟盘
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(183, 106, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 覆雪雪松剪影
  const pines = [[46, 210, 42], [296, 206, 48], [336, 214, 38], [84, 216, 32]];
  for (let i = 0; i < pines.length; i++) {
    const [px, py, ph] = pines[i];
    ctx.fillStyle = '#254a54';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.42, py);
    ctx.lineTo(px - ph * 0.42, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.25, py - ph * 0.45);
    ctx.lineTo(px - ph * 0.25, py - ph * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  return createCanvasTex(THREE, tracker, c);
}

/**
 * 构建单座：回廊雪瓷哥特壁龛 + 学术半身雕像（LatheGeometry 基座 + 鎏金铭牌 + 星环）
 */
function buildAcademicBustNiche(THREE, tracker, H, worldTex, mats, {
  title = '贤者星穹塑像',
  sub = 'FOUNDING ARCHMAGE',
  accentColor = 0x7dd3fc,
  seed = 1,
} = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 0.92,
    opacity: 0.44,
    y: 0.009,
    shape: 'rect',
  }));

  // 1. 壁龛皇家蓝凹背板 + 斜角雪瓷哥特尖拱龛框
  const backPanel = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.92, 2.55, 0.08)),
    mats.royalBlueVelvet
  );
  backPanel.position.set(0, 1.82, -0.24);
  root.add(backPanel);

  const nicheArch = H.createExtrudedGothicArch(tracker, {
    width: 0.92,
    height: 3.15,
    frameWidth: 0.14,
    depth: 0.26,
    springRatio: 0.72,
    color: 0xeef5fe,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  nicheArch.position.set(0, 0.46, -0.15);
  root.add(nicheArch);

  // 2. LatheGeometry 精雕雪瓷大理石高脚基座（含皇家蓝腰环与鎏金铭牌）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.18, 0.88),
    new THREE.Vector2(0.24, 1.02),
    new THREE.Vector2(0.32, 1.12),
    new THREE.Vector2(0.32, 1.20),
    new THREE.Vector2(0.002, 1.20),
  ];
  const pedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 12)), mats.porcelainMarble);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  pedestal.position.z = 0.04;
  root.add(pedestal);

  const pedBlueRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.022, 8, 20)), mats.royalBlue);
  pedBlueRing.rotation.x = Math.PI * 0.5;
  pedBlueRing.position.set(0, 0.86, 0.04);
  const pedGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.018, 8, 24)), mats.gold);
  pedGoldRing.rotation.x = Math.PI * 0.5;
  pedGoldRing.position.set(0, 1.16, 0.04);
  root.add(pedBlueRing, pedGoldRing);

  // 鎏金铭牌（CanvasTexture）
  const plaqueBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.15, 0.028)), mats.gold);
  plaqueBacking.position.set(0, 0.62, 0.24);
  root.add(plaqueBacking);
  const plaqueTex = createPlaqueTex(THREE, tracker, title, sub);
  if (plaqueTex) {
    const plaqueFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.42, 0.12)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.32,
        metalness: 0.25,
      }))
    );
    plaqueFace.position.set(0, 0.62, 0.256);
    root.add(plaqueFace);
  }

  // 3. 多部件雪瓷大理石魔导贤者半身塑像（肩披长袍 + 颈部 + 雕面头冠 + 悬浮星穹金环）
  const bustGroup = new THREE.Group();
  bustGroup.position.set(0, 1.21, 0.04);

  const bustSocle = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.15, 0),
      new THREE.Vector2(0.11, 0.06),
      new THREE.Vector2(0.08, 0.14),
      new THREE.Vector2(0.13, 0.18),
    ], 14)),
    mats.porcelainSculpt
  );
  const chest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 16, 12)), mats.porcelainSculpt);
  chest.scale.set(1.25, 0.92, 0.72);
  chest.position.set(0, 0.32, 0);
  chest.castShadow = true;

  // 披肩褶皱与胸前学院徽章
  const cloakFold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.055, 8, 18, Math.PI * 1.15)), mats.porcelainMarble);
  cloakFold.rotation.set(0.55, 0, -Math.PI * 0.08);
  cloakFold.position.set(0, 0.34, 0.05);
  const brooch = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
  brooch.position.set(0, 0.35, 0.18);

  const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.078, 0.16, 12)), mats.porcelainSculpt);
  neck.position.set(0, 0.56, 0.01);

  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 16, 14)), mats.porcelainSculpt);
  head.scale.set(0.88, 1.14, 0.96);
  head.position.set(0, 0.72, 0.02);
  head.castShadow = true;

  // 贤者月桂星冠与脑后星穹细环
  const diadem = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.016, 8, 18, Math.PI * 1.25)), mats.gold);
  diadem.rotation.set(0.45, 0, -Math.PI * 0.12);
  diadem.position.set(0, 0.80, 0.04);

  const astralRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astralRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.014, 8, 28)), astralRingMat);
  astralRing.position.set(0, 0.72, -0.10);

  const astralStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  astralStar.position.set(0, 1.04, -0.10);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: accentColor,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.72, -0.06);
  halo.scale.set(1.15, 1.15, 1);

  bustGroup.add(bustSocle, chest, cloakFold, brooch, neck, head, diadem, astralRing, astralStar, halo);
  root.add(bustGroup);

  let pulseTimer = 0;

  return {
    group: root,
    triggerInspect() {
      pulseTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (pulseTimer > 0) pulseTimer = Math.max(0, pulseTimer - dt);
      const boost = pulseTimer > 0 ? Math.sin(Math.min(1, pulseTimer / 3.2) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.28 + ((env && env.duskFactor) || 0) * 0.18;

      astralRing.rotation.z = elapsed * (0.45 + boost * 2.4) + seed;
      astralStar.rotation.y = elapsed * (1.2 + boost * 3.5);
      astralRingMat.opacity = Math.min(0.95, 0.28 + nightBoost * 0.45 + boost * 0.55);
      haloMat.opacity = Math.min(0.88, 0.16 + nightBoost * 0.30 + boost * 0.56);
      const sc = 1.05 + boost * 0.55 + Math.sin(elapsed * 2.2 + seed) * 0.06;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级：窗下雕花雪瓷石凳 + 遗落水/冰双修教材书堆 + 摊开魔法阵手记 + 鹅毛笔墨水瓶
 */
function buildHeroStudyBenchAssembly(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 1. 落地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.38,
    d: 1.12,
    opacity: 0.44,
    y: 0.009,
    shape: 'rect',
  }));

  // 2. 雪瓷雕花石凳本体（高 0.54m）
  [-0.68, 0.68].forEach((lx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.10, 0.56)), mats.porcelainStone);
    foot.position.set(lx, 0.05, 0);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.36, 0.46)), mats.porcelainMarble);
    pier.position.set(lx, 0.28, 0);
    pier.castShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.036, 0.50)), mats.gold);
    goldBand.position.set(lx, 0.44, 0);
    root.add(foot, pier, goldBand);
  });
  const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.10, 0.16)), mats.porcelainStone);
  tieBeam.position.set(0, 0.22, 0);
  const seatBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.06, 0.56)), mats.porcelainStone);
  seatBase.position.y = 0.47;
  const seatTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.08, 0.62)), mats.porcelainMarble);
  seatTop.position.y = 0.52;
  seatTop.castShadow = true;
  seatTop.receiveShadow = true;
  const royalInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.026, 0.635)), mats.royalBlue);
  royalInlay.position.y = 0.50;
  root.add(tieBeam, seatBase, seatTop, royalInlay);

  const benchY = 0.562;

  // 3. 石凳左侧：H.createDetailedBookstack + 牛皮书带与黄铜搭扣
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 19,
    withShadow: true,
  });
  bookstack.position.set(-0.56, benchY, 0.02);
  bookstack.rotation.y = 0.22;

  // 捆书十字牛皮带与黄铜搭扣
  const strapH = 0.28;
  const strapW = 0.35;
  const strapD = 0.44;
  [-strapW * 0.5, strapW * 0.5].forEach((sx) => {
    const s = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.015, strapH, 0.032)), mats.leather);
    s.position.set(sx, strapH * 0.5, 0);
    bookstack.add(s);
  });
  const topStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW + 0.018, 0.015, 0.032)), mats.leather);
  topStrap.position.set(0, strapH, 0);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.016, 0.052)), mats.gold);
  buckle.position.set(0, strapH + 0.012, 0);
  bookstack.add(topStrap, buckle);
  root.add(bookstack);

  // 4. 石凳中央：摊开的水/冰双修魔法阵手写笔记（交互时优雅浮起发蓝金微光！）
  const noteRig = new THREE.Group();
  noteRig.position.set(0.08, benchY, 0.04);
  noteRig.rotation.y = -0.14;

  const noteCoverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.32)), mats.royalBlue);
  noteCoverL.position.set(-0.122, 0.008, 0);
  noteCoverL.rotation.z = 0.05;
  const noteCoverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.32)), mats.royalBlue);
  noteCoverR.position.set(0.122, 0.008, 0);
  noteCoverR.rotation.z = -0.05;

  // 微微拱起的摊开书页曲面
  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.45, 0.295, 20, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spos = spreadGeo.attributes.position;
  for (let i = 0; i < spos.count; i++) {
    const x = spos.getX(i);
    const halfT = Math.abs(x) / 0.225;
    spos.setY(i, 0.018 + Math.sin(halfT * Math.PI) * 0.022 + halfT * 0.006);
  }
  spos.needsUpdate = true;
  spreadGeo.computeVertexNormals();

  const noteTex = createDualMagicNotesTex(THREE, tracker);
  const notePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(noteTex ? { map: noteTex } : { color: 0xf8f0dc }),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.06,
    roughness: 0.80,
    side: THREE.DoubleSide,
  }));
  const notePages = new THREE.Mesh(spreadGeo, notePageMat);

  // 冰蓝丝带书签从书脊垂出
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.024, 0.02),
    new THREE.Vector3(0.02, 0.022, 0.16),
    new THREE.Vector3(0.04, -0.004, 0.22),
  ]);
  const ribbon = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ribbonCurve, 10, 0.0048, 6, false)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.45 }))
  );

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const noteHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const noteHalo = new THREE.Sprite(noteHaloMat);
  noteHalo.position.set(0, 0.18, 0);
  noteHalo.scale.set(0.65, 0.55, 1);

  noteRig.add(noteCoverL, noteCoverR, notePages, ribbon, noteHalo);
  root.add(noteRig);

  // 5. 石凳右侧：黄铜小托盘 + 切面钴蓝水晶墨水瓶 + 雕花白羽鹅毛笔
  const inkSet = new THREE.Group();
  inkSet.position.set(0.58, benchY, 0.04);

  const tray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.014, 16)), mats.gold);
  tray.position.y = 0.007;
  const bottleBody = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.014),
      new THREE.Vector2(0.048, 0.014),
      new THREE.Vector2(0.052, 0.068),
      new THREE.Vector2(0.024, 0.095),
      new THREE.Vector2(0.028, 0.118),
      new THREE.Vector2(0.020, 0.122),
    ], 8)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1e40af,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.22,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }))
  );
  const bottleCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.004, 6, 14)), mats.gold);
  bottleCollar.rotation.x = Math.PI * 0.5;
  bottleCollar.position.y = 0.108;

  // 插于墨水瓶中的雕花白羽鹅毛笔
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.005, 0.11, 0);
  quillGroup.rotation.set(0.18, 0.35, -0.34);
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.012, 0.10, 0),
    new THREE.Vector3(0.045, 0.24, 0.01),
    new THREE.Vector3(0.09, 0.35, 0.02),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(shaftCurve, 12, 0.0045, 6, false)), mats.gold);
  const featherBlade = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.036, 0.24, 5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.55 }))
  );
  featherBlade.scale.set(0.28, 1.0, 1.15);
  featherBlade.position.set(0.056, 0.24, 0.012);
  featherBlade.rotation.z = -0.24;
  quillGroup.add(quillShaft, featherBlade);

  inkSet.add(tray, bottleBody, bottleCollar, quillGroup);
  root.add(inkSet);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.8;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.8) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.24;

      noteRig.position.y = benchY + lift * 0.15 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      noteRig.rotation.x = -0.16 * lift;
      notePageMat.emissiveIntensity = 0.06 + nightBoost + lift * 0.58;
      noteHaloMat.opacity = Math.min(0.88, 0.18 + 0.08 * Math.sin(elapsed * 2.5) + nightBoost * 0.35 + lift * 0.58);
      const sc = 0.62 + lift * 0.52 + 0.06 * Math.sin(elapsed * 3.0);
      noteHalo.scale.set(sc, sc * 0.85, 1);
      quillGroup.rotation.z = -0.34 + Math.sin(elapsed * 1.9) * 0.035 + lift * 0.18;
    },
  };
}

/**
 * 构建单座：圣阿斯拉银蓝魔晶立柱灯（H.createCarvedLanternPost，严格 withLight: false，晨昏星夜自动呼吸）
 */
function buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 2.75, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.42,
    y: 0.009,
    shape: 'oval',
  }));

  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.36, 0.20, 8)), mats.porcelainMarble);
  plinth.position.y = 0.10;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.32, 0.06, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.13;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.018, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.20;
  root.add(plinth, plinthBlue, plinthGold);

  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x264170,
    goldTrim: true,
    withLight: false, // 严格遵守零新增 PointLight 预算铁律
    withShadow: false,
    scale: 0.90,
  });
  lantern.position.y = 0.20;
  root.add(lantern);

  // 顶部悬浮冰蓝圣晶 + 金环 + 柔光 Halo
  const crystalY = 0.20 + height * 0.90 + 0.98;
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.90,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), crystalMat);
  crystal.scale.set(0.82, 1.48, 0.82);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.012, 8, 22)), mats.gold);
  ring.rotation.x = Math.PI * 0.36;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.32, 1.32, 1);

  crystalRig.add(crystal, ring, halo);
  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const isDawn = env && env.timeOfDay === 'dawn' ? 0.85 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const active = Math.min(1.25, Math.max(nightF * 1.15, isDawn, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + idx * 1.35);
      crystalRig.position.y = crystalY + Math.sin(elapsed * 2.2 + idx) * 0.055;
      crystal.rotation.y = elapsed * (0.95 + active * 0.5) + idx;
      ring.rotation.z = -elapsed * 0.85 + idx;

      crystalMat.emissiveIntensity = (0.45 + breath * 0.25 + active * (0.9 + breath * 0.7)) + flash * 1.5;
      haloMat.opacity = Math.min(0.88, (0.22 + active * 0.42) * (0.74 + breath * 0.34));
      const sc = 1.15 + active * 0.42 + breath * 0.16;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建单个高精花箱内冬日植被替换簇（snowPine + frostBloom + 精雕 Lathe/Tube 冰蓝风铃草，严禁粉红）
 */
function buildPlanterWinterFlora(THREE, tracker, H, mats, { isHero = false, seed = 1 } = {}) {
  const root = new THREE.Group();

  // 耐寒矮生雪松针叶丛 + 冰蓝霜花叶簇（H.createLayeredFoliageCluster flowerbed）
  const pineCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: 1.62,
    height: isHero ? 0.42 : 0.64,
    depth: 0.48,
    layers: 7,
    color: 0xeaf5ff,
    swayAmp: 0.028,
    withShadow: false,
    seed: seed * 17 + 5,
  });
  pineCluster.position.set(0, 0.56, -0.02);
  root.add(pineCluster);

  const frostCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.56,
    height: isHero ? 0.34 : 0.48,
    depth: 0.44,
    layers: 6,
    color: 0xe6f4ff,
    swayAmp: 0.042,
    withShadow: false,
    seed: seed * 29 + 13,
  });
  frostCluster.position.set(0, 0.58, 0.05);
  root.add(frostCluster);

  // 垂出石花箱前缘的覆霜银绿常春藤小蔓
  const rimVine = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 1.48,
    height: 0.44,
    depth: 0.14,
    layers: 4,
    color: 0xd4eaf6,
    swayAmp: 0.035,
    withShadow: false,
    seed: seed * 43 + 7,
  });
  rimVine.position.set(0, 0.60, 0.32);
  root.add(rimVine);

  // 精雕弧形冰蓝风铃草花茎与 LatheGeometry 铃铛花冠（特写花箱避让 y=0.95..1.08 的交互绽放霜花）
  const bellProfile = [
    new THREE.Vector2(0.004, 0.072),
    new THREE.Vector2(0.020, 0.060),
    new THREE.Vector2(0.034, 0.030),
    new THREE.Vector2(0.048, 0.008),
    new THREE.Vector2(0.055, 0.0),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 8));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.011, 6, 6));
  const stems = [];

  const xs = isHero ? [-0.72, -0.44, 0.42, 0.68] : [-0.66, -0.32, 0.02, 0.34, 0.66];
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i];
    const dir = i % 2 === 0 ? 1 : -1;
    const sh = isHero ? 0.28 : 0.36 + (i % 3) * 0.06;
    const sg = new THREE.Group();
    sg.position.set(sx, 0.58, (i % 2 === 0 ? 0.08 : -0.06));

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.04, sh * 0.64, 0.02),
      new THREE.Vector3(dir * 0.11, sh, 0.06),
      new THREE.Vector3(dir * 0.15, sh - 0.05, 0.08),
    ]);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 8, 0.007, 5, false)), mats.frostStem);
    const bell = new THREE.Mesh(bellGeo, mats.frostBell);
    bell.position.set(dir * 0.15, sh - 0.115, 0.08);
    bell.rotation.z = -dir * 0.18;
    const st = new THREE.Mesh(stamenGeo, mats.stamenGold);
    st.position.set(dir * 0.15, sh - 0.115, 0.08);
    sg.add(stem, bell, st);
    root.add(sg);
    stems.push({ g: sg, phase: seed * 1.4 + i * 1.2 });
  }

  return {
    group: root,
    update(elapsed, env) {
      pineCluster.update(elapsed, env);
      frostCluster.update(elapsed, env);
      rimVine.update(elapsed, env);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const amp = 0.035 + wind * 0.08;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        s.g.rotation.z = Math.sin(elapsed * 2.0 + s.phase) * amp;
        s.g.rotation.x = Math.cos(elapsed * 1.5 + s.phase) * amp * 0.5;
      }
    },
  };
}

/* ============================================================================
 * 细部器物增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const restorers = [];
  const detachedNodes = [];
  const softFlames = [];
  const updaters = [];

  // 共享圣阿斯拉雪瓷 / 皇家蓝 / 香槟金 / 冬青冷绿材质库
  const stoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('porcelain') : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fe,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })),
    porcelainSculpt: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.80,
      clearcoatRoughness: 0.14,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0ebf7,
      ...(stoneTex ? { map: stoneTex } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c68,
      roughness: 0.84,
      metalness: 0.06,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.06,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x265e4d,
      roughness: 0.76,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5ff,
      emissive: new THREE.Color(0x1d62d8),
      emissiveIntensity: 0.30,
      roughness: 0.20,
      clearcoat: 0.88,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    stamenGold: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
  };

  // ==========================================================================
  // 1. 1080p 低模扫描可逆隐藏 + 原位高精替换（窗台花箱低模球 + 吊灯硬圆锥烛焰）
  // ==========================================================================
  const softFlameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.028),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.012, 0.128),
    new THREE.Vector2(0.002, 0.155),
  ], 10));
  const softFlameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.008),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.012, 0.078),
    new THREE.Vector2(0.002, 0.105),
  ], 8));
  const softFlameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc864,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const softFlameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
  }));
  const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd782,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 隐藏 8 座花箱中低模 IcosahedronGeometry(0.18) 冬青球与 ConeGeometry(0.075, 0.14) 粗糙花锥
      //     严格放行特写花箱(x=-3.6)中 radius=0.065, height=0.21 的交互绽放霜花花瓣！
      if (gType === 'IcosahedronGeometry' && Math.abs((p.radius || 0) - 0.18) < 0.03 && tmpW.z > 2.0) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.075) < 0.008 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.z > 2.0 &&
        tmpW.y < 1.5
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }

      // 1b. 隐藏 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（ConeGeometry 0.045 × 0.14 @ world y ≈ 6.48），
      //     并在其父节点原位换装水滴柔焰 + 暖金光晕（随吊灯同步缓摆，dispose 完整卸除还原）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.045) < 0.006 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.y > 5.8 &&
        tmpW.y < 7.2 &&
        obj.parent
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });

        const flameRig = new THREE.Group();
        flameRig.position.set(obj.position.x, obj.position.y - 0.07, obj.position.z);
        const outer = new THREE.Mesh(softFlameOuterGeo, softFlameOuterMat);
        const inner = new THREE.Mesh(softFlameInnerGeo, softFlameInnerMat);
        const halo = new THREE.Sprite(softFlameHaloMat);
        halo.position.y = 0.085;
        halo.scale.set(0.46, 0.46, 1);
        flameRig.add(outer, inner, halo);
        obj.parent.add(flameRig);
        detachedNodes.push(flameRig);
        softFlames.push({ rig: flameRig, phase: tmpW.x * 0.7 + obj.position.z * 2.1 });
      }
    });
  }

  // 在 8 座窗台花箱原位换装高精度冬日松针与冰蓝风铃草丛（零粉红！）
  const planterCoords = [
    { x: -19.5, z: 3.05, isHero: false, seed: 1 },
    { x: -13.0, z: 3.05, isHero: false, seed: 2 },
    { x: -6.5,  z: 3.05, isHero: false, seed: 3 },
    { x: -3.6,  z: 2.58, isHero: true,  seed: 4 },
    { x: 6.5,   z: 3.05, isHero: false, seed: 5 },
    { x: 13.0,  z: 3.05, isHero: false, seed: 6 },
    { x: 19.5,  z: 3.05, isHero: false, seed: 7 },
    { x: 24.5,  z: 3.05, isHero: false, seed: 8 },
  ];
  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const flora = buildPlanterWinterFlora(THREE, tracker, H, mats, pc);
    flora.group.position.set(pc.x, 0, pc.z);
    group.add(flora.group);
    updaters.push((dt, elapsed, env) => flora.update(elapsed, env));
  }

  // ==========================================================================
  // 2. R5 英雄器物①：4 座雪瓷哥特壁龛学术雕塑组（核心交互位 x = -2.28 紧邻水系教室！）
  // ==========================================================================
  const bustSpecs = [
    { x: -2.28, z: -3.38, title: '贤者星穹塑像', sub: 'FOUNDING STAR SAGE', accent: 0x7dd3fc, seed: 11 },
    { x: 2.28,  z: -3.38, title: '霜晶先贤塑像', sub: 'FIRST FROST MAGUS',  accent: 0x93c5fd, seed: 23 },
    { x: -21.1, z: -3.38, title: '水律学宗塑像', sub: 'MASTER OF TIDES',    accent: 0x60a5fa, seed: 37 },
    { x: 21.1,  z: -3.38, title: '典籍院长塑像', sub: 'KEEPER OF ARCHIVES', accent: 0xc4b5fd, seed: 53 },
  ];
  const bustHandles = bustSpecs.map((bs) => {
    const bh = buildAcademicBustNiche(THREE, tracker, H, worldTex, mats, {
      title: bs.title,
      sub: bs.sub,
      accentColor: bs.accent,
      seed: bs.seed,
    });
    bh.group.position.set(bs.x, 0, bs.z);
    group.add(bh.group);
    updaters.push((dt, elapsed, env) => bh.update(dt, elapsed, env));
    return bh;
  });
  const heroSageBust = bustHandles[0];

  // ==========================================================================
  // 3. R5 英雄器物②：窗下雕花雪瓷石凳（x=0, z=2.92）与水/冰双修手记书堆 + 北侧长凳学具
  // ==========================================================================
  const heroStudyBench = buildHeroStudyBenchAssembly(THREE, tracker, H, worldTex, mats);
  heroStudyBench.group.position.set(0.0, 0, 2.92);
  heroStudyBench.group.rotation.y = Math.PI; // 面向走廊中央步行道
  group.add(heroStudyBench.group);
  updaters.push((dt, elapsed, env) => heroStudyBench.update(dt, elapsed, env));

  // 北侧两张靠落地窗的既有木长凳（x=-4.8, +5.2）增设高精课本堆与讲义羊皮纸卷
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.82 }));
  [
    { x: -5.28, z: -2.70, rotY: 0.32, seed: 41 },
    { x: 4.72,  z: -2.70, rotY: -0.28, seed: 67 },
  ].forEach((nb) => {
    const bs = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: true,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.62,
      seed: nb.seed,
      withShadow: true,
    });
    bs.position.set(nb.x, 0.495, nb.z);
    bs.rotation.y = nb.rotY;
    group.add(bs);
    updaters.push((dt, elapsed) => bs.update(elapsed));

    // 紧邻书堆的系金丝羊皮纸讲义卷轴
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 10)), scrollMat);
    scroll.rotation.set(0.08, nb.rotY + 0.5, Math.PI * 0.5);
    scroll.position.set(nb.x + 0.28, 0.522, nb.z + 0.06);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.005, 6, 12)), mats.royalBlue);
    band.position.copy(scroll.position);
    band.rotation.y = nb.rotY + 0.5;
    group.add(scroll, band);
  });

  // ==========================================================================
  // 4. R5 英雄器物③：4 幅巴洛克描金框壁挂油画与「历届荣誉榜」（withPointLight: false）
  // ==========================================================================
  const honorRollTex = createHonorRollTex(THREE, tracker);
  const winterPaintingTex = createAcademyWinterPaintingTex(THREE, tracker);

  const wallFrameSpecs = [
    { x: -14.8, y: 3.15, z: -3.66, w: 1.66, h: 1.26, subject: 'alpine', customTex: winterPaintingTex, seed: 5 },
    { x: 10.75, y: 2.88, z: -3.66, w: 1.48, h: 1.84, subject: 'starry', customTex: honorRollTex,      seed: 12 },
    { x: 14.8,  y: 3.15, z: -3.66, w: 1.66, h: 1.26, subject: 'starry', customTex: null,              seed: 17 },
    { x: -24.8, y: 3.15, z: -3.66, w: 1.54, h: 1.20, subject: 'alpine', customTex: null,              seed: 23 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const frame = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.11,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xe5c16b,
      withLightBar: true,
      withPointLight: false, // 严格零新增 PointLight
    });
    frame.position.set(wf.x, wf.y, wf.z);

    if (wf.customTex) {
      const innerW = Math.max(0.2, wf.w - 0.30);
      const innerH = Math.max(0.2, wf.h - 0.30);
      const customMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: wf.customTex,
        emissiveMap: wf.customTex,
        emissive: new THREE.Color(0x93c5fd),
        emissiveIntensity: 0.10,
        roughness: 0.44,
        metalness: 0.05,
      }));
      const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(innerW, innerH)), customMat);
      face.position.z = 0.036;
      frame.add(face);
      updaters.push((dt, elapsed, env) => {
        const nb = ((env && env.nightFactor) || 0) * 0.24 + ((env && env.duskFactor) || 0) * 0.16;
        customMat.emissiveIntensity = 0.08 + nb;
      });
    }

    group.add(frame);
    updaters.push((dt, elapsed, env) => frame.update(elapsed, env));
  }

  // ==========================================================================
  // 5. R5 英雄器物④：6 盏对称银蓝魔导水晶立柱灯（withLight: false，自动呼吸）
  // ==========================================================================
  const lanternCoords = [
    { x: -20.2, z: -3.02, h: 2.75 },
    { x: 20.2,  z: -3.02, h: 2.75 },
    { x: -5.65, z: -3.02, h: 2.68 },
    { x: 5.65,  z: -3.02, h: 2.68 },
    { x: -1.65, z: 2.96,  h: 2.52 },
    { x: 1.65,  z: 2.96,  h: 2.52 },
  ];
  for (let i = 0; i < lanternCoords.length; i++) {
    const lc = lanternCoords[i];
    const lp = buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: lc.h,
      idx: i,
    });
    lp.group.position.set(lc.x, 0, lc.z);
    group.add(lp.group);
    updaters.push((dt, elapsed, env) => lp.update(elapsed, env));
  }

  // ==========================================================================
  // 6. R6 次级微细节与生活烟火气：窗台冰蓝花钵 + 壁挂褶皱院旗 + 散落草稿纸与冬日雪瓣
  // ==========================================================================

  // 6a. 两扇真透景落地拱窗台（y=1.32）上的 4 座耐寒霜花银藤高脚石钵（严守冬雪冷色调）
  const sillPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.09, 0.05),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.15, 0.26),
  ], 12));
  const sillPotXs = [-4.64, -3.26, 3.26, 4.64];
  for (let i = 0; i < sillPotXs.length; i++) {
    const px = sillPotXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 1.32, -3.72);

    const pot = new THREE.Mesh(sillPotGeo, mats.porcelainMarble);
    const potRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.010, 6, 16)), mats.royalBlue);
    potRing.rotation.x = Math.PI * 0.5;
    potRing.position.y = 0.20;
    pg.add(pot, potRing);

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.42,
      height: 0.34,
      depth: 0.36,
      layers: 5,
      color: 0xe6f4ff,
      swayAmp: 0.036,
      withShadow: false,
      seed: 601 + i * 17,
    });
    bloom.position.set(0, 0.22, 0);
    const ivyTrail = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.34,
      height: 0.52,
      depth: 0.14,
      layers: 3,
      color: 0xd5ecf8,
      swayAmp: 0.044,
      withShadow: false,
      seed: 641 + i * 19,
    });
    ivyTrail.position.set(0, 0.22, 0.14);
    pg.add(bloom, ivyTrail);
    group.add(pg);
    updaters.push((dt, elapsed, env) => {
      bloom.update(elapsed, env);
      ivyTrail.update(elapsed, env);
    });
  }

  // 6b. 4 面回廊壁挂褶皱皇家蓝金院旗（H.createDrapedFabricBanner，避开既有 z=-1.45 8 面吊旗）
  const wallBannerSpecs = [
    { x: -2.28, y: 5.55, z: -3.58, w: 0.86, h: 2.15, emblem: 'crystal', phase: 0.6 },
    { x: 2.28,  y: 5.55, z: -3.58, w: 0.86, h: 2.15, emblem: 'crystal', phase: 2.2 },
    { x: -24.8, y: 5.45, z: -3.54, w: 1.02, h: 2.45, emblem: 'crest',   phase: 3.4 },
    { x: 24.8,  y: 5.45, z: -3.54, w: 1.02, h: 2.45, emblem: 'crest',   phase: 4.8 },
  ];
  for (let i = 0; i < wallBannerSpecs.length; i++) {
    const wb = wallBannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: wb.w,
      height: wb.h,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: wb.emblem,
      pleats: 3,
      foldDepth: 0.068,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(wb.x, wb.y, wb.z);
    group.add(ban);
    updaters.push((dt, elapsed, env) => {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.22;
      ban.sway(elapsed + wb.phase, 0.34 + wind * 0.92);
    });
  }

  // 6c. 地面自然散落：墙根遗失魔导草稿纸页 + 飘入廊内的冬日冰白雪瓣（H.createGroundScatterCluster）
  const paperSpecs = [
    { x: 0.15,  z: 2.18,  w: 1.85, d: 0.95, count: 7, color: 0x1658eb, seed: 811 },
    { x: -4.65, z: -2.18, w: 1.75, d: 0.88, count: 6, color: 0x1e40af, seed: 821 },
    { x: 5.15,  z: -2.18, w: 1.75, d: 0.88, count: 6, color: 0x1658eb, seed: 827 },
    { x: -11.6, z: -2.62, w: 2.15, d: 0.92, count: 8, color: 0x9b1c2c, seed: 839 },
  ];
  for (let i = 0; i < paperSpecs.length; i++) {
    const ps = paperSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.92,
      color: ps.color,
      y: 0.013,
      seed: ps.seed,
    });
    sc.position.set(ps.x, 0, ps.z);
    group.add(sc);
    updaters.push((dt, elapsed, env) => sc.update(elapsed, env));
  }

  const frostPetalSpecs = [
    { x: -22.0, z: 0.35,  r: 2.35, count: 16, seed: 907 },
    { x: -3.95, z: -2.42, r: 1.45, count: 12, seed: 919 },
    { x: 3.95,  z: -2.42, r: 1.45, count: 12, seed: 929 },
  ];
  for (let i = 0; i < frostPetalSpecs.length; i++) {
    const fp = frostPetalSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: fp.count,
      radius: fp.r,
      scale: 0.95,
      color: 0xdff2ff, // 纯冬日冰白雪瓣色调
      y: 0.012,
      seed: fp.seed,
    });
    sc.position.set(fp.x, 0, fp.z);
    group.add(sc);
    updaters.push((dt, elapsed, env) => sc.update(elapsed, env));
  }

  // ==========================================================================
  // 7. R7 沿哥特高窗斜切入廊的体积窗光金青浮尘（H.createSunbeamDustMotes）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.56 : 1.0;
  const sunMoteXs = [-13.0, -6.5, 0.0, 6.5, 13.0];
  for (let i = 0; i < sunMoteXs.length; i++) {
    const mx = sunMoteXs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((mx === 0 ? 52 : 36) * moteDensity),
      width: 3.4,
      height: 5.8,
      depth: 3.4,
      colors: [0xfff5d4, 0xffe59e, 0xbae6fd, 0x7dd3fc],
      size: 21,
      opacity: 0.64,
      speed: 0.28,
      seed: 1103 + i * 37,
    });
    motes.position.set(mx + 0.25, 3.25, 0.75);
    motes.rotation.set(-0.42, 0, 0.22);
    group.add(motes);
    updaters.push((dt, elapsed, env) => motes.update(dt, elapsed, env));
  }

  // 东落地窗前遥望钟塔交互专属冰晶微风闪烁光环（触发时点亮）
  const vistaSparkMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vistaSpark = new THREE.Sprite(vistaSparkMat);
  vistaSpark.position.set(3.95, 3.85, -3.55);
  vistaSpark.scale.set(3.2, 4.6, 1);
  group.add(vistaSpark);
  let vistaPulseTimer = 0;

  // ==========================================================================
  // 8. R8 3 处贴合原著第二卷圣阿斯拉课间回廊氛围的克制 [E] 微交互
  //    坐标严检：距全部 7 处传送门与 4 处基底交互 >= 2.28m，且全部位于 walkBounds 内！
  // ==========================================================================
  const dualNotesLines = [
    '翻开石凳上摊开的水/冰双修课堂手记：左侧仔细勾勒着六芒霜晶构型，右侧批注着安娜导师的提醒——「凝水为镜，先听魔力如溪流，再化零度寒晶。」',
    '书页间夹着一枚冰蓝丝带书签，旁注着细小笔迹：「上午听完安娜导师的水系课，午后去艾诺导师仅有八座的冰系静室，下课再去东端食堂抢焦糖布丁！」',
    '微风拂过白羽鹅毛笔与钴蓝墨水瓶，泛黄纸页浮起淡淡冰青微光——在圣阿斯拉的冬阳回廊里慢慢抄录魔导笔记，真是再惬意不过的日常了。',
  ];
  const sageBustLines = [
    '仰望雪瓷壁龛中的「贤者星穹塑像」，鎏金铭牌镌刻着圣阿斯拉创校铭言：「真理如冬雪般澄澈，魔力随静心而长流。」',
    '塑像脑后的星穹细环微微旋亮，铭文小字记述着学院七座圣晶塔与冰系八座小班的渊源——艾诺导师也是这支清冷学脉的传承者呢。',
    '指尖轻触冰凉如玉的大理石基座，回廊上空仿佛回荡着数百年前魔导先贤踏雪讲学的静谧余韵。',
  ];
  const belltowerVistaLines = [
    '驻足落地哥特尖拱窗前极目远眺：覆雪中庭喷泉静谧澄明，远处高耸的圣晶钟塔在冬阳下泛起皇家蓝与香槟金辉。',
    '穿廊寒风携来钟塔悠远的课前预备铃声——安娜·贝尔导师的水系魔导课快要开讲了，教室就在左手边几步之外。',
    '几片细雪拂过冰冷的石窗棂，映出钟塔尖顶微闪的结界星环：十二岁踏入圣阿斯拉后的每一个雪日，都比想象中温柔明亮许多。',
  ];

  let notesIdx = 0;
  let bustIdx = 0;
  let vistaIdx = 0;

  const interactables = [
    {
      id: 'cloister_dual_magic_notes',
      label: '翻阅石凳上的水/冰双修笔记',
      prompt: '按 [E] 翻阅石凳上遗落的水/冰双修笔记',
      x: 0.0,
      z: 1.95,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        sfx('crystal');
        heroStudyBench.triggerInspect();
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 0.0, y: 1.2, z: 2.8 });
        msg(dualNotesLines[notesIdx % dualNotesLines.length], 4600);
        notesIdx++;
      },
    },
    {
      id: 'cloister_sage_bust_plaque',
      label: '端详壁龛「贤者星穹塑像」铭文',
      prompt: '按 [E] 端详壁龛「贤者星穹塑像」铭文',
      x: -2.28,
      z: -1.65,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        heroSageBust.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -2.28, y: 2.0, z: -3.2 });
        msg(sageBustLines[bustIdx % sageBustLines.length], 4600);
        bustIdx++;
      },
    },
    {
      id: 'cloister_belltower_vista',
      label: '临窗遥望雪庭与圣晶钟塔',
      prompt: '按 [E] 临窗遥望圣阿斯拉雪庭与钟塔',
      x: 3.95,
      z: -1.75,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('bell');
        vistaPulseTimer = 3.4;
        pulse({ color: 0xbae6fd, intensity: 3.8, x: 3.95, y: 3.6, z: -3.6 });
        msg(belltowerVistaLines[vistaIdx % belltowerVistaLines.length], 4600);
        vistaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互铺设统一冰青地面呼吸印记（H.createFloorMarker）
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x7dd3fc,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧零 GC 联动 update(dt, elapsed, env) 与全量释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};

    // 1. 更新替换后的吊灯水滴柔焰轻颤
    const nightBoost = (e.nightFactor || 0) * 0.35 + (e.duskFactor || 0) * 0.22;
    softFlameHaloMat.opacity = Math.min(0.78, 0.36 + nightBoost * 0.42 + Math.sin(t * 7.2) * 0.05);
    for (let i = 0; i < softFlames.length; i++) {
      const sf = softFlames[i];
      const sy = 0.88 + 0.18 * Math.sin(t * 8.6 + sf.phase);
      const sx = 0.94 + 0.06 * Math.cos(t * 7.1 + sf.phase);
      sf.rig.scale.set(sx, sy, sx);
    }

    // 2. 更新窗台冰蓝风铃草材质夜光
    mats.frostBell.emissiveIntensity = 0.24 + nightBoost * 0.55 + Math.sin(t * 2.0) * 0.06;

    // 3. 更新临窗遥望钟塔交互微风闪烁光辉
    if (vistaPulseTimer > 0) {
      vistaPulseTimer = Math.max(0, vistaPulseTimer - safeDt);
      const envA = Math.sin(Math.min(1, vistaPulseTimer / 3.4) * Math.PI);
      vistaSparkMat.opacity = envA * 0.48 * (0.86 + 0.14 * Math.sin(t * 6.5));
      const vs = 1.0 + envA * 0.22;
      vistaSpark.scale.set(3.2 * vs, 4.6 * vs, 1);
    } else {
      vistaSparkMat.opacity = 0;
    }

    // 4. 更新全部器物、花箱植被、壁龛雕像、灯柱、院旗与体积光尘
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }

    // 5. 更新地面微交互印记
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t);
    }
  }

  function dispose() {
    for (let i = detachedNodes.length - 1; i >= 0; i--) {
      try {
        const node = detachedNodes[i];
        if (node && node.parent) node.parent.remove(node);
      } catch (_) {}
    }
    detachedNodes.length = 0;

    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;

    updaters.length = 0;
    softFlames.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
