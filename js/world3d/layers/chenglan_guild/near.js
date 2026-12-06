/**
 * js/world3d/layers/chenglan_guild/near.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）前景框景、中景建筑解积木化与接触光影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R7）：
 * 1. R2 电影级 HD-2D 前景框景（z = 5.85 > walkBounds.maxZ + 0.6，严避现有两张前景长桌与四机位中央视锥）：
 *    五跨厚重雕花深橡木锻铁镶金哥特拱廊（H.createExtrudedGothicArch）+ 石砌柱础斜撑托架 +
 *    左右高悬澄岚水镇官方徽旗（H.createHeraldicBannerMesh · banner_chenglan_town）+ 上缘木梁斜角框。
 * 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化：
 *    结合 worldTex.bumps / roughness（ashlar / walnut / iron）打造厚重斜角石木拱框、锻铁铆钉饰带、
 *    柜台后壁核心冒险者公会主徽浮雕牌（H.createHeraldicPlaqueMesh · crest_adventurer_guild）、
 *    二层木栏及东西侧壁官方徽旗/公会主徽交错垂旗（H.createHeraldicBannerMesh）与厚重高窗帷幕。
 * 3. R4 橡木地板微湿反光与全场景接触阴影扎根：
 *    3 处克制低透地板抛光/微湿酒水与雨雪鞋印薄镜（H.createWetPuddleMirror，严避出口与中心走道）；
 *    为 7 根主立柱、壁炉石台、委托公告板、玛莎柜台与档案架、吧台与酒桶、全部现有长桌长凳、衣帽架、
 *    武器架、补给箱堆、地毯边缘及前景拱柱脚下逐一铺设 H.createContactShadowDecal，彻底去悬浮。
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, texLib, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.6 (3.4) 之外，并清越前景长桌外沿 (z = 5.39)
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.05, 5.85);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };

  // 共享纯净整石 carvedMarble / marble PBR 与胡桃木/锻铁贴图（严禁 stoneWall 砖缝与 ashlar 斑马纹理）
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || (worldTex && worldTex.bumps ? worldTex.bumps.marble : null) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (worldTex && worldTex.roughness ? worldTex.roughness.marble : null) || (marbleLib && marbleLib.roughnessMap) || null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const oakPlankBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneRepeatMap(worldTex.woodPlanks('dark').map, 2, 4)
    : null;

  function upgradeArchSurface(archGroup, mode = 'marble') {
    if (!archGroup || typeof archGroup.traverse !== 'function') return archGroup;
    archGroup.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (mat.transparent || mat.metalness >= 0.5) return;
      if (mode === 'wood') {
        if (walnutBump) {
          mat.bumpMap = walnutBump;
          mat.bumpScale = 0.020;
        }
        if (walnutRough) mat.roughnessMap = walnutRough;
        mat.roughness = 0.68;
      } else {
        if (carvedMarbleMap && !mat.map) mat.map = carvedMarbleMap;
        if (marbleNormal) {
          mat.normalMap = marbleNormal;
          if (mat.normalScale && typeof mat.normalScale.set === 'function') mat.normalScale.set(0.42, 0.42);
          mat.bumpMap = null;
        } else if (marbleBump) {
          mat.bumpMap = marbleBump;
          mat.bumpScale = 0.020;
        }
        if (marbleRough) mat.roughnessMap = marbleRough;
        mat.roughness = 0.56;
      }
      mat.needsUpdate = true;
    });
    return archGroup;
  }

  // =========================================================================
  // 共享 PBR 温润江南-北境公会材质库（全部托管于 tracker.mat）
  // =========================================================================
  const mats = {
    agedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: oakPlankBase,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4528,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a7e70,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.68,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f6458,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.48, 0.48) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.024 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.72,
      metalness: 0.05,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22262f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.28,
      metalness: 0.88,
    })),
  };

  // 紧凑精工旗帜横杆构建器（精确控宽 width + 0.14，告别超长矛杆穿柱，适配独立挂臂净空）
  const compactFinialPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.020),
    new THREE.Vector2(0.022, 0.048),
    new THREE.Vector2(0.030, 0.068),
    new THREE.Vector2(0.009, 0.106),
    new THREE.Vector2(0.002, 0.120),
  ];
  const compactFinialProto = tracker.geo(new THREE.LatheGeometry(compactFinialPts, 10));
  function addCompactBannerRod(targetGroup, {
    width,
    height,
    anchor = 'center',
    bracketDepth = 0,
    bracketMat = mats.forgedIron,
    rodOverhang = 0.14,
    finialScale = 1.0,
  }) {
    const rodLen = width + rodOverhang;
    const rodY = anchor === 'top' ? 0.032 : (height * 0.5 + 0.032);
    const rodGrp = new THREE.Group();
    const bar = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, rodLen, 10)),
      mats.agedBrass
    );
    bar.rotation.z = Math.PI * 0.5;
    bar.position.y = rodY;
    rodGrp.add(bar);

    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(compactFinialProto, mats.agedBrass);
      fin.rotation.z = -side * Math.PI * 0.5;
      if (finialScale !== 1.0) fin.scale.setScalar(finialScale);
      fin.position.set(side * (rodLen * 0.5), rodY, 0);
      rodGrp.add(fin);
    });

    const ringCount = Math.max(4, Math.min(8, Math.round(width * 4.5)));
    const ringGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 10));
    ringGeo.rotateY(Math.PI * 0.5);
    for (let r = 0; r < ringCount; r++) {
      const u = (r + 0.5) / ringCount;
      const ring = new THREE.Mesh(ringGeo, mats.agedBrass);
      ring.position.set((u - 0.5) * width * 0.90, rodY - 0.006, 0);
      rodGrp.add(ring);
    }

    if (bracketDepth > 0.01) {
      const armGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, bracketDepth, 8));
      armGeo.rotateX(Math.PI * 0.5);
      const wallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.11, 0.026));
      [-1, 1].forEach((side) => {
        const bx = side * (width * 0.42);
        const arm = new THREE.Mesh(armGeo, bracketMat);
        arm.position.set(bx, rodY, -bracketDepth * 0.5);
        const plate = new THREE.Mesh(wallPlateGeo, bracketMat);
        plate.position.set(bx, rodY, -bracketDepth);
        rodGrp.add(arm, plate);
      });
    }
    targetGroup.add(rodGrp);
    return rodGrp;
  }

  // 倒角暖灰石柱础几何辅助（告别锋利纯白泡沫砖）
  function buildBeveledStoneBoxGeo(w, h, d, bevel = 0.028) {
    const ch = Math.min(bevel * 1.4, w * 0.12, d * 0.12);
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
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -(h * 0.5 - bevel), 0);
    g.computeVertexNormals();
    return g;
  }

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x160e08 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级 HD-2D 前景框景：大跨度雕花橡木拱廊 + 斜撑托架 + 外移收窄皇家蓝金长旗
  //    中央主跨拓宽至 12.60m（内缘 x ∈ [-5.90, +6.70]，两翼蓝旗外移收窄至 ±5.88/+6.68）：
  //    100% 完整释放最右侧「澄岚镇北林地图板」，中央主视线 100% 畅通！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chenglan_guild_near_foreground';
  group.add(fgGroup);

  const frontBays = [
    { x: -15.30, width: 4.80 },
    { x: -9.42, width: 5.75 },
    { x: 0.40, width: 12.60 }, // 中央超大跨度通透视窗（完整释放右侧北林地图板！）
    { x: 10.22, width: 5.75 },
    { x: 15.80, width: 4.10 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const bay = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: bay.width,
      height: 9.0,
      frameWidth: 0.52,
      depth: 0.56,
      springRatio: 0.68,
      color: 0x4b2f1d,
      accentColor: 0xd8ad56,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    upgradeArchSurface(arch, 'wood');
    arch.position.set(bay.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 拱跨双联主柱加强：倒角暖灰石础 + 橡木柱心 + 锻铁抱箍 + 45° 斜撑木托架 + 黄铜铆钉
  const fgPierXs = [-12.60, -6.25, 7.05, 13.40];
  const pierStoneBaseBotGeo = buildBeveledStoneBoxGeo(1.42, 0.24, 0.92, 0.028);
  const pierStoneBaseTopGeo = buildBeveledStoneBoxGeo(1.26, 0.48, 0.80, 0.026);
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.46, 0.24, 0.94));
  const pierIronStrapGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.14, 0.82));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.24, 1.55, 0.34));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinthBot = new THREE.Mesh(pierStoneBaseBotGeo, mats.ashlarDark);
    plinthBot.position.set(px, 0.12, frontArchZ);
    const plinthTop = new THREE.Mesh(pierStoneBaseTopGeo, mats.ashlarStone);
    plinthTop.position.set(px, 0.48, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 6.18, frontArchZ);
    const lowStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    lowStrap.position.set(px, 1.38, frontArchZ);
    const midStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    midStrap.position.set(px, 4.15, frontArchZ);
    const boss = new THREE.Mesh(pierBossGeo, mats.agedBrass);
    boss.position.set(px, 6.18, frontArchZ + 0.48);
    boss.scale.set(0.95, 1.3, 0.42);
    fgGroup.add(plinthBot, plinthTop, cap, lowStrap, midStrap, boss);

    // 面向大厅内侧的斜撑木托架（仅位于 y > 5.8 高处，绝不侵入中下视野）
    const isLeftMain = px === -6.25;
    const isRightMain = px === 7.05;
    if (isLeftMain || isRightMain) {
      const dir = isLeftMain ? 1 : -1;
      const brace = new THREE.Mesh(kneeBraceGeo, mats.agedOak);
      brace.position.set(px + dir * 0.62, 6.62, frontArchZ - 0.12);
      brace.rotation.z = -dir * 0.72;
      fgGroup.add(brace);
    }

    // 前景石柱脚接触阴影
    addContactShadow(px, frontArchZ, 1.92, 1.34, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 上沿横向前景厚木梁（y = 9.25，衔接屋面斜坡并形成自然上缘框景）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.2, 0.78, 0.76)),
    mats.agedOak
  );
  fgTopBeam.position.set(0, 9.24, frontArchZ);
  const fgIronBand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.3, 0.09, 0.82)),
    mats.forgedIron
  );
  fgIronBand.position.set(0, 8.88, frontArchZ);
  fgGroup.add(fgTopBeam, fgIronBand);

  // 左右前景「澄岚水镇官方徽旗」（H.createHeraldicBannerMesh · banner_chenglan_town）
  // 居中贴固于 4 根双联拱柱正面（宽 0.605–0.655m），缩窄旗幅至 0.44m 使横杆含矛头总宽 <= 0.60m 绝不探入空拱洞，
  // 高度 y=4.96 严避 midStrap(4.15) 与柱头(6.18)，锻铁挂臂锚入柱身彻底消除 18cm 浮空！
  const fgBannerSpecs = [
    { x: -12.60, y: 4.96, phase: 0.4 },
    { x: -6.22,  y: 4.96, phase: 1.5 },
    { x: 7.02,   y: 4.96, phase: 2.7 },
    { x: 13.42,  y: 4.96, phase: 3.9 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const banner = H.createHeraldicBannerMesh(tracker, {
      textureKey: 'banner_chenglan_town',
      width: 0.44,
      height: 0.98,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.030,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    addCompactBannerRod(banner, {
      width: 0.44,
      height: 0.98,
      anchor: 'center',
      bracketDepth: 0.11,
      bracketMat: mats.forgedIron,
      rodOverhang: 0.04,
      finialScale: 0.50,
    });
    banner.position.set(bs.x, bs.y, frontArchZ + 0.39);
    fgGroup.add(banner);
    registerFabric(banner, bs.phase, 0.42);
  }

  // =========================================================================
  // 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chenglan_guild_mid_architecture';
  group.add(midGroup);

  // 2a. 3 扇高拱窗外切同心精雕半圆石木拱套、阶梯石窗台与锻铁拱心石（wx = -12.9, -2.4, +7.9）
  // 严格与 scenes/chenglan_guild.js 半圆拱窗 (springY=8.99, 木拱外径=1.36) 及 far.js 扇窗洞 (r=1.13) 同心外切，
  // 彻底移除切穿圆窗与放射窗棂的尖拱及冗余 tracery！
  const highWinXs = [-12.9, -2.4, 7.9];
  const winKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.34, 0.22));
  const winBaseY = 6.22;
  const winSpringLocalY = 8.99 - winBaseY; // 2.77，与圆窗圆心 y=8.99 严格同心！
  const winOuterR = 1.54;
  const winInnerR = 1.36;
  const winArchShape = new THREE.Shape();
  winArchShape.moveTo(-winOuterR, 0);
  winArchShape.lineTo(-winOuterR, winSpringLocalY);
  winArchShape.absarc(0, winSpringLocalY, winOuterR, Math.PI, 0, true);
  winArchShape.lineTo(winOuterR, 0);
  winArchShape.lineTo(winInnerR, 0);
  winArchShape.lineTo(winInnerR, winSpringLocalY);
  winArchShape.absarc(0, winSpringLocalY, winInnerR, 0, Math.PI, false);
  winArchShape.lineTo(-winInnerR, 0);
  winArchShape.closePath();
  const winSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(winArchShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 28,
  }));
  winSurroundGeo.translate(0, 0, -0.07);
  const winGoldBeadGeo = tracker.geo(new THREE.TorusGeometry(winInnerR + 0.02, 0.018, 8, 28, Math.PI));

  // 窗帘杆壁锚托架复用几何（严格从后墙室内面 z=-5.985 前伸托实帘杆，彻底根治 32cm 悬空！）
  const drapeWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.14, 0.028));
  const drapeCollarGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 10));
  drapeCollarGeo.rotateY(Math.PI * 0.5);

  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const winArch = new THREE.Mesh(winSurroundGeo, mats.warmOakTrim);
    winArch.position.set(wx, winBaseY, -5.91);
    winArch.receiveShadow = true;
    const winGoldBead = new THREE.Mesh(winGoldBeadGeo, mats.agedBrass);
    winGoldBead.position.set(wx, 8.99, -5.82);
    midGroup.add(winArch, winGoldBead);

    // 雕石挑檐窗台与底部双石托架（第 3 扇窗 wx=7.9 左托架避让迁至 x=6.8 的主立柱）
    if (i !== 2) {
      const sillCorbelL = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
        mats.ashlarStone
      );
      sillCorbelL.position.set(wx - 1.15, 6.02, -5.80);
      midGroup.add(sillCorbelL);
    }
    const sillCorbelR = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
      mats.ashlarStone
    );
    sillCorbelR.position.set(wx + 1.15, 6.02, -5.80);
    const keystone = new THREE.Mesh(winKeystoneGeo, mats.forgedIron);
    keystone.position.set(wx, 8.99 + (winInnerR + winOuterR) * 0.5, -5.84);
    midGroup.add(sillCorbelR, keystone);

    // 高窗两侧厚重皇家蓝暖金束腰窗帷（后移紧贴后墙 z=-5.88，补装双锻铁墙锚帘杆托架锚入后墙 -5.985，严避石拱套与主立柱！）
    for (let side = -1; side <= 1; side += 2) {
      const isRightWinLeftSide = (i === 2 && side === -1);
      const drapeW = isRightWinLeftSide ? 0.34 : 0.44;
      const drapeH = 2.86;
      const drapeY = 7.66;
      const drapeZ = isRightWinLeftSide ? -5.84 : -5.88;
      const drape = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: drapeW,
        height: drapeH,
        primaryColor: '#1b3e7e',
        accentColor: '#d9a94e',
        emblem: 'none',
        pleats: isRightWinLeftSide ? 3 : 4,
        foldDepth: 0.048,
        tieBack: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      const drapeX = isRightWinLeftSide ? 7.22 : (wx + side * 1.78);
      drape.position.set(drapeX, drapeY, drapeZ);
      midGroup.add(drape);
      registerFabric(drape, i * 1.7 + (side > 0 ? 0.6 : 0), 0.32);

      // 补装左右 2 组锻铁墙锚帘杆托架（对齐 createDrapedFabricBanner 帘杆中心 rodY = drapeY + drapeH*0.5 + 0.03）
      const rodWorldY = drapeY + drapeH * 0.5 + 0.03;
      const wallBackZ = -5.985;
      const armSpan = Math.max(0.06, drapeZ - wallBackZ);
      const armGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, armSpan + 0.015, 8));
      armGeo.rotateX(Math.PI * 0.5);
      [-1, 1].forEach((bs) => {
        const bx = drapeX + bs * (drapeW * 0.44);
        const wPlate = new THREE.Mesh(drapeWallPlateGeo, mats.forgedIron);
        wPlate.position.set(bx, rodWorldY, wallBackZ);
        const wArm = new THREE.Mesh(armGeo, mats.forgedIron);
        wArm.position.set(bx, rodWorldY, (wallBackZ + drapeZ) * 0.5);
        const wCollar = new THREE.Mesh(drapeCollarGeo, mats.forgedIron);
        wCollar.position.set(bx, rodWorldY, drapeZ);
        midGroup.add(wPlate, wArm, wCollar);
      });
    }
  }

  // 2b. 玛莎柜台后档案壁龛：雕花深橡木镶金哥特拱门框（x=4.8, width=2.46, frameWidth=0.21 => 外缘 6.278m，距 trussXs[4]=6.8 立柱左缘 6.56 净空 >= 0.28m！）
  const counterArchW = 2.46;
  const counterArchH = 4.66;
  const counterArchFW = 0.21;
  const counterArchSpring = 0.72;
  const counterBackArch = H.createExtrudedGothicArch(tracker, {
    width: counterArchW,
    height: counterArchH,
    frameWidth: counterArchFW,
    depth: 0.28,
    springRatio: counterArchSpring,
    color: 0x523420,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  upgradeArchSurface(counterBackArch, 'wood');
  counterBackArch.position.set(4.8, 0, -5.62);

  // 拱顶内侧暖木雕花半月拱心饰板：外轮廓相对内拱精确外扩 0.075m 且以 0.22m 实体厚板严密埋入拱框内壁，100% 封死青蓝透光缝！
  const cInnerHalfW = counterArchW * 0.5;
  const cSpringY = counterArchH * counterArchSpring;
  const cInnerApexY = counterArchH - counterArchFW * 1.15;
  const tympExpand = 0.075;
  const tympHalfW = cInnerHalfW + tympExpand; // 1.305 < outerHalfW (1.44)，完全埋入实心拱框内
  const tympApexY = cInnerApexY + tympExpand; // 4.494 < outerApexY (4.66)
  const tympRise = tympApexY - cSpringY;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-tympHalfW, 2.94);
  tympShape.lineTo(-tympHalfW, cSpringY);
  tympShape.quadraticCurveTo(-tympHalfW, cSpringY + tympRise * 0.62, 0, tympApexY);
  tympShape.quadraticCurveTo(tympHalfW, cSpringY + tympRise * 0.62, tympHalfW, cSpringY);
  tympShape.lineTo(tympHalfW, 2.94);
  tympShape.closePath();
  const tympGeo = tracker.geo(new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.22,
    bevelEnabled: false,
    curveSegments: 24,
  }));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(tympGeo, {
      shadowColor: 0x201109,
      minY: 2.94,
      maxY: tympApexY,
      bottomBand: 0.16,
      bottomStrength: 0.20,
      topBand: 0.30,
      topStrength: 0.28,
      downwardStrength: 0.12,
      maxDarken: 0.36,
    });
  }
  const tympOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1d,
    map: oakPlankBase,
    bumpMap: walnutBump,
    bumpScale: 0.022,
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.06,
    vertexColors: true,
  }));
  const tympanumMesh = new THREE.Mesh(tympGeo, tympOakMat);
  // 后端贴紧后墙 z = -5.92，前端 z = -5.70 严密埋入拱门纵深 [-5.76, -5.48] 内部，任何角度零缝隙
  tympanumMesh.position.set(4.8, 0, -5.92);

  // 柜台后壁核心「冒险者公会」GPT 二次元有字大招牌（sign_adventurer_guild，严格 3:2 比例 1.26×0.84 坐实拱心正中！）
  const counterGuildCrest = H.createHeraldicPlaqueMesh(tracker, {
    textureKey: 'sign_adventurer_guild',
    width: 1.26,
    height: 0.84,
    depth: 0.068,
    frameStyle: 'gold',
    frameColor: 0xd8ad56,
    mounting: 'wall',
    title: '',
    subtitle: '',
  });
  counterGuildCrest.position.set(4.8, 3.66, -5.66);

  // 废除茶杯细铁丝耳：改为紧贴牌匾左右两侧的厚重对称巴洛克浮雕木/金托座（零悬空、饱满浮雕体量）
  const baroqueWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a2d1b,
    map: oakPlankBase,
    bumpMap: walnutBump,
    bumpScale: 0.020,
    roughnessMap: walnutRough,
    roughness: 0.66,
    metalness: 0.08,
    vertexColors: true,
  }));
  const baroqueGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8ad56,
    roughness: 0.30,
    metalness: 0.86,
    vertexColors: true,
  }));
  function buildBaroqueCorbelGeo(side) {
    const sh = new THREE.Shape();
    // 紧贴主徽边缘 x=0 向外优雅舒展 0.21m 的厚重巴洛克卷肩轮廓
    sh.moveTo(0, 0.30);
    sh.lineTo(side * 0.075, 0.30);
    sh.bezierCurveTo(side * 0.145, 0.28, side * 0.205, 0.21, side * 0.195, 0.11);
    sh.bezierCurveTo(side * 0.185, 0.03, side * 0.225, -0.02, side * 0.205, -0.10);
    sh.bezierCurveTo(side * 0.180, -0.20, side * 0.115, -0.27, side * 0.055, -0.30);
    sh.lineTo(0, -0.30);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    g.translate(0, 0, -0.032);
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(g, {
        shadowColor: 0x22130a,
        bottomStrength: 0.20,
        downwardStrength: 0.22,
      });
    }
    return g;
  }
  const baroqueAccentGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));
  baroqueAccentGeo.scale(0.68, 1.38, 0.40);
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(baroqueAccentGeo, { shadowColor: 0x4b3518, bottomStrength: 0.14, downwardStrength: 0.18 });
  }
  const baroqueStudGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  [-1, 1].forEach((side) => {
    const corbelGrp = new THREE.Group();
    corbelGrp.position.set(4.8 + side * 0.622, 3.66, -5.685);
    const woodBracket = new THREE.Mesh(buildBaroqueCorbelGeo(side), baroqueWoodMat);
    const goldInlay = new THREE.Mesh(baroqueAccentGeo, baroqueGoldMat);
    goldInlay.position.set(side * 0.092, 0.01, 0.044);
    const goldBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.030, 0.56, 0.072)), baroqueGoldMat);
    goldBar.position.set(side * 0.016, 0, 0.008);
    const topStud = new THREE.Mesh(baroqueStudGeo, baroqueGoldMat);
    topStud.position.set(side * 0.095, 0.20, 0.040);
    const botStud = new THREE.Mesh(baroqueStudGeo, baroqueGoldMat);
    botStud.position.set(side * 0.088, -0.19, 0.040);
    corbelGrp.add(woodBracket, goldInlay, goldBar, topStud, botStud);
    midGroup.add(corbelGrp);
  });
  midGroup.add(counterBackArch, tympanumMesh, counterGuildCrest);

  // 2c. 粗石大壁炉烟囱立面解积木化（x = -6.4；彻底移除引发白线 Z-fighting 的大理石盲拱与杂乱金细条，改用严密贴合的暖石壁柱框与厚橡木炉台梁！）
  const mantelBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.72, 0.22, 0.48)),
    mats.agedOak
  );
  mantelBeam.position.set(-6.4, 2.66, -4.96);
  const mantelCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.86, 0.08, 0.56)),
    mats.warmOakTrim
  );
  mantelCap.position.set(-6.4, 2.80, -4.94);
  midGroup.add(mantelBeam, mantelCap);

  // 烟囱胸墙暖灰粗石框（严格前置于烟囱面 z = -5.09 之外，零共面白线 Z-fighting！）
  const hoodZ = -5.04;
  [-1.16, 1.16].forEach((ox) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 2.74, 0.08)), mats.ashlarDark);
    pil.position.set(-6.4 + ox, 4.22, hoodZ);
    midGroup.add(pil);
  });
  const hoodTopMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.16, 0.10)), mats.ashlarStone);
  hoodTopMold.position.set(-6.4, 5.56, hoodZ + 0.01);
  midGroup.add(hoodTopMold);

  // 烟囱两侧粗石角隅隅石与直达屋顶的锻铁竖向束带
  const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.36, 0.24));
  const chimStrapGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.8, 0.06));
  const chimBandGeo = tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 0.08));
  for (let side = -1; side <= 1; side += 2) {
    const strap = new THREE.Mesh(chimStrapGeo, mats.forgedIron);
    strap.position.set(-6.4 + side * 1.06, 8.2, -5.06);
    midGroup.add(strap);
    for (let q = 0; q < 8; q++) {
      const quoin = new THREE.Mesh(quoinGeo, q % 2 === 0 ? mats.ashlarStone : mats.ashlarDark);
      quoin.position.set(-6.4 + side * 1.28, 3.05 + q * 0.92, -5.12);
      midGroup.add(quoin);
    }
  }
  [5.35, 7.65, 9.65].forEach((by) => {
    const band = new THREE.Mesh(chimBandGeo, mats.forgedIron);
    band.position.set(-6.4, by, -5.05);
    midGroup.add(band);
  });

  // 2d. 后墙 7 根主立柱锻铁铆钉铁箍 + 下层石护墙壁柱浮雕（trussXs[4] 同步右移至 6.8，彻底让开玛莎档案拱门与主徽！）
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 6.8, 10.4, 15.4];
  const dummy = new THREE.Object3D();

  const colStrapGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.56));
  const colStrapInst = new THREE.InstancedMesh(colStrapGeo, mats.forgedIron, trussXs.length * 4);
  let csIdx = 0;
  const strapYs = [0.74, 2.82, 5.12, 9.45];
  for (let i = 0; i < trussXs.length; i++) {
    for (let j = 0; j < strapYs.length; j++) {
      dummy.position.set(trussXs[i], strapYs[j], -5.65);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      colStrapInst.setMatrixAt(csIdx++, dummy.matrix);
    }
  }
  colStrapInst.instanceMatrix.needsUpdate = true;
  midGroup.add(colStrapInst);

  // 后墙左右端净空护墙深橡木壁柱（仅贴合两侧端角，彻底清除横插地图/护墙板/吧台的惨白石条）
  const oakPilasterXs = [-16.6, 16.6];
  const dadoPilGeo = tracker.geo(new THREE.BoxGeometry(0.22, 2.52, 0.08));
  const dadoPilInst = new THREE.InstancedMesh(dadoPilGeo, mats.agedOak, oakPilasterXs.length);
  for (let i = 0; i < oakPilasterXs.length; i++) {
    dummy.position.set(oakPilasterXs[i], 1.38, -5.92);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dadoPilInst.setMatrixAt(i, dummy.matrix);
  }
  dadoPilInst.instanceMatrix.needsUpdate = true;
  midGroup.add(dadoPilInst);

  // 2e. 二层木栏前垂悬 GPT 二次元动漫官方刺绣挂旗（banner_chenglan_town / banner_royal_capital 交错）
  // 二层额板 fascia 位于 y ∈ [4.91, 5.05], 前表面 z=-4.02 -> 统一抬升挂杆中心至 y=4.962、内收至 z=-3.93（挂臂 0.10m 严密锚入额板 -4.03），零浮空！
  const mezzBannerSpecs = [
    { x: -15.4, y: 4.23, z: -3.93, key: 'banner_chenglan_town', w: 0.70, h: 1.40, fold: 0.040, phase: 0.7 },
    { x: -10.4, y: 4.31, z: -3.93, key: 'banner_royal_capital', w: 0.62, h: 1.24, fold: 0.038, phase: 1.8 },
    { x: 0.66,  y: 4.33, z: -3.93, key: 'banner_chenglan_town', w: 0.60, h: 1.20, fold: 0.038, phase: 2.9 },
    { x: 10.4,  y: 4.31, z: -3.93, key: 'banner_royal_capital', w: 0.62, h: 1.24, fold: 0.038, phase: 4.0 },
    { x: 15.4,  y: 4.23, z: -3.93, key: 'banner_chenglan_town', w: 0.70, h: 1.40, fold: 0.040, phase: 5.1 },
  ];
  for (let i = 0; i < mezzBannerSpecs.length; i++) {
    const mb = mezzBannerSpecs[i];
    const isCrestSquare = mb.key === 'crest_adventurer_guild';
    const ban = H.createHeraldicBannerMesh(tracker, {
      textureKey: mb.key,
      width: mb.w,
      height: mb.h,
      hemStyle: 'straight',
      pleats: isCrestSquare ? 2 : 3,
      foldDepth: mb.fold,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    // 独立前伸挂臂 0.10m（从 z=-3.93 稳固锚入二层额板前表面 z=-4.02），横杆与墙锚板严密贴合额板 y ∈ [4.91, 5.05]
    addCompactBannerRod(ban, {
      width: mb.w,
      height: mb.h,
      anchor: 'center',
      bracketDepth: 0.10,
      bracketMat: mats.forgedIron,
    });
    ban.position.set(mb.x, mb.y, mb.z);
    midGroup.add(ban);
    registerFabric(ban, mb.phase, isCrestSquare ? 0.16 : 0.40);
  }

  // 2f. 大厅东西两侧端墙 GPT 二次元动漫官方挂旗（banner_chenglan_town / banner_royal_capital 1:2 黄金比例零拉伸！）
  const sideWallBannerSpecs = [
    // 西侧端墙（x = -17.04，面朝厅内 +X，支架深 0.14m 稳固锚入西墙 -17.175）
    { x: -17.04, y: 6.72, z: 0.90,  rotY: Math.PI * 0.5,  key: 'banner_royal_capital', w: 0.72, h: 1.44, fold: 0.044, phase: 0.9 },
    { x: -17.04, y: 5.10, z: 4.72,  rotY: Math.PI * 0.5,  key: 'banner_chenglan_town', w: 0.78, h: 1.56, fold: 0.046, phase: 2.1 },
    // 东侧端墙（x = +17.04，面朝厅内 -X，支架深 0.14m 稳固锚入东墙 +17.175）
    { x: 17.04,  y: 6.72, z: 0.30,  rotY: -Math.PI * 0.5, key: 'banner_royal_capital', w: 0.72, h: 1.44, fold: 0.044, phase: 3.3 },
    { x: 17.04,  y: 4.92, z: -2.55, rotY: -Math.PI * 0.5, key: 'banner_chenglan_town', w: 0.82, h: 1.64, fold: 0.046, phase: 4.5 },
    { x: 17.04,  y: 5.10, z: 4.72,  rotY: -Math.PI * 0.5, key: 'banner_chenglan_town', w: 0.78, h: 1.56, fold: 0.046, phase: 5.7 },
  ];
  for (let i = 0; i < sideWallBannerSpecs.length; i++) {
    const sb = sideWallBannerSpecs[i];
    const isCrestSquare = sb.key === 'crest_adventurer_guild';
    const sideBan = H.createHeraldicBannerMesh(tracker, {
      textureKey: sb.key,
      width: sb.w,
      height: sb.h,
      hemStyle: 'straight',
      pleats: isCrestSquare ? 2 : 3,
      foldDepth: sb.fold,
      withRod: false,
      withFringe: true,
      withBrackets: false,
      goldColor: 0xd8ad56,
      anchor: 'center',
    });
    addCompactBannerRod(sideBan, {
      width: sb.w,
      height: sb.h,
      anchor: 'center',
      bracketDepth: 0.14,
      bracketMat: mats.forgedIron,
    });
    sideBan.position.set(sb.x, sb.y, sb.z);
    sideBan.rotation.y = sb.rotY;
    midGroup.add(sideBan);
    registerFabric(sideBan, sb.phase, isCrestSquare ? 0.16 : 0.38);
  }

  // =========================================================================
  // 3. R4 橡木地板极柔深琥珀抛光薄泽（opacity <= 0.09，彻底杜绝水泥反光斑！）
  // =========================================================================
  const wetMirrors = [];
  const mirrorSpecs = [
    // 正门内侧极克制深琥珀擦蜡光泽
    { x: -13.25, z: 2.26, rx: 0.72, rz: 0.36, color: 0x6b4724, opacity: 0.08, seed: 21 },
    // 吧台前极柔和深琥珀麦酒微泽
    { x: -10.15, z: -2.86, rx: 0.80, rz: 0.38, color: 0x764f27, opacity: 0.09, seed: 37 },
    // 东侧休憩桌旁柔和暖木打蜡薄泽
    { x: 5.55, z: 2.48, rx: 0.70, rz: 0.34, color: 0x6c4a26, opacity: 0.07, seed: 53 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    wetMirrors.push(m);
  }

  // =========================================================================
  // 4. R4 全场景建筑与既有家具底部接触阴影扎根（H.createContactShadowDecal）
  // =========================================================================

  // 4a. 7 根后墙巨型原木立柱石础
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], -5.58, 1.24, 1.18, 0.44, { shape: 'rect' });
  }

  // 4b. 粗石大壁炉石台与柴火堆
  addContactShadow(-6.4, -4.92, 4.35, 2.08, 0.48, { shape: 'rect' });
  addContactShadow(-8.05, -5.18, 1.65, 1.05, 0.40, { shape: 'rect' });

  // 4c. 悬赏委托公告板（主体底座 + 左右青石花岗岩石座紧密贴地接触 AO）
  addContactShadow(-2.2, -4.4, 4.56, 1.34, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-4.22, -4.4, 0.70, 1.12, 0.52, { shape: 'rect', y: 0.010, color: 0x100904 });
  addContactShadow(-0.18, -4.4, 0.70, 1.12, 0.52, { shape: 'rect', y: 0.010, color: 0x100904 });

  // 4d. 玛莎弧形橡木前台（主柜 + 左右折翼）+ 后方分类档案书架
  addContactShadow(4.8, -4.2, 4.88, 1.68, 0.48, { shape: 'rect' });
  addContactShadow(2.52, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: 0.45 });
  addContactShadow(7.08, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: -0.45 });
  addContactShadow(4.8, -5.65, 3.25, 0.98, 0.44, { shape: 'rect' });

  // 4e. 大酒桶吧台柜体 + 三只巨型酒桶木架
  addContactShadow(-10.0, -3.85, 4.58, 1.48, 0.46, { shape: 'rect' });
  [-11.28, -10.0, -8.72].forEach((kx) => {
    addContactShadow(kx, -5.15, 1.24, 1.32, 0.44, { shape: 'rect' });
  });

  // 4f. 3 套既有粗木长桌与 6 条长条凳
  const existingTables = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 },
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },
  ];
  for (let i = 0; i < existingTables.length; i++) {
    const tc = existingTables[i];
    const s = tc.scale;
    const c = Math.cos(tc.rotY);
    const sn = Math.sin(tc.rotY);
    addContactShadow(tc.x, tc.z, 3.25 * s, 1.48 * s, 0.46, { shape: 'rect', rotY: tc.rotY });
    [-0.86 * s, 0.86 * s].forEach((dz) => {
      addContactShadow(tc.x + sn * dz, tc.z + c * dz, 2.85 * s, 0.62 * s, 0.36, {
        shape: 'rect',
        rotY: tc.rotY,
      });
    });
  }

  // 4g. 衣帽架、北林武器架、4 处补给木箱麻袋堆
  addContactShadow(-14.6, -3.55, 0.96, 0.96, 0.42, { shape: 'oval' });
  addContactShadow(14.85, -3.55, 2.48, 0.92, 0.44, { shape: 'rect', rotY: -0.35 });
  const existingSupplies = [
    { x: -13.0, z: -4.82, s: 1.0 },
    { x: 16.05, z: -4.75, s: 0.88 },
    { x: 14.5, z: 3.48, s: 0.85 },
    { x: -13.4, z: 3.68, s: 0.9 },
  ];
  for (let i = 0; i < existingSupplies.length; i++) {
    const sp = existingSupplies[i];
    addContactShadow(sp.x, sp.z, 2.1 * sp.s, 1.45 * sp.s, 0.44, { shape: 'oval' });
  }

  // 4h. 中央绯红迎宾长毯（x ∈ [-14.2, 14.2], z ∈ [-1.05, 1.95]）南北两侧柔和接地影带
  for (let i = 0; i < 5; i++) {
    const segX = -11.36 + i * 5.68;
    addContactShadow(segX, -1.12, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 2.02, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });

  // 4i. 主角西尔维亚双靴在红地毯上紧贴核心接触影（y = carpetTopY + 0.004, depthWrite: false, 中心不透明度 0.52-0.56 柔和外衰，彻底消除近景漂浮贴纸感！）
  const CARPET_TOP_Y = 0.012;
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'sylvia_dual_layer_ground_shadow';
  playerShadowGroup.position.set(0.4, CARPET_TOP_Y, 0.7);

  // 自建紧贴靴底双椭圆径向柔衰遮罩贴图（中心密实、向外自然丝滑过渡，杜绝硬边黑块或发虚漂浮）
  let bootTightAlphaTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const bc = document.createElement('canvas');
    bc.width = 128;
    bc.height = 128;
    const bg = bc.getContext('2d');
    if (bg) {
      bg.clearRect(0, 0, 128, 128);
      const rg = bg.createRadialGradient(64, 64, 4, 64, 64, 60);
      rg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      rg.addColorStop(0.32, 'rgba(255,255,255,0.88)');
      rg.addColorStop(0.60, 'rgba(255,255,255,0.42)');
      rg.addColorStop(0.84, 'rgba(255,255,255,0.10)');
      rg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      bg.fillStyle = rg;
      bg.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(bc);
      t.needsUpdate = true;
      bootTightAlphaTex = tracker.tex(t);
    }
  }

  function makeTightContactOval(w, d, opacity, localY, colorHex) {
    if (bootTightAlphaTex) {
      const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
      geo.rotateX(-Math.PI * 0.5);
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        color: colorHex,
        alphaMap: bootTightAlphaTex,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = localY;
      mesh.renderOrder = 3;
      return mesh;
    }
    const fallback = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y: localY,
      shape: 'oval',
      color: colorHex,
    });
    fallback.renderOrder = 3;
    return fallback;
  }

  // 四层紧密接触阴影：柔和外晕 + 双靴中轴连接核 + 左右靴底独立紧贴核心椭圆（基准高度 y = carpetTopY + 0.004）
  const pPenumbra = makeTightContactOval(1.46, 0.72, 0.34, 0.004, 0x160c07);
  pPenumbra.position.set(0.05, 0.004, -0.03);
  const pCore = makeTightContactOval(0.84, 0.34, 0.52, 0.0044, 0x100704);
  pCore.position.set(0, 0.0044, 0.0);
  const pBootL = makeTightContactOval(0.34, 0.20, 0.56, 0.0048, 0x0b0503);
  pBootL.position.set(-0.15, 0.0048, 0.015);
  const pBootR = makeTightContactOval(0.34, 0.20, 0.56, 0.0048, 0x0b0503);
  pBootR.position.set(0.15, 0.0048, -0.010);
  playerShadowGroup.add(pPenumbra, pCore, pBootL, pBootR);
  group.add(playerShadowGroup);

  // =========================================================================
  // 5. R7 零 GC 动态帧更新（室内气流轻拂公会垂旗与窗帷 + 湿润地板随昼夜微调 + 同步主角双靴紧贴接触影）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;

    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetMirrors.length; i++) {
      wetMirrors[i].update(elapsed, env);
    }

    // 精准同步主角双靴紧贴接触阴影（红地毯上精准贴于 carpetTopY=0.012，地毯外贴于木地板 0.005）
    if (env && typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      const onCarpet =
        Math.abs(env.playerX) <= 14.25 &&
        env.playerZ >= -1.06 &&
        env.playerZ <= 1.96;
      playerShadowGroup.position.set(env.playerX, onCarpet ? CARPET_TOP_Y : 0.005, env.playerZ);
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    wetMirrors.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
