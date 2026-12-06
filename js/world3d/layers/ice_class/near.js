/**
 * js/world3d/layers/ice_class/near.js
 * Squad S6 近景框景、中景建筑精修与接触阴影层 — 阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 中央玫瑰花窗 PBR 贴图通道可逆同步（完整保留 createRoseWindow 原生 12 辐细石肋与 3 同心石环，零重复窗棂叠压），dispose() 100% 复原。
 * 2. R2 电影级前景雪瓷哥特石拱框景（z = 4.10 > walkBounds.maxZ + 0.5）：
 *    五跨连续斜角雪瓷哥特石拱（中央主跨净宽 10.4m，完整留空 hero/near/props/far 四机位视野）。
 * 3. R3 中景静室立面精修：4 扇高窗银霜窗台嵌条、顶檐哥特石雕齿饰、魔导黑板雕花顶冠、
 *    侧廊屏风线脚与阿斯拉纹章挂旗（与 scenes/ice_class.js 护墙/壁柱/讲台/吊灯/玫瑰花窗零冲突）。
 * 4. R4 全员静谧接触阴影扎根（八座研习台与座椅、霍尔讲台、寒晶棱镜、西翼共鸣门龛、测温柱、壁柱与霜晶底座全覆盖）。
 */

const WIN_XS = [-15.5, -9.5, 9.5, 15.5];
const PILASTER_XS = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
const SEAT_COORDS = [
  { x: -7.2, z: -5.25, chairDx:  0.08, chairDz: 0.74, chairYawDeg:  11.5 },
  { x: -3.2, z: -5.25, chairDx: -0.04, chairDz: 0.64, chairYawDeg:  -6.5 },
  { x:  3.2, z: -5.25, chairDx:  0.03, chairDz: 0.70, chairYawDeg:   8.0 },
  { x:  7.2, z: -5.25, chairDx: -0.06, chairDz: 0.66, chairYawDeg: -10.5 },
  { x: -7.2, z: -8.05, chairDx:  0.05, chairDz: 0.68, chairYawDeg:   5.5 },
  { x: -3.2, z: -8.05, chairDx: -0.03, chairDz: 0.72, chairYawDeg:  -8.5 },
  { x:  3.2, z: -8.05, chairDx:  0.04, chairDz: 0.63, chairYawDeg:   4.5 },
  { x:  7.2, z: -8.05, chairDx: -0.05, chairDz: 0.71, chairYawDeg:  -9.5 },
];

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_near';

  // dispose() 时 100% 无损恢复对 built.group 所做的任何材质通道改动
  const restorers = [];

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.10），同时完美契合穹顶拱高（y = 9.37m）
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.5, 4.1);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const safeTex = (fn) => { try { return fn(); } catch (_) { return null; } };
  const plasterNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.plaster);
  const plasterBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.plaster);
  const plasterRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.plaster);
  const marbleNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.marble);
  const marbleBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.marble);
  const marbleRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble);

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.24 : 0.30, isMarble ? 0.24 : 0.30);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.62 : 0.72;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享雪瓷整石与冰银 PBR 材质库（全部由 tracker 统一释放）
  // =========================================================================
  const mats = {
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd5e3f3,
      ...makeStoneSurface('plaster', 1, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.08,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      ...makeStoneSurface('plaster', 14, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      ...makeStoneSurface('marble', 1, 1, 0.26, 0.016),
      roughness: 0.24,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f6,
      ...makeStoneSurface('marble', 1, 1, 0.28, 0.018),
      roughness: 0.3,
      metalness: 0.08,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      roughness: 0.44,
      metalness: 0.08,
    })),
    brushedSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.18,
      metalness: 0.9,
    })),
    crystalPrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcff2ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.24,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.82,
    })),
  };

  // 垂褶布料句柄（用于零 GC 轻风呼吸微摆）
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 便捷接触阴影构建器
  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.008, rotY = 0, color = 0x101c2e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 0. 定位中央玫瑰花窗玻璃盘（对接 worldTex.roseWindow 完整 PBR 通道，dispose 100% 还原）
  // =========================================================================
  let baseRoseDisc = null;
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (baseRoseDisc || !obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'CircleGeometry') return;
      obj.getWorldPosition(tmpWorld);

      // 定位中央玫瑰花窗玻璃盘（CircleGeometry at x≈0, y≈6.48, z≈-11.40）
      if (
        Math.abs(tmpWorld.x) < 0.35 &&
        Math.abs(tmpWorld.y - 6.48) < 0.45 &&
        Math.abs(tmpWorld.z - (-11.40)) < 0.35
      ) {
        baseRoseDisc = obj;
      }
    });
  }

  // =========================================================================
  // 1. R2 电影级前景冰晶棱柱与雪瓷石拱框景（z = frontArchZ = 4.10 > walkBounds.maxZ + 0.5）
  //    中央主跨净宽 10.4m（x ∈ [-5.20, +5.20]），精准留空中央通道与 hero/near/props/far 四机位视野，
  //    左右拱柱与凝霜冰棱柱群恰好落在 hero 画面外缘 8% 形成柔焦晶莹前景画框！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ice_class_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -18.8, width: 4.16, fw: 0.48 },
    { x: -10.92, width: 10.4, fw: 0.52 },
    { x: 0.0, width: 10.4, fw: 0.52 },
    { x: 10.92, width: 10.4, fw: 0.52 },
    { x: 18.8, width: 4.16, fw: 0.48 },
  ];

  frontArchSpecs.forEach((spec) => {
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 9.15,
      frameWidth: spec.fw,
      depth: 0.52,
      springRatio: 0.66,
      color: 0xe6f0fa,
      accentColor: 0xd8ecff,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'plaster');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 双联石柱接缝处雪瓷大理石线脚、银霜柱头、实心拱肩石壁、拱肩冰星饰徽与无缝穹顶檐口
  const coupledPierXs = [-16.38, -5.46, 5.46, 16.38];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 6.0, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamSilverBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.88));
  const spandrelStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));
  // 贴合外双联拱交界曲线的实心雪瓷拱肩实体（严守拱洞净宽零侵入，稳固承托拱肩冰星与前景仪仗旗托臂）
  const outerSpandrelShapeR = new THREE.Shape();
  outerSpandrelShapeR.moveTo(-0.24, 6.08);
  outerSpandrelShapeR.quadraticCurveTo(-0.46, 7.85, -2.10, 9.04);
  outerSpandrelShapeR.lineTo(1.05, 9.04);
  outerSpandrelShapeR.quadraticCurveTo(0.24, 7.85, 0.16, 6.08);
  outerSpandrelShapeR.closePath();
  const outerSpandrelGeoR = tracker.geo(new THREE.ExtrudeGeometry(outerSpandrelShapeR, {
    depth: 0.52,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  outerSpandrelGeoR.translate(0, 0, -0.26);
  const outerSpandrelShapeL = new THREE.Shape();
  outerSpandrelShapeL.moveTo(-0.16, 6.08);
  outerSpandrelShapeL.quadraticCurveTo(-0.24, 7.85, -1.05, 9.04);
  outerSpandrelShapeL.lineTo(2.10, 9.04);
  outerSpandrelShapeL.quadraticCurveTo(0.46, 7.85, 0.24, 6.08);
  outerSpandrelShapeL.closePath();
  const outerSpandrelGeoL = tracker.geo(new THREE.ExtrudeGeometry(outerSpandrelShapeL, {
    depth: 0.52,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  outerSpandrelGeoL.translate(0, 0, -0.26);

  coupledPierXs.forEach((px) => {
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.0, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.carvedStoneTrim);
    cap.position.set(px, 6.04, frontArchZ);
    const silverBand = new THREE.Mesh(seamSilverBandGeo, mats.brushedSilver);
    silverBand.position.set(px, 6.2, frontArchZ);
    const star = new THREE.Mesh(spandrelStarGeo, mats.crystalPrism);
    star.position.set(px, 8.28, frontArchZ + 0.36);
    star.scale.set(0.88, 1.42, 0.46);
    const starRim = new THREE.Mesh(spandrelStarGeo, mats.brushedSilver);
    starRim.position.set(px, 8.28, frontArchZ + 0.3);
    starRim.scale.set(1.12, 1.65, 0.25);
    fgGroup.add(shaft, base, cap, silverBand, star, starRim);
    if (Math.abs(px) > 10.0) {
      const spandrelWall = new THREE.Mesh(px > 0 ? outerSpandrelGeoR : outerSpandrelGeoL, mats.carvedStoneTrim);
      spandrelWall.position.set(px, 0, frontArchZ);
      fgGroup.add(spandrelWall);
    }
  });

  // 前景顶部连续雪瓷拱肩檐口横带（严丝合缝衔接 z = 4.10 处的 y = 9.37 穹顶弧面；彻底移除穿模石柱的粗糙前景冰晶桶）
  const fgCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.2, 0.34, 0.76)), mats.carvedStoneFrieze);
  fgCornice.position.set(0, 9.22, frontArchZ);
  const fgSilverFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(44.4, 0.065, 0.82)), mats.brushedSilver);
  fgSilverFillet.position.set(0, 9.04, frontArchZ);
  fgGroup.add(fgCornice, fgSilverFillet);

  // 前景拱肩上缘银线框角与悬垂六角冰晶吊坠（丰富中央拱门左右上角晶莹框景）
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  dropGeo.scale(0.62, 1.85, 0.62);
  [-1, 1].forEach((side) => {
    const cornerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 5.06, 5.95, frontArchZ - 0.28),
      new THREE.Vector3(side * 4.76, 6.45, frontArchZ - 0.26),
      new THREE.Vector3(side * 4.18, 7.12, frontArchZ - 0.26),
      new THREE.Vector3(side * 3.25, 7.75, frontArchZ - 0.28),
    ]);
    const silverArc = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cornerCurve, 18, 0.022, 8, false)),
      mats.brushedSilver
    );
    fgGroup.add(silverArc);

    [
      [side * 4.78, 6.18, 0.85],
      [side * 4.46, 6.62, 1.05],
      [side * 4.02, 7.04, 0.92],
    ].forEach(([dx, dy, sc]) => {
      const drop = new THREE.Mesh(dropGeo, mats.crystalPrism);
      drop.position.set(dx, dy, frontArchZ - 0.26);
      drop.scale.setScalar(sc);
      fgGroup.add(drop);
    });
  });

  // 前景侧跨冰蓝银边垂坠窄帷幕（严格位于中央拱柱外侧 |x| >= 6.08，贴靠拱背 frontArchZ - 0.32 并补霜银悬臂锚入双联石柱零浮空！）
  const fgCurtainConfigs = [
    { x: -17.05, pierX: -16.38, w: 0.88, phase: 0.5 },
    { x:  -6.12, pierX:  -5.46, w: 0.88, phase: 1.7 },
    { x:   6.12, pierX:   5.46, w: 0.88, phase: 2.9 },
    { x:  17.05, pierX:  16.38, w: 0.88, phase: 4.1 },
  ];
  const fgCurtainZ = frontArchZ - 0.32;
  const curtainRodY = 3.05 + 5.2 * 0.5 + 0.03; // 5.68
  const curtainPlateGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.38, 0.06));
  const curtainPegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.16));
  fgCurtainConfigs.forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 5.2,
      primaryColor: '#1a4594',
      accentColor: '#d8efff',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.12,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.05, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);

    // 锚入相邻实心双联石柱背面的霜银壁锚板 + 水平悬挑梁 + 斜撑（确保帘杆 100% 物理承重零浮空）
    const outDir = cc.x < cc.pierX ? -1 : 1;
    const anchorX = cc.pierX + outDir * 0.12;
    const outerX = cc.x + outDir * (cc.w * 0.44);
    const beamLen = Math.abs(outerX - anchorX) + 0.10;
    const beamMidX = (anchorX + outerX) * 0.5;
    const wallPlate = new THREE.Mesh(curtainPlateGeo, mats.brushedSilver);
    wallPlate.position.set(anchorX, curtainRodY + 0.10, frontArchZ - 0.25);
    const depthPeg = new THREE.Mesh(curtainPegGeo, mats.brushedSilver);
    depthPeg.position.set(anchorX, curtainRodY, frontArchZ - 0.27);
    const cantiBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(beamLen, 0.052, 0.068)), mats.brushedSilver);
    cantiBeam.position.set(beamMidX, curtainRodY + 0.045, fgCurtainZ);
    const braceDx = (cc.x - anchorX) * 0.72;
    const braceDy = 0.28;
    const braceLen = Math.hypot(braceDx, braceDy);
    const cantiBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, braceLen, 6)), mats.brushedSilver);
    cantiBrace.position.set(anchorX + braceDx * 0.5, curtainRodY + 0.045 + braceDy * 0.5, fgCurtainZ + 0.03);
    cantiBrace.rotation.z = Math.atan2(braceDx, braceDy);
    fgGroup.add(wallPlate, depthPeg, cantiBeam, cantiBrace);
  });

  // =========================================================================
  // 2. R3 中景静室立面解积木化：哥特尖拱霜窗肋、玫瑰花窗石辐、护墙浮雕、壁柱与讲台雕花
  // =========================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'ice_class_near_midground_facade';
  group.add(facadeGroup);

  // 2a. 4 扇哥特霜花高窗统一窗台线脚精修（严格保留 createGothicWindow 原生一体雕花石窗框与卷草托脚，
  //     仅于斜坡窗台前沿镶嵌一条纤细拉丝霜银饰条；彻底移除重复窗框、叠压托板与室内图钉冰棱）
  const sillTrimGeo = tracker.geo(new THREE.BoxGeometry(3.26, 0.026, 0.055));
  WIN_XS.forEach((wx) => {
    const sillSilver = new THREE.Mesh(sillTrimGeo, mats.brushedSilver);
    sillSilver.position.set(wx, 1.855, -11.03);
    facadeGroup.add(sillSilver);
  });

  // 2b. 中央哥特玫瑰花窗 PBR 通道对接（完全保留 createRoseWindow 原生 12 辐细石肋与 3 同心石环，杜绝双套窗棂重叠 Z-fighting）
  const roseWinTex = safeTex(() => worldTex && typeof worldTex.roseWindow === 'function' && worldTex.roseWindow('stained_rose_cathedral_violet'));
  if (roseWinTex) {
    const rUd = roseWinTex.userData || {};
    if (baseRoseDisc && baseRoseDisc.material) {
      const rm = baseRoseDisc.material;
      const prev = {
        map: rm.map,
        emissiveMap: rm.emissiveMap,
        normalMap: rm.normalMap,
        roughnessMap: rm.roughnessMap,
      };
      rm.map = roseWinTex;
      rm.emissiveMap = rUd.emissiveMap || roseWinTex;
      if (rUd.normalMap) rm.normalMap = rUd.normalMap;
      if (rUd.roughnessMap) rm.roughnessMap = rUd.roughnessMap;
      rm.needsUpdate = true;
      restorers.push(() => {
        rm.map = prev.map;
        rm.emissiveMap = prev.emissiveMap;
        rm.normalMap = prev.normalMap;
        rm.roughnessMap = prev.roughnessMap;
        rm.needsUpdate = true;
      });
    }
  }

  // 2c. 后墙顶檐下方连续哥特石雕齿饰（InstancedMesh 单批次高效渲染；护墙与壁柱已统一归口至 scenes/ice_class.js 零跨层冲突）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.2));
    const dentilXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.62) dentilXs.push(dx);
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.carvedStoneTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 10.36, -11.28);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    const upperSilverLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(50.8, 0.045, 0.44)),
      mats.brushedSilver
    );
    upperSilverLine.position.set(0, 10.46, -11.34);
    facadeGroup.add(dentilInst, upperSilverLine);
  }

  // 2d. 魔导黑板（x = 0, y = 3.16, h = 3.08, z = -11.32）雕花顶冠檐饰与四角霜银徽钉
  const boardCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.72, 0.14, 0.26)),
    mats.walnutTrim
  );
  boardCrown.position.set(0, 4.76, -11.28);
  const boardSilverTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.76, 0.036, 0.28)),
    mats.brushedSilver
  );
  boardSilverTrim.position.set(0, 4.68, -11.26);
  const boardCenterCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.12, 0)),
    mats.crystalPrism
  );
  boardCenterCrest.scale.set(1.2, 0.78, 0.42);
  boardCenterCrest.position.set(0, 4.87, -11.22);
  facadeGroup.add(boardCrown, boardSilverTrim, boardCenterCrest);

  const boardStudGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.036, 8));
  boardStudGeo.rotateX(Math.PI * 0.5);
  [[-3.58, 4.58], [3.58, 4.58], [-3.58, 1.74], [3.58, 1.74]].forEach(([bx, by]) => {
    const st = new THREE.Mesh(boardStudGeo, mats.brushedSilver);
    st.position.set(bx, by, -11.22);
    facadeGroup.add(st);
  });

  // 2f. 左右侧廊屏风石墙（x = ±15.65）雪瓷护墙线条与基座托条（同步新侧墙宽度，零穿插侧门框与顶檐！）
  const sideButtressTrims = [
    { x: -15.4, z: -3.54, d: 1.24 },
    { x: -15.4, z: 2.88, d: 0.94 },
    { x: 15.4, z: -2.02, d: 2.02 },
    { x: 15.4, z: 2.48, d: 1.38 },
  ];
  sideButtressTrims.forEach((sb) => {
    const sideDir = sb.x < 0 ? 1 : -1;
    const panel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 2.2, sb.d - 0.24)),
      mats.marbleRelief
    );
    panel.position.set(sb.x + sideDir * 0.01, 1.45, sb.z);
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.18, 0.22, sb.d)),
      mats.marblePlinth
    );
    plinth.position.set(sb.x + sideDir * 0.04, 0.11, sb.z);
    const capTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.20, 0.08, sb.d)),
      mats.brushedSilver
    );
    capTrim.position.set(sb.x + sideDir * 0.04, 4.96, sb.z);
    facadeGroup.add(panel, plinth, capTrim);
  });

  // =========================================================================
  // 3. R6 阿斯拉冰系与总院 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_ice + banner_asra_grand）
  //    后墙 4 幅已由 scenes/ice_class.js 原位生成，此处补充侧廊实墙与前景外跨高处仪仗旗（严格 1:2 / 2:3 零拉伸！）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ice_class_near_frost_banners';
  group.add(tapestryGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 左右侧廊实墙挂旗（西侧收束至 w=0.76, h=1.52 并北移至 z=-3.68，彻底脱离左回廊石拱门零穿模！）
    { x: -15.26, y: 3.42, z: -3.68, rotY: Math.PI * 0.5,  key: 'banner_asra_ice',   w: 0.76, h: 1.52, hem: 'pointed',  pleats: 4, fold: 0.056, phase: 0.9, draft: 0.36 },
    { x:  15.26, y: 3.42, z: -2.02, rotY: -Math.PI * 0.5, key: 'banner_asra_grand', w: 1.24, h: 1.86, hem: 'straight', pleats: 4, fold: 0.064, phase: 2.1, draft: 0.36 },
    // 前景外双联石柱高处仪仗冰霜与总院旗（rotY = Math.PI 翻正托臂指向 +Z 拱背，z = frontArchZ - 0.38 牢锚入拱背 frontArchZ - 0.26 深 2cm）
    { x: -16.38, y: 6.38, z: frontArchZ - 0.38, rotY: Math.PI, key: 'banner_asra_grand', w: 0.96, h: 1.44, hem: 'straight', pleats: 3, fold: 0.056, phase: 1.1, draft: 0.55 },
    { x:  16.38, y: 6.38, z: frontArchZ - 0.38, rotY: Math.PI, key: 'banner_asra_ice',   w: 0.80, h: 1.60, hem: 'pointed',  pleats: 3, fold: 0.056, phase: 3.2, draft: 0.55 },
  ];

  bannerSpecs.forEach((bs) => {
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: bs.hem,
          pleats: bs.pleats,
          foldDepth: bs.fold,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xcfe2f5,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1a4999',
          accentColor: '#d8efff',
          emblem: 'crystal',
          pleats: bs.pleats,
          foldDepth: bs.fold,
          swallowtail: bs.hem === 'swallowtail',
          tieBack: false,
          fringe: true,
          withRod: true,
          anchor: 'center',
        });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.rotY) b.rotation.y = bs.rotY;
    tapestryGroup.add(b);
    registerFabric(b, bs.phase, bs.draft);
  });

  // =========================================================================
  // 4. R4 全员接触阴影扎根（H.createContactShadowDecal；已彻底移除室内地坪水洼镜面与平地楼梯压条！）
  // =========================================================================
  // ① 八座雪瓷研习台与八张南侧配套座椅（主桌软影 + 180° 修正后南侧椅位精准咬地影）
  SEAT_COORDS.forEach((seat) => {
    addContactShadow(seat.x, seat.z, 1.92, 1.18, 0.44, { shape: 'rect', y: 0.008 });
    addContactShadow(
      seat.x + seat.chairDx,
      seat.z + seat.chairDz,
      0.86,
      0.86,
      0.40,
      { shape: 'oval', y: 0.009, rotY: THREE.MathUtils.degToRad(seat.chairYawDeg) }
    );
  });

  // ② 霍尔老师哥特胡桃木×雪瓷讲台（与 scenes 同步北移至黑板前左侧讲学区 -4.60, -9.85）
  addContactShadow(-4.60, -9.85, 2.04, 1.56, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(-4.60, -9.85, 1.44, 0.98, 0.30, { shape: 'rect', y: 0.01 });

  // ③ 寒冰棱镜仪 (1.92, -2.42，彻底脱离右前课桌椅与蓝地毯边界)、西翼共鸣门龛 (-11.2, -3.25)、右侧测温水晶柱 (10.6, -3.0)
  addContactShadow(1.92, -2.42, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(1.92, -2.42, 1.18, 1.18, 0.34, { shape: 'oval', y: 0.0095 });
  addContactShadow(-11.2, -3.25, 3.05, 1.05, 0.42, { shape: 'rect', y: 0.009, rotY: 0.26 });
  addContactShadow(10.6, -3.0, 1.72, 1.72, 0.44, { shape: 'oval', y: 0.009 });

  // ④ 6 根后墙壁柱与后墙根 / 窗下墙脚柔和连续影带
  PILASTER_XS.forEach((px) => {
    addContactShadow(px, -11.08, 1.44, 1.18, 0.44, { shape: 'rect', y: 0.008 });
  });
  for (let i = 0; i < 7; i++) {
    const segX = -19.5 + i * 6.5;
    addContactShadow(segX, -11.24, 6.8, 0.62, 0.3, { shape: 'rect', y: 0.007 });
  }

  // ⑤ 6 处墙角霜晶簇底座接触阴影（同步内收坐标，避让窗下冰霜地垫）
  [
    [-13.85, -10.05, 1.80],
    [13.85, -10.05, 1.85],
    [-14.65, 2.35, 1.24],
    [14.65, 2.25, 1.32],
    [-19.8, -9.8, 2.15],
    [19.8, -9.8, 2.15],
  ].forEach(([cx, cz, sz]) => {
    addContactShadow(cx, cz, sz, sz, 0.42, { shape: 'oval', y: 0.008 });
  });

  // ⑥ 左右两侧书架、4 处侧门与扶壁墙根、前景石柱与长毯两侧细微咬地影
  addContactShadow(-23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, 1.2, 0.92, 2.50, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, -1.52, 0.92, 2.50, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(15.25, 0.4, 0.92, 2.75, 0.36, { shape: 'rect', y: 0.008 });
  [-21.4, -16.38, -5.46, 5.46, 16.38, 21.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.24, 0.44, { shape: 'rect', y: 0.008 });
  });

  // 中轴纵蓝长毯左右两侧柔和咬地影带（横向改齐平镶蓝金石线走道饰带，绝不再横穿中轴蓝毯叠压阴影）
  addContactShadow(-1.29, -4.575, 0.22, 12.3, 0.22, { shape: 'rect', y: 0.007 });
  addContactShadow(1.29, -4.575, 0.22, 12.3, 0.22, { shape: 'rect', y: 0.007 });

  // 4b. 哥特彩窗与中央玫瑰圆窗投地蓝紫光斑（H.createStainedGlassCaustics · cathedral_violet，elevation: 0.018）
  const stainedCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const causticDefs = [
      { x: -11.8, z: -3.2, w: 9.2, l: 6.8, skewX: 0.24, opacity: 0.48, winCount: 2, hasRose: false },
      { x: 0.0,   z: -1.6, w: 8.6, l: 6.2, skewX: 0.16, opacity: 0.52, winCount: 2, hasRose: true },
      { x: 11.8,  z: -3.2, w: 9.2, l: 6.8, skewX: -0.24, opacity: 0.48, winCount: 2, hasRose: false },
    ];
    for (let i = 0; i < causticDefs.length; i++) {
      const cd = causticDefs[i];
      const pool = H.createStainedGlassCaustics(tracker, {
        palette: 'cathedral_violet',
        width: cd.w,
        length: cd.l,
        skewX: cd.skewX,
        opacity: cd.opacity,
        windowCount: cd.winCount,
        hasRoseCenter: cd.hasRose,
        elevation: 0.018,
      });
      pool.position.set(cd.x, 0, cd.z);
      group.add(pool);
      stainedCaustics.push(pool);
    }
  }

  // =========================================================================
  // 4c. 主角希尔维亚与 NPC 艾诺学姐双靴双层接地阴影系统（消除 2D 纸片飘浮感）
  //     ① 紧贴双靴底面的高浓度椭圆接触暗影（#0E1A3A, alpha 0.62–0.70, y = surfaceY + 0.004, depthWrite: false）
  //     ② 与课桌腿/棱镜基座阴影方向严格一致的柔和人物定向投射影（动态跟随 sunPos 与玩家行走位置）
  // =========================================================================
  function isOnBlueCarpet(x, z) {
    return Math.abs(x) <= 1.25 && z >= -10.7 && z <= 1.55;
  }

  function getFloorSurfaceY(x, z) {
    if (isOnBlueCarpet(x, z)) return 0.012; // 中轴深蓝长毯
    if (Math.abs(x) > 1.25 && Math.abs(x) <= 13.25 && z >= -0.575 && z <= 1.275) return 0.004; // 横向镶蓝金石线走道饰带
    return 0.0; // 雪瓷石砖地面
  }

  function makeBootContactAlphaTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 64);

    // 柔和椭圆核心接触暗影（中心高浓度 1.0，在双靴着地宽度内紧实包裹，外缘平滑羽化）
    g.save();
    g.translate(64, 32);
    g.scale(1.0, 0.52);
    const rg = g.createRadialGradient(0, 0, 4, 0, 0, 58);
    rg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    rg.addColorStop(0.38, 'rgba(255,255,255,0.88)');
    rg.addColorStop(0.66, 'rgba(255,255,255,0.38)');
    rg.addColorStop(0.88, 'rgba(255,255,255,0.08)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, 58, 0, Math.PI * 2);
    g.fill();

    // 左右双靴底印微微加深锚定感
    [-16, 16].forEach((bx) => {
      const bg = g.createRadialGradient(bx, 0, 1, bx, 0, 18);
      bg.addColorStop(0.0, 'rgba(255,255,255,0.45)');
      bg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = bg;
      g.beginPath();
      g.arc(bx, 0, 18, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeDirectionalFigureShadowTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 128);

    // 沿 +X 轴方向投射的柔和站立剪影投射影（x=36 为脚底锚点，x=232 为柔和拉长肩顶羽化尾端）
    const bodyGrad = g.createRadialGradient(108, 64, 12, 124, 64, 114);
    bodyGrad.addColorStop(0.0, 'rgba(255,255,255,0.86)');
    bodyGrad.addColorStop(0.42, 'rgba(255,255,255,0.56)');
    bodyGrad.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    bodyGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.save();
    g.translate(128, 64);
    g.scale(1.0, 0.44);
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.arc(0, 0, 114, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // 脚踝根部加浓衔接点（让定向影自然从靴底长出，绝不断裂）
    const ankleGrad = g.createRadialGradient(54, 64, 4, 54, 64, 42);
    ankleGrad.addColorStop(0.0, 'rgba(255,255,255,0.55)');
    ankleGrad.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    ankleGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = ankleGrad;
    g.beginPath();
    g.ellipse(54, 64, 42, 26, 0, 0, Math.PI * 2);
    g.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const bootContactTex = makeBootContactAlphaTex();
  const dirCastTex = makeDirectionalFigureShadowTex();
  const charContactGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 0.48));
  charContactGeo.rotateX(-Math.PI * 0.5);
  const charHaloGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.72));
  charHaloGeo.rotateX(-Math.PI * 0.5);
  const charCastGeo = tracker.geo(new THREE.PlaneGeometry(2.15, 0.86));
  charCastGeo.rotateX(-Math.PI * 0.5);

  const charShadowRigs = [];
  const charAoDawnCol = new THREE.Color(0x0e1a3a);
  const charAoDuskCol = new THREE.Color(0x1b1538);
  const charAoNightCol = new THREE.Color(0x081028);
  const charCastDawnCol = new THREE.Color(0x13254f);
  const charCastDuskCol = new THREE.Color(0x281c46);
  const charCastNightCol = new THREE.Color(0x0a1533);
  const tmpCharAoCol = new THREE.Color();
  const tmpCharCastCol = new THREE.Color();

  function createCharacterGroundShadowRig(name, { initX = 0, initZ = 0, height = 2.45, followPlayer = false } = {}) {
    const hScale = Math.max(0.75, Math.min(1.25, (height || 2.45) / 2.45));
    const rig = new THREE.Group();
    rig.name = name;

    // Layer 1a: 紧贴双靴底面的高浓度椭圆接触暗影（雪瓷地砖 alpha 0.68；希尔维亚深蓝地毯中心微增 +12% 至 ~0.80 稳钉地毯）
    const initOnCarpet = followPlayer && isOnBlueCarpet(initX, initZ);
    const contactMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0e1a3a,
      map: bootContactTex,
      transparent: true,
      opacity: initOnCarpet ? 0.80 : 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const contactMesh = new THREE.Mesh(charContactGeo, contactMat);
    contactMesh.scale.set(hScale, 1, hScale);
    contactMesh.renderOrder = 5;

    // Layer 1b: 柔和脚周环境光遮蔽过渡圈（自然衔接接触影与地面）
    const haloMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0e1a3a,
      map: bootContactTex,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const haloMesh = new THREE.Mesh(charHaloGeo, haloMat);
    haloMesh.scale.set(hScale, 1, hScale);
    haloMesh.renderOrder = 4;

    // Layer 2: 方向与课桌腿/棱镜基座投影完全一致的柔和人物定向投射影
    const castMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x13254f,
      map: dirCastTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const castMesh = new THREE.Mesh(charCastGeo, castMat);
    castMesh.renderOrder = 4;

    rig.add(castMesh, haloMesh, contactMesh);
    group.add(rig);

    const entry = {
      rig,
      contactMesh,
      haloMesh,
      castMesh,
      contactMat,
      haloMat,
      castMat,
      hScale,
      followPlayer,
      fixedX: initX,
      fixedZ: initZ,
    };

    // 初始化首帧位置与默认晨光投射方向（sunPos = [-18, 20, 14] -> 投射至 +X, -Z）
    const surfY = getFloorSurfaceY(initX, initZ);
    rig.position.set(initX, 0, initZ);
    contactMesh.position.set(0, surfY + 0.004, 0);
    haloMesh.position.set(0, surfY + 0.0034, 0);
    const dLen = Math.hypot(18, 14);
    const dx = 18 / dLen;
    const dz = -14 / dLen;
    castMesh.position.set(dx * 0.72 * hScale, surfY + 0.003, dz * 0.72 * hScale);
    castMesh.rotation.y = Math.atan2(-dz, dx);
    castMesh.scale.set(hScale, 1, hScale);

    charShadowRigs.push(entry);
    return entry;
  }

  // 主角希尔维亚（随玩家移动实时紧跟双靴，出生点 [0, 0.9] 稳贴蓝地毯）
  createCharacterGroundShadowRig('ice_class_sylvia_ground_shadow', {
    initX: 0,
    initZ: 0.9,
    height: 2.45,
    followPlayer: true,
  });

  // NPC 艾诺学姐（自动同步 built.npcs 坐标 [-6.00, -9.70]，稳钉黑板前左侧讲学区雪瓷地砖）
  const sceneNpcs = (built && Array.isArray(built.npcs) && built.npcs.length > 0)
    ? built.npcs
    : [{ name: '艾诺', x: -6.00, z: -9.70, height: 2.42 }];
  for (let i = 0; i < sceneNpcs.length; i++) {
    const nd = sceneNpcs[i];
    createCharacterGroundShadowRig(`ice_class_npc_ground_shadow_${i}`, {
      initX: typeof nd.x === 'number' ? nd.x : -6.00,
      initZ: typeof nd.z === 'number' ? nd.z : -9.70,
      height: nd.height || 2.42,
      followPlayer: false,
    });
  }

  // =========================================================================
  // 5. 零 GC 帧更新：挂毯极轻呼吸、彩窗光斑、双角色接地影同步与前景冰棱柔光
  // =========================================================================
  const draftEnv = { windStrength: 0.18 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;

    // 5a. 垂褶布料轻柔呼吸（软渲染下隔帧交替更新顶点）
    const fn = swayingFabrics.length;
    if (fn > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < fn; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 5b. 晶饰材质微辉呼吸 & 哥特彩窗蓝紫光斑呼吸
    const crysBase = 0.20 + night * 0.20 + dusk * 0.06;
    mats.crystalPrism.emissiveIntensity = crysBase + 0.04 * Math.sin(elapsed * 1.65);

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, e);
    }

    // 5c. 同步主角希尔维亚与 NPC 艾诺学姐双靴接触影 + 定向投射影（与主光阴影方向严格一致，零 GC）
    if (charShadowRigs.length > 0) {
      let sx = -18;
      let sy = 20;
      let sz = 14;
      const sp = e.sunPos;
      if (Array.isArray(sp) && sp.length >= 3) {
        sx = sp[0]; sy = sp[1]; sz = sp[2];
      } else if (sp && typeof sp.x === 'number') {
        sx = sp.x; sy = sp.y; sz = sp.z;
      } else if (night > 0.6) {
        sx = 11; sy = 21; sz = -15;
      } else if (dusk > 0.45) {
        sx = 22; sy = 8.5; sz = 11;
      }
      const horiz = Math.hypot(sx, sz);
      const dirX = horiz > 1e-3 ? -sx / horiz : 0.789;
      const dirZ = horiz > 1e-3 ? -sz / horiz : -0.614;
      const castYaw = Math.atan2(-dirZ, dirX);
      const elevStretch = THREE.MathUtils.clamp(horiz / Math.max(sy, 7.5), 0.72, 1.48);
      const lenFactor = (0.86 + (elevStretch - 0.72) * 0.42) * (1.0 - night * 0.16);

      tmpCharAoCol.copy(charAoDawnCol).lerp(charAoDuskCol, dusk * 0.75).lerp(charAoNightCol, night * 0.80);
      tmpCharCastCol.copy(charCastDawnCol).lerp(charCastDuskCol, dusk * 0.75).lerp(charCastNightCol, night * 0.80);
      const contactAlpha = THREE.MathUtils.clamp(0.68 - night * 0.05 - fog * 0.04, 0.62, 0.70);
      const castAlpha = THREE.MathUtils.clamp((0.42 - night * 0.12 - fog * 0.08), 0.22, 0.48);

      const pX = typeof e.playerX === 'number' ? e.playerX : 0;
      const pZ = typeof e.playerZ === 'number' ? e.playerZ : 0.9;

      for (let i = 0; i < charShadowRigs.length; i++) {
        const cr = charShadowRigs[i];
        const cx = cr.followPlayer ? pX : cr.fixedX;
        const cz = cr.followPlayer ? pZ : cr.fixedZ;
        const surfY = getFloorSurfaceY(cx, cz);
        const onBlueCarpet = cr.followPlayer && isOnBlueCarpet(cx, cz);
        const rigContactAlpha = onBlueCarpet
          ? THREE.MathUtils.clamp(contactAlpha + 0.12, 0.72, 0.82)
          : contactAlpha;

        cr.rig.position.set(cx, 0, cz);
        cr.contactMesh.position.set(dirX * 0.03, surfY + 0.004, dirZ * 0.03);
        cr.haloMesh.position.set(dirX * 0.05, surfY + 0.0034, dirZ * 0.05);
        cr.castMesh.position.set(
          dirX * 0.68 * lenFactor * cr.hScale,
          surfY + 0.003,
          dirZ * 0.68 * lenFactor * cr.hScale
        );
        cr.castMesh.rotation.y = castYaw;
        cr.castMesh.scale.set(lenFactor * cr.hScale, 1, cr.hScale);

        cr.contactMat.color.copy(tmpCharAoCol);
        cr.contactMat.opacity = rigContactAlpha;
        cr.haloMat.color.copy(tmpCharAoCol);
        cr.haloMat.opacity = rigContactAlpha * 0.44;
        cr.castMat.color.copy(tmpCharCastCol);
        cr.castMat.opacity = castAlpha;
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    stainedCaustics.length = 0;
    charShadowRigs.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
