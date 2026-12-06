/**
 * js/world3d/layers/ownroom/props.js
 * 公爵府 · 希尔维亚的房间（ownroom）英雄器物、生活微细节、动态呼吸与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - 可逆升级 ownroom.js 既有低模占位件（restorers 在 dispose() 100% 复原，零动出口与交互点）：
 *   1. 将三盏吊灯 18 枚粗糙六棱圆锥火焰无损替换为 LatheGeometry 柔润水滴烛芯与暖金辉晕；
 *   2. 将西角简陋圆柱多面体花瓶无损升级为青花雪瓷高脚长颈瓶与 H.createLayeredFoliageCluster 冰白玫瑰银叶花艺。
 * - R5 英雄级少女贵族招牌器物组（全定制 LatheGeometry / ExtrudeGeometry / TubeGeometry，严避既有家具零穿模）：
 *   1. 右前景「胡桃木雕花魔导测验茶几与悬浮冰晶棱镜仪」(+2.35, +2.72)，配 H.createTeaServiceSet 与 H.createDetailedBookstack；
 *   2. 左窗下「鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列」(-3.78, -4.22，总高 1.37m < 窗台 1.50m 绝不挡窗) + 丝绒软凳；
 *   3. 左前景「丝绒抱枕阅读角与低矮手札托盘」(-3.15, +2.68) + 青花雪瓷高脚冰白玫瑰花瓶；
 *   4. 鎏金蕾丝风雪银落地台灯柱（H.createCarvedLanternPost，全 3 层合计仅新增 1 盏 PointLight 且 isSoftware 下为 0）；
 *   5. 3 幅巴洛克描金油画（领地雪峰、白玫瑰静物、霜月星夜，H.createOrnateFramePainting，withPointLight: false）。
 * - R6 次级生活气息微细节 + 全量落地/桌面 H.createContactShadowDecal 接触阴影；
 * - R7 悬浮棱镜自转、茶雾、烛火、花艺与局部光尘呼吸动画（零每帧 GC）；
 * - R8 2 处克制轻小说希尔维亚口吻 [E] 微交互（轻触冰晶魔导棱镜 / 翻看桌畔的悠闲生活备忘录），零重叠。
 */

const PRISM_NOTES = [
  '指尖刚挨到棱镜，霜蓝光晕便顺着细银星环漾开。测魔力纯度的小摆件，平日摆在茶几边当镇纸倒是刚刚好。',
  '冰晶在银托里慢悠悠地转了半圈，散出一缕清凉水汽。盛夏午后用来替红茶和奶油泡芙镇凉，可比拿去演武场实用多了。',
  '棱镜折出几道细碎星芒落在雪瓷杯沿上。父亲总说这东西能替人梳理魔力回路，不过对我来说，看着它发会儿呆也挺惬意的。',
];

