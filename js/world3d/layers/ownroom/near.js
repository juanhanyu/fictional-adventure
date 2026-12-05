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
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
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
    { x: -10.56, width: 8.76, height: 7.18 },
    { x: 0.0, width: 10.6, height: 7.42 },
    { x: 10.56, width: 8.76, height: 7.18 },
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

  // 双联石柱接缝处增设雪瓷大理石线脚、银莲拱肩徽饰与鎏金环带（x = ±5.74）
  const coupledPierXs = [-5.74, 5.74];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.65, 0.62));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.72));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.24, 0.72));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.065, 0.76));
  const spandrelGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marblePanel);
    shaft.position.set(px, 2.34, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.porcelainRelief);
    cap.position.set(px, 4.68, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.84, frontArchZ);
    const gem = new THREE.Mesh(spandrelGemGeo, mats.champagneGold);
    gem.scale.set(0.82, 1.35, 0.42);
    gem.position.set(px, 6.72, frontArchZ + 0.31);
    fgGroup.add(shaft, base, cap, goldBand, gem);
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

  // 前景皇家蓝金边天鹅绒垂坠床幔/窗帷（紧贴前景拱柱内缘，鎏金束带流苏收腰）
  const fgCurtainZ = frontArchZ - 0.42;
  const fgCurtainConfigs = [
    { x: -14.54, w: 0.86, side: -1, phase: 0.3 },
    { x: -6.46, w: 0.88, side: 1, phase: 1.1 },
    { x: -5.08, w: 0.78, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（内缘 -4.69，床与窗全通透）
    { x: 5.08, w: 0.78, side: 1, phase: 2.7 },   // hero 右侧主框景垂幔（内缘 +4.69，完整让出右飘窗主视线）
    { x: 6.46, w: 0.88, side: -1, phase: 3.5 },
    { x: 14.54, w: 0.86, side: 1, phase: 4.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.045, 0.22, 8));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 4.92,
      primaryColor: '#163ea3',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.74, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.68);

    // 鎏金束带绳环、珍珠扣饰与垂坠金流苏
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.14, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.12, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.silverTrim);
    tieBoss.position.set(cc.x - cc.side * 0.28, 2.12, fgCurtainZ + 0.055);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.28, 1.93, fgCurtainZ + 0.055);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与侧跨上角柔美皇家蓝丝绒斜挂垂幔（点缀上角景深，绝不遮挡吊灯、落地镜与双窗）
  [-10.56, 0.0, 10.56].forEach((bayX, bi) => {
    const dx = bayX === 0 ? 4.24 : 3.38;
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
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * dx, 6.28, frontArchZ - 0.38);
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
  const windowFrames = [
    { x: -3.8, y: 1.48, w: 2.64, h: 4.46, spring: 0.64 },
    { x: 8.8, y: 1.18, w: 3.24, h: 4.86, spring: 0.66 },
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

    // 雕花雪瓷窗台裙沿与香槟金细线脚
    const sillBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.56, 0.095, 0.24)),
      mats.marblePlinth
    );
    sillBead.position.set(wf.x, wf.y - 0.04, BACK_Z + 0.18);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.62, 0.028, 0.27)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.1, BACK_Z + 0.19);
    midFacadeGroup.add(sillBead, sillGold);
  }

  // 2b. 中央霜花镜上方半圆雕花雪瓷冠饰线脚（衔接壁柱 ±2.05 与镜顶皇冠）
  const mirrorCrownArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.75, 0.065, 10, 28, Math.PI)),
    mats.porcelainRelief
  );
  mirrorCrownArch.scale.set(1.0, 0.45, 0.7);
  mirrorCrownArch.position.set(0, 5.42, BACK_Z + 0.12);
  const mirrorCrownGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.62, 0.024, 8, 28, Math.PI)),
    mats.champagneGold
  );
  mirrorCrownGold.scale.set(1.0, 0.45, 0.7);
  mirrorCrownGold.position.set(0, 5.42, BACK_Z + 0.16);
  midFacadeGroup.add(mirrorCrownArch, mirrorCrownGold);

  // 2c. 连续雪瓷齿饰顶檐（InstancedMesh 覆及后墙与东西端墙，消除生硬直方顶角）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.16));
    const placements = [];
    // 后墙齿饰
    for (let dx = -14.8; dx <= 14.8; dx += 0.54) {
      placements.push([dx, WALL_H - 0.34, BACK_Z + 0.26, 0]);
    }
    // 西、东端墙齿饰
    for (let dz = -4.6; dz <= 8.6; dz += 0.58) {
      placements.push([-ROOM_HALF_W + 0.24, WALL_H - 0.34, dz, Math.PI * 0.5]);
      placements.push([ROOM_HALF_W - 0.24, WALL_H - 0.34, dz, Math.PI * 0.5]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainRelief, placements.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < placements.length; i++) {
      const [px, py, pz, ry] = placements[i];
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. PBR 微浮雕大理石护墙框线与鎏金角钉（后墙可见空段 + 东西侧墙）
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
  const backDadoXs = [-14.6, -12.25, -10.55, -8.55, -6.4, -3.8, 3.05, 5.2, 11.9, 14.6];
  for (let i = 0; i < backDadoXs.length; i++) {
    const dx = backDadoXs[i];
    const pw = Math.abs(dx) > 14.0 ? 0.96 : 1.32;
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 0.96, 0.036)), mats.marblePlinth);
    outer.position.set(dx, 0.82, BACK_Z + 0.095);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.14, 0.78, 0.044)), mats.marblePanel);
    inner.position.set(dx, 0.82, BACK_Z + 0.1);
    midFacadeGroup.add(outer, inner);

    const hx = (pw - 0.22) * 0.5;
    [[-hx, 0.31], [hx, 0.31], [-hx, -0.31], [hx, -0.31]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(dx + ox, 0.82 + oy, BACK_Z + 0.126);
      midFacadeGroup.add(pin);
    });
  }

  // 东西端墙大理石护墙浮雕板（严格避开拱门 z ∈ [-1.4, +2.2]）
  const sideDadoZs = [-3.95, -2.35, 3.05, 4.75];
  [-1, 1].forEach((side) => {
    const wx = side * (ROOM_HALF_W - 0.1);
    const pinX = side * (ROOM_HALF_W - 0.13);
    for (let i = 0; i < sideDadoZs.length; i++) {
      const dz = sideDadoZs[i];
      const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.96, 1.28)), mats.marblePlinth);
      outer.position.set(wx, 0.82, dz);
      const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.78, 1.12)), mats.marblePanel);
      inner.position.set(wx, 0.82, dz);
      midFacadeGroup.add(outer, inner);

      [[-0.48, 0.31], [0.48, 0.31], [-0.48, -0.31], [0.48, -0.31]].forEach(([oz, oy]) => {
        const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
        pin.position.set(pinX, 0.82 + oy, dz + oz);
        midFacadeGroup.add(pin);
      });
    }
  });

  // 2e. 8 根后墙壁柱精雕大理石柱础、双凹槽圆肋与顶部雕花托架
  const pilasterXs = [-13.8, -9.8, -5.5, -2.05, 2.05, 6.85, 10.75, 13.8];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.12, 0.42));
  const pilRibGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 5.55, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.24, 0.44));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.08, BACK_Z + 0.15);
    const ribL = new THREE.Mesh(pilRibGeo, mats.marblePanel);
    ribL.position.set(px - 0.17, 3.33, BACK_Z + 0.24);
    const ribR = new THREE.Mesh(pilRibGeo, mats.marblePanel);
    ribR.position.set(px + 0.17, 3.33, BACK_Z + 0.24);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.porcelainRelief);
    corbel.position.set(px, 6.42, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 威斯特利亚银莲刺绣挂毯（仅置空墙面与前景双柱，绝不与画框/星盘/门牌/壁灯重叠）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ownroom_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东端对称窄旗（介于端墙 ±15.4 与壁柱 ±13.8 之间）
    { x: -14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, style: 'banner', w: 0.78, h: 2.55, primary: '#1658eb', accent: '#dbeeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.4 },
    { x: 14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, style: 'banner', w: 0.78, h: 2.55, primary: '#1658eb', accent: '#dbeeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.5 },
    // 西、东侧墙前翼大幅威斯特利亚银莲纹章挂毯（避开门侧壁灯 z ∈ [-1.45, +2.25] 与后翼油画）
    { x: -ROOM_HALF_W + 0.16, y: 3.85, z: 3.18, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.38, h: 2.95, primary: '#1658eb', accent: '#dbeeff', emblem: 'crest', pleats: 4, fold: 0.08, phase: 2.2 },
    { x: ROOM_HALF_W - 0.16, y: 3.85, z: 3.18, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.38, h: 2.95, primary: '#1658eb', accent: '#dbeeff', emblem: 'crest', pleats: 4, fold: 0.08, phase: 3.1 },
    // 前景双联石柱高位银莲垂旗（与柱身齐平不占视野）
    { x: -5.74, y: 5.72, z: frontArchZ - 0.36, rotY: 0, style: 'banner', w: 0.66, h: 1.82, primary: '#1646be', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.055, phase: 0.9 },
    { x: 5.74, y: 5.72, z: frontArchZ - 0.36, rotY: 0, style: 'banner', w: 0.66, h: 1.82, primary: '#1646be', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.055, phase: 2.5 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const tap = H.createDrapedFabricBanner(tracker, {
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
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.4 : 0.6);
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

  // 3b. 中央冰蓝地毯（x ∈ [-8.2, 8.2], z ∈ [-2.75, 3.05], y = 0.024）雕花香槟金压边条与四角银莲扣饰
  const edgeBarGeoX = tracker.geo(new THREE.BoxGeometry(16.46, 0.014, 0.046));
  const carpetBarBack = new THREE.Mesh(edgeBarGeoX, mats.champagneGold);
  carpetBarBack.position.set(0, 0.029, -2.76);
  const carpetBarFront = new THREE.Mesh(edgeBarGeoX, mats.champagneGold);
  carpetBarFront.position.set(0, 0.029, 3.06);
  floorTrimGroup.add(carpetBarBack, carpetBarFront);

  // 四角雕花鎏金压角件 + 沿前/后地毯边间隔精雕微型圆钮（低矮 y <= 0.042，绝不绊脚）
  const cornerClaspGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.09, 0.018, 8));
  const cornerGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  [[-8.18, -2.74], [8.18, -2.74], [-8.18, 3.04], [8.18, 3.04]].forEach(([cx, cz]) => {
    const clasp = new THREE.Mesh(cornerClaspGeo, mats.champagneGold);
    clasp.position.set(cx, 0.031, cz);
    const gem = new THREE.Mesh(cornerGemGeo, mats.silverTrim);
    gem.scale.set(1, 0.45, 1);
    gem.position.set(cx, 0.042, cz);
    floorTrimGroup.add(clasp, gem);
  });

  const pinFinialProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.022, 0.008),
    new THREE.Vector2(0.026, 0.016),
    new THREE.Vector2(0.014, 0.026),
    new THREE.Vector2(0.002, 0.032),
  ];
  const pinFinialGeo = tracker.geo(new THREE.LatheGeometry(pinFinialProfile, 8));
  const pinPositions = [];
  for (let px = -6.8; px <= 6.81; px += 1.7) {
    pinPositions.push([px, -2.76]);
    pinPositions.push([px, 3.06]);
  }
  const pinInst = new THREE.InstancedMesh(pinFinialGeo, mats.champagneGold, pinPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pinPositions.length; i++) {
    dummy.position.set(pinPositions[i][0], 0.024, pinPositions[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  floorTrimGroup.add(pinInst);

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

  // 4b. 四柱公主床（x: -7.4, z: -3.2）整体床底深影 + 4 根床柱咬地影 + 床头圆几（-5.25, -3.62）
  addContactShadow(-7.4, -3.2, 3.92, 2.96, 0.44, { shape: 'rect', y: 0.031 });
  [[-9.06, -4.44, 0.032], [-5.74, -4.44, 0.032], [-9.06, -1.96, 0.029], [-5.74, -1.96, 0.029]].forEach(([bx, bz, by]) => {
    addContactShadow(bx, bz, 0.62, 0.62, 0.44, { shape: 'oval', y: by });
  });
  addContactShadow(-5.25, -3.62, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.031 });

  // 4c. 中央霜花落地镜半圆阶台（0, -3.9）外缘接地影 + 霜纹银钮柱（-1.95, -3.05）+ 镜前小妆台（1.55, -3.55）
  addContactShadow(0.0, -3.85, 5.45, 5.25, 0.38, { shape: 'oval', y: 0.03 });
  addContactShadow(-1.95, -3.05, 0.72, 0.72, 0.42, { shape: 'oval', y: 0.031 });
  addContactShadow(1.55, -3.55, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.126 });

  // 4d. 雕花书桌（5.2, -3.2）+ 4 根桌腿 + 斜放丝绒书椅（5.02, -2.14）
  addContactShadow(5.2, -3.2, 3.15, 1.62, 0.42, { shape: 'rect', y: 0.03 });
  [[3.96, -3.68], [6.44, -3.68], [3.96, -2.72], [6.44, -2.72]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.42, 0.42, 0.38, { shape: 'oval', y: 0.031 });
  });
  addContactShadow(5.02, -2.14, 1.05, 1.02, 0.42, { shape: 'oval', y: 0.029, rotY: 0.26 });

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

  [-15.12, -5.74, 5.74, 15.12].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.68, 1.16, 0.42, { shape: 'rect', y: 0.009 });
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
