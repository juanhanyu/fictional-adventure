/**
 * js/world3d/layers/library/far.js
 * 阿斯拉 · 星穹藏书图书馆（library）远景层精修
 *
 * 严格零外部模块引入：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7 远景 + 实机纠偏）：
 * 1. 无损透窗开孔与复原（restorers）：
 *    - 后墙精准开孔：三层中央大玫瑰窗 + 玫瑰窗双侧尖拱星穹透窗 + 4 扇高层哥特星辰彩窗 +
 *      二层中央双联星穹中庭大拱窗（可逆隐藏穿模遮挡的二层中央 3 座书架）+ 一层两处无书架拱廊景深窗；
 *    - 既有玫瑰窗、高窗与天顶星穹圆盘无损调整为通透彩绘琉璃，令窗外螺旋书塔星穹全景在 hero/far 机位皆清晰可赏；
 *    - 天花板在星穹天窗正上方无损开圆孔，上方建构 3D 深空星云穹窿与三重反向旋转镀金星轨浑天仪环。
 * 2. 微弧全景画幅 assets/world3d/backdrops/library_far.webp（fallbackType: 'academy'）：
 *    - 全弧严格置于后墙外侧（z_front <= -16.37 < -14.2 - 2.0），中心抬高至 y = 12.8 精准对齐高窗与二层大拱窗视线，绝不沉底；
 *    - 窗外中远景哥特书廊拱影与暖琥珀悬灯晕光，提供左右漫游多层 HD-2D 立体视差。
 * 3. 从星穹天窗与高窗倾泻而下的 6 组暖金×星蓝体积光尘（H.createSunbeamDustMotes）+ 穹顶旋升星辉微尘，零每帧 GC。
 */

const BACK_WALL_Z = -14.2;

// 4 扇三层既有哥特星辰高窗（与 library.js 精确对齐）
const HIGH_GOTHIC_WINDOWS = [
  { x: -17.6, y: 12.1, w: 2.4, h: 4.5, az: 0.22, theme: 'cobalt' },
  { x: -10.3, y: 12.1, w: 2.4, h: 4.5, az: 0.16, theme: 'starry' },
  { x: 10.3, y: 12.1, w: 2.4, h: 4.5, az: -0.16, theme: 'cobalt' },
  { x: 17.6, y: 12.1, w: 2.4, h: 4.5, az: -0.22, theme: 'starry' },
];

// 三层玫瑰窗左右空白墙段增设的一对纤细星穹侧尖拱窗（避开 ±6.1 书架与 ±3.27 玫瑰窗石环）
const FLANK_LANCET_WINDOWS = [
  { x: -4.0, y0: 10.1, springY: 13.55, apexY: 14.35, halfW: 0.54 },
  { x: 4.0, y0: 10.1, springY: 13.55, apexY: 14.35, halfW: 0.54 },
];

// 二层中央双联星穹中庭大拱窗（位于 x=0 主柱与 ±6.1 书架之间，令 hero 镜头直望螺旋书塔与星穹大殿）
const TIER2_GALLERY_ARCHES = [
  { x: -2.4, y0: 5.32, springY: 8.12, apexY: 9.48, halfW: 1.72 },
  { x: 2.4, y0: 5.32, springY: 8.12, apexY: 9.48, halfW: 1.72 },
];

