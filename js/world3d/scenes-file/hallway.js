(function(global){
'use strict';
/**
 * hallway.js — 场景 #3：公爵府 · 祖先画廊长廊（全宅邸中央枢纽）
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D 实景模块
 *
 * 五阶段只增不减打磨：精制 · 再精细化 · 高质量化 · 创意化 · 检查
 * - 54 米宏伟雪瓷哥特拱廊、48 米绯红鎏金长毯、11 扇风格各异的独立雕花出口门扉
 * - 6 幅历代公爵鎏金油画肖像与逐幅射灯考据系统、4 尊镀银全身骑士铠甲、5 盏水晶枝形吊灯
 * - 5 扇哥特彩绘高窗与斜射丁达尔体积光、窗外双透视庭院景深盒
 * - 核心创意：「火夜记忆回响机关」实时在【日常雪瓷暖光】与【《转折点》政变火夜】间无缝切换
 */

const SCENE_META = {
  id: 'hallway',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.6, fov: 37, lookY: 2.4, minX: -17.5, maxX: 17.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '火夜记忆回响机关·日常雪瓷与政变火海双形态切换',
    '历代公爵肖像画廊逐幅射灯考据与5盏吊灯波浪金辉',
  ],
};

// 历代维斯特利亚公爵肖像考据档案（6 幅油画）
const PORTRAIT_LORE = [
  {
    title: '初代公爵 · 莱因哈特·维斯特利亚',
    years: '王国历 112–179',
    desc: '随建国君主平定北境寒潮的开国柱石，以冰晶圣枪定下维斯特利亚“雪瓷映心、守望北疆”的百年家训。',
  },
  {
    title: '二代公爵夫人 · 赛琳娜（星象与霜纹学者）',
    years: '王国历 164–231',
    desc: '亲手奠基公爵府三千册图书室，将冰系魔力凝霜化阵的冥想法记入密卷，画框角落仍留有淡蓝星霜徽印。',
  },
  {
    title: '三代公爵 · 奥古斯特（银枪元帅）',
    years: '王国历 219–285',
    desc: '长廊四尊镀银全身骑士铠甲的仿制原型，曾率公爵亲卫队于暴雪夜独守赫兰关隘三日不退。',
  },
  {
    title: '四代公爵 · 维克托（雪瓷画廊筑造者）',
    years: '王国历 274–342',
    desc: '历时九年扩建这座五十米哥特拱廊，亲自订制五扇彩绘琉璃高窗与绯红皇室长毯，令府邸如冰雪殿堂般通透。',
  },
  {
    title: '五代公爵 · 爱德华（静水外交家）',
    years: '王国历 329–398',
    desc: '以温和铁腕调停王都数次党争，晚年却在日记中隐晦写下“盛世之下暗火将燃”，似已预见未来的风波。',
  },
  {
    title: '当代公爵 · 亚瑟·维斯特利亚（父公爵）',
    years: '王国历 384–今',
    desc: '希尔维亚、贝蒂与爱丽丝的父亲。画中的他神色沉稳，银灰眉宇间藏着维斯特利亚血脉最深沉的冰系守望之力。',
  },
];

// 骑士铠甲微交互趣味台词
const KNIGHT_QUIPS = [
  '擦亮镀银护手：镜面般的胸甲映出希尔维亚小小的银发身影，连衣领上的雪绒缎带都清晰可见！',
  '轻拭骑士指节：银白流光掠过护甲缝隙，护手内侧竟刻着初代公爵留下的微小雪莲暗纹。',
  '拂去剑柄浮尘：双手重剑发出清越的金属共鸣，仿佛沉默守卫着整条祖先长廊的骑士誓言。',
];

// 家族冰蓝纹章纪念柱箴言
const CREST_MOTTOS = [
  '“纵使烈焰焚城，霜心不改其明。”——冰蓝纹章泛起澄澈涟漪，温柔回应着维斯特利亚血脉的共鸣。',
  '“于静默中积雪，于长夜里映月。”——石柱浮雕上的冰晶雪莲缓缓旋转，洒下细碎的寒星微光。',
  '“守护挚爱之人，便是贵族剑盾唯一的意义。”——丝丝沁凉魔力沿着大理石纹路在脚下铺开冰蓝法阵。',
];

// 11 个权威出口精确零重叠布局（间距 >= 3.6m）
const PORTAL_OVERRIDES = {
  nursery: { x: -22.6, z: 0.2, spawnX: -20.8, spawnZ: 0.6, radius: 1.65, color: 0xfde68a },
  ownroom: { x: -18.2, z: -2.1, spawnX: -18.2, spawnZ: -0.6, radius: 1.65, color: 0x7dd3fc },
  parlor: { x: -13.6, z: -2.1, spawnX: -13.6, spawnZ: -0.6, radius: 1.65, color: 0xfbbf24 },
  study: { x: -8.6, z: -2.1, spawnX: -8.6, spawnZ: -0.6, radius: 1.65, color: 0xa78bfa },
  balcony: { x: -3.6, z: -2.2, spawnX: -3.6, spawnZ: -0.6, radius: 1.65, color: 0x93c5fd },
  garden: { x: 1.4, z: -2.2, spawnX: 1.4, spawnZ: -0.6, radius: 1.65, color: 0x6ee7b7 },
  chapel: { x: 6.4, z: -2.2, spawnX: 6.4, spawnZ: -0.6, radius: 1.65, color: 0x60a5fa },
  dining: { x: 11.4, z: -2.1, spawnX: 11.4, spawnZ: -0.6, radius: 1.65, color: 0xf59e0b },
  training: { x: 16.0, z: -2.1, spawnX: 16.0, spawnZ: -0.6, radius: 1.65, color: 0xef4444 },
  kitchen: { x: 20.2, z: -1.9, spawnX: 19.6, spawnZ: -0.4, radius: 1.65, color: 0xfb923c },
  cellar: { x: 22.8, z: 1.1, spawnX: 21.0, spawnZ: 1.1, radius: 1.65, color: 0x818cf8 },
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_hallway';

  // 安全克隆共享贴图并设置独立平铺倍率（绝不污染全局共享贴图）
  function cloneRepeatTex(baseTex, rx, ry) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 生成高精致度烫金/银蓝门牌与画作铭牌 CanvasTexture
  function makePlaqueTex(title, {
    bg = '#241a14',
    border = '#e8c776',
    text = '#fef3c7',
    sub = '',
  } = {}) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 68;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 68);
    // 内外双层鎏金线框与四角菱花铆钉
    g.strokeStyle = border;
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 60);
    g.lineWidth = 1.5;
    g.strokeRect(10, 10, 236, 48);
    g.fillStyle = border;
    [[14, 14], [242, 14], [14, 54], [242, 54]].forEach(([rx, ry]) => {
      g.beginPath();
      g.arc(rx, ry, 3, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = text;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = sub ? 'bold 21px "Microsoft YaHei", Georgia, serif' : 'bold 24px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, sub ? 27 : 35);
    if (sub) {
      g.fillStyle = border;
      g.font = '12px Georgia, serif';
      g.fillText(sub, 128, 49);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 生成雪瓷冰莲家族纹章浮雕贴图
  function makeCrestTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    const rg = g.createRadialGradient(128, 128, 8, 128, 128, 118);
    rg.addColorStop(0, 'rgba(224,242,254,0.95)');
    rg.addColorStop(0.45, 'rgba(96,165,250,0.68)');
    rg.addColorStop(0.82, 'rgba(30,64,175,0.28)');
    rg.addColorStop(1, 'rgba(30,64,175,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.fill();
    // 鎏金盾徽外环
    g.strokeStyle = '#e8c776';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(128, 128, 84, 0, Math.PI * 2);
    g.stroke();
    // 八瓣冰晶雪莲纹章
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(128, 128);
      g.rotate((i * Math.PI) / 4);
      g.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#93c5fd';
      g.beginPath();
      g.moveTo(0, -14);
      g.quadraticCurveTo(16, -48, 0, -76);
      g.quadraticCurveTo(-16, -48, 0, -14);
      g.closePath();
      g.fill();
      g.strokeStyle = '#1e3a8a';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }
    g.fillStyle = '#fef3c7';
    g.beginPath();
    g.arc(128, 128, 14, 0, Math.PI * 2);
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享核心材质库（全由 tracker 托管）
  // =========================================================================
  const marbleMap = cloneRepeatTex(texLib.marble.map, 13.5, 2.5);
  const marbleNorm = cloneRepeatTex(texLib.marble.normalMap, 13.5, 2.5);
  const marbleRough = cloneRepeatTex(texLib.marble.roughnessMap, 13.5, 2.5);
  const carpetTex = cloneRepeatTex(worldTex.royalCarpet('#7f1d28', '#e8c776'), 16, 1);
  const damaskTex = cloneRepeatTex(worldTex.damaskWallpaper('#e6eef8', '#c3d5ec'), 18, 1.4);
  const stoneClerestoryTex = cloneRepeatTex(worldTex.stoneWall('porcelain'), 15, 2.2);
  const stoneEndTex = cloneRepeatTex(worldTex.stoneWall('porcelain'), 3.2, 3.6);
  const darkWoodTex = cloneRepeatTex(worldTex.woodPlanks('dark').map, 1.5, 2.2);
  const warmWoodTex = cloneRepeatTex(worldTex.woodPlanks('warm').map, 1.6, 2.0);
  const crestTex = makeCrestTex();

  const mats = {
    marbleFloor: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      map: marbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: marbleRough,
      roughness: 0.24,
      metalness: 0.08,
    })),
    carpet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: carpetTex,
      roughness: 0.88,
      metalness: 0.04,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf0f8,
      roughness: 0.48,
      metalness: 0.06,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e0ee,
      roughness: 0.52,
      metalness: 0.08,
    })),
    damaskWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f9ff,
      map: damaskTex,
      roughness: 0.72,
      metalness: 0.04,
    })),
    stoneWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6edf7,
      map: stoneClerestoryTex,
      roughness: 0.66,
      metalness: 0.05,
    })),
    stoneEndWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eaf5,
      map: stoneEndTex,
      roughness: 0.66,
      metalness: 0.05,
    })),
    vaultCeiling: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e3f0,
      roughness: 0.76,
      metalness: 0.04,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.26,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc59a47,
      roughness: 0.34,
      metalness: 0.82,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4c32,
      roughness: 0.44,
      metalness: 0.78,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb86a3a,
      roughness: 0.36,
      metalness: 0.8,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.42,
      metalness: 0.84,
    })),
    silverArmor: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      roughness: 0.18,
      metalness: 0.92,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      map: darkWoodTex,
      roughness: 0.62,
      metalness: 0.08,
    })),
    mahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b2520,
      map: warmWoodTex,
      roughness: 0.52,
      metalness: 0.1,
    })),
    creamWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf3e0,
      roughness: 0.46,
      metalness: 0.06,
    })),
    frostWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ec5ea,
      roughness: 0.38,
      metalness: 0.14,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      roughness: 0.88,
      metalness: 0.05,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d3f85,
      roughness: 0.82,
      metalness: 0.08,
    })),
    darkSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3346,
      roughness: 0.56,
      metalness: 0.14,
    })),
    bannerMat: tracker.mat(new THREE.MeshStandardMaterial({
      map: texLib.bannerFabric.map,
      normalMap: texLib.bannerFabric.normalMap,
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xa5e8ff,
      map: texLib.iceCrystal.map,
      normalMap: texLib.iceCrystal.normalMap,
      roughnessMap: texLib.iceCrystal.roughnessMap,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: texLib.iceCrystal.emissiveMap,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    })),
  };

  // =========================================================================
  // 阶段一 · 精制 (Craft)：54m 宏伟雪瓷哥特拱廊主体建筑结构
  // =========================================================================
  const archGroup = new THREE.Group();
  group.add(archGroup);

  // 1. 抛光雪瓷大理石地面 + 暗石镶边 + 48 米绯红鎏金长毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10.4)), mats.marbleFloor);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  archGroup.add(floor);

  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(48.0, 0.028, 2.38)), mats.carpet);
  carpet.position.set(0, 0.015, 0.05);
  carpet.receiveShadow = true;
  archGroup.add(carpet);

  // 地毯两侧鎏金压边条与两端流苏
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(48.1, 0.032, 0.07));
  [-1.18, 1.28].forEach((tz) => {
    const strip = new THREE.Mesh(trimStripGeo, mats.gold);
    strip.position.set(0, 0.018, tz);
    archGroup.add(strip);
  });
  const slateStripGeo = tracker.geo(new THREE.BoxGeometry(51.4, 0.014, 0.18));
  [-1.62, 1.72].forEach((sz) => {
    const inlay = new THREE.Mesh(slateStripGeo, mats.darkSlate);
    inlay.position.set(0, 0.008, sz);
    archGroup.add(inlay);
  });
  // 地毯金属压杆与东西端金色流苏穗
  const rodGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 2.46, 8));
  rodGeo.rotateX(Math.PI * 0.5);
  for (let rx = -22; rx <= 22; rx += 4.4) {
    const rod = new THREE.Mesh(rodGeo, mats.brass);
    rod.position.set(rx, 0.032, 0.05);
    archGroup.add(rod);
  }
  const tasselGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.018, 0.055));
  [-24.14, 24.14].forEach((ex) => {
    for (let i = 0; i < 15; i++) {
      const fr = new THREE.Mesh(tasselGeo, mats.gold);
      fr.position.set(ex, 0.012, -1.04 + i * 0.155);
      archGroup.add(fr);
    }
  });

  // 前景低矮大理石收边沿（仅 0.24m 高，绝不遮挡镜头视线）
  const frontCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.2, 0.24, 0.36)), mats.porcelainTrim);
  frontCurb.position.set(0, 0.12, 3.65);
  archGroup.add(frontCurb);

  // 2. 后墙三段式结构：雪瓷护墙板 + 淡蓝锦缎画廊段 + 哥特灰石高窗段
  const backWainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 1.65, 0.36)), mats.porcelain);
  backWainscot.position.set(0, 0.825, -3.55);
  backWainscot.receiveShadow = true;
  archGroup.add(backWainscot);

  const backDamask = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 2.95, 0.32)), mats.damaskWall);
  backDamask.position.set(0, 3.125, -3.57);
  backDamask.receiveShadow = true;
  archGroup.add(backDamask);

  const backClerestory = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 5.1, 0.34)), mats.stoneWall);
  backClerestory.position.set(0, 7.15, -3.56);
  archGroup.add(backClerestory);

  // 踢脚线、护墙板压条、中层画廊挑檐与鎏金顶角线
  const baseboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.32, 0.44)), mats.porcelainTrim);
  baseboard.position.set(0, 0.16, -3.5);
  const chairRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.16, 0.46)), mats.porcelainTrim);
  chairRail.position.set(0, 1.68, -3.48);
  const chairGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.045, 0.48)), mats.gold);
  chairGold.position.set(0, 1.77, -3.47);
  const midCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.24, 0.54)), mats.porcelainTrim);
  midCornice.position.set(0, 4.58, -3.44);
  const midGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.06, 0.58)), mats.gold);
  midGold.position.set(0, 4.72, -3.42);
  const topCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.34, 0.62)), mats.porcelainTrim);
  topCornice.position.set(0, 9.15, -3.4);
  archGroup.add(baseboard, chairRail, chairGold, midCornice, midGold, topCornice);

  // 3. 东西两端宏伟封闭墙体（绝无穿帮）
  const endWallGeo = tracker.geo(new THREE.BoxGeometry(0.5, 9.8, 8.2));
  const westWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  westWall.position.set(-25.8, 4.9, 0.35);
  const eastWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  eastWall.position.set(25.8, 4.9, 0.35);
  archGroup.add(westWall, eastWall);

  // 东西端墙金色拱形线条与护墙腰线
  [-25.5, 25.5].forEach((wx) => {
    const endDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.65, 7.6)), mats.porcelain);
    endDado.position.set(wx, 0.825, 0.35);
    const endRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.12, 7.6)), mats.gold);
    endRail.position.set(wx, 1.7, 0.35);
    const endArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.45, 0.18, 10, 26, Math.PI)), mats.porcelainTrim);
    endArch.rotation.y = Math.PI * 0.5;
    endArch.position.set(wx, 5.8, 0.2);
    archGroup.add(endDado, endRail, endArch);
  });

  // 4. 高挑哥特交叉肋拱天花板（每 ~5 米一组石拱肋 + 镀金拱心石，高达 9.6m）
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 8.8)), mats.vaultCeiling);
  ceilingSlab.rotation.x = Math.PI * 0.5;
  ceilingSlab.position.set(0, 9.6, 0.3);
  archGroup.add(ceilingSlab);

  // 纵向主脊梁
  const spineBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.28, 0.38)), mats.porcelainTrim);
  spineBeam.position.set(0, 9.35, 0.1);
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.06, 0.16)), mats.gold);
  spineGold.position.set(0, 9.19, 0.1);
  archGroup.add(spineBeam, spineGold);

  // 11 组雪瓷壁柱、哥特横拱肋、对角交叉肋、托架壁灯与镀金拱心石
  const pilasterXs = [-24.2, -19.8, -15.9, -11.1, -6.1, -1.1, 3.9, 8.9, 13.7, 18.1, 22.8];
  const portraitPierSet = new Set([-15.9, -11.1, -6.1, -1.1, 8.9, 13.7]);
  const pilShaftGeo = tracker.geo(new THREE.BoxGeometry(0.42, 4.5, 0.24));
  const pilThinTrimGeo = tracker.geo(new THREE.BoxGeometry(0.14, 4.4, 0.2));
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.48, 0.34));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.42, 0.56));
  const pilCapGeo = tracker.geo(new THREE.BoxGeometry(0.7, 0.36, 0.64));
  const pilUpperGeo = tracker.geo(new THREE.BoxGeometry(0.4, 3.6, 0.42));
  const ribArchGeo = tracker.geo(new THREE.TorusGeometry(3.75, 0.19, 10, 28, Math.PI));
  const keystoneGeo = tracker.geo(new THREE.OctahedronGeometry(0.28, 0));
  const sconceGlowMats = [];

  pilasterXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    if (portraitPierSet.has(px)) {
      // 肖像与纹章所在墙段采用双侧细壁柱夹框，确保画框与纹章完整凸出绝不穿模
      [-0.92, 0.92].forEach((ox) => {
        const trimCol = new THREE.Mesh(pilThinTrimGeo, mats.porcelainTrim);
        trimCol.position.set(px + ox, 2.35, -3.36);
        pg.add(trimCol);
      });
    } else {
      const base = new THREE.Mesh(pilBaseGeo, mats.porcelainTrim);
      base.position.set(px, 0.24, -3.32);
      const shaft = new THREE.Mesh(pilShaftGeo, mats.porcelain);
      shaft.position.set(px, 2.35, -3.36);
      pg.add(base, shaft);

      // 柱身中段装设鎏金双臂琉璃壁灯（提供温暖中层光韵）
      const sBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.36, 0.08)), mats.gold);
      sBack.position.set(px, 3.25, -3.22);
      const sArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.04, 0.14)), mats.brass);
      sArm.position.set(px, 3.22, -3.14);
      const sBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffebb0 }));
      [-0.18, 0.18].forEach((sx) => {
        const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.035, 0.16, 6)), sBulbMat);
        cup.position.set(px + sx, 3.34, -3.08);
        pg.add(cup);
      });
      const sgMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffd782,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sg = new THREE.Sprite(sgMat);
      sg.position.set(px, 3.36, -2.98);
      sg.scale.set(1.55, 1.55, 1);
      sconceGlowMats.push(sgMat);
      pg.add(sBack, sArm, sg);
    }

    // 中檐托架、高窗层主柱、柱头与宏伟哥特交叉拱肋
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.porcelainTrim);
    corbel.position.set(px, 4.78, -3.26);
    const cap = new THREE.Mesh(pilCapGeo, mats.porcelainTrim);
    cap.position.set(px, 5.65, -3.22);
    const capGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.08, 0.68)), mats.gold);
    capGold.position.set(px, 5.84, -3.2);
    const upper = new THREE.Mesh(pilUpperGeo, mats.porcelain);
    upper.position.set(px, 7.6, -3.28);

    // 哥特横向穹顶石拱肋（跨度覆盖走廊上方）
    const rib = new THREE.Mesh(ribArchGeo, mats.porcelainTrim);
    rib.rotation.y = Math.PI * 0.5;
    rib.position.set(px, 5.75, 0.15);
    // 拱顶中央镀金拱心石
    const boss = new THREE.Mesh(keystoneGeo, mats.gold);
    boss.position.set(px, 9.32, 0.15);
    boss.scale.set(1.15, 0.72, 1.15);

    pg.add(corbel, cap, capGold, upper, rib, boss);

    // 每两柱之间添加交叉对角肋拱线，增强中世纪哥特穹顶建筑韵律
    if (idx < pilasterXs.length - 1) {
      const nx = pilasterXs[idx + 1];
      const midX = (px + nx) * 0.5;
      const span = Math.hypot(nx - px, 6.4);
      const diagGeo = tracker.geo(new THREE.BoxGeometry(span * 0.94, 0.12, 0.14));
      const d1 = new THREE.Mesh(diagGeo, mats.porcelainTrim);
      d1.position.set(midX, 9.42, 0.15);
      d1.rotation.y = Math.atan2(6.4, nx - px);
      const d2 = new THREE.Mesh(diagGeo, mats.porcelainTrim);
      d2.position.set(midX, 9.42, 0.15);
      d2.rotation.y = -Math.atan2(6.4, nx - px);
      pg.add(d1, d2);
    }
    archGroup.add(pg);
  });

  // =========================================================================
  // 定制 GLSL 窗外双形态透视景深盒（正常清晨/黄昏/星夜庭院 vs 政变火海！）
  // =========================================================================
  const vistaMats = [];
  function createExteriorVistaMat(isGarden = false) {
    const m = tracker.mat(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSkyTop: { value: new THREE.Color(0x60a5fa) },
        uSkyBot: { value: new THREE.Color(0xfef3c7) },
        uFireMix: { value: 0 },
        uLightning: { value: 0 },
        uIsGarden: { value: isGarden ? 1.0 : 0.0 },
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
        uniform vec3 uSkyTop;
        uniform vec3 uSkyBot;
        uniform float uFireMix;
        uniform float uLightning;
        uniform float uIsGarden;
        varying vec2 vUv;
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        void main() {
          vec3 calm = mix(uSkyBot, uSkyTop, smoothstep(0.08, 0.92, vUv.y));
          // 远景树冠与花园凉亭剪影
          float canopy = 0.24 + 0.09 * sin(vUv.x * 16.0) + 0.05 * cos(vUv.x * 31.0);
          if (uIsGarden > 0.5 && vUv.y < canopy) {
            calm = mix(vec3(0.08, 0.24, 0.16), calm * 0.45, smoothstep(0.0, canopy, vUv.y));
          } else if (uIsGarden < 0.5 && vUv.y < 0.18) {
            calm *= 0.35;
          }
          // 火夜政变烈焰着色层
          float n1 = noise(vec2(vUv.x * 6.0, vUv.y * 4.5 - uTime * 1.45));
          float n2 = noise(vec2(vUv.x * 12.0 + 3.1, vUv.y * 8.0 - uTime * 2.6));
          float flame = n1 * 0.65 + n2 * 0.35;
          float heightFade = smoothstep(1.05, 0.05, vUv.y);
          vec3 fireSky = mix(vec3(0.16, 0.03, 0.05), vec3(0.95, 0.22, 0.05), clamp(flame * heightFade * 1.65, 0.0, 1.0));
          fireSky += vec3(1.0, 0.68, 0.18) * smoothstep(0.58, 0.92, flame * heightFade);
          vec3 col = mix(calm, fireSky, uFireMix);
          col += vec3(0.82, 0.9, 1.0) * uLightning * 0.85;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));
    vistaMats.push(m);
    return m;
  }

  // =========================================================================
  // 11 扇独立雕花出口门扉 / 拱门 / 法式玻璃门 / 下行酒窖石阶与鎏金牌匾
  // =========================================================================
  const doorGlowMats = [];
  const cellarFlameCones = [];

  function addDoorPlaque(parent, title, opts = {}, y = 3.45, z = 0.22) {
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.38, 0.07)), mats.gold);
    frame.position.set(0, y, z);
    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: makePlaqueTex(title, opts),
      emissive: new THREE.Color(opts.emissive || 0x4b3818),
      emissiveIntensity: 0.35,
      roughness: 0.38,
      metalness: 0.25,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.32, 0.32)), faceMat);
    face.position.set(0, y, z + 0.038);
    parent.add(frame, face);
  }

  // 通用双开门建造器（含门框、双扇雕花门板、门楣挑檐、黄铜拉手与发光门缝）
  function buildCarvedDoor({
    x, z, rotY = 0, width = 2.15, height = 3.15,
    panelMat, frameMat = mats.porcelainTrim, accentMat = mats.gold,
    plaque, plaqueOpts, arched = false, glowColor = 0xffdd94,
    specialDecor = null,
  }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 侧门柱与顶部过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, height + 0.18, 0.34));
    const jL = new THREE.Mesh(jambGeo, frameMat);
    jL.position.set(-width * 0.5 - 0.11, (height + 0.18) * 0.5, 0.05);
    const jR = jL.clone();
    jR.position.x = width * 0.5 + 0.11;
    dg.add(jL, jR);

    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.62, 0.24, 0.42)), frameMat);
    lintel.position.set(0, height + 0.12, 0.08);
    const crownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.72, 0.06, 0.46)), accentMat);
    crownGold.position.set(0, height + 0.26, 0.1);
    dg.add(lintel, crownGold);

    // 门扇主体（左右双开板 + 浮雕嵌框 + 金属门环拉手）
    const leafW = width * 0.48;
    [-1, 1].forEach((side) => {
      const lx = side * (width * 0.25);
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW, height, 0.12)), panelMat);
      leaf.position.set(lx, height * 0.5, 0);
      dg.add(leaf);
      // 上下双层立体雕花嵌框
      [height * 0.72, height * 0.28].forEach((py, pi) => {
        const inset = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(leafW * 0.68, height * (pi === 0 ? 0.32 : 0.26), 0.04)),
          accentMat
        );
        inset.position.set(lx, py, 0.065);
        const inner = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(leafW * 0.56, height * (pi === 0 ? 0.24 : 0.18), 0.045)),
          panelMat
        );
        inner.position.set(lx, py, 0.072);
        dg.add(inset, inner);
      });
      // 黄铜/银质门把手
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 10)), accentMat);
      knob.position.set(side * 0.14, 1.32, 0.11);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 8, 16)), accentMat);
      ring.position.set(side * 0.14, 1.24, 0.12);
      dg.add(knob, ring);
    });

    // 中缝暖光渗出与底部石门槛
    const slitMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.45,
    }));
    doorGlowMats.push({ mat: slitMat, baseOp: 0.45 });
    const slit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.045, height - 0.1)), slitMat);
    slit.position.set(0, height * 0.5, 0.068);
    const threshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.45, 0.07, 0.44)), mats.porcelainTrim);
    threshold.position.set(0, 0.035, 0.12);
    dg.add(slit, threshold);

    // 可选半圆或尖顶拱冠
    if (arched) {
      const archRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(width * 0.52, 0.14, 10, 24, Math.PI)),
        frameMat
      );
      archRing.position.set(0, height + 0.02, 0.08);
      const tympMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.9,
        roughness: 0.22,
      }));
      doorGlowMats.push({ mat: tympMat, baseEmissive: 0.9 });
      const tymp = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(width * 0.46, 20, 0, Math.PI)), tympMat);
      tymp.position.set(0, height + 0.04, 0.02);
      dg.add(archRing, tymp);
    }

    if (typeof specialDecor === 'function') specialDecor(dg);
    addDoorPlaque(dg, plaque, plaqueOpts, arched ? height + width * 0.52 + 0.36 : height + 0.56, 0.18);
    group.add(dg);
    return dg;
  }

  // (1) nursery：西端奶油白金雕花门（嵌入西端墙，朝向 +X）
  buildCarvedDoor({
    x: -25.42, z: 0.2, rotY: Math.PI * 0.5, width: 2.35, height: 3.15,
    panelMat: mats.creamWood, frameMat: mats.porcelain, accentMat: mats.gold,
    plaque: '育婴室', plaqueOpts: { bg: '#453220', border: '#fde68a', text: '#fffbeb', sub: 'Nursery' },
    arched: true, glowColor: 0xfde68a,
    specialDecor(dg) {
      const bow = new THREE.Mesh(tracker.geo(new THREE.TorusKnotGeometry(0.18, 0.045, 32, 6, 2, 3)), mats.gold);
      bow.position.set(0, 3.65, 0.16);
      dg.add(bow);
    },
  });

  // (2) ownroom：后墙西1 冰蓝霜纹门
  buildCarvedDoor({
    x: -18.2, z: -3.32, width: 2.05, height: 3.1,
    panelMat: mats.frostWood, frameMat: mats.porcelain, accentMat: mats.silverArmor,
    plaque: '希尔维亚的房间', plaqueOpts: { bg: '#0f2744', border: '#7dd3fc', text: '#e0f2fe', sub: "Sylvia's Room" },
    glowColor: 0x7dd3fc,
    specialDecor(dg) {
      const wreath = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.04, 8, 18)), mats.iceCrystal);
      wreath.position.set(0, 2.22, 0.12);
      const star = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.iceCrystal);
      star.position.set(0, 2.22, 0.15);
      dg.add(wreath, star);
    },
  });

  // (3) parlor：后墙西2 暖阳雕花拱门
  buildCarvedDoor({
    x: -13.6, z: -3.32, width: 2.15, height: 3.05,
    panelMat: mats.creamWood, frameMat: mats.porcelainTrim, accentMat: mats.gold,
    plaque: '阳光起居室', plaqueOpts: { bg: '#3f2814', border: '#fbbf24', text: '#fef3c7', sub: 'Sunlit Parlor' },
    arched: true, glowColor: 0xfbbf24,
  });

  // (4) study：后墙 深胡桃木图书室双开门
  buildCarvedDoor({
    x: -8.6, z: -3.32, width: 2.25, height: 3.25,
    panelMat: mats.walnut, frameMat: mats.porcelainTrim, accentMat: mats.brass,
    plaque: '公爵府图书室', plaqueOpts: { bg: '#211738', border: '#c4b5fd', text: '#ede9fe', sub: 'Grand Study' },
    glowColor: 0xc4b5fd,
    specialDecor(dg) {
      const tome = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.28, 0.12)), mats.gold);
      tome.position.set(0, 3.5, 0.18);
      dg.add(tome);
    },
  });

  // (5) balcony：中左 高挑星夜观景法式玻璃拱门（带窗外星夜/火夜实时景深盒！）
  {
    const bg = new THREE.Group();
    bg.position.set(-3.6, 0, -3.32);
    const vistaMat = createExteriorVistaMat(false);
    const vistaPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.95)), vistaMat);
    vistaPlane.position.set(0, 2.02, -0.06);
    bg.add(vistaPlane);

    // 法式石门框与半圆拱顶
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, 3.3, 0.36));
    const jL = new THREE.Mesh(jambGeo, mats.porcelainTrim);
    jL.position.set(-1.18, 1.65, 0.08);
    const jR = jL.clone();
    jR.position.x = 1.18;
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.16, 10, 24, Math.PI)), mats.porcelainTrim);
    arch.position.set(0, 3.25, 0.08);
    bg.add(jL, jR, arch);

    // 优雅的法式细铁艺玻璃窗格
    const mullionV = tracker.geo(new THREE.BoxGeometry(0.055, 4.15, 0.08));
    [-0.54, 0, 0.54].forEach((mx) => {
      const bar = new THREE.Mesh(mullionV, mats.wroughtIron);
      bar.position.set(mx, 2.1, 0.06);
      bg.add(bar);
    });
    const mullionH = tracker.geo(new THREE.BoxGeometry(2.15, 0.05, 0.08));
    [0.85, 1.68, 2.5, 3.28].forEach((my) => {
      const bar = new THREE.Mesh(mullionH, mats.wroughtIron);
      bar.position.set(0, my, 0.06);
      bg.add(bar);
    });
    // 两侧皇家蓝垂褶窗帘
    [-1.22, 1.22].forEach((cx) => {
      const drape = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 3.85, 10)), mats.royalBlueVelvet);
      drape.position.set(cx, 1.98, 0.22);
      const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.2, 0.032, 8, 16)), mats.gold);
      tie.rotation.x = Math.PI * 0.5;
      tie.position.set(cx, 1.45, 0.22);
      bg.add(drape, tie);
    });
    addDoorPlaque(bg, '星夜观景露台', { bg: '#102042', border: '#93c5fd', text: '#eff6ff', sub: 'Starlight Balcony' }, 4.68, 0.2);
    group.add(bg);
  }

  // (6) garden：中央宏伟中庭花园双开雕花大拱门（全长廊建筑视觉中心 + 花园透视景深盒！）
  {
    const gg = new THREE.Group();
    gg.position.set(1.4, 0, -3.32);
    const gardenVistaMat = createExteriorVistaMat(true);
    const vista = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 4.35)), gardenVistaMat);
    vista.position.set(0, 2.2, -0.08);
    gg.add(vista);

    // 宏伟雪瓷科林斯双石柱与双层拱券
    [-1.56, 1.56].forEach((cx) => {
      const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.42, 0.58)), mats.porcelainTrim);
      colBase.position.set(cx, 0.21, 0.14);
      const colShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.24, 3.1, 14)), mats.porcelain);
      colShaft.position.set(cx, 1.95, 0.14);
      const colCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.3, 0.58)), mats.gold);
      colCap.position.set(cx, 3.58, 0.14);
      gg.add(colBase, colShaft, colCap);
    });
    const outerArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.56, 0.2, 12, 28, Math.PI)), mats.porcelainTrim);
    outerArch.position.set(0, 3.55, 0.12);
    const goldArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.06, 10, 28, Math.PI)), mats.gold);
    goldArch.position.set(0, 3.55, 0.18);
    const crestKey = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.gold);
    crestKey.position.set(0, 5.1, 0.22);
    gg.add(outerArch, goldArch, crestKey);

    // 雕花铁艺中庭玻璃大门格栅
    [-0.95, -0.35, 0.35, 0.95].forEach((mx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 4.25, 0.08)), mats.wroughtIron);
      bar.position.set(mx, 2.15, 0.06);
      gg.add(bar);
    });
    [1.0, 2.0, 3.0, 3.55].forEach((my) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.06, 0.08)), mats.wroughtIron);
      bar.position.set(0, my, 0.06);
      gg.add(bar);
    });
    // 门阶两级弧形白石台阶 + 拱门两侧雪瓷盆栽银叶蕨（室内外庭院过渡细节）
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.1, 0.62)), mats.porcelainTrim);
    step1.position.set(0, 0.05, 0.32);
    gg.add(step1);

    const fernLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.72, flatShading: true }));
    [-1.92, 1.92].forEach((ux) => {
      const urnBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 10)), mats.porcelainTrim);
      urnBase.position.set(ux, 0.08, 0.56);
      const urnCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.15, 0.44, 12)), mats.porcelain);
      urnCup.position.set(ux, 0.38, 0.56);
      const urnRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.032, 8, 18)), mats.gold);
      urnRim.rotation.x = Math.PI * 0.5;
      urnRim.position.set(ux, 0.6, 0.56);
      gg.add(urnBase, urnCup, urnRim);
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.62, 5)), fernLeafMat);
        frond.position.set(ux + Math.cos(ang) * 0.14, 0.84, 0.56 + Math.sin(ang) * 0.14);
        frond.rotation.set(Math.sin(ang) * 0.52, 0, -Math.cos(ang) * 0.52);
        gg.add(frond);
      }
    });

    addDoorPlaque(gg, '公爵府花园', { bg: '#0c3526', border: '#6ee7b7', text: '#ecfdf5', sub: 'Grand Courtyard' }, 3.55, 0.28);
    group.add(gg);
  }

  // (7) chapel：中右 冰蓝彩窗礼拜堂哥特尖拱门
  {
    const cg = new THREE.Group();
    cg.position.set(6.4, 0, -3.32);
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, 3.2, 0.4));
    const jL = new THREE.Mesh(jambGeo, mats.porcelainTrim);
    jL.position.set(-1.18, 1.6, 0.1);
    const jR = jL.clone();
    jR.position.x = 1.18;
    cg.add(jL, jR);

    // 深橡木铁艺礼拜堂双扇门
    const chapelDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 2.95, 0.14)), mats.walnut);
    chapelDoor.position.set(0, 1.475, 0);
    // 铁艺尖拱门铰链纹饰
    [-0.52, 0.52].forEach((hx) => {
      [0.75, 1.75, 2.55].forEach((hy) => {
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.06, 0.04)), mats.wroughtIron);
        strap.position.set(hx, hy, 0.08);
        cg.add(strap);
      });
    });
    // 哥特尖拱彩绘冰蓝玻璃门楣
    const chapelGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('frost'),
      emissiveMap: worldTex.stainedGlass('frost'),
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 1.25,
      roughness: 0.16,
    }));
    doorGlowMats.push({ mat: chapelGlassMat, baseEmissive: 1.25 });
    const tymp = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.06, 20, 0, Math.PI)), chapelGlassMat);
    tymp.position.set(0, 2.95, 0.05);
    const archL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 1.68, 0.36)), mats.porcelainTrim);
    archL.position.set(-0.62, 3.72, 0.12);
    archL.rotation.z = -0.68;
    const archR = archL.clone();
    archR.position.x = 0.62;
    archR.rotation.z = 0.68;
    const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.44, 0.08)), mats.gold);
    crossV.position.set(0, 4.55, 0.2);
    const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.08, 0.08)), mats.gold);
    crossH.position.set(0, 4.62, 0.2);
    cg.add(chapelDoor, tymp, archL, archR, crossV, crossH);
    addDoorPlaque(cg, '家族小礼拜堂', { bg: '#0f254a', border: '#60a5fa', text: '#dbeafe', sub: 'Family Chapel' }, 5.02, 0.22);
    group.add(cg);
  }

  // (8) dining：后墙东1 红木鎏金宴会餐厅双门
  buildCarvedDoor({
    x: 11.4, z: -3.32, width: 2.25, height: 3.25,
    panelMat: mats.mahogany, frameMat: mats.porcelainTrim, accentMat: mats.gold,
    plaque: '贵族宴会餐厅', plaqueOpts: { bg: '#471d0e', border: '#f59e0b', text: '#fef3c7', sub: 'Banquet Hall' },
    glowColor: 0xf59e0b,
    specialDecor(dg) {
      const garland = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.045, 8, 20, Math.PI)), mats.gold);
      garland.rotation.z = Math.PI;
      garland.position.set(0, 3.52, 0.16);
      dg.add(garland);
    },
  });

  // (9) training：后墙东2 白石武场拱廊门（门楣配交叉银剑盾徽）
  buildCarvedDoor({
    x: 16.0, z: -3.32, width: 2.15, height: 3.05,
    panelMat: mats.walnut, frameMat: mats.porcelain, accentMat: mats.silverArmor,
    plaque: '公爵府练武场', plaqueOpts: { bg: '#451217', border: '#f87171', text: '#fee2e2', sub: 'Training Yard' },
    arched: true, glowColor: 0xf87171,
    specialDecor(dg) {
      const swordGeo = tracker.geo(new THREE.BoxGeometry(0.06, 1.15, 0.03));
      const s1 = new THREE.Mesh(swordGeo, mats.silverArmor);
      s1.position.set(0, 3.65, 0.18);
      s1.rotation.z = 0.72;
      const s2 = s1.clone();
      s2.rotation.z = -0.72;
      const shield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 6)), mats.crimsonVelvet);
      shield.rotation.x = Math.PI * 0.5;
      shield.position.set(0, 3.65, 0.21);
      dg.add(s1, s2, shield);
    },
  });

  // (10) kitchen：东端后廊 暖铜圆拱厨房门
  buildCarvedDoor({
    x: 20.2, z: -3.32, width: 1.98, height: 2.95,
    panelMat: mats.walnut, frameMat: mats.porcelainTrim, accentMat: mats.copper,
    plaque: '暖炉大厨房', plaqueOpts: { bg: '#4a210c', border: '#fb923c', text: '#ffedd5', sub: 'Grand Kitchen' },
    arched: true, glowColor: 0xfb923c,
    specialDecor(dg) {
      // 暖铜铆钉横向加固带
      [0.85, 2.05].forEach((by) => {
        const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.12, 0.04)), mats.copper);
        band.position.set(0, by, 0.08);
        dg.add(band);
      });
    },
  });

  // (11) cellar：东端前侧 铁艺拱门与下行地下酒窖石阶（嵌入东端墙，朝向 -X）
  {
    const clg = new THREE.Group();
    clg.position.set(25.44, 0, 1.1);
    clg.rotation.y = -Math.PI * 0.5;

    // 幽深下行酒窖暗腔背景
    const recessMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x101428,
      emissive: new THREE.Color(0x1e1b4b),
      emissiveIntensity: 0.75,
      roughness: 0.9,
    }));
    const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 3.1, 0.12)), recessMat);
    recess.position.set(0, 1.55, -0.18);
    clg.add(recess);

    // 5 级可见下行地下石阶 + 侧扶手
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86 - s * 0.06, 0.16, 0.34)), mats.darkSlate);
      step.position.set(0, 0.08 - s * 0.08, 0.65 - s * 0.19);
      clg.add(step);
    }
    [-0.95, 0.95].forEach((rx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8)), mats.wroughtIron);
      post.position.set(rx, 0.46, 0.72);
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.06, 0.95)), mats.wroughtIron);
      rail.position.set(rx, 0.85, 0.28);
      rail.rotation.x = 0.28;
      clg.add(post, rail);
    });

    // 石砌圆拱框与锻铁栅栏拱门
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, 2.75, 0.36));
    const jL = new THREE.Mesh(jambGeo, mats.porcelainTrim);
    jL.position.set(-1.12, 1.375, 0.06);
    const jR = jL.clone();
    jR.position.x = 1.12;
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.16, 10, 22, Math.PI)), mats.porcelainTrim);
    arch.position.set(0, 2.75, 0.06);
    clg.add(jL, jR, arch);

    // 铁艺栏杆竖条与横闩
    for (let bx = -0.82; bx <= 0.82; bx += 0.27) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.85, 6)), mats.wroughtIron);
      bar.position.set(bx, 1.48, 0.05);
      clg.add(bar);
    }
    const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.1, 0.06)), mats.wroughtIron);
    lockPlate.position.set(0, 1.35, 0.06);
    clg.add(lockPlate);

    // 酒窖入口壁挂火把与摇曳火苗
    const torchBracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 6)), mats.wroughtIron);
    torchBracket.position.set(-1.35, 2.15, 0.24);
    torchBracket.rotation.x = 0.3;
    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffa94d }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.24, 6)), flameMat);
    flame.position.set(-1.35, 2.46, 0.3);
    cellarFlameCones.push(flame);
    clg.add(torchBracket, flame);

    addDoorPlaque(clg, '地下酒窖', { bg: '#1a1638', border: '#818cf8', text: '#e0e7ff', sub: 'Wine Cellar' }, 4.2, 0.18);
    group.add(clg);
  }

  // =========================================================================
  // 阶段二 · 再精细化 (Refine)：彩绘高窗、6 幅祖先肖像、4 尊骑士、5 盏吊灯、挂旗与家具
  // =========================================================================

  // 1. 5 扇哥特彩绘高窗与丁达尔体积光束（悬挂于高窗层 y = 6.7~7.15，与所有低层门楣和牌匾严格零重叠）
  const gothicWindows = [];
  const windowSpecs = [
    { x: -18.2, y: 6.7, w: 2.4, h: 3.2, theme: 'frost', az: 0.18 },
    { x: -8.6, y: 6.7, w: 2.5, h: 3.2, theme: 'cobalt', az: 0.12 },
    { x: 1.4, y: 7.15, w: 2.95, h: 3.1, theme: 'cobalt', az: 0.0 },
    { x: 11.4, y: 6.7, w: 2.5, h: 3.2, theme: 'crimson', az: -0.14 },
    { x: 19.6, y: 6.7, w: 2.35, h: 3.2, theme: 'frost', az: -0.2 },
  ];
  windowSpecs.forEach((ws) => {
    const gw = H.createGothicWindow(tracker, {
      width: ws.w,
      height: ws.h,
      theme: ws.theme,
      shaft: true,
      shaftAngleX: 0.52,
      shaftAngleZ: ws.az,
      frameColor: 0xd8e2ef,
    });
    gw.group.position.set(ws.x, ws.y, -3.32);
    group.add(gw.group);
    gothicWindows.push({ handle: gw, theme: ws.theme });
  });

  // 2. 6 幅历代维斯特利亚公爵鎏金油画肖像 + 独立黄铜射灯 + 发光铭牌 + 下方大理石边桌道具
  const portraits = [];
  const portraitXs = [-21.4, -11.1, -6.1, -1.1, 8.9, 13.7];
  const portraitSpotLight = new THREE.PointLight(0xffdc8c, 0.0, 9.5, 1.5);
  portraitSpotLight.position.set(-11.1, 3.8, -1.9);
  group.add(portraitSpotLight);

  portraitXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    pg.position.set(px, 3.15, -3.32);

    // 厚重多层雕花鎏金外框
    const outerFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.94, 0.12)), mats.gold);
    const innerLiner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 1.72, 0.13)), mats.crimsonVelvet);
    const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.portraitCanvas(idx + 1),
      emissive: new THREE.Color(0xffe7a8),
      emissiveIntensity: 0.08,
      roughness: 0.42,
      metalness: 0.05,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.14, 1.6)), canvasMat);
    canvasMesh.position.z = 0.072;
    pg.add(outerFrame, innerLiner, canvasMesh);

    // 四角鎏金浮雕铆花
    [[-0.68, 0.9], [0.68, 0.9], [-0.68, -0.9], [0.68, -0.9]].forEach(([cx, cy]) => {
      const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 8, 8)), mats.gold);
      boss.position.set(cx, cy, 0.07);
      pg.add(boss);
    });

    // 考据选中时的鎏金高亮光框（默认透明，选中时流光脉动）
    const auraMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const auraRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.78, 2.24)), auraMat);
    auraRing.position.z = 0.05;
    pg.add(auraRing);

    // 独立黄铜画框聚光壁灯 + 光晕精灵
    const lampArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.06, 0.38)), mats.brass);
    lampArm.position.set(0, 1.12, 0.2);
    const lampShade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.56, 8)), mats.brass);
    lampShade.rotation.z = Math.PI * 0.5;
    lampShade.position.set(0, 1.1, 0.36);
    const bulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffecb3 }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.04, 0.05)), bulbMat);
    bulb.position.set(0, 1.05, 0.36);
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf85,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(0, 0.72, 0.28);
    glowSp.scale.set(1.75, 1.95, 1);
    pg.add(lampArm, lampShade, bulb, glowSp);

    // 画框下方烫金公爵编号铭牌
    const plaqueFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.92, 0.22)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: makePlaqueTex(`第 ${['一', '二', '三', '四', '五', '六'][idx]} 代公爵`, {
          bg: '#2b1f14', border: '#e8c776', text: '#fef3c7',
        }),
        roughness: 0.35,
      }))
    );
    plaqueFace.position.set(0, -1.16, 0.06);
    pg.add(plaqueFace);

    group.add(pg);
    portraits.push({
      x: px,
      group: pg,
      canvasMat,
      auraMat,
      glowMat,
      glowSp,
      highlight: 0,
    });

    // 在除中央火夜主柱(-1.1)外的画作下方摆放雕花边桌、青花瓷瓶、旧书卷与双头烛台
    if (idx !== 3) {
      const tg = new THREE.Group();
      tg.position.set(px, 0, -2.92);
      const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.1, 0.56)), mats.porcelainTrim);
      top.position.y = 0.96;
      const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.12, 0.48)), mats.walnut);
      apron.position.y = 0.86;
      tg.add(top, apron);
      [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.028, 0.88, 8)), mats.walnut);
        leg.position.set(lx, 0.44, lz);
        const foot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 6, 6)), mats.gold);
        foot.position.set(lx, 0.04, lz);
        tg.add(leg, foot);
      });
      // 青花瓷花瓶与白玫瑰花束
      const vaseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.18, metalness: 0.12 }));
      const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.07, 0.12, 0.34, 10)), vaseMat);
      vase.position.set(-0.34, 1.18, 0);
      const bloom = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.14, 0)), mats.creamWood);
      bloom.position.set(-0.34, 1.42, 0);
      // 典籍与烫金烛台
      const book1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.06, 0.2)), mats.crimsonVelvet);
      book1.position.set(0.12, 1.04, 0.02);
      book1.rotation.y = 0.22;
      const book2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.05, 0.18)), mats.royalBlueVelvet);
      book2.position.set(0.13, 1.095, 0.01);
      book2.rotation.y = -0.14;
      const stick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.07, 0.26, 8)), mats.brass);
      stick.position.set(0.45, 1.14, 0);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.18, 6)), mats.creamWood);
      wax.position.set(0.45, 1.34, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.09, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 })));
      fl.position.set(0.45, 1.47, 0);
      cellarFlameCones.push(fl);
      tg.add(vase, bloom, book1, book2, stick, wax, fl);
      group.add(tg);
    }
  });

  // 3. 4 尊精雕镀银全身哥特骑士铠甲（含头盔羽饰、胸甲、肩甲、护手、双手长剑与大理石底座）
  function createSilverKnight({ x, z, rotY = 0, isHero = false }) {
    const kg = new THREE.Group();
    kg.position.set(x, 0, z);
    kg.rotation.y = rotY;

    // 分层雪瓷大理石与金边底座
    const plinth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.22, 0.92)), mats.porcelainTrim);
    plinth1.position.y = 0.11;
    const plinth2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.14, 0.76)), mats.porcelain);
    plinth2.position.y = 0.29;
    const plinthGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 0.04, 0.8)), mats.gold);
    plinthGold.position.y = 0.37;
    kg.add(plinth1, plinth2, plinthGold);

    // 铠甲本体组（交互时可微晃震颤与流光爆闪）
    const armorBody = new THREE.Group();
    armorBody.position.y = 0.38;
    kg.add(armorBody);

    const armorMat = isHero
      ? tracker.mat(new THREE.MeshStandardMaterial({
          color: 0xe2ecf8,
          emissive: new THREE.Color(0xbfe7ff),
          emissiveIntensity: 0.06,
          roughness: 0.15,
          metalness: 0.94,
        }))
      : mats.silverArmor;

    // 双腿胫甲、膝甲与腿甲
    [-0.14, 0.14].forEach((lx) => {
      const boot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, 0.24)), armorMat);
      boot.position.set(lx, 0.06, 0.04);
      const greave = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.068, 0.68, 10)), armorMat);
      greave.position.set(lx, 0.44, 0);
      const knee = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 8, 8)), mats.gold);
      knee.position.set(lx, 0.48, 0.05);
      armorBody.add(boot, greave, knee);
    });

    // 裙甲与哥特弧形胸甲
    const tasset = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.27, 0.26, 8)), armorMat);
    tasset.position.y = 0.86;
    const cuirass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.19, 0.54, 10)), armorMat);
    cuirass.position.y = 1.24;
    const crestCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.28, 0.04)), mats.gold);
    crestCrossV.position.set(0, 1.26, 0.22);
    const crestCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.05, 0.04)), mats.gold);
    crestCrossH.position.set(0, 1.3, 0.22);
    armorBody.add(tasset, cuirass, crestCrossV, crestCrossH);

    // 层叠肩甲、臂甲与合握双手长剑的镀银护手
    [-1, 1].forEach((s) => {
      const pauldron = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 10, 8)), armorMat);
      pauldron.position.set(s * 0.29, 1.44, 0);
      pauldron.scale.set(1.1, 0.85, 1.0);
      const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.055, 0.46, 8)), armorMat);
      arm.position.set(s * 0.26, 1.12, 0.11);
      arm.rotation.set(-0.42, 0, s * 0.34);
      const gauntlet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.13, 0.11)), armorMat);
      gauntlet.position.set(s * 0.08, 0.94, 0.26);
      armorBody.add(pauldron, arm, gauntlet);
    });

    // 哥特面甲头盔与蓝红贵族羽饰
    const helm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.155, 12, 10)), armorMat);
    helm.position.set(0, 1.66, 0);
    helm.scale.set(0.92, 1.12, 1.05);
    const visor = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.18, 6)), armorMat);
    visor.rotation.x = Math.PI * 0.5;
    visor.position.set(0, 1.64, 0.14);
    const plume = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.085, 0.38, 8)),
      isHero ? mats.royalBlueVelvet : mats.crimsonVelvet
    );
    plume.position.set(0, 1.92, -0.06);
    plume.rotation.x = -0.45;
    armorBody.add(helm, visor, plume);

    // 矗立于身前的骑士双手大剑（鎏金护手 + 银光剑刃）
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 1.05, 0.025)), armorMat);
    blade.position.set(0, 0.56, 0.28);
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.055, 0.06)), mats.gold);
    guard.position.set(0, 1.08, 0.28);
    const pommel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), mats.gold);
    pommel.position.set(0, 1.32, 0.28);
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 6)), mats.crimsonVelvet);
    grip.position.set(0, 1.2, 0.28);
    armorBody.add(blade, guard, pommel, grip);

    // 英雄交互骑士专属银白流光晕环
    let sheenSprite = null;
    if (isHero) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      sheenSprite = new THREE.Sprite(spMat);
      sheenSprite.position.set(0, 1.35, 0.38);
      sheenSprite.scale.set(2.2, 2.2, 1);
      kg.add(sheenSprite);
    }

    group.add(kg);
    return { group: kg, armorBody, armorMat, sheenSprite };
  }

  createSilverKnight({ x: -23.2, z: -2.35, rotY: 0.32 });
  createSilverKnight({ x: -4.2, z: 2.38, rotY: Math.PI - 0.25 });
  const heroKnight = createSilverKnight({ x: 4.72, z: 1.62, rotY: -Math.PI * 0.72, isHero: true });
  createSilverKnight({ x: 18.1, z: -2.35, rotY: -0.25 });

  // 4. 5 盏华丽枝形水晶吊灯（均布于 x = -18, -9, 0, 9, 18，高度 y = 6.9 + 附加水晶棱坠！）
  const chandeliers = [];
  const chandelierXs = [-18, -9, 0, 9, 18];
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  chandelierXs.forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.48, candles: 8, withLight: true });
    ch.group.position.set(cx, 6.9, 0.0);

    // 精细化补充：垂落水晶吊坠链环、中央水晶底坠与暖金泛光精灵
    const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0xffe08a),
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const lowerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.035, 8, 22)), mats.gold);
    lowerRing.rotation.x = Math.PI * 0.5;
    lowerRing.position.y = -0.45;
    ch.group.add(lowerRing);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drop = new THREE.Mesh(prismGeo, crystalMat);
      drop.position.set(Math.cos(a) * 1.42, -0.26, Math.sin(a) * 1.42);
      drop.scale.set(0.7, 1.65, 0.7);
      const drop2 = new THREE.Mesh(prismGeo, crystalMat);
      drop2.position.set(Math.cos(a + 0.39) * 0.86, -0.68, Math.sin(a + 0.39) * 0.86);
      drop2.scale.set(0.65, 1.5, 0.65);
      ch.group.add(drop, drop2);
    }
    const bottomOrb = new THREE.Mesh(finialGeo, crystalMat);
    bottomOrb.position.y = -0.96;
    bottomOrb.scale.set(0.85, 1.35, 0.85);
    ch.group.add(bottomOrb);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf8c,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.15;
    halo.scale.set(4.6, 4.6, 1);
    ch.group.add(halo);

    group.add(ch.group);
    chandeliers.push({ x: cx, handle: ch, crystalMat, haloMat, halo, boost: 1.0 });
  });

  // 5. 维斯特利亚皇家蓝金纹章挂旗（高悬于无窗高墙段 y = 7.72，与门牌零重叠、随风微摆）与贵族天鹅绒长凳
  const hangingBanners = [];
  const bannerPositions = [
    { x: -23.5, y: 7.72, z: -3.05, rotY: 0 },
    { x: -13.6, y: 7.72, z: -3.05, rotY: 0 },
    { x: -3.6, y: 7.72, z: -3.05, rotY: 0 },
    { x: 6.4, y: 7.72, z: -3.05, rotY: 0 },
    { x: 16.0, y: 7.72, z: -3.05, rotY: 0 },
    { x: 23.8, y: 7.72, z: -3.05, rotY: 0 },
  ];
  bannerPositions.forEach((bp, idx) => {
    const bg = new THREE.Group();
    bg.position.set(bp.x, bp.y, bp.z);
    bg.rotation.y = bp.rotY;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8)), mats.gold);
    rod.rotation.z = Math.PI * 0.5;
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 2.2)), mats.bannerMat);
    cloth.position.y = -1.12;
    const fringe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.08, 0.03)), mats.gold);
    fringe.position.y = -2.23;
    bg.add(rod, cloth, fringe);
    group.add(bg);
    hangingBanners.push({ group: bg, phase: idx * 1.15 });
  });

  // 两侧贵宾长绒候座长凳
  [-21.0, 14.2].forEach((bx) => {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, 2.42);
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.22, 0.68)), mats.crimsonVelvet);
    seat.position.y = 0.52;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.06, 0.72)), mats.gold);
    trim.position.y = 0.4;
    sg.add(seat, trim);
    [[-0.92, -0.24], [0.92, -0.24], [-0.92, 0.24], [0.92, 0.24]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.03, 0.4, 8)), mats.gold);
      leg.position.set(lx, 0.2, lz);
      sg.add(leg);
    });
    group.add(sg);
  });

  // =========================================================================
  // 阶段四核心道具实装：5 处微交互实体机关（布局错位零挡人、视觉指向清晰）
  // =========================================================================

  // 交互道具 ①：「火夜记忆回响机关」中央纹章青铜火盆祭台 + 长廊 5 尊联动火盆
  const fireBraziers = [];
  function createBronzeBrazier(x, z, scale = 1.0, isMain = false) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.scale.setScalar(scale);

    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.48, 0.18, 8)), mats.porcelainTrim);
    base.position.y = 0.09;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.62, 8)), mats.bronze);
    stem.position.y = 0.48;
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.22, 0.28, 12)), mats.bronze);
    bowl.position.y = 0.88;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.045, 8, 20)), mats.gold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 1.02;
    bg.add(base, stem, bowl, rim);

    // 炽热炭床
    const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b1610,
      emissive: new THREE.Color(0xff4514),
      emissiveIntensity: isMain ? 0.8 : 0.2,
      roughness: 0.85,
    }));
    const coal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.34, 0.08, 10)), coalMat);
    coal.position.y = 0.96;
    bg.add(coal);

    // 3 层动态火舌（正常态微弱/静默，火夜态狂燃升腾！）
    const flames = [];
    [0xdc2626, 0xf97316, 0xfde047].forEach((fc, fi) => {
      const fm = tracker.mat(new THREE.MeshBasicMaterial({
        color: fc,
        transparent: true,
        opacity: isMain ? 0.65 : 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 - fi * 0.055, 0.68 - fi * 0.1, 7)), fm);
      cone.position.set((fi - 1) * 0.06, 1.24, (fi - 1) * 0.03);
      bg.add(cone);
      flames.push({ mesh: cone, mat: fm });
    });

    // 主祭台额外配备旋转霜火双态纹章环
    let sigilRing = null;
    if (isMain) {
      const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }));
      sigilRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.025, 8, 28)), ringMat);
      sigilRing.rotation.x = Math.PI * 0.5;
      sigilRing.position.y = 1.04;
      bg.add(sigilRing);
    }

    group.add(bg);
    fireBraziers.push({ group: bg, coalMat, flames, sigilRing, isMain });
  }

  createBronzeBrazier(-1.1, 2.28, 1.0, true);     // 中央主祭台（靠近 fire_night_echo 交互点 -1.1, 1.5）
  createBronzeBrazier(-1.1, -2.62, 1.06, false);  // 后墙中央对应火盆
  createBronzeBrazier(-15.2, -2.62, 0.85, false); // 西翼火盆
  createBronzeBrazier(-6.9, -2.62, 0.85, false);  // 中西火盆
  createBronzeBrazier(8.0, -2.62, 0.85, false);   // 中东火盆
  createBronzeBrazier(14.8, -2.62, 0.85, false);  // 东翼火盆

  // 交互道具 ②：「历代公爵肖像画廊考据」黄铜天鹅绒考据讲台（位于 -10.15, 1.58，紧邻 -11.0, 1.1）
  {
    const lg = new THREE.Group();
    lg.position.set(-10.15, 0, 1.58);
    lg.rotation.y = -0.35;
    const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.34, 0.14, 8)), mats.porcelainTrim);
    lBase.position.y = 0.07;
    const lPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 0.92, 8)), mats.brass);
    lPole.position.y = 0.56;
    const lDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.06, 0.44)), mats.walnut);
    lDesk.position.set(0, 1.04, 0);
    lDesk.rotation.x = 0.34;
    const ledger = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.04, 0.34)), mats.creamWood);
    ledger.position.set(0, 1.09, 0.01);
    ledger.rotation.x = 0.34;
    const bookmark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.045, 0.36)), mats.crimsonVelvet);
    bookmark.position.set(0, 1.095, 0.01);
    bookmark.rotation.x = 0.34;
    lg.add(lBase, lPole, lDesk, ledger, bookmark);
    group.add(lg);
  }

  // 交互道具 ④：「拉动水晶吊灯总控金链」鎏金滑轮绞盘立柱与垂吊金链流苏（位于 9.75, 1.65，紧邻 8.9, 1.3）
  const winchHandleGroup = new THREE.Group();
  let winchWheel = null;
  {
    const wg = new THREE.Group();
    wg.position.set(9.75, 0, 1.65);
    const wBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.22, 0.54)), mats.porcelainTrim);
    wBase.position.y = 0.11;
    const wCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 1.28, 10)), mats.porcelain);
    wCol.position.y = 0.84;
    const wCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.12, 10)), mats.gold);
    wCap.position.y = 1.52;
    // 顶部黄铜滑轮齿轮
    winchWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 16)), mats.gold);
    winchWheel.position.set(0, 1.72, 0);
    // 升向高空的金色总控牵引链
    const upChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 6.2, 6)), mats.gold);
    upChain.position.set(0, 4.82, 0);
    // 可拉动下坠的金色流苏拉环
    winchHandleGroup.position.set(-0.2, 1.32, 0);
    const pullCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6)), mats.gold);
    pullCord.position.y = 0.2;
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.02, 8, 14)), mats.gold);
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.22, 8)), mats.crimsonVelvet);
    tassel.position.y = -0.18;
    winchHandleGroup.add(pullCord, pullRing, tassel);

    wg.add(wBase, wCol, wCap, winchWheel, upChain, winchHandleGroup);
    group.add(wg);
  }

  // 交互道具 ⑤：「轻抚家族冰蓝纹章纪念柱」雪瓷八角纪念柱 + 旋转冰晶雪莲浮雕 + 地面冰蓝法阵（位于 -16.85, 1.72）
  const crestCrystalGroup = new THREE.Group();
  const crestRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const crestDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestLight = new THREE.PointLight(0x7dd3fc, 0.85, 8.5, 1.6);
  crestLight.position.set(-16.85, 2.0, 1.72);
  group.add(crestLight);
  let crestWaveRing = null;
  {
    const cg = new THREE.Group();
    cg.position.set(-16.85, 0, 1.72);
    const cPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.52, 0.26, 8)), mats.porcelainTrim);
    cPlinth.position.y = 0.13;
    const cShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.29, 1.48, 8)), mats.porcelain);
    cShaft.position.y = 1.0;
    const cCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.26, 0.18, 8)), mats.gold);
    cCap.position.y = 1.82;
    // 冰蓝纹章浮雕徽盘
    const emblemDisc = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.28, 24)),
      tracker.mat(new THREE.MeshBasicMaterial({ map: crestTex, transparent: true, side: THREE.DoubleSide }))
    );
    emblemDisc.position.set(0, 1.15, 0.28);
    // 顶部悬浮冰晶棱柱簇
    crestCrystalGroup.position.set(0, 2.26, 0);
    const coreGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.iceCrystal);
    coreGem.scale.set(0.85, 1.45, 0.85);
    const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.022, 8, 28)), crestRingMat);
    orbitRing.rotation.x = Math.PI * 0.38;
    crestCrystalGroup.add(coreGem, orbitRing);

    // 地面隐现的冰蓝血脉法阵与扩散涟漪环
    const floorDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.8, 2.8)), crestDecalMat);
    floorDecal.rotation.x = -Math.PI * 0.5;
    floorDecal.position.y = 0.025;
    crestWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.58, 32)), crestRingMat);
    crestWaveRing.rotation.x = -Math.PI * 0.5;
    crestWaveRing.position.y = 0.032;

    cg.add(cPlinth, cShaft, cCap, emblemDisc, crestCrystalGroup, floorDecal, crestWaveRing);
    group.add(cg);

    // 后墙对应位置同步嵌装巨幅家族徽章浮雕
    const wallCrest = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.74, 28)),
      tracker.mat(new THREE.MeshBasicMaterial({ map: crestTex, transparent: true }))
    );
    wallCrest.position.set(-15.9, 3.15, -3.22);
    group.add(wallCrest);
  }

  // =========================================================================
  // 阶段三 · 高质量化 (Polish)：火夜动态光源群 + 3 套高性能粒子系统
  // =========================================================================

  // 1. 火夜政变专属 3 盏长廊摇曳猩红火光点光源（日常态强度为 0）
  const fireLights = [-13.5, -1.1, 12.5].map((fx, i) => {
    const pl = new THREE.PointLight(0xff3d14, 0.0, 24, 1.45);
    pl.position.set(fx, 3.2, 0.4);
    group.add(pl);
    return { light: pl, phase: i * 2.1 };
  });

  // 2. 日常浮尘金粒系统（220 颗柔和漂浮光尘）
  const dustCount = 220;
  const dustPos = new Float32Array(dustCount * 3);
  const dustData = [];
  for (let i = 0; i < dustCount; i++) {
    const dx = (Math.random() - 0.5) * 48;
    const dy = 0.6 + Math.random() * 7.6;
    const dz = -2.8 + Math.random() * 5.6;
    dustPos[i * 3] = dx;
    dustPos[i * 3 + 1] = dy;
    dustPos[i * 3 + 2] = dz;
    dustData.push({ baseX: dx, y: dy, z: dz, phase: Math.random() * Math.PI * 2, spd: 0.14 + Math.random() * 0.2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0c2,
    size: 0.24,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3. 火夜上升火星粒子系统（360 颗炽热上升火星，火夜模式下漫天飞舞！）
  const emberCount = 360;
  const emberPos = new Float32Array(emberCount * 3);
  const emberData = [];
  for (let i = 0; i < emberCount; i++) {
    const ex = (Math.random() - 0.5) * 50;
    const ey = Math.random() * 9.0;
    const ez = -2.9 + Math.random() * 5.8;
    emberPos[i * 3] = ex;
    emberPos[i * 3 + 1] = ey;
    emberPos[i * 3 + 2] = ez;
    emberData.push({
      x: ex,
      y: ey,
      z: ez,
      vy: 0.9 + Math.random() * 1.9,
      sway: 0.35 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xff9238,
    size: 0.38,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  group.add(emberPoints);

  // 3b. 火夜上升烟缕系统（14 缕半透明暗红烟雾随热浪盘旋升腾，日常态完全隐匿）
  const smokePlumes = [];
  const smokeMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x5c1812,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(smokeMat);
    const sx = -21 + i * 3.25;
    const sy = 1.2 + (i % 4) * 1.8;
    const sz = -1.6 + (i % 3) * 1.45;
    sp.position.set(sx, sy, sz);
    const sc = 3.2 + (i % 3) * 1.1;
    sp.scale.set(sc * 1.4, sc, 1);
    sp.visible = false;
    group.add(sp);
    smokePlumes.push({ sp, baseX: sx, y: sy, z: sz, speed: 0.42 + (i % 4) * 0.14, phase: i * 0.9 });
  }

  // 4. 交互特效爆闪粒子池（96 颗复用粒子，响应骑士擦亮、纹章觉醒、吊灯金辉等）
  const burstCount = 96;
  const burstPos = new Float32Array(burstCount * 3);
  const burstState = [];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3 + 1] = -99;
    burstState.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfef08a,
    size: 0.32,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  group.add(burstPoints);

  function spawnBurst(cx, cy, cz, colorHex = 0xfef08a, count = 34, spread = 2.2) {
    burstMat.color.setHex(colorHex);
    let spawned = 0;
    for (let i = 0; i < burstCount && spawned < count; i++) {
      const p = burstState[i];
      if (p.life <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.55 + Math.random() * spread;
        p.x = cx + (Math.random() - 0.5) * 0.35;
        p.y = cy + (Math.random() - 0.5) * 0.35;
        p.z = cz + (Math.random() - 0.5) * 0.35;
        p.vx = Math.cos(ang) * spd;
        p.vy = 1.0 + Math.random() * 2.2;
        p.vz = Math.sin(ang) * spd;
        p.maxLife = 0.75 + Math.random() * 0.65;
        p.life = p.maxLife;
        spawned++;
      }
    }
  }

  // =========================================================================
  // 11 个权威出口传送门绑定 + 5 个深度微交互与发光地标环
  // =========================================================================
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    PORTAL_OVERRIDES,
    SCENE_META.walkBounds
  );
  // 设定默认进入长廊的居中优雅出生点
  spawns.default = [0, 0.5];

  // 动态交互运行状态
  const state = {
    fireNightActive: false,
    fireNightMix: 0,
    portraitIdx: -1,
    knightFlash: 0,
    knightShake: 0,
    knightQuipIdx: 0,
    chandelierWaveTimer: -1,
    banquetBright: false,
    winchPull: 0,
    crestPulse: 0,
    crestMottoIdx: 0,
  };

  // 为 5 个微交互各配置专属地面发光微标
  const interactDefs = [
    {
      id: 'fire_night_echo',
      label: '火夜记忆回响机关',
      prompt: '按 [E] 触碰火夜记忆回响机关（切换日常雪瓷 / 政变火夜）',
      x: -1.1,
      z: 1.5,
      radius: 1.85,
      markerColor: 0xf97316,
      onInteract(api) {
        state.fireNightActive = !state.fireNightActive;
        if (state.fireNightActive) {
          api.playSfx('thunder');
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xff3b18, intensity: 8.5, x: -1.1, y: 4.6, z: 0.6 });
          spawnBurst(-1.1, 1.3, 2.28, 0xff6b2b, 48, 3.0);
          api.notify('【转折点 · 政变火夜回响】窗外火海映红雪瓷长廊，漫天灼热火星自穹顶飘散而起……', 4600);
        } else {
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.8, x: -1.1, y: 4.6, z: 0.6 });
          spawnBurst(-1.1, 1.3, 2.28, 0x93c5fd, 44, 2.6);
          api.notify('【雪瓷日常重归】清冷霜风吹散浓烟与火光，维斯特利亚祖先长廊重回安宁典雅的日光之中。', 4000);
        }
      },
    },
    {
      id: 'portrait_gallery',
      label: '历代公爵肖像画廊考据',
      prompt: '按 [E] 考据历代维斯特利亚公爵肖像画',
      x: -11.0,
      z: 1.1,
      radius: 1.85,
      markerColor: 0xfde68a,
      onInteract(api) {
        state.portraitIdx = (state.portraitIdx + 1) % PORTRAIT_LORE.length;
        const info = PORTRAIT_LORE[state.portraitIdx];
        const targetP = portraits[state.portraitIdx];
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: targetP.x, y: 3.6, z: -1.8 });
        spawnBurst(targetP.x, 3.15, -2.95, 0xfef08a, 28, 1.8);
        api.notify(`【肖像考据 ${state.portraitIdx + 1}/6】${info.title}（${info.years}）：${info.desc}`, 5200);
      },
    },
    {
      id: 'silver_knight',
      label: '擦亮镀银骑士铠甲护手',
      prompt: '按 [E] 擦亮镀银骑士铠甲护手',
      x: 3.9,
      z: 1.1,
      radius: 1.85,
      markerColor: 0xe0f2fe,
      onInteract(api) {
        state.knightFlash = 1.0;
        state.knightShake = 1.0;
        const msg = KNIGHT_QUIPS[state.knightQuipIdx % KNIGHT_QUIPS.length];
        state.knightQuipIdx++;
        api.playSfx('bell');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 5.2, x: 4.72, y: 2.0, z: 1.62 });
        spawnBurst(4.72, 1.55, 1.62, 0xfff5c0, 38, 2.4);
        api.notify(msg, 4200);
      },
    },
    {
      id: 'chandelier_wave',
      label: '拉动水晶吊灯总控金链',
      prompt: '按 [E] 拉动水晶吊灯总控金链',
      x: 8.9,
      z: 1.3,
      radius: 1.85,
      markerColor: 0xfbbf24,
      onInteract(api) {
        state.chandelierWaveTimer = 0.0;
        state.winchPull = 1.0;
        state.banquetBright = !state.banquetBright;
        api.playSfx('magic');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffd97d, intensity: 6.4, x: 8.9, y: 5.5, z: 0.4 });
        spawnBurst(9.75, 1.68, 1.65, 0xfde047, 36, 2.2);
        api.notify(
          state.banquetBright
            ? '拉动总控金链！五盏水晶枝形吊灯自西向东逐次绽放盛典金辉，五十米拱廊流光溢彩！'
            : '轻拉总控金链，五盏吊灯如波浪般柔光流转，切换回静谧柔和的日常烛火亮度。',
          4400
        );
      },
    },
    {
      id: 'crest_pillar',
      label: '轻抚家族冰蓝纹章纪念柱',
      prompt: '按 [E] 轻抚家族冰蓝纹章纪念柱',
      x: -16.0,
      z: 1.3,
      radius: 1.85,
      markerColor: 0x38bdf8,
      onInteract(api) {
        state.crestPulse = 1.0;
        const motto = CREST_MOTTOS[state.crestMottoIdx % CREST_MOTTOS.length];
        state.crestMottoIdx++;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.8, x: -16.85, y: 2.3, z: 1.72 });
        spawnBurst(-16.85, 2.25, 1.72, 0x7dd3fc, 40, 2.4);
        api.notify(motto, 4600);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, { color: d.markerColor, radius: 0.62, isPortal: false });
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

  // NPC 彩蛋：长姐贝蒂（位于 -6.0, 0.7）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝蒂（长姐）',
      x: -6.0,
      z: 0.7,
      facing: 1,
      height: 2.45,
      greeting: '希尔维亚，长廊里刚换上了新的琉璃烛盏。别跑太快，小心绊到绯红长毯的流苏。',
    },
  ];

  // 复用临时颜色对象（update 零 GC 分配）
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const colNormalGlass = new THREE.Color(0xffffff);
  const colFireGlass = new THREE.Color(0xff3814);
  const colFireShaft = new THREE.Color(0xff4c1a);

  // =========================================================================
  // 实时帧更新：昼夜天气联动 + 火夜双态平滑插值 + 全部机关/粒子驱动
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(dt, 0.08);

    // 1. 传送门与微交互发光地标动画
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed + i * 0.35);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed + i * 0.6);

    // 2. 火夜记忆回响双形态丝滑混合
    const fireTarget = state.fireNightActive ? 1.0 : 0.0;
    state.fireNightMix += (fireTarget - state.fireNightMix) * Math.min(1, safeDt * 2.4);
    const fm = state.fireNightMix;

    // 3. 窗外透视景深盒响应昼夜、雷暴与火夜状态
    const skyTopHex = env.nightFactor > 0.5 ? 0x0b1736 : env.duskFactor > 0.45 ? 0x3b275c : 0x5aa0eb;
    const skyBotHex = env.nightFactor > 0.5 ? 0x264178 : env.duskFactor > 0.45 ? 0xff9f68 : 0xf7ebd9;
    tmpColA.setHex(skyTopHex);
    tmpColB.setHex(skyBotHex);
    for (let i = 0; i < vistaMats.length; i++) {
      const vm = vistaMats[i];
      vm.uniforms.uTime.value = elapsed;
      vm.uniforms.uSkyTop.value.copy(tmpColA);
      vm.uniforms.uSkyBot.value.copy(tmpColB);
      vm.uniforms.uFireMix.value = fm;
      vm.uniforms.uLightning.value = env.lightningFlash || 0;
    }

    // 4. 5 扇哥特彩绘高窗与丁达尔体积光束（日常昼夜 vs 火夜猩红）
    for (let i = 0; i < gothicWindows.length; i++) {
      const { handle, theme } = gothicWindows[i];
      handle.update(elapsed, env);
      if (fm > 0.01) {
        const pulse = 0.86 + 0.14 * Math.sin(elapsed * 8.4 + i * 1.7);
        handle.glassMat.emissive.copy(colNormalGlass).lerp(colFireGlass, fm);
        handle.glassMat.emissiveIntensity = (1.1 + env.sunFactor * 0.5) * (1 - fm) + (2.35 * pulse) * fm;
        if (handle.shaft) {
          const baseCol = env.duskFactor > 0.45
            ? 0xffb67a
            : env.nightFactor > 0.5
              ? (theme === 'crimson' ? 0xc084fc : 0x7dd3fc)
              : 0xfff0d4;
          tmpColA.setHex(baseCol).lerp(colFireShaft, fm);
          const baseOp = 0.14 + env.sunFactor * 0.13 + env.duskFactor * 0.15 + env.nightFactor * 0.08;
          const fireOp = (0.28 + 0.08 * pulse) * fm + baseOp * (1 - fm);
          handle.shaft.setState(tmpColA, fireOp, elapsed);
        }
      } else {
        handle.glassMat.emissive.copy(colNormalGlass);
      }
    }

    // 5. 走廊动态火夜点光源与 6 尊青铜火盆火焰
    for (let i = 0; i < fireLights.length; i++) {
      const fl = fireLights[i];
      const dance = 0.78 + 0.22 * Math.sin(elapsed * 11.5 + fl.phase) + 0.12 * Math.cos(elapsed * 17.3 + i);
      fl.light.intensity = fm * 5.2 * dance;
    }
    for (let i = 0; i < fireBraziers.length; i++) {
      const b = fireBraziers[i];
      const baseLevel = b.isMain ? 0.35 : 0.0;
      const lvl = baseLevel + fm * (1.55 - baseLevel);
      b.coalMat.emissiveIntensity = 0.25 + lvl * 1.4;
      for (let j = 0; j < b.flames.length; j++) {
        const f = b.flames[j];
        f.mat.opacity = Math.min(0.95, lvl * 0.85);
        const s = 0.25 + lvl * 0.85;
        f.mesh.scale.set(
          s * (0.88 + 0.18 * Math.sin(elapsed * 12 + i + j * 1.9)),
          s * (0.85 + 0.34 * Math.sin(elapsed * 15 + i * 2 + j * 1.5)),
          s * (0.88 + 0.16 * Math.cos(elapsed * 11 + j))
        );
      }
      if (b.sigilRing) {
        b.sigilRing.rotation.z = elapsed * (0.9 + fm * 2.2);
        b.sigilRing.material.color.setHex(fm > 0.45 ? 0xff6b2b : 0x7dd3fc);
        b.sigilRing.material.opacity = 0.45 + 0.25 * Math.sin(elapsed * 3.8);
      }
    }

    // 6. 5 盏水晶枝形吊灯 + 从左至右波浪点亮金辉特效
    if (state.chandelierWaveTimer >= 0) {
      state.chandelierWaveTimer += safeDt;
      if (state.chandelierWaveTimer > 4.2) state.chandelierWaveTimer = -1;
    }
    const baseChBoost = (state.banquetBright ? 1.48 : 0.96) + env.nightFactor * 0.28 + env.duskFactor * 0.16;
    for (let i = 0; i < chandeliers.length; i++) {
      const ch = chandeliers[i];
      let waveExtra = 0;
      if (state.chandelierWaveTimer >= 0) {
        const waveCenter = i * 0.38 + 0.2;
        const dist = Math.abs(state.chandelierWaveTimer - waveCenter);
        if (dist < 0.72) {
          waveExtra = Math.cos((dist / 0.72) * Math.PI * 0.5) * 1.45;
        }
      }
      const targetBoost = Math.max(0.55, (baseChBoost + waveExtra) * (1 - fm * 0.28));
      ch.boost += (targetBoost - ch.boost) * Math.min(1, safeDt * 6.5);
      ch.handle.setBoost(ch.boost);
      ch.handle.update(elapsed + i * 0.8);
      ch.crystalMat.emissiveIntensity = 0.35 + ch.boost * 0.45;
      ch.haloMat.opacity = Math.min(0.88, 0.25 + ch.boost * 0.28);
      ch.haloMat.color.setHex(fm > 0.5 ? 0xff7a3d : 0xffdf8c);
      const hs = 4.2 + ch.boost * 0.95;
      ch.halo.scale.set(hs, hs, 1);
    }

    // 绞盘拉环回弹与滑轮转动
    if (state.winchPull > 0.001) {
      state.winchPull = Math.max(0, state.winchPull - safeDt * 1.4);
      winchHandleGroup.position.y = 1.32 - Math.sin(state.winchPull * Math.PI) * 0.34;
      if (winchWheel) winchWheel.rotation.z += safeDt * state.winchPull * 9.5;
    } else {
      winchHandleGroup.position.y = 1.32;
    }

    // 7. 6 幅历代公爵油画肖像逐幅射灯考据高亮
    if (state.portraitIdx >= 0) {
      const activeP = portraits[state.portraitIdx];
      portraitSpotLight.position.x += (activeP.x - portraitSpotLight.position.x) * Math.min(1, safeDt * 7.5);
      portraitSpotLight.intensity += (3.8 - portraitSpotLight.intensity) * Math.min(1, safeDt * 5.0);
    }
    for (let i = 0; i < portraits.length; i++) {
      const p = portraits[i];
      const active = i === state.portraitIdx ? 1.0 : 0.0;
      p.highlight += (active - p.highlight) * Math.min(1, safeDt * 6.0);
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.2 + i);
      p.canvasMat.emissiveIntensity = 0.08 + p.highlight * 0.52 * pulse;
      p.auraMat.opacity = p.highlight * 0.42 * pulse;
      p.glowMat.opacity = 0.26 + env.nightFactor * 0.16 + p.highlight * 0.52 * pulse;
      const gs = 1.65 + p.highlight * 0.78;
      p.glowSp.scale.set(gs, gs * 1.12, 1);
    }

    // 8. 镀银骑士铠甲微晃震颤与银白流光爆闪
    if (state.knightFlash > 0.001 || state.knightShake > 0.001) {
      state.knightFlash = Math.max(0, state.knightFlash - safeDt * 0.85);
      state.knightShake = Math.max(0, state.knightShake - safeDt * 1.35);
      heroKnight.armorBody.rotation.z = Math.sin(elapsed * 38.0) * 0.055 * state.knightShake;
      heroKnight.armorBody.rotation.y = Math.cos(elapsed * 26.0) * 0.06 * state.knightShake;
      heroKnight.armorMat.emissiveIntensity = 0.06 + state.knightFlash * 1.65;
      if (heroKnight.sheenSprite) {
        heroKnight.sheenSprite.material.opacity = state.knightFlash * 0.88;
        const sc = 1.9 + (1.0 - state.knightFlash) * 1.35;
        heroKnight.sheenSprite.scale.set(sc, sc, 1);
      }
    } else {
      heroKnight.armorBody.rotation.set(0, 0, 0);
      heroKnight.armorMat.emissiveIntensity = 0.06;
      if (heroKnight.sheenSprite) heroKnight.sheenSprite.material.opacity = 0;
    }

    // 9. 家族冰蓝纹章纪念柱脉动与法阵旋转
    if (state.crestPulse > 0.001) {
      state.crestPulse = Math.max(0, state.crestPulse - safeDt * 0.65);
    }
    crestCrystalGroup.rotation.y = elapsed * (0.85 + state.crestPulse * 3.8);
    crestCrystalGroup.position.y = 2.26 + Math.sin(elapsed * 2.2) * 0.07;
    crestLight.intensity = 0.75 + env.nightFactor * 0.5 + state.crestPulse * 3.6;
    crestDecalMat.opacity = 0.14 + 0.06 * Math.sin(elapsed * 2.4) + state.crestPulse * 0.58;
    if (crestWaveRing) {
      const waveProg = 1.0 - state.crestPulse;
      const rScale = state.crestPulse > 0.01 ? (1.0 + waveProg * 3.6) : (1.0 + 0.08 * Math.sin(elapsed * 2.5));
      crestWaveRing.scale.setScalar(rScale);
      crestRingMat.opacity = state.crestPulse > 0.01 ? state.crestPulse * 0.85 : 0.35;
    }

    // 10. 挂旗微摆、门缝灯光与桌面烛苗摇曳
    const draft = 0.015 + (env.windStrength || 0.25) * 0.045 + fm * 0.05;
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      hb.group.rotation.x = Math.sin(elapsed * 1.7 + hb.phase) * draft;
    }
    for (let i = 0; i < cellarFlameCones.length; i++) {
      const cf = cellarFlameCones[i];
      cf.scale.set(
        0.9 + 0.16 * Math.sin(elapsed * 12 + i * 2.1),
        0.85 + 0.28 * Math.sin(elapsed * 14.5 + i * 1.4),
        0.9 + 0.16 * Math.cos(elapsed * 11 + i)
      );
    }
    for (let i = 0; i < doorGlowMats.length; i++) {
      const dg = doorGlowMats[i];
      const boost = 0.75 + env.nightFactor * 0.45 + env.duskFactor * 0.25;
      if (dg.baseEmissive !== undefined) dg.mat.emissiveIntensity = dg.baseEmissive * boost;
      if (dg.baseOp !== undefined) dg.mat.opacity = Math.min(0.85, dg.baseOp * boost);
    }

    // 11. 浮尘金粒、火夜上升火星与交互爆发粒子物理推进
    dustMat.opacity = Math.max(0.08, (0.48 + env.sunFactor * 0.18 + env.duskFactor * 0.16) * (1 - fm * 0.72));
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const d = dustData[i];
      d.y += d.spd * safeDt * 0.38;
      if (d.y > 8.4) d.y = 0.5;
      dArr[i * 3] = d.baseX + Math.sin(elapsed * 0.55 + d.phase) * 0.48;
      dArr[i * 3 + 1] = d.y;
      dArr[i * 3 + 2] = d.z + Math.cos(elapsed * 0.45 + d.phase) * 0.24;
    }
    dustGeo.attributes.position.needsUpdate = true;

    emberMat.opacity = fm * 0.92;
    emberPoints.visible = fm > 0.015;
    if (emberPoints.visible) {
      const eArr = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        const e = emberData[i];
        e.y += e.vy * safeDt * (0.85 + fm * 0.65);
        e.x += Math.sin(elapsed * 2.2 + e.phase) * e.sway * safeDt;
        if (e.y > 9.2) {
          e.y = 0.15 + Math.random() * 0.6;
          e.x = (Math.random() - 0.5) * 48;
          e.z = -2.8 + Math.random() * 5.6;
        }
        eArr[i * 3] = e.x;
        eArr[i * 3 + 1] = e.y;
        eArr[i * 3 + 2] = e.z;
      }
      emberGeo.attributes.position.needsUpdate = true;
    }

    // 火夜上升烟缕与壁柱壁灯暖光同步更新
    smokeMat.opacity = fm * 0.32;
    for (let i = 0; i < smokePlumes.length; i++) {
      const sm = smokePlumes[i];
      sm.sp.visible = fm > 0.02;
      if (sm.sp.visible) {
        sm.y += sm.speed * safeDt * (1.0 + fm * 0.8);
        if (sm.y > 8.9) sm.y = 0.9;
        sm.sp.position.set(sm.baseX + Math.sin(elapsed * 0.9 + sm.phase) * 0.85, sm.y, sm.z);
      }
    }
    for (let i = 0; i < sconceGlowMats.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 7.8 + i * 1.9);
      const lvl = 0.34 + env.duskFactor * 0.25 + env.nightFactor * 0.38 + fm * 0.22;
      sconceGlowMats[i].opacity = Math.min(0.88, lvl * flk);
      sconceGlowMats[i].color.setHex(fm > 0.5 ? 0xff7034 : 0xffd782);
    }

    const bArr = burstGeo.attributes.position.array;
    let anyBurst = false;
    for (let i = 0; i < burstCount; i++) {
      const p = burstState[i];
      if (p.life > 0) {
        anyBurst = true;
        p.life -= safeDt;
        p.vy -= 2.4 * safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.z += p.vz * safeDt;
        if (p.life <= 0) {
          bArr[i * 3 + 1] = -99;
        } else {
          bArr[i * 3] = p.x;
          bArr[i * 3 + 1] = p.y;
          bArr[i * 3 + 2] = p.z;
        }
      }
    }
    if (anyBurst) burstGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["hallway"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
