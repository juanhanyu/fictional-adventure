/**
 * js/world3d/layers/kitchen/near.js
 * 暖炉大厨房（kitchen）前景框景、中景建筑解积木化与地坪接地层精修
 *
 * 职责：
 * 1. 前景电影级框景（严格 z = 4.65 > walkBounds.maxZ + 0.5）：
 *    三跨暖雪瓷石斜角哥特厨廊拱柱（H.createExtrudedGothicArch）+ 上缘深橡木斜角桁架梁角
 *    + 皇家蓝金边垂坠帷幕（H.createDrapedFabricBanner）+ 左右拱角风干香草束，
 *    中央主跨净宽 10.6m、拱顶净高 7.15m，确保 hero/near/props/far 四机位零遮挡。
 * 2. 中景主建筑立面解积木化：
 *    三扇后墙高窗（含中央新增哥特拱窗）斜角石拱肋与窗台滴水线、红砖烤炉外圈斜角石拱护券与烟囱铁箍、
 *    worldTex.bumps.ashlar/walnut/iron/marble PBR 浮雕檐口齿饰、壁柱凹槽石肋与门廊青石修边。
 * 3. 地坪水镜与全覆盖接触阴影：
 *    水槽前与地窖石阶外缘 2 处克制 H.createWetPuddleMirror + 长毯低矮黄铜压边杆
 *    + 全部柱脚、墙根、烤炉、备餐长案、碗柜、水槽、柴堆、麻袋、木桶下方全覆盖 H.createContactShadowDecal。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'kitchen_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格置于 walkBounds.maxZ + 0.5 之外，并稳落于地板 z ∈ [-7.8, 10.2]
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 2.05, 4.65);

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
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享 PBR 微浮雕材质库（仅使用允许键：ashlar / walnut / iron / marble）
  // =========================================================================
  const mats = {
    ashlarWarm: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3dbd0,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.032,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.68,
      metalness: 0.05,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4cabd,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.038,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdad0c3,
      bumpMap: cloneRepeatMap(bumps.ashlar, 14, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(roughs.ashlar, 14, 1),
      roughness: 0.68,
      metalness: 0.05,
    })),
    darkSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52555d,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.028,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.78,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebe6dd,
      bumpMap: bumps.marble || null,
      bumpScale: 0.022,
      roughnessMap: roughs.marble || null,
      roughness: 0.34,
      metalness: 0.06,
    })),
    walnutBeam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1c,
      bumpMap: cloneRepeatMap(bumps.walnut, 3, 1),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(roughs.walnut, 3, 1),
      roughness: 0.66,
      metalness: 0.05,
    })),
    walnutCarved: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5e3b23,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.024,
      roughnessMap: roughs.walnut || null,
      roughness: 0.58,
      metalness: 0.06,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22262f,
      bumpMap: bumps.iron || null,
      bumpScale: 0.022,
      roughnessMap: roughs.iron || null,
      roughness: 0.44,
      metalness: 0.84,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9ad56,
      roughness: 0.28,
      metalness: 0.88,
    })),
    royalCrestBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649b8,
      roughness: 0.34,
      metalness: 0.16,
    })),
    herbSage: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b6e4a,
      roughness: 0.84,
    })),
    herbWheat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a356,
      roughness: 0.78,
    })),
    herbLavender: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e5c9c,
      roughness: 0.82,
    })),
    twineMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa48052,
      roughness: 0.92,
    })),
  };

  const swayingFabrics = [];
  const swayingHerbs = [];
  const puddles = [];

  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x1a1410 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级厨廊框景（z = 4.65，中央净宽 10.6m，四机位零遮挡）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'kitchen_near_foreground_arcade';
  group.add(fgGroup);

  // 三跨哥特暖石拱廊：中央主跨 width=10.6 (内缘 ±5.30)，左右翼跨 width=9.4 (中心 ±11.04，接缝 ±5.82)
  const frontArchSpecs = [
    { x: -11.04, width: 9.4 },
    { x: 0.0, width: 10.6 },
    { x: 11.04, width: 9.4 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 7.68,
      frameWidth: 0.52,
      depth: 0.52,
      springRatio: 0.64,
      color: 0xded4c6,
      accentColor: 0xd9a84e,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处（x = ±5.82）增设雪瓷石柱线脚、锻铁柱箍与上缘深橡木斜角桁架梁角
  const coupledPierXs = [-5.82, 5.82];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.92, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.26, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.4, 0.24, 0.84));
  const ironCollarGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.1, 0.78));
  const crestShieldGeo = tracker.geo(new THREE.OctahedronGeometry(0.2, 0));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marblePlinth);
    seamShaft.position.set(px, 2.46, frontArchZ);
    const seamBase = new THREE.Mesh(seamBaseGeo, mats.darkSlate);
    seamBase.position.set(px, 0.13, frontArchZ);
    const seamCap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    seamCap.position.set(px, 4.98, frontArchZ);
    const collarLow = new THREE.Mesh(ironCollarGeo, mats.wroughtIron);
    collarLow.position.set(px, 1.45, frontArchZ);
    const collarHigh = new THREE.Mesh(ironCollarGeo, mats.wroughtIron);
    collarHigh.position.set(px, 4.78, frontArchZ);
    const emblem = new THREE.Mesh(crestShieldGeo, mats.antiqueBrass);
    emblem.position.set(px, 6.72, frontArchZ + 0.38);
    emblem.scale.set(0.85, 1.32, 0.42);
    fgGroup.add(seamShaft, seamBase, seamCap, collarLow, collarHigh, emblem);

    // 上缘斜角深橡木桁架托臂（y = 6.35..7.25，向左右内侧 45° 斜撑，远离 props/far 视线核心）
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 1.45, 0.26)),
        mats.walnutBeam
      );
      brace.position.set(px + side * 0.72, 6.72, frontArchZ - 0.18);
      brace.rotation.z = side * 0.68;
      const bracket = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.3, 0.16, 0.3)),
        mats.wroughtIron
      );
      bracket.position.set(px + side * 0.42, 6.45, frontArchZ - 0.18);
      fgGroup.add(brace, bracket);
    });
  });

  // 前景顶部连续深橡木承重主梁与石雕檐带（y = 7.36..7.86，严丝合缝衔接到天花板 y=7.85）
  const fgOakHeader = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(33.2, 0.42, 0.62)),
    mats.walnutBeam
  );
  fgOakHeader.position.set(0, 7.64, frontArchZ);
  const fgStoneCornice = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(33.4, 0.18, 0.74)),
    mats.ashlarFrieze
  );
  fgStoneCornice.position.set(0, 7.38, frontArchZ);
  fgGroup.add(fgOakHeader, fgStoneCornice);

  // 前景左右公爵府皇家蓝金边垂坠帷幕（贴双联柱内缘 x = ±5.14，内缘退让至 ±4.72，不挡中央视野）
  const fgCurtains = [
    { x: -6.54, side: 1, phase: 0.6 },
    { x: -5.14, side: -1, phase: 1.5 },
    { x: 5.14, side: 1, phase: 2.4 },
    { x: 6.54, side: -1, phase: 3.3 },
  ];
  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16));
  const fgCurtainZ = frontArchZ - 0.48;

  fgCurtains.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.84,
      height: 4.86,
      primaryColor: '#1646a8',
      accentColor: '#e3be67',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.74, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tie = new THREE.Mesh(tieRingGeo, mats.antiqueBrass);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.18, 0.56, 1.0);
    tie.position.set(cc.x, 2.15, fgCurtainZ + 0.03);
    fgGroup.add(tie);
  });

  // 前景拱角悬垂风干香草与金黄麦穗束（多叶片纤细层次，避开圆锥占位感，吃足 HD-2D 移轴虚化）
  function createHangingHerbBundle(seedOffset) {
    const hg = new THREE.Group();
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6)), mats.twineMat);
    cord.position.y = -0.23;
    const knot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.016, 6, 12)), mats.twineMat);
    knot.rotation.x = Math.PI * 0.5;
    knot.position.y = -0.44;
    hg.add(cord, knot);

    const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.012, 0.68, 5));
    const leafGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.14, 0.012));
    const herbMats = [mats.herbSage, mats.herbWheat, mats.herbLavender];

    for (let s = 0; s < 9; s++) {
      const a = (s / 9) * Math.PI * 2 + seedOffset;
      const spread = 0.05 + (s % 3) * 0.035;
      const sprig = new THREE.Group();
      sprig.position.set(Math.cos(a) * spread, -0.44, Math.sin(a) * spread);
      sprig.rotation.set(Math.sin(a) * 0.24, a, -Math.cos(a) * 0.24);

      const st = new THREE.Mesh(stemGeo, mats.herbSage);
      st.position.y = -0.32;
      sprig.add(st);

      const lm = herbMats[s % herbMats.length];
      for (let k = 0; k < 4; k++) {
        const lf = new THREE.Mesh(leafGeo, lm);
        lf.position.set((k % 2 === 0 ? 1 : -1) * 0.032, -0.18 - k * 0.12, 0);
        lf.rotation.z = (k % 2 === 0 ? -0.42 : 0.42);
        sprig.add(lf);
      }
      hg.add(sprig);
    }
    return hg;
  }

  [
    { x: -4.82, y: 6.55, z: frontArchZ - 0.36, phase: 0.4 },
    { x: 4.82, y: 6.55, z: frontArchZ - 0.36, phase: 2.1 },
    { x: -6.78, y: 6.45, z: frontArchZ - 0.36, phase: 3.4 },
    { x: 6.78, y: 6.45, z: frontArchZ - 0.36, phase: 4.7 },
  ].forEach((hb) => {
    const bundle = createHangingHerbBundle(hb.phase);
    bundle.position.set(hb.x, hb.y, hb.z);
    fgGroup.add(bundle);
    swayingHerbs.push({ mesh: bundle, phase: hb.phase });
  });

  // =========================================================================
  // 2. R3 中景主建筑立面解积木化（三扇高窗斜角拱肋、烤炉拱券精雕、齿饰檐口与壁柱线脚）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'kitchen_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 后墙三扇高窗精雕斜角哥特石拱框与凹窗肋（z = -5.72，立体凌驾于窗洞之前）
  const upperWindowFrames = [
    { x: -11.1, y: 3.84, w: 2.86, h: 2.66, isCenter: false },
    { x: 1.8, y: 3.98, w: 3.28, h: 2.72, isCenter: true },
    { x: 8.2, y: 3.84, w: 2.86, h: 2.66, isCenter: false },
  ];

  upperWindowFrames.forEach((wf) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: wf.isCenter ? 0.22 : 0.18,
      depth: 0.2,
      springRatio: wf.isCenter ? 0.56 : 0.62,
      color: 0xe6dfd3,
      accentColor: 0xd9a84e,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, -5.72);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台滴水线 + 双侧锻铁窗台托架
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.68, 0.14, 0.44)),
      mats.ashlarTrim
    );
    sill.position.set(wf.x, wf.y - 0.06, -5.68);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.72, 0.036, 0.46)),
      mats.antiqueBrass
    );
    sillGold.position.set(wf.x, wf.y - 0.14, -5.67);
    midFacadeGroup.add(sill, sillGold);

    [-wf.w * 0.42, wf.w * 0.42].forEach((bx) => {
      const corbel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.12, 0.28, 0.32)),
        mats.wroughtIron
      );
      corbel.position.set(wf.x + bx, wf.y - 0.24, -5.74);
      corbel.rotation.x = 0.26;
      midFacadeGroup.add(corbel);
    });
  });

  // 2b. 红砖拱形烤炉解积木化精修（x = -4.5, z = -4.6）
  //     外围斜角石拱护券净宽 2.16m、拱顶 3.41m，精准环绕原红砖拱圈且严格位于黄铜测温表盘(y>=3.44)之下，
  //     同时 100% 避让 1.64m 铸铁炉门铰链开合与烤盘滑出！
  const ovenDetailGroup = new THREE.Group();
  ovenDetailGroup.position.set(-4.5, 0, -4.6);
  midFacadeGroup.add(ovenDetailGroup);

  const ovenOuterArch = H.createExtrudedGothicArch(tracker, {
    width: 2.16,
    height: 2.12,
    frameWidth: 0.2,
    depth: 0.22,
    springRatio: 0.44,
    color: 0xddd2c2,
    accentColor: 0xd9a84e,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  ovenOuterArch.position.set(0, 1.29, 1.04);
  ovenDetailGroup.add(ovenOuterArch);

  // 烤炉体左右角雕花 ashlar 石壁柱（衔接石台面 y=1.29 至烟囱檐口 y=4.08，消除方块棱角感）
  [-1.94, 1.94].forEach((cx) => {
    const cornerPil = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 2.78, 0.26)),
      mats.ashlarWarm
    );
    cornerPil.position.set(cx, 2.68, 1.06);
    const cornerCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.34)),
      mats.ashlarTrim
    );
    cornerCap.position.set(cx, 4.02, 1.08);
    ovenDetailGroup.add(cornerPil, cornerCap);
  });

  // 烤炉青石台板下方双侧雕花石托臂（corbels）与石砖倒角压线
  [-1.78, -0.96, 0.96, 1.78].forEach((cx) => {
    const corbel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.22, 0.34, 0.46)),
      mats.ashlarTrim
    );
    corbel.position.set(cx, 0.94, 1.26);
    ovenDetailGroup.add(corbel);
  });

  // 烤炉台面顶沿与烟囱腰线 PBR ashlar 棱角压条 + 锻铁抱箍 + 公爵府蓝金炉徽
  const mantelLedge = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.46, 0.16, 0.36)),
    mats.ashlarWarm
  );
  mantelLedge.position.set(0, 4.18, 1.18);
  const mantelBand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.48, 0.05, 0.38)),
    mats.wroughtIron
  );
  mantelBand.position.set(0, 4.08, 1.19);
  ovenDetailGroup.add(mantelLedge, mantelBand);

  // 烟囱双道锻铁加固抱箍与铆钉
  [5.72, 6.72].forEach((cy) => {
    const strap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.52, 0.11, 1.42)),
      mats.wroughtIron
    );
    strap.position.set(0, cy, -0.2);
    ovenDetailGroup.add(strap);
    [-0.56, 0, 0.56].forEach((rx) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), mats.antiqueBrass);
      bolt.position.set(rx, cy, 0.52);
      ovenDetailGroup.add(bolt);
    });
  });

  // 烟囱罩正面公爵府蓝金盾徽 + 炉檐锻铁汤勺挂杆
  const hoodCrestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.08, 0.38, 6)), mats.antiqueBrass);
  hoodCrestBack.rotation.x = Math.PI * 0.5;
  hoodCrestBack.position.set(0, 4.78, 0.72);
  const hoodCrestFace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.06, 0.32, 6)), mats.royalCrestBlue);
  hoodCrestFace.rotation.x = Math.PI * 0.5;
  hoodCrestFace.position.set(0, 4.78, 0.76);
  const ovenToolRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 8)), mats.wroughtIron);
  ovenToolRod.rotation.z = Math.PI * 0.5;
  ovenToolRod.position.set(1.38, 3.85, 1.24);
  ovenDetailGroup.add(hoodCrestBack, hoodCrestFace, ovenToolRod);

  // 2c. 后墙中檐（y=3.48）与顶檐（y=7.24）石雕齿饰（ashlar PBR 单批次 InstancedMesh）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.14, 0.16));
    const lowerXs = [];
    const upperXs = [];
    for (let dx = -15.4; dx <= 15.4; dx += 0.62) {
      // 避开烤炉与烟囱区间 x ∈ [-6.8, -2.2]
      if (dx > -6.8 && dx < -2.2) continue;
      lowerXs.push(dx);
      upperXs.push(dx);
    }
    const inst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, lowerXs.length + upperXs.length);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < lowerXs.length; i++) {
      dummy.position.set(lowerXs[i], 3.45, -5.78);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
    for (let i = 0; i < upperXs.length; i++) {
      dummy.position.set(upperXs[i], 7.18, -5.74);
      dummy.scale.set(1.1, 1.2, 1.15);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(inst);
  }

  // 2d. 后墙 6 根壁柱精雕凹槽石肋、大理石柱础压台与锻铁托箍
  const pilasterXs = [-14.2, -8.2, -1.6, 5.2, 11.2, 14.8];
  const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 6.45, 8));
  const plinthCollarGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.14, 0.84));
  const pilIronStrapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.09, 0.68));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.42, 0.56));

  pilasterXs.forEach((px) => {
    const ribL = new THREE.Mesh(fluteGeo, mats.ashlarWarm);
    ribL.position.set(px - 0.19, 3.72, -5.5);
    const ribR = new THREE.Mesh(fluteGeo, mats.ashlarWarm);
    ribR.position.set(px + 0.19, 3.72, -5.5);
    const plinth = new THREE.Mesh(plinthCollarGeo, mats.marblePlinth);
    plinth.position.set(px, 0.48, -5.76);
    const strap = new THREE.Mesh(pilIronStrapGeo, mats.wroughtIron);
    strap.position.set(px, 3.58, -5.78);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.walnutCarved);
    corbel.position.set(px, 6.95, -5.45);
    midFacadeGroup.add(ribL, ribR, plinth, strap, corbel);
  });

  // 2e. 左右三座出口门廊门槛倒角青石压条与黄铜护边（不挡行走通道，y <= 0.045）
  const thresholdSpecs = [
    { x: -15.32, z: -1.05, w: 0.52, d: 2.08 }, // 餐厅传菜拱门门槛
    { x: -15.32, z: 1.65, w: 0.52, d: 1.98 },  // 后廊门门槛
    { x: 15.22, z: 0.4, w: 0.64, d: 2.28 },    // 地窖石阶入口门槛
  ];
  thresholdSpecs.forEach((ts) => {
    const slab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ts.w, 0.042, ts.d)),
      mats.darkSlate
    );
    slab.position.set(ts.x, 0.021, ts.z);
    slab.receiveShadow = true;
    const brassStrip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.055, 0.048, ts.d - 0.08)),
      mats.antiqueBrass
    );
    brassStrip.position.set(ts.x + (ts.x < 0 ? ts.w * 0.45 : -ts.w * 0.45), 0.024, ts.z);
    midFacadeGroup.add(slab, brassStrip);
  });

  // =========================================================================
  // 3. R4 地坪克制擦拭水镜 + 长毯黄铜压毯杆 + 全覆盖接触阴影贴片
  // =========================================================================

  // 3a. 2 处克制擦拭/冷凝水镜（H.createWetPuddleMirror）
  const sinkPuddle = H.createWetPuddleMirror(tracker, {
    radiusX: 1.02,
    radiusZ: 0.54,
    color: 0x8db9e2,
    opacity: 0.58,
    seed: 19,
    ripples: true,
    alwaysRipple: true,
    y: 0.011,
  });
  sinkPuddle.position.set(-11.0, 0, -3.96);
  group.add(sinkPuddle);
  puddles.push(sinkPuddle);

  const cellarPuddle = H.createWetPuddleMirror(tracker, {
    radiusX: 0.84,
    radiusZ: 0.52,
    color: 0x7ab4e6,
    opacity: 0.52,
    seed: 43,
    ripples: true,
    alwaysRipple: false,
    y: 0.011,
  });
  cellarPuddle.position.set(12.85, 0, 0.38);
  group.add(cellarPuddle);
  puddles.push(cellarPuddle);

  // 3b. 红金长毯（x ∈ [-11.95, 11.55], z ∈ [-0.625, 1.725]）低矮黄铜压毯杆与地锚卡扣
  {
    const rodXs = [-11.6, -7.8, -4.0, -0.2, 3.6, 7.4, 11.2];
    const barGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.48, 8));
    barGeo.rotateX(Math.PI * 0.5);
    const clipGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.022, 0.1));
    const barInst = new THREE.InstancedMesh(barGeo, mats.antiqueBrass, rodXs.length);
    const clipInst = new THREE.InstancedMesh(clipGeo, mats.wroughtIron, rodXs.length * 2);
    const dummy = new THREE.Object3D();
    let ci = 0;
    for (let i = 0; i < rodXs.length; i++) {
      dummy.position.set(rodXs[i], 0.026, 0.55);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barInst.setMatrixAt(i, dummy.matrix);

      [-0.66, 1.76].forEach((cz) => {
        dummy.position.set(rodXs[i], 0.016, cz);
        dummy.updateMatrix();
        clipInst.setMatrixAt(ci++, dummy.matrix);
      });
    }
    barInst.instanceMatrix.needsUpdate = true;
    clipInst.instanceMatrix.needsUpdate = true;
    group.add(barInst, clipInst);
  }

  // 3c. 全场景柱脚、墙根、烤炉、备餐长案、碗柜、水槽、柴堆、麻袋、木桶接触阴影全覆盖
  // 后墙 6 壁柱底 & 后墙踢脚阴影带
  pilasterXs.forEach((px) => {
    addContactShadow(px, -5.56, 1.25, 1.05, 0.44, { shape: 'rect', y: 0.009 });
  });
  for (let i = 0; i < 6; i++) {
    const sx = -13.5 + i * 5.4;
    addContactShadow(sx, -5.65, 5.8, 0.56, 0.3, { shape: 'rect', y: 0.007 });
  }

  // 红砖烤炉整体基座（左右两支柱 + 储柴洞前缘）
  addContactShadow(-4.5, -4.45, 4.78, 3.18, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(-5.88, -4.42, 1.56, 2.65, 0.36, { shape: 'rect', y: 0.01 });
  addContactShadow(-3.12, -4.42, 1.56, 2.65, 0.36, { shape: 'rect', y: 0.01 });

  // 百年橡木备餐长案整体软影 + 6 根桌腿精确咬地影
  addContactShadow(1.8, -2.9, 6.55, 2.08, 0.44, { shape: 'rect', y: 0.008 });
  [-2.79, 0, 2.79].forEach((ox) => {
    [-0.71, 0.71].forEach((oz) => {
      addContactShadow(1.8 + ox, -2.9 + oz, 0.42, 0.42, 0.36, { shape: 'oval', y: 0.01 });
    });
  });

  // 右后方橡木餐具碗柜（10.6, -5.1）
  addContactShadow(10.6, -4.96, 3.85, 1.38, 0.46, { shape: 'rect', y: 0.009 });

  // 左后方石砌洗菜水槽（-11.0, -4.95）与红陶大水缸（-12.75, -4.80）
  addContactShadow(-11.0, -4.86, 2.86, 1.42, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.75, -4.8, 1.18, 1.18, 0.48, { shape: 'oval', y: 0.009 });

  // 松木柴堆铁架（-8.2, -3.85）
  addContactShadow(-8.2, -3.85, 1.72, 1.04, 0.46, { shape: 'rect', y: 0.009 });

  // 全部 5 只面粉麻袋
  [
    [-9.35, -3.55, 1.0],
    [-9.95, -3.05, 0.84],
    [7.35, -4.65, 1.04],
    [8.1, -4.4, 0.88],
    [11.1, 4.55, 0.82],
  ].forEach(([sx, sz, sc]) => {
    addContactShadow(sx, sz, 1.1 * sc, 1.02 * sc, 0.44, { shape: 'oval', y: 0.009 });
  });

  // 全部 3 只前景橡木桶
  [
    [-12.6, 4.15, 0.96],
    [-11.4, 4.6, 0.78],
    [12.2, 4.25, 0.94],
  ].forEach(([bx, bz, sc]) => {
    addContactShadow(bx, bz, 1.24 * sc, 1.24 * sc, 0.46, { shape: 'oval', y: 0.009 });
  });

  // 前景拱廊双联石柱与端柱底接触阴影
  [-16.26, -5.82, 5.82, 16.26].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.22, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 三座门廊门槛接地影与红金长毯四周柔边咬地阴影
  addContactShadow(-15.2, -1.05, 1.1, 2.35, 0.34, { shape: 'rect', y: 0.007 });
  addContactShadow(-15.2, 1.65, 1.1, 2.2, 0.34, { shape: 'rect', y: 0.007 });
  addContactShadow(15.1, 0.4, 1.25, 2.55, 0.38, { shape: 'rect', y: 0.007 });

  for (let i = 0; i < 4; i++) {
    const segX = -8.9 + i * 5.8;
    addContactShadow(segX, -0.68, 6.2, 0.36, 0.3, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 1.78, 6.2, 0.36, 0.3, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-12.05, 0.55, 0.52, 2.55, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(11.65, 0.55, 0.52, 2.55, 0.28, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4. 零每帧 GC 更新：室内微风吹拂前景帷幕、香草束与地坪水镜波纹
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < swayingFabrics.length; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < swayingHerbs.length; i++) {
      const hb = swayingHerbs[i];
      hb.mesh.rotation.z = Math.sin(elapsed * 1.15 + hb.phase) * (0.025 + rawWind * 0.02);
      hb.mesh.rotation.x = Math.cos(elapsed * 0.85 + hb.phase) * 0.015;
    }

    for (let i = 0; i < puddles.length; i++) {
      puddles[i].update(elapsed, env || null);
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingHerbs.length = 0;
    puddles.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
