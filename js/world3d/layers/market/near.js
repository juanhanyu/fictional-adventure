/**
 * js/world3d/layers/market/near.js
 * 王都 · 中央魔导材料市场（market）— 电影级前景框景、锻铁S卷草护栏、湿石倒影、主角双靴接地阴影与微尘层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 外移精瘦化前景布篷拱架（x = ±8.35, z = 5.95）+ 多级线脚雕饰大理石墩，彻底消除与前景栏杆挤压碰撞，
 *      彻底清除右侧悬空深棕木梁与绿红垂丝恶性穿模，左上花藤严格贴合外柱零穿棚檐；
 *   2. 南侧道牙外缘分段 S 形锻铁卷草护栏 + 立体雪瓷石柱头立墩（InstancedMesh 合批，零穿插）；
 *   3. 清理与 scenes/market.js 拱券本体打架重影的叠层拱框（根治浮空棱锥与细金丝环），精简商廊垂旗显露凹槽柱；
 *   4. 4 处有机湿石水洼倒影 + 全员接触阴影贴花 + 主角希尔维亚与诺艾儿双靴柔和贴地强接触阴影；
 *   5. 5 组柔和克制的晨光丁达尔微尘粒子。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制王都前景市集单色皇家丝绒提花锦缎贴图（彻底消灭现代糖果条纹！改用深绒底色 + 暗纹菱格提花 + 鎏金滚边）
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

  // 皇家丝绒单色底面（带柔和垂坠明暗渐变，0 条纹！）
  const grad = ctx.createLinearGradient(0, 0, 0, 224);
  grad.addColorStop(0.0, primaryHex);
  grad.addColorStop(0.65, primaryHex);
  grad.addColorStop(1.0, borderHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 精致暗纹菱格提花（Damask Trellis）与中心四芒星徽纹
  ctx.strokeStyle = 'rgba(230,193,102,0.16)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let y = 0; y < 224; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y + 3);
      ctx.lineTo(x + step - 3, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step - 3);
      ctx.lineTo(x + 3, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(247,242,230,0.10)';
      ctx.fillRect(x + step * 0.5 - 2, y + step * 0.5 - 2, 4, 4);
    }
  }

  // 细织锦缎经纬微纹
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 224; y += 4) ctx.fillRect(0, y, 256, 1.2);
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < 256; x += 5) ctx.fillRect(x, 0, 1, 224);

  // 底部皇家香槟金织带与深色收边
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 218, 256, 10);
  ctx.fillStyle = ivoryHex;
  ctx.fillRect(0, 228, 256, 3);
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 231, 256, 25);
  ctx.fillStyle = '#fef3c7';
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 237);
    ctx.lineTo(x + 5, 243);
    ctx.lineTo(x, 249);
    ctx.lineTo(x - 5, 243);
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
 * 绘制主角/NPC 双靴强接地柔和接触阴影贴图（广域冷蓝灰柔影 + 双靴底核心凝聚阴影）
 */
