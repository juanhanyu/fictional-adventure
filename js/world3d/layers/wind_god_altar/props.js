/**
 * js/world3d/layers/wind_god_altar/props.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 英雄级核心细致物品景与史诗微交互层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex、严防遮挡风暴眼核心铁律：
 *   1. R5 英雄级核心奇观（全零 PointLight，以自发光材质 + Shader + glowDisc 吃 Bloom）：
 *      - 旋转风纹浮石阵列（8 块刻纹多面体浮石分列祭坛左右外翼 |x| >= 5.6，自转 + 椭圆公转 + 冰青风纹槽线）
 *      - 古剑痕石台（(-3.75, -2.05)：三层八角阶梯石基 + 发光剑气裂痕 + ExtrudeGeometry 斜嵌古剑残锋
 *        + 历代试剑羊皮古卷石几 H.createDetailedBookstack + 青金风灯 H.createCarvedLanternPost(withLight:false)
 *        + 古神试炼铭文星穹画框石碑 H.createOrnateFramePainting，带安全 document 检查）
 *      - 冰青与香槟金共振星环（(+3.45, -1.55)：车床雪瓷黄铜祭座 + 同心双轴反向旋转精雕镂空星轨环与晶石节点
 *        + 中央双锥共振棱晶 + 伴生香槟金风灯 H.createCarvedLanternPost(withLight:false)）
 *   2. R6 次级微细节：8 处石缝顽强伏风的高山霜草/云间苔花（H.createLayeredFoliageCluster）、
 *      祭坛石缝风化石屑/风卷古羊皮残页/冰蓝风晶碎粒（H.createGroundScatterCluster + InstancedMesh 晶粒）
 *   3. R7 螺旋升腾冰青香槟金魔力光尘（H.createSunbeamDustMotes）+ 全动态零 GC update
 *   4. R8 新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互（严避原景 4 交互与 2 出口）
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
    color: 0xc5d6eb,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.74,
    metalness: 0.08,
  }));

  const deepScarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x203556,
    roughness: 0.85,
    metalness: 0.12,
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

  const foliageItems = [];
  const scatterClusters = [];
  const dustAnimators = [];
  const interactMarkers = [];
  const floatingStones = [];
  const carvedLanterns = [];

  /* ==========================================================================
   * 【一】R5 奇观 1：旋转风纹浮石阵列（8 块刻纹多面体浮石分列祭坛左右外翼 |x| >= 5.6）
   *       绝不挡死风暴眼核心与中央三道巨环，以自发光冰青槽线 + 香槟金刻环吃 Bloom
   * ========================================================================== */
  const stoneCoreGeoA = tracker.geo(new THREE.DodecahedronGeometry(0.56, 0));
  const stoneCoreGeoB = tracker.geo(new THREE.OctahedronGeometry(0.62, 0));
  const stoneCapGeo = tracker.geo(new THREE.ConeGeometry(0.42, 0.56, 6));
  const runeGrooveRingGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 8, 28));
  const goldAccentRingGeo = tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 6, 28));
  const microShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  const floatingStoneSpecs = [
    // 左翼旋转风纹浮石群
    { ax: -5.65, ay: 3.45, az: -2.65, orbRx: 0.34, orbRz: 0.24, sc: 0.92, spd: 0.78, spin: 0.52, phase: 0.4, cyanFirst: true },
    { ax: -8.35, ay: 5.15, az: -3.55, orbRx: 0.44, orbRz: 0.32, sc: 1.08, spd: 0.62, spin: -0.44, phase: 1.9, cyanFirst: false },
    { ax: -11.35, ay: 3.15, az: -2.25, orbRx: 0.38, orbRz: 0.28, sc: 0.96, spd: 0.72, spin: 0.58, phase: 3.3, cyanFirst: true },
    { ax: -10.15, ay: 6.45, az: -5.90, orbRx: 0.52, orbRz: 0.36, sc: 1.18, spd: 0.52, spin: -0.38, phase: 4.8, cyanFirst: false },
    // 右翼旋转风纹浮石群
    { ax: 5.65, ay: 3.55, az: -2.65, orbRx: 0.34, orbRz: 0.24, sc: 0.92, spd: 0.76, spin: -0.52, phase: 1.2, cyanFirst: false },
    { ax: 8.35, ay: 5.25, az: -3.55, orbRx: 0.44, orbRz: 0.32, sc: 1.08, spd: 0.64, spin: 0.46, phase: 2.7, cyanFirst: true },
    { ax: 11.35, ay: 3.20, az: -2.25, orbRx: 0.38, orbRz: 0.28, sc: 0.96, spd: 0.70, spin: -0.56, phase: 4.1, cyanFirst: false },
    { ax: 10.15, ay: 6.50, az: -5.90, orbRx: 0.52, orbRz: 0.36, sc: 1.18, spd: 0.54, spin: 0.40, phase: 5.5, cyanFirst: true },
  ];

  floatingStoneSpecs.forEach((sp, idx) => {
    const fg = new THREE.Group();
    fg.position.set(sp.ax, sp.ay, sp.az);
    fg.scale.setScalar(sp.sc);

    const spinPivot = new THREE.Group();
    fg.add(spinPivot);

    // 精雕刻纹浮石主核 + 上下尖棱石冠
    const body = new THREE.Mesh(idx % 2 === 0 ? stoneCoreGeoA : stoneCoreGeoB, porcelainStoneMat);
    body.scale.set(0.88, 1.32, 0.88);
    const capTop = new THREE.Mesh(stoneCapGeo, carvedGraniteMat);
    capTop.position.y = 0.76;
    const capBot = new THREE.Mesh(stoneCapGeo, carvedGraniteMat);
    capBot.rotation.x = Math.PI;
    capBot.position.y = -0.76;
    spinPivot.add(body, capTop, capBot);

    // 嵌于石身的冰青自发光风纹槽环 + 外围倾斜香槟金风轨细环
    const runeRing = new THREE.Mesh(runeGrooveRingGeo, sp.cyanFirst ? iceCyanGlowMat : champagneGlowMat);
    runeRing.rotation.set(Math.PI * 0.46, 0, 0.24);
    const goldRing = new THREE.Mesh(goldAccentRingGeo, sp.cyanFirst ? champagneGoldMat : iceCyanGlowMat);
    goldRing.rotation.set(-Math.PI * 0.36, 0.28, -0.32);
    spinPivot.add(runeRing, goldRing);

    // 2 枚伴随公转的微晶石碎粒
    const satPivot = new THREE.Group();
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(microShardGeo, side < 0 ? iceCyanGlowMat : champagneGlowMat);
      sh.position.set(side * 0.86, side * 0.22, 0);
      satPivot.add(sh);
    });
    fg.add(satPivot);

    // 柔和辉光贴片（吃 Bloom，零 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: sp.cyanFirst ? 0x7dd3fc : 0xf4d58d,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.2, 2.2, 1);
    fg.add(halo);

    group.add(fg);
    floatingStones.push({
      group: fg,
      spinPivot,
      satPivot,
      haloMat,
      spec: sp,
    });
  });

  /* ==========================================================================
   * 【二】R5 奇观 2：古剑痕石台（x: -3.75, z: -2.05）+ 古剑谱石几 + 风灯 + 星穹壁画石碑
   *       位于 hero/near/props 三机位视野黄金展示区，完全避开中央圆台与左侧刻铭碑
   * ========================================================================== */
  const swordDaisX = -3.95;
  const swordDaisZ = -1.95;
  const swordDaisGroup = new THREE.Group();
  swordDaisGroup.name = 'wind_altar_sword_scar_dais';
  swordDaisGroup.position.set(swordDaisX, getSurfaceY(swordDaisX, swordDaisZ), swordDaisZ);
  swordDaisGroup.rotation.y = 0.20;
  group.add(swordDaisGroup);

  // 底层接触阴影（覆盖完整阶梯石台）
  swordDaisGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.24, d: 2.24, opacity: 0.46, y: 0.010 })
  );

  // 三层精雕八角阶梯古石台 + 香槟金嵌边
  const step1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.98, 1.06, 0.18, 8)), carvedGraniteMat);
  step1.position.y = 0.09;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.94, 0.20, 8)), porcelainStoneMat);
  step2.position.y = 0.28;
  step2.castShadow = true;
  step2.receiveShadow = true;
  const step3 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.74, 0.26, 8)), porcelainStoneMat);
  step3.position.y = 0.50;
  step3.castShadow = true;
  step3.receiveShadow = true;

  const stepTrim1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.018, 8, 24)), champagneGoldMat);
  stepTrim1.rotation.x = Math.PI * 0.5;
  stepTrim1.position.y = 0.19;
  const stepTrim2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.71, 0.018, 8, 24)), champagneGoldMat);
  stepTrim2.rotation.x = Math.PI * 0.5;
  stepTrim2.position.y = 0.39;
  const topSlabRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.022, 8, 24)), ancientBronzeMat);
  topSlabRing.rotation.x = Math.PI * 0.5;
  topSlabRing.position.y = 0.63;
  swordDaisGroup.add(step1, step2, step3, stepTrim1, stepTrim2, topSlabRing);

  // 石台顶面交叉古剑气裂痕（深槽 + 冰青发光剑气纹路）
  const scarSpecs = [
    { len: 1.16, w: 0.065, ry: 0.28, ox: 0.0, oz: 0.0, main: true },
    { len: 0.76, w: 0.036, ry: -0.62, ox: 0.16, oz: -0.10, main: false },
    { len: 0.62, w: 0.030, ry: 0.95, ox: -0.18, oz: 0.12, main: false },
  ];
  scarSpecs.forEach((sc) => {
    const channel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sc.len, 0.024, sc.w * 1.45)),
      deepScarMat
    );
    channel.position.set(sc.ox, 0.632, sc.oz);
    channel.rotation.y = sc.ry;
    const glowLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sc.len * 0.94, 0.016, sc.w * 0.62)),
      scarGlowMat
    );
    glowLine.position.set(sc.ox, 0.640, sc.oz);
    glowLine.rotation.y = sc.ry;
    swordDaisGroup.add(channel, glowLine);
  });

  // ExtrudeGeometry 精雕倾斜半嵌古剑残锋（真实斜角宽剑轮廓 + 翼状黄铜护手 + 车床剑柄 + 冰晶配重球）
  const embeddedSwordGroup = new THREE.Group();
  embeddedSwordGroup.position.set(0.04, 0.62, 0.02);
  embeddedSwordGroup.rotation.set(0.10, 0.24, -0.34); // 凌厉斜插剑姿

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
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), iceCyanGlowMat);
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

  // 历代试炼者遗留古剑谱石几 + H.createDetailedBookstack + 羊皮卷轴（(-5.52, 0, -1.72)）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(-5.52, getSurfaceY(-5.52, -1.72), -1.72);
  lecternGroup.rotation.y = 0.34;
  const lecBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.42, 0.62)), carvedGraniteMat);
  lecBase.position.y = 0.21;
  lecBase.castShadow = true;
  lecBase.receiveShadow = true;
  const lecTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.68)), porcelainStoneMat);
  lecTop.position.y = 0.44;
  const lecTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.028, 0.65)), champagneGoldMat);
  lecTrim.position.y = 0.14;
  lecternGroup.add(
    lecBase,
    lecTop,
    lecTrim,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 0.88, opacity: 0.42, y: 0.010, shape: 'rect' })
  );

  // 古剑谱旧书与展开手稿（H.createDetailedBookstack）
  const swordManuals = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 91,
    withShadow: true,
  });
  swordManuals.position.set(-0.08, 0.472, 0.02);
  swordManuals.rotation.y = 0.18;
  lecternGroup.add(swordManuals);

  // 2 卷束以香槟金丝带的古老羊皮剑卷
  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10));
  scrollTubeGeo.rotateZ(Math.PI * 0.5);
  const scrollTieGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 12));
  scrollTieGeo.rotateY(Math.PI * 0.5);
  [[-0.24, 0.508, 0.20, 0.24], [-0.14, 0.508, 0.24, -0.18]].forEach(([sx, sy, sz, ry]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    sg.add(new THREE.Mesh(scrollTubeGeo, parchmentMat), new THREE.Mesh(scrollTieGeo, champagneGoldMat));
    lecternGroup.add(sg);
  });
  group.add(lecternGroup);

  // 古神试炼铭文石碑画框（(-8.45, 0, -1.75)：雪瓷石座 + H.createOrnateFramePainting 星穹风眼壁画，带安全 document 检查）
  const muralSteleGroup = new THREE.Group();
  muralSteleGroup.position.set(-8.45, getSurfaceY(-8.45, -1.75), -1.75);
  muralSteleGroup.rotation.y = 0.32;
  group.add(muralSteleGroup);

  const muralPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 0.54)), carvedGraniteMat);
  muralPlinth.position.y = 0.21;
  muralPlinth.castShadow = true;
  const muralBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 1.54, 0.22)), porcelainStoneMat);
  muralBack.position.y = 1.20;
  muralBack.castShadow = true;
  const muralCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.06, 0.38, 4)), carvedGraniteMat);
  muralCrown.rotation.y = Math.PI * 0.25;
  muralCrown.scale.set(1.02, 1.0, 0.32);
  muralCrown.position.y = 2.16;
  const muralGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), iceCyanGlowMat);
  muralGem.position.set(0, 2.40, 0.04);
  muralSteleGroup.add(
    muralPlinth,
    muralBack,
    muralCrown,
    muralGem,
    H.createContactShadowDecal(tracker, { w: 1.88, d: 0.88, opacity: 0.44, y: 0.010, shape: 'rect' })
  );

  let trialMuralPainting = null;
  if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
    trialMuralPainting = H.createOrnateFramePainting(tracker, {
      width: 1.32,
      height: 1.02,
      frameWidth: 0.095,
      subject: 'starry',
      seed: 9,
      frameColor: 0xe5c372,
      withLightBar: true,
      withPointLight: false,
      scale: 1.0,
    });
    trialMuralPainting.position.set(0, 1.24, 0.12);
    muralSteleGroup.add(trialMuralPainting);
  } else {
    // 无 document 运行环境（如纯 Node 冒烟）安全退化为石雕镶金嵌板
    const fallbackFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.98, 0.05)), champagneGoldMat);
    fallbackFrame.position.set(0, 1.24, 0.13);
    const fallbackCore = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 0.78)), deepScarMat);
    fallbackCore.position.set(0, 1.24, 0.16);
    muralSteleGroup.add(fallbackFrame, fallbackCore);
  }

  /* ==========================================================================
   * 【三】R5 奇观 3：冰青与香槟金共振星环（x: +3.45, z: -1.55）
   *       同心双轴反向旋转精雕黄铜/冰晶镂空星轨环 + 节点晶石 + 双锥共振核心，
   *       顶高约 2.75m，绝不遮挡后方 y=6.4 巨型符文石环与风暴眼核心！
   * ========================================================================== */
  const starRingX = 3.45;
  const starRingZ = -1.55;
  const starRingRoot = new THREE.Group();
  starRingRoot.name = 'wind_altar_resonant_star_ring';
  starRingRoot.position.set(starRingX, getSurfaceY(starRingX, starRingZ), starRingZ);
  group.add(starRingRoot);

  // 车床雪瓷香槟金共振祭座 + 接触阴影
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.54, 0.12),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.20, 0.68),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.42, 0.96),
    new THREE.Vector2(0.36, 1.02),
    new THREE.Vector2(0.002, 1.02),
  ];
  const starPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 16)), porcelainStoneMat);
  starPedestal.castShadow = true;
  starPedestal.receiveShadow = true;

  const pedGoldCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.022, 8, 24)), champagneGoldMat);
  pedGoldCollarA.rotation.x = Math.PI * 0.5;
  pedGoldCollarA.position.y = 0.22;
  const pedGoldCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.022, 8, 24)), champagneGoldMat);
  pedGoldCollarB.rotation.x = Math.PI * 0.5;
  pedGoldCollarB.position.y = 0.96;
  const pedCyanBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 20)), iceCyanGlowMat);
  pedCyanBand.rotation.x = Math.PI * 0.5;
  pedCyanBand.position.y = 0.58;

  // 4 根弧形雕花黄铜托臂环抱上方星环悬浮腔
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.96, 0),
    new THREE.Vector3(0.58, 1.18, 0),
    new THREE.Vector3(0.68, 1.48, 0),
    new THREE.Vector3(0.56, 1.72, 0),
  ]);
  const cradleGeo = tracker.geo(new THREE.TubeGeometry(cradleCurve, 14, 0.022, 7, false));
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
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.46, y: 0.010 })
  );

  // 同心双轴反向旋转星环核心容器（悬停中心 y = 1.88）
  const starOrbitHub = new THREE.Group();
  starOrbitHub.position.set(0, 1.88, 0);
  starRingRoot.add(starOrbitHub);

  // 外环（香槟金精雕镂空星轨 + 8 枚刻纹刻度 + 4 枚冰青棱晶节点）
  const outerStarRing = new THREE.Group();
  outerStarRing.rotation.set(0.32, 0.18, 0.12);
  const outerMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.80, 0.036, 10, 48)), champagneGoldMat);
  const outerFineTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.012, 6, 48)), champagneGlowMat);
  outerStarRing.add(outerMainTorus, outerFineTorus);

  const tickGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.11, 0.026));
  const nodeGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 0.84;
    const ty = Math.sin(a) * 0.84;
    if (i % 2 === 0) {
      const gem = new THREE.Mesh(nodeGemGeo, iceCyanGlowMat);
      gem.position.set(tx, ty, 0);
      gem.rotation.z = a;
      outerStarRing.add(gem);
    } else {
      const tick = new THREE.Mesh(tickGeo, champagneGoldMat);
      tick.position.set(tx, ty, 0);
      tick.rotation.z = a - Math.PI * 0.5;
      outerStarRing.add(tick);
    }
  }
  starOrbitHub.add(outerStarRing);

  // 中环（冰青自发光精雕星轨 + 双侧香槟金护箍 + 6 枚星珠，反向旋转）
  const midStarRing = new THREE.Group();
  midStarRing.rotation.set(-0.48, -0.22, -0.26);
  const midMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.030, 10, 40)), iceCyanGlowMat);
  const midTrimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.010, 6, 40)), champagneGoldMat);
  midTrimA.position.z = 0.032;
  const midTrimB = midTrimA.clone();
  midTrimB.position.z = -0.032;
  midStarRing.add(midMainTorus, midTrimA, midTrimB);

  const pearlGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, champagneGlowMat);
    pearl.position.set(Math.cos(a) * 0.60, Math.sin(a) * 0.60, 0);
    midStarRing.add(pearl);
  }
  starOrbitHub.add(midStarRing);

  // 内环（细雕香槟金浑天星环 + 双锥冰金共振核心棱晶）
  const innerStarRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.018, 8, 32)), champagneGlowMat);
  innerStarRing.add(innerTorus);
  starOrbitHub.add(innerStarRing);

  const corePrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), iceCyanGlowMat);
  corePrism.scale.set(0.82, 1.48, 0.82);
  starOrbitHub.add(corePrism);

  // 共振中心柔和双色辉晕 + 交互扩张共振波环（零 PointLight）
  const starHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x9be8ff,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.set(2.35, 2.35, 1);
  starOrbitHub.add(starHalo);

  const resonanceWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4d58d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const resonanceWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.74, 0.88, 36)), resonanceWaveMat);
  resonanceWaveRing.rotation.x = -Math.PI * 0.5;
  resonanceWaveRing.position.y = 0.036;
  starRingRoot.add(resonanceWaveRing);

  /* ==========================================================================
   * 【四】2 盏古神青金与香槟金雕花风灯（H.createCarvedLanternPost，严格 withLight: false！）
   *       左右对称守望古剑痕石台与共振星环，辅以柔和地面辉光倒影池吃 Bloom
   * ========================================================================== */
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  const lanternSpecs = [
    { x: -3.45, z: -3.28, ry: -0.78, color: 0x7dd3fc, height: 2.38, tag: 'sword' },
    { x: 4.52, z: -1.95, ry: Math.PI + 0.42, color: 0xf4d382, height: 2.35, tag: 'ring' },
  ];

  lanternSpecs.forEach((ls, idx) => {
    const sy = getSurfaceY(ls.x, ls.z);
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'curved',
      color: ls.color,
      ironColor: 0x2a3a54,
      goldTrim: true,
      withLight: false, // 绝对零新增 PointLight！
      withShadow: true,
      scale: 0.94,
    });
    post.position.set(ls.x, sy, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(ls.x + Math.cos(ls.ry) * 0.55, sy + 0.016, ls.z - Math.sin(ls.ry) * 0.55);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.65, tag: ls.tag });
  });

  /* ==========================================================================
   * 【五】R6 次级微细节与高空神韵：
   *       - 8 处石缝顽强伏风的高山霜草/云间苔花（H.createLayeredFoliageCluster）
   *       - 祭坛石缝风化石屑 / 风卷羊皮残页 / 冰蓝风晶碎粒（H.createGroundScatterCluster + InstancedMesh）
   * ========================================================================== */
  const alpineFoliageSpecs = [
    { x: -8.15, z: -5.35, style: 'frostBloom', variant: 'bush', w: 1.05, h: 0.62, d: 0.92, seed: 701 },
    { x: 8.15, z: -5.35, style: 'frostBloom', variant: 'bush', w: 1.05, h: 0.62, d: 0.92, seed: 702 },
    { x: -5.92, z: -2.92, style: 'frostBloom', variant: 'flowerbed', w: 0.94, h: 0.46, d: 0.72, seed: 703 },
    { x: -2.95, z: -2.75, style: 'wisteria', variant: 'flowerbed', w: 0.86, h: 0.42, d: 0.64, seed: 704 },
    { x: 4.55, z: -2.42, style: 'frostBloom', variant: 'flowerbed', w: 0.88, h: 0.44, d: 0.66, seed: 705 },
    { x: 7.45, z: -2.45, style: 'wisteria', variant: 'flowerbed', w: 0.92, h: 0.46, d: 0.68, seed: 706 },
    { x: -12.15, z: 2.38, style: 'frostBloom', variant: 'flowerbed', w: 0.98, h: 0.48, d: 0.64, seed: 707 },
    { x: 12.25, z: 2.38, style: 'frostBloom', variant: 'flowerbed', w: 0.98, h: 0.48, d: 0.64, seed: 708 },
  ];

  alpineFoliageSpecs.forEach((af) => {
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: af.variant,
      style: af.style,
      width: af.w,
      height: af.h,
      depth: af.d,
      layers: 6,
      swayAmp: 0.068,
      seed: af.seed,
      withShadow: true,
    });
    cluster.position.set(af.x, getSurfaceY(af.x, af.z), af.z);
    group.add(cluster);
    foliageItems.push(cluster);
  });

  // 地面石缝散落风化石屑、风卷古羊皮残页与淡冰晶碎瓣（H.createGroundScatterCluster）
  const scatterSpecs = [
    // 祭坛边缘风化石屑
    { x: -4.2, z: -2.4, opts: { type: 'pebbles', count: 24, radius: 2.6, scale: 0.76, color: 0xc2d4ea, y: 0.022, seed: 801 } },
    { x: 4.2, z: -2.1, opts: { type: 'pebbles', count: 24, radius: 2.5, scale: 0.76, color: 0xc2d4ea, y: 0.022, seed: 802 } },
    { x: -10.8, z: 0.9, opts: { type: 'pebbles', count: 18, width: 3.4, depth: 2.6, scale: 0.72, color: 0xb6c8df, y: 0.018, seed: 803 } },
    { x: 10.8, z: 0.9, opts: { type: 'pebbles', count: 18, width: 3.4, depth: 2.6, scale: 0.72, color: 0xb6c8df, y: 0.018, seed: 804 } },
    // 风卷古羊皮剑谱残页（散落在古剑痕石台与左侧铭文碑附近干燥石坪）
    { x: -4.45, z: -1.18, opts: { type: 'papers', count: 6, radius: 1.05, scale: 0.86, color: 0x1658eb, y: 0.026, seed: 811 } },
    { x: -6.35, z: -1.78, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.82, color: 0xc89b44, y: 0.026, seed: 812 } },
    // 冰青微霜花瓣/风晶碎粒（点缀在共振星环与中央石坪边沿）
    { x: 3.45, z: -0.95, opts: { type: 'petals', count: 22, radius: 1.65, scale: 0.92, color: 0xdff6ff, y: 0.024, seed: 821 } },
    { x: -3.55, z: -1.25, opts: { type: 'petals', count: 18, radius: 1.55, scale: 0.88, color: 0xe6f8ff, y: 0.024, seed: 822 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, getSurfaceY(sc.x, sc.z), sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  // 36 枚石缝自发光冰蓝与香槟金风晶碎粒（单批 InstancedMesh，零额外 draw call）
  const grainCount = 36;
  const grainGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const grainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4fcff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.25,
  }));
  const grainInst = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
  const grainDummy = new THREE.Object3D();
  const grainCol = new THREE.Color();
  const grainCenters = [
    [-3.75, -2.05, 1.55],
    [3.45, -1.55, 1.45],
    [0.0, -2.85, 3.15],
  ];
  for (let i = 0; i < grainCount; i++) {
    const c = grainCenters[i % grainCenters.length];
    const ang = rng() * Math.PI * 2;
    const rad = 0.65 + rng() * c[2];
    const gx = c[0] + Math.cos(ang) * rad;
    const gz = c[1] + Math.sin(ang) * rad;
    const gy = getSurfaceY(gx, gz) + 0.032;
    grainDummy.position.set(gx, gy, gz);
    grainDummy.rotation.set(rng() * 1.4, rng() * Math.PI * 2, rng() * 1.4);
    const sc = 0.65 + rng() * 1.15;
    grainDummy.scale.set(sc * 0.72, sc * 1.45, sc * 0.72);
    grainDummy.updateMatrix();
    grainInst.setMatrixAt(i, grainDummy.matrix);
    grainCol.setHex(i % 3 === 0 ? 0xf5dc93 : 0x7dd3fc);
    grainInst.setColorAt(i, grainCol);
  }
  grainInst.instanceMatrix.needsUpdate = true;
  if (grainInst.instanceColor) grainInst.instanceColor.needsUpdate = true;
  group.add(grainInst);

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
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropInteractMarker(-3.95, -0.35, 0x7dd3fc);
  addPropInteractMarker(3.40, 0.05, 0xe8c776);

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
      x: 3.40,
      z: 0.05,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ringBurstTimer = fxState.ringBurstTotal;
        playSfx('magic');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0xe8c776, intensity: 5.2, x: starRingX, y: 2.05, z: starRingZ });

        const msg = starRingLines[fxState.ringDialogIdx % starRingLines.length];
        fxState.ringDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【八】逐帧零 GC 动态驱动 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.65 };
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

    // 3. 旋转风纹浮石阵列（流畅公转 + 自转 + 呼吸辉光）
    const stonePace = 1.0 + wind * 0.35 + sharedBoost * 1.15;
    for (let i = 0; i < floatingStones.length; i++) {
      const fs = floatingStones[i];
      const sp = fs.spec;
      const orbAng = elapsed * sp.spd * 0.62 + sp.phase;
      fs.group.position.x = sp.ax + Math.cos(orbAng) * sp.orbRx;
      fs.group.position.z = sp.az + Math.sin(orbAng) * sp.orbRz;
      fs.group.position.y = sp.ay + Math.sin(elapsed * (sp.spd * 1.35) + sp.phase) * (0.24 + sharedBoost * 0.12);
      fs.spinPivot.rotation.y += safeDt * sp.spin * stonePace;
      fs.spinPivot.rotation.z = Math.sin(elapsed * 0.9 + sp.phase) * 0.10;
      fs.satPivot.rotation.y -= safeDt * (1.25 + sharedBoost * 1.6);
      fs.satPivot.rotation.x = Math.sin(elapsed * 1.4 + sp.phase) * 0.32;
      fs.haloMat.opacity = Math.min(0.68, (0.28 + night * 0.12 + sharedBoost * 0.24 + lightning * 0.18));
    }

    // 4. 古剑痕石台剑气裂隙脉动 + 残剑微颤共鸣
    const scarPulse = 0.88 + 0.14 * Math.sin(elapsed * 3.1);
    scarGlowMat.emissiveIntensity = (1.55 + dusk * 0.25 + night * 0.45 + swordBoost * 2.2 + lightning * 0.6) * scarPulse;
    steelBladeMat.emissiveIntensity = 0.42 + swordBoost * 1.65 + lightning * 0.45;
    embeddedSwordGroup.rotation.z = -0.34 + Math.sin(elapsed * (2.8 + swordBoost * 10.0)) * (0.008 + swordBoost * 0.025);
    swordAuraMat.opacity = Math.min(0.85, (0.34 + night * 0.12 + swordBoost * 0.44) * scarPulse);
    const auraSc = 1.68 + swordBoost * 0.85 + Math.sin(elapsed * 3.6) * 0.10;
    swordAura.scale.set(auraSc, auraSc, 1);

    // 5. 冰青与香槟金共振星环双轴反向流畅旋转 + 交互共振波纹
    const spinRate = 1.0 + wind * 0.28 + ringBoost * 2.4;
    outerRingAngle += safeDt * 0.68 * spinRate;
    midRingAngle -= safeDt * 1.12 * spinRate;
    innerRingAngle += safeDt * 1.72 * spinRate;

    outerStarRing.rotation.z = outerRingAngle;
    outerStarRing.rotation.x = 0.32 + Math.sin(elapsed * 1.1) * 0.12;
    midStarRing.rotation.z = midRingAngle;
    midStarRing.rotation.y = -0.22 + Math.cos(elapsed * 1.35) * 0.16;
    innerStarRing.rotation.y = innerRingAngle;
    innerStarRing.rotation.x = 0.45 + elapsed * 0.72;

    starOrbitHub.position.y = 1.88 + Math.sin(elapsed * 1.8) * 0.07 + ringBoost * 0.14;
    corePrism.rotation.y = -elapsed * (1.5 + ringBoost * 3.8);
    corePrism.rotation.z = Math.sin(elapsed * 2.4) * 0.18;
    const prismSc = 1.0 + ringBoost * 0.28 + 0.06 * Math.sin(elapsed * 4.2);
    corePrism.scale.set(0.82 * prismSc, 1.48 * prismSc, 0.82 * prismSc);

    iceCyanGlowMat.emissiveIntensity = (1.45 + night * 0.35 + sharedBoost * 1.35 + lightning * 0.45) * scarPulse;
    champagneGlowMat.emissiveIntensity = (1.38 + dusk * 0.30 + night * 0.32 + ringBoost * 1.55 + lightning * 0.4) * scarPulse;
    starHaloMat.opacity = Math.min(0.88, 0.42 + night * 0.14 + ringBoost * 0.40 + lightning * 0.20);
    const sHaloSc = 2.25 + ringBoost * 1.15 + Math.sin(elapsed * 3.2) * 0.14;
    starHalo.scale.set(sHaloSc, sHaloSc, 1);

    if (ringBoost > 0.02) {
      const cyc = (elapsed * 1.15) % 1.0;
      const wSc = 0.85 + cyc * 2.85;
      resonanceWaveRing.scale.set(wSc, wSc, 1);
      resonanceWaveMat.opacity = (1.0 - cyc) * (1.0 - cyc) * ringBoost * 0.82;
      resonanceWaveRing.visible = true;
    } else {
      resonanceWaveRing.visible = false;
    }

    // 6. 双侧雕花风灯与地面辉光池、古书书签、星穹壁画顶灯条更新
    const lanternBright = 0.52 + dusk * 0.35 + night * 0.48;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'sword' ? swordBoost : ringBoost;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);
      const flick = 0.90 + 0.10 * Math.sin(elapsed * 4.8 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.16 + lanternBright * 0.14 + tagBoost * 0.22) * flick);
    }

    swordManuals.update(elapsed);
    if (trialMuralPainting && typeof trialMuralPainting.update === 'function') {
      trialMuralPainting.update(elapsed, safeEnv);
      if (trialMuralPainting.lampMat && swordBoost > 0.02) {
        trialMuralPainting.lampMat.emissiveIntensity += swordBoost * 1.4;
      }
    }

    // 7. 高山霜草花丛、散落残页碎粒与螺旋星尘动态呼吸（零每帧对象分配）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = Math.max(wind, sharedBoost > 0.05 ? 0.95 : 0.45);
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 8. 地面微交互光环脉动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    dustAnimators.length = 0;
    interactMarkers.length = 0;
    floatingStones.length = 0;
    carvedLanterns.length = 0;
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
