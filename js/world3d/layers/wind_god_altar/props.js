/**
 * js/world3d/layers/wind_god_altar/props.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 英雄级核心细致物品景与史诗微交互层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex、严防遮挡风暴眼核心铁律：
 *   1. R5 英雄级核心奇观（全零 PointLight，以自发光材质 + Shader + glowDisc 吃 Bloom）：
 *      - 2 块高细分噪声风蚀古神殿大理石残块（分列左右极外侧苍穹 |x| = 12.6，零陀螺双锥与呼啦圈）
 *      - 古剑痕石台（(-3.95, -1.95)：车床古典雪瓷圆座 + 裂隙雕刻花岗岩体 + ExtrudeGeometry 斜嵌古剑残锋
 *        + 车床古典大理石斜坡书台 lecternGroup + 历代试剑羊皮古卷）
 *      - 冰青与香槟金共振星环（移至右前通透侧位 (+6.85, +1.95) 彻底解耦浑天风仪，精简优雅轮廓 + 嵌套晶簇核心）
 *   2. R7 螺旋升腾冰青香槟金魔力光尘（H.createSunbeamDustMotes）+ 全动态零 GC update
 *   3. R8 保留 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互，地面光环远距完全淡隐且隐藏悬浮八面体
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_props_layer';

  const rng = makeSeededRng(20260942);
  const ALTAR_Z = -4.2;

  function getSurfaceY(x, z) {
    const dz = z - ALTAR_Z;
    if (x * x + dz * dz <= 8.30 * 8.30) return 0.004;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 明亮通透日系奇幻核心材质集合
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf2fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.60,
    metalness: 0.07,
  }));

  const carvedGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbacde4,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.72,
    metalness: 0.08,
  }));

  const cleftGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea5c2,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.07,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughnessMap: roughIron,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const ancientBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b8252,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.84,
  }));

  const steelBladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    emissive: new THREE.Color(0x52dcfa),
    emissiveIntensity: 0.52,
    roughness: 0.18,
    metalness: 0.90,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
  }));

  const gripLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x293b5c,
    roughness: 0.76,
    metalness: 0.08,
  }));

  const iceCyanGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcfbff,
    emissive: new THREE.Color(0x66e6ff),
    emissiveIntensity: 1.75,
    roughness: 0.14,
    metalness: 0.20,
  }));

  const champagneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xf4cf76),
    emissiveIntensity: 1.65,
    roughness: 0.16,
    metalness: 0.32,
  }));

  const scarGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8feff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.95,
    roughness: 0.12,
    metalness: 0.15,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ebd6,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const dustAnimators = [];
  const interactMarkers = [];
  const floatingStones = [];

  /* ==========================================================================
   * 【一】R5 奇观 1：2 块高细分噪声雕刻风蚀神殿大理石残块（极外侧 |x| = 12.6，绝不干扰右翼仪具）
   *       彻底删除旧 8 块双锥呼啦圈陀螺浮石！
   * ========================================================================== */
  function createWeatheredTempleFragmentGeo(radius, seed) {
    const geo = tracker.geo(new THREE.IcosahedronGeometry(radius, 3));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const len = Math.max(0.001, Math.hypot(x, y, z));
      const nx = x / len;
      const ny = y / len;
      const nz = z / len;
      // 多频自然风蚀岩石起伏 + 顶部略平的古神殿石板断面感
      const n1 = Math.sin(nx * 4.2 + seed) * Math.cos(ny * 3.7 - seed * 0.7) * 0.14;
      const n2 = Math.sin(nz * 7.5 + nx * 5.1 + seed * 1.4) * 0.06;
      const flatTop = ny > 0.35 ? (ny - 0.35) * 0.28 : 0.0;
      const scale = 1.0 + n1 + n2 - flatTop;
      x = x * scale * 1.18;
      y = y * scale * 0.72;
      z = z * scale * 0.94;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  const fragmentSpecs = [
    { ax: -12.6, ay: 4.35, az: -6.6, sc: 1.05, spd: 0.48, phase: 0.8, seed: 19.3 },
    { ax: 12.6, ay: 4.50, az: -6.8, sc: 1.00, spd: 0.44, phase: 3.1, seed: 47.7 },
  ];

  fragmentSpecs.forEach((sp) => {
    const fg = new THREE.Group();
    fg.position.set(sp.ax, sp.ay, sp.az);
    fg.scale.setScalar(sp.sc);

    const fragBody = new THREE.Mesh(createWeatheredTempleFragmentGeo(0.52, sp.seed), carvedGraniteMat);
    // 顶部残存的一截倒角古大理石檐口线脚
    const corniceChip = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.48)),
      porcelainStoneMat
    );
    corniceChip.position.set(0.04, 0.24, 0.02);
    corniceChip.rotation.set(0.06, 0.32, -0.08);
    const goldEdge = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.70, 0.028, 0.50)),
      champagneGoldMat
    );
    goldEdge.position.set(0.04, 0.32, 0.02);
    goldEdge.rotation.copy(corniceChip.rotation);
    fg.add(fragBody, corniceChip, goldEdge);

    group.add(fg);
    floatingStones.push({ group: fg, spec: sp });
  });

  /* ==========================================================================
   * 【二】R5 奇观 2：古剑痕石台（x: -3.95, z: -1.95）+ 车床大理石斜坡经卷书台
   *       车床古典圆座 + 自然斜劈裂隙花岗岩体（彻底消除八边形婚礼蛋糕与井字黑胶带！）
   * ========================================================================== */
  const swordDaisX = -3.95;
  const swordDaisZ = -1.95;
  const swordDaisGroup = new THREE.Group();
  swordDaisGroup.name = 'wind_altar_sword_scar_dais';
  swordDaisGroup.position.set(swordDaisX, getSurfaceY(swordDaisX, swordDaisZ), swordDaisZ);
  swordDaisGroup.rotation.y = 0.22;
  group.add(swordDaisGroup);

  // 底层接触阴影（覆盖完整石台）
  swordDaisGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.15, d: 2.15, opacity: 0.42, y: 0.010 })
  );

  // 优雅车床雪瓷古典圆台基座（36 段顺滑旋削曲线 + 单道细香槟金嵌线，彻底告别八边形蛋糕）
  const daisLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(1.02, 0.09),
    new THREE.Vector2(0.94, 0.14),
    new THREE.Vector2(0.90, 0.22),
    new THREE.Vector2(0.84, 0.27),
    new THREE.Vector2(0.80, 0.38),
    new THREE.Vector2(0.75, 0.42),
    new THREE.Vector2(0.002, 0.42),
  ], 36));
  const daisBaseMesh = new THREE.Mesh(daisLatheGeo, porcelainStoneMat);
  daisBaseMesh.castShadow = true;
  daisBaseMesh.receiveShadow = true;

  const daisGoldLine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.014, 8, 36)), champagneGoldMat);
  daisGoldLine.rotation.x = Math.PI * 0.5;
  daisGoldLine.position.y = 0.23;
  swordDaisGroup.add(daisBaseMesh, daisGoldLine);

  // 自然被一剑斜劈裂开的双瓣雕塑花岗岩块（高细分有机起伏 + 深嵌岩缝青金剑意微光，零井字贴片！）
  function createCleftGraniteHalfGeo(sideSign, seed) {
    const geo = tracker.geo(new THREE.IcosahedronGeometry(0.56, 3));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // 沿劈裂平面干净切开，保留凌厉光滑剑断内壁与沧桑自然外廓
      const isCutFace = sideSign < 0 ? (x > -0.02) : (x < 0.02);
      if (isCutFace) {
        x = sideSign * 0.02;
      } else {
        const rough = 1.0 + Math.sin(y * 7.5 + z * 5.2 + seed) * 0.11 + Math.cos(x * 8.1 - y * 4.4) * 0.06;
        x *= rough * 1.12;
        z *= rough * 1.05;
      }
      // 底部坐稳于圆台表面 y=0，上部微微高耸
      y = (y + 0.46) * 0.54;
      if (y < 0.0) y = 0.0;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  const cleftRoot = new THREE.Group();
  cleftRoot.position.y = 0.40;
  cleftRoot.rotation.y = 0.28;
  const rockHalfL = new THREE.Mesh(createCleftGraniteHalfGeo(-1, 11.4), cleftGraniteMat);
  rockHalfL.position.set(-0.045, 0, 0);
  rockHalfL.rotation.z = 0.055;
  rockHalfL.castShadow = true;
  rockHalfL.receiveShadow = true;
  const rockHalfR = new THREE.Mesh(createCleftGraniteHalfGeo(1, 29.8), cleftGraniteMat);
  rockHalfR.position.set(0.045, 0, 0);
  rockHalfR.rotation.z = -0.055;
  rockHalfR.castShadow = true;
  rockHalfR.receiveShadow = true;

  // 隐藏于花岗岩裂隙深处的细窄青金剑意光脉（优雅克制，绝不外溢成黑胶带）
  const cleftSeamGlow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.026, 0.36, 0.78)),
    scarGlowMat
  );
  cleftSeamGlow.position.set(0, 0.24, 0);
  cleftRoot.add(rockHalfL, rockHalfR, cleftSeamGlow);
  swordDaisGroup.add(cleftRoot);

  // ExtrudeGeometry 精雕倾斜半嵌古剑残锋（真实斜角宽剑轮廓 + 翼状黄铜护手 + 车床剑柄 + 冰晶球首）
  const embeddedSwordGroup = new THREE.Group();
  embeddedSwordGroup.position.set(0.02, 0.66, 0.02);
  embeddedSwordGroup.rotation.set(0.08, 0.28, -0.32); // 凌厉斜插于岩缝中

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.085, -0.22);
  bladeShape.lineTo(0.085, -0.22);
  bladeShape.lineTo(0.072, 0.68);
  // 古战场斩断缺口斜锋
  bladeShape.lineTo(0.042, 0.78);
  bladeShape.lineTo(-0.025, 0.92);
  bladeShape.lineTo(-0.068, 0.76);
  bladeShape.lineTo(-0.076, 0.52);
  bladeShape.lineTo(-0.056, 0.46); // 刃侧细小崩口
  bladeShape.lineTo(-0.078, 0.40);
  bladeShape.closePath();

  const bladeExtrudeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  bladeExtrudeGeo.translate(0, 0, -0.014);
  const brokenBladeMesh = new THREE.Mesh(bladeExtrudeGeo, steelBladeMat);
  brokenBladeMesh.castShadow = true;

  // 剑脊冰青符文血槽辉光线
  const fullerLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.024, 0.88, 0.064)),
    scarGlowMat
  );
  fullerLine.position.set(-0.005, 0.34, 0);

  // 展翼香槟金古铜护手（双翼弯曲）
  const guardCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(-0.14, 0.94, 0),
    new THREE.Vector3(-0.28, 1.04, 0),
    new THREE.Vector3(-0.34, 1.12, 0),
  ]);
  const guardCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0.14, 0.94, 0),
    new THREE.Vector3(0.28, 1.04, 0),
    new THREE.Vector3(0.34, 1.12, 0),
  ]);
  const guardL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveL, 12, 0.028, 7, false)), champagneGoldMat);
  const guardR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveR, 12, 0.028, 7, false)), champagneGoldMat);
  const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.09, 0.09)), ancientBronzeMat);
  guardCollar.position.y = 0.95;

  // 车床卷纹剑柄 + 冰晶剑首
  const gripGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.98),
    new THREE.Vector2(0.030, 1.08),
    new THREE.Vector2(0.034, 1.18),
    new THREE.Vector2(0.029, 1.28),
    new THREE.Vector2(0.038, 1.38),
  ], 10));
  const gripMesh = new THREE.Mesh(gripGeo, gripLeatherMat);
  const pommelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 8, 16)), champagneGoldMat);
  pommelRing.position.y = 1.44;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.048, 1)), iceCyanGlowMat);
  pommelGem.position.y = 1.44;

  // 剑痕处轻柔冰青剑气辉晕
  const swordAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordAura = new THREE.Sprite(swordAuraMat);
  swordAura.position.set(0, 0.56, 0);
  swordAura.scale.set(1.75, 1.75, 1);

  embeddedSwordGroup.add(brokenBladeMesh, fullerLine, guardL, guardR, guardCollar, gripMesh, pommelRing, pommelGem, swordAura);
  swordDaisGroup.add(embeddedSwordGroup);

  // 车床精雕古典雪瓷大理石斜坡阅读书台（替代旧灰方砖，清晰避开铭文碑与剑痕石台！）
  const lecternX = -5.68;
  const lecternZ = -0.82;
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(lecternX, getSurfaceY(lecternX, lecternZ), lecternZ);
  lecternGroup.rotation.y = 0.36;

  // 车床经典大理石柱脚与收腰立柱
  const lecPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.17, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.002, 0.80),
  ], 24));
  const lecPed = new THREE.Mesh(lecPedGeo, porcelainStoneMat);
  lecPed.castShadow = true;
  lecPed.receiveShadow = true;

  const lecCollarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.015, 8, 24)), champagneGoldMat);
  lecCollarLow.rotation.x = Math.PI * 0.5;
  lecCollarLow.position.y = 0.14;
  const lecCollarHigh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 24)), champagneGoldMat);
  lecCollarHigh.rotation.x = Math.PI * 0.5;
  lecCollarHigh.position.y = 0.72;

  // 优雅 20° 倾斜雪瓷大理石书案面板 + 香槟金护书挡沿
  const deskPivot = new THREE.Group();
  deskPivot.position.set(0, 0.86, 0);
  deskPivot.rotation.x = 0.35; // 20° 舒适阅读倾角

  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.56)), porcelainStoneMat);
  deskBoard.castShadow = true;
  deskBoard.receiveShadow = true;
  const deskUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.045, 0.48)), carvedGraniteMat);
  deskUnder.position.y = -0.045;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.042, 0.036)), champagneGoldMat);
  deskLip.position.set(0, 0.035, 0.27);
  const deskTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.024, 0.024)), champagneGoldMat);
  deskTrimBack.position.set(0, 0.030, -0.27);
  deskPivot.add(deskBoard, deskUnder, deskLip, deskTrimBack);

  // 古剑谱旧书与展开手稿（平贴斜坡书案，零穿模）
  const swordManuals = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 91,
    withShadow: false,
  });
  swordManuals.position.set(-0.04, 0.032, -0.02);
  swordManuals.rotation.y = 0.08;
  deskPivot.add(swordManuals);

  // 2 卷束以香槟金丝带的古老羊皮剑卷（倚靠书挡内侧）
  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 10));
  scrollTubeGeo.rotateZ(Math.PI * 0.5);
  const scrollTieGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.005, 6, 12));
  scrollTieGeo.rotateY(Math.PI * 0.5);
  [[-0.20, 0.056, 0.21, 0.06], [0.16, 0.056, 0.21, -0.08]].forEach(([sx, sy, sz, ry]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    sg.add(new THREE.Mesh(scrollTubeGeo, parchmentMat), new THREE.Mesh(scrollTieGeo, champagneGoldMat));
    deskPivot.add(sg);
  });

  lecternGroup.add(
    lecPed,
    lecCollarLow,
    lecCollarHigh,
    deskPivot,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.38, y: 0.010 })
  );
  group.add(lecternGroup);

  /* ==========================================================================
   * 【三】R5 奇观 3：冰青与香槟金共振星环（移至右前清晰通透侧位 x: +6.85, z: +1.95）
   *       彻底与右后浑天风仪 (5.4, -2.85) 解耦，修长纤巧比例（总高 ~2.22m），
   *       每件苍穹仪具皆拥有独立纯净剪影，彻底删除 2 盏维多利亚路灯与鸟屋画框！
   * ========================================================================== */
  const starRingX = 6.85;
  const starRingZ = 1.95;
  const starRingRoot = new THREE.Group();
  starRingRoot.name = 'wind_altar_resonant_star_ring';
  starRingRoot.position.set(starRingX, getSurfaceY(starRingX, starRingZ), starRingZ);
  group.add(starRingRoot);

  // 纤细车床雪瓷香槟金共振祭座 + 接触阴影
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.43, 0.10),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.15, 0.60),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.28, 0.88),
    new THREE.Vector2(0.002, 0.88),
  ];
  const starPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 24)), porcelainStoneMat);
  starPedestal.castShadow = true;
  starPedestal.receiveShadow = true;

  const pedGoldCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarA.rotation.x = Math.PI * 0.5;
  pedGoldCollarA.position.y = 0.18;
  const pedGoldCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarB.rotation.x = Math.PI * 0.5;
  pedGoldCollarB.position.y = 0.84;
  const pedCyanBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 20)), iceCyanGlowMat);
  pedCyanBand.rotation.x = Math.PI * 0.5;
  pedCyanBand.position.y = 0.50;

  // 4 根纤细弧形雕花黄铜托臂环抱上方星环悬浮腔
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.84, 0),
    new THREE.Vector3(0.44, 1.04, 0),
    new THREE.Vector3(0.50, 1.28, 0),
    new THREE.Vector3(0.42, 1.48, 0),
  ]);
  const cradleGeo = tracker.geo(new THREE.TubeGeometry(cradleCurve, 14, 0.016, 7, false));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(cradleGeo, champagneGoldMat);
    arm.rotation.y = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    starRingRoot.add(arm);
  }

  starRingRoot.add(
    starPedestal,
    pedGoldCollarA,
    pedGoldCollarB,
    pedCyanBand,
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.42, y: 0.010 })
  );

  // 同心双轴反向旋转星环核心容器（悬停中心 y = 1.62，通透轻盈）
  const starOrbitHub = new THREE.Group();
  starOrbitHub.position.set(0, 1.62, 0);
  starRingRoot.add(starOrbitHub);

  // 外环（香槟金精雕星轨 + 4 枚微珠节点）
  const outerStarRing = new THREE.Group();
  outerStarRing.rotation.set(0.32, 0.18, 0.12);
  const outerMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.026, 10, 48)), champagneGoldMat);
  const outerFineTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.009, 6, 48)), champagneGlowMat);
  outerStarRing.add(outerMainTorus, outerFineTorus);

  const tickGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.08, 0.020));
  const nodeBeadGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 0.63;
    const ty = Math.sin(a) * 0.63;
    if (i % 2 === 0) {
      const bead = new THREE.Mesh(nodeBeadGeo, iceCyanGlowMat);
      bead.position.set(tx, ty, 0);
      outerStarRing.add(bead);
    } else {
      const tick = new THREE.Mesh(tickGeo, champagneGoldMat);
      tick.position.set(tx, ty, 0);
      tick.rotation.z = a - Math.PI * 0.5;
      outerStarRing.add(tick);
    }
  }
  starOrbitHub.add(outerStarRing);

  // 中环（冰青自发光精雕星轨 + 双侧香槟金护箍，反向旋转）
  const midStarRing = new THREE.Group();
  midStarRing.rotation.set(-0.48, -0.22, -0.26);
  const midMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.022, 10, 40)), iceCyanGlowMat);
  const midTrimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.008, 6, 40)), champagneGoldMat);
  midTrimA.position.z = 0.024;
  const midTrimB = midTrimA.clone();
  midTrimB.position.z = -0.024;
  midStarRing.add(midMainTorus, midTrimA, midTrimB);

  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, champagneGlowMat);
    pearl.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
    midStarRing.add(pearl);
  }
  starOrbitHub.add(midStarRing);

  // 内环（细雕香槟金浑天星环 + 多面棱柱共振晶核，绝非裸八面体！）
  const innerStarRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 32)), champagneGlowMat);
  innerStarRing.add(innerTorus);
  starOrbitHub.add(innerStarRing);

  const corePrism = new THREE.Group();
  const prismUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.11, 0.17, 6)), iceCyanGlowMat);
  prismUpper.position.y = 0.125;
  const prismWaist = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6)), iceCyanGlowMat);
  const prismLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.0, 0.17, 6)), iceCyanGlowMat);
  prismLower.position.y = -0.125;
  const prismBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 18)), champagneGoldMat);
  prismBezel.rotation.x = Math.PI * 0.5;
  corePrism.add(prismUpper, prismWaist, prismLower, prismBezel);
  starOrbitHub.add(corePrism);

  // 共振中心柔和双色辉晕 + 交互扩张共振波环（零 PointLight）
  const starHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x9be8ff,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.set(1.85, 1.85, 1);
  starOrbitHub.add(starHalo);

  const resonanceWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4d58d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const resonanceWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 36)), resonanceWaveMat);
  resonanceWaveRing.rotation.x = -Math.PI * 0.5;
  resonanceWaveRing.position.y = 0.036;
  starRingRoot.add(resonanceWaveRing);

  /* ==========================================================================
   * 【六】R7：英雄道具专属螺旋魔力星尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const heroDustSpecs = [
    {
      x: swordDaisX, y: 1.85, z: swordDaisZ,
      opts: { count: 44, radius: 1.55, height: 3.1, colors: [0x7dd3fc, 0xe0f7ff, 0xf5dc93], size: 19, opacity: 0.74, speed: 0.44, seed: 941 },
    },
    {
      x: starRingX, y: 2.05, z: starRingZ,
      opts: { count: 48, radius: 1.45, height: 3.2, colors: [0xf4d58d, 0x7dd3fc, 0xfff8dc], size: 20, opacity: 0.78, speed: 0.48, seed: 942 },
    },
  ];
  heroDustSpecs.forEach((hd) => {
    const dm = H.createSunbeamDustMotes(tracker, hd.opts);
    dm.position.set(hd.x, hd.y, hd.z);
    group.add(dm);
    dustAnimators.push(dm);
  });

  /* ==========================================================================
   * 【七】R8：新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互
   *       坐标严格位于 walkBounds [-16.5..16.5, -2.4..2.5] 内，严避原景 4 交互与 2 出口：
   *         1. wind_altar_sword_scars         @ (-3.75, -0.35), r = 1.65
   *         2. wind_altar_resonant_star_ring  @ (+3.40, +0.05), r = 1.60
   * ========================================================================== */
  const fxState = {
    swordBurstTimer: 0,
    swordBurstTotal: 4.6,
    swordDialogIdx: 0,

    ringBurstTimer: 0,
    ringBurstTotal: 4.8,
    ringDialogIdx: 0,
  };

  const swordScarLines = [
    '石台斜裂的剑痕深达半尺，断面却光滑得像被骤风一笔裁开。半截青铜古剑仍钉在缝里，指尖靠过去时，能感到极细的冰风正顺着刃脊微微震颤。',
    '旁边摊开的羊皮剑谱已经被高空寒霜浸得发硬，边角留着几行不同笔迹的批注——「第三步切莫迎风硬顶」「听见风眼转静的一瞬再出剑」。看来以前站在这里试剑的人，也吃过不少苦头。',
    '仔细看的话，几道较浅的斩痕彼此交错，像有人反复在同一处拆解着风的轨迹；唯独正中那道最深的裂隙笔直贯穿石阶，大概便是风神当年随手回礼的一剑吧。',
    '高空的风把残页吹得哗啦作响，石缝里的霜蓝小花却纹丝不动。……好吧，既然连古人留下的剑痕都这么坦诚，待会儿试剑的时候，我也不能太偷懒了。',
  ];

  const starRingLines = [
    '冰青与香槟金两道星环彼此逆向错转，掌心刚一靠近，环身刻着的古风纹便轻轻亮了一圈。风暴眼里的魔力比山脚下清澈得多，连呼吸都觉得轻快了些。',
    '双环在交错的瞬间发出一声极清脆的共鸣，像冰晶敲在黄铜钟沿上。外围肆虐的狂风被它们细细梳理过一遍，落在祭坛石坪上的只剩下恰到好处的微风。',
    '如果把自己的魔力稍微调到和星环一致的频率……嗯，环心那枚棱晶立刻跟着转快了半拍。这种借力而非对抗的运转方式，和冰晶护盾的构筑思路倒是异曲同工。',
    '星环散出的微光在湿润石面上映出一圈淡金涟漪。站在万丈云海之上听着风声和星环共振，刚才那点面对列强试炼的紧张，反倒悄悄散去了不少。',
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, getSurfaceY(x, z), z);
    // 永久隐藏悬浮八面体菱标，仅保留靠近后平滑显现的地面微光细环
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z, fadeStart: 2.55, fadeFull: 1.45 });
  }
  addPropInteractMarker(-3.95, -0.35, 0x7dd3fc);
  addPropInteractMarker(6.10, 1.15, 0xe8c776);

  const interactables = [
    {
      id: 'wind_altar_sword_scars',
      label: '细察古剑痕石台与残锋剑迹',
      prompt: '按 [E] 细察古剑痕石台 · 聆听历代试剑者的斩风余韵',
      x: -3.95,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.swordBurstTimer = fxState.swordBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('magic'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: swordDaisX, y: 1.65, z: swordDaisZ });

        const msg = swordScarLines[fxState.swordDialogIdx % swordScarLines.length];
        fxState.swordDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'wind_altar_resonant_star_ring',
      label: '触碰冰青与香槟金共振星环',
      prompt: '按 [E] 调谐共振星环 · 感应风暴眼内的魔力回响',
      x: 6.10,
      z: 1.15,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ringBurstTimer = fxState.ringBurstTotal;
        playSfx('magic');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0xe8c776, intensity: 5.2, x: starRingX, y: 1.85, z: starRingZ });

        const msg = starRingLines[fxState.ringDialogIdx % starRingLines.length];
        fxState.ringDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【八】逐帧零 GC 动态驱动 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let outerRingAngle = 0;
  let midRingAngle = 0;
  let innerRingAngle = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮平滑脉动衰减
    let swordBoost = 0;
    if (fxState.swordBurstTimer > 0) {
      fxState.swordBurstTimer = Math.max(0, fxState.swordBurstTimer - safeDt);
      swordBoost = Math.sin((1 - fxState.swordBurstTimer / fxState.swordBurstTotal) * Math.PI);
    }
    let ringBoost = 0;
    if (fxState.ringBurstTimer > 0) {
      fxState.ringBurstTimer = Math.max(0, fxState.ringBurstTimer - safeDt);
      ringBoost = Math.sin((1 - fxState.ringBurstTimer / fxState.ringBurstTotal) * Math.PI);
    }
    const sharedBoost = Math.max(swordBoost, ringBoost);

    // 3. 外翼 2 块风蚀古神殿大理石残块缓慢宁静浮沉（零陀螺旋转）
    for (let i = 0; i < floatingStones.length; i++) {
      const fs = floatingStones[i];
      const sp = fs.spec;
      fs.group.position.y = sp.ay + Math.sin(elapsed * sp.spd + sp.phase) * 0.22;
      fs.group.rotation.y = Math.sin(elapsed * 0.16 + sp.phase) * 0.18;
    }

    // 4. 古剑痕石台剑气裂隙脉动 + 残剑微颤共鸣
    const scarPulse = 0.88 + 0.14 * Math.sin(elapsed * 3.1);
    scarGlowMat.emissiveIntensity = (1.35 + dusk * 0.22 + night * 0.35 + swordBoost * 2.2 + lightning * 0.5) * scarPulse;
    steelBladeMat.emissiveIntensity = 0.42 + swordBoost * 1.65 + lightning * 0.45;
    embeddedSwordGroup.rotation.z = -0.32 + Math.sin(elapsed * (2.8 + swordBoost * 10.0)) * (0.008 + swordBoost * 0.025);
    swordAuraMat.opacity = Math.min(0.82, (0.28 + night * 0.10 + swordBoost * 0.44) * scarPulse);
    const auraSc = 1.55 + swordBoost * 0.85 + Math.sin(elapsed * 3.6) * 0.10;
    swordAura.scale.set(auraSc, auraSc, 1);

    // 5. 冰青与香槟金共振星环双轴反向流畅旋转 + 交互共振波纹
    const spinRate = 1.0 + wind * 0.28 + ringBoost * 2.4;
    outerRingAngle += safeDt * 0.58 * spinRate;
    midRingAngle -= safeDt * 0.96 * spinRate;
    innerRingAngle += safeDt * 1.48 * spinRate;

    outerStarRing.rotation.z = outerRingAngle;
    outerStarRing.rotation.x = 0.32 + Math.sin(elapsed * 1.1) * 0.12;
    midStarRing.rotation.z = midRingAngle;
    midStarRing.rotation.y = -0.22 + Math.cos(elapsed * 1.35) * 0.16;
    innerStarRing.rotation.y = innerRingAngle;
    innerStarRing.rotation.x = 0.45 + elapsed * 0.65;

    starOrbitHub.position.y = 1.62 + Math.sin(elapsed * 1.8) * 0.06 + ringBoost * 0.12;
    corePrism.rotation.y = -elapsed * (1.2 + ringBoost * 3.4);
    corePrism.rotation.z = Math.sin(elapsed * 2.2) * 0.14;
    const prismSc = 1.0 + ringBoost * 0.24 + 0.05 * Math.sin(elapsed * 4.0);
    corePrism.scale.setScalar(prismSc);

    iceCyanGlowMat.emissiveIntensity = (1.25 + night * 0.30 + sharedBoost * 1.35 + lightning * 0.45) * scarPulse;
    champagneGlowMat.emissiveIntensity = (1.20 + dusk * 0.28 + night * 0.28 + ringBoost * 1.55 + lightning * 0.4) * scarPulse;
    starHaloMat.opacity = Math.min(0.84, 0.34 + night * 0.12 + ringBoost * 0.40 + lightning * 0.20);
    const sHaloSc = 1.85 + ringBoost * 0.95 + Math.sin(elapsed * 3.2) * 0.12;
    starHalo.scale.set(sHaloSc, sHaloSc, 1);

    if (ringBoost > 0.02) {
      const cyc = (elapsed * 1.15) % 1.0;
      const wSc = 0.85 + cyc * 2.65;
      resonanceWaveRing.scale.set(wSc, wSc, 1);
      resonanceWaveMat.opacity = (1.0 - cyc) * (1.0 - cyc) * ringBoost * 0.82;
      resonanceWaveRing.visible = true;
    } else {
      resonanceWaveRing.visible = false;
    }

    // 6. 古书书签与螺旋星尘动态呼吸
    swordManuals.update(elapsed);
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 7. 地面微交互光环近距渐显（远距 opacity = 0 完全隐去，并永久隐藏悬浮八面体）
    const hasPlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed + i * 0.85);
      for (let ci = 1; ci < im.marker.group.children.length; ci++) {
        im.marker.group.children[ci].visible = false;
      }
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(safeEnv.playerX - im.x, safeEnv.playerZ - im.z);
        prox = THREE.MathUtils.clamp((im.fadeStart - dist) / Math.max(0.01, im.fadeStart - im.fadeFull), 0, 1);
        prox = prox * prox * (3 - 2 * prox);
      }
      if (im.ringMesh) {
        im.ringMesh.visible = prox > 0.01;
        if (im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
          im.ringMesh.material.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    dustAnimators.length = 0;
    interactMarkers.length = 0;
    floatingStones.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