const MEMO_NOTES = [
  '翻开夹着干白玫瑰的羊皮手札，扉页工整写着三条准则：“一、不主动招惹麻烦；二、准时喝下午茶；三、留足午睡时间。”',
  '纸页边缘记着几行细字：“厨房周四烤的杏仁酥最松软，要提醒厨娘多留两块；爱丽丝最近总想偷拿我的发带，得收在第二层。”',
  '最后一行墨迹还未干透：“等礼仪课和魔导测验都敷衍过去，周末就在窗边软榻窝一整天吧。”——字尾还随手画了朵小小的雪花。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_props';

  const restorers = [];
  const updaters = [];

  // ===========================================================================
  // 共享程序化釉瓷纹样与精致 PBR 材质库（全量 tracker 托管）
  // ===========================================================================
  function makeIceLotusPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#fcfdff');
    bg.addColorStop(0.45, '#f2f7fe');
    bg.addColorStop(1.0, '#e2eefb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);

    // 瓶口与瓶底青花云雷回纹带 + 香槟金弦线
    g.fillStyle = '#1646be';
    g.fillRect(0, 18, 512, 16);
    g.fillRect(0, 96, 512, 9);
    g.fillRect(0, 444, 512, 16);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 36, 512, 5);
    g.fillRect(0, 90, 512, 4);
    g.fillRect(0, 438, 512, 5);

    // 瓶肩与瓶足青花覆莲/仰莲瓣纹
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.6;
    for (let i = 0; i < 16; i++) {
      const lx = i * 32 + 16;
      g.fillStyle = i % 2 === 0 ? 'rgba(22,88,235,0.18)' : 'rgba(96,165,250,0.14)';
      g.beginPath();
      g.moveTo(lx - 14, 106);
      g.quadraticCurveTo(lx, 148, lx + 14, 106);
      g.closePath();
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(lx - 14, 436);
      g.quadraticCurveTo(lx, 388, lx + 14, 436);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // 主腹青花缠枝雪莲与蔓草卷枝纹
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = 274;
      // 缠枝连续 S 形主藤
      g.strokeStyle = '#1d4ed8';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(cx - 64, cy + 16);
      g.bezierCurveTo(cx - 38, cy - 58, cx + 38, cy + 58, cx + 64, cy - 16);
      g.stroke();

      // 细枝小卷叶
      g.fillStyle = 'rgba(29,78,216,0.52)';
      for (const [ox, oy, rot] of [[-42, -22, -0.6], [42, 22, 2.5], [-34, 34, 0.7], [34, -34, -2.4]]) {
        g.save();
        g.translate(cx + ox, cy + oy);
        g.rotate(rot);
        g.beginPath();
        g.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // 盛放多层青花雪莲主花冠
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.58)';
        g.beginPath();
        g.ellipse(0, -30, 7.5, 19, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#1e3a8a';
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.strokeStyle = '#1658eb';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(cx, cy, 11, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#e8c776';
      g.beginPath();
      g.arc(cx, cy, 4.5, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 雪白淡金卡拉拉大理石拼花桌面贴图（前景茶几专用）
  function makeSnowGoldMarbleInlayTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 512, 256);
    bg.addColorStop(0.0, '#fcfdff');
    bg.addColorStop(0.48, '#f4f8fe');
    bg.addColorStop(1.0, '#eef4fb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // 柔和天然雪白大理石淡金与冰银云脉纹理
    const veins = [
      [[0, 62], [118, 92], [240, 48], [392, 118], [512, 84], 'rgba(222,192,118,0.28)', 3.2],
      [[0, 178], [148, 134], [296, 198], [430, 152], [512, 192], 'rgba(186,214,242,0.34)', 2.8],
      [[42, 0], [180, 106], [330, 140], [468, 256], [512, 236], 'rgba(232,199,118,0.22)', 2.0],
      [[0, 122], [186, 162], [358, 94], [512, 138], [512, 138], 'rgba(148,184,226,0.22)', 1.8],
    ];
    for (let i = 0; i < veins.length; i++) {
      const [p0, p1, p2, p3, p4, col, lw] = veins[i];
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(p0[0], p0[1]);
      g.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
      g.lineTo(p4[0], p4[1]);
      g.stroke();
    }

    // 淡香槟金椭圆镶嵌双细线框
    g.strokeStyle = '#dfbe6b';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(256, 128, 230, 104, 0, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(22,88,235,0.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(256, 128, 218, 94, 0, 0, Math.PI * 2);
    g.stroke();

    // 桌面中央八芒淡金雪晶拼花徽饰
    g.save();
    g.translate(256, 128);
    g.strokeStyle = 'rgba(224,188,96,0.68)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(0, 0, 74, 42, 0, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.save();
      g.rotate(a);
      g.fillStyle = i % 2 === 0 ? 'rgba(232,199,118,0.44)' : 'rgba(147,197,253,0.34)';
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(8, -14, 0, -34);
      g.quadraticCurveTo(-8, -14, 0, 0);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#fdfeff';
    g.strokeStyle = '#dfbe6b';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 8, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 三折梳妆镜面专属冰银斜向通透高光渐变贴图（告别无 envMap 死灰板！）
  function makeVanityMirrorGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // 冰银天蓝斜向通透底韵
    const base = g.createLinearGradient(0, 0, 256, 256);
    base.addColorStop(0.0, '#eef7ff');
    base.addColorStop(0.28, '#c5e2fa');
    base.addColorStop(0.62, '#96c5ef');
    base.addColorStop(1.0, '#6ba4df');
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);

    // 柔和室内穹顶窗光倒影层次
    const upperGlow = g.createRadialGradient(84, 72, 10, 96, 84, 152);
    upperGlow.addColorStop(0.0, 'rgba(255,255,255,0.62)');
    upperGlow.addColorStop(0.5, 'rgba(224,242,254,0.24)');
    upperGlow.addColorStop(1.0, 'rgba(224,242,254,0.0)');
    g.fillStyle = upperGlow;
    g.fillRect(0, 0, 256, 256);

    // 两道清晰斜向冰晶水银高光带
    g.save();
    g.translate(128, 128);
    g.rotate(-0.62);
    const band1 = g.createLinearGradient(0, -56, 0, 12);
    band1.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    band1.addColorStop(0.45, 'rgba(255,255,255,0.78)');
    band1.addColorStop(0.62, 'rgba(240,249,255,0.52)');
    band1.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = band1;
    g.fillRect(-200, -56, 400, 68);

    const band2 = g.createLinearGradient(0, 22, 0, 56);
    band2.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    band2.addColorStop(0.5, 'rgba(240,249,255,0.48)');
    band2.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = band2;
    g.fillRect(-200, 22, 400, 34);
    g.restore();

    // 镜边精细斜角冰银折光细线
    g.strokeStyle = 'rgba(255,255,255,0.56)';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 240, 240);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 法式百褶丝绸落地灯罩暖象牙织纹贴图
  function makePleatedSilkShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f3e5cb');
    bg.addColorStop(0.42, '#fff7e6');
    bg.addColorStop(0.75, '#f9ecd3');
    bg.addColorStop(1.0, '#ebd7b5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // 32 道精细丝绸百褶纵影与高光丝纹
    const pleats = 32;
    const step = 512 / pleats;
    for (let i = 0; i < pleats; i++) {
      const x0 = i * step;
      const pg = g.createLinearGradient(x0, 0, x0 + step, 0);
      pg.addColorStop(0.0, 'rgba(168,128,74,0.22)');
      pg.addColorStop(0.28, 'rgba(255,252,244,0.28)');
      pg.addColorStop(0.55, 'rgba(255,244,218,0.06)');
      pg.addColorStop(0.84, 'rgba(156,118,68,0.26)');
      pg.addColorStop(1.0, 'rgba(168,128,74,0.22)');
      g.fillStyle = pg;
      g.fillRect(x0, 0, step + 1, 256);
    }

    // 上下缘精致香槟金编织滚边带
    g.fillStyle = '#dcb967';
    g.fillRect(0, 0, 512, 14);
    g.fillRect(0, 238, 512, 18);
    g.fillStyle = '#f8e6b0';
    g.fillRect(0, 14, 512, 4);
    g.fillRect(0, 234, 512, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const vanityMirrorTex = makeVanityMirrorGlassTex();
  const pleatedSilkShadeTex = makePleatedSilkShadeTex();

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523423,
      map: darkWoodBase || null,
      roughness: 0.42,
      metalness: 0.08,
    })),
    walnutDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3e2517,
      roughness: 0.38,
      metalness: 0.1,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    ivoryWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.36,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.24,
      metalness: 0.88,
    })),
    silverFiligree: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.18,
      metalness: 0.92,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b3c8c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    cornflowerVelvet: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x5a82e8,
      roughness: 0.82,
      metalness: 0.04,
      sheen: 0.45,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xdbeafe),
    })),
    iceSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.56,
      metalness: 0.08,
    })),
    cashmereWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5f8fd,
      roughness: 0.88,
      metalness: 0.02,
    })),
    mirrorGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: vanityMirrorTex,
      emissive: new THREE.Color(0xdbeafe),
      emissiveMap: vanityMirrorTex,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })),
    snowGoldMarbleInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeSnowGoldMarbleInlayTex(),
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeIceLotusPorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    iceRosePetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.10,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    iceRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.12,
      roughness: 0.44,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8db6a8,
      roughness: 0.46,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })),
    roseStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c8573,
      roughness: 0.65,
      metalness: 0.05,
    })),
    perfumeGlacier: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
    perfumeMist: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    perfumeLilac: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc7d2fe,
      emissive: new THREE.Color(0x818cf8),
      emissiveIntensity: 0.18,
      roughness: 0.1,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.8,
    })),
    perfumeAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
  };

  // ===========================================================================
  // 0. 实机审图无损替换：升级三盏吊灯生硬圆锥烛焰 + 西角低模占位花瓶（100% 可逆）
  // ===========================================================================
  const upgradedCandleFlames = [];
  const teardropFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.055),
    new THREE.Vector2(0.026, -0.022),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0.011, 0.056),
    new THREE.Vector2(0.002, 0.078),
  ], 10));
  const teardropFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff2ba,
  }));

  let replacedWestCornerVase = false;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const rawCones = [];
    let westCornerVaseGroup = null;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 0a. 捕获吊灯粗糙六棱圆锥硬火焰（radius ≈ 0.045, height ≈ 0.14, y > 5.0）
      if (
        gType === 'ConeGeometry' &&
        tmpW.y > 5.0 &&
        Math.abs((p.radius || 0) - 0.045) < 0.01 &&
        Math.abs((p.height || 0) - 0.14) < 0.02 &&
        obj.parent
      ) {
        rawCones.push(obj);
        return;
      }

      // 0b. 捕获西角粗糙占位花瓶（世界坐标 (-13.3, 0.48, -4.15) 圆柱体父组）
      if (
        !westCornerVaseGroup &&
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - (-13.3)) < 0.25 &&
        Math.abs(tmpW.z - (-4.15)) < 0.25 &&
        Math.abs((p.height || 0) - 0.95) < 0.08 &&
        obj.parent &&
        obj.parent !== built.group
      ) {
        westCornerVaseGroup = obj.parent;
      }
    });

    // 无损替换 18 枚吊灯硬圆锥火焰 -> 柔润水滴烛芯 + 暖金柔晕（随吊灯本体同步轻摇）
    for (let i = 0; i < rawCones.length; i++) {
      const cone = rawCones[i];
      const prevVis = cone.visible;
      cone.visible = false;

      const parent = cone.parent;
      const flMesh = new THREE.Mesh(teardropFlameGeo, teardropFlameMat);
      flMesh.position.copy(cone.position);

      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffdf96,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.copy(cone.position);
      halo.position.y += 0.02;
      halo.scale.set(0.54, 0.54, 1);

      parent.add(flMesh, halo);
      upgradedCandleFlames.push({ flMesh, hMat, phase: i * 1.15 });

      restorers.push(() => {
        parent.remove(flMesh, halo);
        cone.visible = prevVis;
      });
    }

    // 无损隐藏西角粗糙占位花瓶组，原位替换精雕青花雪瓷冰莲花瓶
    if (westCornerVaseGroup) {
      const prevVaseVis = westCornerVaseGroup.visible;
      westCornerVaseGroup.visible = false;
      restorers.push(() => { westCornerVaseGroup.visible = prevVaseVis; });
      replacedWestCornerVase = true;
    }
  }

  // ===========================================================================
  // 精工子组件 A：32 段青花缠枝雪莲花瓶 + 多层螺旋卷瓣 3D 冰白玫瑰与柔美弯弧叶片
  //    彻底淘汰爆米花多面体假花球与粗糙圆锥叶！
  // ===========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.086, 0.028),
    new THREE.Vector2(0.048, 0.065),
    new THREE.Vector2(0.046, 0.095),
    new THREE.Vector2(0.105, 0.165),
    new THREE.Vector2(0.128, 0.245),
    new THREE.Vector2(0.102, 0.325),
    new THREE.Vector2(0.056, 0.378),
    new THREE.Vector2(0.068, 0.422),
    new THREE.Vector2(0.088, 0.445),
    new THREE.Vector2(0.074, 0.45),
    new THREE.Vector2(0.048, 0.405),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 32));

  // 雕塑弯弧杯状玫瑰花瓣网格（边缘微卷翻瓣，自然柔美）
  function makeCurvedRosePetalGeo() {
    const geo = new THREE.PlaneGeometry(0.052, 0.058, 6, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const v = (y + 0.029) / 0.058; // 0 bottom .. 1 top tip
      // 心形宽顶窄底轮廓
      const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.88);
      x *= (0.28 + 0.92 * widthEnv);
      // 横向杯状内凹 + 瓣尖柔和外翻卷边
      const cupZ = -(x * x) * 14.0 + Math.sin(v * Math.PI) * 0.011;
      const tipCurl = v > 0.68 ? -Math.pow((v - 0.68) / 0.32, 2.0) * 0.013 : 0.0;
      pos.setXYZ(i, x, v * 0.058, cupZ + tipCurl);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const rosePetalGeo = makeCurvedRosePetalGeo();

  // 柔美下垂弧形玫瑰叶片（细长尖叶 + 自然中脉拱弧，绝非棱锥！）
  function makeCurvedRoseLeafGeo() {
    const geo = new THREE.PlaneGeometry(0.058, 0.16, 4, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const v = (y + 0.08) / 0.16; // 0 stem .. 1 leaf tip
      const leafProfile = Math.sin(Math.pow(v, 0.65) * Math.PI);
      x *= leafProfile;
      const archZ = Math.sin(v * Math.PI) * 0.028 - Math.pow(v, 2.2) * 0.045;
      const vFold = Math.abs(x) * 0.25;
      pos.setXYZ(i, x, v * 0.16, archZ + vFold);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const curvedLeafGeo = makeCurvedRoseLeafGeo();
  const roseStemUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.007, 1.0, 6));

  function buildSpiral3DIceRose(scale = 1.0) {
    const rg = new THREE.Group();
    // 1. 紧卷花心（3 瓣高立内旋花苞）
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRoseCore);
      p.scale.set(0.52, 0.62, 0.62);
      p.position.set(Math.sin(a) * 0.008, 0.006, Math.cos(a) * 0.008);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.24;
      rg.add(p);
    }
    // 2. 中层螺旋卷瓣（5 瓣黄金角错位半开杯瓣）
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.42;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRosePetal);
      p.scale.set(0.84, 0.88, 0.84);
      p.position.set(Math.sin(a) * 0.017, 0.002, Math.cos(a) * 0.017);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.56;
      rg.add(p);
    }
    // 3. 外层舒展翻瓣（6 瓣雪白大花瓣轻盈外展）
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.18;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRosePetal);
      p.scale.set(1.12, 1.04, 1.0);
      p.position.set(Math.sin(a) * 0.026, -0.004, Math.cos(a) * 0.026);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.94;
      rg.add(p);
    }
    if (scale !== 1.0) rg.scale.setScalar(scale);
    return rg;
  }

  function createIceRosePorcelainVase({ scale = 1.0, seed = 11, shadowY = 0.004 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainGlaze);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0055, 10, 32)), mats.champagneGold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.445;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 10, 32)), mats.silverFiligree);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.014;
    vg.add(lipRing, footRing);

    if (shadowY !== null) {
      vg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: shadowY }));
    }

    // 精雕多层螺旋卷瓣 3D 冰白玫瑰花束 + 细柔花茎 + 舒展弯弧叶片
    const crown = new THREE.Group();
    crown.position.set(0, 0.435, 0);
    const roseSpecs = [
      [0.0, 0.22, 0.0, 1.24, 0.0, 0.0],
      [-0.105, 0.165, 0.072, 1.06, 0.24, 0.34],
      [0.112, 0.172, 0.062, 1.08, 0.22, -0.36],
      [-0.088, 0.145, -0.092, 1.0, -0.32, 0.30],
      [0.095, 0.152, -0.084, 0.98, -0.30, -0.32],
      [0.006, 0.115, 0.125, 0.94, 0.46, -0.04],
      [-0.015, 0.185, -0.112, 0.96, -0.38, 0.08],
    ];
    for (let i = 0; i < roseSpecs.length; i++) {
      const [rx, ry, rz, rs, tiltX, tiltZ] = roseSpecs[i];
      const stemLen = Math.hypot(rx, ry + 0.04, rz);
      const stem = new THREE.Mesh(roseStemUnitGeo, mats.roseStem);
      stem.position.set(rx * 0.5, (ry - 0.04) * 0.5, rz * 0.5);
      stem.scale.y = stemLen;
      stem.rotation.set(tiltX * 0.7, 0, tiltZ * 0.7);
      crown.add(stem);

      const rose = buildSpiral3DIceRose(rs);
      rose.position.set(rx, ry, rz);
      rose.rotation.set(tiltX, i * 1.15, tiltZ);
      crown.add(rose);
    }

    // 10 片双层错落柔美弧叶（环绕瓶口自然外垂衬托雪白玫瑰）
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2 + (s % 2) * 0.18;
      const leaf = new THREE.Mesh(curvedLeafGeo, mats.silverLeaf);
      const rOut = s % 2 === 0 ? 0.072 : 0.055;
      const ly = s % 2 === 0 ? 0.045 : 0.095;
      leaf.position.set(Math.sin(ang) * rOut, ly, Math.cos(ang) * rOut);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = ang;
      leaf.rotation.x = s % 2 === 0 ? 1.12 : 0.76;
      leaf.scale.setScalar(s % 2 === 0 ? 1.12 : 0.92);
      crown.add(leaf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.016;
      crown.rotation.x = Math.cos(elapsed * 0.92 + seed) * 0.012;
    });
    return vg;
  }

  // 共享挤出桌面与车削桌腿工具
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.045),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.03, 0.22),
    new THREE.Vector2(0.042, 0.265),
    new THREE.Vector2(0.028, 0.315),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.048, 0.64),
    new THREE.Vector2(0.038, 0.72),
    new THREE.Vector2(0.042, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0065, 6, 14));
  collarRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedSlabGeo(shape, thickness, bevel = 0.014) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function makeOvalPlanShape(halfW, depth) {
    const sh = new THREE.Shape();
    const r = depth * 0.5;
    const straight = Math.max(0.04, halfW - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  }

  // ===========================================================================
  // 1. R5 英雄器物①：胡桃木雕花魔导测验茶几 + 悬浮冰晶棱镜仪 + 雪瓷下午茶 + 修行笔记
  //    坐标 (+2.35, 0, +2.72)：严格退让中央行走通道(walkBounds.maxZ=2.6)，落于 hero/props 黄金右下前景位
  // ===========================================================================
  const teaSalonGroup = new THREE.Group();
  teaSalonGroup.name = 'ownroom_hero_prism_tea_table';
  teaSalonGroup.position.set(2.35, 0, 2.72);
  group.add(teaSalonGroup);

  const tW = 2.04;
  const tD = 0.84;
  const tH = 0.78;
  const tHalfW = tW * 0.5;
  const tBevel = 0.014;
  const tSurfaceY = tH + 0.003;

  // 1a. 倒角胡桃木双弧台框 + 抛光雪瓷大理石内嵌桌面 + 鎏金玫瑰纹裙边 + 四根车削桌腿 + 搁板
  const tableTop = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW, tD), 0.042, tBevel),
    mats.walnut
  );
  tableTop.position.y = tH - tBevel;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const tableInlayShape = makeOvalPlanShape(tHalfW - 0.052, tD - 0.052);
  const tableInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(tableInlayShape, 0.012, 0.004),
    mats.snowPorcelain
  );
  tableInlay.position.y = tH - 0.002;
  tableInlay.receiveShadow = true;

  // 桌面雪白淡金卡拉拉大理石拼花顶片（归一化 UV，椭圆金框与星晶纹精准贴合桌面！）
  const inlayPlateGeo = tracker.geo(new THREE.ShapeGeometry(tableInlayShape, 28));
  const ipPos = inlayPlateGeo.attributes.position;
  const ipUv = inlayPlateGeo.attributes.uv;
  const invW = 1.0 / ((tHalfW - 0.052) * 2.0);
  const invD = 1.0 / (tD - 0.052);
  for (let i = 0; i < ipPos.count; i++) {
    ipUv.setXY(i, ipPos.getX(i) * invW + 0.5, ipPos.getY(i) * invD + 0.5);
  }
  ipUv.needsUpdate = true;
  inlayPlateGeo.rotateX(-Math.PI * 0.5);
  const tableInlayPlate = new THREE.Mesh(inlayPlateGeo, mats.snowGoldMarbleInlay);
  tableInlayPlate.position.y = tH + 0.0022;
  tableInlayPlate.receiveShadow = true;
  teaSalonGroup.add(tableInlayPlate);

  const tableApron = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.056, tD - 0.056), 0.1, 0.007),
    mats.walnutDeep
  );
  tableApron.position.y = tH - 0.042 - tBevel - 0.005;

  const tableShelf = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.16, tD - 0.16), 0.022, 0.006),
    mats.walnutDeep
  );
  tableShelf.position.y = 0.21;

  teaSalonGroup.add(tableTop, tableInlay, tableApron, tableShelf);

  [-1, 1].forEach((side) => {
    [-0.44, 0, 0.44].forEach((ox) => {
      const ros = new THREE.Mesh(rosetteGeo, mats.champagneGold);
      ros.position.set(ox, tH - 0.11, side * (tD * 0.5 - 0.022));
      teaSalonGroup.add(ros);
    });
  });

  const legScaleY = (tH - 0.068) / 0.76;
  const teaSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.055, 12));
  [[-0.62, -0.25], [0.62, -0.25], [-0.62, 0.25], [0.62, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const sabot = new THREE.Mesh(teaSabotGeo, mats.champagneGold);
    sabot.position.set(lx, 0.028, lz);
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.060 * legScaleY, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.64 * legScaleY, lz);
    teaSalonGroup.add(leg, sabot, cBot, cTop);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.26,
      d: 0.26,
      opacity: 0.34,
      y: 0.030,
      shape: 'oval',
    });
    legAo.position.set(lx, 0.030, lz);
    teaSalonGroup.add(legAo);
  });

  // 茶几落地柔和环境遮蔽阴影（配合四脚独立接触 AO 清晰咬合地毯前缘 y = 0.029，无硬黑圈）
  teaSalonGroup.add(H.createContactShadowDecal(tracker, {
    w: tW + 0.34,
    d: tD + 0.34,
    opacity: 0.34,
    y: 0.029,
  }));

  // 1b. 桌面左侧：希尔维亚最爱的午后红茶与雪瓷银边三层点心架（按 0.95 真实比例饱满呈现！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.48, tSurfaceY, 0.02);
  teaSalonGroup.add(teaService);

  // 1c. 桌面中央：魔导笔记与带银铜书签的翻开手札（leaning: 0 消除直立怪书防擦碰茶碟）
  const teaBookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.52,
    seed: 14,
    withShadow: true,
  });
  teaBookstack.position.set(0.14, tSurfaceY, 0.08);
  teaSalonGroup.add(teaBookstack);

  // 1d. 桌面右侧：定制英雄级「悬浮冰晶魔导棱镜仪」（LatheGeometry + TubeGeometry + 双色黄铜 #C2A054 / 烤蓝精钢 #232D3F 刻度齿环 + 自转晶核）
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0.68, tSurfaceY, -0.02);
  teaSalonGroup.add(prismGroup);

  // 古铜亮金 #D6B468 × 冷钴蓝钢 #4876BC 双金属高光材质（室内光下金属反射通透不发黑）
  const prismBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6b468,
    roughness: 0.24,
    metalness: 0.78,
    envMapIntensity: 1.48,
    emissive: 0x3b2a0e,
    emissiveIntensity: 0.14,
  }));
  const prismBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4876bc,
    roughness: 0.22,
    metalness: 0.74,
    envMapIntensity: 1.55,
    emissive: 0x163872,
    emissiveIntensity: 0.20,
  }));

  const prismBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.138, 0.02),
    new THREE.Vector2(0.102, 0.042),
    new THREE.Vector2(0.056, 0.072),
    new THREE.Vector2(0.068, 0.095),
    new THREE.Vector2(0.11, 0.118),
    new THREE.Vector2(0.096, 0.128),
    new THREE.Vector2(0.002, 0.115),
  ];
  const prismPedestal = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(prismBaseProfile, 22)),
    mats.snowPorcelain
  );
  const prismBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.14, 0.0075, 8, 28)),
    prismBrassMat
  );
  prismBaseRing.rotation.x = Math.PI * 0.5;
  prismBaseRing.position.y = 0.018;
  // 底座内嵌烤蓝钢方位刻度圈 + 12 枚黄铜精密锯齿刻度钉
  const prismAzimuthRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.124, 0.0055, 8, 28)),
    prismBluedSteelMat
  );
  prismAzimuthRing.rotation.x = Math.PI * 0.5;
  prismAzimuthRing.position.y = 0.026;
  const prismWaistCollar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.066, 0.005, 8, 22)),
    prismBluedSteelMat
  );
  prismWaistCollar.rotation.x = Math.PI * 0.5;
  prismWaistCollar.position.y = 0.094;
  const prismBowlRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.106, 0.0062, 8, 26)),
    prismBrassMat
  );
  prismBowlRing.rotation.x = Math.PI * 0.5;
  prismBowlRing.position.y = 0.124;
  const prismBowlSteelLip = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.097, 0.0042, 8, 24)),
    prismBluedSteelMat
  );
  prismBowlSteelLip.rotation.x = Math.PI * 0.5;
  prismBowlSteelLip.position.y = 0.128;
  prismGroup.add(prismPedestal, prismBaseRing, prismAzimuthRing, prismWaistCollar, prismBowlRing, prismBowlSteelLip);

  // 底座外圈 12 枚精切黄铜方位刻度齿（InstancedMesh，零额外 draw call 负担）
  const notchMat4 = new THREE.Matrix4();
  const notchQuat = new THREE.Quaternion();
  const notchPos = new THREE.Vector3();
  const notchScale = new THREE.Vector3(1, 1, 1);
  const notchAxisY = new THREE.Vector3(0, 1, 0);
  const notchAxisZ = new THREE.Vector3(0, 0, 1);
  const baseNotchGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.0065, 0.0055));
  const baseNotchInst = new THREE.InstancedMesh(baseNotchGeo, prismBrassMat, 12);
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    const isMajor = (n % 3) === 0;
    notchPos.set(Math.cos(a) * 0.132, 0.029, Math.sin(a) * 0.132);
    notchQuat.setFromAxisAngle(notchAxisY, -a);
    notchScale.set(isMajor ? 1.35 : 0.88, isMajor ? 1.25 : 0.9, isMajor ? 1.2 : 0.85);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    baseNotchInst.setMatrixAt(n, notchMat4);
  }
  baseNotchInst.instanceMatrix.needsUpdate = true;
  prismGroup.add(baseNotchInst);

  // 承托碗内水平旋转 16 齿黄铜擒纵齿轮 + 烤蓝精钢中轴小齿轮
  const prismBaseGearGroup = new THREE.Group();
  prismBaseGearGroup.position.set(0, 0.122, 0);
  const gearWeb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.070, 0.006, 20)), prismBrassMat);
  const gearSteelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.014, 14)), prismBluedSteelMat);
  gearSteelHub.position.y = 0.004;
  const gearPinionCap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0038, 6, 20)), prismBluedSteelMat);
  gearPinionCap.rotation.x = Math.PI * 0.5;
  gearPinionCap.position.y = 0.004;
  const gearToothGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.0065, 0.0075));
  const gearTeethInst = new THREE.InstancedMesh(gearToothGeo, prismBrassMat, 16);
  for (let t = 0; t < 16; t++) {
    const a = (t / 16) * Math.PI * 2;
    notchPos.set(Math.cos(a) * 0.074, 0.0, Math.sin(a) * 0.074);
    notchQuat.setFromAxisAngle(notchAxisY, -a);
    notchScale.set(1, 1, 1);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    gearTeethInst.setMatrixAt(t, notchMat4);
  }
  gearTeethInst.instanceMatrix.needsUpdate = true;
  prismBaseGearGroup.add(gearWeb, gearSteelHub, gearPinionCap, gearTeethInst);
  prismGroup.add(prismBaseGearGroup);

  prismGroup.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.36, y: 0.004 }));

  // 三爪雕花银丝托臂（TubeGeometry + 烤蓝钢底座套环 + 黄铜宝石爪托）
  const clawCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.016, 10));
  const clawColletGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.010, 0.014, 10));
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + 0.3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.096, 0.122, sa * 0.096),
      new THREE.Vector3(ca * 0.155, 0.21, sa * 0.155),
      new THREE.Vector3(ca * 0.17, 0.31, sa * 0.17),
      new THREE.Vector3(ca * 0.135, 0.39, sa * 0.135),
    ]);
    const claw = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(clawCurve, 14, 0.0075, 7, false)),
      mats.silverFiligree
    );
    const baseSocket = new THREE.Mesh(clawCollarGeo, prismBluedSteelMat);
    baseSocket.position.set(ca * 0.096, 0.126, sa * 0.096);
    const tipCollet = new THREE.Mesh(clawColletGeo, prismBrassMat);
    tipCollet.position.set(ca * 0.138, 0.378, sa * 0.138);
    const tipGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.014, 0)),
      prismBrassMat
    );
    tipGem.position.set(ca * 0.135, 0.394, sa * 0.135);
    prismGroup.add(claw, baseSocket, tipCollet, tipGem);
  }

  // 悬浮旋转核心组（八面冰晶棱镜 + 双色黄铜/烤蓝钢刻度子午星环 + 柔蓝光晕）
  const prismFloatPivot = new THREE.Group();
  prismFloatPivot.position.set(0, 0.32, 0);
  prismGroup.add(prismFloatPivot);

  const prismCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const prismCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.132),
    new THREE.Vector2(0.052, -0.048),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.052, 0.048),
    new THREE.Vector2(0.003, 0.132),
  ], 12));
  const prismCore = new THREE.Mesh(prismCoreGeo, prismCrystalMat);
  prismFloatPivot.add(prismCore);

  // 外子午环：拉丝黄铜主环 (#C2A054) + 内嵌烤蓝钢微棱圈 (#232D3F) + 24 枚精切分度刻齿 + 轴承耳套
  const gimbalOuter = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.148, 0.0068, 8, 32)),
    prismBrassMat
  );
  gimbalOuter.rotation.set(0.55, 0.25, 0.1);
  const gimbalOuterLiner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.140, 0.0036, 8, 30)),
    prismBluedSteelMat
  );
  gimbalOuter.add(gimbalOuterLiner);

  const outerNotchGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.0042, 0.0062));
  const outerMajorTicks = new THREE.InstancedMesh(outerNotchGeo, prismBrassMat, 8);
  const outerMinorTicks = new THREE.InstancedMesh(outerNotchGeo, prismBluedSteelMat, 16);
  let omIdx = 0;
  let onIdx = 0;
  for (let t = 0; t < 24; t++) {
    const a = (t / 24) * Math.PI * 2;
    const isMajor = (t % 3) === 0;
    const rad = isMajor ? 0.155 : 0.1525;
    notchPos.set(Math.cos(a) * rad, Math.sin(a) * rad, 0);
    notchQuat.setFromAxisAngle(notchAxisZ, a);
    notchScale.set(isMajor ? 1.25 : 0.78, isMajor ? 1.15 : 0.85, isMajor ? 1.2 : 0.9);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    if (isMajor) outerMajorTicks.setMatrixAt(omIdx++, notchMat4);
    else outerMinorTicks.setMatrixAt(onIdx++, notchMat4);
  }
  outerMajorTicks.instanceMatrix.needsUpdate = true;
  outerMinorTicks.instanceMatrix.needsUpdate = true;
  gimbalOuter.add(outerMajorTicks, outerMinorTicks);

  // 外环烤蓝精钢耳轴轴承套 + 4 枚黄铜四方位微星铆钉
  const trunnionGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 10));
  for (const sgn of [-1, 1]) {
    const tr = new THREE.Mesh(trunnionGeo, prismBluedSteelMat);
    tr.rotation.z = Math.PI * 0.5;
    tr.position.set(sgn * 0.148, 0, 0);
    gimbalOuter.add(tr);
  }
  const starPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.0125, 0));
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(starPinGeo, prismBrassMat);
    pin.position.set(Math.cos(sa) * 0.150, Math.sin(sa) * 0.150, 0);
    gimbalOuter.add(pin);
  }

  // 内赤道环：烤蓝精钢主环 (#232D3F) + 外偏黄铜游标细轨 (#C2A054) + 16 枚黄铜精切分度刻齿 + 极轴铜针
  const gimbalInner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.118, 0.0056, 8, 28)),
    prismBluedSteelMat
  );
  gimbalInner.rotation.set(-0.68, 0.4, 0.22);
  const gimbalInnerBrassRail = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.1235, 0.0028, 6, 28)),
    prismBrassMat
  );
  gimbalInner.add(gimbalInnerBrassRail);

  const innerNotchGeo = tracker.geo(new THREE.BoxGeometry(0.0095, 0.0038, 0.0052));
  const innerNotchInst = new THREE.InstancedMesh(innerNotchGeo, prismBrassMat, 16);
  for (let t = 0; t < 16; t++) {
    const a = (t / 16) * Math.PI * 2;
    const isCard = (t % 4) === 0;
    notchPos.set(Math.cos(a) * 0.126, Math.sin(a) * 0.126, 0);
    notchQuat.setFromAxisAngle(notchAxisZ, a);
    notchScale.set(isCard ? 1.25 : 0.82, isCard ? 1.15 : 0.85, 1.0);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    innerNotchInst.setMatrixAt(t, notchMat4);
  }
  innerNotchInst.instanceMatrix.needsUpdate = true;
  gimbalInner.add(innerNotchInst);

  const polarPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0048, 0.026, 8));
  for (const sgn of [-1, 1]) {
    const pPin = new THREE.Mesh(polarPinGeo, prismBrassMat);
    pPin.position.set(0, sgn * 0.108, 0);
    gimbalInner.add(pPin);
  }

  prismFloatPivot.add(gimbalOuter, gimbalInner);

  const prismHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismHalo = new THREE.Sprite(prismHaloMat);
  prismHalo.scale.set(0.76, 0.76, 1);
  prismFloatPivot.add(prismHalo);

  // 轻触棱镜时展开的微型水平冰晶符文环
  const prismPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismPulseRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.16, 0.22, 28)),
    prismPulseRingMat
  );
  prismPulseRing.rotation.x = -Math.PI * 0.5;
  prismPulseRing.position.y = 0.0;
  prismFloatPivot.add(prismPulseRing);

  // ===========================================================================
  // 2. R5 英雄器物②：鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列 + 皇家蓝丝绒圆凳
  //    回调 VANITY_SCALE = 1.0（台面高 0.76m、镜顶 1.37m < 窗台 1.50m、凳高 0.455m 彻底解开挡穿窗台与高脚吧凳！）
  //    前移至 (-3.75, 0, -3.96) 彻底脱离后窗丝绒帘 z=-4.58 净距 0.34m，精雕鎏金框与提环拉手！
  // ===========================================================================
  const VANITY_SCALE = 1.0;
  const vanityGroup = new THREE.Group();
  vanityGroup.name = 'ownroom_hero_trifold_vanity';
  vanityGroup.position.set(-3.75, 0, -3.96);
  vanityGroup.scale.setScalar(VANITY_SCALE);
  group.add(vanityGroup);

  const vW = 1.38;
  const vD = 0.56;
  const vH = 0.76;
  const vSurfY = vH + 0.002;

  // 2a. 弧形前缘雪瓷梳妆台面、倒角三屉鎏金饰框与垂环拉手、四根雪瓷车花镀金铜套腿
  const vShape = new THREE.Shape();
  const vhw = vW * 0.5;
  vShape.moveTo(-vhw, -vD * 0.5);
  vShape.lineTo(vhw, -vD * 0.5);
  vShape.lineTo(vhw, vD * 0.34);
  vShape.quadraticCurveTo(0, vD * 0.62, -vhw, vD * 0.34);
  vShape.closePath();

  const vTop = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.042, 0.012), mats.ivoryWood);
  vTop.position.y = vH - 0.012;
  vTop.castShadow = true;
  vTop.receiveShadow = true;

  const vInlay = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.01, 0.004), mats.snowPorcelain);
  vInlay.scale.set(0.94, 1, 0.9);
  vInlay.position.y = vH - 0.002;

  const vApron = new THREE.Mesh(
    buildExtrudedSlabGeo(vShape, 0.13, 0.007),
    mats.snowPorcelain
  );
  vApron.scale.set(0.92, 1.0, 0.88);
  vApron.position.set(0, vH - 0.056, -0.015);
  const vApronGoldEdge = new THREE.Mesh(
    buildExtrudedSlabGeo(vShape, 0.016, 0.004),
    mats.champagneGold
  );
  vApronGoldEdge.scale.set(0.93, 1.0, 0.89);
  vApronGoldEdge.position.set(0, vH - 0.184, -0.015);
  vanityGroup.add(vTop, vInlay, vApron, vApronGoldEdge);

  const vBailGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI));
  const vEscGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.028, 0.010));
  [-0.40, 0, 0.40].forEach((dx, idx) => {
    const zPush = idx === 1 ? 0.026 : 0.006;
    const drawerFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34, 0.092, 0.020)),
      mats.ivoryWood
    );
    drawerFace.position.set(dx, vH - 0.12, vD * 0.5 - 0.05 + zPush);
    const dGoldRim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.36, 0.104, 0.012)),
      mats.champagneGold
    );
    dGoldRim.position.set(dx, vH - 0.12, vD * 0.5 - 0.056 + zPush);
    const esc = new THREE.Mesh(vEscGeo, mats.champagneGold);
    esc.position.set(dx, vH - 0.12, vD * 0.5 - 0.036 + zPush);
    const pull = new THREE.Mesh(vBailGeo, mats.champagneGold);
    pull.rotation.z = Math.PI;
    pull.rotation.x = 0.35;
    pull.position.set(dx, vH - 0.124, vD * 0.5 - 0.026 + zPush);
    vanityGroup.add(dGoldRim, drawerFace, esc, pull);
  });

  const vLegScale = (vH - 0.06) / 0.76;
  const vSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.020, 0.06, 12));
  [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.92, vLegScale, 0.92);
    const sabot = new THREE.Mesh(vSabotGeo, mats.champagneGold);
    sabot.position.set(lx, 0.030, lz);
    const ring = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    ring.position.set(lx, 0.062 * vLegScale, lz);
    ring.scale.setScalar(0.92);
    const topRing = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    topRing.position.set(lx, 0.62 * vLegScale, lz);
    topRing.scale.setScalar(0.92);
    vanityGroup.add(leg, sabot, ring, topRing);
    const vLegAo = H.createContactShadowDecal(tracker, {
      w: 0.22,
      d: 0.22,
      opacity: 0.32,
      y: 0.032 / VANITY_SCALE,
      shape: 'oval',
    });
    vLegAo.position.set(lx, 0.032 / VANITY_SCALE, lz);
    vanityGroup.add(vLegAo);
  });

  // 梳妆台柔和落地阴影（配合四脚独立接触 AO 稳贴大理石边带之上世界 y = 0.031）
  vanityGroup.add(H.createContactShadowDecal(tracker, {
    w: vW + 0.30,
    d: vD + 0.30,
    opacity: 0.34,
    y: 0.031 / VANITY_SCALE,
  }));

  // 2b. 定制「鎏金雪瓷三折梳妆台镜盒」（ExtrudeGeometry 拱形主镜 + 左右折翼镜 + 丝绒首饰盒底座）
  const triMirrorGroup = new THREE.Group();
  triMirrorGroup.position.set(-0.08, vSurfY, -0.11);
  vanityGroup.add(triMirrorGroup);

  // 镜盒雪瓷首饰匣底座 + 皇室蓝丝绒内衬 + 珍珠饰物
  const boxBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.24)), mats.snowPorcelain);
  boxBase.position.set(0, 0.028, 0.04);
  const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.014, 0.255)), mats.champagneGold);
  boxRim.position.set(0, 0.056, 0.04);
  const velvetTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.012, 0.18)), mats.royalVelvet);
  velvetTray.position.set(0, 0.06, 0.04);
  triMirrorGroup.add(boxBase, boxRim, velvetTray);
  triMirrorGroup.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.36, opacity: 0.34, y: 0.004 }));

  // 丝绒匣内珍珠耳饰与银发簪
  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 8));
  [[-0.14, 0.075, 0.04], [-0.1, 0.075, 0.06], [0.11, 0.075, 0.03]].forEach(([px, py, pz]) => {
    const pearl = new THREE.Mesh(pearlGeo, mats.snowPorcelain);
    pearl.position.set(px, py, pz);
    triMirrorGroup.add(pearl);
  });
  const hairpin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.18, 6)), mats.silverFiligree);
  hairpin.rotation.z = Math.PI * 0.5;
  hairpin.rotation.y = 0.28;
  hairpin.position.set(0.02, 0.072, 0.07);
  triMirrorGroup.add(hairpin);

  // ExtrudeGeometry 拱形主镜框（镜顶达 y = 0.76 + 0.61 = 1.37m < 窗台 1.50m！）
  function buildArchedMirrorPanel(w, h, thick = 0.022) {
    const pg = new THREE.Group();
    const hw = w * 0.5;
    const fw = 0.036;
    const springY = h * 0.68;

    const outer = new THREE.Shape();
    outer.moveTo(-hw, 0);
    outer.lineTo(hw, 0);
    outer.lineTo(hw, springY);
    outer.quadraticCurveTo(hw, h, 0, h);
    outer.quadraticCurveTo(-hw, h, -hw, springY);
    outer.closePath();

    const ihw = hw - fw;
    const ih = h - fw * 1.1;
    const ispring = springY - fw * 0.2;
    const hole = new THREE.Path();
    hole.moveTo(-ihw, fw);
    hole.lineTo(ihw, fw);
    hole.lineTo(ihw, ispring);
    hole.quadraticCurveTo(ihw, ih, 0, ih);
    hole.quadraticCurveTo(-ihw, ih, -ihw, ispring);
    hole.closePath();
    outer.holes.push(hole);

    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    const frameMesh = new THREE.Mesh(frameGeo, mats.champagneGold);
    frameMesh.position.z = -thick * 0.5;

    const glassShape = new THREE.Shape();
    glassShape.moveTo(-ihw - 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, ispring);
    glassShape.quadraticCurveTo(ihw + 0.005, ih + 0.005, 0, ih + 0.005);
    glassShape.quadraticCurveTo(-ihw - 0.005, ih + 0.005, -ihw - 0.005, ispring);
    glassShape.closePath();
    const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 14));
    const gPos = glassGeo.attributes.position;
    const gUv = glassGeo.attributes.uv;
    const gSpanW = Math.max(0.01, (ihw + 0.005) * 2.0);
    const gSpanH = Math.max(0.01, (ih + 0.005) - (fw - 0.005));
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, (gPos.getX(i) + ihw + 0.005) / gSpanW, (gPos.getY(i) - (fw - 0.005)) / gSpanH);
    }
    gUv.needsUpdate = true;
    const glassMesh = new THREE.Mesh(glassGeo, mats.mirrorGlass);
    glassMesh.position.z = 0.002;

    const backMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.snowPorcelain);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -thick * 0.5 - 0.003;

    pg.add(frameMesh, glassMesh, backMesh);
    return pg;
  }

  const centerMirror = buildArchedMirrorPanel(0.46, 0.46, 0.022);
  centerMirror.position.set(0, 0.056, -0.055);
  // 精雕微型贝壳鸢尾镜冠（替代裸八面体）
  const vCrownShape = new THREE.Shape();
  vCrownShape.moveTo(0, -0.022);
  vCrownShape.bezierCurveTo(0.03, -0.018, 0.052, 0.005, 0.044, 0.025);
  vCrownShape.bezierCurveTo(0.028, 0.038, 0.014, 0.052, 0, 0.058);
  vCrownShape.bezierCurveTo(-0.014, 0.052, -0.028, 0.038, -0.044, 0.025);
  vCrownShape.bezierCurveTo(-0.052, 0.005, -0.03, -0.018, 0, -0.022);
  vCrownShape.closePath();
  const mirrorCrown = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(vCrownShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 })),
    mats.champagneGold
  );
  mirrorCrown.position.set(0, 0.525, -0.055);
  triMirrorGroup.add(centerMirror, mirrorCrown);

  // 左右两扇可折合铰链翼镜（向内轻折 28°）
  [-1, 1].forEach((side) => {
    const hingePivot = new THREE.Group();
    hingePivot.position.set(side * 0.232, 0.056, -0.055);
    hingePivot.rotation.y = -side * 0.48;
    const wing = buildArchedMirrorPanel(0.24, 0.40, 0.018);
    wing.position.x = side * 0.122;
    const hingePin = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8)),
      mats.silverFiligree
    );
    hingePin.position.set(0, 0.18, 0.006);
    hingePivot.add(wing, hingePin);
    triMirrorGroup.add(hingePivot);
  });

  // 2c. 冰晶香水瓶阵列（4 支造型各异的 LatheGeometry 晶莹香水瓶 + 香粉盒）
  function addPerfumeBottle(parent, x, z, profilePts, bodyMat, stopperType = 'crystal') {
    const bg = new THREE.Group();
    bg.position.set(x, vSurfY, z);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profilePts, 14)), bodyMat);
    const topY = profilePts[profilePts.length - 1].y;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.004, 6, 12)), mats.champagneGold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = topY - 0.008;
    bg.add(body, collar);

    if (stopperType === 'crystal') {
      const stop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.perfumeMist);
      stop.scale.set(0.85, 1.35, 0.85);
      stop.position.y = topY + 0.022;
      bg.add(stop);
    } else if (stopperType === 'atomizer') {
      const nozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.012, 0.028, 8)), mats.champagneGold);
      nozzle.position.y = topY + 0.014;
      const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 10)), mats.royalVelvet);
      bulb.position.set(0.042, topY + 0.016, 0.01);
      const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.01, 0.042, 6)), mats.champagneGold);
      tassel.position.set(0.044, topY - 0.024, 0.01);
      bg.add(nozzle, bulb, tassel);
    } else {
      const ball = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 10)), mats.silverFiligree);
      ball.position.y = topY + 0.016;
      bg.add(ball);
    }
    bg.add(H.createContactShadowDecal(tracker, { w: 0.11, d: 0.11, opacity: 0.28, y: 0.003 }));
    parent.add(bg);
  }

  addPerfumeBottle(vanityGroup, -0.46, 0.06, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.036, 0), new THREE.Vector2(0.046, 0.045),
    new THREE.Vector2(0.038, 0.095), new THREE.Vector2(0.016, 0.125), new THREE.Vector2(0.018, 0.145),
  ], mats.perfumeGlacier, 'crystal');

  addPerfumeBottle(vanityGroup, -0.35, 0.12, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.028, 0), new THREE.Vector2(0.032, 0.08),
    new THREE.Vector2(0.028, 0.135), new THREE.Vector2(0.014, 0.158), new THREE.Vector2(0.016, 0.175),
  ], mats.perfumeMist, 'silver');

  addPerfumeBottle(vanityGroup, -0.52, -0.05, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.034, 0), new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.042, 0.072), new THREE.Vector2(0.016, 0.102), new THREE.Vector2(0.018, 0.118),
  ], mats.perfumeLilac, 'atomizer');

  addPerfumeBottle(vanityGroup, 0.3, 0.11, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.03, 0), new THREE.Vector2(0.038, 0.042),
    new THREE.Vector2(0.026, 0.088), new THREE.Vector2(0.015, 0.108),
  ], mats.perfumeAmber, 'crystal');

  // 梳妆台右侧青花小花瓶（冰白玫瑰点缀晨妆台）
  const vanityVase = createIceRosePorcelainVase({ scale: 0.62, seed: 42, shadowY: 0.004 });
  vanityVase.position.set(0.48, vSurfY, -0.04);
  vanityGroup.add(vanityVase);

  // 2d. 梳妆台前皇家蓝丝绒圆软凳（随 1.38× 梳妆台同步放大对齐人体工学坐高，世界坐标 (-3.65, 0, -2.99)）
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(0, 0, 0.79);
  vanityGroup.add(ottomanGroup);

  const seatCushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.29, 0.13, 32)), mats.royalVelvet);
  seatCushion.position.y = 0.4;
  const seatTopDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.royalVelvet);
  seatTopDome.scale.set(1, 0.24, 1);
  seatTopDome.position.y = 0.455;
  const seatGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.01, 8, 32)), mats.champagneGold);
  seatGoldPiping.rotation.x = Math.PI * 0.5;
  seatGoldPiping.position.y = 0.46;
  const seatApron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.26, 0.055, 32)), mats.snowPorcelain);
  seatApron.position.y = 0.31;
  ottomanGroup.add(seatCushion, seatTopDome, seatGoldPiping, seatApron);

  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(turnedLegGeo, mats.champagneGold);
    leg.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    leg.scale.set(0.75, 0.41, 0.75);
    ottomanGroup.add(leg);
  }
  ottomanGroup.add(H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.42, y: 0.025 / VANITY_SCALE }));

  // ===========================================================================
  // 3. R5 & R6 左前景悠闲阅读角：雪瓷雕花低矮阅读圆几(高 0.50m) + 路易十六丝绒贵妃脚凳与饱满褶皱方抱枕 + 修长六角雪瓷花几
  //    彻底删掉硬白纸片 drapedThrow、Z-fighting 飞碟抱枕、24cm 蚂蚁矮几与地毯纸屑杂物！
  // ===========================================================================
  const cozyNookGroup = new THREE.Group();
  cozyNookGroup.name = 'ownroom_cozy_memo_nook';
  cozyNookGroup.position.set(-3.05, 0, 2.70);
  group.add(cozyNookGroup);

  // 饱满褶皱丝绒方抱枕网格（四边真正收薄成柔顺车缝刃 + 中央圆润鼓胀 + 四角自然软耳尖，告别硬块/公文包！）
  function makeTailoredSquarePillowGeo(w = 0.48, d = 0.46, h = 0.17) {
    const geo = new THREE.BoxGeometry(1, 1, 1, 20, 8, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i) * 2.0; // -1..1
      const uy = pos.getY(i) * 2.0;
      const uz = pos.getZ(i) * 2.0;
      const ax = Math.abs(ux);
      const az = Math.abs(uz);
      const edgeMax = Math.max(ax, az);
      const cornerFactor = Math.pow(ax * az, 1.8);
      // 四边中段微收、四角自然舒展成柔软抱枕软耳尖
      const edgeInward = 0.032 * Math.pow(edgeMax, 2.0) * (1.0 - Math.pow(ax * az, 0.7));
      const sx = ux * (1.0 + 0.068 * cornerFactor - edgeInward);
      const sz = uz * (1.0 + 0.068 * cornerFactor - edgeInward);
      // 腹面饱满鼓起、四边收捏至 0.075 柔顺车缝刃，叠加衰减至缝线的自然放射织褶与中央轻扣微凹
      const r2 = Math.min(1.0, (ux * ux + uz * uz) * 0.5);
      const dome = Math.pow(Math.max(0.0, 1.0 - Math.pow(edgeMax, 2.0)), 0.58);
      const pinchEdge = 0.075 + 0.925 * dome;
      const dimple = 1.0 - 0.16 * Math.exp(-r2 * 7.0);
      const crease = Math.sin(Math.atan2(uz, ux) * 4.0 + r2 * 4.2) * 0.024 * Math.sqrt(r2) * dome;
      const sy = uy * pinchEdge * dimple + crease * uy;
      pos.setXYZ(i, sx * w * 0.5, sy * h * 0.5, sz * d * 0.5);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 严格贴合收薄车缝刃的方形金边滚条（复用抱枕边界公式，四角同步舒展软耳尖，零脱节/零 Z-fighting！）
  function makeSquarePillowPipingGeo(w = 0.48, d = 0.46, expand = 0.005) {
    const hw = w * 0.5 + expand;
    const hd = d * 0.5 + expand;
    const pts = [];
    const perEdge = 16;
    for (let e = 0; e < 4; e++) {
      for (let k = 0; k < perEdge; k++) {
        const t = -1.0 + (2.0 * k) / perEdge;
        let ux = 0;
        let uz = 0;
        if (e === 0) { ux = t; uz = -1.0; }
        else if (e === 1) { ux = 1.0; uz = t; }
        else if (e === 2) { ux = -t; uz = 1.0; }
        else { ux = -1.0; uz = -t; }
        const ax = Math.abs(ux);
        const az = Math.abs(uz);
        const cornerFactor = Math.pow(ax * az, 1.8);
        const edgeInward = 0.032 * (1.0 - Math.pow(ax * az, 0.7));
        const sx = ux * (1.0 + 0.068 * cornerFactor - edgeInward);
        const sz = uz * (1.0 + 0.068 * cornerFactor - edgeInward);
        pts.push(new THREE.Vector3(sx * hw, 0, sz * hd));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return tracker.geo(new THREE.TubeGeometry(curve, 64, 0.0075, 8, true));
  }

  // 3a. 左侧：路易十六雕花雪瓷丝绒贵妃脚凳（裙边/金环/软垫三层严格错开零啃食）+ 沉稳落坐方抱枕
  const footstoolGroup = new THREE.Group();
  footstoolGroup.position.set(-0.52, 0, 0.06);
  footstoolGroup.rotation.y = 0.16;
  cozyNookGroup.add(footstoolGroup);

  const fsW = 0.64;
  const fsD = 0.48;
  const fsH = 0.34;
  const fsCushionTopY = 0.365;
  const fsShape = makeOvalPlanShape(fsW * 0.5, fsD);
  // buildExtrudedSlabGeo 局部 Y 范围为 [-(thickness + bevel), +bevel]，外径为 base + bevel：
  // 1) fsApron 严格落于 y ∈ [0.180, 0.255]，外半宽 0.328 / 外半深 0.248
  const fsApron = new THREE.Mesh(buildExtrudedSlabGeo(fsShape, 0.059, 0.008), mats.snowPorcelain);
  fsApron.position.y = 0.247;
  // 2) fsGoldBand 窄环贴合接缝 y ∈ [0.252, 0.268]，外半宽 0.340 / 外半深 0.260（比 fsApron 大 +0.012m！）
  const fsGoldBand = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(fsW * 0.5 + 0.017, fsD + 0.034), 0.010, 0.003),
    mats.champagneGold
  );
  fsGoldBand.position.y = 0.265;
  // 3) fsCushion 坐垫从 y = 0.262 起饱满鼓起至 y = 0.365（严格高于 fsApron 顶 0.255 绝不向下穿入！）
  const fsCushion = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(fsW * 0.5 - 0.020, fsD - 0.040), 0.051, 0.026),
    mats.royalVelvet
  );
  fsCushion.position.y = fsCushionTopY - 0.026;
  fsCushion.castShadow = true;
  fsCushion.receiveShadow = true;
  footstoolGroup.add(fsApron, fsGoldBand, fsCushion);

  // 脚凳四根雪瓷鎏金车花短脚
  const fsLegScale = (fsH - 0.10) / 0.76;
  [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.86, fsLegScale, 0.86);
    const col = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    col.position.set(lx, 0.055 * fsLegScale, lz);
    col.scale.setScalar(0.86);
    footstoolGroup.add(leg, col);
  });

  // 饱满褶皱丝绒方抱枕沉稳落坐于坐垫顶面 y = 0.365（微压陷进软垫 ~1cm，彻底零悬空！）
  const nookPillowGroup = new THREE.Group();
  nookPillowGroup.position.set(-0.02, fsCushionTopY + 0.069, -0.01);
  nookPillowGroup.rotation.set(0.04, 0.22, -0.02);
  const nookPillowMesh = new THREE.Mesh(makeTailoredSquarePillowGeo(0.44, 0.42, 0.165), mats.cornflowerVelvet);
  nookPillowMesh.castShadow = true;
  const nookPillowPipe = new THREE.Mesh(makeSquarePillowPipingGeo(0.44, 0.42, 0.005), mats.champagneGold);
  const nookPillowBtn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.019, 10, 8)), mats.champagneGold);
  nookPillowBtn.scale.set(1, 0.62, 1);
  nookPillowBtn.position.y = 0.068;
  nookPillowGroup.add(nookPillowMesh, nookPillowPipe, nookPillowBtn);
  footstoolGroup.add(nookPillowGroup);
  footstoolGroup.add(H.createContactShadowDecal(tracker, { w: 0.84, d: 0.68, opacity: 0.42, y: 0.026 }));

  // 3b. 右侧：雪瓷雕花低矮阅读圆几（高 0.50m、半径 0.40m，与右前景茶几体量遥相呼应，手札优雅置于桌面！）
  const readingTableGroup = new THREE.Group();
  readingTableGroup.position.set(0.48, 0, 0.02);
  readingTableGroup.rotation.y = 0.10;
  cozyNookGroup.add(readingTableGroup);

  const rtR = 0.43;
  const rtH = 0.56;
  const rtTopSlab = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR, rtR * 0.98, 0.036, 36)),
    mats.snowPorcelain
  );
  rtTopSlab.position.y = rtH - 0.018;
  rtTopSlab.castShadow = true;
  rtTopSlab.receiveShadow = true;

  const rtGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rtR + 0.004, 0.011, 10, 36)), mats.champagneGold);
  rtGoldRim.rotation.x = Math.PI * 0.5;
  rtGoldRim.position.y = rtH - 0.012;

  const rtInlayGeo = tracker.geo(new THREE.CircleGeometry(rtR - 0.036, 36));
  rtInlayGeo.rotateX(-Math.PI * 0.5);
  const rtInlayPlate = new THREE.Mesh(rtInlayGeo, mats.snowGoldMarbleInlay);
  rtInlayPlate.position.y = rtH + 0.002;
  rtInlayPlate.receiveShadow = true;

  const rtApron = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR - 0.048, rtR - 0.056, 0.068, 32)),
    mats.ivoryWood
  );
  rtApron.position.y = rtH - 0.068;

  // 下层雕花雪瓷圆搁板
  const rtShelf = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR * 0.68, rtR * 0.66, 0.024, 32)),
    mats.snowPorcelain
  );
  rtShelf.position.y = 0.155;
  const rtShelfRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rtR * 0.68, 0.008, 8, 32)), mats.champagneGold);
  rtShelfRim.rotation.x = Math.PI * 0.5;
  rtShelfRim.position.y = 0.165;
  readingTableGroup.add(rtTopSlab, rtGoldRim, rtInlayPlate, rtApron, rtShelf, rtShelfRim);

  // 四根雪瓷鎏金路易十六车花圆桌腿
  const rtLegScaleY = (rtH - 0.052) / 0.76;
  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const lx = Math.cos(a) * 0.27;
    const lz = Math.sin(a) * 0.27;
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.86, rtLegScaleY, 0.86);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.055 * rtLegScaleY, lz);
    cBot.scale.setScalar(0.86);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.62 * rtLegScaleY, lz);
    cTop.scale.setScalar(0.86);
    readingTableGroup.add(leg, cBot, cTop);
  }
  readingTableGroup.add(H.createContactShadowDecal(tracker, { w: 0.94, d: 0.94, opacity: 0.42, y: 0.026 }));

  const memoBookstack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.60,
    seed: 29,
    withShadow: true,
  });
  memoBookstack.position.set(-0.04, rtH + 0.004, 0.02);
  readingTableGroup.add(memoBookstack);

  // 翻看悠闲生活备忘录时的暖金书页光晕
  const memoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memoGlow = new THREE.Sprite(memoGlowMat);
  memoGlow.position.set(0.02, rtH + 0.28, 0.04);
  memoGlow.scale.set(1.15, 0.95, 1);
  readingTableGroup.add(memoGlow);

  // 3c. 修长雕花六角雪瓷花几（高 0.52m、纤细收腰）+ 青花缠枝雪莲 3D 冰白玫瑰花瓶（告别矮胖白瓷花墩！）
  const hexStandProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.212, 0.0),
    new THREE.Vector2(0.212, 0.032),
    new THREE.Vector2(0.186, 0.062),
    new THREE.Vector2(0.152, 0.095),
    new THREE.Vector2(0.132, 0.145),
    new THREE.Vector2(0.122, 0.285),
    new THREE.Vector2(0.136, 0.415),
    new THREE.Vector2(0.168, 0.468),
    new THREE.Vector2(0.194, 0.494),
    new THREE.Vector2(0.190, 0.520),
    new THREE.Vector2(0.004, 0.520),
  ];
  const hexStandGeo = tracker.geo(new THREE.LatheGeometry(hexStandProfile, 6));
  const hexTopRimGeo = tracker.geo(new THREE.TorusGeometry(0.186, 0.008, 8, 6));
  hexTopRimGeo.rotateX(Math.PI * 0.5);
  const hexBaseRimGeo = tracker.geo(new THREE.TorusGeometry(0.202, 0.008, 8, 6));
  hexBaseRimGeo.rotateX(Math.PI * 0.5);
  const hexRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.007, 0.34, 6));
  const hexPanelGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.26, 0.008));

  function addTallFloorUrn(x, z, { scale = 1.05, seed = 55, shadowY = 0.028 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const stand = new THREE.Mesh(hexStandGeo, mats.snowPorcelain);
    stand.castShadow = true;
    stand.receiveShadow = true;
    const topRim = new THREE.Mesh(hexTopRimGeo, mats.champagneGold);
    topRim.position.y = 0.506;
    const baseRim = new THREE.Mesh(hexBaseRimGeo, mats.champagneGold);
    baseRim.position.y = 0.036;
    ug.add(stand, topRim, baseRim);

    // 六面雕花金肋与皇家蓝冰晶镶板细纹
    for (let k = 0; k < 6; k++) {
      const ca = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(hexRibGeo, mats.champagneGold);
      rib.position.set(Math.cos(ca) * 0.130, 0.28, Math.sin(ca) * 0.130);
      ug.add(rib);

      const fa = ca + Math.PI / 6;
      const panel = new THREE.Mesh(hexPanelGeo, mats.iceSilk);
      panel.position.set(Math.cos(fa) * 0.114, 0.28, Math.sin(fa) * 0.114);
      panel.rotation.y = -fa + Math.PI * 0.5;
      ug.add(panel);
    }

    ug.add(H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.40, y: shadowY }));

    const vase = createIceRosePorcelainVase({ scale, seed, shadowY: null });
    vase.position.y = 0.520;
    ug.add(vase);
    group.add(ug);
    return ug;
  }

  addTallFloorUrn(-4.58, 2.86, { scale: 1.05, seed: 51, shadowY: 0.026 });
  if (replacedWestCornerVase) {
    addTallFloorUrn(-13.3, -4.15, { scale: 1.32, seed: 63, shadowY: 0.031 });
  }
  addTallFloorUrn(13.45, -4.15, { scale: 1.30, seed: 74, shadowY: 0.031 });

  // 同步对齐 ownroom.js 移位后的中央镜台旁小圆桌 (+1.38, 0.87, -3.42)：微雕珍珠香粉盒
  const daisAccent = new THREE.Group();
  daisAccent.position.set(1.38, 0.87, -3.42);
  const powderBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.048, 24)), mats.snowPorcelain);
  powderBox.position.set(0.06, 0.024, 0.18);
  const powderLid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.006, 8, 24)), mats.champagneGold);
  powderLid.rotation.x = Math.PI * 0.5;
  powderLid.position.set(0.06, 0.046, 0.18);
  daisAccent.add(powderBox, powderLid);
  group.add(daisAccent);

  // ===========================================================================
  // 4. R5 定制法式室内雪瓷鎏金细杆百褶丝绸落地台灯（总高 1.85m，彻底淘汰户外大铁艺路灯！零新增 PointLight！）
  // ===========================================================================
  const floorLampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.202, 0.028),
    new THREE.Vector2(0.172, 0.056),
    new THREE.Vector2(0.118, 0.095),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.082, 0.205),
    new THREE.Vector2(0.038, 0.245),
    new THREE.Vector2(0.022, 0.265),
  ], 24));
  const floorLampKnopGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.042, 0.035),
    new THREE.Vector2(0.048, 0.075),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.018, 0.140),
  ], 18));
  const floorLampPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 1.24, 14));
  const floorLampFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.028, 0.018),
    new THREE.Vector2(0.024, 0.052),
    new THREE.Vector2(0.012, 0.088),
    new THREE.Vector2(0.003, 0.105),
  ], 14));

  // 28 道立体百褶暖象牙丝绸伞罩网格（高 0.36m，顶径 0.165m，底径 0.295m）
  function makePleatedFloorShadeGeo() {
    const geo = new THREE.CylinderGeometry(0.165, 0.295, 0.36, 56, 4, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const r = Math.hypot(px, pz);
      if (r > 0.001) {
        const ang = Math.atan2(pz, px);
        const pleat = Math.sin(ang * 28.0) * 0.0085;
        const nr = r + pleat;
        pos.setXYZ(i, (px / r) * nr, py, (pz / r) * nr);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const pleatedFloorShadeGeo = makePleatedFloorShadeGeo();
  const floorLampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6e6,
    map: pleatedSilkShadeTex,
    emissive: new THREE.Color(0xffca7a),
    emissiveMap: pleatedSilkShadeTex,
    emissiveIntensity: 0.54,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const floorLampBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
  const floorLampTopRingGeo = tracker.geo(new THREE.TorusGeometry(0.168, 0.008, 8, 36));
  floorLampTopRingGeo.rotateX(Math.PI * 0.5);
  const floorLampBotRingGeo = tracker.geo(new THREE.TorusGeometry(0.298, 0.009, 8, 40));
  floorLampBotRingGeo.rotateX(Math.PI * 0.5);
  const floorLampBeadGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const floorLampBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.198, 0.0085, 8, 28));
  floorLampBaseRingGeo.rotateX(Math.PI * 0.5);

  const floorLampHalos = [];
  const floorLampSpecs = [
    { x: -9.95, z: 2.72, phase: 0.4 },
    { x: 9.95, z: 2.72, phase: 2.1 },
  ];

  for (let i = 0; i < floorLampSpecs.length; i++) {
    const ls = floorLampSpecs[i];
    const lamp = new THREE.Group();
    lamp.name = `ownroom_french_silk_floor_lamp_${i}`;
    lamp.position.set(ls.x, 0, ls.z);

    const base = new THREE.Mesh(floorLampBaseGeo, mats.snowPorcelain);
    base.castShadow = true;
    base.receiveShadow = true;
    const baseRing = new THREE.Mesh(floorLampBaseRingGeo, mats.champagneGold);
    baseRing.position.y = 0.028;
    const pole = new THREE.Mesh(floorLampPoleGeo, mats.champagneGold);
    pole.position.y = 0.88;
    pole.castShadow = true;
    const midKnop = new THREE.Mesh(floorLampKnopGeo, mats.snowPorcelain);
    midKnop.position.y = 0.88;
    const neckCollar = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    neckCollar.position.y = 1.44;
    neckCollar.scale.setScalar(0.75);

    const shade = new THREE.Mesh(pleatedFloorShadeGeo, floorLampShadeMat);
    shade.position.y = 1.56;
    const topRing = new THREE.Mesh(floorLampTopRingGeo, mats.champagneGold);
    topRing.position.y = 1.74;
    const botRing = new THREE.Mesh(floorLampBotRingGeo, mats.champagneGold);
    botRing.position.y = 1.38;
    const finial = new THREE.Mesh(floorLampFinialGeo, mats.champagneGold);
    finial.position.y = 1.745; // 总高 1.85m

    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 8)), floorLampBulbMat);
    bulb.position.y = 1.53;

    // 伞罩下沿 24 枚纤细香槟金珠微流苏（优雅轻盈，零塑料齿）
    for (let b = 0; b < 24; b++) {
      const ba = (b / 24) * Math.PI * 2;
      const bead = new THREE.Mesh(floorLampBeadGeo, mats.champagneGold);
      bead.scale.set(0.72, 2.2, 0.72);
      bead.position.set(Math.cos(ba) * 0.295, 1.355, Math.sin(ba) * 0.295);
      lamp.add(bead);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd796,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.55;
    halo.scale.set(1.22, 1.05, 1);
    floorLampHalos.push({ mat: haloMat, phase: ls.phase });

    lamp.add(base, baseRing, pole, midKnop, neckCollar, shade, topRing, botRing, finial, bulb, halo);
    lamp.add(H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.40, y: 0.012 }));
    group.add(lamp);
  }

  // ===========================================================================
  // 5. 室内墙壁巴洛克油画已统一由 ownroom.js 单源挂载高清油画；
  // 6. 地毯边缘保持皇家蓝织毯洁净刺绣花边（已彻底清除全部散落垃圾纸片与污点花瓣！）
  // ===========================================================================

  // 梳妆台与前景魔导茶几上方细腻微型漂浮光尘（体量缩小 70%，轻盈圆形微晕）
  const propDustMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: -3.65, y: 1.85, z: -3.45, w: 1.8, h: 2.0, d: 1.4, count: Math.round(22 * moteDensity), seed: 211 },
    { x: 2.35, y: 1.58, z: 2.18, w: 1.9, h: 1.8, d: 1.2, count: Math.round(24 * moteDensity), seed: 223 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xbae6fd, 0xe0f2fe, 0xfff3cc, 0x7dd3fc],
      size: 6,
      opacity: 0.28,
      speed: 0.20,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    propDustMotes.push(dm);
  });

  // ===========================================================================
  // 7. R8 新增 2 处原著轻小说希尔维亚口吻 [E] 微交互（精准避开全部 3 出口与 5 既有交互点）
  // ===========================================================================
  const state = {
    prismIdx: 0,
    prismPulse: 0,
    memoIdx: 0,
    memoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arcane_prism_orrery',
      label: '轻触冰晶魔导棱镜',
      prompt: '按 [E] 轻触冰晶魔导棱镜',
      x: 2.35,
      z: 1.72,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = PRISM_NOTES[state.prismIdx % PRISM_NOTES.length];
        state.prismIdx++;
        state.prismPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 2.89, y: 1.25, z: 2.7 });
        api.notify(msg, 4600);
      },
    },
    {
      id: 'leisure_memo_book',
      label: '翻看桌畔的悠闲生活备忘录',
      prompt: '按 [E] 翻看桌畔的悠闲生活备忘录',
      x: -3.15,
      z: 1.72,
      radius: 1.45,
      markerColor: 0xe8c776,
      onInteract(api) {
        const msg = MEMO_NOTES[state.memoIdx % MEMO_NOTES.length];
        state.memoIdx++;
        state.memoPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.6, x: -2.61, y: 0.72, z: 2.72 });
        api.notify(msg, 4600);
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
    // 地毯区地环抬高至世界 y = 0.028 避开茶几腿，永久隐藏悬浮灰白八面体，远离时完全透明
    const markerZ = d.z - 0.10;
    mk.group.position.set(d.x, 0, markerZ);
    let ringMesh = null;
    let ringMat = null;
    let gemMesh = null;
    mk.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
        gemMesh = ch;
      } else if (ch.material && ch.material.isShaderMaterial && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.position.y = 0.028;
        ch.material.uniforms.uOpacity.value = 0.0;
        ch.visible = false;
        ringMesh = ch;
        ringMat = ch.material;
      }
    });
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: markerZ, ringMesh, ringMat, gemMesh });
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

  // ===========================================================================
  // 8. R7 零每帧 GC 动态呼吸更新
  // ===========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.4);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.16;

    // 8a. 悬浮冰晶魔导棱镜微浮缓转、星环反向公转与交互脉动
    if (state.prismPulse > 0.001) {
      state.prismPulse = Math.max(0, state.prismPulse - safeDt * 0.62);
    }
    const pp = state.prismPulse;
    const pWave = Math.sin(pp * Math.PI);
    prismBaseGearGroup.rotation.y = -elapsed * (0.55 + pp * 2.4);
    prismFloatPivot.position.y = 0.32 + Math.sin(elapsed * 1.9) * 0.028 + pWave * 0.065;
    prismCore.rotation.y = elapsed * (0.95 + pp * 4.2);
    prismCore.rotation.z = Math.sin(elapsed * 1.1) * 0.12;
    gimbalOuter.rotation.y = elapsed * (0.68 + pp * 2.8);
    gimbalOuter.rotation.x = 0.55 + Math.sin(elapsed * 0.85) * 0.12;
    gimbalInner.rotation.y = -elapsed * (1.05 + pp * 3.6);
    gimbalInner.rotation.z = elapsed * 0.45;
    prismCrystalMat.emissiveIntensity = 0.58 + (e.nightFactor || 0) * 0.42 + Math.sin(elapsed * 2.6) * 0.12 + pWave * 1.45;
    prismHaloMat.opacity = Math.min(0.92, 0.36 + (e.nightFactor || 0) * 0.2 + pWave * 0.48);
    const haloSc = 0.72 + Math.sin(elapsed * 2.4) * 0.06 + pWave * 0.45;
    prismHalo.scale.set(haloSc, haloSc, 1);

    if (pp > 0.005) {
      prismPulseRingMat.opacity = pWave * 0.65;
      const rSc = 0.85 + (1.0 - pp) * 1.35;
      prismPulseRing.scale.set(rSc, rSc, 1);
      prismPulseRing.rotation.z = elapsed * 1.8;
    } else if (prismPulseRingMat.opacity > 0) {
      prismPulseRingMat.opacity = 0;
    }

    // 8b. 翻看悠闲生活备忘录的暖金书页辉光脉动
    if (state.memoPulse > 0.001) {
      state.memoPulse = Math.max(0, state.memoPulse - safeDt * 0.72);
      const mp = Math.sin(state.memoPulse * Math.PI);
      memoGlowMat.opacity = mp * 0.46;
      const sc = 1.05 + (1.0 - state.memoPulse) * 0.42;
      memoGlow.scale.set(sc, sc * 0.85, 1);
    } else if (memoGlowMat.opacity > 0) {
      memoGlowMat.opacity = 0;
    }

    // 8c. 升级后的吊灯柔润水滴烛芯与暖金辉晕呼吸
    const candleLv = 0.78 + (e.duskFactor || 0) * 0.38 + (e.nightFactor || 0) * 0.55;
    for (let i = 0; i < upgradedCandleFlames.length; i++) {
      const cf = upgradedCandleFlames[i];
      const flk = 0.9 + 0.1 * Math.sin(elapsed * 8.4 + cf.phase);
      cf.flMesh.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.8 + cf.phase), flk * candleLv, 0.95 + 0.06 * Math.sin(elapsed * 6.2 + cf.phase));
      cf.hMat.opacity = Math.min(0.84, 0.36 * candleLv * flk);
    }

    // 8d. 茶具蒸汽、书签微动、法式落地丝绸台灯柔光呼吸、局部光尘与近身渐显地环
    teaService.update(elapsed);
    teaBookstack.update(elapsed);
    memoBookstack.update(elapsed);

    const lampWarmLv = 0.44 + (e.duskFactor || 0) * 0.14 + (e.nightFactor || 0) * 0.22;
    floorLampShadeMat.emissiveIntensity = lampWarmLv;
    for (let i = 0; i < floorLampHalos.length; i++) {
      const fh = floorLampHalos[i];
      const flk = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + fh.phase);
      fh.mat.opacity = Math.min(0.56, (0.24 + (e.duskFactor || 0) * 0.12 + (e.nightFactor || 0) * 0.18) * flk);
    }
    for (let i = 0; i < propDustMotes.length; i++) {
      propDustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const hasPlayerPos = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.9);
      if (im.gemMesh) im.gemMesh.visible = false;
      if (im.ringMesh && im.ringMat) {
        let fade = 0.0;
        if (hasPlayerPos) {
          const dist = Math.hypot(e.playerX - im.x, e.playerZ - im.z);
          if (dist < 2.25) {
            const t = THREE.MathUtils.clamp((2.25 - dist) / 1.0, 0.0, 1.0);
            fade = t * t * (3.0 - 2.0 * t);
          }
        }
        im.ringMat.uniforms.uOpacity.value = 0.30 * fade;
        im.ringMesh.visible = fade > 0.005;
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
    upgradedCandleFlames.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
