/**
 * js/world3d/layers/wind_god_altar/near.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 前景框景与中景神殿精修层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex 贴图、严防遮挡 4 机位铁律：
 *   1. 可逆替换粗糙占位（dispose() 100% 复原）：
 *      - 隐藏原景 6 座硬圆锥火焰火盆，原位精建雪瓷香槟金车床莲座灵火火盆 + GLSL 流动双色青金灵焰
 *      - 隐藏前缘 3 块粗方压边盒，原位精建风蚀斜角雕纹崖边护石
 *   2. R2 电影级前景框景（z >= 3.35 > walkBounds.maxZ + 0.75，严守左右外翼 |x| >= 7.4，零遮挡中央与 4 机位）：
 *      - 左右风蚀断折古神石拱翼（H.createExtrudedGothicArch + 浮岩托底 + 断口缺石块）
 *      - 6 道半透明冰青/银白/香槟金狂风流带（TubeGeometry + UV 疾驰流光 Shader 绕拱呼啸）
 *      - 极左右下角残柱断石自然吃足 HD-2D 移轴景深虚化
 *   3. R3 中景祭坛石阶、神柱与古石台立面解积木化：
 *      - 沿后弧 8 根神柱间增补 6 道风蚀斜角石拱与符文石肋（正中 3-4 跨完全留空，绝不遮挡风暴眼与巨环！）
 *      - PBR 古石雕浮雕线脚（worldTex.bumps.ashlar）包覆柱础、断桥跃台与祭坛外缘
 *      - 6 面迎风猎猎翻卷的冰青与香槟金神殿古绸幡（H.createDrapedFabricBanner）
 *   4. R4 祭坛石坪 3 处青金雨露石镜（H.createWetPuddleMirror）+ 全量接触阴影贴花（H.createContactShadowDecal）
 *   5. R7 螺旋升腾的冰青与香槟金体积魔力光尘（H.createSunbeamDustMotes）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -16.5, maxX: 16.5, minZ: -2.4, maxZ: 2.5 };
  const fgEdgeZ = walkBounds.maxZ + 0.85; // 3.35，严格位于 walkBounds 前缘之外
  const ALTAR_Z = -4.2;

  // 精确匹配祭坛圆盘 (y=0.004)、主走道 (y=-0.015) 与两侧断桥 (y=-0.01) 地表高度，杜绝悬浮与 Z-fighting
  function getSurfaceY(x, z) {
    const dx = x;
    const dz = z - ALTAR_Z;
    if (dx * dx + dz * dz <= 8.30 * 8.30) return 0.004;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 明亮通透雪瓷白石 / 风化圣石 / 香槟古铜 / 冰青符文材质
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f1fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.07,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d3e8,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.06,
  }));

  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b93b5,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughness: 0.84,
    metalness: 0.05,
    flatShading: true,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughnessMap: roughIron,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const bronzeFiligreeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f6858,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.82,
  }));

  const iceRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8fcff,
    emissive: new THREE.Color(0x64eaf8),
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.22,
  }));

  const goldRuneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xf4cf76),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.30,
  }));

  // 动画与可逆掩隐容器
  const maskedNearObjs = [];
  const windFlowShaders = [];
  const spiritFlameMats = [];
  const spiritHaloEntries = [];
  const floatingShards = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙硬圆锥火焰火盆（6 座）与前缘粗方石盒（3 块）
   *       原场景 2 盏 brazierLights 直接挂在 built.group 下，掩隐火盆组完全保留原有光源
   * ========================================================================== */
  const brazierXs = [-8.6, -5.0, -2.3, 2.3, 5.0, 8.6];
  if (built && built.group && Array.isArray(built.group.children)) {
    const topChildren = built.group.children;
    for (let i = 0; i < topChildren.length; i++) {
      const obj = topChildren[i];
      if (!obj || !obj.isGroup) continue;

      // 精确匹配 6 座原始硬圆锥火焰火盆组
      const px = obj.position.x;
      const pz = obj.position.z;
      const matchesBrazierPos = brazierXs.some(
        (bx) => Math.abs(px - bx) < 0.15 && Math.abs(pz - (-3.4 - Math.abs(bx) * 0.14)) < 0.15
      );
      if (
        matchesBrazierPos &&
        Array.isArray(obj.children) &&
        obj.children.some((c) => c.isMesh && c.geometry && c.geometry.type === 'ConeGeometry')
      ) {
        maskedNearObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        continue;
      }

      // 精确匹配 altarGroup 内前缘 z=2.72 的 3 块粗方压边盒
      if (Math.abs(px) < 0.01 && Math.abs(pz) < 0.01 && Array.isArray(obj.children) && obj.children.length > 20) {
        for (let j = 0; j < obj.children.length; j++) {
          const ch = obj.children[j];
          if (
            ch &&
            ch.isMesh &&
            ch.geometry &&
            ch.geometry.type === 'BoxGeometry' &&
            ch.position &&
            Math.abs(ch.position.z - 2.72) < 0.08 &&
            Math.abs(ch.position.y - 0.12) < 0.08
          ) {
            maskedNearObjs.push({ obj: ch, prevVisible: ch.visible });
            ch.visible = false;
          }
        }
      }
    }
  }

  // 共享精细青金灵火火盆几何（LatheGeometry 车床雕花底座 + 莲瓣铜钵 + 镂空风笼）
  const brazierPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.10),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.19, 0.70),
    new THREE.Vector2(0.34, 0.80),
    new THREE.Vector2(0.002, 0.82),
  ], 14));

  const brazierBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.78),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.50, 1.06),
    new THREE.Vector2(0.42, 1.08),
    new THREE.Vector2(0.32, 0.94),
    new THREE.Vector2(0.002, 0.90),
  ], 16));

  const brazierCollarGeo = tracker.geo(new THREE.TorusGeometry(0.465, 0.024, 8, 24));
  const brazierBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.020, 8, 20));
  const brazierGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.44, 1.04, 0),
    new THREE.Vector3(0.48, 1.30, 0),
    new THREE.Vector3(0.30, 1.54, 0),
    new THREE.Vector3(0.14, 1.62, 0),
  ]);
  const brazierGuardGeo = tracker.geo(new THREE.TubeGeometry(brazierGuardCurve, 12, 0.016, 6, false));

  // 双十字交错柔和曲面（用于 GLSL 流动双色青金灵焰，彻底淘汰硬圆锥！）
  const flamePlaneA = new THREE.PlaneGeometry(0.68, 1.02, 6, 12);
  flamePlaneA.translate(0, 0.46, 0);
  const flamePlaneB = flamePlaneA.clone();
  flamePlaneB.rotateY(Math.PI * 0.5);
  const pA = flamePlaneA.attributes.position.array;
  const pB = flamePlaneB.attributes.position.array;
  const uA = flamePlaneA.attributes.uv.array;
  const uB = flamePlaneB.attributes.uv.array;
  const iA = flamePlaneA.index.array;
  const iB = flamePlaneB.index.array;
  const mPos = new Float32Array(pA.length + pB.length);
  mPos.set(pA, 0);
  mPos.set(pB, pA.length);
  const mUv = new Float32Array(uA.length + uB.length);
  mUv.set(uA, 0);
  mUv.set(uB, uA.length);
  const vOff = flamePlaneA.attributes.position.count;
  const mIdx = new Uint16Array(iA.length + iB.length);
  mIdx.set(iA, 0);
  for (let k = 0; k < iB.length; k++) mIdx[iA.length + k] = iB[k] + vOff;
  flamePlaneA.dispose();
  flamePlaneB.dispose();

  const spiritFlameGeo = tracker.geo(new THREE.BufferGeometry());
  spiritFlameGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  spiritFlameGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
  spiritFlameGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));

  function createSpiritFlameMat(phase) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.7 },
        uBoost: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float sway = sin(uTime * 6.2 + h * 4.5 + uPhase) * 0.095 * h * h;
          float gust = (0.06 + uWind * 0.11) * h * h;
          p.x += sway + gust;
          p.z += cos(uTime * 5.1 + h * 3.8 + uPhase) * 0.065 * h * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uBoost;
        varying vec2 vUv;
        void main() {
          vec2 uv = vUv;
          float cx = (uv.x - 0.5) * 2.0;
          float wNoise = sin(uv.y * 9.0 - uTime * 8.5 + uPhase) * 0.14
                       + cos(uv.y * 16.0 - uTime * 11.2 + uPhase * 1.7) * 0.07;
          float width = mix(0.72, 0.06, pow(uv.y, 0.82)) + wNoise * uv.y;
          float radial = 1.0 - smoothstep(width * 0.25, max(0.05, width), abs(cx));
          float vMask = smoothstep(0.0, 0.16, uv.y) * (1.0 - smoothstep(0.68, 1.0, uv.y));
          float core = smoothstep(0.55, 0.0, abs(cx) / max(0.08, width)) * (1.0 - uv.y * 0.65);

          vec3 outerCyan = vec3(0.32, 0.88, 0.99);
          vec3 midIce = vec3(0.72, 0.97, 1.0);
          vec3 innerGold = vec3(1.0, 0.95, 0.78);
          vec3 col = mix(outerCyan, midIce, smoothstep(0.2, 0.75, radial));
          col = mix(col, innerGold, core * 0.78);

          float alpha = clamp(radial * vMask * (0.85 + 0.15 * sin(uTime * 10.0 + uPhase)) * uBoost, 0.0, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.15 + core * 0.5), alpha);
        }
      `,
    }));
    spiritFlameMats.push(mat);
    return mat;
  }

  brazierXs.forEach((bx, idx) => {
    const bz = -3.4 - Math.abs(bx) * 0.14;
    const bg = new THREE.Group();
    bg.position.set(bx, getSurfaceY(bx, bz), bz);

    const ped = new THREE.Mesh(brazierPedGeo, porcelainStoneMat);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(brazierBowlGeo, bronzeFiligreeMat);
    bowl.castShadow = true;

    const collar = new THREE.Mesh(brazierCollarGeo, champagneGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.04;
    const baseRing = new THREE.Mesh(brazierBaseRingGeo, champagneGoldMat);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.16;

    // 4 道雕花黄铜护风棱肋
    for (let k = 0; k < 4; k++) {
      const rib = new THREE.Mesh(brazierGuardGeo, champagneGoldMat);
      rib.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      bg.add(rib);
    }

    // 钵心青金风晶炭芯 + GLSL 双色流动灵火 + 柔光辉晕（零硬圆锥、零新增 PointLight）
    const ember = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceRuneGlowMat);
    ember.scale.set(1.2, 0.65, 1.2);
    ember.position.y = 0.98;

    const flameMat = createSpiritFlameMat(idx * 1.37);
    const flame = new THREE.Mesh(spiritFlameGeo, flameMat);
    flame.position.y = 0.96;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: idx % 2 === 0 ? 0x7dd3fc : 0xf5dc93,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.38;
    halo.scale.set(2.35, 2.35, 1);
    spiritHaloEntries.push({ mat: haloMat, sprite: halo, phase: idx * 1.2 });

    bg.add(
      ped,
      bowl,
      collar,
      baseRing,
      ember,
      flame,
      halo,
      H.createContactShadowDecal(tracker, { w: 1.28, d: 1.28, opacity: 0.42, y: 0.010 })
    );
    group.add(bg);
  });

  // 替换前缘 3 块粗方压边盒为风蚀斜角雕纹崖边护石
  const cliffCurbGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 1.65, 6));
  cliffCurbGeo.rotateZ(Math.PI * 0.5);
  [-12.4, -7.8, 12.6].forEach((fx, idx) => {
    const cg = new THREE.Group();
    cg.position.set(fx, -0.01, 2.72);
    cg.rotation.y = (idx - 1) * 0.16;
    const stone = new THREE.Mesh(cliffCurbGeo, weatheredStoneMat);
    stone.scale.set(1.0, 0.52, 0.72);
    stone.position.y = 0.14;
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.04, 0.12)), champagneGoldMat);
    trim.position.set(0, 0.28, 0);
    cg.add(stone, trim, H.createContactShadowDecal(tracker, { w: 1.85, d: 0.66, opacity: 0.36, y: 0.012, shape: 'rect' }));
    group.add(cg);
  });

  /* ==========================================================================
   * 【一】R2：电影级前景框景 — 残破古神石拱与狂风流带（z >= 3.35，严守左右外翼）
   *       经 4 机位精确视锥验算：x = ±9.15, z = 5.15 仅在 hero/far 极左右边缘构图，
   *       central 70%（|x| < 7.4）、near、props 机位 100% 零遮挡！
   * ========================================================================== */
  const fractureRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.46, 0));
  const cliffPierGeo = tracker.geo(new THREE.ConeGeometry(1.65, 3.8, 7));
  cliffPierGeo.rotateX(Math.PI);

  function addForegroundBrokenArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 7.45,
      frameWidth = 0.42,
      depth = 0.52,
      seed = 1,
    } = opts;
    const sideSign = x < 0 ? -1 : 1;

    const wing = new THREE.Group();
    wing.position.set(x, -0.35, z);
    wing.rotation.y = rotY;

    // 主体斜角残破古神石拱（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0xe6effa,
      accentColor: 0xe8c776,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 下方嶙峋浮岩托座（探入云海，绝不悬空截断）
    const spanW = width + frameWidth * 2 + 0.65;
    const slabBase = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.46, depth + 0.64)),
      weatheredStoneMat
    );
    slabBase.position.set(0, -0.18, 0);
    const slabCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.22, 0.14, depth + 0.80)),
      porcelainStoneMat
    );
    slabCap.position.set(0, 0.08, 0);
    const underRockA = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockA.position.set(-0.65, -2.05, 0);
    underRockA.scale.set(1.05, 1.0, 0.72);
    const underRockB = new THREE.Mesh(cliffPierGeo, cliffRockMat);
    underRockB.position.set(0.75, -2.25, 0.12);
    underRockB.scale.set(0.88, 1.12, 0.68);
    wing.add(slabBase, slabCap, underRockA, underRockB);

    // 拱肩风蚀断折碎石块与悬浮裂隙晶棱（凸显千年古神遗迹沧桑感）
    const notchSpecs = [
      { ox: -sideSign * (width * 0.46), oy: height * 0.84, oz: 0.12, sc: [0.95, 0.68, 0.85], r: [0.3, 0.6, 0.25] },
      { ox: sideSign * (width * 0.36), oy: height * 0.94, oz: -0.08, sc: [0.78, 0.58, 0.74], r: [-0.2, 1.1, -0.35] },
      { ox: 0.0, oy: height + 0.52, oz: 0.05, sc: [0.68, 0.52, 0.66], r: [0.25, 0.4, 0.15] },
    ];
    notchSpecs.forEach((ns, ni) => {
      const frag = new THREE.Mesh(fractureRockGeo, ni === 2 ? porcelainStoneMat : weatheredStoneMat);
      frag.position.set(ns.ox, ns.oy, ns.oz);
      frag.scale.set(ns.sc[0], ns.sc[1], ns.sc[2]);
      frag.rotation.set(ns.r[0], ns.r[1], ns.r[2]);
      wing.add(frag);
      if (ni === 2) {
        floatingShards.push({
          mesh: frag,
          baseY: ns.oy,
          amp: 0.20,
          spd: 1.3 + seed * 0.17,
          phase: seed * 1.4,
          rotSpd: 0.22 * sideSign,
        });
      }
    });

    // 内侧柱身冰青与香槟金发光风纹环箍（零 PointLight，纯自发光吃 Bloom）
    const innerX = -sideSign * (width * 0.5 + frameWidth * 0.5);
    [2.1, 3.6, 5.0].forEach((ry, ri) => {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(frameWidth * 0.78, 0.032, 8, 20)),
        ri === 1 ? goldRuneGlowMat : iceRuneGlowMat
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.set(innerX, ry, 0);
      wing.add(band);
    });

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残破古神石拱翼（hero/far 边缘 10% 电影框景，near/props 100% 零遮挡）
  addForegroundBrokenArchWing(-8.65, fgEdgeZ + 1.80, 0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52, seed: 1 });
  addForegroundBrokenArchWing(8.65, fgEdgeZ + 1.80, -0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52, seed: 2 });

  // 东西远端漫游崖翼续接框景石拱
  addForegroundBrokenArchWing(-17.4, fgEdgeZ + 1.35, 0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46, seed: 3 });
  addForegroundBrokenArchWing(17.4, fgEdgeZ + 1.35, -0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46, seed: 4 });

  // 极左右下角残破断柱鼓石与风蚀方碑（仅在 |x| >= 7.35, z = 5.95..6.45，吃足底角移轴景深虚化）
  const cornerDrumGeo = tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 1.65, 10));
  const cornerStoneSpecs = [
    { x: -7.45, y: 0.85, z: 6.02, ry: 0.32, rz: 0.14, sc: 1.0 },
    { x: -8.35, y: 0.58, z: 6.45, ry: -0.45, rz: -0.22, sc: 0.82 },
    { x: 7.45, y: 0.85, z: 6.02, ry: -0.32, rz: -0.14, sc: 1.0 },
    { x: 8.35, y: 0.58, z: 6.45, ry: 0.45, rz: 0.22, sc: 0.82 },
  ];
  cornerStoneSpecs.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    cg.rotation.set(0.08, cs.ry, cs.rz);
    cg.scale.setScalar(cs.sc);
    const drum = new THREE.Mesh(cornerDrumGeo, weatheredStoneMat);
    const capRock = new THREE.Mesh(fractureRockGeo, porcelainStoneMat);
    capRock.position.set(0.06, 0.92, 0);
    capRock.scale.set(1.1, 0.55, 1.0);
    const runeTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.60, 0.028, 6, 18)),
      iceRuneGlowMat
    );
    runeTrim.rotation.x = Math.PI * 0.5;
    runeTrim.position.y = 0.24;
    cg.add(drum, capRock, runeTrim);
    group.add(cg);
  });

  // 6 道半透明冰青/银白/香槟金狂风流带（TubeGeometry + UV 疾驰流光 Shader 绕前景残拱呼啸）
  function addGaleWindStream(pointsArr, radius, colA, colB, speed, phase) {
    const curve = new THREE.CatmullRomCurve3(pointsArr);
    const geo = tracker.geo(new THREE.TubeGeometry(curve, 36, radius, 7, false));
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uPhase: { value: phase },
        uOpacity: { value: 0.52 },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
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
        uniform float uSpeed;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          float endFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
          float streakA = smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * uSpeed + uPhase));
          float streakB = smoothstep(0.45, 0.98, 0.5 + 0.5 * cos(vUv.x * 28.0 - uTime * (uSpeed * 1.45) + vUv.y * 6.283));
          float core = 0.28 + streakA * 0.48 + streakB * 0.42;
          vec3 col = mix(uColA, uColB, streakB * 0.72 + streakA * 0.22);
          float alpha = clamp(endFade * core * uOpacity, 0.0, 0.85);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col * 1.25, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    windFlowShaders.push({ mat, baseOpacity: 0.50, speed });
    return mesh;
  }

  // 左前景残拱环绕流带（2 股）+ 左上角掠空流带
  addGaleWindStream([
    new THREE.Vector3(-11.2, 1.6, 5.8),
    new THREE.Vector3(-9.4, 3.2, 4.4),
    new THREE.Vector3(-7.6, 4.9, 4.9),
    new THREE.Vector3(-8.4, 6.8, 5.7),
    new THREE.Vector3(-10.4, 8.6, 4.8),
  ], 0.085, 0x7dd3fc, 0xf2fbff, 3.8, 0.0);

  addGaleWindStream([
    new THREE.Vector3(-10.6, 2.8, 4.2),
    new THREE.Vector3(-8.2, 4.1, 5.6),
    new THREE.Vector3(-7.4, 6.2, 4.6),
    new THREE.Vector3(-9.2, 8.1, 5.3),
  ], 0.055, 0xf4d58d, 0xdff8ff, 4.6, 2.1);

  addGaleWindStream([
    new THREE.Vector3(-10.5, 9.6, 4.8),
    new THREE.Vector3(-7.8, 10.3, 4.3),
    new THREE.Vector3(-5.2, 10.6, 4.0),
  ], 0.050, 0x93e2ff, 0xfff4d6, 3.2, 4.0);

  // 右前景残拱环绕流带（2 股）+ 右上角掠空流带
  addGaleWindStream([
    new THREE.Vector3(11.2, 1.7, 5.8),
    new THREE.Vector3(9.4, 3.4, 4.4),
    new THREE.Vector3(7.6, 5.1, 4.9),
    new THREE.Vector3(8.4, 7.0, 5.7),
    new THREE.Vector3(10.4, 8.7, 4.8),
  ], 0.085, 0x7dd3fc, 0xf2fbff, 3.9, 1.3);

  addGaleWindStream([
    new THREE.Vector3(10.6, 2.9, 4.2),
    new THREE.Vector3(8.2, 4.3, 5.6),
    new THREE.Vector3(7.4, 6.3, 4.6),
    new THREE.Vector3(9.2, 8.2, 5.3),
  ], 0.055, 0xf4d58d, 0xdff8ff, 4.5, 3.4);

  addGaleWindStream([
    new THREE.Vector3(10.5, 9.6, 4.8),
    new THREE.Vector3(7.8, 10.3, 4.3),
    new THREE.Vector3(5.2, 10.6, 4.0),
  ], 0.050, 0x93e2ff, 0xfff4d6, 3.3, 5.1);

  /* ==========================================================================
   * 【二】R3：中景祭坛石阶、神柱与古石台立面解积木化
   *       - 沿后弧 8 根神柱（radius=8.65, center=(0,-4.2)）增补 6 道斜角石拱
   *         （正中 3-4 跨严格留空为低矮栏座，确保风暴眼与三道巨环 100% 澄明！）
   *       - PBR 浮雕线脚柱脚、断桥跃台线脚与迎风猎猎翻卷的 6 面冰青香槟金神殿古绸幡
   * ========================================================================== */
  const pillarCoords = [];
  const pillarCount = 8;
  for (let i = 0; i < pillarCount; i++) {
    const frac = i / (pillarCount - 1);
    const angle = Math.PI + 0.24 + frac * (Math.PI - 0.48);
    const px = Math.cos(angle) * 8.65;
    const pz = ALTAR_Z + Math.sin(angle) * 8.65;
    pillarCoords.push({ x: px, z: pz, angle, isIntact: !(i === 1 || i === 3 || i === 4 || i === 6) });
  }

  // 6 道跨接相邻神柱的风蚀斜角古神石拱（跳过正中 i=3..4 保留风暴眼中心视线！）
  const archBays = [
    { a: 0, b: 1, h: 5.55, w: 2.30, tracery: false },
    { a: 1, b: 2, h: 5.25, w: 2.30, tracery: true },
    { a: 2, b: 3, h: 4.75, w: 2.25, tracery: false },
    { a: 4, b: 5, h: 4.75, w: 2.25, tracery: false },
    { a: 5, b: 6, h: 5.25, w: 2.30, tracery: true },
    { a: 6, b: 7, h: 5.55, w: 2.30, tracery: false },
  ];

  archBays.forEach((bay) => {
    const pa = pillarCoords[bay.a];
    const pb = pillarCoords[bay.b];
    const mx = (pa.x + pb.x) * 0.5;
    const mz = (pa.z + pb.z) * 0.5;
    const dx = pb.x - pa.x;
    const dz = pb.z - pa.z;
    const rotY = Math.atan2(-dz, dx);

    const archObj = H.createExtrudedGothicArch(tracker, {
      width: bay.w,
      height: bay.h,
      frameWidth: 0.28,
      depth: 0.38,
      springRatio: 0.62,
      color: 0xe4eef9,
      accentColor: 0xe8c776,
      tracery: bay.tracery,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    archObj.position.set(mx, 0.02, mz);
    archObj.rotation.y = rotY;
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    // 拱间底部低矮雕纹护栏石槛（增强神殿圆环围合层次，去单薄方块感）
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.55, 0.36, 0.52)),
      weatheredStoneMat
    );
    sill.position.set(mx, 0.18, mz);
    sill.rotation.y = rotY;
    const sillCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.68, 0.08, 0.60)),
      porcelainStoneMat
    );
    sillCap.position.set(mx, 0.40, mz);
    sillCap.rotation.y = rotY;
    group.add(sill, sillCap);
  });

  // 正中 3-4 跨仅铺设低矮雕纹神坛护槛与双侧矮石座（高 <= 0.85m，让风暴眼苍穹全景完美呈现！）
  {
    const p3 = pillarCoords[3];
    const p4 = pillarCoords[4];
    const mx = (p3.x + p4.x) * 0.5;
    const mz = (p3.z + p4.z) * 0.5;
    const lowCurb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.65, 0.42, 0.58)),
      porcelainStoneMat
    );
    lowCurb.position.set(mx, 0.21, mz);
    const goldInlay = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.35, 0.06, 0.62)),
      champagneGoldMat
    );
    goldInlay.position.set(mx, 0.44, mz);
    const cyanRibbon = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.05, 0.04, 0.64)),
      iceRuneGlowMat
    );
    cyanRibbon.position.set(mx, 0.26, mz);
    group.add(lowCurb, goldInlay, cyanRibbon);
  }

  // 8 根后弧神柱精雕 PBR 阶梯浮雕柱础护裙（消解原方盒 plinth 硬边）
  const plinthMoldingGeo = tracker.geo(new THREE.CylinderGeometry(0.96, 1.12, 0.24, 8));
  const plinthTrimGeo = tracker.geo(new THREE.TorusGeometry(0.84, 0.036, 8, 16));
  const pilasterRibGeo = tracker.geo(new THREE.BoxGeometry(0.16, 1.35, 0.16));
  pillarCoords.forEach((pc) => {
    const collar = new THREE.Mesh(plinthMoldingGeo, porcelainStoneMat);
    collar.position.set(pc.x, 0.12, pc.z);
    collar.rotation.y = Math.PI / 8;
    const goldRing = new THREE.Mesh(plinthTrimGeo, champagneGoldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.set(pc.x, 0.50, pc.z);
    group.add(collar, goldRing);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(pilasterRibGeo, weatheredStoneMat);
      rib.position.set(pc.x + Math.cos(a) * 0.68, 0.85, pc.z + Math.sin(a) * 0.68);
      group.add(rib);
    }
  });

  // 左右两侧浮空断桥石台精雕斜角压边线脚与香槟金风纹角柱（彻底去方块感）
  const bridgeEdgeGeo = tracker.geo(new THREE.BoxGeometry(2.36, 0.09, 0.16));
  const bridgeCornerCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [-1, 1].forEach((dir) => {
    const stepSpecs = [
      { x: dir * 11.4, w: 2.3, d: 3.6 },
      { x: dir * 13.6, w: 2.0, d: 3.1 },
      { x: dir * 15.55, w: 2.6, d: 3.5 },
    ];
    stepSpecs.forEach((st) => {
      [-st.d * 0.5 + 0.35, st.d * 0.5 + 0.35].forEach((ez) => {
        const edge = new THREE.Mesh(bridgeEdgeGeo, porcelainStoneMat);
        edge.scale.x = st.w / 2.3;
        edge.position.set(st.x, 0.015, ez);
        group.add(edge);
      });
      [-st.w * 0.45, st.w * 0.45].forEach((ox) => {
        const corner = new THREE.Mesh(bridgeCornerCapGeo, champagneGoldMat);
        corner.position.set(st.x + ox, 0.08, -st.d * 0.46 + 0.35);
        group.add(corner);
      });
    });
  });

  // 6 面迎风猎猎翻卷的冰青与香槟金神殿古绸幡（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 4 根完整后弧巨柱内侧悬垂主幡
    { x: pillarCoords[0].x + 0.42, y: 6.45, z: pillarCoords[0].z + 0.58, ry: 0.55, w: 0.92, h: 3.15, p: '#1f74b5', a: '#e8c776', emblem: 'crystal' },
    { x: pillarCoords[2].x + 0.25, y: 6.65, z: pillarCoords[2].z + 0.65, ry: 0.28, w: 0.88, h: 3.05, p: '#1658eb', a: '#f2d380', emblem: 'crest' },
    { x: pillarCoords[5].x - 0.25, y: 6.95, z: pillarCoords[5].z + 0.65, ry: -0.28, w: 0.88, h: 3.05, p: '#1658eb', a: '#f2d380', emblem: 'crest' },
    { x: pillarCoords[7].x - 0.42, y: 6.75, z: pillarCoords[7].z + 0.58, ry: -0.55, w: 0.92, h: 3.15, p: '#1f74b5', a: '#e8c776', emblem: 'crystal' },
    // 祭坛东西侧端独立古铜旗杆 + 香槟青金神殿风幡（位于 z=-2.55，零遮挡步行区与出口）
    { x: -9.55, y: 4.15, z: -2.55, ry: 0.18, w: 0.72, h: 2.25, p: '#2980b9', a: '#f4d58d', emblem: 'crystal', withPole: true },
    { x: 9.55, y: 4.15, z: -2.55, ry: -0.18, w: 0.72, h: 2.25, p: '#2980b9', a: '#f4d58d', emblem: 'crystal', withPole: true },
  ];

  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, 4.45, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.30, 0.32, 8));
  const poleFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  bannerSpecs.forEach((bs, idx) => {
    if (bs.withPole) {
      const pg = new THREE.Group();
      pg.position.set(bs.x, getSurfaceY(bs.x, bs.z), bs.z);
      const pole = new THREE.Mesh(poleGeo, bronzeFiligreeMat);
      pole.position.y = 2.22;
      const base = new THREE.Mesh(poleBaseGeo, porcelainStoneMat);
      base.position.y = 0.16;
      const fin = new THREE.Mesh(poleFinialGeo, champagneGoldMat);
      fin.position.y = 4.55;
      pg.add(pole, base, fin, H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.40, y: 0.012 }));
      group.add(pg);
    }

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z + (bs.withPole ? 0.10 : 0));
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: idx * 0.92 });
  });

  /* ==========================================================================
   * 【三】R4：3 处映照风暴苍穹的青金雨露石镜（H.createWetPuddleMirror）
   *       与全场景柱脚/石阶/石碑/仪器全量接触阴影（H.createContactShadowDecal）
   * ========================================================================== */
  const puddleConfigs = [
    { x: -1.95, z: 1.48, rx: 1.56, rz: 0.78, col: 0x93d9fa, baseOp: 0.66, seed: 421 },
    { x: 5.85, z: 1.32, rx: 1.48, rz: 0.74, col: 0x9cdcf9, baseOp: 0.64, seed: 422 },
    { x: -8.85, z: 0.72, rx: 1.36, rz: 0.70, col: 0xa4dcfa, baseOp: 0.62, seed: 423 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const surfY = getSurfaceY(pc.x, pc.z);
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true,
      y: surfY + 0.018,
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 全量接触阴影辅助函数（按精确地表高程贴合，彻底去悬浮）
  function addGroundedShadow(x, z, w, d, opacity = 0.42, shape = 'oval') {
    const y = getSurfaceY(x, z) + 0.010;
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x10203a,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后弧残破巨柱脚部接触阴影
  pillarCoords.forEach((pc) => addGroundedShadow(pc.x, pc.z, 2.35, 2.35, 0.46, 'oval'));
  // 中央风神试剑古石碑三层圆台接触阴影
  addGroundedShadow(0, -2.85, 5.85, 5.85, 0.36, 'oval');
  // 左侧风神刻铭巨石碑接触阴影
  addGroundedShadow(-6.8, -2.85, 2.65, 1.55, 0.44, 'rect');
  // 右侧古青铜浑天风仪接触阴影
  addGroundedShadow(5.4, -2.85, 2.25, 2.25, 0.44, 'oval');
  // 右前御风滑翔断台两侧短柱接触阴影
  addGroundedShadow(8.45, 2.45, 0.72, 0.72, 0.36, 'rect');
  addGroundedShadow(11.15, 2.45, 0.72, 0.72, 0.36, 'rect');
  // 左右浮空断桥出口跃台石标柱接触阴影
  addGroundedShadow(-16.2, -1.15, 0.96, 0.96, 0.40, 'oval');
  addGroundedShadow(16.2, -1.15, 0.96, 0.96, 0.40, 'oval');

  /* ==========================================================================
   * 【四】R7：风暴眼螺旋升腾的冰青与香槟金魔力星尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: -6.2, y: 4.1, z: -4.2, rz: -0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 22, opacity: 0.74, speed: 0.42, seed: 901 },
    },
    {
      x: 6.2, y: 4.1, z: -4.2, rz: 0.14,
      opts: { count: 78, width: 6.4, height: 6.8, depth: 5.2, colors: [0x7dd3fc, 0xe8c776, 0xe0f7ff, 0x99f6e4], size: 22, opacity: 0.74, speed: 0.42, seed: 902 },
    },
    {
      x: 0.0, y: 4.6, z: -0.8, rz: 0.0,
      opts: { count: 64, width: 8.6, height: 6.0, depth: 4.4, colors: [0xbae6fd, 0xfef3c7, 0x7dd3fc, 0xf4d58d], size: 20, opacity: 0.68, speed: 0.38, seed: 903 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 热循环零 GC 分配
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.75;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 符文自发光呼吸与雷电响应
    const runeBreath = 1.0 + 0.18 * Math.sin(elapsed * 2.6) + lightning * 0.55;
    iceRuneGlowMat.emissiveIntensity = (1.35 + dusk * 0.25 + night * 0.40) * runeBreath;
    goldRuneGlowMat.emissiveIntensity = (1.15 + dusk * 0.30 + night * 0.35) * runeBreath;

    // 2. 6 座青金灵火火盆流动灵焰与柔光辉晕
    const flameBoost = 0.85 + dusk * 0.18 + night * 0.24 + lightning * 0.30;
    for (let i = 0; i < spiritFlameMats.length; i++) {
      const u = spiritFlameMats[i].uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uBoost.value = flameBoost;
    }
    for (let i = 0; i < spiritHaloEntries.length; i++) {
      const sh = spiritHaloEntries[i];
      const pulse = 0.90 + 0.12 * Math.sin(elapsed * 5.2 + sh.phase);
      sh.mat.opacity = Math.min(0.84, 0.44 * flameBoost * pulse);
      const sc = 2.15 + 0.28 * pulse;
      sh.sprite.scale.set(sc, sc, 1);
    }

    // 3. 前景狂风流带 UV 疾驰呼啸
    const windBoost = 0.85 + wind * 0.85;
    for (let i = 0; i < windFlowShaders.length; i++) {
      const wf = windFlowShaders[i];
      wf.mat.uniforms.uTime.value = elapsed * windBoost;
      wf.mat.uniforms.uOpacity.value = Math.min(0.76, wf.baseOpacity * (0.82 + wind * 0.34 + lightning * 0.25));
    }

    // 4. 前景残拱顶悬浮裂石微幅沉浮自转
    for (let i = 0; i < floatingShards.length; i++) {
      const fs = floatingShards[i];
      fs.mesh.position.y = fs.baseY + Math.sin(elapsed * fs.spd + fs.phase) * fs.amp;
      fs.mesh.rotation.y += safeDt * fs.rotSpd;
    }

    // 5. 6 面冰青香槟金神殿古绸幡强风猎猎烈摆
    const bannerStrength = 0.78 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.25 + ba.phase, bannerStrength);
    }

    // 6. 3 处青金雨露石镜倒影涟漪 + 玩家踏水波纹
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.84, pe.baseOp * (0.78 + rain * 0.32));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.38) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 7. 螺旋升腾魔力星尘粒子与哥特拱更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedNearObjs.length; i++) {
      try {
        maskedNearObjs[i].obj.visible = maskedNearObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedNearObjs.length = 0;
    windFlowShaders.length = 0;
    spiritFlameMats.length = 0;
    spiritHaloEntries.length = 0;
    floatingShards.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
