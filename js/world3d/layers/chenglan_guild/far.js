/**
 * js/world3d/layers/chenglan_guild/far.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）远景与透窗深景层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损可逆高窗透景改造：隐藏被实心后墙遮挡的 backUpper 盒体，替换为带 3 扇精确半圆拱窗洞的
 *    同 UV 半木白灰墙面 + 0.48m 深石木窗洞内衬、拱券筒壁与双层外窗格，并将假窗面转为清透半透窗璃
 *    （dispose() 100% 恢复原后墙可见性与原窗璃材质属性）。
 * 2. 窗外全景微弧画幅 assets/world3d/backdrops/chenglan_guild_far.webp（严守全弧 z < -10.2，
 *    远离后墙 z = -6.38 绝不穿墙），联动澄岚江南水巷温润粉墙黛瓦与远山晨暮光影。
 * 3. 窗外中远景 3D 澄岚水巷飞檐黛瓦、暖灯河街木阁与苍翠冷松剪影（z ∈ [-9.6, -7.6]），赋予横移真实视差。
 * 4. 沿 3 扇高拱窗斜射入厅的丁达尔微尘光束（H.createSunbeamDustMotes）、高窗冷暖折射晕光与窗外轻盈飘尘
 *    （零新增 PointLight，零每帧 GC）。
 */

const BACK_WALL_FRONT_Z = -5.98;
const BACK_WALL_CENTER_Z = -6.18;

// 与 chenglan_guild.js 3 扇高拱格子窗完全对齐（wx: -12.9, -2.4, +7.9; y: 7.65）
const HIGH_ARCH_WINDOWS = [
  { x: -12.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.14, shiftX: 1.05 },
  { x: -2.4, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.05, shiftX: 0.38 },
  { x: 7.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: 0.12, shiftX: -0.85 },
];

