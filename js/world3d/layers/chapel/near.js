/**
 * js/world3d/layers/chapel/near.js
 * 冰蓝彩窗小礼拜堂（chapel）近景框景、中景建筑解积木化与地坪扎根层
 *
 * 严格零外部模块引入约束：仅导出 enhanceNear(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 核心层次：
 * 1. R2 前景电影级哥特框景（严格 z = 4.55 > walkBounds.maxZ + 0.5，中央 11.4m 净空确保四机位零遮挡）：
 *    五跨连续斜角哥特尖拱廊 + 皇家蓝银霜刺绣圣仪垂幡/束腰帷幕 + 拱沿冰晶垂饰，吃足移轴景深虚化。
 * 2. R3 中景建筑解积木化与 PBR 浮雕精修（worldTex.bumps.marble / ashlar / walnut）：
 *    四扇高窗斜角尖拱石框与四叶草窗肋 + 圣坛大尖拱框与玫瑰窗石瓣环 + 束柱大理石柱础/柱头 +
 *    高墙齿饰檐口 + 三级雪瓷祭坛石阶镶金压边 + 管风琴胡桃木阁哥特浮雕 + 4 面墙旗可逆立体布艺替换。
 * 3. R4 地坪微镜倒影、圣道毯压毯金铜五金与全场景柱脚/长椅/祭坛/管风琴/烛台接触阴影全覆盖。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_near';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.5,
    maxX: 16.5,
    minZ: -2.2,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z = 4.55 > walkBounds.maxZ + 0.5 = 3.3），与既有前排束柱精确共面
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.75, 4.55);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，绝不污染 worldTex 全局缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const bumps = (worldTex && worldTex.bumps) || {};
  const normals = (worldTex && worldTex.normals) || {};
  const roughs = (worldTex && worldTex.roughness) || {};
  const rawCarvedMarble = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleMap = rawCarvedMarble && rawCarvedMarble.isTexture
    ? rawCarvedMarble
    : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const marbleNorm =
    (rawCarvedMarble && rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap) ||
    (rawCarvedMarble && rawCarvedMarble.normalMap) ||
    normals.marble ||
    null;
  const marbleRough =
    (rawCarvedMarble && rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap) ||
    (rawCarvedMarble && rawCarvedMarble.roughnessMap) ||
    roughs.marble ||
    null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（建筑构件全面采用纯净雪瓷大理石微颗粒，严禁 ashlar 砖缝！）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde5f1,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.54,
      metalness: 0.04,
      envMapIntensity: 0.60,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e1ee,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.22, 0.22),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe3f0,
      map: cloneRepeatMap(carvedMarbleMap, 8, 1),
      normalMap: cloneRepeatMap(marbleNorm, 8, 1),
      normalScale: new THREE.Vector2(0.22, 0.22),
      bumpMap: marbleNorm ? null : cloneRepeatMap(bumps.marble, 8, 1),
      bumpScale: 0.012,
      roughnessMap: cloneRepeatMap(marbleRough, 8, 1),
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe7f3,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.20, 0.20),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.010,
      roughnessMap: marbleRough,
      roughness: 0.52,
      metalness: 0.04,
      envMapIntensity: 0.60,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd7e1ef,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.54,
      metalness: 0.04,
      envMapIntensity: 0.58,
    })),
    marbleRiserAo: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fc,
      map: carvedMarbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      bumpMap: marbleNorm ? null : (bumps.marble || null),
      bumpScale: 0.010,
      roughnessMap: marbleRough,
      roughness: 0.46,
      metalness: 0.05,
      vertexColors: typeof H.applyVerticalCavityAO === 'function',
    })),
    walnutRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f462b,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.026,
      roughnessMap: roughs.walnut || null,
      roughness: 0.50,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52331e,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.022,
      roughnessMap: roughs.walnut || null,
      roughness: 0.54,
      metalness: 0.07,
    })),
    royalCeramic: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.22,
      metalness: 0.14,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c47a,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.34,
      metalness: 0.84,
      envMapIntensity: 1.40,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0a652,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.34, 0.34),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.18,
      roughness: 0.36,
      metalness: 0.82,
      envMapIntensity: 1.38,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9c763e,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.80,
      envMapIntensity: 1.32,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eeff,
      normalMap: normals.iron || null,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: roughs.iron || null,
      emissive: new THREE.Color(0x22324a),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.84,
      envMapIntensity: 1.38,
    })),
    crystalPendant: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
  };

  // 收集全部布艺句柄用于柔和微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.34, { shape = 'oval', y = 0.004, rotY = 0, color = 0x1e2436, name = '' } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    if (name) decal.name = name;
    decal.position.set(x, y, z);
    decal.renderOrder = 3;
    if (decal.material) {
      decal.material.depthWrite = false;
      decal.material.depthTest = true;
    }
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级哥特框景（z = 4.55，中央净宽 11.4m 确保 hero/near/props/far 零遮挡）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chapel_near_foreground_framing';
  group.add(fgGroup);

  // 将 H.createExtrudedGothicArch 内部石料无缝换装为纯净雪瓷大理石（消除默认 ashlar 砖缝）
  function applyPureMarbleToArch(archGroup, stoneMat) {
    if (!archGroup) return archGroup;
    archGroup.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && (obj.material.metalness || 0) < 0.5) {
        obj.material = stoneMat;
      }
    });
    return archGroup;
  }

  // 构建前景纯上部哥特尖拱拱券（严格从 y = 6.55 簇柱冠板起拱，绝不向下伸出冗余方柱与 chapel.js 簇柱互穿！）
  function createUpperGothicArchSpan(spanWidth, {
    springY = 6.55,
    topY = 10.02,
    innerApexY = 9.55,
    jambPad = 0.44,
    depth = 0.46,
  } = {}) {
    const ag = new THREE.Group();
    const outerHW = spanWidth * 0.5;
    const innerHW = Math.max(0.55, outerHW - jambPad);
    const rise = Math.max(0.5, innerApexY - springY);

    const sh = new THREE.Shape();
    sh.moveTo(-outerHW, topY);
    sh.lineTo(outerHW, topY);
    sh.lineTo(outerHW, springY);
    sh.lineTo(innerHW, springY);
    sh.quadraticCurveTo(innerHW, springY + rise * 0.62, 0, innerApexY);
    sh.quadraticCurveTo(-innerHW, springY + rise * 0.62, -innerHW, springY);
    sh.lineTo(-outerHW, springY);
    sh.closePath();

    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.042,
      bevelSize: 0.036,
      bevelSegments: 5,
      curveSegments: 64,
    }));
    geo.translate(0, 0, -depth * 0.5);
    const archMesh = new THREE.Mesh(geo, mats.marbleRelief);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    ag.add(archMesh);

    // 尖拱内缘香槟金细压线（64 段平滑曲线）与拱心冰银拱顶石
    [-1, 1].forEach((sign) => {
      const trimCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sign * innerHW, springY, depth * 0.5 + 0.02),
        new THREE.Vector3(sign * innerHW, springY + rise * 0.62, depth * 0.5 + 0.02),
        new THREE.Vector3(0, innerApexY, depth * 0.5 + 0.02)
      );
      const backTrimCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sign * innerHW, springY, -depth * 0.5 - 0.02),
        new THREE.Vector3(sign * innerHW, springY + rise * 0.62, -depth * 0.5 - 0.02),
        new THREE.Vector3(0, innerApexY, -depth * 0.5 - 0.02)
      );
      ag.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(trimCurve, 64, 0.026, 12, false)), mats.champagneGold),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backTrimCurve, 64, 0.026, 12, false)), mats.champagneGold)
      );
    });

    const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), mats.champagneGold);
    keystone.scale.set(0.85, 1.35, 0.65);
    keystone.position.set(0, innerApexY + 0.14, depth * 0.5 + 0.03);
    ag.add(keystone);
    return ag;
  }

  // 三跨前景纯上部哥特尖拱廊：严格从 y = 6.86 簇柱八角冠板顶面起拱，精准跨接 4 根前排实心簇柱（-14.6, -9.85, +9.85, +14.6）
  // 零悬空垂帘、零刺穿柱头、宽阔中央大跨完整释放右侧巨型黄铜管风琴与全殿视野！
  const frontUpperSpans = [
    { x: -12.225, spanWidth: 4.75, innerApexY: 9.55, jambPad: 0.40, depth: 0.44 },
    { x: 0.0, spanWidth: 19.70, innerApexY: 10.25, jambPad: 0.56, depth: 0.48 },
    { x: 12.225, spanWidth: 4.75, innerApexY: 9.55, jambPad: 0.40, depth: 0.44 },
  ];

  for (let i = 0; i < frontUpperSpans.length; i++) {
    const sp = frontUpperSpans[i];
    const archSpan = createUpperGothicArchSpan(sp.spanWidth, {
      springY: 6.86,
      topY: 10.48,
      innerApexY: sp.innerApexY,
      jambPad: sp.jambPad,
      depth: sp.depth,
    });
    archSpan.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(archSpan);
  }

  // 前景连续拱肩檐口横梁（y = 10.42..11.02，严丝合缝衔入拱顶肋拱下方，绝不穿出穹顶天棚或柱头）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 0.46, 0.62)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 10.68, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.0, 0.075, 0.68)), mats.champagneGold);
  fgGoldLine.position.set(0, 10.44, frontArchZ);
  const fgTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.16, 0.76)), mats.ashlarTrim);
  fgTopCornice.position.set(0, 10.96, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgTopCornice);

  // 已彻底清除旧版悬空横杆垂帘、高位悬空旗与悬空棱镜挂坠（零反重力、零视野遮挡）
  const fgPendants = [];

  // =========================================================================
  // 2. R3 中景礼拜堂立面解积木化（斜角哥特拱框 + PBR 浮雕束柱/阶梯/护墙/管风琴阁）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chapel_near_midground_facade';
  group.add(midGroup);

  // 2a. 三扇后墙完整哥特尖拱彩窗增设纯净大理石外尖拱框（第 4 扇 x=+11.5 已封实为管风琴胡桃木雪瓷壁龛，不再套窗框！）
  [-11.5, -5.8, 5.8].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.66,
      height: 8.78,
      frameWidth: 0.24,
      depth: 0.26,
      springRatio: 0.72,
      color: 0xf2f7fe,
      accentColor: 0xe6c776,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    applyPureMarbleToArch(winArch, mats.marbleRelief);
    winArch.position.set(wx, 1.38, -5.94);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与鎏金托条（进深拓宽至 0.74m、前移至 z=-5.74 -> Z[-6.11,-5.37]，稳稳承托前移后的窗台矮白瓷金边百合花盆且彻底避开窗框！）
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.74)), mats.marblePlinth);
    sill.name = `chapel_window_sill_${wx < 0 ? 'L' : 'R'}_${Math.abs(Math.round(wx))}`;
    sill.position.set(wx, 1.32, -5.74);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.042, 0.78)), mats.champagneGold);
    sillGold.position.set(wx, 1.24, -5.72);
    midGroup.add(sill, sillGold);
  });

  // 2b. 中央圣坛由 chapel.js 深凹玫瑰窗外石框与雪瓷盲拱完整呈现

  // 2c. 后墙东西两端盲拱间改建为深冷灰蓝浮雕壁龛 + 深胡桃木哥特镶板（基底色 <= 0x465874，彻底消除惨白盲窗空洞！）
  const blindArchStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x445672,
    map: carvedMarbleMap,
    normalMap: marbleNorm,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const blindRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2e3d56,
    bumpMap: bumps.walnut || null,
    bumpScale: 0.022,
    roughnessMap: roughs.walnut || null,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const blindNicheWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3e2618,
    bumpMap: bumps.walnut || null,
    bumpScale: 0.024,
    roughnessMap: roughs.walnut || null,
    roughness: 0.66,
    metalness: 0.06,
  }));
  const blindRecessShape = new THREE.Shape();
  const brHW = 0.80;
  const brH = 6.65;
  const brSpring = brH * 0.68;
  blindRecessShape.moveTo(-brHW, 0);
  blindRecessShape.lineTo(-brHW, brSpring);
  blindRecessShape.quadraticCurveTo(-brHW, brSpring + (brH - brSpring) * 0.62, 0, brH);
  blindRecessShape.quadraticCurveTo(brHW, brSpring + (brH - brSpring) * 0.62, brHW, brSpring);
  blindRecessShape.lineTo(brHW, 0);
  blindRecessShape.closePath();
  const blindRecessGeo = tracker.geo(new THREE.ShapeGeometry(blindRecessShape, 18));
  const blindStileGeo = tracker.geo(new THREE.BoxGeometry(0.075, 4.35, 0.065));
  const blindRailGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.075, 0.065));
  const blindMedallionGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 20));
  [-16.05, 16.05].forEach((bx) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: 1.66,
      height: 6.75,
      frameWidth: 0.18,
      depth: 0.14,
      springRatio: 0.68,
      color: 0x445672,
      accentColor: 0x9b7a3c,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    applyPureMarbleToArch(blindArch, blindArchStoneMat);
    blindArch.position.set(bx, 1.38, -6.22);
    const recessPane = new THREE.Mesh(blindRecessGeo, blindRecessMat);
    recessPane.position.set(bx, 1.38, -6.30);
    // 镶板内深胡桃木哥特竖梃、横档与古铜玫瑰花结浮雕
    [-0.38, 0.38].forEach((sx) => {
      const stile = new THREE.Mesh(blindStileGeo, blindNicheWalnutMat);
      stile.position.set(bx + sx, 3.62, -6.265);
      midGroup.add(stile);
    });
    const midRail = new THREE.Mesh(blindRailGeo, blindNicheWalnutMat);
    midRail.position.set(bx, 3.62, -6.26);
    const topRail = new THREE.Mesh(blindRailGeo, blindNicheWalnutMat);
    topRail.position.set(bx, 5.78, -6.26);
    const medallion = new THREE.Mesh(blindMedallionGeo, mats.antiqueBronze);
    medallion.position.set(bx, 6.72, -6.25);
    midGroup.add(blindArch, recessPane, midRail, topRail, medallion);
  });

  // 2d. 已 100% 清除左上/高墙悬空白色狗牙小方块齿饰（dentilInst），彻底消除左柱与左一彩窗拱顶间悬浮碎块！

  // 2e. 全部 10 根哥特实心簇柱（6 后 + 4 前，精确同步接触阴影坐标）
  const allPierCoords = [
    [-14.6, -5.55], [-8.65, -5.55], [-3.25, -5.55], [3.25, -5.55], [8.65, -5.55], [14.6, -5.55],
    [-14.6, 4.55], [-9.85, 4.55], [9.85, 4.55], [14.6, 4.55],
  ];

  // 2f. 后墙深胡桃木护墙板 PBR 木雕嵌框（避开中央圣坛基座 x∈[-3.6, +3.6]）
  const dadoPanelXs = [-16.05, -13.0, -10.1, -7.2, -4.5, 4.5, 7.2, 10.1, 13.0, 16.05];
  const dadoOuterGeo = tracker.geo(new THREE.BoxGeometry(1.72, 0.86, 0.048));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.66, 0.062));
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanelXs.length; i++) {
    const dx = dadoPanelXs[i];
    const outer = new THREE.Mesh(dadoOuterGeo, mats.walnutDark);
    outer.position.set(dx, 0.66, -6.16);
    const inner = new THREE.Mesh(dadoInnerGeo, mats.walnutRelief);
    inner.position.set(dx, 0.66, -6.15);
    midGroup.add(outer, inner);
    [-0.62, 0.62].forEach((ox) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.champagneGold);
      stud.position.set(dx + ox, 0.66, -6.112);
      midGroup.add(stud);
    });
  }

  // 2g. 三级雪瓷祭坛石阶 PBR 大理石镶边、皇家蓝陶瓷嵌带与香槟金转角压条（精确同步 chapel.js 阶宽 7.0 / 6.2 / 4.6）
  const altarStepGroup = new THREE.Group();
  altarStepGroup.position.set(0, 0, -4.25);
  const tierDefs = [
    { w: 7.0, d: 3.1, yTop: 0.22, z: 0.35 },
    { w: 6.2, d: 2.55, yTop: 0.44, z: 0.12 },
    { w: 4.6, d: 2.0, yTop: 0.66, z: -0.10 },
  ];
  for (let i = 0; i < tierDefs.length; i++) {
    const td = tierDefs[i];
    const frontZ = td.z + td.d * 0.5 + 0.014;
    // 抛光雪瓷斜角踏沿（含石阶踢面接缝顶点 AO）与皇家蓝饰带
    const riserGeo = tracker.geo(new THREE.BoxGeometry(td.w + 0.06, 0.17, 0.032, 4, 2, 1));
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(riserGeo, {
        shadowColor: 0x506690,
        bottomBand: 0.42,
        bottomStrength: 0.26,
        topBand: 0.18,
        topStrength: 0.12,
        downwardStrength: 0.20,
        maxDarken: 0.32,
      });
    }
    const riserMarble = new THREE.Mesh(riserGeo, mats.marbleRiserAo);
    riserMarble.position.set(0, td.yTop - 0.11, frontZ);
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w - 0.18, 0.042, 0.038)), mats.royalCeramic);
    blueStrip.position.set(0, td.yTop - 0.11, frontZ + 0.004);
    altarStepGroup.add(riserMarble, blueStrip);
    // 左右两端香槟金折角护边与侧面收边金条
    for (const side of [-1, 1]) {
      const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.22, 0.11)), mats.champagneGold);
      cornerCap.position.set(side * (td.w * 0.5 + 0.01), td.yTop - 0.11, frontZ);
      const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.038, td.d + 0.04)), mats.champagneGold);
      sideGold.position.set(side * (td.w * 0.5 + 0.015), td.yTop - 0.015, td.z);
      altarStepGroup.add(cornerCap, sideGold);
    }
  }
  midGroup.add(altarStepGroup);

  // 2h. 黄铜管风琴胡桃木阁哥特完整金框浮雕与花结（精确同步 chapel.js 管风琴位姿 11.36, 0, -3.14 / rotY -0.22 / scale 0.76, 0.74, 0.78！）
  const organReliefGroup = new THREE.Group();
  organReliefGroup.position.set(11.36, 0, -3.14);
  organReliefGroup.rotation.y = -0.22;
  organReliefGroup.scale.set(0.76, 0.74, 0.78);
  const organPanelGeo = tracker.geo(new THREE.BoxGeometry(0.92, 1.88, 0.052));
  const organRosetteGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.022, 8, 20));
  const organPanelTrimVGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.38, 0.030));
  const organPanelTrimBGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.030));
  [-1.88, 1.88].forEach((ox) => {
    const pan = new THREE.Mesh(organPanelGeo, mats.walnutRelief);
    pan.position.set(ox, 1.68, 0.842);
    // 完整闭合无断裂哥特尖拱金线框（精准落在 ox = ±1.88，完全错开 ±1.25 / ±2.48 雕花木牛腿！）
    const leftTrim = new THREE.Mesh(organPanelTrimVGeo, mats.champagneGold);
    leftTrim.position.set(ox - 0.36, 1.54, 0.875);
    const rightTrim = new THREE.Mesh(organPanelTrimVGeo, mats.champagneGold);
    rightTrim.position.set(ox + 0.36, 1.54, 0.875);
    const botTrim = new THREE.Mesh(organPanelTrimBGeo, mats.champagneGold);
    botTrim.position.set(ox, 0.86, 0.875);
    [-1, 1].forEach((s) => {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ox + s * 0.36, 2.22, 0.875),
        new THREE.Vector3(ox + s * 0.35, 2.46, 0.875),
        new THREE.Vector3(ox, 2.56, 0.875)
      );
      organReliefGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 16, 0.018, 8, false)), mats.champagneGold));
    });
    const ros = new THREE.Mesh(organRosetteGeo, mats.gildedBrass);
    ros.position.set(ox, 1.72, 0.882);
    const rosCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.champagneGold);
    rosCore.scale.set(1, 1, 0.45);
    rosCore.position.set(ox, 1.72, 0.888);
    organReliefGroup.add(pan, leftTrim, rightTrim, botTrim, ros, rosCore);
  });
  midGroup.add(organReliefGroup);

  // 2i. 可逆升级原场景高挂石柱垂旗（严格排除两幅圣画画布 chapel_easel_painting_canvas 并要求 y > 4.2 && z < -4.5 仅命中高柱旗！）
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpP = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.userData?.isSacredEaselCanvas || obj.name === 'chapel_easel_painting_canvas') return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpP);
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.05) < 0.35 &&
        Math.abs((p.height || 0) - 2.30) < 0.80 &&
        tmpP.y > 4.2 &&
        tmpP.z < -4.5 &&
        tmpP.z > -5.2
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 支架挑臂延展至 0.26m、旗面移至 z=-4.77，距下方 y=4.205 簇柱环箍金珠（z=-4.923）保持 >=0.12m 充裕空气净距，任何摆幅绝不穿旗！
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.045));
  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const bracketBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.15, 0.01),
    new THREE.Vector3(0, -0.075, 0.14),
    new THREE.Vector3(0, 0.01, 0.262),
  ]);
  const bracketBraceGeo = tracker.geo(new THREE.TubeGeometry(bracketBraceCurve, 12, 0.012, 6, false));
  const bannerWidth = 0.88;
  const compactRodLen = bannerWidth + 0.14;
  const compactRodGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, compactRodLen, 12));
  compactRodGeo.rotateZ(Math.PI * 0.5);
  const compactFinialGeo = tracker.geo(new THREE.SphereGeometry(0.030, 10, 8));
  const compactRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12));
  compactRingGeo.rotateY(Math.PI * 0.5);

  [-8.65, 8.65].forEach((bx, idx) => {
    const mount = new THREE.Group();
    mount.position.set(bx, 5.66, -5.04);
    const plate = new THREE.Mesh(bracketPlateGeo, mats.antiqueBronze);
    plate.position.set(0, -0.08, 0);
    const arm = new THREE.Mesh(bracketArmGeo, mats.gildedBrass);
    arm.position.set(0, 0.01, 0.13);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.champagneGold);
    mount.add(plate, arm, brace);

    // 紧凑锻金横杆（位于 mount z=+0.26 -> 世界 z=-4.78，完全脱离柱环金珠与底座！）
    const rod = new THREE.Mesh(compactRodGeo, mats.champagneGold);
    rod.position.set(0, 0.018, 0.26);
    mount.add(rod);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(compactFinialGeo, mats.champagneGold);
      fin.scale.set(1.15, 0.88, 0.88);
      fin.position.set(side * (compactRodLen * 0.5 + 0.015), 0.018, 0.26);
      mount.add(fin);
    });
    for (let r = 0; r < 5; r++) {
      const rx = ((r + 0.5) / 5 - 0.5) * bannerWidth * 0.90;
      const ring = new THREE.Mesh(compactRingGeo, mats.gildedBrass);
      ring.position.set(rx, 0.010, 0.26);
      mount.add(ring);
    }
    midGroup.add(mount);

    const banner = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_chapel',
          width: bannerWidth,
          height: 1.92,
          hemStyle: 'straight',
          pleats: 4,
          foldDepth: 0.020,
          withRod: false,
          withFringe: false,
          withBrackets: false,
          goldColor: 0xdcb866,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bannerWidth,
          height: 1.92,
          primaryColor: '#1658eb',
          accentColor: '#e2f0ff',
          emblem: 'crystal',
          pleats: 4,
          foldDepth: 0.022,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: false,
          anchor: 'top',
        });
    if (banner && banner.clothMat && banner.artTex) {
      banner.clothMat.emissiveMap = banner.artTex;
      banner.clothMat.emissive = new THREE.Color(0xdbeafe);
      banner.clothMat.emissiveIntensity = 0.26;
      banner.clothMat.needsUpdate = true;
    }
    banner.name = idx === 0 ? 'chapel_outer_banner_L' : 'chapel_outer_banner_R';
    banner.position.set(bx, 5.65, -4.77);
    midGroup.add(banner);
    registerFabric(banner, idx * 1.35 + 0.4, 0.16);
  });

  // =========================================================================
  // 3. R4 大理石中殿镜面微光反射、圣道毯压毯金铜五金与全场景接触阴影扎根
  // =========================================================================
  const mirrorHandles = [];
  // 3a. 克制高雅的雪瓷镜面微光倒影（西圣水盆畔微澜 + 东花园门廊露水微光；中央干燥猩红地毯已移除水渍，保留 rosePool 彩窗焦散与靴底接触阴影）
  const mirrorSpecs = [
    { x: -12.2, z: -2.55, rx: 0.78, rz: 0.68, color: 0x93c5fd, opacity: 0.30, ripples: false, seed: 23 },
    { x: 15.35, z: 0.40, rx: 1.15, rz: 0.85, color: 0xaad2f5, opacity: 0.26, ripples: true, seed: 37 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: ms.ripples,
      alwaysRipple: false,
      y: 0.0032,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    mirrorHandles.push(m);
  }

  // 3b. 已彻底清除旧版穿模横竖圆柱红毯铜棍（由 chapel.js 紧贴红毯扁平镶金边条负责收边，严禁金棍横穿双脚与家具）

  // 3c. 全场景接触阴影扎根（R9 统一压至 y = 0.004~0.0045，严格居彩光 0.003 之上、双靴影 0.016 之下，冷紫灰 #1e2436 柔滑羽化！）
  // 全部 10 根前后实心哥特簇柱接触阴影
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    addContactShadow(px, pz, 2.08, 2.08, 0.36, { shape: 'oval', y: 0.004 });
  }
  // 前景左右两段白色低矮雕花石栏（精确跨接 ±9.85..±14.6，冷紫灰 #1e2436，opacity 0.30，y = 0.004）
  [-12.225, 12.225].forEach((fx, fi) => {
    addContactShadow(fx, 4.35, 4.65, 0.78, 0.30, {
      shape: 'rect',
      y: 0.004,
      color: 0x1e2436,
      name: fi === 0 ? 'chapel_fg_rail_ao_L' : 'chapel_fg_rail_ao_R',
    });
  });

  // 4 排核桃木祈祷长椅主体落影 + 两端三叶端板底脚与跪垫支脚贴地 Contact AO
  [
    { x: -5.55, z: -3.55, len: 3.6 },
    { x: -5.55, z: -2.42, len: 3.6 },
    { x: 5.45, z: -3.55, len: 3.4 },
    { x: 5.45, z: -2.42, len: 3.4 },
  ].forEach((pew) => {
    addContactShadow(pew.x, pew.z - 0.06, pew.len + 0.55, 1.32, 0.34, { shape: 'rect', y: 0.004 });
    const endOff = pew.len * 0.5 - 0.04;
    addContactShadow(pew.x - endOff, pew.z + 0.02, 0.42, 0.90, 0.32, { shape: 'rect', y: 0.0044 });
    addContactShadow(pew.x + endOff, pew.z + 0.02, 0.42, 0.90, 0.32, { shape: 'rect', y: 0.0044 });
    [-pew.len * 0.36, 0, pew.len * 0.36].forEach((kx) => {
      addContactShadow(pew.x + kx, pew.z - 0.36, 0.28, 0.32, 0.28, { shape: 'oval', y: 0.0044 });
    });
  });

  // 圣坛两翼实墙柱旁双圣画架落地三脚接触阴影（精确同步 -8.35 / +8.15, -3.68 精修比例）
  [-8.35, 8.15].forEach((ex) => {
    addContactShadow(ex, -3.86, 1.24, 0.96, 0.34, { shape: 'oval', y: 0.0042 });
  });

  // 水晶祭坛三级基座、祭坛主台、左右多叉烛台（±2.68, -4.59）与百烛祈愿架（±1.10, -3.10）
  addContactShadow(0, -3.90, 7.65, 3.65, 0.36, { shape: 'rect', y: 0.004 });
  addContactShadow(0, -4.47, 3.92, 1.72, 0.34, { shape: 'rect', y: 0.664 });
  [-2.68, 2.68].forEach((cx) => {
    addContactShadow(cx, -4.59, 0.60, 0.60, 0.30, { shape: 'oval', y: 0.664 });
    addContactShadow(cx, -4.59, 0.74, 0.74, 0.30, { shape: 'oval', y: 0.444 });
  });
  [-1.10, 1.10].forEach((vx) => {
    addContactShadow(vx, -3.10, 1.46, 0.38, 0.30, { shape: 'rect', y: 0.444, rotY: 0 });
  });

  // 巨型黄铜管风琴底座与车削腿琴凳（精确同步 11.36, -3.14 / rotY -0.22 / scale 0.76, 0.74, 0.78）
  addContactShadow(11.36, -3.14, 4.76, 2.38, 0.38, { shape: 'rect', y: 0.004, rotY: -0.22 });
  addContactShadow(10.99, -1.60, 1.48, 0.70, 0.36, { shape: 'rect', y: 0.004, rotY: -0.22 });

  // 东西双侧哥特门廊柱脚（西门圣水盆底座 Contact AO 由 props.js westFont 统一提供 y=0.004 / #1e2436 / 0.30，避免重复叠脏）
  [-16.95, 16.95].forEach((dx) => {
    [-1.15, 1.95].forEach((dz) => {
      addContactShadow(dx, dz, 1.28, 0.96, 0.34, { shape: 'rect', y: 0.004 });
    });
  });

  // 主长毯两侧与后墙护墙板踢脚线柔和咬地影带
  for (let i = 0; i < 6; i++) {
    const sx = -13.0 + i * 5.2;
    addContactShadow(sx, -0.84, 5.6, 0.36, 0.24, { shape: 'rect', y: 0.0038 });
    addContactShadow(sx, 1.64, 5.6, 0.36, 0.24, { shape: 'rect', y: 0.0038 });
    addContactShadow(sx, -6.12, 5.8, 0.42, 0.26, { shape: 'rect', y: 0.0038 });
  }

  // =========================================================================
  // 帧更新（零每帧 GC：室内气流帷幕垂幡轻摆 + 拱沿冰晶吊饰微摇 + 微镜水波）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    for (let i = 0; i < fgPendants.length; i++) {
      const pd = fgPendants[i];
      pd.group.rotation.z = Math.sin(elapsed * 0.95 + pd.phase) * (0.02 + rawWind * 0.03);
      pd.group.rotation.y = elapsed * 0.35 + pd.phase;
    }

    for (let i = 0; i < mirrorHandles.length; i++) {
      mirrorHandles[i].update(elapsed, env);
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
