/**
 * js/world3d/layers/dining/near.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」前景框景、中景建筑精修与全接地阴影层（R2 / R3 / R4）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心职责：
 * 1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，留空中央长餐桌与主通道）：
 *    三跨宏伟斜角哥特宴会拱廊（H.createExtrudedGothicArch）+ 皇家蓝鎏金丝绒礼仪垂幔
 *    （H.createDrapedFabricBanner）+ 上缘拱肩斜垂幔与鎏金饰带，完美衔接 y=8.4 藻井天花；
 * 2. R3 中景宴会厅立面解积木化：
 *    - 三扇巴依彩绘高窗与中央玫瑰花园玻璃门增补斜角哥特石套、四叶草窗肋与雕花滴水窗台；
 *    - 采用安全克隆平铺的 worldTex.bumps.ashlar / marble PBR 微浮雕精修齿饰檐口、护墙板框饰与 8 根科林斯壁柱；
 *    - 正中花园门上方与东西翼墙增挂威斯特利亚皇家蓝鎏金纹章大挂毯与礼仪吊旗；
 * 3. R4 地坪礼仪修饰与全场景精准接触阴影（H.createContactShadowDecal）：
 *    - 绯红宴会大地毯四周增补鎏金压边与黄铜压毯杆精雕卡扣，外周雪瓷大理石边带增补柔光镜面镀层；
 *    - 覆盖长餐桌及 8 条桌腿、12 把餐椅、百年银器酒柜、2 座鲜花壁龛、8 根壁柱、4 扇门扉与前景拱柱，彻底消除悬浮感。
 */

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_near';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始低模窗帘圆柱可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且稳落于主地坪 z <= 4.6 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.55, 4.15);

  // 安全克隆共享 PBR 微浮雕贴图以配置独立平铺倍率，绝不污染全局贴图库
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

  // =========================================================================
  // 共享 PBR 微浮雕建筑材质库（全归 tracker 托管）
  // =========================================================================
  const mats = {
    ashlarCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xece6da,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.03,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.6,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2dbcf,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 1.5),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 1.5),
      roughness: 0.56,
      metalness: 0.07,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 1),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 1),
      roughness: 0.34,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    deepMahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d17,
      roughness: 0.38,
      metalness: 0.08,
    })),
    marbleSheen: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      roughness: 0.09,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
  };

  // 收集全部可动垂坠帷幕/挂毯用于室内暖气流微摆
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(
    x,
    z,
    w,
    d,
    opacity = 0.42,
    { shape = 'oval', y = 0.011, rotY = 0, color = 0x101420 } = {}
  ) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.15 > walkBounds.maxZ + 0.5）
  //    三跨哥特宴会拱廊：中央主跨净宽 11.4m（内缘 ±5.70m），完整留空中央长餐桌、
  //    双水晶吊灯与玫瑰花园正门，hero / near / props / far 四机位零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dining_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.15, width: 7.82 },
    { x: 0.0, width: 12.4 },
    { x: 11.15, width: 7.82 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.12,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.63,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增设雪瓷大理石线脚柱身、鎏金柱头带、拱肩纹章宝石与顶部托架
  const coupledPierXs = [-6.72, 6.72];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.96, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.84));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.44, 0.78));
  const seamGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.48, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 5.02, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.18, frontArchZ);
    const corbel = new THREE.Mesh(seamCorbelGeo, mats.ashlarTrim);
    corbel.position.set(px, 7.86, frontArchZ);
    const gem = new THREE.Mesh(seamGemGeo, mats.champagneGold);
    gem.position.set(px, 7.18, frontArchZ + 0.36);
    gem.scale.set(0.84, 1.32, 0.44);
    fgGroup.add(shaft, base, cap, goldBand, corbel, gem);
  }

  // 前景顶部连续雕花檐口横梁与鎏金饰带，严密衔接 y = 8.4 藻井天花（高仰角亦无悬浮）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W - 0.1, 0.42, 0.72)),
    mats.ashlarFrieze
  );
  fgFrieze.position.set(0, 8.2, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 7.98, frontArchZ);
  const fgCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.14, 0.82)),
    mats.ashlarTrim
  );
  fgCrown.position.set(0, 8.38, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCrown);

  // 前景皇家蓝鎏金丝绒礼仪束腰垂幔（z = frontArchZ - 0.44 = 3.71 > walkBounds.maxZ + 0.5）
  const fgCurtainZ = frontArchZ - 0.44;
  const fgCurtainSpecs = [
    { x: -14.84, w: 0.92, side: -1, phase: 0.3 },
    { x: -7.58, w: 0.94, side: 1, phase: 1.1 },
    { x: -5.84, w: 0.94, side: -1, phase: 1.9 }, // hero/far 左侧主框景帷幕（100% 避开全部三扇高窗视野）
    { x: 5.84, w: 0.94, side: 1, phase: 2.7 },   // hero/far 右侧主框景帷幕
    { x: 7.58, w: 0.94, side: -1, phase: 3.5 },
    { x: 14.84, w: 0.92, side: 1, phase: 4.3 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.27, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.15,
      primaryColor: '#133a94',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.14,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.86, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.72);

    // 束腰鎏金绳环与宫廷丝穗
    const ring = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.scale.set(1.2, 0.58, 1.0);
    ring.position.set(cc.x, 2.26, fgCurtainZ + 0.03);
    const boss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
    boss.position.set(cc.x - cc.side * 0.34, 2.26, fgCurtainZ + 0.06);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x - cc.side * 0.34, 2.06, fgCurtainZ + 0.06);
    fgGroup.add(ring, boss, tassel);
  }

  // 上缘拱肩斜挂皇家蓝鎏金丝绒垂幔（点缀三跨拱肩上角，绝不遮挡中央吊灯与高窗）
  const swagBays = [
    { bayX: -11.15, offX: 2.98 },
    { bayX: 0.0, offX: 5.06 },
    { bayX: 11.15, offX: 2.98 },
  ];
  for (let b = 0; b < swagBays.length; b++) {
    const sb = swagBays[b];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: b === 1 ? 1.72 : 1.48,
        height: 0.74,
        primaryColor: '#133a94',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(sb.bayX + side * sb.offX, 6.62, frontArchZ - 0.42);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, b * 1.7 + (side > 0 ? 0.65 : 0.0), 0.32);
    }
  }

  // =========================================================================
  // 2. R3 中景宴会厅立面解积木化（哥特高窗石套 + 玫瑰门雕花拱 + PBR 护墙浮雕 + 齿饰檐口 + 纹章挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'dining_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 三扇巴依礼仪高窗（x = -8.0, -3.7, +6.9）增补斜角哥特窗套、四叶草石肋与雕花窗台托架
  const highWindowXs = [-8.0, -3.7, 6.9];
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.3, 0.28));

  for (let i = 0; i < highWindowXs.length; i++) {
    const wx = highWindowXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.24,
      height: 5.64,
      frameWidth: 0.19,
      depth: 0.2,
      springRatio: 0.68,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.74, BACK_Z + 0.28);
    midFacadeGroup.add(winArch);

    // 窗台石雕滴水线、鎏金压边与双侧石雕托架（避开护墙腰线 y = 1.72）
    const sillBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.86, 0.11, 0.34)),
      mats.ashlarTrim
    );
    sillBand.position.set(wx, 1.7, BACK_Z + 0.32);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.92, 0.036, 0.37)),
      mats.champagneGold
    );
    sillGold.position.set(wx, 1.63, BACK_Z + 0.33);
    const cL = new THREE.Mesh(corbelGeo, mats.ashlarCream);
    cL.position.set(wx - 1.06, 1.47, BACK_Z + 0.32);
    const cR = new THREE.Mesh(corbelGeo, mats.ashlarCream);
    cR.position.set(wx + 1.06, 1.47, BACK_Z + 0.32);
    midFacadeGroup.add(sillBand, sillGold, cL, cR);
  }

  // 2a-ii. 可逆替换三扇高窗两侧原有的 12 根光滑圆柱占位窗帘，改换为多褶皇家蓝鎏金丝绒礼仪长幔
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpDrapePos = new THREE.Vector3();
    let hiddenCylDrapes = 0;
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'CylinderGeometry') return;
      const p = obj.geometry.parameters || {};
      const h = p.height || 0;
      if (Math.abs(h - 3.8) > 0.08 && Math.abs(h - 3.4) > 0.08) return;
      obj.getWorldPosition(tmpDrapePos);
      if (Math.abs(tmpDrapePos.z - (BACK_Z + 0.43)) < 0.12) {
        hideTemporarily(obj);
        hiddenCylDrapes++;
      }
    });

    if (hiddenCylDrapes > 0) {
      const valanceGeo = tracker.geo(new THREE.BoxGeometry(3.26, 0.2, 0.22));
      const valanceGoldGeo = tracker.geo(new THREE.BoxGeometry(3.32, 0.05, 0.26));
      for (let i = 0; i < highWindowXs.length; i++) {
        const wx = highWindowXs[i];
        // 窗帘顶部雕花鎏金帘盒（严密扣合既有挂杆 y = 7.55）
        const valance = new THREE.Mesh(valanceGeo, mats.ashlarTrim);
        valance.position.set(wx, 7.64, BACK_Z + 0.42);
        const valGold = new THREE.Mesh(valanceGoldGeo, mats.champagneGold);
        valGold.position.set(wx, 7.53, BACK_Z + 0.44);
        midFacadeGroup.add(valance, valGold);

        for (const side of [-1, 1]) {
          const wDrape = H.createDrapedFabricBanner(tracker, {
            style: 'curtain',
            width: 0.84,
            height: 6.92,
            primaryColor: '#133a94',
            accentColor: '#e8c776',
            emblem: 'none',
            pleats: 5,
            foldDepth: 0.13,
            tieBack: true,
            fringe: true,
            withRod: false,
            anchor: 'center',
          });
          wDrape.position.set(wx + side * 1.28, 4.08, BACK_Z + 0.44);
          midFacadeGroup.add(wDrape);
          registerFabric(wDrape, i * 1.4 + (side > 0 ? 0.6 : 0.0), 0.48);
        }
      }
    }
  }

  // 2b. 正中玫瑰花园玻璃双开门（x = 0.0, w = 2.35, h = 4.15）增补雪瓷大理石斜角哥特门拱
  {
    const gardenArch = H.createExtrudedGothicArch(tracker, {
      width: 2.48,
      height: 4.64,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.72,
      color: 0xf1f5fb,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: false,
    });
    gardenArch.position.set(0, 0, BACK_Z + 0.26);
    midFacadeGroup.add(gardenArch);
  }

  // 2c. 后墙顶檐下连续石雕齿饰（ashlar PBR 微浮雕，InstancedMesh 单批次绘制）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.2));
    const xs = [];
    for (let dx = -15.0; dx <= 15.0; dx += 0.54) {
      xs.push(dx);
    }
    const dentils = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, xs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < xs.length; i++) {
      dummy.position.set(xs[i], HALL_H - 0.48, BACK_Z + 0.26);
      dummy.updateMatrix();
      dentils.setMatrixAt(i, dummy.matrix);
    }
    dentils.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentils);
  }

  // 2d. 8 根后墙科林斯壁柱精修（marble/ashlar PBR 底座台沿、两侧凹槽细石肋与顶檐托架）
  const pilasterXs = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];
  const pCollarGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.78));
  const pFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 6.75, 8));
  const pCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.24, 0.78));
  const pGoldNeckGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.045, 0.8));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, BACK_Z + 0.3);
    const ribL = new THREE.Mesh(pFluteGeo, mats.marbleRelief);
    ribL.position.set(px - 0.22, 4.18, BACK_Z + 0.46);
    const ribR = new THREE.Mesh(pFluteGeo, mats.marbleRelief);
    ribR.position.set(px + 0.22, 4.18, BACK_Z + 0.46);
    const corb = new THREE.Mesh(pCorbelGeo, mats.ashlarTrim);
    corb.position.set(px, HALL_H - 0.78, BACK_Z + 0.34);
    const neckGold = new THREE.Mesh(pGoldNeckGeo, mats.champagneGold);
    neckGold.position.set(px, HALL_H - 0.92, BACK_Z + 0.36);
    midFacadeGroup.add(collar, ribL, ribR, corb, neckGold);
  }

  // 2e. 护墙板雪瓷大理石浮雕线框与鎏金角钉（精准落于无门无柜后墙空段，丰富中景护墙工艺层次）
  const dadoReliefZones = [
    { x: -14.6, w: 1.25 },
    { x: -8.0, w: 2.32 },
    { x: -3.7, w: 2.32 },
    { x: 3.5, w: 2.1 },
    { x: 6.9, w: 2.32 },
    { x: 14.6, w: 1.25 },
  ];
  const pinGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  for (let i = 0; i < dadoReliefZones.length; i++) {
    const dz = dadoReliefZones[i];
    const outerFrame = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w, 1.06, 0.045)),
      mats.marblePlinth
    );
    outerFrame.position.set(dz.x, 0.86, BACK_Z + 0.22);
    const innerSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w - 0.16, 0.88, 0.055)),
      mats.deepMahogany
    );
    innerSlab.position.set(dz.x, 0.86, BACK_Z + 0.228);
    const innerBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dz.w - 0.24, 0.8, 0.062)),
      mats.marbleRelief
    );
    innerBead.position.set(dz.x, 0.86, BACK_Z + 0.225);
    midFacadeGroup.add(outerFrame, innerSlab, innerBead);

    const hx = (dz.w - 0.28) * 0.5;
    for (const ox of [-hx, hx]) {
      for (const oy of [-0.34, 0.34]) {
        const pin = new THREE.Mesh(pinGeo, mats.champagneGold);
        pin.position.set(dz.x + ox, 0.86 + oy, BACK_Z + 0.265);
        midFacadeGroup.add(pin);
      }
    }
  }

  // 2f. 威斯特利亚家族皇家蓝鎏金大挂毯与礼仪吊旗（对称构图，增强宴会殿堂仪式厚度）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'dining_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 正中花园门牌匾上方（x=0, y=6.78）：主视觉轴线威斯特利亚雪晶纹章大挂毯
    {
      x: 0.0, y: 6.72, z: BACK_Z + 0.26, rotY: 0,
      style: 'tapestry', w: 1.96, h: 2.08, primary: '#1658eb', accent: '#e8c776', emblem: 'crest',
      pleats: 4, fold: 0.08, phase: 0.4,
    },
    // 后墙既有绯红挂毯(x=3.5)上方鎏金冠饰与两侧仪仗窄旗
    {
      x: 2.38, y: 4.58, z: BACK_Z + 0.28, rotY: 0,
      style: 'banner', w: 0.56, h: 2.45, primary: '#133a94', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.055, phase: 1.1,
    },
    {
      x: 4.62, y: 4.58, z: BACK_Z + 0.28, rotY: 0,
      style: 'banner', w: 0.56, h: 2.45, primary: '#133a94', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.055, phase: 1.8,
    },
    // 西端墙高区（避开起居室/长廊门扉与两幅侧墙油画）
    {
      x: -HALL_W * 0.5 + 0.26, y: 6.18, z: -0.15, rotY: Math.PI * 0.5,
      style: 'tapestry', w: 1.82, h: 2.36, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 4, fold: 0.08, phase: 2.4,
    },
    // 东端墙高区（厨房门上方）
    {
      x: HALL_W * 0.5 - 0.26, y: 6.18, z: 0.3, rotY: -Math.PI * 0.5,
      style: 'tapestry', w: 1.82, h: 2.36, primary: '#1658eb', accent: '#e8c776', emblem: 'crest',
      pleats: 4, fold: 0.08, phase: 3.1,
    },
    // 前景双联拱柱高处皇家蓝仪仗燕尾吊旗（与柱齐平，不占中央视野）
    {
      x: -6.72, y: 6.12, z: frontArchZ - 0.42, rotY: 0,
      style: 'banner', w: 0.68, h: 1.92, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.06, phase: 3.9,
    },
    {
      x: 6.72, y: 6.12, z: frontArchZ - 0.42, rotY: 0,
      style: 'banner', w: 0.68, h: 1.92, primary: '#1658eb', accent: '#e8c776', emblem: 'crystal',
      pleats: 3, fold: 0.06, phase: 4.6,
    },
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
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.42 : 0.62);
  }

  // =========================================================================
  // 3. R4 地坪礼仪修饰（大理石抛光镜泽 + 地毯鎏金压边/黄铜压毯杆）+ 全覆盖精准接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'dining_near_floor_refinement';
  group.add(floorTrimGroup);

  // 3a. 外周雪瓷大理石边带轻薄镜面光泽层（承接吊灯与窗光微弱倒影，提升宫廷石材精致度）
  const frontSheen = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(HALL_W - 1.2, 1.28)),
    mats.marbleSheen
  );
  frontSheen.rotation.x = -Math.PI * 0.5;
  frontSheen.position.set(0, 0.013, 3.65);

  const backSheen = frontSheen.clone();
  backSheen.position.z = BACK_Z + 0.75;

  const sideSheenGeo = tracker.geo(new THREE.PlaneGeometry(1.65, 7.1));
  const leftSheen = new THREE.Mesh(sideSheenGeo, mats.marbleSheen);
  leftSheen.rotation.x = -Math.PI * 0.5;
  leftSheen.position.set(-HALL_W * 0.5 + 0.95, 0.013, -0.25);
  const rightSheen = leftSheen.clone();
  rightSheen.position.x = HALL_W * 0.5 - 0.95;
  floorTrimGroup.add(frontSheen, backSheen, leftSheen, rightSheen);

  // 3b. 绯红宴会大地毯（w=20.6, d=5.9, z=-0.35 => x∈[-10.3,+10.3], z∈[-3.30,+2.60], 顶面 y=0.028）
  //     四边精雕鎏金双道镶边 + 四角菱形金徽 + 前后缘低矮黄铜压毯地锚卡扣（高 <= 0.046m，绝不绊脚）
  const CARPET_W = 20.6;
  const CARPET_D = 5.9;
  const CARPET_Z = -0.35;
  const carpetEdgeXGeo = tracker.geo(new THREE.BoxGeometry(CARPET_W + 0.06, 0.014, 0.055));
  const carpetEdgeZGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.014, CARPET_D + 0.06));
  const cornerMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeXGeo, mats.champagneGold);
    bar.position.set(0, 0.029, CARPET_Z + sz * (CARPET_D * 0.5 - 0.03));
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeZGeo, mats.champagneGold);
    bar.position.set(sx * (CARPET_W * 0.5 - 0.03), 0.029, CARPET_Z);
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const med = new THREE.Mesh(cornerMedallionGeo, mats.champagneGold);
      med.scale.set(1.2, 0.14, 1.2);
      med.position.set(sx * (CARPET_W * 0.5 - 0.24), 0.031, CARPET_Z + sz * (CARPET_D * 0.5 - 0.24));
      floorTrimGroup.add(med);
    }
  }

  // 通往花园正门的红毯引道（x∈[-1.05,+1.05], z∈[-5.2,-3.0]）增设 3 根低矮黄铜压毯杆与车制橡果尾饰
  const runnerRodGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 2.28, 10));
  runnerRodGeo.rotateZ(Math.PI * 0.5);
  const acornGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.014),
    new THREE.Vector2(0.032, 0.038),
    new THREE.Vector2(0.016, 0.072),
    new THREE.Vector2(0.002, 0.09),
  ], 10));
  const clampBaseGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.02, 0.1));

  const runnerRodZs = [-3.12, -3.96, -4.78];
  for (let i = 0; i < runnerRodZs.length; i++) {
    const rz = runnerRodZs[i];
    const rod = new THREE.Mesh(runnerRodGeo, mats.antiqueBrass);
    rod.position.set(0, 0.033, rz);
    floorTrimGroup.add(rod);

    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(clampBaseGeo, mats.antiqueBrass);
      base.position.set(side * 1.1, 0.014, rz);
      const finial = new THREE.Mesh(acornGeo, mats.champagneGold);
      finial.rotation.z = -side * Math.PI * 0.5;
      finial.position.set(side * 1.14, 0.033, rz);
      floorTrimGroup.add(base, finial);
    }
  }

  // 绯红大地毯前后缘每隔 2.5m 排布低矮鎏金压毯夹扣（InstancedMesh 高效绘制）
  {
    const clampXs = [-9.6, -7.2, -4.8, -2.4, 0.0, 2.4, 4.8, 7.2, 9.6];
    const clampGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.022, 0.1));
    const clampInst = new THREE.InstancedMesh(clampGeo, mats.antiqueBrass, clampXs.length * 2);
    const dummy = new THREE.Object3D();
    let ci = 0;
    for (let i = 0; i < clampXs.length; i++) {
      for (const sz of [-1, 1]) {
        dummy.position.set(clampXs[i], 0.026, CARPET_Z + sz * (CARPET_D * 0.5 + 0.01));
        dummy.updateMatrix();
        clampInst.setMatrixAt(ci++, dummy.matrix);
      }
    }
    clampInst.instanceMatrix.needsUpdate = true;
    floorTrimGroup.add(clampInst);
  }

  // 3c. 全场景精准接触阴影（注意：落于大地毯 y=0.028 上方的桌椅阴影置于 y=0.031..0.034，地毯外置于 y=0.011）
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.42;
  const TABLE_D = 1.24;

  // 1) 中央大长餐桌整体底部软环境光遮蔽 + 8 根红木鎏金桌腿咬地核心影
  addContactShadow(TABLE_CX, TABLE_CZ, 13.75, 2.08, 0.44, { shape: 'rect', y: 0.031 });
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  for (let ix = 0; ix < legXs.length; ix++) {
    for (let iz = 0; iz < legZs.length; iz++) {
      addContactShadow(TABLE_CX + legXs[ix], TABLE_CZ + legZs[iz], 0.46, 0.46, 0.38, {
        shape: 'oval',
        y: 0.034,
      });
    }
  }

  // 2) 全部 12 把贵族高背餐椅接触阴影（西公爵主椅 + 东贵宾椅 + 后排 10 把餐椅）
  addContactShadow(-6.95, TABLE_CZ, 0.96, 0.96, 0.46, { shape: 'rect', y: 0.033 });
  addContactShadow(7.55, TABLE_CZ, 0.96, 0.96, 0.46, { shape: 'rect', y: 0.033 });
  const backChairXs = [-5.4, -4.3, -3.2, -2.1, -1.18, 1.48, 2.58, 3.68, 4.78, 5.88];
  for (let i = 0; i < backChairXs.length; i++) {
    addContactShadow(backChairXs[i], TABLE_CZ - 0.94, 0.78, 0.78, 0.43, { shape: 'rect', y: 0.033 });
  }

  // 3) 百年红木银器酒柜（x=10.6, z=-4.38）与 2 座鲜花白瓷壁龛
  addContactShadow(10.6, BACK_Z + 0.72, 3.12, 1.16, 0.48, { shape: 'rect', y: 0.012 });
  addContactShadow(-11.6, BACK_Z + 0.52, 1.42, 1.1, 0.44, { shape: 'rect', y: 0.012 });
  addContactShadow(HALL_W * 0.5 - 0.56, -2.4, 1.1, 1.42, 0.44, { shape: 'rect', y: 0.012 });

  // 4) 8 根后墙科林斯壁柱底座接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.36, 1.18, 1.04, 0.42, { shape: 'rect', y: 0.012 });
  }

  // 5) 4 扇雕花出口门扉门槛接地软影
  addContactShadow(-HALL_W * 0.5 + 0.42, 1.1, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(-HALL_W * 0.5 + 0.42, -1.4, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(0.0, BACK_Z + 0.35, 3.05, 0.85, 0.36, { shape: 'rect', y: 0.031 });
  addContactShadow(HALL_W * 0.5 - 0.42, 0.3, 0.72, 2.55, 0.36, { shape: 'rect', y: 0.012 });

  // 6) 前景拱廊双联石柱与端柱增强接触阴影
  const fgPierShadowXs = [-15.22, -6.72, 6.72, 15.22];
  for (let i = 0; i < fgPierShadowXs.length; i++) {
    addContactShadow(fgPierShadowXs[i], frontArchZ, 1.88, 1.28, 0.46, { shape: 'rect', y: 0.012 });
  }

  // 7) 绯红大地毯四边落地软影带与后墙踢脚线阴影带（让地毯与建筑墙脚厚重咬合地面）
  for (let i = 0; i < 4; i++) {
    const sx = -7.65 + i * 5.1;
    addContactShadow(sx, CARPET_Z - CARPET_D * 0.5 - 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx, CARPET_Z + CARPET_D * 0.5 + 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx * 1.45, BACK_Z + 0.32, 7.6, 0.38, 0.28, { shape: 'rect', y: 0.01 });
  }
  addContactShadow(-CARPET_W * 0.5 - 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });
  addContactShadow(CARPET_W * 0.5 + 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });

  // =========================================================================
  // 4. 实时帧循环（零 GC 室内暖气流丝绒垂幔与挂毯微摆）
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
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
