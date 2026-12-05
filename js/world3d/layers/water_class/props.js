/**
 * js/world3d/layers/water_class/props.js
 * Squad S6 细致物品景与原著微交互层 — 圣阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：仅导出 enhanceProps(THREE, ctx, built)，完全通过 ctx.H / ctx.worldTex 协作。
 * 核心层次（R5 + R6 + R7 + R8）：
 * 1. R5 英雄级定制核心器物 #1：「实验水晶水盆与悬空折射水球仪」（-2.05, 0, 2.38）：
 *    - 倒角八瓣大理石基座（ExtrudeGeometry）+ 车削雪瓷青金柱（LatheGeometry）+ 三足鎏金卷草支脚（TubeGeometry）
 *    - 晶透高釉水晶水盆（LatheGeometry）+ 程序化水系刻度镜面 + 悬空三环鎏金水球仪与 8 颗公转折射水珠
 *    - 侧翼青铜试剂架：5 支水系魔力玻璃试管与 2 支车削水晶滴管，底座全配接触阴影
 * 2. R5 英雄级定制核心器物 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」（1.82, 0, 2.38）：
 *    - 双弧倒角胡桃木镶雪瓷大理石边几 + H.createDetailedBookstack（安娜手稿与翻开水纹图谱）
 *      + H.createTeaServiceSet（雪瓷银蓝薄荷茶具与热气）+ 车削青花试液瓶
 * 3. R5 描金框潮汐图谱画架与后墙双幅油画（H.createOrnateFramePainting）+ 4 盏琉璃水蓝烛台灯柱
 *    （H.createCarvedLanternPost，严格控制总新增 PointLight <= 2 且 isSoftware 时为 0）
 * 4. R6 次级微细节与生活烟火气：4 尊冬日雪瓷霜叶/常春藤花盆（严禁亮粉）、窗台冰藤垂梢、
 *    散落水纹羊皮笔记纸张与晶露微石（H.createGroundScatterCluster）
 * 5. R7 前中景体积折射光尘（H.createSunbeamDustMotes）与零 GC 呼吸律动
 * 6. R8 2 处原著轻小说质感 [E] 微交互（带 H.createFloorMarker，严格在 walkBounds 内且距既有出口/交互 >= 2.08m）
 */

const HYDRO_BASIN_NOTES = [
  '盆中清水借着悬空星环维持着近乎静止的表面张力——只要指尖分出一丝极细的水魔力，连折射光斑的偏移角都能听话地停在刻度线上。不过这种小把戏，课上可不能露得太显眼呀。',
  '安娜导师大概又在滴管架里留了清晨刚取的冰泉试液。水温比室温低了两度，拿来练流体收敛固然顺手，若顺便冰镇一壶课间薄荷茶，好像也没什么不妥。',
  '悬空的水球仪缓缓转过半周，水滴顺着鎏金刻度环折射出细碎的淡青光晕。趁大家都在抄板书，偷偷把魔力波动压到几乎察觉不到的程度，才是最省心的做法。',
];

