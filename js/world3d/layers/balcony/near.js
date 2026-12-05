/**
 * js/world3d/layers/balcony/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 近景框景与中景建筑精修层（Near Layer · R2 / R3 / R4 / R7）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceNear(THREE, ctx, built)
 *   - 新增 PointLight = 0（预算全数留予 props.js 精工冰蓝星灯柱）
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z >= 3.42），中央 x ∈ [-4.9, +4.9] 全净空，
 *     确保 hero / near / props / far 四机位零遮挡且可行走区完全畅通
 *   - 对原场景花钵粗糙多面体低模花团实行可逆隐藏并于 dispose() 100% 复原，原位精换分层冰白月季花丛
 */

function hideChunkyUrnBlobs(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.visible || !obj.geometry) return;
    if (obj.geometry.type !== 'DodecahedronGeometry') return;
    obj.getWorldPosition(wp);
    // 仅隐藏栏杆 5 座石花盆顶部（z <= -2.65, y ∈ [1.45, 2.05]）与前翼 2 座花盆（|x| >= 13.6, z >= 2.85）的粗糙多面体花团
    const isPierUrnBlob = wp.z <= -2.65 && wp.y >= 1.45 && wp.y <= 2.05;
    const isFrontPotBlob = Math.abs(wp.x) >= 13.6 && wp.z >= 2.85 && wp.y <= 1.15;
    if (isPierUrnBlob || isFrontPotBlob) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.0,
    maxZ: 2.6,
  };
  const fgMinZ = Math.max(3.15, (walkBounds.maxZ || 2.6) + 0.55);

  const hiddenUrnBlobs = hideChunkyUrnBlobs(THREE, built);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全数归 tracker 托管释放）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.36,
      metalness: 0.08,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 1),
      roughness: 0.54,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202a3d,
      bumpMap: ironBump,
      bumpScale: 0.022,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.84,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c678,
      roughness: 0.24,
      metalness: 0.88,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf0ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.88,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3e34,
      roughness: 0.82,
      metalness: 0.04,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.24,
      roughness: 0.46,
      metalness: 0.04,
    })),
    frostBlueRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xaad4ff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.36,
      roughness: 0.42,
      metalness: 0.06,
    })),
    starBudGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 1.25,
      roughness: 0.18,
    })),
  };

  const swayingFabrics = [];
  const foliageClusters = [];
  const wetPuddles = [];
  const starCrystalFinials = [];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0e1729 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 精雕冰白/霜蓝月季簇辅助构建器（替代粗糙十二面体，零荧光粉）
  const petalOuterGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 6));
  const petalInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));
  function addSculptedMoonRoses(parent, cx, cy, cz, count = 6, spread = 0.20, seed = 1) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seed * 0.41;
      const r = spread * (0.35 + ((i * 37 + seed * 13) % 10) * 0.065);
      const rx = cx + Math.cos(a) * r;
      const rz = cz + Math.sin(a) * r;
      const ry = cy + (i % 3) * 0.042;
      const isBlue = i % 2 === 1;
      const outer = new THREE.Mesh(petalOuterGeo, isBlue ? mats.frostBlueRose : mats.whiteRose);
      outer.position.set(rx, ry, rz);
      outer.scale.set(1.12, 0.72, 1.12);
      const inner = new THREE.Mesh(petalInnerGeo, isBlue ? mats.whiteRose : mats.frostBlueRose);
      inner.position.set(rx, ry + 0.025, rz);
      inner.rotation.y = a;
      parent.add(outer, inner);
    }
  }

  // =========================================================================
  // R2. 前景电影级框景（严格位于 z > walkBounds.maxZ + 0.5，中央 x ∈ [-4.9, +4.9] 全净空）
  //     左右哥特拱角石柱 + 冰雕雪瓷栏柱墩 + 垂落夜光星藤花蔓 + 晚风冰丝银纱帷幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'balcony_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 左右前景哥特拱角石柱（内柱边缘精准落于 x = ±5.55, z = 3.42，完整框取 hero 与 far 边缘且零侵扰 near/props）
  const fgArchZ = Math.max(fgMinZ + 0.77, 3.92);
  const fgArchSpecs = [
    { side: -1, x: -8.65, z: fgArchZ, ry: 0.16 },
    { side: 1,  x: 8.65,  z: fgArchZ, ry: -0.16 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.4,
      frameWidth: 0.44,
      depth: 0.52,
      springRatio: 0.62,
      color: 0xeef5ff,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, sp.z);
    arch.rotation.y = sp.ry;

    // 柱肩冰晶菱饰与鎏金悬坠
    const innerPierX = -sp.side * (5.4 * 0.5 + 0.22);
    const crystalGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), mats.iceCrystal);
    crystalGem.scale.set(0.82, 1.55, 0.82);
    crystalGem.position.set(innerPierX, 5.48, 0.28);
    arch.add(crystalGem);
    starCrystalFinials.push({ mesh: crystalGem, phase: i * 1.9, baseY: 5.48 });

    fgGroup.add(arch);
  }

  // 2.2 左右前景冰雕雪瓷栏杆柱墩与铸铁雕花栏板（x ∈ [-13.6, -5.85] 与 [+5.85, +13.6]，z = 3.88）
  const fgPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.19, 0.78),
    new THREE.Vector2(0.25, 0.88),
    new THREE.Vector2(0.27, 0.96),
    new THREE.Vector2(0.16, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ];
  const fgPierGeo = tracker.geo(new THREE.LatheGeometry(fgPierProfile, 8));
  const fgCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
  const fgGoldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.018, 6, 16));
  fgGoldCollarGeo.rotateX(Math.PI * 0.5);

  const fgPierXs = [-13.6, -10.6, -5.85, 5.85, 10.6, 13.6];
  const fgRailZ = Math.max(fgMinZ + 0.72, 3.88);
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Mesh(fgPierGeo, mats.marbleRelief);
    pier.position.set(px, 0, fgRailZ);
    pier.rotation.y = Math.PI / 8;
    pier.castShadow = true;

    const collar = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collar.position.set(px, 0.88, fgRailZ);

    const crystal = new THREE.Mesh(fgCrystalGeo, mats.iceCrystal);
    crystal.scale.set(0.85, 1.65, 0.85);
    crystal.position.set(px, 1.24, fgRailZ);
    starCrystalFinials.push({ mesh: crystal, phase: i * 0.85, baseY: 1.24 });

    fgGroup.add(pier, collar, crystal);
    addContactShadow(px, fgRailZ, 0.82, 0.82, 0.42, { shape: 'oval' });
  }

  // 外翼冰雕铸铁花艺栏板（严格避开中央 [-5.85, +5.85]）
  const fgRailSpans = [
    { x0: -13.6, x1: -10.6 },
    { x0: -10.6, x1: -5.85 },
    { x0: 5.85,  x1: 10.6 },
    { x0: 10.6,  x1: 13.6 },
  ];
  const scrollRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 6, 16));
  const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.76, 6));
  for (let i = 0; i < fgRailSpans.length; i++) {
    const sp = fgRailSpans[i];
    const len = sp.x1 - sp.x0 - 0.36;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.09, 0.24)), mats.marbleRelief);
    topRail.position.set(midX, 0.90, fgRailZ);
    const botPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.12, 0.22)), mats.marblePlinth);
    botPlinth.position.set(midX, 0.06, fgRailZ);
    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.028, 0.18)), mats.champagneGold);
    goldFillet.position.set(midX, 0.96, fgRailZ);
    fgGroup.add(topRail, botPlinth, goldFillet);

    const segs = Math.max(3, Math.round(len / 0.72));
    for (let k = 0; k < segs; k++) {
      const sx = (sp.x0 + 0.22) + ((k + 0.5) / segs) * (sp.x1 - sp.x0 - 0.44);
      const ring = new THREE.Mesh(scrollRingGeo, mats.wroughtIron);
      ring.position.set(sx, 0.48, fgRailZ);
      const picket = new THREE.Mesh(picketGeo, mats.wroughtIron);
      picket.position.set(sx, 0.48, fgRailZ);
      fgGroup.add(ring, picket);
    }
  }

  // 2.3 前景左右攀柱夜光星藤 + 垂落冰蓝白月季花蔓（H.createLayeredFoliageCluster · 纯银白/冰蓝/夜翠色调）
  const fgStarBudGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  [-1, 1].forEach((side, sIdx) => {
    const anchorX = side * 5.65;
    const anchorZ = fgArchZ - 0.42;
    const stemPts = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const ang = t * Math.PI * 3.2 + (side > 0 ? Math.PI : 0);
      stemPts.push(new THREE.Vector3(
        anchorX + Math.cos(ang) * 0.24 - side * t * 0.28,
        0.55 + t * 5.95,
        anchorZ + Math.sin(ang) * 0.20
      ));
    }
    const vineCurve = new THREE.CatmullRomCurve3(stemPts);
    fgGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 24, 0.032, 6, false)), mats.vineStem));

    for (let k = 3; k <= 13; k += 2) {
      const p = stemPts[k];
      const bud = new THREE.Mesh(fgStarBudGeo, mats.starBudGlow);
      bud.position.set(p.x, p.y, p.z + 0.07);
      fgGroup.add(bud);
      if (k % 4 === 3) addSculptedMoonRoses(fgGroup, p.x, p.y, p.z + 0.05, 3, 0.14, k + sIdx * 9);
    }

    // 上角垂挂分层星藤与霜蓝月季枝蔓（严格外偏 |x| >= 5.0，绝不侵入中央主轴与 near/props 视野）
    const vineSpecs = [
      { x: side * 5.88, y: 6.48, z: fgArchZ - 0.30, style: 'frostBloom', w: 1.48, h: 2.30, color: 0xe6f3ff, seed: 811 + sIdx * 31 },
      { x: side * 6.75, y: 6.95, z: fgArchZ - 0.22, style: 'ivy',        w: 1.62, h: 2.15, color: 0xb8d9e8, seed: 823 + sIdx * 31 },
      { x: side * 7.75, y: 7.25, z: fgArchZ - 0.12, style: 'frostBloom', w: 1.82, h: 2.05, color: 0xdbeeff, seed: 839 + sIdx * 31 },
    ];
    for (let v = 0; v < vineSpecs.length; v++) {
      const vs = vineSpecs[v];
      const vine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: vs.style,
        width: vs.w,
        height: vs.h,
        depth: 0.45,
        layers: isSoftware ? 4 : 6,
        color: vs.color,
        swayAmp: 0.052,
        withShadow: false,
        seed: vs.seed,
      });
      vine.position.set(vs.x, vs.y, vs.z);
      fgGroup.add(vine);
      foliageClusters.push(vine);
    }
  });

  // 2.4 前景晚风冰丝银纱束腰帷幔（H.createDrapedFabricBanner · 内缘与挂杆均稳居 |x| >= 4.95，柔和虚化取景框）
  const curtainZ = fgArchZ - 0.28;
  [-1, 1].forEach((side, idx) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.84,
      height: 4.85,
      primaryColor: '#c6dff8',
      accentColor: '#e6c678',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(side * 5.58, 3.02, curtainZ);
    curtain.rotation.y = -side * 0.16;
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.84;
    }
    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: 0.9 + idx * 2.1, windScale: 0.85 });

    // 束腰香槟金丝绳环
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16)), mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.25, 0.56, 1.0);
    tie.position.set(side * 5.58, 2.38, curtainZ + 0.04);
    fgGroup.add(tie);

    // 上角拱肩斜挂冰纱垂幔
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.52,
      height: 0.72,
      primaryColor: '#1b479e',
      accentColor: '#e6c678',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.08,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(side * 6.38, 6.72, curtainZ + 0.06);
    swag.rotation.z = side * 0.36;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: 2.4 + idx * 1.7, windScale: 0.55 });
  });

  // =========================================================================
  // R3. 中景建筑立面解积木化（三座石拱门 + 双出口建筑立面 + 宝瓶柱帽/齿饰/铸铁栏板）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'balcony_near_midground_architecture';
  group.add(midGroup);

  // 3.1 为三座星藤石拱门加装斜角尖拱哥特石拱框（H.createExtrudedGothicArch）
  const mainArchOverlays = [
    { x: 0.0,  w: 4.66, h: 7.42, fw: 0.34, d: 0.56, spring: 0.65 },
    { x: -8.4, w: 3.56, h: 6.38, fw: 0.30, d: 0.50, spring: 0.66 },
    { x: 8.4,  w: 3.56, h: 6.38, fw: 0.30, d: 0.50, spring: 0.66 },
  ];
  for (let i = 0; i < mainArchOverlays.length; i++) {
    const ao = mainArchOverlays[i];
    const gArch = H.createExtrudedGothicArch(tracker, {
      width: ao.w,
      height: ao.h,
      frameWidth: ao.fw,
      depth: ao.d,
      springRatio: ao.spring,
      color: 0xeaf3fe,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    gArch.position.set(ao.x, 0, -2.88);
    midGroup.add(gArch);

    // 拱门双柱柱头外侧加装精致冰晶星芒石雕托耳
    const halfSpan = ao.w * 0.5 + ao.fw * 0.5;
    [-halfSpan, halfSpan].forEach((sx) => {
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.24, 0.72)), mats.ashlarTrim);
      corbel.position.set(ao.x + sx, ao.h * ao.spring - 0.14, -2.88);
      midGroup.add(corbel);
    });
  }

  // 3.2 左右双出口建筑立面哥特石框、窗花肋与大理石浮雕护墙板精修
  const exitFacades = [
    { x: -15.22, rotY: Math.PI * 0.5, isStudy: false },
    { x: 15.22,  rotY: -Math.PI * 0.5, isStudy: true },
  ];
  const dadoFrameGeo = tracker.geo(new THREE.BoxGeometry(1.12, 2.35, 0.08));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(0.92, 2.12, 0.10));
  const doorDentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));

  for (let i = 0; i < exitFacades.length; i++) {
    const ef = exitFacades[i];
    const fg = new THREE.Group();
    fg.position.set(ef.x, 0, 0.6);
    fg.rotation.y = ef.rotY;
    midGroup.add(fg);

    // 出口门洞斜角哥特尖拱石框
    const portalArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.34,
      frameWidth: 0.28,
      depth: 0.36,
      springRatio: 0.66,
      color: 0xeaf2fc,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    portalArch.position.set(0, 0, 0.06);
    fg.add(portalArch);

    // 门框左右两侧大理石微浮雕壁板（消除素平板感）
    [-1.88, 1.88].forEach((ox) => {
      const outer = new THREE.Mesh(dadoFrameGeo, mats.marblePlinth);
      outer.position.set(ox, 1.65, -0.02);
      const inner = new THREE.Mesh(dadoInnerGeo, mats.marbleRelief);
      inner.position.set(ox, 1.65, 0.0);
      const pin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.champagneGold);
      pin.position.set(ox, 2.58, 0.06);
      fg.add(outer, inner, pin);
    });

    // 檐口下排哥特石雕齿饰
    for (let dx = -1.95; dx <= 1.96; dx += 0.39) {
      const dent = new THREE.Mesh(doorDentilGeo, mats.ashlarDentil);
      dent.position.set(dx, 5.58, 0.24);
      fg.add(dent);
    }

    // 右出口书房落地彩窗增加手锻铸铁放射状门楣窗肋
    if (ef.isStudy) {
      for (let r = 1; r <= 5; r++) {
        const ang = (r / 6) * Math.PI;
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 6)), mats.wroughtIron);
        rib.position.set(Math.cos(ang) * 0.56, 4.2 + Math.sin(ang) * 0.56, -0.14);
        rib.rotation.z = ang - Math.PI * 0.5;
        fg.add(rib);
      }
      const fanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.022, 6, 18, Math.PI)), mats.wroughtIron);
      fanRing.position.set(0, 4.2, -0.14);
      fg.add(fanRing);
    }

    // 出口石阶雪瓷斜切压边与香槟金防滑嵌条（R4）
    const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.92, 0.045, 0.94)), mats.marbleRelief);
    stepTrim.position.set(0, 0.145, 0.18);
    const stepGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.94, 0.025, 0.05)), mats.champagneGold);
    stepGold.position.set(0, 0.155, 0.64);
    fg.add(stepTrim, stepGold);
  }

  // 3.3 宝瓶石栏 9 座方墩 PBR 大理石浮雕柱帽、基座线脚、鎏金星徽 + 精换分层白月季花丛
  const pierXs = [-15.6, -12, -8, -4, 0, 4, 8, 12, 15.6];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.16, 0.68));
  const pierCrownGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.09, 0.72));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.045, 0.60));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const baseCollar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -3.1);
    const crown = new THREE.Mesh(pierCrownGeo, mats.marbleRelief);
    crown.position.set(px, 1.24, -3.1);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 1.11, -3.1);
    const boss = new THREE.Mesh(pierBossGeo, mats.champagneGold);
    boss.scale.set(1.0, 1.0, 0.35);
    boss.position.set(px, 0.64, -2.81);
    midGroup.add(baseCollar, crown, goldBand, boss);

    // 原花盆顶部精换分层冰白/霜蓝月季簇（替换粗糙 DodecahedronGeometry）
    if (i % 2 === 0) {
      const urnFlora = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.62,
        height: 0.44,
        depth: 0.62,
        layers: isSoftware ? 4 : 6,
        color: 0xeef6ff,
        swayAmp: 0.022,
        withShadow: false,
        seed: 511 + i * 17,
      });
      urnFlora.position.set(px, 1.58, -3.1);
      midGroup.add(urnFlora);
      foliageClusters.push(urnFlora);
      addSculptedMoonRoses(midGroup, px, 1.72, -3.1, 6, 0.20, 41 + i * 7);
    } else {
      // 石球底座镶金颈环
      const orbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 6, 16)), mats.champagneGold);
      orbRing.rotation.x = Math.PI * 0.5;
      orbRing.position.set(px, 1.38, -3.1);
      midGroup.add(orbRing);
    }
  }

  // 前翼 2 座低矮月季石盆同步精换高精分层冰白月季（±14.4, z = 3.25）
  [-14.4, 14.4].forEach((fx, idx) => {
    const potFlora = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.88,
      height: 0.56,
      depth: 0.88,
      layers: isSoftware ? 5 : 7,
      color: 0xeef6ff,
      swayAmp: 0.026,
      withShadow: false,
      seed: 601 + idx * 19,
    });
    potFlora.position.set(fx, 0.54, 3.25);
    midGroup.add(potFlora);
    foliageClusters.push(potFlora);
    addSculptedMoonRoses(midGroup, fx, 0.72, 3.25, 8, 0.28, 73 + idx * 11);

    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.024, 8, 20)), mats.champagneGold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(fx, 0.55, 3.25);
    midGroup.add(potRim);
  });

  // 3.4 露台后沿挑檐石雕齿饰（InstancedMesh 52 枚）与栏杆背后铸铁花艺镂空栏板
  {
    const dentGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentCount = 52;
    const dentInst = new THREE.InstancedMesh(dentGeo, mats.ashlarDentil, dentCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentCount; i++) {
      const dx = -15.3 + (i / (dentCount - 1)) * 30.6;
      dummy.position.set(dx, -0.24, -3.62);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentInst.setMatrixAt(i, dummy.matrix);
    }
    dentInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentInst);

    // 铸铁星纹花艺栏板嵌于宝瓶柱外侧（z = -3.26），立体强化栏杆通透层次
    const filigreeRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 6, 16));
    const filigreeStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
    const ringCoords = [];
    for (let seg = 0; seg < pierXs.length - 1; seg++) {
      const x0 = pierXs[seg] + 0.65;
      const x1 = pierXs[seg + 1] - 0.65;
      const n = Math.max(3, Math.floor((x1 - x0) / 0.78));
      for (let k = 0; k < n; k++) {
        ringCoords.push(x0 + ((k + 0.5) / n) * (x1 - x0));
      }
    }
    const fRingInst = new THREE.InstancedMesh(filigreeRingGeo, mats.wroughtIron, ringCoords.length);
    const fStarInst = new THREE.InstancedMesh(filigreeStarGeo, mats.champagneGold, ringCoords.length);
    for (let i = 0; i < ringCoords.length; i++) {
      dummy.position.set(ringCoords[i], 0.58, -3.26);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1.15, 1);
      dummy.updateMatrix();
      fRingInst.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(1, 1, 0.35);
      dummy.updateMatrix();
      fStarInst.setMatrixAt(i, dummy.matrix);
    }
    fRingInst.instanceMatrix.needsUpdate = true;
    fStarInst.instanceMatrix.needsUpdate = true;
    midGroup.add(fRingInst, fStarInst);
  }

  // =========================================================================
  // R4. 雨露月光水镜（H.createWetPuddleMirror）、中央罗盘石嵌边与全场景接触阴影贴片
  // =========================================================================

  // 4.1 中央观星罗盘雪瓷大理石嵌边环（消除贴片感，高度仅 0.018m 绝不绊脚）
  const compassFrameRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.24, 0.028, 8, 48)),
    mats.champagneGold
  );
  compassFrameRing.rotation.x = Math.PI * 0.5;
  compassFrameRing.position.set(0, 0.015, 0.15);
  const compassOuterStone = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.25, 2.42, 48)),
    mats.marblePlinth
  );
  compassOuterStone.rotation.x = -Math.PI * 0.5;
  compassOuterStone.position.set(0, 0.010, 0.15);
  group.add(compassFrameRing, compassOuterStone);

  // 4.2 露台边缘 4 处雅致夜露月光水镜（映照银月星芒与暖金灯影，严格避开中央罗盘）
  const puddleSpecs = [
    { x: -2.95, z: 1.05, rx: 1.18, rz: 0.66, col: 0x99c8f5, op: 0.66, always: true,  seed: 101 },
    { x: 3.15,  z: 1.08, rx: 1.12, rz: 0.64, col: 0xa6d0fa, op: 0.64, always: true,  seed: 202 },
    { x: -7.95, z: -1.62, rx: 1.42, rz: 0.74, col: 0x8ab8eb, op: 0.62, always: false, seed: 303 },
    { x: 8.65,  z: -1.88, rx: 1.32, rz: 0.70, col: 0x93c5fd, op: 0.60, always: false, seed: 404 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      ripples: true,
      alwaysRipple: ps.always,
      y: 0.011,
      seed: ps.seed,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    wetPuddles.push(puddle);
  }

  // 4.3 全场景既有柱脚、栏杆墩、望远镜、茶桌椅、星灯架、宫灯与花盆接触阴影贴片（彻底消除悬浮感）
  // 三座星藤石拱门 6 处双柱基座
  [-10.25, -6.55, -2.4, 2.4, 6.55, 10.25].forEach((ax) => {
    addContactShadow(ax, -2.84, 1.38, 1.24, 0.44, { shape: 'rect' });
  });
  // 后沿 9 座宝瓶石墩与连续栏杆底槛柔和阴影带
  pierXs.forEach((px) => {
    addContactShadow(px, -3.0, 1.05, 0.88, 0.38, { shape: 'rect' });
  });
  for (let sx = -12.0; sx <= 12.01; sx += 6.0) {
    addContactShadow(sx, -2.92, 6.4, 0.48, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 左右双出口石阶与门柱
  addContactShadow(-14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  addContactShadow(14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  // 主黄铜天文望远镜三脚架与星图小圆桌
  addContactShadow(-3.8, -1.95, 1.65, 1.65, 0.44, { shape: 'oval' });
  addContactShadow(-5.25, -1.85, 0.96, 0.96, 0.40, { shape: 'oval' });
  // 既有铸铁茶桌、两把铸铁茶椅与星灯悬臂柱脚
  addContactShadow(4.6, -1.55, 1.82, 1.82, 0.44, { shape: 'oval' });
  addContactShadow(3.48, -1.41, 0.88, 0.88, 0.38, { shape: 'oval' });
  addContactShadow(5.72, -1.41, 0.88, 0.88, 0.38, { shape: 'oval' });
  addContactShadow(5.55, -2.6, 0.72, 0.72, 0.40, { shape: 'oval' });
  // 左右前景铁艺双头宫灯与月季石盆
  [-12.2, 12.2].forEach((lx) => addContactShadow(lx, 2.9, 1.15, 1.15, 0.42, { shape: 'oval' }));
  [-14.4, 14.4].forEach((fx) => addContactShadow(fx, 3.25, 1.25, 1.25, 0.44, { shape: 'oval' }));

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const breezeEnv = { windStrength: 0.25 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const night = e.nightFactor ?? 1;

    // 1. 晚风拂动前景冰丝银纱帷幔（软渲染环境隔帧分批更新）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      breezeEnv.windStrength = (0.24 + wind * 0.65) * item.windScale;
      item.handle.update(elapsed + item.phase, breezeEnv);
    }

    // 2. 前景垂落星藤与花钵冰白月季微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(elapsed + i * 0.55, e);
    }

    // 3. 冰晶柱顶星芒柔光呼吸
    mats.iceCrystal.emissiveIntensity = 0.26 + night * 0.38 + Math.sin(elapsed * 1.9) * 0.08;
    for (let i = 0; i < starCrystalFinials.length; i++) {
      const sc = starCrystalFinials[i];
      sc.mesh.rotation.y = elapsed * 0.45 + sc.phase;
    }

    // 4. 月光水镜微波泛辉与雨滴涟漪
    for (let i = 0; i < wetPuddles.length; i++) {
      wetPuddles[i].update(elapsed + i * 0.6, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenUrnBlobs.length; i++) {
      const item = hiddenUrnBlobs[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenUrnBlobs.length = 0;
    swayingFabrics.length = 0;
    foliageClusters.length = 0;
    wetPuddles.length = 0;
    starCrystalFinials.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
