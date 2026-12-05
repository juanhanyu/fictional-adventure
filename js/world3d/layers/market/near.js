/**
 * js/world3d/layers/market/near.js
 * 王都 · 中央魔导材料市场（market）— 电影级前景布篷拱架、中景商廊精修、湿石倒影与微尘层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 清剿低模塑料球：可逆隐藏 scenes/market.js 前景 4 只雪瓷花盆内的 IcosahedronGeometry 低模花球
 *      （dispose 完整还原），原位替换为多层手绘 H.createLayeredFoliageCluster 花丛与垂藤；
 *   2. R2 电影级前景框景（z > walkBounds.maxZ = 2.8，严格留空中央通道与 hero/near/props/far 4 机位）：
 *      - 左右对称前景彩色条纹市集布篷拱架（皇家蓝/淡金与酒红/象牙金手绘细织帆布 CanvasTexture +
 *        锻铁卷草角柱 + 悬垂流苏垂幔 H.createDrapedFabricBanner + 角落攀援蔷薇与双色枫叶簇）；
 *      - 南侧道牙外缘分段锻铁卷草护栏（InstancedMesh 合批，留空中央广场视野）；
 *   3. R3 中景商街穹顶拱廊立面解积木化：
 *      - H.createExtrudedGothicArch 强化凯旋双拱门主券门、双墩凹窗、两翼拱廊首层券洞与二层花窗肋；
 *      - 悬垂商行与魔导工会纹章彩旗（H.createDrapedFabricBanner，精准避开既有中跨锦旗）；
 *   4. R4 湿石镜面与全员扎根：
 *      - 4 处有机水洼倒影（H.createWetPuddleMirror，含星辉喷泉水雾常驻微涟 + 主角踏水涟漪联动）；
 *      - 全员接触阴影贴花（H.createContactShadowDecal）覆盖喷泉、凯旋门、廊柱、4 摊位、长椅、花坛、路灯与前景货车；
 *   5. R7 晨光穿透拱廊的 5 组丁达尔柔光微尘与魔导碎光粒子（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制王都前景市集细织彩色条纹帆布贴图（含编织纬线质感与下摆金丝扇贝滚边）
 */
function createCanopyCanvasTex(THREE, tracker, {
  primaryHex = '#1658eb',
  ivoryHex = '#f7f2e6',
  accentHex = '#e6c166',
  borderHex = '#102c6b',
} = {}) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : ivoryHex;
    ctx.fillRect(i * sw, 0, sw, 256);
    // 边缘微细金线与织布暗影
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(18,30,60,0.06)';
    ctx.fillRect(i * sw + 2, 0, 3, 256);
    ctx.fillStyle = 'rgba(230,193,102,0.22)';
    ctx.fillRect(i * sw + sw - 2, 0, 2, 256);
  }

  // 细织帆布经纬微纹
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < 256; y += 5) ctx.fillRect(0, y, 256, 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 0; x < 256; x += 6) ctx.fillRect(x, 0, 1, 256);

  // 底部皇家金丝织带与深色收边
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 224, 256, 10);
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 234, 256, 22);
  // 织带菱形小金花
  ctx.fillStyle = '#fef3c7';
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 239);
    ctx.lineTo(x + 5, 245);
    ctx.lineTo(x, 251);
    ctx.lineTo(x - 5, 245);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1.5, 1.0);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆扫描并隐藏 scenes/market.js 前景 4 只雪瓷花盆内的低模 IcosahedronGeometry 花球
 * （精确特征：IcosahedronGeometry 且位于 z ≈ 4.05, y ≈ 0.84，半径 ~0.44）
 */