function createBootsContactShadowTex(THREE, tracker) {
  const w = 128;
  const h = 128;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 外圈广域柔散投影（椭圆冷灰暗影）
  ctx.save();
  ctx.translate(64, 64);
  ctx.scale(1.0, 0.56);
  const outer = ctx.createRadialGradient(0, 0, 8, 0, 0, 60);
  outer.addColorStop(0.0, 'rgba(14, 24, 46, 0.68)');
  outer.addColorStop(0.48, 'rgba(18, 30, 56, 0.38)');
  outer.addColorStop(0.82, 'rgba(24, 38, 68, 0.12)');
  outer.addColorStop(1.0, 'rgba(24, 38, 68, 0.0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 双靴底面紧贴接触核心深影（左右双靴椭圆焦点，彻底消除漂浮感！）
  [-17, 17].forEach((ox) => {
    ctx.save();
    ctx.translate(64 + ox, 66);
    ctx.scale(1.0, 0.62);
    const boot = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    boot.addColorStop(0.0, 'rgba(8, 15, 32, 0.86)');
    boot.addColorStop(0.55, 'rgba(12, 22, 44, 0.48)');
    boot.addColorStop(1.0, 'rgba(12, 22, 44, 0.0)');
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制东侧魔法少女 NPC 诺艾儿专属高对比双靴贴地接触阴影贴图（匹配亮白雪瓷石板上的稳固接地质感）
 */
function createNpcBootsContactShadowTex(THREE, tracker) {
  const w = 128;
  const h = 128;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  // 柔和晨光方向广域椭圆投影（呼应 dawn 太阳位置 [-18,20,14]，投影向右后方 +X/-Z 微偏！）
  ctx.save();
  ctx.translate(69, 60);
  ctx.scale(1.06, 0.56);
  const outer = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
  outer.addColorStop(0.0, 'rgba(10, 20, 42, 0.78)');
  outer.addColorStop(0.46, 'rgba(14, 26, 52, 0.46)');
  outer.addColorStop(0.80, 'rgba(20, 34, 64, 0.14)');
  outer.addColorStop(1.0, 'rgba(20, 34, 64, 0.0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 左右双靴底核心紧贴暗影（精准匹配诺艾儿双靴站距并稳压脚底）
  [-21, 21].forEach((ox) => {
    ctx.save();
    ctx.translate(64 + ox, 66);
    ctx.scale(1.08, 0.60);
    const boot = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    boot.addColorStop(0.0, 'rgba(6, 12, 28, 0.94)');
    boot.addColorStop(0.55, 'rgba(10, 18, 38, 0.56)');
    boot.addColorStop(1.0, 'rgba(10, 18, 38, 0.0)');
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
  const fgEdgeZ = walkBounds.maxZ + 0.58; // 3.38（紧贴南侧道牙外缘）

  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const bumpMarble = safeTex(() => worldTex && worldTex.bumps && (worldTex.bumps.marble || worldTex.bumps.plaster));
  const roughMarble = safeTex(() => worldTex && worldTex.roughness && (worldTex.roughness.marble || worldTex.roughness.plaster));
  const bumpIron = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6ebf3,
    bumpMap: bumpMarble,
    bumpScale: 0.015,
    roughnessMap: roughMarble,
    roughness: 0.58,
    metalness: 0.04,
  }));

  const trimMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2dce9,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughness: 0.62,
    metalness: 0.04,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2536,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const brassGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c166,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const fgSconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8df,
    emissive: new THREE.Color(0xffce70),
    emissiveIntensity: 1.35,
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
  const bannerAnimators = [];
  const valanceSwayers = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const sconceHaloMats = [];

  /** 多级古典线脚雕饰大理石墩（彻底替代纯白直角方块石墩！） */
  function buildCarvedMarblePedestal(scale = 1.0) {
    const pg = new THREE.Group();
    const s = scale;
    const baseFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62 * s, 0.10 * s, 0.62 * s)), trimMarbleMat);
    baseFoot.position.y = 0.05 * s;
    baseFoot.receiveShadow = true;

    const baseStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54 * s, 0.08 * s, 0.54 * s)), porcelainMat);
    baseStep.position.y = 0.14 * s;

    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44 * s, 0.30 * s, 0.44 * s)), porcelainMat);
    shaft.position.y = 0.33 * s;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // 四面内凹线框装饰浅浮雕
    const panelF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32 * s, 0.20 * s, 0.46 * s)), trimMarbleMat);
    panelF.position.y = 0.33 * s;
    const panelS = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46 * s, 0.20 * s, 0.32 * s)), trimMarbleMat);
    panelS.position.y = 0.33 * s;

    const neckGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48 * s, 0.028 * s, 0.48 * s)), brassGoldMat);
    neckGold.position.y = 0.49 * s;

    const capLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54 * s, 0.06 * s, 0.54 * s)), trimMarbleMat);
    capLower.position.y = 0.53 * s;

    const capTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60 * s, 0.07 * s, 0.60 * s)), porcelainMat);
    capTop.position.y = 0.595 * s;
    capTop.receiveShadow = true;

    pg.add(baseFoot, baseStep, shaft, panelF, panelS, neckGold, capLower, capTop);
    return pg;
  }

  /* ==========================================================================
   * 【一】R2 前景外框彩色条纹市集布篷拱架（外移画框极边缘 x=±8.35, z=5.95，缩小体量，
   *       彻底删除右侧深棕悬空木梁与绿红垂丝穿模，绝不挤压前景栏杆！）
   * ========================================================================== */

  function addForegroundCanopyArch({
    x,
    z,
    rotY,
    sideSign, // -1 左侧，+1 右侧
    canopyMat,
    bannerPrimary,
    bannerAccent,
    bannerEmblem,
    outerVineStyle = null, // 仅外侧柱安全净空处垂挂柔和紫藤，绝不穿透棚檐、绝不伸向右侧红枫！
    seedBase,
    hasLantern = true,
  }) {
    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;

    const spanW = 2.02;
    const postH = 4.42;

    // 1. 两侧优雅纤细锻铁柱 + 多级线脚雕饰大理石墩
    [-spanW * 0.5, spanW * 0.5].forEach((px, pIdx) => {
      const ped = buildCarvedMarblePedestal(0.92);
      ped.position.set(px, 0, 0);
      wing.add(ped);

      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.082, postH - 0.58, 12)), forgedIronMat);
      col.position.set(px, 0.58 + (postH - 0.58) * 0.5, 0);
      col.castShadow = true;

      const collarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.018, 6, 16)), brassGoldMat);
      collarLow.rotation.x = Math.PI * 0.5;
      collarLow.position.set(px, 1.28, 0);
      const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 6, 16)), brassGoldMat);
      collarTop.rotation.x = Math.PI * 0.5;
      collarTop.position.set(px, postH - 0.24, 0);

      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), brassGoldMat);
      finial.position.set(px, postH + 0.14, 0);
      wing.add(col, collarLow, collarTop, finial);

      // 内侧锻铁卷草角花托架
      const scrollDir = pIdx === 0 ? 1 : -1;
      const scrollMain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 16, Math.PI * 1.45)), forgedIronMat);
      scrollMain.position.set(px + scrollDir * 0.26, postH - 0.48, 0);
      scrollMain.rotation.z = scrollDir > 0 ? 0.35 : Math.PI - 0.35;
      wing.add(scrollMain);

      const pShadow = H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.40, shape: 'rect' });
      pShadow.position.set(px, 0.011, 0);
      wing.add(pShadow);
    });

    // 2. 顶部镂空锻铁花格拱梁
    const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.28, 0.11, 0.13)), forgedIronMat);
    topBeam.position.set(0, postH - 0.06, 0);
    const subBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW + 0.08, 0.055, 0.08)), brassGoldMat);
    subBeam.position.set(0, postH - 0.34, 0);
    wing.add(topBeam, subBeam);

    for (let k = -2; k <= 2; k++) {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.015, 6, 14)), forgedIronMat);
      ring.position.set(k * 0.36, postH - 0.20, 0);
      wing.add(ring);
    }

    // 3. 优雅拱弧斜坡彩色条纹市集帆布顶篷 + 锻铁支撑肋 + 波浪流苏前垂帘（告别僵硬平板方块！）
    const awningW = spanW + 0.62;
    const awningD = 1.56;
    const awningGeo = tracker.geo(new THREE.PlaneGeometry(awningW, awningD, 16, 12));
    awningGeo.rotateX(-Math.PI * 0.5);
    const awPos = awningGeo.attributes.position;
    for (let vi = 0; vi < awPos.count; vi++) {
      const vx = awPos.getX(vi);
      const vz = awPos.getZ(vi);
      const u = vx / (awningW * 0.5);
      const v = (vz + awningD * 0.5) / awningD; // 0 (front -Z) .. 1 (back +Z)
      // 前后柔和下弯拱弧 + 轻微横肋绷布起伏
      const archCurve = Math.sin(v * Math.PI) * 0.14;
      const ribRipple = Math.cos(u * Math.PI * 3.0) * 0.012;
      awPos.setY(vi, archCurve + ribRipple);
    }
    awPos.needsUpdate = true;
    awningGeo.computeVertexNormals();
    const awningSlope = new THREE.Mesh(awningGeo, canopyMat);
    awningSlope.position.set(-sideSign * 0.12, postH + 0.08, -0.26);
    awningSlope.rotation.x = 0.24;
    awningSlope.castShadow = true;
    wing.add(awningSlope);

    // 前后双黄铜张布圆杆 + 左右锻铁支撑斜杆
    const frontRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, awningW + 0.08, 10)), brassGoldMat);
    frontRod.rotation.z = Math.PI * 0.5;
    frontRod.position.set(-sideSign * 0.12, postH - 0.09, -0.98);
    wing.add(frontRod);

    [-spanW * 0.46, spanW * 0.46].forEach((rx) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6)), brassGoldMat);
      strut.rotation.x = Math.PI * 0.38;
      strut.position.set(rx - sideSign * 0.10, postH - 0.20, -0.44);
      wing.add(strut);
    });

    const valancePivot = new THREE.Group();
    valancePivot.position.set(-sideSign * 0.12, postH - 0.09, -0.98);
    const valanceCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(spanW + 0.60, 0.36, 10, 2)), canopyMat);
    valanceCloth.position.y = -0.18;
    valancePivot.add(valanceCloth);
    wing.add(valancePivot);
    valanceSwayers.push({ pivot: valancePivot, phase: seedBase * 0.31 });

    // 4. 内侧柱旁优雅悬垂鎏金流苏垂幔
    const innerPostX = -sideSign * (spanW * 0.5);
    const sideDrape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.60,
      height: 2.38,
      primaryColor: bannerPrimary,
      accentColor: bannerAccent,
      emblem: bannerEmblem,
      pleats: 4,
      foldDepth: 0.075,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    sideDrape.position.set(innerPostX + sideSign * 0.32, postH - 0.38, 0.05);
    wing.add(sideDrape);
    bannerAnimators.push({ banner: sideDrape, phase: seedBase * 0.19 });

    // 5. 棚梁下方内侧精致壁挂暖晶小灯（严避花盆与木桶，零新增 PointLight）
    if (hasLantern) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.036, 0.036)), forgedIronMat);
      arm.position.set(innerPostX - sideSign * 0.16, 2.86, -0.05);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.15, 6)), forgedIronMat);
      hood.position.set(innerPostX - sideSign * 0.30, 2.77, -0.05);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), fgSconceGlowMat);
      crystal.position.set(innerPostX - sideSign * 0.30, 2.61, -0.05);
      wing.add(arm, hood, crystal);

      if (glowDiscTex) {
        const haloMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowDiscTex,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(innerPostX - sideSign * 0.30, 2.61, -0.05);
        halo.scale.set(0.92, 0.92, 1);
        wing.add(halo);
        sconceHaloMats.push(haloMat);
      }
    }

    // 6. 可选外侧立柱垂挂柔和紫藤（严格挂于棚梁下方外侧柱沿，与蓝白斜棚保留 >= 0.30m 净空零穿模！）
    if (outerVineStyle) {
      const outerPostX = sideSign * (spanW * 0.5);
      const safeVine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: outerVineStyle,
        width: 0.72,
        height: 1.48,
        depth: 0.26,
        layers: 4,
        swayAmp: 0.048,
        seed: seedBase + 13,
        withShadow: false,
      });
      safeVine.position.set(outerPostX - sideSign * 0.14, postH - 0.42, 0.10);
      wing.add(safeVine);
      foliageAnimators.push(safeVine);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称前景外框拱架（外移画框极边缘 x = ±8.35, z = 5.95，右侧 100% 清零穿模植物与悬空木梁！）
  addForegroundCanopyArch({
    x: -8.35,
    z: 5.95,
    rotY: 0.36,
    sideSign: -1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    outerVineStyle: 'wisteria',
    seedBase: 111,
  });
  addForegroundCanopyArch({
    x: 8.35,
    z: 5.95,
    rotY: -0.36,
    sideSign: 1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#841b39',
    bannerAccent: '#e8c468',
    bannerEmblem: 'fleur',
    outerVineStyle: null,
    seedBase: 222,
  });

  // 街区东西漫游远端对称前景布篷拱架
  addForegroundCanopyArch({
    x: -22.4,
    z: 5.65,
    rotY: 0.38,
    sideSign: -1,
    canopyMat: canopyWineMat,
    bannerPrimary: '#1e3a8a',
    bannerAccent: '#e8c468',
    bannerEmblem: 'crest',
    outerVineStyle: 'wisteria',
    seedBase: 333,
    hasLantern: false,
  });
  addForegroundCanopyArch({
    x: 22.4,
    z: 5.65,
    rotY: -0.38,
    sideSign: 1,
    canopyMat: canopyRoyalMat,
    bannerPrimary: '#1658eb',
    bannerAccent: '#e6c166',
    bannerEmblem: 'crystal',
    outerVineStyle: null,
    seedBase: 444,
    hasLantern: false,
  });

  // 画面最左上极边缘轻盈不遮挡的冰紫/红枫前景框景枝叶（精准框住 35.5° 新近景画幅左上 7%–10% 边角，0 穿模、0 遮主景！）
  {
    const fgFrameBough = new THREE.Group();
    fgFrameBough.name = 'market_fg_topleft_framing_bough';
    fgFrameBough.position.set(-4.45, 4.92, 5.65);
    const boughCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, 0.68, 0.55),
      new THREE.Vector3(-0.48, 0.14, 0.12),
      new THREE.Vector3(0.45, -0.08, -0.06),
      new THREE.Vector3(1.18, -0.22, -0.18),
    ]);
    const boughBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(boughCurve, 12, 0.045, 7, false)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.88, metalness: 0.02 }))
    );
    fgFrameBough.add(boughBranch);

    // 轻盈垂坠紫藤冰紫叶串（variant='vine' 保持纯净冰紫花叶色相）+ 极少量立体手琢绯红枫叶簇点缀
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const violetSpray = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'wisteria',
        width: 1.55,
        height: 1.18,
        depth: 0.42,
        layers: 5,
        swayAmp: 0.036,
        seed: 781,
        withShadow: false,
      });
      violetSpray.position.set(0.32, 0.06, -0.04);
      fgFrameBough.add(violetSpray);
      foliageAnimators.push(violetSpray);
    }

    // 精致立体绯红/金琥珀五裂感小枫叶簇（纯顶点色标准材质，绝无灰白/青偏色！）
    const fgMapleLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.22, 2, 2));
    const fgLp = fgMapleLeafGeo.attributes.position;
    for (let vi = 0; vi < fgLp.count; vi++) {
      fgLp.setZ(vi, Math.abs(fgLp.getX(vi)) * 0.28 + Math.abs(fgLp.getY(vi)) * 0.18);
    }
    fgMapleLeafGeo.computeVertexNormals();
    const fgMapleCols = [0xc9352a, 0xe25832, 0xf2903e, 0xd8442c];
    const fgMapleMats = fgMapleCols.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })));
    const mapleSprigGroup = new THREE.Group();
    mapleSprigGroup.position.set(0.86, -0.14, -0.12);
    for (let k = 0; k < 14; k++) {
      const a = k * 2.39996;
      const r = 0.10 + Math.sqrt((k + 0.5) / 14) * 0.48;
      const lf = new THREE.Mesh(fgMapleLeafGeo, fgMapleMats[k % fgMapleMats.length]);
      lf.position.set(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.62 - 0.10, (k % 3 - 1) * 0.14);
      lf.rotation.set(-0.35 + (k % 3 - 1) * 0.26, a * 0.6, (k % 4 - 1.5) * 0.35);
      lf.scale.setScalar(0.82 + (k % 4) * 0.14);
      mapleSprigGroup.add(lf);
    }
    fgFrameBough.add(mapleSprigGroup);
    group.add(fgFrameBough);
    foliageAnimators.push({
      update(elapsed = 0, env = null) {
        const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
        fgFrameBough.rotation.z = Math.sin(elapsed * 1.25 + 0.8) * (0.012 + w * 0.022);
      },
    });
  }

  /* ==========================================================================
   * 【二】南侧道牙外缘分段 S 形锻铁卷草护栏 + 立体石柱头立墩（严避罗马花钵与拱架零穿插！）
   * ========================================================================== */
  const railBays = [
    [-21.4, -19.7],
    [-17.9, -14.2],
    [-11.8, -7.2],
    [-6.65, -5.25], // 外科精修：缩短右端并由右侧白石矮端柱(-5.25)完整收口，距雪瓷白大花盆(-3.85, xMin=-4.48)留出 0.60m 清晰空隙！
    [8.25, 11.6],   // 对称外移左端柱远离右侧雪瓷大花盆(6.95, xMax=7.58)留足 0.50m 清晰空隙
    [13.8, 17.7],
    [19.5, 21.4],
  ];
  const barList = [];
  const picketList = [];
  const finialList = [];
  const sScrollList = [];
  const stonePierXs = [];
  const railZ = fgEdgeZ + 0.06;

  // 生成扎实顺滑的 S 形锻铁卷草几何体（加粗至 r = 0.022、28 段光滑 TubeGeometry，上下卷环实焊嵌入横梁！）
  const sScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, -0.174, 0),
    new THREE.Vector3(-0.114, -0.206, 0),
    new THREE.Vector3(-0.052, -0.238, 0),
    new THREE.Vector3(0.032, -0.214, 0),
    new THREE.Vector3(0.066, -0.112, 0),
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(-0.066, 0.112, 0),
    new THREE.Vector3(-0.032, 0.214, 0),
    new THREE.Vector3(0.052, 0.238, 0),
    new THREE.Vector3(0.114, 0.206, 0),
    new THREE.Vector3(0.072, 0.174, 0),
  ]);
  const sScrollGeo = new THREE.TubeGeometry(sScrollCurve, 28, 0.022, 10, false);
  const finialCollarList = [];

  for (let b = 0; b < railBays.length; b++) {
    const [x0, x1] = railBays[b];
    const barX0 = x0 + 0.11;
    const barX1 = x1 - 0.11;
    const barLen = Math.max(0.4, barX1 - barX0);
    const mid = (barX0 + barX1) * 0.5;

    stonePierXs.push(x0, x1);

    // 上圆弧锻铁扶手 + 中上饰条 + 下横梁（严丝合缝榫接入两端石柱，并与 S 卷环实焊相连！）
    barList.push({ x: mid, y: 0.78, z: railZ, sx: barLen, sy: 0.058, sz: 0.078 });
    barList.push({ x: mid, y: 0.66, z: railZ, sx: barLen, sy: 0.036, sz: 0.052 });
    barList.push({ x: mid, y: 0.19, z: railZ, sx: barLen, sy: 0.044, sz: 0.062 });

    // 两端严格对称预留 pierMargin = 0.35m（石墩顶帽半宽 0.17m + 矛尖半径 0.028m → 两侧净空 0.152m >= 0.14m，彻底杜绝半吃金矛尖！）
    const pierMargin = 0.35;
    const pStart = x0 + pierMargin;
    const pEnd = x1 - pierMargin;
    const usableSpan = Math.max(0.0, pEnd - pStart);
    const pickets = usableSpan < 0.16 ? 1 : Math.max(2, Math.round(usableSpan / 0.34) + 1);
    const step = pickets > 1 ? usableSpan / (pickets - 1) : 0;
    for (let i = 0; i < pickets; i++) {
      const px = pickets > 1 ? (pStart + i * step) : mid;
      picketList.push({ x: px, y: 0.48, z: railZ });
      finialList.push({ x: px, y: 0.865, z: railZ });
      finialCollarList.push({ x: px, y: 0.812, z: railZ });
      if (i < pickets - 1) {
        sScrollList.push({ x: px + step * 0.5, y: 0.425, z: railZ, flip: i % 2 === 0 ? 1 : -1 });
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
  addInstancedBatch(new THREE.CylinderGeometry(0.020, 0.022, 0.60, 10), forgedIronMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.TorusGeometry(0.024, 0.008, 6, 12), brassGoldMat, finialCollarList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.x = Math.PI * 0.5;
  });
  addInstancedBatch(new THREE.ConeGeometry(0.028, 0.104, 8), brassGoldMat, finialList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(sScrollGeo, forgedIronMat, sScrollList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.flip, 1, 1);
  });

  // 每一段栏杆两端的车削八角雪瓷古典石柱头立墩（阶梯倒角底座 + 收腰石柱 + 香槟金颈环 + 外扩雕花压顶 + 托座金球，告别叠方块！）
  const railPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.185, 0.085),
    new THREE.Vector2(0.150, 0.135),
    new THREE.Vector2(0.132, 0.18),
    new THREE.Vector2(0.124, 0.78),
    new THREE.Vector2(0.155, 0.835),
    new THREE.Vector2(0.178, 0.89),
    new THREE.Vector2(0.178, 0.94),
    new THREE.Vector2(0.115, 0.975),
    new THREE.Vector2(0.002, 0.985),
  ];
  const railPierGeo = new THREE.LatheGeometry(railPierProfile, 8);
  addInstancedBatch(railPierGeo, porcelainMat, stonePierXs, (o, px) => {
    o.position.set(px, 0, railZ);
    o.rotation.y = Math.PI / 8;
  });
  addInstancedBatch(new THREE.TorusGeometry(0.136, 0.013, 6, 8), brassGoldMat, stonePierXs, (o, px) => {
    o.position.set(px, 0.815, railZ);
    o.rotation.set(Math.PI * 0.5, Math.PI / 8, 0);
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.032, 0.052, 0.045, 8), trimMarbleMat, stonePierXs, (o, px) => {
    o.position.set(px, 1.00, railZ);
  });
  addInstancedBatch(new THREE.SphereGeometry(0.064, 12, 10), brassGoldMat, stonePierXs, (o, px) => {
    o.position.set(px, 1.07, railZ);
  });

  /* ==========================================================================
   * 【三】R3 精简优雅的王都二楼纹章垂旗（同步商廊柱位 ±9.86 / ±14.46，退贴实墙补双铁臂零浮空！）
   * ========================================================================== */
  const arcadeBannerSpecs = [
    { x: -9.86, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    { x: -14.46, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#0f766e', a: '#f0cf7b', emblem: 'fleur' },
    { x: 9.86, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#1658eb', a: '#e6c166', emblem: 'crystal' },
    { x: 14.46, y: 7.52, z: -6.71, w: 0.72, h: 1.94, p: '#841b39', a: '#f0cf7b', emblem: 'fleur' },
  ];

  const bannerMountArmGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.28));
  const bannerWallPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.028, 10));
  for (let i = 0; i < arcadeBannerSpecs.length; i++) {
    const ab = arcadeBannerSpecs[i];
    const b = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_royal_capital',
        width: ab.w,
        height: ab.h,
        hemStyle: 'swallowtail',
        pleats: 3,
        foldDepth: 0.036,
        withRod: true,
        withFringe: true,
        withBrackets: true,
        anchor: 'top',
      })
      : H.createDrapedFabricBanner(tracker, {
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

    // 左右双锻铁墙锚托臂（从挂杆 z=-6.71 直锚入二层实墙 z=-6.94 + 紧贴墙面锚固金座板）
    const armHalfX = ab.w * 0.42;
    [-armHalfX, armHalfX].forEach((ox) => {
      const arm = new THREE.Mesh(bannerMountArmGeo, forgedIronMat);
      arm.position.set(ab.x + ox, ab.y + 0.025, ab.z - 0.13);
      const wallPlate = new THREE.Mesh(bannerWallPlateGeo, brassGoldMat);
      wallPlate.rotation.x = Math.PI * 0.5;
      wallPlate.position.set(ab.x + ox, ab.y + 0.025, -6.925);
      group.add(arm, wallPlate);
    });
  }

  /* ==========================================================================
   * 【四】R4 湿石镜面水洼 + 全员扎根接触阴影 + 主角希尔维亚与诺艾儿双靴强接地阴影
   * ========================================================================== */

  // 1. 4 处严格雨天驱动的有机水洼倒影（晴天 visible=false 绝不硬贴灰补丁；水洼 1 南移撤出喷泉底盘 minZ >= -1.00 且严避星盘 r=3.46！）
  const puddleConfigs = [
    { x: -5.35, z: -0.12, rx: 1.24, rz: 0.58, col: 0x8ccdf8, baseOp: 0.72, alwaysRipple: false, seed: 31 },
    { x: 4.65, z: -0.52, rx: 1.46, rz: 0.74, col: 0x9bc4f2, baseOp: 0.68, alwaysRipple: false, seed: 47 },
    { x: -10.95, z: 0.38, rx: 1.66, rz: 0.80, col: 0x8ad0f7, baseOp: 0.66, alwaysRipple: false, seed: 63 },
    { x: 11.35, z: 0.45, rx: 1.62, rz: 0.78, col: 0xb7a6f2, baseOp: 0.66, alwaysRipple: false, seed: 79 },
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
    puddle.visible = false; // 默认晴朗天气隐藏，仅雨天（rain >= 0.05）显露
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

  // 2. 主角希尔维亚双靴柔和贴地强接触阴影（每帧跟随 env.playerX / env.playerZ，绝不悬浮！）
  const bootsShadowTex = createBootsContactShadowTex(THREE, tracker);
  const playerShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 0.82));
  playerShadowGeo.rotateX(-Math.PI * 0.5);
  const playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootsShadowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const playerShadowMesh = new THREE.Mesh(playerShadowGeo, playerShadowMat);
  playerShadowMesh.position.set(0, 0.026, 1.2);
  playerShadowMesh.renderOrder = 4;
  group.add(playerShadowMesh);

  // NPC 诺艾儿（新坐标 x: 4.90, z: 1.05）专属高对比双靴贴地接触阴影（y=0.015 紧贴石板零视差浮空，严格匹配希尔维亚扎根质感！）
  const npcBootsShadowTex = createNpcBootsContactShadowTex(THREE, tracker);
  const npcShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.38, 0.90));
  npcShadowGeo.rotateX(-Math.PI * 0.5);
  const npcShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: npcBootsShadowTex || bootsShadowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  }));
  const npcShadowMesh = new THREE.Mesh(npcShadowGeo, npcShadowMat);
  npcShadowMesh.position.set(4.92, 0.015, 1.03);
  npcShadowMesh.renderOrder = 6;
  group.add(npcShadowMesh);

  // 3. 全场景既有建筑/摊位/喷泉/红枫/长椅/木桶/路灯/罗马花钵接触阴影贴花（全部与最新坐标及台基高度 100% 对齐！）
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
  const platY = 0.132;

  // 新星辉贝壳喷泉大圆池底座（同步新坐标 -4.35, -2.85）
  addShadow(-4.35, plazaY, -2.85, 4.25, 4.25, 0.48, 'oval');
  // 凯旋双拱门左右巨型墩柱 + 前置 4 根科林斯白柱脚紧贴接触 AO 环（受光右侧柱础加深约 +10%，强化清晨体积立体感！）
  addShadow(-3.25, plazaY, -6.65, 3.25, 3.60, 0.55, 'rect');
  addShadow(3.25, plazaY, -6.65, 3.25, 3.60, 0.58, 'rect');
  [-3.93, -2.57, 2.57, 3.93].forEach((cx) => {
    const sunlit = cx > 0;
    addShadow(cx, 0.792, -5.31, 0.82, 0.82, sunlit ? 0.56 : 0.54, 'oval');
    addShadow(cx, plazaY + 0.002, -5.31, 0.96, 0.96, sunlit ? 0.50 : 0.48, 'oval');
  });

  // 左右翼哥特拱廊 10 根前廊凹槽石柱柱础双层接触 AO 环（外层柔散 + 内圈紧贴柱础深 AO，迎向左侧朝阳的受光侧加深约 +10% 扎实咬地！）
  [-23.66, -19.06, -14.46, -9.86, -5.26, 5.26, 9.86, 14.46, 19.06, 23.66].forEach((px) => {
    const sunlit = px > 0;
    addShadow(px, platY, -6.82, 1.54, 1.54, sunlit ? 0.44 : 0.42, 'rect');
    addShadow(px, platY + 0.003, -6.82, 0.96, 0.96, sunlit ? 0.58 : 0.55, 'oval');
  });

  // 西外跨肉馅饼橱窗陈列台接触阴影（同步 -11.45, -6.48）
  addShadow(-11.45, platY, -6.48, 1.88, 0.88, 0.42, 'rect');

  // 4 座既有主商摊柜台与碎晶木桶/丝线筐（全员与精校净距坐标 100% 同步）
  addShadow(-12.25, platY, -3.22, 3.70, 1.10, 0.42, 'rect');
  addShadow(-10.09, platY, -3.22, 1.02, 1.02, 0.40, 'oval');
  addShadow(11.45, platY, -3.22, 3.65, 1.10, 0.42, 'rect');
  addShadow(-19.25, platY, -4.10, 4.25, 2.25, 0.42, 'rect');
  addShadow(-16.05, platY, -4.15, 1.75, 1.35, 0.38, 'rect');
  addShadow(18.85, platY, -3.95, 4.15, 2.15, 0.42, 'rect');
  addShadow(15.25, platY, -3.75, 2.45, 0.95, 0.40, 'rect');

  // 东侧主红枫八角树池（同步前移略左新位 6.50, -2.96）+ 视野内 4 株多树种乔木 + 6 株外围树池 + 东西复古木长椅接触阴影
  addShadow(6.50, platY, -2.96, 2.18, 2.18, 0.48, 'oval');
  addShadow(6.50, plazaY, -2.32, 1.72, 0.68, 0.36, 'oval');
  addShadow(-7.35, platY, -4.02, 1.92, 1.92, 0.44, 'oval');
  [
    [-3.25, -10.72], [ 3.28, -10.72], [ 5.45, -11.45],
    [-26.8, -9.4], [-27.0, 3.5], [-33.0, -6.4],
    [ 26.8, -9.4], [ 27.6, -2.8], [ 33.0, -6.4],
  ].forEach(([tx, tz]) => addShadow(tx, plazaY, tz, 2.04, 2.04, 0.42, 'oval'));
  addShadow(4.70, platY, -3.82, 2.28, 1.18, 0.46, 'rect');
  addShadow(-8.45, platY, -3.22, 2.28, 1.18, 0.46, 'rect');

  // 前景铁栏石柱立墩底脚柔和接触阴影（稳固扎根雪瓷石板）
  for (let i = 0; i < stonePierXs.length; i++) {
    addShadow(stonePierXs[i], plazaY, railZ, 0.56, 0.56, 0.34, 'rect');
  }

  // 精简后仅保留的 2 座远西与东侧宽敞通道双头路灯底座（同步 -16.05 / 15.25, -1.92）
  [[-16.05, -1.92], [15.25, -1.92]].forEach(([lx, lz]) => addShadow(lx, plazaY, lz, 1.06, 1.06, 0.38, 'oval'));

  // 东西城门精雕石坊牌柱（同步前置石板广场新位 ±22.6, -1.72）
  addShadow(-22.6, plazaY, -1.72, 1.55, 1.55, 0.42, 'rect');
  addShadow(22.6, plazaY, -1.72, 1.55, 1.55, 0.42, 'rect');

  // 前景货箱堆、双轮手推车与 4 只 36 段雪瓷罗马大花钵底座（同步归位平整石面的左玫瑰大花盆 -4.38, 2.50 柔和底影！）
  addShadow(-13.40, plazaY, 4.20, 2.15, 1.38, 0.42, 'rect');
  addShadow(12.60, plazaY, 4.25, 2.55, 1.65, 0.42, 'rect');
  [
    [-18.8, 4.48, 1.38, 0.42],
    [-4.38, 2.50, 1.52, 0.48],
    [ 6.95, 4.48, 1.38, 0.42],
    [ 18.6, 4.48, 1.38, 0.42],
  ].forEach(([fx, fz, sz, op]) => addShadow(fx, plazaY, fz, sz, sz, op, 'oval'));

  /* ==========================================================================
   * 【五】R7 柔和晨光穿透拱廊的丁达尔微尘粒子（克制柔和不增曝光）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: 0.0, y: 3.45, z: -2.35, rz: 0.18,
      opts: {
        count: 72, width: 8.8, height: 5.6, depth: 5.0,
        colors: [0xffe7a3, 0xfff8e6, 0x7dd3fc, 0xbae6fd],
        size: 19, opacity: 0.46, speed: 0.30, seed: 701,
      },
    },
    {
      x: -4.65, y: 2.35, z: -2.45, rz: 0.12,
      opts: {
        count: 52, width: 4.2, height: 4.0, depth: 3.6,
        colors: [0x7dd3fc, 0xe0f2fe, 0xffe9a8, 0x93c5fd],
        size: 18, opacity: 0.56, speed: 0.34, seed: 702,
      },
    },
    {
      x: -11.4, y: 3.05, z: -2.15, rz: 0.24,
      opts: {
        count: 58, width: 7.0, height: 4.8, depth: 4.0,
        colors: [0x7dd3fc, 0xc4b5fd, 0xffe9a8, 0xe0f2fe],
        size: 19, opacity: 0.52, speed: 0.30, seed: 703,
      },
    },
    {
      x: 11.2, y: 3.05, z: -2.15, rz: 0.22,
      opts: {
        count: 58, width: 7.0, height: 4.8, depth: 4.0,
        colors: [0xffe4a8, 0xd8b4fe, 0x7dd3fc, 0xfde68a],
        size: 19, opacity: 0.52, speed: 0.30, seed: 704,
      },
    },
    {
      x: 6.25, y: 3.25, z: -2.25, rz: 0.20,
      opts: {
        count: 46, width: 5.0, height: 4.6, depth: 3.6,
        colors: [0xffe7a8, 0xffd6a5, 0xfff8e6, 0xbae6fd],
        size: 18, opacity: 0.50, speed: 0.28, seed: 705,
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

    const glowPulse = Math.min(1.38, 0.62 + dusk * 0.34 + night * 0.56 + lightning * 0.16 + Math.sin(elapsed * 2.5) * 0.06);
    fgSconceGlowMat.emissiveIntensity = glowPulse;
    const haloOp = Math.min(0.68, 0.16 + dusk * 0.24 + night * 0.36 + Math.sin(elapsed * 3.1) * 0.04);
    for (let i = 0; i < sconceHaloMats.length; i++) {
      sconceHaloMats[i].opacity = haloOp;
    }

    // 2. 前景垂藤与条纹布篷前垂帘微风摆动
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const valAmp = 0.04 + wind * 0.10;
    for (let i = 0; i < valanceSwayers.length; i++) {
      const vs = valanceSwayers[i];
      vs.pivot.rotation.x = 0.04 + Math.sin(elapsed * (2.2 + wind * 2.8) + vs.phase) * valAmp;
    }

    // 3. 商行纹章垂旗与前景流苏垂幔迎风轻摆
    const bannerStrength = 0.42 + wind * 1.38;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 主角双靴强接地接触阴影实时同步 + 4 处湿石镜面水洼踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.2;
    playerShadowMesh.position.x = px;
    playerShadowMesh.position.z = pz;
    const shadowAlpha = THREE.MathUtils.clamp(0.84 - night * 0.24 - rain * 0.14, 0.46, 0.88);
    playerShadowMat.opacity = shadowAlpha;
    npcShadowMat.opacity = Math.min(0.95, shadowAlpha * 1.08);

    const playerMoved = prevPlayerX !== null && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const showPuddles = rain >= 0.05;
    const rainBlend = showPuddles ? THREE.MathUtils.smoothstep(rain, 0.05, 0.45) : 0;
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = showPuddles;
      if (!showPuddles) continue;
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.86, pe.baseOp * (0.28 + rainBlend * 0.72));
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

    // 5. 5 组晨光丁达尔微尘粒子
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    valanceSwayers.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    sconceHaloMats.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
