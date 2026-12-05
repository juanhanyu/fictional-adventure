/**
 * js/world3d/layers/clocktower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 钟塔顶层观风台 — 近景框景、中景建筑精修与地坪扎根层（Near Layer · R2/R3/R4/R6）
 *
 * 规范铁律：
 *   - 严禁任何 import 语句，纯 LF 行尾；仅导出 enhanceNear(THREE, ctx, built)
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z ≈ 4.02~4.38），并留空中央 11.2m 超宽视窗，
 *     保证 hero / near / props / far 四机位零遮挡、零穿模
 *   - 严守冬日雪瓷配色（雪瓷白 / 皇家蓝 / 冰青 / 香槟金 / 霜绿），杜绝突兀亮粉
 *   - 全部新建几何/材质/贴图交由 H.createTracker() 闭环释放，每帧更新零 GC 分配
 *
 * 视觉构成：
 *   1. R2 电影级前景框景：左右对称斜角哥特石拱观风窗框（H.createExtrudedGothicArch）+
 *      定制 ExtrudeGeometry 精雕「金色巨型钟表镂空齿轮剪影」（主副双轮精确齿距咬合缓转）+
 *      前景石柱下延承重托座与柱脚覆雪冬青/风铃草点缀；
 *   2. R3 中景建筑立面解积木化：背面双扶壁彩窗与侧翼琥珀窗加装真斜角哥特窗框与四叶草窗肋、
 *      4 道哥特弧形石质飞扶壁、PBR ashlar/marble 凹凸粗糙度齿饰檐口与柱身凹槽线脚、
 *      尖顶黄铜风向标尖饰、石栏压顶雕纹及左侧螺旋梯亭尖拱檐楣与井口黄铜包边；
 *   3. R6 迎风垂旗：6 面皇家蓝鎏金圣阿斯拉冰晶燕尾长垂旗（H.createDrapedFabricBanner），
 *      随高空风力强劲猎猎飘扬；
 *   4. R4 地坪水镜与全员扎根：4 处有机雨水清浅水镜（H.createWetPuddleMirror，微风持续涟漪）+
 *      全场景石柱/栏杆墩/石亭/风向标/日志台/长椅/街灯/暖阳石阶与「晒太阳的橘猫」身下精准接触阴影。
 */

/**
 * 精雕镂空黄铜巨齿轮构建器（单段封闭真梯形齿廓 + 弧形镂空扇窗轮辐 + 铆钉轴花）
 */
function createFiligreeBrassGear(THREE, tracker, {
  outerR = 2.15,
  rimWidth = 0.28,
  hubR = 0.42,
  teeth = 24,
  spokes = 6,
  thickness = 0.20,
  brassMat,
  goldMat,
  ironMat,
}) {
  const g = new THREE.Group();
  const rootR = outerR - 0.14;
  const tipR = outerR + 0.13;
  const innerRimR = Math.max(hubR + 0.22, rootR - rimWidth);

  // 1. 精确梯形齿廓外轮廓（单段非自交闭合 THREE.Shape）
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.68;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // 2. 扇形哥特镂空孔洞（保留辐条与轮缘，逆着外轮廓挖孔营造通透剪影）
  const holeInner = hubR + 0.16;
  const holeOuter = innerRimR;
  const spokeStep = (Math.PI * 2) / spokes;
  const halfGap = Math.max(0.10, spokeStep * 0.17);
  const arcSteps = 7;

  if (holeOuter > holeInner + 0.15) {
    for (let s = 0; s < spokes; s++) {
      const sa0 = s * spokeStep + halfGap;
      const sa1 = (s + 1) * spokeStep - halfGap;
      if (sa1 <= sa0 + 0.08) continue;

      const hole = new THREE.Path();
      for (let k = 0; k <= arcSteps; k++) {
        const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
        const hx = Math.cos(a) * holeOuter;
        const hy = Math.sin(a) * holeOuter;
        if (k === 0) hole.moveTo(hx, hy);
        else hole.lineTo(hx, hy);
      }
      for (let k = arcSteps; k >= 0; k--) {
        const a = sa0 + ((sa1 - sa0) * k) / arcSteps;
        hole.lineTo(Math.cos(a) * holeInner, Math.sin(a) * holeInner);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const gearGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  gearGeo.translate(0, 0, -thickness * 0.5);
  const gearMesh = new THREE.Mesh(gearGeo, brassMat);
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  g.add(gearMesh);

  // 3. 双面鎏金内环压条 + 精细铆钉圈 + 中心锻铁轴毂太阳花帽
  const trimRingGeo = tracker.geo(new THREE.TorusGeometry((rootR + innerRimR) * 0.5, 0.036, 8, 36));
  const frontRing = new THREE.Mesh(trimRingGeo, goldMat);
  frontRing.position.z = thickness * 0.54;
  const backRing = new THREE.Mesh(trimRingGeo, goldMat);
  backRing.position.z = -thickness * 0.54;
  g.add(frontRing, backRing);

  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, thickness + 0.09, 6));
  rivetGeo.rotateX(Math.PI * 0.5);
  const rivetCount = spokes * 2;
  const rivetInst = new THREE.InstancedMesh(rivetGeo, goldMat, rivetCount);
  const rDummy = new THREE.Object3D();
  const rivetR = (rootR + innerRimR) * 0.5;
  for (let i = 0; i < rivetCount; i++) {
    const a = (i / rivetCount) * Math.PI * 2;
    rDummy.position.set(Math.cos(a) * rivetR, Math.sin(a) * rivetR, 0);
    rDummy.updateMatrix();
    rivetInst.setMatrixAt(i, rDummy.matrix);
  }
  rivetInst.instanceMatrix.needsUpdate = true;
  g.add(rivetInst);

  const hubCyl = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(hubR * 0.85, hubR * 0.94, thickness * 1.55, 16)),
    ironMat
  );
  hubCyl.rotation.x = Math.PI * 0.5;
  const hubRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(hubR * 0.86, 0.045, 8, 20)),
    goldMat
  );
  hubRing.position.z = thickness * 0.72;
  const hubCap = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(hubR * 0.42, 0)),
    goldMat
  );
  hubCap.scale.set(1.0, 1.0, 0.55);
  hubCap.position.z = thickness * 0.84;
  g.add(hubCyl, hubRing, hubCap);

  return g;
}

