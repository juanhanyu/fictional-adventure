/**
 * js/world3d/layers/ice_class/near.js
 * Squad S6 近景框景、中景建筑精修与接触阴影层 — 圣阿斯拉 · 冰系八座静室（ice_class）
 *
 * 零 import 规范：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 可逆精修替换：将 scenes/ice_class.js 中 16 枚硬圆锥吊灯烛焰替换为车制泪滴冰金晶焰+柔光晕，
 *    将 4 幅单面硬纸片挂旗替换为 3D 垂褶圣阿斯拉纹章旗（H.createDrapedFabricBanner），dispose() 100% 复原。
 * 2. R2 电影级前景雪瓷哥特石拱框景（z = 4.10 > walkBounds.maxZ + 0.5）：
 *    五跨连续斜角雪瓷哥特石拱（中央主跨净宽 10.4m，完整留空 hero/near/props/far 四机位视野）。
 * 3. R3 中景静室立面精修：4 扇高窗银霜窗台嵌条、中央玫瑰花窗一体哥特三叶尖拱石窗花、
 *    顶檐哥特石雕齿饰、魔导黑板雕花顶冠与侧廊屏风线脚（与 scenes/ice_class.js 护墙/壁柱/讲台零冲突）。
 * 4. R4 全员静谧接触阴影扎根（八座研习台与座椅、艾诺讲台、寒晶棱镜、西翼共鸣门龛、测温柱、壁柱与霜晶底座全覆盖）。
 */

const BACK_WALL_Z = -11.6;
const WIN_XS = [-15.5, -9.5, 9.5, 15.5];
const PILASTER_XS = [-18.5, -12.6, -6.4, 6.4, 12.6, 18.5];
const SEAT_COORDS = [
  { x: -7.2, z: -4.6 },
  { x: -3.2, z: -4.6 },
  { x: 3.2, z: -4.6 },
  { x: 7.2, z: -4.6 },
  { x: -7.2, z: -7.4 },
  { x: -3.2, z: -7.4 },
  { x: 3.2, z: -7.4 },
  { x: 7.2, z: -7.4 },
];

