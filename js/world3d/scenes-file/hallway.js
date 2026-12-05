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
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["hallway"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/hallway/far.js
 * Step B 远景层专精增强 — 公爵府 · 祖先画廊长廊（hallway）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 5 扇哥特高窗与露台/中庭双法式拱门实景透窗开孔 + 深石窗框内壁（dispose 完整复原）
 * 2. 长廊后墙外侧（全弧严格 z < backWallZ - 1.2）微弧全景画幅 hallway_far.webp + 窗外露台雪瓷栏杆与冷雾远景层次
 * 3. 沿 5 扇哥特高窗及双拱门斜射入廊的多层冰蓝/暖金体积光尘（H.createSunbeamDustMotes）+ 窗外漂雪/星尘微光 + 深廊余光
 * 4. 实时响应昼夜（dawn/dusk/night）、闪电、风速、相机视差及 hallway.js「火夜记忆回响」双形态无缝切换
 */

const BACK_WALL_Z = -3.56;

// 与 hallway.js 中 5 扇哥特彩绘高窗完全对齐的精确规格
const GOTHIC_WINDOWS = [
  { x: -18.2, y: 6.7, w: 2.4, h: 3.2, theme: 'frost', az: 0.18 },
  { x: -8.6, y: 6.7, w: 2.5, h: 3.2, theme: 'cobalt', az: 0.12 },
  { x: 1.4, y: 7.15, w: 2.95, h: 3.1, theme: 'cobalt', az: 0.0 },
  { x: 11.4, y: 6.7, w: 2.5, h: 3.2, theme: 'crimson', az: -0.14 },
  { x: 19.6, y: 6.7, w: 2.35, h: 3.2, theme: 'frost', az: -0.2 },
];

// 与 hallway.js 中露台法式门(-3.6)与中庭花园大拱门(1.4)严格内缩防漏缝的拱门净口规格
const LOWER_ARCH_OPENINGS = [
  { id: 'balcony', cx: -3.6, halfW: 1.02, springY: 3.25, radius: 1.02, clipTopY: 4.32 },
  { id: 'garden', cx: 1.4, halfW: 1.3, springY: 3.55, radius: 1.3, clipTopY: 4.45 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -17.5, maxX: 17.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_far';

  // 用于 dispose() 时 100% 无损恢复 hallway.js 原始可见性与材质属性
  const restorers = [];

  // ---------------------------------------------------------------------------
  // 1. 探测 hallway.js 既有后墙、高窗玻璃与双拱门景深面，执行无损实景透窗改造
  // ---------------------------------------------------------------------------
  const found = {
    backClerestory: null,
    backDamask: null,
    backWainscot: null,
    baseboard: null,
    chairRail: null,
    chairGold: null,
    gothicPanes: [],
    vistaPlanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (gType === 'BoxGeometry' && Math.abs((params.width || 0) - 53.4) < 0.15) {
        const h = params.height || 0;
        if (Math.abs(h - 5.1) < 0.08 && Math.abs(tmpWorld.y - 7.15) < 0.1) {
          found.backClerestory = obj;
        } else if (Math.abs(h - 2.95) < 0.08 && Math.abs(tmpWorld.y - 3.125) < 0.1) {
          found.backDamask = obj;
        } else if (Math.abs(h - 1.65) < 0.08 && Math.abs(tmpWorld.y - 0.825) < 0.1) {
          found.backWainscot = obj;
        } else if (Math.abs(h - 0.32) < 0.04 && Math.abs(tmpWorld.y - 0.16) < 0.06) {
          found.baseboard = obj;
        } else if (Math.abs(h - 0.16) < 0.04 && Math.abs(tmpWorld.y - 1.68) < 0.06) {
          found.chairRail = obj;
        } else if (Math.abs(h - 0.045) < 0.02 && Math.abs(tmpWorld.y - 1.77) < 0.06) {
          found.chairGold = obj;
        }
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 5.0 &&
        Math.abs(tmpWorld.z - (-3.32)) < 0.25
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        found.vistaPlanes.push(obj);
      }
    });
  }

  // 共享深石窗框内壁与冷调建筑石材材质（由 tracker 托管）
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4dfee,
    roughness: 0.58,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealTrimGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.3,
    metalness: 0.84,
  }));
  const archGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 高窗层后墙精准开孔（保留原石墙材质与 1:1 无缝 UV 平铺，5 扇高窗全开透窗）
  if (found.backClerestory) {
    hideTemporarily(found.backClerestory);

    const wallMinX = -26.7;
    const wallWidth = 53.4;
    const wallMinY = 4.6;
    const wallHeight = 5.1;

    const clereShape = new THREE.Shape();
    clereShape.moveTo(wallMinX, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    clereShape.lineTo(wallMinX, wallMinY + wallHeight);
    clereShape.closePath();

    const revealDepth = 0.48;
    const revealCenterZ = BACK_WALL_Z - 0.04;
    const revealThick = 0.08;

    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      // 内缩 0.035m 确保孔洞边缘完全藏于哥特石框后，零侧视漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      clereShape.holes.push(hole);

      // 四周厚重石砌深窗洞内衬（避免从侧角看出单面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.08, revealDepth));
      const topGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.16, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(topGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.45, revealCenterZ);
      const botRev = new THREE.Mesh(topGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ);

      // 窗洞深处哥特尖拱石格细棂（增加前后窗格双层视差层次）
      const outerBarV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.055, openH, 0.07)),
        revealStoneMat
      );
      outerBarV.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.22);
      const outerBarH = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.07)),
        revealStoneMat
      );
      outerBarH.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.22);
      const goldTransom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.028, 0.08)),
        revealTrimGoldMat
      );
      goldTransom.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.19);

      group.add(leftRev, rightRev, topRev, botRev, outerBarV, outerBarH, goldTransom);
    }

    const clereGeo = tracker.geo(new THREE.ShapeGeometry(clereShape, 12));
    remapWallUv(clereGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原墙体材质（不交由 tracker.mat 托管，防止提前销毁 hallway.js 材质）
    const clereMesh = new THREE.Mesh(clereGeo, found.backClerestory.material);
    clereMesh.position.set(0, 0, -3.39);
    group.add(clereMesh);
  }

  // 1b. 将 5 扇哥特彩绘高窗玻璃改为半透琉璃质感，既留存钴蓝/霜白彩窗韵味又清晰透出窗外雪山玫瑰园全景
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.34;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 1c. 低层露台法式门(-3.6)与中庭花园大拱门(1.4)同步开拱透视外景，消除原护墙板腰线横穿玻璃门瑕疵
  const canOpenLowerArches = !!(found.backDamask && found.backWainscot);
  if (canOpenLowerArches) {
    hideTemporarily(found.backWainscot);
    hideTemporarily(found.backDamask);
    hideTemporarily(found.baseboard);
    hideTemporarily(found.chairRail);
    hideTemporarily(found.chairGold);

    for (let i = 0; i < found.vistaPlanes.length; i++) {
      hideTemporarily(found.vistaPlanes[i]);
    }

    // 下层护墙板 / 踢脚线 / 护墙压条 / 金边条分为 3 段实心箱体（避开 [-4.62,-2.58] 与 [0.10,2.70]）
    const lowerSpans = [
      { x0: -26.7, x1: -4.62 },
      { x0: -2.58, x1: 0.1 },
      { x0: 2.7, x1: 26.7 },
    ];
    const barDefs = [
      { src: found.backWainscot, h: 1.65, d: 0.36, y: 0.825, z: -3.55, recvShadow: true },
      { src: found.baseboard, h: 0.32, d: 0.44, y: 0.16, z: -3.5, recvShadow: false },
      { src: found.chairRail, h: 0.16, d: 0.46, y: 1.68, z: -3.48, recvShadow: false },
      { src: found.chairGold, h: 0.045, d: 0.48, y: 1.77, z: -3.47, recvShadow: false },
    ];
    for (let b = 0; b < barDefs.length; b++) {
      const def = barDefs[b];
      if (!def.src) continue;
      for (let s = 0; s < lowerSpans.length; s++) {
        const sp = lowerSpans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        if (def.recvShadow) m.receiveShadow = true;
        group.add(m);
      }
    }

    // 中层锦缎墙面（y: 1.65 -> 4.60）单轮廓精确绕开露台与花园双拱门
    const bal = LOWER_ARCH_OPENINGS[0];
    const gar = LOWER_ARCH_OPENINGS[1];
    const garClipAng = Math.asin((gar.clipTopY - gar.springY) / gar.radius);
    const garTopDx = gar.radius * Math.cos(garClipAng);

    const damaskShape = new THREE.Shape();
    damaskShape.moveTo(-26.7, 1.65);
    damaskShape.lineTo(bal.cx - bal.halfW, 1.65);
    damaskShape.lineTo(bal.cx - bal.halfW, bal.springY);
    damaskShape.absarc(bal.cx, bal.springY, bal.radius, Math.PI, 0, true);
    damaskShape.lineTo(bal.cx + bal.halfW, 1.65);
    damaskShape.lineTo(gar.cx - gar.halfW, 1.65);
    damaskShape.lineTo(gar.cx - gar.halfW, gar.springY);
    damaskShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI, Math.PI - garClipAng, true);
    damaskShape.lineTo(gar.cx + garTopDx, gar.clipTopY);
    damaskShape.absarc(gar.cx, gar.springY, gar.radius, garClipAng, 0, true);
    damaskShape.lineTo(gar.cx + gar.halfW, 1.65);
    damaskShape.lineTo(26.7, 1.65);
    damaskShape.lineTo(26.7, 4.6);
    damaskShape.lineTo(-26.7, 4.6);
    damaskShape.closePath();

    const damaskGeo = tracker.geo(new THREE.ShapeGeometry(damaskShape, 20));
    remapWallUv(damaskGeo, -26.7, 53.4, 1.65, 2.95);
    const damaskMesh = new THREE.Mesh(damaskGeo, found.backDamask.material);
    damaskMesh.position.set(0, 0, -3.41);
    damaskMesh.receiveShadow = true;
    group.add(damaskMesh);

    // 为两座拱门补建深石拱券内衬与轻透冷白琉璃反光薄层
    const archDepth = 0.48;
    const archZ = BACK_WALL_Z - 0.04;
    for (let i = 0; i < LOWER_ARCH_OPENINGS.length; i++) {
      const op = LOWER_ARCH_OPENINGS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(0.1, op.springY, archDepth));
      const jL = new THREE.Mesh(jambGeo, revealStoneMat);
      jL.position.set(op.cx - op.halfW - 0.04, op.springY * 0.5, archZ);
      const jR = new THREE.Mesh(jambGeo, revealStoneMat);
      jR.position.set(op.cx + op.halfW + 0.04, op.springY * 0.5, archZ);

      // 上半圆拱券筒壁（rotateX(-PI/2) 使弧顶严格朝向 +Y，沿 Z 轴覆盖厚墙）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(op.radius, op.radius, archDepth, 20, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.springY, archZ);

      // 拱门内极轻清透冰白玻璃薄膜，让法式铁艺窗格更有玻璃质感且丝毫不挡后方 3D 远景
      const glassPane = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(op.halfW * 2.0, op.clipTopY - 0.08)),
        archGlassSheenMat
      );
      glassPane.position.set(op.cx, (op.clipTopY + 0.08) * 0.5, -3.38);

      group.add(jL, jR, soffit, glassPane);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外远景全景画幅（严格布置于 z < backWallZ - 1.2，微弧包裹全长廊零缝隙）
  // ---------------------------------------------------------------------------
  // 几何校核：width=74, curveRadius=122 => thetaMax=0.3033 rad =>
  // 弧端前凸 deltaZ = (1 - cos(0.3033)) * 122 = 5.56m；中心放 z = -11.4 =>
  // 弧端最前处 z = -5.84 < BACK_WALL_Z - 1.2 (-4.76)，全幅零穿墙、零漏边。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/hallway_far.webp',
    fallbackType: 'manor',
    width: 74,
    height: 18.5,
    curveRadius: 122,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.52,
    parallax: 0.11,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  // R9 构图校核：height=18.5, y=5.15 => y∈[-4.10,+14.40]，确保 5 扇哥特高窗黄金露头雪山主峰与暮蓝云霞，双拱门透出庭院花阶与远山湖畔
  backdrop.group.position.set(0, 5.15, -11.4);
  group.add(backdrop.group);

  // 2b. 窗外中远景景深构件：雪瓷观景露台栏杆与霜雪玫瑰园暗影轮廓（z = -5.8 ~ -8.4，严格 < -4.76）
  // 赋予左右漫游时清晰的多层 HD-2D 真实立体视差，且高度严格低于高窗底沿（y <= 3.6），绝不遮挡高窗山谷全景
  const exteriorGardenGroup = new THREE.Group();
  exteriorGardenGroup.name = 'hallway_exterior_terrace_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f6,
    roughness: 0.55,
    metalness: 0.06,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
  }));

  // 窗外雪瓷石砌露台基座与栏杆（位于露台与中庭拱门外侧 z = -5.65，严格满足 maxZ <= -4.80 < BACK_WALL_Z - 1.2）
  const terraceFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(24.0, 0.24, 1.7)),
    extMarbleMat
  );
  terraceFloor.position.set(-1.0, -0.06, -5.65);
  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(23.6, 0.12, 0.2)),
    extMarbleMat
  );
  railTop.position.set(-1.0, 1.06, -6.1);
  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(23.6, 0.18, 0.24)),
    extMarbleMat
  );
  railBase.position.set(-1.0, 0.16, -6.1);
  exteriorGardenGroup.add(terraceFloor, railTop, railBase);

  const balusterGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.058, 0.82, 7));
  for (let bx = -11.4; bx <= 9.6; bx += 0.68) {
    const balMesh = new THREE.Mesh(balusterGeo, extMarbleMat);
    balMesh.position.set(bx, 0.62, -6.1);
    exteriorGardenGroup.add(balMesh);
  }

  // 露台石柱与柔和暖金庭院灯球（营造窗外冷蓝雪景中的暖金远灯点缀）
  const extLampHalos = [];
  const postXs = [-7.8, -4.9, -2.3, -0.2, 3.0, 6.2];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.32, 1.24, 0.32));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 1));
  for (let i = 0; i < postXs.length; i++) {
    const px = postXs[i];
    const post = new THREE.Mesh(postGeo, extMarbleMat);
    post.position.set(px, 0.66, -6.1);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, 1.42, -6.1);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf94,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 1.44, -6.05);
    halo.scale.set(1.75, 1.75, 1);
    extLampHalos.push(haloMat);
    exteriorGardenGroup.add(post, orb, halo);
  }

  // 露台外侧高精霜雪银叶庭院与雪松剪影（z = -6.8 ~ -8.4，严避双拱门中央视野让远山雪峰黄金露头）
  const swayingExteriorBoughs = [];
  const gardenSpots = [
    { x: -6.4, z: -7.5, s: 1.02, tree: true, style: 'frostBloom' },
    { x: -3.6, z: -7.9, s: 0.78, tree: false, style: 'frostBloom' },
    { x: -0.9, z: -7.6, s: 0.96, tree: true, style: 'ivy' },
    { x: 1.4, z: -8.1, s: 0.82, tree: false, style: 'frostBloom' },
    { x: 4.3, z: -7.5, s: 1.05, tree: true, style: 'frostBloom' },
    { x: 7.4, z: -7.8, s: 0.95, tree: true, style: 'ivy' },
  ];
  if (typeof H.createLayeredFoliageCluster === 'function') {
    for (let i = 0; i < gardenSpots.length; i++) {
      const sp = gardenSpots[i];
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: sp.style,
        width: 1.85 * sp.s,
        height: 1.15 * sp.s,
        depth: 1.35 * sp.s,
        layers: isSoftware ? 4 : 6,
        color: sp.style === 'ivy' ? 0xc2e2e8 : 0xeaf4ff,
        swayAmp: 0.028,
        withShadow: false,
        seed: 751 + i * 19,
      });
      bush.position.set(sp.x, 0.08, sp.z);
      exteriorGardenGroup.add(bush);
      swayingExteriorBoughs.push({ handle: bush, phase: i * 0.95, scale: 0.62 });

      // 两侧远端雪松（仅置于拱门外侧，高度 <= 3.15 绝不遮挡上层高窗与中央远山主峰）
      if (sp.tree) {
        const pine = H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style: 'snowPine',
          width: 1.55 * sp.s,
          height: 2.55 * sp.s,
          depth: 1.45 * sp.s,
          layers: isSoftware ? 5 : 7,
          color: 0xdcebf8,
          swayAmp: 0.024,
          withShadow: false,
          seed: 797 + i * 23,
        });
        pine.position.set(sp.x + 0.45, 1.38 * sp.s, sp.z - 0.65);
        exteriorGardenGroup.add(pine);
        swayingExteriorBoughs.push({ handle: pine, phase: i * 1.25 + 0.5, scale: 0.55 });
      }
    }

    // R7 增补：窗外露台随风轻摆的银叶霜花垂蔓与栏边低丛（霜白/银叶/紫藤冰蓝配调，严格位于 z = -5.42 ~ -6.38）
    const extBoughSpecs = [
      { x: -4.95, y: 3.68, z: -5.46, variant: 'vine', style: 'wisteria', w: 1.05, h: 2.05, d: 0.38, layers: 5, color: 0xdceeff, swayAmp: 0.048, seed: 811 },
      { x: -2.25, y: 3.62, z: -5.52, variant: 'vine', style: 'frostBloom', w: 1.02, h: 1.98, d: 0.38, layers: 5, color: 0xe6f2ff, swayAmp: 0.046, seed: 823 },
      { x: -0.15, y: 3.82, z: -5.44, variant: 'vine', style: 'frostBloom', w: 1.12, h: 2.18, d: 0.40, layers: 5, color: 0xeaf4ff, swayAmp: 0.05, seed: 839 },
      { x: 2.95, y: 3.82, z: -5.44, variant: 'vine', style: 'ivy', w: 1.12, h: 2.15, d: 0.40, layers: 5, color: 0xc8e4ec, swayAmp: 0.05, seed: 853 },
      { x: -4.55, y: 0.72, z: -6.32, variant: 'flowerbed', style: 'frostBloom', w: 1.25, h: 0.85, d: 0.85, layers: 5, color: 0xe8f4ff, swayAmp: 0.034, seed: 863 },
      { x: 0.35, y: 0.74, z: -6.36, variant: 'flowerbed', style: 'frostBloom', w: 1.32, h: 0.88, d: 0.88, layers: 5, color: 0xf0f8ff, swayAmp: 0.036, seed: 877 },
      { x: 2.55, y: 0.74, z: -6.36, variant: 'flowerbed', style: 'wisteria', w: 1.28, h: 0.86, d: 0.86, layers: 5, color: 0xdfe9ff, swayAmp: 0.036, seed: 887 },
    ];
    for (let i = 0; i < extBoughSpecs.length; i++) {
      const bs = extBoughSpecs[i];
      const cluster = H.createLayeredFoliageCluster(tracker, {
        variant: bs.variant,
        style: bs.style,
        width: bs.w,
        height: bs.h,
        depth: bs.d,
        layers: isSoftware ? Math.max(3, bs.layers - 1) : bs.layers,
        color: bs.color,
        swayAmp: bs.swayAmp,
        withShadow: false,
        seed: bs.seed,
      });
      cluster.position.set(bs.x, bs.y, bs.z);
      exteriorGardenGroup.add(cluster);
      swayingExteriorBoughs.push({
        handle: cluster,
        phase: i * 1.13 + 0.4,
        scale: bs.variant === 'vine' ? 1.0 : 0.72,
      });
    }
  }
  group.add(exteriorGardenGroup);

  // 2c. 窗外暮蓝薄雾 / 火夜烈焰远景过渡光幕（位于 z = -5.15，严格 < backWallZ - 1.2）
  // 日常呈现清透冰蓝远景大气薄雾，切换「火夜记忆回响」时丝滑涌现摇曳猩红火海，取代生硬切换
  const exteriorAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x93c5fd) },
      uMistOpacity: { value: 0.14 },
      uFireMix: { value: 0.0 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform float uMistOpacity;
      uniform float uFireMix;
      uniform float uLightning;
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
        // 窗外清冷大气薄雾波纹（底部与高窗中段微润）
        float drift = noise(vec2(vUv.x * 5.0 + uTime * 0.08, vUv.y * 2.8));
        float mistBand = smoothstep(0.95, 0.12, vUv.y) * (0.65 + 0.35 * drift);
        vec3 col = uMistColor;
        float alpha = mistBand * uMistOpacity;

        // 火夜回响烈焰火幕叠加（平滑过渡，零跳变）
        if (uFireMix > 0.005) {
          float n1 = noise(vec2(vUv.x * 11.0, vUv.y * 5.0 - uTime * 1.55));
          float n2 = noise(vec2(vUv.x * 21.0 + 3.7, vUv.y * 9.0 - uTime * 2.65));
          float flame = n1 * 0.64 + n2 * 0.36;
          float hFade = smoothstep(1.02, 0.08, vUv.y);
          vec3 fireCol = mix(
            vec3(0.45, 0.06, 0.04),
            vec3(0.98, 0.28, 0.06),
            clamp(flame * hFade * 1.55, 0.0, 1.0)
          );
          fireCol += vec3(1.0, 0.72, 0.22) * smoothstep(0.56, 0.9, flame * hFade);
          col = mix(col, fireCol, uFireMix);
          alpha = mix(alpha, clamp(0.32 + flame * hFade * 0.66, 0.0, 0.92), uFireMix);
        }

        if (uLightning > 0.01) {
          col += vec3(0.82, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.95, alpha + uLightning * 0.22);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const exteriorAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(54, 14.5)),
    exteriorAtmosphereMat
  );
  exteriorAtmospherePlane.position.set(0, 5.2, -5.15);
  group.add(exteriorAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 3. 远景体积窗光尘（H.createSunbeamDustMotes）、窗外漂雪星尘与深廊余光
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteDensityScale = isSoftware ? 0.68 : 1.0;

  // 3a. 沿 5 扇哥特高窗斜射走廊的多层冰蓝/暖金体积光尘束
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'crimson'
      ? [0xffdf99, 0xfff5db, 0xffc794, 0xbae6fd]
      : ws.theme === 'frost'
        ? [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x7dd3fc]
        : [0xffe9a8, 0xfff8e6, 0x93c5fd, 0xbae6fd];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 2 ? 56 : 42) * moteDensityScale),
      width: ws.w * 1.15,
      height: 5.4,
      depth: 2.8,
      colors,
      size: i === 2 ? 23 : 20,
      opacity: 0.66,
      speed: 0.28,
      seed: 301 + i * 29,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.55,
      ws.y - 2.15,
      -1.2
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.66, kind: 'interior' });
  }

  // 3b. 露台与中庭双法式拱门向廊内斜洒的冰白/淡金柔光光尘
  const lowerBeamSpecs = [
    { x: -3.6, y: 2.35, z: -1.55, w: 2.4, h: 3.6, colors: [0xbae6fd, 0xe0f2fe, 0xfff6dc], seed: 511 },
    { x: 1.4, y: 2.45, z: -1.45, w: 3.1, h: 4.0, colors: [0xffe9a8, 0xe0f2fe, 0x7dd3fc, 0xfff8e6], seed: 547 },
  ];
  for (let i = 0; i < lowerBeamSpecs.length; i++) {
    const lb = lowerBeamSpecs[i];
    const lm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(38 * moteDensityScale),
      width: lb.w,
      height: lb.h,
      depth: 2.6,
      colors: lb.colors,
      size: 19,
      opacity: 0.56,
      speed: 0.24,
      seed: lb.seed,
    });
    lm.group.position.set(lb.x, lb.y, lb.z);
    lm.group.rotation.set(0.32, 0, 0);
    group.add(lm.group);
    moteHandles.push({ handle: lm, baseOpacity: 0.56, kind: 'interior' });
  }

  // 3c. 窗外远景柔和星尘微光层（H.createSunbeamDustMotes 布置于 z = -7.8，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(110 * moteDensityScale),
    width: 46,
    height: 10.2,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff4cc, 0xc7d2fe],
    size: 26,
    opacity: 0.68,
    speed: 0.19,
    seed: 709,
  });
  extStarMotes.group.position.set(0, 5.6, -7.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 3d. 窗外远景柔和漂雪微粒系统（在 z = -5.5 ~ -9.6 之间轻盈飘落，火夜自动暖化为火星辉光）
  const snowCount = Math.round(170 * moteDensityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let seed = 14821;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 48;
    snowPos[i3 + 1] = 0.2 + nextRand() * 11.2;
    snowPos[i3 + 2] = -5.5 - nextRand() * 4.1;
    snowVel[i3] = -0.22 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.42 - nextRand() * 0.52;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe6f4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 3e. 高窗内口冷暖折射晕光与东西深廊纵深余光精灵（强化室内暖金与窗外冰蓝反差）
  const windowGlowSprites = [];
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: ws.theme === 'crimson' ? 0xffd59e : 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y, -3.48);
    sp.scale.set(ws.w * 2.15, ws.h * 1.45, 1);
    group.add(sp);
    windowGlowSprites.push({ mat: spMat, sprite: sp, theme: ws.theme, phase: i * 1.3 });
  }

  // 3f. R7 增补：5 扇哥特高窗冷暖双层体积光纱幕（在 dawn/noon/dusk/night/火夜回响 5 态下柔缓呼吸，增强光柱层次纵深）
  const volumeShaftCurtains = [];
  const shaftCurtainGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 1, 1));
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const curtainMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color(0xfff3d6) },
        uColorEdge: { value: new THREE.Color(0x93c5fd) },
        uOpacity: { value: 0.12 },
        uPhase: { value: i * 1.37 + 0.5 },
        uFireMix: { value: 0.0 },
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
        uniform vec3 uColorCore;
        uniform vec3 uColorEdge;
        uniform float uOpacity;
        uniform float uPhase;
        uniform float uFireMix;
        varying vec2 vUv;
        void main() {
          // 横向柔羽化 + 细密光柱丝缕微动
          float xDist = abs(vUv.x - 0.5) * 2.0;
          float hFade = smoothstep(1.0, 0.08, xDist);
          float vTop = smoothstep(1.0, 0.84, vUv.y);
          float vBot = smoothstep(0.0, 0.52, vUv.y);
          float rib1 = 0.72 + 0.28 * sin(vUv.x * 18.8 + uTime * 0.42 + uPhase);
          float rib2 = 0.78 + 0.22 * sin(vUv.x * 31.4 - uTime * 0.65 + uPhase * 1.7);
          float breath = 0.86 + 0.14 * sin(uTime * 1.15 + uPhase + vUv.y * 2.2);
          float fireRipple = mix(1.0, 0.82 + 0.34 * sin(uTime * 6.8 - vUv.y * 8.0 + uPhase), uFireMix);
          vec3 col = mix(uColorEdge, uColorCore, smoothstep(0.95, 0.15, xDist) * (0.45 + 0.55 * vUv.y));
          float alpha = hFade * vTop * vBot * rib1 * rib2 * breath * fireRipple * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const shaftMesh = new THREE.Mesh(shaftCurtainGeo, curtainMat);
    shaftMesh.scale.set(ws.w * 1.28, 6.45, 1);
    shaftMesh.position.set(ws.x + Math.sin(ws.az) * 1.35, ws.y - 2.32, -1.65);
    shaftMesh.rotation.set(0.49, 0, ws.az);
    shaftMesh.renderOrder = 3;
    group.add(shaftMesh);
    volumeShaftCurtains.push({ mat: curtainMat, theme: ws.theme, phase: i * 1.37 + 0.5 });
  }

  // 东西两端深廊高空漫反射余光（提升 54m 长廊纵深空气透视感）
  const corridorEndGlows = [];
  const endSpecs = [
    { x: -23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 1.4, y: 3.1, z: -4.85, sx: 5.2, sy: 5.4, col: 0x93c5fd },
    { x: -3.6, y: 2.9, z: -4.85, sx: 4.2, sy: 4.8, col: 0x93c5fd },
  ];
  for (let i = 0; i < endSpecs.length; i++) {
    const es = endSpecs[i];
    const m = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: es.col,
      transparent: true,
      opacity: i < 2 ? 0.2 : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(m);
    sp.position.set(es.x, es.y, es.z);
    sp.scale.set(es.sx, es.sy, 1);
    group.add(sp);
    corridorEndGlows.push({ mat: m, isDoorBackglow: i >= 2, phase: i * 1.7 });
  }

  // ---------------------------------------------------------------------------
  // 4. 零 GC 预分配颜色 scratch 与实时帧更新
  // ---------------------------------------------------------------------------
  const colSnowIce = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe1c4);
  const colSnowFire = new THREE.Color(0xff7838);

  const colMistDawn = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0x9f8bd6);
  const colMistNight = new THREE.Color(0x3b68b8);

  const colBackdropBaseEmissive = new THREE.Color(0xe8f1ff);
  const colBackdropFireTint = new THREE.Color(0xff7a45);
  const colBackdropFireEmissive = new THREE.Color(0xff4218);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);
  const colWinFire = new THREE.Color(0xff5222);

  const colCorridorWarm = new THREE.Color(0xffe4ad);
  const colCorridorFire = new THREE.Color(0xff5c28);

  const colShaftDawnCore = new THREE.Color(0xfff1cc);
  const colShaftDawnEdge = new THREE.Color(0x93c5fd);
  const colShaftNoonCore = new THREE.Color(0xfffcf2);
  const colShaftNoonEdge = new THREE.Color(0xdbeafe);
  const colShaftDuskCore = new THREE.Color(0xffbd7a);
  const colShaftDuskEdge = new THREE.Color(0xf9a8d4);
  const colShaftNightCore = new THREE.Color(0xbce0ff);
  const colShaftNightEdge = new THREE.Color(0x3b82f6);
  const colShaftNightCrimson = new THREE.Color(0xc084fc);
  const colShaftFireCore = new THREE.Color(0xff7e38);
  const colShaftFireEdge = new THREE.Color(0xdc2626);

  const tmpCol = new THREE.Color();
  const tmpColCore = new THREE.Color();
  const tmpColEdge = new THREE.Color();

  function sampleFireNightMix() {
    if (found.vistaPlanes.length > 0) {
      const u = found.vistaPlanes[0].material && found.vistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    if (translucentGlassMats.length > 0) {
      const b = translucentGlassMats[0].emissive.b;
      return THREE.MathUtils.clamp((1 - b) / (1 - 20 / 255), 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const fm = sampleFireNightMix();

    // 4a. 更新窗外微弧全景画幅（精准跟随玩家/镜头 X 视差 + 昼夜/火夜色调融合）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -17.5, camMeta.maxX ?? 17.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const baseEm = 0.44 + sun * 0.24 + dusk * 0.18 + night * 0.14 + lightning * 0.55;
      if (fm > 0.01) {
        const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.2);
        backdrop.material.color.lerp(colBackdropFireTint, fm * 0.72);
        backdrop.material.emissive.copy(colBackdropBaseEmissive).lerp(colBackdropFireEmissive, fm);
        backdrop.material.emissiveIntensity = baseEm * (1 - fm * 0.45) + 0.92 * flicker * fm;
      } else {
        backdrop.material.emissive.copy(colBackdropBaseEmissive);
        backdrop.material.emissiveIntensity = baseEm;
      }
    }

    // 4b. 同步高窗半透彩璃透明度（日常通透赏景，火夜微增浓郁猩红琉璃火光）
    const targetGlassOp = 0.34 + fm * 0.26;
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetGlassOp;
    }

    // 4c. 窗外远景薄雾 / 火夜烈焰过渡层
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    exteriorAtmosphereMat.uniforms.uTime.value = elapsed;
    exteriorAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorAtmosphereMat.uniforms.uMistOpacity.value =
      0.12 + (e.fogDensity || 0) * 0.26 + dusk * 0.08 + night * 0.09;
    exteriorAtmosphereMat.uniforms.uFireMix.value = fm;
    exteriorAtmosphereMat.uniforms.uLightning.value = lightning;

    // 4d. 窗外露台庭院暖灯微颤
    const lampLevel = 0.32 + dusk * 0.46 + night * 0.58 + fm * 0.24;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + i * 1.9);
      extLampHalos[i].opacity = Math.min(0.88, lampLevel * flk);
    }

    // 4d-2. R7 窗外露台银叶霜玫瑰枝影随风微摆（零每帧 GC）
    if (swayingExteriorBoughs.length > 0) {
      const boughStrength = 0.55 + wind * 1.35 + fm * 0.45;
      for (let i = 0; i < swayingExteriorBoughs.length; i++) {
        const b = swayingExteriorBoughs[i];
        b.handle.sway(elapsed + b.phase, boughStrength * b.scale);
      }
    }

    // 4e. 室内外体积光尘群（H.createSunbeamDustMotes）
    const noonWeight = THREE.MathUtils.clamp((sun - 0.55) * 2.2, 0, 1) * (1 - dusk) * (1 - night);
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = (0.72 + night * 0.45 + dusk * 0.28 + sun * 0.14) * (1 - fm * 0.35);
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          const intBreath = 0.92 + 0.08 * Math.sin(elapsed * 1.2 + i * 0.9);
          uOp.value = Math.min(0.95, uOp.value * (1.0 + noonWeight * 0.12) * intBreath * (1 - fm * 0.22));
        }
      }
    }

    // 4e-2. R7 高窗冷暖双层呼吸体积光纱（dawn / noon / dusk / night / 火夜 5 态纵深融合）
    if (volumeShaftCurtains.length > 0) {
      tmpColCore.copy(colShaftDawnCore);
      tmpColEdge.copy(colShaftDawnEdge);
      if (noonWeight > 0.01) {
        tmpColCore.lerp(colShaftNoonCore, noonWeight * 0.85);
        tmpColEdge.lerp(colShaftNoonEdge, noonWeight * 0.78);
      }
      if (dusk > 0.01) {
        tmpColCore.lerp(colShaftDuskCore, dusk * 0.88);
        tmpColEdge.lerp(colShaftDuskEdge, dusk * 0.65);
      }
      if (night > 0.01) {
        tmpColCore.lerp(colShaftNightCore, night * 0.9);
        tmpColEdge.lerp(colShaftNightEdge, night * 0.9);
      }
      if (fm > 0.01) {
        tmpColCore.lerp(colShaftFireCore, fm);
        tmpColEdge.lerp(colShaftFireEdge, fm);
      }
      const baseShaftOp = (0.095 + sun * 0.055 + noonWeight * 0.025 + dusk * 0.068 + night * 0.042 + lightning * 0.14)
        * (1 - fm * 0.35) + fm * 0.175;
      for (let i = 0; i < volumeShaftCurtains.length; i++) {
        const sc = volumeShaftCurtains[i];
        const u = sc.mat.uniforms;
        u.uTime.value = elapsed;
        u.uFireMix.value = fm;
        u.uColorCore.value.copy(tmpColCore);
        u.uColorEdge.value.copy(tmpColEdge);
        if (sc.theme === 'crimson' && night > 0.2 && fm < 0.4) {
          u.uColorEdge.value.lerp(colShaftNightCrimson, night * 0.65);
        }
        const localPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.95 + sc.phase);
        u.uOpacity.value = Math.min(0.32, baseShaftOp * localPulse);
      }
    }

    // 4f. 窗外远景漂雪（火夜时转为上升/横掠暖橙微尘）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (fm > 0.01) tmpCol.lerp(colSnowFire, fm * 0.88);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, (0.48 + night * 0.22 + dusk * 0.14 + fm * 0.22));

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.35;
    const dirY = fm > 0.5 ? -1.15 : 1.0; // 火夜热流微升，平常轻雪飘落
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.95 + ph) * 0.28) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * dirY * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.1) y = 11.4;
      else if (y > 11.5) y = 0.2;
      if (x < -24.5) x = 24.5;
      else if (x > 24.5) x = -24.5;
      if (z < -9.7) z = -5.5;
      else if (z > -5.45) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 4g. 窗洞内沿折射晕光 & 东西深廊余光呼吸动画
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.78);
    if (fm > 0.01) tmpCol.lerp(colWinFire, fm);
    const winGlowBase = 0.22 + sun * 0.12 + dusk * 0.14 + night * 0.1 + fm * 0.24 + lightning * 0.35;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.1 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.75, winGlowBase * pulse);
    }

    for (let i = 0; i < corridorEndGlows.length; i++) {
      const cg = corridorEndGlows[i];
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 1.45 + cg.phase);
      if (cg.isDoorBackglow) {
        cg.mat.color.copy(tmpCol);
        cg.mat.opacity = Math.min(0.65, (0.2 + sun * 0.1 + dusk * 0.12 + night * 0.08 + fm * 0.22) * breathe);
      } else {
        cg.mat.color.copy(colCorridorWarm).lerp(colCorridorFire, fm * 0.85);
        cg.mat.opacity = Math.min(0.45, (0.17 + dusk * 0.08 + night * 0.11 + fm * 0.14) * breathe);
      }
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
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * layers/hallway/near.js — 场景 #3「公爵府 · 祖先画廊长廊」近景框景与中景建筑精修层
 * 职责：
 *  1. 近景拱廊景深框景（z > walkBounds.maxZ + 0.5，留空中央视野）：
 *     五跨连续斜角哥特石拱廊（H.createExtrudedGothicArch）+ 皇家蓝金边天鹅绒垂坠帷幕
 *     （H.createDrapedFabricBanner）+ 上缘拱肩饰带与鎏金束带，构建 HD-2D 移轴立体前景框架。
 *  2. 中景画廊立面与地坪精修：
 *     - 后墙 5 扇彩绘高窗增补斜角哥特窗框与四叶草窗肋，5 处盲拱间增设哥特尖拱盲窗石肋；
 *     - 运用 worldTex.bumps.ashlar / marble PBR 微浮雕材质精修齿饰檐口、护墙大理石浮雕板与壁柱线脚；
 *     - 东西端墙、后墙翼段、中景柱间与近景拱柱垂挂威斯特利亚皇家蓝银霜纹章挂毯（H.createDrapedFabricBanner）；
 *     - 为 11 根壁柱、花园双柱、4 尊骑士铠甲底座、边桌、火盆、长凳、机关立柱及 48 米绯红长毯两侧
 *       补充精准接触阴影贴片（H.createContactShadowDecal）与 23 组低矮金铜压毯杆精雕配件。
 *  3. 严守只增不减、不阻挡主通道/11 出口/5 机关/NPC，所有资源归 H.createTracker() 托管。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），计入斜角倒角厚度后仍清晰避开 z=3.65 收边沿并落于 z<=5.4 地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.52, 4.32);

  // 安全克隆共享 PBR 纹理以配置独立平铺倍率，绝不污染 worldTex 共享实例
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全由 tracker 统一释放）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf6,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0deee,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e4f2,
      bumpMap: cloneRepeatMap(ashlarBump, 18, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(ashlarRough, 18, 1),
      roughness: 0.66,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f6fd,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f4,
      bumpMap: marbleBump,
      bumpScale: 0.026,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.07,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4aa52,
      roughness: 0.28,
      metalness: 0.86,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a6532,
      roughness: 0.38,
      metalness: 0.82,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.9,
    })),
    crestCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // 收集全部垂坠布料、水镜映带与银叶垂蔓句柄用于零 GC 帧更新
  const swayingFabrics = [];
  const swayingArchVines = [];
  const floorMirrors = [];
  const floorSheenMats = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 便捷接触阴影构建器（兼容 H.createContactShadowDecal 返回 Mesh 或 Group）
  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. 近景拱廊景深框景：5 跨斜角哥特石拱框 + 皇家蓝金边天鹅绒垂坠帷幕
  //    默认 hero 视角（camX=0）在 z=4.20 可见 X∈[-6.78, +6.78]，
  //    中央主跨净宽 11.2m（内缘 ±5.60m），完整留空中央长廊、吊灯、NPC 与骑士！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'hallway_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -22.06, width: 5.88 },
    { x: -12.36, width: 11.2 },
    { x: 0.0, width: 11.2 },
    { x: 12.36, width: 11.2 },
    { x: 22.06, width: 5.88 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.25,
      frameWidth: 0.56,
      depth: 0.56,
      springRatio: 0.61,
      color: 0xdce6f4,
      accentColor: 0xe6c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 跨间双联石柱接缝处增设雪瓷大理石半圆线脚、鎏金盾徽柱头与支撑托架（深度略超斜角拱倒角，零穿模）
  const coupledPierXs = [-18.54, -6.18, 6.18, 18.54];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 5.02, 0.74));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.86));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.26, 0.86));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.07, 0.9));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.8));
  const seamMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    seamShaft.position.set(px, 2.51, frontArchZ);
    const seamBase = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    seamBase.position.set(px, 0.12, frontArchZ);
    const seamCap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    seamCap.position.set(px, 5.06, frontArchZ);
    const seamGold = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    seamGold.position.set(px, 5.22, frontArchZ);
    const upperCorbel = new THREE.Mesh(seamCorbelGeo, mats.ashlarTrim);
    upperCorbel.position.set(px, 7.92, frontArchZ);
    const spandrelGem = new THREE.Mesh(seamMedallionGeo, mats.champagneGold);
    spandrelGem.position.set(px, 7.36, frontArchZ + 0.39);
    spandrelGem.scale.set(0.85, 1.35, 0.45);
    fgGroup.add(seamShaft, seamBase, seamCap, seamGold, upperCorbel, spandrelGem);
  });

  // 前景顶部连续哥特拱肩檐口横梁，严丝合缝衔接到 y=9.6 穹顶天花（高仰角亦无悬空）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.4, 1.38, 0.72)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 8.91, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.5, 0.08, 0.78)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.21, frontArchZ);
  const fgCrownCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.6, 0.2, 0.84)), mats.ashlarTrim);
  fgCrownCornice.position.set(0, 9.48, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrownCornice);

  // 前景皇家蓝金边天鹅绒垂坠束腰帷幕（贴合拱柱内缘，左右框景并留出完整中央视线）
  const fgCurtainConfigs = [
    { x: -19.52, w: 0.96, side: 1, phase: 0.4 },
    { x: -17.64, w: 1.0, side: -1, phase: 1.1 },
    { x: -7.08, w: 1.0, side: 1, phase: 1.9 },
    { x: -5.42, w: 0.98, side: -1, phase: 2.5 }, // hero 左侧主前景帷幕（内缘 -4.93，完整让出贝蒂 -4.59）
    { x: 5.42, w: 0.98, side: 1, phase: 3.2 },   // hero 右侧主前景帷幕
    { x: 7.08, w: 1.0, side: -1, phase: 3.9 },
    { x: 17.64, w: 1.0, side: 1, phase: 4.6 },
    { x: 19.52, w: 0.96, side: -1, phase: 5.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.026, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));
  const fgCurtainZ = frontArchZ - 0.52; // z = 3.80，紧贴前景拱内侧且避开石柱倒角（3.965），底边高于 frontCurb(y=0.24)

  fgCurtainConfigs.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.06,
      primaryColor: '#133e99',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.86, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.72);

    // 束腰鎏金绳结环与垂穗，强化宫廷天鹅绒帷幕质感
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.22, 0.58, 1.0);
    tieRing.position.set(cc.x, 2.24, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.34, 2.24, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.34, 2.04, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // 上缘拱肩斜挂皇家蓝金边天鹅绒垂幔（点缀三主跨左上/右上景深角，绝不遮挡中央吊灯与高窗）
  [-12.36, 0.0, 12.36].forEach((bayX, bi) => {
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.72,
        height: 0.76,
        primaryColor: '#133e99',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * 4.58, 6.66, frontArchZ - 0.48);
      swag.rotation.z = side * 0.44;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.6 + (side > 0 ? 0.7 : 0.0), 0.35);
    });
  });

  // =========================================================================
  // 2. 中景后墙立面精修：斜角哥特窗肋 + 盲拱石肋 + PBR ashlar/marble 浮雕线脚
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'hallway_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 5 扇哥特彩绘高窗增补斜角哥特石框与四叶草窗肋（位于 z=-3.14，立体凌驾于彩绘玻璃 z=-3.32 之前）
  const clerestoryWindowFrames = [
    { x: -18.2, y: 5.1, w: 2.36, h: 3.82 },
    { x: -8.6, y: 5.1, w: 2.46, h: 3.82 },
    { x: 1.4, y: 5.6, w: 2.9, h: 3.48 },
    { x: 11.4, y: 5.1, w: 2.46, h: 3.82 },
    { x: 19.6, y: 5.1, w: 2.32, h: 3.82 },
  ];

  clerestoryWindowFrames.forEach((wf) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.19,
      depth: 0.18,
      springRatio: 0.54,
      color: 0xdfe9f6,
      accentColor: 0xe6c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, -3.14);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与暗金托条
    const sillTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.62, 0.11, 0.32)),
      mats.ashlarTrim
    );
    sillTrim.position.set(wf.x, wf.y - 0.08, -3.14);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.68, 0.036, 0.35)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.15, -3.13);
    midFacadeGroup.add(sillTrim, sillGold);
  });

  // 2b. 后墙 5 处高墙盲拱间增补浅浮雕哥特尖拱盲窗肋（嵌于 z=-3.33，退让于 z=-3.05 现有挂旗之后）
  const blindBaySpecs = [
    { x: -22.0, w: 3.05, h: 3.82 },
    { x: -13.5, w: 3.35, h: 3.82 },
    { x: -3.6, w: 3.55, h: 3.82 },
    { x: 6.4, w: 3.55, h: 3.82 },
    { x: 15.9, w: 3.05, h: 3.82 },
  ];

  blindBaySpecs.forEach((bb) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.17,
      depth: 0.11,
      springRatio: 0.56,
      color: 0xd4e0ef,
      accentColor: 0xdcb86a,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(bb.x, 4.74, -3.33);
    midFacadeGroup.add(blindArch);
  });

  // 2c. 中檐与顶檐下方哥特石雕齿饰（ashlar PBR 微浮雕，InstancedMesh 高效单批次渲染）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.15, 0.18));
    const lowerXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.64) {
      // 避开中央花园拱门拱顶、露台与礼拜堂较高牌匾区域，杜绝穿模
      if (dx > -4.65 && dx < -2.55) continue;
      if (dx > -0.35 && dx < 3.15) continue;
      if (dx > 5.0 && dx < 7.8) continue;
      lowerXs.push(dx);
    }
    const upperXs = [];
    for (let dx = -25.0; dx <= 25.0; dx += 0.62) {
      upperXs.push(dx);
    }

    const totalDentils = lowerXs.length + upperXs.length;
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, totalDentils);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < lowerXs.length; i++) {
      dummy.position.set(lowerXs[i], 4.41, -3.26);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(idx++, dummy.matrix);
    }
    for (let i = 0; i < upperXs.length; i++) {
      dummy.position.set(upperXs[i], 8.92, -3.19);
      dummy.scale.set(1.05, 1.15, 1.15);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(idx++, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. 护墙板大理石浮雕框线（worldTex.bumps.marble PBR 微浮雕）与壁柱斜角石肋精修
  const dadoPanelXs = [
    { x: -23.0, w: 1.24 },
    { x: -21.4, w: 1.38 },
    { x: -15.9, w: 1.46 },
    { x: -11.1, w: 1.46 },
    { x: -6.1, w: 1.46 },
    { x: -1.1, w: 1.46 },
    { x: 8.9, w: 1.46 },
    { x: 13.7, w: 1.46 },
    { x: 24.25, w: 1.48 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanelXs.forEach((dp) => {
    const outerBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w, 1.02, 0.042)),
      mats.marblePlinth
    );
    outerBead.position.set(dp.x, 0.97, -3.352);
    const innerSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.84, 0.052)),
      mats.marbleRelief
    );
    innerSlab.position.set(dp.x, 0.97, -3.346);
    midFacadeGroup.add(outerBead, innerSlab);

    // 四角细金铆钉呼应贵族护墙浮雕工艺
    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.34], [hx, 0.34], [-hx, -0.34], [hx, -0.34]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(dp.x + ox, 0.97 + oy, -3.314);
      midFacadeGroup.add(pin);
    });
  });

  // 5 根实心主壁柱增补大理石底座台沿、两侧细哥特石肋与石雕托架
  const fullPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
  const marbleBaseCollarGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.14, 0.44));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 4.18, 8));
  const corbelScrollGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.28, 0.48));

  fullPilasterXs.forEach((px) => {
    const collar = new THREE.Mesh(marbleBaseCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, -3.28);
    const ribL = new THREE.Mesh(fluteRibGeo, mats.ashlarRelief);
    ribL.position.set(px - 0.18, 2.52, -3.23);
    const ribR = new THREE.Mesh(fluteRibGeo, mats.ashlarRelief);
    ribR.position.set(px + 0.18, 2.52, -3.23);
    const corbelScroll = new THREE.Mesh(corbelScrollGeo, mats.ashlarTrim);
    corbelScroll.position.set(px, 5.36, -3.24);
    midFacadeGroup.add(collar, ribL, ribR, corbelScroll);
  });

  // 6 处肖像/纹章双柱壁龛增补大理石柱脚与顶部哥特浮雕檐饰（位于画框射灯之上 y=4.44）
  const portraitPierXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
  const twinFootGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.28, 0.3));
  const hoodBeamGeo = tracker.geo(new THREE.BoxGeometry(1.96, 0.1, 0.24));
  const hoodGoldGeo = tracker.geo(new THREE.BoxGeometry(1.98, 0.032, 0.26));

  portraitPierXs.forEach((px) => {
    [-0.92, 0.92].forEach((ox) => {
      const foot = new THREE.Mesh(twinFootGeo, mats.marblePlinth);
      foot.position.set(px + ox, 0.14, -3.31);
      midFacadeGroup.add(foot);
    });
    const hood = new THREE.Mesh(hoodBeamGeo, mats.ashlarRelief);
    hood.position.set(px, 4.44, -3.31);
    const hoodGold = new THREE.Mesh(hoodGoldGeo, mats.champagneGold);
    hoodGold.position.set(px, 4.38, -3.29);
    midFacadeGroup.add(hood, hoodGold);
  });

  // 2e. R6 增补：5 根实心主壁柱柱头鎏金纹章壁饰 + 双法式拱门柱肩精致小型银叶霜花垂蔓花环（严避油画、高窗与门牌）
  {
    const crestBackGeo = tracker.geo(new THREE.OctahedronGeometry(0.26, 0));
    const crestRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.026, 8, 18));
    const crestGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    const laurelArcGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 6, 16, Math.PI * 0.72));

    fullPilasterXs.forEach((px) => {
      const og = new THREE.Group();
      og.position.set(px, 5.66, -2.86);

      const shield = new THREE.Mesh(crestBackGeo, mats.gildedBrass);
      shield.scale.set(0.92, 1.24, 0.26);
      const ring = new THREE.Mesh(crestRingGeo, mats.champagneGold);
      ring.scale.set(0.95, 1.15, 0.5);
      ring.position.z = 0.04;
      const gem = new THREE.Mesh(crestGemGeo, mats.crestCrystal);
      gem.scale.set(0.85, 1.25, 0.55);
      gem.position.z = 0.07;

      const laurelL = new THREE.Mesh(laurelArcGeo, mats.champagneGold);
      laurelL.position.set(-0.04, -0.02, 0.03);
      laurelL.rotation.z = Math.PI * 0.64;
      const laurelR = new THREE.Mesh(laurelArcGeo, mats.champagneGold);
      laurelR.position.set(0.04, -0.02, 0.03);
      laurelR.rotation.z = -Math.PI * 0.36;

      og.add(shield, ring, gem, laurelL, laurelR);
      midFacadeGroup.add(og);
    });

    // 两扇法式拱门（balcony x=-3.6 / garden x=1.4）柱头外肩精致银叶霜花垂蔓（霜白/银叶青，绝不碰相邻油画及高窗）
    const archVineSpecs = [
      { x: -4.88, y: 4.18, z: -3.02, style: 'frostBloom', color: 0xdcf0ff, w: 0.54, h: 0.88, seed: 311 },
      { x: -2.32, y: 4.18, z: -3.02, style: 'ivy', color: 0xc2e2e8, w: 0.54, h: 0.88, seed: 317 },
      { x: -0.22, y: 4.30, z: -2.94, style: 'frostBloom', color: 0xe6f4ff, w: 0.62, h: 1.02, seed: 331 },
      { x: 3.02, y: 4.30, z: -2.94, style: 'ivy', color: 0xc8e6ec, w: 0.62, h: 1.02, seed: 337 },
    ];
    const vineBracketGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.018, 6, 14, Math.PI));
    const vineRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));

    if (typeof H.createLayeredFoliageCluster === 'function') {
      for (let i = 0; i < archVineSpecs.length; i++) {
        const av = archVineSpecs[i];
        const vine = H.createLayeredFoliageCluster(tracker, {
          variant: 'vine',
          style: av.style,
          width: av.w,
          height: av.h,
          depth: 0.24,
          layers: isSoftware ? 3 : 4,
          color: av.color,
          swayAmp: 0.024,
          withShadow: false,
          seed: av.seed,
        });
        vine.position.set(av.x, av.y, av.z);
        midFacadeGroup.add(vine);
        swayingArchVines.push({ handle: vine, phase: i * 1.35 + 0.5 });

        // 鎏金半环花环扣托
        const brk = new THREE.Mesh(vineBracketGeo, mats.champagneGold);
        brk.position.set(av.x, av.y + 0.02, av.z + 0.04);
        const ros = new THREE.Mesh(vineRosetteGeo, mats.gildedBrass);
        ros.position.set(av.x, av.y + 0.10, av.z + 0.06);
        midFacadeGroup.add(brk, ros);
      }
    }
  }

  // =========================================================================
  // 3. 威斯特利亚皇家蓝银霜纹章挂毯（东西端墙 + 后墙翼段 + 柱间高窗侧 + 近景拱柱）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'hallway_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西端墙（育婴室两侧 + 拱顶中央家族盾徽旗）
    { x: -25.34, y: 3.55, z: -2.25, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.46, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 0.2 },
    { x: -25.34, y: 3.55, z: 2.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.46, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 0.9 },
    { x: -25.34, y: 7.15, z: 0.2, rotY: Math.PI * 0.5, style: 'banner', w: 1.42, h: 2.6, primary: '#1344ba', accent: '#e8c776', emblem: 'crest', pleats: 3, fold: 0.07, phase: 1.5 },

    // 东端墙（地下酒窖两侧避让壁挂火把 + 拱顶中央家族盾徽旗）
    { x: 25.34, y: 3.55, z: -2.05, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.48, h: 3.15, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.085, phase: 2.1 },
    { x: 25.34, y: 3.65, z: 3.02, rotY: -Math.PI * 0.5, style: 'banner', w: 0.88, h: 2.95, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.07, phase: 2.7 },
    { x: 25.34, y: 7.15, z: 1.1, rotY: -Math.PI * 0.5, style: 'banner', w: 1.42, h: 2.6, primary: '#1344ba', accent: '#e8c776', emblem: 'crest', pleats: 3, fold: 0.07, phase: 3.3 },

    // 后墙东西翼空墙段：大幅威斯特利亚银霜纹章挂毯
    { x: -23.0, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.12, h: 2.55, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.075, phase: 0.6 },
    { x: 24.25, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.4, h: 2.68, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.08, phase: 1.3 },

    // 后墙中景柱间（高墙盲拱左右成对垂挂，精准退让现有中心挂旗与壁柱）
    { x: -14.85, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.5 },
    { x: -12.35, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.2 },
    { x: -4.95, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.8 },
    { x: -2.25, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 2.4 },
    { x: 5.05, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.1 },
    { x: 7.75, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.68, h: 2.06, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.7 },
    { x: 14.75, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.66, h: 2.04, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.3 },
    { x: 17.25, y: 6.85, z: -3.14, rotY: 0, style: 'banner', w: 0.66, h: 2.04, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.9 },

    // 近景双联石柱高处仪仗吊旗（与柱身齐平不占通道视野，净空避开石柱倒角）
    { x: -18.54, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.8 },
    { x: -6.18, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 2.0 },
    { x: 6.18, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 3.4 },
    { x: 18.54, y: 6.32, z: frontArchZ - 0.48, rotY: 0, style: 'banner', w: 0.72, h: 1.98, primary: '#1658eb', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 4.7 },
  ];

  tapestrySpecs.forEach((ts) => {
    const tap = H.createDrapedFabricBanner(tracker, {
      style: ts.style,
      width: ts.w,
      height: ts.h,
      primaryColor: ts.primary,
      accentColor: ts.accent,
      emblem: ts.emblem,
      pleats: ts.pleats,
      foldDepth: ts.fold,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.45 : 0.65);
  });

  // =========================================================================
  // 4. 精准接触阴影贴片（H.createContactShadowDecal）：彻底消除室内漂浮感
  // =========================================================================

  // 4a. 全部 11 组后墙壁柱底部接触阴影
  fullPilasterXs.forEach((px) => {
    addContactShadow(px, -3.1, 1.18, 0.96, 0.42, { shape: 'rect', y: 0.009 });
  });
  portraitPierXs.forEach((px) => {
    addContactShadow(px - 0.92, -3.18, 0.56, 0.7, 0.36, { shape: 'rect', y: 0.009 });
    addContactShadow(px + 0.92, -3.18, 0.56, 0.7, 0.36, { shape: 'rect', y: 0.009 });
  });

  // 4b. 中央花园大拱门科林斯双石柱、盆栽银叶蕨与石门阶接触阴影
  addContactShadow(-0.16, -3.16, 1.08, 1.08, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(2.96, -3.16, 1.08, 1.08, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(-0.52, -2.76, 0.9, 0.9, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(3.32, -2.76, 0.9, 0.9, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(1.4, -2.95, 3.96, 1.04, 0.34, { shape: 'rect', y: 0.007 });

  // 4c. 4 尊镀银全身骑士铠甲底座（外层方座软影 + 内层深色咬地核心影）
  const knightSpecs = [
    { x: -23.2, z: -2.35, rotY: 0.32 },
    { x: -4.2, z: 2.38, rotY: Math.PI - 0.25 },
    { x: 4.72, z: 1.62, rotY: -Math.PI * 0.72 },
    { x: 18.1, z: -2.35, rotY: -0.25 },
  ];
  knightSpecs.forEach((kn) => {
    addContactShadow(kn.x, kn.z, 1.56, 1.56, 0.46, { shape: 'rect', y: 0.009, rotY: kn.rotY });
    addContactShadow(kn.x, kn.z, 1.08, 1.08, 0.34, { shape: 'oval', y: 0.011 });
  });

  // 4d. 5 张肖像边桌、6 尊青铜火盆、2 张贵宾天鹅绒长凳与 3 处机关立柱底座接触阴影
  [-21.4, -11.1, -6.1, 8.9, 13.7].forEach((tx) => {
    addContactShadow(tx, -2.92, 1.88, 0.98, 0.4, { shape: 'rect', y: 0.009 });
  });

  [
    { x: -1.1, z: 2.28, s: 1.0 },
    { x: -1.1, z: -2.62, s: 1.06 },
    { x: -15.2, z: -2.62, s: 0.85 },
    { x: -6.9, z: -2.62, s: 0.85 },
    { x: 8.0, z: -2.62, s: 0.85 },
    { x: 14.8, z: -2.62, s: 0.85 },
  ].forEach((br) => {
    addContactShadow(br.x, br.z, 1.38 * br.s, 1.38 * br.s, 0.44, { shape: 'oval', y: 0.009 });
  });

  [-21.0, 14.2].forEach((bx) => {
    addContactShadow(bx, 2.42, 2.58, 1.12, 0.44, { shape: 'rect', y: 0.009 });
  });

  addContactShadow(-10.15, 1.58, 1.02, 1.02, 0.42, { shape: 'oval', y: 0.009, rotY: -0.35 });
  addContactShadow(9.75, 1.65, 1.06, 1.06, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-16.85, 1.72, 1.36, 1.36, 0.42, { shape: 'oval', y: 0.009 });

  // 4e. 近景拱廊双联石柱增强接地阴影 + 前后墙脚与 48 米绯红长毯两侧柔和咬地影带
  [-25.3, -18.54, -6.18, 6.18, 18.54, 25.3].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.86, 1.24, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 绯红长毯（x∈[-24,24], z∈[-1.18,+1.28]）两侧连续分段接触阴影 + 两端流苏落地影
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -1.27, 6.35, 0.42, 0.34, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.37, 6.35, 0.42, 0.34, { shape: 'rect', y: 0.007 });
    // 前景石收边沿内侧与后墙踢脚线阴影带
    addContactShadow(segX, 3.42, 6.6, 0.34, 0.26, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, -3.22, 6.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-24.22, 0.05, 0.68, 2.76, 0.32, { shape: 'rect', y: 0.007 });
  addContactShadow(24.22, 0.05, 0.68, 2.76, 0.32, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4f. R6 增补：拱门内侧微水汽镜面反射高光带 + 抛光雪瓷大理石窗光映带
  //     严格避开绯红长毯（z∈[-1.46, +1.56]含压毯杆尾饰），零挡人零穿模
  // =========================================================================
  if (typeof H.createWetPuddleMirror === 'function') {
    const dewSpecs = [
      // 星夜观景露台法式拱门内侧清晨霜露微镜（含湿边与谐波轮廓仍严格 z <= -1.78）
      { x: -3.60, z: -2.36, rx: 0.98, rz: 0.34, color: 0xbddbf8, opacity: 0.44, seed: 31 },
      // 中庭花园大拱门内侧微水汽抛光映带（含湿边与谐波轮廓仍严格 z <= -1.68）
      { x: 1.40, z: -2.24, rx: 1.26, rz: 0.34, color: 0xcbe6fb, opacity: 0.46, seed: 47 },
    ];
    for (let i = 0; i < dewSpecs.length; i++) {
      const ds = dewSpecs[i];
      const puddle = H.createWetPuddleMirror(tracker, {
        radiusX: ds.rx,
        radiusZ: ds.rz,
        color: ds.color,
        opacity: ds.opacity,
        seed: ds.seed,
        ripples: true,
        alwaysRipple: false,
        y: 0.011,
      });
      puddle.position.set(ds.x, 0, ds.z);
      group.add(puddle);
      floorMirrors.push(puddle);
    }
  }

  // 抛光雪瓷大理石窗光斜映高光带（长毯南侧对应双拱门透光落地处 z≈1.90，宽 0.44m，严格 z∈[1.68,2.12] 严避长毯与前方家具）
  {
    let sheenTex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 128;
      const sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 128);
      const rg = sg.createRadialGradient(128, 64, 10, 128, 64, 122);
      rg.addColorStop(0.0, 'rgba(235, 246, 255, 0.85)');
      rg.addColorStop(0.42, 'rgba(186, 224, 254, 0.42)');
      rg.addColorStop(0.78, 'rgba(255, 240, 200, 0.14)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sg.fillStyle = rg;
      sg.fillRect(0, 0, 256, 128);
      // 模拟大理石接缝处微光反射断层
      sg.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      sg.lineWidth = 1.5;
      sg.beginPath();
      sg.moveTo(42, 64);
      sg.lineTo(214, 64);
      sg.stroke();
      sheenTex = new THREE.CanvasTexture(sc);
      if ('SRGBColorSpace' in THREE) sheenTex.colorSpace = THREE.SRGBColorSpace;
      sheenTex.needsUpdate = true;
      tracker.tex(sheenTex);
    }
    const sheenGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0));
    sheenGeo.rotateX(-Math.PI * 0.5);
    const sheenSpots = [
      { x: -3.55, z: 1.92, w: 2.20, d: 0.44, baseOp: 0.24 },
      { x: 1.40, z: 1.90, w: 2.68, d: 0.44, baseOp: 0.28 },
    ];
    for (let i = 0; i < sheenSpots.length; i++) {
      const ss = sheenSpots[i];
      const sm = tracker.mat(new THREE.MeshBasicMaterial({
        map: sheenTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: ss.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(sheenGeo, sm);
      mesh.position.set(ss.x, 0.012, ss.z);
      mesh.scale.set(ss.w, 1, ss.d);
      mesh.renderOrder = 2;
      group.add(mesh);
      floorSheenMats.push({ mat: sm, baseOp: ss.baseOp, phase: i * 1.4 });
    }
  }

  // =========================================================================
  // 4g. R6 增补：东西端廊口典雅石雕护脚座（贴靠端墙角落 |x|=24.86 > walkBounds 24.0）与精细接触阴影
  // =========================================================================
  {
    const bollardGroup = new THREE.Group();
    bollardGroup.name = 'hallway_near_end_stone_bollards';
    group.add(bollardGroup);

    const bollardProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.21, 0.08),
      new THREE.Vector2(0.165, 0.13),
      new THREE.Vector2(0.135, 0.20),
      new THREE.Vector2(0.125, 0.46),
      new THREE.Vector2(0.155, 0.54),
      new THREE.Vector2(0.185, 0.61),
      new THREE.Vector2(0.145, 0.66),
      new THREE.Vector2(0.095, 0.69),
      new THREE.Vector2(0.002, 0.70),
    ];
    const bollardLatheGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 16));
    const bollardPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.10, 0.46));
    const bollardRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.014, 8, 18));
    bollardRingGeo.rotateX(Math.PI * 0.5);
    const bollardOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 1));

    // 严格置于育婴室拱门(-25.42, z=0.2)与地下酒窖拱门(+25.44, z=1.1)门框外侧墙角，零阻塞
    const bollardCoords = [
      { x: -24.86, z: -1.58 },
      { x: -24.86, z: 1.98 },
      { x: 24.86, z: -0.78 },
      { x: 24.86, z: 2.74 },
    ];
    for (let i = 0; i < bollardCoords.length; i++) {
      const bc = bollardCoords[i];
      const bg = new THREE.Group();
      bg.position.set(bc.x, 0, bc.z);

      const plinth = new THREE.Mesh(bollardPlinthGeo, mats.marblePlinth);
      plinth.position.y = 0.05;
      const body = new THREE.Mesh(bollardLatheGeo, mats.marbleRelief);
      body.position.y = 0.08;
      body.castShadow = true;
      const midRing = new THREE.Mesh(bollardRingGeo, mats.champagneGold);
      midRing.position.y = 0.38;
      const topRing = new THREE.Mesh(bollardRingGeo, mats.gildedBrass);
      topRing.scale.setScalar(1.18);
      topRing.position.y = 0.68;
      const orb = new THREE.Mesh(bollardOrbGeo, mats.crestCrystal);
      orb.position.y = 0.84;

      bg.add(plinth, body, midRing, topRing, orb);
      bollardGroup.add(bg);

      // 双层精细接地阴影（方座软影 + 核心咬地影）
      addContactShadow(bc.x, bc.z, 0.72, 0.72, 0.44, { shape: 'rect', y: 0.009 });
      addContactShadow(bc.x, bc.z, 0.52, 0.52, 0.30, { shape: 'oval', y: 0.011 });
    }
  }

  // =========================================================================
  // 5. 低矮金铜压毯杆精雕配件（23 组压毯站：增补中段/端头压杆 + 全部 U 型地锚卡扣、车制橡果尾饰与鎏金套环）
  //    所有五金最高仅 y <= 0.058m，既呈现殿堂级近景细节又绝不绊脚挡人！
  // =========================================================================
  const carpetRodGroup = new THREE.Group();
  carpetRodGroup.name = 'hallway_near_carpet_brass_rods';
  group.add(carpetRodGroup);

  // 既有压杆位于 rx = -22..+22 步长 4.4（共 11 根）；在中间步长（±2.2 偏移）与两端流苏边增补 12 根压杆
  const newRodXs = [-23.85, -19.8, -15.4, -11.0, -6.6, -2.2, 2.2, 6.6, 11.0, 15.4, 19.8, 23.85];
  const allRodXs = [];
  for (let rx = -22; rx <= 22.01; rx += 4.4) allRodXs.push(Number(rx.toFixed(2)));
  for (let i = 0; i < newRodXs.length; i++) allRodXs.push(newRodXs[i]);

  // 5a. 新增 12 根低矮金铜圆柱压毯杆（InstancedMesh）
  const newBarGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.62, 10));
  newBarGeo.rotateX(Math.PI * 0.5);
  const newBarInst = new THREE.InstancedMesh(newBarGeo, mats.gildedBrass, newRodXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < newRodXs.length; i++) {
    dummy.position.set(newRodXs[i], 0.035, 0.05);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    newBarInst.setMatrixAt(i, dummy.matrix);
  }
  newBarInst.instanceMatrix.needsUpdate = true;
  carpetRodGroup.add(newBarInst);

  // 5b. 全部 23 组压毯杆两端：青铜地锚底板 + 鎏金 U 型卡环 + 车制橡果金铜尾饰 + 锚固铆钉 + 杆身珠环
  const endCount = allRodXs.length * 2;
  const bracketBaseGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.024, 0.13));
  const bracketEyeGeo = tracker.geo(new THREE.TorusGeometry(0.031, 0.01, 8, 14));
  const finialProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.016),
    new THREE.Vector2(0.038, 0.042),
    new THREE.Vector2(0.032, 0.072),
    new THREE.Vector2(0.016, 0.098),
    new THREE.Vector2(0.002, 0.118),
  ];
  const finialGeo = tracker.geo(new THREE.LatheGeometry(finialProfile, 10));
  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.012, 6));
  const collarGeo = tracker.geo(new THREE.TorusGeometry(0.027, 0.007, 6, 12));

  const bracketBaseInst = new THREE.InstancedMesh(bracketBaseGeo, mats.antiqueBronze, endCount);
  const bracketEyeInst = new THREE.InstancedMesh(bracketEyeGeo, mats.champagneGold, endCount);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, endCount);
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.champagneGold, endCount * 2);
  const collarInst = new THREE.InstancedMesh(collarGeo, mats.champagneGold, allRodXs.length * 3);

  let eIdx = 0;
  let bIdx = 0;
  let cIdx = 0;
  const endSides = [
    { zClamp: -1.245, zFinial: -1.305, finRotX: -Math.PI * 0.5 },
    { zClamp: 1.345, zFinial: 1.405, finRotX: Math.PI * 0.5 },
  ];
  const collarZs = [-0.68, 0.05, 0.78];

  for (let i = 0; i < allRodXs.length; i++) {
    const rx = allRodXs[i];
    for (let s = 0; s < endSides.length; s++) {
      const es = endSides[s];
      // 青铜锚座底板
      dummy.position.set(rx, 0.014, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bracketBaseInst.setMatrixAt(eIdx, dummy.matrix);

      // 鎏金压杆卡环（环绕沿 Z 轴的压毯杆）
      dummy.position.set(rx, 0.036, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bracketEyeInst.setMatrixAt(eIdx, dummy.matrix);

      // 车制金铜橡果尾饰（朝地毯外侧伸出）
      dummy.position.set(rx, 0.035, es.zFinial);
      dummy.rotation.set(es.finRotX, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);

      // 左右两枚鎏金锚固圆头钉
      dummy.position.set(rx - 0.036, 0.029, es.zClamp);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, dummy.matrix);

      dummy.position.set(rx + 0.036, 0.029, es.zClamp);
      dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, dummy.matrix);

      eIdx++;
    }

    // 压杆身三处珠节鎏金套环
    for (let c = 0; c < collarZs.length; c++) {
      dummy.position.set(rx, 0.035, collarZs[c]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }

  bracketBaseInst.instanceMatrix.needsUpdate = true;
  bracketEyeInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  boltInst.instanceMatrix.needsUpdate = true;
  collarInst.instanceMatrix.needsUpdate = true;
  carpetRodGroup.add(bracketBaseInst, bracketEyeInst, finialInst, boltInst, collarInst);

  // =========================================================================
  // 帧更新：零 GC 室内微风帷幕、纹章挂毯、拱门银叶垂蔓与地坪水镜律动
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  const sheenColDawn = new THREE.Color(0xdbeafe);
  const sheenColDusk = new THREE.Color(0xffd7b0);
  const sheenColNight = new THREE.Color(0x7dd3fc);
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.38;
    const n = swayingFabrics.length;

    // 软渲染环境下隔帧分批更新布料顶点，首帧全量同步确保静帧截图垂褶饱满
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 拱门柱肩小型银叶霜花垂蔓微摆
    for (let i = 0; i < swayingArchVines.length; i++) {
      const av = swayingArchVines[i];
      av.handle.sway(elapsed + av.phase, 0.45 + rawWind * 0.85);
    }

    // 拱门内侧微水汽镜面 & 抛光大理石窗光映带昼夜同步
    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env || null);
    }
    if (floorSheenMats.length > 0) {
      const sun = env && env.sunFactor ? env.sunFactor : 0;
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      for (let i = 0; i < floorSheenMats.length; i++) {
        const item = floorSheenMats[i];
        item.mat.color.copy(sheenColDawn);
        if (dusk > 0.01) item.mat.color.lerp(sheenColDusk, dusk * 0.72);
        if (night > 0.01) item.mat.color.lerp(sheenColNight, night * 0.78);
        const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.15 + item.phase);
        const lum = 0.72 + sun * 0.38 + dusk * 0.26 + night * 0.12;
        item.mat.opacity = Math.min(0.42, item.baseOp * lum * breathe);
      }
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingArchVines.length = 0;
    floorMirrors.length = 0;
    floorSheenMats.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/hallway/props.js
 * Step B 试点 · hallway（公爵府 · 祖先画廊长廊）细致物品景与贵族器物增强层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 enhanceProps(THREE, ctx, built)
 * - 只增不减，严禁遮挡 walkBounds 通道、11 处传送门及既有 5 处微交互
 * - 每件落地摆件下方均配置 H.createContactShadowDecal 接触阴影
 * - 全部几何体 / 材质 / 贴图由 H.createTracker() 托管并于 dispose() 彻底释放
 */

