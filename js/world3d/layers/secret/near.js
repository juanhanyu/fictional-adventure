/**
 * js/world3d/layers/secret/near.js
 * 公爵府 · 地下秘道与暗河（secret）— 前景框景与中景建筑/湿石地坪精修层
 *
 * 严格约束：
 *   - 零 import、零新增 PointLight、纯 LF、全部新建资源交由 H.createTracker() 托管
 *   - R2 前景湿滑滴水哥特石拱框景（z > walkBounds.maxZ），绝对留空中央步行通道及 hero/near/props/far 四机位视线
 *   - R3 中景暗河巨型哥特石洞主拱、4 扇观河透窗拱套、PBR bump/roughness 石壁扶壁柱精修、石桥修边；
 *        可逆隐藏原场景 6 座壁炬粗糙圆锥火焰与 84 簇低模十二面体苔藓占位物，替换为柔光魔晶冰焰与手绘湿苔叶簇
 *   - R4 4 处有机幽蓝倒影镜滩（H.createWetPuddleMirror，可逆替代平坦圆洼）+ 全场接触阴影贴花（去悬浮）
 *   - R6 褪色皇家蓝古纹章垂幔（H.createDrapedFabricBanner）+ R7 秘道体积冷光尘 + 滴水柱微涟漪
 */

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const walkBounds = sceneMeta.walkBounds || { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'secret_layer_near';

  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // 共用 PBR 纹理引用（严禁将共享 worldTex 贴图放进 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscShared = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 协调配色体系：幽冷青石 + 冰蓝魔晶 + 褪色皇家蓝 + 古青铜/黯金（严禁突兀荧光粉）
  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26344d,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.56,
    metalness: 0.14,
  }));
  const darkMasonryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2639,
    bumpMap: bumpCobble,
    bumpScale: 0.028,
    roughnessMap: roughCobble,
    roughness: 0.64,
    metalness: 0.12,
  }));
  const trimSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d6b,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughness: 0.48,
    metalness: 0.18,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a659,
    roughness: 0.34,
    metalness: 0.84,
  }));
  const ironGrateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2230,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.84,
  }));
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5e4ff,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.82,
  }));

  // 雕刻有机渐变冰棱车床几何（根部扩口嵌合石拱腹，尖端自然收细，绝无平切圆锥悬空感）
  const sculptedIcicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.18),
    new THREE.Vector2(0.052, 0.45),
    new THREE.Vector2(0.084, 0.74),
    new THREE.Vector2(0.125, 0.96),
    new THREE.Vector2(0.148, 1.06),
    new THREE.Vector2(0.002, 1.08),
  ];
  const sculptedIcicleGeo = tracker.geo(new THREE.LatheGeometry(sculptedIcicleProfile, 7));
  sculptedIcicleGeo.translate(0, -1.02, 0);

  // 柔和径向羽化湿洼透明遮罩（headless Node 安全）
  let puddleFeatherAlpha = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const fc = document.createElement('canvas');
    fc.width = 128;
    fc.height = 128;
    const fctx = fc.getContext('2d');
    if (fctx) {
      const grad = fctx.createRadialGradient(64, 64, 14, 64, 64, 62);
      grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      grad.addColorStop(0.58, 'rgba(220,220,220,0.88)');
      grad.addColorStop(0.84, 'rgba(110,110,110,0.42)');
      grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      fctx.fillStyle = '#000000';
      fctx.fillRect(0, 0, 128, 128);
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, 128, 128);
      puddleFeatherAlpha = tracker.tex(new THREE.CanvasTexture(fc));
      puddleFeatherAlpha.needsUpdate = true;
    }
  }

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const crystalTorchUnits = [];

  /* ==========================================================================
   * 1. 扫描 built.group，可逆隐藏低模占位物：
   *    - 6 座魔导壁炬的 18 个硬圆锥火焰（替换为柔光魔晶焰芯 + GLSL 流焰，同步连锁引燃状态！）
   *    - 84 簇低模十二面体占位苔藓（替换为高精冷青湿苔叶簇）
   *    - 4 块平坦单色圆积水（替换为有机高反光 H.createWetPuddleMirror）
   *    - 2 块前景粗糙十二面体暗岩（替换为对称滴水哥特石拱框）
   * ========================================================================== */
  const torchGroupsFound = [];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;
      // 探测 6 座壁炬容器 Group（直接包含 PointLight + 3 个 ConeGeometry 火焰）
      if (obj.isGroup && Array.isArray(obj.children) && obj.children.length >= 6) {
        let pLight = null;
        const cones = [];
        for (let i = 0; i < obj.children.length; i++) {
          const ch = obj.children[i];
          if (ch.isPointLight) pLight = ch;
          if (ch.isMesh && ch.geometry && ch.geometry.type === 'ConeGeometry') {
            const r = ch.geometry.parameters && ch.geometry.parameters.radius;
            if (r && r >= 0.07 && r <= 0.25) cones.push(ch);
          }
        }
        if (pLight && cones.length === 3) {
          obj.getWorldPosition(tmpW);
          if (Math.abs(tmpW.z) > 2.0 && Math.abs(tmpW.x) > 2.5 && Math.abs(tmpW.x) < 15.0) {
            torchGroupsFound.push({ grp: obj, light: pLight, cones, wx: tmpW.x, wz: tmpW.z });
          }
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 低模 84 簇十二面体苔藓 InstancedMesh
      if (obj.isInstancedMesh && gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.02) {
        hideTemporarily(obj);
        return;
      }

      // 前景两侧粗糙十二面体暗岩 (x = ±15.8, z = 4.4)
      if (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 1.15) < 0.1 && tmpW.z > 3.8) {
        hideTemporarily(obj);
        return;
      }

      // 4 块平坦简陋圆盘积水 (CircleGeometry r=1, y=0.015)
      if (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 1.0) < 0.05 && Math.abs(tmpW.y - 0.015) < 0.01) {
        hideTemporarily(obj);
      }
    });
  }

  /* ==========================================================================
   * 2. R2 电影级前景框景（z > walkBounds.maxZ = 2.6，严留中央通行与 4 机位零遮挡）
   *    主景双翼位于 x = -6.35 / +6.65, z = 4.35（距 near/props 视锥外缘 > 2.8m）
   *    东西远端双翼位于 x = -16.2 / +16.2, z = 4.35（替代旧十二面体暗岩）
   * ========================================================================== */
  const fgZ = Math.max((walkBounds.maxZ || 2.6) + 1.75, 4.35);
  const fgDripSources = [];

  function addForegroundStoneArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.55,
      height = 6.9,
      frameWidth = 0.44,
      depth = 0.54,
      icicleCount = 4,
      seed = 11,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.18, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.58,
      color: 0x26344d,
      accentColor: 0xc9a659,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 深入地下/暗河的实心潮湿石墩基座（绝对杜绝前景拱底悬空）
    const spanW = width + frameWidth * 2 + 0.52;
    const pier = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 1.45, depth + 0.56)),
      darkMasonryMat
    );
    pier.position.set(0, -0.70, 0);
    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.18, depth + 0.68)),
      trimSlateMat
    );
    pierCap.position.set(0, 0.05, 0);
    wing.add(pier, pierCap);

    // 拱角垂挂有机车床雕刻透明冰晶钟乳棱（根部精准嵌入前景哥特拱腹内缘）
    const wSpring = height * 0.58;
    const wApex = height - frameWidth * 1.15;
    const wRise = wApex - wSpring;
    for (let i = 0; i < icicleCount; i++) {
      const t = (i + 0.5) / icicleCount;
      const ix = (t - 0.5) * width * 0.78;
      const u = Math.sqrt(Math.max(0.02, 1 - Math.abs(ix) / (width * 0.5)));
      const om = 1 - u;
      const archY = om * om * wSpring + 2 * om * u * (wSpring + wRise * 0.62) + u * u * wApex;
      const ih = 0.68 + (i % 2) * 0.36 + (1 - Math.abs(t - 0.5) * 2) * 0.28;
      const ic = new THREE.Mesh(sculptedIcicleGeo, icicleMat);
      ic.position.set(ix, archY + 0.12, (i % 2 === 0 ? 1 : -1) * 0.06);
      ic.scale.set(0.76 + (i % 2) * 0.22, ih, 0.76 + (i % 2) * 0.22);
      wing.add(ic);
    }

    // 拱顶内侧垂落幽青暗苔垂藤（统一冷青色调，零突兀杂色）
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: width * 0.86,
      height: 2.35,
      depth: 0.46,
      layers: 5,
      color: 0x5c96a8,
      swayAmp: 0.045,
      seed,
      withShadow: false,
    });
    vine.position.set(0, height * 0.84, 0.08);
    wing.add(vine);
    foliageAnimators.push(vine);

    // 拱脚潮湿低矮冰苔丛
    const footMoss = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.35,
      height: 0.78,
      depth: 0.95,
      layers: 5,
      color: 0x6ea8c4,
      swayAmp: 0.025,
      seed: seed + 17,
      withShadow: false,
    });
    footMoss.position.set(x < 0 ? width * 0.25 : -width * 0.25, 0.06, 0.05);
    wing.add(footMoss);
    foliageAnimators.push(footMoss);

    // 柱脚贴地接触阴影
    const sh = H.createContactShadowDecal(tracker, { w: spanW + 0.6, d: depth + 1.1, opacity: 0.48, y: 0.012, shape: 'rect' });
    sh.position.set(0, 0.19, 0);
    wing.add(sh);

    group.add(wing);

    // 记录前景滴水点（在世界坐标中定时落下细长水柱）
    const innerDir = x < 0 ? 1 : -1;
    fgDripSources.push({
      x: x + innerDir * 0.72,
      topY: height * 0.76,
      floorY: Math.abs(x) < 7.5 ? -1.14 : 0.02,
      z: z - 0.18,
    });
  }

  // 主画面左右对称前景滴水石拱（充分外拓至极左右画面外缘 x = -8.75 / +9.05，彻底敞开中景桥梁与暗河全景）
  addForegroundStoneArchWing(-8.75, fgZ + 0.22, 0.42, { width: 2.55, height: 7.2, seed: 21 });
  addForegroundStoneArchWing(9.05,  fgZ + 0.22, -0.42, { width: 2.55, height: 7.2, seed: 37 });
  // 东西远端收边滴水石拱（取代旧低模暗岩，贴靠极外缘）
  addForegroundStoneArchWing(-17.6, fgZ + 0.05, 0.42, { width: 2.35, height: 6.6, icicleCount: 3, seed: 53 });
  addForegroundStoneArchWing(17.6,  fgZ + 0.05, -0.42, { width: 2.35, height: 6.6, icicleCount: 3, seed: 69 });

  // 前景轻量动画滴水柱 + 落地水面微涟漪（零每帧 GC）
  const dripDropGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.28, 6));
  const dripDropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dripRingGeo = tracker.geo(new THREE.RingGeometry(0.68, 1.0, 20));
  dripRingGeo.rotateX(-Math.PI * 0.5);

  const fgDrips = fgDripSources.map((src, i) => {
    const drop = new THREE.Mesh(dripDropGeo, dripDropMat);
    drop.position.set(src.x, src.topY, src.z);
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(dripRingGeo, ringMat);
    ring.position.set(src.x, src.floorY + 0.015, src.z);
    ring.scale.setScalar(0.06);
    group.add(drop, ring);
    return {
      src,
      drop,
      ring,
      ringMat,
      y: src.topY,
      vy: 0,
      wait: 0.6 + i * 0.92,
      rippleAge: 9.0,
    };
  });

  /* ==========================================================================
   * 3. R3 中景暗河大拱洞、4 扇观河透窗石框、扶壁柱精修与石桥防滑修边
   * ========================================================================== */

  // 3a. 暗河洞口巨型哥特石洞主拱（x = 0.3, z = -3.88，净宽 10.4m，高 11.2m，单体连续倒角拱框住 secret_far.webp）
  const riverMouthArch = H.createExtrudedGothicArch(tracker, {
    width: 10.4,
    height: 11.2,
    frameWidth: 0.56,
    depth: 0.86,
    springRatio: 0.62,
    color: 0x26364f,
    accentColor: 0xc9a659,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  riverMouthArch.position.set(0.3, -0.25, -3.88);
  group.add(riverMouthArch);

  // 主拱双脚深入驳岸水线的实心基墩（杜绝低机位拱脚悬空）
  const mouthFootingGeo = tracker.geo(new THREE.BoxGeometry(1.12, 1.85, 1.18));
  [-5.18, 5.78].forEach((fx) => {
    const mf = new THREE.Mesh(mouthFootingGeo, darkMasonryMat);
    mf.position.set(fx, -1.12, -3.88);
    group.add(mf);
  });

  // 暗河主拱内缘倒悬有机雕刻冰晶钟乳（8 根，100% 沿主拱真实二次贝塞尔拱腹嵌固，零悬空圆锥）
  const mSpringY = 6.694;
  const mApexY = 10.306;
  const mRise = mApexY - mSpringY;
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const dx = (t - 0.5) * 8.4;
    const ix = 0.3 + dx;
    const u = Math.sqrt(Math.max(0.04, 1 - Math.abs(dx) / 5.2));
    const om = 1 - u;
    const archY = om * om * mSpringY + 2 * om * u * (mSpringY + mRise * 0.62) + u * u * mApexY;
    const len = 0.68 + (i % 3) * 0.28;
    const ic = new THREE.Mesh(sculptedIcicleGeo, icicleMat);
    ic.position.set(ix, archY + 0.14, -3.88 + (i % 2 === 0 ? 0.12 : -0.12));
    ic.scale.set(0.84 + (i % 2) * 0.22, len, 0.84 + (i % 2) * 0.22);
    group.add(ic);
  }

  // 3b. 后壁 4 扇观河透景哥特拱窗外框（精准贴合 far.js 开孔，消除平板石墙感）
  const windowArchSpecs = [
    { x: -15.75, y: 1.50, w: 2.38, h: 4.30 },
    { x: -6.75,  y: 1.30, w: 2.38, h: 4.62 },
    { x: 6.75,   y: 1.30, w: 2.38, h: 4.62 },
    { x: 15.75,  y: 1.50, w: 2.38, h: 4.30 },
  ];
  for (let i = 0; i < windowArchSpecs.length; i++) {
    const wa = windowArchSpecs[i];
    const wArch = H.createExtrudedGothicArch(tracker, {
      width: wa.w,
      height: wa.h,
      frameWidth: 0.24,
      depth: 0.34,
      springRatio: 0.66,
      color: 0x334563,
      accentColor: 0xc9a659,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wArch.position.set(wa.x, wa.y, -3.14);
    group.add(wArch);
  }

  // 3c. 后壁 8 根扶壁柱 PBR 浮雕线脚、湿润柱础与古青铜束环
  const pilasterXs = [-18.0, -13.5, -9.0, -4.5, 4.5, 9.0, 13.5, 18.0];
  const flutingGeo = tracker.geo(new THREE.BoxGeometry(0.16, 5.15, 0.22));
  const collarBandGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.10, 1.08));
  const baseWaterlineGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 1.20));
  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    for (const side of [-0.36, 0.36]) {
      const flute = new THREE.Mesh(flutingGeo, wetSlateMat);
      flute.position.set(px + side, 2.82, -2.70);
      group.add(flute);
    }
    const baseRim = new THREE.Mesh(baseWaterlineGeo, darkMasonryMat);
    baseRim.position.set(px, 0.12, -3.02);
    const bronzeBand = new THREE.Mesh(collarBandGeo, bronzeMat);
    bronzeBand.position.set(px, 5.26, -3.02);
    group.add(baseRim, bronzeBand);
  }

  // 3d. 石拱小桥南北两侧防滑条石压顶 + 东西石板通道防滑条石修边与排水格栅（InstancedMesh 合批）
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.22));
  const grateGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.032, 0.24));
  const tmpO = new THREE.Object3D();

  const trimCoords = [];
  for (let x = -17.2; x <= -5.0; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  for (let x = 5.6; x <= 17.2; x += 0.95) {
    trimCoords.push([x, -2.38], [x, 2.74]);
  }
  const trimInst = new THREE.InstancedMesh(trimStripGeo, trimSlateMat, trimCoords.length);
  for (let i = 0; i < trimCoords.length; i++) {
    tmpO.position.set(trimCoords[i][0], 0.025, trimCoords[i][1]);
    tmpO.rotation.set(0, 0, 0);
    tmpO.scale.set(1, 1, 1);
    tmpO.updateMatrix();
    trimInst.setMatrixAt(i, tmpO.matrix);
  }
  trimInst.instanceMatrix.needsUpdate = true;
  group.add(trimInst);

  const grateXs = [-14.8, -11.2, -7.8, 7.8, 11.4, 14.8];
  const grateInst = new THREE.InstancedMesh(grateGeo, ironGrateMat, grateXs.length * 2);
  let gi = 0;
  for (let i = 0; i < grateXs.length; i++) {
    for (const gz of [-2.46, 2.82]) {
      tmpO.position.set(grateXs[i], 0.028, gz);
      tmpO.rotation.set(0, 0, 0);
      tmpO.scale.set(1, 1, 1);
      tmpO.updateMatrix();
      grateInst.setMatrixAt(gi++, tmpO.matrix);
    }
  }
  grateInst.instanceMatrix.needsUpdate = true;
  group.add(grateInst);

  /* ==========================================================================
   * 4. 可逆替换 6 座壁炬粗糙圆锥硬火焰 → 雕面魔晶冰焰芯 + 柔光 GLSL 冰焰光幕
   *    自动读取原壁炬 PointLight 强度，100% 同步「极光蓝廊」连锁引燃动画！
   * ========================================================================== */
  const flameCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const runeRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.012, 6, 20));
  const softFlamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 1.18));

  for (let i = 0; i < torchGroupsFound.length; i++) {
    const tf = torchGroupsFound[i];
    for (let c = 0; c < tf.cones.length; c++) {
      hideTemporarily(tf.cones[c]);
    }

    const isBridgeSide = Math.abs(tf.wx) < 4.0;
    const fz = isBridgeSide ? 0 : 0.22;

    const unit = new THREE.Group();
    unit.position.set(tf.wx, 2.86, tf.wz + fz);

    // 多面冰晶芯（中央自发光晶核）
    const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff7ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.2,
      roughness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const coreCrystal = new THREE.Mesh(flameCrystalGeo, coreMat);
    coreCrystal.scale.set(0.85, 1.55, 0.85);
    coreCrystal.position.y = 0.14;

    // 旋转青铜微符文环
    const ring = new THREE.Mesh(runeRingGeo, bronzeMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.08;

    // 自定义 GLSL 柔光羽化流体魔焰光幕（双十字正交面，彻底消灭硬锥边！）
    const veilMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0.25 },
        uPhase: { value: i * 1.37 },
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
        uniform float uLevel;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv;
          float sway = sin(p.y * 5.2 - uTime * 4.4 + uPhase) * 0.08 * p.y;
          float dx = abs(p.x - 0.5 + sway);
          float taper = mix(0.32, 0.04, pow(p.y, 0.85));
          float body = smoothstep(taper, 0.0, dx) * smoothstep(0.0, 0.18, p.y) * smoothstep(1.0, 0.22, p.y);
          float flicker = 0.84 + 0.16 * sin(uTime * 8.2 + p.y * 6.0 + uPhase);
          vec3 col = mix(vec3(0.08, 0.56, 0.96), vec3(0.75, 0.97, 1.0), smoothstep(0.08, 0.55, body));
          float alpha = body * flicker * clamp(0.28 + uLevel * 0.72, 0.22, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (0.9 + uLevel * 0.45), alpha);
        }
      `,
    }));
    const veilA = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilA.position.y = 0.36;
    const veilB = new THREE.Mesh(softFlamePlaneGeo, veilMat);
    veilB.position.y = 0.36;
    veilB.rotation.y = Math.PI * 0.5;

    unit.add(coreCrystal, ring, veilA, veilB);
    group.add(unit);

    crystalTorchUnits.push({
      light: tf.light,
      coreCrystal,
      coreMat,
      ring,
      veilA,
      veilB,
      veilMat,
      phase: i * 1.37,
    });
  }

  /* ==========================================================================
   * 5. 替换低模十二面体苔藓 → 手绘冷青湿苔叶簇（桥墩、桥栏根部与驳岸湿壁）
   * ========================================================================== */
  // 桥墩外侧石缝与驳岸湿壁冷青湿苔叶簇（避开桥头四角立柱正心，自然贴靠外侧砖石接缝）
  const mossSpots = [
    { x: -4.68, y: 0.02, z: -2.06, w: 0.92, h: 0.50, style: 'frostBloom', seed: 301 },
    { x: -4.68, y: 0.02, z: 2.38,  w: 0.92, h: 0.48, style: 'ivy',        seed: 302 },
    { x: 5.28,  y: 0.02, z: -2.06, w: 0.94, h: 0.50, style: 'ivy',        seed: 303 },
    { x: 5.28,  y: 0.02, z: 2.38,  w: 0.92, h: 0.48, style: 'frostBloom', seed: 304 },
    { x: -4.42, y: -0.58, z: -3.45, w: 1.40, h: 0.80, style: 'ivy',       seed: 305 },
    { x: 5.02,  y: -0.58, z: -3.45, w: 1.40, h: 0.80, style: 'ivy',       seed: 306 },
  ];
  for (let i = 0; i < mossSpots.length; i++) {
    const ms = mossSpots[i];
    const clump = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: ms.style,
      width: ms.w,
      height: ms.h,
      depth: 0.72,
      layers: 5,
      color: ms.style === 'ivy' ? 0x4b8796 : 0x62a8c9,
      swayAmp: 0.024,
      seed: ms.seed,
      withShadow: false,
    });
    clump.position.set(ms.x, ms.y, ms.z);
    group.add(clump);
    foliageAnimators.push(clump);
  }

  // 暗河驳岸两侧垂水冷青苔藤（向下轻拂水面）
  [
    { x: -4.32, y: 0.02, z: -2.45, seed: 321 },
    { x: -4.32, y: 0.02, z: 2.55,  seed: 322 },
    { x: 4.92,  y: 0.02, z: -2.45, seed: 323 },
    { x: 4.92,  y: 0.02, z: 2.55,  seed: 324 },
  ].forEach((vr) => {
    const v = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.12,
      depth: 0.28,
      layers: 4,
      color: 0x4c8a9b,
      swayAmp: 0.036,
      seed: vr.seed,
      withShadow: false,
    });
    v.position.set(vr.x, vr.y, vr.z);
    v.rotation.y = vr.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(v);
    foliageAnimators.push(v);
  });

  /* ==========================================================================
   * 6. R4 地坪柔化冷青湿石镜滩（4 处，opacity <= 0.36、羽化湿边、冷石色系，自然融于地坪）
   * ========================================================================== */
  const puddleConfigs = [
    { x: -12.25, z: 0.85,  rx: 1.55, rz: 0.88, col: 0x1d314a, baseOp: 0.31, seed: 41 },
    { x: -7.15,  z: -0.45, rx: 1.24, rz: 0.74, col: 0x223854, baseOp: 0.29, seed: 47 },
    { x: 7.65,   z: 0.62,  rx: 1.40, rz: 0.82, col: 0x1d314a, baseOp: 0.31, seed: 53 },
    { x: 13.15,  z: -0.32, rx: 1.48, rz: 0.84, col: 0x223854, baseOp: 0.29, seed: 59 },
  ];
  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      lampColor: 0x38bdf8, // 地下魔晶冷蓝倒影，告别户外暖黄路灯反光
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true, // 地下洞顶滴水轻漪常驻
      y: 0.016,
    });
    // 叠加径向羽化遮罩并调柔外圈湿边，消除生硬贴片边缘
    if (puddle.material && puddleFeatherAlpha) {
      puddle.material.alphaMap = puddleFeatherAlpha;
      puddle.material.roughness = 0.07;
      puddle.material.needsUpdate = true;
    }
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x132032);
      puddle.children[0].material.opacity = 0.14;
      if (puddleFeatherAlpha) {
        puddle.children[0].material.alphaMap = puddleFeatherAlpha;
        puddle.children[0].material.needsUpdate = true;
      }
    }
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

  // 全场所有柱脚、门框、铭文碑、箱柜、桥头墩与立柱火炬铺设贴地接触阴影（彻底去悬浮）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.010) {
    const sh = H.createContactShadowDecal(tracker, {
      w, d, opacity, y, shape, color: 0x060c18,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 8 根后壁扶壁柱脚
  for (let i = 0; i < pilasterXs.length; i++) {
    addShadow(pilasterXs[i], -2.85, 1.55, 1.45, 0.50, 'rect');
  }
  // 初代公爵密文碑底座 (-10.4, -2.92) & 应急逃生补给箱区 (9.8, -2.4)
  addShadow(-10.4, -2.68, 3.25, 1.35, 0.54, 'rect');
  addShadow(9.8,   -2.32, 3.35, 1.65, 0.52, 'rect');
  // 桥头 4 座冷青石桥头柱脚阴影（对齐实际桥头新石墩坐标）
  [[-4.22, -1.41], [-4.22, 1.81], [4.82, -1.41], [4.82, 1.81]].forEach(([bx, bz]) => {
    addShadow(bx, bz, 0.88, 0.88, 0.46, 'rect');
  });
  // 左右双出口石门框柱脚
  [[-18.3, -1.45], [-18.3, 1.85], [18.3, -1.65], [18.3, 2.05]].forEach(([ex, ez]) => {
    addShadow(ex, ez, 1.35, 1.35, 0.50, 'rect');
  });
  // 东侧逃生铁栅漏入的冷白风雪微光地映（零 PointLight）
  if (glowDiscShared) {
    const snowPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscShared,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const snowPool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 4.2)), snowPoolMat);
    snowPool.rotation.x = -Math.PI * 0.5;
    snowPool.position.set(15.6, 0.015, 0.2);
    group.add(snowPool);
  }

  /* ==========================================================================
   * 7. R6 褪色皇家蓝维斯特利亚雪花纹章垂幔（严格低于柱头 y <= 4.92 并前移出石帽，统一 'snowflake' 族徽）
   * ========================================================================== */
  const bannerSpecs = [
    { x: -12.80, y: 4.88, z: -2.94, w: 0.82, h: 2.35, emblem: 'snowflake' },
    { x: -4.50,  y: 4.86, z: -2.38, w: 0.86, h: 2.65, emblem: 'snowflake' },
    { x: 4.50,   y: 4.86, z: -2.38, w: 0.86, h: 2.65, emblem: 'snowflake' },
    { x: 12.65,  y: 4.88, z: -2.94, w: 0.82, h: 2.35, emblem: 'snowflake' },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#193b82', // 地下岁月略微褪色的皇家深蓝
      accentColor: '#c9a659',  // 古青铜暗金滚边
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.4 });
  }

  /* ==========================================================================
   * 8. R7 秘道中景幽蓝荧光浮尘与东门冷风雪尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const densityScale = isSoftware ? 0.65 : 1.0;
  const nearDustSpecs = [
    { x: 0.3,   y: 2.4, z: -0.4, w: 8.6, h: 4.8, d: 4.4, colors: [0x7dd3fc, 0xbae6fd, 0x38bdf8, 0xe0f7ff], count: 66, seed: 701 },
    { x: -10.2, y: 2.3, z: -0.9, w: 6.4, h: 4.2, d: 3.6, colors: [0x7dd3fc, 0xfde68a, 0xbae6fd], count: 44, seed: 707 },
    { x: 14.8,  y: 2.6, z: 0.1,  w: 6.2, h: 4.4, d: 3.8, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd], count: 54, seed: 719 },
  ];
  for (let i = 0; i < nearDustSpecs.length; i++) {
    const ds = nearDustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ds.count * densityScale),
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: ds.colors,
      size: 19,
      opacity: 0.58,
      speed: 0.26,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 9. 动态更新循环 update(dt, elapsed, env) 与无损释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.26;
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const fog = typeof e.fogDensity === 'number' ? e.fogDensity : 0.3;

    // 1. 6 座壁炬柔光魔晶焰芯与 GLSL 冰焰光幕联动原场景连锁引燃状态
    let auroraSum = 0;
    for (let i = 0; i < crystalTorchUnits.length; i++) {
      const cu = crystalTorchUnits[i];
      const lightLv = THREE.MathUtils.clamp(((cu.light && cu.light.intensity) || 0.45) / 3.4, 0.12, 1.45);
      auroraSum += lightLv;
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 5.8 + cu.phase);
      cu.coreCrystal.rotation.y = elapsed * (0.9 + lightLv * 1.4) + cu.phase;
      cu.coreCrystal.position.y = 0.14 + Math.sin(elapsed * 2.8 + cu.phase) * 0.035;
      cu.coreMat.emissiveIntensity = (0.75 + lightLv * 1.65) * pulse;
      cu.ring.rotation.z = elapsed * (0.55 + lightLv * 0.95) * (i % 2 === 0 ? 1 : -1);
      const flameScaleY = 0.52 + lightLv * 0.65;
      cu.veilA.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilB.scale.set(0.72 + lightLv * 0.34, flameScaleY, 1);
      cu.veilMat.uniforms.uTime.value = elapsed;
      cu.veilMat.uniforms.uLevel.value = lightLv;
    }
    const avgAurora = crystalTorchUnits.length ? THREE.MathUtils.clamp((auroraSum / crystalTorchUnits.length - 0.3) * 1.1, 0, 1) : 0;

    // 2. 前景冰棱与洞口冰晶共振自发光
    icicleMat.emissiveIntensity = 0.36 + 0.14 * Math.sin(elapsed * 1.9) + avgAurora * 0.45;

    // 3. 前景垂藤与驳岸湿苔微摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, e);
    }

    // 4. 褪色皇家蓝古垂幔随地下气流微摆
    const draftStrength = 0.35 + wind * 0.95 + avgAurora * 0.22;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, draftStrength);
    }

    // 5. 前景滴水柱落水与微圈动画
    for (let i = 0; i < fgDrips.length; i++) {
      const dr = fgDrips[i];
      if (dr.wait > 0) {
        dr.wait -= safeDt;
        dr.drop.visible = false;
      } else {
        dr.drop.visible = true;
        dr.vy += 9.2 * safeDt;
        dr.y -= dr.vy * safeDt;
        dr.drop.position.y = dr.y;
        if (dr.y <= dr.src.floorY) {
          dr.y = dr.src.topY;
          dr.vy = 0;
          dr.wait = 1.6 + (i % 3) * 0.85;
          dr.rippleAge = 0;
        }
      }
      if (dr.rippleAge < 1.25) {
        dr.rippleAge += safeDt;
        const t = Math.min(1, dr.rippleAge / 1.25);
        dr.ring.scale.setScalar(0.06 + t * 0.48);
        dr.ringMat.opacity = Math.pow(1 - t, 2) * 0.56;
      } else {
        dr.ringMat.opacity = 0;
      }
    }

    // 6. 4 处有机幽蓝倒影镜滩：联动主角踏水波纹 + 洞窟滴水轻漪
    const px = typeof e.playerX === 'number' ? e.playerX : null;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : null;
    const moved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, { ...e, duskFactor: 0, nightFactor: 0.82 });
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.36, pe.baseOp * (0.85 + rain * 0.14 + fog * 0.08 + avgAurora * 0.10));
      }
      if (pe.puddle.children && pe.puddle.children[0] && pe.puddle.children[0].material) {
        pe.puddle.children[0].material.opacity = 0.13 + rain * 0.05;
      }
      if (moved && (elapsed - pe.lastStepRipple) > 0.38) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.92) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 7. 秘道体积冷光尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    crystalTorchUnits.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
