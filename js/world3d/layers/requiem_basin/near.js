/**
 * js/world3d/layers/requiem_basin/near.js
 * 终章 · 安魂之地（requiem_basin）— 前景低矮冰植、中景圣所立面解积木化、安魂冰镜水池与角色接地阴影层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 彻底清理浮空无根角枝与悬空冰锥，绝不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位！
 *
 * 核心分层内容：
 *   - R2 前景外翼落地冻霜低矮耐寒冰植（零浮空树冠/零悬空冰锥/零薄荷绿灌木）
 *   - R3 中景哥特白石圣拱、低矮大理石碑廊压顶与破损雕柱、右翼仪典垂旗（防过曝压制砖缝高光，零左侧重旗撞模）
 *   - R4 4 处极夜深邃冰镜水池（联动主角脚步涟漪）+ 全场景地标、左侧 NPC 艾诺与主角双靴扎实接触 AO 阴影
 *   - R7 克制冷蓝月辉微尘（update 热循环零每帧 GC）
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.15

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpMarble = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const roughMarble = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 极北风暴永夜调校雪瓷石、粗凿灰石、暗金与锻铁材质（压制高光砖缝与顶面死白！）
  const snowMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6bbd4,
    emissive: new THREE.Color(0x10223d),
    emissiveIntensity: 0.10,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughnessMap: roughMarble,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const ashlarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8398b4,
    emissive: new THREE.Color(0x0c1b33),
    emissiveIntensity: 0.10,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.06,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b468,
    emissive: new THREE.Color(0x4a3610),
    emissiveIntensity: 0.14,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const frostSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b6282,
    emissive: new THREE.Color(0x122642),
    emissiveIntensity: 0.12,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.80,
  }));

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const mirrorGlints = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【R2】前景外翼扎实接地耐寒冻霜冰植（已彻底清理 4 组脱离岩壁浮空漂浮的角枝、雪球树冠与悬空冰锥！）
   * ========================================================================== */

  // 前景外翼雪岩旁低调冷蓝冻霜耐寒冰植（紧贴雪面接地，低饱和零死白、零违和翠绿）
  const fgBloomSpots = [
    { x: -13.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0x8ea8c6, w: 1.12, h: 0.42, seed: 511 },
    { x: -7.45,  z: fgEdgeZ + 1.12, style: 'frostBloom', color: 0x829ebd, w: 1.02, h: 0.38, seed: 512 },
    { x: 7.35,   z: fgEdgeZ + 1.10, style: 'frostBloom', color: 0x8ba6c4, w: 1.08, h: 0.40, seed: 514 },
    { x: 13.75,  z: fgEdgeZ + 0.96, style: 'frostBloom', color: 0x809cb8, w: 1.12, h: 0.42, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.76,
      layers: 5,
      color: fb.color,
      swayAmp: 0.032,
      seed: fb.seed,
      withShadow: false,
    });
    cluster.position.set(fb.x, -0.02, fb.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  /* ==========================================================================
   * 【R3】中景安魂石碑、环池石沿与圣所遗柱立面解积木化
   * 重点：中央雪谷主视野（x ∈ [-4.5, +6.5], y > 2.25m）100% 开放，
   * 绝不挡死远谷破冰霞光全景；左右两翼设优雅通透雪瓷白石哥特圣拱与垂旗！
   * ========================================================================== */

  // 1. 两侧通透雪瓷白石哥特圣拱（无实心堵墙，透过尖拱框出远处雪峰与霞光！
  //    左拱平移至风神星仪台阶左侧方平地避开全部 3 级石阶；已彻底移除与矿洞木框重叠的东矿口重复拱架）
  const sanctuaryArches = [
    // (a) 左翼风神星仪台阶左侧方平地：风蚀霜石哥特圣所尖拱门廊（零插穿石阶、连阴影贴花亦零交叠、脚踏 y=0 平地）
    {
      x: -11.40, y: 0.0, z: -5.50, ry: 0.20,
      plinthW: 4.15, plinthD: 1.15,
      opts: {
        width: 3.10, height: 4.85, frameWidth: 0.28, depth: 0.42,
        springRatio: 0.62, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xa4bad4, accentColor: 0xc9a85c, withShadow: true,
      },
    },
    // (b) 右翼老霁断晶柱后方：风蚀安魂霜石哥特遗拱
    {
      x: 14.55, y: 0.0, z: -3.45, ry: -0.18,
      plinthW: 3.50, plinthD: 1.05,
      opts: {
        width: 2.55, height: 4.25, frameWidth: 0.24, depth: 0.36,
        springRatio: 0.60, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0x9eb4ce, accentColor: 0xc6a456, withShadow: true,
      },
    },
  ];

  for (let i = 0; i < sanctuaryArches.length; i++) {
    const sa = sanctuaryArches[i];
    const ag = new THREE.Group();
    ag.position.set(sa.x, sa.y, sa.z);
    if (sa.ry) ag.rotation.y = sa.ry;

    // 阶梯状 PBR 大理石线脚压顶基座
    const stepLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW + 0.34, 0.16, sa.plinthD + 0.26)),
      ashlarStoneMat
    );
    stepLow.position.y = 0.08;
    stepLow.receiveShadow = true;

    const stepTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW, 0.14, sa.plinthD)),
      snowMarbleMat
    );
    stepTop.position.y = 0.22;
    stepTop.receiveShadow = true;

    const archObj = H.createExtrudedGothicArch(tracker, sa.opts);
    archObj.position.y = 0.24;
    if (archObj.stoneMat) {
      archObj.stoneMat.emissive = new THREE.Color(0x10223d);
      archObj.stoneMat.emissiveIntensity = 0.10;
      archObj.stoneMat.roughness = 0.74;
    }
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    ag.add(
      stepLow,
      stepTop,
      archObj,
      H.createContactShadowDecal(tracker, { w: sa.plinthW + 0.9, d: sa.plinthD + 0.9, opacity: 0.42, shape: 'rect' })
    );
    group.add(ag);
  }

  // 2. 中央圣所低矮精雕大理石矮栏压顶与风蚀柱廊遗柱（高度严格 <= 2.15m，绝不挡中央雪谷霞光！）
  const flutedColProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.22, 0.26),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.165, 1.48),
    new THREE.Vector2(0.22, 1.58),
    new THREE.Vector2(0.26, 1.68),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.002, 1.74),
  ];
  const flutedColGeo = tracker.geo(new THREE.LatheGeometry(flutedColProfile, 12));
  const colGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.018, 8, 18));

  const ruinedColonnade = [
    { x: -3.55, z: -5.45, hScale: 1.08, hasCapRing: true },
    { x: 1.85,  z: -5.65, hScale: 0.86, hasCapRing: true },
    { x: 5.25,  z: -5.25, hScale: 1.04, hasCapRing: true },
  ];

  // 有机风化断续错缝低矮残石栏（替代笔直方盒条 lowWallSegs，自然断缺让远湖透入！）
  const makeMasonryStoneGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    sh.moveTo(-bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, bh * 0.5);
    sh.lineTo(-bw * 0.5, bh * 0.5);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const parapetBlockGeo = makeMasonryStoneGeo(0.68, 0.26, 0.50);
  const parapetCapGeo = makeMasonryStoneGeo(0.76, 0.11, 0.58);

  const organicParapetArcs = [
    { startX: -3.15, endX: -1.10, zBase: -5.45, curveZ: -0.22, seed: 11 },
    { startX: 0.35,  endX: 1.65,  zBase: -5.58, curveZ: -0.14, seed: 29 },
    { startX: 2.85,  endX: 4.85,  zBase: -5.32, curveZ: 0.18,  seed: 47 },
  ];
  for (let a = 0; a < organicParapetArcs.length; a++) {
    const seg = organicParapetArcs[a];
    const span = seg.endX - seg.startX;
    const count = Math.max(2, Math.round(span / 0.72));
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const bx = seg.startX + t * span;
      const bz = seg.zBase + Math.sin(t * Math.PI) * seg.curveZ;
      const yaw = (t - 0.5) * -0.18 + ((k * 7 + seg.seed) % 5 - 2) * 0.024;
      const tiltZ = ((k * 3 + seg.seed) % 5 - 2) * 0.018;

      const bLow = new THREE.Mesh(parapetBlockGeo, ashlarStoneMat);
      bLow.position.set(bx, 0.13, bz);
      bLow.rotation.set(0.015, yaw, tiltZ);
      bLow.receiveShadow = true;
      group.add(bLow);

      // 第二层交错残石与自然缺失压顶（打破直尺轮廓）
      if ((k + seg.seed) % 3 !== 0) {
        const bMid = new THREE.Mesh(parapetBlockGeo, (k % 2 === 0) ? snowMarbleMat : ashlarStoneMat);
        bMid.position.set(bx + 0.06, 0.37, bz - 0.02);
        bMid.rotation.set(-0.015, yaw + 0.04, -tiltZ * 0.8);
        bMid.scale.set(0.92, 0.86, 0.96);
        bMid.receiveShadow = true;
        group.add(bMid);

        if ((k + seg.seed) % 2 === 0) {
          const cap = new THREE.Mesh(parapetCapGeo, snowMarbleMat);
          cap.position.set(bx + 0.05, 0.52, bz - 0.01);
          cap.rotation.set(0.02, yaw + 0.02, tiltZ * 1.1);
          cap.receiveShadow = true;
          group.add(cap);
        }
      }
    }
    const midX = (seg.startX + seg.endX) * 0.5;
    const shDecal = H.createContactShadowDecal(tracker, { w: span + 0.75, d: 1.05, opacity: 0.34, shape: 'rect' });
    shDecal.position.set(midX, 0.012, seg.zBase);
    group.add(shDecal);
  }

  for (let i = 0; i < ruinedColonnade.length; i++) {
    const rc = ruinedColonnade[i];
    const pg = new THREE.Group();
    pg.position.set(rc.x, 0, rc.z);

    const col = new THREE.Mesh(flutedColGeo, snowMarbleMat);
    col.scale.set(1, rc.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    if (rc.hasCapRing) {
      const ring = new THREE.Mesh(colGoldRingGeo, champagneGoldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.56 * rc.hScale;
      pg.add(ring);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.38 }));
    group.add(pg);
  }

  // 4. 右翼 GPT 二次元冰晶纹章安魂仪典垂旗（banner_asra_ice 1:2 黄金比例零拉伸；
  //    精准内移至 sanctuaryArches[1] 右立柱直段 y=2.62 < springY=2.79 避让拱肩轮廓，横杆右端通过锻金壁挂悬臂铆接右立柱正面，零切穿、零向外悬空！）
  const bannerSpecs = [
    // 右翼老霁圣拱右柱内侧霜晶安魂仪典垂旗（严格对齐拱体 ry=-0.18，拱局部 x=+0.88, z=+0.29）
    { x: 15.364, y: 2.62, z: -3.007, ry: -0.18, w: 0.64, h: 1.28, key: 'banner_asra_ice' },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.046,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xd4b66e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#a4bedc',
          accentColor: '#caa85c',
          emblem: 'crystal',
          swallowtail: false,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    // 贴实铆接于 sanctuaryArches[1] 右立柱正面的香槟金壁挂托座与下斜撑悬臂架
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.30, 0.04)), champagneGoldMat);
    wallPlate.position.set(0.46, -0.04, -0.10);
    const armHoriz = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.12, 8)), champagneGoldMat);
    armHoriz.rotation.x = Math.PI * 0.5;
    armHoriz.position.set(0.46, 0.032, -0.05);
    const strutCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.46, -0.16, -0.09),
      new THREE.Vector3(0.22, 0.018, 0.0)
    );
    const armStrut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 6, 0.014, 8, false)), champagneGoldMat);
    banner.add(wallPlate, armHoriz, armStrut);
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】极北永夜静谧安魂冰镜水池（4 处深蓝冰镜+脚步涟漪）与全场景/NPC/主角扎实接触阴影
   * ========================================================================== */

  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  // 自然羽化极夜冻霜薄冰岸线着色器（克制冰蓝亮度，零发白死白斑）
  const poolCrustPlaneGeo = tracker.geo(new THREE.PlaneGeometry(2.6, 2.6, 1, 1));
  poolCrustPlaneGeo.rotateX(-Math.PI * 0.5);

  function createSnowCrustRimMesh(seed) {
    const crustMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uSeed: { value: seed * 0.37 },
        uCrustCol: { value: new THREE.Color(0x7ca0c8) },
        uIceCol: { value: new THREE.Color(0x3a6494) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uSeed;
        uniform vec3 uCrustCol;
        uniform vec3 uIceCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          float organic = 1.0 + 0.14 * cos(2.0 * ang + uSeed) + 0.09 * sin(3.0 * ang - uSeed * 1.3) + 0.05 * cos(5.0 * ang + uSeed * 2.1);
          float r = length(p) / organic;
          // 紧贴冰镜水岸羽化的柔和薄雪冰壳边环（内沿清晰柔入深蓝水镜，外沿无缝融进永夜雪原）
          float ring = smoothstep(0.66, 0.88, r) * (1.0 - smoothstep(0.92, 1.18, r));
          float frostNoise = 0.68 + 0.32 * sin(ang * 9.0 + r * 14.0 + uSeed) * cos(ang * 5.0 - uSeed);
          float alpha = clamp(ring * frostNoise * 0.42, 0.0, 0.44);
          if (alpha < 0.005) discard;
          vec3 col = mix(uIceCol, uCrustCol, smoothstep(0.76, 1.02, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const m = new THREE.Mesh(poolCrustPlaneGeo, crustMat);
    m.renderOrder = 2;
    return m;
  }

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，深邃极夜冰镜！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0x3b679a, baseOp: 0.74, alwaysRipple: true, seed: 109 },
    // ② 西侧月影反射池（位于默认出生点与风神圣拱前）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0x325b8c, baseOp: 0.70, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0x426fa2, baseOp: 0.72, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0x335d8c, baseOp: 0.68, alwaysRipple: false, seed: 421 },
  ];

  for (let i = 0; i < mirrorPoolSpecs.length; i++) {
    const mp = mirrorPoolSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: mp.rx,
      radiusZ: mp.rz,
      color: mp.col,
      opacity: mp.baseOp,
      seed: mp.seed,
      ripples: true,
      alwaysRipple: mp.alwaysRipple,
      y: 0.034, // 精确高于 leyWeb (0.028)，零 Z-fighting
    });
    // 深冷冰蓝湿边，融入极夜雪原
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x2c4e78);
      puddle.children[0].material.opacity = 0.22;
    }
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 柔和羽化融雪薄冰岸壳
    const crustRim = createSnowCrustRimMesh(mp.seed);
    crustRim.scale.set(mp.rx * 1.04, 1, mp.rz * 1.04);
    crustRim.position.set(mp.x, 0.036, mp.z);
    group.add(crustRim);

    // 克制冷银月光水面微漾（大幅压低叠加亮度，零发白光斑）
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0x6ea8e0 : 0x5c96d2,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.82, 1, mp.rz * 0.78);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.10 : 0.08 });

    puddleEntries.push({
      puddle,
      x: mp.x,
      z: mp.z,
      rx: mp.rx,
      rz: mp.rz,
      baseOp: mp.baseOp,
      lastStepRipple: -10,
    });
  }

  // 4 株岸缘多瓣晶莹冰莲花（双层弧形剔透冰晶花瓣 + 香槟金花蕊，零 transmission，点缀冰镜池岸！）
  const lotusPetalShape = new THREE.Shape();
  lotusPetalShape.moveTo(0, 0);
  lotusPetalShape.quadraticCurveTo(0.068, 0.06, 0.042, 0.145);
  lotusPetalShape.quadraticCurveTo(0.014, 0.185, 0, 0.205);
  lotusPetalShape.quadraticCurveTo(-0.014, 0.185, -0.042, 0.145);
  lotusPetalShape.quadraticCurveTo(-0.068, 0.06, 0, 0);
  const lotusPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(lotusPetalShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 8,
  }));
  lotusPetalGeo.translate(0, 0, -0.005);
  const iceLotusPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4eeff,
    emissive: new THREE.Color(0x2868a8),
    emissiveIntensity: 0.26,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  }));
  const lotusPadGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.018, 12));
  const lotusCoreGeo = tracker.geo(new THREE.SphereGeometry(0.036, 10, 8));
  [
    { x: 0.55,  z: 0.96, sc: 1.05, ry: 0.4 },
    { x: 3.12,  z: 0.42, sc: 0.92, ry: 1.7 },
    { x: -3.55, z: -0.22, sc: 0.96, ry: 2.5 },
    { x: 8.55,  z: 1.24, sc: 1.00, ry: 0.9 },
  ].forEach((lt) => {
    const lg = new THREE.Group();
    lg.position.set(lt.x, 0.032, lt.z);
    lg.rotation.y = lt.ry;
    lg.scale.setScalar(lt.sc);
    const pad = new THREE.Mesh(lotusPadGeo, frostSteelMat);
    pad.position.y = 0.009;
    lg.add(pad);
    // 外层 8 瓣舒展 + 内层 6 瓣微拢
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(lotusPetalGeo, iceLotusPetalMat);
      petal.rotation.x = 1.08;
      petal.position.set(0, 0.022, 0.035);
      pHolder.add(petal);
      lg.add(pHolder);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.26;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = a;
      const petal = new THREE.Mesh(lotusPetalGeo, iceLotusPetalMat);
      petal.scale.set(0.76, 0.78, 0.85);
      petal.rotation.x = 0.64;
      petal.position.set(0, 0.030, 0.022);
      pHolder.add(petal);
      lg.add(pHolder);
    }
    const core = new THREE.Mesh(lotusCoreGeo, champagneGoldMat);
    core.scale.set(1.0, 0.65, 1.0);
    core.position.y = 0.052;
    lg.add(core);
    group.add(lg);
  });

  // 全场景既有地标、NPC 与主角底部接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity, shape = 'oval', y = 0.012, color = 0x071022, name = '') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color,
    });
    sh.position.set(x, y, z);
    if (name) sh.name = name;
    group.add(sh);
    return sh;
  }

  // (a) 核心地标底部接触阴影
  addShadow(-2.15, -2.15, 2.15, 1.48, 0.46, 'oval'); // 诺曼底垂坠披风与骑士盔
  addShadow(4.8, -1.1, 4.10, 3.60, 0.42, 'oval');    // 索尔希里奥多自然雪丘祭台
  addShadow(9.2, -5.2, 8.60, 6.40, 0.48, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.48, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.25, 1.85, 0.42, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.45, 1.45, 0.44, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣（P1 同步后退至 z=-3.45 彻底让出两架重弩）、重盾、弩架与引火盆
  addShadow(-10.1, -3.45, 6.20, 1.85, 0.46, 'rect');
  addShadow(-9.60, -0.14, 1.46, 1.46, 0.52, 'oval'); // 火油引火盆
  addShadow(-10.75, -2.58, 1.25, 1.85, 0.42, 'rect'); // 左弩架
  addShadow(-8.75, -2.58, 1.25, 1.85, 0.42, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.48, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.48, 'rect');
  // (d) 6 组前景有机覆雪冰川岩（对齐 fgRockSpots，中央视野完全洁净！）
  [
    [-18.8, 3.65, 3.4, 2.3],
    [-12.8, 4.15, 2.9, 1.9],
    [-6.65, 4.35, 2.6, 1.8],
    [6.55,  4.38, 2.7, 1.8],
    [12.85, 4.12, 3.1, 2.0],
    [18.75, 3.58, 3.5, 2.4],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.40, 'oval'));

  // (e) FIX-06：左侧银发深蓝大衣 NPC 艾诺 (-10.5, 1.72) 双靴正下方扎实双层接触 AO 阴影（与希尔维亚齐平！）
  addShadow(-10.5, 1.72, 2.08, 0.96, 0.38, 'oval', 0.021, 0x081326, 'aino_boot_ao_penumbra');
  addShadow(-10.5, 1.72, 1.38, 0.54, 0.74, 'oval', 0.026, 0x040914, 'aino_boot_contact_shadow');

  // (f) FIX-06：主角希尔维亚动态跟随柔和接地 AO 阴影（柔化脚下任何亮斑并强化双靴踩雪接地感）
  const playerFootShadowOuter = addShadow(-4.0, 1.05, 1.86, 0.84, 0.28, 'oval', 0.020, 0x081326, 'sylvia_boot_ao_penumbra');
  const playerFootShadow = addShadow(-4.0, 1.05, 1.26, 0.50, 0.52, 'oval', 0.025, 0x050b18, 'sylvia_boot_contact_shadow');

  /* ==========================================================================
   * 【R7】极北永夜冷银与幽蓝极光微尘（克制不透明度，零白天强暖黄）
   * ========================================================================== */
  const dustSpecs = [
    // 中央安魂冰镜水池与诺曼底裂口上空：极光幽蓝冷银微尘
    {
      x: 1.2, y: 2.95, z: -0.65, rz: -0.14,
      opts: {
        count: 72, width: 10.6, height: 5.4, depth: 5.2,
        colors: [0x7cc8f8, 0xcce8ff, 0x5ea8e6, 0x94c4ec],
        size: 16, opacity: 0.46, speed: 0.28, seed: 911,
      },
    },
    // 西侧风神圣拱与镜池：冷月银蓝微尘
    {
      x: -5.8, y: 3.10, z: -1.85, rz: -0.18,
      opts: {
        count: 52, width: 7.4, height: 5.0, depth: 4.4,
        colors: [0x7ec4f4, 0xd4ecff, 0x62a4e2, 0x94c4ec],
        size: 15, opacity: 0.42, speed: 0.26, seed: 912,
      },
    },
    // 东侧索尔希里奥多圣剑与古龙融冰区：冷银淡金微尘
    {
      x: 8.2, y: 3.25, z: -1.45, rz: 0.14,
      opts: {
        count: 60, width: 9.2, height: 5.4, depth: 4.8,
        colors: [0x94d2fc, 0xdfeeff, 0xead8a4, 0x76b8ec],
        size: 16, opacity: 0.45, speed: 0.30, seed: 913,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 动态实时更新循环 update(dt, elapsed, env)（零每帧对象分配）与完整释放
   * ========================================================================== */
  const cPoolDay = new THREE.Color(0x9ec6ea);
  const cPoolDusk = new THREE.Color(0x7c748c);
  const cPoolNight = new THREE.Color(0x234878);
  const tmpPoolCol = new THREE.Color();

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 1.0;
    const sun = safeEnv.sunFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 落地耐寒冰植轻风微摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }

    // 2. 右翼安魂仪典垂旗随风舒展
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 3. 4 处极夜深邃冰镜水池：深蓝寒冰镜面 + 脚步涟漪 + 希尔维亚动态接地 AO 阴影同步
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      playerFootShadow.position.set(px, 0.025, pz);
      playerFootShadowOuter.position.set(px, 0.020, pz);
    }
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    tmpPoolCol.copy(cPoolDay);
    if (dusk > 0.01) tmpPoolCol.lerp(cPoolDusk, dusk * 0.65);
    if (night > 0.01) tmpPoolCol.lerp(cPoolNight, night * 0.90);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.color.copy(tmpPoolCol);
        pe.puddle.material.opacity = Math.min(0.84, pe.baseOp * (0.86 + rain * 0.16 + sun * 0.08));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.44) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 1.05) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    for (let i = 0; i < mirrorGlints.length; i++) {
      const mg = mirrorGlints[i];
      mg.mat.opacity = Math.min(
        0.24,
        mg.baseOp * (0.82 + 0.18 * Math.sin(elapsed * 1.4 + mg.phase) + sun * 0.25 + dusk * 0.15 + lightning * 0.35)
      );
    }

    // 4. 极夜冷蓝光尘粒子与哥特拱光感同步
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    mirrorGlints.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