const GENEALOGY_NOTES = [
  '翻开家谱手稿：泛黄羊皮纸上以皇家蓝墨水抄录着维斯特利亚历代承袭——“希尔维亚”一行旁，父亲以细银笔悄悄添了句“愿此生安稳无忧”。',
  '指尖掠过冰晶铜书签与尚带余温的雪瓷银边红茶：茶壶里泡着后园晒干的薄荷白花茶。若能一直这样慢悠悠地喝着下午茶度日，那该有多好呀。',
  '细读家谱夹页里的泛黄批注：原来维斯特利亚的冰系魔力不只用于北境守疆，先祖们也常在盛夏悄悄用它冰镇红茶与甜点……这点倒是深得我心。',
];

const DUCHESS_NOTES = [
  '端详巴洛克描金画框中的初代冰系女爵：画中人银发如雪、眉目沉静，执凝霜权杖立于北境冰原之前——暖金画灯映照下，竟与镜中的自己有几分神似。',
  '俯身细读画架铜牌铭文：“与其炫耀毁城之威，不如以霜雪护佑庭院灯火。”——这位先祖女爵的心性，倒意外地和想过悠闲日子的我合拍呢。',
  '画廊暖光灯条微微亮起，油彩颜料间掺入的细碎冰晶云母泛起幽蓝柔辉，仿佛在静静回应维斯特利亚血脉中流淌的霜系魔力。',
];

