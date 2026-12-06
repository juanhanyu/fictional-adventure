/**
 * js/world3d/layers/cafeteria/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 学院长厅食堂（cafeteria）— 前景电影框景、中景橡木梁柱解积木化与地坪阴影层（Near Layer）
 *
 * 设计契约（严格零 import，纯 LF，只增不减，全资源 tracker 托管）：
 *   1. R2 前景电影级框景（z = 5.95 > walkBounds.maxZ = 2.8，避让 z<=5.37 前景长凳，严守中央通道 100% 通透）：
 *      - 三跨温暖雕花橡木哥特拱架（H.createExtrudedGothicArch 暖橡木 + 香槟金饰线）与上沿连贯橡木檐梁；
 *      - 对称悬挂圣阿斯拉 GPT 纹章分支院旗（H.createHeraldicBannerMesh），零复制粘贴，仅勾勒画面左右上缘。
 *   2. R3 中景橡木梁柱与高窗解积木化：
 *      - 后壁 6 根雪瓷簇柱挂载不重样 GPT 纹章挂旗（banner_asra_grand / banner_asra_water / banner_asra_ice 等）并可逆隐藏旧版 Canvas2D 蓝旗；
 *      - 三盏主吊灯顶部增设雕花黄铜天棚锚饰花盘与吊链套环，彻底消除大平面墙/方柱积木感。
 *   3. R4 地坪石砖拼花压边、大教堂蓝紫彩玻投地光斑（H.createStainedGlassCaustics）、微光清渍镜面与全场全物件接触阴影：
 *      - 走道铺设克制优雅的 cathedral_violet 彩玻光斑（与 5 扇哥特彩窗精准对应并接入 update）；
 *      - 水壶取水角与东门微光清渍镜面（细腻自然，支持主角踩踏涟漪）；
 *      - 全场 4 座长餐桌、8 条长凳、布丁圣地吧台、咖喱灶台、黑板立牌、壁炉、柴火篮、6 根石柱、书柜与前景拱柱全量铺设接触阴影。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'cafeteria_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 前景长桌长凳最前缘达 z = 5.37，拱架严格置于 z = 5.95（同时远大于 walkBounds.maxZ = 2.8）
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.15, 5.95);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const warmWoodBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm').map : null;
  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark').map : null;

  /** 程序化淡暖石灰岩拼花条贴图（柔细石纹与浅缝，消除纯白单色板块感） */
  function createWarmApronTileTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.fillStyle = '#efe8dc';
    g2d.fillRect(0, 0, 512, 128);
    const cols = 12;
    const rows = 2;
    const cw = 512 / cols;
    const ch = 128 / rows;
    const tones = ['#f2ece1', '#ebe3d5', '#f4eee4', '#e8dfd0'];
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const y = r * ch;
        g2d.fillStyle = tones[(r * 5 + col * 3) % tones.length];
        g2d.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        // 极细腻天然暖灰石脉
        g2d.strokeStyle = 'rgba(154, 138, 118, 0.14)';
        g2d.lineWidth = 1.1;
        g2d.beginPath();
        g2d.moveTo(x + 4, y + ch * (0.28 + ((col * 17) % 5) * 0.09));
        g2d.bezierCurveTo(x + cw * 0.35, y + ch * 0.62, x + cw * 0.72, y + ch * 0.30, x + cw - 4, y + ch * 0.56);
        g2d.stroke();
        g2d.strokeStyle = 'rgba(138, 122, 102, 0.24)';
        g2d.lineWidth = 1.2;
        g2d.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const warmApronTex = createWarmApronTileTex();

  // =========================================================================
  // 共享 PBR 微浮雕材质池（暖橡木 × 雪瓷白石 × 香槟金黄铜）
  // =========================================================================
  const mats = {
    carvedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c4f2e,
      map: cloneRepeatMap(warmWoodBase, 2, 2),
      bumpMap: walnutBump,
      bumpScale: 0.028,
      roughnessMap: walnutRough,
      roughness: 0.56,
      metalness: 0.06,
    })),
    darkWalnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x563520,
      map: cloneRepeatMap(darkWoodBase, 2, 2),
      bumpMap: walnutBump,
      bumpScale: 0.032,
      roughnessMap: walnutRough,
      roughness: 0.62,
      metalness: 0.06,
    })),
    honeyOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b683e,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.48,
      metalness: 0.06,
    })),
    porcelainAshlar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xede7dc,
      bumpMap: ashlarBump,
      bumpScale: 0.030,
      roughnessMap: ashlarRough,
      roughness: 0.58,
      metalness: 0.05,
    })),
    marbleTile: tracker.mat(new THREE.MeshStandardMaterial({
      color: warmApronTex ? 0xffffff : 0xf2ece2,
      ...(warmApronTex ? { map: warmApronTex } : {}),
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
    slateInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a4f8e,
      roughness: 0.46,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
    champagneGoldInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36c,
      roughness: 0.24,
      metalness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c36c,
      roughness: 0.25,
      metalness: 0.88,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x252832,
      roughness: 0.42,
      metalness: 0.82,
    })),
  };

  /** 生成双靴贴地柔和深靛黑接触阴影贴图（精确对齐 sylvia_silver 左靴 x=-0.305m / 右靴 x=+0.275m + SRGBColorSpace 防泛灰！） */
  function createTwinBootShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g2d = c.getContext('2d');
    if (!g2d) return null;
    g2d.clearRect(0, 0, w, h);

    // 底层连贯柔和深炭靛蓝足下漫射核（配合 SRGBColorSpace 在蓝紫焦散与亮石砖上沉实贴地，绝不发灰漏光）
    const drawEllip = (cx, cy, rx, ry, innerA, midA) => {
      g2d.save();
      g2d.translate(cx, cy);
      g2d.scale(rx, ry);
      const rg = g2d.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
      rg.addColorStop(0.0, `rgba(10, 14, 34, ${innerA})`);
      rg.addColorStop(0.50, `rgba(12, 18, 42, ${midA})`);
      rg.addColorStop(0.82, `rgba(14, 20, 46, ${(midA * 0.24).toFixed(3)})`);
      rg.addColorStop(1.0, 'rgba(14, 20, 46, 0)');
      g2d.fillStyle = rg;
      g2d.beginPath();
      g2d.arc(0, 0, 1.0, 0, Math.PI * 2);
      g2d.fill();
      g2d.restore();
    };
    // 宽幅连贯裙下软影（覆盖双靴外缘）
    drawEllip(126, 64, 114, 52, 0.56, 0.24);
    // 精确对应 1.40m 宽度映射：左靴中心 x=-0.305m (u=0.282 -> cx=72)，右靴中心 x=+0.275m (u=0.696 -> cx=178)
    drawEllip(72, 62, 48, 30, 0.94, 0.48);
    drawEllip(178, 62, 48, 30, 0.94, 0.48);
    // 双靴间柔和桥接暗核（彻底消除双圆分离缝）
    drawEllip(125, 63, 52, 26, 0.62, 0.26);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ('SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  /** 为 GPT 纹章绒面旗帜注入克制冷靛丝绒自辉，防止黄昏暖光压黑成炭褐 */
  function enhanceBannerVelvetRadiance(bannerHandle) {
    if (!bannerHandle || !bannerHandle.clothMat) return;
    const cm = bannerHandle.clothMat;
    const tex = bannerHandle.artTex || cm.map;
    if (tex) {
      cm.emissiveMap = tex;
    }
    cm.emissive = new THREE.Color(0xd8e8ff);
    cm.emissiveIntensity = 0.28;
    cm.needsUpdate = true;
  }

  /** 剔除尖尾旗流苏底端悬垂的孤立深色菱形珠结（仅清理 y < -safeH*0.5 - 0.140 的 8 个三角面，100% 保留金流苏） */
  function stripPointedBannerDiamondTip(bannerHandle, bannerHeight) {
    if (!bannerHandle || typeof bannerHandle.traverse !== 'function') return;
    const cutoffY = -(Number(bannerHeight) || 1.44) * 0.5 - 0.140;
    bannerHandle.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || obj === bannerHandle.clothMesh) return;
      const geo = obj.geometry;
      const pos = geo.attributes && geo.attributes.position;
      if (!pos) return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (!geo.boundingBox || geo.boundingBox.min.y >= cutoffY) return;
      const idx = geo.index;
      if (idx && idx.array) {
        const arr = idx.array;
        const kept = [];
        for (let i = 0; i < arr.length; i += 3) {
          const a = arr[i];
          const b = arr[i + 1];
          const c = arr[i + 2];
          const minY = Math.min(pos.getY(a), pos.getY(b), pos.getY(c));
          if (minY < cutoffY) continue;
          kept.push(a, b, c);
        }
        if (kept.length !== arr.length) {
          geo.setIndex(kept);
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
        }
      }
    });
  }

  const swayingBanners = [];
  const stainedCaustics = [];
  const hiddenLegacyBanners = [];
  let legacyPilasterBannersScanned = false;
  function registerBanner(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingBanners.push({ handle, phase, draftScale });
    }
  }

  const contactShadows = [];
  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'rect', y = 0.010, rotY = 0, color = 0x1b1410 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景（z = 5.95，温暖雕花橡木哥特拱架 + 圣阿斯拉皇家蓝金院旗）
  //     中央拱跨净宽扩至 13.00m（内缘 ±6.50m >> 5.98m），彻底保证 1080p 左右边缘零切边黑柱！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'cafeteria_near_foreground_frame';
  group.add(fgGroup);

  const fgBaySpecs = [
    { x: -12.60, width: 10.40 },
    { x: 0.0, width: 13.00 },
    { x: 12.60, width: 10.40 },
  ];

  for (let i = 0; i < fgBaySpecs.length; i++) {
    const sp = fgBaySpecs[i];
    const oakArch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.65,
      frameWidth: 0.44,
      depth: 0.48,
      springRatio: 0.64,
      color: 0x7b4e2d,
      accentColor: 0xe6c36c,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    oakArch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(oakArch);
  }

  // 拱柱交界暖橡木合缝线（精确对齐 ±6.95 与 ±18.24，完全位于默认 1080p 视口外侧，零切边黑柱！）
  const fgPierXs = [-18.24, -6.95, 6.95, 18.24];
  const pierJoinerGeo = tracker.geo(new THREE.BoxGeometry(0.18, 5.45, 0.52));
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const joiner = new THREE.Mesh(pierJoinerGeo, mats.carvedOak);
    joiner.position.set(px, 2.72, frontArchZ);
    fgGroup.add(joiner);
  }

  // 上沿连贯雕花橡木檐口横梁，衔接屋顶挑高木构架
  const fgBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.0, 0.90, 0.62)), mats.carvedOak);
  fgBeam.position.set(0, 9.10, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.2, 0.06, 0.68)), mats.champagneGold);
  fgGoldLine.position.set(0, 8.64, frontArchZ);
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.4, 0.18, 0.76)), mats.honeyOakTrim);
  fgCornice.position.set(0, 9.56, frontArchZ);
  fgGroup.add(fgBeam, fgGoldLine, fgCornice);

  // 前景实心拱柱正面圣阿斯拉 GPT 纹章分支院旗（精准居中挂载于 4 根实心拱柱直柱段正面 x=±18.02/±6.95, y=5.26 <= springY 5.536，100% 零悬空于空拱洞！）
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.068, 0.34));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.32, 6));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.04));
  const fgBannerSpecs = [
    { x: -18.02, y: 5.26, z: frontArchZ + 0.39, ry: 0, w: 0.76, h: 1.56, key: 'banner_asra_water', hem: 'swallowtail', fringe: true,  phase: 1.1 },
    { x:  -6.95, y: 5.26, z: frontArchZ + 0.39, ry: 0, w: 0.90, h: 1.42, key: 'banner_asra_grand', hem: 'straight',    fringe: true,  phase: 2.8 },
    { x:   6.95, y: 5.26, z: frontArchZ + 0.39, ry: 0, w: 0.76, h: 1.56, key: 'banner_asra_ice',   hem: 'pointed',     fringe: true,  phase: 4.1 },
    { x:  18.02, y: 5.26, z: frontArchZ + 0.39, ry: 0, w: 0.76, h: 1.56, key: 'banner_asra_dorm',  hem: 'straight',    fringe: false, phase: 3.5 },
  ];

  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.wroughtIron);
    arm.position.set(0, 0.03, -0.16);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.antiqueBrass);
    brace.position.set(0, -0.10, -0.12);
    brace.rotation.x = 0.72;
    const plate = new THREE.Mesh(bracketPlateGeo, mats.wroughtIron);
    plate.position.set(0, -0.07, -0.13);
    mount.add(arm, brace, plate);

    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: bs.key,
        width: bs.w,
        height: bs.h,
        hemStyle: bs.hem,
        pleats: 3,
        foldDepth: 0.056,
        withRod: true,
        withFringe: bs.fringe,
        withBrackets: false,
        goldColor: 0xd8b15a,
        anchor: 'top',
      })
      : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bs.w,
        height: bs.h,
        primaryColor: '#1658eb',
        accentColor: '#e6c36c',
        emblem: 'crest',
        pleats: 3,
        foldDepth: 0.064,
        swallowtail: true,
        fringe: true,
        withRod: true,
        anchor: 'top',
      });
    if (useHeraldicBanner) {
      enhanceBannerVelvetRadiance(banner);
      if (bs.hem === 'pointed') {
        stripPointedBannerDiamondTip(banner, bs.h);
      }
    }
    mount.add(banner);
    fgGroup.add(mount);
    registerBanner(banner, bs.phase, 0.72);
  }

  // =========================================================================
  // 二、R3 中景橡木梁柱细节收口（移除与 createGothicWindow 冲突的重叠假窗框、
  //     移除戳穿石牛腿的重复 kneeBack/flutes、彻底清除悬空橙色马蹄铁护墙半圆环！）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'cafeteria_near_midground_architecture';
  group.add(midGroup);

  // 2a. 6 根后壁雪瓷簇柱顶檐雕花车旋八角金线、前侧屋架斜托木与拱肩镂空金环（告别平直积木方板！）
  const pilasterXs = [-19.0, -11.4, -3.8, 3.8, 11.4, 19.0];
  const capGoldBandGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.50, -0.042),
    new THREE.Vector2(0.56, -0.032),
    new THREE.Vector2(0.60, -0.008),
    new THREE.Vector2(0.61, 0.012),
    new THREE.Vector2(0.57, 0.032),
    new THREE.Vector2(0.51, 0.042),
  ], 8));
  capGoldBandGeo.rotateY(Math.PI / 8);

  // 前侧屋架托木（严格起自 y = 7.22，零穿牛腿）
  const kneeFrontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.22, 5.82),
    new THREE.Vector3(0, 8.05, 5.42),
    new THREE.Vector3(0, 8.95, 4.58),
    new THREE.Vector3(0, 9.55, 3.45),
  ]);
  const kneeFrontGeo = tracker.geo(new THREE.TubeGeometry(kneeFrontCurve, 18, 0.125, 8, false));

  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.028, 8, 20));
  spandrelRingGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const capGold = new THREE.Mesh(capGoldBandGeo, mats.champagneGold);
    capGold.scale.set(1.04, 1.0, 0.90);
    capGold.position.set(px, 9.72, -5.14);

    const kneeFront = new THREE.Mesh(kneeFrontGeo, mats.carvedOak);
    kneeFront.position.x = px;

    // 托木拱肩镂空金环装饰（严格居中于后侧锤梁与斜撑之间）
    const ringBack = new THREE.Mesh(spandrelRingGeo, mats.antiqueBrass);
    ringBack.position.set(px, 8.92, -4.18);

    midGroup.add(capGold, kneeFront, ringBack);
  }

  // 2b. 顶檐哥特石雕齿饰（精准抬升至 y = 9.72 位于彩窗尖拱顶饰上方，零切割窗尖）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 0.20));
    const dentilXs = [];
    for (let dx = -20.4; dx <= 20.4; dx += 0.68) {
      dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainAshlar, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 9.72, -5.06);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2b+. 后壁 6 根雪瓷壁柱 GPT 纹章挂旗（彻底升级旧版 Canvas2D 蓝旗，主视野 4 柱绝不重样，严格位于牛腿下方且零挡窗/吊灯！）
  if (useHeraldicBanner) {
    const pilWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.44, 0.04));
    const pilOutArmGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.055, 0.42));
    const pilScrollCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, -0.32, -0.36),
      new THREE.Vector3(0, -0.24, -0.18),
      new THREE.Vector3(0, -0.06, -0.14),
      new THREE.Vector3(0, 0.0, -0.02)
    );
    const pilScrollGeo = tracker.geo(new THREE.TubeGeometry(pilScrollCurve, 12, 0.015, 6, false));
    const pilRingGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 12));

    const pilasterHeraldicSpecs = [
      { x: -19.0, y: 5.65, w: 0.66, h: 1.40, key: 'banner_asra_combat', hem: 'pointed',     fringe: true,  phase: 0.6 },
      { x: -11.4, y: 5.65, w: 0.68, h: 1.44, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 1.9 },
      { x:  -3.8, y: 5.65, w: 0.80, h: 1.28, key: 'banner_asra_grand',  hem: 'straight',    fringe: true,  phase: 2.7 },
      { x:   3.8, y: 5.65, w: 0.68, h: 1.44, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true,  phase: 3.6 },
      { x:  11.4, y: 5.65, w: 0.66, h: 1.40, key: 'banner_asra_dorm',   hem: 'straight',    fringe: false, phase: 4.5 },
      { x:  19.0, y: 5.65, w: 0.68, h: 1.44, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 5.3 },
    ];

    for (let i = 0; i < pilasterHeraldicSpecs.length; i++) {
      const pb = pilasterHeraldicSpecs[i];
      const rig = new THREE.Group();
      rig.name = `cafeteria_heraldic_pilaster_banner_${i}`;
      rig.position.set(pb.x, pb.y, -4.44);

      const plate = new THREE.Mesh(pilWallPlateGeo, mats.wroughtIron);
      plate.position.set(0, -0.14, -0.37);
      const arm = new THREE.Mesh(pilOutArmGeo, mats.wroughtIron);
      arm.position.set(0, 0.03, -0.18);
      const brace = new THREE.Mesh(pilScrollGeo, mats.wroughtIron);
      const ring = new THREE.Mesh(pilRingGeo, mats.champagneGold);
      ring.position.set(0, 0.03, 0.0);
      rig.add(plate, arm, brace, ring);

      const ban = H.createHeraldicBannerMesh(tracker, {
        textureKey: pb.key,
        width: pb.w,
        height: pb.h,
        hemStyle: pb.hem,
        pleats: 3,
        foldDepth: 0.048,
        withRod: true,
        withFringe: pb.fringe,
        withBrackets: false,
        goldColor: 0xd8b460,
        anchor: 'top',
      });
      enhanceBannerVelvetRadiance(ban);
      if (pb.hem === 'pointed') {
        stripPointedBannerDiamondTip(ban, pb.h);
      }
      ban.position.set(0, 0, 0.01);
      rig.add(ban);
      midGroup.add(rig);
      registerBanner(ban, pb.phase, 0.58);
    }
  }

  /** 无损可逆隐藏 cafeteria_layer_props 中同位旧版 Canvas2D 壁柱蓝旗，杜绝重叠穿模且 dispose() 100% 复原 */
  function suppressLegacyPilasterBanners() {
    if (!useHeraldicBanner || legacyPilasterBannersScanned || !built || !built.group) return;
    const propsGroup = built.group.getObjectByName('cafeteria_layer_props');
    if (!propsGroup || !Array.isArray(propsGroup.children)) return;
    legacyPilasterBannersScanned = true;
    for (let i = 0; i < propsGroup.children.length; i++) {
      const ch = propsGroup.children[i];
      if (
        ch &&
        ch.isGroup &&
        ch.children &&
        ch.children.length === 5 &&
        Math.abs(ch.position.y - 5.65) < 0.05 &&
        Math.abs(ch.position.z - (-4.44)) < 0.05 &&
        pilasterXs.some((px) => Math.abs(ch.position.x - px) < 0.08)
      ) {
        hiddenLegacyBanners.push({ obj: ch, prevVisible: ch.visible });
        ch.visible = false;
      }
    }
  }
  suppressLegacyPilasterBanners();

  // 2c. 三盏主吊灯（x = -10.5, 0.0, 10.5, y = 6.18, z = -0.35）顶部雕花黄铜天棚锚饰花盘与加长吊杆
  const anchorPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.46, 0.54, 0.12, 16));
  const anchorRingGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.032, 8, 22));
  anchorRingGeo.rotateX(Math.PI * 0.5);
  const extRodGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 1.38, 10));
  const chainCollarGeo = tracker.geo(new THREE.TorusGeometry(0.076, 0.020, 8, 14));
  chainCollarGeo.rotateX(Math.PI * 0.5);

  const chandelierXs = [-10.5, 0.0, 10.5];
  for (let i = 0; i < chandelierXs.length; i++) {
    const cx = chandelierXs[i];
    const plate = new THREE.Mesh(anchorPlateGeo, mats.antiqueBrass);
    plate.position.set(cx, 11.48, -0.35);
    const ring = new THREE.Mesh(anchorRingGeo, mats.champagneGold);
    ring.position.set(cx, 11.41, -0.35);
    const extRod = new THREE.Mesh(extRodGeo, mats.antiqueBrass);
    extRod.position.set(cx, 10.78, -0.35);
    const collarTop = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarTop.position.set(cx, 10.22, -0.35);
    const collarMid = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarMid.position.set(cx, 8.75, -0.35);
    const collarBot = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    collarBot.position.set(cx, 7.22, -0.35);
    midGroup.add(plate, ring, extRod, collarTop, collarMid, collarBot);
  }

  // =========================================================================
  // 三、R4 地坪石砖拼花压边、水壶区微光清渍镜面与全场全物件接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'cafeteria_near_floor_and_shadows';
  group.add(floorGroup);

  // 3a. 通道石砖拼花菱形压边（严格内收至 z = -1.24 / +1.34，半对角 0.155m，绝不穿切木压条与黄铜边线！）
  {
    const diamondGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));
    diamondGeo.rotateX(-Math.PI * 0.5);
    const goldDotGeo = tracker.geo(new THREE.PlaneGeometry(0.076, 0.076));
    goldDotGeo.rotateX(-Math.PI * 0.5);

    const tilePositions = [];
    for (let tx = -18.0; tx <= 18.01; tx += 1.5) {
      tilePositions.push([tx, -1.24]);
      tilePositions.push([tx, 1.34]);
    }
    const tileInst = new THREE.InstancedMesh(diamondGeo, mats.slateInlay, tilePositions.length);
    const dotInst = new THREE.InstancedMesh(goldDotGeo, mats.champagneGoldInlay, tilePositions.length);
    dotInst.renderOrder = 1;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tilePositions.length; i++) {
      const [px, pz] = tilePositions[i];
      dummy.position.set(px, 0.011, pz);
      dummy.rotation.set(0, Math.PI * 0.25, 0);
      dummy.updateMatrix();
      tileInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.014, pz);
      dummy.updateMatrix();
      dotInst.setMatrixAt(i, dummy.matrix);
    }
    tileInst.instanceMatrix.needsUpdate = true;
    dotInst.instanceMatrix.needsUpdate = true;
    floorGroup.add(tileInst, dotInst);

    // 取餐区（布丁吧台[-3.91] -> 甜点茶台 -> 咖喱灶台[+6.96]）前缘暖石拼花地坪条 + 胡桃木/黄铜镶边压条
    const apronW = 11.04;
    const apronD = 1.06;
    const apronX = 1.525;
    const apronZ = -2.31;
    const counterApron = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(apronW, apronD)),
      mats.marbleTile
    );
    counterApron.rotation.x = -Math.PI * 0.5;
    counterApron.position.set(apronX, 0.010, apronZ);
    counterApron.receiveShadow = true;
    floorGroup.add(counterApron);

    // 四周胡桃木外框压边与古黄铜细内嵌线（精确收齐三座台体边界，零突兀白板）
    const woodBorderLongGeo = tracker.geo(new THREE.BoxGeometry(apronW + 0.12, 0.016, 0.065));
    const woodBorderShortGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.016, apronD + 0.12));
    const brassBorderLongGeo = tracker.geo(new THREE.BoxGeometry(apronW + 0.02, 0.018, 0.022));
    const brassBorderShortGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.018, apronD + 0.02));
    [-1, 1].forEach((sz) => {
      const wb = new THREE.Mesh(woodBorderLongGeo, mats.darkWalnut);
      wb.position.set(apronX, 0.008, apronZ + sz * (apronD * 0.5 + 0.03));
      const bb = new THREE.Mesh(brassBorderLongGeo, mats.antiqueBrass);
      bb.position.set(apronX, 0.009, apronZ + sz * (apronD * 0.5 - 0.01));
      floorGroup.add(wb, bb);
    });
    [-1, 1].forEach((sx) => {
      const wb = new THREE.Mesh(woodBorderShortGeo, mats.darkWalnut);
      wb.position.set(apronX + sx * (apronW * 0.5 + 0.03), 0.008, apronZ);
      const bb = new THREE.Mesh(brassBorderShortGeo, mats.antiqueBrass);
      bb.position.set(apronX + sx * (apronW * 0.5 - 0.01), 0.009, apronZ);
      floorGroup.add(wb, bb);
    });
  }

  // 3a+. 中央走道高饱和大教堂蓝紫彩玻投地光斑（对齐 5 扇哥特彩窗与斜射光角，黄昏保持宝石蓝青紫不发灰！）
  if (typeof H.createStainedGlassCaustics === 'function') {
    const tuneJewelCausticColors = (cHandle) => {
      const u = cHandle && cHandle.material && cHandle.material.uniforms;
      if (!u) return;
      if (u.uColA) u.uColA.value.setHex(0x2f82ff);
      if (u.uColB) u.uColB.value.setHex(0x5ae4ff);
      if (u.uColC) u.uColC.value.setHex(0xa060ff);
      if (u.uColD) u.uColD.value.setHex(0xdfe8ff);
      if (u.uWarmShift) u.uWarmShift.value = 0.06;
    };

    const centerCaustics = H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 22.8,
      length: 4.2,
      skewX: 0.24,
      opacity: 0.64,
      windowCount: 3,
      elevation: 0.016,
    });
    tuneJewelCausticColors(centerCaustics);
    centerCaustics.position.set(0.45, 0, 0.15);
    floorGroup.add(centerCaustics);
    stainedCaustics.push(centerCaustics);

    [-14.75, 15.65].forEach((cx) => {
      const wingCaustics = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: 7.6,
        length: 4.0,
        skewX: 0.24,
        opacity: 0.52,
        windowCount: 1,
        elevation: 0.016,
      });
      tuneJewelCausticColors(wingCaustics);
      wingCaustics.position.set(cx, 0, 0.15);
      floorGroup.add(wingCaustics);
      stainedCaustics.push(wingCaustics);
    });
  }

  // 3b. 仅保留东门雪庭入口处克制融雪微镜（彻底移除主厅中央突兀水渍圆环！）
  const wetPuddles = [];
  const puddleSpecs = [
    { x: 18.55, z: 0.42, rx: 0.72, rz: 0.42, ry: -0.16, color: 0xa4c8ec, opacity: 0.26, seed: 83 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.015,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    floorGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 3c. 主角希尔维亚双靴贴地深靛黑柔和接触阴影（精准对准左靴 x=-0.305m / 右靴 x=+0.275m 与俯角视投影 z=-0.095m，renderOrder 高于彩玻焦散=3，彻底消除左靴漏光悬浮！）
  const playerBootShadowGroup = new THREE.Group();
  playerBootShadowGroup.name = 'cafeteria_player_dual_boot_shadow';
  playerBootShadowGroup.position.set(0, 0, 1.1);
  const playerOuterShadow = H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 0.70,
    opacity: 0.42,
    y: 0.023,
    shape: 'oval',
    color: 0x0a0e22,
  });
  playerOuterShadow.position.z = -0.095;
  playerOuterShadow.renderOrder = 5;
  playerOuterShadow.traverse((o) => {
    if (o && o.isMesh) o.renderOrder = 5;
  });
  playerBootShadowGroup.add(playerOuterShadow);
  const twinBootTex = createTwinBootShadowTex();
  const twinBootMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(twinBootTex ? { map: twinBootTex } : {}),
    color: twinBootTex ? 0xffffff : 0x0a0e22,
    transparent: true,
    opacity: twinBootTex ? 0.72 : 0.50,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const twinBootGeo = tracker.geo(new THREE.PlaneGeometry(1.40, 0.56));
  twinBootGeo.rotateX(-Math.PI * 0.5);
  const twinBootMesh = new THREE.Mesh(twinBootGeo, twinBootMat);
  twinBootMesh.position.set(0, 0.026, -0.095);
  twinBootMesh.renderOrder = 6;
  playerBootShadowGroup.add(twinBootMesh);
  floorGroup.add(playerBootShadowGroup);

  // 3d. 全场全物件精确接触阴影（H.createContactShadowDecal）：彻底消除一切悬浮感！
  // 1) 6 根后壁雪瓷立柱底脚阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -5.06, 1.48, 1.24, 0.44, { shape: 'rect', y: 0.009 });
  }
  // 2) 后墙护墙脚连续柔和 AO 影带
  for (let sx = -18; sx <= 18; sx += 6) {
    addContactShadow(sx, -5.08, 6.4, 0.58, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 3) 移离门窗后的书柜与四座拱门门脚阴影（同步 1.85m 图书馆宽门、x=-7.48 窗下矮柜与拉开 0.40m 的西墙双门）
  addContactShadow(-13.35, -4.96, 1.62, 0.84, 0.44, { shape: 'rect', y: 0.010 });
  addContactShadow(-7.48, -4.96, 1.50, 0.78, 0.44, { shape: 'rect', y: 0.010 });
  addContactShadow(-9.65, -5.05, 2.58, 0.88, 0.38, { shape: 'rect', y: 0.009 });
  addContactShadow(-20.65, 1.05, 1.05, 2.70, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(-20.65, -1.75, 1.05, 2.45, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(20.65, 0.40, 1.15, 2.95, 0.36, { shape: 'rect', y: 0.009 });

  // 4) 美食地标：黑板画架（-5.65,-3.15）、布丁圣地吧台（精炼 4.36m）、巴依异国咖喱石砌炉灶（5.88）、大壁炉与锻铁柴篮
  addContactShadow(-5.65, -3.15, 1.72, 0.96, 0.42, { shape: 'rect', y: 0.010, rotY: 0.20 });
  addContactShadow(-1.60, -3.20, 4.62, 1.88, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(5.88, -3.35, 3.28, 1.76, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(13.80, -3.52, 3.85, 1.56, 0.46, { shape: 'rect', y: 0.011 });
  addContactShadow(15.72, -3.32, 1.02, 0.88, 0.42, { shape: 'oval', y: 0.011 });

  // 5) 诺艾儿 NPC 贴地接触阴影
  addContactShadow(11.4, -0.6, 1.12, 0.58, 0.44, { shape: 'oval', y: 0.015 });

  // 6) 基底全部 4 张橡木长餐桌 + 全部 8 条配套橡木长凳逐一精确接触阴影（外侧前桌移至 ±9.6 避开前景柱）
  const baseTables = [
    { x: -14.2, z: -3.25, len: 4.4, depth: 1.22 },
    { x: 9.8, z: -0.95, len: 2.65, depth: 1.05 },
    { x: -9.6, z: 4.35, len: 4.8, depth: 1.24 },
    { x: 9.6, z: 4.35, len: 4.8, depth: 1.24 },
  ];
  for (let i = 0; i < baseTables.length; i++) {
    const t = baseTables[i];
    // 长桌主体脚下厚重落地阴影
    addContactShadow(t.x, t.z, t.len + 0.55, t.depth + 0.46, 0.44, { shape: 'rect', y: 0.010 });
    // 前后两条配套长凳各自独立咬地阴影
    const benchOff = t.depth * 0.68;
    addContactShadow(t.x, t.z - benchOff, t.len + 0.16, 0.66, 0.36, { shape: 'rect', y: 0.009 });
    addContactShadow(t.x, t.z + benchOff, t.len + 0.16, 0.66, 0.36, { shape: 'rect', y: 0.009 });
  }

  // 7) 前景拱架 4 组橡木墩基座接触阴影
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.56, 1.16, 0.42, { shape: 'rect', y: 0.010 });
  }

  // =========================================================================
  // 四、每帧动态联动 update(dt, elapsed, env) 与资源释放 dispose()（零 GC）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const sunF = typeof e.sunFactor === 'number' ? e.sunFactor : 0.4;
    const duskF = typeof e.duskFactor === 'number' ? e.duskFactor : 0.6;

    // 0. 幂等确保 props 层挂载后的同位旧版 Canvas2D 壁柱蓝旗保持隐藏（首帧命中后零开销）
    if (!legacyPilasterBannersScanned) {
      suppressLegacyPilasterBanners();
    }

    // 1. 前景与后壁壁柱 GPT 纹章院旗随长厅暖气流舒缓摇曳
    const baseDraft = 0.18 + rawWind * 0.42;
    const bn = swayingBanners.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < bn; i += stride) {
      const item = swayingBanners[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    for (let i = 0; i < stainedCaustics.length; i++) {
      const sc = stainedCaustics[i];
      sc.update(elapsed, e);
      // 黄昏期间压低 uWarmShift，守护 cathedral_violet 蓝青紫宝石彩玻色相不被暖橙洗灰
      if (sc.material && sc.material.uniforms && sc.material.uniforms.uWarmShift) {
        sc.material.uniforms.uWarmShift.value = Math.min(0.08, sc.material.uniforms.uWarmShift.value * 0.10);
      }
    }
    frameTick++;

    // 2. 主角双靴双层柔和接触阴影实时贴地追踪 + 东门微光水镜轻涟漪
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    if (hasPlayer) {
      playerBootShadowGroup.position.x = e.playerX;
      playerBootShadowGroup.position.z = e.playerZ;
    }
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(e.playerX - lastPlayerX, e.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(elapsed, e);
      if (playerMoved && elapsed - wp.lastStepTime > 0.36) {
        const dx = e.playerX - wp.x;
        const dz = e.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        if ((lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz) < 0.90) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = elapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = e.playerX;
      lastPlayerZ = e.playerZ;
    }

    // 3. 接触阴影浓度随昼夜室内暖度微调（主角双靴阴影维持 ~0.68 深靛蓝稳固贴地）
    const shadowScale = 0.82 + 0.14 * sunF + 0.08 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(Math.min(0.56, cs.baseOp * shadowScale));
    }
    playerOuterShadow.setOpacity(Math.min(0.48, 0.42 * (0.94 + 0.06 * sunF + 0.04 * duskF)));
    twinBootMat.opacity = Math.min(0.74, (twinBootTex ? 0.68 : 0.50) * (0.94 + 0.06 * sunF + 0.04 * duskF));
  }

  function dispose() {
    for (let i = hiddenLegacyBanners.length - 1; i >= 0; i--) {
      const item = hiddenLegacyBanners[i];
      if (item && item.obj) item.obj.visible = item.prevVisible;
    }
    hiddenLegacyBanners.length = 0;
    legacyPilasterBannersScanned = false;
    swayingBanners.length = 0;
    stainedCaustics.length = 0;
    wetPuddles.length = 0;
    contactShadows.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
