/**
 * js/world3d/layers/ownroom/near.js
 * 公爵府 · 希尔维亚的房间（ownroom）近景框景、中景建筑精修与全接地阴影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - R2 前景电影级移轴框景（严格 z = 4.45 > walkBounds.maxZ + 0.5，中央视野 x ∈ [-4.90, +4.90] 完全畅通）：
 *   三跨斜角雪瓷哥特拱廊（H.createExtrudedGothicArch）+ 贴合浅拱穹顶的曲线拱肩檐口 +
 *   皇家蓝金边天鹅绒垂坠床幔/窗帷（H.createDrapedFabricBanner）与鎏金束带流苏；
 * - R3 中景闺房解积木化：
 *   左右观景窗斜角哥特窗套与四叶草窗肋、克隆独立平铺 PBR 微浮雕（ashlar / marble）护墙板框线、
 *   连续石雕齿饰顶檐（InstancedMesh）、8 根壁柱精雕线脚与威斯特利亚银莲刺绣挂毯；
 * - R4 地坪修边、窗下柔光抛光反射面与全场景家具/柱脚/镜台/床脚/书桌全覆盖接触阴影（H.createContactShadowDecal）。
 */

const BACK_Z = -5.2;
const ROOM_HALF_W = 15.4;
const WALL_H = 7.0;
const VAULT_R = 16.2;
const VAULT_Z_SCALE = 0.13;
const VAULT_BASE_Y = WALL_H - 0.52;

