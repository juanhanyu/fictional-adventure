/**
 * js/world3d/layers/clocktower/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 英雄级细致物品景、烟火微细节与微交互层（Props Layer · R5/R6/R7/R8）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceProps(THREE, ctx, built)
 *   - 无 DOM 环境下 Canvas 纹理安全返回 null，确保 Node 运行态冒烟零报错
 *   - 严格控制新增 PointLight 总计 <= 2（且 isSoftware 时自动关闭为 0）
 *   - 严格冬日雪瓷配色（雪瓷白 / 皇家蓝 / 冰青 / 淡紫风铃草 / 香槟金 / 霜绿），杜绝突兀亮粉
 *   - 可逆替换右侧橘猫陶盆上的低模 DodecahedronGeometry 猫薄荷球为精细植物叶簇，dispose() 100% 复原
 *   - 新增 2 处原著轻小说感 [E] 微交互严格落于 walkBounds 内，与所有既有出口/交互/出生点间距 >= 2.75m
 */

const ASTROLABE_NOTES = [
  '轻轻拨动黄铜黄道环，刻度尺咔哒停在正北偏西——顺着铜镜望去，云海尽头那七座落着晚霞的雪峰，再往北翻过山口，便是维斯特利亚家的领地。',
  '冰晶天球心随齿轮微颤泛起淡蓝清辉。站在百米高空俯瞰整座阿斯拉的尖顶与灯火，课业与王都那些纷扰似乎都被高空风吹得很远了。',
  '把折光铜镜微微调低半格，恰好能看清下方星穹图书馆的青瓦飞檐与中庭小径——平时走惯了的校园，从云端望下去倒像一方精致的微缩庭院。',
  '黄昏的高空风带着北境雪峰的清冽气息。转动一圈子午环听完铜齿轻响，便顺手收拢袖口，转身去右阶替晒暖的橘猫挡一会儿风。',
];