export function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_class_layer_near';

  // dispose() 时 100% 无损恢复对 built.group 所做的任何可见性或挂载改动
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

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
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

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
    carvedPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      ...makeStoneSurface('plaster', 1, 1, 0.30, 0.018),
      roughness: 0.70,
      metalness: 0.06,
    })),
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
    frostSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3f57,
      ...makeStoneSurface('plaster', 1, 1, 0.24, 0.014),
      roughness: 0.56,
      metalness: 0.16,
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
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ca82,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b6a52,
      roughness: 0.36,
      metalness: 0.82,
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
  // 0. 可逆精修替换：消除既有吊灯硬圆锥烛焰、单面纸片挂旗与粗直窗棂（dispose 100% 还原）
  // =========================================================================
  const chandelierFlames = [];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.025),
    new THREE.Vector2(0.036, 0.065),
    new THREE.Vector2(0.02, 0.115),
    new THREE.Vector2(0.006, 0.155),
    new THREE.Vector2(0.002, 0.172),
  ], 10));
  const teardropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff4cf,
    transparent: true,
    opacity: 0.94,
  }));
  const teardropCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f6ff,
    transparent: true,
    opacity: 0.85,
  }));

  let baseRoseDisc = null;
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const coneFlamesToUpgrade = [];
    const flatBannerParents = new Set();
    const crudeWindowPieces = [];

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位中央玫瑰花窗玻璃盘（CircleGeometry at x≈0, y≈6.48, z≈-11.40），清晰对接 worldTex.roseWindow PBR 通道
      if (
        !baseRoseDisc &&
        gType === 'CircleGeometry' &&
        Math.abs(tmpWorld.x) < 0.35 &&
        Math.abs(tmpWorld.y - 6.48) < 0.45 &&
        Math.abs(tmpWorld.z - (-11.40)) < 0.35
      ) {
        baseRoseDisc = obj;
      }

      // a) 吊灯硬圆锥火焰：ConeGeometry(0.045, 0.14, 6) 位于 y ≈ 7.48, z ≈ -4.4
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.radius || 0) - 0.045) < 0.01 &&
        Math.abs((params.height || 0) - 0.14) < 0.02 &&
        tmpWorld.y > 6.5 &&
        tmpWorld.y < 8.5
      ) {
        coneFlamesToUpgrade.push(obj);
        return;
      }

      // c) 高窗内部原粗直立中棂 BoxGeometry(0.08, 6.1, 0.14) 与粗圆环 TorusGeometry(1.326, 0.16)
      if (
        Math.abs(tmpWorld.z - (-11.35)) < 0.3 &&
        tmpWorld.y > 3.5 &&
        tmpWorld.y < 9.0
      ) {
        if (
          gType === 'BoxGeometry' &&
          Math.abs((params.width || 0) - 0.08) < 0.02 &&
          Math.abs((params.height || 0) - 6.1) < 0.1
        ) {
          crudeWindowPieces.push(obj);
        } else if (
          gType === 'TorusGeometry' &&
          Math.abs((params.radius || 0) - 1.326) < 0.08 &&
          Math.abs((params.tube || 0) - 0.16) < 0.04
        ) {
          crudeWindowPieces.push(obj);
        }
      }
    });

    // 替换 16 枚硬圆锥烛焰为车制柔光冰金泪滴焰 + 光晕精灵（挂载于原吊灯父节点以跟随优雅微晃，dispose 完整卸载）
    for (let i = 0; i < coneFlamesToUpgrade.length; i++) {
      const cone = coneFlamesToUpgrade[i];
      hideTemporarily(cone);
      const parent = cone.parent;
      if (!parent) continue;

      const wrap = new THREE.Group();
      wrap.position.set(cone.position.x, cone.position.y - 0.06, cone.position.z);

      const outerFlame = new THREE.Mesh(teardropGeo, teardropMat);
      const innerCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
      innerCore.scale.set(0.55, 0.52, 0.55);
      innerCore.position.y = 0.015;

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe9b6,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.08;
      halo.scale.set(0.52, 0.52, 1);

      const frostAuraMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const frostAura = new THREE.Sprite(frostAuraMat);
      frostAura.position.y = 0.08;
      frostAura.scale.set(0.86, 0.86, 1);

      wrap.add(outerFlame, innerCore, halo, frostAura);
      parent.add(wrap);
      restorers.push(() => { parent.remove(wrap); });
      chandelierFlames.push({ outerFlame, halo, haloMat, frostAuraMat, phase: i * 0.92 });
    }

    // 隐藏将被斜角哥特窗框优雅替代的粗中棂与粗圆环
    for (let i = 0; i < crudeWindowPieces.length; i++) {
      hideTemporarily(crudeWindowPieces[i]);
    }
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

  // 双联石柱接缝处雪瓷大理石线脚、银霜柱头、拱肩冰星饰徽与无缝穹顶檐口
  const coupledPierXs = [-16.38, -5.46, 5.46, 16.38];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 6.0, 0.72));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 0.84));
  const seamSilverBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.065, 0.88));
  const spandrelStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.22, 0));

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

  // 前景侧跨冰蓝银边垂坠窄帷幕（严格位于中央拱柱外侧 |x| >= 6.08，绝不侵占中央视野）
  const fgCurtainConfigs = [
    { x: -17.05, w: 0.88, phase: 0.5 },
    { x: -6.12, w: 0.88, phase: 1.7 },
    { x: 6.12, w: 0.88, phase: 2.9 },
    { x: 17.05, w: 0.88, phase: 4.1 },
  ];
  const fgCurtainZ = frontArchZ - 0.48;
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

  // 2b. 中央哥特冰蓝玫瑰花窗（x = 0, y = 6.48, z = -11.35, R = 1.26）一体雕花哥特三叶尖拱石窗花（零单车辐条与悬浮垫圈）
  const ROSE_R = 1.26;
  const roseStoneGroup = new THREE.Group();
  roseStoneGroup.position.set(0, 6.48, -11.35);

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

  // 与 createRoseWindow 原生 12 道石肋（15° + i*30°）及中/内同心石环严丝合缝衔接的哥特三叶尖拱窗花
  const rInner = ROSE_R * 0.215;
  const rMid = ROSE_R * 0.71;
  const rOuter = ROSE_R * 0.955;
  const traceryZ = 0.044;
  for (let i = 0; i < 12; i++) {
    const a0 = ((i + 0.5) / 12) * Math.PI * 2;
    const a1 = ((i + 1.5) / 12) * Math.PI * 2;
    const aMid = (a0 + a1) * 0.5;

    // 外圈 12 瓣相连哥特尖拱三叶窗肋（两端真实落于相邻两条石肋与中环交点，顶点轻抵外石环）
    const outerLeft = new THREE.Vector3(Math.cos(a0) * rMid, Math.sin(a0) * rMid, traceryZ);
    const outerShoulderL = new THREE.Vector3(Math.cos(a0 + 0.09) * (rMid + 0.17), Math.sin(a0 + 0.09) * (rMid + 0.17), traceryZ);
    const outerApex = new THREE.Vector3(Math.cos(aMid) * (rOuter - 0.02), Math.sin(aMid) * (rOuter - 0.02), traceryZ + 0.008);
    const outerShoulderR = new THREE.Vector3(Math.cos(a1 - 0.09) * (rMid + 0.17), Math.sin(a1 - 0.09) * (rMid + 0.17), traceryZ);
    const outerRight = new THREE.Vector3(Math.cos(a1) * rMid, Math.sin(a1) * rMid, traceryZ);

    const trefoilCurve = new THREE.CatmullRomCurve3([outerLeft, outerShoulderL, outerApex, outerShoulderR, outerRight]);
    const trefoilArch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(trefoilCurve, 14, 0.017, 6, false)),
      mats.carvedPorcelain
    );
    roseStoneGroup.add(trefoilArch);

    // 内圈 12 瓣连心尖瓣窗肋（将内圆石环平滑连向中环）
    const inL = new THREE.Vector3(Math.cos(a0) * rInner, Math.sin(a0) * rInner, traceryZ);
    const inMid = new THREE.Vector3(Math.cos(aMid) * (rMid * 0.96), Math.sin(aMid) * (rMid * 0.96), traceryZ + 0.004);
    const inR = new THREE.Vector3(Math.cos(a1) * rInner, Math.sin(a1) * rInner, traceryZ);
    const innerPetalCurve = new THREE.CatmullRomCurve3([inL, inMid, inR]);
    const innerPetal = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(innerPetalCurve, 10, 0.013, 6, false)),
      mats.carvedStoneTrim
    );
    roseStoneGroup.add(innerPetal);
  }

  // 中央一体精雕雪瓷花结盘与嵌入式切面蓝宝花心
  const roseCenterPlate = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rInner * 0.88, rInner * 0.96, 0.05, 16)),
    mats.carvedPorcelain
  );
  roseCenterPlate.rotation.x = Math.PI * 0.5;
  roseCenterPlate.position.z = 0.04;
  const roseCenterRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(rInner * 0.86, 0.016, 8, 24)),
    mats.brushedSilver
  );
  roseCenterRim.position.z = 0.068;
  const roseCenterGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.11, 0)),
    mats.crystalPrism
  );
  roseCenterGem.scale.set(1.0, 1.0, 0.48);
  roseCenterGem.position.z = 0.072;
  roseStoneGroup.add(roseCenterPlate, roseCenterRim, roseCenterGem);
  facadeGroup.add(roseStoneGroup);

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

  // 2f. 左右侧廊屏风石墙（x = ±15.65）雪瓷护墙线条与基座托条（消除硬方块侧墙感）
  const sideButtressTrims = [
    { x: -15.4, z: -3.35, d: 1.34 },
    { x: -15.4, z: 2.95, d: 1.08 },
    { x: 15.4, z: -1.95, d: 2.08 },
    { x: 15.4, z: 2.45, d: 1.46 },
  ];
  sideButtressTrims.forEach((sb) => {
    const sideDir = sb.x < 0 ? 1 : -1;
    const panel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 2.2, sb.d - 0.24)),
      mats.marbleRelief
    );
    panel.position.set(sb.x + sideDir * 0.01, 1.45, sb.z);
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.18, 0.22, sb.d + 0.06)),
      mats.marblePlinth
    );
    plinth.position.set(sb.x + sideDir * 0.04, 0.11, sb.z);
    const capTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.22, 0.08, sb.d + 0.12)),
      mats.brushedSilver
    );
    capTrim.position.set(sb.x + sideDir * 0.04, 5.06, sb.z);
    facadeGroup.add(panel, plinth, capTrim);
  });

  // =========================================================================
  // 3. R6 圣阿斯拉冰系与总院 GPT 纹章挂旗（H.createHeraldicBannerMesh · banner_asra_ice + banner_asra_grand）
  //    后墙 4 幅已由 scenes/ice_class.js 原位生成，此处补充侧廊实墙与前景外跨高处仪仗旗（严格 1:2 / 2:3 零拉伸！）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ice_class_near_frost_banners';
  group.add(tapestryGroup);

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  const bannerSpecs = [
    // 左右侧廊实墙挂旗（面向教室中央，完美避让左右 3 处侧门）
    { x: -15.26, y: 3.42, z: -3.35, rotY: Math.PI * 0.5,  key: 'banner_asra_ice',   w: 1.06, h: 2.12, hem: 'pointed',  pleats: 4, fold: 0.064, phase: 0.9, draft: 0.36 },
    { x:  15.26, y: 3.42, z: -1.95, rotY: -Math.PI * 0.5, key: 'banner_asra_grand', w: 1.34, h: 2.02, hem: 'straight', pleats: 4, fold: 0.068, phase: 2.1, draft: 0.36 },
    // 前景外双联石柱高处仪仗冰霜与总院旗
    { x: -16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, key: 'banner_asra_grand', w: 0.96, h: 1.44, hem: 'straight', pleats: 3, fold: 0.056, phase: 1.1, draft: 0.55 },
    { x:  16.38, y: 6.38, z: frontArchZ - 0.48, rotY: 0, key: 'banner_asra_ice',   w: 0.80, h: 1.60, hem: 'pointed',  pleats: 3, fold: 0.056, phase: 3.2, draft: 0.55 },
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
  // ① 八座雪瓷研习台与八张配套座椅（主桌软影 + 座椅咬地影）
  SEAT_COORDS.forEach((seat) => {
    addContactShadow(seat.x, seat.z, 1.92, 1.18, 0.44, { shape: 'rect', y: 0.008 });
    addContactShadow(seat.x, seat.z - 0.58, 0.88, 0.88, 0.38, { shape: 'oval', y: 0.009 });
  });

  // ② 艾诺导师哥特胡桃木×雪瓷讲台（外层台阶软影 + 核心咬地影）
  addContactShadow(-3.8, -3.2, 2.04, 1.56, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(-3.8, -3.2, 1.44, 0.98, 0.30, { shape: 'rect', y: 0.01 });

  // ③ 寒冰棱镜仪 (1.55, -3.25)、西翼共鸣门龛 (-11.2, -3.25)、右侧测温水晶柱 (10.6, -3.0)
  //    （生根之冰罗盘地徽已改为 h=0.012m 齐平地砖嵌花，无需巨大灰块阴影）
  addContactShadow(1.55, -3.25, 1.66, 1.66, 0.44, { shape: 'oval', y: 0.009 });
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

  // ⑤ 6 处墙角霜晶簇底座接触阴影
  [
    [-14.6, -10.2, 1.85],
    [14.6, -10.2, 1.9],
    [-14.8, 2.35, 1.28],
    [14.8, 2.25, 1.36],
    [-19.8, -9.8, 2.15],
    [19.8, -9.8, 2.15],
  ].forEach(([cx, cz, sz]) => {
    addContactShadow(cx, cz, sz, sz, 0.42, { shape: 'oval', y: 0.008 });
  });

  // ⑥ 左右两侧书架、4 处侧门与扶壁墙根、前景石柱与长毯两侧细微咬地影
  addContactShadow(-23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(23.0, -6.2, 1.35, 3.25, 0.44, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, 1.2, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(-15.25, -1.4, 0.92, 2.65, 0.36, { shape: 'rect', y: 0.008 });
  addContactShadow(15.25, 0.4, 0.92, 2.75, 0.36, { shape: 'rect', y: 0.008 });
  [-21.4, -16.38, -5.46, 5.46, 16.38, 21.4].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.76, 1.24, 0.44, { shape: 'rect', y: 0.008 });
  });

  // 步行带长毯两侧柔和咬地影带
  for (let i = 0; i < 4; i++) {
    const sx = -9.9 + i * 6.6;
    addContactShadow(sx, -0.62, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.32, 6.8, 0.32, 0.24, { shape: 'rect', y: 0.007 });
  }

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
  // 5. 零 GC 帧更新：挂毯极轻呼吸、吊灯晶焰微颤、彩窗光斑与前景冰棱柔光
  // =========================================================================
  const draftEnv = { windStrength: 0.18 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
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

    // 5b. 吊灯车制泪滴冰金晶焰呼吸微颤
    const lampLevel = 0.72 + dusk * 0.36 + night * 0.52;
    for (let i = 0; i < chandelierFlames.length; i++) {
      const fl = chandelierFlames[i];
      const pulse = 0.9 + 0.12 * Math.sin(elapsed * 7.6 + fl.phase) + 0.04 * Math.cos(elapsed * 13.2 + fl.phase);
      fl.outerFlame.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.4 + fl.phase), pulse * lampLevel, 0.95 + 0.06 * Math.sin(elapsed * 5.8 + fl.phase));
      fl.haloMat.opacity = Math.min(0.88, 0.44 * lampLevel * pulse);
      const hs = 0.48 + 0.08 * pulse;
      fl.halo.scale.set(hs, hs, 1);
      fl.frostAuraMat.opacity = Math.min(0.45, (0.18 + night * 0.16) * pulse);
    }

    // 5c. 晶饰材质微辉呼吸 & 哥特彩窗蓝紫光斑呼吸
    const crysBase = 0.20 + night * 0.20 + dusk * 0.06;
    mats.crystalPrism.emissiveIntensity = crysBase + 0.04 * Math.sin(elapsed * 1.65);

    for (let i = 0; i < stainedCaustics.length; i++) {
      stainedCaustics[i].update(elapsed, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
    chandelierFlames.length = 0;
    stainedCaustics.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
