/**
 * js/world3d/layers/nursery/near.js
 * Step B 近景框景与中景建筑精修层 — 公爵府 · 育婴室（nursery）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. R2 前景电影级移轴框景（严格 z = 4.25 > walkBounds.maxZ + 0.5）：
 *    三跨柔和雪瓷描金拱廊（中央主跨净宽 10.4m，完整让出中央视野与双大拱窗）、
 *    淡蓝奶白鎏金垂坠纱帘（H.createDrapedFabricBanner）+ 上缘皇家蓝星月拱肩饰带；
 * 2. R3 中景建筑解积木化：
 *    双扇大拱窗斜角石雕窗套 + 皇家蓝星月拱顶徽饰、三跨浅浮雕盲拱线脚、
 *    基于安全 clone() PBR 贴图（ashlar/marble/wood）的齿饰檐口、护墙大理石浮雕板、
 *    壁柱凹槽细肋与维斯特利亚星月/银晶挂毯；
 * 3. R4 地坪修边与全接地接触阴影：
 *    拼花橡木描金地坪镶边、双门铜门槛、三块绒毯滚边修整与窗前柔和木地板采光映泽，
 *    以及全屋所有既有家具、壁柱、拱柱、墙根与绒毯的精准分层接触阴影（H.createContactShadowDecal）。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'nursery_layer_near';

  // dispose() 时 100% 复原对 nursery.js 原网格的任何可见性调整
  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // 无损隐藏 nursery.js 后墙矩形上护墙框（addUpperBoiserieBay），避免与 near.js 盲拱线脚互切
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();
    for (let ci = 0; ci < built.group.children.length; ci++) {
      const ch = built.group.children[ci];
      if (!ch || ch.isMesh) continue;
      if (ch.userData && ch.userData.nurseryUpperBoiserieBack) {
        hideTemporarily(ch);
        continue;
      }
      ch.getWorldPosition(tmpPos);
      if (
        Math.abs(tmpPos.z - (-5.0)) < 0.08 &&
        Math.abs(tmpPos.y - 4.25) < 0.12 &&
        Math.abs(ch.rotation.y) < 0.1 &&
        ch.children && ch.children.length === 4
      ) {
        hideTemporarily(ch);
      }
    }
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14,
    maxX: 14,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于 walkBounds.maxZ + 0.5 之外，对齐天花纵肋 z=4.4 内侧，并完全落在地板前沿 z=7.1 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.65, 4.25);

  // 安全克隆共享 PBR 凹凸/粗糙度贴图，独立设 repeat，绝不污染 worldTex 共享实例
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const woodBump = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.plaster)) || null;
  const woodRough = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.plaster)) || null;
  const plasterBump = (worldTex && worldTex.bumps && worldTex.bumps.plaster) || ashlarBump;
  const plasterRough = (worldTex && worldTex.roughness && worldTex.roughness.plaster) || ashlarRough;

  // 程序化淡云纹雪瓷大理石贴图（为前景立柱与基座增添细腻天然石纹与柔光层次，零外部依赖）
  function makeVeinedMarbleTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;
    const bg = g.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0.0, '#f3f5fa');
    bg.addColorStop(0.5, '#eaeef6');
    bg.addColorStop(1.0, '#f4f1ea');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 柔和天然浅灰蓝与微金大理石斜纹
    g.lineCap = 'round';
    const veins = [
      { y0: 28, y1: 146, col: 'rgba(154,170,196,0.22)', w: 2.2 },
      { y0: 96, y1: 230, col: 'rgba(148,163,184,0.18)', w: 1.8 },
      { y0: 164, y1: 42, col: 'rgba(206,184,136,0.18)', w: 1.5 },
      { y0: 210, y1: 112, col: 'rgba(164,179,204,0.16)', w: 2.6 },
    ];
    for (let vi = 0; vi < veins.length; vi++) {
      const v = veins[vi];
      g.strokeStyle = v.col;
      g.lineWidth = v.w;
      g.beginPath();
      g.moveTo(0, v.y0);
      g.bezierCurveTo(86, v.y0 + 26 - vi * 9, 170, v.y1 - 24 + vi * 7, 256, v.y1);
      g.stroke();
    }

    // 细腻纵向柔和柱槽光影微渐变
    for (let sx = 0; sx < 256; sx += 32) {
      const fg = g.createLinearGradient(sx, 0, sx + 32, 0);
      fg.addColorStop(0.0, 'rgba(140,156,182,0.10)');
      fg.addColorStop(0.45, 'rgba(255,255,255,0.08)');
      fg.addColorStop(1.0, 'rgba(140,156,182,0.10)');
      g.fillStyle = fg;
      g.fillRect(sx, 0, 32, 256);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const veinedMarbleMap = makeVeinedMarbleTex();

  // =========================================================================
  // 共享 PBR 微浮雕材质库（雪瓷奶白 + 皇家星月蓝 + 香槟鎏金 + 淡橡木）
  // =========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 3),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 3),
      roughness: 0.52,
      metalness: 0.05,
    })),
    porcelainFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fc,
      bumpMap: cloneRepeatMap(ashlarBump, 12, 1),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(ashlarRough, 12, 1),
      roughness: 0.56,
      metalness: 0.05,
    })),
    creamTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7efe2,
      bumpMap: plasterBump,
      bumpScale: 0.020,
      roughnessMap: plasterRough,
      roughness: 0.54,
      metalness: 0.04,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f5fb,
      map: veinedMarbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: marbleRough,
      roughness: 0.34,
      metalness: 0.05,
    })),
    marbleFluteGroove: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce4f0,
      map: veinedMarbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.018,
      roughness: 0.52,
      metalness: 0.04,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3ebf6,
      map: veinedMarbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.022,
      roughnessMap: marbleRough,
      roughness: 0.38,
      metalness: 0.06,
    })),
    oakBorder: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8be98,
      bumpMap: cloneRepeatMap(woodBump, 10, 1),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(woodRough, 10, 1),
      roughness: woodRough ? 0.86 : 0.48,
      metalness: 0.03,
      envMapIntensity: 0.46,
    })),
    royalCelestial: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2455c4,
      roughness: 0.54,
      metalness: 0.12,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.26,
      metalness: 0.86,
    })),
    softGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2dca0,
      roughness: 0.34,
      metalness: 0.74,
    })),
    satinRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4e3ba,
      roughness: 0.42,
      metalness: 0.38,
    })),
  };

  // 收集全部垂坠帘幔与挂毯，驱动柔和室内微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  // 接触阴影快捷放置器（兼容不同地坪与三块绒毯高度，杜绝沉没或 Z-fighting）
  function addContactShadow(x, z, w, d, opacity = 0.34, { shape = 'oval', y = 0.008, rotY = 0, color = 0x162033 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.25）
  //    中央主跨净宽 10.4m（x ∈ [-5.2, +5.2]），保证 hero / near / props / far 四机位
  //    与后墙双扇大拱窗（x = ±5.4）100% 视野通透，同时在画面左右边缘织出梦幻移轴框景！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'nursery_near_foreground_proscenium';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -9.96, width: 7.64, frameWidth: 0.46 },
    { x: 0.0, width: 10.4, frameWidth: 0.50 },
    { x: 9.96, width: 7.64, frameWidth: 0.46 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const sp = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 7.18,
      frameWidth: sp.frameWidth,
      depth: 0.44,
      springRatio: 0.64,
      color: 0xedf1f7,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: false,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 跨间双联石柱与墙角柱精雕线脚（柱头严格收束在柱宽 <= 0.96 内并下移至 y <= 4.42 起拱线下，消灭拱洞内侧凸出抽屉块）
  const fgPierXs = [-14.01, -5.67, 5.67, 14.01];
  const pierFluteRidgeGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 3.90, 10));
  const pierFluteGrooveGeo = tracker.geo(new THREE.BoxGeometry(0.034, 3.86, 0.024));
  const pierPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.95, 0.22, 0.56));
  const pierPlinthStepGeo = tracker.geo(new THREE.BoxGeometry(0.89, 0.12, 0.50));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.13, 0.54));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(0.95, 0.038, 0.57));
  const pierLowerGoldGeo = tracker.geo(new THREE.BoxGeometry(0.91, 0.032, 0.52));
  const medDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 20));
  medDiscGeo.rotateX(Math.PI * 0.5);
  const medStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.105, 0));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const isCoupled = Math.abs(px) < 10;
    const scaleX = isCoupled ? 1.0 : 0.54;

    const plinth = new THREE.Mesh(pierPlinthGeo, mats.marblePlinth);
    plinth.position.set(px, 0.11, frontArchZ);
    plinth.scale.x = scaleX;

    const plinthStep = new THREE.Mesh(pierPlinthStepGeo, mats.marbleRelief);
    plinthStep.position.set(px, 0.28, frontArchZ);
    plinthStep.scale.x = scaleX;

    const lowerGold = new THREE.Mesh(pierLowerGoldGeo, mats.softGold);
    lowerGold.position.set(px, 0.355, frontArchZ);
    lowerGold.scale.x = scaleX;

    // 紧束贴柱柱头线脚（y = 4.35 / 4.43，严格低于拱券起拱点 y = 4.595 且宽度 <= 0.95m）
    const cap = new THREE.Mesh(pierCapGeo, mats.creamTrim);
    cap.position.set(px, 4.35, frontArchZ);
    cap.scale.x = scaleX;

    const goldBand = new THREE.Mesh(pierGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.435, frontArchZ);
    goldBand.scale.x = scaleX;

    fgGroup.add(plinth, plinthStep, lowerGold, cap, goldBand);

    // 柔和古典柱槽（前后双面浮雕细棱与微凹槽，精确收于基座与柱头之间）
    const fluteOffsets = [-0.28, -0.17, -0.055, 0.055, 0.17, 0.28];
    for (let fi = 0; fi < fluteOffsets.length; fi++) {
      const ox = fluteOffsets[fi] * scaleX;
      for (const faceDir of [1, -1]) {
        const ridge = new THREE.Mesh(pierFluteRidgeGeo, mats.marbleRelief);
        ridge.position.set(px + ox, 2.33, frontArchZ + faceDir * 0.232);
        fgGroup.add(ridge);
        if (fi < fluteOffsets.length - 1) {
          const midX = (fluteOffsets[fi] + fluteOffsets[fi + 1]) * 0.5 * scaleX;
          const groove = new THREE.Mesh(pierFluteGrooveGeo, mats.marbleFluteGroove);
          groove.position.set(px + midX, 2.33, frontArchZ + faceDir * 0.222);
          fgGroup.add(groove);
        }
      }
    }

    // 双联拱肩实心雪瓷墙墩（严密衔接柱头 y=4.44 至檐口 y=7.14，宽度 0.92m 绝不侵入拱洞，实心承托拱肩圆牌与背面小挂旗！）
    if (isCoupled) {
      const spandrelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 2.70, 0.44)), mats.marbleRelief);
      spandrelWall.position.set(px, 5.79, frontArchZ);
      fgGroup.add(spandrelWall);
    }

    // 拱肩处皇家蓝鎏金星徽圆牌
    const medDisc = new THREE.Mesh(medDiscGeo, mats.royalCelestial);
    medDisc.position.set(px, 6.42, frontArchZ + 0.25);
    const medRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.20, 0.020, 8, 22)),
      mats.champagneGold
    );
    medRing.position.set(px, 6.42, frontArchZ + 0.27);
    const medStar = new THREE.Mesh(medStarGeo, mats.champagneGold);
    medStar.position.set(px, 6.42, frontArchZ + 0.30);
    medStar.scale.set(0.85, 1.2, 0.45);

    fgGroup.add(medDisc, medRing, medStar);
  }

  // 前景顶部连续雪瓷拱肩饰带与皇家蓝星月檐口（无缝衔接 y = 7.62 天花，far 仰拍绝无悬空断层）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.2, 0.48, 0.56)), mats.porcelainFrieze);
  fgFrieze.position.set(0, 7.38, frontArchZ);
  const fgBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.1, 0.18, 0.59)), mats.royalCelestial);
  fgBlueBand.position.set(0, 7.38, frontArchZ);
  const fgGoldLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.3, 0.055, 0.62)), mats.champagneGold);
  fgGoldLow.position.set(0, 7.16, frontArchZ);
  const fgGoldHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(29.3, 0.06, 0.64)), mats.champagneGold);
  fgGoldHigh.position.set(0, 7.58, frontArchZ);
  fgGroup.add(fgFrieze, fgBlueBand, fgGoldLow, fgGoldHigh);

  // 檐口蓝带上的 15 颗香槟金星饰钉（InstancedMesh）
  {
    const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
    const studCount = 15;
    const studInst = new THREE.InstancedMesh(starStudGeo, mats.champagneGold, studCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < studCount; i++) {
      const sx = -12.6 + i * 1.8;
      dummy.position.set(sx, 7.38, frontArchZ + 0.31);
      dummy.scale.set(0.9, 1.15, 0.45);
      dummy.updateMatrix();
      studInst.setMatrixAt(i, dummy.matrix);
    }
    studInst.instanceMatrix.needsUpdate = true;
    fgGroup.add(studInst);
  }

  // 前景淡蓝奶白鎏金纱帘垂幔（启杆配贴柱金属托架、前移紧贴拱柱背 z=3.96，顶部收口柱头 y=4.41 下方零切拱弧！）
  const fgCurtainZ = frontArchZ - 0.29;
  const fgCurtainConfigs = [
    { x: -13.70, w: 0.48, side: -1, col: '#c8def7', phase: 0.3 },
    { x: -6.04, w: 0.48, side: 1, col: '#d5e6fa', phase: 1.1 },
    { x: -5.30, w: 0.46, side: -1, col: '#c8def7', phase: 1.8 }, // hero 左侧框景主纱帘（紧贴拱柱，完整让出扶手椅）
    { x: 5.30, w: 0.46, side: 1, col: '#c8def7', phase: 2.5 },   // hero 右侧框景主纱帘（左右典雅对称）
    { x: 6.04, w: 0.48, side: -1, col: '#d5e6fa', phase: 3.3 },
    { x: 13.70, w: 0.48, side: 1, col: '#c8def7', phase: 4.1 },
  ];
  const rodBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8));
  rodBracketArmGeo.rotateX(Math.PI * 0.5);
  const rodBracketFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 12));
  rodBracketFlangeGeo.rotateX(Math.PI * 0.5);
  // 贴腰柔缎带环（按收腰最窄截面收紧至 r = 0.082，对齐布心零悬空探出）+ 微型系结与柔和垂带
  const sashBandGeo = tracker.geo(new THREE.TorusGeometry(0.082, 0.010, 8, 24));
  const sashKnotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));
  const sashTailCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.020, -0.07, 0.006),
    new THREE.Vector3(-0.032, -0.15, 0.003),
  ]);
  const sashTailCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.022, -0.08, 0.006),
    new THREE.Vector3(0.028, -0.16, 0.003),
  ]);
  const sashTailGeoL = tracker.geo(new THREE.TubeGeometry(sashTailCurveL, 8, 0.0060, 6, false));
  const sashTailGeoR = tracker.geo(new THREE.TubeGeometry(sashTailCurveR, 8, 0.0060, 6, false));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtainH = 4.36;
    const curtainCenterY = 2.20;
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: curtainH,
      primaryColor: cc.col,
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.056,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, curtainCenterY, fgCurtainZ);
    // 为顶杆两端补建贴靠拱柱背的香槟金金属托架与贴石法兰圆座（深入 +Z 拱柱背零悬空）
    const rodLocalY = curtainH * 0.5 + 0.03;
    const pierDir = cc.side; // cc.side 指向紧邻实心拱柱方向
    const innerArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
    innerArm.position.set(pierDir * (cc.w * 0.34), rodLocalY, 0.08);
    const innerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.softGold);
    innerFlange.position.set(pierDir * (cc.w * 0.34), rodLocalY, 0.13);
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-pierDir * (cc.w * 0.42), rodLocalY, 0.0),
      new THREE.Vector3(0, rodLocalY + 0.06, 0.055),
      new THREE.Vector3(pierDir * (cc.w * 0.18), rodLocalY + 0.085, 0.13),
    ]);
    const outerArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 10, 0.012, 8, false)), mats.champagneGold);
    const outerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.softGold);
    outerFlange.position.set(pierDir * (cc.w * 0.18), rodLocalY + 0.085, 0.13);
    curtain.add(innerArm, innerFlange, outerArm, outerFlange);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.52);

    // 紧贴收腰布褶最窄截面（downT = 0.62）
    const waistY = curtainCenterY - 0.12 * curtainH;
    const waistZ = fgCurtainZ + 0.092;
    const sashBand = new THREE.Mesh(sashBandGeo, mats.satinRibbon);
    sashBand.rotation.x = Math.PI * 0.5;
    sashBand.scale.set(1.06, 0.56, 1.0);
    sashBand.position.set(cc.x, waistY, waistZ);

    const sashKnot = new THREE.Mesh(sashKnotGeo, mats.softGold);
    sashKnot.scale.set(1.12, 0.85, 0.65);
    sashKnot.position.set(cc.x, waistY, waistZ + 0.048);

    const tailL = new THREE.Mesh(sashTailGeoL, mats.satinRibbon);
    tailL.position.set(cc.x, waistY - 0.005, waistZ + 0.046);
    const tailR = new THREE.Mesh(sashTailGeoR, mats.satinRibbon);
    tailR.position.set(cc.x, waistY - 0.005, waistZ + 0.046);

    fgGroup.add(sashBand, sashKnot, tailL, tailR);
  }

  // 上缘拱肩皇家蓝描金斜垂帷幔（启杆配双托架紧贴拱背 z=3.97，零浮空！）
  const fgSwagBays = [
    { bayX: -9.96, offX: 3.12 },
    { bayX: 0.0, offX: 4.35 },
    { bayX: 9.96, offX: 3.12 },
  ];
  for (let bi = 0; bi < fgSwagBays.length; bi++) {
    const sb = fgSwagBays[bi];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.48,
        height: 0.66,
        primaryColor: '#1f4fb8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.07,
        tieBack: false,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      for (const bx of [-0.56, 0.56]) {
        const sArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
        sArm.position.set(bx, 0.36, 0.08);
        const sFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.softGold);
        sFlange.position.set(bx, 0.36, 0.13);
        swag.add(sArm, sFlange);
      }
      swag.position.set(sb.bayX + side * sb.offX, 6.22, frontArchZ - 0.28);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0), 0.28);
    }
  }

  // =========================================================================
  // 2. R3 中景建筑解积木化：精雕窗套、星月拱徽、浅浮雕盲拱、齿饰檐口、护墙板与壁柱精修
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'nursery_near_midground_architecture';
  group.add(midGroup);

  // 2a. 两扇大拱窗斜角精雕窗套（H.createExtrudedGothicArch）+ 皇家蓝新月六芒星拱徽
  const windowXs = [-5.4, 5.4];
  const crescentGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 20, Math.PI * 1.38));
  const archStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  for (let i = 0; i < windowXs.length; i++) {
    const wx = windowXs[i];
    const winFrame = H.createExtrudedGothicArch(tracker, {
      width: 3.74,
      height: 5.06,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: 0.61,
      color: 0xf6f9fe,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    winFrame.position.set(wx, 1.56, -4.94);
    midGroup.add(winFrame);

    // 窗顶雪瓷蓝金星月小拱牌（位于 y = 6.72，紧贴顶角冠线下方）
    const crestBack = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 22)),
      mats.royalCelestial
    );
    crestBack.rotation.x = Math.PI * 0.5;
    crestBack.position.set(wx, 6.72, -4.90);
    const crestRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.33, 0.024, 8, 24)),
      mats.champagneGold
    );
    crestRing.position.set(wx, 6.72, -4.87);
    const crescent = new THREE.Mesh(crescentGeo, mats.champagneGold);
    crescent.position.set(wx - 0.05, 6.72, -4.85);
    crescent.rotation.z = 0.72;
    const star = new THREE.Mesh(archStarGeo, mats.softGold);
    star.position.set(wx + 0.09, 6.74, -4.84);
    star.scale.set(0.85, 1.15, 0.45);
    midGroup.add(crestBack, crestRing, crescent, star);

    // 窗台下方精雕巴洛克涡卷托架（ExtrudeGeometry 柔弧雕花牛腿，告别素盒方砖！）与香槟金细条
    const corbelShape = new THREE.Shape();
    corbelShape.moveTo(0, 0);
    corbelShape.lineTo(0.24, 0);
    corbelShape.quadraticCurveTo(0.22, -0.14, 0.15, -0.22);
    corbelShape.quadraticCurveTo(0.11, -0.32, 0.04, -0.34);
    corbelShape.lineTo(0, -0.34);
    corbelShape.closePath();
    const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 14,
    }));
    corbelGeo.translate(0, 0, -0.09);
    corbelGeo.rotateY(-Math.PI * 0.5);
    const sillCorbelL = new THREE.Mesh(corbelGeo, mats.creamTrim);
    sillCorbelL.position.set(wx - 1.65, 1.52, -4.98);
    const sillCorbelR = new THREE.Mesh(corbelGeo, mats.creamTrim);
    sillCorbelR.position.set(wx + 1.65, 1.52, -4.98);
    const sillApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 0.08, 0.18)), mats.marbleRelief);
    sillApron.position.set(wx, 1.48, -4.87);
    const sillGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.82, 0.024, 0.195)), mats.softGold);
    sillGoldLine.position.set(wx, 1.435, -4.86);
    midGroup.add(sillCorbelL, sillCorbelR, sillApron, sillGoldLine);
  }

  // 2b. 后墙三跨实墙段浅浮雕盲拱石肋（已无损隐藏 nursery.js 上墙矩形框，绝无弧拱切方框！）
  const blindArchSpecs = [
    { x: -10.85, w: 5.56, h: 5.20 },
    { x: 0.0, w: 5.50, h: 5.22 },
    { x: 10.85, w: 5.56, h: 5.20 },
  ];
  for (let i = 0; i < blindArchSpecs.length; i++) {
    const ba = blindArchSpecs[i];
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.13,
      depth: 0.065,
      springRatio: 0.69,
      color: 0xf1f5fc,
      accentColor: 0xe6c882,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(ba.x, 1.56, -4.99);
    midGroup.add(blindArch);
  }

  // 2c. 顶檐下方柔和连续雪瓷香槟金阴角线脚（替代易在 hero 顶边被半裁成“白拉链”的离散齿饰块）
  {
    const backBeadCream = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.8, 0.065, 0.14)), mats.creamTrim);
    backBeadCream.position.set(0, 6.95, -4.86);
    const backBeadGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.8, 0.026, 0.16)), mats.softGold);
    backBeadGold.position.set(0, 6.905, -4.85);
    midGroup.add(backBeadCream, backBeadGold);

    const sideBeadGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.065, 11.2));
    const sideGoldGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.026, 11.2));
    for (const sx of [-14.48, 14.48]) {
      const sb = new THREE.Mesh(sideBeadGeo, mats.creamTrim);
      sb.position.set(sx, 6.95, 0.9);
      const sg = new THREE.Mesh(sideGoldGeo, mats.softGold);
      sg.position.set(sx, 6.905, 0.9);
      midGroup.add(sb, sg);
    }
  }

  // 护墙板与后墙壁柱统一保留 nursery.js 原生凡尔赛真倒角护墙板与科林斯凹槽壁柱，避免双重网格互切与冗余过绘
  const pilasterXs = [-14.2, -7.55, -3.25, 3.25, 7.55, 14.2];

  // 2f. 维斯特利亚公爵府皇家蓝银莲动漫丝绸挂毯与仪仗小旗（H.createHeraldicBannerMesh + banner_vesteria_hallway，零重叠原位保持）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'nursery_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东对称银晶纹章挂毯
    { x: -13.0, y: 3.65, z: -4.86, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 1.06, h: 2.28, pleats: 4, fold: 0.058, phase: 0.4 },
    { x: 13.0, y: 3.65, z: -4.86, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 1.06, h: 2.28, pleats: 4, fold: 0.058, phase: 1.2 },
    // 左侧衣柜圆镜上方（y = 5.25，完整让出圆镜顶 y = 3.4）蓝金家纹小旗
    { x: -10.8, y: 5.25, z: -4.86, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 0.84, h: 1.56, pleats: 3, fold: 0.048, phase: 1.9 },
    // 东西两侧墙南半段（z = +2.85，完美避开门扉 z ∈ [-1.1, +1.9] 与北侧 props 挂画 z = -2.95）
    { x: -14.50, y: 3.62, z: 2.85, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.20, h: 2.46, pleats: 4, fold: 0.064, phase: 3.1 },
    { x: 14.50, y: 3.62, z: 2.85, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.20, h: 2.46, pleats: 4, fold: 0.064, phase: 3.9 },
    // 前景双联石柱高处仪仗星月小挂旗（rotY: Math.PI 令支架朝 +Z 深插双联拱肩实墙背，零悬空反指！）
    { x: -5.67, y: 5.56, z: frontArchZ - 0.30, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.52, h: 1.32, pleats: 3, fold: 0.040, phase: 0.9 },
    { x: 5.67, y: 5.56, z: frontArchZ - 0.30, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.52, h: 1.32, pleats: 3, fold: 0.040, phase: 2.2 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const tap = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: ts.textureKey,
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xe8c776,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#2563eb',
          accentColor: '#e8c776',
          emblem: 'crystal',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, 0.45);
  }

  // =========================================================================
  // 3. R4 地坪修边（淡橡木描金拼花边框、铜门槛、绒毯滚边、窗前光映）与全量接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'nursery_near_floor_trim';
  group.add(floorTrimGroup);

  // 3a. 淡橡木拼花环厅边带与细香槟金镶嵌线（y = 0.005 贴地无凸起绊脚）
  const borderLongOak = tracker.geo(new THREE.BoxGeometry(28.4, 0.008, 0.24));
  const borderLongGold = tracker.geo(new THREE.BoxGeometry(28.4, 0.010, 0.036));
  for (const bz of [-4.52, 3.56]) {
    const oak = new THREE.Mesh(borderLongOak, mats.oakBorder);
    oak.position.set(0, 0.004, bz);
    oak.receiveShadow = true;
    const gold = new THREE.Mesh(borderLongGold, mats.softGold);
    gold.position.set(0, 0.005, bz);
    floorTrimGroup.add(oak, gold);
  }
  const borderSideOak = tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 8.32));
  const borderSideGold = tracker.geo(new THREE.BoxGeometry(0.036, 0.010, 8.32));
  for (const bx of [-14.08, 14.08]) {
    const oak = new THREE.Mesh(borderSideOak, mats.oakBorder);
    oak.position.set(bx, 0.004, -0.48);
    oak.receiveShadow = true;
    const gold = new THREE.Mesh(borderSideGold, mats.softGold);
    gold.position.set(bx, 0.005, -0.48);
    floorTrimGroup.add(oak, gold);
  }

  // 东西双门香槟铜雕花门槛板
  const threshGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.018, 2.74));
  for (const tx of [-14.34, 14.34]) {
    const th = new THREE.Mesh(threshGeo, mats.champagneGold);
    th.position.set(tx, 0.009, 0.4);
    floorTrimGroup.add(th);
  }

  // 3b. 绒毯精修滚边：中央星云圆毯香槟金编织滚边圈 + 左侧粉绒椭圆金边（已移除右侧游戏垫四角图钉状扁圆金球）
  const mainRugPiping = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(4.305, 0.018, 8, 64)),
    mats.softGold
  );
  mainRugPiping.rotation.x = Math.PI * 0.5;
  mainRugPiping.position.set(0.6, 0.022, -0.75);
  floorTrimGroup.add(mainRugPiping);

  const leftRugPiping = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.19, 0.014, 8, 48)),
    mats.softGold
  );
  leftRugPiping.rotation.x = Math.PI * 0.5;
  leftRugPiping.scale.set(1.25, 0.88, 1);
  leftRugPiping.position.set(-6.9, 0.018, -2.55);
  floorTrimGroup.add(leftRugPiping);

  // （已移除高反光 clearcoat 地面圆片，彻底杜绝星云圆毯死白过曝与软件渲染多余重绘）

  // 3d. 全量既有家具、壁柱、拱柱与绒毯精准接触阴影（分层 Y 值杜绝被绒毯吞没）
  // 中央星云圆毯上表面 y = 0.036 => 接触阴影置于 y = 0.042（同步 0.88× 摇篮、外移藤篮与新家具坐标）
  addContactShadow(-2.38, -2.95, 1.74, 1.12, 0.24, { shape: 'oval', y: 0.041 });   // 皇室摇篮底部柔和环境遮蔽软影
  addContactShadow(-2.38, -3.41, 1.56, 0.20, 0.36, { shape: 'oval', y: 0.042 });   // 后侧精雕天鹅卷摇轨精准咬地影
  addContactShadow(-2.38, -2.49, 1.56, 0.20, 0.38, { shape: 'oval', y: 0.042 });   // 前侧精雕天鹅卷摇轨精准咬地影
  addContactShadow(-3.07, -3.62, 0.70, 0.70, 0.38, { shape: 'oval', y: 0.042 });   // 雕花大理石华盖立柱底座影
  addContactShadow(-4.05, -2.45, 0.88, 0.88, 0.36, { shape: 'oval', y: 0.042 });   // 藤编小玩具篮（外移脱碰）
  addContactShadow(0.9, -2.6, 1.38, 1.38, 0.36, { shape: 'oval', y: 0.042 });      // 黄铜星月音乐盒圆几
  addContactShadow(3.6, -1.8, 1.26, 1.26, 0.36, { shape: 'oval', y: 0.042 });      // 魔力实验簇绒软坐垫
  addContactShadow(4.44, -2.36, 0.56, 0.56, 0.34, { shape: 'oval', y: 0.042 });    // 青瓷试水碗

  // 左侧粉绒椭圆毯上表面 y = 0.026 => 接触阴影置于 y = 0.032（同步摇椅与右移圆茶几）
  addContactShadow(-7.19, -2.51, 1.34, 1.42, 0.36, { shape: 'oval', y: 0.032, rotY: 0.48 }); // 索菲亚哺乳摇椅
  addContactShadow(-5.57, -2.85, 1.36, 1.36, 0.38, { shape: 'oval', y: 0.032 });             // 手札圆茶几

  // 右侧游戏垫上表面 y = 0.032 => 接触阴影置于 y = 0.038（同步 0.56× 比例大白兔）
  addContactShadow(7.05, -2.25, 0.74, 0.74, 0.36, { shape: 'oval', y: 0.038 });    // 毛绒大白兔
  addContactShadow(8.80, -2.45, 2.02, 1.38, 0.38, { shape: 'rect', y: 0.038 });    // 彩色字母积木矮桌

  // 裸橡木地板家具与 NPC 贴地阴影（y = 0.008）
  addContactShadow(10.6, -4.45, 3.60, 1.16, 0.42, { shape: 'rect', y: 0.009 });              // 绘本童话矮柜
  addContactShadow(-10.8, -4.45, 2.94, 1.14, 0.42, { shape: 'rect', y: 0.009 });             // 左侧梳妆五斗柜
  addContactShadow(9.6, 0.85, 1.05, 0.48, 0.30, { shape: 'oval', y: 0.008, color: 0x2a201b }); // 幼年贝阿特丽丝贴地暖影

  // 3e. 希尔维亚双靴温润贴地接触阴影（实时跟随 playerX/playerZ 并自动匹配星云圆毯/辅毯/橡木地板表层高度）
  function resolveWalkSurfaceY(px, pz) {
    const dxMain = px - 0.6;
    const dzMain = pz + 0.75;
    if (dxMain * dxMain + dzMain * dzMain <= 4.32 * 4.32) return 0.036;
    const exLeft = (px + 6.9) / 2.75;
    const ezLeft = (pz + 2.55) / 1.94;
    if (exLeft * exLeft + ezLeft * ezLeft <= 1.0) return 0.026;
    if (Math.abs(px - 8.2) <= 2.32 && Math.abs(pz + 2.35) <= 1.62) return 0.032;
    return 0.0;
  }

  const sylviaShadowRig = new THREE.Group();
  sylviaShadowRig.name = 'nursery_sylvia_boot_contact_shadow';
  const sylviaAmbientShadow = H.createContactShadowDecal(tracker, {
    w: 1.16,
    d: 0.56,
    opacity: 0.32,
    y: 0.0,
    shape: 'oval',
    color: 0x2d221c,
  });
  const sylviaBootShadowL = H.createContactShadowDecal(tracker, {
    w: 0.34,
    d: 0.24,
    opacity: 0.38,
    y: 0.001,
    shape: 'oval',
    color: 0x221918,
  });
  sylviaBootShadowL.position.set(-0.15, 0.001, 0.02);
  const sylviaBootShadowR = H.createContactShadowDecal(tracker, {
    w: 0.34,
    d: 0.24,
    opacity: 0.38,
    y: 0.001,
    shape: 'oval',
    color: 0x221918,
  });
  sylviaBootShadowR.position.set(0.15, 0.001, 0.02);
  sylviaShadowRig.add(sylviaAmbientShadow, sylviaBootShadowL, sylviaBootShadowR);
  // 默认出生点 [0.0, 0.85] 位于中央星云圆毯上，首帧即精准贴合毯面
  sylviaShadowRig.position.set(0.0, resolveWalkSurfaceY(0.0, 0.85) + 0.006, 0.85);
  group.add(sylviaShadowRig);

  // 三块绒毯与地板交界处的柔和托底微影（y = 0.006）
  addContactShadow(0.6, -0.75, 9.15, 9.15, 0.16, { shape: 'oval', y: 0.006 });
  addContactShadow(-6.9, -2.55, 5.75, 4.18, 0.18, { shape: 'oval', y: 0.006 });
  addContactShadow(8.2, -2.35, 5.05, 3.65, 0.18, { shape: 'rect', y: 0.006 });

  // 全部 6 根后墙壁柱、东西门柱与前景拱廊双联柱落地阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], -4.82, 0.96, 0.78, 0.34, { shape: 'rect', y: 0.008 });
  }
  for (let i = 0; i < fgPierXs.length; i++) {
    addContactShadow(fgPierXs[i], frontArchZ, 1.62, 1.08, 0.38, { shape: 'rect', y: 0.008 });
  }
  for (const dx of [-14.25, 14.25]) {
    addContactShadow(dx, 0.4, 0.85, 3.15, 0.30, { shape: 'rect', y: 0.008 });
  }
  // 后墙踢脚线沿线分段轻柔 AO 影带
  for (let i = 0; i < 5; i++) {
    const sx = -11.4 + i * 5.7;
    addContactShadow(sx, -4.78, 5.95, 0.44, 0.22, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 帧更新：零 GC 室内暖风帘幔律动 + 希尔维亚双靴贴地接触阴影追踪
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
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

    // 希尔维亚双靴温润贴地接触阴影实时跟随
    if (typeof e.playerX === 'number' && typeof e.playerZ === 'number') {
      const py = resolveWalkSurfaceY(e.playerX, e.playerZ) + 0.006;
      sylviaShadowRig.position.set(e.playerX, py, e.playerZ);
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
