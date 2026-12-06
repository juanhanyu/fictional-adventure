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
    forgedSlateIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      bumpMap: bumps.iron || null,
      bumpScale: 0.02,
      roughnessMap: roughs.iron || null,
      roughness: 0.42,
      metalness: 0.78,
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
      pillarBases: false,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处（x = ±5.82）增设雪瓷石柱线脚、古典三阶收分石线脚柱头与青灰锻铁铆钉柱箍（总宽 1.28m，上下阶梯递进零缝隙）
  const coupledPierXs = [-5.82, 5.82];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.84, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamBaseStepGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.10, 0.76));
  const seamCapLowGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.060, 0.76));
  const seamCapGoldGeo = tracker.geo(new THREE.BoxGeometry(1.23, 0.022, 0.78));
  const seamCapMidGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.062, 0.80));
  const seamCapTopGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.068, 0.84));
  const seamCapTopGoldGeo = tracker.geo(new THREE.BoxGeometry(1.29, 0.016, 0.85));
  const ironCollarGeo = tracker.geo(new THREE.BoxGeometry(1.19, 0.064, 0.74));
  const collarRivetGeo = tracker.geo(new THREE.SphereGeometry(0.019, 7, 6));
  const crestShieldGeo = tracker.geo(new THREE.OctahedronGeometry(0.2, 0));
  const seamSpandrelGeo = tracker.geo(new THREE.BoxGeometry(0.66, 2.30, 0.70));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marblePlinth);
    seamShaft.position.set(px, 2.42, frontArchZ);
    const seamSpandrel = new THREE.Mesh(seamSpandrelGeo, mats.ashlarWarm);
    seamSpandrel.position.set(px, 6.19, frontArchZ);
    const seamBase = new THREE.Mesh(seamBaseGeo, mats.darkSlate);
    seamBase.position.set(px, 0.12, frontArchZ);
    const seamBaseStep = new THREE.Mesh(seamBaseStepGeo, mats.ashlarTrim);
    seamBaseStep.position.set(px, 0.29, frontArchZ);
    const seamCapLow = new THREE.Mesh(seamCapLowGeo, mats.ashlarWarm);
    seamCapLow.position.set(px, 4.850, frontArchZ);
    const seamCapGold = new THREE.Mesh(seamCapGoldGeo, mats.antiqueBrass);
    seamCapGold.position.set(px, 4.890, frontArchZ);
    const seamCapMid = new THREE.Mesh(seamCapMidGeo, mats.marblePlinth);
    seamCapMid.position.set(px, 4.931, frontArchZ);
    const seamCapTop = new THREE.Mesh(seamCapTopGeo, mats.ashlarTrim);
    seamCapTop.position.set(px, 4.995, frontArchZ);
    const seamCapTopGold = new THREE.Mesh(seamCapTopGoldGeo, mats.antiqueBrass);
    seamCapTopGold.position.set(px, 5.036, frontArchZ);
    const collarLow = new THREE.Mesh(ironCollarGeo, mats.forgedSlateIron);
    collarLow.position.set(px, 1.45, frontArchZ);
    const collarHigh = new THREE.Mesh(ironCollarGeo, mats.forgedSlateIron);
    collarHigh.position.set(px, 4.79, frontArchZ);
    const emblem = new THREE.Mesh(crestShieldGeo, mats.antiqueBrass);
    emblem.position.set(px, 6.72, frontArchZ + 0.38);
    emblem.scale.set(0.85, 1.32, 0.42);
    fgGroup.add(
      seamShaft, seamSpandrel, seamBase, seamBaseStep, seamCapLow, seamCapGold, seamCapMid, seamCapTop, seamCapTopGold,
      collarLow, collarHigh, emblem
    );

    // 锻铁箍前缘黄铜圆头铆钉
    [1.45, 4.79].forEach((cy) => {
      [-0.42, 0, 0.42].forEach((rx) => {
        const rv = new THREE.Mesh(collarRivetGeo, mats.antiqueBrass);
        rv.position.set(px + rx, cy, frontArchZ + 0.374);
        fgGroup.add(rv);
      });
    });

    // 上缘斜角深橡木桁架托臂（修正 rotZ = -side * 0.68：下端咬合拱肩立柱，上端咬合 fgStoneCornice 过梁）
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 1.45, 0.26)),
        mats.walnutBeam
      );
      brace.position.set(px + side * 0.72, 6.74, frontArchZ - 0.18);
      brace.rotation.z = -side * 0.68;
      const bracket = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.3, 0.14, 0.3)),
        mats.forgedSlateIron
      );
      bracket.position.set(px + side * 0.38, 6.28, frontArchZ - 0.18);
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

  // （已彻底移除贴柱穿模的违和前景蓝帷幕，让雪瓷石拱廊 + 青灰铆钉锻铁柱箍清爽通透！）

  // 前景拱角悬垂风干香草与金黄麦穗束（实体锻铁吊钩精准铆接于深橡木斜角梁托，零悬空！）
  function createHangingHerbBundle(seedOffset) {
    const hg = new THREE.Group();
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 6, 10)), mats.wroughtIron);
    hook.position.y = -0.01;
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6)), mats.twineMat);
    cord.position.y = -0.23;
    const knot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.016, 6, 12)), mats.twineMat);
    knot.rotation.x = Math.PI * 0.5;
    knot.position.y = -0.44;
    hg.add(hook, cord, knot);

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
    { x: -5.12, y: 6.58, z: frontArchZ - 0.18, phase: 0.4 },
    { x: 5.12, y: 6.58, z: frontArchZ - 0.18, phase: 2.1 },
    { x: -6.52, y: 6.58, z: frontArchZ - 0.18, phase: 3.4 },
    { x: 6.52, y: 6.58, z: frontArchZ - 0.18, phase: 4.7 },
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
  //     外移为贴靠烤炉正面砖墙(z=1.075..1.11)的同心半圆石护券，内径 1.27m 严避拱脚石(±1.25)与护拱线脚(r=1.212)，
  //     外径 1.40m 严避石雕 S 托臂(y>=3.26)与黄铜测温表盘(y>=3.38)，彻底消除切穿烤炉拱石与重影穿模！
  const ovenDetailGroup = new THREE.Group();
  ovenDetailGroup.position.set(-4.5, 0, -4.6);
  midFacadeGroup.add(ovenDetailGroup);

  const ovenOuterArch = new THREE.Group();
  ovenOuterArch.position.set(0, 0, 1.12);
  {
    const archCenterY = 2.18;
    const baseY = 1.29;
    const rIn = 1.27;
    const rOut = 1.40;
    const stopAngle = (71 * Math.PI) / 180;
    const segs = 22;
    [-1, 1].forEach((side) => {
      const sShape = new THREE.Shape();
      sShape.moveTo(side * rIn, baseY);
      sShape.lineTo(side * rOut, baseY);
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * stopAngle;
        sShape.lineTo(side * rOut * Math.cos(th), archCenterY + rOut * Math.sin(th));
      }
      for (let i = segs; i >= 0; i--) {
        const th = (i / segs) * stopAngle;
        sShape.lineTo(side * rIn * Math.cos(th), archCenterY + rIn * Math.sin(th));
      }
      sShape.closePath();
      const wingGeo = tracker.geo(new THREE.ExtrudeGeometry(sShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.010,
        bevelSegments: 2,
      }));
      wingGeo.translate(0, 0, -0.04);
      const wingMesh = new THREE.Mesh(wingGeo, mats.ashlarWarm);
      ovenOuterArch.add(wingMesh);

      // 护券末端黄铜饰扣与基脚小石础（贴合炉台面 y=1.29 与表盘两侧）
      const rMid = (rIn + rOut) * 0.5;
      const tipBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), mats.antiqueBrass);
      tipBoss.scale.set(1.0, 1.0, 0.55);
      tipBoss.position.set(side * rMid * Math.cos(stopAngle), archCenterY + rMid * Math.sin(stopAngle), 0.048);
      const footPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.12)), mats.ashlarTrim);
      footPlinth.position.set(side * rMid, baseY + 0.05, 0.01);
      ovenOuterArch.add(tipBoss, footPlinth);
    });
  }
  ovenDetailGroup.add(ovenOuterArch);

  // 烤炉体左右外缘薄倒角石灰岩贴面隅石已由 scenes/kitchen.js 统一精雕（外凸 <= 0.05m），此处移除冗余厚方柱杜绝穿模叠影！

  // 烤炉青石台板下方双侧精雕阶梯斜切石牛腿（收束至外侧石墩 x = ±1.44，100% 避让储柴洞扁弧石拱与隅石！）
  const hearthCorbelShape = new THREE.Shape();
  hearthCorbelShape.moveTo(0, 0);
  hearthCorbelShape.lineTo(0, -0.34);
  hearthCorbelShape.lineTo(0.08, -0.34);
  hearthCorbelShape.lineTo(0.15, -0.22);
  hearthCorbelShape.lineTo(0.24, -0.14);
  hearthCorbelShape.lineTo(0.30, -0.05);
  hearthCorbelShape.lineTo(0.30, 0);
  hearthCorbelShape.closePath();
  const hearthCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(hearthCorbelShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  hearthCorbelGeo.translate(0, 0, -0.10);
  [-1.44, 1.44].forEach((cx) => {
    const corbel = new THREE.Mesh(hearthCorbelGeo, mats.ashlarTrim);
    corbel.rotation.y = -Math.PI * 0.5;
    corbel.position.set(cx, 1.03, 1.15);
    ovenDetailGroup.add(corbel);
  });

  // 烤炉主檐梁（mantelBeam / mantelStoneLip / mantelIronBand）已由 scenes/kitchen.js 统一构建，此处清除共面重影压条杜绝 Z-fighting

  // 烟囱双道青灰锻铁扁箍与黄铜铆钉（稳落于红砖烟囱井 y ∈ [6.20, 7.85]，与烟罩顶箍零重叠）
  [6.48, 7.18].forEach((cy) => {
    const strap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.52, 0.078, 1.42)),
      mats.forgedSlateIron
    );
    strap.position.set(0, cy, -0.18);
    ovenDetailGroup.add(strap);
    [-0.54, 0, 0.54].forEach((rx) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 6, 6)), mats.antiqueBrass);
      bolt.position.set(rx, cy, 0.54);
      ovenDetailGroup.add(bolt);
    });
  });

  // 烟囱盾徽两侧单条连续 11 控制点巴洛克 S 形黄铜卷草涡卷（严格 x -> -x 镜像、严贴烟罩倾角斜面，100% 连体零浮空！）
  const hoodSlopeZ = (y) => 1.07 + (5.14 - y) * Math.tan(0.39);
  const scrollCtrlPts = [
    [0.31, 5.20],
    [0.42, 5.28],
    [0.58, 5.34],
    [0.74, 5.28],
    [0.82, 5.16],
    [0.76, 5.03],
    [0.64, 4.96],
    [0.53, 5.00],
    [0.50, 5.09],
    [0.58, 5.15],
    [0.65, 5.09],
  ];
  const scrollTipCapGeo = tracker.geo(new THREE.SphereGeometry(0.023, 8, 8));
  [-1, 1].forEach((side) => {
    const pts = scrollCtrlPts.map(([ax, y]) => new THREE.Vector3(side * ax, y, hoodSlopeZ(y)));
    const wingCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const wing = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(wingCurve, 38, 0.020, 8, false)),
      mats.antiqueBrass
    );
    const tipCap = new THREE.Mesh(scrollTipCapGeo, mats.antiqueBrass);
    tipCap.position.copy(pts[pts.length - 1]);
    ovenDetailGroup.add(wing, tipCap);
  });

  // 烤炉右侧砖壁实体挂杆（严密锚入砖壁外表面 x=1.94 零悬空，烤铲与火钳柄长精准收至底缘 y>=1.50，距下方青石炉台 1.29 净距 21cm 零碰撞！）
  const sideToolRack = new THREE.Group();
  sideToolRack.position.set(1.94, 2.74, -0.10);
  const ovenToolRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.04, 8)), mats.wroughtIron);
  ovenToolRod.rotation.x = Math.PI * 0.5;
  ovenToolRod.position.x = 0.11;
  [-0.44, 0.44].forEach((bz) => {
    const brk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.052, 0.052)), mats.wroughtIron);
    brk.position.set(0.055, 0, bz);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 6, 6)), mats.antiqueBrass);
    rivet.position.set(0.125, 0, bz);
    sideToolRack.add(brk, rivet);
  });
  // 挂具 1：铜箍长柄木烤铲（z = -0.26，底缘 y = 2.74 - 1.24 = 1.50 > 1.29！）
  const shovelGrp = new THREE.Group();
  shovelGrp.position.set(0.11, -0.02, -0.26);
  const shHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.007, 6, 10)), mats.antiqueBrass);
  const shShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.92, 8)), mats.walnutCarved);
  shShaft.position.y = -0.49;
  const shCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.045, 8)), mats.antiqueBrass);
  shCollar.position.y = -0.95;
  const shBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.26, 0.21)), mats.wroughtIron);
  shBlade.position.y = -1.09;
  shovelGrp.add(shHook, shShaft, shCollar, shBlade);
  // 挂具 2：双叉锻铁碳火钳（z = +0.18，底缘 y = 2.74 - 0.98 = 1.76）
  const tongsGrp = new THREE.Group();
  tongsGrp.position.set(0.11, -0.02, 0.18);
  const tgRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 10)), mats.antiqueBrass);
  [-0.042, 0.042].forEach((tz) => {
    const tine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.92, 6)), mats.wroughtIron);
    tine.position.set(0, -0.49, tz);
    tine.rotation.x = tz > 0 ? -0.045 : 0.045;
    tongsGrp.add(tine);
  });
  tongsGrp.add(tgRing);
  sideToolRack.add(ovenToolRod, shovelGrp, tongsGrp);
  ovenDetailGroup.add(sideToolRack);

  // 2c. 后墙顶部连续浅暖石檐口线脚 + 紧贴檐底的精致象牙齿饰（彻底删除 y=3.74 浮空碎块与右窗旁孤立小白块！）
  const pilasterXs = [-14.2, -8.2, -1.6, 5.2, 11.2, 14.8];
  {
    // 连续石雕顶檐横线脚（分段避开烤炉烟囱井 x ∈ [-5.32, -3.68]，稳稳托住上方全部齿饰）
    [
      [-16.1, -5.32],
      [-3.68, 16.1],
    ].forEach(([x0, x1]) => {
      const w = x1 - x0;
      const xc = (x0 + x1) * 0.5;
      const crownLedge = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(w, 0.15, 0.24)),
        mats.ashlarTrim
      );
      crownLedge.position.set(xc, 7.30, -5.80);
      const subBead = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(w, 0.048, 0.14)),
        mats.ashlarWarm
      );
      subBead.position.set(xc, 7.11, -5.85);
      midFacadeGroup.add(crownLedge, subBead);
    });

    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.085, 0.08));
    const upperXs = [];
    const nearPilaster = (x) => pilasterXs.some((px) => Math.abs(x - px) < 0.62);
    for (let dx = -15.4; dx <= 15.4; dx += 0.44) {
      if (dx > -5.5 && dx < -3.5) continue; // 避开烟囱井
      if (nearPilaster(dx)) continue;       // 避开全部 6 根石壁柱
      upperXs.push(dx);
    }
    const inst = new THREE.InstancedMesh(dentilGeo, mats.ashlarWarm, upperXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < upperXs.length; i++) {
      // 严丝合缝紧贴连续顶檐横线脚下沿（y = 7.19），零悬空漂浮
      dummy.position.set(upperXs[i], 7.19, -5.83);
      dummy.scale.set(1.05, 1.1, 1.05);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(inst);
  }

  // 2d. 后墙 6 根壁柱精雕凹槽石肋、大理石柱础压台、细青灰铆钉铁箍与承托桁架曲线牛腿的石雕托座
  const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 6.04, 12));
  const plinthCollarGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.14, 0.84));
  const pilIronStrapGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.052, 0.72));
  const pilStrapRivetGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  const pilCorbelPadGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.14, 0.34));
  const pilCorbelSubGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.10, 0.24));

  pilasterXs.forEach((px) => {
    const ribL = new THREE.Mesh(fluteGeo, mats.ashlarWarm);
    ribL.position.set(px - 0.24, 3.56, -5.48);
    const ribR = new THREE.Mesh(fluteGeo, mats.ashlarWarm);
    ribR.position.set(px + 0.24, 3.56, -5.48);
    const plinth = new THREE.Mesh(plinthCollarGeo, mats.marblePlinth);
    plinth.position.set(px, 0.48, -5.76);
    const strap = new THREE.Mesh(pilIronStrapGeo, mats.forgedSlateIron);
    strap.position.set(px, 3.58, -5.77);
    // 稳托上方对齐后的深橡木曲线桁架牛腿脚底（y = 5.78）
    const corbelPad = new THREE.Mesh(pilCorbelPadGeo, mats.ashlarTrim);
    corbelPad.position.set(px, 5.71, -5.40);
    const corbelSub = new THREE.Mesh(pilCorbelSubGeo, mats.ashlarWarm);
    corbelSub.position.set(px, 5.60, -5.44);
    midFacadeGroup.add(ribL, ribR, plinth, strap, corbelPad, corbelSub);
    [-0.24, 0, 0.24].forEach((rx) => {
      const rv = new THREE.Mesh(pilStrapRivetGeo, mats.antiqueBrass);
      rv.position.set(px + rx, 3.58, -5.405);
      midFacadeGroup.add(rv);
    });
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

  // （已彻底删除平地红毯上违和的“楼梯压杆”横棍，由 kitchen.js 细腻提花流苏长毯承担织物收边！）

  // 3c. 全场景柱脚、墙根、烤炉、备餐长案、碗柜、水槽、柴堆、麻袋、大陶罐、木桶接触阴影全覆盖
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

  // 百年橡木备餐长案整体软影 + 6 根车花桌腿精确咬地影（同步 5.60×1.48m 精修岛台）
  addContactShadow(1.8, -2.9, 5.95, 1.88, 0.44, { shape: 'rect', y: 0.008 });
  [-2.52, 0, 2.52].forEach((ox) => {
    [-0.622, 0.622].forEach((oz) => {
      addContactShadow(1.8 + ox, -2.9 + oz, 0.40, 0.40, 0.36, { shape: 'oval', y: 0.01 });
    });
  });

  // 右后方欧式贵族雕花餐具碗柜（迁回右拱窗下壁柱净空间 8.45, -5.28，宽 2.24m）
  addContactShadow(8.45, -5.28, 2.58, 1.12, 0.46, { shape: 'rect', y: 0.009 });

  // 左后方石砌洗菜水槽（-11.0, -4.95）与红陶大水缸（-12.75, -4.80）
  addContactShadow(-11.0, -4.86, 2.86, 1.42, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(-12.75, -4.8, 1.18, 1.18, 0.48, { shape: 'oval', y: 0.009 });

  // 松木柴堆铁架（-8.2, -3.85）
  addContactShadow(-8.2, -3.85, 1.72, 1.04, 0.46, { shape: 'rect', y: 0.009 });

  // 全部面粉麻袋与重排双大陶罐（同步左中陶罐迁至 -1.55/-4.85 彻底脱离烤炉台与长案！）
  [
    [-9.35, -3.55, 1.0],
    [-9.95, -3.05, 0.84],
    [12.55, -4.65, 1.00],
    [-1.55, -4.85, 0.72],
    [11.1, 4.55, 0.82],
  ].forEach(([sx, sz, sc]) => {
    addContactShadow(sx, sz, 1.1 * sc, 1.02 * sc, 0.44, { shape: 'oval', y: 0.009 });
  });

  // 全部 3 只前景鼓腹橡木桶
  [
    [-12.6, 4.15, 0.96],
    [-11.4, 4.6, 0.78],
    [12.2, 4.25, 0.94],
  ].forEach(([bx, bz, sc]) => {
    addContactShadow(bx, bz, 1.04 * sc, 1.04 * sc, 0.46, { shape: 'oval', y: 0.009 });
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
