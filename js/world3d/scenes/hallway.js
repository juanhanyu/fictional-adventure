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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_hallway';

  // 安全克隆共享贴图并设置独立平铺倍率（绝不污染全局共享贴图）
  function cloneRepeatTex(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全读取 worldTex PBR 法线与粗糙度通道（兼容 tex.userData.* 与 worldTex.normals/roughness.*）
  function resolveNormalTex(baseTex, fallbackKey, rx, ry) {
    const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  function resolveRoughTex(baseTex, fallbackKey, rx, ry) {
    const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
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

  // 生成雪瓷青花细颈宫廷瓷瓶釉面贴图
  function makePorcelainVaseTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.42, '#f1f7fe');
    bg.addColorStop(0.84, '#e3eefb');
    bg.addColorStop(1.0, '#d6e5f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口、肩部与圈足皇家蓝青花纹带 + 细金线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 10, 256, 9);
    g.fillRect(0, 54, 256, 6);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#e5c26b';
    g.fillRect(0, 20, 256, 3);
    g.fillRect(0, 61, 256, 2.5);
    g.fillRect(0, 220, 256, 3);

    // 缠枝雪莲与冰蓝卷草纹饰
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 142;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.62)';
        g.beginPath();
        g.ellipse(0, -17, 4.2, 10.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(cx + 21, cy - 10);
      g.quadraticCurveTo(cx + 32, cy - 28, cx + 43, cy - 8);
      g.quadraticCurveTo(cx + 32, cy + 26, cx + 21, cy + 12);
      g.stroke();
    }

    // 冰晶回纹饰带
    g.strokeStyle = 'rgba(22,88,235,0.48)';
    g.lineWidth = 1.5;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 76); g.lineTo(x + 8, 86); g.lineTo(x, 96); g.lineTo(x - 8, 86);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(x, 194); g.lineTo(x + 8, 204); g.lineTo(x, 214); g.lineTo(x - 8, 204);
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

  // 生成墙根自然环境光遮蔽（AO）柔化过渡贴图
  function makeWallAoTex() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0.0, 'rgba(18,30,54,0.34)');
    gr.addColorStop(0.32, 'rgba(22,36,64,0.16)');
    gr.addColorStop(0.7, 'rgba(26,42,74,0.05)');
    gr.addColorStop(1.0, 'rgba(26,42,74,0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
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
  // 共享核心 PBR 材质库（全由 tracker 托管，统一安全可选链挂载法线与粗糙度）
  // =========================================================================
  const baseCarpet = worldTex.royalCarpet('#7f1d28', '#e8c776');
  const baseDamask = worldTex.damaskWallpaper('#e6eef8', '#c3d5ec');
  const baseStone = worldTex.stoneWall('porcelain');
  const baseDarkWood = worldTex.woodPlanks('dark');
  const baseWarmWood = worldTex.woodPlanks('warm');

  const marbleMap = cloneRepeatTex(texLib?.marble?.map, 13.5, 2.5);
  const marbleNorm = cloneRepeatTex(texLib?.marble?.normalMap, 13.5, 2.5)
    || resolveNormalTex(texLib?.marble?.map, 'marble', 13.5, 2.5);
  const marbleRough = cloneRepeatTex(texLib?.marble?.roughnessMap, 13.5, 2.5)
    || resolveRoughTex(texLib?.marble?.map, 'marble', 13.5, 2.5);

  const carpetTex = cloneRepeatTex(baseCarpet, 16, 1);
  const carpetNorm = resolveNormalTex(baseCarpet, 'tapestry', 16, 1);
  const carpetRough = resolveRoughTex(baseCarpet, 'tapestry', 16, 1);

  const damaskTex = cloneRepeatTex(baseDamask, 18, 1.4);
  const damaskNorm = resolveNormalTex(baseDamask, 'tapestry', 18, 1.4);
  const damaskRough = resolveRoughTex(baseDamask, 'tapestry', 18, 1.4);

  const stoneClerestoryTex = cloneRepeatTex(baseStone, 15, 2.2);
  const stoneClerestoryNorm = resolveNormalTex(baseStone, 'ashlar', 15, 2.2);
  const stoneClerestoryRough = resolveRoughTex(baseStone, 'ashlar', 15, 2.2);

  const stoneEndTex = cloneRepeatTex(baseStone, 3.2, 3.6);
  const stoneEndNorm = resolveNormalTex(baseStone, 'ashlar', 3.2, 3.6);
  const stoneEndRough = resolveRoughTex(baseStone, 'ashlar', 3.2, 3.6);

  const porcelainWallNorm = resolveNormalTex(null, 'marble', 10, 1.2);
  const porcelainWallRough = resolveRoughTex(null, 'marble', 10, 1.2);
  const porcelainTrimNorm = resolveNormalTex(null, 'ashlar', 12, 1.4);
  const porcelainTrimRough = resolveRoughTex(null, 'ashlar', 12, 1.4);
  const carvedStoneNorm = resolveNormalTex(null, 'ashlar', 2.2, 3.4);
  const carvedStoneRough = resolveRoughTex(null, 'ashlar', 2.2, 3.4);
  const ceilingNorm = resolveNormalTex(null, 'plaster', 16, 3.0);
  const ceilingRough = resolveRoughTex(null, 'plaster', 16, 3.0);

  const darkWoodTex = cloneRepeatTex(baseDarkWood?.map, 1.5, 2.2);
  const darkWoodNorm = resolveNormalTex(baseDarkWood?.map, 'walnut', 1.5, 2.2);
  const darkWoodRough = resolveRoughTex(baseDarkWood?.map, 'walnut', 1.5, 2.2);
  const warmWoodTex = cloneRepeatTex(baseWarmWood?.map, 1.6, 2.0);
  const warmWoodNorm = resolveNormalTex(baseWarmWood?.map, 'walnut', 1.6, 2.0);
  const warmWoodRough = resolveRoughTex(baseWarmWood?.map, 'walnut', 1.6, 2.0);

  const ironNorm = resolveNormalTex(null, 'iron', 2.4, 2.4);
  const ironRough = resolveRoughTex(null, 'iron', 2.4, 2.4);
  const armorNorm = resolveNormalTex(null, 'iron', 3.6, 3.6);
  const armorRough = resolveRoughTex(null, 'iron', 3.6, 3.6);
  const velvetNorm = resolveNormalTex(null, 'tapestry', 2.5, 5.0);
  const porcelainVaseTex = makePorcelainVaseTex();
  const wallAoTex = makeWallAoTex();
  const crestTex = makeCrestTex();

  const mats = {
    marbleFloor: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5f8fd,
      map: marbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: marbleRough,
      roughness: 0.21,
      metalness: 0.06,
      clearcoat: 0.44,
      clearcoatRoughness: 0.16,
    })),
    wallAo: tracker.mat(new THREE.MeshBasicMaterial({
      map: wallAoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })),
    carpet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: carpetTex,
      normalMap: carpetNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: carpetRough,
      roughness: 0.9,
      metalness: 0.04,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf2fa,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: porcelainWallRough,
      roughness: 0.36,
      metalness: 0.07,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd7e2f0,
      normalMap: porcelainTrimNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughnessMap: porcelainTrimRough,
      roughness: 0.44,
      metalness: 0.08,
    })),
    wainscotPanel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf7,
      normalMap: resolveNormalTex(null, 'marble', 2.0, 2.0),
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: resolveRoughTex(null, 'marble', 2.0, 2.0),
      roughness: 0.32,
      metalness: 0.06,
    })),
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3ecf7,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: carvedStoneRough,
      roughness: 0.48,
      metalness: 0.07,
    })),
    damaskWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f9ff,
      map: damaskTex,
      normalMap: damaskNorm,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: damaskRough,
      roughness: 0.72,
      metalness: 0.04,
    })),
    stoneWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6edf7,
      map: stoneClerestoryTex,
      normalMap: stoneClerestoryNorm,
      normalScale: new THREE.Vector2(0.64, 0.64),
      roughnessMap: stoneClerestoryRough,
      roughness: 0.66,
      metalness: 0.05,
    })),
    stoneEndWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eaf5,
      map: stoneEndTex,
      normalMap: stoneEndNorm,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: stoneEndRough,
      roughness: 0.66,
      metalness: 0.05,
    })),
    vaultCeiling: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e3f0,
      normalMap: ceilingNorm,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: ceilingRough,
      roughness: 0.74,
      metalness: 0.04,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36c,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.1, 0.1),
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99f49,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.34,
      metalness: 0.84,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc59a47,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.32,
      metalness: 0.84,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4c32,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.44,
      metalness: 0.78,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb86a3a,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.36,
      metalness: 0.8,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: ironRough,
      roughness: 0.4,
      metalness: 0.86,
    })),
    silverArmor: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe8f4,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: armorRough,
      roughness: 0.18,
      metalness: 0.94,
    })),
    darkSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2434,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.34,
      metalness: 0.88,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      map: darkWoodTex,
      normalMap: darkWoodNorm,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughnessMap: darkWoodRough,
      roughness: 0.6,
      metalness: 0.08,
    })),
    mahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b2520,
      map: warmWoodTex,
      normalMap: warmWoodNorm,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: warmWoodRough,
      roughness: 0.5,
      metalness: 0.1,
    })),
    creamWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf3e0,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.44,
      metalness: 0.06,
    })),
    frostWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ec5ea,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughness: 0.36,
      metalness: 0.14,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.88,
      metalness: 0.05,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3f8f,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.82,
      metalness: 0.08,
    })),
    royalBlueDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x112b68,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.86,
      metalness: 0.06,
    })),
    snowMatBoard: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fd,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.68,
      metalness: 0.04,
    })),
    darkSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3346,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.54,
      metalness: 0.14,
    })),
    porcelainVase: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: porcelainVaseTex,
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })),
    botanicalStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x25533e,
      roughness: 0.64,
      metalness: 0.04,
    })),
    fernDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x245e46,
      roughness: 0.56,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    fernSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c9684,
      roughness: 0.5,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    roseWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    roseIce: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2e2ff,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    roseRoyal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b83f0,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    lilyPearl: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfefeff,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.45,
      side: THREE.DoubleSide,
    })),
    sapphireGem: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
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

  // 1. 抛光雪瓷大理石地面 + 墙根自然环境光遮蔽 + 暗石镶边 + 48 米绯红鎏金长毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10.4)), mats.marbleFloor);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  archGroup.add(floor);

  // 后墙与东西端墙墙根自然明暗阴影过渡带（避开露台与花园拱门净口）
  const backAoSpans = [
    { x0: -25.6, x1: -4.65 },
    { x0: -2.55, x1: 0.08 },
    { x0: 2.72, x1: 25.6 },
  ];
  backAoSpans.forEach((sp) => {
    const aoW = sp.x1 - sp.x0;
    const aoStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(aoW, 0.78)), mats.wallAo);
    aoStrip.rotation.x = -Math.PI * 0.5;
    aoStrip.position.set((sp.x0 + sp.x1) * 0.5, 0.008, -2.98);
    archGroup.add(aoStrip);
  });
  [-25.18, 25.18].forEach((ex) => {
    const endAo = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.8, 0.72)), mats.wallAo);
    endAo.rotation.x = -Math.PI * 0.5;
    endAo.rotation.z = ex < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    endAo.position.set(ex, 0.008, 0.35);
    archGroup.add(endAo);
  });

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

  // 2. 后墙三段式基底结构（保持精确尺寸供远景透窗层无缝开孔并复用升级后的 PBR 材质）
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

  // =========================================================================
  // 哥特巴洛克建筑精雕共享部件工厂（簇柱 / 雕刻拱心石 / 拱顶结 / 立体拱券 / 凹框护墙板）
  // =========================================================================

  // 共享 Lathe 哥特柱础与卷叶钟形柱头几何体
  const atticBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.32, 0.11),
    new THREE.Vector2(0.295, 0.13),
    new THREE.Vector2(0.285, 0.17),
    new THREE.Vector2(0.245, 0.21),
    new THREE.Vector2(0.27, 0.25),
    new THREE.Vector2(0.24, 0.31),
    new THREE.Vector2(0.205, 0.36),
    new THREE.Vector2(0.22, 0.39),
    new THREE.Vector2(0.185, 0.42),
    new THREE.Vector2(0.001, 0.42),
  ], 16));

  const foliateCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.215, 0.035),
    new THREE.Vector2(0.18, 0.075),
    new THREE.Vector2(0.205, 0.15),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.315, 0.305),
    new THREE.Vector2(0.34, 0.335),
    new THREE.Vector2(0.34, 0.38),
    new THREE.Vector2(0.001, 0.38),
  ], 16));

  // 卷叶柱头雕花蜗卷叶瓣（ExtrudeGeometry 立体卷草）
  const acanthusLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.048, 0.0);
    s.quadraticCurveTo(-0.068, 0.12, -0.042, 0.24);
    s.quadraticCurveTo(0.0, 0.31, 0.042, 0.24);
    s.quadraticCurveTo(0.068, 0.12, 0.048, 0.0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    g.center();
    return tracker.geo(g);
  })();

  // 梯形倒角雕刻拱心石（Keystone）几何体
  const carvedKeystoneGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.11, -0.2);
    s.lineTo(0.11, -0.2);
    s.lineTo(0.18, 0.19);
    s.lineTo(0.15, 0.24);
    s.lineTo(-0.15, 0.24);
    s.lineTo(-0.18, 0.19);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    g.center();
    return tracker.geo(g);
  })();

  const keystoneCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const vaultBossRingGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.11, 8));
  const vaultBossPetalGeo = tracker.geo(new THREE.ConeGeometry(0.095, 0.28, 5));
  const vaultBossPendantGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.045, 0.06),
    new THREE.Vector2(0.105, 0.14),
    new THREE.Vector2(0.075, 0.22),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.001, 0.28),
  ], 10));
  const crocketKnotGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 1));

  // 构建雕刻拱心石组
  function buildCarvedKeystone(scale = 1.0, withCrest = true) {
    const kg = new THREE.Group();
    const stone = new THREE.Mesh(carvedKeystoneGeo, mats.carvedStone);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.4, 0.065, 0.29)), mats.gold);
    cap.position.y = 0.23;
    kg.add(stone, cap);
    if (withCrest) {
      const crest = new THREE.Mesh(keystoneCrestGeo, mats.gold);
      crest.scale.set(0.95, 1.38, 0.35);
      crest.position.set(0, 0.01, 0.135);
      const scrollL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.016, 6, 12, Math.PI * 1.15)), mats.antiqueGold);
      scrollL.position.set(-0.085, -0.02, 0.128);
      scrollL.rotation.z = Math.PI * 0.45;
      const scrollR = scrollL.clone();
      scrollR.position.x = 0.085;
      scrollR.rotation.z = -Math.PI * 1.45;
      kg.add(crest, scrollL, scrollR);
    }
    kg.scale.setScalar(scale);
    return kg;
  }

  // 构建中央镀金雕花拱顶结（Vault Boss）
  function buildVaultBoss(scale = 1.0) {
    const bg = new THREE.Group();
    const collar = new THREE.Mesh(vaultBossRingGeo, mats.carvedStone);
    collar.position.y = 0.02;
    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.036, 8, 16)), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = -0.04;
    bg.add(collar, goldRim);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(vaultBossPetalGeo, i % 2 === 0 ? mats.gold : mats.antiqueGold);
      petal.position.set(Math.cos(a) * 0.2, -0.06, Math.sin(a) * 0.2);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = -a + Math.PI * 0.5;
      petal.rotation.x = Math.PI * 0.62;
      petal.scale.set(1.0, 1.0, 0.45);
      bg.add(petal);
    }

    const pendant = new THREE.Mesh(vaultBossPendantGeo, mats.gold);
    pendant.position.y = -0.3;
    bg.add(pendant);
    bg.scale.setScalar(scale);
    return bg;
  }

  // 构建哥特簇柱（核心柱身 + 4 根附柱细柱 + Lathe 线脚柱础 + 卷叶雕花柱头 + 束柱环）
  function buildClusteredPier({
    x, z, height = 4.5, scale = 1.0, baseY = 0,
    engagedWall = false, includeCap = true, ringFractions = [0.38, 0.72],
  }) {
    const cg = new THREE.Group();
    cg.position.set(x, baseY, z);

    const baseH = 0.42 * scale;
    const capH = includeCap ? 0.42 * scale : 0;
    const shaftH = Math.max(0.4, height - baseH - capH);
    const shaftMidY = baseH + shaftH * 0.5;

    // 阶梯倒角石座 + Lathe 经典哥特柱础
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.68 * scale, 0.14 * scale, (engagedWall ? 0.46 : 0.68) * scale)),
      mats.porcelainTrim
    );
    plinth.position.y = 0.07 * scale;
    const latheBase = new THREE.Mesh(atticBaseGeo, mats.carvedStone);
    latheBase.scale.set(scale, scale, (engagedWall ? 0.74 : 1.0) * scale);
    latheBase.position.y = 0.06 * scale;
    cg.add(plinth, latheBase);

    // 核心八棱柱身
    const core = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.175 * scale, 0.19 * scale, shaftH, 8)),
      mats.porcelain
    );
    core.position.y = shaftMidY;
    cg.add(core);

    // 4 根环抱附柱细柱（墙面贴壁柱朝前展开，独立门廊簇柱四向对称）
    const colonnetteOffsets = engagedWall
      ? [
          [-0.19 * scale, 0.08 * scale],
          [0.19 * scale, 0.08 * scale],
          [-0.105 * scale, 0.185 * scale],
          [0.105 * scale, 0.185 * scale],
        ]
      : [
          [-0.175 * scale, 0.175 * scale],
          [0.175 * scale, 0.175 * scale],
          [-0.175 * scale, -0.175 * scale],
          [0.175 * scale, -0.175 * scale],
        ];
    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.056 * scale, 0.062 * scale, shaftH + 0.04 * scale, 10));
    const colRingGeo = tracker.geo(new THREE.TorusGeometry(0.07 * scale, 0.015 * scale, 6, 12));
    colRingGeo.rotateX(Math.PI * 0.5);

    colonnetteOffsets.forEach(([ox, oz]) => {
      const col = new THREE.Mesh(colGeo, mats.carvedStone);
      col.position.set(ox, shaftMidY, oz);
      cg.add(col);
      ringFractions.forEach((rf) => {
        const ring = new THREE.Mesh(colRingGeo, mats.gold);
        ring.position.set(ox, baseH + shaftH * rf, oz);
        cg.add(ring);
      });
    });

    // 柱身鎏金束腰环带（Annulet）
    ringFractions.forEach((rf) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.205 * scale, 0.022 * scale, 8, 16)),
        mats.antiqueGold
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = baseH + shaftH * rf;
      cg.add(band);
    });

    // 卷叶雕花哥特柱头（钟形柱头 + 环绕卷草叶瓣 + 阶梯顶板 + 鎏金领线）
    if (includeCap) {
      const capY = baseH + shaftH;
      const bell = new THREE.Mesh(foliateCapGeo, mats.carvedStone);
      bell.scale.set(scale, scale, (engagedWall ? 0.8 : 1.0) * scale);
      bell.position.y = capY;
      const neckGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.225 * scale, 0.024 * scale, 8, 18)),
        mats.gold
      );
      neckGold.rotation.x = Math.PI * 0.5;
      neckGold.position.y = capY + 0.03 * scale;
      cg.add(bell, neckGold);

      const leafCount = engagedWall ? 5 : 8;
      for (let li = 0; li < leafCount; li++) {
        const a = engagedWall
          ? (-Math.PI * 0.42 + (li / (leafCount - 1)) * Math.PI * 0.84)
          : ((li / leafCount) * Math.PI * 2);
        const leaf = new THREE.Mesh(acanthusLeafGeo, li % 2 === 0 ? mats.porcelainTrim : mats.gold);
        const r = 0.24 * scale;
        leaf.position.set(Math.sin(a) * r, capY + 0.2 * scale, Math.cos(a) * r);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = a;
        leaf.rotation.x = -0.34;
        leaf.scale.setScalar(scale * 0.96);
        cg.add(leaf);
      }

      const abacus = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.72 * scale, 0.1 * scale, (engagedWall ? 0.54 : 0.72) * scale)),
        mats.porcelainTrim
      );
      abacus.position.y = capY + 0.36 * scale;
      const abacusGold = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.76 * scale, 0.045 * scale, (engagedWall ? 0.58 : 0.76) * scale)),
        mats.gold
      );
      abacusGold.position.y = capY + 0.42 * scale;
      cg.add(abacus, abacusGold);
    }

    return cg;
  }

  // 构建阶梯双层立体半圆拱券 + 雕刻拱心石（Archivolts + Keystone）
  function buildSteppedRoundArchivolt({
    radius, springY, z = 0.12, outerOrder = true, withCrockets = false, keystoneScale = 0.9,
  }) {
    const ag = new THREE.Group();
    // 内层倒角细拱券 + 鎏金内嵌珠边
    const innerArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - 0.11, 0.072, 10, 28, Math.PI)),
      mats.porcelainTrim
    );
    innerArch.position.set(0, springY, z - 0.03);
    const goldFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - 0.18, 0.028, 8, 28, Math.PI)),
      mats.gold
    );
    goldFillet.position.set(0, springY, z + 0.02);
    // 主阶梯立体石拱券
    const mainArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.135, 12, 30, Math.PI)),
      mats.carvedStone
    );
    mainArch.position.set(0, springY, z + 0.04);
    ag.add(innerArch, goldFillet, mainArch);

    if (outerOrder) {
      const hoodArch = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius + 0.155, 0.064, 10, 30, Math.PI)),
        mats.porcelainTrim
      );
      hoodArch.position.set(0, springY, z + 0.11);
      const hoodGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius + 0.11, 0.024, 8, 28, Math.PI)),
        mats.antiqueGold
      );
      hoodGold.position.set(0, springY, z + 0.13);
      ag.add(hoodArch, hoodGold);
    }

    if (withCrockets) {
      const crocketR = radius + 0.23;
      for (let i = 1; i <= 9; i++) {
        if (i === 5) continue; // 顶心留给拱心石
        const ang = (i / 10) * Math.PI;
        const ck = new THREE.Mesh(crocketKnotGeo, i % 2 === 0 ? mats.gold : mats.carvedStone);
        ck.position.set(Math.cos(ang) * crocketR, springY + Math.sin(ang) * crocketR, z + 0.12);
        ck.scale.set(0.95, 1.35, 0.72);
        ck.rotation.z = ang - Math.PI * 0.5;
        ag.add(ck);
      }
    }

    const keystone = buildCarvedKeystone(keystoneScale, true);
    keystone.position.set(0, springY + radius + 0.04, z + 0.1);
    ag.add(keystone);
    return ag;
  }

  // 构建双弧真哥特尖拱石套（左右圆弧严格交汇于尖顶）
  function makePointedArchHalfCurve(centerOffsetX, arcRadius, springY, zOff, side, segs = 14) {
    // side = +1 右拱弧（圆心在 -centerOffsetX）；side = -1 左拱弧（圆心在 +centerOffsetX）
    const cx = -side * centerOffsetX;
    const apexCos = Math.min(0.995, Math.max(0.05, centerOffsetX / arcRadius));
    const apexAng = Math.acos(apexCos); // 弧端至尖顶的角度
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * apexAng;
      const px = cx + side * Math.cos(a) * arcRadius;
      const py = springY + Math.sin(a) * arcRadius;
      pts.push(new THREE.Vector3(px, py, zOff));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  // 2b. 后墙 3D 立体凹框护墙板模块（踢脚线收口 + 立体外框凸线 + 鎏金内斜边 + 内嵌镶板 + 雕花腰线托齿 + 小壁柱）
  // 严格避开全部 9 扇后墙门及露台(-4.62..-2.58)/花园(0.10..2.70)双透窗拱门
  const wainscotBays = [
    { x0: -25.35, x1: -24.55, panels: 1 },
    { x0: -23.82, x1: -20.18, panels: 3 },
    { x0: -16.82, x1: -15.0, panels: 1 },
    { x0: -12.18, x1: -10.02, panels: 1 },
    { x0: -7.18, x1: -5.02, panels: 1 },
    { x0: -2.2, x1: -0.42, panels: 1 },
    { x0: 3.28, x1: 3.6, panels: 1 },
    { x0: 4.2, x1: 5.02, panels: 1 },
    { x0: 7.82, x1: 9.98, panels: 1 },
    { x0: 12.82, x1: 14.6, panels: 1 },
    { x0: 17.38, x1: 17.78, panels: 1 },
    { x0: 18.42, x1: 18.92, panels: 1 },
    { x0: 21.48, x1: 22.42, panels: 1 },
    { x0: 23.18, x1: 25.38, panels: 2 },
  ];

  const wainscotDentilGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.065, 0.08));
  const wainscotBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));

  function buildWainscotSpan(parent, x0, x1, panelCount) {
    const totalW = x1 - x0;
    if (totalW < 0.28) return;
    const midX = (x0 + x1) * 0.5;

    // 阶梯踢脚线压顶线脚与雕花护墙腰线扶手轨
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.065, 0.14)), mats.carvedStone);
    plinthCap.position.set(midX, 0.34, -3.325);
    const railMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.085, 0.16)), mats.carvedStone);
    railMolding.position.set(midX, 1.62, -3.315);
    const railHandLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.05, 0.2)), mats.porcelain);
    railHandLip.position.set(midX, 1.71, -3.295);
    parent.add(plinthCap, railMolding, railHandLip);

    // 腰线下方细密建筑齿饰托块
    for (let dx = x0 + 0.12; dx <= x1 - 0.12; dx += 0.26) {
      const dentil = new THREE.Mesh(wainscotDentilGeo, mats.porcelainTrim);
      dentil.position.set(dx, 1.555, -3.31);
      parent.add(dentil);
    }

    // 分跨立体凹框护墙板模块（外凸框条 + 内嵌斜边金线 + 凹进雪瓷镶板 + 中央菱花浮雕）
    const bayW = totalW / panelCount;
    for (let p = 0; p < panelCount; p++) {
      const bx0 = x0 + p * bayW;
      const bx = bx0 + bayW * 0.5;
      const pw = bayW - 0.12;
      if (pw < 0.2) continue;

      // 宽跨段中间增设垂直细凹槽护墙壁柱（pilaster）
      if (p > 0) {
        const divPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.24, 0.11)), mats.carvedStone);
        divPil.position.set(bx0, 0.98, -3.325);
        const divGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 1.12, 0.12)), mats.antiqueGold);
        divGold.position.set(bx0, 0.98, -3.32);
        parent.add(divPil, divGold);
      }

      // 上下左右立体外框凸线（严格环绕中区 y=0.42..1.52，与 near 层大理石浮雕板零冲突）
      const railH = 0.075;
      const stileW = Math.min(0.08, pw * 0.16);
      const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, railH, 0.085)), mats.porcelainTrim);
      topBar.position.set(bx, 1.49, -3.332);
      const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, railH, 0.085)), mats.porcelainTrim);
      botBar.position.set(bx, 0.45, -3.332);
      const leftBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, 1.11, 0.085)), mats.porcelainTrim);
      leftBar.position.set(bx - pw * 0.5 + stileW * 0.5, 0.97, -3.332);
      const rightBar = leftBar.clone();
      rightBar.position.x = bx + pw * 0.5 - stileW * 0.5;
      parent.add(topBar, botBar, leftBar, rightBar);

      // 内圈鎏金细线脚（四边凹槽镶金线）
      const inW = pw - stileW * 2;
      if (inW > 0.16) {
        const gTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(inW + 0.03, 0.024, 0.055)), mats.antiqueGold);
        gTop.position.set(bx, 1.44, -3.344);
        const gBot = gTop.clone();
        gBot.position.y = 0.5;
        const gL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.95, 0.055)), mats.antiqueGold);
        gL.position.set(bx - inW * 0.5, 0.97, -3.344);
        const gR = gL.clone();
        gR.position.x = bx + inW * 0.5;
        // 凹进式内嵌雪瓷镶板（贴合墙面形成真实层次）
        const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(inW - 0.04, 0.9, 0.022)), mats.wainscotPanel);
        inlay.position.set(bx, 0.97, -3.362);
        parent.add(gTop, gBot, gL, gR, inlay);

        if (inW > 0.52) {
          const boss = new THREE.Mesh(wainscotBossGeo, mats.antiqueGold);
          boss.scale.set(1.25, 1.65, 0.22);
          boss.position.set(bx, 0.97, -3.35);
          parent.add(boss);
        }
      }
    }
  }

  wainscotBays.forEach((wb) => buildWainscotSpan(archGroup, wb.x0, wb.x1, wb.panels));

  // 3. 东西两端宏伟封闭墙体（绝无穿帮）+ 端墙凹框护墙板与双层哥特尖拱盲拱
  const endWallGeo = tracker.geo(new THREE.BoxGeometry(0.5, 9.8, 8.2));
  const westWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  westWall.position.set(-25.8, 4.9, 0.35);
  const eastWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  eastWall.position.set(25.8, 4.9, 0.35);
  archGroup.add(westWall, eastWall);

  [-25.5, 25.5].forEach((wx) => {
    const dir = wx < 0 ? 1 : -1;
    const endDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.65, 7.6)), mats.porcelain);
    endDado.position.set(wx, 0.825, 0.35);
    const endRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.12, 7.6)), mats.carvedStone);
    endRail.position.set(wx, 1.68, 0.35);
    const endRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.045, 7.6)), mats.gold);
    endRailGold.position.set(wx, 1.76, 0.35);
    archGroup.add(endDado, endRail, endRailGold);

    // 端墙两侧实体护墙段凹框雕饰（避开西育婴室 z=0.2 与东酒窖 z=1.1 门口）
    const endPanelZs = wx < 0 ? [-2.2, 2.55] : [-2.2, -0.75, 2.95];
    endPanelZs.forEach((pz) => {
      const pFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.08, 1.15)), mats.porcelainTrim);
      pFrame.position.set(wx + dir * 0.08, 0.96, pz);
      const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.9, 0.96)), mats.antiqueGold);
      pGold.position.set(wx + dir * 0.09, 0.96, pz);
      const pInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.82, 0.88)), mats.wainscotPanel);
      pInlay.position.set(wx + dir * 0.095, 0.96, pz);
      archGroup.add(pFrame, pGold, pInlay);
    });

    // 端墙双弧尖拱哥特石拱券 + 雕刻拱心石
    const endArchGroup = new THREE.Group();
    endArchGroup.position.set(wx + dir * 0.08, 0, 0.2);
    endArchGroup.rotation.y = dir * Math.PI * 0.5;
    [-1, 1].forEach((side) => {
      const cOuter = makePointedArchHalfCurve(0.85, 4.35, 5.75, 0.05, side, 16);
      const cInner = makePointedArchHalfCurve(0.85, 4.12, 5.75, 0.02, side, 16);
      endArchGroup.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cOuter, 18, 0.145, 8, false)), mats.carvedStone),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cInner, 18, 0.065, 8, false)), mats.gold)
      );
    });
    const endKey = buildCarvedKeystone(1.05, true);
    endKey.position.set(0, 5.75 + Math.sqrt(4.35 * 4.35 - 0.85 * 0.85) - 0.06, 0.12);
    endArchGroup.add(endKey);
    archGroup.add(endArchGroup);
  });

  // 4. 高挑哥特四分肋拱（Quadripartite Vault）天花板 + 中央镀金雕花拱顶结（高达 9.6m）
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 8.8)), mats.vaultCeiling);
  ceilingSlab.rotation.x = Math.PI * 0.5;
  ceilingSlab.position.set(0, 9.6, 0.3);
  archGroup.add(ceilingSlab);

  // 纵向主脊肋（带双侧倒角线脚与鎏金脊线）
  const spineBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.24, 0.32)), mats.carvedStone);
  spineBeam.position.set(0, 9.44, 0.2);
  const spineLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.1, 0.2)), mats.porcelainTrim);
  spineLower.position.set(0, 9.3, 0.2);
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.048, 0.1)), mats.gold);
  spineGold.position.set(0, 9.24, 0.2);
  archGroup.add(spineBeam, spineLower, spineGold);

  // 11 组哥特簇柱、双弧横拱肋、立体弧形四分对角肋拱、托架壁灯与中央镀金雕花拱顶结
  const pilasterXs = [-24.2, -19.8, -15.9, -11.1, -6.1, -1.1, 3.9, 8.9, 13.7, 18.1, 22.8];
  const portraitPierSet = new Set([-15.9, -11.1, -6.1, -1.1, 8.9, 13.7]);
  const twinColBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.115, 0.15),
    new THREE.Vector2(0.085, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ], 12));
  const twinColShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 3.96, 10));
  const twinColCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.135, 0.18),
    new THREE.Vector2(0.15, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ], 12));
  const twinColRingGeo = tracker.geo(new THREE.TorusGeometry(0.084, 0.016, 6, 14));
  twinColRingGeo.rotateX(Math.PI * 0.5);

  const pilCorbelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.38, 0.38),
    new THREE.Vector2(0.38, 0.44),
    new THREE.Vector2(0.001, 0.44),
  ], 10));
  const sconceGlowMats = [];

  // 预生成标准横向尖拱肋（单柱共享，沿二次贝塞尔曲线形成优雅尖拱轮廓）
  const transBackCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.82, -3.28),
    new THREE.Vector3(0, 8.65, -2.52),
    new THREE.Vector3(0, 9.42, 0.2)
  );
  const transFrontCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.82, 3.68),
    new THREE.Vector3(0, 8.65, 2.92),
    new THREE.Vector3(0, 9.42, 0.2)
  );
  const transBackGeo = tracker.geo(new THREE.TubeGeometry(transBackCurve, 18, 0.14, 8, false));
  const transFrontGeo = tracker.geo(new THREE.TubeGeometry(transFrontCurve, 18, 0.14, 8, false));
  const transBackGoldCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.78, -3.16),
    new THREE.Vector3(0, 8.54, -2.42),
    new THREE.Vector3(0, 9.28, 0.2)
  );
  const transFrontGoldCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.78, 3.56),
    new THREE.Vector3(0, 8.54, 2.82),
    new THREE.Vector3(0, 9.28, 0.2)
  );
  const transBackGoldGeo = tracker.geo(new THREE.TubeGeometry(transBackGoldCurve, 16, 0.036, 6, false));
  const transFrontGoldGeo = tracker.geo(new THREE.TubeGeometry(transFrontGoldCurve, 16, 0.036, 6, false));

  // 壁灯弧形卷草黄铜托臂共享曲线
  const sconceArmCurveL = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 3.22, -3.18),
    new THREE.Vector3(-0.14, 3.12, -3.02),
    new THREE.Vector3(-0.2, 3.28, -3.04)
  );
  const sconceArmCurveR = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 3.22, -3.18),
    new THREE.Vector3(0.14, 3.12, -3.02),
    new THREE.Vector3(0.2, 3.28, -3.04)
  );
  const sconceArmGeoL = tracker.geo(new THREE.TubeGeometry(sconceArmCurveL, 10, 0.018, 6, false));
  const sconceArmGeoR = tracker.geo(new THREE.TubeGeometry(sconceArmCurveR, 10, 0.018, 6, false));
  const sconceShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.025, 0.0),
    new THREE.Vector2(0.045, 0.04),
    new THREE.Vector2(0.068, 0.13),
    new THREE.Vector2(0.075, 0.17),
  ], 10));

  pilasterXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    if (portraitPierSet.has(px)) {
      // 肖像与纹章所在墙段采用双侧哥特细附柱（含柱础、金束环与雕花柱头），完整夹框绝不穿模
      [-0.92, 0.92].forEach((ox) => {
        const bx = px + ox;
        const cBase = new THREE.Mesh(twinColBaseGeo, mats.carvedStone);
        cBase.position.set(bx, 0.04, -3.35);
        const cShaft = new THREE.Mesh(twinColShaftGeo, mats.porcelainTrim);
        cShaft.position.set(bx, 2.26, -3.35);
        const cCap = new THREE.Mesh(twinColCapGeo, mats.carvedStone);
        cCap.position.set(bx, 4.24, -3.35);
        const cGold = new THREE.Mesh(twinColRingGeo, mats.gold);
        cGold.position.set(bx, 4.24, -3.35);
        const cMid = new THREE.Mesh(twinColRingGeo, mats.antiqueGold);
        cMid.position.set(bx, 1.72, -3.35);
        pg.add(cBase, cShaft, cCap, cGold, cMid);
      });
    } else {
      // 5 根实体主壁柱全面升级为哥特簇柱（核心柱 + 4 附柱 + Lathe 柱础 + 卷叶柱头）
      const pier = buildClusteredPier({
        x: px,
        z: -3.36,
        height: 4.56,
        scale: 0.98,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.36, 0.72],
      });
      pg.add(pier);

      // 簇柱中段装设巴洛克双曲臂鎏金琉璃壁灯（保留 sconceGlowMats 供火夜/昼夜联动）
      const sBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.36, 8)), mats.gold);
      sBack.scale.set(0.85, 1.0, 0.4);
      sBack.position.set(px, 3.26, -3.19);
      const sArmL = new THREE.Mesh(sconceArmGeoL, mats.brass);
      sArmL.position.x = px;
      const sArmR = new THREE.Mesh(sconceArmGeoR, mats.brass);
      sArmR.position.x = px;
      const sBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffebb0 }));
      [-0.2, 0.2].forEach((sx) => {
        const cup = new THREE.Mesh(sconceShadeGeo, sBulbMat);
        cup.position.set(px + sx, 3.27, -3.04);
        const cupRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), mats.gold);
        cupRing.rotation.x = Math.PI * 0.5;
        cupRing.position.set(px + sx, 3.27, -3.04);
        pg.add(cup, cupRing);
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
      sg.position.set(px, 3.38, -2.96);
      sg.scale.set(1.6, 1.6, 1);
      sconceGlowMats.push(sgMat);
      pg.add(sBack, sArmL, sArmR, sg);
    }

    // 中檐雕花承托牛腿（Corbel）、高窗层上簇柱与起拱卷叶柱头
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.carvedStone);
    corbel.scale.set(0.95, 1.0, 0.78);
    corbel.position.set(px, 4.74, -3.28);
    const upperPier = buildClusteredPier({
      x: px,
      z: -3.3,
      baseY: 5.18,
      height: 3.92,
      scale: 0.84,
      engagedWall: true,
      includeCap: true,
      ringFractions: [0.46],
    });

    // 起拱卷叶托座（供拱肋精准承插于 y = 5.82）
    const springerCap = new THREE.Mesh(foliateCapGeo, mats.carvedStone);
    springerCap.scale.set(0.95, 0.9, 0.78);
    springerCap.position.set(px, 5.48, -3.26);
    const springerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.075, 0.58)), mats.gold);
    springerGold.position.set(px, 5.83, -3.22);

    // 哥特横向双弧尖顶石拱肋 + 镀金肋腹细线 + 顶部镀金雕花拱顶结
    const transGroup = new THREE.Group();
    transGroup.position.x = px;
    transGroup.add(
      new THREE.Mesh(transBackGeo, mats.carvedStone),
      new THREE.Mesh(transFrontGeo, mats.carvedStone),
      new THREE.Mesh(transBackGoldGeo, mats.antiqueGold),
      new THREE.Mesh(transFrontGoldGeo, mats.antiqueGold)
    );
    const pierBoss = buildVaultBoss(0.92);
    pierBoss.position.set(px, 9.42, 0.2);

    pg.add(corbel, upperPier, springerCap, springerGold, transGroup, pierBoss);

    // 每两柱之间架设真正 3D 立体四分交叉肋拱（Quadripartite Vault Ribs，4 条弧形二次贝塞尔管状拱肋汇聚中央拱顶结）
    if (idx < pilasterXs.length - 1) {
      const nx = pilasterXs[idx + 1];
      const midX = (px + nx) * 0.5;
      const crown = new THREE.Vector3(midX, 9.42, 0.2);
      const corners = [
        [px, -3.28],
        [nx, -3.28],
        [px, 3.68],
        [nx, 3.68],
      ];
      for (let ci = 0; ci < corners.length; ci++) {
        const [sx, sz] = corners[ci];
        const p0 = new THREE.Vector3(sx, 5.82, sz);
        const ctrl = new THREE.Vector3(
          sx * 0.64 + midX * 0.36,
          8.74,
          sz * 0.72 + 0.2 * 0.28
        );
        const ribCurve = new THREE.QuadraticBezierCurve3(p0, ctrl, crown);
        const diagRib = new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(ribCurve, 16, 0.095, 7, false)),
          mats.carvedStone
        );
        pg.add(diagRib);
      }

      // 每跨四分肋拱中央交汇处挂装大型镀金雕花拱顶结（Central Vault Boss）
      const centerBoss = buildVaultBoss(1.12);
      centerBoss.position.set(midX, 9.42, 0.2);
      pg.add(centerBoss);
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
  const fernSwayGroups = [];
  const curtainSwayGroups = [];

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

  // 通用双开门建造器（升级为附柱门框、阶梯双层拱券 + 雕刻拱心石、雕花门板、门楣挑檐与发光门缝）
  function buildCarvedDoor({
    x, z, rotY = 0, width = 2.15, height = 3.15,
    panelMat, frameMat = mats.porcelainTrim, accentMat = mats.gold,
    plaque, plaqueOpts, arched = false, glowColor = 0xffdd94,
    specialDecor = null,
  }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 侧门柱（内门框 + 哥特外侧细附柱 + 线脚柱础与柱头）与顶部过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, height + 0.18, 0.34));
    const jColGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, height - 0.34, 10));
    [-1, 1].forEach((side) => {
      const jx = side * (width * 0.5 + 0.11);
      const jBox = new THREE.Mesh(jambGeo, frameMat);
      jBox.position.set(jx, (height + 0.18) * 0.5, 0.05);
      const jBase = new THREE.Mesh(twinColBaseGeo, mats.carvedStone);
      jBase.scale.setScalar(0.86);
      jBase.position.set(jx + side * 0.06, 0.04, 0.17);
      const jCol = new THREE.Mesh(jColGeo, mats.carvedStone);
      jCol.position.set(jx + side * 0.06, height * 0.5, 0.17);
      const jCap = new THREE.Mesh(twinColCapGeo, mats.carvedStone);
      jCap.scale.setScalar(0.86);
      jCap.position.set(jx + side * 0.06, height - 0.18, 0.17);
      const jRing = new THREE.Mesh(twinColRingGeo, accentMat);
      jRing.scale.setScalar(0.86);
      jRing.position.set(jx + side * 0.06, height - 0.18, 0.17);
      dg.add(jBox, jBase, jCol, jCap, jRing);
    });

    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.66, 0.24, 0.42)), frameMat);
    lintel.position.set(0, height + 0.12, 0.08);
    const crownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.76, 0.06, 0.46)), accentMat);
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
    const threshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.52, 0.07, 0.46)), mats.carvedStone);
    threshold.position.set(0, 0.035, 0.12);
    dg.add(slit, threshold);

    // 可选阶梯双层立体拱券 + 雕刻拱心石
    if (arched) {
      const archCrown = buildSteppedRoundArchivolt({
        radius: width * 0.54,
        springY: height + 0.02,
        z: 0.08,
        outerOrder: true,
        withCrockets: false,
        keystoneScale: 0.72,
      });
      const tympMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.9,
        roughness: 0.22,
      }));
      doorGlowMats.push({ mat: tympMat, baseEmissive: 0.9 });
      const tymp = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(width * 0.46, 20, 0, Math.PI)), tympMat);
      tymp.position.set(0, height + 0.04, 0.02);
      dg.add(archCrown, tymp);
    }

    if (typeof specialDecor === 'function') specialDecor(dg);
    addDoorPlaque(dg, plaque, plaqueOpts, arched ? height + width * 0.54 + 0.46 : height + 0.56, 0.2);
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

  // (5) balcony：中左 高挑星夜观景法式玻璃拱门（哥特簇柱门框 + 双层拱券 + 多褶波浪天鹅绒帷幔 + 景深盒！）
  {
    const bg = new THREE.Group();
    bg.position.set(-3.6, 0, -3.32);
    const vistaMat = createExteriorVistaMat(false);
    const vistaPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.95)), vistaMat);
    vistaPlane.position.set(0, 2.02, -0.06);
    bg.add(vistaPlane);

    // 两侧哥特簇柱门框 + 阶梯双层立体拱券 + 雕刻拱心石（严格对齐 far.js springY=3.25 净口）
    [-1.18, 1.18].forEach((jx) => {
      bg.add(buildClusteredPier({
        x: jx,
        z: 0.1,
        height: 3.25,
        scale: 0.66,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.46],
      }));
    });
    bg.add(buildSteppedRoundArchivolt({
      radius: 1.16,
      springY: 3.25,
      z: 0.1,
      outerOrder: true,
      withCrockets: false,
      keystoneScale: 0.72,
    }));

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

    // 顶部鎏金帷幔挂杆、雕花杆头与弧形垂褶幔头（Valance Swag）
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 3.28, 10)), mats.gold);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, 4.42, 0.28);
    bg.add(rod);
    [-1.68, 1.68].forEach((fx) => {
      const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 1)), mats.gold);
      fin.scale.set(1.4, 0.9, 0.9);
      fin.position.set(fx, 4.42, 0.28);
      bg.add(fin);
    });
    // 两道弧形垂褶丝绒幔头
    [-0.62, 0.62].forEach((sx) => {
      const swagCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx - 0.64, 4.38, 0.29),
        new THREE.Vector3(sx - 0.3, 4.16, 0.34),
        new THREE.Vector3(sx, 4.08, 0.36),
        new THREE.Vector3(sx + 0.3, 4.16, 0.34),
        new THREE.Vector3(sx + 0.64, 4.38, 0.29),
      ]);
      const swagMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.068, 8, false)),
        mats.royalBlueVelvet
      );
      const swagTrim = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.018, 6, false)),
        mats.gold
      );
      swagTrim.position.y = -0.062;
      bg.add(swagMesh, swagTrim);
    });

    // 两侧皇家蓝多褶波浪帷幔（每侧 6 根细密错落 S 形弧褶 + 金穗束带 + 垂坠丝绸流苏）
    const tasselBellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(0.036, 0.12),
      new THREE.Vector2(0.022, 0.18),
      new THREE.Vector2(0.038, 0.22),
      new THREE.Vector2(0.001, 0.24),
    ], 10));

    [-1, 1].forEach((side) => {
      const cGroup = new THREE.Group();
      const baseEdgeX = side * 1.12;
      const pleatCount = 6;
      for (let p = 0; p < pleatCount; p++) {
        const frac = p / (pleatCount - 1); // 0 = 内缘靠窗, 1 = 外缘靠墙
        const waveZ = Math.sin(frac * Math.PI * 3.0) * 0.048;
        const topX = baseEdgeX + side * (frac * 0.44);
        const upperMidX = baseEdgeX + side * (0.04 + frac * 0.42);
        const cinchX = baseEdgeX + side * (0.28 + frac * 0.16); // y=1.52 处向壁侧优雅收束
        const lowerMidX = baseEdgeX + side * (0.14 + frac * 0.4);
        const hemX = baseEdgeX + side * (0.05 + frac * 0.5);
        const pleatCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(topX, 4.38, 0.26 + waveZ),
          new THREE.Vector3(upperMidX, 3.1, 0.31 + waveZ * 1.2),
          new THREE.Vector3(cinchX, 1.52, 0.28 + waveZ * 0.65),
          new THREE.Vector3(lowerMidX, 0.72, 0.33 + waveZ * 1.35),
          new THREE.Vector3(hemX, 0.05, 0.36 + waveZ * 1.4),
        ]);
        const radius = 0.052 + (p % 2 === 0 ? 0.014 : 0.0);
        const pleatMat = p % 2 === 0 ? mats.royalBlueVelvet : mats.royalBlueDeep;
        const pleat = new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(pleatCurve, 20, radius, 8, false)),
          pleatMat
        );
        cGroup.add(pleat);
        // 内缘第一褶缝制细腻鎏金绣边
        if (p === 0) {
          const hemGold = new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(pleatCurve, 20, 0.014, 6, false)),
            mats.gold
          );
          hemGold.position.x = -side * 0.045;
          cGroup.add(hemGold);
        }
      }

      // 鎏金编织束带与垂坠双流苏
      const tieCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(baseEdgeX + side * 0.56, 1.62, 0.21),
        new THREE.Vector3(baseEdgeX + side * 0.26, 1.54, 0.37),
        new THREE.Vector3(baseEdgeX + side * 0.22, 1.48, 0.34),
        new THREE.Vector3(baseEdgeX + side * 0.42, 1.49, 0.22),
      ]);
      const tieCord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tieCurve, 14, 0.024, 8, false)), mats.gold);
      const tieRosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.05, 0.04, 10)), mats.gold);
      tieRosette.rotation.x = Math.PI * 0.5;
      tieRosette.position.set(baseEdgeX + side * 0.54, 1.62, 0.2);
      const tassel1 = new THREE.Mesh(tasselBellGeo, mats.gold);
      tassel1.position.set(baseEdgeX + side * 0.24, 1.24, 0.36);
      const tassel2 = new THREE.Mesh(tasselBellGeo, mats.antiqueGold);
      tassel2.scale.setScalar(0.85);
      tassel2.position.set(baseEdgeX + side * 0.31, 1.18, 0.35);
      cGroup.add(tieCord, tieRosette, tassel1, tassel2);

      bg.add(cGroup);
      curtainSwayGroups.push({ group: cGroup, side, phase: side > 0 ? 1.4 : 0.0 });
    });

    addDoorPlaque(bg, '星夜观景露台', { bg: '#102042', border: '#93c5fd', text: '#eff6ff', sub: 'Starlight Balcony' }, 4.78, 0.22);
    group.add(bg);
  }

  // (6) garden：中央宏伟中庭花园双开雕花大拱门（哥特宏伟簇柱 + 三层阶梯立体拱券 + 雕刻拱心石 + 弧形展叶盆栽蕨类！）
  {
    const gg = new THREE.Group();
    gg.position.set(1.4, 0, -3.32);
    const gardenVistaMat = createExteriorVistaMat(true);
    const vista = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 4.35)), gardenVistaMat);
    vista.position.set(0, 2.2, -0.08);
    gg.add(vista);

    // 两侧宏伟哥特簇柱（核心八棱柱 + 4 附柱 + Lathe 柱础 + 卷叶雕花柱头）
    [-1.56, 1.56].forEach((cx) => {
      gg.add(buildClusteredPier({
        x: cx,
        z: 0.14,
        height: 3.55,
        scale: 1.06,
        engagedWall: false,
        includeCap: true,
        ringFractions: [0.38, 0.72],
      }));
    });

    // 阶梯三层立体大拱券（内嵌金边 + 主石拱券 + 外沿卷叶雕饰滴水线 + 中央雕刻拱心石）
    gg.add(buildSteppedRoundArchivolt({
      radius: 1.56,
      springY: 3.55,
      z: 0.14,
      outerOrder: true,
      withCrockets: true,
      keystoneScale: 1.08,
    }));

    // 雕花铁艺中庭玻璃大门格栅（带顶部放射状细铁艺扇形花格）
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
    // 门阶两级精致白石台阶
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.65, 0.09, 0.68)), mats.porcelainTrim);
    step1.position.set(0, 0.045, 0.34);
    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.07, 0.36)), mats.carvedStone);
    step2.position.set(0, 0.125, 0.18);
    gg.add(step1, step2);

    // 两侧经典美第奇雪瓷车削花钵 + 弧形展叶银叶蕨（14 枝自然舒展弯曲羽叶，彻底告别绿圆锥！）
    const mediciUrnGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.22, 0.07),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.11, 0.2),
      new THREE.Vector2(0.19, 0.28),
      new THREE.Vector2(0.26, 0.42),
      new THREE.Vector2(0.24, 0.53),
      new THREE.Vector2(0.31, 0.59),
      new THREE.Vector2(0.29, 0.62),
      new THREE.Vector2(0.23, 0.58),
      new THREE.Vector2(0.001, 0.55),
    ], 18));

    // 单枚自然弧面披针形小羽叶（Extrude/Shape 扁叶，两两对生于弧形叶轴上）
    const pinnaBladeGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.036, 0.042, 0.016, 0.11);
      s.quadraticCurveTo(0, 0.145, -0.016, 0.11);
      s.quadraticCurveTo(-0.036, 0.042, 0, 0);
      s.closePath();
      const g = new THREE.ShapeGeometry(s, 5);
      return tracker.geo(g);
    })();
    const soilGeo = tracker.geo(new THREE.SphereGeometry(0.22, 10, 6));

    // 预构造 2 种弧形蕨叶主轴（外层舒展下垂 + 内层挺拔微卷）
    const outerRachisCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.38, 0.26),
      new THREE.Vector3(0, 0.14, 0.62)
    );
    const innerRachisCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.44, 0.12),
      new THREE.Vector3(0, 0.52, 0.36)
    );
    const outerRachisGeo = tracker.geo(new THREE.TubeGeometry(outerRachisCurve, 10, 0.009, 5, false));
    const innerRachisGeo = tracker.geo(new THREE.TubeGeometry(innerRachisCurve, 10, 0.008, 5, false));

    function buildSculptedFernFrond(isInner, isSilver) {
      const fg = new THREE.Group();
      const curve = isInner ? innerRachisCurve : outerRachisCurve;
      const stem = new THREE.Mesh(isInner ? innerRachisGeo : outerRachisGeo, mats.botanicalStem);
      fg.add(stem);
      const leafMat = isSilver ? mats.fernSilver : mats.fernDark;
      const pairs = isInner ? 5 : 7;
      for (let i = 1; i <= pairs; i++) {
        const t = i / (pairs + 0.8);
        const pt = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const pitch = Math.atan2(-tan.y, Math.max(0.001, tan.z));
        const sizeScale = Math.sin(t * Math.PI * 0.92) * (isInner ? 0.78 : 1.05) + 0.25;
        [-1, 1].forEach((side) => {
          const leaf = new THREE.Mesh(pinnaBladeGeo, leafMat);
          leaf.position.copy(pt);
          leaf.rotation.order = 'YXZ';
          leaf.rotation.y = side * (Math.PI * 0.38);
          leaf.rotation.x = Math.PI * 0.46 + pitch * 0.45;
          leaf.rotation.z = side * 0.24;
          leaf.scale.set(sizeScale, sizeScale * 1.15, 1);
          fg.add(leaf);
        });
      }
      // 叶梢顶瓣
      const tipPt = curve.getPoint(0.98);
      const tipLeaf = new THREE.Mesh(pinnaBladeGeo, leafMat);
      tipLeaf.position.copy(tipPt);
      tipLeaf.rotation.x = isInner ? 0.95 : 1.85;
      tipLeaf.scale.setScalar(isInner ? 0.55 : 0.65);
      fg.add(tipLeaf);
      return fg;
    }

    [-1.96, 1.96].forEach((ux, ui) => {
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.1, 0.5)), mats.carvedStone);
      plinth.position.set(ux, 0.05, 0.56);
      const urn = new THREE.Mesh(mediciUrnGeo, mats.porcelain);
      urn.position.set(ux, 0.1, 0.56);
      const urnRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.3, 0.028, 8, 20)), mats.gold);
      urnRim.rotation.x = Math.PI * 0.5;
      urnRim.position.set(ux, 0.7, 0.56);
      const urnWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.018, 6, 16)), mats.antiqueGold);
      urnWaistGold.rotation.x = Math.PI * 0.5;
      urnWaistGold.position.set(ux, 0.28, 0.56);
      const soil = new THREE.Mesh(soilGeo, mats.walnut);
      soil.scale.set(1, 0.35, 1);
      soil.position.set(ux, 0.65, 0.56);
      gg.add(plinth, urn, urnRim, urnWaistGold, soil);

      const foliageRoot = new THREE.Group();
      foliageRoot.position.set(ux, 0.67, 0.56);
      // 8 枝外圈优雅舒展弧形羽叶 + 6 枝内圈微卷银叶蕨心
      for (let f = 0; f < 8; f++) {
        const ang = (f / 8) * Math.PI * 2 + ui * 0.35;
        const frond = buildSculptedFernFrond(false, f % 2 === 1);
        frond.rotation.y = ang;
        frond.rotation.x = 0.08 + (f % 3) * 0.05;
        foliageRoot.add(frond);
      }
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2 + 0.26 + ui * 0.4;
        const frond = buildSculptedFernFrond(true, f % 2 === 0);
        frond.rotation.y = ang;
        foliageRoot.add(frond);
      }
      gg.add(foliageRoot);
      fernSwayGroups.push({ group: foliageRoot, phase: ui * 1.9 });
    });

    addDoorPlaque(gg, '公爵府花园', { bg: '#0c3526', border: '#6ee7b7', text: '#ecfdf5', sub: 'Grand Courtyard' }, 3.55, 0.34);
    group.add(gg);
  }

  // (7) chapel：中右 冰蓝彩窗礼拜堂真·双弧尖拱哥特石套门
  {
    const cg = new THREE.Group();
    cg.position.set(6.4, 0, -3.32);

    // 两侧哥特簇柱门框（起拱于 y = 2.95）
    [-1.16, 1.16].forEach((jx) => {
      cg.add(buildClusteredPier({
        x: jx,
        z: 0.1,
        height: 2.95,
        scale: 0.68,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.48],
      }));
    });

    // 深橡木锻铁铰链礼拜堂双扇门 + 石门槛
    const chapelDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 2.95, 0.14)), mats.walnut);
    chapelDoor.position.set(0, 1.475, 0);
    const chapelThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 0.08, 0.5)), mats.carvedStone);
    chapelThreshold.position.set(0, 0.04, 0.14);
    const chapelTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.14, 0.24)), mats.carvedStone);
    chapelTransom.position.set(0, 2.96, 0.08);
    cg.add(chapelDoor, chapelThreshold, chapelTransom);

    [-0.5, 0.5].forEach((hx) => {
      [0.75, 1.75, 2.55].forEach((hy) => {
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.06, 0.04)), mats.wroughtIron);
        strap.position.set(hx, hy, 0.08);
        cg.add(strap);
      });
    });

    // 真·双弧尖拱彩绘冰蓝玻璃门楣（ShapeGeometry 精确双圆弧尖顶 + 映射 UV）
    const chapelGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.stainedGlass('frost'),
      emissiveMap: worldTex.stainedGlass('frost'),
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 1.25,
      roughness: 0.16,
    }));
    doorGlowMats.push({ mat: chapelGlassMat, baseEmissive: 1.25 });

    const ogiveOffsetX = 0.34;
    const ogiveGlassR = 1.38;
    const ogiveApexAng = Math.acos(ogiveOffsetX / ogiveGlassR);
    const ogiveApexH = Math.sin(ogiveApexAng) * ogiveGlassR; // ~1.337m -> y = 4.287
    const ogiveShape = new THREE.Shape();
    ogiveShape.moveTo(-1.04, 0);
    // 左弧（圆心 +0.34, 0），由角 PI 向尖顶角 PI - ogiveApexAng 走
    for (let i = 1; i <= 14; i++) {
      const a = Math.PI - (i / 14) * ogiveApexAng;
      ogiveShape.lineTo(ogiveOffsetX + Math.cos(a) * ogiveGlassR, Math.sin(a) * ogiveGlassR);
    }
    // 右弧（圆心 -0.34, 0），由尖顶角 ogiveApexAng 降至 0
    for (let i = 1; i <= 14; i++) {
      const a = ogiveApexAng * (1 - i / 14);
      ogiveShape.lineTo(-ogiveOffsetX + Math.cos(a) * ogiveGlassR, Math.sin(a) * ogiveGlassR);
    }
    ogiveShape.closePath();

    const tympGeo = tracker.geo(new THREE.ShapeGeometry(ogiveShape, 12));
    // 归一化双弧尖拱玻璃 UV 至 [0, 1]
    const tPos = tympGeo.attributes.position;
    const tUv = tympGeo.attributes.uv;
    for (let i = 0; i < tPos.count; i++) {
      tUv.setXY(i, (tPos.getX(i) + 1.04) / 2.08, tPos.getY(i) / ogiveApexH);
    }
    tUv.needsUpdate = true;
    const tymp = new THREE.Mesh(tympGeo, chapelGlassMat);
    tymp.position.set(0, 2.95, 0.04);
    cg.add(tymp);

    // 尖拱内石砌哥特窗棂花格（中竖棂 + 尖顶玫瑰四叶花环）
    const traceryV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, ogiveApexH - 0.14, 0.08)), mats.carvedStone);
    traceryV.position.set(0, 2.95 + (ogiveApexH - 0.14) * 0.5, 0.075);
    const roseTracery = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.032, 8, 18)), mats.carvedStone);
    roseTracery.position.set(0, 3.82, 0.08);
    const roseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 16)), mats.gold);
    roseGold.position.set(0, 3.82, 0.092);
    cg.add(traceryV, roseTracery, roseGold);

    // 三层阶梯双弧尖拱石套（内卷石肋 + 鎏金凹线 + 主石拱套 + 外沿滴水线与卷草叶节）
    [-1, 1].forEach((side) => {
      const innerCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.44, 2.95, 0.09, side, 16);
      const goldCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.49, 2.95, 0.125, side, 16);
      const mainCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.56, 2.95, 0.14, side, 16);
      const hoodCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.66, 2.95, 0.18, side, 16);
      cg.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurve, 16, 0.062, 8, false)), mats.porcelainTrim),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldCurve, 16, 0.022, 6, false)), mats.gold),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 18, 0.095, 8, false)), mats.carvedStone),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hoodCurve, 18, 0.044, 8, false)), mats.porcelainTrim)
      );
      // 外弧沿线精雕哥特叶芽卷饰（Crockets）
      [0.24, 0.52, 0.78].forEach((ft) => {
        const pt = hoodCurve.getPoint(ft);
        const ck = new THREE.Mesh(crocketKnotGeo, mats.gold);
        ck.position.set(pt.x + side * 0.055, pt.y + 0.03, pt.z + 0.01);
        ck.scale.set(0.7, 1.1, 0.65);
        cg.add(ck);
      });
    });

    // 尖拱顶点雕刻拱心石与三叶鎏金十字顶饰
    const apexY = 2.95 + Math.sqrt(1.56 * 1.56 - ogiveOffsetX * ogiveOffsetX); // ~4.47m
    const apexKey = buildCarvedKeystone(0.68, false);
    apexKey.position.set(0, apexY, 0.17);
    const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.42, 0.065)), mats.gold);
    crossV.position.set(0, apexY + 0.28, 0.2);
    const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.065, 0.065)), mats.gold);
    crossH.position.set(0, apexY + 0.34, 0.2);
    const crossOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.06, 0)), mats.iceCrystal);
    crossOrb.position.set(0, apexY + 0.34, 0.23);
    cg.add(apexKey, crossV, crossH, crossOrb);

    addDoorPlaque(cg, '家族小礼拜堂', { bg: '#0f254a', border: '#60a5fa', text: '#dbeafe', sub: 'Family Chapel' }, 5.14, 0.22);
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

    // 哥特簇柱石砌圆拱框与阶梯双层拱券 + 锻铁栅栏拱门
    [-1.12, 1.12].forEach((jx) => {
      clg.add(buildClusteredPier({
        x: jx,
        z: 0.08,
        height: 2.75,
        scale: 0.64,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.5],
      }));
    });
    clg.add(buildSteppedRoundArchivolt({
      radius: 1.12,
      springY: 2.75,
      z: 0.08,
      outerOrder: true,
      withCrockets: false,
      keystoneScale: 0.74,
    }));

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

    addDoorPlaque(clg, '地下酒窖', { bg: '#1a1638', border: '#818cf8', text: '#e0e7ff', sub: 'Wine Cellar' }, 4.26, 0.2);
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

  // 2. 6 幅历代维斯特利亚公爵巴洛克多层镀金雕框油画肖像 + 双曲臂黄铜射灯 + 铭牌 + 细颈青花雪瓷玫瑰铃兰边桌
  const portraits = [];
  const portraitXs = [-21.4, -11.1, -6.1, -1.1, 8.9, 13.7];
  const portraitSpotLight = new THREE.PointLight(0xffdc8c, 0.0, 9.5, 1.5);
  portraitSpotLight.position.set(-11.1, 3.8, -1.9);
  group.add(portraitSpotLight);

  // 共享巴洛克雕花画框卷草与顶徽几何体
  const frameScrollGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.022, 7, 14, Math.PI * 1.3));
  const frameRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 1));
  const framePedimentShellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.12, 0.08),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.001, 0.18),
  ], 10));
  const lampNeckCurveL = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.18, 0.96, 0.04),
    new THREE.Vector3(-0.18, 1.2, 0.18),
    new THREE.Vector3(-0.16, 1.12, 0.36)
  );
  const lampNeckCurveR = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.18, 0.96, 0.04),
    new THREE.Vector3(0.18, 1.2, 0.18),
    new THREE.Vector3(0.16, 1.12, 0.36)
  );
  const lampNeckGeoL = tracker.geo(new THREE.TubeGeometry(lampNeckCurveL, 10, 0.016, 6, false));
  const lampNeckGeoR = tracker.geo(new THREE.TubeGeometry(lampNeckCurveR, 10, 0.016, 6, false));

  // 共享边桌车削桌腿、细颈雪瓷青花瓶、多瓣玫瑰与铃兰花束几何体（彻底淘汰十二面体泥球！）
  const consoleLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.04),
    new THREE.Vector2(0.026, 0.1),
    new THREE.Vector2(0.032, 0.44),
    new THREE.Vector2(0.044, 0.68),
    new THREE.Vector2(0.03, 0.76),
    new THREE.Vector2(0.048, 0.84),
    new THREE.Vector2(0.048, 0.88),
    new THREE.Vector2(0.001, 0.88),
  ], 12));

  const slenderVaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.076, 0.022),
    new THREE.Vector2(0.056, 0.048),
    new THREE.Vector2(0.095, 0.105),
    new THREE.Vector2(0.122, 0.175),
    new THREE.Vector2(0.106, 0.24),
    new THREE.Vector2(0.056, 0.285),
    new THREE.Vector2(0.04, 0.335),
    new THREE.Vector2(0.046, 0.385),
    new THREE.Vector2(0.068, 0.415),
    new THREE.Vector2(0.058, 0.42),
    new THREE.Vector2(0.036, 0.385),
  ], 20));

  // 玫瑰弯瓣与铃兰垂钟几何体
  const rosePetalGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.034, 0.018, 0.028, 0.052);
    s.quadraticCurveTo(0, 0.068, -0.028, 0.052);
    s.quadraticCurveTo(-0.034, 0.018, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 5));
  })();
  const roseLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.026, 0.035, 0.014, 0.082);
    s.quadraticCurveTo(0, 0.105, -0.014, 0.082);
    s.quadraticCurveTo(-0.026, 0.035, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 4));
  })();
  const lilyBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.034),
    new THREE.Vector2(0.014, 0.028),
    new THREE.Vector2(0.02, 0.012),
    new THREE.Vector2(0.024, 0.0),
  ], 8));

  // 构建多瓣蓝白玫瑰单朵（三层卷曲花瓣旋绕）
  function buildRoseBloom(petalMat, scale = 1.0) {
    const rg = new THREE.Group();
    const layers = [
      { count: 4, r: 0.009, y: 0.012, tilt: 0.36, sc: 0.56 },
      { count: 5, r: 0.019, y: 0.006, tilt: 0.68, sc: 0.8 },
      { count: 6, r: 0.027, y: 0.0, tilt: 1.04, sc: 1.0 },
    ];
    layers.forEach((ly, li) => {
      for (let i = 0; i < ly.count; i++) {
        const a = (i / ly.count) * Math.PI * 2 + li * 0.62;
        const p = new THREE.Mesh(rosePetalGeo, petalMat);
        p.position.set(Math.cos(a) * ly.r, ly.y, Math.sin(a) * ly.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = ly.tilt;
        p.scale.setScalar(ly.sc);
        rg.add(p);
      }
    });
    rg.scale.setScalar(scale);
    return rg;
  }

  // 构建细颈雪瓷青花瓶 + 弧形花枝 + 多瓣蓝白玫瑰/铃兰花束
  function buildPorcelainBouquetVase(seedIdx = 0) {
    const vg = new THREE.Group();
    const vaseBody = new THREE.Mesh(slenderVaseGeo, mats.porcelainVase);
    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.008, 6, 18)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.position.y = 0.415;
    const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.008, 6, 18)), mats.antiqueGold);
    footGold.rotation.x = Math.PI * 0.5;
    footGold.position.y = 0.012;
    vg.add(vaseBody, lipGold, footGold);

    // 4 枝多瓣蓝白玫瑰弧形花枝
    const roseSpecs = [
      { dx: 0.0, dz: 0.01, h: 0.62, tiltX: 0.14, tiltZ: -0.08, mat: mats.roseWhite, sc: 1.05 },
      { dx: -0.095, dz: 0.045, h: 0.56, tiltX: 0.36, tiltZ: 0.42, mat: mats.roseIce, sc: 0.94 },
      { dx: 0.09, dz: 0.055, h: 0.54, tiltX: 0.4, tiltZ: -0.38, mat: mats.roseWhite, sc: 0.9 },
      { dx: 0.03, dz: -0.08, h: 0.58, tiltX: -0.34, tiltZ: -0.18, mat: mats.roseRoyal, sc: 0.84 },
    ];
    roseSpecs.forEach((rs, ri) => {
      const angOff = seedIdx * 0.55;
      const rx = rs.dx * Math.cos(angOff) - rs.dz * Math.sin(angOff);
      const rz = rs.dx * Math.sin(angOff) + rs.dz * Math.cos(angOff);
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.35, 0),
        new THREE.Vector3(rx * 0.45, 0.49, rz * 0.45),
        new THREE.Vector3(rx, rs.h, rz)
      );
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0055, 5, false)), mats.botanicalStem);
      vg.add(stem);

      const bloom = buildRoseBloom(rs.mat, rs.sc);
      bloom.position.set(rx, rs.h, rz);
      bloom.rotation.set(rs.tiltX, ri * 1.1, rs.tiltZ);
      vg.add(bloom);

      // 每枝玫瑰中段配一对自然斜展绿叶
      const midPt = stemCurve.getPoint(0.55);
      [-1, 1].forEach((side) => {
        const lf = new THREE.Mesh(roseLeafGeo, side > 0 ? mats.fernDark : mats.fernSilver);
        lf.position.copy(midPt);
        lf.rotation.set(0.75, ri * 1.3 + side * 0.9, side * 0.45);
        vg.add(lf);
      });
    });

    // 3 枝轻盈弧垂铃兰花穗（细弧枝 + 4 颗珍珠白倒垂铃铛小花）
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + 0.5 + seedIdx * 0.4;
      const sx = Math.cos(a) * 0.145;
      const sz = Math.sin(a) * 0.145;
      const sprayCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.36, 0),
        new THREE.Vector3(sx * 0.55, 0.64, sz * 0.55),
        new THREE.Vector3(sx, 0.5, sz)
      );
      const sprayStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 8, 0.004, 4, false)), mats.botanicalStem);
      vg.add(sprayStem);
      [0.48, 0.64, 0.8, 0.95].forEach((t, bi) => {
        const pt = sprayCurve.getPoint(t);
        const bell = new THREE.Mesh(lilyBellGeo, mats.lilyPearl);
        bell.position.set(pt.x, pt.y - 0.032, pt.z);
        bell.scale.setScalar(1.0 - bi * 0.12);
        vg.add(bell);
      });
    }
    return vg;
  }

  portraitXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    pg.position.set(px, 3.15, -3.32);

    // 多层线脚巴洛克镀金雕框（外层暗铜阴影托底 + 宽幅凸雕镀金外框 + 内凹鎏金线脚 + 暗红/雪瓷斜边卡纸凹槽）
    const backLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 2.02, 0.055)), mats.bronze);
    backLip.position.z = 0.015;
    pg.add(backLip);

    // 四边立体分段凸雕外框条（制造真实凹槽景深而非实心盒子）
    const frameW = 1.5;
    const frameH = 1.96;
    const railThick = 0.135;
    const outerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW, railThick, 0.115)), mats.gold);
    outerTop.position.set(0, frameH * 0.5 - railThick * 0.5, 0.068);
    const outerBot = outerTop.clone();
    outerBot.position.y = -frameH * 0.5 + railThick * 0.5;
    const outerL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(railThick, frameH - railThick * 2, 0.115)), mats.gold);
    outerL.position.set(-frameW * 0.5 + railThick * 0.5, 0, 0.068);
    const outerR = outerL.clone();
    outerR.position.x = frameW * 0.5 - railThick * 0.5;
    pg.add(outerTop, outerBot, outerL, outerR);

    // 外圈立体浮雕鎏金凸边线脚（Cushion Molding）
    const moldTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, frameW + 0.02, 8)), mats.gold);
    moldTop.rotation.z = Math.PI * 0.5;
    moldTop.position.set(0, frameH * 0.5 - 0.025, 0.115);
    const moldBot = moldTop.clone();
    moldBot.position.y = -frameH * 0.5 + 0.025;
    const moldL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, frameH + 0.02, 8)), mats.gold);
    moldL.position.set(-frameW * 0.5 + 0.025, 0, 0.115);
    const moldR = moldL.clone();
    moldR.position.x = frameW * 0.5 - 0.025;
    pg.add(moldTop, moldBot, moldL, moldR);

    // 二层暗金凹槽线脚与内圈暗红绒/雪瓷卡纸斜边凹槽（女爵肖像配雪瓷卡纸，公爵配暗红丝绒卡纸）
    const matBoardMat = idx === 1 ? mats.snowMatBoard : mats.crimsonVelvet;
    const matW = 1.24;
    const matH = 1.7;
    const matRail = 0.062;
    const mTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(matW, matRail, 0.068)), matBoardMat);
    mTop.position.set(0, matH * 0.5 - matRail * 0.5, 0.078);
    const mBot = mTop.clone();
    mBot.position.y = -matH * 0.5 + matRail * 0.5;
    const mL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(matRail, matH - matRail * 2, 0.068)), matBoardMat);
    mL.position.set(-matW * 0.5 + matRail * 0.5, 0, 0.078);
    const mR = mL.clone();
    mR.position.x = matW * 0.5 - matRail * 0.5;
    // 最内圈紧贴画芯的细腻鎏金斜边卡条（Gold Slip）
    const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.022, 0.055)), mats.antiqueGold);
    slipTop.position.set(0, 0.79, 0.082);
    const slipBot = slipTop.clone();
    slipBot.position.y = -0.79;
    const slipL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 1.58, 0.055)), mats.antiqueGold);
    slipL.position.set(-0.565, 0, 0.082);
    const slipR = slipL.clone();
    slipR.position.x = 0.565;
    pg.add(mTop, mBot, mL, mR, slipTop, slipBot, slipL, slipR);

    // 画芯绑定升级后的 worldTex.portraitCanvas 并挂载微油画布凹凸法线
    const pTex = worldTex.portraitCanvas(idx + 1);
    const pNorm = pTex?.userData?.normalMap || resolveNormalTex(null, 'tapestry', 5.0, 6.5);
    const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: pTex,
      normalMap: pNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      emissive: new THREE.Color(0xffe7a8),
      emissiveIntensity: 0.08,
      roughness: 0.38,
      metalness: 0.04,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.13, 1.58)), canvasMat);
    canvasMesh.position.z = 0.062;
    pg.add(canvasMesh);

    // 四角巴洛克卷草金饰（双弧卷草蜗旋 + 切面金花蕾）与顶部中央巴洛克贝壳冠饰
    [[-0.7, 0.93, -1, 1], [0.7, 0.93, 1, 1], [-0.7, -0.93, -1, -1], [0.7, -0.93, 1, -1]].forEach(([cx, cy, sx, sy]) => {
      const rose = new THREE.Mesh(frameRosetteGeo, mats.gold);
      rose.scale.set(1.1, 1.1, 0.65);
      rose.position.set(cx, cy, 0.13);
      const scrollA = new THREE.Mesh(frameScrollGeo, mats.antiqueGold);
      scrollA.position.set(cx - sx * 0.095, cy - sy * 0.02, 0.125);
      scrollA.rotation.z = (sx * sy > 0 ? 0.55 : -0.55) + (sy < 0 ? Math.PI : 0);
      const scrollB = new THREE.Mesh(frameScrollGeo, mats.gold);
      scrollB.scale.setScalar(0.84);
      scrollB.position.set(cx - sx * 0.02, cy - sy * 0.1, 0.125);
      scrollB.rotation.z = (sx > 0 ? Math.PI * 0.6 : -Math.PI * 0.6);
      pg.add(rose, scrollA, scrollB);
    });
    const topCrest = new THREE.Mesh(framePedimentShellGeo, mats.gold);
    topCrest.scale.set(1.3, 0.85, 0.45);
    topCrest.position.set(0, 0.96, 0.12);
    pg.add(topCrest);

    // 考据选中时的鎏金高亮光框（默认透明，选中时流光脉动）
    const auraMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const auraRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.82, 2.28)), auraMat);
    auraRing.position.z = 0.05;
    pg.add(auraRing);

    // 双天鹅颈弧臂黄铜画廊射灯 + 槽纹灯罩 + 光晕精灵
    const lampBasePlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.08, 0.045)), mats.brass);
    lampBasePlate.position.set(0, 0.96, 0.04);
    const armL = new THREE.Mesh(lampNeckGeoL, mats.brass);
    const armR = new THREE.Mesh(lampNeckGeoR, mats.brass);
    const lampShade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.072, 0.62, 10)), mats.brass);
    lampShade.rotation.z = Math.PI * 0.5;
    lampShade.position.set(0, 1.11, 0.36);
    [-0.31, 0.31].forEach((ex) => {
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 8, 8)), mats.gold);
      cap.position.set(ex, 1.11, 0.36);
      pg.add(cap);
    });
    const bulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffecb3 }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.036, 0.048)), bulbMat);
    bulb.position.set(0, 1.06, 0.36);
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
    pg.add(lampBasePlate, armL, armR, lampShade, bulb, glowSp);

    // 画框底部倒角胡桃木与黄铜双层铭牌（含公爵世代与年份副标题）
    const plaqueBezel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.28, 0.045)), mats.walnut);
    plaqueBezel.position.set(0, -1.17, 0.045);
    const plaqueGoldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.24, 0.052)), mats.gold);
    plaqueGoldEdge.position.set(0, -1.17, 0.048);
    const plaqueFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.92, 0.21)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: makePlaqueTex(`第 ${['一', '二', '三', '四', '五', '六'][idx]} 代公爵`, {
          bg: '#241910', border: '#e8c776', text: '#fef3c7', sub: PORTRAIT_LORE[idx]?.years || '',
        }),
        roughness: 0.32,
        metalness: 0.28,
      }))
    );
    plaqueFace.position.set(0, -1.17, 0.076);
    pg.add(plaqueBezel, plaqueGoldEdge, plaqueFace);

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

    // 在除中央火夜主柱(-1.1)外的画作下方摆放雕花边桌、细颈雪瓷蓝白玫瑰铃兰花瓶、典籍与烛台
    if (idx !== 3) {
      const tg = new THREE.Group();
      tg.position.set(px, 0, -2.92);
      const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.085, 0.56)), mats.porcelain);
      top.position.y = 0.965;
      const topGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.4, 0.028, 0.53)), mats.gold);
      topGold.position.y = 0.915;
      const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.12, 0.48)), mats.walnut);
      apron.position.y = 0.85;
      const apronBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.024, 0.5)), mats.antiqueGold);
      apronBead.position.y = 0.805;
      tg.add(top, topGold, apron, apronBead);
      [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(consoleLegGeo, mats.walnut);
        leg.position.set(lx, 0, lz);
        const cuff = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.01, 6, 12)), mats.gold);
        cuff.rotation.x = Math.PI * 0.5;
        cuff.position.set(lx, 0.1, lz);
        tg.add(leg, cuff);
      });

      // 细颈青花雪瓷花瓶 + 弧形花枝 + 多瓣蓝白玫瑰与铃兰花束
      const bouquetVase = buildPorcelainBouquetVase(idx);
      bouquetVase.position.set(-0.34, 1.008, 0);
      tg.add(bouquetVase);

      // 典籍与烫金烛台
      const book1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.06, 0.2)), mats.crimsonVelvet);
      book1.position.set(0.12, 1.038, 0.02);
      book1.rotation.y = 0.22;
      const book2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.05, 0.18)), mats.royalBlueVelvet);
      book2.position.set(0.13, 1.092, 0.01);
      book2.rotation.y = -0.14;
      const stick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.068, 0.26, 10)), mats.brass);
      stick.position.set(0.45, 1.138, 0);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.18, 8)), mats.creamWood);
      wax.position.set(0.45, 1.338, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.09, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 })));
      fl.position.set(0.45, 1.468, 0);
      cellarFlameCones.push(fl);
      tg.add(book1, book2, stick, wax, fl);
      group.add(tg);
    }
  });

  // =========================================================================
  // 3. 4 尊博物馆级哥特棱纹板甲骑士（Maximilian Gothic Plate Armor）共享精雕部件
  // =========================================================================
  const knightGeo = (() => {
    // (a) 阶梯倒角八角大理石与胡桃木底座
    const plinthMarbleLathe = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.56, 0.065),
      new THREE.Vector2(0.51, 0.095),
      new THREE.Vector2(0.49, 0.165),
      new THREE.Vector2(0.45, 0.205),
      new THREE.Vector2(0.45, 0.22),
      new THREE.Vector2(0.001, 0.22),
    ], 8));
    const plinthWalnutOct = tracker.geo(new THREE.CylinderGeometry(0.425, 0.445, 0.11, 8));
    const plinthDeckOct = tracker.geo(new THREE.CylinderGeometry(0.415, 0.435, 0.052, 8));
    const plinthGoldRing = tracker.geo(new THREE.TorusGeometry(0.432, 0.015, 6, 8));
    plinthGoldRing.rotateX(Math.PI * 0.5);
    plinthGoldRing.rotateY(Math.PI / 8);

    // (b) 塑形尖头哥特铁靴（Sabatons，ExtrudeGeometry 轮廓 + 弓背叠片）
    const sabatonGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.085, 0.0);
      s.lineTo(0.155, 0.0);
      s.quadraticCurveTo(0.205, 0.012, 0.215, 0.036); // 尖翘哥特靴头
      s.quadraticCurveTo(0.155, 0.064, 0.075, 0.082);
      s.quadraticCurveTo(0.01, 0.108, -0.055, 0.105);
      s.quadraticCurveTo(-0.095, 0.09, -0.092, 0.03);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.104,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      // 将侧视轮廓旋转至朝向 +Z（鞋尖沿 +Z，宽度沿 X）
      g.translate(0, 0, -0.052);
      g.rotateY(-Math.PI * 0.5);
      return tracker.geo(g);
    })();
    const sabatonLameGeo = tracker.geo(new THREE.TorusGeometry(0.058, 0.011, 6, 12, Math.PI));

    // (c) 贴合小腿曲线的 LatheGeometry 胫甲（Greaves）与前胫中棱
    const greaveGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.056, 0.05),
      new THREE.Vector2(0.074, 0.16),
      new THREE.Vector2(0.082, 0.25),
      new THREE.Vector2(0.074, 0.33),
      new THREE.Vector2(0.066, 0.39),
    ], 14));
    const shinRidgeGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.37, 0.026));

    // (d) 扇形哥特护膝（Poleyns：尖脊膝盖壳 + 外侧展开扇形翼）
    const poleynDomeGeo = tracker.geo(new THREE.SphereGeometry(0.076, 12, 10));
    const poleynWingGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.032);
      s.quadraticCurveTo(0.058, -0.058, 0.082, -0.024);
      s.quadraticCurveTo(0.092, 0.0, 0.082, 0.028);
      s.quadraticCurveTo(0.058, 0.058, 0, 0.034);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      g.center();
      return tracker.geo(g);
    })();

    // (e) 微锥哥特大腿甲（Cuisses）+ 棱纹脊条
    const cuisseGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.078, 0.1),
      new THREE.Vector2(0.09, 0.22),
      new THREE.Vector2(0.102, 0.33),
    ], 14));

    // (f) 收腰球腹哥特胸甲（Maximilian Cuirass LatheGeometry + 中央尖脊 + 放射棱纹 + 多层叠片裙甲）
    const cuirassGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.164, 0.0),   // 纤细收腰 y=0.99
      new THREE.Vector2(0.168, 0.055),
      new THREE.Vector2(0.194, 0.135),
      new THREE.Vector2(0.224, 0.235), // 饱满胸腹高点
      new THREE.Vector2(0.228, 0.315),
      new THREE.Vector2(0.208, 0.395),
      new THREE.Vector2(0.172, 0.455), // 锁骨收口
      new THREE.Vector2(0.134, 0.49),
    ], 18));

    const medialRidgeGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.01);
      s.lineTo(0.038, 0.23);
      s.lineTo(0.024, 0.43);
      s.lineTo(-0.01, 0.45);
      s.lineTo(-0.01, 0.0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      g.translate(0, 0, -0.009);
      g.rotateY(-Math.PI * 0.5);
      return tracker.geo(g);
    })();

    // 3 层叠片腰裙（Fauld）与挂片腿裙甲（Tassets）
    const fauldBandGeos = [0, 1, 2].map((i) => tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.182 + i * 0.022, 0.0),
      new THREE.Vector2(0.166 + i * 0.02, 0.056),
    ], 16)));
    const tassetPlateGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.088, 0.028);
      s.lineTo(0.088, 0.028);
      s.lineTo(0.076, -0.022);
      s.quadraticCurveTo(0, -0.042, -0.076, -0.022);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 1,
      });
      g.center();
      return tracker.geo(g);
    })();

    // (g) 分层护颈（Gorget）
    const gorgetGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.185, 0.0),
      new THREE.Vector2(0.145, 0.045),
      new THREE.Vector2(0.118, 0.095),
      new THREE.Vector2(0.122, 0.115),
    ], 16));

    // (h) 多层叠片弧面肩甲（Pauldrons）、上臂甲、扇翼肘甲（Couter）、前臂甲与沙漏护手
    const pauldronMainGeo = tracker.geo(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 1.15, 0, Math.PI * 0.58));
    const pauldronLameGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.125, 0.056, 12, 1, true, -Math.PI * 0.58, Math.PI * 1.16));
    const hautePieceGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.055, 0);
      s.quadraticCurveTo(-0.04, 0.082, 0.0, 0.095);
      s.quadraticCurveTo(0.048, 0.072, 0.06, 0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1 });
      g.center();
      return tracker.geo(g);
    })();
    const rerebraceGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.052, 0.0),
      new THREE.Vector2(0.062, 0.11),
      new THREE.Vector2(0.068, 0.22),
    ], 12));
    const vambraceGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.056, 0.12),
      new THREE.Vector2(0.06, 0.24),
    ], 12));
    const gauntletCuffGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.058, 0.0),
      new THREE.Vector2(0.044, 0.045),
      new THREE.Vector2(0.054, 0.095),
    ], 10));

    // (i) 精致哥特 Armet / Sallet 尖嘴面甲头盔 + 护颈尾片 + 镀金顶脊 + TubeGeometry 曲线丝绸羽饰
    const helmSkullGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.24),
      new THREE.Vector2(0.082, 0.228),
      new THREE.Vector2(0.126, 0.175),
      new THREE.Vector2(0.132, 0.105),
      new THREE.Vector2(0.116, 0.035),
      new THREE.Vector2(0.102, 0.0),
    ], 16));
    const visorProwGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.095);
      s.lineTo(0.105, 0.032);
      s.lineTo(0.128, 0.006); // 尖嘴面甲锋脊
      s.lineTo(0.088, -0.052);
      s.lineTo(0.015, -0.082);
      s.lineTo(-0.02, -0.082);
      s.lineTo(-0.02, 0.095);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.165,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.018,
        bevelSegments: 2,
      });
      g.translate(0, 0, -0.0825);
      g.rotateY(-Math.PI * 0.5);
      return tracker.geo(g);
    })();
    const helmCrestCombGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.125, 0.0);
      s.quadraticCurveTo(-0.04, 0.068, 0.04, 0.064);
      s.quadraticCurveTo(0.105, 0.045, 0.12, 0.0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 1,
      });
      g.translate(0, 0, -0.008);
      g.rotateY(-Math.PI * 0.5);
      return tracker.geo(g);
    })();
    const salletTailGeo = tracker.geo(new THREE.CylinderGeometry(0.118, 0.155, 0.11, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76));

    // 多股流线型 TubeGeometry 丝绸羽饰（主羽穗 + 左右优雅副羽）
    const plumeMainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.80, -0.02),
      new THREE.Vector3(0, 1.98, -0.10),
      new THREE.Vector3(0, 2.01, -0.24),
      new THREE.Vector3(0, 1.84, -0.34),
      new THREE.Vector3(0, 1.60, -0.37),
    ]);
    const plumeSideCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.015, 1.81, -0.03),
      new THREE.Vector3(-0.048, 1.96, -0.13),
      new THREE.Vector3(-0.055, 1.94, -0.26),
      new THREE.Vector3(-0.036, 1.72, -0.35),
    ]);
    const plumeSideCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.015, 1.81, -0.03),
      new THREE.Vector3(0.048, 1.96, -0.13),
      new THREE.Vector3(0.055, 1.94, -0.26),
      new THREE.Vector3(0.036, 1.72, -0.35),
    ]);
    const plumeMainGeo = tracker.geo(new THREE.TubeGeometry(plumeMainCurve, 18, 0.042, 8, false));
    const plumeSideGeoL = tracker.geo(new THREE.TubeGeometry(plumeSideCurveL, 14, 0.026, 7, false));
    const plumeSideGeoR = tracker.geo(new THREE.TubeGeometry(plumeSideCurveR, 14, 0.026, 7, false));

    // (j) 双手仪式大剑（菱面收尖剑身 + 深血槽 + 雕花 S 曲十字护手与护环 + 缠丝剑柄 + 宝石配重球）
    const bladeGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.042, 1.06);
      s.lineTo(0.042, 1.06);
      s.lineTo(0.032, 0.24);
      s.lineTo(0.0, 0.01); // 仪式大剑尖锋
      s.lineTo(-0.032, 0.24);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      g.translate(0, 0, -0.006);
      return tracker.geo(g);
    })();
    const quillonCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.08, 0.28),
      new THREE.Vector3(-0.1, 1.095, 0.285),
      new THREE.Vector3(-0.19, 1.06, 0.29),
      new THREE.Vector3(-0.24, 1.11, 0.295),
    ]);
    const quillonCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.08, 0.28),
      new THREE.Vector3(0.1, 1.095, 0.285),
      new THREE.Vector3(0.19, 1.06, 0.29),
      new THREE.Vector3(0.24, 1.11, 0.295),
    ]);
    const quillonGeoL = tracker.geo(new THREE.TubeGeometry(quillonCurveL, 12, 0.017, 7, false));
    const quillonGeoR = tracker.geo(new THREE.TubeGeometry(quillonCurveR, 12, 0.017, 7, false));
    const gripGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.022, 0.0),
      new THREE.Vector2(0.026, 0.06),
      new THREE.Vector2(0.021, 0.12),
      new THREE.Vector2(0.025, 0.18),
      new THREE.Vector2(0.02, 0.24),
    ], 10));
    const pommelGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.024, 0.01),
      new THREE.Vector2(0.048, 0.042),
      new THREE.Vector2(0.036, 0.072),
      new THREE.Vector2(0.018, 0.088),
      new THREE.Vector2(0.001, 0.095),
    ], 10));
    // 兼容 props.js 震颤姿态同步的不可见锚点几何体
    const syncAnchorGeo = tracker.geo(new THREE.ConeGeometry(0.085, 0.38, 4));

    return {
      plinthMarbleLathe, plinthWalnutOct, plinthDeckOct, plinthGoldRing,
      sabatonGeo, sabatonLameGeo, greaveGeo, shinRidgeGeo,
      poleynDomeGeo, poleynWingGeo, cuisseGeo,
      cuirassGeo, medialRidgeGeo, fauldBandGeos, tassetPlateGeo, gorgetGeo,
      pauldronMainGeo, pauldronLameGeo, hautePieceGeo, rerebraceGeo, vambraceGeo, gauntletCuffGeo,
      helmSkullGeo, visorProwGeo, helmCrestCombGeo, salletTailGeo,
      plumeMainGeo, plumeSideGeoL, plumeSideGeoR,
      bladeGeo, quillonGeoL, quillonGeoR, gripGeo, pommelGeo, syncAnchorGeo,
    };
  })();

  const knightPlaqueTexHero = makePlaqueTex('银枪元帅礼甲', {
    bg: '#1c150e', border: '#e8c776', text: '#fef3c7', sub: 'MAXIMILIAN PLATE',
  });
  const knightPlaqueTexGuard = makePlaqueTex('维斯特利亚亲卫', {
    bg: '#1c150e', border: '#d8b464', text: '#fef3c7', sub: 'GOTHIC ARMOR',
  });

  function createSilverKnight({ x, z, rotY = 0, isHero = false }) {
    const kg = new THREE.Group();
    kg.position.set(x, 0, z);
    kg.rotation.y = rotY;

    // 1. 阶梯倒角大理石与胡桃木八角底座 + 黄铜铭牌（顶面严格齐平 y = 0.38）
    const plinthBase = new THREE.Mesh(knightGeo.plinthMarbleLathe, mats.porcelainTrim);
    plinthBase.rotation.y = Math.PI / 8;
    const plinthWalnut = new THREE.Mesh(knightGeo.plinthWalnutOct, mats.walnut);
    plinthWalnut.position.y = 0.275;
    plinthWalnut.rotation.y = Math.PI / 8;
    const plinthDeck = new THREE.Mesh(knightGeo.plinthDeckOct, mats.porcelain);
    plinthDeck.position.y = 0.354;
    plinthDeck.rotation.y = Math.PI / 8;
    const gRingBot = new THREE.Mesh(knightGeo.plinthGoldRing, mats.gold);
    gRingBot.position.y = 0.222;
    const gRingTop = new THREE.Mesh(knightGeo.plinthGoldRing, mats.gold);
    gRingTop.position.y = 0.376;
    gRingTop.scale.setScalar(0.96);

    // 底座正面倾斜黄铜铭牌
    const plaqueHolder = new THREE.Group();
    plaqueHolder.position.set(0, 0.26, 0.425);
    plaqueHolder.rotation.x = -0.18;
    const pFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.11, 0.024)), mats.brass);
    const pFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.35, 0.088)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: isHero ? knightPlaqueTexHero : knightPlaqueTexGuard,
        roughness: 0.32,
        metalness: 0.35,
      }))
    );
    pFace.position.z = 0.014;
    plaqueHolder.add(pFrame, pFace);
    kg.add(plinthBase, plinthWalnut, plinthDeck, gRingBot, gRingTop, plaqueHolder);

    // 2. 铠甲本体组（交互时可微晃震颤与流光爆闪）
    const armorBody = new THREE.Group();
    armorBody.position.y = 0.38;
    kg.add(armorBody);

    const armorMat = isHero
      ? tracker.mat(new THREE.MeshStandardMaterial({
          color: 0xe6effa,
          normalMap: armorNorm,
          normalScale: new THREE.Vector2(0.14, 0.14),
          roughnessMap: armorRough,
          emissive: new THREE.Color(0xbfe7ff),
          emissiveIntensity: 0.06,
          roughness: 0.15,
          metalness: 0.95,
        }))
      : mats.silverArmor;

    // 不可见 props.js 震颤同步锚点（零渲染开销，确保叠加层与本体同步摇晃零脱节）
    const syncAnchor = new THREE.Mesh(knightGeo.syncAnchorGeo, mats.darkSteel);
    syncAnchor.position.set(0, 1.92, -0.06);
    syncAnchor.visible = false;
    armorBody.add(syncAnchor);

    // 3. 双腿：尖头铁靴（Sabatons）+ 贴合小腿曲线胫甲（Greaves）+ 扇形护膝（Poleyns）+ 微锥棱纹大腿甲（Cuisses）
    [-1, 1].forEach((side) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.138, 0, 0);
      leg.rotation.y = side * 0.14; // 挺拔庄重的骑士八字站姿

      // 尖头铁靴 + 3 道弓背叠片 + 黄铜马刺扣带
      const sabaton = new THREE.Mesh(knightGeo.sabatonGeo, armorMat);
      leg.add(sabaton);
      [0.02, 0.065, 0.11].forEach((lz, li) => {
        const lame = new THREE.Mesh(knightGeo.sabatonLameGeo, li === 0 ? mats.gold : armorMat);
        lame.position.set(0, 0.056 - li * 0.011, lz);
        lame.rotation.x = 0.25;
        lame.scale.set(0.92 - li * 0.14, 0.72, 1.0);
        leg.add(lame);
      });
      const spurStrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.008, 6, 12)), mats.gold);
      spurStrap.rotation.x = Math.PI * 0.5;
      spurStrap.position.set(0, 0.088, -0.01);
      leg.add(spurStrap);

      // 贴合小腿曲线 Lathe 胫甲 + 前胫犀利中棱 + 上下金边
      const greave = new THREE.Mesh(knightGeo.greaveGeo, armorMat);
      greave.position.y = 0.085;
      greave.scale.set(0.92, 1.0, 1.08);
      const shinRidge = new THREE.Mesh(knightGeo.shinRidgeGeo, mats.gold);
      shinRidge.position.set(0, 0.28, 0.072);
      const ankleTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.058, 0.009, 6, 12)), mats.antiqueGold);
      ankleTrim.rotation.x = Math.PI * 0.5;
      ankleTrim.position.y = 0.1;
      leg.add(greave, shinRidge, ankleTrim);

      // 膝关节暗钢锁甲内衬 + 扇形哥特护膝（Poleyn 尖壳 + 外侧展开扇翼）
      const kneeCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.064, 8, 8)), mats.darkSteel);
      kneeCore.position.set(0, 0.49, 0);
      const poleynDome = new THREE.Mesh(knightGeo.poleynDomeGeo, armorMat);
      poleynDome.position.set(0, 0.495, 0.044);
      poleynDome.scale.set(0.94, 1.08, 0.85);
      const poleynRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.14, 0.032)), mats.gold);
      poleynRidge.position.set(0, 0.495, 0.092);
      const poleynWing = new THREE.Mesh(knightGeo.poleynWingGeo, armorMat);
      poleynWing.position.set(side * 0.076, 0.495, 0.015);
      poleynWing.rotation.y = side * 0.52;
      const wingTrim = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.gold);
      wingTrim.position.set(side * 0.105, 0.495, 0.015);
      leg.add(kneeCore, poleynDome, poleynRidge, poleynWing, wingTrim);

      // 微锥大腿甲（Cuisse）+ 3 条哥特竖棱与上缘金线
      const cuisse = new THREE.Mesh(knightGeo.cuisseGeo, armorMat);
      cuisse.position.set(0, 0.52, 0.0);
      cuisse.scale.set(0.96, 1.0, 1.05);
      [-0.035, 0, 0.035].forEach((fx) => {
        const flute = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.3, 0.018)), fx === 0 ? mats.gold : armorMat);
        flute.position.set(fx, 0.68, 0.088 - Math.abs(fx) * 0.35);
        leg.add(flute);
      });
      leg.add(cuisse);
      armorBody.add(leg);
    });

    // 4. 雕塑感收腰哥特胸甲（Cuirass）+ 脊线中棱 + 金线边饰 + 多层叠片裙甲（Fauld & Tassets）
    // 裆部暗钢锁子甲内衬
    const pelvisMail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10)), mats.darkSteel);
    pelvisMail.position.y = 0.88;
    armorBody.add(pelvisMail);

    // 3 层叠片扩张式腰裙甲（Fauld）+ 鎏金滚边
    knightGeo.fauldBandGeos.forEach((fGeo, fi) => {
      const band = new THREE.Mesh(fGeo, armorMat);
      band.position.y = 0.94 - fi * 0.052;
      band.scale.set(1.12, 1.0, 0.9);
      const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry((0.182 + fi * 0.022) * 1.04, 0.0085, 6, 18)), mats.antiqueGold);
      lip.rotation.x = Math.PI * 0.5;
      lip.scale.set(1.08, 0.88, 1.0);
      lip.position.y = 0.94 - fi * 0.052;
      armorBody.add(band, lip);
    });

    // 左右前挂 4 层叠片扇形大腿裙甲（Tassets）
    [-1, 1].forEach((side) => {
      for (let ti = 0; ti < 4; ti++) {
        const tp = new THREE.Mesh(knightGeo.tassetPlateGeo, armorMat);
        tp.position.set(side * (0.145 + ti * 0.006), 0.865 - ti * 0.044, 0.148 - ti * 0.005);
        tp.rotation.set(-0.18, side * 0.26, -side * 0.06);
        tp.scale.set(1.0 - ti * 0.06, 1.0, 1.0);
        armorBody.add(tp);
        if (ti === 3) {
          const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.012, 0.02)), mats.gold);
          trim.position.set(tp.position.x, tp.position.y - 0.024, tp.position.z + 0.01);
          trim.rotation.copy(tp.rotation);
          armorBody.add(trim);
        }
      }
    });

    // 收腰球腹 Maximilian 哥特胸甲本体 + 中央锐利中棱脊线（Tapul）+ 放射状哥特棱纹
    const cuirass = new THREE.Mesh(knightGeo.cuirassGeo, armorMat);
    cuirass.position.y = 0.99;
    cuirass.scale.set(1.12, 1.0, 0.92);
    const medialRidge = new THREE.Mesh(knightGeo.medialRidgeGeo, armorMat);
    medialRidge.position.set(0, 1.0, 0.195);
    const medialGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.41, 0.018)), mats.gold);
    medialGold.position.set(0, 1.22, 0.214);
    armorBody.add(cuirass, medialRidge, medialGold);

    // 胸甲两侧放射状哥特 Maximilian 扇形棱纹
    [-1, 1].forEach((side) => {
      [0.18, 0.36, 0.54].forEach((ang, ri) => {
        const ribCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(side * (0.04 + ri * 0.025), 1.02, 0.175 - ri * 0.016),
          new THREE.Vector3(side * (0.1 + ri * 0.042), 1.23, 0.205 - ri * 0.032),
          new THREE.Vector3(side * (0.12 + ri * 0.048), 1.42, 0.165 - ri * 0.038)
        );
        const rib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 8, 0.007, 5, false)), ri === 0 ? mats.antiqueGold : armorMat);
        armorBody.add(rib);
      });
    });

    // 胸甲鎏金领缘、束腰带与家族菱花胸徽
    const waistBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.019, 8, 18)), mats.gold);
    waistBelt.rotation.x = Math.PI * 0.5;
    waistBelt.scale.set(1.08, 0.88, 1.0);
    waistBelt.position.y = 0.995;
    const buckle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), mats.gold);
    buckle.scale.set(1.1, 1.35, 0.45);
    buckle.position.set(0, 0.995, 0.192);
    const chestEmblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), isHero ? mats.iceCrystal : mats.gold);
    chestEmblem.scale.set(0.9, 1.35, 0.4);
    chestEmblem.position.set(0, 1.27, 0.218);
    // 护颈板甲（Gorget）与金边
    const gorget = new THREE.Mesh(knightGeo.gorgetGeo, armorMat);
    gorget.position.set(0, 1.445, 0.005);
    const gorgetGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 7, 18)), mats.gold);
    gorgetGold.rotation.x = Math.PI * 0.5;
    gorgetGold.position.set(0, 1.47, 0.008);
    armorBody.add(waistBelt, buckle, chestEmblem, gorget, gorgetGold);

    // 5. 多层叠片弧面肩甲（Pauldrons）、分节上臂/扇翼肘甲/前臂甲与合握剑柄的沙漏护手
    [-1, 1].forEach((s) => {
      // 肩甲总成（主弧面肩壳 + 3 层叠片肩叶 + 直立护颈高脊 Haute-Piece）
      const pGroup = new THREE.Group();
      pGroup.position.set(s * 0.255, 1.40, 0.0);
      pGroup.rotation.z = -s * 0.22;
      const pMain = new THREE.Mesh(knightGeo.pauldronMainGeo, armorMat);
      pMain.rotation.y = s > 0 ? -Math.PI * 0.58 : Math.PI * 0.42;
      pMain.scale.set(1.08, 0.88, 1.15);
      pGroup.add(pMain);

      for (let l = 0; l < 3; l++) {
        const lame = new THREE.Mesh(knightGeo.pauldronLameGeo, armorMat);
        lame.position.set(s * (0.025 + l * 0.018), -0.045 - l * 0.046, 0);
        lame.rotation.y = s * Math.PI * 0.5;
        lame.scale.setScalar(1.0 - l * 0.08);
        const lTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118 * (1 - l * 0.08), 0.008, 6, 12, Math.PI)), mats.gold);
        lTrim.position.set(lame.position.x, lame.position.y - 0.026, 0);
        lTrim.rotation.x = Math.PI * 0.5;
        lTrim.rotation.z = s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        pGroup.add(lame, lTrim);
      }
      // 护颈高脊立板（Haute-Piece）
      const haute = new THREE.Mesh(knightGeo.hautePieceGeo, armorMat);
      haute.position.set(-s * 0.075, 0.095, 0.01);
      haute.rotation.y = s * 0.25;
      pGroup.add(haute);
      armorBody.add(pGroup);

      // 上臂甲（Rerebrace）由肩至肘自然微曲
      const rerebrace = new THREE.Mesh(knightGeo.rerebraceGeo, armorMat);
      rerebrace.position.set(s * 0.29, 1.13, 0.045);
      rerebrace.rotation.set(-0.22, 0, s * 0.14);
      armorBody.add(rerebrace);

      // 哥特扇翼护肘（Couter）
      const elbow = new THREE.Group();
      elbow.position.set(s * 0.285, 1.13, 0.065);
      const elbowCup = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.066, 10, 8)), armorMat);
      const elbowWing = new THREE.Mesh(knightGeo.poleynWingGeo, mats.gold);
      elbowWing.scale.setScalar(0.82);
      elbowWing.position.set(s * 0.056, 0, -0.015);
      elbowWing.rotation.y = s * 0.65;
      elbow.add(elbowCup, elbowWing);
      armorBody.add(elbow);

      // 前臂甲（Vambrace）自肘部收拢斜向胸前双手大剑剑柄
      const handY = s > 0 ? 1.245 : 1.145; // 右手在上、左手在下，标准仪式扶剑握姿
      const elbowPos = new THREE.Vector3(s * 0.28, 1.13, 0.065);
      const wristPos = new THREE.Vector3(s * 0.075, handY, 0.255);
      const armDir = new THREE.Vector3().subVectors(wristPos, elbowPos);
      const armLen = armDir.length();
      const vambrace = new THREE.Mesh(knightGeo.vambraceGeo, armorMat);
      vambrace.position.copy(elbowPos);
      vambrace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), armDir.clone().normalize());
      vambrace.scale.set(1, armLen / 0.24, 1);
      armorBody.add(vambrace);

      // 沙漏型分节护手（Gauntlet）紧握剑柄
      const gauntlet = new THREE.Group();
      gauntlet.position.set(s * 0.042, handY, 0.275);
      const cuff = new THREE.Mesh(knightGeo.gauntletCuffGeo, armorMat);
      cuff.position.set(s * 0.045, -0.01, -0.035);
      cuff.rotation.set(0.95, 0, -s * 0.78);
      const knuckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.074, 0.072)), armorMat);
      const gadling = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.074, 0.018, 0.078)), mats.gold);
      gadling.position.z = 0.012;
      gauntlet.add(cuff, knuckle, gadling);
      armorBody.add(gauntlet);
    });

    // 6. 精致尖嘴/面甲骑士头盔（Armet / Sallet：颅壳 + 护颈尾片 + 尖嘴眼缝面甲 + 镀金顶脊 + TubeGeometry 丝绸羽饰）
    const helmGroup = new THREE.Group();
    helmGroup.position.set(0, 1.545, 0.0);
    const skull = new THREE.Mesh(knightGeo.helmSkullGeo, armorMat);
    skull.scale.set(0.94, 1.04, 1.12);
    const tailGuard = new THREE.Mesh(knightGeo.salletTailGeo, armorMat);
    tailGuard.position.set(0, 0.02, -0.045);
    tailGuard.rotation.x = 0.36;
    const tailTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.009, 6, 14, Math.PI * 0.76)), mats.gold);
    tailTrim.rotation.x = Math.PI * 0.5 + 0.36;
    tailTrim.rotation.z = Math.PI * 0.62;
    tailTrim.position.set(0, -0.03, -0.06);

    // 尖嘴面甲 + 深邃水平眼缝凹槽 + 呼吸棱 + 两侧鎏金面甲枢轴花钮
    const visor = new THREE.Mesh(knightGeo.visorProwGeo, armorMat);
    visor.position.set(0, 0.115, 0.088);
    const eyeSlit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.155, 0.019, 0.045)), mats.darkSteel);
    eyeSlit.position.set(0, 0.145, 0.165);
    const browRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.168, 0.014, 0.05)), mats.gold);
    browRidge.position.set(0, 0.16, 0.166);
    [-0.124, 0.124].forEach((px) => {
      const pivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 8)), mats.gold);
      pivot.rotation.z = Math.PI * 0.5;
      pivot.position.set(px, 0.125, 0.02);
      helmGroup.add(pivot);
    });
    // 镀金头盔背脊冠（Comb）
    const crestComb = new THREE.Mesh(knightGeo.helmCrestCombGeo, mats.gold);
    crestComb.position.set(0, 0.215, 0.0);
    helmGroup.add(skull, tailGuard, tailTrim, visor, eyeSlit, browRidge, crestComb);
    armorBody.add(helmGroup);

    // 多股曲线丝绸羽饰（TubeGeometry，英雄骑士皇家蓝丝绸，走廊护卫深红天鹅绒）
    const plumeMat = isHero ? mats.royalBlueVelvet : mats.crimsonVelvet;
    const plumeSocket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.042, 0.075, 8)), mats.gold);
    plumeSocket.position.set(0, 1.805, -0.02);
    const plumeMain = new THREE.Mesh(knightGeo.plumeMainGeo, plumeMat);
    const plumeL = new THREE.Mesh(knightGeo.plumeSideGeoL, isHero ? mats.royalBlueDeep : mats.crimsonVelvet);
    const plumeR = new THREE.Mesh(knightGeo.plumeSideGeoR, isHero ? mats.royalBlueDeep : mats.crimsonVelvet);
    armorBody.add(plumeSocket, plumeMain, plumeL, plumeR);

    // 7. 矗立于身前的双手仪式大剑（血槽菱面长刃 + 格挡耳刺 + 雕花 S 曲十字护手 + 缠金丝剑柄 + 宝石配重球）
    const blade = new THREE.Mesh(knightGeo.bladeGeo, armorMat);
    blade.position.set(0, 0, 0.28);
    // 剑身中央暗钢血槽（Fuller）
    const fuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.68, 0.036)), mats.darkSteel);
    fuller.position.set(0, 0.66, 0.28);
    // 剑根格挡双耳刺（Parrying Lugs）
    [-0.056, 0.056].forEach((lx) => {
      const lug = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.05, 4)), mats.gold);
      lug.position.set(lx, 0.89, 0.28);
      lug.rotation.z = lx > 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
      armorBody.add(lug);
    });
    // 雕花 S 曲十字护手 + 护环 + 剑格盾饰
    const qL = new THREE.Mesh(knightGeo.quillonGeoL, mats.gold);
    const qR = new THREE.Mesh(knightGeo.quillonGeoR, mats.gold);
    const ecusson = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.gold);
    ecusson.scale.set(1.15, 1.35, 0.72);
    ecusson.position.set(0, 1.08, 0.282);
    const sideRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 7, 16)), mats.antiqueGold);
    sideRing.rotation.x = Math.PI * 0.5;
    sideRing.position.set(0, 1.075, 0.308);
    // 缠金丝天鹅绒双手剑柄
    const grip = new THREE.Mesh(knightGeo.gripGeo, isHero ? mats.royalBlueVelvet : mats.crimsonVelvet);
    grip.position.set(0, 1.09, 0.28);
    [1.14, 1.2, 1.26].forEach((wy) => {
      const wire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.0045, 5, 12)), mats.gold);
      wire.rotation.x = Math.PI * 0.5;
      wire.position.set(0, wy, 0.28);
      armorBody.add(wire);
    });
    // 槽纹镀金梨形配重球 + 顶嵌皇家蓝宝石
    const pommel = new THREE.Mesh(knightGeo.pommelGeo, mats.gold);
    pommel.position.set(0, 1.32, 0.28);
    const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), isHero ? mats.iceCrystal : mats.sapphireGem);
    pommelGem.position.set(0, 1.368, 0.312);
    armorBody.add(blade, fuller, qL, qR, ecusson, sideRing, grip, pommel, pommelGem);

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

    // 10. 挂旗、盆栽弧叶蕨类与多褶帷幔微摆 + 门缝灯光与桌面烛苗摇曳
    const draft = 0.015 + (env.windStrength || 0.25) * 0.045 + fm * 0.05;
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      hb.group.rotation.x = Math.sin(elapsed * 1.7 + hb.phase) * draft;
    }
    for (let i = 0; i < fernSwayGroups.length; i++) {
      const fs = fernSwayGroups[i];
      fs.group.rotation.z = Math.sin(elapsed * 1.45 + fs.phase) * draft * 0.65;
      fs.group.rotation.x = Math.cos(elapsed * 1.15 + fs.phase) * draft * 0.45;
    }
    for (let i = 0; i < curtainSwayGroups.length; i++) {
      const cs = curtainSwayGroups[i];
      cs.group.rotation.z = Math.sin(elapsed * 1.2 + cs.phase) * draft * 0.22 * cs.side;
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
