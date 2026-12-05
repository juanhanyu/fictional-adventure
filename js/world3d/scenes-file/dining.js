(function(global){
'use strict';
/**
 * dining.js — 场景 #5：公爵府 · 贵族宴会餐厅（对标《药神的宴会》华贵名场面）
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D World Scene
 *
 * 严格遵循 5 阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 */

const SCENE_META = {
  id: 'dining',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.4, fov: 36, lookY: 2.1, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '药神赠礼·鎏金秘药瓶翠绿琥珀治愈光环与草药光尘',
    '银质多头烛台12支蜡烛连锁波浪共鸣点火',
  ],
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, playSfx } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_dining';

  // 安全克隆共享贴图并设置独立平铺，避免污染全局贴图库
  function cloneRepeat(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链 PBR 通道装填（绝不污染共享贴图，缺失时优雅降级）
  function safePbr(kind, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeat(nSrc, rx, ry);
      const rTex = cloneRepeat(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeat(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.024 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  }

  // 安全 LatheGeometry 构造器（严格防零半径/重复点导致 NaN 法线）
  function makeSafeLathe(pairs, segments = 16) {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(0.002, Number(pairs[i][0]) || 0.002);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  }

  // 程序化绘制皇家蓝鎏金织锦桌旗贴图（雪瓷冰莲与双道香槟金滚边）
  function makeRoyalBlueRunnerTex() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, '#0f2c7a');
    bg.addColorStop(0.5, '#1646b8');
    bg.addColorStop(1, '#0f2c7a');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 128);

    // 锦缎暗纹菱格
    g.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    g.lineWidth = 1.5;
    for (let x = -128; x < 640; x += 32) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 128, 128); g.stroke();
      g.beginPath(); g.moveTo(x + 128, 0); g.lineTo(x, 128); g.stroke();
    }
    // 双道香槟金织金边线与回纹
    g.fillStyle = '#ecc973';
    g.fillRect(0, 6, 512, 7);
    g.fillRect(0, 115, 512, 7);
    g.fillStyle = '#c99b42';
    g.fillRect(0, 17, 512, 2.5);
    g.fillRect(0, 108.5, 512, 2.5);

    // 中轴雪瓷冰莲鎏金纹章阵列
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = 64;
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = '#f3d485';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, -28); g.lineTo(28, 0); g.lineTo(0, 28); g.lineTo(-28, 0);
      g.closePath();
      g.stroke();
      g.fillStyle = 'rgba(232, 199, 118, 0.72)';
      for (let p = 0; p < 8; p++) {
        g.save();
        g.rotate((p * Math.PI) / 4);
        g.beginPath();
        g.moveTo(0, -20); g.lineTo(4, -5); g.lineTo(0, 0); g.lineTo(-4, -5);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.fillStyle = '#e0f2fe';
      g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(5, 1);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制华贵鎏金双语门牌贴图
  function makePlaqueTex(cnTitle, enTitle, bgHex = '#4a1620', borderHex = '#e8c776') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, bgHex);
    grad.addColorStop(0.5, '#2b0d14');
    grad.addColorStop(1, bgHex);
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 160);

    g.strokeStyle = borderHex;
    g.lineWidth = 8;
    g.strokeRect(8, 8, 496, 144);
    g.lineWidth = 2.5;
    g.strokeRect(18, 18, 476, 124);

    // 四角菱形金钉
    g.fillStyle = borderHex;
    [[26, 26], [486, 26], [26, 134], [486, 134]].forEach(([x, y]) => {
      g.beginPath();
      g.moveTo(x, y - 6);
      g.lineTo(x + 6, y);
      g.lineTo(x, y + 6);
      g.lineTo(x - 6, y);
      g.closePath();
      g.fill();
    });

    g.fillStyle = '#fff5dc';
    g.font = 'bold 42px "Noto Serif SC", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(cnTitle, 256, 68);

    g.fillStyle = borderHex;
    g.font = '600 22px Georgia, serif';
    g.fillText(enTitle, 256, 114);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制巴依家族锦缎挂毯纹理（补强后墙右翼的仪式厚度）
  function makeTapestryTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#5a1220');
    bg.addColorStop(0.5, '#7f1d28');
    bg.addColorStop(1, '#440d18');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 384);

    g.strokeStyle = '#e8c776';
    g.lineWidth = 10;
    g.strokeRect(14, 14, 228, 356);
    g.lineWidth = 3;
    g.strokeRect(28, 28, 200, 328);

    // 维斯特利亚雪瓷冰莲与金穗纹章
    g.save();
    g.translate(128, 178);
    g.strokeStyle = '#f4d98d';
    g.fillStyle = 'rgba(241, 245, 251, 0.22)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -82);
    g.lineTo(54, -22);
    g.lineTo(42, 58);
    g.lineTo(0, 88);
    g.lineTo(-42, 58);
    g.lineTo(-54, -22);
    g.closePath();
    g.fill();
    g.stroke();

    // 中心星芒
    g.fillStyle = '#fde68a';
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i * Math.PI) / 4);
      g.beginPath();
      g.moveTo(0, -48);
      g.lineTo(8, -10);
      g.lineTo(0, 0);
      g.lineTo(-8, -10);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享 PBR 材质调色盘（深醇酒红 + 抛光红木 + 皇家蓝金 + 鎏金香槟 + 雪瓷柔白 + 翡翠琥珀）
  // =========================================================================
  const darkWoodMap = cloneRepeat(worldTex?.woodPlanks?.('dark')?.map, 7, 3);
  const marbleFloorMap = cloneRepeat(texLib?.marble?.map, 6, 3);
  const marbleFloorNorm = cloneRepeat(texLib?.marble?.normalMap || worldTex?.normals?.marble, 6, 3);
  const marbleFloorRough = cloneRepeat(texLib?.marble?.roughnessMap || worldTex?.roughness?.marble, 6, 3);
  const marblePillarMap = cloneRepeat(texLib?.marble?.map, 1, 2.5);
  const damaskMap = cloneRepeat(worldTex?.damaskWallpaper?.('#efe6d8', '#d5c1a1'), 9, 2.6);
  const damaskSideMap = cloneRepeat(worldTex?.damaskWallpaper?.('#efe6d8', '#d5c1a1'), 3.2, 2.6);
  const carpetMap = cloneRepeat(worldTex?.royalCarpet?.('#731926', '#ecc973'), 2.4, 1.2);
  const blueGoldRunnerTex = makeRoyalBlueRunnerTex();

  const matFloorWood = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodMap ? { map: darkWoodMap } : {}),
    ...safePbr('walnut', 7, 3, 0.72),
    color: 0x704133,
    roughness: 0.38,
    metalness: 0.08,
  }));
  const matMarbleFloor = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleFloorMap ? { map: marbleFloorMap } : {}),
    ...(marbleFloorNorm ? { normalMap: marbleFloorNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(marbleFloorRough ? { roughnessMap: marbleFloorRough } : {}),
    color: 0xf1f5fb,
    roughness: 0.28,
    metalness: 0.06,
  }));
  const matMarbleTrim = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marblePillarMap ? { map: marblePillarMap } : {}),
    ...safePbr('marble', 1.5, 2.5, 0.65),
    color: 0xf4f7fc,
    roughness: 0.34,
    metalness: 0.08,
  }));
  const matVaultStone = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marblePillarMap ? { map: marblePillarMap } : {}),
    ...safePbr('ashlar', 2.4, 2.4, 0.72),
    color: 0xebe6db,
    roughness: 0.48,
    metalness: 0.06,
  }));
  const matMahogany = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.5, 2.0, 0.68),
    color: 0x5c241e,
    roughness: 0.36,
    metalness: 0.1,
  }));
  const matMahoganyDark = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.2, 1.8, 0.75),
    color: 0x3b1612,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const matDamaskBack = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskMap ? { map: damaskMap } : {}),
    ...safePbr('tapestry', 8, 2.4, 0.55),
    color: 0xf5ebd8,
    roughness: 0.74,
    metalness: 0.04,
  }));
  const matDamaskSide = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskSideMap ? { map: damaskSideMap } : {}),
    ...safePbr('tapestry', 3.2, 2.4, 0.55),
    color: 0xf2e7d2,
    roughness: 0.74,
    metalness: 0.04,
  }));
  const matGold = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.22),
    color: 0xe8c776,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const matBrass = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.28),
    color: 0xd49c48,
    roughness: 0.3,
    metalness: 0.86,
  }));
  const matSilver = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.16),
    color: 0xe9eef6,
    roughness: 0.16,
    metalness: 0.94,
  }));
  const matVelvetCrimson = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.48),
    color: 0x7f1d28,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const matVelvetDeep = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.48),
    color: 0x5c111b,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const matVelvetRoyalBlue = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.52),
    color: 0x1644ad,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const matBlueGoldRunner = tracker.mat(new THREE.MeshStandardMaterial({
    map: blueGoldRunnerTex,
    ...safePbr('tapestry', 6, 1.2, 0.45),
    roughness: 0.72,
    metalness: 0.14,
  }));
  const matSilkCloth = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 6, 2, 0.22),
    color: 0xf6f8fc,
    roughness: 0.62,
    metalness: 0.02,
  }));
  const matPorcelain = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5f8fd,
    roughness: 0.16,
    metalness: 0.06,
  }));
  const matCrystal = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    roughness: 0.06,
    metalness: 0.05,
    transmission: 0.55,
    transparent: true,
    opacity: 0.76,
    clearcoat: 1.0,
  }));
  const matWine = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x6b0f26,
    emissive: 0x2a040e,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88,
  }));

  // =========================================================================
  // 阶段 1（精制）：完整无穿帮的贵族宴会厅建筑壳体、地板拼花、藻井天花与窗外透视盒
  // =========================================================================
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const BACK_Z = -5.1;
  const FRONT_Z = 4.6;
  const HALL_D = FRONT_Z - BACK_Z;

  // 1.1 双拼地板（深胡桃抛光木基底 + 外周雪瓷大理石镶框 + 绯红金边宴会大地毯）
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(HALL_W, HALL_D)), matFloorWood);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, (BACK_Z + FRONT_Z) * 0.5);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // 雪瓷大理石外围镶边拼接带
  const marbleStripGeoX = tracker.geo(new THREE.PlaneGeometry(HALL_W - 0.6, 1.35));
  const marbleBackStrip = new THREE.Mesh(marbleStripGeoX, matMarbleFloor);
  marbleBackStrip.rotation.x = -Math.PI * 0.5;
  marbleBackStrip.position.set(0, 0.008, BACK_Z + 0.75);
  marbleBackStrip.receiveShadow = true;
  const marbleFrontStrip = marbleBackStrip.clone();
  marbleFrontStrip.position.z = FRONT_Z - 0.95;
  group.add(marbleBackStrip, marbleFrontStrip);

  const marbleStripGeoZ = tracker.geo(new THREE.PlaneGeometry(1.75, HALL_D - 2.6));
  [-HALL_W * 0.5 + 0.95, HALL_W * 0.5 - 0.95].forEach((mx) => {
    const s = new THREE.Mesh(marbleStripGeoZ, matMarbleFloor);
    s.rotation.x = -Math.PI * 0.5;
    s.position.set(mx, 0.008, (BACK_Z + FRONT_Z) * 0.5);
    s.receiveShadow = true;
    group.add(s);
  });

  // 镶嵌黄铜分隔压条
  const brassFloorLineX = tracker.geo(new THREE.BoxGeometry(HALL_W - 2.8, 0.016, 0.06));
  [BACK_Z + 1.44, FRONT_Z - 1.64].forEach((bz) => {
    const bar = new THREE.Mesh(brassFloorLineX, matGold);
    bar.position.set(0, 0.01, bz);
    group.add(bar);
  });

  // 绯红金边超大宴会地毯（覆盖长桌与整个走道中心） + 四周流苏金边
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetMap,
    roughness: 0.88,
    metalness: 0.06,
  }));
  const carpetW = 20.6;
  const carpetD = 5.9;
  const carpetZ = -0.35;
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(carpetW, 0.028, carpetD)), carpetMat);
  mainCarpet.position.set(0, 0.014, carpetZ);
  mainCarpet.receiveShadow = true;
  group.add(mainCarpet);

  // 地毯两侧金色短流苏排饰
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.012, 0.04));
  for (let i = 0; i < 42; i++) {
    const fz = carpetZ - carpetD * 0.48 + (i / 41) * carpetD * 0.96;
    const fL = new THREE.Mesh(fringeGeo, matGold);
    fL.position.set(-carpetW * 0.5 - 0.09, 0.012, fz);
    const fR = new THREE.Mesh(fringeGeo, matGold);
    fR.position.set(carpetW * 0.5 + 0.09, 0.012, fz);
    group.add(fL, fR);
  }

  // 通往正中花园侧门的纵贯红毯迎宾引道
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneRepeat(worldTex.royalCarpet('#731926', '#ecc973'), 0.6, 0.8),
    roughness: 0.88,
  }));
  const gardenRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.026, 2.2)), runnerMat);
  gardenRunner.position.set(0, 0.015, -4.1);
  gardenRunner.receiveShadow = true;
  group.add(gardenRunner);

  // 1.2 后墙、西墙、东墙架构（3D 立体凹框雕花护墙板 + 齿饰古典檐口 + 上部酒金锦缎壁纸）
  // 后墙在正中花园门 (x: -1.25 ~ +1.25, y: 0 ~ 4.4) 处真正掏空留洞，严格保留主墙体尺寸供 far.js 探针识别
  const dadoRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.12));

  function buildWallSegment(xCenter, width, yBottom, height, zPos, rotY, isSide = false) {
    const wg = new THREE.Group();
    const wall = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, height, 0.24)),
      isSide ? matDamaskSide : matDamaskBack
    );
    wall.position.set(0, yBottom + height * 0.5, 0);
    wall.receiveShadow = true;
    wg.add(wall);

    // 3D 多层凹框线脚护墙板（仅对从地面起建的墙段生成）
    if (yBottom < 0.1) {
      const dadoH = Math.min(1.74, height);
      const dado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.02, dadoH, 0.28)), matMahogany);
      dado.position.set(0, dadoH * 0.5, 0.03);
      dado.receiveShadow = true;
      wg.add(dado);

      // 每格护墙板精雕：凸起四边红木外框 + 立体鎏金内珠线 + 深凹红木心板 + 四角浮雕菱花钉
      const panels = Math.max(1, Math.floor(width / 1.75));
      const pw = (width - 0.44) / panels;
      const frameThick = 0.09;
      const boxW = Math.max(0.45, pw * 0.82);
      const boxH = 1.06;
      const frameHGeo = tracker.geo(new THREE.BoxGeometry(boxW, frameThick, 0.068));
      const frameVGeo = tracker.geo(new THREE.BoxGeometry(frameThick, boxH - frameThick * 2, 0.068));
      const goldHGeo = tracker.geo(new THREE.BoxGeometry(boxW - frameThick * 1.4, 0.024, 0.052));
      const goldVGeo = tracker.geo(new THREE.BoxGeometry(0.024, boxH - frameThick * 1.6, 0.052));
      const recessGeo = tracker.geo(new THREE.BoxGeometry(boxW - frameThick * 2.1, boxH - frameThick * 2.1, 0.026));
      const centerBossGeo = tracker.geo(new THREE.BoxGeometry((boxW - frameThick * 2.1) * 0.62, (boxH - frameThick * 2.1) * 0.56, 0.044));

      for (let i = 0; i < panels; i++) {
        const px = -width * 0.5 + 0.22 + (i + 0.5) * pw;
        const cy = 0.94;
        // 凹槽底板 + 中央微凸雕花芯板（真 3D 凹凸双层次）
        const recess = new THREE.Mesh(recessGeo, matMahoganyDark);
        recess.position.set(px, cy, 0.175);
        const centerBoss = new THREE.Mesh(centerBossGeo, matMahogany);
        centerBoss.position.set(px, cy, 0.188);
        wg.add(recess, centerBoss);

        // 四边立体凸起外框线脚
        const fTop = new THREE.Mesh(frameHGeo, matMahogany);
        fTop.position.set(px, cy + boxH * 0.5 - frameThick * 0.5, 0.196);
        const fBot = new THREE.Mesh(frameHGeo, matMahogany);
        fBot.position.set(px, cy - boxH * 0.5 + frameThick * 0.5, 0.196);
        const fL = new THREE.Mesh(frameVGeo, matMahogany);
        fL.position.set(px - boxW * 0.5 + frameThick * 0.5, cy, 0.196);
        const fR = new THREE.Mesh(frameVGeo, matMahogany);
        fR.position.set(px + boxW * 0.5 - frameThick * 0.5, cy, 0.196);
        wg.add(fTop, fBot, fL, fR);

        // 内圈四边鎏金细线脚
        const gTop = new THREE.Mesh(goldHGeo, matGold);
        gTop.position.set(px, cy + boxH * 0.5 - frameThick - 0.014, 0.192);
        const gBot = new THREE.Mesh(goldHGeo, matGold);
        gBot.position.set(px, cy - boxH * 0.5 + frameThick + 0.014, 0.192);
        const gL = new THREE.Mesh(goldVGeo, matGold);
        gL.position.set(px - boxW * 0.5 + frameThick + 0.014, cy, 0.192);
        const gR = new THREE.Mesh(goldVGeo, matGold);
        gR.position.set(px + boxW * 0.5 - frameThick - 0.014, cy, 0.192);
        wg.add(gTop, gBot, gL, gR);

        // 四角菱形金玫瑰铆花
        const rx = boxW * 0.5 - frameThick * 0.55;
        const ry = boxH * 0.5 - frameThick * 0.55;
        [[-rx, ry], [rx, ry], [-rx, -ry], [rx, -ry]].forEach(([ox, oy]) => {
          const ros = new THREE.Mesh(dadoRosetteGeo, matGold);
          ros.scale.set(1, 1, 0.45);
          ros.position.set(px + ox, cy + oy, 0.232);
          wg.add(ros);
        });
      }

      // 三阶古典踢脚线（底石座 + 红木基座 + 鎏金收口线）
      const plinthStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.14, 0.4)), matMarbleTrim);
      plinthStone.position.set(0, 0.07, 0.07);
      const baseBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.18, 0.35)), matMahoganyDark);
      baseBoard.position.set(0, 0.22, 0.06);
      const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.05, 0.04, 0.37)), matGold);
      baseBead.position.set(0, 0.32, 0.065);

      // 双阶凸出护墙板腰线帽檐（Chair Rail）
      const railLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.09, 0.38)), matMahoganyDark);
      railLower.position.set(0, dadoH - 0.02, 0.07);
      const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.08, 0.44)), matMahogany);
      railCap.position.set(0, dadoH + 0.06, 0.1);
      const railGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.036, 0.46)), matGold);
      railGold.position.set(0, dadoH + 0.11, 0.11);
      wg.add(plinthStone, baseBoard, baseBead, railLower, railCap, railGold);
    }

    // 顶部多阶雕花檐口 + 古典齿饰阵列（Dentil Cornice）
    if (yBottom + height >= HALL_H - 0.2) {
      const corniceCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.22, 0.56)), matMarbleTrim);
      corniceCrown.position.set(0, HALL_H - 0.11, 0.18);
      const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.16, 0.44)), matVaultStone);
      corniceMid.position.set(0, HALL_H - 0.3, 0.13);
      const goldTrimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.055, 0.58)), matGold);
      goldTrimTop.position.set(0, HALL_H - 0.22, 0.2);
      const goldTrimBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.055, 0.46)), matGold);
      goldTrimBot.position.set(0, HALL_H - 0.4, 0.15);
      wg.add(corniceCrown, corniceMid, goldTrimTop, goldTrimBot);

      const dentilCount = Math.max(2, Math.floor(width / 0.36));
      for (let d = 0; d < dentilCount; d++) {
        const dx = -width * 0.5 + 0.18 + (d / Math.max(1, dentilCount - 1)) * Math.max(0.1, width - 0.36);
        const dent = new THREE.Mesh(dentilGeo, matMarbleTrim);
        dent.position.set(dx, HALL_H - 0.3, 0.36);
        wg.add(dent);
      }
    }

    wg.position.set(xCenter, 0, zPos);
    wg.rotation.y = rotY;
    group.add(wg);
  }

  // 后墙分为左段、右段与中门门楣上段，中门开口 width = 2.5m, height = 4.4m
  buildWallSegment(-8.425, 14.35, 0, HALL_H, BACK_Z, 0, false);
  buildWallSegment(8.425, 14.35, 0, HALL_H, BACK_Z, 0, false);
  buildWallSegment(0, 2.5, 4.4, HALL_H - 4.4, BACK_Z, 0, false);

  // 西墙与东墙
  buildWallSegment(-HALL_W * 0.5, HALL_D, 0, HALL_H, (BACK_Z + FRONT_Z) * 0.5, Math.PI * 0.5, true);
  buildWallSegment(HALL_W * 0.5, HALL_D, 0, HALL_H, (BACK_Z + FRONT_Z) * 0.5, -Math.PI * 0.5, true);

  // 1.3 镀金藻井天花板 + Gloucester 风格立体哥特肋拱穹顶线脚
  const ceilBase = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(HALL_W + 0.4, HALL_D + 0.4)), matMahoganyDark);
  ceilBase.rotation.x = Math.PI * 0.5;
  ceilBase.position.set(0, HALL_H, (BACK_Z + FRONT_Z) * 0.5);
  group.add(ceilBase);

  // 纵横藻井大梁与鎏金镶槽
  const cofferCols = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];
  cofferCols.forEach((bx) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.38, HALL_D)), matMahogany);
    beam.position.set(bx, HALL_H - 0.19, (BACK_Z + FRONT_Z) * 0.5);
    const beamGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.06, HALL_D)), matGold);
    beamGold.position.set(bx, HALL_H - 0.39, (BACK_Z + FRONT_Z) * 0.5);
    group.add(beam, beamGold);
  });
  [-4.4, -1.4, 1.6, 4.1].forEach((bz) => {
    const cross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(HALL_W, 0.34, 0.36)), matMahogany);
    cross.position.set(0, HALL_H - 0.17, bz);
    const crossGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(HALL_W, 0.06, 0.4)), matGold);
    crossGold.position.set(0, HALL_H - 0.35, bz);
    group.add(cross, crossGold);
  });

  // 藻井天花中心香槟象牙凹板 + 立体鎏金阶梯凹框线脚
  const ceilInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('plaster', 2, 2, 0.42),
    color: 0xe6dac5,
    roughness: 0.62,
  }));
  const vaultBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 1));
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.036, 8, 18));

  for (let i = 0; i < cofferCols.length - 1; i++) {
    const cx = (cofferCols[i] + cofferCols[i + 1]) * 0.5;
    const cw = Math.max(1.2, cofferCols[i + 1] - cofferCols[i] - 0.72);
    [-2.9, 0.1, 2.85].forEach((cz) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(cw, 2.35)), ceilInsetMat);
      panel.rotation.x = Math.PI * 0.5;
      panel.position.set(cx, HALL_H - 0.04, cz);
      group.add(panel);
    });
  }

  // 立体哥特交叉肋拱与拱心花结（自每根柱头生发横向肋拱 + X形斜交叉肋拱，营造大教堂宫殿穹顶韵律）
  const vaultZStart = BACK_Z + 0.32;
  const vaultZMid = -0.35;
  const vaultZFront = FRONT_Z - 0.25;
  const springY = HALL_H - 1.38;
  const apexY = HALL_H - 0.34;

  // 横向主石肋拱（每根后墙壁柱沿 Z 轴拱起跨越天花）
  cofferCols.forEach((px) => {
    const transCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, springY, vaultZStart),
      new THREE.Vector3(px, apexY - 0.34, vaultZStart + 1.45),
      new THREE.Vector3(px, apexY - 0.04, vaultZMid),
      new THREE.Vector3(px, apexY - 0.34, vaultZFront - 1.45),
      new THREE.Vector3(px, springY, vaultZFront),
    ]);
    const mainRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(transCurve, 22, 0.115, 8, false)), matVaultStone);
    group.add(mainRib);
    // 肋拱底缘双道纤细鎏金装饰线脚
    [-0.095, 0.095].forEach((ox) => {
      const goldCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px + ox, springY - 0.02, vaultZStart),
        new THREE.Vector3(px + ox, apexY - 0.42, vaultZStart + 1.45),
        new THREE.Vector3(px + ox, apexY - 0.13, vaultZMid),
        new THREE.Vector3(px + ox, apexY - 0.42, vaultZFront - 1.45),
        new THREE.Vector3(px + ox, springY - 0.02, vaultZFront),
      ]);
      const gRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldCurve, 18, 0.028, 6, false)), matGold);
      group.add(gRib);
    });
  });

  // 跨间 X 形交叉对角肋拱 + 中心鎏金雕花拱心石花结（Bosses）+ 后墙连拱壁肋
  for (let i = 0; i < cofferCols.length - 1; i++) {
    const x0 = cofferCols[i];
    const x1 = cofferCols[i + 1];
    const xm = (x0 + x1) * 0.5;
    const span = x1 - x0;
    if (span < 2.2) continue;

    // 两条斜交对角石肋在跨间中央 (xm, apexY - 0.05, vaultZMid) 交汇
    [
      [new THREE.Vector3(x0, springY, vaultZStart), new THREE.Vector3(xm, apexY - 0.04, vaultZMid), new THREE.Vector3(x1, springY, vaultZFront)],
      [new THREE.Vector3(x1, springY, vaultZStart), new THREE.Vector3(xm, apexY - 0.04, vaultZMid), new THREE.Vector3(x0, springY, vaultZFront)],
    ].forEach((pts) => {
      const mid1 = pts[0].clone().lerp(pts[1], 0.5); mid1.y = apexY - 0.38;
      const mid2 = pts[1].clone().lerp(pts[2], 0.5); mid2.y = apexY - 0.38;
      const diagCurve = new THREE.CatmullRomCurve3([pts[0], mid1, pts[1], mid2, pts[2]]);
      const diagRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagCurve, 22, 0.072, 7, false)), matVaultStone);
      group.add(diagRib);
    });

    // 肋拱交汇处雕花鎏金拱心花结（Vault Boss）
    const bossRing = new THREE.Mesh(vaultBossRingGeo, matGold);
    bossRing.rotation.x = Math.PI * 0.5;
    bossRing.position.set(xm, apexY - 0.08, vaultZMid);
    const bossCore = new THREE.Mesh(vaultBossGeo, matGold);
    bossCore.scale.set(1, 0.55, 1);
    bossCore.position.set(xm, apexY - 0.14, vaultZMid);
    group.add(bossRing, bossCore);

    // 贴后墙顶部柱间优雅哥特尖拱壁肋（Wall Arcade Rib，位于高窗上方檐下）
    const wallArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, springY + 0.06, vaultZStart + 0.05),
      new THREE.Vector3(x0 + span * 0.24, HALL_H - 0.68, vaultZStart + 0.1),
      new THREE.Vector3(xm, HALL_H - 0.44, vaultZStart + 0.12),
      new THREE.Vector3(x1 - span * 0.24, HALL_H - 0.68, vaultZStart + 0.1),
      new THREE.Vector3(x1, springY + 0.06, vaultZStart + 0.05),
    ]);
    const wallArchRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wallArchCurve, 18, 0.075, 7, false)), matMarbleTrim);
    const wallArchGold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wallArchCurve, 16, 0.032, 6, false)), matGold);
    wallArchGold.position.z = 0.05;
    group.add(wallArchRib, wallArchGold);
  }

  // 后墙哥特簇柱 / 凹槽古典柱列阵 + Lathe 柱头柱础（避开三扇高窗、花园正门与银器酒柜）
  const shaftH = HALL_H - 1.98;
  const plinthGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.48, 0.76));
  const plinthCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.1, 0.68));
  // Lathe 阿提卡古典三环柱础（Torus - Scotia - Torus）
  const atticBaseGeo = makeSafeLathe([
    [0.37, 0.0],
    [0.37, 0.07],
    [0.33, 0.11],
    [0.36, 0.16],
    [0.29, 0.22],
    [0.32, 0.28],
    [0.265, 0.34],
  ], 18);
  // 中央凹槽古典主柱（16 棱细密柱身）+ 4 根环抱哥特细附柱（Clustered Colonnettes）
  const flutedMainGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.255, shaftH, 16));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, shaftH, 10));
  const shaftBandGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.032, 8, 20));
  // Lathe 科林斯/哥特喇叭形钟状柱头
  const capitalBellGeo = makeSafeLathe([
    [0.225, 0.0],
    [0.255, 0.06],
    [0.23, 0.13],
    [0.275, 0.26],
    [0.355, 0.42],
    [0.39, 0.52],
    [0.33, 0.56],
  ], 18);
  const abacusGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.16, 0.78));
  const abacusSubGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.1, 0.68));
  const acanthusLeafGeo = tracker.geo(new THREE.ConeGeometry(0.082, 0.26, 5));
  const capRingGeo = tracker.geo(new THREE.TorusGeometry(0.245, 0.038, 8, 18));

  function addPilaster(x, z) {
    const pg = new THREE.Group();
    const plinth = new THREE.Mesh(plinthGeo, matVaultStone);
    plinth.position.y = 0.24;
    const plinthCap = new THREE.Mesh(plinthCapGeo, matMarbleTrim);
    plinthCap.position.y = 0.53;
    const atticBase = new THREE.Mesh(atticBaseGeo, matMarbleTrim);
    atticBase.position.y = 0.58;

    const shaftStartY = 0.92;
    const mainShaft = new THREE.Mesh(flutedMainGeo, matMarbleTrim);
    mainShaft.position.y = shaftStartY + shaftH * 0.5;
    mainShaft.castShadow = true;
    mainShaft.receiveShadow = true;
    pg.add(plinth, plinthCap, atticBase, mainShaft);

    // 4 根哥特簇柱环抱细附柱 + 柱间金饰凹槽竖筋
    const colAngles = [Math.PI * 0.18, Math.PI * 0.5, Math.PI * 0.82, -Math.PI * 0.18, -Math.PI * 0.82];
    colAngles.forEach((ang, idx) => {
      const rOff = idx === 1 ? 0.235 : 0.225;
      const col = new THREE.Mesh(colonnetteGeo, idx === 1 ? matMarbleTrim : matVaultStone);
      col.position.set(Math.cos(ang) * rOff, shaftStartY + shaftH * 0.5, Math.sin(ang) * rOff);
      pg.add(col);
    });

    // 中腰与上下三道鎏金束柱箍环（Gothic Shaft Rings）
    [shaftStartY + 0.08, shaftStartY + shaftH * 0.42, shaftStartY + shaftH - 0.06].forEach((ry) => {
      const band = new THREE.Mesh(shaftBandGeo, matGold);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry;
      pg.add(band);
    });

    // Lathe 钟状柱头 + 环绕雕花毛莨叶瓣 + 双层顶板
    const capY = shaftStartY + shaftH;
    const capBell = new THREE.Mesh(capitalBellGeo, matMarbleTrim);
    capBell.position.y = capY;
    const capRing = new THREE.Mesh(capRingGeo, matGold);
    capRing.rotation.x = Math.PI * 0.5;
    capRing.position.y = capY + 0.04;
    pg.add(capBell, capRing);

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(acanthusLeafGeo, k % 2 === 0 ? matGold : matMarbleTrim);
      leaf.position.set(Math.cos(a) * 0.29, capY + 0.24, Math.sin(a) * 0.29);
      leaf.rotation.set(Math.sin(a) * 0.35, -a, -Math.cos(a) * 0.35);
      pg.add(leaf);
    }

    const abSub = new THREE.Mesh(abacusSubGeo, matVaultStone);
    abSub.position.y = capY + 0.59;
    const abTop = new THREE.Mesh(abacusGeo, matMarbleTrim);
    abTop.position.y = capY + 0.72;
    const abGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.045, 0.8)), matGold);
    abGold.position.y = capY + 0.65;
    pg.add(abSub, abTop, abGold);

    if (typeof H?.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, 1.35, 1.15, 0.32);
      sh.position.set(0, 0.009, 0.08);
      pg.add(sh);
    }

    pg.position.set(x, 0, z);
    group.add(pg);
  }
  cofferCols.forEach((px) => addPilaster(px, BACK_Z + 0.32));

  // 1.4 门外玫瑰庭院远景透视盒（含实时昼夜渐变自定义 GLSL 着色器天幕！）
  const gardenDiorama = new THREE.Group();
  const skyBoxMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopCol: { value: new THREE.Color(0x28325f) },
      uHorCol: { value: new THREE.Color(0xffb574) },
      uFlash: { value: 0 },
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
      uniform vec3 uTopCol;
      uniform vec3 uHorCol;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uHorCol, uTopCol, smoothstep(0.08, 0.92, vUv.y));
        float cloud = 0.5 + 0.5 * sin(vUv.x * 11.0 + uTime * 0.25) * cos(vUv.y * 7.0 - uTime * 0.14);
        col = mix(col, col + vec3(0.14, 0.11, 0.1), cloud * 0.25 * smoothstep(0.2, 0.8, vUv.y));
        col += vec3(0.8, 0.88, 1.0) * uFlash * 0.75;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const gardenSkyPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.4, 6.2)), skyBoxMat);
  gardenSkyPlane.position.set(0, 2.9, BACK_Z - 3.6);
  gardenDiorama.add(gardenSkyPlane);

  // 庭院远景地面、白石栏杆、玫瑰花拱与暖灯剪影
  const extGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(8.4, 3.8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a4534, roughness: 0.9 }))
  );
  extGround.rotation.x = -Math.PI * 0.5;
  extGround.position.set(0, 0.01, BACK_Z - 1.9);
  gardenDiorama.add(extGround);

  const extRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.14, 0.22)), matMarbleTrim);
  extRail.position.set(0, 0.95, BACK_Z - 2.3);
  gardenDiorama.add(extRail);
  for (let i = -4; i <= 4; i++) {
    const bal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 0.9, 8)), matMarbleTrim);
    bal.position.set(i * 0.62, 0.45, BACK_Z - 2.3);
    gardenDiorama.add(bal);
  }
  const roseArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.55, 0.14, 8, 20, Math.PI)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 }))
  );
  roseArch.position.set(0, 2.1, BACK_Z - 1.75);
  gardenDiorama.add(roseArch);
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0x4c0519,
    emissiveIntensity: 0.35,
    roughness: 0.65,
  }));
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI;
    const bloom = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.14, 0)), roseBloomMat);
    bloom.position.set(Math.cos(a) * 1.55, 2.1 + Math.sin(a) * 1.55, BACK_Z - 1.68);
    gardenDiorama.add(bloom);
  }
  const extLantern = H.createStoneLantern(tracker, { height: 1.5, color: 0xffd27d, withLight: false });
  extLantern.group.position.set(1.75, 0, BACK_Z - 2.5);
  gardenDiorama.add(extLantern.group);
  group.add(gardenDiorama);

  // =========================================================================
  // 1.5 4 个权威出口独立雕花 3D 门扉与定制门牌（零重叠）
  // =========================================================================
  const doorGlowMats = [];

  function buildOrnateDoor({
    x, z, rotY, width, height, leafColor, trimMat, glowColor,
    cnTitle, enTitle, style = 'arch', plaqueBg = '#4a1620',
  }) {
    const dg = new THREE.Group();
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: leafColor,
      roughness: 0.36,
      metalness: 0.14,
    }));

    // 两侧立柱与过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, height + 0.2, 0.38));
    const jL = new THREE.Mesh(jambGeo, trimMat);
    jL.position.set(-width * 0.5 - 0.12, (height + 0.2) * 0.5, 0.08);
    const jR = jL.clone();
    jR.position.x = width * 0.5 + 0.12;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.72, 0.34, 0.48)), trimMat);
    lintel.position.set(0, height + 0.22, 0.12);
    dg.add(jL, jR, lintel);

    if (style === 'garden') {
      // 玫瑰庭院彩窗玻璃双开门（半透明晶窗可望见庭院远景）
      const frameMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1f3632, roughness: 0.38, metalness: 0.65 }));
      const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xd1fae5,
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.24,
        roughness: 0.1,
        transparent: true,
        opacity: 0.34,
      }));
      doorGlowMats.push({ mat: glassMat, base: 0.24 });

      [-1, 1].forEach((side) => {
        const panelW = width * 0.47;
        const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(panelW - 0.16, height - 0.85)), glassMat);
        pane.position.set(side * (width * 0.25), height * 0.56, 0.04);
        const kick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW, 0.72, 0.12)), frameMat);
        kick.position.set(side * (width * 0.25), 0.36, 0.05);
        const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, height, 0.12)), frameMat);
        stile.position.set(side * 0.06, height * 0.5, 0.06);
        const handle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), matGold);
        handle.position.set(side * 0.18, 1.35, 0.16);
        dg.add(pane, kick, stile, handle);
        // 铁艺窗格横棂
        for (let r = 1; r <= 3; r++) {
          const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW, 0.05, 0.1)), frameMat);
          bar.position.set(side * (width * 0.25), 0.8 + r * 0.85, 0.06);
          dg.add(bar);
        }
      });
      // 拱门玫瑰藤饰
      const archCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.52, 0.12, 8, 20, Math.PI)), matGold);
      archCrown.position.set(0, height + 0.18, 0.18);
      dg.add(archCrown);
    } else {
      // 实木双开门扇 + 鎏金雕花嵌框 + 门缝暖透光条
      const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.52,
      }));
      doorGlowMats.push({ mat: glowMat, base: 0.52, isBasic: true });
      const seamGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.08, height - 0.16)), glowMat);
      seamGlow.position.set(0, height * 0.5, 0.09);
      dg.add(seamGlow);

      [-1, 1].forEach((side) => {
        const lw = width * 0.47;
        const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw, height, 0.14)), leafMat);
        leaf.position.set(side * (width * 0.25), height * 0.5, 0.04);
        const trimBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw * 0.72, height * 0.36, 0.05)), matGold);
        trimBox.position.set(side * (width * 0.25), height * 0.68, 0.11);
        const inset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw * 0.62, height * 0.3, 0.06)), leafMat);
        inset.position.set(side * (width * 0.25), height * 0.68, 0.12);
        const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.02, 8, 12)), matGold);
        handle.position.set(side * 0.16, 1.38, 0.16);
        dg.add(leaf, trimBox, inset, handle);

        if (style === 'kitchen') {
          // 东侧厨房推拉双门特色：圆形黄铜舷窗（内透炉火橙光）与黄铜防撞踢脚板
          const portholeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.045, 8, 18)), matBrass);
          portholeRim.position.set(side * (width * 0.25), 2.18, 0.13);
          const portholeGlass = new THREE.Mesh(
            tracker.geo(new THREE.CircleGeometry(0.22, 16)),
            tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffb357 }))
          );
          portholeGlass.position.set(side * (width * 0.25), 2.18, 0.12);
          const kickPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw - 0.06, 0.52, 0.04)), matBrass);
          kickPlate.position.set(side * (width * 0.25), 0.3, 0.12);
          dg.add(portholeRim, portholeGlass, kickPlate);
        }
      });

      if (style === 'arch') {
        // 西前起居室暖金雕花半圆拱门
        const fanlight = new THREE.Mesh(
          tracker.geo(new THREE.CircleGeometry(width * 0.5, 20, 0, Math.PI)),
          tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.72 }))
        );
        fanlight.position.set(0, height + 0.15, 0.08);
        const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.52, 0.14, 10, 22, Math.PI)), matGold);
        archRim.position.set(0, height + 0.15, 0.14);
        dg.add(fanlight, archRim);
      } else if (style === 'pediment') {
        // 西后绯金画廊古典三角山花门楣
        const ped = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.72, 0.72, 3)), matGold);
        ped.rotation.y = Math.PI * 0.5;
        ped.scale.set(0.24, 1, 1.35);
        ped.position.set(0, height + 0.7, 0.18);
        dg.add(ped);
      }
    }

    // 定制鎏金双语门牌
    const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: makePlaqueTex(cnTitle, enTitle, plaqueBg),
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.35,
    }));
    const plaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.52, 0.08)), plaqueMat);
    plaque.position.set(0, height + (style === 'arch' ? 1.38 : 0.92), 0.24);
    dg.add(plaque);

    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;
    group.add(dg);
  }

  // 建造全部 4 扇独立门扉
  buildOrnateDoor({
    x: -HALL_W * 0.5 + 0.15, z: 1.1, rotY: Math.PI * 0.5,
    width: 1.9, height: 3.45, leafColor: 0x6b2b20, trimMat: matGold, glowColor: 0xfde68a,
    cnTitle: '阳光起居室', enTitle: 'SUNLIT PARLOR', style: 'arch', plaqueBg: '#5a2318',
  });
  buildOrnateDoor({
    x: -HALL_W * 0.5 + 0.15, z: -1.4, rotY: Math.PI * 0.5,
    width: 1.9, height: 3.55, leafColor: 0x5c1a24, trimMat: matMarbleTrim, glowColor: 0x93c5fd,
    cnTitle: '祖先画廊长廊', enTitle: 'ANCESTOR HALLWAY', style: 'pediment', plaqueBg: '#23284a',
  });
  buildOrnateDoor({
    x: 0.0, z: BACK_Z + 0.08, rotY: 0,
    width: 2.35, height: 4.15, leafColor: 0x224034, trimMat: matMarbleTrim, glowColor: 0x6ee7b7,
    cnTitle: '雪瓷玫瑰花园', enTitle: 'ROSE GARDEN', style: 'garden', plaqueBg: '#123c2f',
  });
  buildOrnateDoor({
    x: HALL_W * 0.5 - 0.15, z: 0.3, rotY: -Math.PI * 0.5,
    width: 2.15, height: 3.5, leafColor: 0x6e351c, trimMat: matBrass, glowColor: 0xfb923c,
    cnTitle: '暖炉大厨房', enTitle: 'GRAND KITCHEN', style: 'kitchen', plaqueBg: '#5c2814',
  });

  // =========================================================================
  // 阶段 2（再精细化）：华贵长宴餐桌、12把餐椅、12支银烛台、秘药小瓶、吊灯、酒柜、壁龛与彩窗
  // =========================================================================

  // 2.1 三扇巴依王国礼仪彩绘玻璃高窗（避开正中 x=0 花园门）+ 丝绒垂褶窗帘
  const windowDefs = [
    { x: -8.0, theme: 'emerald', angleZ: 0.24 },
    { x: -3.7, theme: 'crimson', angleZ: 0.16 },
    { x: 6.9, theme: 'cobalt', angleZ: -0.2 },
  ];
  const gothicWindows = [];
  const windowLightPools = [];

  windowDefs.forEach((wd) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.25,
      height: 5.35,
      theme: wd.theme,
      shaft: true,
      shaftAngleX: 0.46,
      shaftAngleZ: wd.angleZ,
      frameColor: 0xe6e0d4,
    });
    win.group.position.set(wd.x, 4.45, BACK_Z + 0.18);
    group.add(win.group);
    gothicWindows.push({ handle: win, theme: wd.theme });

    // 窗帘鎏金挂杆与两侧酒红丝绒垂褶长帘（含金流苏束带）
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 3.15, 8)), matGold);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(wd.x, 7.55, BACK_Z + 0.42);
    group.add(rod);
    [-1.58, 1.58].forEach((fx) => {
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 10)), matGold);
      finial.position.set(wd.x + fx, 7.55, BACK_Z + 0.42);
      group.add(finial);
    });

    [-1, 1].forEach((side) => {
      const drapeUpper = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 3.8, 10)),
        matVelvetCrimson
      );
      drapeUpper.position.set(wd.x + side * 1.24, 5.65, BACK_Z + 0.42);
      drapeUpper.scale.set(1.2, 1, 0.58);
      const drapeLower = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.16, 0.32, 3.4, 10)),
        matVelvetDeep
      );
      drapeLower.position.set(wd.x + side * 1.32, 2.15, BACK_Z + 0.44);
      drapeLower.scale.set(1.15, 1, 0.62);
      const tieback = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.2, 0.038, 8, 14)), matGold);
      tieback.rotation.x = Math.PI * 0.5;
      tieback.position.set(wd.x + side * 1.28, 3.82, BACK_Z + 0.44);
      group.add(drapeUpper, drapeLower, tieback);
    });

    // 地面彩窗透光晕斑（随彩窗激亮与昼夜动态呼吸）
    const poolCol = wd.theme === 'emerald' ? 0x34d399 : wd.theme === 'crimson' ? 0xfb923c : 0x60a5fa;
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: poolCol,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 4.6)), poolMat);
    pool.rotation.x = -Math.PI * 0.5;
    pool.position.set(wd.x + wd.angleZ * 3.2, 0.032, -1.6);
    group.add(pool);
    windowLightPools.push({ mat: poolMat, baseCol: poolCol });
  });

  // 后墙右中段 (x = 3.55) 挂放公爵府纹章绯红锦缎挂毯 + 鎏金挂杆
  const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: makeTapestryTex(),
    roughness: 0.78,
    metalness: 0.08,
  }));
  const tapestry = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.9, 2.85)), tapestryMat);
  tapestry.position.set(3.5, 4.45, BACK_Z + 0.2);
  const tapRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8)), matGold);
  tapRod.rotation.z = Math.PI * 0.5;
  tapRod.position.set(3.5, 5.95, BACK_Z + 0.24);
  group.add(tapestry, tapRod);

  // 2.2 两盏大型华丽水晶枝形吊灯 + 多层水晶棱镜垂饰（共享几何体复用，零显存浪费）
  const chandeliers = [];
  const crystalRings = [];
  const chandCanopyGeo = tracker.geo(new THREE.CylinderGeometry(0.45, 0.62, 0.18, 16));
  const chandSubRingGeos = [1.52, 1.02, 0.54].map((rad) => tracker.geo(new THREE.TorusGeometry(rad, 0.024, 6, 24)));
  const chandDropGeos = [0.085, 0.075, 0.065].map((sz) => tracker.geo(new THREE.OctahedronGeometry(sz, 0)));
  const chandCenterDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.2, 0));

  [-4.2, 4.2].forEach((cx, idx) => {
    const ch = H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true });
    ch.group.position.set(cx, 6.75, -1.25);

    // 吊灯天花鎏金花盘
    const canopy = new THREE.Mesh(chandCanopyGeo, matGold);
    canopy.position.y = 1.62;
    ch.group.add(canopy);

    // 额外叠加三层多面切割水晶棱镜垂饰环与中央泪滴主晶坠
    const ringGroup = new THREE.Group();
    [1.52, 1.02, 0.54].forEach((rad, ri) => {
      const count = ri === 0 ? 18 : ri === 1 ? 12 : 8;
      const yOff = -0.22 - ri * 0.24;
      const subRing = new THREE.Mesh(chandSubRingGeos[ri], matGold);
      subRing.rotation.x = Math.PI * 0.5;
      subRing.position.y = yOff + 0.12;
      ringGroup.add(subRing);

      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const drop = new THREE.Mesh(chandDropGeos[ri], matCrystal);
        drop.scale.set(0.75, 1.65, 0.75);
        drop.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
        ringGroup.add(drop);
      }
    });
    const centerDrop = new THREE.Mesh(chandCenterDropGeo, matCrystal);
    centerDrop.scale.set(0.85, 1.7, 0.85);
    centerDrop.position.y = -1.05;
    ringGroup.add(centerDrop);

    const haloSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe29a,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    haloSp.scale.set(5.4, 5.4, 1);
    haloSp.position.y = -0.2;
    ch.group.add(ringGroup, haloSp);
    group.add(ch.group);
    chandeliers.push({ handle: ch, halo: haloSp.material, idx });
    crystalRings.push(ringGroup);
  });

  // 2.3 华贵长宴红木餐桌（x: -6.2 ~ +6.8, 中心 x = +0.3, z = -1.42, 深度 1.24m）
  // 精确留出 garden spawn (0, -0.6) 与 portal (0, -2.2) 的安全净空，绝不穿模！
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.42;
  const TABLE_W = 13.0;
  const TABLE_D = 1.24;
  const TABLE_H = 0.86;

  const tableGroup = new THREE.Group();
  tableGroup.position.set(TABLE_CX, 0, TABLE_CZ);
  group.add(tableGroup);

  // 雕花红木桌板（双阶斜角线脚桌沿）+ 精雕凹格鎏金卷草桌围（Carved Apron Frieze）
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W, 0.085, TABLE_D)), matMahogany);
  tableTop.position.y = TABLE_H - 0.042;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableEdgeLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.08, 0.042, TABLE_D - 0.08)), matMahoganyDark);
  tableEdgeLower.position.y = TABLE_H - 0.102;
  const tableApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.24, 0.17, TABLE_D - 0.2)), matMahoganyDark);
  tableApron.position.y = TABLE_H - 0.205;
  const apronBeadBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.2, 0.026, TABLE_D - 0.16)), matGold);
  apronBeadBot.position.y = TABLE_H - 0.285;
  tableGroup.add(tableTop, tableEdgeLower, tableApron, apronBeadBot);

  // 前后雕花桌围嵌格与鎏金卷草垂饰（Carved Frieze Medallions & Festoons）
  const friezePanelGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.1, 0.03));
  const friezeMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const festoonGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.014, 6, 14, Math.PI));
  for (let side of [-1, 1]) {
    const fz = side * (TABLE_D * 0.5 - 0.09);
    for (let i = -3; i <= 3; i++) {
      const fx = i * 1.72;
      const fp = new THREE.Mesh(friezePanelGeo, matMahogany);
      fp.position.set(fx, TABLE_H - 0.2, fz);
      const med = new THREE.Mesh(friezeMedallionGeo, matGold);
      med.scale.set(1.2, 0.85, 0.4);
      med.position.set(fx, TABLE_H - 0.2, fz + side * 0.02);
      const fest = new THREE.Mesh(festoonGeo, matGold);
      fest.rotation.z = Math.PI;
      fest.position.set(fx, TABLE_H - 0.22, fz + side * 0.022);
      tableGroup.add(fp, med, fest);
    }
  }

  // 8 根 Lathe 古典车花瓶形红木鎏金桌腿 + 纵横联梁 + 中心车花莲瓣宝瓶饰
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  const turnedLegGeo = makeSafeLathe([
    [0.042, 0.0],
    [0.068, 0.04],
    [0.054, 0.1],
    [0.082, 0.17],
    [0.052, 0.24],
    [0.095, 0.38],
    [0.088, 0.48],
    [0.056, 0.56],
    [0.078, 0.62],
    [0.064, 0.72],
  ], 14);
  const legFootCapGeo = makeSafeLathe([
    [0.046, 0.0],
    [0.072, 0.045],
    [0.058, 0.105],
  ], 12);
  const legCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.066, 0.015, 7, 14));
  const stretcherUrnGeo = makeSafeLathe([
    [0.032, 0.0],
    [0.078, 0.06],
    [0.092, 0.14],
    [0.048, 0.21],
    [0.062, 0.26],
    [0.018, 0.31],
  ], 12);

  legXs.forEach((lx) => {
    legZs.forEach((lz) => {
      const leg = new THREE.Mesh(turnedLegGeo, matMahogany);
      leg.position.set(lx, 0.0, lz);
      leg.castShadow = true;
      const footBrass = new THREE.Mesh(legFootCapGeo, matGold);
      footBrass.position.set(lx, 0.0, lz);
      const midRing = new THREE.Mesh(legCollarRingGeo, matGold);
      midRing.rotation.x = Math.PI * 0.5;
      midRing.position.set(lx, 0.24, lz);
      const topBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.14, 0.15)), matMahoganyDark);
      topBlock.position.set(lx, TABLE_H - 0.21, lz);
      tableGroup.add(leg, footBrass, midRing, topBlock);
    });
    const stretcherZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.085, TABLE_D * 0.78)), matMahoganyDark);
    stretcherZ.position.set(lx, 0.2, 0);
    const urn = new THREE.Mesh(stretcherUrnGeo, matGold);
    urn.position.set(lx, 0.24, 0);
    tableGroup.add(stretcherZ, urn);
  });
  const stretcherX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.6, 0.09, 0.1)), matMahoganyDark);
  stretcherX.position.set(0, 0.2, 0);
  const stretcherGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.6, 0.022, 0.115)), matGold);
  stretcherGold.position.set(0, 0.248, 0);
  tableGroup.add(stretcherX, stretcherGold);

  if (typeof H?.createContactShadowDecal === 'function') {
    const tblShadow = H.createContactShadowDecal(tracker, TABLE_W + 0.6, TABLE_D + 0.9, 0.34);
    tblShadow.position.set(0, 0.029, 0);
    tableGroup.add(tblShadow);
  }

  // 垂褶雪白丝缎桌布（桌面覆布 + 程序化正弦波浪立体裙摆 + 双道香槟金绣边）
  const clothTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(TABLE_W + 0.08, 0.022, TABLE_D + 0.08)),
    matSilkCloth
  );
  clothTop.position.y = TABLE_H + 0.011;
  clothTop.receiveShadow = true;
  tableGroup.add(clothTop);

  // 构建带有真实起伏波浪褶皱的丝缎裙摆几何体（保留下摆空间露出精雕车花桌腿）
  function makePleatedSkirt(length, height, zOffset, flipZ = 1) {
    const geo = tracker.geo(new THREE.PlaneGeometry(length, height, 64, 4));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const fall = (height * 0.5 - py) / height; // 顶部 0 -> 底部 1
      const pleat = Math.sin(px * 4.8) * 0.032 * fall + Math.cos(px * 9.6) * 0.012 * fall;
      pos.setZ(i, pleat * flipZ);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matSilkCloth);
    mesh.position.set(0, TABLE_H - height * 0.5 + 0.01, zOffset);
    if (flipZ < 0) mesh.rotation.y = Math.PI;
    return mesh;
  }
  tableGroup.add(makePleatedSkirt(TABLE_W + 0.08, 0.34, TABLE_D * 0.5 + 0.045, 1));
  tableGroup.add(makePleatedSkirt(TABLE_W + 0.08, 0.34, -TABLE_D * 0.5 - 0.045, -1));

  // 左右两端垂坠桌布与鎏金绣花滚边
  [-1, 1].forEach((side) => {
    const endDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.34, TABLE_D + 0.08)), matSilkCloth);
    endDrop.position.set(side * (TABLE_W * 0.5 + 0.04), TABLE_H - 0.16, 0);
    const endGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.042, TABLE_D + 0.1)), matGold);
    endGold.position.set(side * (TABLE_W * 0.5 + 0.042), TABLE_H - 0.29, 0);
    tableGroup.add(endDrop, endGold);
  });
  [-1, 1].forEach((side) => {
    const hemGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W + 0.1, 0.042, 0.025)), matGold);
    hemGold.position.set(0, TABLE_H - 0.29, side * (TABLE_D * 0.5 + 0.065));
    tableGroup.add(hemGold);
  });

  // 桌布四角垂坠鎏金丝绸流苏穗坠（皇室宴会高阶细节）
  const tasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
  const tasselSkirtGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.14, 8));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const knot = new THREE.Mesh(tasselKnotGeo, matGold);
    knot.position.set(sx * (TABLE_W * 0.5 + 0.05), TABLE_H - 0.32, sz * (TABLE_D * 0.5 + 0.05));
    const tassel = new THREE.Mesh(tasselSkirtGeo, matGold);
    tassel.position.set(knot.position.x, TABLE_H - 0.41, knot.position.z);
    tableGroup.add(knot, tassel);
  });

  // 垂褶皇家蓝金织锦桌旗（Royal Blue & Gold Draped Table Runner：中轴平铺 + 两端自然垂褶尖尾 + 前排垂旗 + 金流苏）
  const runnerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W + 0.12, 0.016, 0.44)), matBlueGoldRunner);
  runnerTop.position.y = TABLE_H + 0.024;
  runnerTop.receiveShadow = true;
  const runnerTrim1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W + 0.13, 0.018, 0.034)), matGold);
  runnerTrim1.position.set(0, TABLE_H + 0.025, 0.21);
  const runnerTrim2 = runnerTrim1.clone();
  runnerTrim2.position.z = -0.21;
  tableGroup.add(runnerTop, runnerTrim1, runnerTrim2);

  // 构建带有垂褶波浪与尖角尾摆的蓝金垂坠桌旗尾（东西两端 + 中轴三处前垂饰旗）
  function buildDrapedRunnerTail(tailW, tailH) {
    const tg = new THREE.Group();
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(tailW, tailH, 12, 8));
    const pos = clothGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const t = (tailH * 0.5 - py) / tailH; // 0 top -> 1 bottom
      const nx = Math.abs(px) / (tailW * 0.5);
      // 底部收成优雅燕尾尖角
      if (t > 0.72) {
        const shrink = (t - 0.72) / 0.28;
        pos.setY(i, py + nx * shrink * 0.14);
      }
      const wave = Math.sin(px * 16.0) * 0.018 * t + t * t * 0.024;
      pos.setZ(i, wave);
    }
    clothGeo.computeVertexNormals();
    const drapeMesh = new THREE.Mesh(clothGeo, matVelvetRoyalBlue);
    drapeMesh.position.y = -tailH * 0.5;
    // 两侧香槟金滚边
    [-tailW * 0.46, tailW * 0.46].forEach((bx) => {
      const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, tailH * 0.78, 0.02)), matGold);
      trim.position.set(bx, -tailH * 0.39, 0.012);
      tg.add(trim);
    });
    // 中央鎏金冰莲纹章与底部重工金流苏穗
    const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), matGold);
    emblem.scale.set(0.95, 1.35, 0.25);
    emblem.position.set(0, -tailH * 0.52, 0.022);
    const tipKnot = new THREE.Mesh(tasselKnotGeo, matGold);
    tipKnot.position.set(0, -tailH + 0.01, 0.025);
    const tipSkirt = new THREE.Mesh(tasselSkirtGeo, matGold);
    tipSkirt.position.set(0, -tailH - 0.08, 0.025);
    tg.add(drapeMesh, emblem, tipKnot, tipSkirt);
    return tg;
  }

  // 东西两端垂褶蓝金桌旗尾
  [-1, 1].forEach((side) => {
    const endTail = buildDrapedRunnerTail(0.44, 0.52);
    endTail.position.set(side * (TABLE_W * 0.5 + 0.068), TABLE_H + 0.018, 0);
    endTail.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    tableGroup.add(endTail);
  });
  // 前排三处横向礼仪蓝金垂旗（西主客席、正中、东席），从桌沿自然垂落极具宫廷仪式感
  [-3.8, 0.0, 3.8].forEach((rx) => {
    const crossBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.014, TABLE_D + 0.12)), matVelvetRoyalBlue);
    crossBand.position.set(rx, TABLE_H + 0.023, 0);
    const frontTail = buildDrapedRunnerTail(0.38, 0.46);
    frontTail.position.set(rx, TABLE_H + 0.018, TABLE_D * 0.5 + 0.068);
    tableGroup.add(crossBand, frontTail);
  });

  // 2.4 12 把高背雕花丝绒贵族餐椅（车花 Lathe 椅腿立柱 + Extrude 巴洛克弓形雕花冠顶 + 金绳拉扣靠垫）
  const chairTurnedLegGeo = makeSafeLathe([
    [0.018, 0.0],
    [0.032, 0.04],
    [0.022, 0.12],
    [0.036, 0.24],
    [0.024, 0.34],
    [0.034, 0.44],
    [0.028, 0.48],
  ], 10);
  const chairFootBrassGeo = makeSafeLathe([
    [0.02, 0.0],
    [0.033, 0.045],
    [0.024, 0.08],
  ], 10);
  const chairFinialGeo = makeSafeLathe([
    [0.024, 0.0],
    [0.046, 0.04],
    [0.052, 0.085],
    [0.032, 0.13],
    [0.01, 0.165],
  ], 10);

  function makeCarvedCrestGeo(w, h) {
    const s = new THREE.Shape();
    const hw = w * 0.5;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.quadraticCurveTo(hw * 0.85, h * 0.65, hw * 0.36, h * 0.72);
    s.quadraticCurveTo(0, h * 1.28, -hw * 0.36, h * 0.72);
    s.quadraticCurveTo(-hw * 0.85, h * 0.65, -hw, 0);
    s.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(s, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 14,
    }));
    geo.translate(0, 0, -0.028);
    return geo;
  }

  const headArmCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.78, -0.24),
    new THREE.Vector3(0, 0.8, 0.0),
    new THREE.Vector3(0, 0.74, 0.22),
    new THREE.Vector3(0, 0.52, 0.24),
  ]);
  const chairSharedGeo = {
    leg: chairTurnedLegGeo,
    footCap: chairFootBrassGeo,
    finial: chairFinialGeo,
    headArmTube: tracker.geo(new THREE.TubeGeometry(headArmCurveL, 14, 0.03, 8, false)),
    headCrestGem: tracker.geo(new THREE.OctahedronGeometry(0.088, 0)),
    std: {
      frame: tracker.geo(new THREE.BoxGeometry(0.54, 0.09, 0.5)),
      frameGold: tracker.geo(new THREE.BoxGeometry(0.55, 0.02, 0.51)),
      cushion: tracker.geo(new THREE.BoxGeometry(0.47, 0.095, 0.44)),
      stretcherX: tracker.geo(new THREE.BoxGeometry(0.44, 0.032, 0.032)),
      stretcherZ: tracker.geo(new THREE.BoxGeometry(0.032, 0.032, 0.42)),
      post: makeSafeLathe([
        [0.028, 0.0], [0.036, 0.14], [0.025, 0.38], [0.036, 0.62], [0.028, 0.82],
      ], 10),
      backFrame: tracker.geo(new THREE.BoxGeometry(0.46, 0.72, 0.06)),
      backPad: tracker.geo(new THREE.BoxGeometry(0.39, 0.63, 0.088)),
      backGoldTrim: tracker.geo(new THREE.BoxGeometry(0.42, 0.66, 0.072)),
      crest: makeCarvedCrestGeo(0.5, 0.2),
    },
    head: {
      frame: tracker.geo(new THREE.BoxGeometry(0.66, 0.1, 0.6)),
      frameGold: tracker.geo(new THREE.BoxGeometry(0.67, 0.022, 0.61)),
      cushion: tracker.geo(new THREE.BoxGeometry(0.58, 0.105, 0.53)),
      stretcherX: tracker.geo(new THREE.BoxGeometry(0.54, 0.038, 0.038)),
      stretcherZ: tracker.geo(new THREE.BoxGeometry(0.038, 0.038, 0.5)),
      post: makeSafeLathe([
        [0.032, 0.0], [0.042, 0.2], [0.028, 0.55], [0.042, 0.9], [0.032, 1.14],
      ], 10),
      backFrame: tracker.geo(new THREE.BoxGeometry(0.58, 1.02, 0.068)),
      backPad: tracker.geo(new THREE.BoxGeometry(0.5, 0.92, 0.098)),
      backGoldTrim: tracker.geo(new THREE.BoxGeometry(0.53, 0.96, 0.08)),
      crest: makeCarvedCrestGeo(0.62, 0.28),
    },
  };

  function buildNobleChair({ isHead = false } = {}) {
    const cg = new THREE.Group();
    const seatW = isHead ? 0.66 : 0.54;
    const seatD = isHead ? 0.6 : 0.5;
    const backH = isHead ? 1.62 : 1.3;
    const spec = isHead ? chairSharedGeo.head : chairSharedGeo.std;

    // 4 条 Lathe 车花椅腿 + 鎏金脚套 + 底部 H 型联撑
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const lx = sx * (seatW * 0.42);
      const lz = sz * (seatD * 0.42);
      const leg = new THREE.Mesh(chairSharedGeo.leg, matMahogany);
      leg.position.set(lx, 0, lz);
      const cap = new THREE.Mesh(chairSharedGeo.footCap, matGold);
      cap.position.set(lx, 0, lz);
      cg.add(leg, cap);
    });
    [-1, 1].forEach((sx) => {
      const stZ = new THREE.Mesh(spec.stretcherZ, matMahoganyDark);
      stZ.position.set(sx * (seatW * 0.42), 0.16, 0);
      cg.add(stZ);
    });
    const stX = new THREE.Mesh(spec.stretcherX, matMahoganyDark);
    stX.position.set(0, 0.16, 0);
    cg.add(stX);

    // 雕花红木座框 + 鎏金嵌线 + 饱满丝绒座垫（主位为深皇家蓝金丝绒，宾位为绯红丝绒）
    const padMat = isHead ? matVelvetRoyalBlue : matVelvetCrimson;
    const frame = new THREE.Mesh(spec.frame, matMahogany);
    frame.position.y = 0.49;
    const frameGold = new THREE.Mesh(spec.frameGold, matGold);
    frameGold.position.y = 0.47;
    const cushion = new THREE.Mesh(spec.cushion, padMat);
    cushion.position.y = 0.555;
    cg.add(frame, frameGold, cushion);

    // 高背雕花车旋立柱 + 镂空镶金框 + 丝绒拉扣靠背 + Extrude 巴洛克弓形雕花冠顶
    [-1, 1].forEach((sx) => {
      const post = new THREE.Mesh(spec.post, matMahogany);
      post.position.set(sx * (seatW * 0.44), 0.48, -seatD * 0.44);
      const finial = new THREE.Mesh(chairSharedGeo.finial, matGold);
      finial.position.set(sx * (seatW * 0.44), backH - 0.02, -seatD * 0.44);
      cg.add(post, finial);
    });
    const backMidY = isHead ? 1.07 : 0.92;
    const backFrame = new THREE.Mesh(spec.backFrame, matMahoganyDark);
    backFrame.position.set(0, backMidY, -seatD * 0.45);
    const backGold = new THREE.Mesh(spec.backGoldTrim, matGold);
    backGold.position.set(0, backMidY, -seatD * 0.44);
    const backPad = new THREE.Mesh(spec.backPad, padMat);
    backPad.position.set(0, backMidY, -seatD * 0.435);
    const crest = new THREE.Mesh(spec.crest, matMahogany);
    crest.position.set(0, backH - 0.04, -seatD * 0.44);
    const crestGold = new THREE.Mesh(spec.crest, matGold);
    crestGold.scale.set(0.76, 0.76, 1.25);
    crestGold.position.set(0, backH - 0.03, -seatD * 0.435);
    cg.add(backFrame, backGold, backPad, crest, crestGold);

    if (isHead) {
      // 主位天鹅颈曲线雕花扶手与皇冠金徽
      [-1, 1].forEach((sx) => {
        const arm = new THREE.Mesh(chairSharedGeo.headArmTube, matMahogany);
        arm.position.set(sx * (seatW * 0.47), 0, 0);
        const armCollar = new THREE.Mesh(chairSharedGeo.footCap, matGold);
        armCollar.position.set(sx * (seatW * 0.47), 0.52, 0.24);
        cg.add(arm, armCollar);
      });
      const crestGem = new THREE.Mesh(chairSharedGeo.headCrestGem, matGold);
      crestGem.scale.set(1.15, 1.4, 0.42);
      crestGem.position.set(0, backH + 0.16, -seatD * 0.43);
      cg.add(crestGem);
    }
    return cg;
  }

  // 西主位公爵椅 + 东贵宾椅
  const headChairWest = buildNobleChair({ isHead: true });
  headChairWest.position.set(-6.95, 0, TABLE_CZ);
  headChairWest.rotation.y = Math.PI * 0.5;
  group.add(headChairWest);

  const headChairEast = buildNobleChair({ isHead: true });
  headChairEast.position.set(7.55, 0, TABLE_CZ);
  headChairEast.rotation.y = -Math.PI * 0.5;
  group.add(headChairEast);

  // 后排 10 把餐椅（左右各 5 把，避开正中 x = 0 通向花园大门的仪礼轴线）
  const backChairXs = [-5.4, -4.3, -3.2, -2.1, -1.18, 1.48, 2.58, 3.68, 4.78, 5.88];
  backChairXs.forEach((cx) => {
    const chair = buildNobleChair({ isHead: false });
    chair.position.set(cx, 0, TABLE_CZ - 0.94);
    group.add(chair);
  });

  // 2.5 12 支精雕银质多头烛台列阵（4 座纯银巴洛克 S 形三叉枝形烛台 × 3 支独立可控蜡烛，严格保持由西至东编号 0..11）
  const candelabraXs = [-4.2, -1.15, 2.0, 4.85];
  const candles = []; // { index, worldX, worldY, worldZ, flameOuter, flameInner, haloMat, lit, animScale, ignitedSfxDone }
  const candelabraLights = [];

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    roughness: 0.48,
    emissive: 0x3b240a,
    emissiveIntensity: 0.12,
  }));
  // 严格保留火焰尺寸供 layers/dining/props.js 探针平滑替换
  const flameOuterGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.16, 8));
  const flameInnerGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.095, 7));

  // 共享 Lathe 精雕银烛台构件与巴洛克双 S 枝臂
  const candFootGeo = makeSafeLathe([
    [0.165, 0.0], [0.165, 0.025], [0.135, 0.045], [0.142, 0.065],
    [0.085, 0.095], [0.052, 0.13], [0.032, 0.19], [0.068, 0.255],
    [0.058, 0.295], [0.026, 0.35], [0.044, 0.44], [0.036, 0.54],
  ], 18);
  const candFootBeadGeo = tracker.geo(new THREE.TorusGeometry(0.152, 0.012, 7, 20));
  const candBobecheGeo = makeSafeLathe([
    [0.024, 0.0], [0.044, 0.016], [0.068, 0.034], [0.054, 0.044], [0.032, 0.055],
  ], 14);
  const candArmCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.36, 0),
    new THREE.Vector3(-0.08, 0.31, 0),
    new THREE.Vector3(-0.18, 0.34, 0),
    new THREE.Vector3(-0.24, 0.41, 0),
    new THREE.Vector3(-0.24, 0.48, 0),
  ]);
  const candArmCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.36, 0),
    new THREE.Vector3(0.08, 0.31, 0),
    new THREE.Vector3(0.18, 0.34, 0),
    new THREE.Vector3(0.24, 0.41, 0),
    new THREE.Vector3(0.24, 0.48, 0),
  ]);
  const candArmGeoL = tracker.geo(new THREE.TubeGeometry(candArmCurveL, 18, 0.015, 8, false));
  const candArmGeoR = tracker.geo(new THREE.TubeGeometry(candArmCurveR, 18, 0.015, 8, false));
  const candScrollGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.009, 6, 12, Math.PI * 1.4));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.027, 0.26, 10));

  candelabraXs.forEach((wx, cIdx) => {
    const cg = new THREE.Group();
    cg.position.set(wx, TABLE_H + 0.03, TABLE_CZ);

    // 精雕纯银车花底座立杆 + 鎏金珠饰底座圈 + 双 S 形巴洛克枝臂与卷草耳饰
    const body = new THREE.Mesh(candFootGeo, matSilver);
    body.castShadow = true;
    const footBead = new THREE.Mesh(candFootBeadGeo, matGold);
    footBead.rotation.x = Math.PI * 0.5;
    footBead.position.y = 0.024;
    const armL = new THREE.Mesh(candArmGeoL, matSilver);
    const armR = new THREE.Mesh(candArmGeoR, matSilver);
    const scrL = new THREE.Mesh(candScrollGeo, matGold);
    scrL.position.set(-0.11, 0.36, 0);
    const scrR = new THREE.Mesh(candScrollGeo, matGold);
    scrR.rotation.y = Math.PI;
    scrR.position.set(0.11, 0.36, 0);
    cg.add(body, footBead, armL, armR, scrL, scrR);

    // 3 支独立蜡烛（左、中、右按 X 递增严格排序）
    const branchOffsets = [
      { ox: -0.24, oy: 0.48 },
      { ox: 0.0, oy: 0.56 },
      { ox: 0.24, oy: 0.48 },
    ];
    branchOffsets.forEach((bo) => {
      const cup = new THREE.Mesh(candBobecheGeo, matSilver);
      cup.position.set(bo.ox, bo.oy - 0.02, 0);
      const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.007, 6, 14)), matGold);
      cupRim.rotation.x = Math.PI * 0.5;
      cupRim.position.set(bo.ox, bo.oy + 0.014, 0);
      const wax = new THREE.Mesh(candWaxGeo, waxMat);
      wax.position.set(bo.ox, bo.oy + 0.14, 0);

      const fOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xff922b,
        transparent: true,
        opacity: 0.92,
      }));
      const fInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.96,
      }));
      const fOuter = new THREE.Mesh(flameOuterGeo, fOuterMat);
      fOuter.position.set(bo.ox, bo.oy + 0.34, 0);
      const fInner = new THREE.Mesh(flameInnerGeo, fInnerMat);
      fInner.position.set(bo.ox, bo.oy + 0.32, 0);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffc060,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bo.ox, bo.oy + 0.35, 0);
      halo.scale.set(0.75, 0.75, 1);

      cg.add(cup, cupRim, wax, fOuter, fInner, halo);

      candles.push({
        index: candles.length,
        candelabraIdx: cIdx,
        worldX: wx + bo.ox,
        worldY: TABLE_H + 0.03 + bo.oy + 0.34,
        worldZ: TABLE_CZ,
        flameOuter: fOuter,
        flameInner: fInner,
        halo,
        haloMat,
        lit: true,
        level: 0.85,
        targetLevel: 0.85,
        surge: 0,
      });
    });

    // 每座多头烛台配一盏局部暖色点光源（实时反映点燃支数与盛焰程度）
    const pLight = new THREE.PointLight(0xffb454, 1.85, 8.5, 1.7);
    pLight.position.set(0, 0.96, 0.25);
    cg.add(pLight);
    candelabraLights.push(pLight);
    group.add(cg);
  });

  // 2.6 「药神赠礼·鎏金秘药小瓶」（创意亮点① 3D 核心模型，置于西主位前 x = -3.2, z = -1.04）
  const VIAL_X = -3.2;
  const VIAL_Z = -1.02;
  const vialPedestalGroup = new THREE.Group();
  vialPedestalGroup.position.set(VIAL_X, TABLE_H + 0.03, VIAL_Z);
  group.add(vialPedestalGroup);

  // 鎏金八角礼盘与翠玉微光底座
  const vialTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.24, 0.035, 8)), matGold);
  vialTray.position.y = 0.018;
  const vialVelvet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16)), matVelvetDeep);
  vialVelvet.position.y = 0.04;
  const vialRuneRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vialRuneRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.23, 24)), vialRuneRingMat);
  vialRuneRing.rotation.x = -Math.PI * 0.5;
  vialRuneRing.position.y = 0.056;
  vialPedestalGroup.add(vialTray, vialVelvet, vialRuneRing);

  // 可浮升旋转的秘药小瓶主体（多面晶瓶 + 翠绿琥珀流光药液 + 鎏金雕花瓶颈与晶球塞）
  const vialFloatGroup = new THREE.Group();
  vialFloatGroup.position.y = 0.22;
  vialPedestalGroup.add(vialFloatGroup);

  const vialLiquidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.55,
    roughness: 0.14,
    metalness: 0.12,
  }));
  const vialLiquidCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.105, 1)), vialLiquidMat);
  vialLiquidCore.scale.set(0.95, 1.22, 0.95);

  const vialAmberBand = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 8, 16)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 }))
  );
  vialAmberBand.rotation.x = Math.PI * 0.35;

  const vialGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    roughness: 0.05,
    metalness: 0.08,
    transmission: 0.6,
    transparent: true,
    opacity: 0.58,
    clearcoat: 1.0,
  }));
  const vialBottle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), vialGlassMat);
  vialBottle.scale.set(1.0, 1.32, 1.0);

  const vialNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.062, 0.1, 8)), matGold);
  vialNeck.position.y = 0.18;
  const vialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 8, 14)), matGold);
  vialCollar.rotation.x = Math.PI * 0.5;
  vialCollar.position.y = 0.22;
  const vialStopper = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.055, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.55,
    }))
  );
  vialStopper.position.y = 0.275;

  const vialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x34d399,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vialHalo = new THREE.Sprite(vialHaloMat);
  vialHalo.scale.set(1.15, 1.15, 1);

  vialFloatGroup.add(vialLiquidCore, vialAmberBand, vialBottle, vialNeck, vialCollar, vialStopper, vialHalo);

  const vialLight = new THREE.PointLight(0x34d399, 1.35, 6.2, 1.6);
  vialLight.position.set(0, 0.45, 0.25);
  vialPedestalGroup.add(vialLight);

  // 2.7 满桌精雕宴席道具矩阵（12套三层镀金底盘骨瓷餐具 + Lathe 水晶郁金香酒杯 + 精雕银刀叉 + 银盖热汤盅）
  const chargerPlateGeo = makeSafeLathe([
    [0.004, 0.0], [0.155, 0.0], [0.205, 0.014], [0.215, 0.02], [0.165, 0.012], [0.004, 0.008],
  ], 20);
  const plateGeo = makeSafeLathe([
    [0.004, 0.0], [0.11, 0.0], [0.158, 0.022], [0.168, 0.026], [0.125, 0.014], [0.004, 0.012],
  ], 18);
  const goldRimGeo = tracker.geo(new THREE.TorusGeometry(0.166, 0.009, 6, 20));
  const knifeHandleGeo = tracker.geo(new THREE.BoxGeometry(0.015, 0.009, 0.11));
  const knifeBladeGeo = tracker.geo(new THREE.BoxGeometry(0.013, 0.004, 0.13));
  const forkTineGeo = tracker.geo(new THREE.BoxGeometry(0.004, 0.004, 0.055));
  const spoonBowlGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 6));
  const napkinGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.14, 6));
  const napkinRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 6, 14));
  // Lathe 郁金香水晶高脚红酒杯
  const gobletCrystalGeo = makeSafeLathe([
    [0.048, 0.0], [0.048, 0.008], [0.014, 0.016], [0.008, 0.06],
    [0.012, 0.11], [0.054, 0.155], [0.056, 0.205], [0.046, 0.238],
  ], 14);
  const wineFillGeo = makeSafeLathe([
    [0.004, 0.128], [0.044, 0.152], [0.047, 0.186], [0.004, 0.186],
  ], 12);

  function addPlaceSetting(wx, wz, rotY = 0) {
    const pg = new THREE.Group();
    const charger = new THREE.Mesh(chargerPlateGeo, matGold);
    charger.position.y = 0.002;
    const plate = new THREE.Mesh(plateGeo, matPorcelain);
    plate.position.y = 0.012;
    const gRim = new THREE.Mesh(goldRimGeo, matGold);
    gRim.rotation.x = Math.PI * 0.5;
    gRim.position.y = 0.036;

    // 精雕纯银餐叉（三齿叉头 + 雕花柄）
    const forkHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    forkHandle.position.set(-0.23, 0.008, 0.045);
    const forkNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.005, 0.024)), matSilver);
    forkNeck.position.set(-0.23, 0.008, -0.02);
    [-0.008, 0, 0.008].forEach((tx) => {
      const tine = new THREE.Mesh(forkTineGeo, matSilver);
      tine.position.set(-0.23 + tx, 0.008, -0.058);
      pg.add(tine);
    });

    // 精雕纯银餐刀 + 甜品银勺
    const knifeHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    knifeHandle.position.set(0.23, 0.008, 0.055);
    const knifeBlade = new THREE.Mesh(knifeBladeGeo, matSilver);
    knifeBlade.position.set(0.23, 0.008, -0.058);
    const spoonHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    spoonHandle.scale.set(0.75, 0.75, 0.8);
    spoonHandle.position.set(0.275, 0.007, 0.04);
    const spoonBowl = new THREE.Mesh(spoonBowlGeo, matSilver);
    spoonBowl.scale.set(0.9, 0.35, 1.55);
    spoonBowl.position.set(0.275, 0.009, -0.025);

    // 折叠白丝餐巾 + 鎏金餐巾环
    const napkin = new THREE.Mesh(napkinGeo, matSilkCloth);
    napkin.position.set(0, 0.095, 0);
    const napRing = new THREE.Mesh(napkinRingGeo, matGold);
    napRing.rotation.x = Math.PI * 0.5;
    napRing.position.set(0, 0.068, 0);

    // Lathe 郁金香水晶高脚酒杯与紫红葡萄酿
    const gob = new THREE.Group();
    gob.position.set(0.19, 0, -0.18);
    const glassMesh = new THREE.Mesh(gobletCrystalGeo, matCrystal);
    const wine = new THREE.Mesh(wineFillGeo, matWine);
    gob.add(glassMesh, wine);

    pg.add(charger, plate, gRim, forkHandle, forkNeck, knifeHandle, knifeBlade, spoonHandle, spoonBowl, napkin, napRing, gob);
    pg.position.set(wx, TABLE_H + 0.032, wz);
    pg.rotation.y = rotY;
    group.add(pg);
  }

  // 后排 10 席 + 西主位与东宾位共 12 席完整贵族摆台
  backChairXs.forEach((cx) => addPlaceSetting(cx, TABLE_CZ - 0.36, 0));
  addPlaceSetting(-5.78, TABLE_CZ, Math.PI * 0.5);
  addPlaceSetting(6.38, TABLE_CZ, -Math.PI * 0.5);

  // 主位旁精致增补：晶莹水晶红酒醒酒器（Decanter）+ 鎏金火漆《药神的宴会》羊皮纸请柬卷轴
  const decanterGroup = new THREE.Group();
  decanterGroup.position.set(-4.62, TABLE_H + 0.032, TABLE_CZ + 0.36);
  const decBase = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 14, 10)), matCrystal);
  decBase.scale.set(1, 0.78, 1);
  decBase.position.y = 0.095;
  const decWine = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.098, 12, 8)), matWine);
  decWine.scale.set(1, 0.65, 1);
  decWine.position.y = 0.078;
  const decNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.052, 0.18, 10)), matCrystal);
  decNeck.position.y = 0.24;
  const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), matGold);
  decStopper.position.y = 0.36;
  decanterGroup.add(decBase, decWine, decNeck, decStopper);
  group.add(decanterGroup);

  const inviteGroup = new THREE.Group();
  inviteGroup.position.set(-5.35, TABLE_H + 0.04, TABLE_CZ + 0.38);
  inviteGroup.rotation.y = 0.32;
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.78 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x3f0808,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  }));
  const scrollBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.012, 0.19)), parchmentMat);
  const scrollRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8)), parchmentMat);
  scrollRoll.rotation.x = Math.PI * 0.5;
  scrollRoll.position.set(-0.14, 0.015, 0);
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 10)), waxSealMat);
  waxSeal.position.set(0.04, 0.01, 0.02);
  inviteGroup.add(scrollBody, scrollRoll, waxSeal);
  group.add(inviteGroup);

  // 3 座带雕花银盖的热汤盅 / 炙烤主菜盘 + 保温暖炭底光（摇铃交互时微颤并涌出大片香气蒸汽！）
  const clocheCenters = [-2.25, 0.55, 3.45];
  const clocheLids = [];
  const clocheEmberMats = [];
  const clochePlatterGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.04, 18));
  const clocheRimGeo = tracker.geo(new THREE.TorusGeometry(0.31, 0.015, 6, 18));
  const clocheDomeGeo = tracker.geo(new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const clocheKnobGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const clocheGlowGeo = tracker.geo(new THREE.RingGeometry(0.22, 0.34, 20));

  clocheCenters.forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, TABLE_H + 0.035, TABLE_CZ + 0.14);
    const platter = new THREE.Mesh(clochePlatterGeo, matSilver);
    platter.position.y = 0.02;
    const platterRim = new THREE.Mesh(clocheRimGeo, matGold);
    platterRim.rotation.x = Math.PI * 0.5;
    platterRim.position.y = 0.04;
    const emberGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xff923c,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const emberGlow = new THREE.Mesh(clocheGlowGeo, emberGlowMat);
    emberGlow.rotation.x = -Math.PI * 0.5;
    emberGlow.position.y = 0.044;
    clocheEmberMats.push(emberGlowMat);

    const lidGroup = new THREE.Group();
    lidGroup.position.y = 0.04;
    const dome = new THREE.Mesh(clocheDomeGeo, matSilver);
    const knob = new THREE.Mesh(clocheKnobGeo, matGold);
    knob.position.y = 0.25;
    lidGroup.add(dome, knob);
    cg.add(platter, platterRim, emberGlow, lidGroup);
    group.add(cg);
    clocheLids.push({ group: lidGroup, worldX: cx, worldY: TABLE_H + 0.3, worldZ: TABLE_CZ + 0.14 });
  });

  // 3 组白玫瑰与鎏金叶插花 centerpieces + 2 座三层鎏金甜点果盘塔（共享几何体与材质复用）
  const roseLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d5a3f, roughness: 0.72 }));
  const whiteRoseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff7f8, roughness: 0.52 }));
  const centerBowlGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.09, 0.12, 12));
  const roseLeafGeo = tracker.geo(new THREE.ConeGeometry(0.06, 0.18, 5));
  const rosePetalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.055, 0));
  const topRoseGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));

  [-5.1, -0.35, 5.75].forEach((fx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, TABLE_H + 0.035, TABLE_CZ + 0.06);
    const bowl = new THREE.Mesh(centerBowlGeo, matGold);
    bowl.position.y = 0.06;
    fg.add(bowl);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(roseLeafGeo, roseLeafMat);
      leaf.position.set(Math.cos(a) * 0.12, 0.15, Math.sin(a) * 0.12);
      leaf.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
      const rose = new THREE.Mesh(rosePetalGeo, whiteRoseMat);
      rose.position.set(Math.cos(a) * 0.08, 0.2 + (i % 2) * 0.04, Math.sin(a) * 0.08);
      fg.add(leaf, rose);
    }
    const topRose = new THREE.Mesh(topRoseGeo, whiteRoseMat);
    topRose.position.y = 0.27;
    fg.add(topRose);
    group.add(fg);
  });

  // 三层鎏金马卡龙果点塔（共享材质与几何体）
  const sweetPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 0.44, 8));
  const sweetTierGeos = [0.2, 0.15, 0.1].map((r) => tracker.geo(new THREE.CylinderGeometry(r, r * 0.9, 0.018, 14)));
  const sweetMacaronGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 6));
  const sweetMats = [0xfda4af, 0xfde68a, 0xa7f3d0, 0xfdba74].map(
    (col) => tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }))
  );

  [-1.65, 2.75].forEach((tx, idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, TABLE_H + 0.035, TABLE_CZ + (idx === 0 ? -0.02 : 0.26));
    const pole = new THREE.Mesh(sweetPoleGeo, matGold);
    pole.position.y = 0.22;
    tg.add(pole);
    [0.2, 0.15, 0.1].forEach((r, ti) => {
      const ty = 0.08 + ti * 0.15;
      const tier = new THREE.Mesh(sweetTierGeos[ti], matPorcelain);
      tier.position.y = ty;
      tg.add(tier);
      for (let k = 0; k < 5 - ti; k++) {
        const a = (k / (5 - ti)) * Math.PI * 2;
        const sw = new THREE.Mesh(sweetMacaronGeo, sweetMats[(k + ti) % sweetMats.length]);
        sw.scale.set(1, 0.72, 1);
        sw.position.set(Math.cos(a) * (r * 0.62), ty + 0.028, Math.sin(a) * (r * 0.62));
        tg.add(sw);
      }
    });
    group.add(tg);
  });

  // 餐桌东端纯银摇铃（微交互 #3 真实摇摆震颤对象，置于 x = 6.25, z = -0.98）
  const silverBellPivot = new THREE.Group();
  silverBellPivot.position.set(6.25, TABLE_H + 0.035, TABLE_CZ + 0.42);
  const bellCoaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.015, 14)), matGold);
  bellCoaster.position.y = 0.008;
  silverBellPivot.add(bellCoaster);

  const silverBellBody = new THREE.Group();
  silverBellBody.position.y = 0.02;
  const bellCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.14, 14, 1, true)), matSilver);
  bellCup.position.y = 0.07;
  const bellLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.012, 8, 16)), matGold);
  bellLip.rotation.x = Math.PI * 0.5;
  bellLip.position.y = 0.01;
  const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.14, 8)), matMahogany);
  bellHandle.position.y = 0.2;
  const bellTopGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), matGold);
  bellTopGem.position.y = 0.28;
  silverBellBody.add(bellCup, bellLip, bellHandle, bellTopGem);
  silverBellPivot.add(silverBellBody);
  group.add(silverBellPivot);

  // 2.8 东侧百年红木银器酒柜（x = 10.6, z = -4.35，可开启玻璃门 + 内嵌暖灯 + 银壶金盘北境冰酿）
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(10.6, 0, BACK_Z + 0.72);
  group.add(cabinetGroup);

  const cabW = 2.65;
  const cabH = 4.35;
  const cabD = 0.74;
  // 柜体背板、顶底板、两侧板与下层木柜
  const cabBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW, cabH, 0.1)), matMahoganyDark);
  cabBack.position.set(0, cabH * 0.5, -cabD * 0.5 + 0.05);
  const cabBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.12, 1.38, cabD)), matMahogany);
  cabBase.position.set(0, 0.69, 0);
  const cabCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.26, 0.28, cabD + 0.16)), matMahogany);
  cabCrown.position.set(0, cabH + 0.12, 0.04);
  const cabGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.28, 0.06, cabD + 0.18)), matGold);
  cabGoldTrim.position.set(0, cabH - 0.02, 0.05);
  cabinetGroup.add(cabBack, cabBase, cabCrown, cabGoldTrim);

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, cabH - 1.38, cabD)), matMahogany);
    sideWall.position.set(side * (cabW * 0.5 - 0.06), 1.38 + (cabH - 1.38) * 0.5, 0);
    const lowerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW * 0.42, 0.9, 0.04)), matGold);
    lowerTrim.position.set(side * (cabW * 0.24), 0.72, cabD * 0.5 + 0.02);
    const lowerPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW * 0.36, 0.8, 0.05)), matMahoganyDark);
    lowerPanel.position.set(side * (cabW * 0.24), 0.72, cabD * 0.5 + 0.03);
    cabinetGroup.add(sideWall, lowerTrim, lowerPanel);
  });

  // 3 层展示隔板 + 银壶、鎏金浮雕大盘、北境冰酿陈酒瓶
  const shelfYs = [1.42, 2.38, 3.34];
  const cabinetShinyItems = [];
  const iceWineMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 1.0,
  }));
  const vintageWineMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x065f46,
    emissive: 0x064e3b,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.12,
  }));
  const cabSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xfff5db,
    emissiveIntensity: 0.08,
    roughness: 0.14,
    metalness: 0.96,
  }));
  const cabGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2d07b,
    emissive: 0xffd578,
    emissiveIntensity: 0.08,
    roughness: 0.2,
    metalness: 0.92,
  }));
  cabinetShinyItems.push(cabSilverMat, cabGoldMat, iceWineMat);

  const cabShelfGeo = tracker.geo(new THREE.BoxGeometry(cabW - 0.22, 0.06, cabD - 0.16));
  const bottleBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, 0.36, 10));
  const bottleNeckGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.18, 8));
  const bottleFoilGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8));
  const pitcherGeoStd = tracker.geo(new THREE.CylinderGeometry(0.07, 0.12, 0.42, 12));
  const pitcherGeoTall = tracker.geo(new THREE.CylinderGeometry(0.07, 0.12, 0.52, 12));
  const pitcherHandleGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 8, 12, Math.PI));
  const cabDishGeo = tracker.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20));

  shelfYs.forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(cabShelfGeo, matMahogany);
    shelf.position.set(0, sy, -0.02);
    cabinetGroup.add(shelf);

    if (sIdx === 0) {
      // 底层：北境冰酿与祖母绿年份陈酒瓶列阵
      for (let b = 0; b < 6; b++) {
        const bx = -0.92 + b * 0.37;
        const bMat = b % 2 === 0 ? iceWineMat : vintageWineMat;
        const body = new THREE.Mesh(bottleBodyGeo, bMat);
        body.position.set(bx, sy + 0.21, -0.02 + (b % 2) * 0.08);
        const neck = new THREE.Mesh(bottleNeckGeo, bMat);
        neck.position.set(bx, sy + 0.46, body.position.z);
        const foil = new THREE.Mesh(bottleFoilGeo, matGold);
        foil.position.set(bx, sy + 0.54, body.position.z);
        cabinetGroup.add(body, neck, foil);
      }
    } else if (sIdx === 1) {
      // 中层：纯银雕花高壶与高脚圣杯
      [-0.75, 0.0, 0.75].forEach((px, pIdx) => {
        const pitcher = new THREE.Mesh(
          pIdx === 1 ? pitcherGeoTall : pitcherGeoStd,
          pIdx === 1 ? cabGoldMat : cabSilverMat
        );
        pitcher.position.set(px, sy + 0.24, 0.02);
        const handle = new THREE.Mesh(pitcherHandleGeo, cabSilverMat);
        handle.rotation.z = -Math.PI * 0.5;
        handle.position.set(px + 0.09, sy + 0.28, 0.02);
        cabinetGroup.add(pitcher, handle);
      });
    } else {
      // 顶层：立式鎏金浮雕纪念大银盘
      [-0.72, 0.0, 0.72].forEach((dx, dIdx) => {
        const dish = new THREE.Mesh(cabDishGeo, dIdx === 1 ? cabGoldMat : cabSilverMat);
        dish.rotation.x = Math.PI * 0.45;
        dish.position.set(dx, sy + 0.34, -0.08);
        cabinetGroup.add(dish);
      });
    }
  });

  // 酒柜可开合玻璃展示双门（交互 #5 时优雅微启！）
  const cabDoorPivots = [];
  const cabGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.26,
  }));
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (cabW * 0.5 - 0.12), 1.4, cabD * 0.5 - 0.02);
    const dw = cabW * 0.5 - 0.14;
    const dh = cabH - 1.46;
    const glass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(dw - 0.12, dh - 0.14)), cabGlassMat);
    glass.position.set(-side * (dw * 0.5), dh * 0.5, 0);
    const topF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dw, 0.09, 0.06)), matMahogany);
    topF.position.set(-side * (dw * 0.5), dh - 0.045, 0);
    const botF = topF.clone();
    botF.position.y = 0.045;
    const edgeF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, dh, 0.06)), matMahogany);
    edgeF.position.set(-side * (dw - 0.04), dh * 0.5, 0);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), matGold);
    knob.position.set(-side * (dw - 0.12), dh * 0.42, 0.06);
    pivot.add(glass, topF, botF, edgeF, knob);
    cabinetGroup.add(pivot);
    cabDoorPivots.push({ pivot, side });
  });

  // 酒柜内嵌可控展柜暖灯
  const cabinetLight = new THREE.PointLight(0xffd282, 0.65, 6.5, 1.5);
  cabinetLight.position.set(0, 3.65, 0.2);
  cabinetGroup.add(cabinetLight);

  // 2.9 鲜花白瓷壁龛（西后 x = -11.6 与 东侧 x = 14.9）+ 复古壁灯（共享几何体与材质复用）
  const alcoveBackGeo = tracker.geo(new THREE.BoxGeometry(1.45, 3.3, 0.22));
  const alcoveArchGeo = tracker.geo(new THREE.TorusGeometry(0.72, 0.11, 8, 18, Math.PI));
  const alcovePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.92, 1.15, 0.72));
  const alcoveCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.1, 0.82));
  const vaseBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 0.68, 14));
  const vaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.018, 8, 16));
  const alcoveBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 0));
  const alcoveFoliageGeo = tracker.geo(new THREE.SphereGeometry(0.24, 10, 8));
  const alcoveBloomMats = [0xfef2f2, 0xfda4af, 0xf43f5e, 0xfef08a].map(
    (col) => tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }))
  );

  function buildFloralAlcove(x, z, rotY = 0) {
    const ag = new THREE.Group();
    const back = new THREE.Mesh(alcoveBackGeo, matMarbleTrim);
    back.position.set(0, 2.35, -0.1);
    const arch = new THREE.Mesh(alcoveArchGeo, matGold);
    arch.position.set(0, 3.9, 0.04);
    const plinth = new THREE.Mesh(alcovePlinthGeo, matMarbleTrim);
    plinth.position.set(0, 0.575, 0.18);
    const plinthCap = new THREE.Mesh(alcoveCapGeo, matGold);
    plinthCap.position.set(0, 1.18, 0.18);

    // 青花白瓷高花瓶与绯白月季花束
    const vaseBody = new THREE.Mesh(vaseBodyGeo, matPorcelain);
    vaseBody.position.set(0, 1.56, 0.22);
    const vaseRing = new THREE.Mesh(vaseRingGeo, matGold);
    vaseRing.rotation.x = Math.PI * 0.5;
    vaseRing.position.set(0, 1.72, 0.22);
    ag.add(back, arch, plinth, plinthCap, vaseBody, vaseRing);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 0.09 + (i % 3) * 0.07;
      const fl = new THREE.Mesh(alcoveBloomGeo, alcoveBloomMats[i % alcoveBloomMats.length]);
      fl.position.set(Math.cos(a) * r, 2.02 + (i % 3) * 0.11, 0.22 + Math.sin(a) * r);
      ag.add(fl);
    }
    const foliage = new THREE.Mesh(alcoveFoliageGeo, roseLeafMat);
    foliage.scale.set(1.2, 0.65, 1.1);
    foliage.position.set(0, 1.94, 0.22);
    ag.add(foliage);

    ag.position.set(x, 0, z);
    ag.rotation.y = rotY;
    group.add(ag);
  }
  buildFloralAlcove(-11.6, BACK_Z + 0.3, 0);
  buildFloralAlcove(HALL_W * 0.5 - 0.32, -2.4, -Math.PI * 0.5);

  // 6 盏复古鎏金双头壁灯（沿后墙壁柱对称陈设，共享几何体复用）
  const sconces = [];
  const sconcePlateGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.42, 0.06));
  const sconceArmGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.04, 0.16));
  const sconceShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.05, 0.22, 8));

  [-13.6, -9.9, -6.0, -1.9, 1.9, 8.8].forEach((sx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 3.65, BACK_Z + 0.56);
    const plate = new THREE.Mesh(sconcePlateGeo, matGold);
    sg.add(plate);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffc15e,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    }));
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffca74,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    [-0.18, 0.18].forEach((ox) => {
      const arm = new THREE.Mesh(sconceArmGeo, matGold);
      arm.position.set(ox * 0.65, -0.05, 0.08);
      const shade = new THREE.Mesh(sconceShadeGeo, bulbMat);
      shade.position.set(ox, 0.08, 0.14);
      const sp = new THREE.Sprite(haloMat);
      sp.position.set(ox, 0.12, 0.18);
      sp.scale.set(1.1, 1.1, 1);
      sg.add(arm, shade, sp);
    });
    group.add(sg);
    sconces.push({ bulbMat, haloMat, phase: sx * 0.7 });
  });

  // 柔和厅堂前排暖金补光与后墙酒金氛围补光（确保黄昏/夜晚画面通透明艳）
  const fillLightWest = new THREE.PointLight(0xffcf8b, 1.35, 19, 1.5);
  fillLightWest.position.set(-7.5, 4.4, 2.2);
  const fillLightEast = new THREE.PointLight(0xffcf8b, 1.35, 19, 1.5);
  fillLightEast.position.set(7.5, 4.4, 2.2);
  group.add(fillLightWest, fillLightEast);

  // =========================================================================
  // 阶段 3（高质量化）：药神治愈双层 GLSL 光环 + 4 套高频动态粒子系统
  // =========================================================================

  // 3.1 药神秘药治愈双层扩张光环（自定义 GLSL ShaderMaterial）
  function makeHealingRingShader(primaryHex, secondaryHex) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColA: { value: new THREE.Color(primaryHex) },
        uColB: { value: new THREE.Color(secondaryHex) },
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
        uniform float uPulse;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          // 双层扩张涟漪 + 药草几何符文刻度
          float wave1 = exp(-pow((r - (0.2 + uPulse * 0.72)) * 12.0, 2.0));
          float wave2 = exp(-pow((r - (0.12 + uPulse * 0.48)) * 15.0, 2.0));
          float runes = 0.65 + 0.35 * sin(ang * 12.0 + uTime * 3.2) * cos(ang * 6.0 - uTime * 2.1);
          float idleHalo = exp(-pow((r - 0.16) * 9.0, 2.0)) * (0.28 + 0.12 * sin(uTime * 2.6));
          float burstAlpha = (wave1 * 0.95 + wave2 * 0.72) * runes * smoothstep(1.0, 0.15, uPulse) * smoothstep(0.0, 0.08, uPulse);
          float alpha = clamp((burstAlpha + idleHalo) * (1.0 - smoothstep(0.9, 1.0, r)), 0.0, 1.0);
          vec3 col = mix(uColA, uColB, 0.5 + 0.5 * sin(ang * 4.0 - uTime * 2.5 + r * 6.0));
          gl_FragColor = vec4(col * (1.15 + burstAlpha * 0.6), alpha);
        }
      `,
    }));
  }

  const healRingMatFloor = makeHealingRingShader(0x10b981, 0xfbbf24);
  const healRingFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.8, 6.8)), healRingMatFloor);
  healRingFloor.rotation.x = -Math.PI * 0.5;
  healRingFloor.position.set(VIAL_X, 0.045, 0.2);
  group.add(healRingFloor);

  const healRingMatTable = makeHealingRingShader(0x34d399, 0xfde68a);
  const healRingTable = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 4.4)), healRingMatTable);
  healRingTable.rotation.x = -Math.PI * 0.5;
  healRingTable.position.set(VIAL_X, TABLE_H + 0.16, VIAL_Z);
  group.add(healRingTable);

  // 3.2 粒子系统 A：大厅鎏金浮尘（90 颗）
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount * 2);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 26;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 6.8;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 6.8;
    dustSeed[i * 2] = Math.random() * Math.PI * 2;
    dustSeed[i * 2 + 1] = 0.4 + Math.random() * 0.8;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe6a3,
    size: 0.24,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.3 粒子系统 B：药神翡翠/金珀双螺旋治愈光尘（84 颗，支持彩色顶点）
  const herbCount = 84;
  const herbPos = new Float32Array(herbCount * 3);
  const herbCol = new Float32Array(herbCount * 3);
  const herbMeta = [];
  const colEmerald = new THREE.Color(0x10b981);
  const colAmber = new THREE.Color(0xfbbf24);
  const colMint = new THREE.Color(0x6ee7b7);
  for (let i = 0; i < herbCount; i++) {
    const c = i % 3 === 0 ? colAmber : i % 3 === 1 ? colEmerald : colMint;
    herbCol[i * 3] = c.r;
    herbCol[i * 3 + 1] = c.g;
    herbCol[i * 3 + 2] = c.b;
    herbMeta.push({
      angle: (i / herbCount) * Math.PI * 4,
      rad: 0.14 + (i % 7) * 0.045,
      speed: 1.2 + Math.random() * 1.4,
      rise: 0.35 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      burstOff: Math.random(),
    });
    herbPos[i * 3] = VIAL_X;
    herbPos[i * 3 + 1] = TABLE_H + 0.3;
    herbPos[i * 3 + 2] = VIAL_Z;
  }
  const herbGeo = tracker.geo(new THREE.BufferGeometry());
  herbGeo.setAttribute('position', new THREE.BufferAttribute(herbPos, 3));
  herbGeo.setAttribute('color', new THREE.BufferAttribute(herbCol, 3));
  const herbMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const herbPoints = new THREE.Points(herbGeo, herbMat);
  group.add(herbPoints);

  // 3.4 粒子系统 C：烛台连锁点火迸发火星（48 颗池化复用）
  const sparkCount = 48;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3 + 1] = -99;
    sparks.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffb347,
    size: 0.26,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  let sparkCursor = 0;
  function spawnCandleSparks(wx, wy, wz, burst = 6) {
    for (let k = 0; k < burst; k++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % sparkCount;
      sp.x = wx + (Math.random() - 0.5) * 0.06;
      sp.y = wy;
      sp.z = wz + (Math.random() - 0.5) * 0.06;
      sp.vx = (Math.random() - 0.5) * 0.7;
      sp.vy = 0.95 + Math.random() * 1.1;
      sp.vz = (Math.random() - 0.5) * 0.7;
      sp.maxLife = 0.55 + Math.random() * 0.45;
      sp.life = sp.maxLife;
    }
  }

  // 3.5 粒子系统 D：热汤香气蒸汽 & 彩窗香料星尘（64 颗）
  const steamCount = 64;
  const steamPos = new Float32Array(steamCount * 3);
  const steamData = [];
  for (let i = 0; i < steamCount; i++) {
    const src = clocheLids[i % clocheLids.length];
    steamData.push({
      baseX: src.worldX,
      baseY: src.worldY,
      baseZ: src.worldZ,
      age: Math.random(),
      speed: 0.22 + Math.random() * 0.26,
      drift: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5e4,
    size: 0.58,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  group.add(steamPoints);

  // 巴依彩窗异域香料星尘（40 颗）
  const spiceCount = 40;
  const spicePos = new Float32Array(spiceCount * 3);
  const spiceMeta = [];
  for (let i = 0; i < spiceCount; i++) {
    const winX = windowDefs[i % windowDefs.length].x;
    spiceMeta.push({
      winX,
      ox: (Math.random() - 0.5) * 2.4,
      y: 0.8 + Math.random() * 5.2,
      z: -4.2 + Math.random() * 3.0,
      spd: 0.35 + Math.random() * 0.45,
      ph: Math.random() * Math.PI * 2,
    });
    spicePos[i * 3] = winX;
    spicePos[i * 3 + 1] = 2.0;
    spicePos[i * 3 + 2] = -3.0;
  }
  const spiceGeo = tracker.geo(new THREE.BufferGeometry());
  spiceGeo.setAttribute('position', new THREE.BufferAttribute(spicePos, 3));
  const spiceMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0x6ee7b7,
    size: 0.3,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const spicePoints = new THREE.Points(spiceGeo, spiceMat);
  group.add(spicePoints);

  // =========================================================================
  // 阶段 4（创意化）：权威 4 出口 + 5 个深度 3D 联动微交互与光圈地标
  // =========================================================================
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      parlor: { x: -13.8, z: 1.1, spawnX: -11.8, spawnZ: 1.1, radius: 1.75, color: 0xfde68a },
      hallway: { x: -13.8, z: -1.4, spawnX: -11.8, spawnZ: -1.2, radius: 1.75, color: 0x93c5fd },
      garden: { x: 0.0, z: -2.2, spawnX: 0.0, spawnZ: -0.6, radius: 1.75, color: 0x6ee7b7 },
      kitchen: { x: 13.8, z: 0.3, spawnX: 11.8, spawnZ: 0.5, radius: 1.85, color: 0xfb923c },
    },
    SCENE_META.walkBounds
  );

  // 全部微交互运行时动画状态（无 setTimeout 依赖，100% 帧驱动零泄漏）
  const animState = {
    elapsed: 0,
    // 1) 药神秘药小瓶状态
    vialPulse: 0,      // 0..1 扩张涟漪进度
    vialActive: false,
    vialGlow: 0,
    vialCrystalPending: false,
    vialCrystalAt: 0,
    vialLoreIdx: 0,
    // 2) 12 支银烛台波浪点火状态
    candleMode: 0,     // 0=日常微光 -> 1=连锁盛焰 -> 2=连锁熄灯 -> 3=连锁重燃
    waveActive: false,
    waveStart: 0,
    waveTargetLevel: 1.0,
    waveTriggered: new Array(12).fill(false),
    // 3) 纯银摇铃与热汤蒸汽状态
    bellShake: 0,
    steamSurge: 0,
    menuIdx: 0,
    // 4) 巴依王国彩绘高窗激亮状态
    windowBoost: 0,
    windowLoreIdx: 0,
    // 5) 百年银器酒柜检视状态
    cabinetOpen: false,
    cabinetAnim: 0,
    cabinetLoreIdx: 0,
  };

  const vialLores = [
    '轻触鎏金秘药小瓶——翠绿与琥珀星辉如治愈涟漪层层漾开！那是巴依药神在宴会上亲手赠予维斯特利亚公爵府的珍奇圣药。',
    '瓶中流光轻轻旋转，淡淡草木清芳漫过红木长桌：据说只须一滴，便能抚平凛冬旅途的疲惫与魔力透支。',
    '翡翠微光映照在雪白丝缎桌布上，宛如《药神的宴会》那夜令人屏息的奇迹瞬间。',
  ];
  const feastMenus = [
    '叮铃——主厨揭开银盖：「今夜头盘：黑松露白菌奶油浓汤，配现烤蜂蜜黑麦软包！」',
    '叮铃——浓醇热气腾空而起：「主菜奉上：迷迭香蜂蜜炙烤北境雪雉，佐赤霞珠红酒酱汁！」',
    '叮铃——异域辛香四溢：「特供佳肴：巴依王国藏红花秘料烩鲜蔬，向远道而来的药神使团致敬！」',
    '叮铃——甜点侍者微笑致意：「压轴甜品：冰露白桃千层酥与焦糖奶布丁——希尔维亚小姐的最爱！」',
  ];
  const windowLores = [
    '三扇巴依王国礼仪彩绘高窗骤然绽放翠绿与绯金圣辉！丁达尔光束斜切长桌，折射出异域香料般的细碎星尘。',
    '左窗翠绿绘着巴依草药圣树，中窗绯金象征两邦盟约晚霞，右窗星蓝致敬维斯特利亚的凛冬极光。',
    '每当黄昏落日穿透彩窗，整座贵族餐厅便会化作流光溢彩的琥珀殿堂。',
  ];
  const cabinetLores = [
    '百年红木银器酒柜内灯亮起，玻璃门优雅微启：顶层鎏金浮雕大银盘乃初代公爵受封时王室御赐。',
    '中层纯银高壶上镌刻着细密冰莲徽记，历经三代贵族家宴依然光可鉴人。',
    '底层陈列着七十年前的北境冰酿——霜蓝酒液在暖灯下泛着冰晶般剔透的微光。',
  ];

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interMarkers.push(m);
  }

  // 全部 5 个微交互置于玩家走道侧且全部配旋转光圈
  const interactables = [
    {
      id: 'medicine_god_vial',
      label: '触碰药神赠礼·鎏金秘药小瓶',
      prompt: '按 [E] 触碰「药神赠礼·鎏金秘药小瓶」',
      x: -3.2,
      z: 1.0,
      radius: 2.05,
      onInteract(api) {
        animState.vialActive = true;
        animState.vialPulse = 0.001;
        animState.vialGlow = 1.0;
        animState.vialCrystalPending = true;
        animState.vialCrystalAt = animState.elapsed + 0.38;
        api.playSfx('magic');
        api.triggerAtmospherePulse({ color: 0x34d399, intensity: 6.4, x: VIAL_X, y: 2.3, z: VIAL_Z });
        api.notify(vialLores[animState.vialLoreIdx % vialLores.length], 4200);
        animState.vialLoreIdx++;
      },
    },
    {
      id: 'candelabra_ignition',
      label: '共鸣点亮12支银质多头烛台',
      prompt: '按 [E] 触发「银质多头烛台连锁波浪点火」',
      x: 2.0,
      z: 1.0,
      radius: 2.1,
      onInteract(api) {
        animState.candleMode = (animState.candleMode + 1) % 3;
        animState.waveActive = true;
        animState.waveStart = animState.elapsed;
        animState.waveTriggered.fill(false);

        if (animState.candleMode === 1) {
          animState.waveTargetLevel = 1.45;
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffb347, intensity: 6.0, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('自西向东连锁点燃！12支纯银多头烛台如金色潮汐次第腾起盛焰，满厅暖光熠熠生辉！', 3800);
        } else if (animState.candleMode === 2) {
          animState.waveTargetLevel = 0.0;
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('轻拂烛风——12支银烛自西向东次第敛息，只余彩绘玻璃窗外的流光静静洒落长桌。', 3600);
        } else {
          animState.waveTargetLevel = 0.92;
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffcf70, intensity: 4.8, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('星火复燃——12支银烛沿长桌波浪般重新亮起，回归公爵府晚宴的温柔烛影。', 3600);
        }
      },
    },
    {
      id: 'silver_service_bell',
      label: '摇响餐桌银质摇铃',
      prompt: '按 [E] 摇响「餐桌纯银摇铃」传菜',
      x: 6.4,
      z: 1.0,
      radius: 2.0,
      onInteract(api) {
        animState.bellShake = 1.0;
        animState.steamSurge = 1.0;
        api.playSfx('bell');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.4, x: 3.2, y: 2.1, z: -0.6 });
        api.notify(feastMenus[animState.menuIdx % feastMenus.length], 4200);
        animState.menuIdx++;
      },
    },
    {
      id: 'baiyi_stained_window',
      label: '观赏巴依王国礼仪彩绘高窗',
      prompt: '按 [E] 观赏「巴依王国礼仪彩绘高窗」',
      x: -7.8,
      z: -1.1,
      radius: 2.15,
      onInteract(api) {
        animState.windowBoost = 1.0;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xf59e0b, intensity: 5.2, x: -5.8, y: 4.2, z: -2.8 });
        api.notify(windowLores[animState.windowLoreIdx % windowLores.length], 4200);
        animState.windowLoreIdx++;
      },
    },
    {
      id: 'silverware_cabinet',
      label: '检视百年银器酒柜',
      prompt: '按 [E] 检视「百年红木银器酒柜」',
      x: 10.4,
      z: -1.4,
      radius: 2.15,
      onInteract(api) {
        animState.cabinetOpen = !animState.cabinetOpen;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.5, x: 10.6, y: 2.8, z: -3.2 });
        api.notify(cabinetLores[animState.cabinetLoreIdx % cabinetLores.length], 4200);
        animState.cabinetLoreIdx++;
      },
    },
  ];

  addInterMarker(-3.2, 1.0, 0x34d399);
  addInterMarker(2.0, 1.0, 0xfbbf24);
  addInterMarker(6.4, 1.0, 0xfde68a);
  addInterMarker(-7.8, -1.1, 0x6ee7b7);
  addInterMarker(10.4, -1.4, 0x93c5fd);

  // =========================================================================
  // 实时帧循环（昼夜天气联动 + 5 项 3D 机关状态变换 + 4 套粒子更新）
  // =========================================================================
  const tmpTopSky = new THREE.Color();
  const tmpHorSky = new THREE.Color();

  function update(dt, elapsed, env) {
    animState.elapsed = elapsed;
    const clampDt = Math.min(dt, 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const flash = env.lightningFlash || 0;
    const wind = env.windStrength || 0.25;

    // 1. 门外玫瑰庭院远景天幕与石灯随昼夜与闪电实时联动
    if (duskF > 0.45) {
      tmpTopSky.setHex(0x272a5c);
      tmpHorSky.setHex(0xffa968);
    } else if (nightF > 0.45) {
      tmpTopSky.setHex(0x0b142c);
      tmpHorSky.setHex(0x264070);
    } else {
      tmpTopSky.setHex(0x4b89e2);
      tmpHorSky.setHex(0xffe9d2);
    }
    skyBoxMat.uniforms.uTime.value = elapsed;
    skyBoxMat.uniforms.uTopCol.value.lerp(tmpTopSky, 0.08);
    skyBoxMat.uniforms.uHorCol.value.lerp(tmpHorSky, 0.08);
    skyBoxMat.uniforms.uFlash.value = flash;
    extLantern.update(elapsed, env);

    // 2. 三扇巴依王国礼仪彩绘玻璃高窗 + 激亮特效 + 地面彩窗光斑
    animState.windowBoost = Math.max(0, animState.windowBoost - clampDt * 0.28);
    const wBoost = animState.windowBoost;
    for (let i = 0; i < gothicWindows.length; i++) {
      const gw = gothicWindows[i];
      gw.handle.update(elapsed, env);
      gw.handle.glassMat.emissiveIntensity += wBoost * 1.45;
      if (gw.handle.shaft && wBoost > 0.01) {
        const boostCol = gw.theme === 'emerald' ? 0x6ee7b7 : gw.theme === 'crimson' ? 0xffb366 : 0x93c5fd;
        gw.handle.shaft.setState(boostCol, 0.32 + wBoost * 0.28 + flash * 0.2, elapsed);
      }
      windowLightPools[i].mat.opacity = 0.14 + duskF * 0.14 + sunF * 0.1 + wBoost * 0.34 + flash * 0.25;
    }

    // 3. 12 支银质多头烛台连锁波浪式点火（每支严格间隔 0.12s）
    if (animState.waveActive) {
      let allDone = true;
      for (let i = 0; i < candles.length; i++) {
        const delay = i * 0.12;
        if (elapsed >= animState.waveStart + delay) {
          if (!animState.waveTriggered[i]) {
            animState.waveTriggered[i] = true;
            const c = candles[i];
            c.targetLevel = animState.waveTargetLevel;
            c.lit = animState.waveTargetLevel > 0.05;
            c.surge = c.lit ? 1.0 : 0.0;
            if (c.lit) {
              spawnCandleSparks(c.worldX, c.worldY, c.worldZ, 6);
              if (i % 3 === 0) playSfx('fire');
              else if (i === candles.length - 1) playSfx('chime');
            }
          }
        } else {
          allDone = false;
        }
      }
      if (allDone) animState.waveActive = false;
    }

    // 更新全部 12 支蜡烛火舌、光晕与 4 座烛台点光源
    const cabLightSums = [0, 0, 0, 0];
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      c.level += (c.targetLevel - c.level) * Math.min(1, clampDt * 9.5);
      c.surge = Math.max(0, c.surge - clampDt * 2.4);
      const flick = 0.9 + 0.14 * Math.sin(elapsed * 11.2 + i * 1.7) + 0.06 * Math.cos(elapsed * 17.5 + i);
      const sc = Math.max(0.001, (c.level + c.surge * 0.65) * flick);
      const vis = c.level > 0.02;
      c.flameOuter.visible = vis;
      c.flameInner.visible = vis;
      c.halo.visible = vis;
      if (vis) {
        c.flameOuter.scale.set(0.85 + c.level * 0.25, sc, 0.85 + c.level * 0.25);
        c.flameInner.scale.set(0.85 + c.level * 0.2, sc * 0.95, 0.85 + c.level * 0.2);
        c.haloMat.opacity = Math.min(0.95, (0.52 * c.level + c.surge * 0.4) * flick);
        const hSize = 0.65 + c.level * 0.32 + c.surge * 0.45;
        c.halo.scale.set(hSize, hSize, 1);
      }
      cabLightSums[c.candelabraIdx] += c.level;
    }
    const nightWarmMult = 0.85 + duskF * 0.28 + nightF * 0.42;
    for (let k = 0; k < candelabraLights.length; k++) {
      const avg = cabLightSums[k] / 3;
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 8.4 + k * 2.3);
      candelabraLights[k].intensity = avg * 2.05 * nightWarmMult * fl;
    }

    // 4. 吊灯与壁灯、出口微光呼吸联动
    const overallCandleFactor = (cabLightSums[0] + cabLightSums[1] + cabLightSums[2] + cabLightSums[3]) / 12;
    const chandBoost = (0.72 + nightF * 0.35 + duskF * 0.22) * (0.65 + overallCandleFactor * 0.48);
    chandeliers.forEach((ch, idx) => {
      ch.handle.setBoost(chandBoost);
      ch.handle.update(elapsed);
      ch.halo.opacity = Math.min(0.75, 0.34 * chandBoost);
      crystalRings[idx].rotation.y = Math.sin(elapsed * 0.45 + idx * 1.5) * 0.14;
    });
    sconces.forEach((sc) => {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 6.8 + sc.phase);
      sc.bulbMat.emissiveIntensity = (1.35 + nightF * 0.85 + duskF * 0.45) * fl;
      sc.haloMat.opacity = (0.34 + nightF * 0.26 + duskF * 0.18) * fl;
    });
    doorGlowMats.forEach((dg) => {
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.2);
      if (dg.isBasic) dg.mat.opacity = dg.base * pulse;
      else dg.mat.emissiveIntensity = dg.base * (0.9 + duskF * 0.4 + nightF * 0.5) * pulse;
    });
    fillLightWest.intensity = 1.1 + duskF * 0.35 + nightF * 0.25 + overallCandleFactor * 0.35;
    fillLightEast.intensity = fillLightWest.intensity;

    // 5. 药神赠礼·鎏金秘药小瓶浮升自旋 + GLSL 双层治愈光环涟漪 + 延迟晶鸣
    if (animState.vialCrystalPending && elapsed >= animState.vialCrystalAt) {
      animState.vialCrystalPending = false;
      playSfx('crystal');
    }
    if (animState.vialActive) {
      animState.vialPulse += clampDt * 0.42;
      if (animState.vialPulse >= 1.0) {
        animState.vialPulse = 0;
        animState.vialActive = false;
      }
    }
    animState.vialGlow = Math.max(0, animState.vialGlow - clampDt * 0.32);
    const vGlow = animState.vialGlow;
    const lift = Math.sin(elapsed * 2.2) * 0.025 + Math.sin(Math.min(1, animState.vialPulse) * Math.PI) * 0.46;
    vialFloatGroup.position.y = 0.22 + lift;
    vialFloatGroup.rotation.y += clampDt * (0.55 + vGlow * 5.2);
    vialAmberBand.rotation.z = elapsed * (1.2 + vGlow * 4.0);
    vialLiquidMat.emissiveIntensity = 1.35 + vGlow * 2.4 + Math.sin(elapsed * 3.4) * 0.25;
    vialHaloMat.opacity = 0.45 + vGlow * 0.5 + Math.sin(elapsed * 3.1) * 0.1;
    const vHaloSc = 1.05 + vGlow * 1.45;
    vialHalo.scale.set(vHaloSc, vHaloSc, 1);
    vialRuneRing.rotation.z = -elapsed * (0.6 + vGlow * 3.5);
    vialRuneRingMat.opacity = 0.4 + vGlow * 0.55;
    vialLight.intensity = 1.25 + vGlow * 4.2;

    healRingMatFloor.uniforms.uTime.value = elapsed;
    healRingMatFloor.uniforms.uPulse.value = animState.vialPulse;
    healRingMatTable.uniforms.uTime.value = elapsed;
    healRingMatTable.uniforms.uPulse.value = animState.vialPulse;

    // 6. 纯银摇铃摇摆震颤 + 银盖汤盅热汤蒸汽与保温暖炭底光涌动
    if (animState.bellShake > 0.001) {
      animState.bellShake = Math.max(0, animState.bellShake - clampDt * 0.65);
      const s = animState.bellShake;
      silverBellBody.rotation.z = Math.sin(elapsed * 34.0) * 0.38 * s;
      silverBellBody.position.y = 0.02 + Math.abs(Math.sin(elapsed * 17.0)) * 0.08 * s;
    } else {
      silverBellBody.rotation.z *= 0.85;
      silverBellBody.position.y = 0.02;
    }
    animState.steamSurge = Math.max(0, animState.steamSurge - clampDt * 0.24);
    clocheLids.forEach((cl, idx) => {
      const vib = animState.bellShake * 0.025 * Math.sin(elapsed * 26 + idx);
      cl.group.position.y = 0.04 + Math.abs(vib);
      cl.group.rotation.z = vib * 1.4;
      clocheEmberMats[idx].opacity = 0.2 + animState.steamSurge * 0.48 + Math.sin(elapsed * 5.2 + idx * 1.3) * 0.06;
    });

    // 7. 百年银器酒柜门开合插值与内灯高光联动
    const targetCab = animState.cabinetOpen ? 1 : 0;
    animState.cabinetAnim += (targetCab - animState.cabinetAnim) * Math.min(1, clampDt * 4.8);
    cabDoorPivots.forEach((dp) => {
      dp.pivot.rotation.y = -dp.side * animState.cabinetAnim * 0.68;
    });
    cabinetLight.intensity = 0.65 + animState.cabinetAnim * 2.85 + nightF * 0.35;
    cabinetShinyItems.forEach((m) => {
      m.emissiveIntensity = 0.08 + animState.cabinetAnim * 0.42;
    });

    // 8. 更新全部 4 套粒子系统
    // 8A 浮尘
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ph = dustSeed[i * 2];
      const sp = dustSeed[i * 2 + 1];
      dArr[i * 3] += Math.sin(elapsed * 0.45 + ph) * clampDt * (0.14 + wind * 0.2);
      dArr[i * 3 + 1] += Math.cos(elapsed * 0.38 + ph) * clampDt * 0.1 * sp;
      if (dArr[i * 3] > 13.5) dArr[i * 3] = -13.5;
      if (dArr[i * 3] < -13.5) dArr[i * 3] = 13.5;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.34 + duskF * 0.22 + sunF * 0.16 + wBoost * 0.25;

    // 8B 药神翡翠/金珀双螺旋治愈光尘
    const hArr = herbGeo.attributes.position.array;
    for (let i = 0; i < herbCount; i++) {
      const hm = herbMeta[i];
      if (vGlow > 0.02 || animState.vialActive) {
        const prog = (animState.vialPulse * 1.35 + hm.burstOff * 0.65) % 1.0;
        const spiralRad = 0.16 + prog * (1.85 + vGlow * 1.15);
        const theta = hm.angle + elapsed * hm.speed * 1.9 + prog * 5.2;
        hArr[i * 3] = VIAL_X + Math.cos(theta) * spiralRad;
        hArr[i * 3 + 1] = TABLE_H + 0.22 + prog * (3.6 + hm.rise);
        hArr[i * 3 + 2] = VIAL_Z + Math.sin(theta) * spiralRad;
      } else {
        // 平时仅前 18 颗在瓶身周围悠然盘旋，其余静默藏于瓶芯
        if (i < 18) {
          const theta = hm.angle + elapsed * hm.speed * 0.7;
          const r = hm.rad;
          hArr[i * 3] = VIAL_X + Math.cos(theta) * r;
          hArr[i * 3 + 1] = TABLE_H + 0.18 + ((elapsed * 0.32 + hm.phase) % 0.95);
          hArr[i * 3 + 2] = VIAL_Z + Math.sin(theta) * r;
        } else {
          hArr[i * 3] = VIAL_X;
          hArr[i * 3 + 1] = -99;
          hArr[i * 3 + 2] = VIAL_Z;
        }
      }
    }
    herbGeo.attributes.position.needsUpdate = true;
    herbMat.size = 0.22 + vGlow * 0.2;
    herbMat.opacity = 0.55 + vGlow * 0.4;

    // 8C 烛台点火迸发火星
    const spArr = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const sp = sparks[i];
      if (sp.life > 0) {
        sp.life -= clampDt;
        sp.x += sp.vx * clampDt;
        sp.y += sp.vy * clampDt;
        sp.z += sp.vz * clampDt;
        sp.vy -= 1.25 * clampDt;
        spArr[i * 3] = sp.x;
        spArr[i * 3 + 1] = sp.life > 0 ? sp.y : -99;
        spArr[i * 3 + 2] = sp.z;
      } else {
        spArr[i * 3 + 1] = -99;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // 8D 热汤香气蒸汽 + 巴依彩窗香料星尘
    const stArr = steamGeo.attributes.position.array;
    const surge = animState.steamSurge;
    for (let i = 0; i < steamCount; i++) {
      const sd = steamData[i];
      sd.age = (sd.age + clampDt * sd.speed * (1.0 + surge * 1.85)) % 1.0;
      const spread = 0.14 + sd.age * (0.42 + surge * 0.58);
      stArr[i * 3] = sd.baseX + Math.sin(elapsed * 1.4 + sd.phase) * spread + sd.drift * sd.age;
      stArr[i * 3 + 1] = sd.baseY + sd.age * (1.25 + surge * 1.9);
      stArr[i * 3 + 2] = sd.baseZ + Math.cos(elapsed * 1.2 + sd.phase) * spread * 0.7;
    }
    steamGeo.attributes.position.needsUpdate = true;
    steamMat.opacity = 0.16 + surge * 0.58;
    steamMat.size = 0.48 + surge * 0.52;

    const spcArr = spiceGeo.attributes.position.array;
    for (let i = 0; i < spiceCount; i++) {
      const sm = spiceMeta[i];
      sm.y -= clampDt * sm.spd * (0.45 + wBoost * 1.6);
      if (sm.y < 0.3) sm.y = 5.8 + Math.random() * 1.1;
      spcArr[i * 3] = sm.winX + sm.ox + Math.sin(elapsed * 1.5 + sm.ph) * 0.35;
      spcArr[i * 3 + 1] = sm.y;
      spcArr[i * 3 + 2] = sm.z + Math.cos(elapsed * 1.1 + sm.ph) * 0.25;
    }
    spiceGeo.attributes.position.needsUpdate = true;
    spiceMat.opacity = wBoost * 0.85;

    // 9. 更新全部出口与微交互地标光圈
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interMarkers) im.update(elapsed);
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["dining"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["dining"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/dining/far.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」远景层精修增强（R1 / R7）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损探测 dining.js 后墙左右墙段、三扇巴依彩绘高窗玻璃及门外平片天幕，精准开透窗并在 dispose() 100% 复原；
 * 2. 补建厚重雪瓷石砌深窗洞内衬、外层哥特石棂与花园门深石过梁内壁，彻底消除单面穿帮；
 * 3. 窗外全弧严格位于 z < BACK_Z - 1.2 (-6.3) 处挂载微弧全景画幅 assets/world3d/backdrops/dining_far.webp，
 *    搭配延伸雪瓷观景露台栏杆、庭院暖金石灯柱、暮色玫瑰绿篱柏影与 GLSL 大气薄雾层，塑造立体视差景深；
 * 4. 沿三扇宴会高窗与玫瑰花园玻璃门斜射入厅的体积光尘（H.createSunbeamDustMotes）、窗外轻盈星尘与微雪，
 *    实时响应 dawn / noon / dusk / night / wind / lightning，全程零每帧 GC。
 */

const BACK_WALL_Z = -5.1;

// 与 dining.js 三扇巴依礼仪彩绘高窗精确对齐（pane: w=2.25, h=5.35, center y=4.45, z=-4.92）
const DINING_WINDOWS = [
  { x: -8.0, y: 4.45, w: 2.25, h: 5.35, theme: 'emerald', az: 0.24, side: 'left' },
  { x: -3.7, y: 4.45, w: 2.25, h: 5.35, theme: 'crimson', az: 0.16, side: 'left' },
  { x: 6.9, y: 4.45, w: 2.25, h: 5.35, theme: 'cobalt', az: -0.2, side: 'right' },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.5, maxX: 9.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_far';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始可见性与材质属性
  const restorers = [];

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

  // =========================================================================
  // 1. 无损探测 dining.js 后墙墙段、三扇高窗玻璃与原门外平片天幕
  // =========================================================================
  const found = {
    leftWall: null,
    rightWall: null,
    gothicPanes: [],
    gardenSkyPlane: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右主墙体：BoxGeometry(14.35, 8.4, 0.24)，位于 x = ±8.425, y = 4.2, z = -5.1
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 14.35) < 0.15 &&
        Math.abs((params.height || 0) - 8.4) < 0.15 &&
        Math.abs((params.depth || 0) - 0.24) < 0.08 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.15
      ) {
        if (tmpWorld.x < -1.0) found.leftWall = obj;
        else if (tmpWorld.x > 1.0) found.rightWall = obj;
        return;
      }

      // 三扇巴依彩绘高窗玻璃面：PlaneGeometry(2.25, 5.35)，emissiveMap 存在，位于 y ≈ 4.45, z ≈ -4.92
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.25) < 0.12 &&
        Math.abs((params.height || 0) - 5.35) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpWorld.z - (BACK_WALL_Z + 0.18)) < 0.28
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 门外原有单色渐变天幕平片（PlaneGeometry(8.4, 6.2), z = -8.7），会遮挡右半扇中窗与全景画幅
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 8.4) < 0.2 &&
        Math.abs((params.height || 0) - 6.2) < 0.2 &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uTopCol &&
        obj.material.uniforms.uHorCol
      ) {
        found.gardenSkyPlane = obj;
      }
    });
  }

  // 共享深石窗框内壁与鎏金窗棂材质
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e0d4,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null,
    bumpScale: 0.024,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const revealDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8c3ba,
    roughness: 0.68,
    metalness: 0.06,
  }));

  // 1a. 为后墙左段（开 2 扇高窗：-8.0, -3.7）与右段（开 1 扇高窗：+6.9）无损开孔并保留原锦缎壁纸 UV
  const wallCutDefs = [
    {
      mesh: found.leftWall,
      minX: -15.6,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'left'),
    },
    {
      mesh: found.rightWall,
      minX: 1.25,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'right'),
    },
  ];

  const revealDepth = 0.56;
  const revealCenterZ = BACK_WALL_Z - 0.14;
  const revealThick = 0.095;

  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    hideTemporarily(def.mesh);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(def.minX, 0);
    wallShape.lineTo(def.minX + def.width, 0);
    wallShape.lineTo(def.minX + def.width, 8.4);
    wallShape.lineTo(def.minX, 8.4);
    wallShape.closePath();

    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      // 孔洞四周精准内缩 0.035m，严密隐藏于窗框石套内侧，任意侧视角度零漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035; // 1.81m，严格高于护墙腰线(1.775m)
      const y1 = ws.y + ws.h * 0.5 - 0.035; // 7.09m，严格低于顶角檐口与窗帘挂杆(7.55m)

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 补建厚重深石窗洞四壁内衬（消除墙面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.12, revealDepth));
      const horizGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(horizGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.44, revealCenterZ);
      const botRev = new THREE.Mesh(horizGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.44, revealCenterZ);

      // 窗洞外侧石砌垂棂、鎏金横楣与外部石雕窗台滴水沿（前后双层窗格视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, openH, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.34);

      const outerTransomHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.06, 0.08)),
        revealStoneMat
      );
      outerTransomHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.34);

      const outerTransomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.05, 0.075)),
        revealStoneMat
      );
      outerTransomMid.position.set(ws.x, y0 + openH * 0.34, BACK_WALL_Z - 0.34);

      const goldBarHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.02, 0.026, 0.095)),
        revealGoldMat
      );
      goldBarHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.31);

      const outerSill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.48, 0.16, 0.34)),
        revealDarkStoneMat
      );
      outerSill.position.set(ws.x, y0 - 0.1, BACK_WALL_Z - 0.42);

      group.add(
        leftRev,
        rightRev,
        topRev,
        botRev,
        outerMullion,
        outerTransomHigh,
        outerTransomMid,
        goldBarHigh,
        outerSill
      );
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 12));
    remapWallUv(wallGeo, def.minX, def.width, 0, 8.4);
    // 复用 dining.js 原锦缎壁纸材质（绝不加入 tracker.mat，避免 dispose 销毁主场景材质）
    const cutWallMesh = new THREE.Mesh(wallGeo, def.mesh.material);
    cutWallMesh.position.set(0, 0, BACK_WALL_Z + 0.12);
    cutWallMesh.receiveShadow = true;
    group.add(cutWallMesh);
  }

  // 后墙背侧外立面石砌遮光衬板（严格使用原孔洞形状 + BackSide，零镜像、杜绝斜向穿帮）
  const backShellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262c3d,
    roughness: 0.9,
    side: THREE.BackSide,
  }));
  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    const bs = new THREE.Shape();
    bs.moveTo(def.minX, 0);
    bs.lineTo(def.minX + def.width, 0);
    bs.lineTo(def.minX + def.width, 8.4);
    bs.lineTo(def.minX, 8.4);
    bs.closePath();
    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      const hole = new THREE.Path();
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.035;
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      bs.holes.push(hole);
    }
    const bsGeo = tracker.geo(new THREE.ShapeGeometry(bs, 8));
    const bsMesh = new THREE.Mesh(bsGeo, backShellMat);
    bsMesh.position.set(0, 0, BACK_WALL_Z - 0.22);
    group.add(bsMesh);
  }

  // 为正中玫瑰花园玻璃双开门（x∈[-1.25, +1.25], y∈[0, 4.4]）增补厚重深石门洞内衬
  {
    const jambDepth = 0.58;
    const jambZ = BACK_WALL_Z - 0.14;
    const doorSideGeo = tracker.geo(new THREE.BoxGeometry(0.12, 4.42, jambDepth));
    const dLeft = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dLeft.position.set(-1.26, 2.21, jambZ);
    const dRight = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dRight.position.set(1.26, 2.21, jambZ);
    const dHead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.68, 0.14, jambDepth)),
      revealStoneMat
    );
    dHead.position.set(0, 4.44, jambZ);
    const dThreshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.64, 0.08, 0.72)),
      revealStoneMat
    );
    dThreshold.position.set(0, 0.04, BACK_WALL_Z - 0.18);
    group.add(dLeft, dRight, dHead, dThreshold);
  }

  // 1b. 将三扇巴依彩绘高窗玻璃无损设为清透半透琉璃，既保留巴依彩绘纹样与互动激亮，又清晰透视窗外暮色宫廷与山城全景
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

  // 1c. 临时隐藏原门外单色平片天幕（z = -8.7），确保高窗与花园门无缝直通窗外立体露台与微弧全景画幅
  if (found.gardenSkyPlane) {
    hideTemporarily(found.gardenSkyPlane);
  }

  // 1d. 可逆替换门外玫瑰拱门上的突兀亮玫红低模多面体花球，改配垂蔓常春藤与霜白玫瑰簇（协调皇家蓝鎏金暮色）
  const exteriorFoliageClusters = [];
  if (built && built.group) {
    const tmpBloomPos = new THREE.Vector3();
    let replacedArchBlooms = 0;
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'DodecahedronGeometry') return;
      const r = (obj.geometry.parameters && obj.geometry.parameters.radius) || 0;
      if (Math.abs(r - 0.14) > 0.015) return;
      obj.getWorldPosition(tmpBloomPos);
      if (tmpBloomPos.z < BACK_WALL_Z - 1.2) {
        hideTemporarily(obj);
        replacedArchBlooms++;
      }
    });
    if (replacedArchBlooms > 0) {
      const snowBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfdfbf7,
        emissive: new THREE.Color(0xdbeafe),
        emissiveIntensity: 0.18,
        roughness: 0.56,
      }));
      const snowBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.105, 1));
      for (let i = 0; i < 11; i++) {
        const a = (i / 10) * Math.PI;
        const b = new THREE.Mesh(snowBloomGeo, snowBloomMat);
        b.position.set(Math.cos(a) * 1.55, 2.1 + Math.sin(a) * 1.55, BACK_WALL_Z - 1.66);
        b.scale.set(1.0, 0.85, 0.9);
        group.add(b);
      }
      for (const side of [-1, 1]) {
        const vine = H.createLayeredFoliageCluster(tracker, {
          variant: 'vine',
          style: 'ivy',
          width: 1.1,
          height: 2.25,
          depth: 0.45,
          layers: 5,
          color: 0xdceee4,
          swayAmp: 0.032,
          withShadow: false,
          seed: side < 0 ? 71 : 83,
        });
        vine.position.set(side * 1.38, 3.65, BACK_WALL_Z - 1.68);
        group.add(vine);
        exteriorFoliageClusters.push(vine);
      }
    }
  }

  // =========================================================================
  // 2. 窗外微弧全景画幅 dining_far.webp（全弧严格 z < BACK_Z - 1.2 = -6.3）
  //    投影几何校核：
  //    - width = 48, height = 13.8, curveRadius = 86, position = (0, 5.15, -13.6)
  //    - thetaMax = 24 / 86 = 0.2791 rad => 弧端前凸 deltaZ = (1 - cos(0.2791)) * 86 = 3.33m
  //    - 弧端最前处 z = -13.6 + 3.33 = -10.27 < -6.3（净退 3.97m），全视角零穿墙、零漏边！
  //    - 纵向覆盖 y ∈ [-1.75, +12.05]，透过三扇高窗（y_bd ∈ [0.51, 8.82]）精准映射 v ∈ [0.16, 0.77]，
  //      让远山古堡尖顶、暮金夕霞、哥特窗拱与璀璨吊灯黄金露头于三扇宴会高窗与花园门中！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/dining_far.webp',
    fallbackType: 'manor',
    width: 48,
    height: 13.8,
    curveRadius: 86,
    fog: true,
    opacity: 1.0,
    tint: 0xfff8ee,
    edgeFade: false,
    emissiveIntensity: 0.58,
    parallax: 0.1,
    segsX: 38,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.15, -13.6);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 窗外中远景立体视差层次：延伸雪瓷观景露台、暖金庭院灯柱、手绘层次灌木与霜松剪影
  //    全部构件严格布置于 z ∈ [-9.6, -6.5]（严格 < BACK_Z - 1.2 = -6.3），
  //    且高度控制在 y <= 3.15 以内，让三扇高窗中上段无遮挡尽览远山古堡与暮色宫廷！
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'dining_exterior_terrace_far';
  group.add(exteriorGroup);

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf8,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.marble : null,
    bumpScale: 0.018,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.3,
    metalness: 0.85,
  }));
  const extLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 2.2,
    roughness: 0.14,
  }));
  const extIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222836,
    roughness: 0.44,
    metalness: 0.82,
  }));

  // 3a. 左右延伸雪瓷观景露台石板与石雕护栏（无缝衔接 dining.js 既有中央 extRail x∈[-2.8,+2.8], z=-7.4）
  const wingSpans = [
    { x0: -12.6, x1: -2.8 },
    { x0: 2.8, x1: 11.8 },
  ];
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.044, 0.14),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.042, 0.64),
    new THREE.Vector2(0.058, 0.78),
    new THREE.Vector2(0.002, 0.8),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 8));

  for (let s = 0; s < wingSpans.length; s++) {
    const sp = wingSpans[s];
    const spanW = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;

    const deck = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.22, 2.2)),
      extMarbleMat
    );
    deck.position.set(midX, -0.08, -6.65);

    const railCoping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.14, 0.24)),
      extMarbleMat
    );
    railCoping.position.set(midX, 0.96, -7.42);

    const railPlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.16, 0.26)),
      extMarbleMat
    );
    railPlinth.position.set(midX, 0.1, -7.42);

    exteriorGroup.add(deck, railCoping, railPlinth);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      const bal = new THREE.Mesh(balusterGeo, extMarbleMat);
      bal.position.set(bx, 0.14, -7.42);
      exteriorGroup.add(bal);
    }
  }

  // 3b. 露台石雕灯柱与暖金宫廷玻璃灯笼（零 PointLight，由自发光与柔辉精灵表达夜色灯火）
  const extLampHalos = [];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.38, 1.18, 0.38));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.1, 0.46));
  const lanternPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.048, 0.68, 8));
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.36, 6));
  const lanternRoofGeo = tracker.geo(new THREE.ConeGeometry(0.22, 0.2, 6));
  const lanternFinialGeo = tracker.geo(new THREE.SphereGeometry(0.04, 8, 8));

  const terraceLampXs = [-10.2, -6.4, -2.85, 2.85, 5.4, 8.8];
  for (let i = 0; i < terraceLampXs.length; i++) {
    const lx = terraceLampXs[i];
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -7.42);

    const pier = new THREE.Mesh(pierGeo, extMarbleMat);
    pier.position.y = 0.59;
    const cap = new THREE.Mesh(pierCapGeo, extMarbleMat);
    cap.position.y = 1.22;
    const pole = new THREE.Mesh(lanternPoleGeo, extIronMat);
    pole.position.y = 1.58;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.015, 6, 12)), extGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.88;
    const cage = new THREE.Mesh(lanternCageGeo, extLampGlassMat);
    cage.position.y = 2.08;
    const roof = new THREE.Mesh(lanternRoofGeo, extIronMat);
    roof.position.y = 2.34;
    const fin = new THREE.Mesh(lanternFinialGeo, extGoldMat);
    fin.position.y = 2.47;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd27a,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 2.1, 0.08);
    halo.scale.set(2.15, 2.15, 1);
    extLampHalos.push({ mat: haloMat, sprite: halo, phase: i * 1.45 });

    lg.add(pier, cap, pole, collar, cage, roof, fin, halo);
    exteriorGroup.add(lg);
  }

  // 3c. 窗外庭院手绘多叶层霜松与银叶霜花灌木（H.createLayeredFoliageCluster，彻底消除球体/纸锥感，高 <= 3.1m）
  const gardenSpots = [
    { x: -9.5, z: -8.6, w: 2.2, h: 1.9, style: 'snowPine', seed: 101 },
    { x: -6.8, z: -8.9, w: 1.9, h: 1.35, style: 'frostBloom', seed: 113 },
    { x: -4.4, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 127 },
    { x: -1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 139 },
    { x: 1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 151 },
    { x: 4.5, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 163 },
    { x: 7.4, z: -8.9, w: 1.9, h: 1.4, style: 'frostBloom', seed: 179 },
    { x: 9.8, z: -8.6, w: 2.2, h: 1.95, style: 'snowPine', seed: 191 },
  ];
  for (let i = 0; i < gardenSpots.length; i++) {
    const sp = gardenSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: 1.45,
      layers: isSoftware ? 5 : 7,
      color: sp.style === 'frostBloom' ? 0xe8f3ff : 0xd0e3ef,
      swayAmp: 0.036,
      withShadow: false,
      seed: sp.seed,
    });
    cluster.position.set(sp.x, 0.08, sp.z);
    exteriorGroup.add(cluster);
    exteriorFoliageClusters.push(cluster);
  }

  // 3d. 窗外暮金/深蓝柔雾大气过渡幕（z = -6.45，严格 < BACK_Z - 1.2）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uLowCol: { value: new THREE.Color(0xffbe7c) },
      uHighCol: { value: new THREE.Color(0x2d4a8a) },
      uOpacity: { value: 0.16 },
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
      uniform vec3 uLowCol;
      uniform vec3 uHighCol;
      uniform float uOpacity;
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
        float drift = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 3.1));
        vec3 col = mix(uLowCol, uHighCol, smoothstep(0.12, 0.85, vUv.y));
        float band = smoothstep(0.98, 0.08, vUv.y) * (0.62 + 0.38 * drift);
        float alpha = band * uOpacity;
        if (uLightning > 0.01) {
          col += vec3(0.84, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.88, alpha + uLightning * 0.24);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmosphereMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(34, 12.2)),
    extAtmosphereMat
  );
  extAtmosphereMesh.position.set(0, 4.9, -6.45);
  group.add(extAtmosphereMesh);

  // =========================================================================
  // 4. R7 沿宴会高窗斜射入厅的体积光尘（H.createSunbeamDustMotes）+ 窗外星尘微雪 + 窗框折射柔辉
  // =========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.66 : 1.0;

  // 4a. 三扇巴依礼仪高窗斜射入厅的暖金/翠金/冰蓝体积光尘束
  for (let i = 0; i < DINING_WINDOWS.length; i++) {
    const ws = DINING_WINDOWS[i];
    const palette = ws.theme === 'emerald'
      ? [0xffe7a3, 0xa7f3d0, 0xfff7dc, 0xbae6fd]
      : ws.theme === 'crimson'
        ? [0xffd896, 0xfff3d4, 0xffb878, 0xe0f2fe]
        : [0xbae6fd, 0xffe9a8, 0x93c5fd, 0xfff6dc];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(48 * densityScale),
      width: ws.w * 1.15,
      height: 5.2,
      depth: 3.1,
      colors: palette,
      size: 21,
      opacity: 0.64,
      speed: 0.26,
      seed: 411 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.65,
      ws.y - 1.35,
      -2.55
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.64, kind: 'interior' });
  }

  // 4b. 正中玫瑰花园玻璃门斜洒入厅的柔润暮光/月华光尘
  const gardenDoorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(42 * densityScale),
    width: 2.7,
    height: 3.8,
    depth: 2.8,
    colors: [0xffe8a8, 0xd1fae5, 0xbae6fd, 0xfff8e6],
    size: 19,
    opacity: 0.56,
    speed: 0.22,
    seed: 619,
  });
  gardenDoorMotes.group.position.set(0, 2.25, -2.95);
  gardenDoorMotes.group.rotation.set(0.32, 0, 0);
  group.add(gardenDoorMotes.group);
  moteHandles.push({ handle: gardenDoorMotes, baseOpacity: 0.56, kind: 'interior' });

  // 4c. 窗外庭院星芒流光层（H.createSunbeamDustMotes，位于 z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(88 * densityScale),
    width: 28,
    height: 8.6,
    depth: 3.2,
    colors: [0xffe7a3, 0xbae6fd, 0xfff5d6, 0x93c5fd],
    size: 25,
    opacity: 0.66,
    speed: 0.18,
    seed: 827,
  });
  extStarMotes.group.position.set(0, 4.8, -8.4);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.66, kind: 'exterior' });

  // 4d. 窗外轻盈漂浮雪尘/花萤（池化 TypedArray，零每帧 GC，z ∈ [-6.6, -9.6]）
  const driftCount = Math.round(130 * densityScale);
  const driftPos = new Float32Array(driftCount * 3);
  const driftVel = new Float32Array(driftCount * 3);
  const driftPhase = new Float32Array(driftCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < driftCount; i++) {
    const i3 = i * 3;
    driftPos[i3] = (nextRand() - 0.5) * 28;
    driftPos[i3 + 1] = 0.25 + nextRand() * 9.2;
    driftPos[i3 + 2] = -6.6 - nextRand() * 3.0;
    driftVel[i3] = -0.18 - nextRand() * 0.24;
    driftVel[i3 + 1] = -0.34 - nextRand() * 0.42;
    driftVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    driftPhase[i] = nextRand() * Math.PI * 2;
  }
  const driftGeo = tracker.geo(new THREE.BufferGeometry());
  driftGeo.setAttribute('position', new THREE.BufferAttribute(driftPos, 3));
  const driftMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0d4,
    size: 0.3,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const driftPoints = new THREE.Points(driftGeo, driftMat);
  group.add(driftPoints);

  // 4e. 宴会高窗与花园门内沿折射柔辉精灵（突出室内暖烛与窗外暮蓝的冷暖反差）
  const windowGlowSprites = [];
  for (let i = 0; i < DINING_WINDOWS.length; i++) {
    const ws = DINING_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: ws.theme === 'crimson' ? 0xffd194 : ws.theme === 'emerald' ? 0xc8f7e4 : 0xbae6fd,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y, BACK_WALL_Z + 0.04);
    sp.scale.set(ws.w * 2.1, ws.h * 1.38, 1);
    group.add(sp);
    windowGlowSprites.push({ mat: spMat, theme: ws.theme, phase: i * 1.4 });
  }
  {
    const doorGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xd1fae5,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const doorGlow = new THREE.Sprite(doorGlowMat);
    doorGlow.position.set(0, 2.35, BACK_WALL_Z - 0.35);
    doorGlow.scale.set(4.8, 5.2, 1);
    group.add(doorGlow);
    windowGlowSprites.push({ mat: doorGlowMat, theme: 'garden', phase: 4.1 });
  }

  // =========================================================================
  // 5. 零 GC 预分配颜色 Scratch 与实时昼夜天气响应
  // =========================================================================
  const colMistLowDay = new THREE.Color(0xfff1dc);
  const colMistLowDusk = new THREE.Color(0xffb878);
  const colMistLowNight = new THREE.Color(0x2c4b85);

  const colMistHighDay = new THREE.Color(0x93c5fd);
  const colMistHighDusk = new THREE.Color(0x4b4a8c);
  const colMistHighNight = new THREE.Color(0x13224a);

  const colDriftDay = new THREE.Color(0xfff7e2);
  const colDriftDusk = new THREE.Color(0xffd9a0);
  const colDriftNight = new THREE.Color(0xcde8ff);

  const colWinDay = new THREE.Color(0xfff4d8);
  const colWinDusk = new THREE.Color(0xffc98e);
  const colWinNight = new THREE.Color(0x8bc5ff);

  const colBackdropEmissiveDay = new THREE.Color(0xfff6e5);
  const colBackdropEmissiveDusk = new THREE.Color(0xffd6a5);
  const colBackdropEmissiveNight = new THREE.Color(0x88b2f8);

  const tmpLow = new THREE.Color();
  const tmpHigh = new THREE.Color();
  const tmpWin = new THREE.Color();
  const tmpEm = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新微弧全景画幅视差与昼夜/闪电自发光氛围
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpEm.copy(colBackdropEmissiveDay);
      if (dusk > 0.01) tmpEm.lerp(colBackdropEmissiveDusk, dusk * 0.78);
      if (night > 0.01) tmpEm.lerp(colBackdropEmissiveNight, night * 0.85);
      backdrop.material.emissive.copy(tmpEm);
      backdrop.material.emissiveIntensity =
        0.48 + sun * 0.24 + dusk * 0.22 + night * 0.16 + lightning * 0.6;
    }

    // 5b. 半透彩绘琉璃随昼夜轻微调优通透度
    const targetGlassOp = 0.34 + dusk * 0.06 + night * 0.04;
    for (let i = 0; i < translucentGlassMats.length; i++) {
      translucentGlassMats[i].opacity = targetGlassOp;
    }

    // 5c. 窗外暮金/深蓝柔雾薄幕
    tmpLow.copy(colMistLowDay);
    tmpHigh.copy(colMistHighDay);
    if (dusk > 0.01) {
      tmpLow.lerp(colMistLowDusk, dusk * 0.82);
      tmpHigh.lerp(colMistHighDusk, dusk * 0.76);
    }
    if (night > 0.01) {
      tmpLow.lerp(colMistLowNight, night * 0.88);
      tmpHigh.lerp(colMistHighNight, night * 0.9);
    }
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uLowCol.value.copy(tmpLow);
    extAtmosphereMat.uniforms.uHighCol.value.copy(tmpHigh);
    extAtmosphereMat.uniforms.uOpacity.value =
      0.11 + (e.fogDensity || 0) * 0.24 + dusk * 0.08 + night * 0.09;
    extAtmosphereMat.uniforms.uLightning.value = lightning;

    // 5d. 窗外露台暖金灯柱随夜色亮起并柔和微颤
    const lampLevel = 0.34 + dusk * 0.56 + night * 0.78;
    extLampGlassMat.emissiveIntensity = 1.45 + lampLevel * 1.15;
    for (let i = 0; i < extLampHalos.length; i++) {
      const lh = extLampHalos[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.4 + lh.phase);
      lh.mat.opacity = Math.min(0.9, lampLevel * 0.52 * flk);
      const sc = 1.95 + 0.28 * flk + night * 0.25;
      lh.sprite.scale.set(sc, sc, 1);
    }

    // 5e. 室内外体积光尘束更新
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extMult = 0.68 + dusk * 0.34 + night * 0.46 + sun * 0.14;
          uOp.value = Math.min(0.94, item.baseOpacity * extMult);
        } else {
          const intMult = 0.72 + sun * 0.28 + dusk * 0.36 + night * 0.18 + lightning * 0.32;
          uOp.value = Math.min(0.95, item.baseOpacity * intMult);
        }
      }
    }

    // 5f. 窗外轻盈漂浮雪尘/星芒更新（零每帧分配）
    tmpLow.copy(colDriftDay);
    if (dusk > 0.01) tmpLow.lerp(colDriftDusk, dusk * 0.68);
    if (night > 0.01) tmpLow.lerp(colDriftNight, night * 0.8);
    driftMat.color.copy(tmpLow);
    driftMat.opacity = Math.min(0.86, 0.44 + dusk * 0.22 + night * 0.28);

    const posAttr = driftGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.25;
    for (let i = 0; i < driftCount; i++) {
      const i3 = i * 3;
      const ph = driftPhase[i];
      let x = arr[i3] + (driftVel[i3] * gust + Math.sin(elapsed * 0.88 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + driftVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (driftVel[i3 + 2] + Math.cos(elapsed * 0.62 + ph) * 0.06) * safeDt;

      if (y < 0.15) y = 9.45;
      else if (y > 9.6) y = 0.2;
      if (x < -14.2) x = 14.2;
      else if (x > 14.2) x = -14.2;
      if (z < -9.7) z = -6.6;
      else if (z > -6.55) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5g. 窗框内沿折射柔辉呼吸
    tmpWin.copy(colWinDay);
    if (dusk > 0.01) tmpWin.lerp(colWinDusk, dusk * 0.72);
    if (night > 0.01) tmpWin.lerp(colWinNight, night * 0.82);
    const glowBase = 0.2 + sun * 0.12 + dusk * 0.16 + night * 0.12 + lightning * 0.34;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.9 + wg.phase);
      wg.mat.color.copy(tmpWin);
      wg.mat.opacity = Math.min(0.72, glowBase * breathe);
    }

    // 5h. 窗外常春藤蔓与霜松霜花灌木随风微摆
    for (let i = 0; i < exteriorFoliageClusters.length; i++) {
      exteriorFoliageClusters[i].update(elapsed + i * 0.55, e);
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
 * js/world3d/layers/dining/near.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」前景框景、中景建筑精修与全接地阴影层（R2 / R3 / R4）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心职责：
 * 1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，留空中央长餐桌与主通道）：
 *    三跨宏伟斜角哥特宴会拱廊（H.createExtrudedGothicArch）+ 皇家蓝鎏金丝绒礼仪垂幔
 *    （H.createDrapedFabricBanner）+ 上缘拱肩斜垂幔与鎏金饰带，完美衔接 y=8.4 藻井天花；
 * 2. R3 中景宴会厅立面解积木化：
 *    - 三扇巴依彩绘高窗与中央玫瑰花园玻璃门增补斜角哥特石套、四叶草窗肋与雕花滴水窗台；
 *    - 采用安全克隆平铺的 worldTex.bumps.ashlar / marble PBR 微浮雕精修齿饰檐口、护墙板框饰与 8 根科林斯壁柱；
 *    - 正中花园门上方与东西翼墙增挂威斯特利亚皇家蓝鎏金纹章大挂毯与礼仪吊旗；
 * 3. R4 地坪礼仪修饰与全场景精准接触阴影（H.createContactShadowDecal）：
 *    - 绯红宴会大地毯四周增补鎏金压边与黄铜压毯杆精雕卡扣，外周雪瓷大理石边带增补柔光镜面镀层；
 *    - 覆盖长餐桌及 8 条桌腿、12 把餐椅、百年银器酒柜、2 座鲜花壁龛、8 根壁柱、4 扇门扉与前景拱柱，彻底消除悬浮感。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_near';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始低模窗帘圆柱可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且稳落于主地坪 z <= 4.6 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.55, 4.15);

  // 安全克隆共享 PBR 微浮雕贴图以配置独立平铺倍率，绝不污染全局贴图库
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
  // 共享 PBR 微浮雕建筑材质库（全归 tracker 托管）
  // =========================================================================
  const mats = {
    ashlarCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xece6da,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.03,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.6,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2dbcf,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 1.5),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 1.5),
      roughness: 0.56,
      metalness: 0.07,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 1),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 1),
      roughness: 0.34,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    deepMahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d17,
      roughness: 0.38,
      metalness: 0.08,
    })),
    marbleSheen: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      roughness: 0.09,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
  };

  // 收集全部可动垂坠帷幕/挂毯用于室内暖气流微摆
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(
    x,
    z,
    w,
    d,
    opacity = 0.42,
    { shape = 'oval', y = 0.011, rotY = 0, color = 0x101420 } = {}
  ) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.15 > walkBounds.maxZ + 0.5）
  //    三跨哥特宴会拱廊：中央主跨净宽 11.4m（内缘 ±5.70m），完整留空中央长餐桌、
  //    双水晶吊灯与玫瑰花园正门，hero / near / props / far 四机位零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dining_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.15, width: 7.82 },
    { x: 0.0, width: 12.4 },
    { x: 11.15, width: 7.82 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.12,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.63,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增设雪瓷大理石线脚柱身、鎏金柱头带、拱肩纹章宝石与顶部托架
  const coupledPierXs = [-6.72, 6.72];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.96, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.84));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.44, 0.78));
  const seamGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.48, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 5.02, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.18, frontArchZ);
    const corbel = new THREE.Mesh(seamCorbelGeo, mats.ashlarTrim);
    corbel.position.set(px, 7.86, frontArchZ);
    const gem = new THREE.Mesh(seamGemGeo, mats.champagneGold);
    gem.position.set(px, 7.18, frontArchZ + 0.36);
    gem.scale.set(0.84, 1.32, 0.44);
    fgGroup.add(shaft, base, cap, goldBand, corbel, gem);
  }

  // 前景顶部连续雕花檐口横梁与鎏金饰带，严密衔接 y = 8.4 藻井天花（高仰角亦无悬浮）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W - 0.1, 0.42, 0.72)),
    mats.ashlarFrieze
  );
  fgFrieze.position.set(0, 8.2, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 7.98, frontArchZ);
  const fgCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.14, 0.82)),
    mats.ashlarTrim
  );
  fgCrown.position.set(0, 8.38, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCrown);

  // 前景皇家蓝鎏金丝绒礼仪束腰垂幔（z = frontArchZ - 0.44 = 3.71 > walkBounds.maxZ + 0.5）
  const fgCurtainZ = frontArchZ - 0.44;
  const fgCurtainSpecs = [
    { x: -14.84, w: 0.92, side: -1, phase: 0.3 },
    { x: -7.58, w: 0.94, side: 1, phase: 1.1 },
    { x: -5.84, w: 0.94, side: -1, phase: 1.9 }, // hero/far 左侧主框景帷幕（100% 避开全部三扇高窗视野）
    { x: 5.84, w: 0.94, side: 1, phase: 2.7 },   // hero/far 右侧主框景帷幕
    { x: 7.58, w: 0.94, side: -1, phase: 3.5 },
    { x: 14.84, w: 0.92, side: 1, phase: 4.3 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.27, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.15,
      primaryColor: '#133a94',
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

    // 束腰鎏金绳环与宫廷丝穗
    const ring = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.scale.set(1.2, 0.58, 1.0);
    ring.position.set(cc.x, 2.26, fgCurtainZ + 0.03);
    const boss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
    boss.position.set(cc.x - cc.side * 0.34, 2.26, fgCurtainZ + 0.06);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x - cc.side * 0.34, 2.06, fgCurtainZ + 0.06);
    fgGroup.add(ring, boss, tassel);
  }

  // 上缘拱肩斜挂皇家蓝鎏金丝绒垂幔（点缀三跨拱肩上角，绝不遮挡中央吊灯与高窗）
  const swagBays = [
    { bayX: -11.15, offX: 2.98 },
    { bayX: 0.0, offX: 5.06 },
    { bayX: 11.15, offX: 2.98 },
  ];
  for (let b = 0; b < swagBays.length; b++) {
    const sb = swagBays[b];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: b === 1 ? 1.72 : 1.48,
        height: 0.74,
        primaryColor: '#133a94',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(sb.bayX + side * sb.offX, 6.62, frontArchZ - 0.42);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, b * 1.7 + (side > 0 ? 0.65 : 0.0), 0.32);
    }
  }

  // =========================================================================
  // 2. R3 中景宴会厅立面解积木化（哥特高窗石套 + 玫瑰门雕花拱 + PBR 护墙浮雕 + 齿饰檐口 + 纹章挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'dining_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 三扇巴依礼仪高窗（x = -8.0, -3.7, +6.9）增补斜角哥特窗套、四叶草石肋与雕花窗台托架
  const highWindowXs = [-8.0, -3.7, 6.9];
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.3, 0.28));

  for (let i = 0; i < highWindowXs.length; i++) {
    const wx = highWindowXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.24,
      height: 5.64,
      frameWidth: 0.19,
      depth: 0.2,
      springRatio: 0.68,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.74, BACK_Z + 0.28);
    midFacadeGroup.add(winArch);

    // 窗台石雕滴水线、鎏金压边与双侧石雕托架（避开护墙腰线 y = 1.72）
    const sillBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.86, 0.11, 0.34)),
      mats.ashlarTrim
    );
    sillBand.position.set(wx, 1.7, BACK_Z + 0.32);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.92, 0.036, 0.37)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 1.63, BACK_Z + 0.33);
    const cL = new THREE.Mesh(corbelGeo, mats.ashlarCream);
    cL.position.set(wx - 1.06, 1.47, BACK_Z + 0.32);
    const cR = new THREE.Mesh(corbelGeo, mats.ashlarCream);
    cR.position.set(wx + 1.06, 1.47, BACK_Z + 0.32);
    midFacadeGroup.add(sillBand, sillGold, cL, cR);
  }

  // 2a-ii. 可逆替换三扇高窗两侧原有的 12 根光滑圆柱占位窗帘，改换为多褶皇家蓝鎏金丝绒礼仪长幔
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpDrapePos = new THREE.Vector3();
    let hiddenCylDrapes = 0;
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'CylinderGeometry') return;
      const p = obj.geometry.parameters || {};
      const h = p.height || 0;
      if (Math.abs(h - 3.8) > 0.08 && Math.abs(h - 3.4) > 0.08) return;
      obj.getWorldPosition(tmpDrapePos);
      if (Math.abs(tmpDrapePos.z - (BACK_Z + 0.43)) < 0.12) {
        hideTemporarily(obj);
        hiddenCylDrapes++;
      }
    });

    if (hiddenCylDrapes > 0) {
      const valanceGeo = tracker.geo(new THREE.BoxGeometry(3.26, 0.2, 0.22));
      const valanceGoldGeo = tracker.geo(new THREE.BoxGeometry(3.32, 0.05, 0.26));
      for (let i = 0; i < highWindowXs.length; i++) {
        const wx = highWindowXs[i];
        // 窗帘顶部雕花鎏金帘盒（严密扣合既有挂杆 y = 7.55）
        const valance = new THREE.Mesh(valanceGeo, mats.ashlarTrim);
        valance.position.set(wx, 7.64, BACK_Z + 0.42);
        const valGold = new THREE.Mesh(valanceGoldGeo, mats.champagneGold);
        valGold.position.set(wx, 7.53, BACK_Z + 0.44);
        midFacadeGroup.add(valance, valGold);

        for (const side of [-1, 1]) {
          const wDrape = H.createDrapedFabricBanner(tracker, {
            style: 'curtain',
            width: 0.84,
            height: 6.92,
            primaryColor: '#133a94',
            accentColor: '#e8c776',
            emblem: 'none',
            pleats: 5,
            foldDepth: 0.13,
            tieBack: true,
            fringe: true,
            withRod: false,
            anchor: 'center',
          });
          wDrape.position.set(wx + side * 1.28, 4.08, BACK_Z + 0.44);
          midFacadeGroup.add(wDrape);
          registerFabric(wDrape, i * 1.4 + (side > 0 ? 0.6 : 0.0), 0.48);
        }
      }
    }
  }

  // 2b. 正中玫瑰花园玻璃双开门（x = 0.0, w = 2.35, h = 4.15）增补雪瓷大理石斜角哥特门拱
  {
    const gardenArch = H.createExtrudedGothicArch(tracker, {
      width: 2.48,
      height: 4.64,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.72,
      color: 0xf1f5fb,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    gardenArch.position.set(0, 0, BACK_Z + 0.26);
    midFacadeGroup.add(gardenArch);
  }

  // 2c. 后墙顶檐下连续石雕齿饰（ashlar PBR 微浮雕，InstancedMesh 单批次绘制）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.2));
    const xs = [];
    for (let dx = -15.0; dx <= 15.0; dx += 0.54) {
      xs.push(dx);
    }
    const dentils = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, xs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < xs.length; i++) {
      dummy.position.set(xs[i], HALL_H - 0.48, BACK_Z + 0.26);
      dummy.updateMatrix();
      dentils.setMatrixAt(i, dummy.matrix);
    }
    dentils.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentils);
  }

  // 2d. 8 根后墙科林斯壁柱精修（marble/ashlar PBR 底座台沿、两侧凹槽细石肋与顶檐托架）
  const pilasterXs = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];
  const pCollarGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.78));
  const pFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 6.75, 8));
  const pCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.24, 0.78));
  const pGoldNeckGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.045, 0.8));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, BACK_Z + 0.3);
    const ribL = new THREE.Mesh(pFluteGeo, mats.marbleRelief);
    ribL.position.set(px - 0.22, 4.18, BACK_Z + 0.46);
    const ribR = new THREE.Mesh(pFluteGeo, mats.marbleRelief);
    ribR.position.set(px + 0.22, 4.18, BACK_Z + 0.46);
    const corb = new THREE.Mesh(pCorbelGeo, mats.ashlarTrim);
    corb.position.set(px, HALL_H - 0.78, BACK_Z + 0.34);
    const neckGold = new THREE.Mesh(pGoldNeckGeo, mats.champagneGold);
    neckGold.position.set(px, HALL_H - 0.92, BACK_Z + 0.36);
    midFacadeGroup.add(collar, ribL, ribR, corb, neckGold);
  }

  // 2e. 护墙板雪瓷大理石浮雕线框与鎏金角钉（精准落于无门无柜后墙空段，丰富中景护墙工艺层次）
  const dadoReliefZones = [
    { x: -14.6, w: 1.25 },
    { x: -8.0, w: 2.32 },
    { x: -3.7, w: 2.32 },
    { x: 3.5, w: 2.1 },
    { x: 6.9, w: 2.32 },
    { x: 14.6, w: 1.25 },
  ];
  const pinGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  for (let i = 0; i < dadoReliefZones.length; i++) {
    const dz = dadoReliefZones[i];
    const outerFrame = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w, 1.06, 0.045)),
      mats.marblePlinth
    );
    outerFrame.position.set(dz.x, 0.86, BACK_Z + 0.22);
    const innerSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w - 0.16, 0.88, 0.055)),
      mats.deepMahogany
    );
    innerSlab.position.set(dz.x, 0.86, BACK_Z + 0.228);
    const innerBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w - 0.24, 0.8, 0.062)),
      mats.marbleRelief
    );
    innerBead.position.set(dz.x, 0.86, BACK_Z + 0.225);
    midFacadeGroup.add(outerFrame, innerSlab, innerBead);

    const hx = (dz.w - 0.28) * 0.5;
    for (const ox of [-hx, hx]) {
      for (const oy of [-0.34, 0.34]) {
        const pin = new THREE.Mesh(pinGeo, mats.champagneGold);
        pin.position.set(dz.x + ox, 0.86 + oy, BACK_Z + 0.265);
        midFacadeGroup.add(pin);
      }
    }
  }

  // 2f. 威斯特利亚家族皇家蓝鎏金大挂毯与礼仪吊旗（对称构图，增强宴会殿堂仪式厚度）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'dining_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 正中花园门牌匾上方（x=0, y=6.78）：主视觉轴线威斯特利亚雪晶纹章大挂毯
    {
      x: 0.0, y: 6.72, z: BACK_Z + 0.26, rotY: 0,
      style: 'tapestry', w: 1.96, h: 2.08, primary: '#1658eb', accent: '#e8c776', emblem: 'crest',
      pleats: 4, fold: 0.08, phase: 0.4,
    },
    // 后墙既有绯红挂毯(x=3.5)上方鎏金冠饰与两侧仪仗窄旗
    {
      x: 2.38, y: 4.58, z: BACK_Z + 0.28, rotY: 0,
      style: 'banner', w: 0.56, h: 2.45, primary: '#133a94', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.055, phase: 1.1,
    },
    {
      x: 4.62, y: 4.58, z: BACK_Z + 0.28, rotY: 0,
      style: 'banner', w: 0.56, h: 2.45, primary: '#133a94', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.055, phase: 1.8,
    },
    // 西端墙高区（避开起居室/长廊门扉与两幅侧墙油画）
    {
      x: -HALL_W * 0.5 + 0.26, y: 6.18, z: -0.15, rotY: Math.PI * 0.5,
      style: 'tapestry', w: 1.82, h: 2.36, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 4, fold: 0.08, phase: 2.4,
    },
    // 东端墙高区（厨房门上方）
    {
      x: HALL_W * 0.5 - 0.26, y: 6.18, z: 0.3, rotY: -Math.PI * 0.5,
      style: 'tapestry', w: 1.82, h: 2.36, primary: '#1658eb', accent: '#e8c776', emblem: 'crest',
      pleats: 4, fold: 0.08, phase: 3.1,
    },
    // 前景双联拱柱高处皇家蓝仪仗燕尾吊旗（与柱齐平，不占中央视野）
    {
      x: -6.72, y: 6.12, z: frontArchZ - 0.42, rotY: 0,
      style: 'banner', w: 0.68, h: 1.92, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.06, phase: 3.9,
    },
    {
      x: 6.72, y: 6.12, z: frontArchZ - 0.42, rotY: 0,
      style: 'banner', w: 0.68, h: 1.92, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.06, phase: 4.6,
    },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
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
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.42 : 0.62);
  }

  // =========================================================================
  // 3. R4 地坪礼仪修饰（大理石抛光镜泽 + 地毯鎏金压边/黄铜压毯杆）+ 全覆盖精准接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'dining_near_floor_refinement';
  group.add(floorTrimGroup);

  // 3a. 外周雪瓷大理石边带轻薄镜面光泽层（承接吊灯与窗光微弱倒影，提升宫廷石材精致度）
  const frontSheen = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(HALL_W - 1.2, 1.28)),
    mats.marbleSheen
  );
  frontSheen.rotation.x = -Math.PI * 0.5;
  frontSheen.position.set(0, 0.013, 3.65);

  const backSheen = frontSheen.clone();
  backSheen.position.z = BACK_Z + 0.75;

  const sideSheenGeo = tracker.geo(new THREE.PlaneGeometry(1.65, 7.1));
  const leftSheen = new THREE.Mesh(sideSheenGeo, mats.marbleSheen);
  leftSheen.rotation.x = -Math.PI * 0.5;
  leftSheen.position.set(-HALL_W * 0.5 + 0.95, 0.013, -0.25);
  const rightSheen = leftSheen.clone();
  rightSheen.position.x = HALL_W * 0.5 - 0.95;
  floorTrimGroup.add(frontSheen, backSheen, leftSheen, rightSheen);

  // 3b. 绯红宴会大地毯（w=20.6, d=5.9, z=-0.35 => x∈[-10.3,+10.3], z∈[-3.30,+2.60], 顶面 y=0.028）
  //     四边精雕鎏金双道镶边 + 四角菱形金徽 + 前后缘低矮黄铜压毯地锚卡扣（高 <= 0.046m，绝不绊脚）
  const CARPET_W = 20.6;
  const CARPET_D = 5.9;
  const CARPET_Z = -0.35;
  const carpetEdgeXGeo = tracker.geo(new THREE.BoxGeometry(CARPET_W + 0.06, 0.014, 0.055));
  const carpetEdgeZGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.014, CARPET_D + 0.06));
  const cornerMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeXGeo, mats.champagneGold);
    bar.position.set(0, 0.029, CARPET_Z + sz * (CARPET_D * 0.5 - 0.03));
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeZGeo, mats.champagneGold);
    bar.position.set(sx * (CARPET_W * 0.5 - 0.03), 0.029, CARPET_Z);
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const med = new THREE.Mesh(cornerMedallionGeo, mats.champagneGold);
      med.scale.set(1.2, 0.14, 1.2);
      med.position.set(sx * (CARPET_W * 0.5 - 0.24), 0.031, CARPET_Z + sz * (CARPET_D * 0.5 - 0.24));
      floorTrimGroup.add(med);
    }
  }

  // 通往花园正门的红毯引道（x∈[-1.05,+1.05], z∈[-5.2,-3.0]）增设 3 根低矮黄铜压毯杆与车制橡果尾饰
  const runnerRodGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 2.28, 10));
  runnerRodGeo.rotateZ(Math.PI * 0.5);
  const acornGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.014),
    new THREE.Vector2(0.032, 0.038),
    new THREE.Vector2(0.016, 0.072),
    new THREE.Vector2(0.002, 0.09),
  ], 10));
  const clampBaseGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.02, 0.1));

  const runnerRodZs = [-3.12, -3.96, -4.78];
  for (let i = 0; i < runnerRodZs.length; i++) {
    const rz = runnerRodZs[i];
    const rod = new THREE.Mesh(runnerRodGeo, mats.antiqueBrass);
    rod.position.set(0, 0.033, rz);
    floorTrimGroup.add(rod);

    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(clampBaseGeo, mats.antiqueBrass);
      base.position.set(side * 1.1, 0.014, rz);
      const finial = new THREE.Mesh(acornGeo, mats.champagneGold);
      finial.rotation.z = -side * Math.PI * 0.5;
      finial.position.set(side * 1.14, 0.033, rz);
      floorTrimGroup.add(base, finial);
    }
  }

  // 绯红大地毯前后缘每隔 2.5m 排布低矮鎏金压毯夹扣（InstancedMesh 高效绘制）
  {
    const clampXs = [-9.6, -7.2, -4.8, -2.4, 0.0, 2.4, 4.8, 7.2, 9.6];
    const clampGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.022, 0.1));
    const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBrass, clampXs.length * 2);
    const dummy = new THREE.Object3D();
    let ci = 0;
    for (let i = 0; i < clampXs.length; i++) {
      for (const sz of [-1, 1]) {
        dummy.position.set(clampXs[i], 0.026, CARPET_Z + sz * (CARPET_D * 0.5 + 0.01));
        dummy.updateMatrix();
        clampInst.setMatrixAt(ci++, dummy.matrix);
      }
    }
    clampInst.instanceMatrix.needsUpdate = true;
    floorTrimGroup.add(clampInst);
  }

  // 3c. 全场景精准接触阴影（注意：落于大地毯 y=0.028 上方的桌椅阴影置于 y=0.031..0.034，地毯外置于 y=0.011）
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.42;
  const TABLE_D = 1.24;

  // 1) 中央大长餐桌整体底部软环境光遮蔽 + 8 根红木鎏金桌腿咬地核心影
  addContactShadow(TABLE_CX, TABLE_CZ, 13.75, 2.08, 0.44, { shape: 'rect', y: 0.031 });
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  for (let ix = 0; ix < legXs.length; ix++) {
    for (let iz = 0; iz < legZs.length; iz++) {
      addContactShadow(TABLE_CX + legXs[ix], TABLE_CZ + legZs[iz], 0.46, 0.46, 0.38, {
        shape: 'oval',
        y: 0.034,
      });
    }
  }

  // 2) 全部 12 把贵族高背餐椅接触阴影（西公爵主椅 + 东贵宾椅 + 后排 10 把餐椅）
  addContactShadow(-6.95, TABLE_CZ, 0.96, 0.96, 0.46, { shape: 'rect', y: 0.033 });
  addContactShadow(7.55, TABLE_CZ, 0.96, 0.96, 0.46, { shape: 'rect', y: 0.033 });
  const backChairXs = [-5.4, -4.3, -3.2, -2.1, -1.18, 1.48, 2.58, 3.68, 4.78, 5.88];
  for (let i = 0; i < backChairXs.length; i++) {
    addContactShadow(backChairXs[i], TABLE_CZ - 0.94, 0.78, 0.78, 0.43, { shape: 'rect', y: 0.033 });
  }

  // 3) 百年红木银器酒柜（x=10.6, z=-4.38）与 2 座鲜花白瓷壁龛
  addContactShadow(10.6, BACK_Z + 0.72, 3.12, 1.16, 0.48, { shape: 'rect', y: 0.012 });
  addContactShadow(-11.6, BACK_Z + 0.52, 1.42, 1.1, 0.44, { shape: 'rect', y: 0.012 });
  addContactShadow(HALL_W * 0.5 - 0.56, -2.4, 1.1, 1.42, 0.44, { shape: 'rect', y: 0.012 });

  // 4) 8 根后墙科林斯壁柱底座接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.36, 1.18, 1.04, 0.42, { shape: 'rect', y: 0.012 });
  }

  // 5) 4 扇雕花出口门扉门槛接地软影
  addContactShadow(-HALL_W * 0.5 + 0.42, 1.1, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(-HALL_W * 0.5 + 0.42, -1.4, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(0.0, BACK_Z + 0.35, 3.05, 0.85, 0.36, { shape: 'rect', y: 0.031 });
  addContactShadow(HALL_W * 0.5 - 0.42, 0.3, 0.72, 2.55, 0.36, { shape: 'rect', y: 0.012 });

  // 6) 前景拱廊双联石柱与端柱增强接触阴影
  const fgPierShadowXs = [-15.22, -6.72, 6.72, 15.22];
  for (let i = 0; i < fgPierShadowXs.length; i++) {
    addContactShadow(fgPierShadowXs[i], frontArchZ, 1.88, 1.28, 0.46, { shape: 'rect', y: 0.012 });
  }

  // 7) 绯红大地毯四边落地软影带与后墙踢脚线阴影带（让地毯与建筑墙脚厚重咬合地面）
  for (let i = 0; i < 4; i++) {
    const sx = -7.65 + i * 5.1;
    addContactShadow(sx, CARPET_Z - CARPET_D * 0.5 - 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx, CARPET_Z + CARPET_D * 0.5 + 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx * 1.45, BACK_Z + 0.32, 7.6, 0.38, 0.28, { shape: 'rect', y: 0.01 });
  }
  addContactShadow(-CARPET_W * 0.5 - 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });
  addContactShadow(CARPET_W * 0.5 + 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });

  // =========================================================================
  // 4. 实时帧循环（零 GC 室内暖气流丝绒垂幔与挂毯微摆）
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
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
 * js/world3d/layers/dining/props.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」英雄级贵族器物、次级微细节与原著感微交互层（R5 / R6 / R7 / R8）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心内容：
 * 1. R5 英雄级定制贵族宴会器物组（严密对齐长餐桌 y=0.882/0.892 与前/后边台空位，零穿模）：
 *    - 两座五头鎏金雕花水晶枝形桌面大烛台（LatheGeometry + TubeGeometry 卷草枝臂 + 水晶垂饰 + 5 支摇曳烛焰）；
 *    - 冰雕水晶酒桶与醒酒器水晶高脚杯阵列（多面冰块、斜插北境冰酿、天鹅颈醒酒器与 4 支水晶高脚杯）；
 *    - 三座胡桃木雕花传菜侍酒边台（ExtrudeGeometry 倒角雪瓷大理石台面 + 车削胡桃木桌腿 + 鎏金玫瑰饰钉），
 *      配可交互掀盖式镜面银质覆菜钟罩（Cloche）与主菜热盘；
 *    - 餐后雪瓷皇家蓝银边茶具组（H.createTeaServiceSet）、晚宴菜单礼仪册与公爵酒窖年份录（H.createDetailedBookstack）、
 *      7 幅庄园丰饶静物/领地风物巴洛克描金油画（H.createOrnateFramePainting）、
 *      4 盏大厅四角雕花立式烛台柱（H.createCarvedLanternPost，全局新增 PointLight 严控为 1，isSoftware 时为 0）；
 * 2. R6 次级微细节：长形青花雪瓷白玫瑰银叶花艺盆（H.createLayeredFoliageCluster）、餐巾折花与鎏金菜单牌、
 *    花门与边台旁极少许干花瓣（H.createGroundScatterCluster），每件摆件均配 H.createContactShadowDecal；
 * 3. R7 动态呼吸：五头大烛台与立柱烛火微颤、银罩热菜与红茶雾气轻升、水晶酒器微光流转、光尘流动（零每帧 GC）；
 * 4. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（严避既有 4 出口与 5 微交互）。
 */

const CLOCHE_MENU_NOTES = [
  '掀开覆菜银罩，迷迭香与奶油白菌的香气立刻漫了出来。盘边压着今晚的家宴菜单：慢炖北境鹿肉、烤蜂蜜无花果，还有特意少糖的冰露白桃布丁。',
  '银罩内侧还留着厨房刚端上来时的细密水汽。管家大概记着我最近偏爱清淡些的汤品，把黑松露奶油浓汤换成了一盅清甜的百合鸡汤。',
  '菜单末行用细钢笔添了一句附注——“希尔维亚小姐今日课业辛苦，餐后红茶已换作安神的洋甘菊蜜茶。”光是看到这行字，就觉得晚饭会格外合胃口。',
];

const CELLAR_LEDGER_NOTES = [
  '翻开侍酒边台上的皮面年份录：最前几页工整记着南境赤霞珠与北境冰酿的窖藏编号，冰桶里正镇着一瓶十六年前秋收的霜葡萄白酿。',
  '夹在铜书签旁的那一页写着去年接待远客时的开瓶记录，父亲还在页角顺手勾了一行小字：“酸度偏高，下次家宴改配甜雪莉酒。”',
  '年份录最后几页反而记满了无酒精的果露与花茶配方——接骨木花汽水、白桃冰露、桂花蜂蜜酿，倒像是专程为了爱喝甜饮的姐妹们留的。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_props';

  const updaters = [];
  // 用于 dispose() 时 100% 无损恢复 dining.js 原始粗糙占位几何体与可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // 与 dining.js 长宴红木餐桌完全对齐的桌面基准常量
  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const TABLE_CZ = -1.42;
  const TABLE_H = 0.86;
  const CLOTH_Y = TABLE_H + 0.022;  // 0.882m（丝缎桌布顶面）
  const RUNNER_Y = TABLE_H + 0.032; // 0.892m（中轴酒红桌旗顶面）

  // =========================================================================
  // 共享精雕材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.55, '#edf4fc');
    bg.addColorStop(1.0, '#dae8f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 8, 256, 6);
    g.fillRect(0, 112, 256, 7);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 15, 256, 3);
    g.fillRect(0, 108, 256, 3);

    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const cx = 22 + i * 42;
      const cy = 62;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.72)' : 'rgba(96,165,250,0.56)';
        g.beginPath();
        g.ellipse(0, -11, 3.2, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.beginPath();
      g.arc(cx, cy, 3.5, 0, Math.PI * 2);
      g.fillStyle = '#fafdff';
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeMenuCardTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const g = c.getContext('2d');

    g.fillStyle = '#faf3e2';
    g.fillRect(0, 0, 192, 256);
    g.strokeStyle = '#d4aa52';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 176, 240);
    g.strokeStyle = '#1658eb';
    g.lineWidth = 1.6;
    g.strokeRect(16, 16, 160, 224);

    g.fillStyle = '#7f1d28';
    g.font = 'bold 20px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('MENU DU SOIR', 96, 52);

    g.fillStyle = '#d4aa52';
    g.fillRect(46, 66, 100, 2);

    g.fillStyle = '#473628';
    for (let r = 0; r < 6; r++) {
      const y = 92 + r * 22;
      const w = r % 2 === 0 ? 112 : 84;
      g.fillRect(96 - w * 0.5, y, w, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52291c,
      map: darkWoodTex || null,
      roughness: 0.4,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x381911,
      roughness: 0.42,
      metalness: 0.09,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf6f9fe,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.22,
      metalness: 0.9,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcf9e48,
      roughness: 0.3,
      metalness: 0.86,
    })),
    silverMirror: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf1f5fb,
      roughness: 0.1,
      metalness: 0.96,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.05,
      metalness: 0.08,
      transmission: 0.62,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })),
    iceCube: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    })),
    frostWineBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1d6fa3,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    redWine: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6f0f26,
      emissive: new THREE.Color(0x300510),
      emissiveIntensity: 0.32,
      roughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(0x3d260b),
      emissiveIntensity: 0.14,
      roughness: 0.46,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    royalSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1847b2,
      roughness: 0.7,
      metalness: 0.06,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b1b27,
      roughness: 0.84,
      metalness: 0.04,
    })),
    menuCard: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeMenuCardTex(),
      color: 0xffffff,
      roughness: 0.72,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.08,
      roughness: 0.54,
    })),
    roseCenter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf6e8,
      roughness: 0.52,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc7dfee,
      roughness: 0.44,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    roastDish: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8d4a26,
      roughness: 0.46,
      metalness: 0.06,
    })),
    herbGarnish: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2f6b3c,
      roughness: 0.72,
    })),
  };

  // =========================================================================
  // R5 定制招牌器物工厂 #1：五头鎏金雕花水晶枝形桌面大烛台（Lathe + Tube + 水晶垂饰）
  // =========================================================================
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.072, 0.052),
    new THREE.Vector2(0.036, 0.095),
    new THREE.Vector2(0.052, 0.145),
    new THREE.Vector2(0.028, 0.195),
    new THREE.Vector2(0.044, 0.27),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.038, 0.405),
    new THREE.Vector2(0.022, 0.45),
  ], 18));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.006),
    new THREE.Vector2(0.052, 0.026),
    new THREE.Vector2(0.044, 0.038),
    new THREE.Vector2(0.024, 0.032),
  ], 14));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.02, 0.21, 10));
  const candFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.028),
    new THREE.Vector2(0.018, 0.068),
    new THREE.Vector2(0.006, 0.105),
    new THREE.Vector2(0.001, 0.125),
  ], 8));
  const prismDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));

  const customCandleFlames = [];
  const crystalShimmerMeshes = [];

  function createFiveBranchCrystalCandelabra({ scale = 1.0, seed = 1 } = {}) {
    const cg = new THREE.Group();

    const stem = new THREE.Mesh(candBaseGeo, mats.gold);
    stem.castShadow = true;
    cg.add(stem);

    // 底座接触阴影（紧贴丝缎桌布/桌旗）
    cg.add(H.createContactShadowDecal(tracker, {
      w: 0.32,
      d: 0.32,
      opacity: 0.34,
      y: 0.004,
    }));

    // 中央水晶切面宝珠节
    const centerOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 1)), mats.crystal);
    centerOrb.position.y = 0.27;
    cg.add(centerOrb);
    crystalShimmerMeshes.push({ mesh: centerOrb, baseY: 0.27, phase: seed * 1.1 });

    // 4 条 S 形巴洛克卷草鎏金烛臂 + 中央高顶第 5 烛杯（总半径 <= 0.205m，绝不碰撞相邻器物）
    const branchSpecs = [{ x: 0, y: 0.45, z: 0, isCenter: true }];
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.026, 0.34, dz * 0.026),
        new THREE.Vector3(dx * 0.11, 0.295, dz * 0.11),
        new THREE.Vector3(dx * 0.195, 0.355, dz * 0.195),
        new THREE.Vector3(dx * 0.19, 0.415, dz * 0.19),
      ]);
      const armMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0095, 7, false)),
        mats.gold
      );
      cg.add(armMesh);

      // 烛臂下悬切面水晶泪滴垂饰
      const drop = new THREE.Mesh(prismDropGeo, mats.crystal);
      drop.scale.set(0.65, 1.65, 0.65);
      drop.position.set(dx * 0.14, 0.265, dz * 0.14);
      cg.add(drop);
      crystalShimmerMeshes.push({ mesh: drop, baseY: 0.265, phase: seed + b * 1.4 });

      branchSpecs.push({ x: dx * 0.19, y: 0.41, z: dz * 0.19, isCenter: false });
    }

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, bs.z);
      const wax = new THREE.Mesh(candWaxGeo, mats.wax);
      wax.position.set(bs.x, bs.y + 0.125, bs.z);

      const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: bs.isCenter ? 0xfff3b8 : 0xffd175,
        transparent: true,
        opacity: 0.95,
      }));
      const flame = new THREE.Mesh(candFlameGeo, flameMat);
      flame.position.set(bs.x, bs.y + 0.23, bs.z);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffc668,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bs.x, bs.y + 0.29, bs.z);
      halo.scale.set(0.54, 0.54, 1);

      cg.add(cup, wax, flame, halo);
      customCandleFlames.push({
        flame,
        halo,
        haloMat,
        phase: seed * 2.3 + i * 1.37,
        isCenter: bs.isCenter,
      });
    }

    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #2：冰雕水晶酒桶 + 醒酒器与水晶高脚杯阵列
  // =========================================================================
  const bucketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.032),
    new THREE.Vector2(0.122, 0.095),
    new THREE.Vector2(0.145, 0.225),
    new THREE.Vector2(0.156, 0.258),
    new THREE.Vector2(0.138, 0.264),
    new THREE.Vector2(0.125, 0.22),
    new THREE.Vector2(0.082, 0.055),
    new THREE.Vector2(0.002, 0.055),
  ], 22));
  const bottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.046, 0.175),
    new THREE.Vector2(0.036, 0.225),
    new THREE.Vector2(0.016, 0.265),
    new THREE.Vector2(0.015, 0.345),
    new THREE.Vector2(0.019, 0.355),
    new THREE.Vector2(0.014, 0.362),
  ], 14));
  const carafeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.105, 0.055),
    new THREE.Vector2(0.092, 0.12),
    new THREE.Vector2(0.032, 0.18),
    new THREE.Vector2(0.024, 0.255),
    new THREE.Vector2(0.038, 0.285),
    new THREE.Vector2(0.032, 0.288),
  ], 18));
  const fluteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.0055, 0.018),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.026, 0.125),
    new THREE.Vector2(0.034, 0.205),
    new THREE.Vector2(0.031, 0.208),
    new THREE.Vector2(0.022, 0.13),
    new THREE.Vector2(0.002, 0.115),
  ], 14));
  const iceShardGeo = tracker.geo(new THREE.DodecahedronGeometry(0.026, 0));

  function createCrystalWineChillerArray({ includeBucket = true, glasses = 4, scale = 1.0 } = {}) {
    const wg = new THREE.Group();

    // 银边托盘基底与接触阴影
    const trayW = includeBucket ? 0.68 : 0.42;
    const trayD = includeBucket ? 0.38 : 0.28;
    const tray = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(trayW * 0.5, trayW * 0.46, 0.016, 24)),
      mats.silverMirror
    );
    tray.scale.set(1.0, 1.0, trayD / trayW);
    tray.position.y = 0.008;
    const trayRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(trayW * 0.495, 0.006, 6, 28)),
      mats.gold
    );
    trayRim.rotation.x = Math.PI * 0.5;
    trayRim.scale.set(1.0, trayD / trayW, 1.0);
    trayRim.position.y = 0.016;
    wg.add(tray, trayRim);
    wg.add(H.createContactShadowDecal(tracker, {
      w: trayW + 0.12,
      d: trayD + 0.1,
      opacity: 0.34,
      y: 0.003,
    }));

    const baseY = 0.016;
    if (includeBucket) {
      // 冰雕水晶酒桶（含两侧鎏金兽耳提环 + 堆叠碎冰晶块 + 斜插北境霜葡萄冰酿）
      const bGroup = new THREE.Group();
      bGroup.position.set(-0.15, baseY, -0.01);
      const bucket = new THREE.Mesh(bucketGeo, mats.crystal);
      const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.0065, 8, 24)), mats.gold);
      rimGold.rotation.x = Math.PI * 0.5;
      rimGold.position.y = 0.258;
      const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.006, 8, 22)), mats.gold);
      baseGold.rotation.x = Math.PI * 0.5;
      baseGold.position.y = 0.012;
      bGroup.add(bucket, rimGold, baseGold);

      for (const side of [-1, 1]) {
        const earRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 6, 14)), mats.gold);
        earRing.rotation.y = Math.PI * 0.5;
        earRing.position.set(side * 0.152, 0.185, 0);
        bGroup.add(earRing);
      }

      // 桶内闪烁冰晶块
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const r = k === 0 ? 0 : 0.048 + (k % 3) * 0.024;
        const cube = new THREE.Mesh(iceShardGeo, mats.iceCube);
        cube.position.set(Math.cos(a) * r, 0.215 + (k % 2) * 0.024, Math.sin(a) * r);
        cube.rotation.set(k * 0.7, k * 1.1, k * 0.4);
        bGroup.add(cube);
      }

      // 斜插其中的北境冰酿酒瓶 + 鎏金锡封
      const bottleG = new THREE.Group();
      bottleG.position.set(0.02, 0.06, 0);
      bottleG.rotation.z = -0.24;
      const bBody = new THREE.Mesh(bottleGeo, mats.frostWineBottle);
      const bFoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.018, 0.065, 10)), mats.gold);
      bFoil.position.y = 0.325;
      bottleG.add(bBody, bFoil);
      bGroup.add(bottleG);

      // 冰桶微冷晶芒精灵
      const chillGlowMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const chillGlow = new THREE.Sprite(chillGlowMat);
      chillGlow.position.set(0, 0.24, 0.04);
      chillGlow.scale.set(0.55, 0.46, 1);
      bGroup.add(chillGlow);
      crystalShimmerMeshes.push({ mesh: chillGlow, mat: chillGlowMat, baseY: 0.24, phase: 2.2, isGlow: true });

      wg.add(bGroup);
    }

    // 优雅水晶醒酒器（内盛深红葡萄酒 + 金晶塞）
    const decX = includeBucket ? 0.09 : -0.07;
    const decG = new THREE.Group();
    decG.position.set(decX, baseY, -0.02);
    const decShell = new THREE.Mesh(carafeGeo, mats.crystal);
    const decWine = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.078, 12, 8)), mats.redWine);
    decWine.scale.set(1.0, 0.62, 1.0);
    decWine.position.y = 0.056;
    const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.gold);
    decStopper.position.y = 0.305;
    decG.add(decShell, decWine, decStopper);
    wg.add(decG);

    // 水晶高脚杯列阵
    const glassOffsets = includeBucket
      ? [[0.23, 0.06], [0.23, -0.06], [0.14, 0.1], [0.02, 0.11]]
      : [[0.07, 0.05], [0.11, -0.05]];
    const gCount = Math.min(glasses, glassOffsets.length);
    for (let i = 0; i < gCount; i++) {
      const [gx, gz] = glassOffsets[i];
      const fg = new THREE.Group();
      fg.position.set(gx, baseY, gz);
      const flute = new THREE.Mesh(fluteGeo, mats.crystal);
      const wineIn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.015, 0.052, 10)), mats.redWine);
      wineIn.position.y = 0.155;
      fg.add(flute, wineIn);
      wg.add(fg);
    }

    if (scale !== 1.0) wg.scale.setScalar(scale);
    return wg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #3：胡桃木雕花传菜侍酒边台 + 可交互掀盖式银质覆菜钟罩（Cloche）
  // =========================================================================
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.088),
    new THREE.Vector2(0.035, 0.24),
    new THREE.Vector2(0.048, 0.285),
    new THREE.Vector2(0.032, 0.335),
    new THREE.Vector2(0.04, 0.58),
    new THREE.Vector2(0.052, 0.66),
    new THREE.Vector2(0.044, 0.76),
  ], 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.0068, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.036, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedCredenza({ width = 2.08, depth = 0.66, height = 0.84, style = 'salon' } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.046;
    const apronH = 0.125;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (style === 'wall') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.lineTo(wHalf, dVal * 0.72);
        sh.quadraticCurveTo(wHalf, dVal, wHalf * 0.78, dVal);
        sh.lineTo(-wHalf * 0.78, dVal);
        sh.quadraticCurveTo(-wHalf, dVal, -wHalf, dVal * 0.72);
        sh.closePath();
      } else {
        const r = dVal * 0.5;
        const straight = Math.max(0.08, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 倒角胡桃木桌面边框 + 嵌入式雪瓷抛光大理石台面
    const topMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel),
      mats.walnut
    );
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const marbleInlay = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.snowMarble
    );
    marbleInlay.position.y = height - 0.002;
    marbleInlay.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.06, depth - 0.06), apronH, 0.008),
      mats.walnutDark
    );
    apronMesh.position.y = height - topThick - bevel - 0.006;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.14, depth - 0.14), 0.026, 0.006),
      mats.walnutDark
    );
    shelfMesh.position.y = 0.22;

    cg.add(topMesh, marbleInlay, apronMesh, shelfMesh);

    // 裙边鎏金玫瑰饰钉
    const apronY = height - topThick - bevel - apronH * 0.54;
    if (style === 'wall') {
      for (const ox of [-0.56, 0, 0.56]) {
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(ox, apronY, depth - 0.02);
        cg.add(ros);
      }
    } else {
      for (const sz of [-1, 1]) {
        for (const ox of [-0.52, 0, 0.52]) {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronY, sz * (depth * 0.5 - 0.018));
          cg.add(ros);
        }
      }
    }

    // 4 根车削胡桃木桌腿与上下黄铜套环
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legPos = style === 'wall'
      ? [[-hw + 0.16, 0.12], [hw - 0.16, 0.12], [-hw + 0.18, depth - 0.14], [hw - 0.18, depth - 0.14]]
      : [[-hw + 0.34, -depth * 0.32], [hw - 0.34, -depth * 0.32], [-hw + 0.34, depth * 0.32], [hw - 0.34, depth * 0.32]];
    for (let i = 0; i < legPos.length; i++) {
      const [lx, lz] = legPos[i];
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const rBot = new THREE.Mesh(legRingGeo, mats.gold);
      rBot.position.set(lx, 0.055 * legScaleY, lz);
      const rTop = new THREE.Mesh(legRingGeo, mats.gold);
      rTop.position.set(lx, 0.65 * legScaleY, lz);
      cg.add(leg, rBot, rTop);
    }

    // 下层搁板折叠雪白宴会丝缎餐巾叠
    const linenStack = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.32)),
      mats.snowMarble
    );
    linenStack.position.set(-0.34, 0.285, style === 'wall' ? depth * 0.48 : 0);
    const linenBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.47, 0.022, 0.055)),
      mats.royalSilk
    );
    linenBand.position.set(-0.34, 0.285, style === 'wall' ? depth * 0.48 : 0);
    cg.add(linenStack, linenBand);

    // 落地接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.012,
    });
    sh.position.z = style === 'wall' ? depth * 0.48 : 0;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.003 };
  }

  // 可交互掀盖式银质覆菜钟罩（Cloche）+ 内盘迷迭香主菜 + 轻升暖气
  function createHeroSilverCloche() {
    const cg = new THREE.Group();

    const platterGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.255, 0.018),
      new THREE.Vector2(0.278, 0.028),
      new THREE.Vector2(0.268, 0.032),
      new THREE.Vector2(0.215, 0.014),
      new THREE.Vector2(0.002, 0.014),
    ], 28));
    const platter = new THREE.Mesh(platterGeo, mats.silverMirror);
    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.272, 0.007, 8, 28)), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.03;
    cg.add(platter, goldRim);

    cg.add(H.createContactShadowDecal(tracker, {
      w: 0.62,
      d: 0.62,
      opacity: 0.36,
      y: 0.004,
    }));

    // 银罩内部精致热菜（炙烤鹿肉排、烤无花果与迷迭香青叶）
    const dishGroup = new THREE.Group();
    dishGroup.position.y = 0.018;
    const roast = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 14, 10)), mats.roastDish);
    roast.scale.set(1.25, 0.52, 0.92);
    roast.position.y = 0.042;
    dishGroup.add(roast);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const herb = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.026, 0)), mats.herbGarnish);
      herb.scale.set(1.3, 0.55, 0.9);
      herb.position.set(Math.cos(a) * 0.13, 0.024, Math.sin(a) * 0.11);
      dishGroup.add(herb);
    }
    cg.add(dishGroup);

    // 掀盖式镜面银质圆顶钟罩（LatheGeometry + 顶部鎏金环柄）
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.03, 0);
    const domeGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.218, 0.0),
      new THREE.Vector2(0.222, 0.022),
      new THREE.Vector2(0.205, 0.088),
      new THREE.Vector2(0.165, 0.155),
      new THREE.Vector2(0.102, 0.205),
      new THREE.Vector2(0.038, 0.228),
      new THREE.Vector2(0.002, 0.232),
    ], 26));
    const dome = new THREE.Mesh(domeGeo, mats.silverMirror);
    const domeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.219, 0.006, 8, 28)), mats.gold);
    domeBand.rotation.x = Math.PI * 0.5;
    domeBand.position.y = 0.018;
    const crownBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.024, 12)), mats.gold);
    crownBase.position.y = 0.242;
    const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0075, 8, 16)), mats.gold);
    handleRing.position.y = 0.278;
    lidPivot.add(dome, domeBand, crownBase, handleRing);
    cg.add(lidPivot);

    // 盘旁精致晚宴菜单卡片与鎏金夹座
    const cardHolder = new THREE.Group();
    cardHolder.position.set(0.32, 0.0, 0.1);
    cardHolder.rotation.y = -0.35;
    const holderFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.016, 10)), mats.gold);
    holderFoot.position.y = 0.008;
    const cardMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.168, 0.006)), mats.menuCard);
    cardMesh.position.y = 0.095;
    cardMesh.rotation.x = -0.18;
    cardHolder.add(holderFoot, cardMesh);
    cg.add(cardHolder);

    // 轻升热菜香气雾气精灵
    const steamWisps = [];
    for (let i = 0; i < 4; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xfff6e5,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set((i - 1.5) * 0.05, 0.14 + i * 0.07, 0);
      sp.scale.set(0.16, 0.22, 1);
      cg.add(sp);
      steamWisps.push({ sprite: sp, mat: sm, phase: i * 1.65 });
    }

    return { group: cg, lidPivot, steamWisps };
  }

  // =========================================================================
  // R6 次级微细节子组件：青花雪瓷长形白玫瑰与银叶花艺盆（H.createLayeredFoliageCluster）
  // =========================================================================
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));
  const roseInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.02, 0));
  const silverLeafGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.15, 5));

  function createElongatedFloralBasin({ width = 0.56, depth = 0.24, scale = 1.0, seed = 13 } = {}) {
    const fg = new THREE.Group();

    const bowlGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.092, 0.022),
      new THREE.Vector2(0.135, 0.075),
      new THREE.Vector2(0.156, 0.115),
      new THREE.Vector2(0.142, 0.122),
      new THREE.Vector2(0.105, 0.065),
    ], 22));
    const bowl = new THREE.Mesh(bowlGeo, mats.porcelain);
    bowl.scale.set(width / 0.31, 1.0, depth / 0.31);
    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.0055, 8, 24)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.scale.set(width / 0.31, depth / 0.31, 1.0);
    lipGold.position.y = 0.118;
    fg.add(bowl, lipGold);

    fg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.1,
      d: depth + 0.1,
      opacity: 0.32,
      y: 0.004,
    }));

    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: width * 0.96,
      height: 0.28,
      depth: depth * 1.15,
      layers: 6,
      color: 0xeef6ff,
      swayAmp: 0.016,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.1, 0);
    fg.add(foliage);

    const bloomCrown = new THREE.Group();
    bloomCrown.position.y = 0.15;
    const roseCount = 7;
    for (let i = 0; i < roseCount; i++) {
      const t = (i / (roseCount - 1)) - 0.5;
      const rx = t * width * 0.68;
      const rz = (i % 2 === 0 ? 1 : -1) * depth * 0.16;
      const ry = 0.065 + (1 - Math.abs(t * 2)) * 0.065;
      const sc = 0.88 + (1 - Math.abs(t * 2)) * 0.24;
      const rm = new THREE.Mesh(roseOuterGeo, mats.whiteRose);
      rm.position.set(rx, ry, rz);
      rm.scale.set(sc, sc * 0.82, sc);
      rm.rotation.set(i * 0.6, i * 1.1, 0.2);
      const rc = new THREE.Mesh(roseInnerGeo, mats.roseCenter);
      rc.position.set(rx, ry + 0.012, rz);
      rc.scale.setScalar(sc);
      bloomCrown.add(rm, rc);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.4;
      const lf = new THREE.Mesh(silverLeafGeo, mats.silverLeaf);
      lf.position.set(Math.cos(a) * width * 0.36, 0.04, Math.sin(a) * depth * 0.38);
      lf.rotation.set(Math.sin(a) * 0.8, a, -Math.cos(a) * 0.8);
      lf.scale.set(1, 1, 0.34);
      bloomCrown.add(lf);
    }
    fg.add(bloomCrown);

    if (scale !== 1.0) fg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.32);
      bloomCrown.rotation.z = Math.sin(elapsed * 1.2 + seed) * 0.014;
    });
    return fg;
  }

  // =========================================================================
  // 0. 可逆升级 dining.js 既有粗糙低模占位物（硬圆锥火焰、球体壁龛花球、硬锥桌面插花）
  //    仅对视觉网格做可逆隐藏/替换几何体，dispose() 时 100% 复原，绝不触碰交互与出口！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    // 0a. 柔化 4 座银烛台(24枚)与 2 盏吊灯(20枚)的硬圆锥火焰：
    //     可逆置换为平滑车削水滴火焰几何体 + 柔和多层光芯精灵，完美承接原波浪点火的 visible 与 scale 动画！
    function makeCenteredTeardropGeo(radius, height) {
      const hh = height * 0.5;
      const g = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(radius * 0.88, -hh + height * 0.22),
        new THREE.Vector2(radius * 0.96, -hh + height * 0.42),
        new THREE.Vector2(radius * 0.55, -hh + height * 0.72),
        new THREE.Vector2(radius * 0.16, -hh + height * 0.92),
        new THREE.Vector2(0.001, hh),
      ], 10));
      return g;
    }

    const softOuterFlameGeo = makeCenteredTeardropGeo(0.032, 0.158);
    const softInnerFlameGeo = makeCenteredTeardropGeo(0.017, 0.095);
    const softChandFlameGeo = makeCenteredTeardropGeo(0.036, 0.138);
    const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffe49a,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    const flameTargets = [];
    const alcoveTargets = [];
    const tableCenterpieceGroups = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      // 银烛台 12 支内外硬圆锥火焰（z ≈ -1.42, y ∈ [1.5, 2.0]）
      if (gType === 'ConeGeometry' && Math.abs(tmpPos.z - TABLE_CZ) < 0.12 && tmpPos.y > 1.4 && tmpPos.y < 2.1) {
        if (Math.abs((p.height || 0) - 0.16) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softOuterFlameGeo, addHalo: true, haloSize: 0.34 });
          return;
        }
        if (Math.abs((p.height || 0) - 0.095) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softInnerFlameGeo, addHalo: false });
          return;
        }
      }

      // 两盏吊灯 20 支硬圆锥烛火（y > 6.5）
      if (gType === 'ConeGeometry' && Math.abs((p.height || 0) - 0.14) < 0.015 && Math.abs((p.radius || 0) - 0.045) < 0.008 && tmpPos.y > 6.5) {
        flameTargets.push({ mesh: obj, geo: softChandFlameGeo, addHalo: true, haloSize: 0.42 });
        return;
      }

      // 2 座鲜花壁龛内的简陋圆柱花瓶、扁球叶团与 18 枚亮玫红/黄多面体花球
      const nearWestAlcove = Math.abs(tmpPos.x - (-11.6)) < 0.75 && Math.abs(tmpPos.z - (BACK_Z + 0.52)) < 0.75;
      const nearEastAlcove = Math.abs(tmpPos.x - (HALL_W * 0.5 - 0.54)) < 0.75 && Math.abs(tmpPos.z - (-2.4)) < 0.75;
      if ((nearWestAlcove || nearEastAlcove) && tmpPos.y > 1.2 && tmpPos.y < 2.65) {
        if (
          (gType === 'CylinderGeometry' && Math.abs((p.height || 0) - 0.68) < 0.03) ||
          (gType === 'TorusGeometry' && Math.abs((p.radius || 0) - 0.145) < 0.02) ||
          (gType === 'SphereGeometry' && Math.abs((p.radius || 0) - 0.24) < 0.02) ||
          (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.085) < 0.01)
        ) {
          alcoveTargets.push(obj);
          return;
        }
      }

      // 长餐桌既有 3 组粗糙锥叶+多面体白玫瑰插花（x = -5.1, -0.35, +5.75, z ≈ -1.36）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.12) < 0.01 &&
        Math.abs((p.radiusTop || 0) - 0.16) < 0.01 &&
        Math.abs(tmpPos.y - (TABLE_H + 0.095)) < 0.06 &&
        obj.parent
      ) {
        tableCenterpieceGroups.add(obj.parent);
      }
    });

    // 执行火焰几何体可逆升级
    for (let i = 0; i < flameTargets.length; i++) {
      const ft = flameTargets[i];
      const prevGeo = ft.mesh.geometry;
      ft.mesh.geometry = ft.geo;
      let haloChild = null;
      if (ft.addHalo) {
        haloChild = new THREE.Sprite(softFlameHaloMat);
        haloChild.scale.set(ft.haloSize, ft.haloSize * 1.15, 1);
        haloChild.position.set(0, 0.01, 0);
        ft.mesh.add(haloChild);
      }
      restorers.push(() => {
        ft.mesh.geometry = prevGeo;
        if (haloChild && haloChild.parent) haloChild.parent.remove(haloChild);
      });
    }

    // 0b. 可逆替换两座鲜花壁龛：精工青花雪瓷高双耳花瓶 + 白玫瑰银叶多层次花艺
    if (alcoveTargets.length > 0) {
      for (let i = 0; i < alcoveTargets.length; i++) {
        hideTemporarily(alcoveTargets[i]);
      }

      const amphoraGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.132, 0.042),
        new THREE.Vector2(0.088, 0.11),
        new THREE.Vector2(0.185, 0.28),
        new THREE.Vector2(0.205, 0.42),
        new THREE.Vector2(0.152, 0.56),
        new THREE.Vector2(0.096, 0.64),
        new THREE.Vector2(0.128, 0.71),
        new THREE.Vector2(0.114, 0.725),
        new THREE.Vector2(0.082, 0.63),
      ], 24));

      const alcoveSpots = [
        { x: -11.6, z: BACK_Z + 0.52, rotY: 0, seed: 401 },
        { x: HALL_W * 0.5 - 0.54, z: -2.4, rotY: -Math.PI * 0.5, seed: 419 },
      ];
      for (let i = 0; i < alcoveSpots.length; i++) {
        const as = alcoveSpots[i];
        const ag = new THREE.Group();
        ag.position.set(as.x, 1.23, as.z);
        ag.rotation.y = as.rotY;

        const amp = new THREE.Mesh(amphoraGeo, mats.porcelain);
        const lipR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.008, 8, 22)), mats.gold);
        lipR.rotation.x = Math.PI * 0.5;
        lipR.position.y = 0.718;
        const footR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.008, 8, 22)), mats.gold);
        footR.rotation.x = Math.PI * 0.5;
        footR.position.y = 0.018;
        ag.add(amp, lipR, footR);

        // 双侧巴洛克鎏金耳柄
        for (const side of [-1, 1]) {
          const earCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.115, 0.64, 0),
            new THREE.Vector3(side * 0.245, 0.58, 0),
            new THREE.Vector3(side * 0.245, 0.44, 0),
            new THREE.Vector3(side * 0.188, 0.38, 0),
          ]);
          ag.add(new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(earCurve, 14, 0.012, 8, false)),
            mats.gold
          ));
        }

        ag.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.36, y: 0.005 }));

        const bouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.72,
          height: 0.56,
          depth: 0.72,
          layers: 7,
          color: 0xeef6ff,
          swayAmp: 0.018,
          withShadow: false,
          seed: as.seed,
        });
        bouquet.position.set(0, 0.66, 0);
        ag.add(bouquet);

        const crown = new THREE.Group();
        crown.position.y = 0.74;
        const rcCoords = [
          [0, 0.24, 0, 1.35],
          [-0.14, 0.16, 0.1, 1.12],
          [0.14, 0.17, 0.09, 1.12],
          [-0.11, 0.14, -0.12, 1.05],
          [0.12, 0.15, -0.11, 1.05],
          [0, 0.11, 0.17, 1.0],
          [0.02, 0.18, -0.15, 1.0],
        ];
        for (let k = 0; k < rcCoords.length; k++) {
          const [rx, ry, rz, rs] = rcCoords[k];
          const rm = new THREE.Mesh(roseOuterGeo, mats.whiteRose);
          rm.position.set(rx, ry, rz);
          rm.scale.set(rs, rs * 0.84, rs);
          const rc = new THREE.Mesh(roseInnerGeo, mats.roseCenter);
          rc.position.set(rx, ry + 0.016, rz);
          rc.scale.setScalar(rs);
          crown.add(rm, rc);
        }
        for (let s = 0; s < 8; s++) {
          const a = (s / 8) * Math.PI * 2 + 0.2;
          const lf = new THREE.Mesh(silverLeafGeo, mats.silverLeaf);
          lf.position.set(Math.cos(a) * 0.21, 0.09, Math.sin(a) * 0.21);
          lf.rotation.set(Math.sin(a) * 0.85, a, -Math.cos(a) * 0.85);
          lf.scale.set(1.25, 1.25, 0.34);
          crown.add(lf);
        }
        ag.add(crown);
        group.add(ag);
        updaters.push((dt, elapsed) => {
          bouquet.sway(elapsed, 0.3);
          crown.rotation.z = Math.sin(elapsed * 1.1 + as.seed) * 0.015;
        });
      }
    }

    // 0c. 可逆替换长餐桌既有 3 组粗糙硬锥插花：改换精雕鎏金高脚果花杯 + 霜花白玫瑰银叶簇
    if (tableCenterpieceGroups.size > 0) {
      const compoteGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.082, 0.018),
        new THREE.Vector2(0.034, 0.058),
        new THREE.Vector2(0.048, 0.088),
        new THREE.Vector2(0.148, 0.135),
        new THREE.Vector2(0.168, 0.162),
        new THREE.Vector2(0.154, 0.168),
        new THREE.Vector2(0.112, 0.115),
      ], 22));

      let cpIdx = 0;
      tableCenterpieceGroups.forEach((origGroup) => {
        hideTemporarily(origGroup);
        origGroup.getWorldPosition(tmpPos);
        const cg = new THREE.Group();
        cg.position.copy(tmpPos);
        const bowl = new THREE.Mesh(compoteGeo, mats.gold);
        cg.add(bowl);
        cg.add(H.createContactShadowDecal(tracker, { w: 0.3, d: 0.3, opacity: 0.32, y: 0.004 }));

        const foli = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.42,
          height: 0.26,
          depth: 0.42,
          layers: 5,
          color: 0xeef6ff,
          swayAmp: 0.015,
          withShadow: false,
          seed: 503 + cpIdx * 17,
        });
        foli.position.set(0, 0.14, 0);
        cg.add(foli);

        const cpCrown = new THREE.Group();
        cpCrown.position.y = 0.18;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const r = k === 0 ? 0 : 0.085;
          const ry = k === 0 ? 0.12 : 0.065 + (k % 2) * 0.025;
          const rm = new THREE.Mesh(roseOuterGeo, mats.whiteRose);
          rm.position.set(Math.cos(a) * r, ry, Math.sin(a) * r);
          const rc = new THREE.Mesh(roseInnerGeo, mats.roseCenter);
          rc.position.set(Math.cos(a) * r, ry + 0.012, Math.sin(a) * r);
          cpCrown.add(rm, rc);
        }
        for (let s = 0; s < 5; s++) {
          const a = (s / 5) * Math.PI * 2 + 0.3;
          const lf = new THREE.Mesh(silverLeafGeo, mats.silverLeaf);
          lf.position.set(Math.cos(a) * 0.13, 0.04, Math.sin(a) * 0.13);
          lf.rotation.set(Math.sin(a) * 0.85, a, -Math.cos(a) * 0.85);
          lf.scale.set(0.95, 0.95, 0.34);
          cpCrown.add(lf);
        }
        cg.add(cpCrown);
        group.add(cg);

        const seedLocal = 503 + cpIdx * 17;
        updaters.push((dt, elapsed) => {
          foli.sway(elapsed, 0.28);
          cpCrown.rotation.z = Math.sin(elapsed * 1.15 + seedLocal) * 0.013;
        });
        cpIdx++;
      });
    }
  }

  // =========================================================================
  // 1. 布置长宴餐桌新增英雄器物与微细节（全部精确落于无冲突空位，零穿模）
  // =========================================================================
  // 1a. 两座五头鎏金雕花水晶枝形桌面大烛台（位于长餐桌左右对称黄金位，避开既有4座银烛台/秘药瓶/银罩）
  const candelabraLeft = createFiveBranchCrystalCandelabra({ scale: 1.04, seed: 3 });
  candelabraLeft.position.set(-2.9, RUNNER_Y, TABLE_CZ);
  const candelabraRight = createFiveBranchCrystalCandelabra({ scale: 1.04, seed: 7 });
  candelabraRight.position.set(1.28, RUNNER_Y, TABLE_CZ + 0.1);
  group.add(candelabraLeft, candelabraRight);

  // 1b. 餐桌东段精美水晶醒酒器与高脚杯双杯组（位于 +5.48, -1.04，避开既有银烛台/花碗/摇铃）
  const tableCarafe = createCrystalWineChillerArray({ includeBucket: false, glasses: 2, scale: 0.92 });
  tableCarafe.position.set(5.48, CLOTH_Y, TABLE_CZ + 0.38);
  tableCarafe.rotation.y = -0.35;
  group.add(tableCarafe);

  // 1c. 餐桌前缘空位两座青花雪瓷长形白玫瑰银叶花艺盆（避开秘药瓶/银盖盘/银烛台）
  const tableFloralWest = createElongatedFloralBasin({ width: 0.54, depth: 0.22, scale: 0.92, seed: 19 });
  tableFloralWest.position.set(-3.88, CLOTH_Y, TABLE_CZ + 0.4);
  const tableFloralEast = createElongatedFloralBasin({ width: 0.54, depth: 0.22, scale: 0.92, seed: 29 });
  tableFloralEast.position.set(4.22, CLOTH_Y, TABLE_CZ + 0.4);
  group.add(tableFloralWest, tableFloralEast);

  // 1d. 餐桌前缘 4 组皇家蓝丝绸折花餐巾与鎏金菜单卡片（强化贵族礼仪晚宴生活气息）
  const napFoldGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.135, 5));
  const napRingGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 6, 14));
  const smallCardGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.125, 0.005));
  const frontPlaceXs = [-0.95, 0.02, 2.02, 3.45];

  for (let i = 0; i < frontPlaceXs.length; i++) {
    const px = frontPlaceXs[i];
    const ng = new THREE.Group();
    ng.position.set(px, CLOTH_Y, TABLE_CZ + 0.46);
    const nap = new THREE.Mesh(napFoldGeo, mats.royalSilk);
    nap.position.y = 0.068;
    const nRing = new THREE.Mesh(napRingGeo, mats.gold);
    nRing.rotation.x = Math.PI * 0.5;
    nRing.position.y = 0.048;
    const card = new THREE.Mesh(smallCardGeo, mats.menuCard);
    card.position.set(0.11, 0.062, -0.02);
    card.rotation.set(-0.22, -0.25, 0);
    ng.add(nap, nRing, card);
    ng.add(H.createContactShadowDecal(tracker, { w: 0.26, d: 0.18, opacity: 0.28, y: 0.003 }));
    group.add(ng);
  }

  // =========================================================================
  // 2. 布置三座胡桃木雕花传菜侍酒边台（严格位于 walkBounds 通道之外，零阻塞！）
  // =========================================================================

  // 2A. 西中前沿·传菜银罩与餐后茶叙英雄边台（x = -1.08, z = +3.04，完整让出 x=0 中轴并落于 hero/near/props 黄金位）
  const servingCredenza = createCarvedCredenza({
    width: 2.12,
    depth: 0.66,
    height: 0.84,
    style: 'salon',
  });
  servingCredenza.group.position.set(-1.08, 0, 3.04);

  const heroCloche = createHeroSilverCloche();
  heroCloche.group.position.set(-0.42, servingCredenza.surfaceY, 0.0);
  servingCredenza.group.add(heroCloche.group);

  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.64,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5, // 典雅银边点缀
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(0.46, servingCredenza.surfaceY, 0.02);
  servingCredenza.group.add(heroTeaSet);

  // 掀开银罩交互时的柔和暖金光晕
  const clocheGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe29a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clocheGlow = new THREE.Sprite(clocheGlowMat);
  clocheGlow.position.set(-0.42, servingCredenza.surfaceY + 0.34, 0.0);
  clocheGlow.scale.set(1.25, 1.05, 1);
  servingCredenza.group.add(clocheGlow);

  group.add(servingCredenza.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
  });

  // 2B. 东中前沿·冰雕水晶酒桶与酒窖年份录侍酒边台（x = +4.15, z = +2.94，严格避开走道）
  const sommelierCredenza = createCarvedCredenza({
    width: 2.08,
    depth: 0.66,
    height: 0.84,
    style: 'salon',
  });
  sommelierCredenza.group.position.set(4.15, 0, 2.94);

  const heroWineChiller = createCrystalWineChillerArray({
    includeBucket: true,
    glasses: 4,
    scale: 1.05,
  });
  heroWineChiller.position.set(-0.4, sommelierCredenza.surfaceY, 0.0);
  sommelierCredenza.group.add(heroWineChiller);

  const cellarLedgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 11,
    withShadow: true,
  });
  cellarLedgerBooks.position.set(0.32, sommelierCredenza.surfaceY, 0.02);
  sommelierCredenza.group.add(cellarLedgerBooks);

  // 查阅年份录交互时的暖金书页光晕
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.46, sommelierCredenza.surfaceY + 0.34, 0.04);
  ledgerGlow.scale.set(1.25, 1.05, 1);
  sommelierCredenza.group.add(ledgerGlow);

  group.add(sommelierCredenza.group);
  updaters.push((dt, elapsed) => {
    cellarLedgerBooks.update(elapsed);
  });

  // 2C. 后墙纹章挂毯下方·靠墙胡桃木雕花茶点礼仪边台（x = +3.50, z = -4.82，贴靠后墙护墙板）
  const backCredenza = createCarvedCredenza({
    width: 2.02,
    depth: 0.62,
    height: 0.84,
    style: 'wall',
  });
  backCredenza.group.position.set(3.5, 0, BACK_Z + 0.28);

  const backTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.56,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  backTeaSet.position.set(-0.52, backCredenza.surfaceY, 0.3);
  backCredenza.group.add(backTeaSet);

  const backFloralBasin = createElongatedFloralBasin({ width: 0.58, depth: 0.24, scale: 0.96, seed: 37 });
  backFloralBasin.position.set(0.06, backCredenza.surfaceY, 0.3);
  backCredenza.group.add(backFloralBasin);

  const etiquetteBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.54,
    seed: 23,
    withShadow: true,
  });
  etiquetteBooks.position.set(0.66, backCredenza.surfaceY, 0.32);
  backCredenza.group.add(etiquetteBooks);

  group.add(backCredenza.group);
  updaters.push((dt, elapsed) => {
    backTeaSet.update(elapsed);
    etiquetteBooks.update(elapsed);
  });

  // =========================================================================
  // 3. 7 幅巴洛克描金油画（H.createOrnateFramePainting，庄园丰饶静物与先祖领地画作）
  //    严选空白壁纸墙段，绝不与高窗、门牌、壁灯、挂毯或酒柜重叠；全部 withPointLight: false
  // =========================================================================
  const paintingSpecs = [
    // 后墙百年酒柜正上方空墙（x=10.6, cabTop=4.61）
    { x: 10.6, y: 6.26, z: BACK_Z + 0.16, rotY: 0, w: 2.12, h: 1.38, subject: 'estate', seed: 5 },
    // 后墙西鲜花壁龛正上方空墙（x=-11.6, alcoveTop=4.62）
    { x: -11.6, y: 6.24, z: BACK_Z + 0.16, rotY: 0, w: 1.84, h: 1.32, subject: 'stilllife', seed: 6 },
    // 后墙最西翼与最东翼窄跨（壁柱 ±13.6 外侧）
    { x: -14.62, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.24, h: 1.54, subject: 'portrait', seed: 7 },
    { x: 14.62, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.24, h: 1.54, subject: 'alpine', seed: 2 },
    // 西墙南北两侧空墙段（避开起居室 z=1.1 与长廊 z=-1.4 两扇门扉）
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: 3.22, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'stilllife', seed: 9 },
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: -3.48, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'starry', seed: 3 },
    // 东墙南侧空墙段（避开厨房门 z=0.3 与东壁龛 z=-2.4）
    { x: HALL_W * 0.5 - 0.16, y: 3.45, z: 2.86, rotY: -Math.PI * 0.5, w: 1.52, h: 1.68, subject: 'stilllife', seed: 12 },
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
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 4. 4 盏大厅四角雕花立式烛台柱（H.createCarvedLanternPost）
  //    全局三层合计仅此 1 处启用 PointLight（!isSoftware），软渲染时严格为 0！
  // =========================================================================
  const lanternSpecs = [
    { x: -10.45, z: 2.98, height: 2.48, withLight: false },
    { x: 10.45, z: 2.98, height: 2.48, withLight: false },
    { x: -10.1, z: -3.72, height: 2.42, withLight: false },
    { x: 7.45, z: 2.96, height: 2.48, withLight: !isSoftware },
  ];

  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xffd27a,
      ironColor: 0x262936,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true, // 内置落地接触阴影
      scale: 0.94,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 5. R6 / R7 宴会厅中央暖金浮光尘（H.createSunbeamDustMotes）与精致散落干花瓣
  // =========================================================================
  const dustMoteZones = [
    { x: -1.8, y: 2.15, z: -0.65, w: 4.8, h: 3.6, d: 3.2, count: isSoftware ? 30 : 44, seed: 211 },
    { x: 3.4, y: 2.15, z: -0.55, w: 4.8, h: 3.6, d: 3.2, count: isSoftware ? 30 : 44, seed: 317 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustMoteZones.length; i++) {
    const dz = dustMoteZones[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: dz.count,
      width: dz.w,
      height: dz.h,
      depth: dz.d,
      colors: [0xfff4c8, 0xffe299, 0xbae6fd, 0xfef3c7],
      size: 19,
      opacity: 0.62,
      speed: 0.24,
      seed: dz.seed,
    });
    dm.position.set(dz.x, dz.y, dz.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // 散落于花园门前大理石缘与前排边台旁的精致白玫瑰干花瓣（H.createGroundScatterCluster）
  const petalSpecs = [
    { x: -1.68, z: -3.85, w: 1.35, d: 0.95, count: 9, y: 0.015, seed: 51 },
    { x: 1.68, z: -3.85, w: 1.35, d: 0.95, count: 9, y: 0.015, seed: 67 },
    { x: -1.88, z: 2.95, w: 1.2, d: 0.72, count: 8, y: 0.015, seed: 83 },
    { x: 5.55, z: 2.95, w: 1.2, d: 0.72, count: 8, y: 0.015, seed: 97 },
  ];
  const petalClusters = [];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.72,
      color: 0xf8fbff,
      y: ps.y,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（严避既有 4 出口与 5 微交互）
  //    既有交互坐标：(-3.2, 1.0), (2.0, 1.0), (6.4, 1.0), (-7.8, -1.1), (10.4, -1.4)
  //    新增交互坐标：(-0.45, 2.05) 距最近既有交互 >= 2.57m；(+4.15, 2.05) 距最近既有交互 >= 2.39m
  // =========================================================================
  const interState = {
    clocheOpen: false,
    clocheAnim: 0,
    clocheIdx: 0,
    clochePulse: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'banquet_cloche_menu',
      label: '掀开银质钟罩查看今晚菜单',
      prompt: '按 [E] 掀开银质钟罩查看今晚菜单',
      x: -1.08,
      z: 2.05,
      radius: 1.45,
      markerColor: 0xe8c776,
      onInteract(api) {
        interState.clocheOpen = !interState.clocheOpen;
        interState.clochePulse = 1.0;
        const msg = CLOCHE_MENU_NOTES[interState.clocheIdx % CLOCHE_MENU_NOTES.length];
        interState.clocheIdx++;
        if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe29a, intensity: 4.0, x: -1.48, y: 1.35, z: 3.04 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'sommelier_cellar_ledger',
      label: '查阅侍酒边台上的公爵酒窖年份录',
      prompt: '按 [E] 查阅侍酒边台上的公爵酒窖年份录',
      x: 4.15,
      z: 2.05,
      radius: 1.45,
      markerColor: 0x93c5fd,
      onInteract(api) {
        interState.ledgerPulse = 1.0;
        const msg = CELLAR_LEDGER_NOTES[interState.ledgerIdx % CELLAR_LEDGER_NOTES.length];
        interState.ledgerIdx++;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: 4.15, y: 1.35, z: 2.94 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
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
    // 落于绯红大地毯（y = 0.028）上方，略抬 0.022 确保不与地毯 Z 冲突
    mk.group.position.set(d.x, 0.022, d.z);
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
  // 7. 实时帧循环（R7 动态呼吸，全程零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.45,
    duskFactor: 0.5,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.14,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.44);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.14;

    // 7a. 五头鎏金水晶大烛台 10 支独立烛焰柔和摇曳
    const nightWarm = 0.9 + indoorEnv.duskFactor * 0.22 + indoorEnv.nightFactor * 0.32;
    for (let i = 0; i < customCandleFlames.length; i++) {
      const cf = customCandleFlames[i];
      const flk = 0.9 + 0.12 * Math.sin(elapsed * 10.2 + cf.phase) + 0.05 * Math.cos(elapsed * 16.4 + cf.phase);
      const sx = 0.94 + 0.08 * Math.cos(elapsed * 7.8 + cf.phase);
      cf.flame.scale.set(sx, flk * (cf.isCenter ? 1.08 : 0.96), sx);
      cf.haloMat.opacity = Math.min(0.88, 0.46 * nightWarm * flk);
      const hSc = (cf.isCenter ? 0.62 : 0.52) * (0.94 + 0.1 * flk);
      cf.halo.scale.set(hSc, hSc, 1);
    }

    // 7b. 水晶酒桶冰芒与烛台水晶垂饰轻盈微光
    for (let i = 0; i < crystalShimmerMeshes.length; i++) {
      const cs = crystalShimmerMeshes[i];
      if (cs.isGlow) {
        const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.4 + cs.phase) + interState.ledgerPulse * 0.65;
        cs.mat.opacity = Math.min(0.68, 0.22 * pulse);
      } else {
        cs.mesh.rotation.y = elapsed * 0.35 + cs.phase;
      }
    }
    mats.crystal.emissiveIntensity = 0.11 + 0.05 * Math.sin(elapsed * 2.8) + interState.ledgerPulse * 0.24;

    // 7c. 掀盖式银质覆菜钟罩平滑 3D 开合动画 + 热菜香气雾气轻升
    const targetOpen = interState.clocheOpen ? 1.0 : 0.0;
    interState.clocheAnim += (targetOpen - interState.clocheAnim) * Math.min(1, safeDt * 5.2);
    const oa = interState.clocheAnim;
    heroCloche.lidPivot.position.set(-oa * 0.16, 0.03 + oa * 0.21, -oa * 0.06);
    heroCloche.lidPivot.rotation.z = oa * 0.46;

    for (let i = 0; i < heroCloche.steamWisps.length; i++) {
      const sw = heroCloche.steamWisps[i];
      const cyc = (elapsed * (0.28 + oa * 0.14) + sw.phase) % 1.0;
      sw.sprite.position.y = 0.1 + cyc * (0.28 + oa * 0.22);
      sw.sprite.position.x = (i - 1.5) * 0.035 + Math.sin(elapsed * 1.6 + sw.phase) * 0.03;
      const wSc = 0.11 + cyc * (0.14 + oa * 0.08);
      sw.sprite.scale.set(wSc, wSc * 1.35, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.14 + oa * 0.26 + interState.clochePulse * 0.2);
    }

    // 7d. 巴洛克油画灯条、四角雕花立式烛台柱、浮光尘、干花瓣与花艺茶具更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.8, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 7e. 两处微交互光脉动平滑衰减
    if (interState.clochePulse > 0.001) {
      interState.clochePulse = Math.max(0, interState.clochePulse - safeDt * 0.72);
      const p = Math.sin(interState.clochePulse * Math.PI);
      clocheGlowMat.opacity = p * 0.46;
      const sc = 1.1 + (1.0 - interState.clochePulse) * 0.45;
      clocheGlow.scale.set(sc, sc * 0.85, 1);
    } else if (clocheGlowMat.opacity > 0) {
      clocheGlowMat.opacity = 0;
    }

    if (interState.ledgerPulse > 0.001) {
      interState.ledgerPulse = Math.max(0, interState.ledgerPulse - safeDt * 0.72);
      const p = Math.sin(interState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.48;
      const sc = 1.1 + (1.0 - interState.ledgerPulse) * 0.42;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
