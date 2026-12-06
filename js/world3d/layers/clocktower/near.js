/**
 * js/world3d/layers/clocktower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 钟塔顶层观风台 — 近景框景、中景建筑精修与地坪扎根层（Near Layer · R2/R3/R4/R6）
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
 *   3. R6 迎风垂旗：4 面阿斯拉 GPT 纹章织锦垂旗（H.createHeraldicBannerMesh，左右大扶壁搭载 banner_asra_grand & banner_asra_combat，
 *      外角尖塔搭载 banner_asra_ice & banner_asra_water），绝不穿钟盘/栏杆/窗台齿饰，随高空风力猎猎飘扬；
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
function createFlyingButtress(THREE, tracker, { span = 4.2, rise = 3.1, thickness = 0.44, side = 1, stoneMat, trimMat, withFinial = false }) {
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

  // 可选外端小尖顶（默认关闭，彻底杜绝与外翼尖塔互插穿模！）
  if (withFinial) {
    const capGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.16, thickness + 0.14));
    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(s * span * 0.06, 0.68, 0);
    const fin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.26, 0.95, 4)), trimMat);
    fin.rotation.y = Math.PI * 0.25;
    fin.position.set(s * span * 0.06, 1.24, 0);
    g.add(cap, fin);
  }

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
  const frontFrameZ = Math.max((walkBounds.maxZ || 2.6) + 1.82, 4.42);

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

  // 共享 PBR 微浮雕材质库（雪瓷石材 × 拉丝古铜/香槟黄铜 × 深铜轴承 × 深蓝锻铁）
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      bumpMap: ashlarBump,
      bumpScale: 0.032,
      roughnessMap: ashlarRough,
      roughness: 0.64,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e9db4,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf4fc,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.06,
    })),
    marbleRailCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: cloneRepeatMap(marbleBump, 14, 1),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 14, 1),
      roughness: 0.34,
      metalness: 0.06,
    })),
    // 拉丝香槟黄铜 PBR（告别塑料亮橙！）
    brassBright: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2b36e,
      bumpMap: ironBump,
      bumpScale: 0.010,
      emissive: new THREE.Color(0x221706),
      emissiveIntensity: 0.06,
      roughness: 0.32,
      metalness: 0.82,
    })),
    // 拉丝古铜 PBR（metalness: 0.82, roughness: 0.32）
    brassAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa68346,
      bumpMap: ironBump,
      bumpScale: 0.014,
      roughness: 0.32,
      metalness: 0.82,
    })),
    // 深古铜轴承座与连杆材质
    bronzeBearing: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523d26,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughness: 0.38,
      metalness: 0.84,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe7ca7c,
      emissive: new THREE.Color(0x2e1f06),
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.86,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263042,
      bumpMap: ironBump,
      bumpScale: 0.016,
      roughness: 0.42,
      metalness: 0.82,
    })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.36, { shape = 'oval', y = 0.009, rotY = 0, color = 0x243452 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级前景框景（z = 4.42，中央 15.0m 超宽开阔零遮挡）
  //    左右对称哥特雪瓷凹槽石拱（内柱外移至 x = ±7.72，绝不劈断右侧橘猫与石卧榻！）
  //    pillarBases: false 彻底根除白柱中段「半个乒乓球」凸块，改以精雕凹槽柱身与多层方座柱头！
  //    左右巨型古铜齿轮退入石拱后方专属机械壁龛（z = 3.42，与白拱安全净空 0.60m >= 0.35m）！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'clocktower_foreground_frame';
  group.add(fgGroup);

  // 1a. 左右主框拱 + 外翼续拱（内柱中心退至 x = ±7.72，内缘 ±7.50，与橘猫卧榻零遮挡；curveSegments: 36 高细分顺滑尖拱）
  function createSmoothFgGothicArch({ width, height, frameWidth, depth, springRatio = 0.62 }) {
    const g = new THREE.Group();
    const innerHalfW = Math.max(0.45, width * 0.5);
    const fw = Math.max(0.14, frameWidth);
    const outerHalfW = innerHalfW + fw;
    const springY = Math.max(0.5, height * springRatio);
    const outerApexY = Math.max(springY + 0.6, height);
    const innerApexY = Math.max(springY + 0.35, outerApexY - fw * 1.15);
    const outerRise = outerApexY - springY;
    const innerRise = innerApexY - springY;

    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-outerHalfW, springY);
    archShape.quadraticCurveTo(-outerHalfW, springY + outerRise * 0.62, 0, outerApexY);
    archShape.quadraticCurveTo(outerHalfW, springY + outerRise * 0.62, outerHalfW, springY);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(innerHalfW, 0);
    archShape.lineTo(innerHalfW, springY);
    archShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.62, 0, innerApexY);
    archShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.62, -innerHalfW, springY);
    archShape.lineTo(-innerHalfW, 0);
    archShape.closePath();

    const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.065, depth * 0.16),
      bevelSize: Math.min(0.055, fw * 0.18),
      bevelSegments: 4,
      curveSegments: 36,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    g.add(new THREE.Mesh(archGeo, mats.marbleTrim));

    const stepW = fw * 0.42;
    const stepShape = new THREE.Shape();
    stepShape.moveTo(-(innerHalfW + stepW), 0);
    stepShape.lineTo(-(innerHalfW + stepW), springY);
    stepShape.quadraticCurveTo(-(innerHalfW + stepW), springY + (innerRise + stepW) * 0.62, 0, innerApexY + stepW * 1.05);
    stepShape.quadraticCurveTo(innerHalfW + stepW, springY + (innerRise + stepW) * 0.62, innerHalfW + stepW, springY);
    stepShape.lineTo(innerHalfW + stepW, 0);
    stepShape.lineTo(innerHalfW - 0.01, 0);
    stepShape.lineTo(innerHalfW - 0.01, springY);
    stepShape.quadraticCurveTo(innerHalfW - 0.01, springY + innerRise * 0.62, 0, innerApexY);
    stepShape.quadraticCurveTo(-(innerHalfW - 0.01), springY + innerRise * 0.62, -(innerHalfW - 0.01), springY);
    stepShape.lineTo(-(innerHalfW - 0.01), 0);
    stepShape.closePath();

    const stepDepth = depth * 1.16;
    const stepGeo = tracker.geo(new THREE.ExtrudeGeometry(stepShape, {
      depth: stepDepth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 36,
    }));
    stepGeo.translate(0, 0, -stepDepth * 0.5);
    g.add(new THREE.Mesh(stepGeo, mats.ashlarStone));

    const keyGeo = tracker.geo(new THREE.CylinderGeometry(fw * 0.44, fw * 0.28, fw * 0.92, 6));
    const keystone = new THREE.Mesh(keyGeo, mats.marbleTrim);
    keystone.position.set(0, (outerApexY + innerApexY) * 0.5, 0);
    keystone.scale.set(1.0, 1.0, (depth * 1.35) / Math.max(0.1, fw * 0.8));
    const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(fw * 0.22, 0)), mats.goldTrim);
    keyGem.position.set(0, (outerApexY + innerApexY) * 0.5, depth * 0.52);
    g.add(keystone, keyGem);
    return g;
  }

  const fgArchSpecs = [
    { x: -16.10, width: 4.2, height: 8.4, frameWidth: 0.42, depth: 0.50 },
    { x: -10.54, width: 5.2, height: 9.0, frameWidth: 0.44, depth: 0.52 },
    { x:  10.54, width: 5.2, height: 9.0, frameWidth: 0.44, depth: 0.52 },
    { x:  16.10, width: 4.2, height: 8.4, frameWidth: 0.42, depth: 0.50 },
  ];
  const fgCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.74, 1.35, 0.74));
  const fgPierCapGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.24, 0.76));
  const fgPinGeo = tracker.geo(new THREE.ConeGeometry(0.30, 1.28, 8));
  const fgGoldTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.105, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = createSmoothFgGothicArch({
      width: sp.width,
      height: sp.height,
      frameWidth: sp.frameWidth,
      depth: sp.depth,
      springRatio: 0.62,
    });
    arch.position.set(sp.x, 0, frontFrameZ);
    fgGroup.add(arch);

    // 每根前景拱柱下延石托座直达露台檐底 y=-1.1，彻底消除边缘悬空
    const halfSpan = sp.width * 0.5 + sp.frameWidth * 0.5;
    [-halfSpan, halfSpan].forEach((ox) => {
      const px = sp.x + ox;
      const corb = new THREE.Mesh(fgCorbelGeo, mats.ashlarDark);
      corb.position.set(px, -0.58, frontFrameZ - 0.04);
      corb.rotation.x = 0.14;
      fgGroup.add(corb);
    });
  }

  // 前景主石柱精雕凹槽 Fluting + 多层方形柱础 + 齐平多层柱头与鎏金颈箍（零凸球、零穿模）
  const fgFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 4.95, 10));
  const fgPlinth1Geo = tracker.geo(new THREE.BoxGeometry(0.76, 0.20, 0.74));
  const fgPlinth2Geo = tracker.geo(new THREE.BoxGeometry(0.64, 0.18, 0.66));
  const fgPlinth3Geo = tracker.geo(new THREE.BoxGeometry(0.54, 0.16, 0.58));
  const fgCapLowGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.12, 0.60));
  const fgCapMidGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.66));
  const fgCapTopGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.72));
  const fgGoldCollarGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.58));

  [-13.36, -7.72, 7.72, 13.36].forEach((px) => {
    // 三级多层雪瓷柱础（埋入 y=-0.02 稳固落地）
    const p1 = new THREE.Mesh(fgPlinth1Geo, mats.ashlarStone);
    p1.position.set(px, 0.08, frontFrameZ);
    const p2 = new THREE.Mesh(fgPlinth2Geo, mats.marbleTrim);
    p2.position.set(px, 0.27, frontFrameZ);
    const p3 = new THREE.Mesh(fgPlinth3Geo, mats.ashlarStone);
    p3.position.set(px, 0.44, frontFrameZ);
    fgGroup.add(p1, p2, p3);

    // 柱身正面与内侧三道古典垂直凹槽棱柱（Fluting）
    [-0.14, 0, 0.14].forEach((fx) => {
      const fl = new THREE.Mesh(fgFluteGeo, mats.marbleTrim);
      fl.position.set(px + fx, 2.98, frontFrameZ - 0.25);
      fgGroup.add(fl);
      const flFront = new THREE.Mesh(fgFluteGeo, mats.marbleTrim);
      flFront.position.set(px + fx, 2.98, frontFrameZ + 0.25);
      fgGroup.add(flFront);
    });

    // 起拱点多层齐平雕花柱头 + 淡金颈带（y = 5.45）
    const cBand = new THREE.Mesh(fgGoldCollarGeo, mats.goldTrim);
    cBand.position.set(px, 5.26, frontFrameZ);
    const cLow = new THREE.Mesh(fgCapLowGeo, mats.ashlarStone);
    cLow.position.set(px, 5.36, frontFrameZ);
    const cMid = new THREE.Mesh(fgCapMidGeo, mats.marbleTrim);
    cMid.position.set(px, 5.49, frontFrameZ);
    const cTop = new THREE.Mesh(fgCapTopGeo, mats.marbleTrim);
    cTop.position.set(px, 5.62, frontFrameZ);
    fgGroup.add(cBand, cLow, cMid, cTop);

    // 拱柱顶端雕刻石小尖塔冠与鎏金菱尖
    const cap = new THREE.Mesh(fgPierCapGeo, mats.marbleTrim);
    cap.position.set(px, 8.98, frontFrameZ);
    const pin = new THREE.Mesh(fgPinGeo, mats.ashlarDark);
    pin.rotation.y = Math.PI / 8;
    pin.position.set(px, 9.72, frontFrameZ);
    const tip = new THREE.Mesh(fgGoldTipGeo, mats.goldTrim);
    tip.position.set(px, 10.44, frontFrameZ);
    fgGroup.add(cap, pin, tip);
  });

  // 1b. 左右对称「拉丝古铜巨型机械壁龛齿轮井」（彻底撤离前景白拱与蓝旗，零穿模！）
  //     石拱背缘 z = 4.12；齿轮井平面 z = 3.42（齿厚 0.20 → 前缘 z = 3.52，Z向净空 = 0.60m >= 0.35m！）
  //     水平居中于 5.2m 侧拱洞内 x = ±10.54（主轮齿尖半径 1.70 → 左右净空 0.84m >= 0.35m！）
  const fgGears = [];
  const gearWellZ = 3.42;
  const fgGearAssemblySpecs = [
    {
      side: -1,
      nicheCenterX: -10.54,
      mainPos: [-10.54, 5.35, gearWellZ],
      mainR: 1.56,
      mainTeeth: 24,
      subAngle: -2.14, // 下外侧机械壁龛内，严密贴合壁龛且与内/外白柱净空 >= 0.38m
      subR: 0.78,
      subTeeth: 12,
      dir: 1,
    },
    {
      side: 1,
      nicheCenterX: 10.54,
      mainPos: [10.54, 5.35, gearWellZ],
      mainR: 1.56,
      mainTeeth: 24,
      subAngle: -(Math.PI - 2.14),
      subR: 0.78,
      subTeeth: 12,
      dir: -1,
    },
  ];

  for (let i = 0; i < fgGearAssemblySpecs.length; i++) {
    const gs = fgGearAssemblySpecs[i];

    // 专属深铜机械壁龛护环与横向/竖向连杆钢架（独立安装于齿轮后平面 z = 3.16，绝不触碰前方白拱！）
    const wellRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(gs.mainR + 0.30, 0.075, 10, 40)),
      mats.bronzeBearing
    );
    wellRing.position.set(gs.mainPos[0], gs.mainPos[1], gearWellZ - 0.18);
    fgGroup.add(wellRing);

    const mainGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.mainR,
      rimWidth: 0.24,
      hubR: 0.36,
      teeth: gs.mainTeeth,
      spokes: 6,
      thickness: 0.18,
      brassMat: mats.brassBright,
      goldMat: mats.brassAged,
      ironMat: mats.bronzeBearing,
    });
    mainGear.position.set(gs.mainPos[0], gs.mainPos[1], gs.mainPos[2]);
    fgGroup.add(mainGear);
    fgGears.push({ mesh: mainGear, dir: gs.dir, ratio: 1.0, phase: i * 0.25 });

    // 精确分度圆啮合副轮（中心距 = mainR + subR = 2.34，反向 2:1 啮合）
    const dist = gs.mainR + gs.subR;
    const subX = gs.mainPos[0] + Math.cos(gs.subAngle) * dist;
    const subY = gs.mainPos[1] + Math.sin(gs.subAngle) * dist;
    const subGear = createFiligreeBrassGear(THREE, tracker, {
      outerR: gs.subR,
      rimWidth: 0.16,
      hubR: 0.22,
      teeth: gs.subTeeth,
      spokes: 5,
      thickness: 0.15,
      brassMat: mats.brassAged,
      goldMat: mats.brassBright,
      ironMat: mats.bronzeBearing,
    });
    subGear.position.set(subX, subY, gearWellZ);
    const subPhase = gs.subAngle + Math.PI + (Math.PI / gs.subTeeth) - (gs.subAngle * gs.mainTeeth) / gs.subTeeth;
    subGear.rotation.z = subPhase;
    fgGroup.add(subGear);
    fgGears.push({ mesh: subGear, dir: -gs.dir, ratio: gs.mainTeeth / gs.subTeeth, phase: subPhase });

    // 深铜枕式轴承座（Pillow-Block Bearing Housing）与高强度机械连杆（向后锚固至壁龛后支架）
    const bearingHousing = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.34, 12)),
      mats.bronzeBearing
    );
    bearingHousing.rotation.x = Math.PI * 0.5;
    bearingHousing.position.set(gs.mainPos[0], gs.mainPos[1], gearWellZ - 0.22);

    const subBearing = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.30, 10)),
      mats.bronzeBearing
    );
    subBearing.rotation.x = Math.PI * 0.5;
    subBearing.position.set(subX, subY, gearWellZ - 0.20);

    // 连接主副轴承座的精密深铜传动连杆
    const rodLen = dist;
    const tieRod = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(rodLen, 0.14, 0.12)),
      mats.bronzeBearing
    );
    tieRod.position.set((gs.mainPos[0] + subX) * 0.5, (gs.mainPos[1] + subY) * 0.5, gearWellZ - 0.26);
    tieRod.rotation.z = gs.subAngle;

    // 水平深铜主横梁（仅连接至壁龛后侧柱脚，严格停留于 z = 3.12 绝不靠近前方白拱 z = 4.12！）
    const hBeam = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(4.65, 0.16, 0.14)),
      mats.bronzeBearing
    );
    hBeam.position.set(gs.nicheCenterX, gs.mainPos[1], gearWellZ - 0.28);

    // 竖向深铜立撑直落入露台地面石座（确保整个齿轮井机构 100% 实体落地！）
    const vPostL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 5.45, 0.16)), mats.bronzeBearing);
    vPostL.position.set(gs.nicheCenterX - 2.24, 2.72, gearWellZ - 0.28);
    const vPostR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 5.45, 0.16)), mats.bronzeBearing);
    vPostR.position.set(gs.nicheCenterX + 2.24, 2.72, gearWellZ - 0.28);

    fgGroup.add(bearingHousing, subBearing, tieRod, hBeam, vPostL, vPostR);
  }

  // （已彻底删除露台石板上所有无盆无土的蓝紫/绿灌木球，改由 props.js 置入雪瓷蓝金雕花花盆）
  const nearFoliage = [];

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
      const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12)), mats.marbleTrim);
      collar.position.set(bx + ox, 5.92, -4.55);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.32, 0.72)), mats.marbleTrim);
      cap.position.set(bx + ox, 11.98, -4.55);
      archGroup.add(flute, plinth, collar, cap);
    });

    // 高位哥特飞扶壁（彻底删除冗余切彩窗的 flyLow，并取消外端尖顶 withFinial:false 杜绝与外翼尖塔互插！）：
    // 起脚抬升至实心外墩 wingOuterPier 高位（y = 9.85 > 侧翼彩窗顶 9.70 彻底零穿窗！x = ±17.35 深插外墩 52cm），
    // span = 6.05 使内端延至 x = ±11.30, y = 12.40 深插主扶壁墩 pier（x ∈ [±7.0, ±11.8]）达 50cm，彻底消灭 35cm 悬空！
    const flyHigh = createFlyingButtress(THREE, tracker, {
      span: 6.05,
      rise: 2.55,
      thickness: 0.42,
      side: -side,
      stoneMat: mats.ashlarDark,
      trimMat: mats.marbleTrim,
      withFinial: false,
    });
    flyHigh.position.set(side * 17.35, 9.85, -5.85);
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

  // 2b. 背面大钟塔檐口与彩窗窗台腰线哥特齿饰（收束于附壁柱内侧 bx ± 1.68，抬至 y=5.72 彻底避让下方双蓝旗！）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.18, 0.22));
    const dentilCoords = [];
    // 左右大扶壁彩窗下沿腰线齿饰 (y=5.72) 与顶檐齿饰 (y=11.95)，严格止于 ±2.05 附壁圆柱内侧零浮耳
    [-9.4, 9.4].forEach((bx) => {
      for (let ox = -1.68; ox <= 1.69; ox += 0.56) {
        dentilCoords.push([bx + ox, 5.72, -4.36]);
        dentilCoords.push([bx + ox, 11.95, -4.36]);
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

  // 2c. 中央 14m 尖拱门外圈加镶真正尖拱轮廓鎏金棱条（精准贴合哥特尖拱并落于起拱柱头，绝不半圆错位！）
  const pointedArchL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.42, 5.95, -5.06),
    new THREE.Vector3(-7.26, 8.85, -5.06),
    new THREE.Vector3(-5.10, 11.42, -5.06),
    new THREE.Vector3(-2.40, 12.96, -5.06),
    new THREE.Vector3(0, 13.78, -5.06),
  ]);
  const pointedArchR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(7.42, 5.95, -5.06),
    new THREE.Vector3(7.26, 8.85, -5.06),
    new THREE.Vector3(5.10, 11.42, -5.06),
    new THREE.Vector3(2.40, 12.96, -5.06),
    new THREE.Vector3(0, 13.78, -5.06),
  ]);
  const archGoldTrimL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pointedArchL, 24, 0.068, 8, false)), mats.goldTrim);
  const archGoldTrimR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pointedArchR, 24, 0.068, 8, false)), mats.goldTrim);
  const archKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.05, 0.72)), mats.marbleTrim);
  archKeystone.position.set(0, 13.55, -5.18);
  const keystoneGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), mats.goldTrim);
  keystoneGem.scale.set(0.85, 1.4, 0.55);
  keystoneGem.position.set(0, 13.55, -4.78);
  archGroup.add(archGoldTrimL, archGoldTrimR, archKeystone, keystoneGem);

  // 2d. 前缘哥特低矮雪瓷石栏杆压顶雕纹线脚 & 分节墩柱高细分雪瓷雕花棱晶尖顶（z = 3.88, 顶高 0.62m 绝不切脚/挡罗盘）
  const frontRailZ = 3.88;
  const railCapMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.046, 0.40)), mats.marbleRailCap);
  railCapMold.position.set(0, 0.635, frontRailZ);
  const railGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.020, 0.384)), mats.brassAged);
  railGoldFillet.position.set(0, 0.602, frontRailZ);
  const railSkirtMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.7, 0.068, 0.46)), mats.ashlarStone);
  railSkirtMold.position.set(0, 0.034, frontRailZ);
  archGroup.add(railCapMold, railGoldFillet, railSkirtMold);

  // 高细分雪瓷雕花棱晶尖顶装饰件（对齐外扩分节墩柱 [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8]，零切猫尾）
  const postCollarGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.075, 0.56));
  const postGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 10, 24));
  const postPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8].forEach((px) => {
    const pCollar = new THREE.Mesh(postCollarGeo, mats.marbleTrim);
    pCollar.position.set(px, 0.74, frontRailZ);
    const pRing = new THREE.Mesh(postGoldRingGeo, mats.goldTrim);
    pRing.rotation.x = Math.PI * 0.5;
    pRing.position.set(px, 0.80, frontRailZ);
    const pFin = new THREE.Mesh(postPrismGeo, mats.goldTrim);
    pFin.scale.set(0.82, 1.55, 0.82);
    pFin.position.set(px, 1.18, frontRailZ);
    archGroup.add(pCollar, pRing, pFin);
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

  // 螺旋井口抛光黄铜安全镶边环（精准贴合 wellCurb r=1.56 顶面 y=0.285，零半埋嵌套！）+ 石亭四角雕花柱头
  const wellBrassRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.56, 0.032, 8, 32, Math.PI * 1.45)),
    mats.brassBright
  );
  wellBrassRim.rotation.x = Math.PI * 0.5;
  wellBrassRim.rotation.z = Math.PI * 0.78;
  wellBrassRim.position.y = 0.285;
  pavGroup.add(wellBrassRim);

  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.45], [1.65, 1.45]].forEach(([cx, cz]) => {
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.18, 0.46)), mats.marbleTrim);
    cap.position.set(cx, 3.52, cz);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.05, 0.42)), mats.goldTrim);
    goldBand.position.set(cx, 3.38, cz);
    pavGroup.add(cap, goldBand);
  });

  // =========================================================================
  // 3. R6 迎风猎猎阿斯拉 GPT 纹章织锦长垂旗（H.createHeraldicBannerMesh，左右大扶壁搭载 grand & combat，
  //    外角尖塔搭载 ice & water，顶杆齐平 y=5.55 严格低于齿饰 y=5.63，离钟盘/栏杆安全净空 >= 1.2m！）
  // =========================================================================
  const bannerGroup = new THREE.Group();
  bannerGroup.name = 'clocktower_wind_banners';
  group.add(bannerGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const banners = [];
  const bannerSpecs = [
    // 背面左右大扶壁中段主旗（左 banner_asra_grand 2:3 零拉伸，右 banner_asra_combat 1:2 零拉伸，背板紧贴扶壁正面 z = -4.60）
    { x:  -9.4, y: 4.40, z: -4.22, rotY:  0,    w: 1.44, h: 2.24, key: 'banner_asra_grand',  hem: 'straight',    fringe: true, phase: 0.4, windScale: 1.12 },
    { x:   9.4, y: 4.28, z: -4.22, rotY:  0,    w: 1.24, h: 2.48, key: 'banner_asra_combat', hem: 'pointed',     fringe: true, phase: 1.8, windScale: 1.12 },
    // 左右后角石像鬼锥塔迎风燕尾长旗（按锥轴 ±16.9, -4.8 极坐标内收贴壁，旗底 y = 4.15 避开檐口 4.01，窄双托臂 ±0.14 锚入锥身零浮出！）
    { x: -16.9 + Math.sin( 0.18) * 0.78, y: 4.95, z: -4.8 + Math.cos( 0.18) * 0.78, rotY:  0.18, w: 0.80, h: 1.60, key: 'banner_asra_ice',   hem: 'swallowtail', fringe: true, phase: 2.7, windScale: 1.42, isTurret: true },
    { x:  16.9 + Math.sin(-0.18) * 0.78, y: 4.95, z: -4.8 + Math.cos(-0.18) * 0.78, rotY: -0.18, w: 0.80, h: 1.60, key: 'banner_asra_water', hem: 'swallowtail', fringe: true, phase: 4.1, windScale: 1.42, isTurret: true },
  ];

  // 内侧主旗纤细古铜外挂肩托（精准夹持于横杆旗幅外肩 ax = ±(w/2 + 0.075)，臂端止于横杆背面 z = -0.025，背板紧贴石壁 z = -0.38 且低于齿饰，彻底根除挂环与旗顶重叠！）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.044, 0.34));
  const bracketCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.048, 12));
  bracketCollarGeo.rotateZ(Math.PI * 0.5);
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.24, 0.04));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.28, 8));
  const turretArmGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.56));
  const turretPlateGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.32, 0.05));
  const turretBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 6));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) mount.rotation.y = bs.rotY;

    const ban = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: bs.key,
        width: bs.w,
        height: bs.h,
        hemStyle: bs.hem,
        pleats: 4,
        foldDepth: 0.072,
        withRod: true,
        withFringe: bs.fringe,
        withBrackets: false,
        goldColor: 0xdcb864,
        anchor: 'center',
      })
      : H.createDrapedFabricBanner(tracker, {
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
    mount.add(ban);

    // 古铜双柱托臂 + 墙锚背板沿旗面法线精准锚接至雪瓷扶壁/锥塔壁面，零穿模、零重叠旗顶与挂环
    const rodLocalY = bs.h * 0.5 + 0.032;
    if (bs.isTurret) {
      [-0.14, 0.14].forEach((ax) => {
        const arm = new THREE.Mesh(turretArmGeo, mats.bronzeBearing);
        arm.position.set(ax, rodLocalY, -0.305);
        const plate = new THREE.Mesh(turretPlateGeo, mats.bronzeBearing);
        plate.position.set(ax, rodLocalY - 0.10, -0.53);
        const brace = new THREE.Mesh(turretBraceGeo, mats.bronzeBearing);
        brace.position.set(ax, rodLocalY - 0.20, -0.27);
        brace.rotation.x = 0.86;
        mount.add(arm, plate, brace);
      });
    } else {
      const shoulderX = bs.w * 0.5 + 0.075;
      [-shoulderX, shoulderX].forEach((ax) => {
        const arm = new THREE.Mesh(bracketArmGeo, mats.bronzeBearing);
        arm.position.set(ax, rodLocalY, -0.195);
        const collar = new THREE.Mesh(bracketCollarGeo, mats.bronzeBearing);
        collar.position.set(ax, rodLocalY, 0);
        const plate = new THREE.Mesh(bracketPlateGeo, mats.bronzeBearing);
        plate.position.set(ax, rodLocalY - 0.06, -0.365);
        const brace = new THREE.Mesh(bracketBraceGeo, mats.bronzeBearing);
        brace.position.set(ax, rodLocalY - 0.085, -0.23);
        brace.rotation.x = 1.08;
        mount.add(arm, collar, plate, brace);
      });
    }

    bannerGroup.add(mount);
    banners.push({ handle: ban, phase: bs.phase, windScale: bs.windScale });
  }

  // =========================================================================
  // 4. R4 观风台雨天水镜（晴天 weather === 'clear' 严格隐藏关闭！仅雨天自动浮现）
  // =========================================================================
  const puddles = [];
  const puddleSpecs = [
    { x: -5.45, z: 2.28, rx: 1.38, rz: 0.78, color: 0x9bc4ee, op: 0.72, seed: 19 },
    { x: -8.55, z: 0.72, rx: 1.24, rz: 0.74, color: 0x95bee8, op: 0.68, seed: 37 },
    { x:  5.95, z: 0.95, rx: 1.40, rz: 0.80, color: 0x9dc6f0, op: 0.72, seed: 53 },
    { x: 11.35, z: 1.92, rx: 1.42, rz: 0.78, color: 0x93bce6, op: 0.68, seed: 71 },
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
      alwaysRipple: false,
      y: 0.013,
    });
    pud.position.set(ps.x, 0, ps.z);
    pud.visible = false; // 默认晴天严格关闭油渍/水镜！
    group.add(pud);
    puddles.push({ handle: pud, phase: i * 1.15 });
  }

  // =========================================================================
  // 5. R4 全员柔和冷灰蓝接触阴影扎根（color: 0x243452）
  //    柱脚 / 栏杆墩 / 石亭 / 风向标 / 日志台 / 全景方位盘 / 灯座 / 长椅 / 雕花石卧榻与蜷卧橘猫！
  // =========================================================================

  // 5a. 背面大扶壁石墩、阶梯扶壁、窗台石槛底沿与角柱基座阴影
  [-9.4, 9.4].forEach((bx) => {
    addContactShadow(bx, -4.65, 5.4, 2.35, 0.40, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(0.0, -4.92, 14.4, 1.35, 0.36, { shape: 'rect', y: 0.009 });
  [-12.2, 12.2].forEach((sx) => {
    addContactShadow(sx, -4.72, 1.85, 2.15, 0.38, { shape: 'rect', y: 0.009 });
  });
  [-16.9, 16.9].forEach((cx) => {
    addContactShadow(cx, -4.55, 2.15, 2.15, 0.40, { shape: 'rect', y: 0.009 });
    addContactShadow(cx, -0.75, 0.88, 8.6, 0.28, { shape: 'rect', y: 0.008 });
  });

  // 5b. 前缘低矮石栏杆（z = 3.88）6 根分节墩柱 + 栏杆底边连续柔和软影带
  [-16.8, -12.0, -7.75, 7.75, 12.0, 16.8].forEach((px) => {
    addContactShadow(px, frontRailZ, 0.96, 0.94, 0.38, { shape: 'rect', y: 0.009 });
  });
  [-14.4, -9.88, -3.88, 3.88, 9.88, 14.4].forEach((segX) => {
    addContactShadow(segX, frontRailZ, 5.2, 0.68, 0.26, { shape: 'rect', y: 0.008 });
  });

  // 5c. 前景 4 座外扩哥特石拱柱脚柔和接触阴影（±7.72, ±13.36, ±18.41）
  [-18.41, -13.79, -13.36, -7.72, 7.72, 13.36, 13.79, 18.41].forEach((px) => {
    addContactShadow(px, frontFrameZ, 1.24, 1.05, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 5d. 左侧螺旋铁梯石亭 4 柱脚 + 井沿外圈软影
  [[-14.85, -3.65], [-11.55, -3.65], [-14.85, -0.55], [-11.55, -0.55]].forEach(([px, pz]) => {
    addContactShadow(px, pz, 0.88, 0.88, 0.38, { shape: 'rect', y: 0.009 });
  });
  addContactShadow(-13.2, -2.0, 3.65, 3.65, 0.28, { shape: 'oval', y: 0.008 });

  // 5e. 守钟日志石台、风向标、独立黄铜斜置观景方位盘、东侧路灯、石灯笼、长椅
  addContactShadow(-10.2, -2.35, 1.42, 1.18, 0.38, { shape: 'rect', y: 0.009, rotY: 0.22 });
  addContactShadow(-6.75, -2.15, 1.56, 1.56, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(4.0, 2.55, 1.08, 1.08, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(14.2, -3.35, 1.22, 1.22, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-15.6, 2.75, 1.15, 1.15, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(15.5, 2.75, 1.15, 1.15, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(13.6, -0.35, 2.48, 1.24, 0.38, { shape: 'rect', y: 0.009, rotY: -0.38 });

  // 5f. 右侧落地雕花石卧榻（catCorner: 8.95, 0, -1.75）与蜷卧晒太阳橘猫全套柔和冷灰蓝/暖棕接触阴影！
  addContactShadow(8.95, -1.62, 3.72, 2.48, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(9.05, -2.68, 3.62, 0.92, 0.40, { shape: 'rect', y: 0.009 });
  //     红金织锦软垫底缘微影（seat top y = 0.46）
  addContactShadow(8.98, -1.85, 1.92, 1.24, 0.28, { shape: 'rect', y: 0.464, color: 0x241612 });
  //     蜷卧橘猫本尊身下柔和接触阴影（同步比例 0.58，软垫顶面 y = 0.580，阴影贴于 y = 0.584）
  addContactShadow(8.98, -1.84, 0.54, 0.42, 0.38, { shape: 'oval', y: 0.584, rotY: 0.28, color: 0x2a1410 });
  //     青瓷猫碗（缩放 0.65）、小鱼干木盒（新位 8.49,-0.83）、雪瓷蓝金猫薄荷盆（精准同步 10.07,-1.43 消除 67cm 错位！）接地软影
  addContactShadow(7.92, -0.84, 0.34, 0.34, 0.34, { shape: 'oval', y: 0.205, color: 0x22304a });
  addContactShadow(8.49, -0.83, 0.44, 0.34, 0.34, { shape: 'rect', y: 0.205, rotY: 0.14, color: 0x22304a });
  addContactShadow(10.07, -1.43, 0.44, 0.44, 0.34, { shape: 'oval', y: 0.464, color: 0x22304a });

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
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const weatherKey = String(e.weather || 'clear').toLowerCase();
    const showPuddles = weatherKey !== 'clear' && rain > 0.05;

    // 1. 机械壁龛古铜巨齿轮组缓慢精密啮合运转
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

    // 4. 雨天水镜联动（晴天严格彻底隐藏，绝不出现油渍湿反光与绿圈！）
    for (let i = 0; i < puddles.length; i++) {
      const pud = puddles[i].handle;
      pud.visible = showPuddles;
      if (showPuddles) {
        pud.update(t + puddles[i].phase, e);
      }
    }

    // 5. 保留花簇扩展钩子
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