export function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.8, maxX: 10.8 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_far';

  // dispose() 100% 恢复 chenglan_guild.js 原墙体可见性与原窗璃材质
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测后墙上段 backUpper 与 3 扇高拱窗玻璃，执行无损可逆开孔与半透琉璃化
  // ---------------------------------------------------------------------------
  const found = {
    backUpper: null,
    windowMats: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const seenMats = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位后墙上段 half-timber 白灰墙 BoxGeometry(36.4, 8.2, 0.4) @ (0, 6.85, -6.18)
      if (
        !found.backUpper &&
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 36.4) < 0.2 &&
        Math.abs((params.height || 0) - 8.2) < 0.2 &&
        Math.abs(tmpWorld.y - 6.85) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_CENTER_Z) < 0.2
      ) {
        found.backUpper = obj;
        return;
      }

      // 定位 3 扇高拱窗的矩形主窗面与半圆拱玻璃面（共享每窗的 paneMat）
      if (
        (gType === 'PlaneGeometry' || gType === 'CircleGeometry') &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 6.5 &&
        Math.abs(tmpWorld.z - (-5.92)) < 0.28
      ) {
        if (!seenMats.has(obj.material)) {
          seenMats.add(obj.material);
          found.windowMats.push(obj.material);
        }
      }
    });
  }

  // PBR 窗洞内衬石木材质（共享 bumps/roughness 不入 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const revealPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    bumpMap: plasterBump || ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c9286,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const outerTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2517,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const outerIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.44,
    metalness: 0.82,
  }));
  // 淡冰蓝晨雾高窗渐变贴图（顶部晨雾蓝 #8CB9DE -> 中部冰雾蓝 #B8D9EE -> 下缘柔雾白蓝 #DBE7EE，防顶部高窗纯白烧穿！）
  let highWinFrostGradTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const wc = document.createElement('canvas');
    wc.width = 256;
    wc.height = 256;
    const wg = wc.getContext('2d');
    if (wg) {
      const grad = wg.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#85b5dc');
      grad.addColorStop(0.42, '#add0ea');
      grad.addColorStop(0.78, '#cae1f1');
      grad.addColorStop(1.0, '#dce6ec');
      wg.fillStyle = grad;
      wg.fillRect(0, 0, 256, 256);
      // 细微晨雾水汽斑纹与窗格暗框压边
      for (let i = 0; i < 14; i++) {
        const mx = (i * 59 + 24) % 256;
        const my = (i * 43 + 30) % 256;
        const rg = wg.createRadialGradient(mx, my, 4, mx, my, 42);
        rg.addColorStop(0, i % 2 === 0 ? 'rgba(214,236,250,0.22)' : 'rgba(110,162,206,0.18)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        wg.fillStyle = rg;
        wg.beginPath(); wg.arc(mx, my, 42, 0, Math.PI * 2); wg.fill();
      }
      wg.strokeStyle = 'rgba(46,32,22,0.32)';
      wg.lineWidth = 6;
      wg.strokeRect(3, 3, 250, 250);
      const t = new THREE.CanvasTexture(wc);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      highWinFrostGradTex = tracker.tex(t);
    }
  }
  const glassSheenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4e9f7,
    map: highWinFrostGradTex,
    emissive: new THREE.Color(0x8bc3e8),
    emissiveIntensity: 0.05,
    roughness: 0.24,
    metalness: 0.04,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 重建带 3 扇精确半圆拱窗洞的 backUpper 墙面（1:1 保留半木白灰墙材质与 UV）
  if (found.backUpper) {
    hideTemporarily(found.backUpper);

    const wallMinX = -18.2;
    const wallWidth = 36.4;
    const wallMinY = 2.75;
    const wallHeight = 8.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.50;
    const revealCenterZ = BACK_WALL_CENTER_Z - 0.01;
    const revealThick = 0.10;

    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const hw = ws.halfW;
      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, ws.bottomY);
      hole.lineTo(ws.x - hw, ws.springY);
      hole.absarc(ws.x, ws.springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, ws.bottomY);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚实 0.50m 深石木窗洞内衬（两侧竖壁 + 底部石窗台板 + 上方半圆拱券筒壁）
      const rectH = ws.springY - ws.bottomY;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, rectH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      leftRev.position.set(ws.x - hw - revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      rightRev.position.set(ws.x + hw + revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);

      const botRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.26, 0.12, revealDepth + 0.12)),
        revealStoneMat
      );
      botRev.position.set(ws.x, ws.bottomY - 0.05, revealCenterZ + 0.02);

      // 半圆拱券内衬筒壁（rotateX(-PI/2) 使弧顶精确朝向 +Y）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.015, hw + 0.015, revealDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealPlasterMat);
      soffit.position.set(ws.x, ws.springY, revealCenterZ);

      // 外深层清晰橡木主副窗格分隔与锻铁放射扇窗棂（位于 z = -6.30，营造立体清晰木窗格并防止高窗泛白烧穿！）
      const outerZ = BACK_WALL_CENTER_Z - 0.14;
      const mullionV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.085, rectH + hw, 0.08)),
        outerTimberMat
      );
      mullionV.position.set(ws.x, ws.bottomY + (rectH + hw) * 0.5, outerZ);

      // 左右副竖木窗棂（形成清晰 4 列古典木窗格分隔）
      const subMullionGeo = tracker.geo(new THREE.BoxGeometry(0.052, rectH + hw * 0.82, 0.068));
      [-0.56, 0.56].forEach((ox) => {
        const subV = new THREE.Mesh(subMullionGeo, outerTimberMat);
        subV.position.set(ws.x + ox, ws.bottomY + (rectH + hw * 0.82) * 0.5, outerZ);
        group.add(subV);
      });

      const transomTop = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.02, 0.088, 0.09)),
        outerTimberMat
      );
      transomTop.position.set(ws.x, ws.springY, outerZ);

      const transomMidHi = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.062, 0.072)),
        outerTimberMat
      );
      transomMidHi.position.set(ws.x, ws.bottomY + rectH * 0.66, outerZ);

      const transomMidLo = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.062, 0.072)),
        outerTimberMat
      );
      transomMidLo.position.set(ws.x, ws.bottomY + rectH * 0.33, outerZ);

      // 拱顶半圆同心木拱棂 + 4 道放射铁艺细棂
      const fanArc = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(hw * 0.54, 0.028, 6, 20, Math.PI)),
        outerTimberMat
      );
      fanArc.position.set(ws.x, ws.springY, outerZ);
      group.add(fanArc);

      const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.036, hw * 0.96, 0.05));
      [-1.02, -0.52, 0.52, 1.02].forEach((ang) => {
        const spoke = new THREE.Mesh(spokeGeo, outerIronMat);
        spoke.position.set(ws.x + Math.sin(ang) * hw * 0.48, ws.springY + Math.cos(ang) * hw * 0.48, outerZ);
        spoke.rotation.z = -ang;
        group.add(spoke);
      });

      // 淡冰蓝晨雾渐变半透玻璃膜（清晰呈现淡冰蓝晨雾过渡，防窗外亮区烧穿成纯白！）
      const sheen = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(hw * 1.96, rectH + hw * 0.92)),
        glassSheenMat
      );
      sheen.position.set(ws.x, ws.bottomY + (rectH + hw * 0.92) * 0.5, BACK_WALL_CENTER_Z - 0.06);

      group.add(leftRev, rightRev, botRev, soffit, mullionV, transomTop, transomMidHi, transomMidLo, sheen);
    }

    const cutoutGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(cutoutGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原 backUpper.material（绝不交由 tracker.mat 托管，防止 dispose 损坏原场景材质）
    const cutoutMesh = new THREE.Mesh(cutoutGeo, found.backUpper.material);
    cutoutMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    group.add(cutoutMesh);
  }

  // 1b. 将原 3 扇窗玻璃转为淡冰蓝晨雾半透窗璃，既透出窗外澄岚水巷深景又保持柔和冰蓝晨雾层次防纯白烧穿
  for (let i = 0; i < found.windowMats.length; i++) {
    const mat = found.windowMats[i];
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      roughness: mat.roughness,
    };
    mat.transparent = true;
    mat.opacity = 0.30;
    mat.depthWrite = false;
    mat.roughness = 0.22;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.roughness = prev.roughness;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景微弧画幅（chenglan_guild_far.webp）
  //    几何校核：width=64, curveRadius=112 => thetaMax=0.2857 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2857)) * 112 = 4.54m；中心放 z = -14.8 =>
  //    全幅最前端 z = -10.26 < backWallOut(-6.38) - 3.88m，绝不穿墙、零漏边！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_guild_far.webp',
    fallbackType: 'manor',
    width: 64,
    height: 22,
    curveRadius: 112,
    fog: true,
    opacity: 1.0,
    tint: 0xf7efe2,
    edgeFade: false,
    emissiveIntensity: 0.24,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 8.75, -14.8);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外高清手绘远景净空保护（R3：彻底移除遮挡 chenglan_guild_far.webp 的无纹理低模屋顶与圆锥假树）
  // ---------------------------------------------------------------------------
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 3b. 窗外澄岚水巷极柔薄雾光幕（仅轻抚窗台下缘，窗上缘 100% 透明杜绝死白过曝；严格在后墙外侧 z = -6.88）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xf6e6ce) },
      uOpacity: { value: 0.06 },
      uLightning: { value: 0 },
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
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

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
        float n = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 2.6));
        float band = smoothstep(0.66, 0.06, vUv.y) * smoothstep(0.0, 0.14, vUv.y) * (0.62 + 0.38 * n);
        vec3 col = uMistColor + vec3(0.65, 0.80, 0.96) * uLightning * 0.45;
        float a = clamp(band * uOpacity + uLightning * 0.10, 0.0, 0.42);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 8.8)),
    extMistMat
  );
  extMistPlane.position.set(0, 7.6, -6.88);
  group.add(extMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R1 + R7：高窗斜射柔边径向暖金光点（Additive 柔光）、拱顶柔光微尘与控曝折射晕光（零 PointLight）
  // ---------------------------------------------------------------------------
  // 自建柔边径向暖金光点贴图（确保全部粒子均为柔边径向 Additive 光点，彻底杜绝硬边灰菱形脏点！）
  let softGoldMoteTex = glowDiscTex || null;
  if (typeof document !== 'undefined' && document.createElement) {
    const mc = document.createElement('canvas');
    mc.width = 64;
    mc.height = 64;
    const mg = mc.getContext('2d');
    if (mg) {
      const rg = mg.createRadialGradient(32, 32, 0, 32, 32, 31);
      rg.addColorStop(0.0, 'rgba(255, 250, 224, 0.96)');
      rg.addColorStop(0.28, 'rgba(255, 224, 146, 0.56)');
      rg.addColorStop(0.62, 'rgba(255, 198, 98, 0.16)');
      rg.addColorStop(1.0, 'rgba(255, 180, 72, 0.0)');
      mg.fillStyle = rg;
      mg.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(mc);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      softGoldMoteTex = tracker.tex(t);
    }
  }

  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
    const ws = HIGH_ARCH_WINDOWS[i];
    const shaftMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 38 : 28) * moteDensity),
      width: 2.45,
      height: 5.5,
      depth: 2.9,
      colors: [0xf5ebd2, 0xfff8ea, 0xe8d7b4, 0xe4edf6],
      size: i === 1 ? 9 : 8,
      opacity: 0.24,
      speed: 0.20,
      seed: 811 + i * 37,
    });
    shaftMotes.group.position.set(ws.x + ws.shiftX * 0.55, ws.y - 2.45, -2.55);
    shaftMotes.group.rotation.set(0.52, 0, ws.az);
    group.add(shaftMotes.group);
    moteHandles.push({ handle: shaftMotes, baseOpacity: 0.24, kind: 'beam' });
  }

  // 挑高木梁大厅上空漂浮的细碎低饱和暖白微尘（细腻空灵，杜绝悬浮橙色脏光斑！）
  const hallLoftMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(48 * moteDensity),
    width: 24.0,
    height: 4.8,
    depth: 6.2,
    colors: [0xf3e8cf, 0xfff7e6, 0xe6d4b2],
    size: 7.5,
    opacity: 0.20,
    speed: 0.15,
    seed: 941,
  });
  hallLoftMotes.group.position.set(0, 5.8, -1.1);
  group.add(hallLoftMotes.group);
  moteHandles.push({ handle: hallLoftMotes, baseOpacity: 0.20, kind: 'loft' });

  // 高窗内口极柔和控曝柔光晕 + 深景木梁拱顶环境柔光精灵（杜绝窗上缘死白过曝）
  const winGlowSprites = [];
  const loftGlowSprites = [];
  if (glowDiscTex) {
    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xf7e3be,
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ws.x, ws.y + 0.10, -5.80);
      sp.scale.set(2.9, 3.1, 1);
      group.add(sp);
      winGlowSprites.push({ mat: spMat, phase: i * 1.6 });
    }

    const loftSpecs = [
      { x: -6.4, y: 9.2, z: -1.8, sx: 9.2, sy: 5.6, col: 0xf4d4a2 },
      { x: 6.2, y: 9.2, z: -1.8, sx: 9.2, sy: 5.6, col: 0xf7deb6 },
    ];
    for (let i = 0; i < loftSpecs.length; i++) {
      const ls = loftSpecs[i];
      const lm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: ls.col,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(lm);
      sp.position.set(ls.x, ls.y, ls.z);
      sp.scale.set(ls.sx, ls.sy, 1);
      group.add(sp);
      loftGlowSprites.push({ mat: lm, phase: i * 2.2 });
    }
  }

  // 窗外澄岚水巷轻盈暖金柔光微尘（严格位于 z ∈ [-9.4, -7.1]，零每帧 GC）
  const extCount = Math.round(96 * moteDensity);
  const extPos = new Float32Array(extCount * 3);
  const extVel = new Float32Array(extCount * 3);
  const extPhase = new Float32Array(extCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < extCount; i++) {
    const i3 = i * 3;
    extPos[i3] = (nextRand() - 0.5) * 34;
    extPos[i3 + 1] = 5.4 + nextRand() * 6.0;
    extPos[i3 + 2] = -7.1 - nextRand() * 2.4;
    extVel[i3] = 0.18 + nextRand() * 0.24;
    extVel[i3 + 1] = -0.14 - nextRand() * 0.22;
    extVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    extPhase[i] = nextRand() * Math.PI * 2;
  }
  const extPointsGeo = tracker.geo(new THREE.BufferGeometry());
  extPointsGeo.setAttribute('position', new THREE.BufferAttribute(extPos, 3));
  const extPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: softGoldMoteTex,
    color: 0xf7f0e2,
    size: 0.085,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extPoints = new THREE.Points(extPointsGeo, extPointsMat);
  group.add(extPoints);

  // ---------------------------------------------------------------------------
  // 5. 零 GC 预分配颜色 scratch 与动态帧更新
  // ---------------------------------------------------------------------------
  const colDawnMist = new THREE.Color(0xc2dff2);
  const colDuskMist = new THREE.Color(0xf0b88a);
  const colNightMist = new THREE.Color(0x5276b4);

  const colWinDawn = new THREE.Color(0xb8dbf2);
  const colWinDusk = new THREE.Color(0xf2b578);
  const colWinNight = new THREE.Color(0x78b4e8);

  const colFlurryDay = new THREE.Color(0xfff4dd);
  const colFlurryNight = new THREE.Color(0xcce8ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外全景微弧画幅（控曝防高窗顶部天空过曝发白）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.8, camMeta.maxX ?? 10.8);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.13 + sun * 0.06 + dusk * 0.06 + night * 0.05 + lightning * 0.22;
    }

    // 5b. 保持半透高窗淡冰蓝晨雾渐变显色（控曝防纯白烧穿，透出窗外水巷层次）
    const glassOp = 0.28 + sun * 0.04 + night * 0.06 + dusk * 0.03;
    for (let i = 0; i < found.windowMats.length; i++) {
      found.windowMats[i].opacity = glassOp;
    }
    glassSheenMat.opacity = 0.30 + sun * 0.06 + dusk * 0.04;

    // 5c. 窗外水巷极柔薄雾
    tmpCol.copy(colDawnMist);
    if (dusk > 0.01) tmpCol.lerp(colDuskMist, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMist, night * 0.84);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uOpacity.value = 0.04 + (e.fogDensity || 0) * 0.10 + dusk * 0.03 + night * 0.04;
    extMistMat.uniforms.uLightning.value = lightning;

    // 5d. 高窗体积光尘与高空漂浮微尘
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].handle.update(safeDt, elapsed, e);
    }

    // 5e. 窗外轻盈飘尘（零每帧 GC）
    tmpCol.copy(colFlurryDay).lerp(colFlurryNight, night * 0.75);
    extPointsMat.color.copy(tmpCol);
    extPointsMat.opacity = 0.20 + sun * 0.07 + dusk * 0.06 + night * 0.05;
    const posAttr = extPointsGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.25;
    for (let i = 0; i < extCount; i++) {
      const i3 = i * 3;
      const ph = extPhase[i];
      let x = arr[i3] + (extVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (extVel[i3 + 1] + Math.cos(elapsed * 0.7 + ph) * 0.08) * safeDt;
      let z = arr[i3 + 2] + extVel[i3 + 2] * safeDt;
      if (x > 17.2) x = -17.2;
      else if (x < -17.2) x = 17.2;
      if (y < 5.3) y = 11.4;
      else if (y > 11.5) y = 5.4;
      if (z < -9.55) z = -7.1;
      else if (z > -7.05) z = -9.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 高窗控曝折射晕光与木梁拱顶余光呼吸
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.76);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.80);
    const winGlowBase = 0.032 + sun * 0.028 + dusk * 0.032 + night * 0.028 + lightning * 0.14;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.18, winGlowBase * (0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase)));
    }
    for (let i = 0; i < loftGlowSprites.length; i++) {
      const lg = loftGlowSprites[i];
      lg.mat.opacity = (0.075 + dusk * 0.04 + night * 0.07) * (0.90 + 0.10 * Math.sin(elapsed * 1.4 + lg.phase));
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
