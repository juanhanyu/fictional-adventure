/**
 * js/world3d/layers/water_class/far.js
 * Squad S6 远景层精修 — 阿斯拉 · 水系魔导教室（water_class）
 *
 * 严格零 import 约束：完全通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损探测 water_class.js 既有实体后墙、6 扇哥特彩窗、中央玫瑰圆窗与不透明穹顶壳：
 *    - 后墙精准开孔（6 扇 2.75×6.3m 哥特高窗 + 中央玫瑰圆窗 + 4 处上檐弧形高窗采光券），
 *      保留 1:1 无缝 UV 与深石窗洞内壁/外棂；
 *    - 彩窗与玫瑰窗可逆调整为清透半透琉璃，既保留钴蓝/冰霜彩窗韵味又清晰透出窗外水庭全景；
 *    - 不透明穹顶壳可逆升级为高起拱（y >= 8.70，绝不遮挡高窗与玫瑰窗）水波焦散琉璃采光穹顶；
 *    - dispose() 时通过 restorers 100% 还原基底所有可见性与材质属性。
 * 2. 挂载 assets/world3d/backdrops/water_class_far.webp 微弧全景画幅（fallbackType: 'academy'），
 *    全弧严格位于 z <= -11.81（后墙外侧零穿墙），高度与 Y 偏移精准对齐窗洞与穹顶，
 *    使窗外琉璃水庭瀑布、雪尖塔与蔚蓝水波穹顶在 hero 与 far 机位均清晰可赏。
 * 3. 窗外 3D 立体视差层：雪瓷水庭观景栏杆、反射水镜倒影池、冬日雪松/霜花树影（严禁亮粉）、
 *    上升水雾与水蓝×香槟金折射极光带，以及斜射入室的多层体积折射光尘（H.createSunbeamDustMotes）。
 */

const BACK_WALL_Z = -10.9;
const BACK_WALL_FRONT_Z = -10.62;

// 与 water_class.js 中 6 扇高耸蓝白哥特彩窗精确对齐（y = 4.80, w = 2.75, h = 5.40 => 窗台 2.10, 起拱 6.65, 拱尖 8.49）
const BACK_GOTHIC_WINDOWS = [
  { x: -21.2, y: 4.8, w: 2.75, h: 5.4, theme: 'frost', az: 0.14, main: false },
  { x: -13.2, y: 4.8, w: 2.75, h: 5.4, theme: 'frost', az: 0.16, main: true },
  { x: -8.4, y: 4.8, w: 2.75, h: 5.4, theme: 'cobalt', az: 0.1, main: true },
  { x: 8.4, y: 4.8, w: 2.75, h: 5.4, theme: 'cobalt', az: -0.1, main: true },
  { x: 13.2, y: 4.8, w: 2.75, h: 5.4, theme: 'frost', az: -0.16, main: true },
  { x: 21.2, y: 4.8, w: 2.75, h: 5.4, theme: 'cobalt', az: -0.14, main: false },
];

