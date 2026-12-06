/**
 * js/world3d/layers/library/props.js
 * 阿斯拉 · 星穹藏书图书馆（library）英雄级细致物品景、生活烟火气与原著微交互层
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8 + 实机纠偏）：
 * 1. R5 英雄级定制 Lathe/Extrude 细致物品景：
 *    - 琥珀琉璃黄铜阅读台灯组（车削灯座与波纹琥珀琉璃罩、鹅颈铜臂、呼吸暖焰晕光）；
 *    - 悬停星轨地球仪（车削高脚座、Extrude 经线弧托、手绘星穹海图球、三重差速黄金星轨环与冰晶星卫星）；
 *    - 2 辆轮式黄铜橡木借阅推书车（4 只多辐条车轮、弯曲铜推杆、双层书槽、古籍书山与琥珀小提灯）；
 *    - 星穹研读书案（3.55, -2.28）与靠墙据点杂书书山角（-14.35, -2.35），配高低错落古籍书山、安静自习红茶组、
 *      4 幅馆藏星图/历代院长描金油画（H.createOrnateFramePainting）与 4 盏 1.60m 凹槽黄铜百褶丝绸室内落地阅读灯（新增 PointLight <= 2，软渲染为 0）。
 * 2. R6 + 实机纠偏：
 *    - 4 尊常春藤青瓷盆景（H.createLayeredFoliageCluster, ivy/frostBloom 冬日雪瓷色调，零亮粉）；
 *    - 4 处长桌旁与书阶散落羊皮书笺手稿（H.createGroundScatterCluster, papers/letters）；
 *    - 16 张轻盈漂浮旋转的魔导羊皮纸页；
 *    - 可逆隐藏 4 盏吊灯上 40 处硬圆锥烛火替换为柔和滴泪暖焰与双层光晕，可逆隐藏据点花瓶粗糙二十面体蓝球替换为冰蓝风铃花簇。
 * 3. R7 + R8：
 *    - 2 组近景暖金微尘（H.createSunbeamDustMotes）与全员平滑呼吸律动，零每帧 GC；
 *    - 2 处原著轻小说质感 [E] 微交互（避开既有出口与交互点间距 >= 2.86m，均在 walkBounds 内）。
 */

const DUO_MOUNTAIN_NOTES = [
  '在靠墙角落翻开压在最上面的《极北风物志》：书页里夹着干枯的蓝风铃花瓣，旁边是我用浅蓝墨水记的几行冰系凝结手感——比起死背大段咒文，像这样一边晒暖灯一边慢悠悠琢磨，反而顺手得多。',
  '顺手抽出一本封面磨白的《王都点心考》：本来是替诺艾儿找水系共振参考书的，结果不知怎么又混进了三本游记和两本食谱……算了，今天课也结束了，配着温热的红茶再偷看半章吧。',
  '古籍书山底层压着一本薄薄的自习笔记，边角画了只打盹的小雪狐：上次不小心把茶杯冻出了一圈薄冰，顺手试了试降温控流，意外发现用来冰镇夏日果茶刚刚好。',
];