function maskLowPolyPotBalls(built) {
  const masked = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return masked;
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'IcosahedronGeometry' &&
      obj.position &&
      Math.abs(obj.position.z - 4.05) < 0.35 &&
      obj.position.y > 0.5 &&
      obj.position.y < 1.3
    ) {
      masked.push({ obj, prevVisible: obj.visible, x: obj.position.x, z: obj.position.z });
      obj.visible = false;
    }
  });
  return masked;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -22, maxX: 22, minZ: -2.5, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.58; // 3.38（紧贴南侧花岗岩道牙外缘）

  // 共享 PBR 凹凸与粗糙度纹理（绝不放入 tracker.tex；无 document 环境下安全回退 null）
  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const bumpAshlar = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const roughAshlar = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const bumpIron = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf2fa,
    bumpMap: bumpAshlar,
    bumpScale: 0.020,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa8bd,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughness: 0.78,
    metalness: 0.07,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2332,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const brassGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c166,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const darkOakVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b261b,
    bumpMap: bumpWood,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.03,
  }));

  const fgSconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8df,
    emissive: new THREE.Color(0xffce70),
    emissiveIntensity: 1.45,
    roughness: 0.14,
  }));

  const canopyRoyalTex = createCanopyCanvasTex(THREE, tracker, {
    primaryHex: '#1658eb',
    ivoryHex: '#f6f2e8',
    accentHex: '#e6c166',
    borderHex: '#102b68',
  });
  const canopyWineTex = createCanopyCanvasTex(THREE, tracker, {
    primaryHex: '#841b39',
    ivoryHex: '#f7efe0',
    accentHex: '#e8c468',
    borderHex: '#4a1023',
  });

  const canopyRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: canopyRoyalTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const canopyWineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: canopyWineTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  // 动画池
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const valanceSwayers = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const sconceHaloMats = [];

  /* ==========================================================================
   * 【一】清剿低模塑料花球：可逆隐藏 4 只前景花盆内的 IcosahedronGeometry 并替换为多层手绘花丛
   * ========================================================================== */
  const maskedPotBalls = maskLowPolyPotBalls(built);
  const replacementPotSites = maskedPotBalls.length > 0
    ? maskedPotBalls.map((it, idx) => ({
      x: it.x,
      z: it.z,
      style: idx % 2 === 0 ? 'frostBloom' : 'rose',
      vineStyle: idx % 2 === 0 ? 'wisteria' : 'ivy',
      seed: 910 + idx * 17,
    }))
    : [
      { x: -18.8, z: 4.05, style: 'frostBloom', vineStyle: 'wisteria', seed: 910 },
      { x: -3.2, z: 4.05, style: 'rose', vineStyle: 'ivy', seed: 927 },
      { x: 3.6, z: 4.05, style: 'frostBloom', vineStyle: 'wisteria', seed: 944 },
      { x: 18.6, z: 4.05, style: 'rose', vineStyle: 'ivy', seed: 961 },
    ];

  for (let i = 0; i < replacementPotSites.length; i++) {
    const ps = replacementPotSites[i];
    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: ps.style,
      width: 1.08,
      height: 0.76,
      depth: 1.02,
      layers: 7,
      swayAmp: 0.045,
      seed: ps.seed,
      withShadow: false,
    });
    bloom.position.set(ps.x, 0.56, ps.z);
    group.add(bloom);
    foliageAnimators.push(bloom);

    const drape = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: ps.vineStyle,
      width: 0.78,
      height: 0.52,
      depth: 0.24,
      layers: 4,
      swayAmp: 0.055,
      seed: ps.seed + 5,
      withShadow: false,
    });
    drape.position.set(ps.x, 0.58, ps.z - 0.34);
    group.add(drape);
    foliageAnimators.push(drape);
  }

  /* ==========================================================================
   * 【二】R2 电影级前景彩色条纹市集布篷拱架与攀援花藤（z > 3.38，严守中央通道与 4 机位清澈）
   * ========================================================================== */

  function addForegroundCanopyArch({
    x,
    z,
    rotY,
    sideSign, // -1 左侧向右探出，+1 右侧向左探出
    canopyMat,
    bannerPrimary,
    bannerAccent,
    bannerEmblem,
    canopyStyleA,
    canopyStyleB,
    vineStyle,
    seedBase,
    hasLantern = true,
  }) {
    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    const spanW = 2.65;
    const postH = 5.15;

    // 1. 两侧锻铁卷草角柱 + 雕花雪瓷石墩（扎根地面）
    [-spanW * 0.5, spanW * 0.5].forEach((px, pIdx) => {
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.52, 0.56)), plinthStoneMat);
      plinth.position.set(px, 0.26, 0);
      plinth.receiveShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.14, 0.64)), porcelainMat);
      cap.position.set(px, 0.56, 0);

      // 锻铁主立柱 + 四根装饰细肋柱
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.105, postH - 0.55, 10)), forgedIronMat);
      col.position.set(px, 0.62 + (postH - 0.55) * 0.5, 0);
      col.castShadow = true;

      const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.022, 6, 14)), brassGoldMat);
      collarLow.rotation.x = Math.PI * 0.5;
      collarLow.position.set(px, 1.35, 0);
      const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.022, 6, 14)), brassGoldMat);
      collarTop.rotation.x = Math.PI * 0.5;
      collarTop.position.set(px, postH - 0.25, 0);

      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassGoldMat);
      finial.position.set(px, postH + 0.16, 0);

      wing.add(plinth, cap, col, collarLow, collarTop, finial);

      // 内侧锻铁卷草角花托架（C-scroll）
      const scrollDir = pIdx === 0 ? 1 : -1;
      const scrollMain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.026, 8, 18, Math.PI * 1.45)), forgedIronMat);
      scrollMain.position.set(px + scrollDir * 0.34, postH - 0.58, 0);
      scrollMain.rotation.z = scrollDir > 0 ? 0.35 : Math.PI - 0.35;
      const scrollInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14)), brassGoldMat);
      scrollInner.position.set(px + scrollDir * 0.22, postH - 0.42, 0.01);
      wing.add(scrollMain, scrollInner);

      // 柱脚接触阴影
      const pShadow = H.createContactShadowDecal(tracker, { w: 1.02, d: 1.02, opacity: 0.44, shape: 'rect' });
      pShadow.position.set(px, 0.011, 0);
      wing.add(pShadow);
    });

    // 2. 顶部镂空锻铁花格拱梁
    const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.36, 0.14, 0.16)), forgedIronMat);
    topBeam.position.set(0, postH - 0.08, 0);
    const subBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.12, 0.07, 0.10)), brassGoldMat);
    subBeam.position.set(0, postH - 0.42, 0);
    wing.add(topBeam, subBeam);

    for (let k = -3; k <= 3; k++) {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.018, 6, 14)), forgedIronMat);
      ring.position.set(k * 0.34, postH - 0.25, 0);
      wing.add(ring);
    }

    // 3. 斜坡彩色条纹市集帆布顶篷 + 波浪流苏前垂帘（柔和探入画框上角）
    const awningSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.95, 0.075, 1.88)), canopyMat);
    awningSlope.position.set(-sideSign * 0.18, postH + 0.12, -0.32);
    awningSlope.rotation.x = 0.26;
    awningSlope.castShadow = true;
    wing.add(awningSlope);

    // 两侧布篷镀金撑杆
    [-spanW * 0.48, spanW * 0.48].forEach((rx) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.42, 6)), brassGoldMat);
      strut.rotation.x = Math.PI * 0.38;
      strut.position.set(rx - sideSign * 0.14, postH - 0.24, -0.52);
      wing.add(strut);
    });

    // 迎风微摆的条纹布艺前垂帘
    const valancePivot = new THREE.Group();
    valancePivot.position.set(-sideSign * 0.18, postH - 0.12, -1.20);
    const valanceCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(spanW + 0.92, 0.42, 10, 2)), canopyMat);
    valanceCloth.position.y = -0.21;
    valancePivot.add(valanceCloth);
    wing.add(valancePivot);
    valanceSwayers.push({ pivot: valancePivot, phase: seedBase * 0.31 });

    // 4. 内侧柱旁悬垂鎏金流苏垂幔（H.createDrapedFabricBanner）
    const innerPostX = -sideSign * (spanW * 0.5);
    const sideDrape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.72,
      height: 2.85,
      primaryColor: bannerPrimary,
      accentColor: bannerAccent,
      emblem: bannerEmblem,
      pleats: 4,
      foldDepth: 0.09,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    sideDrape.position.set(innerPostX + sideSign * 0.38, postH - 0.44, 0.06);
    wing.add(sideDrape);
    bannerAnimators.push({ banner: sideDrape, phase: seedBase * 0.19 });

    // 5. 内侧锻铁悬吊暖晶壁灯（严格零 PointLight，纯自发光 + 柔光辉环供 Bloom）
    if (hasLantern) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.045, 0.045)), forgedIronMat);
      arm.position.set(innerPostX - sideSign * 0.22, 3.05, -0.06);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.18, 6)), forgedIronMat);
      hood.position.set(innerPostX - sideSign * 0.40, 2.94, -0.06);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), fgSconceGlowMat);
      crystal.position.set(innerPostX - sideSign * 0.40, 2.75, -0.06);
      wing.add(arm, hood, crystal);

      if (glowDiscTex) {
        const haloMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowDiscTex,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(innerPostX - sideSign * 0.40, 2.75, -0.06);
        halo.scale.set(1.15, 1.15, 1);
        wing.add(halo);
        sconceHaloMats.push(haloMat);
      }
    }

    // 6. 顶角探出的攀援蔷薇/红蓝枫叶簇（自然吃进 HD-2D 移轴景深虚化）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(innerPostX + sideSign * 0.25, postH + 0.18, 0.12);
    const bDir = -sideSign;
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, 0.14),
      new THREE.Vector3(bDir * 0.65, 0.04, -0.10),
      new THREE.Vector3(bDir * 1.28, -0.18, -0.28),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 12, 0.055, 6, false)),
      darkOakVineMat
    );
    boughPivot.add(vineStem);

    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.05,
      height: 1.38,
      depth: 1.26,
      layers: 8,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(bDir * 0.92, -0.04, -0.16);
    boughPivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 1.56,
      height: 1.10,
      depth: 1.05,
      layers: 6,
      swayAmp: 0.06,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(bDir * 0.36, -0.32, -0.24);
    boughPivot.add(canopyB);
    foliageAnimators.push(canopyB);

    const vineHang = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyle,
      width: 1.18,
      height: 1.82,
      depth: 0.42,
      layers: 5,
      swayAmp: 0.07,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineHang.position.set(bDir * 1.02, -0.18, -0.26);
    boughPivot.add(vineHang);
    foliageAnimators.push(vineHang);

    wing.add(boughPivot);
    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign: bDir });

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景布篷拱架（hero 极外角画框，near/props 100% 清空，far 不挡王都穹顶）
  addForegroundCanopyArch({
    x: -6.35,
    z: 5.68,
    rotY: 0.46,
    sideSign: -1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    canopyStyleA: 'rose',
    canopyStyleB: 'mapleRed',
    vineStyle: 'wisteria',
    seedBase: 111,
  });
  addForegroundCanopyArch({
    x: 6.35,
    z: 5.68,
    rotY: -0.46,
    sideSign: 1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#841b39',
    bannerAccent: '#e8c468',
    bannerEmblem: 'fleur',
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'rose',
    vineStyle: 'ivy',
    seedBase: 222,
  });

  // 街区东西漫游远端对称前景布篷拱架（行至东西出口时延续电影景深层次）
  addForegroundCanopyArch({
    x: -22.2,
    z: 5.45,
    rotY: 0.44,
    sideSign: -1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#1e3a8a',
    bannerAccent: '#e8c468',
    bannerEmblem: 'crest',
    canopyStyleA: 'mapleBlue',
    canopyStyleB: 'rose',
    vineStyle: 'wisteria',
    seedBase: 333,
    hasLantern: false,
  });
  addForegroundCanopyArch({
    x: 22.2,
    z: 5.45,
    rotY: -0.44,
    sideSign: 1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'mapleBlue',
    vineStyle: 'rose',
    seedBase: 444,
    hasLantern: false,
  });

  // 南侧花岗岩道牙外缘分段锻铁卷草护栏（z = 3.44，InstancedMesh 合批，留空中央入口与花盆）
  const railBays = [
    [-21.2, -19.5],
    [-18.0, -14.4],
    [-12.0, -7.8],
    [-6.4, -3.9],
    [4.4, 6.8],
    [8.1, 11.6],
    [13.8, 17.8],
    [19.3, 21.4],
  ];
  const barList = [];
  const picketList = [];
  const finialList = [];
  const scrollList = [];
  const railZ = fgEdgeZ + 0.06;

  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;
    barList.push({ x: mid, y: 0.74, z: railZ, sx: len, sy: 0.048, sz: 0.065 });
    barList.push({ x: mid, y: 0.20, z: railZ, sx: len, sy: 0.042, sz: 0.058 });

    const pickets = Math.max(4, Math.round(len / 0.42));
    const step = (len - 0.20) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.10 + i * step;
      picketList.push({ x: px, y: 0.47, z: railZ });
      finialList.push({ x: px, y: 0.81, z: railZ });
      if (i < pickets - 1 && i % 2 === 0) {
        scrollList.push({ x: px + step * 0.5, y: 0.48, z: railZ });
      }
    }
  }

  const tmpDummy = new THREE.Object3D();
  function addInstancedBatch(geo, mat, items, setFn) {
    if (!items.length) return;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, items.length);
    for (let i = 0; i < items.length; i++) {
      tmpDummy.position.set(0, 0, 0);
      tmpDummy.rotation.set(0, 0, 0);
      tmpDummy.scale.set(1, 1, 1);
      setFn(tmpDummy, items[i]);
      tmpDummy.updateMatrix();
      inst.setMatrixAt(i, tmpDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  addInstancedBatch(new THREE.BoxGeometry(1, 1, 1), forgedIronMat, barList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.015, 0.017, 0.58, 6), forgedIronMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.ConeGeometry(0.030, 0.10, 5), brassGoldMat, finialList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.TorusGeometry(0.11, 0.015, 6, 14), forgedIronMat, scrollList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  /* ==========================================================================
   * 【三】R3 中景哥特穹顶拱廊立面解积木化（斜角尖拱券门/二层凹窗肋 + 商行纹章垂旗）
   * ========================================================================== */

  const facadeArches = [
    // (a) 中央王都凯旋双拱门前立面外重精雕斜角尖拱券框（严守内侧科林斯柱 ±2.36 之间且收于太阳星徽下沿 7.94 下方）
    {
      x: 0, y: 0.04, z: -5.40,
      opts: {
        width: 4.10, height: 7.26, frameWidth: 0.26, depth: 0.34,
        springRatio: 0.68, tracery: false, pillarBases: true, withShadow: false,
        color: 0xecf2fa, accentColor: 0xe6c166,
      },
    },
    // (b) 凯旋门左右巨墩彩窗壁龛斜角尖拱框（带精细四叶窗肋，外包既有 0.88×2.2 彩窗）
    {
      x: -3.25, y: 2.74, z: -5.34,
      opts: {
        width: 0.96, height: 2.60, frameWidth: 0.14, depth: 0.22,
        springRatio: 0.68, tracery: true, pillarBases: false,
        color: 0xecf2fa, accentColor: 0xe6c166,
      },
    },
    {
      x: 3.25, y: 2.74, z: -5.34,
      opts: {
        width: 0.96, height: 2.60, frameWidth: 0.14, depth: 0.22,
        springRatio: 0.68, tracery: true, pillarBases: false,
        color: 0xecf2fa, accentColor: 0xe6c166,
      },
    },
  ];

  // (c) 左右翼核心商廊首层大拱券外重斜角石券套 + 二层弧窗花饰窗肋
  const coreFirstFloorBays = [-16.3, -11.7, -7.1, 7.1, 11.7, 16.3];
  for (let i = 0; i < coreFirstFloorBays.length; i++) {
    const bx = coreFirstFloorBays[i];
    // 一层拱廊斜角石拱券（外宽 3.76m 严守柱础净距 3.84m，外高 4.34m 严守檐口下沿 4.35m，零穿模）
    facadeArches.push({
      x: bx, y: 0.12, z: -6.62,
      opts: {
        width: 3.32, height: 4.00, frameWidth: 0.22, depth: 0.26,
        springRatio: 0.62, tracery: false, pillarBases: true,
        color: 0xebf1fa, accentColor: 0xe6c166,
      },
    });
    // 二层拱形玻璃窗精雕尖拱窗框 + 哥特窗肋（外高 8.16m 严守顶檐口下沿 8.21m，精准包覆既有二层弧窗）
    facadeArches.push({
      x: bx, y: 5.32, z: -6.80,
      opts: {
        width: 1.62, height: 2.68, frameWidth: 0.16, depth: 0.24,
        springRatio: 0.68, tracery: true, pillarBases: false,
        color: 0xecf2fa, accentColor: 0xe6c166,
      },
    });
  }

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // (d) 凯旋门外墩与两翼柱间悬垂商行与魔导工会纹章彩旗（H.createDrapedFabricBanner，避开既有中跨锦旗）
  const arcadeBannerSpecs = [
    // 凯旋门外侧双高旗（皇家蓝 + 商会盾徽）
    { x: -4.18, y: 7.42, z: -5.16, w: 0.86, h: 2.85, p: '#1658eb', a: '#e6c166', emblem: 'crest' },
    { x: 4.18, y: 7.42, z: -5.16, w: 0.86, h: 2.85, p: '#1658eb', a: '#e6c166', emblem: 'crest' },
    // 左翼商廊柱身垂旗（x = -4.8, -9.4, -14.0 廊柱正前，避开跨中 bx=-7.1/-11.7）
    { x: -4.80, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#1e40af', a: '#f0cf7b', emblem: 'crystal' },
    { x: -9.40, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#0f766e', a: '#f5d07a', emblem: 'fleur' },
    { x: -14.00, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    // 右翼商廊柱身垂旗（x = 4.8, 9.4, 14.0 廊柱正前，避开跨中 bx=7.1/11.7）
    { x: 4.80, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#841b39', a: '#f0cf7b', emblem: 'fleur' },
    { x: 9.40, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    { x: 14.00, y: 7.25, z: -6.48, w: 0.76, h: 2.55, p: '#92400e', a: '#fde68a', emblem: 'crest' },
  ];

  for (let i = 0; i < arcadeBannerSpecs.length; i++) {
    const ab = arcadeBannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: ab.w,
      height: ab.h,
      primaryColor: ab.p,
      accentColor: ab.a,
      emblem: ab.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(ab.x, ab.y, ab.z);
    group.add(b);
    bannerAnimators.push({ banner: b, phase: 2.4 + i * 0.92 });
  }

  /* ==========================================================================
   * 【四】R4 星辉喷泉周边与商街石缝 4 处有机水洼倒影 + 全员接触阴影贴花
   * ========================================================================== */

  // 1. 4 处高反光有机水洼倒影（严避中央八角星辉地砖 r=3.2，联动水花与踏水涟漪）
  const puddleConfigs = [
    // ① 星辉喷泉南缘水雾积水镜面（常驻喷泉水花落滴微涟！）
    { x: -4.75, z: -1.18, rx: 1.48, rz: 0.72, col: 0x8ccdf8, baseOp: 0.78, alwaysRipple: true, seed: 31 },
    // ② 中央广场东侧石缝倒影（倒映凯旋拱门与红枫暖光）
    { x: 4.65, z: -0.52, rx: 1.52, rz: 0.78, col: 0x9bc4f2, baseOp: 0.72, alwaysRipple: false, seed: 47 },
    // ③ 西段魔晶鉴宝行前湿石镜面（倒映冰蓝棱光与吊灯串）
    { x: -10.95, z: 0.38, rx: 1.72, rz: 0.84, col: 0x8ad0f7, baseOp: 0.70, alwaysRipple: false, seed: 63 },
    // ④ 东段星露炼金坊前湿石镜面（倒映紫金药剂瓶微光）
    { x: 11.35, z: 0.45, rx: 1.68, rz: 0.82, col: 0xb7a6f2, baseOp: 0.70, alwaysRipple: false, seed: 79 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: pc.alwaysRipple,
      y: 0.022,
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

  // 2. 全场景既有建筑/摊位/喷泉/长椅/木桶/路灯/货箱接触阴影贴花（彻底消除悬浮感）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e1729,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const plazaY = 0.011;
  const platY = 0.132; // 北侧商业抬高台基顶面 y = 0.12

  // 中央星辉喷泉八角基座
  addShadow(-4.6, plazaY, -3.15, 4.10, 4.10, 0.46, 'oval');
  // 凯旋双拱门左右巨型墩柱
  addShadow(-3.25, plazaY, -6.65, 3.10, 3.45, 0.46, 'rect');
  addShadow(3.25, plazaY, -6.65, 3.10, 3.45, 0.46, 'rect');

  // 左右翼哥特拱廊 10 根前廊石柱柱础（落于北台基 y = 0.12）
  [-23.2, -18.6, -14.0, -9.4, -4.8, 4.8, 9.4, 14.0, 18.6, 23.2].forEach((px) => {
    addShadow(px, platY, -6.82, 1.38, 1.38, 0.42, 'rect');
  });

  // 4 座既有主商摊柜台与旁侧木桶/织梭箱（落于北台基 y = 0.12）
  addShadow(-11.5, platY, -3.22, 4.85, 2.25, 0.44, 'rect'); // 冰晶鉴宝摊
  addShadow(-8.95, platY, -3.10, 1.05, 1.05, 0.40, 'oval'); // 碎晶木桶
  addShadow(11.2, platY, -3.22, 4.85, 2.25, 0.44, 'rect'); // 星露炼金坊
  addShadow(-17.2, platY, -3.32, 4.45, 2.15, 0.42, 'rect'); // 精灵织锦摊
  addShadow(-19.45, platY, -3.10, 1.15, 0.92, 0.38, 'rect'); // 织梭箱
  addShadow(18.2, platY, -3.32, 4.45, 2.15, 0.42, 'rect'); // 星羽卷轴书铺
  addShadow(14.9, platY, -2.95, 2.45, 0.95, 0.40, 'rect'); // 王都商会告示栏

  // 东侧红枫八角花坛 + 两张复古木长椅
  addShadow(6.2, platY, -3.65, 3.05, 3.05, 0.44, 'oval');
  addShadow(3.55, plazaY, -2.95, 2.25, 1.15, 0.38, 'rect');
  addShadow(-7.65, plazaY, -2.98, 2.25, 1.15, 0.38, 'rect');

  // 6 座既有铸铁双头路灯底座
  [
    [-14.45, -2.62], [-7.1, 3.15], [-2.65, -4.4],
    [2.65, -4.4], [7.4, 3.15], [8.15, -2.62],
  ].forEach(([lx, lz]) => addShadow(lx, plazaY, lz, 1.06, 1.06, 0.38, 'oval'));

  // 东西城门石坊牌柱
  addShadow(-22.6, plazaY, -2.5, 1.55, 1.55, 0.42, 'rect');
  addShadow(22.6, plazaY, -2.5, 1.55, 1.55, 0.42, 'rect');

  // 前景货箱堆、双轮手推车与 4 只雪瓷花盆底座
  addShadow(-13.40, plazaY, 4.20, 2.15, 1.38, 0.42, 'rect');
  addShadow(12.60, plazaY, 4.25, 2.55, 1.65, 0.42, 'rect');
  [-18.8, -3.2, 3.6, 18.6].forEach((fx) => addShadow(fx, plazaY, 4.05, 1.25, 1.25, 0.40, 'oval'));

  /* ==========================================================================
   * 【五】R7 晨光穿透拱廊的丁达尔柔光微尘与魔导碎光粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央凯旋门与八角星辉广场斜射晨光微尘（暖金 + 冰蓝魔晶碎光）
    {
      x: 0.0, y: 3.55, z: -2.35, rz: -0.18,
      opts: {
        count: 96, width: 9.0, height: 6.0, depth: 5.2,
        colors: [0xffe7a3, 0xfff8e6, 0x7dd3fc, 0xbae6fd],
        size: 22, opacity: 0.72, speed: 0.32, seed: 701,
      },
    },
    // 星辉喷泉周边晶莹水雾与星尘光粒
    {
      x: -4.65, y: 2.35, z: -2.45, rz: -0.12,
      opts: {
        count: 58, width: 4.4, height: 4.2, depth: 3.8,
        colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd],
        size: 20, opacity: 0.70, speed: 0.36, seed: 702,
      },
    },
    // 西段魔晶鉴宝行冷蓝棱光微尘
    {
      x: -11.4, y: 3.05, z: -2.15, rz: -0.24,
      opts: {
        count: 68, width: 7.2, height: 5.0, depth: 4.2,
        colors: [0x7dd3fc, 0xc4b5fd, 0xffe9a8, 0xe0f2fe],
        size: 21, opacity: 0.68, speed: 0.30, seed: 703,
      },
    },
    // 东段星露炼金坊暖琥珀与紫晶微尘
    {
      x: 11.2, y: 3.05, z: -2.15, rz: -0.22,
      opts: {
        count: 68, width: 7.2, height: 5.0, depth: 4.2,
        colors: [0xffe4a8, 0xd8b4fe, 0x7dd3fc, 0xfde68a],
        size: 21, opacity: 0.68, speed: 0.30, seed: 704,
      },
    },
    // 广场东侧红枫与商廊穿光微尘
    {
      x: 5.65, y: 3.35, z: -2.25, rz: -0.20,
      opts: {
        count: 54, width: 5.4, height: 4.8, depth: 3.8,
        colors: [0xffe7a8, 0xffd6a5, 0xfff8e6, 0xbae6fd],
        size: 20, opacity: 0.66, speed: 0.28, seed: 705,
      },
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
   * 【六】零 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 雨天前景帆布湿润度与前景壁灯柔和呼吸
    const wetCanopyRough = THREE.MathUtils.lerp(0.74, 0.34, rain);
    canopyRoyalMat.roughness = wetCanopyRough;
    canopyWineMat.roughness = wetCanopyRough;

    const glowPulse = 0.82 + dusk * 0.88 + night * 1.48 + lightning * 0.90 + Math.sin(elapsed * 2.5) * 0.12;
    fgSconceGlowMat.emissiveIntensity = glowPulse;
    const haloOp = Math.min(0.72, 0.18 + dusk * 0.26 + night * 0.38 + Math.sin(elapsed * 3.1) * 0.04);
    for (let i = 0; i < sconceHaloMats.length; i++) {
      sconceHaloMats[i].opacity = haloOp;
    }

    // 2. 前景花丛、攀援枝桠与条纹布篷前垂帘微风摆动
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.032;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.15 + wind * 1.35) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.85 + bs.seed) * boughAmp * 0.45;
    }
    const valAmp = 0.04 + wind * 0.11;
    for (let i = 0; i < valanceSwayers.length; i++) {
      const vs = valanceSwayers[i];
      vs.pivot.rotation.x = 0.04 + Math.sin(elapsed * (2.2 + wind * 2.8) + vs.phase) * valAmp;
    }

    // 3. 商行与魔导工会纹章垂旗与前景流苏垂幔迎风轻摆
    const bannerStrength = 0.44 + wind * 1.48;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处有机湿石镜面水洼：雨势涟漪 + 主角踏水微涟漪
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
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.66 + rain * 0.46));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 5 组晨光丁达尔微尘与魔导碎光粒子
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 6. 哥特拱框动画钩子
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedPotBalls.length; i++) {
      try {
        maskedPotBalls[i].obj.visible = maskedPotBalls[i].prevVisible;
      } catch (_) {}
    }
    maskedPotBalls.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    valanceSwayers.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    sconceHaloMats.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