const ARMILLARY_NOTES = [
  '轻拨黄铜黄道环：几道刻着北境星座的细环缓缓错位转动，中央冰晶核映出赫兰雪原冬季的星轨——那片父亲常年守望的冻土，离暖融融的公爵府其实很远，又很近。',
  '细看底座铭文，竟是二代公爵夫人赛琳娜留下的星象测仪。铜环咬合的轻响不疾不徐，让人莫名想起冬日午后壁炉旁慢悠悠走动的座钟。',
  '指尖刚触到冰凉的黄铜极轴，悬浮的霜核便泛起一圈澄澈浅蓝微光，仿佛感应到了维斯特利亚血脉里的魔力。要是哪天能借着这般顺手的星图，安安稳稳逛遍领地就好了。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_props';

  const updaters = [];
  const restorers = [];

  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // =========================================================================
  // 共享精工材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // 雪瓷釉白底色与细微垂直光泽过渡
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.45, '#eef5fc');
    bg.addColorStop(0.85, '#e2edf9');
    bg.addColorStop(1.0, '#d7e5f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口与瓶肩皇家蓝钴青纹带 + 银金边线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 10);
    g.fillRect(0, 56, 256, 6);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#dbe6f5';
    g.fillRect(0, 23, 256, 3);
    g.fillRect(0, 220, 256, 3);

    // 瓶腹缠枝青花雪莲与冰晶藤蔓纹样
    g.strokeStyle = '#1e4fc2';
    g.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 140;
      // 八瓣冰莲
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.62)';
        g.beginPath();
        g.ellipse(0, -18, 4.5, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // 卷草连接藤蔓
      g.beginPath();
      g.moveTo(cx + 22, cy - 10);
      g.quadraticCurveTo(cx + 32, cy - 30, cx + 42, cy - 8);
      g.quadraticCurveTo(cx + 32, cy + 28, cx + 22, cy + 12);
      g.stroke();
    }

    // 上下回字冰晶菱格花边
    g.strokeStyle = 'rgba(22,88,235,0.52)';
    g.lineWidth = 1.6;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 76);
      g.lineTo(x + 8, 86);
      g.lineTo(x, 96);
      g.lineTo(x - 8, 86);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 194);
      g.lineTo(x + 8, 204);
      g.lineTo(x, 214);
      g.lineTo(x - 8, 204);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeBrassPlaqueTex(title, subtitle) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 72;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 256, 72);
    bg.addColorStop(0, '#2a1f14');
    bg.addColorStop(0.5, '#3b2b1a');
    bg.addColorStop(1, '#231910');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#e5c16b';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 64);
    g.lineWidth = 1.4;
    g.strokeRect(10, 10, 236, 52);
    g.fillStyle = '#fef3c7';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 21px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 28 : 36);
    if (subtitle) {
      g.fillStyle = '#e5c16b';
      g.font = '12px Georgia, serif';
      g.fillText(subtitle, 128, 50);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301f,
      map: darkWoodBase || null,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      roughness: 0.38,
      metalness: 0.1,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3be67,
      roughness: 0.25,
      metalness: 0.88,
    })),
    silverRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      roughness: 0.18,
      metalness: 0.92,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3e8c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    porcelainVase: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf7,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.08,
      roughness: 0.56,
      metalness: 0.02,
    })),
    roseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      roughness: 0.54,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe0ee,
      roughness: 0.46,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89f4c,
      roughness: 0.30,
      metalness: 0.86,
    })),
    crimsonCloth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    snowVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2556b8,
      roughness: 0.78,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    parchment: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6ebd4,
      roughness: 0.82,
      metalness: 0.02,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x991b2b,
      roughness: 0.36,
      metalness: 0.12,
    })),
    polishedSilver: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6eff9,
      roughness: 0.14,
      metalness: 0.94,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    })),
    armillaryCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9adfff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.72,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.92,
    })),
  };

  function makeArmillaryDialTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createRadialGradient(128, 128, 36, 128, 128, 126);
    bg.addColorStop(0.0, '#102447');
    bg.addColorStop(0.68, '#1a3566');
    bg.addColorStop(0.86, '#43311a');
    bg.addColorStop(1.0, '#2a1e10');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.strokeStyle = '#e5c16b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.stroke();

    // 24 等分方位刻度与十二星曜菱点
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 96 : 104;
      g.strokeStyle = i % 2 === 0 ? '#fef3c7' : '#d8b05c';
      g.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      g.stroke();
      if (i % 2 === 0) {
        g.fillStyle = '#bae6fd';
        g.beginPath();
        g.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 精工子组件 1：青花雪瓷高脚花瓶 + 白玫瑰与银叶簇（H.createLayeredFoliageCluster）
  // =========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.024),
    new THREE.Vector2(0.046, 0.055),
    new THREE.Vector2(0.044, 0.082),
    new THREE.Vector2(0.095, 0.145),
    new THREE.Vector2(0.118, 0.215),
    new THREE.Vector2(0.096, 0.285),
    new THREE.Vector2(0.056, 0.332),
    new THREE.Vector2(0.068, 0.368),
    new THREE.Vector2(0.084, 0.388),
    new THREE.Vector2(0.072, 0.392),
    new THREE.Vector2(0.048, 0.352),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 24));
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.042, 0));
  const roseInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 0));
  const silverFrondGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));

  function createPorcelainRoseVase({ scale = 1.0, seed = 11 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainVase);
    body.castShadow = true;
    vg.add(body);

    // 瓶口与高脚鎏金/银边箍环
    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.0055, 8, 22)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.388;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.006, 8, 22)), mats.silverRim);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.012;
    vg.add(lipRing, footRing);

    // 瓶底接触阴影（落于桌面，杜绝悬浮感）
    const baseShadow = H.createContactShadowDecal(tracker, {
      w: 0.24,
      d: 0.24,
      opacity: 0.34,
      y: 0.004,
    });
    vg.add(baseShadow);

    // 瓶口插花：H.createLayeredFoliageCluster（flowerbed）银叶冰花基底
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.46,
      height: 0.38,
      depth: 0.46,
      layers: 6,
      color: 0xeaf4ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    bouquet.position.set(0, 0.34, 0);
    vg.add(bouquet);

    // 精雕白玫瑰花苞与舒展银叶簇（在近景 props 镜头下轮廓清晰优雅）
    const roseCrown = new THREE.Group();
    roseCrown.position.set(0, 0.39, 0);
    const roseCoords = [
      [0.0, 0.16, 0.0, 1.12],
      [-0.10, 0.11, 0.07, 0.96],
      [0.11, 0.12, 0.06, 0.98],
      [-0.08, 0.09, -0.09, 0.92],
      [0.09, 0.10, -0.08, 0.90],
      [0.0, 0.07, 0.13, 0.86],
      [0.02, 0.13, -0.11, 0.88],
    ];
    for (let i = 0; i < roseCoords.length; i++) {
      const [rx, ry, rz, rs] = roseCoords[i];
      const rMesh = new THREE.Mesh(roseOuterGeo, mats.whiteRose);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(rs, rs * 0.84, rs);
      rMesh.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      const core = new THREE.Mesh(roseInnerGeo, mats.roseCore);
      core.position.set(rx, ry + 0.014, rz);
      core.scale.setScalar(rs);
      roseCrown.add(rMesh, core);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.3;
      const leaf = new THREE.Mesh(silverFrondGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(ang) * 0.14, 0.06, Math.sin(ang) * 0.14);
      leaf.rotation.set(Math.sin(ang) * 0.85, ang, -Math.cos(ang) * 0.85);
      leaf.scale.set(1.0, 1.0, 0.35);
      roseCrown.add(leaf);
    }
    vg.add(roseCrown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.sway(elapsed, 0.35);
      roseCrown.rotation.z = Math.sin(elapsed * 1.25 + seed) * 0.016;
    });
    return vg;
  }

  // =========================================================================
  // 精工子组件 2：胡桃木雕花边几（支持靠墙半圆 demilune 与走廊双弧 salon 两种造型）
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.085),
    new THREE.Vector2(0.034, 0.22),
    new THREE.Vector2(0.046, 0.26),
    new THREE.Vector2(0.032, 0.31),
    new THREE.Vector2(0.038, 0.56),
    new THREE.Vector2(0.052, 0.64),
    new THREE.Vector2(0.042, 0.72),
    new THREE.Vector2(0.046, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const brassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.007, 6, 14));
  brassCollarGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.016) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    // rotateX(+PI/2) 将 2D +Y 映射为 +Z，将挤出深度映射为 -Y，顶面精确位于 y = +bevel
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedWalnutConsole({
    mode = 'demilune', // 'demilune'（平背靠墙半圆边几） | 'salon'（双弧对称画廊茶几边台）
    width = 1.62,
    depth = 0.68,
    height = 0.84,
  } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.015;
    const topThick = 0.045;
    const apronH = 0.115;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (mode === 'demilune') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.absellipse(0, 0, wHalf, dVal, 0, Math.PI, false, 0);
        sh.closePath();
      } else {
        // 贵族双圆端弧形画廊台面（前后皆为优雅弧边，任意视角无平背穿帮）
        const r = dVal * 0.5;
        const straight = Math.max(0.05, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 1. 倒角胡桃木桌面边框 + 嵌入式抛光雪瓷大理石台面
    const topGeo = buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    const inlayGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.055, depth - 0.055),
      0.012,
      0.004
    );
    const inlayMesh = new THREE.Mesh(inlayGeo, mats.snowMarble);
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;
    cg.add(inlayMesh);

    // 2. 雕花胡桃木裙边与鎏金玫瑰纹浮雕饰钉
    const apronGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.06, depth - 0.06),
      apronH,
      0.008
    );
    const apronMesh = new THREE.Mesh(apronGeo, mats.walnutTrim);
    apronMesh.position.y = height - topThick - bevel - 0.006;
    cg.add(apronMesh);

    const apronMidY = height - topThick - bevel - apronH * 0.56;
    if (mode === 'demilune') {
      const rosetteAngles = [0.22, 0.36, 0.5, 0.64, 0.78];
      const rxRad = hw - 0.048;
      const rzRad = depth - 0.048;
      for (let i = 0; i < rosetteAngles.length; i++) {
        const a = rosetteAngles[i] * Math.PI;
        const rx = Math.cos(a) * rxRad;
        const rz = Math.sin(a) * rzRad;
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(rx, apronMidY, rz);
        ros.rotation.y = Math.atan2(Math.cos(a) / rxRad, Math.sin(a) / rzRad);
        cg.add(ros);
      }
    } else {
      const rHalf = depth * 0.5 - 0.018;
      [-1, 1].forEach((side) => {
        [-0.48, 0, 0.48].forEach((ox) => {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronMidY, side * rHalf);
          cg.add(ros);
        });
      });
    }

    // 3. 车削胡桃木桌腿 + 黄铜套环 + 底层弧形联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legCoords = mode === 'demilune'
      ? [
          [-hw + 0.14, 0.10],
          [hw - 0.14, 0.10],
          [-hw * 0.52, depth * 0.76],
          [hw * 0.52, depth * 0.76],
        ]
      : [
          [-hw + 0.34, -depth * 0.32],
          [hw - 0.34, -depth * 0.32],
          [-hw + 0.34, depth * 0.32],
          [hw - 0.34, depth * 0.32],
        ];
    for (let i = 0; i < legCoords.length; i++) {
      const [lx, lz] = legCoords[i];
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const footCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      footCollar.position.set(lx, 0.055 * legScaleY, lz);
      const topCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      topCollar.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, footCollar, topCollar);
    }

    const shelfGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.16, depth - 0.16),
      0.024,
      0.006
    );
    const shelfMesh = new THREE.Mesh(shelfGeo, mats.walnutTrim);
    shelfMesh.position.y = 0.22;
    cg.add(shelfMesh);

    // 4. 落地接触阴影（严格防止家具悬浮）
    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.32,
      d: depth + 0.32,
      opacity: 0.46,
      y: 0.008,
    });
    sh.position.z = mode === 'demilune' ? depth * 0.46 : 0;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.002 };
  }

  // =========================================================================
  // 1. 6 幅错落有致的巴洛克描金框油画（H.createOrnateFramePainting，自带暖光灯条）
  //    ① 中央东翼地面雕花胡桃木画架：英雄级「初代冰系女爵油画」
  //    ②–⑤ 高窗层 4 处无窗无旗空白石墙段：北境雪峰 / 星夜霜穹 / 领地古堡 / 海岸晴帆
  //    ⑥ 东翼走廊空白墙段：雪瓷白玫瑰静物油画
  // =========================================================================

  // ① 英雄级地面胡桃木雕花画架 + 「初代冰系女爵油画」（位于 4.45, 0, -2.55，不挡任何门与通道）
  const duchessEasel = new THREE.Group();
  duchessEasel.position.set(4.45, 0, -2.55);
  duchessEasel.rotation.y = -0.26;

  // 画架接触阴影
  duchessEasel.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.38,
    opacity: 0.45,
    y: 0.008,
  }));

  // 画架前倾双立柱、后撑腿、下横梁与雕花托盘
  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.11;
  [-0.42, 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, 2.48, 0.068)), mats.walnut);
    leg.position.set(lx * 0.72, 1.24, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 0.08, 8)), mats.gold);
    cap.position.set(lx * 1.05, 0.04, 0.01);
    easelFrame.add(leg, cap);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.055)), mats.walnutTrim);
  lowerBar.position.set(0, 0.42, 0);
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.1, 0.075)), mats.walnutTrim);
  topCrown.position.set(0, 2.52, 0);
  const crownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.gold);
  crownFinial.scale.set(0.85, 1.4, 0.85);
  crownFinial.position.set(0, 2.66, 0);

  // 托画雕花横架与鎏金端头、铜牌
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.075, 0.18)), mats.walnut);
  ledge.position.set(0, 0.96, 0.075);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.018, 0.12)), mats.velvetBlue);
  ledgePad.position.set(0, 1.005, 0.075);
  [-0.68, 0.68].forEach((fx) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 10)), mats.gold);
    fin.position.set(fx, 0.96, 0.075);
    easelFrame.add(fin);
  });
  const plaqueBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.18, 0.025)), mats.gold);
  plaqueBacking.position.set(0, 0.84, 0.088);
  const easelPlaque = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.56, 0.15)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: makeBrassPlaqueTex('初代冰系女爵', 'First Frost Duchess'),
      roughness: 0.34,
      metalness: 0.3,
    }))
  );
  easelPlaque.position.set(0, 0.84, 0.103);
  easelFrame.add(lowerBar, topCrown, crownFinial, ledge, ledgePad, plaqueBacking, easelPlaque);

  // 后撑稳固斜腿与联杆
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 2.38, 0.062)), mats.walnut);
  backLeg.position.set(0, 1.15, -0.34);
  backLeg.rotation.x = 0.28;
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.56)), mats.walnutTrim);
  brace.position.set(0, 0.52, -0.26);
  duchessEasel.add(backLeg, brace);

  // 英雄级巴洛克描金油画（H.createOrnateFramePainting）
  const heroPortrait = H.createOrnateFramePainting(tracker, {
    width: 1.24,
    height: 1.54,
    frameWidth: 0.11,
    subject: 'portrait',
    seed: 7,
    frameColor: 0xe3be67,
    withLightBar: true,
    withPointLight: !isSoftware,
  });
  heroPortrait.position.set(0, 1.79, 0.06);
  easelFrame.add(heroPortrait);

  // 端详交互触发时的霜金柔光叠层
  const duchessAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duchessAura = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.55, 1.85)), duchessAuraMat);
  duchessAura.position.set(0, 1.79, 0.168);
  easelFrame.add(duchessAura);

  duchessEasel.add(easelFrame);
  group.add(duchessEasel);

  // ②–⑥ 5 幅墙面巴洛克描金框领地风物与静物油画（严格落于无门/无窗/无旗空墙段）
  const wallPaintingSpecs = [
    { x: -12.12, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'estate', seed: 5 },
    { x: -5.08, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'alpine', seed: 2 },
    { x: 4.92, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'starry', seed: 3 },
    { x: 7.88, y: 6.55, z: -3.36, w: 1.32, h: 1.10, subject: 'seascape', seed: 4 },
    { x: 24.25, y: 3.12, z: -3.35, w: 1.46, h: 1.72, subject: 'stilllife', seed: 6 },
  ];
  const wallPaintings = [heroPortrait];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xdcb45c,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    group.add(p);
    wallPaintings.push(p);
  }

  // =========================================================================
  // 2. 胡桃木雕花边几陈设组（中央英雄茶叙家谱边几 + 东西两翼靠墙半圆胡桃木边几）
  //    陈设：雪瓷银边茶具组 + 公爵家谱典籍与翻开手稿 + 青花雪瓷高脚白玫瑰银叶花瓶
  // =========================================================================

  // 2A. 中央画廊英雄级雕花胡桃木边几（位于 1.65, 0, 2.52，hero/props 镜头黄金构图位）
  const heroConsole = createCarvedWalnutConsole({
    mode: 'salon',
    width: 2.04,
    depth: 0.80,
    height: 0.82,
  });
  heroConsole.group.position.set(1.65, 0, 2.52);

  // 左侧：雪瓷银边下午茶具组（H.createTeaServiceSet）
  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.68,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4, // 典雅冷银白金镶边
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(-0.52, heroConsole.surfaceY, 0.02);
  heroConsole.group.add(heroTeaSet);

  // 中央：公爵家谱典籍与翻开的谱系手稿（H.createDetailedBookstack）
  const heroBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 3,
    withShadow: true,
  });
  heroBooks.position.set(0.08, heroConsole.surfaceY, 0.03);
  heroConsole.group.add(heroBooks);

  // 右侧：青花/雪瓷高脚花瓶插白玫瑰与银叶簇
  const heroVase = createPorcelainRoseVase({ scale: 0.96, seed: 11 });
  heroVase.position.set(0.74, heroConsole.surfaceY, -0.04);
  heroConsole.group.add(heroVase);

  // 翻阅家谱互动时的暖金书页光晕
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(0.26, heroConsole.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.35, 1.15, 1);
  heroConsole.group.add(manuscriptGlow);

  group.add(heroConsole.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
    heroBooks.update(elapsed);
  });

  // 2B. 东翼靠墙半圆胡桃木雕花边几（位于 24.25, 0, -3.35，平背严丝合缝贴靠雪瓷护墙板）
  const eastDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 1.72,
    depth: 0.72,
    height: 0.84,
  });
  eastDemilune.group.position.set(24.25, 0, -3.35);

  const eastTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4,
    accentBlue: 0x1658eb,
  });
  eastTeaSet.position.set(-0.34, eastDemilune.surfaceY, 0.28);
  eastDemilune.group.add(eastTeaSet);

  const eastBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.58,
    seed: 9,
    withShadow: true,
  });
  eastBooks.position.set(0.14, eastDemilune.surfaceY, 0.32);
  eastDemilune.group.add(eastBooks);

  const eastVase = createPorcelainRoseVase({ scale: 0.90, seed: 23 });
  eastVase.position.set(0.48, eastDemilune.surfaceY, 0.24);
  eastDemilune.group.add(eastVase);

  group.add(eastDemilune.group);
  updaters.push((dt, elapsed) => {
    eastTeaSet.update(elapsed);
    eastBooks.update(elapsed);
  });

  // 2C. 西翼靠墙半圆胡桃木雕花边几（位于 -16.22, 0, -3.35，紧贴家族冰莲徽章墙面正下方）
  const westDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 0.98,
    depth: 0.52,
    height: 0.84,
  });
  westDemilune.group.position.set(-16.22, 0, -3.35);

  const westVase = createPorcelainRoseVase({ scale: 0.86, seed: 31 });
  westVase.position.set(-0.18, westDemilune.surfaceY, 0.21);
  westDemilune.group.add(westVase);

  const westBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.54,
    seed: 17,
    withShadow: true,
  });
  westBooks.position.set(0.18, westDemilune.surfaceY, 0.22);
  westDemilune.group.add(westBooks);

  group.add(westDemilune.group);

  // =========================================================================
  // 2D. R6 增补：既有 3 组胡桃木边几下层搁板（y=0.232）补齐精装典籍与银烛台托盘
  //     所有搁板摆件高度严格 <= 0.34m（裙边底 y=0.63），杜绝穿模与悬空
  // =========================================================================
  function createSilverCandlestickTray({ compact = false } = {}) {
    const tg = new THREE.Group();
    const rx = compact ? 0.18 : 0.25;
    const rz = compact ? 0.12 : 0.16;

    // 搁板接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: rx * 2.35,
      d: rz * 2.35,
      opacity: 0.32,
      y: 0.004,
    });
    tg.add(sh);

    // 雕花椭圆抛光银托盘
    const trayGeo = tracker.geo(new THREE.CylinderGeometry(rx, rx * 0.9, 0.016, 20));
    trayGeo.scale(1.0, 1.0, rz / rx);
    const tray = new THREE.Mesh(trayGeo, mats.polishedSilver);
    tray.position.y = 0.009;
    const rimGeo = tracker.geo(new THREE.TorusGeometry(rx * 0.97, 0.009, 6, 24));
    rimGeo.rotateX(Math.PI * 0.5);
    rimGeo.scale(1.0, 1.0, rz / rx);
    const rim = new THREE.Mesh(rimGeo, mats.gold);
    rim.position.y = 0.018;
    tg.add(tray, rim);

    // 矮柄银质烛台（车削轮廓）+ 奶油白蜂蜡烛 + 灭烛剪
    const stickProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.042, 0.016),
      new THREE.Vector2(0.016, 0.045),
      new THREE.Vector2(0.022, 0.095),
      new THREE.Vector2(0.014, 0.135),
      new THREE.Vector2(0.036, 0.162),
      new THREE.Vector2(0.028, 0.172),
    ];
    const stickGeo = tracker.geo(new THREE.LatheGeometry(stickProfile, 14));
    const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.014, 0.10, 8));
    const stickXs = compact ? [0.0] : [-0.085, 0.065];
    for (let i = 0; i < stickXs.length; i++) {
      const sx = stickXs[i];
      const stick = new THREE.Mesh(stickGeo, mats.polishedSilver);
      stick.position.set(sx, 0.016, i === 0 ? -0.015 : 0.02);
      const wax = new THREE.Mesh(waxGeo, mats.parchment);
      wax.position.set(sx, 0.228, i === 0 ? -0.015 : 0.02);
      tg.add(stick, wax);
    }

    if (!compact) {
      // 小巧银质灭烛器与冰蓝釉糖罐
      const snuffer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6)), mats.gold);
      snuffer.rotation.z = Math.PI * 0.5;
      snuffer.rotation.y = 0.25;
      snuffer.position.set(0.02, 0.024, -0.065);
      const caddy = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.068, 12)), mats.porcelainVase);
      caddy.position.set(0.14, 0.052, -0.02);
      const caddyLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.polishedSilver);
      caddyLid.position.set(0.14, 0.086, -0.02);
      tg.add(snuffer, caddy, caddyLid);
    }
    return tg;
  }

  function createBoundTomeStack({ count = 3, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const sh = H.createContactShadowDecal(tracker, {
      w: 0.44 * scale,
      d: 0.34 * scale,
      opacity: 0.34,
      y: 0.004,
    });
    bg.add(sh);

    const coverMats = [mats.velvetBlue, mats.crimsonCloth, mats.walnutTrim];
    let curY = 0.004;
    for (let i = 0; i < count; i++) {
      const w = (0.31 - i * 0.028) * scale;
      const d = (0.22 - i * 0.018) * scale;
      const h = (0.044 - i * 0.004) * scale;
      const rotY = (i % 2 === 0 ? 0.14 : -0.18) * (i + 0.5);
      const book = new THREE.Group();
      book.position.set((i - 1) * 0.012, curY + h * 0.5, (i % 2 === 0 ? 0.01 : -0.01));
      book.rotation.y = rotY;

      const cover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), coverMats[i % coverMats.length]);
      const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.94, h * 0.78, d * 0.92)), mats.parchment);
      pages.position.x = 0.006 * scale;
      const spineBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014 * scale, h * 1.02, d * 0.72)), mats.gold);
      spineBand.position.x = -w * 0.49;
      book.add(cover, pages, spineBand);
      bg.add(book);
      curY += h;
    }
    return bg;
  }

  // 中央英雄边几下层搁板（y=0.226）：左精装大典 + 右雕花银烛台托盘
  {
    const shelfTomes = createBoundTomeStack({ count: 3, scale: 1.08 });
    shelfTomes.position.set(-0.42, 0.226, 0.01);
    const shelfTray = createSilverCandlestickTray({ compact: false });
    shelfTray.position.set(0.36, 0.226, 0.0);
    heroConsole.group.add(shelfTomes, shelfTray);
  }
  // 东翼半圆边几下层搁板
  {
    const eastShelfTomes = createBoundTomeStack({ count: 3, scale: 0.92 });
    eastShelfTomes.position.set(-0.26, 0.226, 0.24);
    const eastShelfTray = createSilverCandlestickTray({ compact: true });
    eastShelfTray.position.set(0.24, 0.226, 0.24);
    eastDemilune.group.add(eastShelfTomes, eastShelfTray);
  }
  // 西翼半圆边几下层搁板
  {
    const westShelfTomes = createBoundTomeStack({ count: 2, scale: 0.78 });
    westShelfTomes.position.set(-0.08, 0.226, 0.18);
    const westCrystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.armillaryCrystal);
    westCrystalWeight.position.set(0.18, 0.272, 0.19);
    westDemilune.group.add(westShelfTomes, westCrystalWeight);
  }

  // =========================================================================
  // 2E. R5 西翼英雄级招牌器物：维斯特利亚「北境霜星浑天仪」（x=-7.75, z=2.42）
  //     与东翼「初代冰系女爵油画画架」(4.45,-2.55) 形成东西双星呼应，零新增 PointLight！
  // =========================================================================
  const armillaryGroup = new THREE.Group();
  armillaryGroup.name = 'hallway_props_frost_armillary';
  armillaryGroup.position.set(-7.75, 0, 2.42);
  armillaryGroup.rotation.y = 0.28;
  group.add(armillaryGroup);

  // 落地双层接触阴影（彻底咬地）
  armillaryGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.38,
    d: 1.38,
    opacity: 0.48,
    y: 0.008,
    shape: 'rect',
  }));
  armillaryGroup.add(H.createContactShadowDecal(tracker, {
    w: 0.98,
    d: 0.98,
    opacity: 0.34,
    y: 0.011,
    shape: 'oval',
  }));

  // 八角斜角雪瓷大理石台座（ExtrudeGeometry）
  function makeOctagonShape(r) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    return sh;
  }
  const armPlinthLow = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.46), 0.14, 0.018), mats.snowMarble);
  armPlinthLow.position.y = 0.16;
  armPlinthLow.castShadow = true;
  armPlinthLow.receiveShadow = true;
  const armPlinthMid = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.36), 0.12, 0.014), mats.walnutTrim);
  armPlinthMid.position.y = 0.28;
  const armPlinthGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.016, 8, 24)), mats.gold);
  armPlinthGoldRing.rotation.x = Math.PI * 0.5;
  armPlinthGoldRing.position.y = 0.285;
  armillaryGroup.add(armPlinthLow, armPlinthMid, armPlinthGoldRing);

  // 4 枚精雕黄铜狮爪底脚
  const clawGeo = tracker.geo(new THREE.SphereGeometry(0.056, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const claw = new THREE.Mesh(clawGeo, mats.agedBrass);
    claw.scale.set(1.15, 0.65, 1.15);
    claw.position.set(Math.cos(a) * 0.42, 0.036, Math.sin(a) * 0.42);
    armillaryGroup.add(claw);
  }

  // 台座南北双面黄铜铭牌（+Z 面向相机主视角，-Z 面向走廊中央）
  const armPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeBrassPlaqueTex('北境霜星浑天仪', 'Northern Frost Armillary'),
    roughness: 0.32,
    metalness: 0.34,
  }));
  const armPlaqueFrameGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.14, 0.022));
  const armPlaqueFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.115));
  [-1, 1].forEach((side) => {
    const pFrame = new THREE.Mesh(armPlaqueFrameGeo, mats.gold);
    pFrame.position.set(0, 0.11, side * 0.44);
    const pFace = new THREE.Mesh(armPlaqueFaceGeo, armPlaqueMat);
    pFace.position.set(0, 0.11, side * 0.453);
    if (side < 0) pFace.rotation.y = Math.PI;
    armillaryGroup.add(pFrame, pFace);
  });

  // 车削雪瓷与鎏金宝瓶立柱（LatheGeometry）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.05),
    new THREE.Vector2(0.14, 0.11),
    new THREE.Vector2(0.105, 0.20),
    new THREE.Vector2(0.165, 0.36),
    new THREE.Vector2(0.185, 0.46),
    new THREE.Vector2(0.135, 0.58),
    new THREE.Vector2(0.092, 0.68),
    new THREE.Vector2(0.148, 0.76),
    new THREE.Vector2(0.195, 0.80),
    new THREE.Vector2(0.16, 0.83),
    new THREE.Vector2(0.002, 0.84),
  ];
  const pedShaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 22)), mats.snowMarble);
  pedShaft.position.y = 0.29;
  pedShaft.castShadow = true;
  const pedWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.015, 8, 22)), mats.gold);
  pedWaistGold.rotation.x = Math.PI * 0.5;
  pedWaistGold.position.y = 0.75;
  const pedNeckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.014, 8, 20)), mats.gold);
  pedNeckGold.rotation.x = Math.PI * 0.5;
  pedNeckGold.position.y = 0.97;
  armillaryGroup.add(pedShaft, pedWaistGold, pedNeckGold);

  // 4 根弧形黄铜承托弯臂 + 水平星座刻盘（Horizon Ring）
  const armCenterY = 1.62;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.14, 1.11, sa * 0.14),
      new THREE.Vector3(ca * 0.36, 1.24, sa * 0.36),
      new THREE.Vector3(ca * 0.48, 1.44, sa * 0.48),
      new THREE.Vector3(ca * 0.50, armCenterY - 0.02, sa * 0.50),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 8, false)), mats.agedBrass);
    armillaryGroup.add(armMesh);
  }

  // 水平黄铜赤道刻盘（带 Canvas2D 星座刻盘贴图，双面渲染杜绝低角度透明穿帮）
  const horizonDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeArmillaryDialTex(),
    roughness: 0.28,
    metalness: 0.62,
    side: THREE.DoubleSide,
  }));
  const horizonRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.53, 36)), horizonDialMat);
  horizonRingMesh.rotation.x = -Math.PI * 0.5;
  horizonRingMesh.position.y = armCenterY;
  const horizonRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.53, 0.018, 8, 36)), mats.gold);
  horizonRimOuter.rotation.x = Math.PI * 0.5;
  horizonRimOuter.position.y = armCenterY;
  const horizonRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.012, 8, 32)), mats.agedBrass);
  horizonRimInner.rotation.x = Math.PI * 0.5;
  horizonRimInner.position.y = armCenterY;
  armillaryGroup.add(horizonRingMesh, horizonRimOuter, horizonRimInner);

  // 多层独立旋转交错黄铜浑天环组
  const armSpherePivot = new THREE.Group();
  armSpherePivot.position.set(0, armCenterY, 0);
  armillaryGroup.add(armSpherePivot);

  // 外子午环（带极轴与南北冰蓝星尖）
  const meridianGroup = new THREE.Group();
  const meridianRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.019, 10, 36)), mats.gold);
  const polarAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 1.06, 8)), mats.agedBrass);
  polarAxis.rotation.z = 0.41; // 23.5° 倾斜地轴
  const northFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.armillaryCrystal);
  northFinial.position.set(-Math.sin(0.41) * 0.54, Math.cos(0.41) * 0.54, 0);
  northFinial.scale.set(0.75, 1.45, 0.75);
  northFinial.rotation.z = 0.41;
  meridianGroup.add(meridianRing, polarAxis, northFinial);
  armSpherePivot.add(meridianGroup);

  // 中层倾斜黄道带环（宽带镂空金环 + 8 枚星曜金钉）
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.z = 0.41;
  const eclipticBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.37, 0.068, 32, 1, true)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.24,
    metalness: 0.88,
    side: THREE.DoubleSide,
  })));
  const eclipticRimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.372, 0.012, 8, 32)), mats.gold);
  eclipticRimA.rotation.x = Math.PI * 0.5;
  eclipticRimA.position.y = 0.034;
  const eclipticRimB = eclipticRimA.clone();
  eclipticRimB.position.y = -0.034;
  eclipticGroup.add(eclipticBand, eclipticRimA, eclipticRimB);
  const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    stud.position.set(Math.cos(a) * 0.382, 0, Math.sin(a) * 0.382);
    eclipticGroup.add(stud);
  }
  armSpherePivot.add(eclipticGroup);

  // 内层赤道星环 + 3 颗公转微缩星珠
  const innerOrbitGroup = new THREE.Group();
  innerOrbitGroup.rotation.x = 0.55;
  const innerEquatorialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.011, 8, 28)), mats.polishedSilver);
  innerEquatorialRing.rotation.x = Math.PI * 0.5;
  innerOrbitGroup.add(innerEquatorialRing);
  const orbiterBeads = [];
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 10, 10));
  const beadSpecs = [
    { r: 0.27, y: 0.0, spd: 0.85, phase: 0.0, mat: mats.polishedSilver },
    { r: 0.21, y: 0.06, spd: -1.15, phase: 2.1, mat: mats.gold },
    { r: 0.16, y: -0.05, spd: 1.45, phase: 4.2, mat: mats.armillaryCrystal },
  ];
  for (let i = 0; i < beadSpecs.length; i++) {
    const bs = beadSpecs[i];
    const bm = new THREE.Mesh(beadGeo, bs.mat);
    innerOrbitGroup.add(bm);
    orbiterBeads.push({ mesh: bm, r: bs.r, y: bs.y, spd: bs.spd, phase: bs.phase });
  }
  armSpherePivot.add(innerOrbitGroup);

  // 中央悬浮维斯特利亚冰晶星核 + 零 PointLight 柔和星霜辉光精灵
  const armCoreGroup = new THREE.Group();
  const armCoreOuter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.105, 0)), mats.armillaryCrystal);
  armCoreOuter.scale.set(0.88, 1.38, 0.88);
  const armCoreInner = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.058, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.92 }))
  );
  armCoreInner.scale.set(0.85, 1.32, 0.85);
  armCoreGroup.add(armCoreOuter, armCoreInner);
  armSpherePivot.add(armCoreGroup);

  const armGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93d5fd,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armGlowSprite = new THREE.Sprite(armGlowMat);
  armGlowSprite.scale.set(1.18, 1.18, 1);
  armSpherePivot.add(armGlowSprite);

  // 底座地面微光星霜环（互动与火夜自动联动）
  const armFloorAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const armFloorAura = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.46, 0.58, 32)), armFloorAuraMat);
  armFloorAura.rotation.x = -Math.PI * 0.5;
  armFloorAura.position.y = 0.018;
  armillaryGroup.add(armFloorAura);

  // =========================================================================
  // 2F. R6 增补：两张贵宾天鹅绒长凳（x=-21.0, 14.2）旁端头小脚凳、折叠雪瓷蓝披肩与火漆信笺
  //     严禁占据长凳坐面穿模！脚凳安置于长凳端头外侧（-19.55 与 12.75，z=2.42）
  // =========================================================================
  const letterScatterClusters = [];
  {
    const benchSideSpecs = [
      { x: -19.55, z: 2.42, rotY: 0.16, letterX: -19.02, letterZ: 2.16, seed: 611 },
      { x: 12.75, z: 2.42, rotY: -0.18, letterX: 12.22, letterZ: 2.18, seed: 641 },
    ];
    const footLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.016, 0.24, 8));
    const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.11, 0.38));
    const trimGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.045, 0.42));
    const shawlFoldGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.36));
    const shawlDrapeGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.18, 0.026));
    const shawlTrimGeo = tracker.geo(new THREE.BoxGeometry(0.33, 0.016, 0.032));
    const envGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.12));
    const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.008, 10));

    for (let i = 0; i < benchSideSpecs.length; i++) {
      const bs = benchSideSpecs[i];
      const og = new THREE.Group();
      og.position.set(bs.x, 0, bs.z);
      og.rotation.y = bs.rotY;

      og.add(H.createContactShadowDecal(tracker, {
        w: 0.78,
        d: 0.62,
        opacity: 0.42,
        y: 0.008,
        shape: 'rect',
      }));

      const trim = new THREE.Mesh(trimGeo, mats.walnut);
      trim.position.y = 0.25;
      const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.59, 0.014, 0.43)), mats.gold);
      goldBand.position.y = 0.23;
      const cushion = new THREE.Mesh(cushionGeo, mats.velvetBlue);
      cushion.position.y = 0.325;
      cushion.castShadow = true;
      og.add(trim, goldBand, cushion);

      [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(footLegGeo, mats.gold);
        leg.position.set(lx, 0.12, lz);
        og.add(leg);
      });

      // 折叠雪瓷蓝银边丝绒披肩（优雅轻搭于脚凳一侧并自然垂下流苏）
      const shawlTop = new THREE.Mesh(shawlFoldGeo, mats.snowVelvet);
      shawlTop.position.set(i === 0 ? -0.06 : 0.06, 0.392, 0.0);
      shawlTop.rotation.y = i === 0 ? 0.08 : -0.08;
      const shawlDrape = new THREE.Mesh(shawlDrapeGeo, mats.snowVelvet);
      shawlDrape.position.set(i === 0 ? -0.06 : 0.06, 0.30, -0.185);
      shawlDrape.rotation.x = -0.12;
      const shawlFringe = new THREE.Mesh(shawlTrimGeo, mats.silverRim);
      shawlFringe.position.set(i === 0 ? -0.06 : 0.06, 0.205, -0.198);
      og.add(shawlTop, shawlDrape, shawlFringe);

      // 脚凳另一角静置一封绯红火漆印贵族信笺
      const envMesh = new THREE.Mesh(envGeo, mats.parchment);
      envMesh.position.set(i === 0 ? 0.15 : -0.15, 0.386, 0.04);
      envMesh.rotation.y = i === 0 ? -0.34 : 0.32;
      const sealMesh = new THREE.Mesh(sealGeo, mats.waxSeal);
      sealMesh.position.set(i === 0 ? 0.15 : -0.15, 0.393, 0.04);
      og.add(envMesh, sealMesh);

      group.add(og);

      // 脚凳旁大理石边缘几页散落信笺（严避绯红长毯）
      if (typeof H.createGroundScatterCluster === 'function') {
        const letters = H.createGroundScatterCluster(tracker, {
          type: 'letters',
          count: 4,
          width: 0.65,
          depth: 0.42,
          scale: 0.68,
          color: 0x991b2b,
          y: 0.013,
          seed: bs.seed,
        });
        letters.position.set(bs.letterX, 0, bs.letterZ);
        group.add(letters);
        letterScatterClusters.push(letters);
      }
    }
  }

  // =========================================================================
  // 2G. 1080p 实机审图专项纠偏：可逆隐藏 hallway.js 低模占位物 + 原位高精替换
  //     全部采用 restorers 在 dispose() 100% 恢复，绝不触碰交互点/机关/出口！
  // =========================================================================
  const sceneVistaPlanes = [];
  const upgradedBrazierFlames = [];
  const upgradedFernClusters = [];
  const knightAccentBindings = [];

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const brazierPositions = [
      { x: -1.1, z: 2.28, s: 1.0, isMain: true },
      { x: -1.1, z: -2.62, s: 1.06, isMain: false },
      { x: -15.2, z: -2.62, s: 0.85, isMain: false },
      { x: -6.9, z: -2.62, s: 0.85, isMain: false },
      { x: 8.0, z: -2.62, s: 0.85, isMain: false },
      { x: 14.8, z: -2.62, s: 0.85, isMain: false },
    ];
    const oldTableXs = [-21.4, -11.1, -6.1, 8.9, 13.7];
    const replacedTables = new Set();
    const knightSpots = [
      { x: -23.2, z: -2.35, rotY: 0.32, isHero: false },
      { x: -4.2, z: 2.38, rotY: Math.PI - 0.25, isHero: false },
      { x: 4.72, z: 1.62, rotY: -Math.PI * 0.72, isHero: true },
      { x: 18.1, z: -2.35, rotY: -0.25, isHero: false },
    ];
    const matchedKnightBodies = new Map();
    let hiddenFerns = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (a) 记录窗外景深面用于实时采样火夜回响系数 uFireMix
      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        sceneVistaPlanes.push(obj);
        return;
      }

      // (b) 可逆隐藏花园拱门两侧 12 个粗糙 5 边硬绿圆锥银叶蕨
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.height || 0) - 0.62) < 0.03 &&
        Math.abs((params.radius || 0) - 0.14) < 0.03 &&
        Math.abs(tmpW.z - (-2.76)) < 0.55
      ) {
        hideReversibly(obj);
        hiddenFerns++;
        return;
      }

      // (c) 可逆隐藏后墙 5 张原边桌上的粗糙蓝圆台花瓶与 12 面体硬白球花
      if (Math.abs(tmpW.z - (-2.92)) < 0.22 && tmpW.y > 1.0 && tmpW.y < 1.6) {
        const isOldVase = gType === 'CylinderGeometry' &&
          Math.abs((params.height || 0) - 0.34) < 0.03 &&
          Math.abs((params.radiusBottom || 0) - 0.12) < 0.02;
        const isOldBloom = gType === 'DodecahedronGeometry' &&
          Math.abs((params.radius || 0) - 0.14) < 0.02;
        if (isOldVase || isOldBloom) {
          hideReversibly(obj);
          for (let ti = 0; ti < oldTableXs.length; ti++) {
            if (Math.abs(tmpW.x - (oldTableXs[ti] - 0.34)) < 0.3) {
              replacedTables.add(ti);
            }
          }
          return;
        }
      }

      // (d) 可逆隐藏 6 尊青铜火盆里的 18 枚硬质 7 边圆锥火焰
      if (
        gType === 'ConeGeometry' &&
        params.radialSegments === 7 &&
        (params.height || 0) > 0.42 &&
        (params.height || 0) < 0.74
      ) {
        for (let bi = 0; bi < brazierPositions.length; bi++) {
          const bp = brazierPositions[bi];
          if (Math.hypot(tmpW.x - bp.x, tmpW.z - bp.z) < 0.55) {
            hideReversibly(obj);
            return;
          }
        }
      }

      // (e) 可逆隐藏 4 尊骑士粗糙尖锥头盔羽饰，并定位对应 armorBody 以同步震颤姿态
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.085) < 0.015 &&
        Math.abs((params.height || 0) - 0.38) < 0.03 &&
        tmpW.y > 1.9 && tmpW.y < 2.6
      ) {
        for (let ki = 0; ki < knightSpots.length; ki++) {
          const ks = knightSpots[ki];
          if (Math.hypot(tmpW.x - ks.x, tmpW.z - ks.z) < 0.65) {
            hideReversibly(obj);
            if (obj.parent) matchedKnightBodies.set(ki, obj.parent);
            return;
          }
        }
      }
    });

    // 高精替换 1：花园拱门两侧 2 盆霜雪银叶蕨与冰莲雪花盆景（取代 12 枚硬绿圆锥）
    if (hiddenFerns > 0 && typeof H.createLayeredFoliageCluster === 'function') {
      const urnXs = [-0.52, 3.32];
      for (let i = 0; i < urnXs.length; i++) {
        const fg = new THREE.Group();
        fg.position.set(urnXs[i], 0.58, -2.76);

        const fernBase = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: 0.72,
          height: 0.64,
          depth: 0.72,
          layers: isSoftware ? 4 : 6,
          color: 0xaed4ce,
          swayAmp: 0.022,
          withShadow: false,
          seed: 911 + i * 17,
        });
        const frostTop = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.58,
          height: 0.56,
          depth: 0.58,
          layers: isSoftware ? 4 : 5,
          color: 0xeaf6ff,
          swayAmp: 0.025,
          withShadow: false,
          seed: 937 + i * 19,
        });
        frostTop.position.y = 0.14;
        fg.add(fernBase, frostTop);
        group.add(fg);
        upgradedFernClusters.push({ fernBase, frostTop, phase: i * 1.45 });
      }
    }

    // 高精替换 2：后墙 5 张原边桌上的精工车削青花雪瓷花瓶 + 霜白玫瑰银叶簇
    replacedTables.forEach((ti) => {
      const px = oldTableXs[ti];
      const fineVase = createPorcelainRoseVase({ scale: 0.88, seed: 41 + ti * 13 });
      fineVase.position.set(px - 0.34, 1.01, -2.92);
      group.add(fineVase);
    });

    // 高精替换 3：6 尊青铜火盆电影级有机柔羽火焰幕 + 炭心暖晕 + 上升火星余烬（零新增 PointLight！）
    const flamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.68, 0.96, 1, 1));
    flamePlaneGeo.translate(0, 0.44, 0);
    const emberDotGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
    const emberDotMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd278,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    for (let bi = 0; bi < brazierPositions.length; bi++) {
      const bp = brazierPositions[bi];
      const fg = new THREE.Group();
      fg.position.set(bp.x, 0.98 * bp.s, bp.z);
      fg.scale.setScalar(bp.s);

      const flameMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: bp.isMain ? 0.55 : 0.0 },
          uPhase: { value: bi * 1.73 + 0.4 },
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
          uniform float uPhase;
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
            if (uIntensity < 0.01) discard;
            vec2 p = vUv;
            float sway = (noise(vec2(p.y * 2.8 - uTime * 2.6 + uPhase, uPhase)) - 0.5) * 0.24 * p.y;
            float x = (p.x - 0.5 + sway) * 2.0;
            float taper = mix(0.92, 0.12, pow(p.y, 0.85));
            float radial = abs(x) / max(0.08, taper);
            float n1 = noise(vec2(p.x * 4.2 + uPhase, p.y * 4.6 - uTime * 3.8));
            float n2 = noise(vec2(p.x * 8.5 - uPhase, p.y * 7.8 - uTime * 6.2));
            float turb = n1 * 0.65 + n2 * 0.35;
            float shape = smoothstep(1.05, 0.12, radial + (turb - 0.42) * 0.48);
            float baseFade = smoothstep(0.0, 0.14, p.y);
            float tipFade = smoothstep(1.0, 0.22 + (1.0 - min(1.0, uIntensity)) * 0.35, p.y);
            float alpha = shape * baseFade * tipFade * min(1.0, uIntensity * 1.15);
            if (alpha < 0.01) discard;
            vec3 coreCol = vec3(1.0, 0.94, 0.72);
            vec3 midCol = vec3(1.0, 0.54, 0.14);
            vec3 tipCol = vec3(0.86, 0.16, 0.06);
            vec3 col = mix(coreCol, midCol, smoothstep(0.08, 0.46, p.y + radial * 0.32));
            col = mix(col, tipCol, smoothstep(0.45, 0.92, p.y));
            gl_FragColor = vec4(col, alpha * 0.88);
          }
        `,
      }));

      // 三向交叉柔羽火焰面片，任意相机角度饱满立体无薄片穿帮
      const flamePlanes = [];
      for (let a = 0; a < 3; a++) {
        const fm = new THREE.Mesh(flamePlaneGeo, flameMat);
        fm.rotation.y = (a / 3) * Math.PI;
        fm.renderOrder = 4;
        fm.visible = bp.isMain;
        fg.add(fm);
        flamePlanes.push(fm);
      }

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
        color: 0xffa94d,
        transparent: true,
        opacity: bp.isMain ? 0.38 : 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.28;
      halo.scale.set(1.25, 1.35, 1);
      fg.add(halo);

      // 5 颗轻盈盘旋上升火星余烬
      const sparks = [];
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(emberDotGeo, emberDotMat);
        sp.visible = bp.isMain;
        fg.add(sp);
        sparks.push({ mesh: sp, phase: bi * 1.9 + s * 1.25, rad: 0.10 + s * 0.04, spd: 0.55 + s * 0.14 });
      }

      group.add(fg);
      upgradedBrazierFlames.push({ group: fg, flamePlanes, flameMat, haloMat, halo, sparks, isMain: bp.isMain, phase: bi * 1.3 });
    }

    // 高精替换 4：4 尊镀银全身骑士铠甲流线羽饰与哥特雕花板甲精修件（同步 armorBody 震颤，100% 独立释放）
    const plumeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.80, -0.02),
      new THREE.Vector3(0, 1.98, -0.10),
      new THREE.Vector3(0, 2.02, -0.25),
      new THREE.Vector3(0, 1.84, -0.34),
      new THREE.Vector3(0, 1.62, -0.36),
    ]);
    const plumeStemGeo = tracker.geo(new THREE.TubeGeometry(plumeCurve, 16, 0.042, 8, false));
    const plumeTipGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.18, 8));
    const gorgetGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 18));
    gorgetGeo.rotateX(Math.PI * 0.5);
    const chestRidgeGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
    const pauldronLameGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.022, 6, 14, Math.PI));
    const beltGeo = tracker.geo(new THREE.TorusGeometry(0.215, 0.024, 8, 18));
    beltGeo.rotateX(Math.PI * 0.5);
    const hiltWingGeo = tracker.geo(new THREE.TorusGeometry(0.12, 0.015, 6, 14, Math.PI));

    for (let ki = 0; ki < knightSpots.length; ki++) {
      const ks = knightSpots[ki];
      const kg = new THREE.Group();
      kg.position.set(ks.x, 0.38, ks.z);
      kg.rotation.y = ks.rotY;

      const bodyPivot = new THREE.Group();
      kg.add(bodyPivot);

      const plumeMat = ks.isHero ? mats.snowVelvet : mats.crimsonCloth;
      const crestHold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.048, 0.09, 8)), mats.gold);
      crestHold.position.set(0, 1.81, -0.02);
      const plumeFlow = new THREE.Mesh(plumeStemGeo, plumeMat);
      const plumeTip = new THREE.Mesh(plumeTipGeo, plumeMat);
      plumeTip.rotation.x = Math.PI;
      plumeTip.position.set(0, 1.54, -0.36);

      // 鎏金颈甲、棱脊护心胸饰与哥特腰甲束带
      const gorget = new THREE.Mesh(gorgetGeo, mats.gold);
      gorget.position.set(0, 1.49, 0.01);
      const chestMedallion = new THREE.Mesh(chestRidgeGeo, mats.polishedSilver);
      chestMedallion.scale.set(0.88, 1.35, 0.36);
      chestMedallion.position.set(0, 1.26, 0.22);
      const chestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.045, 0)), ks.isHero ? mats.armillaryCrystal : mats.gold);
      chestGem.position.set(0, 1.28, 0.26);
      const belt = new THREE.Mesh(beltGeo, mats.gold);
      belt.position.set(0, 0.99, 0);

      // 双肩分层鎏金鳞甲护边
      [-1, 1].forEach((side) => {
        for (let l = 0; l < 2; l++) {
          const lame = new THREE.Mesh(pauldronLameGeo, mats.gold);
          lame.position.set(side * (0.29 + l * 0.02), 1.40 - l * 0.075, 0);
          lame.rotation.y = side * Math.PI * 0.5;
          lame.rotation.z = side * 0.35;
          bodyPivot.add(lame);
        }
      });

      // 大剑雕花双翼护手与剑首镶钻
      const hiltWingL = new THREE.Mesh(hiltWingGeo, mats.gold);
      hiltWingL.position.set(-0.14, 1.08, 0.28);
      hiltWingL.rotation.z = Math.PI * 0.85;
      const hiltWingR = new THREE.Mesh(hiltWingGeo, mats.gold);
      hiltWingR.position.set(0.14, 1.08, 0.28);
      hiltWingR.rotation.z = -Math.PI * 0.85;
      const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.armillaryCrystal);
      pommelGem.position.set(0, 1.36, 0.28);

      bodyPivot.add(crestHold, plumeFlow, plumeTip, gorget, chestMedallion, chestGem, belt, hiltWingL, hiltWingR, pommelGem);
      group.add(kg);

      knightAccentBindings.push({
        pivot: bodyPivot,
        srcBody: matchedKnightBodies.get(ki) || null,
      });
    }
  }

  // =========================================================================
  // 3. 4 盏室内雕花立式烛台灯柱（H.createCarvedLanternPost，暖金烛焰随 elapsed 呼吸微颤）
  //    R9 PointLight 审计收紧：仅保留 x=3.18 一盏实时点光 + heroPortrait 一盏 = 全 3 层总计 <= 2 盏实时 PointLight！
  // =========================================================================
  const lanternSpecs = [
    { x: -13.55, z: 2.48, height: 2.42, withLight: false },
    { x: -2.70, z: 2.48, height: 2.46, withLight: false },
    { x: 3.18, z: 2.52, height: 2.46, withLight: !isSoftware },
    { x: 7.35, z: 2.48, height: 2.42, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xffd47e,
      ironColor: 0x252a38,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true, // 内置 H.createContactShadowDecal 落地接触阴影
      scale: 0.94,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 4. 窗下大理石地坪微尘光粒（H.createSunbeamDustMotes）与极少许白玫瑰花瓣
  // =========================================================================
  const moteSpecs = [
    { x: 1.4, y: 2.3, z: -0.35, w: 4.4, h: 4.2, d: 3.4, count: 56, seed: 101 },
    { x: -8.6, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 202 },
    { x: 11.4, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 303 },
  ];
  const dustMotes = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xfff4c8, 0xffe49e, 0xbae6fd, 0xe0f2fe],
      size: 21,
      opacity: 0.70,
      speed: 0.27,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // 极少许飘落于大理石地坪边缘的白玫瑰花瓣（严格避开 0.028m 高绯红长毯）
  const petalSpecs = [
    { x: 2.35, z: 1.95, w: 1.85, d: 0.95, count: 11, seed: 41 },
    { x: 3.85, z: -1.95, w: 1.65, d: 0.85, count: 9, seed: 52 },
    { x: -8.6, z: -1.78, w: 2.1, d: 0.82, count: 8, seed: 63 },
  ];
  const petalClusters = [];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.76,
      color: 0xf8fbff,
      y: 0.015,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // =========================================================================
  // 5. 新增 3 处原著感 [E] 微交互（克制细腻贴合希尔维亚人设：家谱边几 + 初代女爵画架 + 北境霜星浑天仪）
  // =========================================================================
  const state = {
    genealogyIdx: 0,
    genealogyPulse: 0,
    duchessIdx: 0,
    duchessPulse: 0,
    armillaryIdx: 0,
    armillaryPulse: 0,
    armillarySpinBoost: 0,
  };

  const interactDefs = [
    {
      id: 'genealogy_console',
      label: '翻阅公爵府家谱边几',
      prompt: '按 [E] 翻阅公爵府家谱边几',
      x: 1.55,
      z: 1.45,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = GENEALOGY_NOTES[state.genealogyIdx % GENEALOGY_NOTES.length];
        state.genealogyIdx++;
        state.genealogyPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.2, x: 1.65, y: 1.35, z: 2.45 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'first_duchess_painting',
      label: '端详初代冰系女爵油画',
      prompt: '按 [E] 端详初代冰系女爵油画',
      x: 4.25,
      z: -1.35,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = DUCHESS_NOTES[state.duchessIdx % DUCHESS_NOTES.length];
        state.duchessIdx++;
        state.duchessPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 4.45, y: 2.05, z: -2.35 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'frost_armillary',
      label: '拨动北境霜星浑天仪',
      prompt: '按 [E] 拨动北境霜星浑天仪',
      x: -7.75,
      z: 1.52,
      radius: 1.40,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ARMILLARY_NOTES[state.armillaryIdx % ARMILLARY_NOTES.length];
        state.armillaryIdx++;
        state.armillaryPulse = 1.0;
        state.armillarySpinBoost = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -7.75, y: 1.75, z: 2.42 });
        api.notify(msg, 5000);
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
  // 实时帧更新（零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.6,
    duskFactor: 0.38,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.15,
  };

  const colArmIce = new THREE.Color(0x38bdf8);
  const colArmGlowIce = new THREE.Color(0x93d5fd);
  const colArmFire = new THREE.Color(0xff6b35);
  const colArmGlowFire = new THREE.Color(0xff8e53);
  let armOrbitPhase = 0;

  function sampleFireNightMix() {
    if (sceneVistaPlanes.length > 0) {
      const u = sceneVistaPlanes[0].material && sceneVistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const fm = sampleFireNightMix();

    // 室内烛光环境保底：白昼仍保持柔和暖烛微光，黄昏与星夜自然提亮
    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.38);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.15;

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.45, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.72, indoorEnv);
    }

    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < letterScatterClusters.length; i++) {
      letterScatterClusters[i].update(elapsed, indoorEnv);
    }

    for (let i = 0; i < upgradedFernClusters.length; i++) {
      const uf = upgradedFernClusters[i];
      const sw = 0.4 + indoorEnv.windStrength * 0.85;
      uf.fernBase.sway(elapsed + uf.phase, sw);
      uf.frostTop.sway(elapsed + uf.phase + 0.6, sw * 0.9);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }

    // R7 北境霜星浑天仪：三层黄铜环交错公转自转 + 冰晶核呼吸 + 火夜暖红微光联动（零每帧 GC）
    if (state.armillaryPulse > 0.001) {
      state.armillaryPulse = Math.max(0, state.armillaryPulse - safeDt * 0.55);
    }
    if (state.armillarySpinBoost > 0.001) {
      state.armillarySpinBoost = Math.max(0, state.armillarySpinBoost - safeDt * 0.42);
    }
    const spinRate = 1.0 + state.armillarySpinBoost * 3.8 + fm * 0.85;
    armOrbitPhase += safeDt * spinRate;

    meridianGroup.rotation.y = armOrbitPhase * 0.16;
    eclipticGroup.rotation.y = -armOrbitPhase * 0.28;
    innerOrbitGroup.rotation.y = armOrbitPhase * 0.48;
    innerOrbitGroup.rotation.x = 0.55 + Math.sin(armOrbitPhase * 0.35) * 0.14;

    armCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.026;
    armCoreGroup.rotation.y = armOrbitPhase * 0.82;

    for (let i = 0; i < orbiterBeads.length; i++) {
      const ob = orbiterBeads[i];
      const ang = armOrbitPhase * ob.spd + ob.phase;
      ob.mesh.position.set(Math.cos(ang) * ob.r, ob.y + Math.sin(ang * 2.0) * 0.018, Math.sin(ang) * ob.r);
    }

    const pulseWave = state.armillaryPulse > 0.001 ? Math.sin(state.armillaryPulse * Math.PI) : 0;
    const armBreath = 0.88 + 0.12 * Math.sin(elapsed * 2.4);
    mats.armillaryCrystal.emissive.copy(colArmIce).lerp(colArmFire, fm * 0.62);
    mats.armillaryCrystal.emissiveIntensity = (0.64 + indoorEnv.nightFactor * 0.32 + fm * 0.34 + pulseWave * 1.15) * armBreath;

    armGlowMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.72);
    armGlowMat.opacity = Math.min(0.86, (0.34 + indoorEnv.nightFactor * 0.22 + fm * 0.18 + pulseWave * 0.42) * armBreath);
    const gs = 1.12 + pulseWave * 0.58 + fm * 0.16;
    armGlowSprite.scale.set(gs, gs, 1);

    armFloorAuraMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.78);
    armFloorAuraMat.opacity = Math.min(0.75, 0.14 + 0.05 * Math.sin(elapsed * 2.1) + pulseWave * 0.48 + fm * 0.14);
    const auraScale = 1.0 + (1.0 - state.armillaryPulse) * (state.armillaryPulse > 0.01 ? 0.55 : 0.0) + 0.04 * Math.sin(elapsed * 2.0);
    armFloorAura.scale.setScalar(auraScale);

    // 6 尊青铜火盆高精有机柔羽火焰与火星余烬更新（随火夜回响丝滑同步）
    for (let i = 0; i < upgradedBrazierFlames.length; i++) {
      const bf = upgradedBrazierFlames[i];
      const baseLvl = bf.isMain ? 0.48 : 0.0;
      const lvl = baseLvl + fm * (1.35 - baseLvl);
      const flameVis = lvl > 0.015;
      for (let p = 0; p < bf.flamePlanes.length; p++) {
        bf.flamePlanes[p].visible = flameVis;
      }
      if (flameVis) {
        bf.flameMat.uniforms.uTime.value = elapsed;
        bf.flameMat.uniforms.uIntensity.value = lvl;
      }

      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.5 + bf.phase);
      bf.haloMat.opacity = Math.min(0.82, (bf.isMain ? 0.32 : 0.04) + fm * 0.52) * flicker;
      const hs = 1.05 + lvl * 0.75;
      bf.halo.scale.set(hs, hs * 1.12, 1);

      const showSparks = lvl > 0.15;
      for (let s = 0; s < bf.sparks.length; s++) {
        const sp = bf.sparks[s];
        sp.mesh.visible = showSparks;
        if (showSparks) {
          const cycle = (elapsed * sp.spd * (0.85 + fm * 0.7) + sp.phase) % 1.0;
          const ang = elapsed * 2.4 + sp.phase * 2.3;
          const r = sp.rad * (0.75 + cycle * 0.9);
          sp.mesh.position.set(Math.cos(ang) * r, 0.12 + cycle * (0.75 + fm * 0.65), Math.sin(ang) * r);
          const sc = (1.0 - cycle) * (0.7 + lvl * 0.55);
          sp.mesh.scale.setScalar(Math.max(0.05, sc));
        }
      }
    }

    // 同步 4 尊镀银骑士板甲精修件与原生 armorBody 震颤姿态
    for (let i = 0; i < knightAccentBindings.length; i++) {
      const kb = knightAccentBindings[i];
      if (kb.srcBody) {
        kb.pivot.rotation.copy(kb.srcBody.rotation);
      }
    }

    // 翻阅家谱边几的暖金柔光脉动衰减
    if (state.genealogyPulse > 0.001) {
      state.genealogyPulse = Math.max(0, state.genealogyPulse - safeDt * 0.75);
      const pulse = Math.sin(state.genealogyPulse * Math.PI);
      manuscriptGlowMat.opacity = pulse * 0.48;
      const sc = 1.18 + (1.0 - state.genealogyPulse) * 0.45;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 端详初代冰系女爵油画的霜蓝柔光脉动衰减
    if (state.duchessPulse > 0.001) {
      state.duchessPulse = Math.max(0, state.duchessPulse - safeDt * 0.68);
      const pulse = Math.sin(state.duchessPulse * Math.PI);
      duchessAuraMat.opacity = pulse * 0.36;
      if (heroPortrait.lampMat) {
        heroPortrait.lampMat.emissiveIntensity += pulse * 1.15;
      }
      if (heroPortrait.light) {
        heroPortrait.light.intensity += pulse * 0.95;
      }
    } else if (duchessAuraMat.opacity > 0) {
      duchessAuraMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    letterScatterClusters.length = 0;
    upgradedFernClusters.length = 0;
    upgradedBrazierFlames.length = 0;
    knightAccentBindings.length = 0;
    sceneVistaPlanes.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