// 一层两处天然无书架区（护墙板 y=2.2 之上、二层楼板 y=4.95 之下）的拱廊远景透窗
const TIER1_VISTA_ARCHES = [
  { x: -6.05, y0: 2.38, springY: 3.92, halfW: 1.04 },
  { x: 17.6, y0: 2.38, springY: 3.92, halfW: 1.04 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -16.5, maxX: 16.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'library_layer_far';

  // 所有对 built.group 既有网格/材质的改动全部登记于此，dispose() 时 100% 逆序还原
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prev;
    });
  }

  function makeTranslucentTemporarily(mat, targetOpacity) {
    if (!mat) return;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = targetOpacity;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  function remapPlanarUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 探测 library.js 既有后墙、天花、星穹圆盘、高窗玻璃与二层中央遮挡书架
  // =========================================================================
  const found = {
    backWall: null,
    ceiling: null,
    celestialDisc: null,
    roseDisc: null,
    highWinPanes: [],
    tier2CenterShelves: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const seenShelves = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 后墙 PlaneGeometry(74, 17.5) at (0, 8.75, -14.2)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 74) < 0.2 &&
        Math.abs((p.height || 0) - 17.5) < 0.2 &&
        Math.abs(tmpW.z - BACK_WALL_Z) < 0.2
      ) {
        found.backWall = obj;
        return;
      }

      // 天花板 PlaneGeometry(74, 34) at (0, 16.4, 0)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 74) < 0.2 &&
        Math.abs((p.height || 0) - 34) < 0.2 &&
        Math.abs(tmpW.y - 16.4) < 0.2
      ) {
        found.ceiling = obj;
        return;
      }

      // 星穹天窗圆盘 CircleGeometry(9.4, 48) at (0, 16.18, -5.6)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 9.4) < 0.15 &&
        Math.abs(tmpW.y - 16.18) < 0.2
      ) {
        found.celestialDisc = obj;
        return;
      }

      // 中央玫瑰花窗玻璃圆盘 CircleGeometry(2.95, 36) at (0, 12.1, -13.95)
      if (
        gType === 'CircleGeometry' &&
        Math.abs((p.radius || 0) - 2.95) < 0.12 &&
        Math.abs(tmpW.y - 12.1) < 0.25 &&
        Math.abs(tmpW.z - (-13.95)) < 0.3
      ) {
        found.roseDisc = obj;
        return;
      }

      // 4 扇三层哥特彩窗玻璃面 ShapeGeometry（H.createGothicWindow）at (x=±10.3/±17.6, y≈12.1, z≈-13.92)
      if (
        gType === 'ShapeGeometry' &&
        Math.abs(tmpW.y - 12.1) < 0.3 &&
        Math.abs(tmpW.z - (-13.92)) < 0.3 &&
        HIGH_GOTHIC_WINDOWS.some((w) => Math.abs(tmpW.x - w.x) < 0.35)
      ) {
        found.highWinPanes.push(obj);
        return;
      }

      // 二层中央遮挡星穹拱窗透景的书架主体（backPanel 实际位于 z ≈ -13.885，同时校验父级书架组 z ≈ -13.55）
      if (
        gType === 'BoxGeometry' &&
        (p.depth || 1) < 0.12 &&
        Math.abs((p.width || 0) - 2.54) < 0.24 &&
        Math.abs((p.height || 0) - 4.59) < 0.16 &&
        Math.abs(tmpW.z - (-13.885)) < 0.55 &&
        Math.abs(tmpW.y - 7.415) < 0.35 &&
        Math.abs(tmpW.x) < 3.8 &&
        obj.parent &&
        !seenShelves.has(obj.parent)
      ) {
        const parentW = new THREE.Vector3();
        obj.parent.getWorldPosition(parentW);
        if (Math.abs(parentW.z - (-13.55)) < 0.45 && Math.abs(parentW.y - 5.09) < 0.45) {
          seenShelves.add(obj.parent);
          found.tier2CenterShelves.push(obj.parent);
        }
      }
    });
  }

  function safeTex(fn) {
    try { return fn() || null; } catch (_) { return null; }
  }

  // 共享深石窗框内衬、窗外纹理石灰石 PBR、镀金线脚与星穹琉璃材质
  const ashlarNormal = safeTex(() => worldTex && worldTex.normals && worldTex.normals.ashlar);
  const ashlarBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const ashlarRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const warmStoneMap = safeTex(() => worldTex && typeof worldTex.stoneWall === 'function' && worldTex.stoneWall('warm'));
  const glowTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  function cloneTiled(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return tex || null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2b6a4,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.74,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  const extLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xada291,
    map: cloneTiled(warmStoneMap, 2, 6),
    ...(ashlarNormal
      ? { normalMap: cloneTiled(ashlarNormal, 2, 6), normalScale: new THREE.Vector2(0.55, 0.55) }
      : { bumpMap: cloneTiled(ashlarBump, 2, 6), bumpScale: 0.026 }),
    roughnessMap: cloneTiled(ashlarRough, 2, 6),
    roughness: 0.80,
    metalness: 0.05,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b25c,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.16,
    roughness: 0.27,
    metalness: 0.86,
    envMapIntensity: 1.36,
  }));

  const oculusBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x28426b,
    emissive: new THREE.Color(0x132644),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 1.48,
  }));

  const starGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.16,
    roughness: 0.09,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

  // =========================================================================
  // 2. 后墙无损透窗开孔 + 二层双联星穹中庭大拱窗 + 窗洞深石内衬
  // =========================================================================
  const canOpenTier2 = found.tier2CenterShelves.length > 0;
  if (canOpenTier2) {
    for (let i = 0; i < found.tier2CenterShelves.length; i++) {
      hideTemporarily(found.tier2CenterShelves[i]);
    }
  }

  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(-37, 0);
    wallShape.lineTo(37, 0);
    wallShape.lineTo(37, 17.5);
    wallShape.lineTo(-37, 17.5);
    wallShape.closePath();

    // 2a. 中央大玫瑰窗圆孔（内缩 0.04m 藏于玫瑰窗外环后，零侧视漏缝）
    const roseHole = new THREE.Path();
    roseHole.absarc(0, 12.1, 2.91, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    // 玫瑰窗深石筒壁内衬
    const roseRevealGeo = tracker.geo(new THREE.CylinderGeometry(2.94, 2.94, 0.62, 36, 1, true));
    roseRevealGeo.rotateX(Math.PI * 0.5);
    const roseReveal = new THREE.Mesh(roseRevealGeo, revealStoneMat);
    roseReveal.position.set(0, 12.1, BACK_WALL_Z - 0.16);
    group.add(roseReveal);

    // 2b. 4 扇三层哥特星辰高窗拱形开孔 + 深石内壁 + 双层细棂
    const revDepth = 0.58;
    const revZ = BACK_WALL_Z - 0.15;
    for (let i = 0; i < HIGH_GOTHIC_WINDOWS.length; i++) {
      const ws = HIGH_GOTHIC_WINDOWS[i];
      const hw = ws.w * 0.5 - 0.04;
      const y0 = ws.y - ws.h * 0.5 + 0.04;
      const springY = ws.y + ws.h * 0.5 - 0.06;

      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, y0);
      hole.lineTo(ws.x - hw, springY);
      hole.absarc(ws.x, springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const jambH = springY - y0;
      const jGeo = tracker.geo(new THREE.BoxGeometry(0.1, jambH + 0.08, revDepth));
      const jL = new THREE.Mesh(jGeo, revealStoneMat);
      jL.position.set(ws.x - hw - 0.04, (y0 + springY) * 0.5, revZ);
      const jR = new THREE.Mesh(jGeo, revealStoneMat);
      jR.position.set(ws.x + hw + 0.04, (y0 + springY) * 0.5, revZ);
      const sill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.24, 0.1, revDepth)),
        revealStoneMat
      );
      sill.position.set(ws.x, y0 - 0.04, revZ);

      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.02, hw + 0.02, revDepth, 18, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(ws.x, springY, revZ);

      // 窗洞深处黄金横楣，增强前后视差层次
      const transom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2, 0.045, 0.08)),
        brassMat
      );
      transom.position.set(ws.x, y0 + jambH * 0.62, BACK_WALL_Z - 0.22);

      group.add(jL, jR, sill, soffit, transom);
    }

    // 2c. 玫瑰窗双侧纤细尖拱星穹透窗（升级为三联星穹大花窗构图）
    for (let i = 0; i < FLANK_LANCET_WINDOWS.length; i++) {
      const fw = FLANK_LANCET_WINDOWS[i];
      const fRise = fw.apexY - fw.springY;
      const hole = new THREE.Path();
      hole.moveTo(fw.x - fw.halfW, fw.y0);
      hole.lineTo(fw.x - fw.halfW, fw.springY);
      hole.quadraticCurveTo(fw.x - fw.halfW * 0.96, fw.springY + fRise * 0.6, fw.x, fw.apexY);
      hole.quadraticCurveTo(fw.x + fw.halfW * 0.96, fw.springY + fRise * 0.6, fw.x + fw.halfW, fw.springY);
      hole.lineTo(fw.x + fw.halfW, fw.y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 斜角尖拱石框（居中包夹 BACK_WALL_Z 零漏缝）
      const arch = H.createExtrudedGothicArch(tracker, {
        width: fw.halfW * 2.02,
        height: fw.apexY - fw.y0 + 0.24,
        frameWidth: 0.16,
        depth: 0.36,
        springRatio: (fw.springY - fw.y0) / (fw.apexY - fw.y0 + 0.24),
        color: 0xd9cfc0,
        accentColor: 0xe3bd64,
        tracery: true,
        pillarBases: false,
        withShadow: false,
      });
      arch.position.set(fw.x, fw.y0 - 0.04, BACK_WALL_Z + 0.05);
      group.add(arch);

      const paneShape = new THREE.Shape();
      paneShape.moveTo(-fw.halfW, 0);
      paneShape.lineTo(fw.halfW, 0);
      paneShape.lineTo(fw.halfW, fw.springY - fw.y0);
      paneShape.quadraticCurveTo(fw.halfW * 0.96, fw.springY - fw.y0 + fRise * 0.6, 0, fw.apexY - fw.y0);
      paneShape.quadraticCurveTo(-fw.halfW * 0.96, fw.springY - fw.y0 + fRise * 0.6, -fw.halfW, fw.springY - fw.y0);
      paneShape.closePath();
      const paneGeo = tracker.geo(new THREE.ShapeGeometry(paneShape, 18));
      remapPlanarUv(paneGeo, -fw.halfW, fw.halfW * 2, 0, fw.apexY - fw.y0);
      const pane = new THREE.Mesh(paneGeo, starGlassSheenMat);
      pane.position.set(fw.x, fw.y0, BACK_WALL_Z - 0.04);
      group.add(pane);
    }

    // 2d. 二层中央双联星穹中庭大拱窗（让 hero 机位黄金视野直接透望 library_far.webp 螺旋书塔！）
    if (canOpenTier2) {
      for (let i = 0; i < TIER2_GALLERY_ARCHES.length; i++) {
        const ga = TIER2_GALLERY_ARCHES[i];
        const gRise = ga.apexY - ga.springY;
        const hole = new THREE.Path();
        hole.moveTo(ga.x - ga.halfW, ga.y0);
        hole.lineTo(ga.x - ga.halfW, ga.springY);
        hole.quadraticCurveTo(ga.x - ga.halfW * 0.96, ga.springY + gRise * 0.6, ga.x, ga.apexY);
        hole.quadraticCurveTo(ga.x + ga.halfW * 0.96, ga.springY + gRise * 0.6, ga.x + ga.halfW, ga.springY);
        hole.lineTo(ga.x + ga.halfW, ga.y0);
        hole.closePath();
        wallShape.holes.push(hole);

        // 精雕哥特斜角尖拱大窗框与上缘四叶草窗肋（居中包夹 BACK_WALL_Z 零漏缝）
        const archFrame = H.createExtrudedGothicArch(tracker, {
          width: ga.halfW * 2.0,
          height: ga.apexY - ga.y0 + 0.28,
          frameWidth: 0.22,
          depth: 0.46,
          springRatio: (ga.springY - ga.y0) / (ga.apexY - ga.y0 + 0.28),
          color: 0xd9cfc0,
          accentColor: 0xe3bd64,
          tracery: true,
          pillarBases: true,
          withShadow: false,
        });
        archFrame.position.set(ga.x, ga.y0 - 0.06, BACK_WALL_Z + 0.06);
        group.add(archFrame);

        // 窗台厚石压板与黄铜扶栏细杆
        const ledge = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(ga.halfW * 2.24, 0.16, 0.56)),
          revealStoneMat
        );
        ledge.position.set(ga.x, ga.y0 - 0.08, BACK_WALL_Z + 0.06);
        const giltRail = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(ga.halfW * 2.0, 0.045, 0.06)),
          brassMat
        );
        giltRail.position.set(ga.x, ga.y0 + 0.86, BACK_WALL_Z + 0.08);
        const glassShape = new THREE.Shape();
        glassShape.moveTo(-ga.halfW, 0);
        glassShape.lineTo(ga.halfW, 0);
        glassShape.lineTo(ga.halfW, ga.springY - ga.y0);
        glassShape.quadraticCurveTo(ga.halfW * 0.96, ga.springY - ga.y0 + gRise * 0.6, 0, ga.apexY - ga.y0);
        glassShape.quadraticCurveTo(-ga.halfW * 0.96, ga.springY - ga.y0 + gRise * 0.6, -ga.halfW, ga.springY - ga.y0);
        glassShape.closePath();
        const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 20));
        remapPlanarUv(glassGeo, -ga.halfW, ga.halfW * 2, 0, ga.apexY - ga.y0);
        const glass = new THREE.Mesh(glassGeo, starGlassSheenMat);
        glass.position.set(ga.x, ga.y0, BACK_WALL_Z - 0.06);

        // 纤细垂肋不遮视景，只强调阿斯拉星穹落地花窗建筑感
        for (const ox of [-ga.halfW * 0.36, ga.halfW * 0.36]) {
          const mullion = new THREE.Mesh(
            tracker.geo(new THREE.BoxGeometry(0.055, ga.springY - ga.y0 + 0.35, 0.12)),
            revealStoneMat
          );
          mullion.position.set(ga.x + ox, (ga.y0 + ga.springY) * 0.5 + 0.14, BACK_WALL_Z - 0.02);
          group.add(mullion);
        }
        group.add(ledge, giltRail, glass);
      }
    }

    // 2e. 一层两处天然无书架区的低拱景深透窗（y = 2.38..4.95）
    for (let i = 0; i < TIER1_VISTA_ARCHES.length; i++) {
      const va = TIER1_VISTA_ARCHES[i];
      const hole = new THREE.Path();
      hole.moveTo(va.x - va.halfW, va.y0);
      hole.lineTo(va.x - va.halfW, va.springY);
      hole.absarc(va.x, va.springY, va.halfW, Math.PI, 0, true);
      hole.lineTo(va.x + va.halfW, va.y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const archLow = H.createExtrudedGothicArch(tracker, {
        width: va.halfW * 2.02,
        height: va.springY + va.halfW - va.y0 + 0.2,
        frameWidth: 0.16,
        depth: 0.36,
        springRatio: 0.58,
        color: 0xcfc4b2,
        accentColor: 0xdcb45c,
        tracery: false,
        pillarBases: false,
        withShadow: false,
      });
      archLow.position.set(va.x, va.y0 - 0.04, BACK_WALL_Z + 0.05);
      const paneLowShape = new THREE.Shape();
      paneLowShape.moveTo(-va.halfW, 0);
      paneLowShape.lineTo(va.halfW, 0);
      paneLowShape.lineTo(va.halfW, va.springY - va.y0);
      paneLowShape.absarc(0, va.springY - va.y0, va.halfW, 0, Math.PI, false);
      paneLowShape.closePath();
      const paneLowGeo = tracker.geo(new THREE.ShapeGeometry(paneLowShape, 20));
      remapPlanarUv(paneLowGeo, -va.halfW, va.halfW * 2, 0, va.springY + va.halfW - va.y0);
      const paneLow = new THREE.Mesh(paneLowGeo, starGlassSheenMat);
      paneLow.position.set(va.x, va.y0, BACK_WALL_Z - 0.06);
      group.add(archLow, paneLow);
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 18));
    remapPlanarUv(wallGeo, -37, 74, 0, 17.5);
    // 复用 library.js 原后墙材质（不交 tracker.mat 托管，防止提前销毁基底材质）
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 2f. 将原玫瑰花窗与 4 扇高窗玻璃无损设为清透琉璃，清晰透出窗外 library_far.webp 星穹书塔
  const translucentGlassMats = [];
  if (found.roseDisc && found.roseDisc.material) {
    makeTranslucentTemporarily(found.roseDisc.material, 0.36);
    translucentGlassMats.push({ mat: found.roseDisc.material, baseOp: 0.36 });
  }
  for (let i = 0; i < found.highWinPanes.length; i++) {
    const mat = found.highWinPanes[i].material;
    if (mat) {
      makeTranslucentTemporarily(mat, 0.62);
      translucentGlassMats.push({ mat, baseOp: 0.62 });
    }
  }

  // =========================================================================
  // 3. 星穹天窗天花无损开圆孔 + 3D 深空星雾穹窿 + 三重旋转黄金星轨浑天仪环
  // =========================================================================
  if (found.ceiling) {
    hideTemporarily(found.ceiling);

    const ceilShape = new THREE.Shape();
    ceilShape.moveTo(-37, -17);
    ceilShape.lineTo(37, -17);
    ceilShape.lineTo(37, 17);
    ceilShape.lineTo(-37, 17);
    ceilShape.closePath();

    // rotateX(+PI/2) 后局部 y=-5.6 精确映射到世界 z=-5.6，与星穹天窗严丝合缝对齐
    const oculusHole = new THREE.Path();
    oculusHole.absarc(0, -5.6, 9.32, 0, Math.PI * 2, true);
    ceilShape.holes.push(oculusHole);

    const ceilGeo = tracker.geo(new THREE.ShapeGeometry(ceilShape, 28));
    const ceilMesh = new THREE.Mesh(ceilGeo, found.ceiling.material);
    ceilMesh.rotation.x = Math.PI * 0.5;
    ceilMesh.position.set(0, 16.4, 0);
    group.add(ceilMesh);
  }

  if (found.celestialDisc && found.celestialDisc.material) {
    makeTranslucentTemporarily(found.celestialDisc.material, 0.44);
  }

  // 穹顶星穹深空球冠（置于 y = 16.25 之上，透过半透星图天窗仰望见浩瀚深空星雾）
  const oculusGroup = new THREE.Group();
  oculusGroup.name = 'library_far_celestial_oculus';
  oculusGroup.position.set(0, 16.3, -5.6);

  const nebulaDomeMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.45 },
      uDusk: { value: 0.7 },
      uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        vLocal = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform float uDusk;
      uniform float uFlash;
      varying vec3 vLocal;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vLocal.xz * 2.4;
        float n1 = noise(uv + vec2(uTime * 0.03, -uTime * 0.02));
        float n2 = noise(uv * 2.3 - vec2(uTime * 0.04, uTime * 0.025));
        float neb = smoothstep(0.28, 0.86, n1 * 0.62 + n2 * 0.38);

        vec3 baseCol = mix(vec3(0.05, 0.12, 0.32), vec3(0.02, 0.05, 0.16), uNight);
        vec3 cyanBand = vec3(0.22, 0.52, 0.96) * neb * (0.58 + uNight * 0.35);
        vec3 goldMist = vec3(0.95, 0.76, 0.36) * smoothstep(0.55, 0.95, n2) * (0.28 + uDusk * 0.32);

        // 细密繁星闪烁
        vec2 cell = floor(uv * 22.0);
        vec2 fcell = fract(uv * 22.0) - 0.5;
        float starSeed = hash(cell);
        float star = step(0.955, starSeed) * exp(-dot(fcell, fcell) * 52.0);
        float tw = 0.65 + 0.35 * sin(uTime * 2.6 + starSeed * 62.8);
        vec3 col = baseCol + cyanBand + goldMist + vec3(0.96, 0.98, 1.0) * star * tw * 1.45;
        col += vec3(0.65, 0.82, 1.0) * uFlash * 0.45;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const nebulaDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(9.6, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    nebulaDomeMat
  );
  nebulaDome.position.y = -0.15;
  oculusGroup.add(nebulaDome);

  // 三重立体旋转黄金星轨浑天仪环（低悬于天窗之下 y = 14.35，与远景画幅中浑天仪形成立体呼应）
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(0, -1.75, 0);

  const ringOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(6.8, 0.11, 10, 56)), brassMat);
  ringOuter.rotation.x = Math.PI * 0.5 + 0.16;

  const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.95, 0.085, 10, 48)), oculusBluedSteelMat);
  ringMid.rotation.set(Math.PI * 0.5 - 0.24, 0.3, 0.18);

  const ringInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.15, 0.072, 10, 42)), brassMat);
  ringInner.rotation.set(Math.PI * 0.5 + 0.34, -0.25, -0.22);

  // 星轨环上镶嵌 12 颗微光冰蓝星晶宝石
  const starGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.68,
    roughness: 0.14,
    metalness: 0.20,
  }));
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, starGemMat);
    gem.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0);
    ringOuter.add(gem);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, starGemMat);
    gem.scale.setScalar(0.75);
    gem.position.set(Math.cos(a) * 4.95, Math.sin(a) * 4.95, 0);
    ringMid.add(gem);
  }

  // 中央悬吊冰蓝星晶核与柔和星芒晕光（通透克制不过曝）
  const coreStarMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.68,
    roughness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const coreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.68, 1)), coreStarMat);
  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(2.35, 2.35, 1);

  armillaryPivot.add(ringOuter, ringMid, ringInner, coreStar, coreHalo);
  oculusGroup.add(armillaryPivot);
  group.add(oculusGroup);

  // =========================================================================
  // 4. 全景弧幕 assets/world3d/backdrops/library_far.webp（严格置于后墙外侧）
  //    几何校核：width=86, height=25.5, curveRadius=108 =>
  //    thetaMax = 43/108 = 0.3981 rad => deltaZ = (1 - cos(0.3981))*108 = 8.43m
  //    中心 z = -24.8 => 弧端最前处 z = -16.37 < BACK_WALL_Z - 2.1 (-16.3)，零穿墙！
  //    中心抬高至 y = 12.8（覆盖 y ∈ [0.05, 25.55]），螺旋书塔与星穹大殿精准对齐二/三层大窗！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/library_far.webp',
    fallbackType: 'academy',
    width: 86,
    height: 25.5,
    curveRadius: 108,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.58,
    parallax: 0.085,
    segsX: 44,
    segsY: 6,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 12.8, -24.8);
  group.add(backdrop.group);

  // 4b. 窗外中远景景深构件（z = -15.6 ~ -18.8，严格位于后墙与弧幕之间，增加左右漫游立体视差）
  const extVistaGroup = new THREE.Group();
  extVistaGroup.name = 'library_far_exterior_atrium_depth';

  // 窗外左右对称哥特远景书塔石灰石拱柱（外移至 ±8.6，完全让出 TIER1_VISTA_ARCHES[0] x=-6.05 与高层彩窗视景）
  const extPillarXs = [-21.5, -13.8, -8.6, 8.6, 13.8, 21.5];
  const extColGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 16.5, 16));
  const extBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 1.15, 12));
  const extCapGeo = tracker.geo(new THREE.CylinderGeometry(0.62, 0.44, 0.72, 12));
  const extRingGeo = tracker.geo(new THREE.TorusGeometry(0.51, 0.06, 8, 20));
  extRingGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < extPillarXs.length; i++) {
    const ex = extPillarXs[i];
    const ez = i === 2 || i === 3 ? -17.8 : -16.8;
    const col = new THREE.Mesh(extColGeo, extLimestoneMat);
    col.position.set(ex, 8.25, ez);
    const colBase = new THREE.Mesh(extBaseGeo, extLimestoneMat);
    colBase.position.set(ex, 0.575, ez);
    const colCap = new THREE.Mesh(extCapGeo, extLimestoneMat);
    colCap.position.set(ex, 15.85, ez);
    const r1 = new THREE.Mesh(extRingGeo, brassMat);
    r1.position.set(ex, 6.4, ez);
    const r2 = new THREE.Mesh(extRingGeo, brassMat);
    r2.position.set(ex, 11.4, ez);
    extVistaGroup.add(col, colBase, colCap, r1, r2);
  }

  // 窗外远景暖琥珀悬灯微光（6 盏，与 library_far.webp 中的螺旋书塔暖灯遥相呼应）
  const extLanternHalos = [];
  const extLanternSpecs = [
    { x: -17.6, y: 12.2, z: -16.5, s: 2.35, col: 0xffd584 },
    { x: -10.3, y: 12.6, z: -17.0, s: 2.45, col: 0xffd584 },
    { x: -3.2, y: 8.6, z: -17.6, s: 2.2, col: 0xffe09a },
    { x: 3.2, y: 8.6, z: -17.6, s: 2.2, col: 0xffe09a },
    { x: 10.3, y: 12.6, z: -17.0, s: 2.45, col: 0xffd584 },
    { x: 17.6, y: 12.2, z: -16.5, s: 2.35, col: 0xffd584 },
  ];
  const extOrbGeo = tracker.geo(new THREE.SphereGeometry(0.14, 8, 8));
  const extOrbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3cc }));

  for (let i = 0; i < extLanternSpecs.length; i++) {
    const ls = extLanternSpecs[i];
    const orb = new THREE.Mesh(extOrbGeo, extOrbMat);
    orb.position.set(ls.x, ls.y, ls.z);
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ls.col,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(ls.x, ls.y, ls.z + 0.15);
    halo.scale.set(ls.s, ls.s, 1);
    extVistaGroup.add(orb, halo);
    extLanternHalos.push({ mat: hMat, phase: i * 1.15 });
  }

  // 窗外柔和星雾空气透视薄层（z = -15.45，衔接室内与 library_far.webp 的大气纵深）
  const starMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x8bb8f8) },
      uOpacity: { value: 0.13 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.x * 14.0 + uTime * 0.25) * cos(vUv.y * 8.0 - uTime * 0.18);
        float vertical = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = vertical * (0.62 + 0.38 * wave) * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const starMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(52, 16.5)),
    starMistMat
  );
  starMistPlane.position.set(0, 8.8, -15.45);
  extVistaGroup.add(starMistPlane);
  group.add(extVistaGroup);

  // =========================================================================
  // 5. R7 暖金 × 星蓝体积光柱微尘群（H.createSunbeamDustMotes）+ 穹顶旋升星尘
  // =========================================================================
  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  // 5a. 从星穹天窗与后壁高彩窗 35° 斜泻入殿的细腻香槟金微尘束（与 35° 体积光柱同向对齐 rx=-0.54）
  const beamConfigs = [
    { x: -4.6, y: 9.2, z: -4.4, w: 3.6, h: 11.2, d: 4.8, rx: -0.54, rz: 0.14, count: 44, size: 5.0, op: 0.30, seed: 401, colors: [0xffe6b0, 0xf6d898, 0xffecbf, 0xe8c882] },
    { x: 4.8, y: 9.2, z: -4.4, w: 3.6, h: 11.2, d: 4.8, rx: -0.54, rz: 0.14, count: 44, size: 5.0, op: 0.30, seed: 419, colors: [0xffe6b0, 0xf6d898, 0xffecbf, 0xe8c882] },
    { x: -9.2, y: 7.4, z: -9.8, w: 3.4, h: 10.0, d: 4.2, rx: -0.56, rz: 0.16, count: 42, size: 4.5, op: 0.28, seed: 433, colors: [0xffe6b0, 0xf2d292, 0xffedb8, 0xe6c680] },
    { x: 11.4, y: 7.4, z: -9.8, w: 3.4, h: 10.0, d: 4.2, rx: -0.56, rz: 0.16, count: 42, size: 4.5, op: 0.28, seed: 467, colors: [0xffe6b0, 0xf2d292, 0xffedb8, 0xe6c680] },
    { x: -16.5, y: 7.4, z: -9.8, w: 3.0, h: 9.2, d: 3.8, rx: -0.56, rz: 0.16, count: 34, size: 4.5, op: 0.26, seed: 503, colors: [0xffe6b0, 0xf4d698, 0xe8c882] },
    { x: 18.7, y: 7.4, z: -9.8, w: 3.0, h: 9.2, d: 3.8, rx: -0.56, rz: 0.16, count: 34, size: 4.5, op: 0.26, seed: 541, colors: [0xffe6b0, 0xf4d698, 0xe8c882] },
    // 窗外星穹远景漂浮星芒微尘（严格置于 z = -17.2，丰富透窗纵深）
    { x: 0.0, y: 10.4, z: -17.2, w: 38.0, h: 10.5, d: 3.6, rx: 0, rz: 0, count: 78, size: 5.5, op: 0.32, seed: 601, colors: [0xffe6b0, 0xf5d799, 0xdbeafe, 0xffecbf], exterior: true },
  ];

  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const mh = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: bc.colors,
      size: bc.size,
      opacity: bc.op,
      speed: bc.exterior ? 0.2 : 0.28,
      seed: bc.seed,
    });
    mh.group.position.set(bc.x, bc.y, bc.z);
    mh.group.rotation.set(bc.rx, 0, bc.rz);
    group.add(mh.group);
    moteHandles.push({ handle: mh, baseOp: bc.op, exterior: !!bc.exterior });
  }

  // 5b. 穹顶浑天仪周围缓慢螺旋上升的星辉微粒（预分配 TypedArray，零每帧 GC）
  const starCount = Math.round(140 * moteDensity);
  const starPos = new Float32Array(starCount * 3);
  const starAngles = new Float32Array(starCount);
  const starRadii = new Float32Array(starCount);
  const starHeights = new Float32Array(starCount);
  const starSpeeds = new Float32Array(starCount);
  let rngState = 20260603;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const a = nextRand() * Math.PI * 2;
    const r = 1.4 + nextRand() * 7.6;
    const h = -4.2 + nextRand() * 5.2;
    starAngles[i] = a;
    starRadii[i] = r;
    starHeights[i] = h;
    starSpeeds[i] = (0.06 + nextRand() * 0.14) * (i % 2 === 0 ? 1 : -1);
    starPos[i * 3] = Math.cos(a) * r;
    starPos[i * 3 + 1] = h;
    starPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffe6b0,
    size: 0.11,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starRingPoints = new THREE.Points(starGeo, starMat);
  oculusGroup.add(starRingPoints);

  // =========================================================================
  // 6. 实时帧更新（零每帧 GC，全面响应昼夜/天气/雷电/相机视差）
  // =========================================================================
  const colMistDay = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0xd8b48a);
  const colMistNight = new THREE.Color(0x4c78c8);
  const colStarDay = new THREE.Color(0xffe6b0);
  const colStarNight = new THREE.Color(0xf0d6a0);
  const colBackdropEm = new THREE.Color(0xeef5ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.65;
    const night = e.nightFactor || 0;
    const flash = e.lightningFlash || 0;
    const fogD = e.fogDensity || 0;

    // 6a. 全景弧幕相机视差与昼夜色调联动
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -16.5, camMeta.maxX ?? 16.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      backdrop.material.emissive.copy(colBackdropEm);
      backdrop.material.emissiveIntensity =
        0.52 + sun * 0.22 + dusk * 0.2 + night * 0.16 + flash * 0.55;
    }

    // 6b. 穹顶深空星云与三重黄金星轨浑天仪旋转
    nebulaDomeMat.uniforms.uTime.value = elapsed;
    nebulaDomeMat.uniforms.uNight.value = night;
    nebulaDomeMat.uniforms.uDusk.value = dusk;
    nebulaDomeMat.uniforms.uFlash.value = flash;

    ringOuter.rotation.z = elapsed * 0.065;
    ringMid.rotation.z = -elapsed * 0.105;
    ringMid.rotation.y = 0.3 + Math.sin(elapsed * 0.22) * 0.12;
    ringInner.rotation.z = elapsed * 0.155;
    coreStar.rotation.y = elapsed * 0.55;
    coreStar.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
    coreStarMat.emissiveIntensity = Math.min(1.22, 0.78 + night * 0.28 + dusk * 0.10 + 0.06 * Math.sin(elapsed * 2.2));
    starGemMat.emissiveIntensity = Math.min(1.20, 0.72 + night * 0.34 + 0.10 * Math.sin(elapsed * 2.8));
    coreHaloMat.opacity = Math.min(0.46, 0.26 + night * 0.14 + 0.05 * Math.sin(elapsed * 2.0));

    // 6c. 穹顶旋升星尘更新（原地写回 Float32Array，零 GC）
    const pArr = starGeo.attributes.position.array;
    for (let i = 0; i < starCount; i++) {
      starAngles[i] += starSpeeds[i] * safeDt;
      starHeights[i] += 0.22 * safeDt;
      if (starHeights[i] > 1.2) starHeights[i] = -4.2;
      const a = starAngles[i];
      const r = starRadii[i];
      pArr[i * 3] = Math.cos(a) * r;
      pArr[i * 3 + 1] = starHeights[i];
      pArr[i * 3 + 2] = Math.sin(a) * r;
    }
    starGeo.attributes.position.needsUpdate = true;
    tmpCol.copy(colStarDay).lerp(colStarNight, Math.min(1, night * 0.9 + 0.25));
    starMat.color.copy(tmpCol);
    starMat.opacity = Math.min(0.86, 0.44 + night * 0.32 + dusk * 0.12);

    // 6d. 窗外空气透视星雾与暖琥珀悬灯微颤
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.52);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    starMistMat.uniforms.uTime.value = elapsed;
    starMistMat.uniforms.uColor.value.copy(tmpCol);
    starMistMat.uniforms.uOpacity.value = 0.1 + fogD * 0.22 + dusk * 0.05 + night * 0.07;

    const extLampLevel = 0.36 + dusk * 0.34 + night * 0.44;
    for (let i = 0; i < extLanternHalos.length; i++) {
      const h = extLanternHalos[i];
      const fl = 0.92 + 0.08 * Math.sin(elapsed * 4.4 + h.phase);
      h.mat.opacity = Math.min(0.82, extLampLevel * fl);
    }

    // 6e. 同步半透彩窗琉璃微调（夜晚更通透清冷，白昼略增彩纹饱和）
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const g = translucentGlassMats[i];
      g.mat.opacity = g.baseOp + sun * 0.06 - night * 0.05;
    }

    // 6f. 6 组体积光柱微尘群更新
    for (let i = 0; i < moteHandles.length; i++) {
      const m = moteHandles[i];
      m.handle.update(safeDt, elapsed, e);
      if (m.handle.material && m.handle.material.uniforms && m.handle.material.uniforms.uOpacity) {
        const mult = m.exterior
          ? (0.76 + night * 0.4 + dusk * 0.22)
          : (0.72 + sun * 0.28 + dusk * 0.32 + night * 0.18);
        m.handle.material.uniforms.uOpacity.value = Math.min(0.92, m.baseOp * mult);
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
