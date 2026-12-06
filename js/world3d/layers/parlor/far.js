/**
 * js/world3d/layers/parlor/far.js
 * 远景与窗外庭院纵深精修层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceFar(THREE, ctx, built)。
 * 核心职责：
 *  1. R1 无损探测 parlor.js 后墙（backL / backR）、窗外平面天空（gardenSky）与中央法式花窗玻璃，
 *     在后墙东西两翼空墙段（X=-13.05 与 X=+13.10）精准开凿对称高大阳光拱窗，并为全部三座窗洞
 *     补建厚重雪瓷深石窗框内壁、拱券筒壁与鎏金法式铁艺窗格（dispose() 100% 无损复原）；
 *  2. R1 在窗外严格 z < BACK_Z - 1.2 (-6.40) 处挂载微弧全景画幅 assets/world3d/backdrops/parlor_far.webp
 *     （经弧度前凸校核：中心 z=-15.6，弧端 z=-10.76，绝不穿墙漏边），补建连续雪瓷露台石栏杆、
 *     修剪玫瑰花篱、雕花石盆景与庭院远灯柱，提供饱满的左右漫游多层 HD-2D 视差；
 *  3. R7 沿中央三扇落地花窗及两翼拱窗斜射入室的暖金+淡冰蓝体积阳光尘柱（H.createSunbeamDustMotes）、
 *     窗外微风花絮光尘粒子与窗格折射柔光晕，全量零每帧 GC，实时响应 dawn/noon/dusk/night/wind/fog/lightning。
 */

const BACK_Z = -5.2;

// 后墙东西翼精准开凿的对称高大阳光拱窗（严格避开壁柱 -14.8/-11.3/11.4/14.8、护墙板 y<=1.58 与顶檐 y>=7.18）
const SIDE_ARCH_WINDOWS = [
  { id: 'west_sun_arch', cx: -13.05, width: 2.30, sillY: 1.66, springY: 4.95, az: 0.16, seed: 411 },
  { id: 'east_sun_arch', cx: 13.10, width: 2.30, sillY: 1.66, springY: 4.95, az: -0.16, seed: 457 },
];

