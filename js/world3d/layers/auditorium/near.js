/**
 * js/world3d/layers/auditorium/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，全资源由 H.createTracker() 回收）：
 *   1. R2 前景电影级框景（z = 5.12 > walkBounds.maxZ = 3.0，中轴 12.2m 视野 100% 通透）：
 *      - 三跨连续皇家哥特雕花石拱廊（H.createExtrudedGothicArch）与双联雪瓷柱头，无缝衔接基底 z=5.2 檐口；
 *      - 垂坠香槟金穗边皇家蓝丝绒帷幕与上拱角束腰垂幔（H.createDrapedFabricBanner），四机位零挡镜。
 *   2. R3 中景主殿柱廊与彩窗解积木化：
 *      - 左右侧墙增补 6 扇高耸哥特彩窗拱肋（H.createExtrudedGothicArch · tracery: true, stainedGlass: true, glassTheme: 'cobalt'）；
 *      - 后壁 6 扇高窗增补严格贴合窗洞内的精细雪瓷鎏金四叶圆窗棂与中横棂（零重框套娃）+ 2 处翼端钴蓝盲彩窗 + 中央圣龛巨型凯旋哥特拱；
 *      - 全场 8 根主石柱、6 根包厢托柱、二层阳台腰带与中央半圆三阶讲台增补 PBR 浮雕柱础、齿饰檐口与金线浮雕收边。
 *   3. R4 洁净雪瓷大理石地坪收边与全量接触阴影：
 *      - 彻底清除全部水洼贴片，保留纤尘不染的雪瓷大理石地坪与皇家华毯外沿极薄金丝压边；
 *      - 为基底与新增石柱、讲台、讲坛、圣火烛台、花瓶、拉杆座、荣誉讲架、观礼席阶梯与前景拱柱全量铺设 H.createContactShadowDecal。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -20,
    maxX: 20,
    minZ: -2.8,
    maxZ: 3.0,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 2.1），精准对齐基底 z=5.20 檐口横梁
  const frontArchZ = Math.max((walkBounds.maxZ || 3.0) + 2.12, 5.12);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironNormal = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const hasCavityAO = typeof H.applyVerticalCavityAO === 'function';
  function bakeCavityAO(geo, opts) {
    if (hasCavityAO && geo) H.applyVerticalCavityAO(geo, opts);
    return geo;
  }

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function resolveStainedLancetTex(theme) {
    if (!worldTex) return null;
    if (theme === 'cathedral_violet' && typeof worldTex.artTexture === 'function') {
      const art = worldTex.artTexture('stained_lancet_cathedral_violet');
      if (art) return art;
    }
    return typeof worldTex.stainedGlass === 'function' ? worldTex.stainedGlass(theme) : null;
  }

  function refineArch(arch, { kind = 'plaster', glassTheme = null } = {}) {
    if (!arch) return arch;
    if (arch.stoneMat) {
      const sm = arch.stoneMat;
      const isMarble = kind === 'marble';
      const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
      const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
      const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
      if (nMap) {
        sm.normalMap = nMap;
        sm.normalScale = new THREE.Vector2(isMarble ? 0.26 : 0.32, isMarble ? 0.26 : 0.32);
        sm.bumpMap = null;
        sm.bumpScale = 0;
      } else {
        sm.normalMap = null;
        sm.bumpMap = bMap || null;
        sm.bumpScale = 0.016;
      }
      sm.roughnessMap = rMap || null;
      sm.roughness = isMarble ? 0.68 : 0.74;
      sm.needsUpdate = true;
    }
    if (glassTheme && arch.glassMat) {
      const gTex = resolveStainedLancetTex(glassTheme);
      if (gTex) {
        const gm = arch.glassMat;
        const ud = gTex.userData || {};
        gm.map = gTex;
        gm.emissiveMap = ud.emissiveMap || gTex;
        if (ud.normalMap) {
          gm.normalMap = ud.normalMap;
          gm.normalScale = new THREE.Vector2(0.58, 0.58);
        }
        if (ud.roughnessMap) gm.roughnessMap = ud.roughnessMap;
        if (gm.color) gm.color.setHex(0xbacbf0);
        gm.emissive = new THREE.Color(0xc2ccf2);
        gm.emissiveIntensity = 0.82;
        gm.roughness = 0.22;
        gm.needsUpdate = true;
      }
    }
    return arch;
  }

  // =========================================================================
  // 共享雪瓷整石 / 皇家深蓝 / 锻金香槟 PBR 微颗粒材质库（含垂直槽影 AO 变体）
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0e7f3,
      ...makeStoneSurface('plaster', 1, 3, 0.34, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfef,
      ...makeStoneSurface('plaster', 1, 1, 0.34, 0.018),
      roughness: 0.70,
      metalness: 0.06,
    })),
    porcelainTrimAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4dfef,
      ...makeStoneSurface('plaster', 1, 1, 0.36, 0.018),
      roughness: 0.68,
      metalness: 0.06,
      vertexColors: hasCavityAO,
    })),
    marblePolished: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      ...makeStoneSurface('marble', 1, 1, 0.30, 0.016),
      roughness: 0.66,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2f0,
      ...makeStoneSurface('marble', 1, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.06,
    })),
    marblePlinthAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2f0,
      ...makeStoneSurface('marble', 1, 1, 0.34, 0.018),
      roughness: 0.70,
      metalness: 0.06,
      vertexColors: hasCavityAO,
    })),
    leadCame: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2538,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 1.05,
    })),
    royalFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1641a6,
      ...makeStoneSurface('plaster', 8, 1, 0.22, 0.014),
      roughness: 0.56,
      metalness: 0.22,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c068,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.38,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa47c3e,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.80,
      envMapIntensity: 1.30,
    })),
  };

  const restorers = [];
  const gothicArches = [];
  const sideShafts = [];
  const swayingFabrics = [];
  const hemSkirts = [];
  const contactShadows = [];
  const sideCaustics = [];
  const aisleCaustics = [];

  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.36, { shape = 'oval', y = 0.010, rotY = 0, color = 0x1b3052 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    decal.renderOrder = 4;
    if (decal.material) {
      decal.material.depthWrite = false;
      decal.material.depthTest = true;
    }
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // =========================================================================
  // 一、R2 前景电影级框景外扩（z = 5.12，中央净宽扩大至 14.6m，释放 >15% 视野宽度！）
  //     三跨皇家哥特雕花石拱 + 雪瓷大理石双巨柱 + 柔褶深蓝天鹅绒金穗垂幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'auditorium_foreground_proscenium';
  group.add(fgGroup);

  // 三跨精准落回主簇柱 x = ±7.95 与外柱 x = ±22.40，pillarBases: false 彻底清除错位悬飘柱头汤碗！
  const fgArchSpecs = [
    { x: -15.175, width: 13.83 },
    { x:  0.0,    width: 15.28 },
    { x:  15.175, width: 13.83 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 10.62,
      frameWidth: 0.62,
      depth: 0.64,
      springRatio: 0.65,
      color: 0xf0f6ff,
      accentColor: 0xe6c36b,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    }), { kind: 'marble' });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石柱接缝处精雕雪瓷基盘与拱肩鎏金菱星徽饰（x = ±7.95 已由 auditorium.js 部署雪瓷簇柱，外柱 x = ±22.4 补全壁柱）
  const coupledPierXs = [-22.4, -7.95, 7.95, 22.4];
  const pierBaseGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.66, 0.24, 1.06)), {
    shadowColor: 0x526992,
    bottomBand: 0.36,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const pierShaftGeo = tracker.geo(new THREE.BoxGeometry(0.24, 6.45, 0.82));
  const pierCapGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(1.62, 0.26, 0.96)), {
    shadowColor: 0x526992,
    bottomBand: 0.38,
    bottomStrength: 0.26,
    downwardStrength: 0.24,
  });
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.68, 0.08, 1.02));
  const pierCrownGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const isMainFramePier = Math.abs(Math.abs(px) - 7.95) < 0.2;
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinthAo);
    pBase.position.set(px, 0.12, frontArchZ);
    const pGem = new THREE.Mesh(pierCrownGemGeo, mats.champagneGold);
    pGem.scale.set(0.85, 1.45, 0.48);
    pGem.position.set(px, 8.95, frontArchZ + 0.42);
    fgGroup.add(pBase, pGem);

    if (!isMainFramePier) {
      const pShaft = new THREE.Mesh(pierShaftGeo, mats.marblePolished);
      pShaft.position.set(px, 3.46, frontArchZ);
      const pCap = new THREE.Mesh(pierCapGeo, mats.porcelainTrimAo);
      pCap.position.set(px, 6.72, frontArchZ);
      const pGold = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
      pGold.position.set(px, 6.90, frontArchZ);
      fgGroup.add(pShaft, pCap, pGold);
    }
  }

  // 前景拱顶连续皇家蓝金浮雕檐带（与基底 z=5.20 y=10.74..10.95 檐口严密扣合）
  const fgBlueBelt = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.6, 0.34, 0.78)),
    mats.royalFrieze
  );
  fgBlueBelt.position.set(0, 10.52, frontArchZ);
  const fgGoldLip = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(45.8, 0.08, 0.86)),
    mats.champagneGold
  );
  fgGoldLip.position.set(0, 10.33, frontArchZ);
  fgGroup.add(fgBlueBelt, fgGoldLip);

  // 前景深蓝天鹅绒柔褶垂幔（延展至布底 y=0.030m 轻拂大理石地坪 + 连续编织金丝流苏裙边 + 优雅垂弧丝绸束带 + 贴地阴影，
  // 顶部金色横杆外端深嵌白石巨柱 + 柱壁雕花承重托架 + 内侧垂直金色悬吊链直拉至上层拱梁，彻底消除任何浮空无支撑观感！）
  const fgCurtainZ = 4.70;
  const fgCurtainH = 6.80;
  const fgCurtainY = 3.43; // 顶缘 3.43 + 3.40 = 6.83 齐平承幔金梁；布底 0.030m 轻拂地面，零 20cm 悬空缝！
  const fgCurtainTopY = fgCurtainY + fgCurtainH * 0.5;
  const fgCurtainWaistY = fgCurtainTopY - fgCurtainH * 0.62; // 严格对准 H.createDrapedFabricBanner 束腰凹点 y ≈ 2.614m
  const fgCurtainSpecs = [
    { x: -21.12, w: 0.86, side: -1, pierX: -22.40, phase: 0.3 },
    { x: -9.18,  w: 0.86, side:  1, pierX:  -7.95, phase: 1.1 },
    { x: -6.72,  w: 0.86, side: -1, pierX:  -7.95, phase: 1.9 }, // hero 左侧框景垂幔
    { x:  6.72,  w: 0.86, side:  1, pierX:   7.95, phase: 2.7 }, // hero 右侧框景垂幔
    { x:  9.18,  w: 0.86, side: -1, pierX:   7.95, phase: 3.5 },
    { x:  21.12, w: 0.86, side:  1, pierX:  22.40, phase: 4.3 },
  ];

  // 程序化细腻连续编织香槟金丝流苏裙边贴图（替代僵硬圆柱火柴棍！）
  function createBraidedHemFringeTexture() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return null;
    g.clearRect(0, 0, 512, 128);
    // 顶部精编金蓝织锦镶边带
    const topBar = g.createLinearGradient(0, 0, 0, 42);
    topBar.addColorStop(0.0, '#c89e48');
    topBar.addColorStop(0.35, '#eed082');
    topBar.addColorStop(0.70, '#b58934');
    topBar.addColorStop(1.0, '#8d6420');
    g.fillStyle = topBar;
    g.fillRect(0, 0, 512, 42);
    // 编织斜纹珠线
    g.strokeStyle = 'rgba(255, 245, 206, 0.72)';
    g.lineWidth = 2.2;
    for (let x = -16; x < 528; x += 14) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x + 12, 34);
      g.stroke();
    }
    g.fillStyle = '#143278';
    g.fillRect(0, 14, 512, 8);
    g.fillStyle = '#f3d991';
    g.fillRect(0, 36, 512, 7);
    // 下部高密柔细丝绸流苏梳须（连续柔和垂坠，杜绝离散橙棒！）
    for (let x = 0; x < 512; x += 4) {
      const alt = (x >> 2) % 3;
      const len = 64 + ((x * 13) % 14);
      const sg = g.createLinearGradient(0, 42, 0, 42 + len);
      sg.addColorStop(0.0, alt === 0 ? '#ebd088' : (alt === 1 ? '#d4ae58' : '#c0953e'));
      sg.addColorStop(0.75, alt === 0 ? '#d8b460' : '#b78b36');
      sg.addColorStop(1.0, 'rgba(180, 138, 56, 0.0)');
      g.fillStyle = sg;
      g.fillRect(x, 42, 3.2, len);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const braidedHemTex = createBraidedHemFringeTexture();
  const braidedHemMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(braidedHemTex ? { map: braidedHemTex } : {}),
    color: 0xf4dca0,
    roughness: 0.56,
    metalness: 0.42,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
  }));
  const silkCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb962,
    roughness: 0.54,
    metalness: 0.44,
  }));
  const silkTasselHeadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.012),
    new THREE.Vector2(0.032, 0.038),
    new THREE.Vector2(0.018, 0.068),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.002, 0.095),
  ], 12));
  const silkTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.16),
    new THREE.Vector2(0.038, -0.155),
    new THREE.Vector2(0.030, -0.06),
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.002, 0.0),
  ], 14));
  const rosettePlateGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, 0.036, 16));
  rosettePlateGeo.rotateZ(Math.PI * 0.5);
  const rosetteRingGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.012, 8, 18));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.56, 0.36));
  const bracketCapGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.09, 0.42));
  const bracketReturnLen = Math.max(0.24, Math.abs(frontArchZ - fgCurtainZ) + 0.14);
  const bracketReturnGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.10, bracketReturnLen));
  const pelmetFinialGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  const pierCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.044, 10, 32));
  pierCollarRingGeo.rotateX(Math.PI * 0.5);
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.011, 6, 12));
  chainLinkGeo.scale(0.68, 1.25, 1.0);
  const chainCollarGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.016, 8, 16));
  chainCollarGeo.rotateY(Math.PI * 0.5);
  const ceilingAnchorLen = Math.max(0.32, Math.abs(frontArchZ - fgCurtainZ) + 0.24);
  const ceilingAnchorGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.13, ceilingAnchorLen));
  const ceilingEyeGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.014, 8, 16));
  const chainTopY = 10.29; // 严密咬合上层前景蓝金檐带 fgGoldLip (y=10.33) 下沿
  const chainBotY = fgCurtainTopY + 0.07;
  const chainSpan = Math.max(0.5, chainTopY - chainBotY);
  const chainCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, chainSpan, 8));
  const collaredPiers = new Set();

  // 构造随垂幔 7 褶波浪严密贴合底摆的连续编织流苏裙边几何体
  function buildPleatedHemSkirtGeo(w, pleats = 7, foldDepth = 0.15) {
    const geo = new THREE.PlaneGeometry(w * 0.99, 0.092, 24, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const u = px / (w * 0.99) + 0.5;
      const pz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.6) * (foldDepth * 0.24);
      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const fgHemSkirtGeo = buildPleatedHemSkirtGeo(0.86, 7, 0.15);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: '#13378c',
      accentColor: '#e6c36b',
      emblem: 'none',
      pleats: 7,
      foldDepth: 0.15,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    drape.position.set(cc.x, fgCurtainY, fgCurtainZ);
    fgGroup.add(drape);
    registerFabric(drape, cc.phase, 0.45);

    // 连续细腻编织香槟金流苏下摆裙边（紧贴布底 y=0.030m 轻垂至 y≈0.004m，零橙色火柴棍！）
    const hemSkirt = new THREE.Mesh(fgHemSkirtGeo, braidedHemMat);
    hemSkirt.position.set(cc.x, 0.044, fgCurtainZ + 0.004);
    fgGroup.add(hemSkirt);
    hemSkirts.push({ mesh: hemSkirt, baseZ: fgCurtainZ + 0.004, phase: cc.phase });

    // 垂幔底摆柔暗冷灰蓝接地接触阴影（彻底锚定垂坠质感）
    addContactShadow(cc.x, fgCurtainZ, cc.w * 1.24, 0.58, 0.44, { shape: 'oval', y: 0.011, color: 0x0e1936 });

    // 横杆外端深嵌白石巨柱内部 + 柱壁金色雕花承重托架 + 横杆内侧垂直拉至上层拱梁的金色悬吊链条（零浮空！）
    const dirFromPier = Math.sign(cc.x - cc.pierX) || 1;
    const rodY = fgCurtainTopY + 0.02;
    const anchorX = cc.pierX; // 外端一路延伸并实心嵌入前景白石巨柱中心，杜绝透视空气缝！
    const pierFaceX = cc.pierX + dirFromPier * 0.52;
    const tipX = cc.x + dirFromPier * (cc.w * 0.5 + 0.05);
    const armLen = Math.abs(tipX - anchorX);
    const armMidX = (anchorX + tipX) * 0.5;
    const wallPlateZ = frontArchZ - 0.14;

    // 1) 前景主白石巨柱环柱金色承重托箍（每根主巨柱去重安装一环）
    if (Math.abs(Math.abs(cc.pierX) - 7.95) < 0.2 && !collaredPiers.has(cc.pierX)) {
      collaredPiers.add(cc.pierX);
      const collarRing = new THREE.Mesh(pierCollarRingGeo, mats.champagneGold);
      collarRing.position.set(cc.pierX, rodY, frontArchZ);
      const collarRingLow = new THREE.Mesh(pierCollarRingGeo, mats.antiqueBronze);
      collarRingLow.position.set(cc.pierX, rodY - 0.44, frontArchZ);
      fgGroup.add(collarRing, collarRingLow);
    }

    // 2) 巨柱侧壁实体雕花金色承重墙座 + 实心回壁悬臂梁 + 贯穿圆柱主横杆与顶部方形承幔梁
    const wallPlate = new THREE.Mesh(bracketPlateGeo, mats.champagneGold);
    wallPlate.position.set(pierFaceX, rodY - 0.22, wallPlateZ);
    const wallCapTop = new THREE.Mesh(bracketCapGeo, mats.antiqueBronze);
    wallCapTop.position.set(pierFaceX, rodY + 0.06, wallPlateZ);
    const wallCapBot = new THREE.Mesh(bracketCapGeo, mats.antiqueBronze);
    wallCapBot.position.set(pierFaceX, rodY - 0.48, wallPlateZ);

    const bracketReturnCore = new THREE.Mesh(bracketReturnGeo, mats.champagneGold);
    bracketReturnCore.position.set(anchorX, rodY, (frontArchZ + fgCurtainZ) * 0.5);
    const bracketReturnSide = new THREE.Mesh(bracketReturnGeo, mats.champagneGold);
    bracketReturnSide.position.set(pierFaceX, rodY, (frontArchZ + fgCurtainZ) * 0.5);

    const pelmetBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(armLen, 0.078, 0.105)),
      mats.champagneGold
    );
    pelmetBar.position.set(armMidX, rodY, fgCurtainZ);
    const curtainRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, armLen + 0.06, 14)),
      mats.champagneGold
    );
    curtainRod.rotation.z = Math.PI * 0.5;
    curtainRod.position.set(armMidX, rodY - 0.045, fgCurtainZ + 0.015);
    const innerKnob = new THREE.Mesh(pelmetFinialGeo, mats.champagneGold);
    innerKnob.position.set(tipX + dirFromPier * 0.03, rodY - 0.01, fgCurtainZ);

    // 3) 巨柱可见石面斜撑至横杆中段的粗壮雕花卷草金色斜托臂
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierFaceX, rodY - 0.45, wallPlateZ),
      new THREE.Vector3(pierFaceX + dirFromPier * 0.28, rodY - 0.28, (wallPlateZ + fgCurtainZ) * 0.5),
      new THREE.Vector3(cc.x - dirFromPier * 0.16, rodY - 0.12, fgCurtainZ),
      new THREE.Vector3(cc.x + dirFromPier * 0.08, rodY - 0.03, fgCurtainZ),
    ]);
    const scrollStrut = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(strutCurve, 16, 0.028, 8, false)),
      mats.champagneGold
    );
    const strutScrollRing = new THREE.Mesh(rosetteRingGeo, mats.antiqueBronze);
    strutScrollRing.position.set(pierFaceX + dirFromPier * 0.24, rodY - 0.18, (wallPlateZ + fgCurtainZ) * 0.5);
    fgGroup.add(
      wallPlate, wallCapTop, wallCapBot,
      bracketReturnCore, bracketReturnSide,
      pelmetBar, curtainRod, innerKnob, scrollStrut, strutScrollRing
    );

    // 4) 横杆内侧上方垂直拉至上层拱梁的金色悬吊链条 + 顶部拱梁锚固吊耳托座
    const chainX = cc.x + dirFromPier * (cc.w * 0.34);
    const chainCollar = new THREE.Mesh(chainCollarGeo, mats.champagneGold);
    chainCollar.position.set(chainX, rodY, fgCurtainZ);
    const chainCore = new THREE.Mesh(chainCoreGeo, mats.champagneGold);
    chainCore.position.set(chainX, (chainBotY + chainTopY) * 0.5, fgCurtainZ);
    const ceilingAnchor = new THREE.Mesh(ceilingAnchorGeo, mats.champagneGold);
    ceilingAnchor.position.set(chainX, chainTopY, (frontArchZ + fgCurtainZ) * 0.5);
    const ceilingEye = new THREE.Mesh(ceilingEyeGeo, mats.antiqueBronze);
    ceilingEye.position.set(chainX, chainTopY - 0.06, fgCurtainZ);
    fgGroup.add(chainCollar, chainCore, ceilingAnchor, ceilingEye);

    const linkStep = 0.082;
    const linkCount = Math.floor(chainSpan / linkStep);
    for (let li = 0; li < linkCount; li++) {
      const link = new THREE.Mesh(chainLinkGeo, li % 2 === 0 ? mats.champagneGold : mats.antiqueBronze);
      link.position.set(chainX, chainBotY + (li + 0.5) * linkStep, fgCurtainZ);
      if (li % 2 === 1) link.rotation.y = Math.PI * 0.5;
      fgGroup.add(link);
    }

    // 柱身鎏金玫瑰挂钩 + 优雅悬垂弧形双股编织金丝绸束带（自然抱紧束腰褶皱，告别笔直横穿铜烤串杆！）
    const colHookX = cc.pierX + dirFromPier * 0.55;
    const colHookY = fgCurtainWaistY + 0.24;
    const colHookZ = frontArchZ - 0.14;
    const rosettePlate = new THREE.Mesh(rosettePlateGeo, mats.champagneGold);
    rosettePlate.position.set(colHookX, colHookY, colHookZ);
    const rosetteLoop = new THREE.Mesh(rosetteRingGeo, mats.champagneGold);
    rosetteLoop.position.set(colHookX + dirFromPier * 0.03, colHookY - 0.02, colHookZ - 0.03);
    fgGroup.add(rosettePlate, rosetteLoop);

    const waistOutX = cc.x - dirFromPier * 0.27;
    const waistInX = cc.x + dirFromPier * 0.28;
    const frontTieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(colHookX + dirFromPier * 0.03, colHookY - 0.03, colHookZ - 0.03),
      new THREE.Vector3((colHookX + waistOutX) * 0.5, fgCurtainWaistY + 0.06, (colHookZ + fgCurtainZ) * 0.5 + 0.05),
      new THREE.Vector3(waistOutX, fgCurtainWaistY - 0.01, fgCurtainZ + 0.14),
      new THREE.Vector3(cc.x, fgCurtainWaistY - 0.04, fgCurtainZ + 0.19),
      new THREE.Vector3(waistInX, fgCurtainWaistY - 0.01, fgCurtainZ + 0.11),
      new THREE.Vector3(waistInX - dirFromPier * 0.04, fgCurtainWaistY + 0.02, fgCurtainZ - 0.08),
    ]);
    const backTieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(colHookX + dirFromPier * 0.02, colHookY - 0.04, colHookZ - 0.05),
      new THREE.Vector3((colHookX + waistOutX) * 0.5, fgCurtainWaistY + 0.04, fgCurtainZ - 0.08),
      new THREE.Vector3(cc.x, fgCurtainWaistY - 0.01, fgCurtainZ - 0.15),
      new THREE.Vector3(waistInX - dirFromPier * 0.04, fgCurtainWaistY + 0.02, fgCurtainZ - 0.08),
    ]);
    const frontCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(frontTieCurve, 20, 0.021, 8, false)),
      silkCordMat
    );
    const backCord = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(backTieCurve, 14, 0.017, 6, false)),
      silkCordMat
    );
    fgGroup.add(frontCord, backCord);

    // 束带内侧双股自然弧垂丝绸穗坠（柔顺贴褶轻垂）
    const knotX = waistInX - dirFromPier * 0.02;
    const knotY = fgCurtainWaistY - 0.02;
    const knotZ = fgCurtainZ + 0.12;
    [
      { dx: -0.025, dz: 0.02, len: 0.24 },
      { dx:  0.032, dz: -0.01, len: 0.30 },
    ].forEach((ts) => {
      const tx = knotX + dirFromPier * ts.dx;
      const tz = knotZ + ts.dz;
      const dropCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(knotX, knotY, knotZ),
        new THREE.Vector3(tx, knotY - ts.len * 0.45, tz + 0.025),
        new THREE.Vector3(tx + dirFromPier * 0.012, knotY - ts.len, tz + 0.015),
      ]);
      const tCord = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(dropCurve, 10, 0.011, 6, false)),
        silkCordMat
      );
      const tHead = new THREE.Mesh(silkTasselHeadGeo, mats.champagneGold);
      tHead.position.set(tx + dirFromPier * 0.012, knotY - ts.len - 0.07, tz + 0.015);
      const tSkirt = new THREE.Mesh(silkTasselSkirtGeo, silkCordMat);
      tSkirt.position.set(tx + dirFromPier * 0.012, knotY - ts.len - 0.07, tz + 0.015);
      fgGroup.add(tCord, tHead, tSkirt);
    });
  }

  // =========================================================================
  // 二、R3 中景主殿柱廊、蓝宝石哥特彩窗拱肋与二层包厢零穿模精雕
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'auditorium_midground_architecture';
  group.add(midGroup);

  // 辅助：为彩绘玻璃尖拱窗嵌装暗钢靛 #1E2538 铅条窗格（竖棂 + 铁横挡 + 菱格斜铅条，勾勒教堂宝石玻璃质感）
  function addLancetLeadCames(archGroup, innerW, totalH, springRatio = 0.56, zOff = 0.015) {
    const springY = totalH * springRatio;
    const apexY = Math.max(springY + 0.35, totalH - 0.28);
    const hw = innerW * 0.48;
    // 中央与双侧 1/4 竖向暗钢靛铅条
    [-hw * 0.50, 0, hw * 0.50].forEach((lx, idx) => {
      const hBar = idx === 0 || idx === 2 ? springY + (apexY - springY) * 0.45 : apexY - 0.08;
      const bar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(idx === 1 ? 0.032 : 0.020, hBar, 0.016)),
        mats.leadCame
      );
      bar.position.set(lx, hBar * 0.5 + 0.04, zOff);
      archGroup.add(bar);
    });
    // 4 道横向铁拉筋横挡（Saddle Bars）
    const saddleYs = [springY * 0.24, springY * 0.52, springY * 0.78, springY + (apexY - springY) * 0.28];
    saddleYs.forEach((sy, sIdx) => {
      const spanScale = sIdx === 3 ? 0.74 : 0.96;
      const sBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(innerW * spanScale, 0.022, 0.018)),
        mats.leadCame
      );
      sBar.position.set(0, sy, zOff + 0.002);
      archGroup.add(sBar);
    });
    // 菱格交叉斜铅条（严格收于竖向主窗膛内）
    const diagRows = [springY * 0.36, springY * 0.66];
    const diagLen = Math.min(innerW * 0.76, springY * 0.44);
    const diagGeo = tracker.geo(new THREE.BoxGeometry(diagLen, 0.014, 0.012));
    diagRows.forEach((dy) => {
      [-0.74, 0.74].forEach((rot) => {
        const dBar = new THREE.Mesh(diagGeo, mats.leadCame);
        dBar.position.set(0, dy, zOff - 0.001);
        dBar.rotation.z = rot;
        archGroup.add(dBar);
      });
    });
  }

  // 2.1 左右侧墙 6 扇高耸蓝紫罗兰大教堂哥特彩窗拱肋 + 暗钢靛 #1E2538 铅条 + 超柔斜射雾薰衣草/冰蓝光柱
  const sideWindowSpecs = [
    { x: -21.62, z: -7.15, ry:  Math.PI * 0.5, y: 4.72, w: 2.20, h: 5.18, shaftCol: 0xb7a4f6 },
    { x: -21.62, z: -4.25, ry:  Math.PI * 0.5, y: 4.72, w: 2.15, h: 5.18, shaftCol: 0x8bc6fa },
    { x: -21.62, z:  3.85, ry:  Math.PI * 0.5, y: 4.72, w: 2.05, h: 5.18, shaftCol: 0xc2aaf8 },
    { x:  21.62, z: -7.15, ry: -Math.PI * 0.5, y: 4.72, w: 2.20, h: 5.18, shaftCol: 0xb7a4f6 },
    { x:  21.62, z: -4.25, ry: -Math.PI * 0.5, y: 4.72, w: 2.15, h: 5.18, shaftCol: 0x8bc6fa },
    { x:  21.62, z:  3.85, ry: -Math.PI * 0.5, y: 4.72, w: 2.05, h: 5.18, shaftCol: 0xc2aaf8 },
  ];
  for (let i = 0; i < sideWindowSpecs.length; i++) {
    const sw = sideWindowSpecs[i];
    const sArch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: sw.w,
      height: sw.h,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.56,
      color: 0xe0e8f4,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cathedral_violet',
      pillarBases: true,
      withShadow: false,
    }), { kind: 'marble', glassTheme: 'cathedral_violet' });
    addLancetLeadCames(sArch, sw.w, sw.h, 0.56, 0.016);
    sArch.position.set(sw.x, sw.y, sw.z);
    sArch.rotation.y = sw.ry;
    midGroup.add(sArch);
    gothicArches.push(sArch);

    // 侧墙高窗 36° 斜泻向侧廊与观礼席的雾薰衣草/冰青/淡金超柔光柱（空气存在感微提 +18%，opacity 0.118-0.178，羽化边缘零硬锥边界）
    if (typeof H.createVolumetricShaft === 'function') {
      const inwardSign = sw.x < 0 ? 1 : -1;
      const sideShaft = H.createVolumetricShaft(tracker, {
        topR: sw.w * 0.54,
        botR: sw.w * 0.96,
        height: 9.4,
        color: sw.shaftCol,
        opacity: 0.142,
        readabilityBoost: 0.62,
        streakIntensity: 0.70,
        tintWeight: 0.66,
      });
      const smat = sideShaft && sideShaft.mesh && sideShaft.mesh.material;
      if (smat && typeof smat.fragmentShader === 'string') {
        let sfs = smat.fragmentShader;
        if (sfs.includes('float botRaw = smoothstep(0.0, 0.38, vUv.y);')) {
          sfs = sfs
            .replace('float botRaw = smoothstep(0.0, 0.38, vUv.y);', 'float botRaw = smoothstep(0.0, 0.56, vUv.y);')
            .replace('float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);', 'float botFade = pow(botRaw, 1.65);');
        }
        const origEdgeGauss = 'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.0) * smoothstep(0.0, 0.20, ndotv);';
        if (sfs.includes(origEdgeGauss)) {
          sfs = sfs.replace(
            origEdgeGauss,
            'float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.2) * smoothstep(0.0, 0.32, ndotv);'
          );
        } else if (sfs.includes('smoothstep(0.0, 0.20, ndotv)')) {
          sfs = sfs.replace('smoothstep(0.0, 0.20, ndotv)', 'smoothstep(0.0, 0.32, ndotv)');
        }
        const origBeamCol = 'vec3 beamCol = mix(uColor, coreWhite, rayHighlight);';
        if (sfs.includes(origBeamCol)) {
          sfs = sfs.replace(
            origBeamCol,
            'vec3 gradCyanViolet = mix(vec3(0.62, 0.88, 1.0), vec3(0.77, 0.67, 0.99), smoothstep(0.16, 0.84, vUv.y));\n' +
            '          vec3 gradGold = vec3(1.0, 0.91, 0.72);\n' +
            '          vec3 softGrad = mix(gradCyanViolet, gradGold, clamp(smoothstep(0.54, 0.94, vUv.y) * 0.56 + pow(s1, 2.0) * 0.22, 0.0, 0.68));\n' +
            '          vec3 beamCol = mix(mix(uColor, softGrad, 0.26), coreWhite, rayHighlight);'
          );
        }
        if (sfs !== smat.fragmentShader) {
          smat.fragmentShader = sfs;
          smat.needsUpdate = true;
        }
      }
      sideShaft.mesh.position.set(sw.x + inwardSign * 2.95, sw.y + 0.45, sw.z + 0.65);
      sideShaft.mesh.rotation.set(-0.14, 0, inwardSign * 0.62);
      midGroup.add(sideShaft.mesh);
      sideShafts.push({ handle: sideShaft, baseOpacity: 0.142 });
    }
  }

  // 2.2 后壁 6 扇高窗：彻底移除错位重复外层尖拱石框（消灭三层套娃劈窗！），仅在窗洞内精镶严格对齐的四叶圆窗花与细十字窗棂
  const rearWinTracerySpecs = [
    { x: -16.8, botY: 5.66, springY: 8.50, apexY: 9.80, w: 2.10 },
    { x: -11.6, botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x: -6.9,  botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  6.9,  botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  11.6, botY: 5.65, springY: 8.56, apexY: 9.93, w: 2.20 },
    { x:  16.8, botY: 5.66, springY: 8.50, apexY: 9.80, w: 2.10 },
  ];
  for (let i = 0; i < rearWinTracerySpecs.length; i++) {
    const rw = rearWinTracerySpecs[i];
    const traceryZ = -10.31;
    const midY = rw.botY + (rw.springY - rw.botY) * 0.50;
    const ocY = rw.springY + (rw.apexY - rw.springY) * 0.44;
    const ocR = rw.w * 0.155;

    // 窗洞内精细中横棂（雪瓷石芯 + 极细香槟金嵌线）
    const midTransom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w - 0.04, 0.036, 0.036)),
      mats.porcelainTrim
    );
    midTransom.position.set(rw.x, midY, traceryZ);
    const midGoldFillet = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w - 0.08, 0.014, 0.042)),
      mats.champagneGold
    );
    midGoldFillet.position.set(rw.x, midY, traceryZ + 0.004);
    midGroup.add(midTransom, midGoldFillet);

    // 尖拱上腔严格内嵌哥特圆花窗棂 + 香槟金四叶内瓣（100% 居于基底窗尖拱之内，零越界！）
    const ocStone = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ocR, 0.026, 8, 28)),
      mats.porcelainTrim
    );
    ocStone.position.set(rw.x, ocY, traceryZ);
    const ocGold = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ocR * 0.72, 0.013, 6, 24)),
      mats.champagneGold
    );
    ocGold.position.set(rw.x, ocY, traceryZ + 0.005);
    midGroup.add(ocStone, ocGold);

    const lobeR = ocR * 0.30;
    const lobeDist = ocR * 0.44;
    const lobeGeo = tracker.geo(new THREE.TorusGeometry(lobeR, 0.011, 6, 14));
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lobe = new THREE.Mesh(lobeGeo, mats.champagneGold);
      lobe.position.set(rw.x + Math.cos(ka) * lobeDist, ocY + Math.sin(ka) * lobeDist, traceryZ + 0.004);
      midGroup.add(lobe);
    }

    // 基底石窗台前缘贴合香槟金细压线（严密贴合 createGothicWindow 斜坡窗台，零多余方条！）
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rw.w + 0.56, 0.036, 0.045)),
      mats.champagneGold
    );
    sillGold.position.set(rw.x, rw.botY - 0.11, -9.97);
    midGroup.add(sillGold);
  }

  // 2.3 后壁左右翼端（管风琴下方净跨空墙段 x=±20.62，宽 1.48m 严格避让 ±19.2 主簇柱与 ±21.75 侧墙！）
  [-20.62, 20.62].forEach((ex) => {
    const endArch = refineArch(H.createExtrudedGothicArch(tracker, {
      width: 1.48,
      height: 4.30,
      frameWidth: 0.16,
      depth: 0.22,
      springRatio: 0.58,
      color: 0xe0e8f4,
      accentColor: 0xe6c36b,
      tracery: true,
      stainedGlass: true,
      glassTheme: 'cathedral_violet',
      pillarBases: true,
      withShadow: false,
    }), { kind: 'marble', glassTheme: 'cathedral_violet' });
    addLancetLeadCames(endArch, 1.48, 4.30, 0.58, 0.015);
    endArch.position.set(ex, 0.85, -10.22);
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.4 中央圣龛凯旋巨型哥特尖拱（完整框起阿斯拉主挂毯圣龛、上方蓝紫大教堂玫瑰彩窗及后殿星穹纵深）
  const apseTriumphalArch = refineArch(H.createExtrudedGothicArch(tracker, {
    width: 9.85,
    height: 13.45,
    frameWidth: 0.44,
    depth: 0.46,
    springRatio: 0.66,
    color: 0xf1f6ff,
    accentColor: 0xe6c36b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  }), { kind: 'marble' });
  apseTriumphalArch.position.set(0, 0.84, -9.68);
  midGroup.add(apseTriumphalArch);
  gothicArches.push(apseTriumphalArch);

  // 中央超巨型玫瑰彩窗对齐 stained_rose_cathedral_violet 完整 PBR 通道（暗铅法线 + 柔光自发光，绝不烧白！）
  if (built && built.group && worldTex) {
    const roseTex = (typeof worldTex.artTexture === 'function' ? worldTex.artTexture('stained_rose_cathedral_violet') : null)
      || (typeof worldTex.roseWindow === 'function' ? worldTex.roseWindow('cathedral_violet') : null);
    if (roseTex) {
      const rUd = roseTex.userData || {};
      built.group.updateMatrixWorld(true);
      const tmpR = new THREE.Vector3();
      let roseDisc = null;
      built.group.traverse((obj) => {
        if (roseDisc || !obj || !obj.isMesh || !obj.geometry) return;
        if (obj.name === 'auditorium_rose_disc') {
          roseDisc = obj;
          return;
        }
        if (obj.geometry.type !== 'CircleGeometry') return;
        obj.getWorldPosition(tmpR);
        if (Math.abs(tmpR.x) < 0.4 && Math.abs(tmpR.y - 10.35) < 0.6 && Math.abs(tmpR.z - (-10.18)) < 0.35) {
          roseDisc = obj;
        }
      });
      if (roseDisc && roseDisc.material) {
        const rm = roseDisc.material;
        const prev = {
          color: rm.color ? rm.color.clone() : null,
          map: rm.map,
          emissiveMap: rm.emissiveMap,
          normalMap: rm.normalMap,
          normalScale: rm.normalScale ? rm.normalScale.clone() : null,
          roughnessMap: rm.roughnessMap,
          roughness: rm.roughness,
          emissive: rm.emissive ? rm.emissive.clone() : null,
          emissiveIntensity: rm.emissiveIntensity,
        };
        if (rm.color) rm.color.setHex(0xbccbf0);
        rm.map = roseTex;
        rm.emissiveMap = rUd.emissiveMap || roseTex;
        if (rUd.normalMap) {
          rm.normalMap = rUd.normalMap;
          rm.normalScale = new THREE.Vector2(0.60, 0.60);
        }
        if (rUd.roughnessMap) rm.roughnessMap = rUd.roughnessMap;
        rm.roughness = 0.22;
        if (rm.emissive) rm.emissive.setHex(0xc2ccf2);
        rm.emissiveIntensity = 0.80;
        rm.needsUpdate = true;
        restorers.push(() => {
          if (prev.color && rm.color) rm.color.copy(prev.color);
          rm.map = prev.map;
          rm.emissiveMap = prev.emissiveMap;
          rm.normalMap = prev.normalMap;
          if (prev.normalScale && rm.normalScale) rm.normalScale.copy(prev.normalScale);
          rm.roughnessMap = prev.roughnessMap;
          rm.roughness = prev.roughness;
          if (prev.emissive && rm.emissive) rm.emissive.copy(prev.emissive);
          rm.emissiveIntensity = prev.emissiveIntensity;
          rm.needsUpdate = true;
        });
      }
    }
  }

  // 2.5 后壁 8 根雪瓷哥特簇柱紧贴二层楼板高程（y = 5.42）收束细鎏金箍环，顺滑贴入柱身杜绝低仰角“浮空小盘”错觉
  const mainPillarXs = [-19.2, -14.2, -9.2, -4.8, 4.8, 9.2, 14.2, 19.2];
  const collarGoldGeo = tracker.geo(new THREE.TorusGeometry(0.468, 0.024, 8, 24));
  for (let i = 0; i < mainPillarXs.length; i++) {
    const px = mainPillarXs[i];
    const gMid = new THREE.Mesh(collarGoldGeo, mats.champagneGold);
    gMid.rotation.x = Math.PI * 0.5;
    gMid.position.set(px, 5.42, -9.4);
    midGroup.add(gMid);
  }

  // 二层歌剧包厢 6 根承重托柱精准对齐（x = ±6.8, ±12.5, ±18.2, z = -7.50）+ 零 Z-fighting 分层皇家蓝浮雕腰带与齿饰（带垂直槽影 AO）！
  const balColXs = [-18.2, -12.5, -6.8, 6.8, 12.5, 18.2];
  const balPlinthGeo = bakeCavityAO(tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.36, 8)), {
    shadowColor: 0x526992,
    bottomBand: 0.34,
    bottomStrength: 0.24,
    downwardStrength: 0.20,
  });
  const balGoldGeo = tracker.geo(new THREE.TorusGeometry(0.30, 0.030, 8, 18));
  for (let i = 0; i < balColXs.length; i++) {
    const bx = balColXs[i];
    const bp = new THREE.Mesh(balPlinthGeo, mats.marblePlinthAo);
    bp.position.set(bx, 0.18, -7.50);
    const bgBot = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgBot.rotation.x = Math.PI * 0.5;
    bgBot.position.set(bx, 0.38, -7.50);
    const bgTop = new THREE.Mesh(balGoldGeo, mats.champagneGold);
    bgTop.rotation.x = Math.PI * 0.5;
    bgTop.position.set(bx, 4.86, -7.50);
    midGroup.add(bp, bgBot, bgTop);
  }

  // 二层包厢前缘皇家蓝金浮雕腰带：严格错层 z = -7.44（位于 bDeck z=-7.50 前方、bGoldBand y=5.42 下方，0 共面 Z-fighting！）
  [-12.5, 12.5].forEach((bx) => {
    const friezeBlue = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(11.36, 0.22, 0.08)),
      mats.royalFrieze
    );
    friezeBlue.position.set(bx, 5.18, -7.44);
    const friezeGoldLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(11.40, 0.042, 0.11)),
      mats.champagneGold
    );
    friezeGoldLow.position.set(bx, 5.05, -7.43);
    midGroup.add(friezeBlue, friezeGoldLow);
  });

  // 哥特齿饰严格下移至 y = 4.91（位于蓝腰带下方 0.14m，完全不与蓝梁重叠，彻底消灭 Z-fighting 浅色方块！）
  {
    const dentilGeo = bakeCavityAO(tracker.geo(new THREE.BoxGeometry(0.13, 0.12, 0.12)), {
      shadowColor: 0x526992,
      bottomBand: 0.42,
      bottomStrength: 0.26,
      downwardStrength: 0.24,
    });
    const dentilCoords = [];
    [-12.5, 12.5].forEach((bx) => {
      for (let ox = -5.35; ox <= 5.36; ox += 0.595) {
        dentilCoords.push([bx + ox, 4.91, -7.45]);
      }
    });
    for (let dx = -21.0; dx <= 21.01; dx += 0.72) {
      if (Math.abs(dx) < 5.15) continue;
      dentilCoords.push([dx, 10.60, -10.12]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainTrimAo, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [dx, dy, dz] = dentilCoords[i];
      dummy.position.set(dx, dy, dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2.6 中央仪典台基石阶皇家蓝细压边（同步对齐微收后圆台三级台阶，与前景星阵圆盘 12 点外缘留出 0.354m 完整留白！）
  const stageRingSpecs = [
    { r: 3.06, y: 0.03 },
    { r: 2.76, y: 0.30 },
    { r: 2.46, y: 0.58 },
  ];
  for (let i = 0; i < stageRingSpecs.length; i++) {
    const sr = stageRingSpecs[i];
    const blueFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(sr.r, 0.024, 8, 48)),
      mats.royalFrieze
    );
    blueFillet.rotation.x = Math.PI * 0.5;
    blueFillet.position.set(0, sr.y, -4.6);
    midGroup.add(blueFillet);
  }

  // =========================================================================
  // 三、R4 洁净雪瓷大理石贴地金线收边（彻底删除全部水洼贴片，还给礼堂纤尘不染的雪瓷地坪！）与全量冷灰蓝接触阴影
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'auditorium_floor_polish';
  group.add(floorGroup);

  // 3.1 皇家仪典华毯外沿极薄贴地金丝收边条（仅勾勒左右外边，严格避开中央星盘拼花与交叉口）
  const hTrimSegGeo = tracker.geo(new THREE.BoxGeometry(18.4, 0.008, 0.055));
  [-1.51, 1.91].forEach((tz) => {
    [-11.55, 11.55].forEach((sx) => {
      const trim = new THREE.Mesh(hTrimSegGeo, mats.champagneGold);
      trim.position.set(sx, 0.015, tz);
      floorGroup.add(trim);
    });
  });

  // 3.1B 东西两翼长廊斜射宝石蓝/冰青/紫晶/淡金彩绘玻璃物理调制投地 & 包厢柱脚光斑（DstColor × Src + Dst：石砖缝与铜徽清晰穿透可见！）
  const tuneSideModulatedCaustics = (handle) => {
    if (!handle) return handle;
    const u = handle.material && handle.material.uniforms;
    if (u) {
      if (u.uColA) u.uColA.value.setHex(0x2d63e0);
      if (u.uColB) u.uColB.value.setHex(0x4fd4fa);
      if (u.uColC) u.uColC.value.setHex(0x8a5ce8);
      if (u.uColD) u.uColD.value.setHex(0xf7d78c);
    }
    if (handle.material) {
      handle.material.blending = THREE.CustomBlending;
      handle.material.blendEquation = THREE.AddEquation;
      handle.material.blendSrc = THREE.DstColorFactor;
      handle.material.blendDst = THREE.OneFactor;
      handle.material.blendEquationAlpha = THREE.AddEquation;
      handle.material.blendSrcAlpha = THREE.ZeroFactor;
      handle.material.blendDstAlpha = THREE.OneFactor;
      handle.material.depthWrite = false;
      handle.material.depthTest = true;
      if (typeof handle.material.fragmentShader === 'string') {
        const origOuter =
          '          float edgeX = smoothstep(0.0, 0.08, p.x) * smoothstep(0.0, 0.08, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.09, p.y) * smoothstep(0.0, 0.24, 1.0 - p.y);\n' +
          '          float outerFade = edgeX * edgeY;';
        const nextOuter =
          '          float edgeX = smoothstep(0.0, 0.16, p.x) * smoothstep(0.0, 0.16, 1.0 - p.x);\n' +
          '          float edgeY = smoothstep(0.0, 0.14, p.y) * smoothstep(0.0, 0.28, 1.0 - p.y);\n' +
          '          float uvEdgeX = smoothstep(0.0, 0.20, uv.x) * smoothstep(0.0, 0.20, 1.0 - uv.x);\n' +
          '          float uvEdgeY = smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.24, 1.0 - uv.y);\n' +
          '          float radDist = length((uv - vec2(0.5, 0.48)) * vec2(1.88, 1.94));\n' +
          '          float radialFeather = 1.0 - smoothstep(0.48, 1.02, radDist);\n' +
          '          float organicBreak = 0.86 + 0.14 * sin(uv.x * 13.0 + uv.y * 7.0) * cos(uv.y * 11.0 - uv.x * 5.0);\n' +
          '          float outerFade = edgeX * edgeY * uvEdgeX * uvEdgeY * (0.24 + 0.76 * radialFeather) * organicBreak;';
        if (handle.material.fragmentShader.includes(origOuter)) {
          handle.material.fragmentShader = handle.material.fragmentShader.replace(origOuter, nextOuter);
          handle.material.needsUpdate = true;
        }
      }
    }
    if (handle.mesh) handle.mesh.renderOrder = 2;
    return handle;
  };
  if (typeof H.createStainedGlassCaustics === 'function') {
    const westCaustics = tuneSideModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 12.0,
      length: 7.4,
      skewX: 0.34,
      opacity: 0.56,
      windowCount: 3,
      hasRoseCenter: false,
      elevation: 0.026,
      pillarZones: [
        { x: -6.8,  y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x: -12.5, y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x: -14.2, y: 0.48, z:  4.70, radius: 0.34, height: 1.85, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.15 },
      ],
    }));
    if (westCaustics.mesh) {
      westCaustics.mesh.position.set(-11.4, 0.026, 1.15);
    }
    floorGroup.add(westCaustics);
    sideCaustics.push(westCaustics);

    const eastCaustics = tuneSideModulatedCaustics(H.createStainedGlassCaustics(tracker, {
      palette: 'cathedral_violet',
      width: 12.0,
      length: 7.4,
      skewX: 0.30,
      opacity: 0.54,
      windowCount: 3,
      hasRoseCenter: false,
      elevation: 0.026,
      pillarZones: [
        { x:  6.8,  y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x:  12.5, y: 0.20, z: -7.50, radius: 0.31, height: 3.10, arcLength: Math.PI * 0.92, arcStart: -Math.PI * 0.46 },
        { x:  14.2, y: 0.48, z:  4.70, radius: 0.34, height: 1.85, arcLength: Math.PI * 0.92, arcStart:  Math.PI * 0.65 },
      ],
    }));
    if (eastCaustics.mesh) {
      eastCaustics.mesh.position.set(11.4, 0.026, 1.15);
    }
    floorGroup.add(eastCaustics);
    sideCaustics.push(eastCaustics);
  }

  // 3.1C 前景青蓝磨光石板走道通透调制宝石彩窗焦散层（宝石蓝 #2D63E0 × 冰青 #4FD4FA × 紫晶 #8A5CE8 × 薰衣草 #C98AF8 × 精选金 #F7D78C）
  function createSoftMarbleCausticTexture(mirrorX = false) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return null;
    g.clearRect(0, 0, w, h);

    g.save();
    if (mirrorX) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    // 两道斜向哥特尖拱彩窗投射光扇（宝石蓝 × 冰晶青 × 紫晶 × 薰衣草紫，边缘柔和羽化零硬框）
    const bays = [
      { cx: 168, cy: 258, rx: 112, ry: 178, tilt: -0.22, colA: 'rgba(45, 99, 224, 0.62)', colB: 'rgba(79, 212, 250, 0.56)', colC: 'rgba(138, 92, 232, 0.52)' },
      { cx: 344, cy: 252, rx: 108, ry: 174, tilt: -0.18, colA: 'rgba(138, 92, 232, 0.58)', colB: 'rgba(79, 212, 250, 0.56)', colC: 'rgba(201, 138, 248, 0.48)' },
    ];
    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      g.save();
      g.translate(bay.cx, bay.cy);
      g.rotate(bay.tilt);

      // 柔和外晕底彩
      const halo = g.createRadialGradient(0, 0, 12, 0, 0, bay.ry * 0.96);
      halo.addColorStop(0.0, bay.colB);
      halo.addColorStop(0.45, bay.colA);
      halo.addColorStop(0.78, bay.colC);
      halo.addColorStop(1.0, 'rgba(45, 99, 224, 0.0)');
      g.fillStyle = halo;
      g.beginPath();
      g.ellipse(0, 0, bay.rx * 1.15, bay.ry * 0.96, 0, 0, Math.PI * 2);
      g.fill();

      // 哥特尖拱彩玻菱格宝石斑块（清透纯彩 + 极细铅影间隙，完整透出下方磨光青蓝石砖缝！）
      g.save();
      g.beginPath();
      g.moveTo(-bay.rx * 0.72, bay.ry * 0.74);
      g.lineTo(-bay.rx * 0.72, -bay.ry * 0.14);
      g.quadraticCurveTo(-bay.rx * 0.68, -bay.ry * 0.66, 0, -bay.ry * 0.86);
      g.quadraticCurveTo(bay.rx * 0.68, -bay.ry * 0.66, bay.rx * 0.72, -bay.ry * 0.14);
      g.lineTo(bay.rx * 0.72, bay.ry * 0.74);
      g.closePath();
      g.clip();

      const palette = [
        'rgba(45, 99, 224, 0.56)',
        'rgba(79, 212, 250, 0.58)',
        'rgba(138, 92, 232, 0.56)',
        'rgba(201, 138, 248, 0.50)',
        'rgba(247, 215, 140, 0.42)',
      ];
      const cell = 38;
      for (let gx = -bay.rx; gx <= bay.rx; gx += cell) {
        for (let gy = -bay.ry; gy <= bay.ry; gy += cell) {
          const idx = Math.abs(Math.round(gx / cell) * 7 + Math.round(gy / cell) * 13 + b * 3) % palette.length;
          const distFade = Math.max(0, 1.0 - Math.hypot(gx / (bay.rx * 0.84), gy / (bay.ry * 0.84)));
          if (distFade <= 0.04) continue;
          g.globalAlpha = Math.min(1.0, Math.pow(distFade, 1.15) * 1.18);
          g.fillStyle = palette[idx];
          g.beginPath();
          g.moveTo(gx, gy - cell * 0.40);
          g.lineTo(gx + cell * 0.40, gy);
          g.lineTo(gx, gy + cell * 0.40);
          g.lineTo(gx - cell * 0.40, gy);
          g.closePath();
          g.fill();
        }
      }
      g.globalAlpha = 1.0;

      // 尖拱上腔清透冰青×薰衣草玫瑰星斑（含精选淡金星芯）
      const roseG = g.createRadialGradient(0, -bay.ry * 0.36, 4, 0, -bay.ry * 0.36, bay.rx * 0.46);
      roseG.addColorStop(0.0, 'rgba(247, 215, 140, 0.52)');
      roseG.addColorStop(0.38, 'rgba(79, 212, 250, 0.54)');
      roseG.addColorStop(0.76, 'rgba(138, 92, 232, 0.42)');
      roseG.addColorStop(1.0, 'rgba(138, 92, 232, 0.0)');
      g.fillStyle = roseG;
      g.beginPath();
      g.arc(0, -bay.ry * 0.36, bay.rx * 0.46, 0, Math.PI * 2);
      g.fill();

      g.restore();
      g.restore();
    }
    g.restore();

    // 四周深径向柔羽化确保贴片边界 100% 无痕融于青蓝磨光石板地坪，打散过道笔直截断感
    g.globalCompositeOperation = 'destination-in';
    const maskG = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.48);
    maskG.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    maskG.addColorStop(0.42, 'rgba(255, 255, 255, 0.84)');
    maskG.addColorStop(0.72, 'rgba(255, 255, 255, 0.34)');
    maskG.addColorStop(0.94, 'rgba(255, 255, 255, 0.04)');
    maskG.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    g.fillStyle = maskG;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const causticTexL = createSoftMarbleCausticTexture(false);
  const causticTexR = createSoftMarbleCausticTexture(true);
  if (causticTexL && causticTexR) {
    const aisleCausticSpecs = [
      // 左右前景青蓝石板走道（轻柔克制叠加，完整保留青蓝石砖缝清晰度！）
      { x: -4.85, z: 3.65, w: 4.80, d: 3.35, tex: causticTexL, tintOp: 0.28, sheenOp: 0.07 },
      { x:  4.85, z: 3.65, w: 4.80, d: 3.35, tex: causticTexR, tintOp: 0.28, sheenOp: 0.07 },
    ];
    for (let i = 0; i < aisleCausticSpecs.length; i++) {
      const sp = aisleCausticSpecs[i];
      const cGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.d));
      cGeo.rotateX(-Math.PI * 0.5);

      const tintMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0xffffff,
        transparent: true,
        opacity: sp.tintOp,
        blending: THREE.NormalBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const tintMesh = new THREE.Mesh(cGeo, tintMat);
      tintMesh.position.set(sp.x, 0.024, sp.z);
      tintMesh.renderOrder = 2;
      floorGroup.add(tintMesh);

      const sheenMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0x9cd8ff,
        transparent: true,
        opacity: sp.sheenOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }));
      const sheenMesh = new THREE.Mesh(cGeo, sheenMat);
      sheenMesh.position.set(sp.x, 0.025, sp.z);
      sheenMesh.renderOrder = 3;
      floorGroup.add(sheenMesh);

      aisleCaustics.push({ tintMat, sheenMat, baseTintOp: sp.tintOp, baseSheenOp: sp.sheenOp, phase: i * 1.15 });
    }
  }

  // 3.2 全量柔和冷灰蓝接地接触阴影贴片（0x1b3052）：覆盖全部柱、台、架、席、炉、瓶与拱门！
  // (a) 中央三阶半圆讲台基座、台背延伸基座与高台皇家讲坛底座（讲坛微撤至世界坐标 z=-4.00）
  addContactShadow(0, -4.6, 6.95, 6.95, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(0, -6.3, 8.10, 4.40, 0.36, { shape: 'rect', y: 0.009 });
  addContactShadow(0, -4.00, 1.85, 1.38, 0.38, { shape: 'oval', y: 0.856 });

  // (b) 高台两侧 4 座雕花镂空香槟金圣火盆（外侧 2 座落于地板 y=0，内侧 2 座齐平落于高台大理石面 y=0.84）+ 2 座雪瓷鎏金回纹花瓮
  [[-4.25, -4.25], [4.25, -4.25]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.24, 1.24, 0.38, { shape: 'oval', y: 0.011 });
  });
  [[-2.95, -5.15], [2.95, -5.15]].forEach(([bx, bz]) => {
    addContactShadow(bx, bz, 1.06, 1.06, 0.40, { shape: 'oval', y: 0.852 });
  });
  [-3.55, 3.55].forEach((vx) => {
    addContactShadow(vx, -2.90, 0.94, 0.94, 0.36, { shape: 'oval', y: 0.011 });
  });

  // (c) 荣誉名录雕花读经台 (5.75, -2.15) 与修长八角黄铜星盘浑天仪控制台 (-6.35, -1.35)
  addContactShadow(5.75, -2.15, 1.56, 1.28, 0.38, { shape: 'oval', y: 0.011 });
  addContactShadow(-6.35, -1.35, 1.12, 1.12, 0.36, { shape: 'oval', y: 0.022 });

  // (d) 全部 8 根后壁雪瓷主哥特簇柱 + 6 根二层包厢承重托柱
  for (let i = 0; i < mainPillarXs.length; i++) {
    addContactShadow(mainPillarXs[i], -9.4, 2.05, 2.05, 0.40, { shape: 'oval', y: 0.009 });
  }
  for (let i = 0; i < balColXs.length; i++) {
    addContactShadow(balColXs[i], -7.50, 1.38, 1.38, 0.36, { shape: 'oval', y: 0.009 });
  }

  // (e) 左右千座阶梯式观礼席前缘与内侧咬地接触阴影
  [-10.4, 10.4].forEach((sx) => {
    addContactShadow(sx, -3.52, 11.2, 0.88, 0.36, { shape: 'rect', y: 0.009 });
    const innerEdgeX = sx < 0 ? sx + 5.38 : sx - 5.38;
    addContactShadow(innerEdgeX, -6.05, 0.86, 5.4, 0.32, { shape: 'rect', y: 0.009 });
  });

  // (f) 基底前景双花瓮墩 (±14.2, 4.7) 与外扩前景双巨柱 (±7.95, ±22.4, z=5.12)
  [-14.2, 14.2].forEach((fx) => {
    addContactShadow(fx, 4.7, 1.48, 1.48, 0.36, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < coupledPierXs.length; i++) {
    addContactShadow(coupledPierXs[i], frontArchZ, 2.18, 1.56, 0.40, { shape: 'rect', y: 0.009 });
  }

  // (g) 东西主仪典华毯两侧柔和贴地阴影带 & 三座礼堂拱门门槛阴影
  for (let i = 0; i < 6; i++) {
    const segX = -17.0 + i * 6.8;
    addContactShadow(segX, -1.58, 7.1, 0.38, 0.22, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.98, 7.1, 0.38, 0.22, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-21.2, 1.25, 1.15, 2.70, 0.34, { shape: 'rect', y: 0.009 });
  addContactShadow(-21.2, -1.70, 1.15, 2.50, 0.34, { shape: 'rect', y: 0.009 });
  addContactShadow(21.2, 0.40, 1.15, 2.90, 0.34, { shape: 'rect', y: 0.009 });

  // =========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与资源回收 dispose()
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.4;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;

    // 1. 宝石蓝紫哥特彩窗拱肋（侧墙 & 翼端）自发光严格收束于 0.76–0.92，同步驱动侧廊 36° 斜射柔光柱（0.10–0.15）与调制落地焦散！
    const archGlassEm = THREE.MathUtils.clamp(
      0.78 + sunF * 0.06 + duskF * 0.05 + nightF * 0.02 + (env.lightningFlash || 0) * 0.05,
      0.76,
      0.92
    );
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
      if (gothicArches[i].glassMat) {
        gothicArches[i].glassMat.emissiveIntensity = archGlassEm;
      }
    }
    for (let i = 0; i < sideShafts.length; i++) {
      const ss = sideShafts[i];
      ss.handle.update(safeElapsed, env);
      if (ss.handle.material?.uniforms?.uOpacity) {
        ss.handle.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          ss.baseOpacity + sunF * 0.018 + duskF * 0.014 - nightF * 0.018 + (env.lightningFlash || 0) * 0.018,
          0.118,
          0.178
        );
      }
    }
    for (let i = 0; i < sideCaustics.length; i++) {
      sideCaustics[i].update(safeElapsed, env);
      if (sideCaustics[i].material?.uniforms?.uOpacity) {
        sideCaustics[i].material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
          sideCaustics[i].material.uniforms.uOpacity.value,
          0.46,
          0.64
        );
      }
    }
    const causticDayMul = Math.min(1.14, 0.94 + sunF * 0.12 + duskF * 0.08 - nightF * 0.10 + (env.lightningFlash || 0) * 0.10);
    for (let i = 0; i < aisleCaustics.length; i++) {
      const ac = aisleCaustics[i];
      const breathe = 0.95 + 0.05 * Math.sin(safeElapsed * 1.1 + ac.phase);
      ac.tintMat.opacity = THREE.MathUtils.clamp(ac.baseTintOp * causticDayMul * breathe, 0.24, 0.34);
      ac.sheenMat.opacity = THREE.MathUtils.clamp(ac.baseSheenOp * causticDayMul * breathe, 0.05, 0.09);
    }

    // 2. 前景皇家蓝丝绒垂幔室内轻风微拂（软渲染隔帧节流，首帧全量同步）
    const nFab = swayingFabrics.length;
    if (nFab > 0) {
      const baseDraft = 0.14 + wind * 0.32;
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < nFab; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(safeElapsed + item.phase, draftEnv);
      }
    }
    for (let i = 0; i < hemSkirts.length; i++) {
      const hs = hemSkirts[i];
      const amp = 0.045 * (0.5 + (0.14 + wind * 0.32) * 0.45 * 1.45);
      hs.mesh.position.z = hs.baseZ + Math.sin((safeElapsed + hs.phase) * 1.9 - 3.1) * amp * 0.9;
    }
    frameTick++;

    // 3. 接触阴影透明度随殿堂光照微调
    const shScale = 0.82 + 0.18 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shScale);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    gothicArches.length = 0;
    sideShafts.length = 0;
    swayingFabrics.length = 0;
    hemSkirts.length = 0;
    contactShadows.length = 0;
    sideCaustics.length = 0;
    aisleCaustics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
