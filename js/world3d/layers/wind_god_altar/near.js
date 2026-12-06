/**
 * js/world3d/layers/wind_god_altar/near.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 前景框景与中景神殿精修层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex 贴图、严防遮挡 4 机位铁律：
 *   1. 可逆替换粗糙占位（dispose() 100% 复原）：
 *      - 隐藏原景 6 座硬圆锥火焰火盆，原位精建雪瓷香槟金车床莲座灵火火盆 + GLSL 流动双色青金灵焰
 *      - 隐藏前缘 3 块粗方压边盒，原位精建风蚀斜角雕纹崖边护石
 *   2. R2 电影级前景框景（z >= 3.35 > walkBounds.maxZ + 0.75，严守左右外翼 |x| >= 7.4，零遮挡中央与 4 机位）：
 *      - 左右风蚀古神石拱翼（简洁无多余突兀圆箍与十二面体碎石块）+ 24 面真凹槽古典残柱鼓石
 *      - 4 道极纤细高斯羽化半透明淡青丝缕气流带（零粗水管，严格避开石拱柱体）
 *   3. R3 中景祭坛神柱与古石台立面精雕：
 *      - 沿后弧 8 根希腊科林斯神柱间改建通透低矮古典大理石雕栏护槛（彻底移除与希腊柱冲突的尖顶哥特拱）
 *      - 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿绸幡（无中世纪十字盾、无独立落地旗杆）
 *   4. R4 全景建筑/仪器全量接触阴影贴花（零暗黑油斑水洼贴花）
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
  const bannerAnimators = [];
  const dustAnimators = [];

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
    const ember = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.15, 1)), iceRuneGlowMat);
    ember.scale.set(1.15, 0.58, 1.15);
    ember.position.y = 0.96;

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
   * 【一】R2：电影级前景框景 — 残破古神石拱、真凹槽古典残柱鼓石与高斯羽化细风丝
   *       经 4 机位精确视锥验算：x = ±8.65, z = 5.15 仅在 hero/far 极左右边缘构图，
   *       彻底删除突兀白圆箍、低模十二面体石骰与粗塑胶水管！
   * ========================================================================== */
  const cliffPierGeo = tracker.geo(new THREE.ConeGeometry(1.65, 3.8, 10));
  cliffPierGeo.rotateX(Math.PI);

  // 真凹槽古典风化大理石残柱鼓石几何工厂（14 道凹槽 + 上下微斜风蚀端面，零粗陋 10 边圆柱）
  function createFlutedRuinDrumGeo(rTop, rBot, height, flutes = 14) {
    const radSegs = flutes * 3;
    const stride = radSegs + 1;
    const hSegs = 6;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let iy = 0; iy <= hSegs; iy++) {
      const v = iy / hSegs;
      const edgeFade = Math.min(1.0, Math.min(v / 0.14, (1.0 - v) / 0.14));
      for (let ix = 0; ix <= radSegs; ix++) {
        const u = ix / radSegs;
        const th = u * Math.PI * 2;
        const fp = (u * flutes) % 1.0;
        let groove = 0;
        if (fp > 0.15 && fp < 0.85) {
          groove = Math.sin(((fp - 0.15) / 0.70) * Math.PI);
        }
        const r = (rBot + (rTop - rBot) * v) - groove * 0.036 * edgeFade;
        const slant = v * (Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025);
        pos.push(Math.cos(th) * r, v * height + slant, Math.sin(th) * r);
        uv.push(u * 2.0, v);
      }
    }
    for (let iy = 0; iy < hSegs; iy++) {
      for (let ix = 0; ix < radSegs; ix++) {
        const a = iy * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // 顶部斜断石质封盖
    const topCenter = pos.length / 3;
    pos.push(0, height + 0.03, 0);
    uv.push(0.5, 0.5);
    const rimStart = pos.length / 3;
    for (let ix = 0; ix < radSegs; ix++) {
      const u = ix / radSegs;
      const th = u * Math.PI * 2;
      const r = rTop - 0.01;
      const slant = Math.cos(th) * 0.075 + Math.sin(th * 2.0) * 0.025;
      pos.push(Math.cos(th) * r, height + slant, Math.sin(th) * r);
      uv.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
    }
    for (let ix = 0; ix < radSegs; ix++) {
      idx.push(topCenter, rimStart + ((ix + 1) % radSegs), rimStart + ix);
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function addForegroundBrokenArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 7.45,
      frameWidth = 0.42,
      depth = 0.52,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.35, z);
    wing.rotation.y = rotY;

    // 主体精雕古神石拱（简洁干净，绝不套突兀白圆箍、绝不粘十二面体碎石骰！）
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

    // 拱顶清雅倒角雪瓷拱心冠石（与石拱一体贴合）
    const keystone = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.46, 0.24, depth + 0.14)),
      porcelainStoneMat
    );
    keystone.position.set(0, height + 0.06, 0);
    const keystoneGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.50, 0.05, depth + 0.18)),
      champagneGoldMat
    );
    keystoneGold.position.set(0, height + 0.19, 0);
    wing.add(keystone, keystoneGold);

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

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残破古神石拱翼（hero/far 边缘 10% 电影框景，near/props 100% 零遮挡）
  addForegroundBrokenArchWing(-8.65, fgEdgeZ + 1.80, 0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52 });
  addForegroundBrokenArchWing(8.65, fgEdgeZ + 1.80, -0.52, { width: 2.55, height: 7.45, frameWidth: 0.42, depth: 0.52 });

  // 东西远端漫游崖翼续接框景石拱
  addForegroundBrokenArchWing(-17.4, fgEdgeZ + 1.35, 0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46 });
  addForegroundBrokenArchWing(17.4, fgEdgeZ + 1.35, -0.46, { width: 2.20, height: 6.40, frameWidth: 0.36, depth: 0.46 });

  // 极左右下角古典 14 凹槽大理石残柱鼓石与倒角大理石残块（替代旧 10 边圆柱 + 十二面体 + 发光塑料箍）
  const flutedDrumGeo = createFlutedRuinDrumGeo(0.50, 0.56, 1.48, 14);
  const drumBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.66, 0.12),
    new THREE.Vector2(0.59, 0.22),
    new THREE.Vector2(0.56, 0.28),
  ], 24));
  const marbleBlockGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.44, 0.68));

  const cornerStoneSpecs = [
    { x: -7.65, y: 0.12, z: 6.08, ry: 0.34, rz: 0.09, sc: 0.94, isBlock: false },
    { x: -8.55, y: 0.22, z: 6.52, ry: -0.42, rz: -0.14, sc: 0.88, isBlock: true },
    { x: 7.65, y: 0.12, z: 6.08, ry: -0.34, rz: -0.09, sc: 0.94, isBlock: false },
    { x: 8.55, y: 0.22, z: 6.52, ry: 0.42, rz: 0.14, sc: 0.88, isBlock: true },
  ];
  cornerStoneSpecs.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);
    cg.rotation.set(0.04, cs.ry, cs.rz);
    cg.scale.setScalar(cs.sc);
    if (cs.isBlock) {
      const blk = new THREE.Mesh(marbleBlockGeo, weatheredStoneMat);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.74)), porcelainStoneMat);
      cap.position.y = 0.25;
      cg.add(blk, cap);
    } else {
      const base = new THREE.Mesh(drumBaseGeo, porcelainStoneMat);
      const drum = new THREE.Mesh(flutedDrumGeo, weatheredStoneMat);
      drum.position.y = 0.24;
      cg.add(base, drum);
    }
    group.add(cg);
  });

  // 4 道极纤细、边缘高斯羽化的半透明淡冰青微风丝缕（彻底淘汰粗 17cm LED 水管，严格远离前景石拱！）
  function addFeatheredWindWisp(pointsArr, halfWidth, colA, colB, speed, phase, baseOpacity = 0.24) {
    const curve = new THREE.CatmullRomCurve3(pointsArr);
    const segs = 44;
    const pts = curve.getPoints(segs);
    const positions = [];
    const uvs = [];
    const indices = [];
    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      curve.getTangent(u, tangent).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize();
      normal.crossVectors(side, tangent).normalize();
      const twist = u * Math.PI * 1.35 + phase;
      const taper = Math.sin(u * Math.PI);
      const hw = halfWidth * (0.28 + 0.72 * taper);
      const ox = (side.x * Math.cos(twist) + normal.x * Math.sin(twist)) * hw;
      const oy = (side.y * Math.cos(twist) + normal.y * Math.sin(twist)) * hw;
      const oz = (side.z * Math.cos(twist) + normal.z * Math.sin(twist)) * hw;
      const p = pts[i];
      positions.push(p.x - ox, p.y - oy, p.z - oz);
      positions.push(p.x + ox, p.y + oy, p.z + oz);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uPhase: { value: phase },
        uOpacity: { value: baseOpacity },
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
          // 横向高斯羽化边缘，零硬管轮廓
          float across = (vUv.y - 0.5) * 2.0;
          float gauss = exp(-across * across * 6.5);
          float endFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.74, vUv.x);
          float flow = 0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * uSpeed + uPhase);
          float wisp = smoothstep(0.18, 0.94, flow) * 0.72 + 0.28;
          vec3 col = mix(uColA, uColB, gauss * 0.65 + flow * 0.25);
          float alpha = clamp(gauss * endFade * wisp * uOpacity, 0.0, 0.42);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    windFlowShaders.push({ mat, baseOpacity, speed });
    return mesh;
  }

  // 高空左右外翼掠风丝缕（严格避开前景石拱框景与中央视线）
  addFeatheredWindWisp([
    new THREE.Vector3(-14.2, 7.6, 2.2),
    new THREE.Vector3(-11.4, 8.9, 1.4),
    new THREE.Vector3(-8.4, 9.8, 0.8),
    new THREE.Vector3(-5.6, 10.3, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.6, 0.3, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(-13.8, 3.4, 1.6),
    new THREE.Vector3(-11.8, 4.6, 0.8),
    new THREE.Vector3(-10.2, 6.0, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.1, 2.0, 0.19);

  addFeatheredWindWisp([
    new THREE.Vector3(14.2, 7.7, 2.2),
    new THREE.Vector3(11.4, 9.0, 1.4),
    new THREE.Vector3(8.4, 9.9, 0.8),
    new THREE.Vector3(5.6, 10.4, 0.4),
  ], 0.075, 0x9ce3ff, 0xf2fbff, 2.7, 1.5, 0.24);

  addFeatheredWindWisp([
    new THREE.Vector3(13.8, 3.5, 1.6),
    new THREE.Vector3(11.8, 4.7, 0.8),
    new THREE.Vector3(10.2, 6.1, 0.2),
  ], 0.055, 0xf2dba0, 0xe8f8ff, 3.0, 3.6, 0.19);

  /* ==========================================================================
   * 【二】R3：中景后弧希腊柱列精雅低矮大理石雕栏护槛 + 顺风翻卷天翼绸幡
   *       - 彻底移除与希腊柱格格不入的 6 道尖顶哥特石拱，改为低矮古典柱间石栏与香槟金压顶
   *       - 正中 3-4 跨保持极低神坛石槛，让手绘雪峰与风暴眼苍穹全景通透呼吸！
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

  // 沿后弧相邻希腊神柱间铺设通透低矮古典大理石护栏（h = 0.62m，零尖顶哥特拱遮挡！）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.056, 0.40),
  ], 10));

  const balustradeBays = [
    { a: 0, b: 1, w: 2.30 },
    { a: 1, b: 2, w: 2.30 },
    { a: 2, b: 3, w: 2.25 },
    { a: 4, b: 5, w: 2.25 },
    { a: 5, b: 6, w: 2.30 },
    { a: 6, b: 7, w: 2.30 },
  ];

  balustradeBays.forEach((bay) => {
    const pa = pillarCoords[bay.a];
    const pb = pillarCoords[bay.b];
    const mx = (pa.x + pb.x) * 0.5;
    const mz = (pa.z + pb.z) * 0.5;
    const dx = pb.x - pa.x;
    const dz = pb.z - pa.z;
    const rotY = Math.atan2(-dz, dx);

    const bayG = new THREE.Group();
    bayG.position.set(mx, 0.0, mz);
    bayG.rotation.y = rotY;

    // 底部古大理石栏座 + 上沿雕纹扶手与香槟金细线
    const sill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.30, 0.20, 0.44)),
      weatheredStoneMat
    );
    sill.position.y = 0.10;
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.36, 0.09, 0.46)),
      porcelainStoneMat
    );
    rail.position.y = 0.62;
    const railGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bay.w + 0.26, 0.03, 0.49)),
      champagneGoldMat
    );
    railGold.position.y = 0.67;
    bayG.add(sill, rail, railGold);

    // 5 根古典车床大理石小栏柱，通透雅致
    for (let k = -2; k <= 2; k++) {
      const bal = new THREE.Mesh(balusterGeo, porcelainStoneMat);
      bal.position.set(k * (bay.w * 0.19), 0.19, 0);
      bayG.add(bal);
    }
    group.add(bayG);
  });

  // 正中 3-4 跨仅铺设低矮雕纹神坛护槛（高 0.44m，让风暴眼苍穹全景完美呈现！）
  {
    const p3 = pillarCoords[3];
    const p4 = pillarCoords[4];
    const mx = (p3.x + p4.x) * 0.5;
    const mz = (p3.z + p4.z) * 0.5;
    const lowCurb = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.65, 0.36, 0.54)),
      porcelainStoneMat
    );
    lowCurb.position.set(mx, 0.18, mz);
    const goldInlay = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.35, 0.05, 0.58)),
      champagneGoldMat
    );
    goldInlay.position.set(mx, 0.38, mz);
    group.add(lowCurb, goldInlay);
  }

  // 8 根后弧神柱底层轻盈雪瓷阶缘护环（尊重古典阿提卡柱础，零杂乱贴盒！）
  const plinthMoldingGeo = tracker.geo(new THREE.CylinderGeometry(1.02, 1.14, 0.14, 16));
  pillarCoords.forEach((pc) => {
    const collar = new THREE.Mesh(plinthMoldingGeo, porcelainStoneMat);
    collar.position.set(pc.x, 0.07, pc.z);
    group.add(collar);
  });

  // 左右两侧浮空断桥石台精雕斜角压边线脚与香槟金圆柱角饰（零裸八面体）
  const bridgeEdgeGeo = tracker.geo(new THREE.BoxGeometry(2.36, 0.09, 0.16));
  const bridgeCornerCapGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.085, 0.14, 10));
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
        corner.position.set(st.x + ox, 0.07, -st.d * 0.46 + 0.35);
        group.add(corner);
      });
    });
  });

  // 4 面悬于完整主柱、迎风顺流翻卷 38°–52° 的天翼风纹神殿古绸幡
  // （彻底删除 2 根独立落地雨伞旗杆，彻底替换中世纪十字盾纹章为苍穹羽翼与风眼螺旋纹！）
  function createSkyWingBannerTex(primaryHex, accentHex) {
    if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
      return null;
    }
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx2d = c.getContext('2d');
    if (!ctx2d) return null;

    // 冰蓝天青丝绸渐变底色
    const bg = ctx2d.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, primaryHex);
    bg.addColorStop(0.65, '#1d6ab8');
    bg.addColorStop(1, '#12468a');
    ctx2d.fillStyle = bg;
    ctx2d.fillRect(0, 0, 256, 512);

    // 丝绸纵褶柔光
    const sheen = ctx2d.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, 'rgba(10,24,52,0.22)');
    sheen.addColorStop(0.45, 'rgba(230,248,255,0.14)');
    sheen.addColorStop(1, 'rgba(10,24,52,0.24)');
    ctx2d.fillStyle = sheen;
    ctx2d.fillRect(0, 0, 256, 512);

    // 精致香槟金双道边缘滚线
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 7;
    ctx2d.strokeRect(14, 14, 228, 484);
    ctx2d.lineWidth = 2;
    ctx2d.strokeRect(26, 26, 204, 460);

    const cx = 128;
    const cy = 200;

    // 中央苍穹风眼螺旋纹（阿基米德优雅旋涡 + 外围星轨）
    ctx2d.save();
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 3.2;
    ctx2d.beginPath();
    for (let s = 0; s <= 90; s++) {
      const t = s / 90;
      const a = t * Math.PI * 3.8;
      const r = 4 + t * 30;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (s === 0) ctx2d.moveTo(px, py);
      else ctx2d.lineTo(px, py);
    }
    ctx2d.stroke();

    // 展翼风神圣羽（左右对称三层流线羽翼，替代旧中世纪十字盾）
    [-1, 1].forEach((side) => {
      ctx2d.strokeStyle = accentHex;
      ctx2d.lineWidth = 3.5;
      for (let f = 0; f < 3; f++) {
        const oy = f * 18 - 10;
        const reach = 82 - f * 14;
        ctx2d.beginPath();
        ctx2d.moveTo(cx + side * 24, cy + oy + 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.62), cy + oy - 24, cx + side * reach, cy + oy - 8);
        ctx2d.quadraticCurveTo(cx + side * (reach * 0.56), cy + oy + 6, cx + side * 26, cy + oy + 14);
        ctx2d.stroke();
      }
    });

    // 底部修长风流几何尾饰
    ctx2d.strokeStyle = 'rgba(220, 248, 255, 0.72)';
    ctx2d.lineWidth = 2.4;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy + 48);
    ctx2d.lineTo(cx, 396);
    ctx2d.moveTo(cx - 26, cy + 72);
    ctx2d.quadraticCurveTo(cx - 10, 340, cx - 28, 412);
    ctx2d.moveTo(cx + 26, cy + 72);
    ctx2d.quadraticCurveTo(cx + 10, 340, cx + 28, 412);
    ctx2d.stroke();
    ctx2d.restore();

    const tex = tracker.tex(new THREE.CanvasTexture(c));
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  const bannerTexRoyal = createSkyWingBannerTex('#1b5dd6', '#eed184');
  const bannerTexCerulean = createSkyWingBannerTex('#2577bd', '#f4dc98');

  function createWindSweptBanner(w, h, tex, fallbackColor, windTiltRad) {
    const holder = new THREE.Group();

    // 顶部古铜横杆与柱侧挂架
    const rodLen = w + 0.24;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, rodLen, 10)), champagneGoldMat);
    rod.rotation.z = Math.PI * 0.5;
    holder.add(rod);

    const finGeo = tracker.geo(new THREE.SphereGeometry(0.048, 8, 8));
    [-rodLen * 0.5, rodLen * 0.5].forEach((fx) => {
      const fin = new THREE.Mesh(finGeo, champagneGoldMat);
      fin.position.x = fx;
      holder.add(fin);
    });

    // 多段燕尾丝绸旗面（预设 38°–52° 顺风弧形飘展，并由 update 逐帧注入流动风浪）
    const segsX = 12;
    const segsY = 22;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(w, h, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const baseCoords = new Float32Array(pos.count * 2); // (u, downT)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = Math.max(0, Math.min(1, x / w + 0.5));
      const downT = Math.max(0, Math.min(1, 0.5 - y / h)); // 0 at top rod, 1 at bottom tip
      baseCoords[i * 2] = u;
      baseCoords[i * 2 + 1] = downT;
    }

    const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex || null,
      color: tex ? 0xffffff : fallbackColor,
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.castShadow = true;
    holder.add(clothMesh);

    function applyBillow(elapsed, windStr) {
      const effTilt = windTiltRad * (0.86 + Math.min(0.45, windStr * 0.22));
      const sinT = Math.sin(effTilt);
      const cosT = Math.cos(effTilt);
      const waveAmp = 0.11 + windStr * 0.07;

      for (let i = 0; i < pos.count; i++) {
        const u = baseCoords[i * 2];
        const downT = Math.max(0, baseCoords[i * 2 + 1]);
        // 燕尾下摆收口
        const centerDist = Math.abs(u - 0.5) * 2.0;
        const swallow = downT > 0.78 ? (1.0 - centerDist) * ((downT - 0.78) / 0.22) * h * 0.16 : 0;
        const arcLen = Math.max(0, downT * h - swallow);
        // 顺风 38°–52° 悬链线吹扬 + 高频丝绸涟漪
        const curveFactor = Math.pow(downT, 1.28);
        const bx = (u - 0.5) * w + arcLen * sinT * (0.62 + 0.48 * curveFactor);
        const by = -arcLen * cosT + Math.sin(downT * 6.4 - elapsed * 5.2 + u * 2.1) * waveAmp * downT * 0.55;
        const bz = Math.sin(downT * 7.8 - elapsed * 6.0 + u * 3.2) * waveAmp * downT
                 + Math.cos(downT * 3.8 - elapsed * 3.4) * waveAmp * 0.45 * curveFactor;
        pos.setXYZ(i, bx, by, bz);
      }
      pos.needsUpdate = true;
      clothGeo.computeVertexNormals();
    }

    applyBillow(0, 0.85);
    return { holder, applyBillow };
  }

  const bannerSpecs = [
    { x: pillarCoords[0].x + 0.46, y: 6.55, z: pillarCoords[0].z + 0.56, ry: 0.42, w: 0.86, h: 2.95, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.74 },
    { x: pillarCoords[2].x + 0.30, y: 6.75, z: pillarCoords[2].z + 0.62, ry: 0.22, w: 0.82, h: 2.85, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.80 },
    { x: pillarCoords[5].x - 0.30, y: 6.95, z: pillarCoords[5].z + 0.62, ry: -0.22, w: 0.82, h: 2.85, tex: bannerTexRoyal, col: 0x1b5dd6, tilt: 0.84 },
    { x: pillarCoords[7].x - 0.46, y: 6.75, z: pillarCoords[7].z + 0.56, ry: -0.42, w: 0.86, h: 2.95, tex: bannerTexCerulean, col: 0x2577bd, tilt: 0.78 },
  ];

  bannerSpecs.forEach((bs, idx) => {
    const b = createWindSweptBanner(bs.w, bs.h, bs.tex, bs.col, bs.tilt);
    b.holder.position.set(bs.x, bs.y, bs.z);
    b.holder.rotation.y = bs.ry;
    group.add(b.holder);
    bannerAnimators.push({ applyBillow: b.applyBillow, phase: idx * 1.05 });
  });

  /* ==========================================================================
   * 【三】R4：全场景柱脚/石阶/石碑/仪器全量接触阴影（已彻底移除暗黑油斑水洼贴花！）
   * ========================================================================== */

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
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.75;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 符文自发光呼吸与雷电响应
    const runeBreath = 1.0 + 0.16 * Math.sin(elapsed * 2.6) + lightning * 0.45;
    iceRuneGlowMat.emissiveIntensity = (1.15 + dusk * 0.22 + night * 0.30) * runeBreath;
    goldRuneGlowMat.emissiveIntensity = (1.05 + dusk * 0.25 + night * 0.28) * runeBreath;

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

    // 3. 高空羽化淡青微风丝缕流动
    const windBoost = 0.82 + wind * 0.72;
    for (let i = 0; i < windFlowShaders.length; i++) {
      const wf = windFlowShaders[i];
      wf.mat.uniforms.uTime.value = elapsed * windBoost;
      wf.mat.uniforms.uOpacity.value = Math.min(0.36, wf.baseOpacity * (0.85 + wind * 0.28 + lightning * 0.18));
    }

    // 4. 4 面柱悬天翼神殿古绸幡顺风 38°–52° 翻卷浪涌
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.applyBillow(elapsed + ba.phase, wind);
    }

    // 5. 螺旋升腾魔力星尘粒子更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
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
    bannerAnimators.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