/**
 * 哥特斜角弧形石质飞扶壁（ExtrudeGeometry，彻底消除中景大立面方块感）
 */
function createFlyingButtress(THREE, tracker, { span = 4.2, rise = 3.1, thickness = 0.44, side = 1, stoneMat, trimMat }) {
  const g = new THREE.Group();
  const s = side >= 0 ? 1 : -1;

  // 单段平滑拱券飞撑轮廓
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(s * span * 0.42, rise * 0.18, s * span, rise);
  sh.lineTo(s * span, rise + 0.52);
  sh.quadraticCurveTo(s * span * 0.36, rise * 0.42 + 0.45, 0, 0.62);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  geo.translate(0, 0, -thickness * 0.5);
  const archMesh = new THREE.Mesh(geo, stoneMat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  g.add(archMesh);

  // 顶部阶梯压顶石饰条与小尖顶
  const capGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.16, thickness + 0.14));
  const cap = new THREE.Mesh(capGeo, trimMat);
  cap.position.set(s * span * 0.06, 0.68, 0);
  const fin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.26, 0.95, 4)), trimMat);
  fin.rotation.y = Math.PI * 0.25;
  fin.position.set(s * span * 0.06, 1.24, 0);
  g.add(cap, fin);

  return g;
}

/**
 * 尖顶黄铜风向标尖饰（十字方位杆 + 镂空鎏金风标片 + 太阳矛尖）
 */
function createSpireFinialVane(THREE, tracker, { scale = 1.0, brassMat, goldMat, ironMat }) {
  const g = new THREE.Group();
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.052, 2.05, 8)), ironMat);
  mast.position.y = 1.02;
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 10, 8)), goldMat);
  orb.position.y = 0.34;
  const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.075, 0.38, 4)), goldMat);
  spear.position.y = 2.18;

  const armA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  armA.rotation.z = Math.PI * 0.5;
  armA.position.y = 1.18;
  const armB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  armB.rotation.x = Math.PI * 0.5;
  armB.position.y = 1.18;

  // 迎风可转风标旗片组
  const vanePivot = new THREE.Group();
  vanePivot.position.y = 1.62;
  const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.15, 6)), goldMat);
  rod.rotation.z = Math.PI * 0.5;
  const head = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.28, 4)), goldMat);
  head.rotation.z = -Math.PI * 0.5;
  head.position.x = 0.64;
  const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.22, 0.025)), brassMat);
  tail.position.x = -0.44;
  vanePivot.add(rod, head, tail);

  g.add(mast, orb, spear, armA, armB, vanePivot);
  if (scale !== 1.0) g.scale.setScalar(scale);
  return { group: g, vanePivot };
}