// 中央巨幅三扇法式落地花窗开口几何规格（与 parlor.js 现有 6.5m 开口严格吻合）
const CENTER_WINDOW = {
  cx: 0.0,
  halfW: 3.25,
  sillY: 0.0,
  transomY: 5.18,
  archTopY: 6.42,
};

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.0, maxX: 9.0 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_far';

  // dispose() 时 100% 无损恢复 parlor.js 原始可见性与材质属性
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 1. 无损探测 parlor.js 既有后墙、中央落地窗玻璃与窗外天空平面
  // ---------------------------------------------------------------------------
  const found = {
    backL: null,
    backR: null,
    gardenSky: null,
    frenchGlass: null,
    cherryTreeGroup: null,
    pergolaOrnaments: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 探测窗外左侧树（treeL，已外移至 world x ≈ -5.5, z ≈ -10.8），可逆替换为阳光银桦树
      if (obj.isGroup && !found.cherryTreeGroup) {
        obj.getWorldPosition(tmpWorld);
        if (Math.abs(tmpWorld.x - (-5.5)) < 0.45 && Math.abs(tmpWorld.z - (-10.8)) < 0.45 && obj.children.length >= 2) {
          found.cherryTreeGroup = obj;
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右实心墙段：BoxGeometry(12.15, 7.6, 0.34) 位于 x = ±9.325, y = 3.8, z = -5.37
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 12.15) < 0.15 &&
        Math.abs((params.height || 0) - 7.6) < 0.15 &&
        Math.abs(tmpWorld.z - (BACK_Z - 0.17)) < 0.2
      ) {
        if (tmpWorld.x < -5.0 && !found.backL) found.backL = obj;
        else if (tmpWorld.x > 5.0 && !found.backR) found.backR = obj;
        return;
      }

      // 窗外 gardenSky：PlaneGeometry(18, 10.5) 且带有 uSun / uDusk uniform 的 ShaderMaterial
      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uSun &&
        obj.material.uniforms.uDusk &&
        tmpWorld.z < BACK_Z - 5.0
      ) {
        found.gardenSky = obj;
        return;
      }

      // 窗外花廊拱门上的低模球形亮玫红花苞与粗块状十二面体叶（位于 z ≈ -8.1 与 -9.8）
      if (
        tmpWorld.z < -7.5 && tmpWorld.z > -10.4 &&
        Math.abs(tmpWorld.x) < 2.6 && tmpWorld.y > 1.8 &&
        ((gType === 'SphereGeometry' && Math.abs((params.radius || 0) - 0.11) < 0.03) ||
          (gType === 'DodecahedronGeometry' && Math.abs((params.radius || 0) - 0.24) < 0.04))
      ) {
        found.pergolaOrnaments.push(obj);
        return;
      }

      // 中央法式三扇落地花窗玻璃：PlaneGeometry(6.15, 5.1) 位于 z ≈ -5.13
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 6.15) < 0.2 &&
        Math.abs((params.height || 0) - 5.1) < 0.2 &&
        Math.abs(tmpWorld.z - (BACK_Z + 0.07)) < 0.2 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial
      ) {
        found.frenchGlass = obj;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 共享雪瓷建筑石材、鎏金窗格与通透阳光玻璃材质（全部纳入 tracker 托管）
  // ---------------------------------------------------------------------------
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;

  const mats = {
    revealStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      bumpMap: marbleBump || ashlarBump,
      bumpScale: 0.018,
      roughness: 0.42,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    revealTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.34,
      metalness: 0.07,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.25,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.30,
      metalness: 0.84,
    })),
    sideGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      emissive: new THREE.Color(0xffe7bd),
      emissiveIntensity: 0.04,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 0.92,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    })),
    extMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f4fa,
      bumpMap: marbleBump,
      bumpScale: 0.02,
      roughness: 0.48,
      metalness: 0.06,
    })),
    extLawn: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x547260,
      map: (() => {
        if (typeof document === 'undefined' || !document.createElement) return null;
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 0, 256);
        grd.addColorStop(0, '#4a6858');
        grd.addColorStop(0.55, '#597865');
        grd.addColorStop(1, '#66816f');
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 180; i++) {
          const x = (i * 53) % 256, y = (i * 97) % 256;
          g.fillStyle = i % 2 === 0 ? 'rgba(138,168,112,0.16)' : 'rgba(42,68,46,0.16)';
          g.beginPath(); g.ellipse(x, y, 10 + (i % 16), 6 + (i % 9), (i % 4) * 0.5, 0, Math.PI * 2); g.fill();
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(3, 2);
        if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return tracker.tex(t);
      })(),
      roughness: 0.92,
      metalness: 0.02,
    })),
    extWhiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdfbf4,
      emissive: new THREE.Color(0xefe6d0),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extChampagneRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf9e5c6,
      emissive: new THREE.Color(0xe6c894),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extPinkRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4a8b8,
      emissive: new THREE.Color(0x9e3b52),
      emissiveIntensity: 0.05,
      roughness: 0.60,
    })),
    extIceBlossom: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0e8fc,
      emissive: new THREE.Color(0x7cb8f0),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extWater: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7cbbe8,
      emissive: new THREE.Color(0x2d689c),
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    extLampCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf5dfa2,
    })),
  };

  // ---------------------------------------------------------------------------
  // 3. 后墙精准开透窗（东西两翼高大阳光拱窗 + 中央巨幅法式花窗深石内壁）
  // ---------------------------------------------------------------------------
  // 3a. 隐藏原平直天空板，透出后方微弧全景画幅 parlor_far.webp
  if (found.gardenSky) {
    hideTemporarily(found.gardenSky);
  }

  // 3b. 保持中央落地花窗极度清透，杜绝窗面泛白雾化
  if (found.frenchGlass && found.frenchGlass.material) {
    const fgMat = found.frenchGlass.material;
    const prevOp = fgMat.opacity;
    const prevDW = fgMat.depthWrite;
    fgMat.opacity = 0.07;
    fgMat.depthWrite = false;
    fgMat.needsUpdate = true;
    restorers.push(() => {
      fgMat.opacity = prevOp;
      fgMat.depthWrite = prevDW;
      fgMat.needsUpdate = true;
    });
  }

  // 3c. 为中央 6.5m 巨幅法式落地花窗补建深石窗洞内壁、窗台石沿与弧形拱券筒壁
  {
    const revealDepth = 0.58;
    const revealZ = BACK_Z - 0.17;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.16, CENTER_WINDOW.transomY + 0.15, revealDepth));
    const jL = new THREE.Mesh(jambGeo, mats.revealStone);
    jL.position.set(-CENTER_WINDOW.halfW - 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);
    const jR = new THREE.Mesh(jambGeo, mats.revealStone);
    jR.position.set(CENTER_WINDOW.halfW + 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);

    // 顶部椭圆拱券内衬筒壁（严格贴合 parlor.js 椭圆拱 fwArch 圆心 y=5.28、半轴 3.07×1.195，绝无灰缝错位）
    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(3.07, 3.07, 0.52, 32, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.scale.set(1.0, 1.195 / 3.07, 1.0);
    soffit.position.set(CENTER_WINDOW.cx, 5.28, BACK_Z - 0.24);

    // 外挑雪瓷门槛石与金边收口
    const threshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.5, 0.09, 0.64)),
      mats.revealTrim
    );
    threshold.position.set(0, 0.045, revealZ - 0.06);
    const thresholdGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.2, 0.025, 0.06)),
      mats.gold
    );
    thresholdGold.position.set(0, 0.095, BACK_Z + 0.06);

    group.add(jL, jR, soffit, threshold, thresholdGold);
  }

  // 3d. 在后墙左右段（backL / backR）开凿两座对称高大阳光拱窗（1:1 保留锦缎壁纸 UV）
  function buildPiercedBackWallSegment(srcMesh, minX, maxX, winSpec) {
    if (!srcMesh) return;
    hideTemporarily(srcMesh);

    const wallW = maxX - minX;
    const wallH = 7.6;
    const halfWinW = winSpec.width * 0.5;
    const r = halfWinW;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(minX, 0);
    wallShape.lineTo(maxX, 0);
    wallShape.lineTo(maxX, wallH);
    wallShape.lineTo(minX, wallH);
    wallShape.closePath();

    // 逆时针挖出标准圆拱窗孔（外缘微缩 0.02m 藏入深窗框内衬之后，零漏缝）
    const hole = new THREE.Path();
    const xL = winSpec.cx - halfWinW + 0.02;
    const xR = winSpec.cx + halfWinW - 0.02;
    const hRad = r - 0.02;
    hole.moveTo(xL, winSpec.sillY);
    hole.lineTo(xL, winSpec.springY);
    hole.absarc(winSpec.cx, winSpec.springY, hRad, Math.PI, 0, true);
    hole.lineTo(xR, winSpec.sillY);
    hole.closePath();
    wallShape.holes.push(hole);

    // 前壁面（复用 parlor.js 原锦缎壁纸材质，绝不交由 tracker.mat 销毁）
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    remapWallUv(frontGeo, minX, wallW, 0, wallH);
    const frontMesh = new THREE.Mesh(frontGeo, srcMesh.material);
    frontMesh.position.set(0, 0, BACK_Z - 0.002);
    frontMesh.receiveShadow = true;

    // 外立面背面墙皮（防止大角度透窗斜视看到单面穿帮）
    const backFaceGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    backFaceGeo.rotateY(Math.PI);
    const backFaceMesh = new THREE.Mesh(backFaceGeo, mats.revealStone);
    backFaceMesh.position.set(0, 0, BACK_Z - 0.34);

    group.add(frontMesh, backFaceMesh);

    // 深石窗框内壁（左右立壁 + 窗台石板 + 半圆拱券内壁）
    const revDepth = 0.52;
    const revZ = BACK_Z - 0.17;
    const rectH = winSpec.springY - winSpec.sillY;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.11, rectH + 0.08, revDepth));
    const revL = new THREE.Mesh(jambGeo, mats.revealStone);
    revL.position.set(xL - 0.045, winSpec.sillY + rectH * 0.5, revZ);
    const revR = new THREE.Mesh(jambGeo, mats.revealStone);
    revR.position.set(xR + 0.045, winSpec.sillY + rectH * 0.5, revZ);

    const sillSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winSpec.width + 0.34, 0.12, revDepth + 0.16)),
      mats.revealTrim
    );
    sillSlab.position.set(winSpec.cx, winSpec.sillY - 0.04, revZ + 0.04);

    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(hRad + 0.01, hRad + 0.01, revDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.position.set(winSpec.cx, winSpec.springY, revZ);

    // 清透阳光拱窗玻璃面（严格裁剪为拱形轮廓）
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-hRad, 0);
    glassShape.lineTo(-hRad, rectH);
    glassShape.absarc(0, rectH, hRad, Math.PI, 0, true);
    glassShape.lineTo(hRad, 0);
    glassShape.closePath();
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 20)), mats.sideGlass);
    glassMesh.position.set(winSpec.cx, winSpec.sillY, BACK_Z - 0.14);

    // 精致法式鎏金拱窗格（中竖棂、双横棂、拱顶放射太阳格与拱心花饰）
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, rectH + hRad, 0.08)), mats.gold);
    mullionV.position.set(winSpec.cx, winSpec.sillY + (rectH + hRad) * 0.5, BACK_Z - 0.12);
    const transomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.075, 0.1)), mats.gold);
    transomH.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);
    const midBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar1.position.set(winSpec.cx, winSpec.sillY + rectH * 0.34, BACK_Z - 0.12);
    const midBar2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar2.position.set(winSpec.cx, winSpec.sillY + rectH * 0.68, BACK_Z - 0.12);
    const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hRad - 0.02, 0.036, 8, 26, Math.PI)), mats.gold);
    archRim.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);

    group.add(revL, revR, sillSlab, soffit, glassMesh, mullionV, transomH, midBar1, midBar2, archRim);

    // 拱顶扇形太阳辐射细金棂
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hRad * 0.92, 0.055));
    for (let s = 1; s <= 3; s++) {
      if (s === 2) continue; // 中竖棂已覆盖 90°
      const ang = (s / 4) * Math.PI;
      const spoke = new THREE.Mesh(spokeGeo, mats.brass);
      spoke.position.set(
        winSpec.cx + Math.cos(ang) * hRad * 0.48,
        winSpec.springY + Math.sin(ang) * hRad * 0.48,
        BACK_Z - 0.12
      );
      spoke.rotation.z = ang - Math.PI * 0.5;
      group.add(spoke);
    }
  }

  buildPiercedBackWallSegment(found.backL, -15.4, -3.25, SIDE_ARCH_WINDOWS[0]);
  buildPiercedBackWallSegment(found.backR, 3.25, 15.4, SIDE_ARCH_WINDOWS[1]);

  // ---------------------------------------------------------------------------
  // 4. 窗外纯户外雪瓷阳光花园微弧全景画幅 assets/world3d/backdrops/garden_far.webp
  //    彻底告别室内图误现窗外梁框；晴朗蓝天白云精准烘托椭圆大拱窗 5 根金色放射棂！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 62,
    height: 21.6,
    curveRadius: 92,
    fog: false,
    opacity: 1.0,
    tint: 0xdceaf6,
    edgeFade: false,
    emissiveIntensity: 0.14,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  if (backdrop.material) {
    backdrop.material.envMapIntensity = 0.14;
    backdrop.material.needsUpdate = true;
  }
  backdrop.group.position.set(0, 2.65, -15.6);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 5. 窗外多层 3D 玫瑰花园景深构件（严格位于 z = -6.5 ~ -13.2，提供左右漫游视差）
  // ---------------------------------------------------------------------------
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'parlor_exterior_garden_parallax';
  group.add(exteriorGroup);

  // 5a. 延伸至全室宽度的窗外雪瓷石砌观景露台与阳光草坪（杜绝两翼拱窗下沿露空）
  const terraceSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.0, 0.22, 2.2)),
    mats.extMarble
  );
  terraceSlab.position.set(0, -0.09, -6.48);

  const extLawnL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(16, 10.5)), mats.extLawn);
  extLawnL.rotation.x = -Math.PI * 0.5;
  extLawnL.position.set(-16.5, -0.06, -10.8);
  const extLawnR = extLawnL.clone();
  extLawnR.position.x = 16.5;
  exteriorGroup.add(terraceSlab, extLawnL, extLawnR);

  // 5b. 东西翼连续白石露台矮栏杆（与 parlor.js 中央栏杆 X∈[-5.25,+5.25], z=-7.25 无缝衔接）
  const railZ = -7.25;
  const sideRailSpans = [
    { x0: -16.2, x1: -5.25 },
    { x0: 5.25, x1: 16.2 },
  ];
  const balusterPositions = [];
  for (let i = 0; i < sideRailSpans.length; i++) {
    const sp = sideRailSpans[i];
    const len = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.24)), mats.extMarble);
    topBar.position.set(midX, 0.92, railZ);
    const baseCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.28)), mats.extMarble);
    baseCurb.position.set(midX, 0.08, railZ);
    exteriorGroup.add(topBar, baseCurb);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      balusterPositions.push(bx);
    }
  }

  // 车制白石花瓶栏杆柱（InstancedMesh 高效单批次渲染）
  const balProfile = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.072, 0.44),
    new THREE.Vector2(0.044, 0.66),
    new THREE.Vector2(0.064, 0.78),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  const balInst = new THREE.InstancedMesh(balGeo, mats.extMarble, balusterPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterPositions.length; i++) {
    dummy.position.set(balusterPositions[i], 0.14, railZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  exteriorGroup.add(balInst);

  // 5c. 露台石墩与远景庭院灯柱（零新增 PointLight，仅自发光晶芯与柔和暖光晕精灵）
  const extLampHalos = [];
  const lampPostXs = [-14.2, -11.9, -5.25, 5.25, 11.9, 14.2];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.12, 0.36));
  const lampStemGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, 1.38, 8));
  const lampOrbGeo = tracker.geo(new THREE.SphereGeometry(0.145, 14, 12));
  const lampCapGeo = tracker.geo(new THREE.ConeGeometry(0.20, 0.18, 8));

  for (let i = 0; i < lampPostXs.length; i++) {
    const px = lampPostXs[i];
    const pier = new THREE.Mesh(pierGeo, mats.extMarble);
    pier.position.set(px, 0.56, railZ);
    const stem = new THREE.Mesh(lampStemGeo, mats.brass);
    stem.position.set(px, 1.78, railZ);
    const orb = new THREE.Mesh(lampOrbGeo, mats.extLampCore);
    orb.position.set(px, 2.54, railZ);
    const cap = new THREE.Mesh(lampCapGeo, mats.gold);
    cap.position.set(px, 2.74, railZ);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 2.55, railZ + 0.08);
    halo.scale.set(1.75, 1.75, 1);
    extLampHalos.push(haloMat);
    exteriorGroup.add(pier, stem, orb, cap, halo);
  }

  // 5d. 多层柔和立体花叶簇（窗顶与花廊拱架柔和花蔓 + 庭院中央三层雪瓷喷泉 + 立体玫瑰花篱 + 圆润树冠，彻底消灭尖角折纸树！）
  const extFoliageClusters = [];
  const extTrees = [];

  function applyWinterFrostCanopy(treeHandle, hexTint = 0xb6cdc7) {
    if (!treeHandle || !treeHandle.group) return;
    treeHandle.group.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && obj.material.alphaTest > 0 && obj.material.color) {
        obj.material.color.setHex(hexTint);
        obj.material.needsUpdate = true;
      }
    });
  }

  // 可逆隐藏 parlor.js 左侧树（如有）并替换为霜绿冷调银桦树（外移至 x=-5.5 远离中央蓝天窗格，呼应冬日花园远景）
  if (found.cherryTreeGroup) {
    hideTemporarily(found.cherryTreeGroup);
    const birchL = H.createStylizedTree(tracker, { style: 'birch', scale: 0.98, seed: 3 });
    birchL.group.position.set(-5.5, -0.05, -10.8);
    applyWinterFrostCanopy(birchL, 0xb6cdc8);
    exteriorGroup.add(birchL.group);
    extTrees.push(birchL);
  }

  // 若旧花廊残留硬球/十二面体则一并隐藏
  if (found.pergolaOrnaments.length > 0) {
    for (let i = 0; i < found.pergolaOrnaments.length; i++) {
      hideTemporarily(found.pergolaOrnaments[i]);
    }
  }

  // 立体多瓣小玫瑰花簇构造器（用于花钵与花篱点缀，彻底替代生硬十二面体）
  const extPetalGeo = tracker.geo(new THREE.CircleGeometry(0.068, 7));
  function createExtRoseCluster(mat, scale = 1.0) {
    const rg = new THREE.Group();
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(extPetalGeo, mat);
      pet.position.set(Math.cos(a) * 0.036, 0.02, Math.sin(a) * 0.036);
      pet.rotation.set(-0.65, a, 0.25);
      rg.add(pet);
    }
    const core = new THREE.Mesh(extPetalGeo, mat);
    core.scale.setScalar(0.65);
    core.position.y = 0.04;
    core.rotation.x = -Math.PI * 0.5;
    rg.add(core);
    rg.scale.setScalar(scale);
    return rg;
  }

  // 窗外双层花廊拱架上的非对称连续 3D 雕塑攀藤（彻底废弃齐平顶边 variant:'vine' 绿卡片，
  // 沿 pergolaVinePaths 曲线逐段直接生长立体曲面杯弧藤叶 sculptedLeafGeo + 多瓣玫瑰，零平顶、零悬空片！）
  const vineLeafShape = new THREE.Shape();
  vineLeafShape.moveTo(0, 0);
  vineLeafShape.quadraticCurveTo(0.056, 0.052, 0.038, 0.132);
  vineLeafShape.quadraticCurveTo(0.012, 0.180, 0, 0.212);
  vineLeafShape.quadraticCurveTo(-0.012, 0.180, -0.038, 0.132);
  vineLeafShape.quadraticCurveTo(-0.056, 0.052, 0, 0);
  const sculptedLeafGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(vineLeafShape, 7);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i);
      const t = Math.max(0, Math.min(1, ly / 0.212));
      p.setZ(i, Math.sin(t * Math.PI) * 0.026 - t * t * 0.034 + Math.abs(lx) * 0.24);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  const vineWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4a3a, roughness: 0.86, metalness: 0.02 }));
  const vineShootMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f6152, roughness: 0.80, metalness: 0.02 }));
  const vineLeafDeepMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3c6050, roughness: 0.74, side: THREE.DoubleSide }));
  const vineLeafFreshMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c806e, roughness: 0.68, side: THREE.DoubleSide }));
  const vineTendrilGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.24, 5));

  // 单座古典石柱花廊（世界 z = -8.35，柱心 x=±2.18，rShaft=0.118..0.098，柱帽 ±0.18，archMain R=2.18 rTube=0.105）
  // 解析螺旋贴面路径：外扩至大理石柱身、方柱帽、拱环与拱心石表面 +0.038m 缠绕，主藤/副藤/叶片/玫瑰 100% 零切穿石体！
  const PERGOLA_Z = -8.35;
  const PERGOLA_R = 2.18;
  const PERGOLA_SPRING_Y = 2.35;
  const PERGOLA_TUBE_R = 0.105;

  function buildPergolaHelixPts(side, endAlpha, twistTurns) {
    const out = [];
    const colSteps = 14;
    const phiEnd = Math.PI * 0.5;
    const phiStart = phiEnd - side * Math.PI * 2.0;
    for (let i = 0; i <= colSteps; i++) {
      const u = i / colSteps;
      const y = 0.62 + u * (PERGOLA_SPRING_Y - 0.62);
      const phi = phiStart + (phiEnd - phiStart) * u;
      const rShaft = 0.118 - Math.max(0, Math.min(1, (y - 0.60) / 1.72)) * 0.020;
      const rBox = 0.18 / Math.max(Math.abs(Math.cos(phi)), Math.abs(Math.sin(phi)), 0.707);
      const abacusBump = Math.exp(-Math.pow((y - PERGOLA_SPRING_Y) / 0.15, 2));
      const r = rShaft + 0.038 + abacusBump * Math.max(0, rBox - rShaft + 0.012);
      out.push(new THREE.Vector3(
        side * PERGOLA_R + Math.cos(phi) * r,
        y,
        PERGOLA_Z + Math.sin(phi) * r
      ));
    }

    const archSteps = 20;
    const startAlpha = side < 0 ? Math.PI : 0.0;
    for (let j = 1; j <= archSteps; j++) {
      const v = j / archSteps;
      const alpha = startAlpha + (endAlpha - startAlpha) * v;
      const cx = PERGOLA_R * Math.cos(alpha);
      const cy = PERGOLA_SPRING_Y + PERGOLA_R * Math.sin(alpha);
      const theta = Math.PI * 0.5 + v * Math.PI * 2.0 * twistTurns;
      const abacusArchBump = Math.exp(-Math.pow((cy - PERGOLA_SPRING_Y) / 0.18, 2));
      const keyBump = Math.exp(-Math.pow(cx / 0.24, 2));
      const rWrap = PERGOLA_TUBE_R + 0.038 + abacusArchBump * 0.088 + keyBump * 0.045;
      const erX = Math.cos(alpha);
      const erY = Math.sin(alpha);
      out.push(new THREE.Vector3(
        cx + erX * rWrap * Math.cos(theta),
        cy + erY * rWrap * Math.cos(theta),
        PERGOLA_Z + rWrap * Math.sin(theta)
      ));
    }
    return out;
  }

  function evalPergolaOutwardNormal(pt, side, out) {
    if (pt.y <= PERGOLA_SPRING_Y) {
      out.set(pt.x - side * PERGOLA_R, 0, pt.z - PERGOLA_Z);
    } else {
      const a = Math.atan2(pt.y - PERGOLA_SPRING_Y, pt.x);
      const cx = PERGOLA_R * Math.cos(a);
      const cy = PERGOLA_SPRING_Y + PERGOLA_R * Math.sin(a);
      out.set(pt.x - cx, pt.y - cy, pt.z - PERGOLA_Z);
    }
    if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
    else out.normalize();
    return out;
  }

  const pergolaVinePaths = [
    // 左侧石柱贴面螺旋攀援、绕过方柱帽并轻拂拱心石前缘的蓬松主玫瑰藤
    {
      side: -1,
      pts: buildPergolaHelixPts(-1, 0.44 * Math.PI, 1.12),
      leafCount: 44,
      roseTs: [0.22, 0.38, 0.54, 0.70, 0.84, 0.94],
      seedBase: 311,
    },
    // 右侧石柱错落贴面缠绕并轻披右肩的副玫瑰藤（顶部偏右自然留白）
    {
      side: 1,
      pts: buildPergolaHelixPts(1, 0.36 * Math.PI, 0.96),
      leafCount: 30,
      roseTs: [0.26, 0.50, 0.72, 0.90],
      seedBase: 347,
    },
  ];
  const tmpVineNorm = new THREE.Vector3();
  const tmpVineBi = new THREE.Vector3();

  pergolaVinePaths.forEach((vp, vIdx) => {
    const vineGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(vp.pts, false, 'centripetal', 0.5);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 52, 0.024, 7, false)), vineWoodMat);
    vineGroup.add(stem);

    // 紧贴主藤外侧轻绕的次级细青蔓（严格沿法线 +nOut 与副法线偏移，绝不内陷切石）
    const twinPts = [];
    for (let k = 0; k <= 24; k++) {
      const tk = 0.06 + (k / 24) * 0.90;
      const bp = curve.getPoint(tk);
      const tan = curve.getTangent(tk);
      evalPergolaOutwardNormal(bp, vp.side, tmpVineNorm);
      tmpVineBi.crossVectors(tan, tmpVineNorm).normalize();
      const spiral = tk * Math.PI * 7.0 + vIdx * 1.3;
      const outOff = 0.024 + (0.5 + 0.5 * Math.sin(spiral)) * 0.022;
      const sideOff = Math.cos(spiral) * 0.030;
      twinPts.push(new THREE.Vector3(
        bp.x + tmpVineNorm.x * outOff + tmpVineBi.x * sideOff,
        bp.y + tmpVineNorm.y * outOff + tmpVineBi.y * sideOff,
        bp.z + tmpVineNorm.z * outOff + tmpVineBi.z * sideOff
      ));
    }
    const twinCurve = new THREE.CatmullRomCurve3(twinPts, false, 'centripetal', 0.5);
    vineGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twinCurve, 44, 0.012, 6, false)), vineShootMat));

    // 沿主藤曲线外表面逐段生长连续 3D 雕塑藤叶串
    let vRng = vp.seedBase;
    const nextV = () => {
      vRng = (vRng * 1664525 + 1013904223) >>> 0;
      return vRng / 4294967296;
    };
    for (let li = 0; li < vp.leafCount; li++) {
      const t = 0.08 + (li / Math.max(1, vp.leafCount - 1)) * 0.89;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t);
      evalPergolaOutwardNormal(pt, vp.side, tmpVineNorm);
      tmpVineBi.crossVectors(tan, tmpVineNorm).normalize();
      const baseYaw = Math.atan2(tan.x, tan.z);
      const pairCnt = (li % 3 === 0) ? 3 : 2;
      for (let pi = 0; pi < pairCnt; pi++) {
        const s = pi === 0 ? -1 : (pi === 1 ? 1 : (li % 2 === 0 ? -0.35 : 0.35));
        const lf = new THREE.Mesh(sculptedLeafGeo, (li + pi) % 2 === 0 ? vineLeafDeepMat : vineLeafFreshMat);
        const sc = 0.80 + nextV() * 0.52;
        lf.scale.set(sc * (0.92 + nextV() * 0.18), sc, sc);
        const nPush = 0.022 + nextV() * 0.026;
        const bPush = s * (0.018 + nextV() * 0.024);
        lf.position.set(
          pt.x + tmpVineNorm.x * nPush + tmpVineBi.x * bPush,
          pt.y + tmpVineNorm.y * nPush + tmpVineBi.y * bPush,
          pt.z + tmpVineNorm.z * nPush + tmpVineBi.z * bPush
        );
        lf.rotation.order = 'YXZ';
        lf.rotation.y = baseYaw + s * (0.65 + nextV() * 0.85) + (pi === 2 ? Math.PI * 0.5 : 0);
        lf.rotation.x = 0.72 + nextV() * 0.78;
        lf.rotation.z = s * (0.28 + nextV() * 0.42);
        vineGroup.add(lf);
      }

      // 高位拱肩每隔若干节点向外/前轻垂一缕紧连主藤的小叶串（严格位于石拱外法线侧零切石）
      if (pt.y > 3.15 && li % 5 === 2 && tmpVineNorm.z > -0.15) {
        const dropLen = 0.22 + nextV() * 0.14;
        const rootX = pt.x + tmpVineNorm.x * 0.028;
        const rootY = pt.y + tmpVineNorm.y * 0.018;
        const rootZ = pt.z + Math.max(0.028, tmpVineNorm.z * 0.036);
        const shoot = new THREE.Mesh(vineTendrilGeo, vineShootMat);
        shoot.scale.set(1.0, dropLen / 0.24, 1.0);
        shoot.position.set(rootX, rootY - dropLen * 0.5, rootZ);
        shoot.rotation.z = (nextV() - 0.5) * 0.22;
        vineGroup.add(shoot);
        for (let dl = 0; dl < 3; dl++) {
          const dlf = new THREE.Mesh(sculptedLeafGeo, dl % 2 === 0 ? vineLeafFreshMat : vineLeafDeepMat);
          dlf.scale.setScalar(0.72 - dl * 0.10);
          dlf.position.set(rootX + (dl % 2 === 0 ? 0.025 : -0.025), rootY - 0.06 - dl * (dropLen * 0.32), rootZ + 0.015);
          dlf.rotation.order = 'YXZ';
          dlf.rotation.y = (dl % 2 === 0 ? 0.55 : -0.55) + nextV() * 0.4;
          dlf.rotation.x = 1.95 + dl * 0.16;
          vineGroup.add(dlf);
        }
      }
    }

    // 沿藤曲线外法线面错落绽放多瓣立体玫瑰簇与紧贴花托护叶
    vp.roseTs.forEach((tr, ri) => {
      const rpt = curve.getPoint(tr);
      evalPergolaOutwardNormal(rpt, vp.side, tmpVineNorm);
      const roseMat = (ri + vIdx) % 3 === 0 ? mats.extPinkRose : ((ri + vIdx) % 3 === 1 ? mats.extWhiteRose : mats.extChampagneRose);
      const rose = createExtRoseCluster(roseMat, 1.05 + (ri % 2) * 0.22);
      rose.position.set(
        rpt.x + tmpVineNorm.x * 0.048,
        rpt.y + tmpVineNorm.y * 0.048,
        rpt.z + Math.max(0.042, tmpVineNorm.z * 0.056)
      );
      rose.rotation.set(0.32, ri * 1.1, (ri % 2 === 0 ? 0.18 : -0.18));
      vineGroup.add(rose);
      for (let cp = 0; cp < 3; cp++) {
        const ca = (cp / 3) * Math.PI * 2 + ri * 0.6;
        const guardLeaf = new THREE.Mesh(sculptedLeafGeo, vineLeafFreshMat);
        guardLeaf.scale.setScalar(0.86);
        guardLeaf.position.set(
          rose.position.x + Math.cos(ca) * 0.036,
          rose.position.y - 0.016,
          rose.position.z - tmpVineNorm.z * 0.012
        );
        guardLeaf.rotation.order = 'YXZ';
        guardLeaf.rotation.y = ca;
        guardLeaf.rotation.x = 1.15;
        vineGroup.add(guardLeaf);
      }
    });

    exteriorGroup.add(vineGroup);
    extFoliageClusters.push({
      update(el, env) {
        const ws = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
        vineGroup.rotation.z = Math.sin(el * 1.35 + vIdx * 1.7) * 0.0018 * (0.6 + ws * 1.4);
      },
    });
  });

  // 庭院中轴精雕细纹暖灰雪瓷凡尔赛石盆喷泉（低矮优雅融入 parlor_far.webp 远景，彻底删除白纸漏斗与塑料尖锥水柱！）
  const ftnStoneTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.0, '#e6e1d8');
    grd.addColorStop(0.45, '#dad4c8');
    grd.addColorStop(0.82, '#c8c0b4');
    grd.addColorStop(1.0, '#b5ada0');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    // 柔和古典雕石细纹与温润包浆阴影
    for (let x = 0; x < 256; x += 16) {
      g.fillStyle = 'rgba(110,100,88,0.12)';
      g.fillRect(x, 0, 2, 256);
      g.fillStyle = 'rgba(255,252,244,0.16)';
      g.fillRect(x + 2, 0, 2, 256);
    }
    for (let i = 0; i < 65; i++) {
      const vx = (i * 47) % 256;
      const vy = (i * 83) % 256;
      g.strokeStyle = i % 2 === 0 ? 'rgba(128,118,104,0.14)' : 'rgba(250,246,238,0.14)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(vx, vy);
      g.quadraticCurveTo(vx + 18, vy + 10, vx + 34, vy - 6);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const ftnStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e0d6,
    map: ftnStoneTex,
    bumpMap: marbleBump || ashlarBump,
    bumpScale: 0.022,
    roughness: 0.66,
    metalness: 0.04,
  }));
  const ftnInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa4ae,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const ftnRippleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0x7cc0e8) },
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
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ring1 = sin(r * 24.0 - uTime * 3.8) * 0.5 + 0.5;
        float ring2 = sin(r * 42.0 - uTime * 5.2 + atan(p.y, p.x) * 3.0) * 0.5 + 0.5;
        float sparkle = pow(ring1 * 0.65 + ring2 * 0.35, 3.0) * smoothstep(1.0, 0.15, r);
        vec3 deepCol = uTint * 0.62;
        vec3 rimCol = mix(uTint, vec3(0.95, 0.98, 1.0), 0.45);
        vec3 col = mix(deepCol, rimCol, 0.35 + 0.55 * sparkle);
        float alpha = smoothstep(1.02, 0.92, r) * (0.76 + 0.18 * sparkle);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, -0.04, -10.6);
  // 下层宽口径暖灰雪瓷石盆（32 细分光滑阶梯基座 + 微弧肚壁 + 光滑滚边线脚）
  const ftnBasinGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(1.48, 0.0),
    new THREE.Vector2(1.50, 0.06),
    new THREE.Vector2(1.38, 0.10),
    new THREE.Vector2(1.34, 0.24),
    new THREE.Vector2(1.40, 0.38),
    new THREE.Vector2(1.46, 0.43),
    new THREE.Vector2(1.32, 0.44),
    new THREE.Vector2(1.24, 0.22),
    new THREE.Vector2(0.004, 0.22),
  ], 32));
  const ftnBasin = new THREE.Mesh(ftnBasinGeo, ftnStoneMat);
  const ftnCopingRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.39, 0.068, 12, 36)), ftnStoneMat);
  ftnCopingRim.rotation.x = Math.PI * 0.5;
  ftnCopingRim.position.y = 0.43;
  const ftnPoolFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.28, 32)), ftnInnerMat);
  ftnPoolFloor.rotation.x = -Math.PI * 0.5;
  ftnPoolFloor.position.y = 0.23;

  // 中央经典雕花石柱座 + 浅阔盘形承水石碟 + 精致雕花睡莲出水头（总高 1.42m，视野通透不遮背景庭院！）
  const ftnPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.22),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.20, 0.52),
    new THREE.Vector2(0.26, 0.72),
    new THREE.Vector2(0.18, 0.88),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.72, 1.06),
    new THREE.Vector2(0.76, 1.11),
    new THREE.Vector2(0.66, 1.12),
    new THREE.Vector2(0.56, 1.04),
    new THREE.Vector2(0.14, 1.02),
    new THREE.Vector2(0.11, 1.24),
    new THREE.Vector2(0.14, 1.32),
    new THREE.Vector2(0.07, 1.39),
    new THREE.Vector2(0.004, 1.43),
  ], 32));
  const ftnPed = new THREE.Mesh(ftnPedGeo, ftnStoneMat);
  const ftnUpperRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.036, 10, 32)), ftnStoneMat);
  ftnUpperRim.rotation.x = Math.PI * 0.5;
  ftnUpperRim.position.y = 1.10;
  const ftnPedGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 8, 24)), mats.gold);
  ftnPedGoldRing.rotation.x = Math.PI * 0.5;
  ftnPedGoldRing.position.y = 0.72;

  const ftnWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.33, 32)), ftnRippleMat);
  ftnWater.rotation.x = -Math.PI * 0.5;
  ftnWater.position.y = 0.39;
  const ftnBowlWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.66, 28)), ftnRippleMat);
  ftnBowlWater.rotation.x = -Math.PI * 0.5;
  ftnBowlWater.position.y = 1.09;

  // 柔光弧形抛物线水丝（6 股上弧 + 6 股落水溢流弧，彻底告别塑料圆锥柱！）
  const ftnSilkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f5ff,
    emissive: new THREE.Color(0x93d2fa),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  }));
  const ftnArcPaths = [];
  for (let wi = 0; wi < 6; wi++) {
    const a = (wi / 6) * Math.PI * 2 + 0.26;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.04, 1.40, sa * 0.04),
      new THREE.Vector3(ca * 0.28, 1.66, sa * 0.28),
      new THREE.Vector3(ca * 0.52, 1.09, sa * 0.52)
    );
    const lowerArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.70, 1.09, sa * 0.70),
      new THREE.Vector3(ca * 0.94, 0.92, sa * 0.94),
      new THREE.Vector3(ca * 1.04, 0.39, sa * 1.04)
    );
    fountainGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperArc, 14, 0.011, 6, false)), ftnSilkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerArc, 14, 0.012, 6, false)), ftnSilkMat)
    );
    ftnArcPaths.push(upperArc, lowerArc);
  }
  // 28 颗柔光喷泉水雾微珠（沿抛物线水丝轻盈飞溅，零每帧 GC）
  const ftnDropCount = 28;
  const ftnDropPos = new Float32Array(ftnDropCount * 3);
  const ftnDropMeta = [];
  for (let di = 0; di < ftnDropCount; di++) {
    const path = ftnArcPaths[di % ftnArcPaths.length];
    const phase = (di / ftnDropCount);
    const pt = path.getPoint(phase);
    ftnDropPos[di * 3] = pt.x;
    ftnDropPos[di * 3 + 1] = pt.y;
    ftnDropPos[di * 3 + 2] = pt.z;
    ftnDropMeta.push({ path, phase, speed: 0.65 + (di % 4) * 0.14 });
  }
  const ftnDropGeo = tracker.geo(new THREE.BufferGeometry());
  ftnDropGeo.setAttribute('position', new THREE.BufferAttribute(ftnDropPos, 3));
  const ftnDropMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xeaf6ff,
    size: 0.11,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ftnDroplets = new THREE.Points(ftnDropGeo, ftnDropMat);
  const ftnTmpPt = new THREE.Vector3();

  fountainGroup.add(ftnBasin, ftnCopingRim, ftnPoolFloor, ftnPed, ftnUpperRim, ftnPedGoldRing, ftnWater, ftnBowlWater, ftnDroplets);
  exteriorGroup.add(fountainGroup);

  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.16, 0.18),
    new THREE.Vector2(0.12, 0.34),
    new THREE.Vector2(0.32, 0.58),
    new THREE.Vector2(0.38, 0.78),
    new THREE.Vector2(0.32, 0.82),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 14));

  // 中央花廊外侧两尊雪瓷花园大花钵 + 喷泉夹道对称多层玫瑰花篱
  [-3.2, 3.2].forEach((ux, ui) => {
    const urn = new THREE.Mesh(urnGeo, mats.extMarble);
    urn.position.set(ux, 0.02, -7.25);
    const urnBouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.96,
      height: 0.76,
      depth: 0.96,
      layers: 6,
      color: 0xf4f9ff,
      swayAmp: 0.026,
      withShadow: false,
      seed: 191 + ui * 19,
    });
    urnBouquet.position.set(ux, 0.72, -7.25);
    exteriorGroup.add(urn, urnBouquet);
    extFoliageClusters.push(urnBouquet);

    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + ui * 0.4;
      const bm = createExtRoseCluster(r % 2 === 0 ? mats.extWhiteRose : mats.extPinkRose, 1.35);
      bm.position.set(ux + Math.cos(a) * 0.24, 1.10 + (r % 2) * 0.08, -7.25 + Math.sin(a) * 0.24);
      exteriorGroup.add(bm);
    }

    // 喷泉夹道双层立体玫瑰花篱（z = -8.9 与 -11.4，构建饱满纵深）
    [-8.9, -11.4].forEach((hz, hi) => {
      const hedge = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: hi === 0 ? 'ivy' : 'frostBloom',
        width: 2.25,
        height: 1.25 + hi * 0.24,
        depth: 1.42,
        layers: 6,
        color: hi === 0 ? 0xe2f3e4 : 0xf4f8ff,
        swayAmp: 0.024,
        withShadow: false,
        seed: 251 + ui * 31 + hi * 17,
      });
      hedge.position.set(ux * (hi === 0 ? 0.88 : 1.05), 0.0, hz);
      exteriorGroup.add(hedge);
      extFoliageClusters.push(hedge);
      for (let b = -1; b <= 1; b++) {
        const rose = createExtRoseCluster(b === 0 ? mats.extPinkRose : mats.extWhiteRose, 1.4);
        rose.position.set(ux * (hi === 0 ? 0.88 : 1.05) + b * 0.48, 0.86 + (b === 0 ? 0.14 : 0), hz + 0.36);
        exteriorGroup.add(rose);
      }
    });
  });

  // 东西两翼与中远景雪白/玫瑰/淡香槟花篱 + 圆润丰茂树冠（彻底剔除尖锥折纸 snowPine！）
  const gardenClusters = [
    { x: -14.8, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 401 },
    { x: -12.9, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 419 },
    { x: -10.8, z: -8.8, s: 1.02, style: 'wisteria', tree: 'oak', seed: 433 },
    { x: -7.4, z: -9.2, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 449 },
    { x: 7.4, z: -9.2, s: 1.06, style: 'frostBloom', tree: 'oak', seed: 463 },
    { x: 11.2, z: -8.8, s: 1.02, style: 'wisteria', tree: 'birch', seed: 479 },
    { x: 13.2, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 491 },
    { x: 15.0, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'oak', seed: 503 },
  ];

  for (let i = 0; i < gardenClusters.length; i++) {
    const gc = gardenClusters[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: gc.style,
      width: 2.15 * gc.s,
      height: 1.38 * gc.s,
      depth: 1.55 * gc.s,
      layers: 6,
      color: gc.style === 'wisteria' ? 0xeaf2ff : gc.style === 'ivy' ? 0xe4f5e7 : 0xf6faff,
      swayAmp: 0.028,
      withShadow: false,
      seed: gc.seed,
    });
    cluster.position.set(gc.x, 0.0, gc.z);
    exteriorGroup.add(cluster);
    extFoliageClusters.push(cluster);

    for (let r = -1; r <= 1; r++) {
      const bm = createExtRoseCluster(
        r === 0 ? mats.extWhiteRose : (i % 2 === 0 ? mats.extPinkRose : mats.extChampagneRose),
        1.35 * gc.s
      );
      bm.position.set(gc.x + r * 0.42 * gc.s, 0.92 * gc.s + (r === 0 ? 0.14 : 0), gc.z + 0.34);
      exteriorGroup.add(bm);
    }

    if (gc.tree) {
      const tr = H.createStylizedTree(tracker, {
        style: gc.tree,
        scale: 0.88 * gc.s,
        seed: gc.seed,
      });
      tr.group.position.set(gc.x + (gc.x < 0 ? -0.45 : 0.45), -0.05, gc.z - 2.15);
      applyWinterFrostCanopy(tr, gc.tree === 'birch' ? 0xb6cdc8 : 0xb2cac4);
      exteriorGroup.add(tr.group);
      extTrees.push(tr);
    }
  }

  // 5e. 窗外极轻薄雾大气光幕（晴日近乎透明 0.025，仅在实际大雾/黄昏时柔和显现）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xeef6ff) },
      uMistOpacity: { value: 0.025 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform float uMistOpacity;
      uniform float uLightning;
      varying vec2 vUv;
      void main() {
        float wave = 0.72 + 0.28 * sin(vUv.x * 16.0 + uTime * 0.28) * cos(vUv.y * 8.0 - uTime * 0.18);
        float vertical = smoothstep(0.96, 0.10, vUv.y);
        vec3 col = uMistColor + vec3(0.76, 0.88, 1.0) * uLightning * 0.45;
        float alpha = clamp(vertical * wave * uMistOpacity + uLightning * 0.16, 0.0, 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 12.5)),
    extAtmosphereMat
  );
  extAtmospherePlane.position.set(0, 4.6, -6.65);
  group.add(extAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 6. R7 体积阳光尘柱（H.createSunbeamDustMotes）、窗外花絮微粒与窗格折射光晕
  // ---------------------------------------------------------------------------
  const moteScale = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  // 6a. 沿中央巨幅落地花窗 + 东西两翼拱窗斜射入室的淡暖金柔光微尘柱（克制柔化，告别雪花白点！）
  const sunbeamSpecs = [
    { x: -1.55, y: 2.55, z: -2.05, w: 2.4, h: 4.5, d: 2.9, count: 30, size: 13, az: 0.18, seed: 601, kind: 'interior' },
    { x: 0.15, y: 2.65, z: -1.95, w: 2.9, h: 4.7, d: 3.1, count: 36, size: 14, az: 0.06, seed: 617, kind: 'interior' },
    { x: 1.85, y: 2.55, z: -2.05, w: 2.4, h: 4.5, d: 2.9, count: 30, size: 13, az: -0.14, seed: 631, kind: 'interior' },
    { x: -12.65, y: 3.05, z: -2.65, w: 2.2, h: 4.1, d: 2.6, count: 24, size: 12, az: 0.20, seed: 653, kind: 'interior' },
    { x: 12.75, y: 3.05, z: -2.65, w: 2.2, h: 4.1, d: 2.6, count: 24, size: 12, az: -0.20, seed: 677, kind: 'interior' },
    // 窗外花园悬浮阳光花絮与微光尘层（z = -9.2，严格在窗外）
    { x: 0.0, y: 3.85, z: -9.2, w: 34.0, h: 7.8, d: 3.8, count: 72, size: 16, az: 0.0, seed: 719, kind: 'exterior' },
  ];

  for (let i = 0; i < sunbeamSpecs.length; i++) {
    const sp = sunbeamSpecs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(sp.count * moteScale),
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      colors: sp.kind === 'exterior'
        ? [0xfff4d0, 0xffe29c, 0xfff8e4]
        : [0xffeab8, 0xffd788, 0xfff2d2],
      size: sp.size,
      opacity: sp.kind === 'exterior' ? 0.38 : 0.32,
      speed: sp.kind === 'exterior' ? 0.20 : 0.24,
      seed: sp.seed,
    });
    motes.group.position.set(sp.x, sp.y, sp.z);
    if (sp.kind === 'interior') {
      motes.group.rotation.set(0.42, 0, sp.az);
    }
    group.add(motes.group);
    moteHandles.push({ handle: motes, baseOpacity: sp.kind === 'exterior' ? 0.38 : 0.32, kind: sp.kind });
  }

  // 6b. 窗外柔风玫瑰花絮/阳光浮絮粒子系统（固定 Float32Array 缓冲区，零每帧 GC）
  const pollenCount = Math.round(92 * moteScale);
  const pollenPos = new Float32Array(pollenCount * 3);
  const pollenVel = new Float32Array(pollenCount * 3);
  const pollenPhase = new Float32Array(pollenCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < pollenCount; i++) {
    const i3 = i * 3;
    pollenPos[i3] = (nextRand() - 0.5) * 34.0;
    pollenPos[i3 + 1] = 0.4 + nextRand() * 7.6;
    pollenPos[i3 + 2] = -6.7 - nextRand() * 4.8;
    pollenVel[i3] = 0.22 + nextRand() * 0.34;
    pollenVel[i3 + 1] = -0.10 + (nextRand() - 0.5) * 0.22;
    pollenVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    pollenPhase[i] = nextRand() * Math.PI * 2;
  }
  const pollenGeo = tracker.geo(new THREE.BufferGeometry());
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffebc0,
    size: 0.20,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  group.add(pollenPoints);

  // 6c. 极克制的窗楣晴光柔晕（仅轻点拱顶边缘，绝不遮糊中央高清花园远景！）
  const glowSpecs = [
    { x: -2.05, y: 4.55, z: BACK_Z + 0.06, sx: 2.2, sy: 2.2, phase: 0.2 },
    { x: 0.0, y: 5.15, z: BACK_Z + 0.06, sx: 2.6, sy: 2.2, phase: 1.1 },
    { x: 2.05, y: 4.55, z: BACK_Z + 0.06, sx: 2.2, sy: 2.2, phase: 2.0 },
    { x: -13.05, y: 4.75, z: BACK_Z + 0.06, sx: 2.2, sy: 2.4, phase: 2.9 },
    { x: 13.10, y: 4.75, z: BACK_Z + 0.06, sx: 2.2, sy: 2.4, phase: 3.8 },
  ];
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < glowSpecs.length; i++) {
    const gs = glowSpecs[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffefc8,
      transparent: true,
      opacity: 0.045,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(gs.x, gs.y, gs.z);
    sp.scale.set(gs.sx, gs.sy, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: gs.phase, isCenter: i === 1 });
  }

  // ---------------------------------------------------------------------------
  // 7. 零 GC 颜色预分配与实时昼夜/天气/风速帧更新
  // ---------------------------------------------------------------------------
  const colSunWarm = new THREE.Color(0xfff1c9);
  const colDuskPeach = new THREE.Color(0xffbe86);
  const colNightMoon = new THREE.Color(0x93c5fd);
  const colMistDay = new THREE.Color(0xfff6e2);
  const colMistDusk = new THREE.Color(0xfbbf90);
  const colMistNight = new THREE.Color(0x3a64b0);
  const colPollenDay = new THREE.Color(0xfff0c6);
  const colPollenDusk = new THREE.Color(0xffcfa0);
  const colPollenNight = new THREE.Color(0xbce0ff);
  const colBackdropBaseEm = new THREE.Color(0xfffaf0);
  const colBackdropNightEm = new THREE.Color(0x9fbce8);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 7a. 更新窗外微弧全景画幅（视差跟随 cameraX / playerX，昼夜色温平滑衔接）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.0, camMeta.maxX ?? 9.0);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropBaseEm);
      if (night > 0.01) tmpCol.lerp(colBackdropNightEm, night * 0.72);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.10 + sun * 0.08 + dusk * 0.10 + night * 0.12 + lightning * 0.28;
    }

    // 7b. 两翼拱窗玻璃折射自发光响应昼夜与闪电（严格克制不溢出）
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.75);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.82);
    mats.sideGlass.emissive.copy(tmpCol);
    mats.sideGlass.emissiveIntensity = 0.03 + sun * 0.04 + dusk * 0.07 + night * 0.05 + lightning * 0.45;

    // 7c. 窗外极轻大气光幕、喷泉微动与树木花篱风摆
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    extAtmosphereMat.uniforms.uMistOpacity.value =
      0.025 + fog * 0.26 + dusk * 0.05 + night * 0.06;
    extAtmosphereMat.uniforms.uLightning.value = lightning;
    ftnRippleMat.uniforms.uTime.value = elapsed;
    const ftnPosAttr = ftnDropGeo.attributes.position;
    const ftnArr = ftnPosAttr.array;
    for (let di = 0; di < ftnDropCount; di++) {
      const dm = ftnDropMeta[di];
      const t = (dm.phase + elapsed * dm.speed) % 1.0;
      dm.path.getPoint(t, ftnTmpPt);
      ftnArr[di * 3] = ftnTmpPt.x;
      ftnArr[di * 3 + 1] = ftnTmpPt.y;
      ftnArr[di * 3 + 2] = ftnTmpPt.z;
    }
    ftnPosAttr.needsUpdate = true;

    for (let i = 0; i < extFoliageClusters.length; i++) {
      extFoliageClusters[i].update(elapsed + i * 0.45, e);
    }
    for (let i = 0; i < extTrees.length; i++) {
      extTrees[i].update(elapsed + i * 0.35, e);
    }

    // 7d. 窗外露台庭院暖灯随暮色星夜亮起
    const lampLevel = 0.22 + dusk * 0.52 + night * 0.68 + fog * 0.22;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.90, lampLevel * flk);
    }

    // 7e. 室内外体积阳光尘柱
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const scaleOp = item.kind === 'exterior'
          ? (0.68 + sun * 0.34 + dusk * 0.28 + night * 0.24)
          : (0.72 + sun * 0.36 + dusk * 0.30 + night * 0.16);
        item.handle.material.uniforms.uOpacity.value = Math.min(0.96, item.baseOpacity * scaleOp);
      }
    }

    // 7f. 窗外阳光花絮微粒更新（零分配原地更新 Float32Array）
    tmpCol.copy(colPollenDay);
    if (dusk > 0.01) tmpCol.lerp(colPollenDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colPollenNight, night * 0.78);
    pollenMat.color.copy(tmpCol);
    pollenMat.opacity = Math.min(0.54, 0.24 + sun * 0.18 + dusk * 0.12 + night * 0.08);

    const posAttr = pollenGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.45;
    for (let i = 0; i < pollenCount; i++) {
      const i3 = i * 3;
      const ph = pollenPhase[i];
      let x = arr[i3] + (pollenVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (pollenVel[i3 + 1] + Math.cos(elapsed * 1.15 + ph) * 0.16) * safeDt;
      let z = arr[i3 + 2] + (pollenVel[i3 + 2] + Math.sin(elapsed * 0.7 + ph) * 0.08) * safeDt;

      if (x > 17.5) x = -17.5;
      else if (x < -17.5) x = 17.5;
      if (y < 0.3) y = 7.9;
      else if (y > 8.1) y = 0.4;
      if (z < -11.8) z = -6.7;
      else if (z > -6.65) z = -11.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 窗楣极轻柔光晕呼吸（严格克制不发白）
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.80);
    const glowBase = 0.035 + sun * 0.032 + dusk * 0.038 + night * 0.025 + lightning * 0.16;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 1.85 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.14, glowBase * (wg.isCenter ? 1.05 : 0.92) * breathe);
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
