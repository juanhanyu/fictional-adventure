/**
 * dining.js — 场景 #5：公爵府 · 贵族宴会餐厅（对标《药神的宴会》华贵名场面）
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D World Scene
 *
 * 严格遵循 5 阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 */

export const SCENE_META = {
  id: 'dining',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.4, fov: 36, lookY: 2.1, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '药神赠礼·鎏金秘药瓶翠绿琥珀治愈光环与草药光尘',
    '银质多头烛台12支蜡烛连锁波浪共鸣点火',
  ],
};

export function buildScene(THREE, ctx) {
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
