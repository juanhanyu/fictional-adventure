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

  // 可逆隐藏原场景入口旧湿斑，交由 near.js 高精倒影融雪滩统一渲染，dispose() 100% 复原
  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);
      if (
        obj.name === 'northwind_base_entrance_puddle' ||
        (
          gType === 'PlaneGeometry' &&
          Math.abs((params.width || 0) - 2.1) < 0.08 &&
          Math.abs((params.height || 0) - 1.5) < 0.08 &&
          tmpWorld.y < 0.06 &&
          Math.abs(tmpWorld.x) > 12.0
        )
      ) {
        hideTemporarily(obj);
      }
    });
  }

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

  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('ashlar') : null;
  const plinthColorMap = cloneRepeatMap(worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('porcelain') : null, 1.5, 1.5);
  const plinthNormalMap = cloneRepeatMap(ashlarPbr ? ashlarPbr.normalMap : null, 1.5, 1.5);
  const plinthRoughMap = cloneRepeatMap((ashlarPbr && ashlarPbr.roughnessMap) || ashlarRough, 1.5, 1.5);

  /** 安全构建柔和暖琥珀渐变灯罩玻璃纹理（杜绝高亮过曝为纯白 #FFFFFF） */
  function createWarmAmberGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#b55616');
    grad.addColorStop(0.32, '#e28926');
    grad.addColorStop(0.58, '#f8be56');
    grad.addColorStop(0.84, '#df7e20');
    grad.addColorStop(1.0, '#9e4712');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    // 细微手工吹制玻璃气泡与垂直磨砂纹
    g.strokeStyle = 'rgba(255, 226, 160, 0.14)';
    g.lineWidth = 2;
    for (let x = 8; x < 128; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 128);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const amberGlassTex = createWarmAmberGlassTex();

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
      color: 0xa6adb8,
      ...(plinthColorMap ? { map: plinthColorMap } : {}),
      ...(plinthNormalMap
        ? { normalMap: plinthNormalMap, normalScale: new THREE.Vector2(1.05, 1.05) }
        : { bumpMap: ashlarBump, bumpScale: 0.045 }),
      ...(plinthRoughMap ? { roughnessMap: plinthRoughMap } : {}),
      emissive: new THREE.Color(0x1c2028),
      emissiveIntensity: 0.14,
      roughness: 0.80,
      metalness: 0.05,
    })),
    plinthTrimStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8d95a3,
      ...(plinthNormalMap
        ? { normalMap: plinthNormalMap, normalScale: new THREE.Vector2(0.85, 0.85) }
        : { bumpMap: ashlarBump, bumpScale: 0.035 }),
      roughness: 0.74,
      metalness: 0.06,
    })),
    hearthSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x625b55,
      emissive: new THREE.Color(0x22140a),
      emissiveIntensity: 0.09,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 2),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 2),
      roughness: 0.90,
      metalness: 0.02,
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
      color: 0xffd28a,
      ...(amberGlassTex ? { map: amberGlassTex, emissiveMap: amberGlassTex } : {}),
      emissive: new THREE.Color(0xe68422),
      emissiveIntensity: 0.92,
      roughness: 0.24,
      metalness: 0.04,
      transparent: true,
      opacity: 0.90,
    })),
    wickFlame: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 })),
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
  //    柱位 x = -14.8, -7.4, +7.4, +14.8（中央主跨扩宽至 14.8m，完整露出左侧狩猎油画与右侧整排长吧台！）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'northwind_near_foreground_timber_arcade';
  group.add(fgGroup);

  const fgPierXs = [-14.8, -7.4, 7.4, 14.8];

  // 倒角八边形粗石柱础截面（告别平直素灰方块！）
  function makeChamferedRectGeo(w, d, h, ch = 0.075) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI * 0.5);
    return tracker.geo(g);
  }
  const stoneFootingGeo = makeChamferedRectGeo(0.80, 0.84, 0.12, 0.08);
  const stonePlinthGeo = makeChamferedRectGeo(0.64, 0.68, 0.56, 0.075);
  const stoneCapGeo = makeChamferedRectGeo(0.76, 0.80, 0.09, 0.08);
  const stoneNeckGeo = makeChamferedRectGeo(0.56, 0.60, 0.07, 0.06);
  const postCoreGeo = tracker.geo(new THREE.BoxGeometry(0.42, 5.55, 0.46));
  const chamferStripGeo = tracker.geo(new THREE.BoxGeometry(0.08, 5.42, 0.50));
  const postCapitalGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.62));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.47, 0.11, 0.51));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Group();
    pier.position.set(px, 0, frontZ);

    // 三阶倒角粗石柱础 + 石压顶线脚 + 柱颈石环
    const footing = new THREE.Mesh(stoneFootingGeo, mats.plinthTrimStone);
    footing.position.y = 0.02;
    footing.receiveShadow = true;
    const plinth = new THREE.Mesh(stonePlinthGeo, mats.plinthStone);
    plinth.position.y = 0.16;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.plinthTrimStone);
    cap.position.y = 0.74;
    const neck = new THREE.Mesh(stoneNeckGeo, mats.plinthStone);
    neck.position.y = 0.85;
    pier.add(footing, plinth, cap, neck);

    // 厚重橡木方柱 + 倒角木肋 + 柱头
    const post = new THREE.Mesh(postCoreGeo, mats.fgOak);
    post.position.y = 3.62;
    post.castShadow = true;
    pier.add(post);

    [-0.20, 0.20].forEach((ox) => {
      const strip = new THREE.Mesh(chamferStripGeo, mats.oakTrim);
      strip.position.set(ox, 3.62, 0);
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
    addContactShadow(px, frontZ, 1.44, 1.30, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 构建 3 跨雕花弧形橡木拱梁（ExtrudeGeometry 真实弧底，去除中央下坠黑铁牌，绝不切入烟囱视野！）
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
  }

  // 左翼跨 / 中央大跨（14.8m 宽阔主跨）/ 右翼跨
  buildCarvedOakArchSpan(-14.8, -7.4, 5.74, 5.06, 6.42);
  buildCarvedOakArchSpan(-7.4, 7.4, 5.86, 5.10, 6.48);
  buildCarvedOakArchSpan(7.4, 14.8, 5.74, 5.06, 6.42);

  // 顶部贯通橡木封檐横梁（无缝衔接屋顶高度）
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.24, 0.58)),
    mats.fgOak
  );
  crownBeam.position.set(0, 6.52, frontZ);
  fgGroup.add(crownBeam);

  // 雕花橡木弧形斜撑托木（抬高起拱至 y=4.58，与下方锻铁灯架 100% 分离无穿插）
  function buildKneeBrace(pierX, dirSign) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierX + dirSign * 0.20, 4.58, frontZ),
      new THREE.Vector3(pierX + dirSign * 0.50, 5.06, frontZ),
      new THREE.Vector3(pierX + dirSign * 1.02, 5.38, frontZ),
    ]);
    const brace = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.10, 8, false)),
      mats.fgOak
    );
    fgGroup.add(brace);
  }
  buildKneeBrace(-14.8, 1);
  buildKneeBrace(-7.4, -1);
  buildKneeBrace(-7.4, 1);
  buildKneeBrace(7.4, -1);
  buildKneeBrace(7.4, 1);
  buildKneeBrace(14.8, -1);

  // 前景锻铁卷草悬吊暖灯架（4 盏：主跨左右 ±6.74 低位 y=4.08 严避斜撑，两翼 ±11.1 高处 y=5.22；零 PointLight！）
  const fgLanterns = [];
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.115, 0.34, 6));
  const lanternCapGeo = tracker.geo(new THREE.ConeGeometry(0.21, 0.18, 6));
  const lanternBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.05, 0.10, 6));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5));
  const lanternFlameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.13, 6));

  function buildHangingIronLantern(x, y, z, bracketDir, phase) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    // 锻铁卷草悬臂（由相邻立柱伸出，位于斜撑下方 24cm+ 零碰撞）
    if (bracketDir !== 0) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.66, 0.30, 0),
        new THREE.Vector3(-bracketDir * 0.36, 0.38, 0),
        new THREE.Vector3(-bracketDir * 0.08, 0.33, 0),
        new THREE.Vector3(0, 0.24, 0),
      ]);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.022, 7, false)),
        mats.forgedIron
      );
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.64, 0.04, 0),
        new THREE.Vector3(-bracketDir * 0.42, 0.14, 0),
        new THREE.Vector3(-bracketDir * 0.32, 0.30, 0),
        new THREE.Vector3(-bracketDir * 0.48, 0.28, 0),
      ]);
      const scroll = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.013, 6, false)),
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

    // 柔和暖琥珀光晕（克制不过曝，零 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.38;
    halo.scale.set(1.75, 1.75, 1);
    pivot.add(halo);

    lg.add(pivot);
    fgGroup.add(lg);
    fgLanterns.push({ pivot, flame, haloMat, halo, phase });
  }

  buildHangingIronLantern(-6.74, 4.08, frontZ, 1, 0.4);
  buildHangingIronLantern(6.74, 4.08, frontZ, -1, 2.1);
  buildHangingIronLantern(-11.1, 5.22, frontZ, 0, 3.6);
  buildHangingIronLantern(11.1, 5.22, frontZ, 0, 5.0);

  // 前景下沿立柱角低矮橡木围栏与精雕铆钉锻铁箍橡木角桶（紧贴 ±7.4 与 ±14.8 柱脚外侧，中央 14.8m 净空！）
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.22),
    new THREE.Vector2(0.37, 0.42),
    new THREE.Vector2(0.35, 0.62),
    new THREE.Vector2(0.29, 0.78),
    new THREE.Vector2(0.26, 0.80),
    new THREE.Vector2(0.25, 0.765),
    new THREE.Vector2(0.002, 0.765),
  ];
  const fgBarrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 20));
  const fgHoopGeo = tracker.geo(new THREE.TorusGeometry(0.356, 0.016, 6, 20));
  fgHoopGeo.rotateX(Math.PI * 0.5);
  const fgRivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));

  // 4 段低矮橡木角栏杆：以实际立柱中心 fgPierXs = [-14.8, -7.4, 7.4, 14.8] 与 z = frontZ 为基准精算起止坐标，
  // 靠柱端稳固榫入石柱础侧面（半宽 0.342），外端实接落地望柱，中央 14.8m 净空不变！
  const cornerClusterSpecs = [
    { pierX: -7.4, dir: -1 },
    { pierX: 7.4, dir: 1 },
    { pierX: -14.8, dir: 1 },
    { pierX: 14.8, dir: -1 },
  ];
  const cornerRailLen = 1.00; // 从 pierX + dir*0.28（深入石柱础 6.2cm）延至外端望柱中心 pierX + dir*1.28
  const cornerRailTopGeo = tracker.geo(new THREE.BoxGeometry(cornerRailLen, 0.09, 0.14));
  const cornerRailMidGeo = tracker.geo(new THREE.BoxGeometry(cornerRailLen, 0.07, 0.08));
  const cornerEndPostGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.72, 0.14));
  const cornerBalusterGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.62, 0.065));
  const cornerWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.44, 0.16));

  for (let i = 0; i < cornerClusterSpecs.length; i++) {
    const cs = cornerClusterSpecs[i];
    const railCenterX = cs.pierX + cs.dir * 0.78;
    const cg = new THREE.Group();
    cg.position.set(railCenterX, 0, frontZ);

    // 矮橡木角栏段（沿立柱中心线 z = frontZ，内端实插石柱础、外端实接望柱、中段双竖栏落地）
    const railTop = new THREE.Mesh(cornerRailTopGeo, mats.fgOak);
    railTop.position.set(0, 0.64, 0);
    const railMid = new THREE.Mesh(cornerRailMidGeo, mats.oakTrim);
    railMid.position.set(0, 0.36, 0);
    const balPost = new THREE.Mesh(cornerEndPostGeo, mats.fgOak);
    balPost.position.set(cs.dir * 0.50, 0.36, 0);
    const wallClamp = new THREE.Mesh(cornerWallPlateGeo, mats.forgedIron);
    wallClamp.position.set(-cs.dir * 0.435, 0.50, 0);
    const balA = new THREE.Mesh(cornerBalusterGeo, mats.oakTrim);
    balA.position.set(-cs.dir * 0.14, 0.31, 0);
    const balB = new THREE.Mesh(cornerBalusterGeo, mats.oakTrim);
    balB.position.set(cs.dir * 0.18, 0.31, 0);
    cg.add(railTop, railMid, balPost, wallClamp, balA, balB);

    // 靠栏前侧的弧腹铆钉橡木角桶（LatheGeometry + 三道铆钉铁/铜箍，严密贴地 y=0、离立柱石础与角栏均留 >= 7cm 净空零穿模！）
    const bLocalX = cs.dir * 0.10;
    const bLocalZ = 0.48;
    const barrel = new THREE.Mesh(fgBarrelGeo, mats.warmOakCarved);
    barrel.position.set(bLocalX, 0, bLocalZ);
    barrel.scale.setScalar(0.92);
    cg.add(barrel);
    [[0.16, 0.88, mats.forgedIron], [0.38, 0.96, mats.champagneGold], [0.58, 0.89, mats.forgedIron]].forEach(([hy, hs, hm], hi) => {
      const hp = new THREE.Mesh(fgHoopGeo, hm);
      hp.position.set(bLocalX, hy, bLocalZ);
      hp.scale.setScalar(hs);
      cg.add(hp);
      const hr = 0.356 * hs + 0.012;
      for (let rv = 0; rv < 6; rv++) {
        const ra = (rv / 6) * Math.PI * 2 + hi * 0.5;
        const rvt = new THREE.Mesh(fgRivetGeo, mats.champagneGold);
        rvt.position.set(bLocalX + Math.cos(ra) * hr, hy, bLocalZ + Math.sin(ra) * hr);
        cg.add(rvt);
      }
    });

    fgGroup.add(cg);
    addContactShadow(railCenterX + bLocalX, frontZ + bLocalZ, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
    addContactShadow(railCenterX + cs.dir * 0.05, frontZ, 1.18, 0.36, 0.34, { shape: 'rect', y: 0.008 });
  }

  // =========================================================================
  // 2. R3 中景细节精修：壁炉防火压边石板、窗台下木托架、护墙嵌板、二层回廊纹章挂旗
  //    （移除与主场景壁炉石拱、双窗石拱、雕花吧台正立面重叠的冲突叠层，保持唯一干净轮廓！）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'northwind_near_midground_architecture';
  group.add(midGroup);

  // 2a. 壁炉口前弧边石板防火 hearth 压边（前沿严格收束于 z <= -1.48，与深红金边地毯保留 10cm 干净木地板间距！）
  const hearthApronShape = new THREE.Shape();
  hearthApronShape.moveTo(-2.26, 0);
  hearthApronShape.lineTo(2.26, 0);
  hearthApronShape.quadraticCurveTo(2.26, 0.58, 1.78, 0.72);
  hearthApronShape.lineTo(-1.78, 0.72);
  hearthApronShape.quadraticCurveTo(-2.26, 0.58, -2.26, 0);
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

  // 灰石地台外缘紧贴木地板的深暗 AO 暗缝（消除灰石地台漂浮接缝感）
  const apronAoGeo = tracker.geo(new THREE.ShapeGeometry(hearthApronShape, 18));
  apronAoGeo.rotateX(Math.PI * 0.5);
  const apronAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0c0705,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const hearthApronAoSeam = new THREE.Mesh(apronAoGeo, apronAoMat);
  hearthApronAoSeam.scale.set(1.035, 1.0, 1.09);
  hearthApronAoSeam.position.set(-0.6, 0.0085, -2.22);
  hearthApronAoSeam.renderOrder = 1;
  midGroup.add(hearthApronAoSeam);

  // 防火压边前方的暖橘余光地面反光片（克制柔光，随火舌呼吸微颤）
  const hearthReflectMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xff9a44,
    transparent: true,
    opacity: 0.19,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthReflect = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.6, 1.9)), hearthReflectMat);
  hearthReflect.rotation.x = -Math.PI * 0.5;
  hearthReflect.position.set(-0.6, 0.017, -1.68);
  hearthReflect.renderOrder = 1;
  midGroup.add(hearthReflect);

  // 2b. 双暴雪窗内橡木窗台下方雕花橡木托架（移除重影哥特窗拱，保持唯一干净石拱窗洞！）
  [-6.8, 9.8].forEach((wx) => {
    [-1.25, 1.25].forEach((ox) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.30, 0.28)), mats.oakTrim);
      br.position.set(wx + ox, 1.26, backZ + 0.44);
      midGroup.add(br);
    });
  });

  // 2c. 护墙板竖向橡木装饰拼条（移除突兀素面棕色空框，尤其清净壁炉右后方 props 右上墙面！）
  {
    const stileXs = [-14.1, -13.1, -9.85, -8.85, -7.8, -6.8, -5.8, -4.5, -3.25, 8.85, 9.8, 10.75, 12.4, 13.5];
    const stileGeo = tracker.geo(new THREE.BoxGeometry(0.085, 1.18, 0.032));
    const stileInst = new THREE.InstancedMesh(stileGeo, mats.oakTrim, stileXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stileXs.length; i++) {
      dummy.position.set(stileXs[i], 0.68, backZ + 0.352);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stileInst.setMatrixAt(i, dummy.matrix);
    }
    stileInst.instanceMatrix.needsUpdate = true;
    midGroup.add(stileInst);
  }

  // 2d. GPT 二次元动漫风纹章挂旗（统一升级为 banner_wind_altar / banner_royal_capital，1:2 黄金比例零拉伸，贴实封檐梁/山墙并配锻铁墙锚托！）
  const swayingFabrics = [];
  const tapestrySpecs = [
    // 左端二层回廊封檐梁正面（梁面 z=-2.07 -> 旗位 z=-2.035 贴实梁面并补双墙锚托）
    { x: -13.65, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_wind_altar', anchor: 'top', w: 0.66, h: 1.32, pleats: 4, fold: 0.036, phase: 0.35, swayScale: 0.52, wallGap: 0.035 },
    // 壁炉左侧二层回廊封檐梁正面
    { x: -3.85, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_royal_capital', anchor: 'top', w: 0.66, h: 1.32, pleats: 3, fold: 0.036, phase: 1.15, swayScale: 0.54, wallGap: 0.035 },
    // 壁炉右侧二层回廊封檐梁正面（严控底缘 >= 3.80 高于银狼盾牌顶，零遮挡！）
    { x: 2.45, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_royal_capital', anchor: 'top', w: 0.62, h: 1.24, pleats: 4, fold: 0.034, phase: 2.65, swayScale: 0.42, wallGap: 0.035 },
    // 右端二层回廊封檐梁正面（严控底缘 >= 3.72 避开菜单墙）
    { x: 13.05, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_wind_altar', anchor: 'top', w: 0.66, h: 1.32, pleats: 3, fold: 0.036, phase: 3.45, swayScale: 0.46, wallGap: 0.035 },
    // 西山墙高处王都皇冠白翼长旗（石墙室内面 x=-15.08, 上墙面 -15.10 -> 内收至 x=-15.04 零浮空零穿石墙！）
    { x: -15.04, y: 5.25, z: -1.05, rotY: Math.PI * 0.5, rotZ: 0, key: 'banner_royal_capital', anchor: 'center', w: 1.04, h: 2.08, pleats: 4, fold: 0.034, phase: 4.0, swayScale: 0.34, wallGap: 0.060 },
    // 东山墙高处风暴苍蓝银翼长旗（石墙室内面 x=+15.08, 上墙面 +15.10 -> 内收至 x=+15.04 零浮空零穿石墙！）
    { x: 15.04, y: 5.25, z: -1.05, rotY: -Math.PI * 0.5, rotZ: 0, key: 'banner_wind_altar', anchor: 'center', w: 1.04, h: 2.08, pleats: 4, fold: 0.034, phase: 5.25, swayScale: 0.32, wallGap: 0.060 },
  ];
  const bannerWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.036));
  const bannerWallCollarGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.009, 6, 12));
  bannerWallCollarGeo.rotateY(Math.PI * 0.5);
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: ts.key,
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xd9b366,
          anchor: ts.anchor || 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#1d4f9c',
          accentColor: '#e8c776',
          emblem: 'crest',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          swallowtail: false,
          tieBack: false,
          fringe: true,
          withRod: true,
          anchor: ts.anchor || 'center',
        });
    // 补建左右锻铁墙锚法兰托座（严格贴死背后封檐梁 / 山墙面，彻底消除离墙浮空！）
    const rodLocalY = ts.anchor === 'top' ? 0.032 : (ts.h * 0.5 + 0.032);
    const gapZ = ts.wallGap || 0.04;
    const armLen = gapZ + 0.04;
    const wallArmGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, armLen, 8));
    wallArmGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      const bx = side * (ts.w * 0.44);
      const wallPlate = new THREE.Mesh(bannerWallPlateGeo, mats.forgedIron);
      wallPlate.position.set(bx, rodLocalY, -gapZ - 0.008);
      const wallArm = new THREE.Mesh(wallArmGeo, mats.forgedIron);
      wallArm.position.set(bx, rodLocalY, -armLen * 0.5 + 0.01);
      const collar = new THREE.Mesh(bannerWallCollarGeo, mats.forgedIron);
      collar.position.set(bx, rodLocalY, 0);
      banner.add(wallPlate, wallArm, collar);
    });
    banner.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) banner.rotation.y = ts.rotY;
    if (ts.rotZ) banner.rotation.z = ts.rotZ;
    midGroup.add(banner);
    if (typeof banner.update === 'function') {
      swayingFabrics.push({ handle: banner, phase: ts.phase, scale: ts.swayScale || 0.45 });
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
  // (a) 中央壁炉座、防火石板、柴垛、火钳架（与新火钳位 (-2.62, -2.50) 100% 同步）
  addContactShadow(-0.6, -2.62, 4.95, 2.25, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(2.12, -3.05, 1.25, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-2.62, -2.50, 0.62, 0.62, 0.38, { shape: 'oval', y: 0.009 });

  // (b) 作战图下战情木案几（与左移后 mapDesk 中心 (-4.11, -2.95) 同步）
  addContactShadow(-4.11, -2.95, 2.12, 1.18, 0.44, { shape: 'rect', y: 0.009 });

  // (c) 长吧台底座、内收后酒架、3 张微错落高脚吧台凳
  addContactShadow(6.4, -1.58, 5.75, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(6.14, -3.32, 4.24, 0.95, 0.40, { shape: 'rect', y: 0.008 });
  [[4.98, -0.62], [6.48, -0.74], [7.78, -0.58]].forEach(([sx, sz]) => {
    addContactShadow(sx, sz, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.009 });
  });

  // (d) 炉畔小圆木桌 (2.45, -0.25)
  addContactShadow(2.45, -0.25, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });

  // (e) 原场景两组橡木长餐桌及南北木椅（与移出主步行走廊后的卡座位同步）
  [
    { x: -10.85, z: 2.92, rotY: 0.04 },
    { x: 10.85, z: 2.92, rotY: -0.04 },
  ].forEach((tb) => {
    addContactShadow(tb.x, tb.z, 2.85, 1.48, 0.46, { shape: 'rect', y: 0.009, rotY: tb.rotY });
    const s = Math.sin(tb.rotY);
    const c = Math.cos(tb.rotY);
    [-0.72, 0.72].forEach((bz) => {
      addContactShadow(tb.x + bz * s, tb.z + bz * c, 2.38, 0.62, 0.38, { shape: 'rect', y: 0.008, rotY: tb.rotY });
    });
  });

  // (f) 原场景前景角落木桶、雪地皮靴、后墙 8 根原木立柱（5.15 -> 3.78 同步！）、两侧前收口柱
  [-14.30, 14.30].forEach((kx) => {
    addContactShadow(kx, 2.50, 1.15, 1.15, 0.44, { shape: 'oval', y: 0.009 });
  });
  addContactShadow(-10.56, -3.14, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  [-14.8, -10.5, -5.25, -2.55, 1.35, 3.78, 11.4, 14.8].forEach((px) => {
    addContactShadow(px, backZ + 0.42, 0.90, 0.84, 0.50, { shape: 'rect', y: 0.008 });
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
      fl.haloMat.opacity = Math.min(0.56, 0.36 * warmBoost * flick);
      const sc = 1.68 + 0.16 * flick;
      fl.halo.scale.set(sc, sc, 1);
    }
    mats.amberGlass.emissiveIntensity = Math.min(1.22, 0.88 * warmBoost * (0.94 + 0.06 * Math.sin(elapsed * 7.6)));

    // 4b. 壁炉前防火石板暖橘余光呼吸（克制防洗白地毯与主角接触影）
    const hFlick = 0.88 + 0.08 * Math.sin(elapsed * 11.2) + 0.04 * Math.cos(elapsed * 17.5);
    hearthReflectMat.opacity = 0.16 * hFlick + night * 0.04;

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
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    fgLanterns.length = 0;
    swayingFabrics.length = 0;
    puddleEntries.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