// 上檐（backCornice y=8.65 之上）四扇弧形琉璃高窗采光券，令 far 仰视机位直通蔚蓝水庭穹顶
const UPPER_LUNETTES = [
  { x: -13.2, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: -8.4, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: 8.4, y0: 8.98, halfW: 1.24, archR: 1.24 },
  { x: 13.2, y0: 8.98, halfW: 1.24, archR: 1.24 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'water_class_layer_far';

  // 记录对基底 built.group 的全部可逆修改，dispose() 时逆序 100% 还原
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      obj.visible = prevVisible;
    });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 探测 water_class.js 既有后墙、高窗玻璃、中央玫瑰窗与穹顶壳体
  // =========================================================================
  const found = {
    backWall: null,
    vaultShell: null,
    topCap: null,
    gothicPanes: [],
    rosePane: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 实体后墙 BoxGeometry(55, 12.2, 0.6) at (0, 6.1, -10.9)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 55) < 0.2 &&
        Math.abs((params.height || 0) - 12.2) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.35
      ) {
        found.backWall = obj;
        return;
      }

      // 哥特弧形穹顶壳 CylinderGeometry(11.4, 11.4, 55, ...) at (0, 0.35, -1.5)
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((params.radiusTop || 0) - 11.4) < 0.2 &&
        Math.abs((params.height || 0) - 55) < 0.5 &&
        Math.abs(tmpWorld.y - 0.35) < 0.3
      ) {
        found.vaultShell = obj;
        return;
      }

      // 顶部平封背板 PlaneGeometry(56, 22) at (0, 11.78, -1.2)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 56) < 0.5 &&
        Math.abs((params.height || 0) - 22) < 0.5 &&
        Math.abs(tmpWorld.y - 11.78) < 0.3
      ) {
        found.topCap = obj;
        return;
      }

      // 6 扇哥特彩窗玻璃（支持 ShapeGeometry 尖拱玻璃与显式 isGothicWindowPane 标记，彻底修复外景被遮死问题）
      if (
        (obj.userData && obj.userData.isGothicWindowPane) ||
        (
          (gType === 'ShapeGeometry' || gType === 'PlaneGeometry') &&
          obj.material &&
          obj.material.isMeshStandardMaterial &&
          obj.material.emissiveMap &&
          Math.abs(tmpWorld.z - (-10.52)) < 0.45 &&
          tmpWorld.y > 1.8 &&
          tmpWorld.y < 8.5
        )
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 后墙中央玫瑰圆窗 CircleGeometry(1.01, 64) at (0, 7.92, -10.38)
      if (
        (obj.userData && obj.userData.isRoseWindowPane) ||
        (
          gType === 'CircleGeometry' &&
          Math.abs((params.radius || 0) - 1.02) < 0.12 &&
          obj.material &&
          obj.material.isMeshStandardMaterial &&
          obj.material.emissiveMap &&
          Math.abs(tmpWorld.y - 7.92) < 0.35 &&
          Math.abs(tmpWorld.z - (-10.38)) < 0.4
        )
      ) {
        found.rosePane = obj;
      }
    });
  }

  // 共享深窗洞与琉璃穹顶材质（全部纳入 tracker 管理）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));

  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c271,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const lunetteGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5ba8f6,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.20,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  // 1a. 无损替换实体后墙为精准开孔石墙（6 扇高窗 + 中央玫瑰窗 + 4 扇上檐琉璃采光券）
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -27.5;
    const wallW = 55.0;
    const wallMinY = 0.0;
    const wallH = 12.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY);
    wallShape.lineTo(wallMinX + wallW, wallMinY + wallH);
    wallShape.lineTo(wallMinX, wallMinY + wallH);
    wallShape.closePath();

    const revealDepth = 0.64;
    const revealCenterZ = BACK_WALL_Z - 0.02;
    const revealThick = 0.09;

    // 6 扇主/副哥特高窗尖拱开孔（精准对齐 H.createGothicWindow 尖拱内框，零露缝且完整透出窗外水庭全景）
    for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
      const ws = BACK_GOTHIC_WINDOWS[i];
      const x0 = ws.x - ws.w * 0.5 + 0.04;
      const x1 = ws.x + ws.w * 0.5 - 0.04;
      const y0 = 2.12;
      const springY = 6.64;
      const apexY = 8.42;
      const ctrlY = springY + (apexY - springY) * 0.62;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, springY);
      hole.quadraticCurveTo(x0, ctrlY, ws.x, apexY);
      hole.quadraticCurveTo(x1, ctrlY, x1, springY);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      const openW = x1 - x0;
      const straightH = springY - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, straightH + 0.1, revealDepth));
      const botGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.44, (y0 + springY) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.44, (y0 + springY) * 0.5, revealCenterZ);
      const botRev = new THREE.Mesh(botGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.44, revealCenterZ);

      // 窗洞深处哥特外石棂与香槟金横档，强化前后双层景深视差
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, apexY - y0 - 0.12, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + apexY) * 0.5 - 0.04, BACK_WALL_Z - 0.24);

      const transomY1 = y0 + straightH * 0.48;
      const transomY2 = springY - 0.04;
      const outerBar1 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerBar1.position.set(ws.x, transomY1, BACK_WALL_Z - 0.24);
      const outerBar2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.075)),
        revealStoneMat
      );
      outerBar2.position.set(ws.x, transomY2, BACK_WALL_Z - 0.24);
      const goldFillet = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.026, 0.085)),
        revealGoldMat
      );
      goldFillet.position.set(ws.x, transomY2, BACK_WALL_Z - 0.21);

      group.add(leftRev, rightRev, botRev, outerMullion, outerBar1, outerBar2, goldFillet);
    }

    // 中央玫瑰圆窗开孔 (0, 7.92, r=0.96) + 深度圆石套筒
    const roseHole = new THREE.Path();
    roseHole.absarc(0, 7.92, 0.96, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    const roseBarrelGeo = tracker.geo(new THREE.CylinderGeometry(0.99, 0.99, revealDepth, 28, 1, true));
    roseBarrelGeo.rotateX(Math.PI * 0.5);
    const roseBarrel = new THREE.Mesh(roseBarrelGeo, revealStoneMat);
    roseBarrel.position.set(0, 7.92, revealCenterZ);
    const roseOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.055, 8, 28)), revealGoldMat);
    roseOuterRim.position.set(0, 7.92, BACK_WALL_Z - 0.26);
    group.add(roseBarrel, roseOuterRim);

    // 上檐 4 扇弧形琉璃高窗采光券（y = 8.98..10.22），打通高挑琉璃穹顶外景视野
    for (let i = 0; i < UPPER_LUNETTES.length; i++) {
      const lu = UPPER_LUNETTES[i];
      const lHole = new THREE.Path();
      lHole.moveTo(lu.x - lu.halfW, lu.y0);
      lHole.absarc(lu.x, lu.y0, lu.archR, Math.PI, 0, true);
      lHole.lineTo(lu.x - lu.halfW, lu.y0);
      lHole.closePath();
      wallShape.holes.push(lHole);

      // 拱券石框与微光琉璃膜
      const archRim = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(lu.archR + 0.04, 0.085, 8, 24, Math.PI)),
        revealStoneMat
      );
      archRim.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z + 0.05);
      const archGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(lu.archR - 0.04, 0.025, 6, 24, Math.PI)),
        revealGoldMat
      );
      archGold.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z + 0.07);
      const lGlass = new THREE.Mesh(
        tracker.geo(new THREE.CircleGeometry(lu.archR, 20, 0, Math.PI)),
        lunetteGlassMat
      );
      lGlass.position.set(lu.x, lu.y0, BACK_WALL_FRONT_Z - 0.04);
      // 三道放射窗肋
      for (let s = 1; s <= 3; s++) {
        const ang = (s / 4) * Math.PI;
        const spoke = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.042, lu.archR * 0.98, 0.08)),
          revealStoneMat
        );
        spoke.position.set(
          lu.x + Math.cos(ang) * (lu.archR * 0.49),
          lu.y0 + Math.sin(ang) * (lu.archR * 0.49),
          BACK_WALL_FRONT_Z + 0.02
        );
        spoke.rotation.z = ang - Math.PI * 0.5;
        group.add(spoke);
      }
      group.add(archRim, archGold, lGlass);
    }

    const perfWallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(perfWallGeo, wallMinX, wallW, wallMinY, wallH);
    // 复用基底后墙原材质（绝不交给 tracker.mat，避免提前销毁 water_class.js 的共享材质）
    const perfWallMesh = new THREE.Mesh(perfWallGeo, found.backWall.material);
    perfWallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    perfWallMesh.receiveShadow = true;
    group.add(perfWallMesh);
  }

  // 1b. 保留 6 扇大彩窗与中央玫瑰窗的大教堂级宝石高饱和度与深铅条清晰对比度（严防窗外亮景冲白漂白，100% 可逆还原）
  const translucentGlassMats = [];
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const mat = found.gothicPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      emissiveIntensity: mat.emissiveIntensity,
      colorHex: mat.color ? mat.color.getHex() : null,
      emissiveHex: mat.emissive ? mat.emissive.getHex() : null,
    };
    mat.transparent = true;
    mat.opacity = 0.80;
    mat.depthWrite = false;
    if (mat.color) mat.color.setHex(0xc0d6ff);
    if (mat.emissive) mat.emissive.setHex(0x6f98ff);
    mat.emissiveIntensity = Math.min(0.92, Math.max(0.72, prev.emissiveIntensity || 0.82));
    mat.needsUpdate = true;
    translucentGlassMats.push({ mat, baseOp: 0.80, minEmissive: 0.72, maxEmissive: 0.92 });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.emissiveIntensity = prev.emissiveIntensity;
      if (mat.color && prev.colorHex !== null) mat.color.setHex(prev.colorHex);
      if (mat.emissive && prev.emissiveHex !== null) mat.emissive.setHex(prev.emissiveHex);
      mat.needsUpdate = true;
    });
  }
  if (found.rosePane && found.rosePane.material) {
    const rMat = found.rosePane.material;
    const prev = {
      transparent: rMat.transparent,
      opacity: rMat.opacity,
      depthWrite: rMat.depthWrite,
      emissiveIntensity: rMat.emissiveIntensity,
      colorHex: rMat.color ? rMat.color.getHex() : null,
      emissiveHex: rMat.emissive ? rMat.emissive.getHex() : null,
    };
    rMat.transparent = true;
    rMat.opacity = 0.84;
    rMat.depthWrite = false;
    if (rMat.color) rMat.color.setHex(0xc2d4ff);
    if (rMat.emissive) rMat.emissive.setHex(0x7694ff);
    rMat.emissiveIntensity = Math.min(0.90, Math.max(0.72, prev.emissiveIntensity || 0.80));
    rMat.needsUpdate = true;
    translucentGlassMats.push({ mat: rMat, baseOp: 0.84, minEmissive: 0.72, maxEmissive: 0.90 });
    restorers.push(() => {
      rMat.transparent = prev.transparent;
      rMat.opacity = prev.opacity;
      rMat.depthWrite = prev.depthWrite;
      rMat.emissiveIntensity = prev.emissiveIntensity;
      if (rMat.color && prev.colorHex !== null) rMat.color.setHex(prev.colorHex);
      if (rMat.emissive && prev.emissiveHex !== null) rMat.emissive.setHex(prev.emissiveHex);
      rMat.needsUpdate = true;
    });
  }

  // 1c. 可逆替换不透明灰蓝穹顶壳为水系琉璃采光穹顶（起拱线抬升至 y >= 8.70，100% 释放高窗与玫瑰窗上部）
  const vaultSkylightMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uSkyTop: { value: new THREE.Color(0x0c4e8a) },
      uSkyEdge: { value: new THREE.Color(0x4cb0e8) },
      uCausticCol: { value: new THREE.Color(0xaee6ff) },
      uOpacity: { value: 0.50 },
      uLightning: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyEdge;
      uniform vec3 uCausticCol;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        // 琉璃穹顶克制流动水波焦散折射网络（零烧白死白）
        vec2 p = vWorldPos.xz * 0.24;
        float w1 = sin(p.x * 3.1 + uTime * 0.42 + sin(p.y * 2.5 - uTime * 0.34));
        float w2 = cos(p.y * 3.4 - uTime * 0.38 + cos(p.x * 2.6 + uTime * 0.29));
        float caustic = pow(max(0.0, 1.0 - abs(w1 + w2) * 0.48), 3.4);

        // 精细窗格菱纹线脚（淡金/雪白玻璃肋影）
        vec2 grid = abs(fract(vec2(vWorldPos.x * 0.35, vWorldPos.z * 0.42)) - 0.5);
        float muntin = smoothstep(0.455, 0.495, max(grid.x, grid.y));

        float zenith = smoothstep(8.7, 11.9, vWorldPos.y);
        vec3 col = mix(uSkyEdge, uSkyTop, zenith * 0.76);
        col += uCausticCol * caustic * 0.26;
        col = mix(col, vec3(0.86, 0.92, 0.98), muntin * 0.36);
        col += vec3(0.75, 0.88, 1.0) * uLightning * 0.42;

        float alpha = clamp(uOpacity + caustic * 0.14 + muntin * 0.20, 0.28, 0.84);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const skyZenithMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x3895d3,
    side: THREE.DoubleSide,
  }));

  if (found.vaultShell) {
    hideTemporarily(found.vaultShell);
    if (found.topCap) hideTemporarily(found.topCap);

    // 精确拱跨几何：R = 20.42m、圆心 y = -7.82、z = -1.5，theta ∈ [PI/2 - 0.463, PI/2 + 0.463]：
    // - 后缘严丝合缝落于 (z = -10.62, y = 10.45)，严格高于 6 扇高窗、玫瑰窗与 4 扇上檐采光券；
    // - 穹顶冠顶 y = 12.60，稳居既有 7 道哥特石肋与纵脊梁 (y = 11.52) 之上零穿模；
    // - 前缘落于 (z = +7.62, y = 10.45)，完整覆盖前景石拱廊顶部零露缝。
    const vaultR = 20.42;
    const vaultCy = -7.82;
    const halfArc = 0.463;
    const crystalVaultGeo = tracker.geo(
      new THREE.CylinderGeometry(vaultR, vaultR, 55, 28, 1, true, Math.PI * 0.5 - halfArc, halfArc * 2)
    );
    const crystalVault = new THREE.Mesh(crystalVaultGeo, vaultSkylightMat);
    crystalVault.rotation.z = Math.PI * 0.5;
    crystalVault.position.set(0, vaultCy, -1.5);
    group.add(crystalVault);

    // 穹顶纵向 4 道雪瓷金边采光桁条（与既有 7 道横向石肋构成玻璃花房穹顶骨架）
    const purlinOffsets = [-0.34, -0.16, 0.16, 0.34];
    const purlinGeo = tracker.geo(new THREE.BoxGeometry(54.5, 0.16, 0.18));
    const purlinGoldGeo = tracker.geo(new THREE.BoxGeometry(54.5, 0.04, 0.22));
    for (let i = 0; i < purlinOffsets.length; i++) {
      const th = Math.PI * 0.5 + purlinOffsets[i];
      const py = vaultCy + (vaultR - 0.12) * Math.sin(th);
      const pz = -1.5 + (vaultR - 0.12) * Math.cos(th);
      const beam = new THREE.Mesh(purlinGeo, revealStoneMat);
      beam.position.set(0, py, pz);
      beam.rotation.x = th - Math.PI * 0.5;
      const gStrip = new THREE.Mesh(purlinGoldGeo, revealGoldMat);
      gStrip.position.set(0, py - 0.06, pz);
      gStrip.rotation.x = th - Math.PI * 0.5;
      group.add(beam, gStrip);
    }

    // 高空天顶背罩（y = 13.8），杜绝任何极端仰角穿帮露黑
    const skyCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(78, 36)), skyZenithMat);
    skyCap.rotation.x = Math.PI * 0.5;
    skyCap.position.set(0, 13.8, -4.5);
    group.add(skyCap);
  }

  // =========================================================================
  // 2. 窗外琉璃水庭全景弧幕（assets/world3d/backdrops/water_class_far.webp）
  //    几何校核：width=84, curveRadius=118 => thetaMax=0.3559 rad =>
  //    deltaZ = (1 - cos(0.3559))*118 = 7.39m；中心置于 z = -19.2 =>
  //    弧端最前处 z = -11.81 < BACK_WALL_Z - 0.6 (-11.5)，全幅零穿墙、零漏边。
  //    Y 高度校核：height=24, centerY=7.2 => y ∈ [-4.8, +19.2]，
  //    水庭湖面与瀑布(v=0.41..0.68) 精准对齐 y = 5.0..11.5m，在 hero 与 far 机位皆清晰可赏！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/water_class_far.webp',
    fallbackType: 'academy',
    width: 84,
    height: 24,
    curveRadius: 118,
    fog: true,
    opacity: 1.0,
    tint: 0xeaf4ff,
    edgeFade: false,
    emissiveIntensity: 0.42,
    parallax: 0.12,
    segsX: 44,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 7.2, -19.2);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 窗外中远景 3D 立体水庭景深层（z ∈ [-16.2, -12.4]，高度严格低于高窗中线，赋予真实 HD-2D 视差）
  // =========================================================================
  const extCourtyard = new THREE.Group();
  extCourtyard.name = 'water_class_exterior_courtyard_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3eefb,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c574,
    roughness: 0.3,
    metalness: 0.85,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a8,
  }));

  // 3a. 窗外雪瓷水庭观景露台与雕花石栏（z = -12.85，紧贴窗外不遮挡瀑布主体）
  const extDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(50, 0.36, 2.2)), extMarbleMat);
  extDeck.position.set(0, 1.52, -12.45);
  const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49.5, 0.14, 0.24)), extMarbleMat);
  railCap.position.set(0, 2.62, -13.15);
  const railBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(49.5, 0.18, 0.26)), extMarbleMat);
  railBase.position.set(0, 1.76, -13.15);
  extCourtyard.add(extDeck, railCap, railBase);

  // InstancedMesh 批量排布露台雪瓷细柱（单 Draw Call）
  const balXs = [];
  for (let bx = -23.2; bx <= 23.21; bx += 0.86) balXs.push(bx);
  const balGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.064, 0.78, 7));
  const balInst = new THREE.InstancedMesh(balGeo, extMarbleMat, balXs.length);
  const balDummy = new THREE.Object3D();
  for (let i = 0; i < balXs.length; i++) {
    balDummy.position.set(balXs[i], 2.2, -13.15);
    balDummy.updateMatrix();
    balInst.setMatrixAt(i, balDummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  extCourtyard.add(balInst);

  // 露台石墩与柔和暖金水晶庭灯（窗外冷蓝水庭中的温暖远景点缀）
  const extLampHalos = [];
  const pierXs = [-21.2, -15.8, -10.8, -5.8, 5.8, 10.8, 15.8, 21.2];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.38, 1.25, 0.38));
  const orbGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 1));
  const finRingGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.025, 6, 14));
  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const pMesh = new THREE.Mesh(pierGeo, extMarbleMat);
    pMesh.position.set(px, 2.26, -13.15);
    const ring = new THREE.Mesh(finRingGeo, extGoldMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(px, 2.9, -13.15);
    const orb = new THREE.Mesh(orbGeo, extLampCoreMat);
    orb.position.set(px, 3.08, -13.15);
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffe09a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(px, 3.1, -13.1);
    halo.scale.set(1.9, 1.9, 1);
    extLampHalos.push(hMat);
    extCourtyard.add(pMesh, ring, orb, halo);
  }

  // 3b. 窗外琉璃水庭反射水镜水面（z = -15.3, y = 1.65，粼粼水波倒映学院塔尖）
  const extPoolMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaterDeep: { value: new THREE.Color(0x0c4c82) },
      uWaterLight: { value: new THREE.Color(0x7be0ff) },
      uGlint: { value: 0.65 },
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
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterLight;
      uniform float uGlint;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 38.0 + uTime * 1.6 + sin(vUv.y * 16.0 - uTime * 1.1));
        float w2 = cos(vUv.x * 54.0 - uTime * 2.1 + vUv.y * 22.0);
        float shimmer = pow(max(0.0, (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5), 3.0);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                       * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        vec3 col = mix(uWaterDeep, uWaterLight, 0.38 + shimmer * 0.62);
        col += vec3(0.85, 0.97, 1.0) * shimmer * uGlint;
        gl_FragColor = vec4(col, edgeFade * 0.78);
      }
    `,
  }));
  const extPoolGeo = tracker.geo(new THREE.PlaneGeometry(54, 4.4));
  extPoolGeo.rotateX(-Math.PI * 0.5);
  const extPool = new THREE.Mesh(extPoolGeo, extPoolMat);
  extPool.position.set(0, 1.68, -15.35);
  extCourtyard.add(extPool);

  // 3c. 窗外冬日雪松与霜白花枝剪影（使用高精 createLayeredFoliageCluster，严守雪瓷冷调配色，避让窗心主景）
  const extFoliage = [];
  const extTreeSpecs = [
    { x: -16.8, y: 2.2, z: -14.6, variant: 'canopy', style: 'snowPine', w: 3.4, h: 3.8, col: 0xdff2ff, seed: 41 },
    { x: -10.8, y: 2.0, z: -14.8, variant: 'bush', style: 'frostBloom', w: 2.4, h: 2.0, col: 0xeaf6ff, seed: 53 },
    { x: 10.8, y: 2.0, z: -14.8, variant: 'bush', style: 'frostBloom', w: 2.4, h: 2.0, col: 0xeaf6ff, seed: 67 },
    { x: 16.8, y: 2.2, z: -14.6, variant: 'canopy', style: 'snowPine', w: 3.4, h: 3.8, col: 0xdff2ff, seed: 79 },
  ];
  for (let i = 0; i < extTreeSpecs.length; i++) {
    const ts = extTreeSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: ts.variant,
      style: ts.style,
      width: ts.w,
      height: ts.h,
      depth: 1.8,
      layers: isSoftware ? 4 : 6,
      color: ts.col,
      swayAmp: 0.032,
      withShadow: false,
      seed: ts.seed,
    });
    cl.position.set(ts.x, ts.y, ts.z);
    extCourtyard.add(cl);
    extFoliage.push(cl);
  }
  group.add(extCourtyard);

  // =========================================================================
  // 4. 窗外琉璃水庭薄雾 & 水蓝极光折射光带（z = -15.9，柔和动态折射呼应昼夜与雷电）
  // =========================================================================
  const aquaAuroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x9be2ff) },
      uAuroraA: { value: new THREE.Color(0x38bdf8) },
      uAuroraB: { value: new THREE.Color(0xffe9a8) },
      uMistAlpha: { value: 0.16 },
      uAuroraAlpha: { value: 0.22 },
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
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform float uMistAlpha;
      uniform float uAuroraAlpha;
      uniform float uLightning;
      varying vec2 vUv;

      void main() {
        // 下半水庭蒸腾清雾
        float mistWave = 0.65 + 0.35 * sin(vUv.x * 14.0 + uTime * 0.45 + sin(vUv.y * 6.0 - uTime * 0.25));
        float mistBand = smoothstep(0.58, 0.08, vUv.y) * smoothstep(0.0, 0.12, vUv.y) * mistWave;

        // 上半水蓝×香槟金折射极光光带
        float ribbon1 = exp(-pow((vUv.y - 0.72 - sin(vUv.x * 6.5 + uTime * 0.36) * 0.085) * 9.5, 2.0));
        float ribbon2 = exp(-pow((vUv.y - 0.56 - cos(vUv.x * 8.2 - uTime * 0.42) * 0.065) * 11.0, 2.0));
        float shimmer = 0.65 + 0.35 * sin(vUv.x * 26.0 - uTime * 1.15);

        vec3 col = uMistColor * mistBand * uMistAlpha
                 + mix(uAuroraA, uAuroraB, ribbon2 * 0.58 + 0.18) * (ribbon1 * 0.72 + ribbon2 * 0.52) * shimmer * uAuroraAlpha;
        col += vec3(0.75, 0.92, 1.0) * uLightning * 0.45;

        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float alpha = clamp((mistBand * uMistAlpha + (ribbon1 + ribbon2) * shimmer * uAuroraAlpha + uLightning * 0.25) * edgeX, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const aquaAuroraPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 15.5)), aquaAuroraMat);
  aquaAuroraPlane.position.set(0, 7.6, -15.95);
  group.add(aquaAuroraPlane);

  // =========================================================================
  // 5. R7 沿高窗与玫瑰穹顶斜射的水蓝×香槟金体积折射光尘（H.createSunbeamDustMotes）
  // =========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 5a. 4 扇主哥特高窗斜射入室的极轻柔圆形水珠光尘微粒（零六角星芒、绝不泛白雾）
  for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
    const ws = BACK_GOTHIC_WINDOWS[i];
    if (!ws.main) continue;
    const colors = ws.theme === 'frost'
      ? [0x7dd3fc, 0xbae6fd, 0xffe9a8, 0x60a5fa]
      : [0x60a5fa, 0xf7e3b2, 0x7dd3fc, 0x93c5fd];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(36 * densityScale),
      width: ws.w * 1.08,
      height: 5.8,
      depth: 3.4,
      colors,
      size: 15,
      opacity: 0.36,
      speed: 0.22,
      seed: 401 + i * 37,
    });
    bm.group.position.set(ws.x + Math.sin(ws.az) * 1.5, 4.65, -7.85);
    bm.group.rotation.set(0.42, 0, ws.az);
    group.add(bm.group);
    moteHandles.push({ handle: bm, baseOpacity: 0.36, kind: 'interior' });
  }

  // 5b. 中央玫瑰圆窗倾泻至悬浮水球池上方的轻透微光水尘
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(34 * densityScale),
    width: 2.9,
    height: 5.4,
    depth: 3.2,
    colors: [0xf7e3b2, 0xbae6fd, 0x7dd3fc, 0x93c5fd],
    size: 15,
    opacity: 0.34,
    speed: 0.20,
    seed: 613,
  });
  roseMotes.group.position.set(0, 5.45, -7.35);
  roseMotes.group.rotation.set(0.38, 0, 0);
  group.add(roseMotes.group);
  moteHandles.push({ handle: roseMotes, baseOpacity: 0.34, kind: 'interior' });

  // 5c. 窗外琉璃水庭轻盈漂浮的水雾星露微光粒子（z = -14.3，严格窗外）
  const extDewMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(72 * densityScale),
    width: 48,
    height: 9.2,
    depth: 3.2,
    colors: [0xbae6fd, 0x7dd3fc, 0xf7e3b2, 0x93c5fd],
    size: 18,
    opacity: 0.44,
    speed: 0.18,
    seed: 733,
  });
  extDewMotes.group.position.set(0, 6.4, -14.3);
  group.add(extDewMotes.group);
  moteHandles.push({ handle: extDewMotes, baseOpacity: 0.44, kind: 'exterior' });

  // 5d. 窗洞与玫瑰窗超克制微晕（<= 0.018，彻底杜绝加色白雾遮盖彩窗深铅条）
  const winGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < BACK_GOTHIC_WINDOWS.length; i++) {
    const ws = BACK_GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: ws.theme === 'frost' ? 0x78c4f8 : 0x5c9cf5,
      transparent: true,
      opacity: 0.015,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y + 0.15, BACK_WALL_FRONT_Z - 0.24);
    sp.scale.set(ws.w * 0.96, ws.h * 0.72, 1);
    group.add(sp);
    winGlows.push({ mat: spMat, phase: i * 1.15, mult: 1.0 });
  }
  const roseGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7cb8f8,
    transparent: true,
    opacity: 0.016,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const roseGlow = new THREE.Sprite(roseGlowMat);
  roseGlow.position.set(0, 7.92, BACK_WALL_FRONT_Z - 0.18);
  roseGlow.scale.set(2.1, 2.1, 1);
  group.add(roseGlow);
  winGlows.push({ mat: roseGlowMat, phase: 6.4, mult: 1.08 });

  // =========================================================================
  // 6. 零 GC 预分配调色 scratch 与帧更新（dawn / dusk / night / storm-lightning 全响应）
  // =========================================================================
  const colSkyTopDay = new THREE.Color(0x0d6fa8);
  const colSkyTopDusk = new THREE.Color(0x3a4288);
  const colSkyTopNight = new THREE.Color(0x0b204d);

  const colSkyEdgeDay = new THREE.Color(0x6ad4f8);
  const colSkyEdgeDusk = new THREE.Color(0xf4b68c);
  const colSkyEdgeNight = new THREE.Color(0x2864b4);

  const colZenithDay = new THREE.Color(0x47a8e0);
  const colZenithDusk = new THREE.Color(0x524c8c);
  const colZenithNight = new THREE.Color(0x0c1e42);

  const colMistDay = new THREE.Color(0x9be2ff);
  const colMistDusk = new THREE.Color(0xf6bfa0);
  const colMistNight = new THREE.Color(0x467ed4);

  const colAuroraDayA = new THREE.Color(0x38bdf8);
  const colAuroraDayB = new THREE.Color(0xffe9a8);
  const colAuroraDuskA = new THREE.Color(0x7dd3fc);
  const colAuroraDuskB = new THREE.Color(0xffbd80);
  const colAuroraNightA = new THREE.Color(0x38bdf8);
  const colAuroraNightB = new THREE.Color(0xa5f3fc);

  const colWinDay = new THREE.Color(0xc8f0ff);
  const colWinDusk = new THREE.Color(0xffd2a4);
  const colWinNight = new THREE.Color(0x7dd3fc);

  const colBackdropEm = new THREE.Color(0xeef7ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const t = typeof elapsed === 'number' ? elapsed : 0;
    const e = env || {};
    const sun = e.sunFactor !== undefined ? e.sunFactor : 0.85;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 6a. 窗外全景弧幕视差与昼夜亮度联动
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(t, e, camX);
    if (backdrop.material) {
      backdrop.material.emissive.copy(colBackdropEm);
      backdrop.material.emissiveIntensity = Math.min(
        0.68,
        0.34 + sun * 0.14 + dusk * 0.10 + night * 0.08 + lightning * 0.24
      );
    }

    // 6b. 琉璃采光穹顶水波焦散与天顶色温同步
    vaultSkylightMat.uniforms.uTime.value = t;
    vaultSkylightMat.uniforms.uLightning.value = lightning;
    tmpCol.copy(colSkyTopDay);
    if (dusk > 0.01) tmpCol.lerp(colSkyTopDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colSkyTopNight, night * 0.85);
    vaultSkylightMat.uniforms.uSkyTop.value.copy(tmpCol);

    tmpCol.copy(colSkyEdgeDay);
    if (dusk > 0.01) tmpCol.lerp(colSkyEdgeDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colSkyEdgeNight, night * 0.82);
    vaultSkylightMat.uniforms.uSkyEdge.value.copy(tmpCol);
    vaultSkylightMat.uniforms.uOpacity.value = 0.44 + night * 0.16 + fog * 0.08;

    tmpCol.copy(colZenithDay);
    if (dusk > 0.01) tmpCol.lerp(colZenithDusk, dusk * 0.74);
    if (night > 0.01) tmpCol.lerp(colZenithNight, night * 0.88);
    skyZenithMat.color.copy(tmpCol);

    // 6c. 保持高窗与玫瑰窗高饱和大教堂宝石质感与深铅条对比，锁定自发光区间 0.72–0.92 杜绝白爆
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const gm = translucentGlassMats[i];
      gm.mat.opacity = Math.min(0.90, gm.baseOp + night * 0.05 + dusk * 0.03);
      if (typeof gm.mat.emissiveIntensity === 'number') {
        gm.mat.emissiveIntensity = Math.min(gm.maxEmissive, Math.max(gm.minEmissive, gm.mat.emissiveIntensity));
      }
    }
    lunetteGlassMat.emissiveIntensity = Math.min(
      0.34,
      0.12 + sun * 0.08 + dusk * 0.06 + night * 0.06 + lightning * 0.12
    );

    // 6d. 窗外水庭倒影池、露台暖灯与冬日雪松微风摆动
    extPoolMat.uniforms.uTime.value = t;
    extPoolMat.uniforms.uGlint.value = 0.55 + sun * 0.35 + dusk * 0.2 + night * 0.25 + lightning * 0.6;

    const lampLv = 0.28 + dusk * 0.5 + night * 0.62 + fog * 0.16;
    for (let i = 0; i < extLampHalos.length; i++) {
      const fl = 0.92 + 0.08 * Math.sin(t * 4.8 + i * 1.6);
      extLampHalos[i].opacity = Math.min(0.88, lampLv * fl);
    }

    for (let i = 0; i < extFoliage.length; i++) {
      extFoliage[i].update(t + i * 0.7, e);
    }

    // 6e. 窗外水雾与水蓝极光折射光带
    aquaAuroraMat.uniforms.uTime.value = t;
    aquaAuroraMat.uniforms.uLightning.value = lightning;

    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    aquaAuroraMat.uniforms.uMistColor.value.copy(tmpCol);
    aquaAuroraMat.uniforms.uMistAlpha.value = 0.14 + fog * 0.24 + dusk * 0.06 + night * 0.08;

    tmpCol.copy(colAuroraDayA);
    if (dusk > 0.01) tmpCol.lerp(colAuroraDuskA, dusk * 0.6);
    if (night > 0.01) tmpCol.lerp(colAuroraNightA, night * 0.7);
    aquaAuroraMat.uniforms.uAuroraA.value.copy(tmpCol);

    tmpCol.copy(colAuroraDayB);
    if (dusk > 0.01) tmpCol.lerp(colAuroraDuskB, dusk * 0.7);
    if (night > 0.01) tmpCol.lerp(colAuroraNightB, night * 0.78);
    aquaAuroraMat.uniforms.uAuroraB.value.copy(tmpCol);
    aquaAuroraMat.uniforms.uAuroraAlpha.value = 0.18 + sun * 0.08 + dusk * 0.12 + night * 0.16;

    // 6f. 室内外体积折射光尘（H.createSunbeamDustMotes）与窗洞晕光呼吸
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, t, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        if (item.kind === 'exterior') {
          item.handle.material.uniforms.uOpacity.value =
            Math.min(0.95, item.baseOpacity * (0.72 + sun * 0.2 + dusk * 0.25 + night * 0.36));
        }
      }
    }

    tmpCol.copy(colWinDay);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.68);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.75);
    const glowBase = 0.012 + sun * 0.006 + dusk * 0.006 + night * 0.005 + lightning * 0.025;
    for (let i = 0; i < winGlows.length; i++) {
      const wg = winGlows[i];
      const pulse = 0.92 + 0.08 * Math.sin(t * 1.95 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.032, glowBase * (wg.mult || 1.0) * pulse);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try {
        restorers[i]();
      } catch (_) {}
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