const BELLFLOWER_LETTER_NOTES = [
  '掀开压在纸角的青灰小石子，淡蓝信笺上字迹清隽：“五点半的风最柔，若赶在钟声敲响前带一壶薄荷热茶上来，右阶那只橘猫会赏脸蹭你的靴尖。”',
  '石台边的雪瓷瓶里插着几枝刚采的高山风铃草，花瓣在风里微微晃动。旁边的手札夹页里夹了半片干枯枫叶，像是哪位前辈留给后来人的偷闲指南。',
  '端起雪瓷银边茶杯啜了一口尚带余温的薄荷白花茶，热气被风吹散成薄薄一缕。能这样什么也不必操心地吹着晚风、偶尔逗逗猫，正是我最想要的生活。',
  '翻过信笺背面，右下角画了一只圆滚滚的橘猫剪影，旁边批着行小字：“别把鱼干全藏在风衣口袋里，它会顺着香味一路跟到螺旋铁梯口。”',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化黄铜浑天仪黄道刻度环带贴图（无 DOM 自动返回 null） */
function createZodiacBandTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#c7973e');
  bg.addColorStop(0.5, '#f1cf77');
  bg.addColorStop(1.0, '#a67628');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 上下深古铜细线
  g.strokeStyle = '#3b240c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 10); g.lineTo(w, 10);
  g.moveTo(0, h - 10); g.lineTo(w, h - 10);
  g.stroke();

  // 72 等分黄道度刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    g.strokeStyle = major ? '#2a1807' : 'rgba(59, 36, 12, 0.72)';
    g.lineWidth = major ? 2.4 : 1.2;
    const len = major ? 18 : 10;
    g.beginPath();
    g.moveTo(x, 10); g.lineTo(x, 10 + len);
    g.moveTo(x, h - 10); g.lineTo(x, h - 10 - len);
    g.stroke();
  }

  // 十二宫纯几何星象菱标与圆点刻符（零罗马数字与字母）
  g.fillStyle = '#241406';
  g.strokeStyle = '#3b240c';
  g.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const cx = ((i + 0.5) / 12) * w;
    const cy = h * 0.5;
    if (i % 3 === 0) {
      // 四正宫：精雕四角星芒
      g.beginPath();
      g.moveTo(cx, cy - 11);
      g.lineTo(cx + 3.5, cy - 3.5);
      g.lineTo(cx + 11, cy);
      g.lineTo(cx + 3.5, cy + 3.5);
      g.lineTo(cx, cy + 11);
      g.lineTo(cx - 3.5, cy + 3.5);
      g.lineTo(cx - 11, cy);
      g.lineTo(cx - 3.5, cy - 3.5);
      g.closePath();
      g.fill();
    } else if (i % 2 === 0) {
      // 偶宫：实心菱形 + 双小星点
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 7, cy);
      g.lineTo(cx, cy + 8);
      g.lineTo(cx - 7, cy);
      g.closePath();
      g.fill();
    } else {
      // 奇宫：空心双环星印
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化风铃草信笺羊皮纸贴图（淡蓝花饰 + 原神/枫丹风花体书信 + 绯红蜡印，无 DOM 安全返回 null） */
function createBellflowerLetterTex(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 暖象牙信纸底色
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#fbf5e8');
  bg.addColorStop(0.55, '#f3e7cf');
  bg.addColorStop(1.0, '#e8d7b8');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 淡皇家蓝细框线
  g.strokeStyle = 'rgba(22, 88, 235, 0.36)';
  g.lineWidth = 2.4;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineWidth = 1;
  g.strokeRect(20, 20, w - 40, h - 40);

  // 左上角淡蓝风铃草水彩剪影
  g.strokeStyle = '#3b6b59';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(42, 84);
  g.quadraticCurveTo(46, 52, 68, 36);
  g.stroke();
  g.fillStyle = 'rgba(125, 165, 245, 0.78)';
  [[56, 46], [68, 42], [48, 62]].forEach(([fx, fy]) => {
    g.beginPath();
    g.arc(fx, fy, 7, 0, Math.PI * 2);
    g.fill();
  });

  // 隽秀枫丹风手写异世界花体书信（零汉字/英文字母）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(g, 34, 94, w - 68, h - 134, {
      size: 11,
      lineHeight: 19,
      lines: 7,
      color: 'rgba(42, 54, 82, 0.76)',
      titleColor: '#1e3a8a',
      accentColor: '#c59e50',
      seed: 1205,
      withHeader: true,
      withDivider: true,
    });
  } else {
    g.strokeStyle = 'rgba(42, 54, 82, 0.64)';
    g.lineWidth = 1.6;
    for (let row = 0; row < 9; row++) {
      const y = 104 + row * 18;
      const endX = row === 8 ? 148 : 218 - ((row * 17) % 28);
      g.beginPath();
      g.moveTo(36, y);
      for (let x = 44; x <= endX; x += 14) {
        g.lineTo(x, y + Math.sin(x * 0.19 + row) * 2.1);
      }
      g.stroke();
    }
  }

  // 右下绯红蜡印印记
  g.fillStyle = '#9f1d28';
  g.beginPath();
  g.arc(198, 266, 17, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#e5c16b';
  g.lineWidth = 1.8;
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 clocktower.js 中右侧橘猫陶土花盆上粗糙低模的 DodecahedronGeometry 猫薄荷绿球，
 * 原位以精工植物叶簇替换，同时 100% 保留花盆、石阶、毛毯与橘猫！
 */
function hideLowPolyCatmintBall(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'DodecahedronGeometry'
    ) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/* ============================================================================
 * 细致物品景与原著微交互主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_props_layer';

  const hiddenBaseNodes = hideLowPolyCatmintBall(built);
  const updaters = [];

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  // =========================================================================
  // 共享精工材质库（雪瓷石材 × 抛光黄铜 × 深胡桃木 × 冰晶玻璃 × 风铃草紫蓝）
  // =========================================================================
  const mats = {
    snowStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ebf6,
      bumpMap: ashlarBump,
      bumpScale: 0.024,
      roughness: 0.56,
      metalness: 0.06,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fe,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    })),
    brassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4b46c,
      emissive: new THREE.Color(0x261a06),
      emissiveIntensity: 0.08,
      roughness: 0.30,
      metalness: 0.84,
    })),
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa68344,
      roughness: 0.34,
      metalness: 0.82,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c4429,
      roughness: 0.40,
      metalness: 0.82,
    })),
    royalBlueGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    })),
    pottingSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      roughness: 0.96,
      metalness: 0.0,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d278,
      roughness: 0.22,
      metalness: 0.92,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2636,
      roughness: 0.38,
      metalness: 0.86,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1e,
      map: darkWoodTex || null,
      roughness: 0.48,
      metalness: 0.08,
    })),
    iceOrb: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.88,
    })),
    lensGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.24,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    porcelainBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })),
    bellflowerPetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ab7f8,
      emissive: new THREE.Color(0x3b63d6),
      emissiveIntensity: 0.10,
      roughness: 0.52,
      side: THREE.DoubleSide,
    })),
    bellflowerDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b98ec,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b7468,
      roughness: 0.72,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9f1d28,
      roughness: 0.36,
      metalness: 0.08,
    })),
    pebble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a889e,
      roughness: 0.68,
      metalness: 0.06,
    })),
    warmLampGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6dc,
      emissive: new THREE.Color(0xffc96b),
      emissiveIntensity: 1.65,
      roughness: 0.14,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // =========================================================================
  // 0. 精准替换右侧橘猫雪瓷蓝金花盆上的低模十二面体猫薄荷球为精工霜绿叶簇
  // =========================================================================
  const catmintCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'ivy',
    width: 0.42,
    height: 0.34,
    depth: 0.42,
    layers: 6,
    color: 0xcbe8d6,
    swayAmp: 0.042,
    withShadow: false,
    seed: 808,
  });
  catmintCluster.position.set(10.07, 0.70, -1.43);
  group.add(catmintCluster);
  updaters.push((dt, elapsed, env) => {
    catmintCluster.update(elapsed, env);
  });

  // =========================================================================
  // 1. R5 英雄级招牌物 A：阿斯拉观星黄铜浑天仪（雕花大理石八角柱基）+ 独立错开望远镜
  //    浑天仪 (-2.55, 0, 1.40)，望远镜独立外移至 (-4.85, 0, 1.48) 朝向窗外远景雪峰！
  // =========================================================================
  const observatoryGroup = new THREE.Group();
  observatoryGroup.name = 'clocktower_hero_armillary_observatory';
  group.add(observatoryGroup);

  // 1A. 观星黄铜浑天仪本体（升级雕花雪瓷大理石八角柱基 + 精致黄铜刻度环）
  const armillaryRoot = new THREE.Group();
  armillaryRoot.position.set(-2.55, 0, 1.40);
  observatoryGroup.add(armillaryRoot);

  // 柔和冷灰蓝落地接触阴影
  armillaryRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.38,
    y: 0.009,
    color: 0x243452,
  }));

  // 雕花大理石八角柱基（3 阶八角柱础 + 竖棱凹槽八角石柱身 + 八角雕花柱头 + 黄铜线脚箍环）
  const octBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.50, 0.11, 8)), mats.snowStone);
  octBase1.position.y = 0.055;
  octBase1.rotation.y = Math.PI / 8;
  octBase1.castShadow = true;
  octBase1.receiveShadow = true;

  const octBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.43, 0.10, 8)), mats.snowMarble);
  octBase2.position.y = 0.16;
  octBase2.rotation.y = Math.PI / 8;

  const octShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 8)), mats.snowMarble);
  octShaft.position.y = 0.47;
  octShaft.rotation.y = Math.PI / 8;
  octShaft.castShadow = true;
  octShaft.receiveShadow = true;

  const octCap1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.25, 0.11, 8)), mats.snowStone);
  octCap1.position.y = 0.785;
  octCap1.rotation.y = Math.PI / 8;

  const octCap2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.36, 0.07, 8)), mats.snowMarble);
  octCap2.position.y = 0.875;
  octCap2.rotation.y = Math.PI / 8;
  armillaryRoot.add(octBase1, octBase2, octShaft, octCap1, octCap2);

  // 八角柱身 8 条精致垂直雕棱与上下黄铜八角线脚箍
  const octRibGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.50, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(octRibGeo, mats.snowStone);
    rib.position.set(Math.cos(a) * 0.255, 0.47, Math.sin(a) * 0.255);
    armillaryRoot.add(rib);
  }

  const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 8, 8)), mats.brassAged);
  collarLow.rotation.x = Math.PI * 0.5;
  collarLow.rotation.z = Math.PI / 8;
  collarLow.position.y = 0.21;
  const collarMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.016, 8, 8)), mats.gold);
  collarMid.rotation.x = Math.PI * 0.5;
  collarMid.rotation.z = Math.PI / 8;
  collarMid.position.y = 0.725;
  const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.024, 8, 8)), mats.gold);
  collarTop.rotation.x = Math.PI * 0.5;
  collarTop.rotation.z = Math.PI / 8;
  collarTop.position.y = 0.905;
  armillaryRoot.add(collarLow, collarMid, collarTop);

  // 外围水平方位刻度环（高精度 48 段 ExtrudeGeometry 倒角拉丝黄铜环 + 细刻度铆钉）
  const horizonShape = new THREE.Shape();
  horizonShape.absarc(0, 0, 0.76, 0, Math.PI * 2, false);
  const horizonHole = new THREE.Path();
  horizonHole.absarc(0, 0, 0.62, 0, Math.PI * 2, true);
  horizonShape.holes.push(horizonHole);
  const horizonGeo = tracker.geo(new THREE.ExtrudeGeometry(horizonShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 48,
  }));
  horizonGeo.rotateX(Math.PI * 0.5);
  const horizonRing = new THREE.Mesh(horizonGeo, mats.brassBright);
  horizonRing.position.y = 1.60;
  horizonRing.castShadow = true;
  armillaryRoot.add(horizonRing);

  const degTickGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.014, 0.06));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tk = new THREE.Mesh(degTickGeo, mats.bronze);
    tk.position.set(Math.cos(a) * 0.69, 1.612, Math.sin(a) * 0.69);
    tk.rotation.y = -a + Math.PI * 0.5;
    armillaryRoot.add(tk);
  }

  // 4 根优雅弧形支撑臂衔接石座顶(y=0.88)与水平方位环(y=1.58)
  const cradleArcGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.026, 8, 18, Math.PI * 0.5));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(cradleArcGeo, mats.bronze);
    arm.position.set(0, 1.56, 0);
    arm.rotation.y = a;
    arm.rotation.z = -Math.PI * 0.5;
    armillaryRoot.add(arm);

    // 方位环四正点星芒铆钉
    const nail = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    nail.position.set(Math.cos(a) * 0.69, 1.625, Math.sin(a) * 0.69);
    armillaryRoot.add(nail);
  }

  // 多层嵌套斜交运转天球组件（圆心 y = 1.62）
  const sphereCenter = new THREE.Group();
  sphereCenter.position.set(0, 1.62, 0);
  armillaryRoot.add(sphereCenter);

  // 外固定子午环 + 极轴细铜杆 + 极星箭矛
  const meridianRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.58, 0.026, 10, 40)),
    mats.brassBright
  );
  sphereCenter.add(meridianRing);

  const polarAxis = new THREE.Group();
  polarAxis.rotation.z = 0.41; // 23.5° 天球赤道倾角
  sphereCenter.add(polarAxis);

  const axisRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 1.62, 8)), mats.gold);
  const axisTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.16, 4)), mats.gold);
  axisTip.position.y = 0.86;
  const axisFletch = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.brassBright);
  axisFletch.scale.set(1.0, 1.8, 0.45);
  axisFletch.position.y = -0.80;
  polarAxis.add(axisRod, axisTip, axisFletch);

  // 斜交黄道十二宫宽带环（程序化刻度贴图 + 上下鎏金边箍，缓速进动旋转）
  const eclipticPivot = new THREE.Group();
  polarAxis.add(eclipticPivot);

  const zodiacTex = createZodiacBandTex(THREE, tracker);
  const zodiacMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: zodiacTex ? 0xffffff : 0xe5be62,
    map: zodiacTex,
    roughness: 0.28,
    metalness: 0.82,
    side: THREE.DoubleSide,
  }));
  const eclipticBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.50, 0.50, 0.11, 36, 1, true)),
    zodiacMat
  );
  eclipticBand.rotation.x = 0.38;
  const ecRimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.505, 0.014, 8, 36)), mats.gold);
  ecRimA.rotation.x = Math.PI * 0.5 + 0.38;
  ecRimA.position.y = 0.052;
  const ecRimB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.505, 0.014, 8, 36)), mats.gold);
  ecRimB.rotation.x = Math.PI * 0.5 + 0.38;
  ecRimB.position.y = -0.052;
  eclipticPivot.add(eclipticBand, ecRimA, ecRimB);

  // 中层赤道环 + 12 枚黄金星点（反向旋转）
  const innerRingPivot = new THREE.Group();
  polarAxis.add(innerRingPivot);

  const eqRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.020, 8, 32)), mats.brassAged);
  eqRing.rotation.x = Math.PI * 0.5;
  const crossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.016, 8, 28)), mats.gold);
  crossRing.rotation.y = Math.PI * 0.35;
  innerRingPivot.add(eqRing, crossRing);

  const starDotGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dot = new THREE.Mesh(starDotGeo, mats.gold);
    dot.position.set(Math.cos(a) * 0.40, 0, Math.sin(a) * 0.40);
    innerRingPivot.add(dot);
  }

  // 中心悬浮冰晶天球心 + 交互共鸣光晕
  const iceCoreOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 18, 14)), mats.iceOrb);
  const coreRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.012, 8, 24)), mats.gold);
  coreRing.rotation.x = Math.PI * 0.32;
  polarAxis.add(iceCoreOrb, coreRing);

  const astrolabeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astrolabeHalo = new THREE.Sprite(astrolabeHaloMat);
  astrolabeHalo.scale.set(0.85, 0.85, 1);
  sphereCenter.add(astrolabeHalo);

  // 1B. 独立错开摆放的精雕黄铜折射望远镜三脚架（(-4.85, 0, 1.48)，与浑天仪拉距 2.30m，物镜昂首望向窗外远景七峰！）
  const telescopeRoot = new THREE.Group();
  telescopeRoot.position.set(-4.85, 0, 1.48);
  telescopeRoot.rotation.y = Math.PI - 0.30; // +Z 物镜朝向 -Z 窗外阿斯拉远景雪峰与银河！
  observatoryGroup.add(telescopeRoot);

  telescopeRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.18,
    d: 1.18,
    opacity: 0.36,
    y: 0.009,
    color: 0x243452,
  }));

  // 3 根包铜箍胡桃木三脚架腿 + 铜脚尖垫座 + 三向水平拉杆 + 中层黄铜拉环联撑 + 实体黄铜经纬 U 形叉架（消除镜筒悬空！）
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.019, 1.40, 10));
  const legCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.08, 10));
  const legPadGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.038, 0.024, 10));
  const spreaderGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.22, 6));
  spreaderGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const legG = new THREE.Group();
    legG.position.set(0, 1.28, 0);
    legG.rotation.y = a;
    const leg = new THREE.Mesh(legGeo, mats.walnut);
    leg.position.set(0.22, -0.65, 0);
    leg.rotation.z = 0.30;
    leg.castShadow = true;
    const footCap = new THREE.Mesh(legCollarGeo, mats.brassAged);
    footCap.position.set(0.41, -1.24, 0);
    footCap.rotation.z = 0.30;
    const footPad = new THREE.Mesh(legPadGeo, mats.bronze);
    footPad.position.set(0.425, -1.268, 0);
    const midCollar = new THREE.Mesh(legCollarGeo, mats.gold);
    midCollar.position.set(0.21, -0.62, 0);
    midCollar.rotation.z = 0.30;
    const spreader = new THREE.Mesh(spreaderGeo, mats.brassAged);
    spreader.position.set(0.11, -0.62, 0);
    legG.add(leg, footCap, footPad, midCollar, spreader);
    telescopeRoot.add(legG);
  }
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.13, 18)), mats.bronze);
  tripodHub.position.y = 1.28;
  const tripodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 8, 20)), mats.gold);
  tripodCollar.rotation.x = Math.PI * 0.5;
  tripodCollar.position.y = 1.34;
  const tripodCenterPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 14)), mats.brassAged);
  tripodCenterPost.position.y = 1.37;
  // 实体黄铜 U 形叉架（严密连结中心云台柱与镜筒耳轴 y=1.48，彻底消灭望远镜悬空感！）
  const yokeBaseBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.064)), mats.bronze);
  yokeBaseBar.position.y = 1.40;
  const yokeCheekGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.16, 0.060));
  const yokeKnobGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10));
  yokeKnobGeo.rotateZ(Math.PI * 0.5);
  [-0.098, 0.098].forEach((yx) => {
    const ch = new THREE.Mesh(yokeCheekGeo, mats.brassAged);
    ch.position.set(yx, 1.47, 0);
    const kn = new THREE.Mesh(yokeKnobGeo, mats.gold);
    kn.position.set(yx + Math.sign(yx) * 0.036, 1.50, 0);
    telescopeRoot.add(ch, kn);
  });
  const tripodBraceHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.045, 12)), mats.gold);
  tripodBraceHub.position.y = 0.66;
  const tripodBraceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 24)), mats.brassAged);
  tripodBraceRing.rotation.x = Math.PI * 0.5;
  tripodBraceRing.position.y = 0.66;
  const altArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.014, 8, 20, Math.PI)), mats.gold);
  altArc.rotation.y = Math.PI * 0.5;
  altArc.rotation.z = Math.PI;
  altArc.position.y = 1.50;
  telescopeRoot.add(tripodHub, tripodCollar, tripodCenterPost, yokeBaseBar, tripodBraceHub, tripodBraceRing, altArc);

  // LatheGeometry 多段阶梯收口黄铜主镜筒 + 双抱箍寻星镜 + 镀膜物镜（负 X 仰角让 +Z 物镜昂首望向雪峰！）
  const scopePivot = new THREE.Group();
  scopePivot.position.set(0, 1.50, 0);
  scopePivot.rotation.x = -0.30;
  telescopeRoot.add(scopePivot);

  const tubeProfile = [
    new THREE.Vector2(0.024, -0.58),
    new THREE.Vector2(0.038, -0.56),
    new THREE.Vector2(0.038, -0.45),
    new THREE.Vector2(0.052, -0.42),
    new THREE.Vector2(0.062, -0.08),
    new THREE.Vector2(0.076, 0.40),
    new THREE.Vector2(0.092, 0.44),
    new THREE.Vector2(0.094, 0.66),
    new THREE.Vector2(0.080, 0.66),
  ];
  const tubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 20));
  tubeGeo.rotateX(Math.PI * 0.5);
  const mainTube = new THREE.Mesh(tubeGeo, mats.brassBright);
  mainTube.castShadow = true;

  const objLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.078, 18)), mats.lensGlass);
  objLens.position.z = 0.65;
  const finderScope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.016, 0.38, 10)), mats.brassAged);
  finderScope.rotation.x = Math.PI * 0.5;
  finderScope.position.set(0.082, 0.084, 0.04);
  const finderBracketGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.072, 0.024));
  [-0.08, 0.14].forEach((fz) => {
    const fb = new THREE.Mesh(finderBracketGeo, mats.bronze);
    fb.position.set(0.055, 0.058, fz);
    fb.rotation.z = -0.75;
    scopePivot.add(fb);
  });
  const tubeBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.011, 8, 20)), mats.gold);
  tubeBandA.position.z = 0.16;
  const tubeBandB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.011, 8, 20)), mats.gold);
  tubeBandB.position.z = -0.22;
  const focusKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.095, 12)), mats.gold);
  focusKnob.rotation.z = Math.PI * 0.5;
  focusKnob.position.set(0, -0.052, -0.44);
  scopePivot.add(mainTube, objLens, finderScope, tubeBandA, tubeBandB, focusKnob);

  // =========================================================================
  // 2. R5 英雄级招牌物 B：法式弯腿雕花细腿风铃草信笺茶桌（位置 3.25, 0, -1.65）
  //    纤细 S 形法式弯腿雕花细腿 + 鎏金滚边椭圆雪瓷大理石桌面 + 观星手札 + 风铃草信笺与暖茶
  // =========================================================================
  const tableRoot = new THREE.Group();
  tableRoot.name = 'clocktower_hero_bellflower_table';
  tableRoot.position.set(3.25, 0, -1.65);
  tableRoot.rotation.y = -0.22;
  group.add(tableRoot);

  // 柔和冷灰蓝落地接触阴影
  tableRoot.add(H.createContactShadowDecal(tracker, {
    w: 1.78,
    d: 1.18,
    opacity: 0.36,
    y: 0.009,
    shape: 'oval',
    color: 0x243452,
  }));

  // 2a. 比例精校的椭圆雪瓷大理石桌面 + 鎏金双线滚边 + 4 根饱满优雅法式 S 形弯腿（对照 1.65m 主角去细铁丝玩具感！）
  const tHalfW = 0.78;
  const tHalfD = 0.43;
  const tHeight = 0.86;
  const tableContour = new THREE.Shape();
  tableContour.absellipse(0, 0, tHalfW, tHalfD, 0, Math.PI * 2, false, 0);

  const tableTopGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 36,
  }));
  tableTopGeo.rotateX(Math.PI * 0.5);
  const tableTop = new THREE.Mesh(tableTopGeo, mats.snowMarble);
  tableTop.position.y = tHeight - 0.014;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableRoot.add(tableTop);

  // 桌面边缘纤细鎏金镶边与精致法式弧形桌裙
  const rimPts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    rimPts.push(new THREE.Vector3(Math.cos(a) * (tHalfW + 0.014), tHeight - 0.036, Math.sin(a) * (tHalfD + 0.014)));
  }
  const goldRimTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 48, 0.014, 8, true)),
    mats.gold
  );
  tableRoot.add(goldRimTube);

  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(tableContour, {
    depth: 0.074,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 32,
  }));
  apronGeo.rotateX(Math.PI * 0.5);
  const tableApron = new THREE.Mesh(apronGeo, mats.snowStone);
  tableApron.scale.set(0.91, 1.0, 0.88);
  tableApron.position.y = tHeight - 0.056;
  tableRoot.add(tableApron);

  // 桌裙前后中心法式雕花金徽章
  [-1, 1].forEach((sz) => {
    const medal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    medal.scale.set(1.35, 0.88, 0.45);
    medal.position.set(0, tHeight - 0.104, sz * tHalfD * 0.88);
    tableRoot.add(medal);
  });

  // 4 根优雅饱满法式 S 形弯腿（Cabriole Legs，增粗至 0.033 告别细针感！）+ 腿顶雕花涡卷 + 膝部金花饰 + 鎏金脚套
  const cabCorners = [
    [-0.53, -0.26],
    [ 0.53, -0.26],
    [-0.53,  0.26],
    [ 0.53,  0.26],
  ];
  const kneeMedallionGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  const topScrollGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.034, 0.08, 12));
  const sabotGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.072, 12));
  for (let i = 0; i < cabCorners.length; i++) {
    const [cx, cz] = cabCorners[i];
    const cabCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.94, tHeight - 0.062, cz * 0.94),
      new THREE.Vector3(cx * 1.12, tHeight - 0.23,  cz * 1.14), // 优雅外弓弯膝
      new THREE.Vector3(cx * 0.95, tHeight * 0.46,  cz * 0.95), // 纤细收腰
      new THREE.Vector3(cx * 1.02, 0.16,            cz * 1.02),
      new THREE.Vector3(cx * 1.08, 0.02,            cz * 1.08), // 外撇法式脚尖
    ]);
    const legMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cabCurve, 22, 0.033, 12, false)),
      mats.snowMarble
    );
    legMesh.castShadow = true;
    const topScroll = new THREE.Mesh(topScrollGeo, mats.snowStone);
    topScroll.position.set(cx * 0.96, tHeight - 0.10, cz * 0.96);
    const kneeGold = new THREE.Mesh(kneeMedallionGeo, mats.gold);
    kneeGold.scale.set(0.85, 1.35, 0.85);
    kneeGold.position.set(cx * 1.15, tHeight - 0.22, cz * 1.17);
    const sabot = new THREE.Mesh(sabotGeo, mats.gold);
    sabot.position.set(cx * 1.08, 0.036, cz * 1.08);
    tableRoot.add(legMesh, topScroll, kneeGold, sabot);

    // 优雅弧形下联撑汇向桌下中心
    const stretcherCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.99, 0.22, cz * 0.99),
      new THREE.Vector3(cx * 0.48, 0.26, cz * 0.42),
      new THREE.Vector3(0, 0.23, 0),
    ]);
    const strMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stretcherCurve, 14, 0.015, 8, false)),
      mats.brassAged
    );
    tableRoot.add(strMesh);
  }

  // 下联撑中央迷你车旋黄铜花饰尖瓮
  const finialUrn = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.038, 0.02),
      new THREE.Vector2(0.052, 0.065),
      new THREE.Vector2(0.024, 0.115),
      new THREE.Vector2(0.002, 0.165),
    ], 12)),
    mats.gold
  );
  finialUrn.position.set(0, 0.22, 0);
  tableRoot.add(finialUrn);

  const surfaceY = tHeight + 0.002;

  // 2b. 石台左侧：风中微翻的观星手札典籍（比例精校至 0.76 对齐 1.65m 主角尺度！）
  const tableBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 14,
    withShadow: true,
  });
  tableBooks.position.set(-0.46, surfaceY, 0.06);
  tableBooks.rotation.y = 0.14;
  tableRoot.add(tableBooks);
  updaters.push((dt, elapsed) => {
    tableBooks.update(elapsed);
  });

  // 2c. 石台中央：风铃草信笺 + 绯红蜡封 + 压纸圆鹅卵石 + 雪瓷小瓶风铃草花束
  const letterGroup = new THREE.Group();
  letterGroup.position.set(0.05, surfaceY, 0.08);
  tableRoot.add(letterGroup);

  const letterTex = createBellflowerLetterTex(THREE, tracker, H);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: letterTex ? 0xffffff : 0xf6ebd4,
    map: letterTex,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));

  // 底层叠放信纸
  const bottomSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.30)), letterMat);
  bottomSheet.rotation.x = -Math.PI * 0.5;
  bottomSheet.rotation.z = -0.18;
  bottomSheet.position.set(-0.02, 0.004, 0.01);
  letterGroup.add(bottomSheet);

  // 上层在微风中轻颤翘角的风铃草信笺
  const topLetterGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30, 6, 8));
  topLetterGeo.rotateX(-Math.PI * 0.5);
  const topLetterMesh = new THREE.Mesh(topLetterGeo, letterMat);
  topLetterMesh.position.set(0.01, 0.010, -0.01);
  topLetterMesh.rotation.y = 0.12;
  letterGroup.add(topLetterMesh);
  const letterPosAttr = topLetterGeo.attributes.position;
  const letterRestY = new Float32Array(letterPosAttr.count);
  for (let i = 0; i < letterPosAttr.count; i++) {
    letterRestY[i] = letterPosAttr.getY(i);
  }

  // 立体绯红火漆蜡封 + 压住信角的温润青灰鹅卵石
  const waxDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.012, 12)), mats.waxSeal);
  waxDisc.position.set(0.075, 0.016, 0.085);
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 12, 10)), mats.pebble);
  paperweight.scale.set(1.25, 0.62, 0.96);
  paperweight.position.set(-0.068, 0.028, -0.085);
  paperweight.castShadow = true;
  letterGroup.add(waxDisc, paperweight);

  // 雪瓷小花瓶（LatheGeometry）+ 5 枝高山淡紫蓝风铃草垂钟花束
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-0.08, 0, -0.22);
  letterGroup.add(bottleGroup);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.062, 0.13),
    new THREE.Vector2(0.026, 0.19),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.026, 0.232),
  ];
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 16)), mats.porcelainBottle);
  bottleMesh.castShadow = true;
  const bottleGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.004, 6, 16)), mats.gold);
  bottleGoldNeck.rotation.x = Math.PI * 0.5;
  bottleGoldNeck.position.y = 0.20;
  bottleGroup.add(bottleMesh, bottleGoldNeck);

  const bellFlowerBouquet = new THREE.Group();
  bellFlowerBouquet.position.y = 0.21;
  bottleGroup.add(bellFlowerBouquet);

  const bellCupGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.046, 7, 1, true));
  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0045, 0.22, 5));
  const stemSpecs = [
    { rx: 0.18, rz: -0.22, h: 1.05, col: 0 },
    { rx: -0.15, rz: 0.26, h: 0.96, col: 1 },
    { rx: 0.24, rz: 0.14, h: 0.88, col: 0 },
    { rx: -0.22, rz: -0.18, h: 0.92, col: 1 },
    { rx: 0.05, rz: 0.06, h: 1.12, col: 0 },
  ];
  for (let i = 0; i < stemSpecs.length; i++) {
    const ss = stemSpecs[i];
    const st = new THREE.Group();
    st.rotation.set(ss.rx, i * 1.25, ss.rz);
    const stemMesh = new THREE.Mesh(stemGeo, mats.frostStem);
    stemMesh.scale.y = ss.h;
    stemMesh.position.y = 0.11 * ss.h;
    st.add(stemMesh);

    // 每枝悬垂 2 朵钟形淡紫蓝风铃草小花
    [0.16 * ss.h, 0.22 * ss.h].forEach((by, bi) => {
      const bell = new THREE.Mesh(bellCupGeo, ss.col === 0 ? mats.bellflowerPetal : mats.bellflowerDeep);
      bell.position.set(bi === 0 ? 0.022 : -0.016, by, 0.012);
      bell.rotation.z = bi === 0 ? -0.45 : 0.35;
      st.add(bell);
    });
    bellFlowerBouquet.add(st);
  }

  // 2d. 石台右侧：热气袅袅的雪瓷银边暖茶保温壶杯组（比例精校至 0.95 完美契合 1.65m 主角尺度！）
  const tableTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  tableTeaSet.position.set(0.45, surfaceY, 0.02);
  tableTeaSet.rotation.y = -0.24;
  tableRoot.add(tableTeaSet);
  updaters.push((dt, elapsed) => {
    tableTeaSet.update(elapsed);
  });

  // 2e. 石台左后角精巧黄铜防风桌灯（无 PointLight，新增 4 根纤细黄铜防风笼柱与暖光玻璃）
  const deskLamp = new THREE.Group();
  deskLamp.position.set(-0.56, surfaceY, -0.22);
  const dlBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.095, 0.045, 14)), mats.bronze);
  dlBase.position.y = 0.022;
  const dlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.056, 0.19, 8)), mats.warmLampGlass);
  dlGlass.position.y = 0.135;
  const dlRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.20, 5));
  for (let ri = 0; ri < 4; ri++) {
    const ra = (ri / 4) * Math.PI * 2 + Math.PI * 0.25;
    const dlRib = new THREE.Mesh(dlRibGeo, mats.brassAged);
    dlRib.position.set(Math.cos(ra) * 0.064, 0.135, Math.sin(ra) * 0.064);
    deskLamp.add(dlRib);
  }
  const dlCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.086, 0.082, 8)), mats.brassAged);
  dlCap.position.y = 0.268;
  const dlRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.006, 6, 12)), mats.gold);
  dlRing.position.y = 0.326;
  deskLamp.add(dlBase, dlGlass, dlCap, dlRing);
  tableRoot.add(deskLamp);

  // 石台阅读微交互暖金柔光精灵
  const letterGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const letterGlow = new THREE.Sprite(letterGlowMat);
  letterGlow.position.set(0.06, surfaceY + 0.36, 0.06);
  letterGlow.scale.set(1.25, 1.05, 1);
  tableRoot.add(letterGlow);

  // =========================================================================
  // 3. R5 优雅古铜雕花壁灯 × 2（平贴背面雪瓷大扶壁平整石墙面 x = ±8.15, y = 3.55, z = -4.58，
  //    稳居内侧附壁圆柱 ±7.35 与皇家蓝垂旗 ±9.4 中间，零半截穿柱、零挡风向标！）
  // =========================================================================
  const lanternPosts = [];
  const wallSconceSpecs = [
    { x: -8.15, y: 3.55, z: -4.58, side: -1 },
    { x:  8.15, y: 3.55, z: -4.58, side:  1 },
  ];
  const sconceBackGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.52, 0.06));
  const sconceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.155, 0.115, 0.34, 6));
  const sconceCapGeo = tracker.geo(new THREE.ConeGeometry(0.19, 0.18, 6));
  const sconceBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.075, 0.10, 6));

  for (let i = 0; i < wallSconceSpecs.length; i++) {
    const ws = wallSconceSpecs[i];
    const sconce = new THREE.Group();
    sconce.position.set(ws.x, ws.y, ws.z);

    const plate = new THREE.Mesh(sconceBackGeo, mats.bronze);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.08, 0.03),
      new THREE.Vector3(0, -0.14, 0.24),
      new THREE.Vector3(0, 0.02, 0.42),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.024, 8, false)), mats.brassAged);
    const lBase = new THREE.Mesh(sconceBaseGeo, mats.bronze);
    lBase.position.set(0, 0.05, 0.42);
    const lGlass = new THREE.Mesh(sconceGlassGeo, mats.warmLampGlass);
    lGlass.position.set(0, 0.26, 0.42);
    const lCap = new THREE.Mesh(sconceCapGeo, mats.brassAged);
    lCap.position.set(0, 0.51, 0.42);
    const lTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
    lTip.position.set(0, 0.62, 0.42);
    sconce.add(plate, arm, lBase, lGlass, lCap, lTip);

    let ptLight = null;
    if (!isSoftware) {
      ptLight = new THREE.PointLight(0xffd486, 1.35, 11.5, 1.75);
      ptLight.position.set(0, 0.26, 0.52);
      sconce.add(ptLight);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd78c,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.26, 0.46);
    halo.scale.set(1.18, 1.18, 1);
    sconce.add(halo);

    group.add(sconce);
    lanternPosts.push({
      update(elapsed, env) {
        const df = env ? (env.duskFactor || 0.5) : 0.5;
        const nf = env ? (env.nightFactor || 0) : 0;
        const breath = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + i * 1.9);
        if (ptLight) ptLight.intensity = (0.75 + df * 0.72 + nf * 1.15) * breath;
        haloMat.opacity = (0.16 + df * 0.16 + nf * 0.24) * breath;
      },
    });
  }

  // =========================================================================
  // 4. R6 雪瓷蓝金雕花花盆绿植 × 4（彻底删除石板地上所有无盆无土的「发霉灌木球」与杂乱灰石纸屑！）
  // =========================================================================
  const foliageClusters = [];
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.34, 0.62),
    new THREE.Vector2(0.29, 0.64),
    new THREE.Vector2(0.27, 0.56),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 24));
  const urnBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.305, 0.255, 0.11, 24, 1, true));
  const urnGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 8, 28));
  const urnGoldBaseGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 8, 24));
  const urnSoilGeo = tracker.geo(new THREE.CircleGeometry(0.275, 20));
  const urnHandleGeo = tracker.geo(new THREE.TorusGeometry(0.075, 0.015, 8, 14, Math.PI));

  const planterSpecs = [
    // 外移脱离螺旋铁梯石亭前柱 (-11.55,-0.55) 与 (-14.85,-0.55) 达 0.70m+，彻底消除花盆穿爆石柱！
    { x: -10.85, z: -0.45, style: 'frostBloom', color: 0xe6f2ff, seed: 601 },
    { x: -15.55, z: -0.45, style: 'frostBloom', color: 0xe2eeff, seed: 613 },
    { x: -11.45, z:  2.55, style: 'ivy',        color: 0xd0e8dc, seed: 631 },
    { x:  11.45, z:  2.55, style: 'frostBloom', color: 0xe6f2ff, seed: 641 },
  ];

  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const potGroup = new THREE.Group();
    potGroup.position.set(ps.x, 0, ps.z);

    // 柔和冷灰蓝接地阴影
    potGroup.add(H.createContactShadowDecal(tracker, {
      w: 0.92,
      d: 0.92,
      opacity: 0.36,
      y: 0.009,
      color: 0x243452,
    }));

    const urn = new THREE.Mesh(urnGeo, mats.snowMarble);
    urn.castShadow = true;
    urn.receiveShadow = true;
    const blueBand = new THREE.Mesh(urnBlueBandGeo, mats.royalBlueGlaze);
    blueBand.position.y = 0.44;
    const rimGold = new THREE.Mesh(urnGoldRimGeo, mats.gold);
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.position.y = 0.62;
    const baseGold = new THREE.Mesh(urnGoldBaseGeo, mats.gold);
    baseGold.rotation.x = Math.PI * 0.5;
    baseGold.position.y = 0.07;
    const soil = new THREE.Mesh(urnSoilGeo, mats.pottingSoil);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.57;

    // 左右优雅鎏金花盆耳环
    [-1, 1].forEach((side) => {
      const hdl = new THREE.Mesh(urnHandleGeo, mats.gold);
      hdl.position.set(side * 0.31, 0.48, 0);
      hdl.rotation.z = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      potGroup.add(hdl);
    });

    const flora = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 0.58,
      height: 0.52,
      depth: 0.58,
      layers: 6,
      seed: ps.seed,
      color: ps.color,
      swayAmp: 0.042,
      withShadow: false,
    });
    flora.position.set(0, 0.54, 0);
    potGroup.add(urn, blueBand, rimGold, baseGold, soil, flora);
    group.add(potGroup);
    foliageClusters.push(flora);
  }

  // 清扫石板地面所有杂乱灰石块与纸屑，保持雪瓷大理石拼花广场极致洁净！
  const scatterClusters = [];

  // =========================================================================
  // 5. R7 高空斜穿塔拱的晚霞金 × 星河蓝体积流光微尘（H.createSunbeamDustMotes × 3）
  // =========================================================================
  const dustMotes = [];
  const moteSpecs = [
    { x: 0.0,  y: 3.6, z: -1.6, w: 7.4, h: 5.2, d: 4.2, count: isSoftware ? 34 : 68, seed: 811 },
    { x: -2.9, y: 2.3, z: 1.3,  w: 3.8, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 823 },
    { x: 4.6,  y: 2.4, z: -1.4, w: 4.4, h: 3.6, d: 3.2, count: isSoftware ? 24 : 48, seed: 829 },
  ];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xffe4a0, 0xffc97d, 0x93c5fd, 0xe0f2fe],
      size: 21,
      opacity: 0.68,
      speed: 0.30,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（带 H.createFloorMarker，间距 >= 2.45m）
  // =========================================================================
  const state = {
    astrolabeIdx: 0,
    astrolabeBoost: 0,
    letterIdx: 0,
    letterPulse: 0,
  };

  const interactDefs = [
    {
      id: 'armillary_astrolabe',
      label: '观星黄铜浑天仪',
      prompt: '按 [E] 转动观星黄铜浑天仪 · 眺望七座雪峰',
      x: -2.45,
      z: 1.05,
      radius: 1.65,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = ASTROLABE_NOTES[state.astrolabeIdx % ASTROLABE_NOTES.length];
        state.astrolabeIdx++;
        state.astrolabeBoost = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.65, y: 1.85, z: 1.55 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'bellflower_letter_table',
      label: '风铃草信笺石台',
      prompt: '按 [E] 拾读石台上压着风铃草的信笺',
      x: 3.15,
      z: -0.95,
      radius: 1.65,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = BELLFLOWER_LETTER_NOTES[state.letterIdx % BELLFLOWER_LETTER_NOTES.length];
        state.letterIdx++;
        state.letterPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.0, x: 3.25, y: 1.25, z: -1.65 });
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
      opacity: 0.18,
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
  // 逐帧动态更新（零每帧 GC 对象分配）
  // =========================================================================
  let astroSpin = 0;
  let frameTick = 0;
  const lampEnv = { sunFactor: 0.35, duskFactor: 0.65, nightFactor: 0, windStrength: 0.35 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || lampEnv;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.35;
    const duskF = e.duskFactor ?? 0.65;
    const nightF = e.nightFactor ?? 0;

    lampEnv.sunFactor = e.sunFactor ?? 0.35;
    lampEnv.duskFactor = Math.max(duskF, 0.32);
    lampEnv.nightFactor = nightF;
    lampEnv.windStrength = wind;

    // 1. 观星黄铜浑天仪双轴精密缓速进动 + 交互冰晶星芒脉冲
    if (state.astrolabeBoost > 0.001) {
      state.astrolabeBoost = Math.max(0, state.astrolabeBoost - safeDt * 0.42);
    }
    const boostWave = state.astrolabeBoost > 0.001 ? Math.sin(state.astrolabeBoost * Math.PI) : 0;
    astroSpin += (0.28 + boostWave * 2.2) * safeDt;
    eclipticPivot.rotation.y = astroSpin;
    innerRingPivot.rotation.y = -astroSpin * 1.45;
    innerRingPivot.rotation.x = Math.sin(t * 0.42) * 0.16;
    coreRing.rotation.z = t * 0.85;
    mats.iceOrb.emissiveIntensity = 0.44 + nightF * 0.32 + duskF * 0.18 + boostWave * 1.25;
    astrolabeHaloMat.opacity = Math.min(0.85, (0.18 + duskF * 0.10 + nightF * 0.20 + boostWave * 0.56) * (0.9 + 0.1 * Math.sin(t * 2.2)));
    const haloScale = 0.82 + boostWave * 0.58;
    astrolabeHalo.scale.set(haloScale, haloScale, 1);

    // 2. 风铃草信笺纸角微颤 + 雪瓷花束轻曳 + 防风桌灯暖光呼吸 + 交互光晕
    if (!isSoftware || (frameTick & 1) === 0) {
      const flutterAmp = 0.012 + wind * 0.022 + state.letterPulse * 0.018;
      for (let i = 0; i < letterPosAttr.count; i++) {
        const lx = letterPosAttr.getX(i);
        const lz = letterPosAttr.getZ(i);
        // 压石位于左上 (-0.068, -0.085)，右下自由纸角随风轻掀
        const freeDist = Math.max(0, (lx + 0.08) * 2.8 + (lz + 0.10) * 2.2);
        const lift = Math.max(0, freeDist) * (0.35 + 0.65 * Math.sin(t * (2.6 + wind * 2.8) + lx * 8.0)) * flutterAmp;
        letterPosAttr.setY(i, letterRestY[i] + lift);
      }
      letterPosAttr.needsUpdate = true;
    }

    bellFlowerBouquet.rotation.z = Math.sin(t * (1.9 + wind * 2.2)) * (0.04 + wind * 0.06);
    bellFlowerBouquet.rotation.x = Math.cos(t * 1.4) * (0.025 + wind * 0.04);
    mats.warmLampGlass.emissiveIntensity = 1.25 + duskF * 0.65 + nightF * 1.05 + Math.sin(t * 5.2) * 0.12;

    if (state.letterPulse > 0.001) {
      state.letterPulse = Math.max(0, state.letterPulse - safeDt * 0.65);
      const lp = Math.sin(state.letterPulse * Math.PI);
      letterGlowMat.opacity = lp * 0.46;
      const sc = 1.15 + (1.0 - state.letterPulse) * 0.42;
      letterGlow.scale.set(sc, sc * 0.84, 1);
    } else if (letterGlowMat.opacity > 0) {
      letterGlowMat.opacity = 0;
    }

    // 3. 抗风铜灯柱、风铃草蕨簇、地面枫叶信纸散落、高空体积光尘、茶雾书页与微交互地标
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(t + i * 0.85, lampEnv);
    }
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(t, e);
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

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenBaseNodes.length; i++) {
      const item = hiddenBaseNodes[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenBaseNodes.length = 0;
    updaters.length = 0;
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