const STELLAR_MANUSCRIPT_NOTES = [
  '琥珀台灯暖烘烘地照着半空慢悠悠打转的羊皮纸：上面是某位前辈抄录的星轨与魔力潮汐对照表，字迹清秀得很，页尾还小小抱怨了一句“午后阳光太暖，抄到第三行就犯困了”——真让人有共鸣啊。',
  '指尖轻轻接住一张滑过星轨地球仪的漂浮手稿：淡蓝墨迹勾勒着水冰双系在静室里的魔力回流轨迹。趁现在没人打扰，把这份思路悄悄记下来，下次实操课就能早早收工回去睡午觉了。',
  '琥珀琉璃灯罩下的星轨铜环滴答转过半圈，几页手稿仿佛察觉到熟悉的冰系魔力，温顺地绕着指尖飘了一圈又落回书案——阿斯拉的旧书堆里，总是藏着这种安静又温柔的小惊喜。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_props';

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  const restorers = [];
  const updaters = [];
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const darkWoodTex = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function' && worldTex.woodPlanks('dark').map);
  const walnutBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.walnut);

  // =========================================================================
  // 程序化高清纹理（严格兼容无 DOM 运行环境，安全降级返回 null）
  // =========================================================================
  function makeCelestialGlobeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#0c1c46');
    bg.addColorStop(0.5, '#17377a');
    bg.addColorStop(1.0, '#0a1638');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 淡蓝星云海流与复古经纬金线
    g.strokeStyle = 'rgba(236, 198, 108, 0.56)';
    g.lineWidth = 1.6;
    for (let i = 1; i < 6; i++) {
      const y = (i / 6) * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = (i / 12) * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    // 倾斜黄道金带
    g.strokeStyle = 'rgba(253, 224, 138, 0.88)';
    g.lineWidth = 3.2;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = h * 0.5 + Math.sin((x / w) * Math.PI * 2) * (h * 0.28);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // 星座连线与繁星
    let s = 4219;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 120; i++) {
      const sx = rnd() * w;
      const sy = 14 + rnd() * (h - 28);
      const r = 0.8 + rnd() * 2.2;
      g.fillStyle = i % 3 === 0 ? '#fef3c7' : '#bae6fd';
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeManuscriptSheetTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 384;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    // 温润做旧羊皮纸底色与纤维肌理（杜绝素白矩形观感）
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#dec493');
    bg.addColorStop(0.52, '#cfa972');
    bg.addColorStop(1.0, '#b88e56');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 纸缘轻微岁月泛暗晕染
    const edgeVig = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.26, w * 0.5, h * 0.5, h * 0.62);
    edgeVig.addColorStop(0.0, 'rgba(255, 240, 206, 0.16)');
    edgeVig.addColorStop(0.72, 'rgba(130, 88, 38, 0.08)');
    edgeVig.addColorStop(1.0, 'rgba(84, 52, 22, 0.34)');
    g.fillStyle = edgeVig;
    g.fillRect(0, 0, w, h);

    // 羊皮纸微纤维斑点
    let seed = 88421;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 650; i++) {
      const fx = rnd() * w;
      const fy = rnd() * h;
      g.fillStyle = rnd() > 0.5 ? 'rgba(92, 58, 26, 0.11)' : 'rgba(252, 236, 198, 0.14)';
      g.fillRect(fx, fy, 2 + rnd() * 5, 1.5 + rnd() * 2.5);
    }

    // 双道复古暗棕鎏金手抄边框
    g.strokeStyle = 'rgba(104, 66, 26, 0.78)';
    g.lineWidth = 5;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = 'rgba(166, 118, 46, 0.58)';
    g.lineWidth = 2;
    g.strokeRect(27, 27, w - 54, h - 54);

    // 顶栏皇家蓝八芒星徽饰框 + 清晰星轨阵图插画（零字母）
    g.fillStyle = '#1b3f8a';
    g.fillRect(42, 46, 62, 62);
    g.strokeStyle = '#d4a64a';
    g.lineWidth = 3;
    g.strokeRect(42, 46, 62, 62);
    g.fillStyle = '#f8e6b8';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 === 0 ? 22 : 8.5;
      const aa = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) g.moveTo(73 + Math.cos(aa) * rr, 77 + Math.sin(aa) * rr);
      else g.lineTo(73 + Math.cos(aa) * rr, 77 + Math.sin(aa) * rr);
    }
    g.closePath();
    g.fill();

    // 右上星轨魔导阵图（清晰深蓝与暗棕墨线）
    const dcx = 264;
    const dcy = 112;
    g.strokeStyle = 'rgba(26, 62, 138, 0.86)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(dcx, dcy, 54, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(dcx, dcy, 36, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.moveTo(dcx, dcy);
      g.lineTo(dcx + Math.cos(a) * 52, dcy + Math.sin(a) * 52);
    }
    g.stroke();

    // 首字星徽旁与正文区：提瓦特/枫丹风异世界魔导花体抄本（零汉字/拉丁字）
    if (H && typeof H.drawFantasyScript === 'function') {
      for (let r = 0; r < 3; r++) {
        H.drawFantasyScript(g, 116, 56 + r * 22, 82, {
          size: r === 0 ? 15 : 12,
          color: r === 0 ? '#1b3f8a' : 'rgba(54, 32, 16, 0.88)',
          accentColor: '#c89e4b',
          align: 'left',
          seed: 5501 + r * 13,
          density: 0.86,
        });
      }
      if (typeof H.drawFantasyGlyphBlock === 'function') {
        H.drawFantasyGlyphBlock(g, 42, 182, w - 84, h - 224, {
          size: 13.5,
          lineHeight: 24,
          lines: 10,
          color: 'rgba(52, 31, 15, 0.88)',
          titleColor: 'rgba(24, 62, 146, 0.90)',
          accentColor: '#c89e4b',
          seed: 5520,
          withHeader: true,
          withDivider: true,
          withInitialCrest: false,
          withWaxSeal: true,
          sealColor: '#1b3f8a',
        });
      }
    } else {
      g.strokeStyle = 'rgba(52, 31, 15, 0.86)';
      g.lineWidth = 4.2;
      for (let row = 0; row < 10; row++) {
        const y = 194 + row * 24;
        g.beginPath();
        g.moveTo(44, y);
        g.lineTo(w - 54 - (row % 3) * 24, y);
        g.stroke();
      }
    }

    // 右下角朱红火漆印章
    g.fillStyle = '#8b1e28';
    g.beginPath();
    g.arc(w - 78, h - 66, 22, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(242, 206, 134, 0.72)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(w - 78, h - 66, 15, 0, Math.PI * 2);
    g.stroke();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePleatedSilkShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#c99044');
    bg.addColorStop(0.45, '#e8c484');
    bg.addColorStop(0.85, '#dfaf64');
    bg.addColorStop(1.0, '#b57b34');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 细腻垂直百褶丝绸明暗褶痕
    const pleats = 32;
    const pw = w / pleats;
    for (let i = 0; i < pleats; i++) {
      const x = i * pw;
      const pg = g.createLinearGradient(x, 0, x + pw, 0);
      pg.addColorStop(0.0, 'rgba(112, 66, 20, 0.28)');
      pg.addColorStop(0.38, 'rgba(255, 235, 192, 0.24)');
      pg.addColorStop(0.72, 'rgba(180, 118, 46, 0.14)');
      pg.addColorStop(1.0, 'rgba(112, 66, 20, 0.28)');
      g.fillStyle = pg;
      g.fillRect(x, 0, pw + 0.5, h);
    }

    // 上下缘精致暗金滚边丝带
    g.fillStyle = '#926224';
    g.fillRect(0, 0, w, 7);
    g.fillRect(0, h - 8, w, 8);
    g.fillStyle = '#e5be6a';
    g.fillRect(0, 7, w, 3);
    g.fillRect(0, h - 11, w, 3);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeCeladonPotTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, sz);
    bg.addColorStop(0, '#eef5fb');
    bg.addColorStop(0.55, '#d8e6f3');
    bg.addColorStop(1, '#c4d7ea');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    g.fillStyle = '#1b4aa8';
    g.fillRect(0, 18, sz, 9);
    g.fillRect(0, 220, sz, 8);
    g.fillStyle = '#e4c16a';
    g.fillRect(0, 29, sz, 3);
    g.fillRect(0, 215, sz, 3);

    g.strokeStyle = 'rgba(27, 74, 168, 0.55)';
    g.lineWidth = 2;
    for (let x = 16; x < sz; x += 32) {
      g.beginPath();
      g.moveTo(x, 84);
      g.lineTo(x + 12, 124);
      g.lineTo(x, 164);
      g.lineTo(x - 12, 124);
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

  const globeTex = makeCelestialGlobeTex();
  const sheetTex = makeManuscriptSheetTex();
  const celadonTex = makeCeladonPotTex();
  const pleatedSilkTex = makePleatedSilkShadeTex();

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 托管）
  // =========================================================================
  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301d,
      map: darkWoodTex,
      bumpMap: walnutBump,
      bumpScale: 0.02,
      roughness: 0.54,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382012,
      roughness: 0.52,
      metalness: 0.08,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2bc62,
      roughness: 0.24,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8a458,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.18,
      roughness: 0.27,
      metalness: 0.86,
      envMapIntensity: 1.38,
    })),
    bluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x28426b,
      emissive: new THREE.Color(0x132644),
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.48,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7d5c2d,
      roughness: 0.36,
      metalness: 0.84,
    })),
    rubberWheel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222630,
      roughness: 0.85,
      metalness: 0.12,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x162f6b,
      roughness: 0.86,
      metalness: 0.04,
    })),
    iceVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6db8,
      roughness: 0.84,
      metalness: 0.04,
    })),
    globeSphere: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: globeTex,
      emissive: new THREE.Color(0x2563eb),
      emissiveMap: globeTex,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })),
    starCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.68,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    })),
    celadonPot: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: celadonTex,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    soil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x342419,
      roughness: 0.95,
    })),
    sheet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d4b2,
      map: sheetTex,
      emissive: new THREE.Color(0xc29e62),
      emissiveIntensity: 0.14,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 英雄组件①：定制 LatheGeometry 琥珀琉璃黄铜阅读台灯组
  // =========================================================================
  const lampBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.118, 0.022),
    new THREE.Vector2(0.088, 0.045),
    new THREE.Vector2(0.042, 0.068),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.044, 0.195),
    new THREE.Vector2(0.024, 0.24),
    new THREE.Vector2(0.022, 0.36),
    new THREE.Vector2(0.036, 0.39),
  ];
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry(lampBaseProfile, 18));

  const amberShadeProfile = [
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.122, 0.112),
    new THREE.Vector2(0.162, 0.048),
    new THREE.Vector2(0.178, 0.0),
  ];
  const amberShadeGeo = tracker.geo(new THREE.LatheGeometry(amberShadeProfile, 20));
  const lampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.37, 0),
    new THREE.Vector3(0, 0.52, -0.02),
    new THREE.Vector3(0, 0.56, 0.09),
    new THREE.Vector3(0, 0.49, 0.15),
  ]);
  const lampArmGeo = tracker.geo(new THREE.TubeGeometry(lampArmCurve, 14, 0.014, 8, false));

  const amberLamps = [];
  function createAmberBrassDeskLamp({ withLight = false, scale = 1.0, phase = 0 } = {}) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(lampBaseGeo, mats.brass);
    base.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, mats.brass);
    const crown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.046, 0.032, 12)), mats.brass);
    crown.position.set(0, 0.488, 0.15);

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc9721a,
      emissive: new THREE.Color(0xd9862a),
      emissiveIntensity: 0.40,
      roughness: 0.20,
      metalness: 0.05,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(amberShadeGeo, shadeMat);
    shade.position.set(0, 0.315, 0.15);

    // 灯罩底沿雕花黄铜细滚边与拉链坠珠
    const shadeTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.178, 0.008, 6, 22)), mats.brass);
    shadeTrim.rotation.x = Math.PI * 0.5;
    shadeTrim.position.set(0, 0.315, 0.15);
    const pullChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6)), mats.brass);
    pullChain.position.set(0.04, 0.29, 0.12);
    const pullBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), mats.brass);
    pullBead.position.set(0.04, 0.228, 0.12);

    const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6b56c,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.70,
      roughness: 0.36,
      metalness: 0.04,
    }));
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 10)), flameMat);
    flameCore.position.set(0, 0.395, 0.15);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.36, 0.15);
    halo.scale.set(0.70, 0.64, 1);

    const baseSh = H.createContactShadowDecal(tracker, { w: 0.3, d: 0.3, opacity: 0.36, y: 0.004 });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffd89a, 0.78, 6.8, 1.3);
      light.position.set(0, 0.36, 0.22);
      lg.add(light);
    }

    lg.add(base, arm, crown, shade, shadeTrim, pullChain, pullBead, flameCore, halo, baseSh);
    if (scale !== 1.0) lg.scale.setScalar(scale);

    const rec = { group: lg, shadeMat, haloMat, light, phase, boost: 0 };
    amberLamps.push(rec);
    return rec;
  }

  // =========================================================================
  // 英雄组件②：定制 Lathe + Extrude 悬停星轨地球仪
  // =========================================================================
  const globeBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.145, 0.028),
    new THREE.Vector2(0.092, 0.056),
    new THREE.Vector2(0.044, 0.095),
    new THREE.Vector2(0.056, 0.145),
    new THREE.Vector2(0.036, 0.195),
    new THREE.Vector2(0.072, 0.228),
    new THREE.Vector2(0.002, 0.238),
  ];
  const globeBaseGeo = tracker.geo(new THREE.LatheGeometry(globeBaseProfile, 18));

  // 半月形 ExtrudeGeometry 黄铜经线托架
  const cradleShape = new THREE.Shape();
  cradleShape.absarc(0, 0, 0.255, -Math.PI * 0.55, Math.PI * 0.55, false);
  cradleShape.absarc(0, 0, 0.228, Math.PI * 0.55, -Math.PI * 0.55, true);
  cradleShape.closePath();
  const cradleGeo = tracker.geo(new THREE.ExtrudeGeometry(cradleShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 24,
  }));
  cradleGeo.translate(0, 0, -0.011);

  function makeNotchedRingGeo({ outerR = 0.245, innerR = 0.218, depth = 0.015, notches = 24, notchLen = 0.011, bevel = 0.003 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / notches;
    const majorEvery = Math.max(1, Math.round(notches / 4));
    for (let i = 0; i < notches; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.28;
      const a2 = a0 + step * 0.36;
      const a3 = a0 + step * 0.64;
      const a4 = a0 + step * 0.72;
      const tipR = outerR + (i % majorEvery === 0 ? notchLen * 1.4 : notchLen);
      const pts = [
        [Math.cos(a0) * outerR, Math.sin(a0) * outerR],
        [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
        [Math.cos(a2) * tipR, Math.sin(a2) * tipR],
        [Math.cos(a3) * tipR, Math.sin(a3) * tipR],
        [Math.cos(a4) * outerR, Math.sin(a4) * outerR],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, Math.max(0.02, innerR), 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 26,
    });
    geo.translate(0, 0, -depth * 0.5);
    return tracker.geo(geo);
  }

  function makeBeveledGearGeo({ pitchR = 0.145, teeth = 18, toothDepth = 0.017, thickness = 0.015, boreR = 0.024, cutouts = 5, bevel = 0.003 } = {}) {
    const sh = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    const rRoot = Math.max(boreR + 0.014, pitchR - toothDepth * 0.55);
    const rTip = pitchR + toothDepth * 0.45;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.34;
      const a3 = a0 + step * 0.66;
      const a4 = a0 + step * 0.78;
      const pts = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
        [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
        [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
        [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
      ];
      for (let k = 0; k < pts.length; k++) {
        if (i === 0 && k === 0) sh.moveTo(pts[k][0], pts[k][1]);
        else sh.lineTo(pts[k][0], pts[k][1]);
      }
    }
    sh.closePath();
    if (boreR > 0.005) {
      const bore = new THREE.Path();
      bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
      sh.holes.push(bore);
    }
    if (cutouts >= 3) {
      const midR = (boreR + rRoot) * 0.52;
      const maxHoleR = Math.min((rRoot - boreR) * 0.26, midR * Math.sin(Math.PI / cutouts) * 0.62);
      if (maxHoleR >= 0.010) {
        for (let c = 0; c < cutouts; c++) {
          const ca = (c / cutouts) * Math.PI * 2;
          const ch = new THREE.Path();
          ch.absarc(Math.cos(ca) * midR, Math.sin(ca) * midR, maxHoleR, 0, Math.PI * 2, true);
          sh.holes.push(ch);
        }
      }
    }
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, -thickness * 0.5, 0);
    return tracker.geo(geo);
  }

  const orreryOuterNotchedGeo = makeNotchedRingGeo({ outerR: 0.258, innerR: 0.232, depth: 0.016, notches: 28, notchLen: 0.012, bevel: 0.0032 });
  const orreryMidNotchedGeo = makeNotchedRingGeo({ outerR: 0.222, innerR: 0.198, depth: 0.014, notches: 24, notchLen: 0.010, bevel: 0.0028 });
  const orreryInnerNotchedGeo = makeNotchedRingGeo({ outerR: 0.192, innerR: 0.174, depth: 0.011, notches: 20, notchLen: 0.0085, bevel: 0.0024 });
  const orreryMasterGearGeo = makeBeveledGearGeo({ pitchR: 0.145, teeth: 20, toothDepth: 0.016, thickness: 0.016, boreR: 0.026, cutouts: 5, bevel: 0.003 });
  const orreryPinionGearGeo = makeBeveledGearGeo({ pitchR: 0.064, teeth: 10, toothDepth: 0.014, thickness: 0.017, boreR: 0.014, cutouts: 0, bevel: 0.0026 });
  const orreryBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.011, 6));
  const orreryCageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.20,
    roughness: 0.29,
    metalness: 0.84,
    envMapIntensity: 1.42,
    wireframe: true,
  }));

  function createHoveringCelestialGlobe({ scale = 1.0 } = {}) {
    const gg = new THREE.Group();

    const ped = new THREE.Mesh(globeBaseGeo, mats.antiqueBrass);
    ped.castShadow = true;
    const cradle = new THREE.Mesh(cradleGeo, mats.bluedSteel);
    cradle.position.set(0, 0.48, 0);
    cradle.rotation.z = 0.24;

    // 底座精工倒角啮合齿轮组（拉丝古铜 #B8964E 镂空主齿盘 + 3 枚深蓝精钢 #232D3F 啮合小齿轮 + 蓝钢中轴 + 六角铜螺栓）
    const masterGear = new THREE.Mesh(orreryMasterGearGeo, mats.antiqueBrass);
    masterGear.position.y = 0.072;
    const gearCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.09, 14)), mats.bluedSteel);
    gearCollar.position.y = 0.095;
    const pinions = [];
    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * Math.PI * 2 + 0.4;
      const pin = new THREE.Mesh(orreryPinionGearGeo, p % 2 === 0 ? mats.bluedSteel : mats.antiqueBrass);
      pin.position.set(Math.cos(pa) * 0.165, 0.084, Math.sin(pa) * 0.165);
      const pinHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.032, 8)), mats.bluedSteel);
      pinHub.position.copy(pin.position);
      gg.add(pin, pinHub);
      pinions.push(pin);
    }
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(orreryBoltGeo, mats.antiqueBrass);
      bolt.position.set(Math.cos(ba) * 0.145, 0.032, Math.sin(ba) * 0.145);
      gg.add(bolt);
    }
    gg.add(masterGear, gearCollar);

    // 悬停球体与三重双色拉丝古铜 (#B8964E) × 深蓝淬火精钢 (#232D3F) 倒角刻度齿环 + 蓝钢晶笼
    const hoverPivot = new THREE.Group();
    hoverPivot.position.set(0, 0.48, 0);

    const sphere = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.155, 24, 18)), mats.globeSphere);
    const geoCage = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.168, 0)), orreryCageMat);
    const spindleRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 8)), mats.antiqueBrass);
    const rOuter = new THREE.Mesh(orreryOuterNotchedGeo, mats.antiqueBrass);
    const rMid = new THREE.Mesh(orreryMidNotchedGeo, mats.bluedSteel);
    const rInner = new THREE.Mesh(orreryInnerNotchedGeo, mats.antiqueBrass);
    rOuter.rotation.x = 0.65;
    rMid.rotation.set(1.2, 0.4, 0.2);
    rInner.rotation.set(0.3, 1.1, -0.5);

    const sat1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), mats.antiqueBrass);
    sat1.position.set(0.245, 0, 0);
    rOuter.add(sat1);
    const sat2 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.starCrystal);
    sat2.position.set(0, 0.212, 0);
    rMid.add(sat2);

    hoverPivot.add(sphere, geoCage, spindleRod, rOuter, rMid, rInner);

    // 悬停魔导蓝晶柔光晕
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 0.48, 0);
    aura.scale.set(0.86, 0.86, 1);

    const sh = H.createContactShadowDecal(tracker, { w: 0.38, d: 0.38, opacity: 0.38, y: 0.004 });
    gg.add(ped, cradle, hoverPivot, aura, sh);
    if (scale !== 1.0) gg.scale.setScalar(scale);

    return { group: gg, hoverPivot, sphere, rOuter, rMid, rInner, masterGear, pinions, auraMat };
  }

  // =========================================================================
  // 英雄组件③：定制倒角胡桃木书案（ExtrudeGeometry 弧角桌板 + Lathe 车削桌腿）
  // =========================================================================
  const deskLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.05),
    new THREE.Vector2(0.028, 0.1),
    new THREE.Vector2(0.034, 0.28),
    new THREE.Vector2(0.048, 0.34),
    new THREE.Vector2(0.034, 0.4),
    new THREE.Vector2(0.044, 0.66),
    new THREE.Vector2(0.05, 0.72),
  ];
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry(deskLegProfile, 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.007, 6, 12));
  legRingGeo.rotateX(Math.PI * 0.5);

  function buildRoundedRectShape(w, d, r) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const cr = Math.min(r, hw * 0.45, hd * 0.45);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + cr, -hd);
    sh.lineTo(hw - cr, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + cr);
    sh.lineTo(hw, hd - cr);
    sh.quadraticCurveTo(hw, hd, hw - cr, hd);
    sh.lineTo(-hw + cr, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - cr);
    sh.lineTo(-hw, -hd + cr);
    sh.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
    sh.closePath();
    return sh;
  }

  function createCarvedLibraryDesk({ width = 2.36, depth = 0.9, height = 0.78, velvetMat = mats.royalVelvet } = {}) {
    const dg = new THREE.Group();
    const bevel = 0.016;
    const topThick = 0.048;

    const topGeo = tracker.geo(new THREE.ExtrudeGeometry(buildRoundedRectShape(width, depth, 0.14), {
      depth: topThick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 14,
    }));
    topGeo.rotateX(Math.PI * 0.5);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    dg.add(topMesh);

    // 桌面内嵌皇家蓝/冰蓝丝绒书写垫与黄铜描边
    const pad = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.36, 0.012, depth - 0.24)),
      velvetMat
    );
    pad.position.y = height + 0.005;
    const padGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.3, 0.008, depth - 0.18)),
      mats.brass
    );
    padGold.position.y = height + 0.002;
    dg.add(padGold, pad);

    // 雕花裙边与两侧黄铜抽屉拉环
    const apron = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.22, 0.11, depth - 0.18)),
      mats.walnutTrim
    );
    apron.position.y = height - topThick - bevel - 0.055;
    dg.add(apron);

    for (const dx of [-width * 0.26, width * 0.26]) {
      const pull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), mats.brass);
      pull.position.set(dx, height - topThick - bevel - 0.06, depth * 0.5 - 0.08);
      dg.add(pull);
    }

    // 4 根饱满车削胡桃木桌腿 + 黄铜足套 + 底层联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const scaleY = legTopY / 0.72;
    const lx = width * 0.5 - 0.18;
    const lz = depth * 0.5 - 0.14;
    const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.060, 12));
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(deskLegGeo, mats.walnut);
      leg.position.set(x, 0, z);
      leg.scale.set(1.12, scaleY, 1.12);
      leg.castShadow = true;
      const sabot = new THREE.Mesh(sabotGeo, mats.brass);
      sabot.position.set(x, 0.030, z);
      const ring = new THREE.Mesh(legRingGeo, mats.brass);
      ring.position.set(x, 0.34 * scaleY, z);
      ring.scale.setScalar(1.12);
      const legAo = H.createContactShadowDecal(tracker, {
        w: 0.24,
        d: 0.24,
        opacity: 0.38,
        shape: 'oval',
        y: 0.010,
        color: 0x0b0f1c,
      });
      legAo.position.set(x, 0.010, z);
      dg.add(leg, sabot, ring, legAo);
    });

    const lowShelf = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width - 0.38, 0.028, depth - 0.32)),
      mats.walnutTrim
    );
    lowShelf.position.y = 0.21;
    dg.add(lowShelf);

    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.44,
      d: depth + 0.44,
      opacity: 0.46,
      shape: 'rect',
      y: 0.009,
    });
    dg.add(sh);

    return { group: dg, surfaceY: height + 0.012 };
  }

  // =========================================================================
  // 英雄组件④：轮式黄铜橡木借阅推书车（4 只多辐条车轮 + 弯曲推杆 + 双层黄铜护栏书槽）
  // =========================================================================
  const wheelRimGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.018, 8, 18));
  const wheelTireGeo = tracker.geo(new THREE.TorusGeometry(0.132, 0.01, 6, 18));
  const wheelHubGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 10));
  wheelHubGeo.rotateX(Math.PI * 0.5);
  const wheelSpokeGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 6));

  function createBookReturnTrolley({ scale = 1.0, seed = 11, withLantern = true } = {}) {
    const tg = new THREE.Group();

    // 4 只多辐条黄铜包边橡木车轮
    const wheelCoords = [
      [-0.44, -0.26],
      [0.44, -0.26],
      [-0.44, 0.26],
      [0.44, 0.26],
    ];
    for (let i = 0; i < wheelCoords.length; i++) {
      const [wx, wz] = wheelCoords[i];
      const wg = new THREE.Group();
      wg.position.set(wx, 0.14, wz);
      const rim = new THREE.Mesh(wheelRimGeo, mats.brass);
      const tire = new THREE.Mesh(wheelTireGeo, mats.rubberWheel);
      const hub = new THREE.Mesh(wheelHubGeo, mats.bronze);
      wg.add(rim, tire, hub);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(wheelSpokeGeo, mats.brass);
        sp.rotation.z = (s / 3) * Math.PI;
        wg.add(sp);
      }
      const fork = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.12, 0.048)), mats.bronze);
      fork.position.set(0, 0.09, 0);
      wg.add(fork);
      tg.add(wg);
    }

    // 推车双层胡桃木承板、黄铜侧护栏杆与细栏柱（托护典籍告别平板块感）
    const deckLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckLow.position.y = 0.26;
    const deckTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.045, 0.58)), mats.walnut);
    deckTop.position.y = 0.72;
    const midDivider = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.18, 0.032)), mats.walnutTrim);
    midDivider.position.set(0, 0.83, 0);
    tg.add(deckLow, deckTop, midDivider);

    // 双层前后黄铜细护栏（稳托上/下层古籍）
    const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 1.04, 8));
    railBarGeo.rotateZ(Math.PI * 0.5);
    const railPinGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.088, 6));
    [0.36, 0.82].forEach((ry) => {
      [-0.275, 0.275].forEach((rz) => {
        const bar = new THREE.Mesh(railBarGeo, mats.brass);
        bar.position.set(0, ry, rz);
        tg.add(bar);
        [-0.32, 0, 0.32].forEach((px) => {
          const pin = new THREE.Mesh(railPinGeo, mats.brass);
          pin.position.set(px, ry - 0.044, rz);
          tg.add(pin);
        });
      });
    });

    // 四角雕花立柱与前后防护端板
    [[-0.53, -0.26], [0.53, -0.26], [-0.53, 0.26], [0.53, 0.26]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.76, 8)), mats.walnutTrim);
      post.position.set(px, 0.62, pz);
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.03, 8, 8)), mats.brass);
      cap.position.set(px, 1.01, pz);
      tg.add(post, cap);
    });
    [-0.54, 0.54].forEach((ex) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.54, 0.52)), mats.walnut);
      panel.position.set(ex, 0.54, 0);
      tg.add(panel);
    });

    // 两侧弯曲黄铜推扶手
    for (const side of [-1, 1]) {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.54, 0.82, -0.24),
        new THREE.Vector3(side * 0.68, 0.96, -0.22),
        new THREE.Vector3(side * 0.68, 0.96, 0.22),
        new THREE.Vector3(side * 0.54, 0.82, 0.24),
      ]);
      const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 16, 0.015, 8, false)), mats.brass);
      tg.add(handle);
    }

    // 双层满载古籍书山（H.createDetailedBookstack）
    const topStackL = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: true,
      openLayout: 'beside',
      bookmark: true,
      leaning: 1,
      scale: 0.56,
      seed,
      withShadow: false,
    });
    topStackL.position.set(-0.24, 0.745, 0.04);
    const topStackR = H.createDetailedBookstack(tracker, {
      count: 4,
      openBook: false,
      bookmark: false,
      leaning: 1,
      scale: 0.54,
      seed: seed + 5,
      withShadow: false,
    });
    topStackR.position.set(0.28, 0.745, -0.05);
    const botStack = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: false,
      bookmark: false,
      leaning: 1,
      scale: 0.58,
      seed: seed + 11,
      withShadow: false,
    });
    botStack.position.set(-0.08, 0.285, 0.02);
    tg.add(topStackL, topStackR, botStack);
    updaters.push((dt, elapsed) => topStackL.update(elapsed));

    // 可选车角小巧琥珀琉璃提灯（不新增 PointLight，仅柔和微光）
    if (withLantern) {
      const miniLamp = createAmberBrassDeskLamp({ withLight: false, scale: 0.62, phase: seed * 0.35 });
      miniLamp.group.position.set(0.36, 0.745, 0.14);
      tg.add(miniLamp.group);
    }

    const sh = H.createContactShadowDecal(tracker, {
      w: 1.54,
      d: 0.96,
      opacity: 0.46,
      shape: 'rect',
      y: 0.009,
    });
    tg.add(sh);

    if (scale !== 1.0) tg.scale.setScalar(scale);
    return tg;
  }

  // =========================================================================
  // 1. 英雄场景组 A：「星穹研读书案」(3.55, 0, -2.28)
  //    黄金右前构图位，与左侧绿罩桌 (-3.6, -2.25) 呼应，内含 PointLight #1
  // =========================================================================
  const stellarDesk = createCarvedLibraryDesk({
    width: 2.46,
    depth: 0.96,
    height: 0.86,
    velvetMat: mats.royalVelvet,
  });
  stellarDesk.group.position.set(3.55, 0, -2.28);

  // 左：悬停星轨地球仪
  const heroGlobe = createHoveringCelestialGlobe({ scale: 1.04 });
  heroGlobe.group.position.set(-0.88, stellarDesk.surfaceY, -0.04);
  stellarDesk.group.add(heroGlobe.group);

  // 中：高低错落古籍书山（含翻开古籍、铜书签与斜倚典籍）
  const stellarBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.60,
    seed: 21,
    withShadow: true,
  });
  stellarBooks.position.set(-0.30, stellarDesk.surfaceY, 0.10);
  stellarDesk.group.add(stellarBooks);

  // 右：定制琥珀琉璃黄铜阅读台灯（PointLight #1，软渲染时自动关闭）
  const stellarLamp = createAmberBrassDeskLamp({
    withLight: !isSoftware,
    scale: 0.96,
    phase: 0.6,
  });
  stellarLamp.group.name = 'library_stellar_orange_desk_lamp';
  stellarLamp.group.userData = { isRightOrangeDeskLamp: true };
  stellarLamp.group.position.set(0.36, stellarDesk.surfaceY, -0.28);
  stellarLamp.group.rotation.y = -0.35;
  stellarDesk.group.add(stellarLamp.group);

  // 右前：安静自习雪瓷银边红茶组（含袅袅热气，按 1.65m 主角比例校正至 0.95，与台灯/书山彻底零叠压）
  const stellarTea = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  stellarTea.position.set(0.94, stellarDesk.surfaceY, 0.16);
  stellarDesk.group.add(stellarTea);

  // 书案互动星蓝柔光晕
  const stellarInteractHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const stellarInteractHalo = new THREE.Sprite(stellarInteractHaloMat);
  stellarInteractHalo.position.set(0, stellarDesk.surfaceY + 0.65, 0.06);
  stellarInteractHalo.scale.set(2.1, 1.7, 1);
  stellarDesk.group.add(stellarInteractHalo);

  group.add(stellarDesk.group);
  updaters.push((dt, elapsed) => {
    stellarBooks.update(elapsed);
    stellarTea.update(elapsed);
  });

  // =========================================================================
  // 2. 英雄场景组 B：「靠墙据点杂书书山角」(-14.35, 0, -2.35)
  //    紧邻希尔维亚与诺艾儿的双人据点桌，营造极有生活气的悠闲阅读角
  // =========================================================================
  const mountainDesk = createCarvedLibraryDesk({
    width: 1.92,
    depth: 0.90,
    height: 0.82,
    velvetMat: mats.iceVelvet,
  });
  mountainDesk.group.position.set(-14.35, 0, -2.35);

  const duoMainStack = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 2,
    scale: 0.52,
    seed: 37,
    withShadow: true,
  });
  duoMainStack.position.set(-0.62, mountainDesk.surfaceY, 0.10);
  mountainDesk.group.add(duoMainStack);

  const duoTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.96,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  duoTeaSet.position.set(0.52, mountainDesk.surfaceY, 0.08);
  mountainDesk.group.add(duoTeaSet);

  const duoCornerLamp = createAmberBrassDeskLamp({
    withLight: false,
    scale: 0.86,
    phase: 2.1,
  });
  duoCornerLamp.group.position.set(-0.04, mountainDesk.surfaceY, -0.24);
  duoCornerLamp.group.rotation.y = -0.45;
  mountainDesk.group.add(duoCornerLamp.group);

  // 桌角地面落地古籍书山（自带接触阴影，避让左侧落地阅读灯 (-16.05,-2.55) 与桌沿）
  const floorBookStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.70,
    seed: 53,
    withShadow: true,
  });
  floorBookStack.position.set(-1.26, 0, 0.36);
  mountainDesk.group.add(floorBookStack);

  // 杂书书山互动暖金柔光晕
  const mountainInteractHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf8a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mountainInteractHalo = new THREE.Sprite(mountainInteractHaloMat);
  mountainInteractHalo.position.set(0, mountainDesk.surfaceY + 0.55, 0.06);
  mountainInteractHalo.scale.set(1.9, 1.5, 1);
  mountainDesk.group.add(mountainInteractHalo);

  group.add(mountainDesk.group);
  updaters.push((dt, elapsed) => {
    duoMainStack.update(elapsed);
    duoTeaSet.update(elapsed);
  });

  // =========================================================================
  // 3. 2 辆轮式借阅推书车 + 既有 3 张阅读长桌精雕古籍书山/茶具/琥珀台灯增补
  // =========================================================================
  // 推书车 A：左前黄金特写位（props / hero 机位皆清晰，避开中央通道与出生点，按 1.65m 主角校准高度）
  const trolleyA = createBookReturnTrolley({ scale: 0.88, seed: 14, withLantern: true });
  trolleyA.position.set(-1.85, 0, 2.28);
  trolleyA.rotation.y = 0.28;
  group.add(trolleyA);

  // 推书车 B：右翼禁书展柜与借阅钟台之间
  const trolleyB = createBookReturnTrolley({ scale: 0.86, seed: 29, withLantern: true });
  trolleyB.position.set(10.85, 0, -2.25);
  trolleyB.rotation.y = -0.34;
  group.add(trolleyB);

  // 为既有 3 张阅读长桌增补错落书山、红茶组与琥珀台灯（同步抬升桌高 0.925/0.885 并严密避让既有绿罩台灯与翻开典籍）
  const tableWestBooks = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.54,
    seed: 61,
    withShadow: true,
  });
  tableWestBooks.position.set(-14.22, 0.925, -7.12);
  group.add(tableWestBooks);

  const tableWestTea = H.createTeaServiceSet(tracker, {
    scale: 0.98,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe3be67,
    accentBlue: 0x1658eb,
  });
  tableWestTea.position.set(-13.08, 0.925, -7.12);
  group.add(tableWestTea);

  const tableEastBooks = H.createDetailedBookstack(tracker, {
    count: 6,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.54,
    seed: 73,
    withShadow: true,
  });
  tableEastBooks.position.set(2.46, 0.925, -6.96);
  group.add(tableEastBooks);

  const tableEastAmber = createAmberBrassDeskLamp({ withLight: false, scale: 0.92, phase: 3.4 });
  tableEastAmber.group.position.set(5.96, 0.925, -6.22);
  group.add(tableEastAmber.group);

  const frontLeftBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.48,
    seed: 83,
    withShadow: true,
  });
  frontLeftBooks.position.set(-4.88, 0.885, -2.44);
  group.add(frontLeftBooks);

  updaters.push((dt, elapsed) => {
    tableWestBooks.update(elapsed);
    tableWestTea.update(elapsed);
    tableEastBooks.update(elapsed);
  });

  // =========================================================================
  // 4. 4 幅馆藏星图与历代院长巴洛克描金油画（H.createOrnateFramePainting）
  //    全部严格挂于 1 层安全空墙（y = 2.65，避开 sideZs=[-9.8,-6.8,-4.1] 书架、两侧门廊与 y=4.95 二层楼板）
  // =========================================================================
  const paintingSpecs = [
    { x: -23.16, y: 2.65, z: 3.52, rotY: Math.PI * 0.5, w: 0.84, h: 1.16, subject: 'starry', seed: 11 },
    { x: 23.16, y: 2.65, z: -0.42, rotY: -Math.PI * 0.5, w: 1.24, h: 1.14, subject: 'alpine', seed: 1 },
    { x: 23.16, y: 2.65, z: 3.45, rotY: -Math.PI * 0.5, w: 1.44, h: 1.20, subject: 'estate', seed: 29 },
    { x: 23.16, y: 2.65, z: -1.94, rotY: -Math.PI * 0.5, w: 1.24, h: 1.58, subject: 'portrait', seed: 33 },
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
      frameColor: 0xe0ba60,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 5. 4 盏 1.60m 室内凹槽黄铜百褶丝绸落地阅读灯（彻底替代 2.5m 室外黑铁街灯）
  //    仅第 1 盏在非软渲染下启用 PointLight（PointLight #2，总新增严格 <= 2！）
  // =========================================================================
  const parlorBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.182, 0.024),
    new THREE.Vector2(0.152, 0.046),
    new THREE.Vector2(0.118, 0.078),
    new THREE.Vector2(0.068, 0.115),
    new THREE.Vector2(0.042, 0.155),
    new THREE.Vector2(0.032, 0.185),
  ], 24));
  const parlorKnopGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.052, 0.072),
    new THREE.Vector2(0.036, 0.112),
    new THREE.Vector2(0.024, 0.14),
  ], 18));
  const parlorFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.028, 0.022),
    new THREE.Vector2(0.014, 0.062),
    new THREE.Vector2(0.003, 0.095),
  ], 14));
  const parlorShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.218, 0.095),
    new THREE.Vector2(0.175, 0.215),
    new THREE.Vector2(0.115, 0.315),
  ], 32));
  {
    // 为丝绸灯罩叠加柔和垂直百褶起伏，远近皆呈温润织物质感
    const sp = parlorShadeGeo.attributes.position;
    for (let vi = 0; vi < sp.count; vi++) {
      const vx = sp.getX(vi);
      const vz = sp.getZ(vi);
      const r = Math.hypot(vx, vz);
      if (r > 0.01) {
        const ang = Math.atan2(vz, vx);
        const pleat = 1.0 + Math.sin(ang * 24) * 0.026;
        sp.setX(vi, vx * pleat);
        sp.setZ(vi, vz * pleat);
      }
    }
    sp.needsUpdate = true;
    parlorShadeGeo.computeVertexNormals();
  }
  const parlorShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.025, 1.08, 12));
  const parlorFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.006, 0.96, 6));
  const parlorTrimBotGeo = tracker.geo(new THREE.TorusGeometry(0.245, 0.0085, 6, 30));
  parlorTrimBotGeo.rotateX(Math.PI * 0.5);
  const parlorTrimTopGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.0075, 6, 24));
  parlorTrimTopGeo.rotateX(Math.PI * 0.5);
  const parlorBulbGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 10));

  const parlorLamps = [];
  function createParlorFloorLamp({ withLight = false, phase = 0 } = {}) {
    const pg = new THREE.Group();

    const footDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.205, 0.026, 24)), mats.walnutTrim);
    footDisc.position.y = 0.013;
    const base = new THREE.Mesh(parlorBaseGeo, mats.brass);
    base.position.y = 0.024;
    base.castShadow = true;

    const shaft = new THREE.Mesh(parlorShaftGeo, mats.brass);
    shaft.position.y = 0.72;
    shaft.castShadow = true;

    // 6 根精致竖向凹槽黄铜柱筋
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2;
      const reed = new THREE.Mesh(parlorFluteGeo, mats.bronze);
      reed.position.set(Math.cos(fa) * 0.022, 0.70, Math.sin(fa) * 0.022);
      pg.add(reed);
    }

    const midKnop = new THREE.Mesh(parlorKnopGeo, mats.brass);
    midKnop.position.y = 0.66;
    const topCalyx = new THREE.Mesh(parlorKnopGeo, mats.brass);
    topCalyx.scale.set(0.82, 0.78, 0.82);
    topCalyx.position.y = 1.15;

    // 暖琥珀百褶丝绸钟形灯罩（低柔光无白曝）
    const shadeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3b870,
      map: pleatedSilkTex,
      emissive: new THREE.Color(0xc27220),
      emissiveIntensity: 0.44,
      roughness: 0.76,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(parlorShadeGeo, shadeMat);
    shade.position.y = 1.19;
    const trimBot = new THREE.Mesh(parlorTrimBotGeo, mats.brass);
    trimBot.position.y = 1.19;
    const trimTop = new THREE.Mesh(parlorTrimTopGeo, mats.brass);
    trimTop.position.y = 1.505;
    const finial = new THREE.Mesh(parlorFinialGeo, mats.brass);
    finial.position.y = 1.505; // 顶部总高精确 1.60m

    // 罩内柔光暖灯珠（克制暖蜜色，绝不透出刺眼 #FFFFFF）
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xefc274,
      emissive: new THREE.Color(0xffd89a),
      emissiveIntensity: 0.48,
      roughness: 0.45,
    }));
    const bulb = new THREE.Mesh(parlorBulbGeo, bulbMat);
    bulb.position.y = 1.32;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd89a,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.31;
    halo.scale.set(0.68, 0.64, 1);

    const sh = H.createContactShadowDecal(tracker, { w: 0.54, d: 0.54, opacity: 0.36, y: 0.009 });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffd89a, 0.85, 6.2, 1.45);
      light.position.set(0, 1.24, 0);
      pg.add(light);
    }

    pg.add(footDisc, base, shaft, midKnop, topCalyx, shade, trimBot, trimTop, finial, bulb, halo, sh);
    const rec = { group: pg, shadeMat, haloMat, light, phase };
    parlorLamps.push(rec);
    return rec;
  }

  const parlorLampSpecs = [
    { x: -16.05, z: -2.55, withLight: !isSoftware }, // PointLight #2（左移彻底脱离靠墙据点书山与地面书堆）
    { x: 6.12, z: -2.35, withLight: false }, // 同步右移以与右移后的青瓷盆景(5.46,-2.72)及右侧禁书展柜(7.8,-2.8)均保留清晰间距
    { x: -7.85, z: 2.42, withLight: false },
    { x: 9.15, z: 2.42, withLight: false },
  ];
  for (let i = 0; i < parlorLampSpecs.length; i++) {
    const ls = parlorLampSpecs[i];
    const lamp = createParlorFloorLamp({ withLight: ls.withLight, phase: i * 1.35 });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);
  }

  // =========================================================================
  // 6. R6 绿植常春藤青瓷盆景（ivy/frostBloom 冬日雪瓷配色，零亮粉）+ 散落羊皮书笺
  // =========================================================================
  const potProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.16, 0.08),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.21, 0.42),
    new THREE.Vector2(0.245, 0.46),
    new THREE.Vector2(0.20, 0.465),
  ];
  const potGeo = tracker.geo(new THREE.LatheGeometry(potProfile, 18));
  const soilGeo = tracker.geo(new THREE.CircleGeometry(0.195, 14));
  soilGeo.rotateX(-Math.PI * 0.5);

  const planterSpecs = [
    { x: 21.75, z: -0.35, scale: 1.0, seed: 101 },
    { x: 21.75, z: 2.52, scale: 1.04, seed: 113 },
    { x: -13.65, z: -4.05, scale: 0.92, seed: 127 }, // 外移脱离落地灯(-16.05)及阅读角桌沿，留出清晰走廊净距
    // 右侧研读圆角桌旁青瓷盆栽向右微移 +0.33m（5.13 -> 5.46），确保左叶彻底脱离深木桌右沿(4.796)并与落地灯(6.12)留出清晰间距
    { x: 5.46, z: -2.72, scale: 0.9, seed: 139 },
  ];
  const ivyPlanters = [];
  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const pot = new THREE.Mesh(potGeo, mats.celadonPot);
    pot.castShadow = true;
    const soil = new THREE.Mesh(soilGeo, mats.soil);
    soil.position.y = 0.42;
    const potLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.01, 6, 20)), mats.brass);
    potLip.rotation.x = Math.PI * 0.5;
    potLip.position.y = 0.46;

    // 典雅常春藤盆景双层明暗层次：主叶冠微提亮翡翠常春藤绿（0x5c9678）+ 下层垂蔓深祖母绿（0x4d8267）压底
    const ivyBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.72,
      height: 0.62,
      depth: 0.72,
      layers: 6,
      color: 0x5c9678,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    ivyBush.position.set(0, 0.4, 0);

    const ivyTrail = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.48,
      height: 0.38,
      depth: 0.22,
      layers: 4,
      color: 0x4d8267,
      swayAmp: 0.025,
      withShadow: false,
      seed: ps.seed + 7,
    });
    ivyTrail.position.set(0, 0.48, 0.20);

    // 逐层强化叶面明暗梯度：受光顶层温润微亮、底叶沉稳压暗，避免一团死黑且杜绝荧光草绿
    let bushLayerIdx = 0;
    ivyBush.traverse((o) => {
      if (o && o.isMesh && o.material) {
        const isUpper = (bushLayerIdx % 2 === 1) || (o.position && o.position.y > 0.22);
        if (typeof o.material.roughness === 'number') {
          o.material.roughness = isUpper ? 0.68 : 0.82;
        }
        if (o.material.emissive && typeof o.material.emissive.setHex === 'function') {
          o.material.emissive.setHex(isUpper ? 0x1e4a32 : 0x102c1e);
          o.material.emissiveIntensity = isUpper ? 0.12 : 0.06;
        }
        o.material.needsUpdate = true;
        bushLayerIdx++;
      }
    });
    ivyTrail.traverse((o) => {
      if (o && o.isMesh && o.material) {
        if (typeof o.material.roughness === 'number') {
          o.material.roughness = 0.80;
        }
        if (o.material.emissive && typeof o.material.emissive.setHex === 'function') {
          o.material.emissive.setHex(0x133424);
          o.material.emissiveIntensity = 0.07;
        }
        o.material.needsUpdate = true;
      }
    });

    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.4, y: 0.009 });
    pg.add(pot, soil, potLip, ivyBush, ivyTrail, sh);
    if (ps.scale !== 1.0) pg.scale.setScalar(ps.scale);
    group.add(pg);
    ivyPlanters.push(ivyBush, ivyTrail);
  }

  // 4 处长桌旁与书阶散落的古旧羊皮手抄书笺（赋予高清暗棕魔导手写贴图 + 微卷弧度，告别素白纸片）
  const scatterSpecs = [
    { x: 1.88, z: -2.18, type: 'papers', w: 0.78, d: 0.48, count: 6, seed: 211, y: 0.015 },
    { x: -12.95, z: -1.85, type: 'letters', w: 0.68, d: 0.38, count: 5, seed: 223, y: 0.015 },
    { x: -2.55, z: 2.15, type: 'papers', w: 0.92, d: 0.42, count: 6, seed: 239, y: 0.015 },
    { x: 14.55, z: -1.65, type: 'letters', w: 0.76, d: 0.56, count: 6, seed: 251, y: 0.015 },
  ];
  const paperScatters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: 0.72,
      color: 0x8b1e28,
      y: ss.y,
      seed: ss.seed,
    });
    if (cl && cl.mesh && cl.mesh.material) {
      if (sheetTex) cl.mesh.material.map = sheetTex;
      cl.mesh.material.color.setHex(0xe8d6b4);
      cl.mesh.material.roughness = 0.90;
      cl.mesh.material.needsUpdate = true;
    }
    if (cl && cl.mesh && cl.mesh.geometry && cl.mesh.geometry.attributes && cl.mesh.geometry.attributes.position) {
      const gp = cl.mesh.geometry.attributes.position;
      for (let vi = 0; vi < gp.count; vi++) {
        const vx = gp.getX(vi);
        const vz = gp.getZ(vi);
        const cornerLift = Math.max(0, vx + 0.04) * Math.max(0, vz + 0.05) * 0.85;
        gp.setY(vi, gp.getY(vi) + cornerLift + Math.sin(vx * 11.0) * 0.006);
      }
      gp.needsUpdate = true;
      cl.mesh.geometry.computeVertexNormals();
    }
    cl.position.set(ss.x, 0, ss.z);
    group.add(cl);
    paperScatters.push(cl);
  }

  // =========================================================================
  // 6b. 实机纠偏可逆替换：
  //     (1) 4 盏大厅吊灯上 40 处硬圆锥烛火 → 单批次 InstancedMesh 柔和滴泪暖焰 + 柔光晕
  //     (2) 双人据点桌玻璃花瓶粗糙二十面体蓝球 → 高精冰蓝风铃花簇（frostBloom）
  // =========================================================================
  const candleReplacements = [];
  let candleFlameInst = null;
  const candleDummy = new THREE.Object3D();
  const tearFlameProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.016),
    new THREE.Vector2(0.032, 0.044),
    new THREE.Vector2(0.018, 0.088),
    new THREE.Vector2(0.002, 0.125),
  ];
  const tearFlameGeo = tracker.geo(new THREE.LatheGeometry(tearFlameProfile, 10));
  const tearFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfce6ad }));

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (1) 吊灯硬圆锥烛火 ConeGeometry(0.045, 0.14, 6) at y ≈ 12.13, z ≈ -3.4
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.045) < 0.012 &&
        Math.abs((p.height || 0) - 0.14) < 0.02 &&
        tmpW.y > 10.5 &&
        tmpW.y < 13.5
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });

        const hMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd89a,
          transparent: true,
          opacity: 0.30,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const hSp = new THREE.Sprite(hMat);
        hSp.position.copy(tmpW);
        hSp.scale.set(0.56, 0.62, 1);
        group.add(hSp);
        candleReplacements.push({
          src: obj,
          halo: hSp,
          haloMat: hMat,
          phase: flameIdx * 0.77,
        });
        flameIdx++;
        return;
      }

      // (2) 双人据点桌玻璃花瓶粗糙二十面体蓝球 IcosahedronGeometry(0.09, 0) at (-10.76, 1.13, -2.86)
      if (
        gType === 'IcosahedronGeometry' &&
        Math.abs((p.radius || 0) - 0.09) < 0.02 &&
        Math.abs(tmpW.x - (-10.76)) < 0.35 &&
        Math.abs(tmpW.y - 1.13) < 0.25 &&
        Math.abs(tmpW.z - (-2.86)) < 0.35
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => {
          obj.visible = prev;
        });

        const bellflowerBouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.34,
          height: 0.3,
          depth: 0.34,
          layers: 5,
          color: 0xdbeafe,
          swayAmp: 0.018,
          withShadow: false,
          seed: 707,
        });
        bellflowerBouquet.position.set(tmpW.x, tmpW.y - 0.08, tmpW.z);
        group.add(bellflowerBouquet);
        ivyPlanters.push(bellflowerBouquet);
      }
    });

    if (candleReplacements.length > 0) {
      candleFlameInst = new THREE.InstancedMesh(tearFlameGeo, tearFlameMat, candleReplacements.length);
      for (let i = 0; i < candleReplacements.length; i++) {
        candleReplacements[i].src.getWorldPosition(tmpW);
        candleDummy.position.set(tmpW.x, tmpW.y - 0.06, tmpW.z);
        candleDummy.rotation.set(0, 0, 0);
        candleDummy.scale.set(1, 1, 1);
        candleDummy.updateMatrix();
        candleFlameInst.setMatrixAt(i, candleDummy.matrix);
      }
      candleFlameInst.instanceMatrix.needsUpdate = true;
      group.add(candleFlameInst);
    }
  }

  // =========================================================================
  // 7. R6 + R7 16 张轻盈漂浮旋转的魔导羊皮纸页 + 2 组柔和香槟金微尘
  // =========================================================================
  // 自然 S 型微卷 + 书角轻翘羊皮纸几何体（8×8 细腻弧度）
  const curvedSheetGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.32, 8, 8));
  {
    const sp = curvedSheetGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const dogEar = Math.max(0, x + 0.03) * Math.max(0, y + 0.05) * 1.15;
      sp.setZ(i, Math.sin(x * 10.5) * 0.022 + (y * y) * 0.22 + dogEar);
    }
    sp.needsUpdate = true;
    curvedSheetGeo.computeVertexNormals();
  }

  const floatingSheets = [];
  function addFloatingSheet(cfg) {
    const m = new THREE.Mesh(curvedSheetGeo, mats.sheet);
    m.userData = {
      isFloatingManuscript: true,
      isStellarFloatingSheet: cfg.zone === 'stellar',
    };
    const ang0 = cfg.phase;
    m.position.set(
      cfg.cx + Math.cos(ang0) * cfg.orbitR,
      cfg.baseY + Math.sin(cfg.phase) * cfg.bobAmp,
      cfg.cz + Math.sin(ang0) * cfg.orbitR * 0.72
    );
    group.add(m);
    floatingSheets.push({ mesh: m, ...cfg });
  }

  // 6 张环绕星穹研读书案中央古籍正上方旋升（cx 右移至 3.64 并收紧半径 0.18..0.26、基高 2.04..2.48m，全周期彻底脱离左侧蓝色地球仪 x=2.79 顶环与右侧琥珀灯 x=4.23）
  for (let i = 0; i < 6; i++) {
    addFloatingSheet({
      zone: 'stellar',
      cx: 3.64,
      cz: -2.26,
      baseY: 2.04 + (i % 3) * 0.22,
      orbitR: 0.18 + (i % 2) * 0.08,
      orbitSpeed: (0.44 + i * 0.05) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.06 + (i % 3) * 0.02,
      phase: (i / 6) * Math.PI * 2,
    });
  }
  // 4 张环绕据点杂书书山 (-14.58, -2.35) 轻轻起落（同步抬升基高至 1.74..2.00m，彻底脱离抬高后的桌角暖灯）
  for (let i = 0; i < 4; i++) {
    addFloatingSheet({
      zone: 'mountain',
      cx: -14.58,
      cz: -2.35,
      baseY: 1.74 + (i % 2) * 0.26,
      orbitR: 0.30 + (i % 2) * 0.16,
      orbitSpeed: (0.38 + i * 0.07) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.09 + (i % 2) * 0.03,
      phase: (i / 4) * Math.PI * 2 + 0.5,
    });
  }
  // 6 张沿大厅左右两翼高空光柱飘逸滑翔（严格清除 C 位禁飞区 x∈[-3.8,+3.8]，全周期零遮挡/零穿模 2F 过梁、栏杆与铭牌）
  const hallSheetAnchors = [
    [-12.6, 6.8, -4.2],
    [-9.6, 5.8, -3.4],
    [-5.8, 6.4, -4.2],
    [6.2, 6.2, -3.8],
    [10.4, 5.8, -3.2],
    [12.4, 6.9, -4.0],
  ];
  for (let i = 0; i < hallSheetAnchors.length; i++) {
    const [hx, hy, hz] = hallSheetAnchors[i];
    addFloatingSheet({
      zone: 'hall',
      cx: hx,
      cz: hz,
      baseY: hy,
      orbitR: 0.65 + (i % 3) * 0.14,
      orbitSpeed: (0.26 + i * 0.035) * (i % 2 === 0 ? 1 : -1),
      bobAmp: 0.20,
      phase: i * 1.15,
    });
  }

  // 2 组近景细腻香槟金浮尘微粒（#FFE6B0，粒径缩半 50% 告别纯白雪花圆点）
  const nearDustMotes = [];
  const moteDensity = isSoftware ? 0.68 : 1.0;
  [
    { x: 3.55, y: 1.75, z: -2.1, w: 2.8, h: 2.4, d: 1.8, count: 36, seed: 811 },
    { x: -14.35, y: 1.65, z: -2.15, w: 2.4, h: 2.2, d: 1.7, count: 30, seed: 829 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteDensity),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe6b0, 0xf5d696, 0xffecbf, 0xe6c47e],
      size: 4.5,
      opacity: 0.30,
      speed: 0.24,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    nearDustMotes.push(dm);
  });

  // =========================================================================
  // 8. R8 新增 2 处原著感 [E] 微交互（严控在 walkBounds 内，距既有出口/交互 >= 2.86m）
  // =========================================================================
  const state = {
    mountainIdx: 0,
    mountainPulse: 0,
    stellarIdx: 0,
    stellarPulse: 0,
  };

  const interactDefs = [
    {
      id: 'library_duo_book_mountain',
      label: '翻阅据点旁的古籍书山',
      prompt: '按 [E] 在靠墙据点旁翻阅古籍书山',
      x: -14.35,
      z: -0.85,
      radius: 1.75,
      markerColor: 0xf6c96c,
      onInteract(api) {
        const msg = DUO_MOUNTAIN_NOTES[state.mountainIdx % DUO_MOUNTAIN_NOTES.length];
        state.mountainIdx++;
        state.mountainPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffd98a, intensity: 4.0, x: -14.35, y: 1.45, z: -2.2 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'library_stellar_manuscripts',
      label: '端详星穹阅读灯下的漂浮手稿',
      prompt: '按 [E] 驻足端详星穹阅读灯下的漂浮手稿',
      x: 3.55,
      z: -0.78,
      radius: 1.75,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = STELLAR_MANUSCRIPT_NOTES[state.stellarIdx % STELLAR_MANUSCRIPT_NOTES.length];
        state.stellarIdx++;
        state.stellarPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('paper');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: 3.55, y: 1.65, z: -2.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    const ringMesh = mk.ring || mk.group.children[0] || null;
    const gemMesh = mk.gem || mk.group.children[1] || null;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms ? ringMesh.material : null;
    // 默认出生态彻底隐藏，仅当主角靠近 < 1.3m 时柔和淡入，地毯零常驻发光圆环
    if (ringMesh) ringMesh.visible = false;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (gemMesh) gemMesh.visible = false;
    interactMarkers.push({
      mk,
      x: d.x,
      z: d.z,
      ring: ringMesh,
      ringMat,
      gem: gemMesh,
      gemMat: gemMesh && gemMesh.material ? gemMesh.material : null,
    });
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
  // 9. 实时帧更新（零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.4,
    duskFactor: 0.6,
    nightFactor: 0.2,
    fogDensity: 0,
    windStrength: 0.2,
  };
  const tmpVec = new THREE.Vector3();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.6;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.2;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.38);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 9a. 微交互脉动衰减
    if (state.mountainPulse > 0.001) {
      state.mountainPulse = Math.max(0, state.mountainPulse - safeDt * 0.55);
      const mp = Math.sin(state.mountainPulse * Math.PI);
      mountainInteractHaloMat.opacity = mp * 0.52;
      const ms = 1.65 + (1 - state.mountainPulse) * 0.55;
      mountainInteractHalo.scale.set(ms, ms * 0.82, 1);
      duoCornerLamp.boost = mp * 0.85;
    } else if (mountainInteractHaloMat.opacity > 0) {
      mountainInteractHaloMat.opacity = 0;
      duoCornerLamp.boost = 0;
    }

    if (state.stellarPulse > 0.001) {
      state.stellarPulse = Math.max(0, state.stellarPulse - safeDt * 0.52);
      const sp = Math.sin(state.stellarPulse * Math.PI);
      stellarInteractHaloMat.opacity = sp * 0.54;
      const ss = 1.85 + (1 - state.stellarPulse) * 0.62;
      stellarInteractHalo.scale.set(ss, ss * 0.84, 1);
      stellarLamp.boost = sp * 0.95;
    } else if (stellarInteractHaloMat.opacity > 0) {
      stellarInteractHaloMat.opacity = 0;
      stellarLamp.boost = 0;
    }

    // 9b. 琥珀琉璃台灯与室内百褶丝绸落地阅读灯柔光微颤（严格限幅防烧白，全员暖琥珀 #FFD89A）
    const warmth = 0.76 + dusk * 0.22 + night * 0.30;
    for (let i = 0; i < amberLamps.length; i++) {
      const lm = amberLamps[i];
      const flk = 0.94 + 0.04 * Math.sin(elapsed * 5.6 + lm.phase) + 0.02 * Math.sin(elapsed * 11.3 + lm.phase * 2);
      const lv = (warmth + lm.boost * 0.55) * flk;
      lm.shadeMat.emissiveIntensity = Math.min(0.62, 0.38 * lv);
      lm.haloMat.opacity = Math.min(0.22, 0.13 * lv);
      if (lm.light) {
        lm.light.intensity = Math.min(1.02, 0.64 * lv);
      }
    }
    for (let i = 0; i < parlorLamps.length; i++) {
      const pl = parlorLamps[i];
      const flk = 0.95 + 0.05 * Math.sin(elapsed * 4.4 + pl.phase);
      const lv = warmth * flk;
      pl.shadeMat.emissiveIntensity = Math.min(0.50, 0.34 * lv);
      pl.haloMat.opacity = Math.min(0.18, 0.12 * lv);
      if (pl.light) {
        pl.light.intensity = Math.min(1.05, 0.72 * lv);
      }
    }

    // 9c. 悬停双色刻度齿环浑天仪差速旋转、底座齿轮啮合与悬浮呼吸
    const gBoost = 1.0 + state.stellarPulse * 2.2;
    heroGlobe.hoverPivot.position.y = 0.48 + Math.sin(elapsed * 1.9) * 0.028 + state.stellarPulse * 0.055;
    heroGlobe.sphere.rotation.y += safeDt * 0.35 * gBoost;
    heroGlobe.rOuter.rotation.z += safeDt * 0.42 * gBoost;
    heroGlobe.rMid.rotation.y -= safeDt * 0.58 * gBoost;
    heroGlobe.rInner.rotation.x += safeDt * 0.72 * gBoost;
    if (heroGlobe.masterGear) {
      heroGlobe.masterGear.rotation.y += safeDt * 0.32 * gBoost;
      for (let i = 0; i < heroGlobe.pinions.length; i++) {
        heroGlobe.pinions[i].rotation.y -= safeDt * 0.32 * (20 / 10) * gBoost;
      }
    }
    heroGlobe.auraMat.opacity = Math.min(0.82, 0.28 + night * 0.22 + state.stellarPulse * 0.38 + 0.06 * Math.sin(elapsed * 2.4));

    // 9d. 16 张轻盈漂浮羊皮纸缓慢旋升律动
    for (let i = 0; i < floatingSheets.length; i++) {
      const sh = floatingSheets[i];
      const boost = sh.zone === 'stellar'
        ? state.stellarPulse
        : sh.zone === 'mountain'
          ? state.mountainPulse
          : 0;
      const ang = elapsed * sh.orbitSpeed + sh.phase + boost * 1.4;
      const rad = sh.orbitR + boost * 0.24;
      sh.mesh.position.set(
        sh.cx + Math.cos(ang) * rad,
        sh.baseY + Math.sin(elapsed * 1.35 + sh.phase) * sh.bobAmp + boost * 0.34,
        sh.cz + Math.sin(ang) * rad * 0.72
      );
      sh.mesh.rotation.set(
        sh.zone === 'hall'
          ? (0.42 + Math.sin(elapsed * 1.3 + sh.phase) * 0.16)
          : (0.35 + Math.sin(elapsed * 1.6 + sh.phase) * 0.24),
        sh.zone === 'hall'
          ? (Math.sin(elapsed * 0.55 + sh.phase) * 0.52)
          : (-ang + Math.PI * 0.5),
        Math.cos(elapsed * 1.4 + sh.phase) * 0.18
      );
    }

    // 9e. 吊灯 40 处柔和滴泪烛火实时跟随摆动（单 InstancedMesh 批次，零 GC）
    if (candleFlameInst && candleReplacements.length > 0) {
      const candleBoost = 0.72 + dusk * 0.32 + night * 0.5;
      for (let i = 0; i < candleReplacements.length; i++) {
        const cr = candleReplacements[i];
        cr.src.getWorldPosition(tmpVec);
        const fl = 0.88 + 0.14 * Math.sin(elapsed * 8.4 + cr.phase);
        candleDummy.position.set(tmpVec.x, tmpVec.y - 0.06, tmpVec.z);
        candleDummy.rotation.set(0, 0, 0);
        candleDummy.scale.set(1.0, fl * (0.9 + night * 0.15), 1.0);
        candleDummy.updateMatrix();
        candleFlameInst.setMatrixAt(i, candleDummy.matrix);
        cr.halo.position.copy(tmpVec);
        cr.haloMat.opacity = Math.min(0.48, 0.26 * candleBoost * fl);
      }
      candleFlameInst.instanceMatrix.needsUpdate = true;
    }

    // 9f. 馆藏油画、常春藤盆景、微尘、散落手稿与交互地标更新（仅主角极近距 < 1.3m 时柔和淡入，默认态零杂环）
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.45, indoorEnv);
    }
    for (let i = 0; i < ivyPlanters.length; i++) {
      ivyPlanters[i].sway(elapsed, 0.35 + wind * 0.45);
    }
    for (let i = 0; i < nearDustMotes.length; i++) {
      nearDustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < paperScatters.length; i++) {
      paperScatters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 1.15;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.75;
    const PROXIMITY_RING_RADIUS = 1.3;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.85);
      const dist = Math.hypot(im.x - px, im.z - pz);
      const nearFade = dist < PROXIMITY_RING_RADIUS
        ? Math.max(0, Math.min(1, (PROXIMITY_RING_RADIUS - dist) / 0.55))
        : 0;
      if (im.ring) im.ring.visible = nearFade > 0.01;
      if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
        im.ringMat.uniforms.uOpacity.value = nearFade > 0.01 ? im.ringMat.uniforms.uOpacity.value * nearFade : 0;
      }
      if (im.gem && im.gemMat) {
        im.gem.visible = nearFade > 0.02;
        if (im.gem.visible) im.gemMat.opacity *= nearFade;
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    amberLamps.length = 0;
    parlorLamps.length = 0;
    candleReplacements.length = 0;
    floatingSheets.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