/* ============================================================================
 * 近景框景与中景建筑精修主入口：enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'clocktower_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.2,
    maxZ: 2.6,
  };
  // 严格满足 z > walkBounds.maxZ + 0.5（3.1m），同时落于露台实石边缘 z<=4.60 之上
  const frontFrameZ = Math.max((walkBounds.maxZ || 2.6) + 1.78, 4.38);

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
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;

  // 共享 PBR 微浮雕材质库（雪瓷石材 × 鎏金黄铜 × 深蓝锻铁）
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0dce9,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.68,
      metalness: 0.06,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8796ae,
      bumpMap: ashlarBump,
      bumpScale: 0.042,
      roughnessMap: ashlarRough,
      roughness: 0.76,
      metalness: 0.08,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.36,
      metalness: 0.08,
    })),
    marbleRailCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f6,
      bumpMap: cloneRepeatMap(marbleBump, 14, 1),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(marbleRough, 14, 1),
      roughness: 0.34,
      metalness: 0.08,
    })),
    brassBright: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe8bd5b,
      emissive: new THREE.Color(0x4b2e06),
      emissiveIntensity: 0.16,
      roughness: 0.24,
      metalness: 0.90,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    })),
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2933f,
      roughness: 0.34,
      metalness: 0.86,
    })),
    goldTrim: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7d87c,
      emissive: new THREE.Color(0x5a3a08),
      emissiveIntensity: 0.20,
      roughness: 0.20,
      metalness: 0.92,
      clearcoat: 0.55,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2636,
      bumpMap: ironBump,
      bumpScale: 0.016,
      roughness: 0.40,
      metalness: 0.86,
    })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景框景（z = 4.02~4.38，中央 13.4m 超宽开阔零遮挡）
  //    左右对称哥特石拱观风窗框 + 金色巨型钟表镂空齿轮剪影（主副啮合缓转）
  //    精算外扩至内柱 x = ±6.93，彻底释放右下角晒太阳的橘猫（hero NDC x=+0.788）！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'clocktower_foreground_frame';
  group.add(fgGroup);

  // 1a. 左右主框拱 + 外翼续拱（内柱外缘退至 x = ±6.71，四机位中轴与橘猫 100% 通透）
  const fgArchSpecs = [
    { x: -15.45, width: 4.2, height: 8.2, frameWidth: 0.42, depth: 0.50 },
    { x: -9.75,  width: 5.2, height: 8.9, frameWidth: 0.44, depth: 0.52 },
    { x: 9.75,   width: 5.2, height: 8.9, frameWidth: 0.44, depth: 0.52 },
    { x: 15.45,  width: 4.2, height: 8.2, frameWidth: 0.42, depth: 0.50 },
  ];
  const fgCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.76, 1.35, 0.78));
  const fgPierCapGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.24, 0.78));
  const fgPinGeo = tracker.geo(new THREE.ConeGeometry(0.32, 1.32, 4));
  const fgGoldTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: sp.height,
      frameWidth: sp.frameWidth,
      depth: sp.depth,
      springRatio: 0.62,
      color: 0xdbe6f4,
      accentColor: 0xe6c370,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontFrameZ);
    fgGroup.add(arch);

    // 每根前景拱柱下延石托座直达露台檐底 y=-1.1，彻底消除边缘悬空
    const halfSpan = sp.width * 0.5 + sp.frameWidth * 0.5;
    [-halfSpan, halfSpan].forEach((ox) => {
      const px = sp.x + ox;
      const corb = new THREE.Mesh(fgCorbelGeo, mats.ashlarDark);
      corb.position.set(px, -0.58, frontFrameZ - 0.04);
      corb.rotation.x = 0.16;
      fgGroup.add(corb);
    });
  }

  // 前景主框拱柱顶加装雕刻石小尖塔冠与鎏金菱尖（强化哥特高空塔冠剪影）
  [-12.57, -6.93, 6.93, 12.57].forEach((px) => {
    const cap = new THREE.Mesh(fgPierCapGeo, mats.marbleTrim);
    cap.position.set(px, 8.88, frontFrameZ);
    const pin = new THREE.Mesh(fgPinGeo, mats.ashlarDark);
    pin.rotation.y = Math.PI * 0.25;
    pin.position.set(px, 9.64, frontFrameZ);
    const tip = new THREE.Mesh(fgGoldTipGeo, mats.goldTrim);
    tip.position.set(px, 10.36, frontFrameZ);
    fgGroup.add(cap, pin, tip);
  });

  // 1b. 左右对称「金色巨型钟表镂空齿轮剪影」（高悬于左右上角，主副双轮精确啮合缓慢运转！）
  const fgGears = [];
  const fgGearAssemblySpecs = [
    {
      side: -1,
      anchorX: -6.95,
      mainPos: [-8.18, 5.45, frontFrameZ - 0.36],
      mainR: 2.12,
      mainTeeth: 24,
      subAngle: 1.14,
      subR: 1.06,
      subTeeth: 12,
      dir: 1,
    },
    {
      side: 1,
      anchorX: 6.95,
      mainPos: [8.22, 5.55, frontFrameZ - 0.36],
      mainR: 2.04,
      mainTeeth: 24,
      subAngle: Math.PI - 1.14,
      subR: 1.02,
      subTeeth: 12,
      dir: -1,
    },
  ];

  for (let i = 0; i < fgGearAssemblySpecs.length; i++) {
    const gs = fgGearAssemblySpecs[i];
    const mainGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.mainR,
      rimWidth: 0.28,
      hubR: 0.44,
      teeth: gs.mainTeeth,
      spokes: 6,
      thickness: 0.20,
      brassMat: mats.brassBright,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    mainGear.position.set(gs.mainPos[0], gs.mainPos[1], gs.mainPos[2]);
    fgGroup.add(mainGear);
    fgGears.push({ mesh: mainGear, dir: gs.dir, ratio: 1.0, phase: i * 0.25 });

    // 啮合副轮（数学精确中心距 = R1 + R2 + 0.14，反向 2:1 啮合运转）
    const dist = gs.mainR + gs.subR + 0.14;
    const subX = gs.mainPos[0] + Math.cos(gs.subAngle) * dist;
    const subY = gs.mainPos[1] + Math.sin(gs.subAngle) * dist;
    const subGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.subR,
      rimWidth: 0.20,
      hubR: 0.26,
      teeth: gs.subTeeth,
      spokes: 5,
      thickness: 0.16,
      brassMat: mats.brassAged,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    subGear.position.set(subX, subY, gs.mainPos[2] - 0.02);
    const subPhase = gs.subAngle + Math.PI + (Math.PI / gs.subTeeth) - (gs.subAngle * gs.mainTeeth) / gs.subTeeth;
    subGear.rotation.z = subPhase;
    fgGroup.add(subGear);
    fgGears.push({ mesh: subGear, dir: -gs.dir, ratio: gs.mainTeeth / gs.subTeeth, phase: subPhase });

    // 锻铁哥特铆接悬臂，将前景主副巨齿轮稳固锚接至石拱柱（绝不悬空！）
    const mainAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.56, 10)), mats.forgedIron);
    mainAxle.rotation.x = Math.PI * 0.5;
    mainAxle.position.set(gs.mainPos[0], gs.mainPos[1], gs.mainPos[2] + 0.16);
    const armLen = Math.abs(gs.anchorX - gs.mainPos[0]) + 0.18;
    const armBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen, 0.22, 0.18)), mats.forgedIron);
    armBeam.position.set((gs.anchorX + gs.mainPos[0]) * 0.5, gs.mainPos[1], gs.mainPos[2] + 0.28);
    const diagBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen * 1.15, 0.14, 0.14)), mats.forgedIron);
    diagBrace.position.set((gs.anchorX + gs.mainPos[0]) * 0.5, gs.mainPos[1] - 0.55, gs.mainPos[2] + 0.26);
    diagBrace.rotation.z = gs.side * 0.58;
    const subBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 0.52, 8)), mats.forgedIron);
    subBrace.rotation.x = Math.PI * 0.5;
    subBrace.position.set(subX, subY, gs.mainPos[2] + 0.20);
    fgGroup.add(mainAxle, armBeam, diagBrace, subBrace);
  }

  // 1c. 前景外侧柱脚冬日雪松/冰霜花簇（严格冬日雪瓷配色 snowPine/frostBloom，低矮不挡中景）
  const nearFoliage = [];
  const fgFoliageSpecs = [
    { x: -12.65, z: frontFrameZ - 0.34, style: 'snowPine', variant: 'bush', w: 1.55, h: 0.96, d: 1.1, layers: 6, seed: 501 },
    { x: -7.45,  z: frontFrameZ - 0.32, style: 'frostBloom', variant: 'flowerbed', w: 0.92, h: 0.62, d: 0.76, layers: 5, seed: 509, color: 0xe6f2ff },
    { x: 7.45,   z: frontFrameZ - 0.32, style: 'frostBloom', variant: 'flowerbed', w: 0.92, h: 0.62, d: 0.76, layers: 5, seed: 521, color: 0xe6f2ff },
    { x: 12.65,  z: frontFrameZ - 0.34, style: 'snowPine', variant: 'bush', w: 1.55, h: 0.96, d: 1.1, layers: 6, seed: 533 },
  ];
  for (let i = 0; i < fgFoliageSpecs.length; i++) {
    const fs = fgFoliageSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fs.variant,
      style: fs.style,
      width: fs.w,
      height: fs.h,
      depth: fs.d,
      layers: fs.layers,
      seed: fs.seed,
      color: fs.color ?? 0xffffff,
      swayAmp: 0.042,
      withShadow: true,
    });
    cl.position.set(fs.x, 0, fs.z);
    fgGroup.add(cl);
    nearFoliage.push(cl);
  }

  // =========================================================================
  // 2. R3 中景钟塔建筑立面解积木化（斜角哥特窗框、飞扶壁、PBR 齿饰、风向标尖饰与石亭精修）
  // =========================================================================
  const archGroup = new THREE.Group();
  archGroup.name = 'clocktower_midground_architecture';
  group.add(archGroup);

  const animatedFinials = [];

  // 2a. 背面左右大扶壁（x=±9.4）与侧翼（x=±14.6）立面精修
  [-1, 1].forEach((side) => {
    const bx = side * 9.4;

    // 扶壁蓝钴彩窗：真斜角哥特尖拱窗框 + 四叶草窗肋（位于世界 z = -4.52）
    const lancetArch = H.createExtrudedGothicArch(tracker, {
      width: 1.34,
      height: 4.10,
      frameWidth: 0.18,
      depth: 0.22,
      springRatio: 0.62,
      color: 0xdbe6f4,
      accentColor: 0xe6c370,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    lancetArch.position.set(bx, 6.06, -4.52);
    archGroup.add(lancetArch);

    // 侧翼琥珀大彩窗：真斜角哥特大尖拱窗框与窗肋（世界 x = ±14.6, z = -5.78）
    const wingArch = H.createExtrudedGothicArch(tracker, {
      width: 2.48,
      height: 6.25,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.64,
      color: 0xd7e3f2,
      accentColor: 0xe5be68,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    wingArch.position.set(side * 14.6, 3.45, -5.78);
    archGroup.add(wingArch);

    // 扶壁正面左右附壁半圆线脚柱 + 雕花石柱础与柱头（消除整块方块石墩感）
    [-2.05, 2.05].forEach((ox) => {
      const flute = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 11.8, 10)),
        mats.ashlarStone
      );
      flute.position.set(bx + ox, 5.95, -4.55);
      flute.castShadow = true;
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.42, 0.68)), mats.marbleTrim);
      plinth.position.set(bx + ox, 0.21, -4.55);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.24, 0.66)), mats.marbleTrim);
      collar.position.set(bx + ox, 4.62, -4.55);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.32, 0.72)), mats.marbleTrim);
      cap.position.set(bx + ox, 11.98, -4.55);
      archGroup.add(flute, plinth, collar, cap);
    });

    // 2 层哥特弧形石质飞扶壁（外侧跃出连接主扶壁与外角尖塔，剪影极其挺拔！）
    const flyLow = createFlyingButtress(THREE, tracker, {
      span: 4.15,
      rise: 2.95,
      thickness: 0.46,
      side: -side,
      stoneMat: mats.ashlarStone,
      trimMat: mats.marbleTrim,
    });
    flyLow.position.set(side * 16.5, 4.2, -5.0);
    archGroup.add(flyLow);

    const flyHigh = createFlyingButtress(THREE, tracker, {
      span: 4.55,
      rise: 3.35,
      thickness: 0.42,
      side: -side,
      stoneMat: mats.ashlarDark,
      trimMat: mats.marbleTrim,
    });
    flyHigh.position.set(side * 16.7, 7.6, -5.85);
    archGroup.add(flyHigh);

    // 扶壁主尖塔、外翼尖塔与后角石像鬼角柱顶部：精雕黄铜风向标尖饰
    const mainFinial = createSpireFinialVane(THREE, tracker, {
      scale: 0.95,
      brassMat: mats.brassBright,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    mainFinial.group.position.set(bx, 17.6, -6.2);
    archGroup.add(mainFinial.group);
    animatedFinials.push({ pivot: mainFinial.vanePivot, phase: side * 1.1 });

    const cornerFinial = createSpireFinialVane(THREE, tracker, {
      scale: 0.76,
      brassMat: mats.brassAged,
      goldMat: mats.goldTrim,
      ironMat: mats.forgedIron,
    });
    cornerFinial.group.position.set(side * 16.9, 6.85, -4.8);
    archGroup.add(cornerFinial.group);
    animatedFinials.push({ pivot: cornerFinial.vanePivot, phase: side * 2.4 });
  });

  // 2b. 背面大钟塔檐口与腰线哥特齿饰（InstancedMesh 单批次 PBR 雕刻齿饰）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.26));
    const dentilCoords = [];
    // 左右大扶壁腰线 (y=4.36) 与顶檐 (y=11.96)
    [-9.4, 9.4].forEach((bx) => {
      for (let ox = -2.25; ox <= 2.26; ox += 0.56) {
        dentilCoords.push([bx + ox, 4.35, -4.34]);
        dentilCoords.push([bx + ox, 11.95, -4.34]);
      }
    });
    // 中央顶部悬铃阁横梁底缘齿饰 (y=12.56)
    for (let cx = -9.6; cx <= 9.61; cx += 0.64) {
      dentilCoords.push([cx, 12.55, -4.48]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.marbleTrim, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [dx, dy, dz] = dentilCoords[i];
      dummy.position.set(dx, dy, dz);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    archGroup.add(dentilInst);
  }

  // 2c. 中央 14m 大拱门外圈加镶鎏金哥特珠饰棱条与钟盘拱顶护罩小尖饰
  const archGoldTrim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(7.68, 0.085, 8, 44, Math.PI)),
    mats.goldTrim
  );
  archGoldTrim.position.set(0, 5.95, -5.22);
  const archKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.05, 0.72)), mats.marbleTrim);
  archKeystone.position.set(0, 13.25, -5.18);
  const keystoneGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.goldTrim);
  keystoneGem.scale.set(0.85, 1.4, 0.55);
  keystoneGem.position.set(0, 13.25, -4.78);
  archGroup.add(archGoldTrim, archKeystone, keystoneGem);

  // 2d. 前缘哥特石栏杆压顶雕纹线脚 & 分节墩柱黄铜尖棱饰（严控高度绝不挡视野）
  const frontRailZ = 3.55;
  const railCapMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.5, 0.055, 0.42)), mats.marbleRailCap);
  railCapMold.position.set(0, 0.825, frontRailZ);
  const railGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.5, 0.024, 0.38)), mats.brassAged);
  railGoldFillet.position.set(0, 0.79, frontRailZ);
  const railSkirtMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.075, 0.48)), mats.ashlarStone);
  railSkirtMold.position.set(0, 0.038, frontRailZ);
  archGroup.add(railCapMold, railGoldFillet, railSkirtMold);

  const postFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const postCollarGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.08, 0.56));
  [-16.8, -11.4, -5.6, 5.6, 11.4, 16.8].forEach((px) => {
    const pCollar = new THREE.Mesh(postCollarGeo, mats.marbleTrim);
    pCollar.position.set(px, 0.92, frontRailZ);
    const pFin = new THREE.Mesh(postFinialGeo, mats.goldTrim);
    pFin.scale.set(0.85, 1.5, 0.85);
    pFin.position.set(px, 1.21, frontRailZ);
    archGroup.add(pCollar, pFin);
  });

  // 2e. 左侧螺旋铁梯石亭（-13.2, 0, -2.0）哥特尖拱檐楣与井口黄铜包边精修
  const pavGroup = new THREE.Group();
  pavGroup.position.set(-13.2, 0, -2.0);
  archGroup.add(pavGroup);

  const pavFrontArch = H.createExtrudedGothicArch(tracker, {
    width: 2.98,
    height: 3.55,
    frameWidth: 0.16,
    depth: 0.18,
    springRatio: 0.68,
    color: 0xe0eaf7,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  pavFrontArch.position.set(0, 0.05, 1.45);
  pavGroup.add(pavFrontArch);

  const pavRightArch = H.createExtrudedGothicArch(tracker, {
    width: 2.84,
    height: 3.55,
    frameWidth: 0.16,
    depth: 0.18,
    springRatio: 0.68,
    color: 0xe0eaf7,
    accentColor: 0xe5c16b,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  pavRightArch.rotation.y = Math.PI * 0.5;
  pavRightArch.position.set(1.65, 0.05, -0.10);
  pavGroup.add(pavRightArch);

  // 螺旋井口抛光黄铜安全镶边环 + 石亭四角雕花柱头
  const wellBrassRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.48, 0.036, 8, 32, Math.PI * 1.48)),
    mats.brassBright
  );
  wellBrassRim.rotation.x = Math.PI * 0.5;
  wellBrassRim.rotation.z = Math.PI * 0.76;
  wellBrassRim.position.y = 0.26;
  pavGroup.add(wellBrassRim);

  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.45], [1.65, 1.45]].forEach(([cx, cz]) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.18, 0.46)), mats.marbleTrim);
    cap.position.set(cx, 3.52, cz);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.05, 0.42)), mats.goldTrim);
    goldBand.position.set(cx, 3.38, cz);
    pavGroup.add(cap, goldBand);
  });

  // =========================================================================
  // 3. R6 迎风猎猎皇家蓝鎏金长垂旗（6 面 H.createDrapedFabricBanner）
  // =========================================================================
  const bannerGroup = new THREE.Group();
  bannerGroup.name = 'clocktower_wind_banners';
  group.add(bannerGroup);

  const banners = [];
  const bannerSpecs = [
    // 背面左右大扶壁中段主旗（蓝底金纹冰晶徽，避开上方彩窗）
    { x: -9.4,  y: 4.15, z: -4.16, rotY: 0, w: 1.12, h: 3.10, phase: 0.4, windScale: 1.15 },
    { x: 9.4,   y: 4.15, z: -4.16, rotY: 0, w: 1.12, h: 3.10, phase: 1.8, windScale: 1.15 },
    // 左右后角石像鬼尖塔迎风燕尾长旗（高空迎风翻飞）
    { x: -16.9, y: 4.75, z: -3.92, rotY: 0.22, w: 0.94, h: 2.95, phase: 2.7, windScale: 1.45 },
    { x: 16.9,  y: 4.75, z: -3.92, rotY: -0.22, w: 0.94, h: 2.95, phase: 4.1, windScale: 1.45 },
    // 前景左右主石拱高处仪仗吊旗（呼应 clocktower_far.webp，底边 y>=5.2 绝不遮挡视野与橘猫）
    { x: -7.08, y: 6.32, z: frontFrameZ - 0.50, rotY: 0.14, w: 0.78, h: 2.18, phase: 3.3, windScale: 1.25 },
    { x: 7.08,  y: 6.32, z: frontFrameZ - 0.50, rotY: -0.14, w: 0.78, h: 2.18, phase: 5.0, windScale: 1.25 },
  ];

  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 0.44));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e8c776',
      emblem: 'crystal',
      pleats: 4,
      foldDepth: 0.085,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) ban.rotation.y = bs.rotY;
    bannerGroup.add(ban);
    banners.push({ handle: ban, phase: bs.phase, windScale: bs.windScale });

    // 铁艺旗杆托臂锚接至石墙/石柱
    const arm = new THREE.Mesh(bracketArmGeo, mats.forgedIron);
    arm.position.set(bs.x, bs.y + bs.h * 0.5, bs.z - 0.18);
    bannerGroup.add(arm);
  }

  // =========================================================================
  // 4. R4 观风台石板清浅水镜（H.createWetPuddleMirror × 4，映晚霞星河带微风涟漪）
  // =========================================================================
  const puddles = [];
  const puddleSpecs = [
    { x: -5.45, z: 2.28, rx: 1.42, rz: 0.82, color: 0x9bc4ee, op: 0.78, seed: 19 },
    { x: -8.55, z: 0.72, rx: 1.28, rz: 0.78, color: 0x95bee8, op: 0.74, seed: 37 },
    { x: 5.95,  z: 0.95, rx: 1.45, rz: 0.86, color: 0x9dc6f0, op: 0.78, seed: 53 },
    { x: 11.35, z: 1.92, rx: 1.48, rz: 0.82, color: 0x93bce6, op: 0.74, seed: 71 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const pud = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.op,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.013,
    });
    pud.position.set(ps.x, 0, ps.z);
    group.add(pud);
    puddles.push({ handle: pud, phase: i * 1.15 });
  }

  // =========================================================================
  // 5. R4 全员精准接触阴影扎根（H.createContactShadowDecal）
  //    柱脚 / 栏杆墩 / 石亭 / 风向标 / 日志台 / 望远镜 / 街灯 / 长椅 / 暖阳石阶与橘猫！
  // =========================================================================

  // 5a. 背面大扶壁石墩、阶梯扶壁与角柱基座阴影
  [-9.4, 9.4].forEach((bx) => {
    addContactShadow(bx, -4.65, 5.4, 2.35, 0.48, { shape: 'rect', y: 0.009 });
  });
  [-12.2, 12.2].forEach((sx) => {
    addContactShadow(sx, -4.72, 1.85, 2.15, 0.44, { shape: 'rect', y: 0.009 });
  });
  [-16.9, 16.9].forEach((cx) => {
    addContactShadow(cx, -4.55, 2.15, 2.15, 0.48, { shape: 'rect', y: 0.009 });
    // 左右两侧栏杆连续落地软影
    addContactShadow(cx, -0.75, 0.88, 8.6, 0.34, { shape: 'rect', y: 0.008 });
  });

  // 5b. 前缘栏杆 6 根分节墩柱 + 栏杆底边连续软影带
  [-16.8, -11.4, -5.6, 5.6, 11.4, 16.8].forEach((px) => {
    addContactShadow(px, frontRailZ, 0.98, 0.96, 0.44, { shape: 'rect', y: 0.009 });
  });
  [-13.8, -8.4, -2.8, 2.8, 8.4, 13.8].forEach((segX) => {
    addContactShadow(segX, frontRailZ, 5.5, 0.72, 0.30, { shape: 'rect', y: 0.008 });
  });

  // 5c. 前景 4 座哥特石拱柱脚强化接触阴影
  [-17.76, -13.14, -12.57, -6.93, 6.93, 12.57, 13.14, 17.76].forEach((px) => {
    addContactShadow(px, frontFrameZ, 1.25, 1.05, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 5d. 左侧螺旋铁梯石亭 4 柱脚 + 井沿外圈软影
  [[-14.85, -3.65], [-11.55, -3.65], [-14.85, -0.55], [-11.55, -0.55]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.88, 0.88, 0.44, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-13.2, -2.0, 3.65, 3.65, 0.32, { shape: 'oval', y: 0.008 });

  // 5e. 守钟日志石台、风向标、中右全景牌与望远镜、街灯、石灯笼、长椅
  addContactShadow(-10.2, -2.35, 1.42, 1.18, 0.46, { shape: 'rect', y: 0.009, rotY: 0.22 });
  addContactShadow(-6.2, -2.2, 1.56, 1.56, 0.46, { shape: 'oval', y: 0.009 });
  addContactShadow(3.25, 3.02, 0.78, 0.72, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(4.25, 3.02, 0.68, 0.68, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-8.6, -3.55, 1.22, 1.22, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(12.2, -3.45, 1.22, 1.22, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(-15.6, 2.75, 1.15, 1.15, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(15.5, 2.75, 1.15, 1.15, 0.42, { shape: 'oval', y: 0.009 });
  addContactShadow(13.6, -0.35, 2.48, 1.24, 0.44, { shape: 'rect', y: 0.009, rotY: -0.38 });

  // 5f. 右侧避风暖阳石阶（catCorner: 9.2, 0, -1.75）与「晒太阳的橘猫」专属柔和接触阴影！
  //     底层石阶与背风矮墙落地影
  addContactShadow(9.2, -1.55, 3.92, 2.72, 0.46, { shape: 'rect', y: 0.009 });
  addContactShadow(9.4, -2.87, 3.96, 0.92, 0.44, { shape: 'rect', y: 0.009 });
  //     二层石阶上格纹毛毯边缘微影（stepTop 顶面 y = 0.48）
  addContactShadow(9.25, -1.85, 1.78, 1.32, 0.28, { shape: 'rect', y: 0.483, rotY: 0.08, color: 0x24160e });
  //     晒太阳的橘猫本尊身下专属暖棕柔和接触阴影（毛毯顶面 y = 0.5225，阴影贴于 y = 0.527）
  addContactShadow(9.25, -1.80, 0.98, 0.72, 0.44, { shape: 'oval', y: 0.527, rotY: 0.35, color: 0x2c170b });
  //     瓷猫碗、小鱼干纸袋、陶土猫薄荷盆底部精微接地影
  addContactShadow(8.15, -0.97, 0.54, 0.54, 0.36, { shape: 'oval', y: 0.244, color: 0x1a1e2c });
  addContactShadow(7.78, -1.27, 0.42, 0.36, 0.34, { shape: 'rect', y: 0.244, rotY: 0.38, color: 0x1a1e2c });
  addContactShadow(10.52, -2.10, 0.48, 0.48, 0.36, { shape: 'oval', y: 0.484, color: 0x1e1812 });

  // =========================================================================
  // 帧更新：零每帧 GC 分配
  // =========================================================================
  let gearAngle = 0;
  let frameTick = 0;
  const bannerEnv = { windStrength: 0.65 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.08);
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.35;

    // 1. 前景金色巨齿轮组缓慢精密啮合运转
    gearAngle += 0.14 * safeDt;
    for (let i = 0; i < fgGears.length; i++) {
      const gr = fgGears[i];
      gr.mesh.rotation.z = gr.phase - gr.dir * gearAngle * gr.ratio;
    }

    // 2. 尖顶黄铜风向标随高空阵风摇摆指向
    for (let i = 0; i < animatedFinials.length; i++) {
      const fn = animatedFinials[i];
      fn.pivot.rotation.y = 0.4 + Math.sin(t * (0.95 + wind * 1.6) + fn.phase) * (0.28 + wind * 0.42);
    }

    // 3. 迎风皇家蓝鎏金垂旗（高空百米强风响应，软渲染时隔帧降载但首帧全更）
    bannerEnv.windStrength = 0.55 + wind * 1.55;
    const bLen = banners.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < bLen; i += stride) {
      const b = banners[i];
      bannerEnv.windStrength = (0.52 + wind * 1.45) * b.windScale;
      b.handle.update(t + b.phase, bannerEnv);
    }

    // 4. 观风台石板清浅水镜昼夜色温与微风涟漪
    for (let i = 0; i < puddles.length; i++) {
      puddles[i].handle.update(t + puddles[i].phase, e);
    }

    // 5. 前景柱脚冬日常青花簇摇曳
    for (let i = 0; i < nearFoliage.length; i++) {
      nearFoliage[i].update(t, e);
    }

    frameTick++;
  }

  function dispose() {
    fgGears.length = 0;
    animatedFinials.length = 0;
    banners.length = 0;
    puddles.length = 0;
    nearFoliage.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