function vaultArcY(x) {
  const ratio = Math.min(0.999, Math.abs(x) / VAULT_R);
  return VAULT_BASE_Y + VAULT_R * VAULT_Z_SCALE * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14,
    maxX: 14,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且位于中央地毯(z <= 3.05)之外
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.85, 4.45);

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

  // ===========================================================================
  // 共享雪瓷 / 冰银 / 香槟金 PBR 微浮雕材质谱（全量 tracker 托管）
  // ===========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf3fc,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.52,
      metalness: 0.06,
    })),
    porcelainFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effb,
      bumpMap: cloneRepeatMap(ashlarBump, 12, 1),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 12, 1),
      roughness: 0.54,
      metalness: 0.06,
    })),
    marblePanel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fe,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.26,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      bumpMap: cloneRepeatMap(marbleBump, 3, 1),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 3, 1),
      roughness: 0.32,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.25,
      metalness: 0.88,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a350,
      roughness: 0.34,
      metalness: 0.84,
    })),
    silverTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f5,
      roughness: 0.2,
      metalness: 0.9,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0, hemMesh = null, hemBaseZ = 0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale, hemMesh, hemBaseZ });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // ===========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.45）
  //    中央主跨净口 x ∈ [-5.30, +5.30]，hero/near/props/far 四机位及双窗主视线完全通透！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ownroom_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -10.76, width: 8.36, height: 7.18 },
    { x: 0.0, width: 11.4, height: 7.42 },
    { x: 10.76, width: 8.36, height: 7.18 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const sp = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: sp.height,
      frameWidth: 0.44,
      depth: 0.48,
      springRatio: 0.62,
      color: 0xeaf2fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处收窄精致雪瓷线脚与拱肩徽饰（x = ±6.14，严格退让 1080p 屏幕边缘消除突兀方断块！）
  const coupledPierXs = [-6.14, 6.14];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.16, 4.65, 0.56));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.22, 0.62));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.20, 0.60));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.055, 0.64));
  const spandrelShellShape = new THREE.Shape();
  spandrelShellShape.moveTo(0, -0.11);
  spandrelShellShape.bezierCurveTo(0.10, -0.09, 0.20, -0.04, 0.22, 0.04);
  spandrelShellShape.bezierCurveTo(0.22, 0.11, 0.14, 0.15, 0.09, 0.11);
  spandrelShellShape.bezierCurveTo(0.10, 0.19, 0.05, 0.24, 0.0, 0.26);
  spandrelShellShape.bezierCurveTo(-0.05, 0.24, -0.10, 0.19, -0.09, 0.11);
  spandrelShellShape.bezierCurveTo(-0.14, 0.15, -0.22, 0.11, -0.22, 0.04);
  spandrelShellShape.bezierCurveTo(-0.20, -0.04, -0.10, -0.09, 0, -0.11);
  spandrelShellShape.closePath();
  const spandrelCrestGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShellShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const spandrelPearlGeo = tracker.geo(new THREE.SphereGeometry(0.055, 12, 10));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marblePanel);
    shaft.position.set(px, 2.34, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.11, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.porcelainRelief);
    cap.position.set(px, 4.68, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    // 拱肩实心雪瓷墙墩（衔接柱头 y=4.82 至拱肩檐口 y=7.04，宽 0.92m 零侵入拱洞，实心承托拱肩贝壳徽与背面银莲垂旗！）
    const spandrelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 2.24, 0.48)), mats.porcelainRelief);
    spandrelWall.position.set(px, 5.93, frontArchZ);
    const crest = new THREE.Mesh(spandrelCrestGeo, mats.champagneGold);
    crest.position.set(px, 6.68, frontArchZ + 0.28);
    const pearl = new THREE.Mesh(spandrelPearlGeo, mats.silverTrim);
    pearl.scale.set(1, 1.15, 0.58);
    pearl.position.set(px, 6.70, frontArchZ + 0.33);
    fgGroup.add(shaft, base, cap, goldBand, spandrelWall, crest, pearl);
  }

  // 贴合 ownroom 浅拱弧顶曲线的前景拱肩檐口横梁（零穿顶、零悬空）
  const headerShape = new THREE.Shape();
  const hSteps = 26;
  const hHalfW = ROOM_HALF_W - 0.05;
  headerShape.moveTo(-hHalfW, 7.05);
  headerShape.lineTo(hHalfW, 7.05);
  for (let i = 0; i <= hSteps; i++) {
    const t = i / hSteps;
    const hx = hHalfW - t * (hHalfW * 2);
    headerShape.lineTo(hx, Math.max(7.16, vaultArcY(hx) + 0.06));
  }
  headerShape.closePath();

  const headerGeo = tracker.geo(new THREE.ExtrudeGeometry(headerShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  headerGeo.translate(0, 0, -0.28);
  const headerMesh = new THREE.Mesh(headerGeo, mats.porcelainFrieze);
  headerMesh.position.set(0, 0, frontArchZ);
  const headerGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(ROOM_HALF_W * 2 - 0.12, 0.075, 0.62)),
    mats.champagneGold
  );
  headerGoldLine.position.set(0, 7.04, frontArchZ);
  fgGroup.add(headerMesh, headerGoldLine);

  // 前景皇家蓝金边天鹅绒垂坠床幔/窗帷（启杆配贴拱金属托架并前移贴靠拱柱背 z=4.12，顶部收口柱头之下零浮空零切拱弧！）
  const fgCurtainZ = frontArchZ - 0.33;
  const fgCurtainConfigs = [
    { x: -14.54, w: 0.80, side: -1, phase: 0.3 },
    { x: -6.70, w: 0.72, side: 1, phase: 1.1 },
    { x: -5.54, w: 0.72, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（紧贴双联拱柱背，启杆配托零悬空）
    { x: 5.54, w: 0.72, side: 1, phase: 2.7 },   // hero 右侧主框景垂幔（完整让出右飘窗主视线）
    { x: 6.70, w: 0.72, side: -1, phase: 3.5 },
    { x: 14.54, w: 0.80, side: 1, phase: 4.3 },
  ];

  const rodBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.16, 8));
  rodBracketArmGeo.rotateX(Math.PI * 0.5);
  const rodBracketFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.040, 0.018, 12));
  rodBracketFlangeGeo.rotateX(Math.PI * 0.5);
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 8));

  // 细腻波浪香槟金织带下摆（精准贴合垂幔 5 道波浪褶皱，彻底告别黄色塑料梳齿流苏！）
  function buildCurtainGoldBraidGeo(width, pleats = 5, foldDepth = 0.095) {
    const pts = [];
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const bx = (u - 0.5) * width;
      const bz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.6) * (foldDepth * 0.24);
      pts.push(new THREE.Vector3(bx, 0, bz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return tracker.geo(new THREE.TubeGeometry(curve, 32, 0.015, 8, false));
  }

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtainH = 4.52;
    const curtainCenterY = 2.30;
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: curtainH,
      primaryColor: '#163ea3',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.095,
      tieBack: true,
      fringe: false,
      withRod: true,
      anchor: 'center',
    });
    // 底摆位于 2.30 - 2.26 = 0.04m，轻拂地面；顶杆位于 4.59m 严密落于柱头之下并配双托架锚入拱柱背
    curtain.position.set(cc.x, curtainCenterY, fgCurtainZ);
    const rodLocalY = curtainH * 0.5 + 0.03;
    const pierDir = cc.side;
    const innerArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
    innerArm.position.set(pierDir * (cc.w * 0.36), rodLocalY, 0.08);
    const innerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
    innerFlange.position.set(pierDir * (cc.w * 0.36), rodLocalY, 0.14);
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-pierDir * (cc.w * 0.42), rodLocalY, 0.0),
      new THREE.Vector3(0, rodLocalY + 0.06, 0.06),
      new THREE.Vector3(pierDir * (cc.w * 0.22), rodLocalY + 0.09, 0.14),
    ]);
    const outerArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 10, 0.013, 8, false)), mats.champagneGold);
    const outerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
    outerFlange.position.set(pierDir * (cc.w * 0.22), rodLocalY + 0.09, 0.14);
    curtain.add(innerArm, innerFlange, outerArm, outerFlange);
    fgGroup.add(curtain);

    // 底部细腻香槟金织带滚边（随垂幔底摆同步微动）
    const hemBraid = new THREE.Mesh(buildCurtainGoldBraidGeo(cc.w, 5, 0.095), mats.champagneGold);
    hemBraid.position.set(cc.x, 0.055, fgCurtainZ);
    fgGroup.add(hemBraid);
    registerFabric(curtain, cc.phase, 0.62, hemBraid, fgCurtainZ);

    // 鎏金束带绳环、珍珠扣饰与垂坠金流苏（精准对齐束腰高度 y = 1.76）
    const waistY = curtainCenterY - 0.12 * curtainH;
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.12, 0.54, 1.0);
    tieRing.position.set(cc.x, waistY, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.silverTrim);
    tieBoss.position.set(cc.x - cc.side * 0.24, waistY, fgCurtainZ + 0.055);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.24, waistY - 0.18, fgCurtainZ + 0.055);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与侧跨上角柔美皇家蓝丝绒斜挂垂幔（启杆配双托架贴紧拱背 z=4.15，绝不悬空！）
  [-10.76, 0.0, 10.76].forEach((bayX, bi) => {
    const dx = bayX === 0 ? 4.58 : 3.22;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.52,
        height: 0.66,
        primaryColor: '#163ea3',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.075,
        tieBack: false,
        fringe: false,
        withRod: true,
        anchor: 'center',
      });
      for (const bx of [-0.58, 0.58]) {
        const sArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
        sArm.position.set(bx, 0.36, 0.08);
        const sFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
        sFlange.position.set(bx, 0.36, 0.14);
        swag.add(sArm, sFlange);
      }
      swag.position.set(bayX + side * dx, 6.28, frontArchZ - 0.30);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0), 0.32);
    });
  });

  // ===========================================================================
  // 2. R3 中景闺房解积木化：哥特窗套窗肋 + PBR 微浮雕护墙线脚 + 齿饰顶檐 + 银莲挂毯
  // ===========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'ownroom_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 左右两扇观景窗斜角哥特雪瓷窗套与四叶草窗肋（位于 z = -5.06，稳退于窗帘 z = -4.86 之后）
  //     双窗套底端严格抬齐乳白下横窗框顶面（左窗 y=1.58 顶齐 5.94；右飘窗 y=1.37 顶齐 6.04），彻底消除中梃与侧框下探窗台！
  const windowFrames = [
    { x: -3.8, y: 1.58, sillY: 1.48, w: 2.64, h: 4.36, spring: 0.632 },
    { x: 8.8, y: 1.37, sillY: 1.22, w: 3.24, h: 4.67, spring: 0.654 },
  ];
  for (let i = 0; i < windowFrames.length; i++) {
    const wf = windowFrames[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: wf.spring,
      color: 0xeaf2fc,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, BACK_Z + 0.14);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台裙沿与香槟金细线脚（严格贴齐窗台前缘 <= BACK_Z + 0.305，距前移窗帘留足净空！）
    const sy = wf.sillY;
    const sillBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.54, 0.095, 0.22)),
      mats.marblePlinth
    );
    sillBead.position.set(wf.x, sy - 0.04, BACK_Z + 0.17);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.58, 0.028, 0.24)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, sy - 0.1, BACK_Z + 0.18);
    midFacadeGroup.add(sillBead, sillGold);
  }

  // 2b. 中央霜花镜上方留出清爽锦缎壁纸呼吸区（已彻底移除悬空断头白金拱！）

  // 2c-2e. 护墙板凹框、顶角齿饰与 8 根后墙壁柱已统一由 ownroom.js 单源精准构建（彻底清零双层错位穿模与 Z-fighting！）
  const pilasterXs = [-13.8, -9.8, -5.5, -2.05, 2.05, 6.85, 10.75, 13.8];

  // 2f. 维斯特利亚皇家蓝银莲动漫丝绸挂毯（H.createHeraldicBannerMesh + banner_vesteria_hallway，零穿模原位保持）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ownroom_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东端对称窄旗（介于端墙 ±15.4 与壁柱 ±13.8 之间）
    { x: -14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 0.80, h: 2.20, pleats: 3, fold: 0.055, phase: 0.4 },
    { x: 14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 0.80, h: 2.20, pleats: 3, fold: 0.055, phase: 1.5 },
    // 西、东侧墙前翼大幅威斯特利亚银莲纹章挂毯（避开门侧壁灯 z ∈ [-1.45, +2.25] 与后翼油画）
    { x: -ROOM_HALF_W + 0.16, y: 3.85, z: 3.18, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.32, h: 2.75, pleats: 4, fold: 0.072, phase: 2.2 },
    { x: ROOM_HALF_W - 0.16, y: 3.85, z: 3.18, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.32, h: 2.75, pleats: 4, fold: 0.072, phase: 3.1 },
    // 前景双联石柱高位银莲垂旗（rotY: Math.PI 令托架朝 +Z 深插拱肩实墙背，零悬空反指！）
    { x: -6.14, y: 5.72, z: frontArchZ - 0.31, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.64, h: 1.62, pleats: 3, fold: 0.046, phase: 0.9 },
    { x: 6.14, y: 5.72, z: frontArchZ - 0.31, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.64, h: 1.62, pleats: 3, fold: 0.046, phase: 2.5 },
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
          goldColor: 0xe2c375,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#1658eb',
          accentColor: '#dbeeff',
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
    registerFabric(tap, ts.phase, 0.48);
  }

  // ===========================================================================
  // 3. R4 地坪修边（大理石镶金饰线、雕花地毯压边与四角金扣、窗下抛光微反射面）
  // ===========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'ownroom_near_floor_trim';
  group.add(floorTrimGroup);

  // 3a. 雪瓷大理石边缘镶嵌鎏金嵌条（紧贴 ownroom.js borderBack/Left/Right 内沿）
  const backInlay = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(28.2, 0.012, 0.048)),
    mats.champagneGold
  );
  backInlay.position.set(0, 0.028, BACK_Z + 1.44);
  const leftInlay = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.048, 0.012, 13.35)),
    mats.champagneGold
  );
  leftInlay.position.set(-ROOM_HALF_W + 1.35, 0.028, 2.92);
  const rightInlay = leftInlay.clone();
  rightInlay.position.x = ROOM_HALF_W - 1.35;
  floorTrimGroup.add(backInlay, leftInlay, rightInlay);

  // 3b. 中央织毯周边已升级为 ownroom.js 立体编织包边与细密丝线流苏（已清除全部塑料小黄钉点！）

  // 3c. 两扇观景窗下抛光地板柔光镜面反光薄层（响应昼夜晨金/银月光泽，零水洼违和感）
  const floorSheenMats = [];
  const sheenSpecs = [
    { x: -3.8, z: -2.95, w: 3.1, d: 2.8, y: 0.027 },
    { x: 8.8, z: -2.15, w: 3.8, d: 3.4, y: 0.012 },
  ];
  for (let i = 0; i < sheenSpecs.length; i++) {
    const ss = sheenSpecs[i];
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ss.w, ss.d)), sMat);
    sPlane.rotation.x = -Math.PI * 0.5;
    sPlane.position.set(ss.x, ss.y, ss.z);
    floorTrimGroup.add(sPlane);
    floorSheenMats.push(sMat);
  }

  // ===========================================================================
  // 4. R4 全场景家具/柱脚/床脚/镜台/书桌/衣橱/礼物架/地毯完整接触阴影
  //    精细匹配所在地面层高（木地板 y=0.009、地毯 y=0.028、大理石边带 y=0.030、镜台 y=0.125）
  // ===========================================================================

  // 4a. 8 根后墙壁柱接地阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.24, 1.05, 0.78, 0.4, { shape: 'rect', y: 0.031 });
  }

  // 4b. 四柱公主床（x: -7.4, z: -3.2，新比例 2.52×2.28m）整体床底深影 + 4 根床柱咬地影 + 床头圆几（-5.62, -3.52）
  addContactShadow(-7.4, -3.2, 2.80, 2.50, 0.44, { shape: 'rect', y: 0.031 });
  [[-8.56, -4.24, 0.032], [-6.24, -4.24, 0.032], [-8.56, -2.16, 0.029], [-6.24, -2.16, 0.029]].forEach(([bx, bz, by]) => {
    addContactShadow(bx, bz, 0.48, 0.48, 0.44, { shape: 'oval', y: by });
  });
  addContactShadow(-5.62, -3.52, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.031 });

  // 4c. 中央霜花落地镜半圆阶台（0, -3.9）外缘接地影 + 稳立阶台顶面内侧的霜纹仪式柱（-1.58, -3.38）+ 镜前小妆台（1.56, -3.28）+ 靠拢成组的皇家蓝圆凳（2.14, -2.14）
  addContactShadow(0.0, -3.85, 5.45, 5.25, 0.38, { shape: 'oval', y: 0.028 });
  addContactShadow(-1.58, -3.38, 0.74, 0.74, 0.38, { shape: 'oval', y: 0.126 });
  addContactShadow(1.56, -3.28, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.126 });
  addContactShadow(2.14, -2.14, 0.80, 0.80, 0.44, { shape: 'oval', y: 0.026 });

  // 4d. 雕花书桌（4.75, -3.2，同步左移 -0.45m）+ 4 根桌腿 + 斜放丝绒书椅（4.57, -2.14）
  addContactShadow(4.75, -3.2, 3.15, 1.62, 0.42, { shape: 'rect', y: 0.03 });
  [[3.51, -3.68], [5.99, -3.68], [3.51, -2.72], [5.99, -2.72]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.42, 0.42, 0.38, { shape: 'oval', y: 0.031 });
  });
  addContactShadow(4.57, -2.14, 1.05, 1.02, 0.42, { shape: 'oval', y: 0.029, rotY: 0.26 });

  // 4e. 右后飘窗软榻底座（8.8, -4.62）
  addContactShadow(8.8, -4.55, 4.15, 1.56, 0.42, { shape: 'rect', y: 0.031 });

  // 4f. 西端大衣橱（-11.4, -4.2）、丝绸小皮鞋（-11.75, -3.2）与东端姐妹礼物架（11.6, -4.2）
  addContactShadow(-11.4, -4.2, 3.05, 1.56, 0.46, { shape: 'rect', y: 0.031 });
  addContactShadow(-11.75, -3.2, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  addContactShadow(11.6, -4.2, 2.58, 1.16, 0.44, { shape: 'rect', y: 0.031 });

  // 4g. 西、东出口拱门迎宾踏垫与门柱脚接触阴影
  addContactShadow(-14.62, 0.4, 1.48, 2.68, 0.34, { shape: 'rect', y: 0.031 });
  addContactShadow(14.62, 0.4, 1.48, 2.68, 0.34, { shape: 'rect', y: 0.031 });

  // 4h. 中央地毯四沿柔和咬地阴影与前景拱柱双联座阴影
  addContactShadow(0, -2.84, 16.8, 0.38, 0.28, { shape: 'rect', y: 0.009 });
  addContactShadow(0, 3.14, 16.8, 0.38, 0.28, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.38, 0.15, 0.42, 6.1, 0.26, { shape: 'rect', y: 0.009 });
  addContactShadow(8.38, 0.15, 0.42, 6.1, 0.26, { shape: 'rect', y: 0.009 });

  [-15.12, -6.14, 6.14, 15.12].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.48, 1.08, 0.42, { shape: 'rect', y: 0.009 });
  });

  // ===========================================================================
  // 5. 零 GC 实时帧更新：前景帷幕与银莲挂毯舒缓室内微风摆动 + 窗下地坪反光联动
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  const colSheenDawn = new THREE.Color(0xfff1d2);
  const colSheenDusk = new THREE.Color(0xffcba0);
  const colSheenNight = new THREE.Color(0x93c5fd);
  const tmpSheenCol = new THREE.Color();
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.15 + rawWind * 0.34;
    const n = swayingFabrics.length;

    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
        if (item.hemMesh) {
          const amp = 0.045 * (0.5 + draftEnv.windStrength * 1.45);
          item.hemMesh.position.z = item.hemBaseZ + Math.sin((elapsed + item.phase) * 1.9 - 3.1) * amp * 0.9;
        }
      }
      frameTick++;
    }

    // 窗下抛光地坪反光随昼夜柔和变色
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const flash = e.lightningFlash || 0;
    tmpSheenCol.copy(colSheenDawn);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.85);
    const sheenOp = Math.min(0.42, 0.1 + sun * 0.12 + dusk * 0.13 + night * 0.09 + flash * 0.18);
    for (let i = 0; i < floorSheenMats.length; i++) {
      floorSheenMats[i].color.copy(tmpSheenCol);
      floorSheenMats[i].opacity = sheenOp;
    }
  }

  function dispose() {
    swayingFabrics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