const ANNA_MANUSCRIPT_NOTES = [
  '摊开的羊皮手稿上绘着层流与涡环的推导图谱，页眉夹着一枚铜制水滴书签。安娜导师在空白处批了一句：“魔力贵在松弛有度，切忌蛮力硬推。”——嗯，论偷懒松弛，我大概颇有心得。',
  '手稿旁摆着两只雪瓷茶杯，白瓷壶里还冒着淡淡的薄荷清香。听说安娜导师备完早课总爱在这里歇上一刻钟，比起紧绷着背诵冗长咒文，这般节奏倒挺令人安心。',
  '再往后翻两页，夹着一张水冰相变临界点的速记便签。上面字迹工整清秀，末行还顺手记了句“下午记得提醒希尔维亚同学别在后排打盹”……真是位眼尖又温柔的导师呢。',
];

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_props';

  const updaters = [];

  // =========================================================================
  // 无 DOM 兼容的程序化 Canvas2D 纹理工具（Node 运行态冒烟安全返回 null）
  // =========================================================================
  function makeHydroCircleTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');

    const bg = g.createRadialGradient(128, 128, 10, 128, 128, 124);
    bg.addColorStop(0.0, '#7de3ff');
    bg.addColorStop(0.42, '#1e88d6');
    bg.addColorStop(0.82, '#0d3f7a');
    bg.addColorStop(1.0, '#09264d');
    g.fillStyle = bg;
    g.fillRect(0, 0, sz, sz);

    // 同心魔导水纹刻度环与八方位星芒
    g.strokeStyle = 'rgba(224,244,255,0.78)';
    g.lineWidth = 2.2;
    [110, 92, 62, 34].forEach((r) => {
      g.beginPath();
      g.arc(128, 128, r, 0, Math.PI * 2);
      g.stroke();
    });
    g.strokeStyle = 'rgba(234,208,134,0.82)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 84 : 94;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
      g.stroke();
    }
    g.strokeStyle = 'rgba(186,230,253,0.72)';
    g.lineWidth = 1.8;
    for (let k = 0; k < 2; k++) {
      const off = k * (Math.PI / 4);
      g.beginPath();
      for (let i = 0; i <= 4; i++) {
        const a = off + (i * Math.PI) / 2;
        const px = 128 + Math.cos(a) * 90;
        const py = 128 + Math.sin(a) * 90;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makePorcelainFlaskTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.55, '#ebf3fc');
    bg.addColorStop(1.0, '#d8e7f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 16, 256, 8);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e6c87a';
    g.fillRect(0, 26, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 青花水波纹带
    g.strokeStyle = '#1b4fc2';
    g.lineWidth = 2.6;
    for (let row = 0; row < 3; row++) {
      const by = 88 + row * 38;
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const y = by + Math.sin((x / 256) * Math.PI * 8 + row) * 9;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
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
    bg.addColorStop(0, '#18253d');
    bg.addColorStop(0.5, '#243759');
    bg.addColorStop(1, '#142034');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#e6c87a';
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 64);
    g.lineWidth = 1.4;
    g.strokeRect(10, 10, 236, 52);
    g.fillStyle = '#f8fbff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(title, 128, subtitle ? 28 : 36);
    if (subtitle) {
      g.fillStyle = '#bae6fd';
      g.font = '12px Georgia, serif';
      g.fillText(subtitle, 128, 50);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享精工材质库（全部纳入 tracker 管理）
  // =========================================================================
  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x573623,
      map: darkWoodBase || null,
      roughness: 0.44,
      metalness: 0.06,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f2517,
      roughness: 0.4,
      metalness: 0.08,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    lapis: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164285,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.82,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7c873,
      roughness: 0.24,
      metalness: 0.9,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa27e46,
      roughness: 0.34,
      metalness: 0.84,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f7,
      roughness: 0.18,
      metalness: 0.92,
    })),
    crystalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    })),
    waterOrb: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7be2ff,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.62,
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    basinWater: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbbeeff,
      map: makeHydroCircleTex(),
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.36,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
    porcelainFlask: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makePorcelainFlaskTex(),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    cork: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa97d52,
      roughness: 0.86,
    })),
    amberBulb: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd48b48,
      roughness: 0.42,
      metalness: 0.08,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x16449e,
      roughness: 0.82,
      metalness: 0.04,
    })),
  };

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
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

  // =========================================================================
  // 1. R5 英雄级核心细致物品景 #1：「实验水晶水盆与悬空折射水球仪」
  //    坐标：(-2.05, 0, 2.38)，落于 hero / near / props 三机位黄金左前焦段
  // =========================================================================
  const heroBasinGroup = new THREE.Group();
  heroBasinGroup.name = 'water_class_hero_hydro_basin';
  heroBasinGroup.position.set(-2.05, 0, 2.38);
  heroBasinGroup.rotation.y = 0.24;

  // 1a. 落地接触阴影（严格去悬浮）
  heroBasinGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.32,
    opacity: 0.48,
    y: 0.008,
  }));

  // 1b. 八角雕瓣雪瓷大理石倒角基座（ExtrudeGeometry）
  const octShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = 0.42;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) octShape.moveTo(px, py);
    else octShape.lineTo(px, py);
  }
  octShape.closePath();
  const plinthSlab = new THREE.Mesh(buildExtrudedPlanGeo(octShape, 0.09, 0.018), mats.snowMarble);
  plinthSlab.position.y = 0.095;
  plinthSlab.castShadow = true;
  plinthSlab.receiveShadow = true;
  heroBasinGroup.add(plinthSlab);

  // 1c. 车削雪瓷青金中柱（LatheGeometry）+ 鎏金束腰环
  const stemProfile = [
    new THREE.Vector2(0.002, 0.09),
    new THREE.Vector2(0.29, 0.09),
    new THREE.Vector2(0.25, 0.16),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.125, 0.44),
    new THREE.Vector2(0.165, 0.50),
    new THREE.Vector2(0.115, 0.56),
    new THREE.Vector2(0.135, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.28, 0.84),
    new THREE.Vector2(0.002, 0.84),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 24)), mats.snowMarble);
  stemMesh.castShadow = true;
  heroBasinGroup.add(stemMesh);

  const waistLapis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.152, 0.152, 0.1, 16)), mats.lapis);
  waistLapis.position.y = 0.5;
  const collarGold1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 8, 24)), mats.gold);
  collarGold1.rotation.x = Math.PI * 0.5;
  collarGold1.position.y = 0.555;
  const collarGold2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 8, 24)), mats.gold);
  collarGold2.rotation.x = Math.PI * 0.5;
  collarGold2.position.y = 0.83;
  heroBasinGroup.add(waistLapis, collarGold1, collarGold2);

  // 1d. 鎏金三足卷草支脚（3 组 S 形 CatmullRom TubeGeometry + 铜爪脚垫）
  const pawGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 8));
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.12, 0),
      new THREE.Vector3(0.36, 0.28, 0),
      new THREE.Vector3(0.21, 0.48, 0),
      new THREE.Vector3(0.26, 0.68, 0),
      new THREE.Vector3(0.37, 0.86, 0),
    ]);
    const legTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 22, 0.022, 8, false)), mats.gold);
    const paw = new THREE.Mesh(pawGeo, mats.bronze);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(0.33, 0.11, 0);
    const finialTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.gold);
    finialTip.position.set(0.38, 0.88, 0);
    legGroup.add(legTube, paw, finialTip);
    heroBasinGroup.add(legGroup);
  }

  // 1e. 多层精雕实验水晶水盆（LatheGeometry 敞口晶碗 + 鎏金波纹唇沿 + 魔导刻度水面）
  const basinProfile = [
    new THREE.Vector2(0.002, 0.83),
    new THREE.Vector2(0.23, 0.835),
    new THREE.Vector2(0.34, 0.89),
    new THREE.Vector2(0.41, 0.99),
    new THREE.Vector2(0.435, 1.035),
    new THREE.Vector2(0.41, 1.045),
    new THREE.Vector2(0.375, 0.99),
    new THREE.Vector2(0.30, 0.90),
    new THREE.Vector2(0.18, 0.865),
    new THREE.Vector2(0.002, 0.865),
  ];
  const crystalBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), mats.crystalGlass);
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.425, 0.015, 8, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.04;
  const basinWaterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.365, 32)), mats.basinWater);
  basinWaterDisc.rotation.x = -Math.PI * 0.5;
  basinWaterDisc.position.y = 0.985;

  // 盆口 6 枚微光水纹晶钉
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.waterOrb);
    stud.position.set(Math.cos(a) * 0.425, 1.052, Math.sin(a) * 0.425);
    heroBasinGroup.add(stud);
  }
  heroBasinGroup.add(crystalBowl, rimGold, basinWaterDisc);

  // 1f. 悬空折射水球仪（3 重鎏金刻度星环 + 核心脉动折射水球 + 8 颗环绕水珠）
  const astrolabeRig = new THREE.Group();
  astrolabeRig.position.set(0, 1.38, 0);

  const astroOrb = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.135, 3)), mats.waterOrb);
  const astroCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.058, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f8ff }))
  );
  astrolabeRig.add(astroOrb, astroCore);

  const astroRingOuter = new THREE.Group();
  astroRingOuter.add(new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.012, 8, 36)), mats.gold));
  const tickGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tk = new THREE.Mesh(tickGeo, mats.silver);
    tk.position.set(Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0);
    astroRingOuter.add(tk);
  }

  const astroRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.01, 8, 32)), mats.gold);
  astroRingMid.rotation.set(Math.PI * 0.35, 0.4, 0);
  const astroRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.008, 8, 28)), mats.silver);
  astroRingInner.rotation.set(-0.55, 0.65, 0.3);
  astrolabeRig.add(astroRingOuter, astroRingMid, astroRingInner);

  // 8 颗公转折射微水珠
  const microBeadGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 8));
  const microBeads = [];
  for (let i = 0; i < 8; i++) {
    const bd = new THREE.Mesh(microBeadGeo, mats.waterOrb);
    astrolabeRig.add(bd);
    microBeads.push({
      mesh: bd,
      ang: (i / 8) * Math.PI * 2,
      rad: 0.21 + (i % 3) * 0.055,
      elev: ((i % 4) - 1.5) * 0.06,
      spd: 1.15 + (i % 3) * 0.38,
    });
  }

  // 水球仪柔和光晕（与交互脉冲联动）
  const astroHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroHalo = new THREE.Sprite(astroHaloMat);
  astroHalo.scale.set(0.95, 0.95, 1);
  astrolabeRig.add(astroHalo);
  heroBasinGroup.add(astrolabeRig);

  // 1g. 侧翼附挂青铜实验托盘：5 支水系试液试管架 + 2 支车削水晶滴管
  const labWing = new THREE.Group();
  labWing.position.set(0.49, 0.85, 0.05);
  labWing.rotation.y = -0.25;

  // 托盘曲面青铜托臂（连向主柱腰部，严丝合缝无悬浮）
  const wingArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.24, 0),
    new THREE.Vector3(-0.22, -0.14, 0),
    new THREE.Vector3(-0.08, -0.02, 0),
    new THREE.Vector3(0.0, 0.0, 0),
  ]);
  labWing.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wingArmCurve, 14, 0.016, 8, false)), mats.bronze));

  const trayDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.026, 18)), mats.walnut);
  const trayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.01, 6, 24)), mats.gold);
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.y = 0.016;
  labWing.add(trayDisc, trayRim);

  // 迷你胡桃木+黄铜 5 孔试管架
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-0.03, 0.015, -0.05);
  const rBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.075)), mats.walnutTrim);
  rBase.position.y = 0.008;
  const rTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.014, 0.068)), mats.walnutTrim);
  rTop.position.y = 0.135;
  [-0.125, 0.125].forEach((rx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.13, 8)), mats.gold);
    post.position.set(rx, 0.072, 0);
    rackGroup.add(post);
  });
  rackGroup.add(rBase, rTop);

  const tubeGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.015, 0.205, 10));
  const tubeLipGeo = tracker.geo(new THREE.TorusGeometry(0.017, 0.003, 6, 12));
  const tubeCorkGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.024, 8));
  const reagentCols = [0x38bdf8, 0x0ea5e9, 0x7dd3fc, 0x2563eb, 0x99f6e4];
  const reagentMats = [];
  for (let i = 0; i < 5; i++) {
    const tx = -0.092 + i * 0.046;
    const liqH = 0.085 + (i % 3) * 0.026;
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: reagentCols[i],
      emissive: new THREE.Color(reagentCols[i]),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    }));
    reagentMats.push(rMat);
    const liq = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, liqH, 8)), rMat);
    liq.position.set(tx, 0.022 + liqH * 0.5, 0);
    const glass = new THREE.Mesh(tubeGlassGeo, mats.crystalGlass);
    glass.position.set(tx, 0.12, 0);
    const lip = new THREE.Mesh(tubeLipGeo, mats.silver);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.set(tx, 0.222, 0);
    const cork = new THREE.Mesh(tubeCorkGeo, mats.cork);
    cork.position.set(tx, 0.232, 0);
    rackGroup.add(liq, glass, lip, cork);
  }
  labWing.add(rackGroup);

  // 2 支精工车削玻璃滴管（LatheGeometry 锥尖玻璃管 + 琥珀胶头），置于雪瓷浅碟之上
  const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.072, 0.014, 16)), mats.snowMarble);
  dish.position.set(0.03, 0.02, 0.085);
  labWing.add(dish);

  const pipetteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.005, 0.035),
    new THREE.Vector2(0.010, 0.065),
    new THREE.Vector2(0.010, 0.145),
    new THREE.Vector2(0.014, 0.155),
    new THREE.Vector2(0.008, 0.16),
  ], 10));
  const bulbGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  for (let p = 0; p < 2; p++) {
    const pg = new THREE.Group();
    const shaft = new THREE.Mesh(pipetteGeo, mats.crystalGlass);
    const bulb = new THREE.Mesh(bulbGeo, mats.amberBulb);
    bulb.scale.set(0.95, 1.45, 0.95);
    bulb.position.y = 0.172;
    pg.add(shaft, bulb);
    pg.rotation.z = Math.PI * 0.5;
    pg.rotation.y = p === 0 ? 0.18 : -0.14;
    pg.position.set(0.095, 0.036, 0.065 + p * 0.038);
    labWing.add(pg);
  }
  heroBasinGroup.add(labWing);
  group.add(heroBasinGroup);

  // =========================================================================
  // 2. R5 英雄级核心细致物品景 #2：「安娜导师水系魔导手稿与薄荷红茶实验几」
  //    坐标：(1.82, 0, 2.38)，与水盆仪左右对称呼应，构筑 props / hero 黄金双主景
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.04, 0.045),
    new THREE.Vector2(0.026, 0.085),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.044, 0.26),
    new THREE.Vector2(0.03, 0.31),
    new THREE.Vector2(0.036, 0.54),
    new THREE.Vector2(0.048, 0.63),
    new THREE.Vector2(0.04, 0.72),
    new THREE.Vector2(0.044, 0.75),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.006, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const apronRosGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  apronRosGeo.rotateX(Math.PI * 0.5);

  function createCarvedStudyTable({ width = 1.56, depth = 0.68, height = 0.80 } = {}) {
    const tg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.042;

    function makeSalonContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      const r = dVal * 0.5;
      const straight = Math.max(0.05, wHalf - r);
      sh.moveTo(-straight, -r);
      sh.lineTo(straight, -r);
      sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      sh.lineTo(-straight, r);
      sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.closePath();
      return sh;
    }

    const topMesh = new THREE.Mesh(buildExtrudedPlanGeo(makeSalonContour(hw, depth), topThick, bevel), mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const inlayMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.05, depth - 0.05), 0.012, 0.004),
      mats.snowMarble
    );
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.055, depth - 0.055), 0.105, 0.007),
      mats.walnutTrim
    );
    apronMesh.position.y = height - topThick - bevel - 0.005;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeSalonContour(hw - 0.15, depth - 0.15), 0.022, 0.005),
      mats.walnutTrim
    );
    shelfMesh.position.y = 0.22;
    tg.add(topMesh, inlayMesh, apronMesh, shelfMesh);

    // 鎏金玫瑰饰钉
    const rHalf = depth * 0.5 - 0.018;
    const apronY = height - topThick - bevel - 0.058;
    [-1, 1].forEach((side) => {
      [-0.36, 0, 0.36].forEach((ox) => {
        const ros = new THREE.Mesh(apronRosGeo, mats.gold);
        ros.position.set(ox, apronY, side * rHalf);
        tg.add(ros);
      });
    });

    // 4 根车削胡桃木桌腿 + 鎏金箍环
    const legTopY = height - topThick - bevel - 0.018;
    const legScaleY = legTopY / 0.75;
    [
      [-hw + 0.32, -depth * 0.31],
      [hw - 0.32, -depth * 0.31],
      [-hw + 0.32, depth * 0.31],
      [hw - 0.32, depth * 0.31],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(legRingGeo, mats.gold);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(legRingGeo, mats.gold);
      c2.position.set(lx, 0.63 * legScaleY, lz);
      tg.add(leg, c1, c2);
    });

    // 桌底精确接触阴影
    tg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.008,
    }));

    return { group: tg, surfaceY: height + 0.002 };
  }

  const studyTable = createCarvedStudyTable({ width: 1.58, depth: 0.68, height: 0.80 });
  studyTable.group.position.set(1.82, 0, 2.38);
  studyTable.group.rotation.y = -0.18;

  // 左侧：安娜·贝尔导师水系魔导手稿与翻开流体图谱（H.createDetailedBookstack）
  const annaBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.6,
    seed: 14,
    withShadow: true,
  });
  annaBooks.position.set(-0.34, studyTable.surfaceY, 0.02);
  studyTable.group.add(annaBooks);

  // 右侧：课间雪瓷薄荷红茶具与三层点心架（H.createTeaServiceSet）
  const mintTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce7f5,
    accentBlue: 0x1658eb,
  });
  mintTeaSet.position.set(0.36, studyTable.surfaceY, 0.03);
  studyTable.group.add(mintTeaSet);

  // 桌角后沿：青花雪瓷薄荷试液瓶（LatheGeometry + 接触阴影）
  const flaskGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.056, 0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.072, 0.085),
    new THREE.Vector2(0.064, 0.145),
    new THREE.Vector2(0.028, 0.185),
    new THREE.Vector2(0.036, 0.215),
    new THREE.Vector2(0.026, 0.222),
  ], 20));
  const flaskGroup = new THREE.Group();
  flaskGroup.position.set(0.02, studyTable.surfaceY, -0.2);
  flaskGroup.add(new THREE.Mesh(flaskGeo, mats.porcelainFlask));
  const flaskStop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.waterOrb);
  flaskStop.position.y = 0.242;
  flaskGroup.add(flaskStop, H.createContactShadowDecal(tracker, { w: 0.16, d: 0.16, opacity: 0.34, y: 0.004 }));
  studyTable.group.add(flaskGroup);

  // 下层搁板：备用参考典籍叠放
  const shelfBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.52,
    seed: 29,
    withShadow: true,
  });
  shelfBooks.position.set(-0.18, 0.232, 0.0);
  studyTable.group.add(shelfBooks);

  // 翻阅手稿交互触发的暖金柔光精灵
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe49e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(-0.22, studyTable.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.25, 1.05, 1);
  studyTable.group.add(manuscriptGlow);

  group.add(studyTable.group);
  updaters.push((dt, elapsed) => {
    annaBooks.update(elapsed);
    mintTeaSet.update(elapsed);
  });

  // =========================================================================
  // 3. R5 描金框水系先贤/潮汐图谱油画（H.createOrnateFramePainting）
  //    ① 中景西翼地面雕花胡桃木画架（-6.35, 0, -2.85，精准填补诺艾儿课桌与控制台之间的空档）
  //    ②–③ 后墙双窗间空石壁（x = -10.8, +10.8, y = 5.15, z = -10.42）对称挂画
  //    所有画作 withPointLight: false（保持总新增 PointLight <= 2，顶灯条仍带自发光与暖光晕）
  // =========================================================================
  const hydroEasel = new THREE.Group();
  hydroEasel.position.set(-6.35, 0, -2.85);
  hydroEasel.rotation.y = 0.22;

  hydroEasel.add(H.createContactShadowDecal(tracker, {
    w: 1.54,
    d: 1.36,
    opacity: 0.45,
    y: 0.008,
  }));

  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.1;
  [-0.4, 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.42, 0.065)), mats.walnut);
    leg.position.set(lx * 0.72, 1.21, 0);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.08, 8)), mats.gold);
    cap.position.set(lx * 1.04, 0.04, 0.01);
    easelFrame.add(leg, cap);
  });
  const eBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.9, 0.056, 0.052)), mats.walnutTrim);
  eBar.position.set(0, 0.42, 0);
  const eCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.1, 0.072)), mats.walnutTrim);
  eCrown.position.set(0, 2.46, 0);
  const eFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.gold);
  eFin.scale.set(0.85, 1.38, 0.85);
  eFin.position.set(0, 2.6, 0);

  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.072, 0.17)), mats.walnut);
  ledge.position.set(0, 0.94, 0.072);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.018, 0.11)), mats.velvetBlue);
  ledgePad.position.set(0, 0.985, 0.072);
  const plaqueBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.024)), mats.gold);
  plaqueBack.position.set(0, 0.82, 0.086);
  const plaqueFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.58, 0.15)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: makeBrassPlaqueTex('潮汐谐振图谱', 'Tidal Harmonics · St. Asra'),
      roughness: 0.34,
      metalness: 0.28,
    }))
  );
  plaqueFace.position.set(0, 0.82, 0.1);
  easelFrame.add(eBar, eCrown, eFin, ledge, ledgePad, plaqueBack, plaqueFace);

  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 2.34, 0.06)), mats.walnut);
  backLeg.position.set(0, 1.13, -0.34);
  backLeg.rotation.x = 0.28;
  const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.044, 0.54)), mats.walnutTrim);
  brace.position.set(0, 0.52, -0.25);
  hydroEasel.add(backLeg, brace);

  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 1.22,
    height: 1.48,
    frameWidth: 0.11,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xe6c87a,
    withLightBar: true,
    withPointLight: false,
  });
  easelPainting.position.set(0, 1.74, 0.06);
  easelFrame.add(easelPainting);
  hydroEasel.add(easelFrame);
  group.add(hydroEasel);

  const allPaintings = [easelPainting];
  const wallPaintingDefs = [
    { x: -10.8, y: 5.15, z: -10.42, w: 1.36, h: 1.78, subject: 'seascape', seed: 18 },
    { x: 10.8, y: 5.15, z: -10.42, w: 1.36, h: 1.78, subject: 'starry', seed: 27 },
  ];
  for (let i = 0; i < wallPaintingDefs.length; i++) {
    const wp = wallPaintingDefs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.11,
      subject: wp.subject,
      seed: wp.seed,
      frameColor: 0xe2be68,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wp.x, wp.y, wp.z);
    group.add(p);
    allPaintings.push(p);
  }

  // =========================================================================
  // 4. R5 琉璃水蓝烛台灯柱（H.createCarvedLanternPost）
  //    总新增 PointLight 严格控制为 <= 2（仅内侧双灯柱在非软渲染时启用，外侧双灯柱仅柔光晕）
  // =========================================================================
  const lanternSpecs = [
    { x: -14.2, z: 2.66, height: 2.34, color: 0x9ce6ff, withLight: false },
    { x: -4.95, z: 2.66, height: 2.42, color: 0x8be2ff, withLight: !isSoftware },
    { x: 4.95, z: 2.66, height: 2.42, color: 0x8be2ff, withLight: !isSoftware },
    { x: 14.2, z: 2.66, height: 2.34, color: 0x9ce6ff, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: ls.color,
      ironColor: 0x1d2d47,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 5. R6 次级微细节与生活烟火气：冬日雪瓷霜叶花盆、窗台垂藤、散落手稿纸页与晶露微石
  //    严守冬日雪瓷配色（frostBloom / ivy），绝不使用突兀亮粉
  // =========================================================================
  const planterUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.11, 0.11),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.25, 0.47),
    new THREE.Vector2(0.21, 0.48),
  ], 18));
  const urnRimGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.011, 6, 22));
  urnRimGeo.rotateX(Math.PI * 0.5);

  const foliageHandles = [];
  const planterSpecs = [
    { x: -11.6, z: 2.74, style: 'frostBloom', color: 0xdff4ff, seed: 101 },
    { x: 11.6, z: 2.74, style: 'frostBloom', color: 0xdff4ff, seed: 113 },
    { x: -6.95, z: 2.74, style: 'ivy', color: 0xcbe8e0, seed: 127 },
    { x: 6.95, z: 2.74, style: 'ivy', color: 0xcbe8e0, seed: 139 },
    { x: -14.2, z: -3.15, style: 'frostBloom', color: 0xe4f5ff, seed: 151 },
  ];
  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const urn = new THREE.Mesh(planterUrnGeo, mats.snowMarble);
    urn.castShadow = true;
    const uRim = new THREE.Mesh(urnRimGeo, mats.gold);
    uRim.position.y = 0.468;
    const uBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.012, 6, 22)), mats.lapis);
    uBand.rotation.x = Math.PI * 0.5;
    uBand.position.y = 0.34;
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.78,
      height: 0.72,
      depth: 0.78,
      layers: isSoftware ? 4 : 6,
      color: ps.color,
      swayAmp: 0.022,
      withShadow: false,
      seed: ps.seed,
    });
    foliage.position.y = 0.44;
    pg.add(
      urn,
      uRim,
      uBand,
      foliage,
      H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.42, y: 0.008 })
    );
    group.add(pg);
    foliageHandles.push({ handle: foliage, phase: i * 1.1 });
  }

  // 4 扇主哥特高窗窗台垂落冰藤绿意梢（冷调冬日 ivy，避免亮粉）
  [-13.2, -8.4, 8.4, 13.2].forEach((wx, idx) => {
    const sillVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.76,
      height: 0.78,
      depth: 0.24,
      layers: 3,
      color: 0xcbe8e2,
      swayAmp: 0.026,
      withShadow: false,
      seed: 211 + idx * 17,
    });
    sillVine.position.set(wx + (idx % 2 === 0 ? -1.08 : 1.08), 2.06, -10.12);
    group.add(sillVine);
    foliageHandles.push({ handle: sillVine, phase: 2.2 + idx * 0.9 });
  });

  // 散落的水纹羊皮笔记纸张 + 晶露微石（H.createGroundScatterCluster）
  const scatterClusters = [];
  const scatterDefs = [
    { type: 'papers', x: 1.55, z: 1.82, w: 1.15, d: 0.65, count: 6, scale: 0.82, color: 0x1658eb, y: 0.015, seed: 31 },
    { type: 'papers', x: -8.35, z: -2.02, w: 1.35, d: 0.7, count: 7, scale: 0.8, color: 0x1658eb, y: 0.015, seed: 43 },
    { type: 'pebbles', x: -1.62, z: -2.1, w: 1.4, d: 0.72, count: 10, scale: 0.62, color: 0xbbe8ff, y: 0.012, seed: 57 },
    { type: 'pebbles', x: 11.85, z: -2.28, w: 2.2, d: 0.56, count: 12, scale: 0.58, color: 0xbbe8ff, y: 0.012, seed: 71 },
  ];
  for (let i = 0; i < scatterDefs.length; i++) {
    const sd = scatterDefs[i];
    const cl = H.createGroundScatterCluster(tracker, {
      type: sd.type,
      count: sd.count,
      width: sd.w,
      depth: sd.d,
      scale: sd.scale,
      color: sd.color,
      y: sd.y,
      seed: sd.seed,
    });
    cl.position.set(sd.x, 0, sd.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // =========================================================================
  // 6. R7 前中景体积折射光尘（H.createSunbeamDustMotes）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: -2.05, y: 1.88, z: 2.1, w: 2.4, h: 2.6, d: 2.0, count: isSoftware ? 28 : 42, seed: 501 },
    { x: 1.65, y: 1.95, z: 1.45, w: 3.2, h: 3.0, d: 2.4, count: isSoftware ? 32 : 48, seed: 607 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0xfff8e6],
      size: 20,
      opacity: 0.66,
      speed: 0.24,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.08m）
  // =========================================================================
  const state = {
    basinIdx: 0,
    basinPulse: 0,
    manuscriptIdx: 0,
    manuscriptPulse: 0,
  };

  const interactDefs = [
    {
      id: 'hydro_basin_astrolabe',
      label: '端详实验水晶水盆与折射水球仪',
      prompt: '按 [E] 端详实验水晶水盆与折射水球仪',
      x: -2.15,
      z: 1.35,
      radius: 1.65,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HYDRO_BASIN_NOTES[state.basinIdx % HYDRO_BASIN_NOTES.length];
        state.basinIdx++;
        state.basinPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -2.05, y: 1.42, z: 2.38 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'anna_water_manuscript',
      label: '翻阅安娜导师的水系魔导手稿',
      prompt: '按 [E] 翻阅安娜导师的水系魔导手稿',
      x: 2.05,
      z: 1.35,
      radius: 1.65,
      markerColor: 0xe8c468,
      onInteract(api) {
        const msg = ANNA_MANUSCRIPT_NOTES[state.manuscriptIdx % ANNA_MANUSCRIPT_NOTES.length];
        state.manuscriptIdx++;
        state.manuscriptPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe49e, intensity: 4.0, x: 1.82, y: 1.25, z: 2.38 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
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
  // 8. 帧更新：零 GC 预分配室内环境对象，驱动星环公转、水珠呼吸、烛火与微交互反馈
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.7,
    duskFactor: 0.34,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor !== undefined ? e.sunFactor : 0.7;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.34);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.18;

    // 8a. 英雄水晶水盆与悬空折射水球仪：交互脉冲衰减 + 三环逆转 + 8 颗微水珠螺旋公转
    let basinSurge = 0;
    if (state.basinPulse > 0.001) {
      state.basinPulse = Math.max(0, state.basinPulse - safeDt * 0.62);
      basinSurge = Math.sin(state.basinPulse * Math.PI);
    }
    const spinBoost = 1.0 + basinSurge * 2.4;
    astrolabeRig.position.y = 1.38 + Math.sin(t * 2.05) * 0.036 + basinSurge * 0.08;
    astroOrb.rotation.y = t * 0.85 * spinBoost;
    astroOrb.scale.setScalar(1.0 + Math.sin(t * 3.1) * 0.045 + basinSurge * 0.14);
    astroCore.rotation.y = -t * 1.4;
    astroCore.rotation.x = t * 0.9;

    astroRingOuter.rotation.y = t * 0.55 * spinBoost;
    astroRingOuter.rotation.x = Math.sin(t * 0.7) * 0.22;
    astroRingMid.rotation.z = -t * 0.95 * spinBoost;
    astroRingMid.rotation.y = t * 0.42;
    astroRingInner.rotation.x = t * 1.25 * spinBoost;
    astroRingInner.rotation.z = Math.cos(t * 0.85) * 0.35;

    for (let i = 0; i < microBeads.length; i++) {
      const mb = microBeads[i];
      const a = mb.ang + t * mb.spd * (1.0 + basinSurge * 1.6);
      const r = mb.rad + basinSurge * 0.075;
      mb.mesh.position.set(
        Math.cos(a) * r,
        mb.elev + Math.sin(t * 2.4 + mb.ang * 2.0) * 0.032,
        Math.sin(a) * r
      );
      mb.mesh.scale.setScalar(0.88 + 0.18 * Math.sin(t * 3.4 + i) + basinSurge * 0.28);
    }

    mats.waterOrb.emissiveIntensity = 0.56 + indoorEnv.nightFactor * 0.38 + basinSurge * 0.95;
    mats.basinWater.emissiveIntensity = 0.32 + indoorEnv.nightFactor * 0.24 + basinSurge * 0.72;
    astroHaloMat.opacity = 0.42 + indoorEnv.nightFactor * 0.22 + basinSurge * 0.44;
    const haloSc = 0.92 + Math.sin(t * 2.2) * 0.08 + basinSurge * 0.48;
    astroHalo.scale.set(haloSc, haloSc, 1);

    for (let i = 0; i < reagentMats.length; i++) {
      reagentMats[i].emissiveIntensity = 0.42 + Math.sin(t * 2.6 + i * 1.2) * 0.1 + basinSurge * 0.65;
    }

    // 8b. 翻阅手稿暖金柔光脉冲衰减
    if (state.manuscriptPulse > 0.001) {
      state.manuscriptPulse = Math.max(0, state.manuscriptPulse - safeDt * 0.72);
      const p = Math.sin(state.manuscriptPulse * Math.PI);
      manuscriptGlowMat.opacity = p * 0.5;
      const sc = 1.15 + (1.0 - state.manuscriptPulse) * 0.42;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 8c. 画框顶灯、水蓝烛台灯柱、叶簇微摆、光尘、地坪微交互光环
    for (let i = 0; i < allPaintings.length; i++) {
      allPaintings[i].update(t + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(t + i * 0.8, indoorEnv);
    }
    for (let i = 0; i < foliageHandles.length; i++) {
      const fh = foliageHandles[i];
      fh.handle.update(t + fh.phase, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(t, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t + i * 0.9);
    }
  }

  function dispose() {
    updaters.length = 0;
    foliageHandles.length = 0;
    scatterClusters.length = 0;
    dustMotes.length = 0;
    lanternPosts.length = 0;
    allPaintings.length = 0;
    interactMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
