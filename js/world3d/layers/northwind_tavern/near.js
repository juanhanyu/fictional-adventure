/**
 * js/world3d/layers/northwind_tavern/near.js
 * 北风堡炉火酒馆（northwind_tavern）— 近景框景、中景建筑精修与接触光影层（R2 + R3 + R4 + R7）
 *
 * 核心职责：
 * 1. R2 前景厚重橡木拱梁与锻铁卷草灯架框景（严格 z = 3.35 > walkBounds.maxZ + 0.55）：
 *    三跨厚重雕花橡木拱梁 + 粗石基座 + 锻铁铆钉箍带 + 自发光暖琥珀锻铁悬灯（零新增 PointLight）
 *    + 下沿柱脚边角低矮橡木角栏与酒桶角影，吃足 HD-2D 移轴景深虚化，完整留空中央视野与四机位。
 * 2. R3 中景解积木化：壁炉粗石斜角哥特拱石劵（H.createExtrudedGothicArch）+ 烟囱隅石
 *    + 双暴雪窗外缘木石拱套（零遮挡窗洞）+ 护墙橡木浮雕嵌板 + 长吧台浮雕槽板与车削壁柱
 *    + 明亮深红鎏金/北境冰蓝毛呢纹章挂毯（H.createDrapedFabricBanner）。
 * 3. R4 地板与接触光影扎根：3 处门口融雪木板反光滩（H.createWetPuddleMirror，联动脚步涟漪）
 *    + 壁炉前弧边石板防火 hearth 压边与暖橘余光反光片 + 全场景家具/餐桌/长凳/吧台/立柱接触阴影。
 * 4. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、明亮通透日系奇幻调色、零每帧 GC。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.2,
    maxX: 14.2,
    minZ: -2.2,
    maxZ: 2.5,
  };
  const backZ = -3.85;
  // 严格置于 walkBounds.maxZ + 0.55 (= 3.05) 之外，稳立于地板 z <= 4.9 之上
  const frontZ = Math.max((walkBounds.maxZ || 2.5) + 0.85, 3.35);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，严禁将共享原图交由 tracker.tex() 管理
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const woodBump = (worldTex && worldTex.bumps ? (worldTex.bumps.wood || worldTex.bumps.walnut) : null) || null;
  const woodRough = (worldTex && worldTex.roughness ? (worldTex.roughness.wood || worldTex.roughness.walnut) : null) || null;
  const ashlarBump = (worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null) || null;
  const ashlarRough = (worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;
  const ironRough = (worldTex && worldTex.roughness ? worldTex.roughness.iron : null) || null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // =========================================================================
  // 明亮通透日系奇幻 PBR 材质库（带微弱暖光环境自发光防止前景背光面死黑）
  // =========================================================================
  const mats = {
    fgOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e5c39,
      emissive: new THREE.Color(0x331b0b),
      emissiveIntensity: 0.30,
      bumpMap: cloneRepeatMap(woodBump, 2, 3),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(woodRough, 2, 3),
      roughness: 0.64,
      metalness: 0.05,
    })),
    fgOakBeam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7e4f2f,
      emissive: new THREE.Color(0x2e180a),
      emissiveIntensity: 0.32,
      bumpMap: cloneRepeatMap(woodBump, 5, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(woodRough, 5, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    warmOakCarved: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8b5a34,
      emissive: new THREE.Color(0x221208),
      emissiveIntensity: 0.14,
      bumpMap: woodBump,
      bumpScale: 0.028,
      roughnessMap: woodRough,
      roughness: 0.58,
      metalness: 0.06,
    })),
    oakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3820,
      bumpMap: woodBump,
      bumpScale: 0.024,
      roughness: 0.62,
      metalness: 0.05,
    })),
    plinthStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa4abb6,
      emissive: new THREE.Color(0x1e222a),
      emissiveIntensity: 0.18,
      bumpMap: ashlarBump,
      bumpScale: 0.04,
      roughnessMap: ashlarRough,
      roughness: 0.78,
      metalness: 0.06,
    })),
    hearthSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e7582,
      emissive: new THREE.Color(0x2a180c),
      emissiveIntensity: 0.16,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 2),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 2),
      roughness: 0.52,
      metalness: 0.12,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x353c48,
      emissive: new THREE.Color(0x161418),
      emissiveIntensity: 0.16,
      bumpMap: ironBump,
      bumpScale: 0.02,
      roughnessMap: ironRough,
      roughness: 0.38,
      metalness: 0.78,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6be68,
      emissive: new THREE.Color(0x3a2608),
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.86,
    })),
    amberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffb448),
      emissiveIntensity: 2.35,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
    })),
    wickFlame: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2 })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x16110e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景厚重橡木拱梁与锻铁吊灯框景（z = frontZ = 3.35）
  //    柱位 x = -14.8, -5.58, +5.58, +14.8（中央主跨净宽 10.72m，零遮挡 4 机位！）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'northwind_near_foreground_timber_arcade';
  group.add(fgGroup);

  const fgPierXs = [-14.8, -5.58, 5.58, 14.8];
  const stonePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.78, 0.72));
  const stoneCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.80));
  const postCoreGeo = tracker.geo(new THREE.BoxGeometry(0.42, 5.55, 0.46));
  const chamferStripGeo = tracker.geo(new THREE.BoxGeometry(0.08, 5.42, 0.50));
  const postCapitalGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.62));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.47, 0.11, 0.51));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Group();
    pier.position.set(px, 0, frontZ);

    // 粗石基座 + 石压顶
    const plinth = new THREE.Mesh(stonePlinthGeo, mats.plinthStone);
    plinth.position.y = 0.39;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.plinthStone);
    cap.position.y = 0.82;
    pier.add(plinth, cap);

    // 厚重橡木方柱 + 倒角木肋 + 柱头
    const post = new THREE.Mesh(postCoreGeo, mats.fgOak);
    post.position.y = 3.60;
    post.castShadow = true;
    pier.add(post);

    [-0.20, 0.20].forEach((ox) => {
      const strip = new THREE.Mesh(chamferStripGeo, mats.oakTrim);
      strip.position.set(ox, 3.60, 0);
      pier.add(strip);
    });

    const pCap = new THREE.Mesh(postCapitalGeo, mats.fgOakBeam);
    pCap.position.y = 6.08;
    pier.add(pCap);

    // 3 道锻铁加固箍带 + 香槟金铆钉
    [1.35, 3.45, 5.45].forEach((sy) => {
      const strap = new THREE.Mesh(ironStrapGeo, mats.forgedIron);
      strap.position.y = sy;
      pier.add(strap);
      [-0.14, 0.14].forEach((rx) => {
        const rv = new THREE.Mesh(rivetGeo, mats.champagneGold);
        rv.position.set(rx, sy, 0.26);
        pier.add(rv);
      });
    });

    fgGroup.add(pier);
    addContactShadow(px, frontZ, 1.38, 1.24, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 构建 3 跨雕花弧形橡木拱梁（ExtrudeGeometry 真实弧底，跨中 y>=5.76，严不压低中央视野）
  function buildCarvedOakArchSpan(xLeft, xRight, archMidBottomY, endBottomY, topY) {
    const spanW = xRight - xLeft;
    const halfW = spanW * 0.5;
    const cx = (xLeft + xRight) * 0.5;

    const sh = new THREE.Shape();
    sh.moveTo(-halfW, endBottomY);
    sh.quadraticCurveTo(-halfW * 0.45, archMidBottomY, 0, archMidBottomY + 0.08);
    sh.quadraticCurveTo(halfW * 0.45, archMidBottomY, halfW, endBottomY);
    sh.lineTo(halfW, topY);
    sh.lineTo(-halfW, topY);
    sh.closePath();

    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 24,
    }));
    geo.translate(0, 0, -0.22);

    const beam = new THREE.Mesh(geo, mats.fgOakBeam);
    beam.position.set(cx, 0, frontZ);
    beam.castShadow = true;
    fgGroup.add(beam);

    // 跨中锻铁拉筋铁牌 + 鎏金北境星徽铆扣
    const tiePlate = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.46, topY - archMidBottomY + 0.04, 0.56)),
      mats.forgedIron
    );
    tiePlate.position.set(cx, (topY + archMidBottomY) * 0.5 + 0.02, frontZ);
    const keyMedallion = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.13, 0)),
      mats.champagneGold
    );
    keyMedallion.scale.set(1.0, 1.35, 0.42);
    keyMedallion.position.set(cx, (topY + archMidBottomY) * 0.5 + 0.02, frontZ + 0.29);
    fgGroup.add(tiePlate, keyMedallion);
  }

  // 左翼跨 / 中央主跨（11.16m 大净跨）/ 右翼跨
  buildCarvedOakArchSpan(-14.8, -5.58, 5.72, 5.05, 6.42);
  buildCarvedOakArchSpan(-5.58, 5.58, 5.78, 5.02, 6.46);
  buildCarvedOakArchSpan(5.58, 14.8, 5.72, 5.05, 6.42);

  // 顶部贯通橡木封檐横梁（无缝衔接屋顶高度）
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.24, 0.58)),
    mats.fgOak
  );
  crownBeam.position.set(0, 6.52, frontZ);
  fgGroup.add(crownBeam);

  // 雕花橡木弧形斜撑托木（仅紧贴立柱上方，增强厚重木构力量感且不侵入视野）
  function buildKneeBrace(pierX, dirSign) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierX + dirSign * 0.20, 4.32, frontZ),
      new THREE.Vector3(pierX + dirSign * 0.52, 4.86, frontZ),
      new THREE.Vector3(pierX + dirSign * 1.08, 5.26, frontZ),
    ]);
    const brace = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.105, 8, false)),
      mats.fgOak
    );
    fgGroup.add(brace);
  }
  buildKneeBrace(-14.8, 1);
  buildKneeBrace(-5.58, -1);
  buildKneeBrace(-5.58, 1);
  buildKneeBrace(5.58, -1);
  buildKneeBrace(5.58, 1);
  buildKneeBrace(14.8, -1);

  // 前景锻铁卷草悬吊暖灯架（4 盏：主跨左右 ±4.88 高处 y=4.74，两翼 ±10.2 高处 y=5.12；零 PointLight！）
  const fgLanterns = [];
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.115, 0.34, 6));
  const lanternCapGeo = tracker.geo(new THREE.ConeGeometry(0.21, 0.18, 6));
  const lanternBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.05, 0.10, 6));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5));
  const lanternFlameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.13, 6));

  function buildHangingIronLantern(x, y, z, bracketDir, phase) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    // 锻铁卷草悬臂（由相邻立柱或拱梁伸出）
    if (bracketDir !== 0) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.66, 0.34, 0),
        new THREE.Vector3(-bracketDir * 0.36, 0.44, 0),
        new THREE.Vector3(-bracketDir * 0.08, 0.36, 0),
        new THREE.Vector3(0, 0.24, 0),
      ]);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.024, 7, false)),
        mats.forgedIron
      );
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.64, 0.06, 0),
        new THREE.Vector3(-bracketDir * 0.42, 0.16, 0),
        new THREE.Vector3(-bracketDir * 0.32, 0.34, 0),
        new THREE.Vector3(-bracketDir * 0.48, 0.32, 0),
      ]);
      const scroll = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.014, 6, false)),
        mats.forgedIron
      );
      lg.add(arm, scroll);
    } else {
      const chain = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6)),
        mats.forgedIron
      );
      chain.position.y = 0.56;
      lg.add(chain);
    }

    // 可微摆的灯笼本体
    const pivot = new THREE.Group();
    pivot.position.y = 0.24;

    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.045, 0.011, 6, 12)), mats.champagneGold);
    const cap = new THREE.Mesh(lanternCapGeo, mats.forgedIron);
    cap.position.y = -0.14;
    const glass = new THREE.Mesh(lanternCageGeo, mats.amberGlass);
    glass.position.y = -0.38;
    const base = new THREE.Mesh(lanternBaseGeo, mats.forgedIron);
    base.position.y = -0.59;
    const flame = new THREE.Mesh(lanternFlameGeo, mats.wickFlame);
    flame.position.y = -0.39;
    pivot.add(ring, cap, glass, base, flame);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(lanternRibGeo, mats.forgedIron);
      rib.position.set(Math.cos(a) * 0.145, -0.38, Math.sin(a) * 0.145);
      rib.rotation.z = -Math.cos(a) * 0.1;
      rib.rotation.x = Math.sin(a) * 0.1;
      pivot.add(rib);
    }

    // 暖金双层柔光晕（无 PointLight，明亮通透）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffca6a,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.38;
    halo.scale.set(2.15, 2.15, 1);
    pivot.add(halo);

    lg.add(pivot);
    fgGroup.add(lg);
    fgLanterns.push({ pivot, flame, haloMat, halo, phase });
  }

  buildHangingIronLantern(-4.92, 4.78, frontZ, 1, 0.4);
  buildHangingIronLantern(4.92, 4.78, frontZ, -1, 2.1);
  buildHangingIronLantern(-10.2, 5.22, frontZ, 0, 3.6);
  buildHangingIronLantern(10.2, 5.22, frontZ, 0, 5.0);

  // 前景下沿立柱角低矮橡木围栏与半掩酒桶角影（严格限制在 |x| >= 5.08 边角，中央完全净空！）
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.22),
    new THREE.Vector2(0.37, 0.42),
    new THREE.Vector2(0.35, 0.62),
    new THREE.Vector2(0.29, 0.78),
    new THREE.Vector2(0.26, 0.80),
    new THREE.Vector2(0.002, 0.76),
  ];
  const fgBarrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 16));
  const fgHoopGeo = tracker.geo(new THREE.TorusGeometry(0.356, 0.018, 6, 18));
  fgHoopGeo.rotateX(Math.PI * 0.5);

  const cornerClusterSpecs = [
    { x: -6.12, z: frontZ + 0.42, dir: -1 },
    { x: 6.12, z: frontZ + 0.42, dir: 1 },
    { x: -13.95, z: frontZ + 0.36, dir: 1 },
    { x: 13.95, z: frontZ + 0.36, dir: -1 },
  ];
  for (let i = 0; i < cornerClusterSpecs.length; i++) {
    const cs = cornerClusterSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);

    // 矮橡木角栏段（宽 1.1m, 高 0.68m，只在景框左下/右下角落）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.09, 0.14)), mats.fgOak);
    railTop.position.set(0, 0.64, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.07, 0.08)), mats.oakTrim);
    railMid.position.set(0, 0.36, 0);
    const balPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.72, 0.14)), mats.fgOak);
    balPost.position.set(cs.dir * 0.52, 0.36, 0);
    cg.add(railTop, railMid, balPost);

    // 靠柱脚的弧腹橡木角桶（LatheGeometry + 双铁箍）
    const barrel = new THREE.Mesh(fgBarrelGeo, mats.warmOakCarved);
    barrel.position.set(-cs.dir * 0.24, 0, 0.14);
    barrel.scale.setScalar(0.92);
    const h1 = new THREE.Mesh(fgHoopGeo, mats.forgedIron);
    h1.position.set(-cs.dir * 0.24, 0.20, 0.14);
    h1.scale.setScalar(0.90);
    const h2 = new THREE.Mesh(fgHoopGeo, mats.forgedIron);
    h2.position.set(-cs.dir * 0.24, 0.54, 0.14);
    h2.scale.setScalar(0.91);
    cg.add(barrel, h1, h2);

    fgGroup.add(cg);
    addContactShadow(cs.x - cs.dir * 0.24, cs.z + 0.14, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
    addContactShadow(cs.x, cs.z, 1.35, 0.42, 0.34, { shape: 'rect', y: 0.008 });
  }

  // =========================================================================
  // 2. R3 中景解积木化：壁炉石劵与隅石、双窗木石拱套、护墙嵌板、吧台立面、纹章挂毯
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'northwind_near_midground_architecture';
  group.add(midGroup);

  // 2a. 中央石壁炉解积木化（x = -0.6, z = -3.22）：斜角粗石哥特拱劵 + 烟囱错缝隅石 + 防火压边石板
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 2.34,
    height: 2.36,
    frameWidth: 0.32,
    depth: 0.38,
    springRatio: 0.58,
    color: 0x9aa0aa,
    accentColor: 0xdfb462,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(-0.6, 0.22, -2.86);
  midGroup.add(hearthArch);

  // 壁炉烟囱胸墙四角错缝粗石隅石（InstancedMesh + ashlar PBR，彻底去盒子感）
  {
    const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.26, 0.24));
    const quoinSpecs = [];
    for (let row = 0; row < 6; row++) {
      const qy = 2.92 + row * 0.31;
      const longSide = row % 2 === 0 ? 1.18 : 0.85;
      quoinSpecs.push({ x: -0.6 - 1.62, y: qy, z: -2.74, sx: longSide });
      quoinSpecs.push({ x: -0.6 + 1.62, y: qy, z: -2.74, sx: longSide });
    }
    for (let row = 0; row < 8; row++) {
      const qy = 4.92 + row * 0.34;
      const longSide = row % 2 === 0 ? 1.12 : 0.82;
      quoinSpecs.push({ x: -0.6 - 1.17, y: qy, z: -2.86, sx: longSide });
      quoinSpecs.push({ x: -0.6 + 1.17, y: qy, z: -2.86, sx: longSide });
    }
    const quoinInst = new THREE.InstancedMesh(quoinGeo, mats.plinthStone, quoinSpecs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < quoinSpecs.length; i++) {
      const q = quoinSpecs[i];
      dummy.position.set(q.x, q.y, q.z);
      dummy.scale.set(q.sx, 1, 1);
      dummy.updateMatrix();
      quoinInst.setMatrixAt(i, dummy.matrix);
    }
    quoinInst.instanceMatrix.needsUpdate = true;
    midGroup.add(quoinInst);
  }

  // 壁炉厚木炉架下双牛腿雕花石托 + 熟铁炉角钉
  [-1.65, 0.45].forEach((cx) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.44)), mats.oakTrim);
    corbel.position.set(cx, 2.40, -2.92);
    midGroup.add(corbel);
  });

  // 壁炉口前弧边石板防火 hearth 压边 + 暖橘余光反光片（R4 核心细节）
  const hearthApronShape = new THREE.Shape();
  hearthApronShape.moveTo(-2.36, 0);
  hearthApronShape.lineTo(2.36, 0);
  hearthApronShape.quadraticCurveTo(2.36, 0.72, 1.85, 0.88);
  hearthApronShape.lineTo(-1.85, 0.88);
  hearthApronShape.quadraticCurveTo(-2.36, 0.72, -2.36, 0);
  hearthApronShape.closePath();

  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(hearthApronShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.02,
    bevelSegments: 2,
  }));
  apronGeo.rotateX(Math.PI * 0.5);
  const hearthApron = new THREE.Mesh(apronGeo, mats.hearthSlate);
  hearthApron.position.set(-0.6, 0.044, -2.22);
  hearthApron.receiveShadow = true;
  midGroup.add(hearthApron);

  // 防火压边前方的暖橘余光地面反光片（随火舌呼吸微颤）
  const hearthReflectMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffa44c,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthReflect = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 2.4)), hearthReflectMat);
  hearthReflect.rotation.x = -Math.PI * 0.5;
  hearthReflect.position.set(-0.6, 0.026, -1.55);
  midGroup.add(hearthReflect);

  // 2b. 后墙双暴雪窗外缘斜角石木哥特拱套（内净口 3.04×3.92 完整包覆窗洞，100% 不遮窗景！）
  [-6.8, 9.8].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 3.04,
      height: 3.92,
      frameWidth: 0.20,
      depth: 0.22,
      springRatio: 0.74,
      color: 0x865d3f,
      accentColor: 0xe6be68,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.44, backZ + 0.34);
    midGroup.add(winArch);

    // 窗台下双雕花橡木托架
    [-1.25, 1.25].forEach((ox) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.28)), mats.oakTrim);
      br.position.set(wx + ox, 1.22, backZ + 0.38);
      midGroup.add(br);
    });
  });

  // 2c. 护墙橡木板浮雕嵌板与熟铁角钉（沿后墙非遮挡段，打破平面长条板）
  {
    const panelCenters = [-13.7, -9.4, -7.45, -6.15, -4.0, 2.45, 9.15, 10.45, 12.95];
    const panelOuterGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.86, 0.045));
    const panelInnerGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.66, 0.06));
    const panelOuterInst = new THREE.InstancedMesh(panelOuterGeo, mats.oakTrim, panelCenters.length);
    const panelInnerInst = new THREE.InstancedMesh(panelInnerGeo, mats.warmOakCarved, panelCenters.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < panelCenters.length; i++) {
      dummy.position.set(panelCenters[i], 0.68, backZ + 0.35);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      panelOuterInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(panelCenters[i], 0.68, backZ + 0.358);
      dummy.updateMatrix();
      panelInnerInst.setMatrixAt(i, dummy.matrix);
    }
    panelOuterInst.instanceMatrix.needsUpdate = true;
    panelInnerInst.instanceMatrix.needsUpdate = true;
    midGroup.add(panelOuterInst, panelInnerInst);
  }

  // 2d. 右中区长吧台立面解积木化（barCounter 正面 z = -1.14, x ∈ [3.8, 9.0]）
  {
    const barFrontZ = -1.14;
    const pilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 1.02, 10));
    const recessGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.72, 0.045));
    const trimGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.56, 0.06));
    const studGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

    // 6 根车削橡木壁柱 + 5 组倒角浮雕槽板 + 锻铁角箍铆钉
    for (let p = 0; p < 6; p++) {
      const px = 3.92 + p * 0.99;
      const pil = new THREE.Mesh(pilasterGeo, mats.oakTrim);
      pil.position.set(px, 0.54, barFrontZ + 0.02);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.09, 0.12)), mats.forgedIron);
      collar.position.set(px, 0.98, barFrontZ + 0.02);
      midGroup.add(pil, collar);

      if (p < 5) {
        const mx = px + 0.495;
        const rec = new THREE.Mesh(recessGeo, mats.oakTrim);
        rec.position.set(mx, 0.55, barFrontZ + 0.012);
        const inn = new THREE.Mesh(trimGeo, mats.warmOakCarved);
        inn.position.set(mx, 0.55, barFrontZ + 0.022);
        midGroup.add(rec, inn);
        // 四角黄铜铆钉
        [[-0.27, 0.21], [0.27, 0.21], [-0.27, -0.21], [0.27, -0.21]].forEach(([ox, oy]) => {
          const st = new THREE.Mesh(studGeo, mats.champagneGold);
          st.position.set(mx + ox, 0.55 + oy, barFrontZ + 0.056);
          midGroup.add(st);
        });
      }
    }
    // 吧台台面下方雕花齿饰条
    const barMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.32, 0.06, 0.10)), mats.champagneGold);
    barMolding.position.set(6.4, 1.04, barFrontZ + 0.04);
    midGroup.add(barMolding);
  }

  // 2e. 深红鎏金 & 北境冰蓝毛呢纹章挂毯（H.createDrapedFabricBanner，严格避开双窗/地图/招牌/狼盾！）
  const swayingFabrics = [];
  const tapestrySpecs = [
    // 后墙左端高墙：北境冰蓝银霜纹章垂旗
    { x: -13.65, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 1.02, h: 2.35, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.065, phase: 0.4 },
    // 壁炉左侧高墙（作战图 y<=3.68 之上）：深红鎏金炉火纹章垂旗
    { x: -3.25, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 0.94, h: 2.15, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 3, fold: 0.065, phase: 1.3 },
    // 壁炉右侧高墙（悬壁狼盾 y<=3.75 之上）：深红鎏金炉火纹章垂旗
    { x: 2.45, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 0.94, h: 2.15, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 3, fold: 0.065, phase: 2.2 },
    // 后墙右端高墙（悬赏菜单板 y<=3.6 之上）：北境冰蓝银霜纹章垂旗
    { x: 13.05, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 1.02, h: 2.35, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.065, phase: 3.1 },
    // 西山墙南门上方高处大幅深红纹章挂毯
    { x: -14.96, y: 5.35, z: -1.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.65, h: 2.65, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 4, fold: 0.08, phase: 4.0 },
    // 东山墙前线门上方高处大幅北境冰蓝纹章挂毯
    { x: 14.96, y: 5.35, z: -1.45, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.65, h: 2.65, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.08, phase: 4.9 },
  ];
  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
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
    banner.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) banner.rotation.y = ts.rotY;
    midGroup.add(banner);
    if (typeof banner.update === 'function') {
      swayingFabrics.push({ handle: banner, phase: ts.phase, scale: ts.style === 'tapestry' ? 0.42 : 0.65 });
    }
  }

  // =========================================================================
  // 3. R4 地板融雪反光滩（H.createWetPuddleMirror，联动脚步涟漪）与全场景接触阴影扎根
  // =========================================================================
  const puddleEntries = [];
  const puddleSpecs = [
    // 左南门入口融雪木板湿渍
    { x: -13.15, z: 1.05, rx: 1.24, rz: 0.74, col: 0x9ac6ee, baseOp: 0.68, seed: 17 },
    // 右冰封峡谷前线铁大门入口融雪湿渍
    { x: 13.05, z: 0.55, rx: 1.32, rz: 0.78, col: 0x8cc2f2, baseOp: 0.74, seed: 29 },
    // 左后观景侧门脚印化雪湿渍
    { x: -11.85, z: -2.02, rx: 0.94, rz: 0.58, col: 0x9ecbf0, baseOp: 0.60, seed: 43 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.022, // 略高于原场景旧湿斑 y=0.018，零 Z-fighting
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      lastRipple: -10,
    });
  }

  // 全场景家具、餐桌、长凳、吧台、壁炉座、酒桶、立柱接触阴影贴片（彻底去悬浮！）
  // (a) 中央壁炉座、防火石板、柴垛、火钳架
  addContactShadow(-0.6, -2.62, 4.95, 2.25, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(2.12, -3.05, 1.25, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-2.92, -2.80, 0.68, 0.68, 0.38, { shape: 'oval', y: 0.009 });

  // (b) 作战图下战情木案几 (-4.0, -2.95)
  addContactShadow(-4.0, -2.95, 2.75, 1.38, 0.44, { shape: 'rect', y: 0.009 });

  // (c) 长吧台底座、背后酒架、3 张高脚吧台凳
  addContactShadow(6.4, -1.58, 5.75, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(6.3, -3.32, 4.95, 0.95, 0.40, { shape: 'rect', y: 0.008 });
  [5.05, 6.45, 7.85].forEach((sx) => {
    addContactShadow(sx, -0.72, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.009 });
  });

  // (d) 炉畔小圆木桌 (2.45, -0.25)
  addContactShadow(2.45, -0.25, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });

  // (e) 原场景两组橡木长餐桌及南北长凳
  [
    { x: -9.1, z: 1.55, rotY: 0.06 },
    { x: 10.2, z: 1.55, rotY: -0.08 },
  ].forEach((tb) => {
    addContactShadow(tb.x, tb.z, 2.85, 1.52, 0.46, { shape: 'rect', y: 0.009, rotY: tb.rotY });
    const s = Math.sin(tb.rotY);
    const c = Math.cos(tb.rotY);
    [-0.84, 0.84].forEach((bz) => {
      addContactShadow(tb.x + bz * s, tb.z + bz * c, 2.42, 0.66, 0.38, { shape: 'rect', y: 0.008, rotY: tb.rotY });
    });
  });

  // (f) 原场景前景角落木桶、雪地皮靴、后墙 8 根原木立柱、两侧前收口柱
  [-14.55, 14.55].forEach((kx) => {
    addContactShadow(kx, 2.62, 1.15, 1.15, 0.44, { shape: 'oval', y: 0.009 });
  });
  [-10.56, 1.36].forEach((bx) => {
    addContactShadow(bx, -3.14, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  });
  [-14.8, -10.5, -5.25, -2.55, 1.35, 5.15, 11.4, 14.8].forEach((px) => {
    addContactShadow(px, backZ + 0.42, 0.88, 0.82, 0.38, { shape: 'rect', y: 0.008 });
  });
  [-15.23, 15.23].forEach((ex) => {
    addContactShadow(ex, 2.72, 1.05, 1.05, 0.42, { shape: 'rect', y: 0.008 });
  });

  // (g) 深红毛绒地毯四周咬地柔影带 & 后墙踢脚柔影带
  addContactShadow(-0.6, -1.42, 6.9, 0.34, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-0.6, 2.12, 6.9, 0.34, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-4.02, 0.35, 0.38, 3.6, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(2.82, 0.35, 0.38, 3.6, 0.26, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4. 实时帧更新（零每帧 GC：挂毯微摆 + 前景锻铁灯芯呼吸 + 融雪滩脚步涟漪）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  const puddleEnv = { duskFactor: 0.35, nightFactor: 0.45, rainIntensity: 0.0 };
  let prevPlayerX = null;
  let prevPlayerZ = null;
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.4;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor !== undefined ? e.nightFactor : 0.7;

    // 4a. 前景 4 盏锻铁悬灯轻微气流摆动与暖琥珀灯芯呼吸
    const swayAmp = 0.02 + wind * 0.025;
    const warmBoost = 0.92 + night * 0.22 + dusk * 0.14;
    for (let i = 0; i < fgLanterns.length; i++) {
      const fl = fgLanterns[i];
      const ph = fl.phase;
      fl.pivot.rotation.z = Math.sin(elapsed * 1.15 + ph) * swayAmp;
      fl.pivot.rotation.x = Math.cos(elapsed * 0.85 + ph) * swayAmp * 0.55;
      const flick = 0.91 + 0.07 * Math.sin(elapsed * 8.4 + ph * 2.1) + 0.03 * Math.cos(elapsed * 14.3 + ph);
      fl.flame.scale.set(0.94 + 0.06 * Math.cos(elapsed * 9.0 + ph), Math.max(0.6, flick * 1.05), 0.94);
      fl.haloMat.opacity = Math.min(0.88, 0.58 * warmBoost * flick);
      const sc = 2.05 + 0.22 * flick;
      fl.halo.scale.set(sc, sc, 1);
    }
    mats.amberGlass.emissiveIntensity = 2.15 * warmBoost * (0.94 + 0.06 * Math.sin(elapsed * 7.6));

    // 4b. 壁炉前防火石板暖橘余光呼吸
    const hFlick = 0.88 + 0.08 * Math.sin(elapsed * 11.2) + 0.04 * Math.cos(elapsed * 17.5);
    hearthReflectMat.opacity = 0.30 * hFlick + night * 0.08;

    // 4c. 纹章挂毯室内暖气流轻柔微摆（软渲染隔帧分批）
    const nFab = swayingFabrics.length;
    if (nFab > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      const baseDraft = 0.18 + wind * 0.34;
      for (let i = start; i < nFab; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.scale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 4d. 3 处门口融雪木板反光滩：微反光调色 + 主角踩水脚步涟漪
    const px = typeof e.playerX === 'number' ? e.playerX : null;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : null;
    const moved = px !== null && pz !== null && prevPlayerX !== null && prevPlayerZ !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.014;
    prevPlayerX = px;
    prevPlayerZ = pz;

    puddleEnv.duskFactor = Math.max(0.28, dusk);
    puddleEnv.nightFactor = night * 0.65;
    puddleEnv.rainIntensity = (e.rainIntensity || 0) * 0.25;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, puddleEnv);
      if (moved && (elapsed - pe.lastRipple) > 0.36) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.92) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastRipple = elapsed;
        }
      }
    }

    frameTick++;
  }

  function dispose() {
    fgLanterns.length = 0;
    swayingFabrics.length = 0;
    puddleEntries.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
