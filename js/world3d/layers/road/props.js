/**
 * js/world3d/layers/road/props.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 英雄级核心道具景、次级雪松植被与原著微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、100% 可逆释放铁律：
 *   1. 可逆替换 road.js 驿站炭炉内 3 枚生硬圆锥火焰（dispose() 100% 复原），原位升级为层次感余烬火舌与火星
 *   2. R5 驿站暖灯体系：4 盏车床雕花防风锻铁驿灯柱（H.createCarvedLanternPost, withLight: false）+ 暖金雪面反光碟片
 *   3. R5 驿站露天避风茶歇角：粗犷实木旅人方桌 + H.createTeaServiceSet 热红茶雪瓷具 + H.createDetailedBookstack 驿站路引手札/车马登记簿 + 粗木矮凳
 *   4. R5 定制场景招牌物：
 *      ① 北上分岔木石路牌组（车床石基 + 覆雪檐帽 + 3 块手绘 CanvasTexture 木牌「南→利维莫尔镇 / 中→澄岚镇 / 北→北风堡与赫兰雪原」+ 垂冰棱）
 *      ② 驿站余烬石砌篝火坑与铁吊锅架（黑曜石圈 + 炽红炭床 + 锻铁三脚架 + LatheGeometry 炖汤铁锅 + 上升火星与汤雾，零 PointLight）
 *      ③ 驿站雪山路线油画与驿务木榜（H.createOrnateFramePainting 'alpine' + 手绘北境驿路简图告示）
 *   5. R6 墙根耐寒雪松矮灌木与冻霜花簇（H.createLayeredFoliageCluster）+ 官道自然散落物（snow/stones/leaves/papers）
 *   6. R8 2 处《转生千金》第三卷北上旅途克制轻小说口吻 [E] 微交互（严避既有 6 出口 + 4 交互，间距均 >= 3.0m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 绘制驿站北境驿路羊皮纸图 CanvasTexture（提瓦特/枫丹风纯矢量异世界花体铭文，零汉字/英文字母） */
function createNorthernRouteNoticeTex(THREE, tracker, H) {
  const c = makeSafeCanvas(512, 680);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润微旧羊皮纸底 + 四周柔和压边
  const bg = ctx.createLinearGradient(0, 0, 512, 680);
  bg.addColorStop(0, '#faf5e8');
  bg.addColorStop(0.55, '#f2e8d2');
  bg.addColorStop(1, '#e1d0b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);

  // 羊皮纸细腻纤维暗纹
  ctx.fillStyle = 'rgba(120, 92, 56, 0.05)';
  for (let y = 18; y < 660; y += 16) {
    ctx.fillRect(20, y, 472, 2);
  }

  // 顶部北境驿路深皇家蓝纹章带（纯鎏金星环与装饰线脚，零文字）
  const hdr = ctx.createLinearGradient(0, 18, 512, 136);
  hdr.addColorStop(0, '#0d224d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#0f2759');
  ctx.fillStyle = hdr;
  ctx.fillRect(18, 18, 476, 114);

  // 外层深蓝+内层鎏金双框
  ctx.strokeStyle = '#142d5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 644);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(26, 26, 460, 628);

  // 顶栏中央纯几何北境八芒星徽与左右卷草饰线
  ctx.save();
  ctx.translate(256, 75);
  ctx.strokeStyle = '#f3d991';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 24 : 9;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = '#dfb85c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 46, 0);
    ctx.lineTo(side * 186, 0);
    ctx.moveTo(side * 60, -10);
    ctx.lineTo(side * 150, -10);
    ctx.moveTo(side * 60, 10);
    ctx.lineTo(side * 150, 10);
    ctx.stroke();
  });
  ctx.restore();

  // 地图区层叠雪峰轮廓线描 + 林地/河谷小图标
  ctx.strokeStyle = 'rgba(30, 58, 118, 0.30)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(46, 256);
  ctx.lineTo(96, 198);
  ctx.lineTo(138, 240);
  ctx.lineTo(192, 184);
  ctx.lineTo(240, 228);
  ctx.lineTo(298, 178);
  ctx.lineTo(348, 224);
  ctx.stroke();

  // 蜿蜒冰溪水脉
  ctx.strokeStyle = 'rgba(56, 152, 226, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 340);
  ctx.bezierCurveTo(154, 304, 212, 378, 314, 336);
  ctx.bezierCurveTo(372, 314, 412, 362, 460, 338);
  ctx.stroke();

  // 右上角纯几何罗盘星标（无字母/汉字）
  ctx.save();
  ctx.translate(428, 196);
  ctx.strokeStyle = '#163875';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, -6);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b48a3e';
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 加粗清晰北上双轨路线（外白光晕 + 粗深蓝实虚驿道）
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(86, 434);
  ctx.quadraticCurveTo(182, 388, 248, 332);
  ctx.quadraticCurveTo(318, 274, 412, 228);
  ctx.stroke();

  ctx.strokeStyle = '#1646a8';
  ctx.lineWidth = 5.5;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.moveTo(86, 434);
  ctx.quadraticCurveTo(182, 388, 248, 332);
  ctx.quadraticCurveTo(318, 274, 412, 228);
  ctx.stroke();
  ctx.setLineDash([]);

  const stops = [
    { x: 86,  y: 434, col: '#c2410c', dx: 12, dy: 24, seed: 301 },
    { x: 248, y: 332, col: '#047857', dx: 0,  dy: 26, seed: 302 },
    { x: 338, y: 270, col: '#1658eb', dx: 8,  dy: 24, seed: 303 },
    { x: 412, y: 228, col: '#0284c7', dx: -14, dy: -22, seed: 304 },
  ];
  stops.forEach((st) => {
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, st.x + st.dx, st.y + st.dy, 108, {
        size: 13,
        color: '#0f172a',
        accentColor: st.col,
        align: 'center',
        seed: st.seed,
        density: 0.78,
      });
    }
  });

  // 底部装饰分隔线 + 提瓦特/枫丹风花体路况手记块 + 红蜡封章印
  ctx.strokeStyle = '#1d4088';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(44, 484);
  ctx.lineTo(468, 484);
  ctx.stroke();

  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 48, 502, 416, 138, {
      size: 15,
      lineHeight: 26,
      lines: 4,
      color: '#1b2638',
      titleColor: '#0d224d',
      accentColor: '#c89e4b',
      seed: 4419,
      withHeader: false,
      withDivider: false,
      withInitialCrest: true,
      withWaxSeal: true,
      sealColor: '#991b1b',
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和分层火焰精灵贴图（收尖水滴火舌形态，金橙内芯+暖红边缘，绝无生硬圆斑或灰白剪纸感） */
function createSoftFlameTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 160);

  // 外层柔和橘红火舌轮廓
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(64, 144);
  ctx.bezierCurveTo(106, 138, 108, 86, 84, 52);
  ctx.bezierCurveTo(74, 38, 68, 22, 64, 10);
  ctx.bezierCurveTo(58, 24, 52, 40, 42, 54);
  ctx.bezierCurveTo(20, 88, 22, 138, 64, 144);
  ctx.closePath();
  const outerG = ctx.createRadialGradient(64, 104, 8, 64, 92, 62);
  outerG.addColorStop(0.0, 'rgba(255, 212, 118, 0.92)');
  outerG.addColorStop(0.42, 'rgba(255, 136, 46, 0.72)');
  outerG.addColorStop(0.76, 'rgba(218, 62, 20, 0.30)');
  outerG.addColorStop(1.0, 'rgba(160, 28, 10, 0.0)');
  ctx.fillStyle = outerG;
  ctx.fill();

  // 内层温润琥珀金焰芯
  ctx.beginPath();
  ctx.moveTo(64, 136);
  ctx.bezierCurveTo(86, 130, 86, 94, 72, 66);
  ctx.quadraticCurveTo(64, 48, 56, 66);
  ctx.bezierCurveTo(42, 94, 42, 130, 64, 136);
  ctx.closePath();
  const coreG = ctx.createRadialGradient(64, 110, 4, 64, 104, 34);
  coreG.addColorStop(0.0, 'rgba(255, 244, 204, 0.92)');
  coreG.addColorStop(0.55, 'rgba(255, 198, 98, 0.62)');
  coreG.addColorStop(1.0, 'rgba(255, 140, 44, 0.0)');
  ctx.fillStyle = coreG;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 轻盈半透明暖色炉口微烟精灵贴图 */
function createSoftSmokeWispTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    [64, 68, 46, 0.42],
    [52, 54, 34, 0.32],
    [76, 58, 32, 0.28],
    [62, 42, 28, 0.22],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br, ba] = blobs[i];
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, br);
    g.addColorStop(0.0, `rgba(244, 232, 218, ${ba})`);
    g.addColorStop(0.55, `rgba(218, 208, 198, ${(ba * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(200, 194, 188, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 篝火围石霜冷灰褐花岗岩粗糙纹理 */
function createFrostGraniteTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#6f737a';
  ctx.fillRect(0, 0, 256, 256);
  let s = 48271;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const px = rng() * 256;
    const py = rng() * 256;
    const pick = rng();
    if (pick < 0.35) ctx.fillStyle = 'rgba(72, 66, 62, 0.42)';
    else if (pick < 0.68) ctx.fillStyle = 'rgba(116, 122, 132, 0.40)';
    else if (pick < 0.88) ctx.fillStyle = 'rgba(148, 142, 134, 0.34)';
    else ctx.fillStyle = 'rgba(214, 228, 244, 0.42)';
    ctx.fillRect(px, py, 2 + rng() * 8, 2 + rng() * 7);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'road_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // PBR 共用精制材质（绝不将共享 worldTex 加入 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const woodRough = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const darkPlankMap = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 1.5, 1.5);
  const warmPlankMap = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 1.5, 1.5);

  const cedarDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3222,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughnessMap: woodRough,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const cedarWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7d5536,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.015,
    roughnessMap: woodRough,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa9bc,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughnessMap: ashlarRough,
    roughness: 0.80,
    metalness: 0.06,
  }));

  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262d38,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughness: 0.86,
    metalness: 0.10,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d232e,
    bumpMap: ironBump,
    bumpScale: 0.018,
    roughnessMap: ironRough,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fe,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const frostGraniteTex = createFrostGraniteTex(THREE, tracker);
  const frostPitStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...(frostGraniteTex ? { map: frostGraniteTex } : {}),
    bumpMap: ashlarBump,
    bumpScale: 0.042,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    roughness: 0.12,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.74,
  }));

  const glowDiscTex = worldTex?.glowDisc?.() || null;
  const softFlameTex = createSoftFlameTex(THREE, tracker);
  const softSmokeWispTex = createSoftSmokeWispTex(THREE, tracker);

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [cedarDarkMat, cedarWarmMat];
  const baseRoughness = [0.80, 0.76];

  /* ==========================================================================
   * 【1080p 审图纠偏】可逆替换 road.js 驿站炭炉内 3 枚硬圆锥火焰为层次感柔和余烬火舌
   * ========================================================================== */
  const maskedRoughProps = [];
  if (built && built.group) {
    built.group.traverse((obj) => {
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.material &&
        obj.material.blending === THREE.AdditiveBlending &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius <= 0.22 &&
        obj.geometry.parameters.height <= 0.50
      ) {
        maskedRoughProps.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  // P1-4 在凹嵌砖拱炭炉灶口前方（同步新茶棚 x=6.90, z=-4.90 -> 灶口 8.75, 0.79, -4.80）构建柔和半透明暖焰与轻盈微烟
  const hearthTongues = [];
  const hearthSmokeWisps = [];
  const hearthOriginX = 8.75;
  const hearthOriginY = 0.79;
  const hearthOriginZ = -4.80;
  const hearthSpecs = [
    { dx: -0.18, dy: -0.02, dz: 0.00, w: 0.34, h: 0.46, col: 0xea581c, op: 0.68, add: false },
    { dx: 0.00,  dy: 0.03,  dz: 0.02, w: 0.42, h: 0.54, col: 0xff8b2e, op: 0.76, add: false },
    { dx: 0.17,  dy: -0.02, dz: 0.01, w: 0.34, h: 0.44, col: 0xf46822, op: 0.66, add: false },
    { dx: -0.05, dy: -0.03, dz: 0.04, w: 0.28, h: 0.36, col: 0xffc862, op: 0.56, add: true },
    { dx: 0.06,  dy: -0.04, dz: 0.04, w: 0.24, h: 0.32, col: 0xffe49c, op: 0.48, add: true },
  ];
  for (let i = 0; i < hearthSpecs.length; i++) {
    const hs = hearthSpecs[i];
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: hs.col,
      transparent: true,
      opacity: hs.op,
      blending: hs.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(hearthOriginX + hs.dx, hearthOriginY + hs.dy, hearthOriginZ + hs.dz);
    sp.scale.set(hs.w, hs.h, 1);
    group.add(sp);
    hearthTongues.push({
      sp,
      mat: sm,
      baseX: sp.position.x,
      baseY: sp.position.y,
      baseZ: sp.position.z,
      baseW: hs.w,
      baseH: hs.h,
      baseOp: hs.op,
      phase: i * 1.45,
    });
  }
  // 炉口上缘 3 缕轻盈半透明暖色微烟
  for (let i = 0; i < 3; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: softSmokeWispTex || glowDiscTex,
      color: 0xece1d4,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(wm);
    sp.position.set(hearthOriginX + (i - 1) * 0.12, hearthOriginY + 0.26, hearthOriginZ + 0.04);
    sp.scale.set(0.32, 0.36, 1);
    group.add(sp);
    hearthSmokeWisps.push({
      sp,
      mat: wm,
      life: i / 3,
      seed: i * 2.3 + 0.7,
    });
  }

  /* ==========================================================================
   * 【R5 · 一】4 盏车床雕花防风锻铁驿灯柱（withLight: false，零新增 PointLight！）
   * 全部退守中央前景 x ∈ [-6, +7] 之外的左右外翼路肩，绝不切割路牌文字与茶棚入口
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -10.55, z: 3.22,  style: 'curved',   height: 2.85, ry: 0.24, tag: 'signpost' },
    { x: 10.65,  z: 3.22,  style: 'curved',   height: 2.85, ry: Math.PI - 0.24, tag: 'firepit' },
    { x: -19.60, z: 3.08,  style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 17.60,  z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc666,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false, // 严格遵守零新增 PointLight 预算！
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffca72,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.55, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5 · 二】驿站露天避风茶歇角（x: +1.75, z: -2.85，独立留白严避牌坊与茶棚台基）
   * 3A 精修：倒角拼接厚木板方桌 + 端头企口封边 + 方锥榫卯腿 + 双层横枨 + 2 张榫卯厚板矮凳
   * ========================================================================== */
  function createBeveledTimberGeo(w, h, d, bevel = 0.012) {
    const bv = Math.min(bevel, w * 0.16, h * 0.24, d * 0.24);
    const hw = Math.max(0.008, w * 0.5 - bv);
    const hh = Math.max(0.008, h * 0.5 - bv);
    const innerD = Math.max(0.008, d - bv * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: innerD,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.translate(0, 0, -innerD * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  const outdoorTeaGroup = new THREE.Group();
  outdoorTeaGroup.name = 'road_outdoor_tea_corner';
  outdoorTeaGroup.position.set(1.75, 0, -2.85);
  outdoorTeaGroup.rotation.y = -0.06;
  group.add(outdoorTeaGroup);

  // 1. 倒角拼接 4 块实木厚桌面 + 两端企口木封边（Breadboard Ends）+ 锻铁角包铁与圆头钉
  const tblPlankGeo = createBeveledTimberGeo(1.16, 0.072, 0.188, 0.012);
  for (let p = 0; p < 4; p++) {
    const plank = new THREE.Mesh(tblPlankGeo, p % 2 === 0 ? cedarWarmMat : cedarDarkMat);
    plank.position.set(0, 0.752, -0.296 + p * 0.197);
    plank.castShadow = true;
    plank.receiveShadow = true;
    outdoorTeaGroup.add(plank);
  }
  const endCleatGeo = createBeveledTimberGeo(0.078, 0.078, 0.80, 0.013);
  [-0.612, 0.612].forEach((ex) => {
    const cleat = new THREE.Mesh(endCleatGeo, cedarDarkMat);
    cleat.position.set(ex, 0.752, 0);
    cleat.castShadow = true;
    cleat.receiveShadow = true;
    outdoorTeaGroup.add(cleat);
    // 企口榫卯销钉
    [-0.28, 0, 0.28].forEach((pz) => {
      const peg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.084, 6)), forgedIronMat);
      peg.position.set(ex, 0.753, pz);
      outdoorTeaGroup.add(peg);
    });
  });

  // 内收倒角四面围牙裙板（Apron Rails）
  const apronLongGeo = createBeveledTimberGeo(1.06, 0.105, 0.048, 0.009);
  const apronShortGeo = createBeveledTimberGeo(0.048, 0.105, 0.56, 0.009);
  [-0.29, 0.29].forEach((az) => {
    const rail = new THREE.Mesh(apronLongGeo, cedarDarkMat);
    rail.position.set(0, 0.665, az);
    outdoorTeaGroup.add(rail);
  });
  [-0.52, 0.52].forEach((ax) => {
    const rail = new THREE.Mesh(apronShortGeo, cedarDarkMat);
    rail.position.set(ax, 0.665, 0);
    outdoorTeaGroup.add(rail);
  });

  // 2. 四根方锥榫卯实木桌腿 + 锻铁抱箍角码 + 腿底防潮铁靴 + 透榫端头
  const taperedTblLegGeo = tracker.geo(new THREE.CylinderGeometry(0.064, 0.044, 0.72, 4));
  taperedTblLegGeo.rotateY(Math.PI * 0.25);
  const tblLegFootGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.055, 4));
  tblLegFootGeo.rotateY(Math.PI * 0.25);
  const tblBracketGeo = createBeveledTimberGeo(0.106, 0.072, 0.106, 0.01);
  [[-0.52, -0.29], [0.52, -0.29], [-0.52, 0.29], [0.52, 0.29]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(taperedTblLegGeo, cedarDarkMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tblLegFootGeo, forgedIronMat);
    foot.position.set(lx, 0.028, lz);
    const bracket = new THREE.Mesh(tblBracketGeo, forgedIronMat);
    bracket.position.set(lx, 0.662, lz);
    outdoorTeaGroup.add(leg, foot, bracket);
  });

  // 3. 双层榫卯横枨（下层稳固 H 型踩脚横枨 + 上层加固纵横拉档 + 外露楔榫头）
  const lowerCenterStretcher = new THREE.Mesh(createBeveledTimberGeo(1.12, 0.058, 0.068, 0.009), cedarDarkMat);
  lowerCenterStretcher.position.set(0, 0.18, 0);
  const upperCenterStretcher = new THREE.Mesh(createBeveledTimberGeo(1.06, 0.046, 0.054, 0.008), cedarWarmMat);
  upperCenterStretcher.position.set(0, 0.40, 0);
  const lowerEndStretcherGeo = createBeveledTimberGeo(0.058, 0.056, 0.62, 0.009);
  const upperEndStretcherGeo = createBeveledTimberGeo(0.048, 0.046, 0.58, 0.008);
  [-0.52, 0.52].forEach((sx) => {
    const lowEnd = new THREE.Mesh(lowerEndStretcherGeo, cedarDarkMat);
    lowEnd.position.set(sx, 0.18, 0);
    const upEnd = new THREE.Mesh(upperEndStretcherGeo, cedarWarmMat);
    upEnd.position.set(sx, 0.40, 0);
    // 透出腿侧的榫头与木楔
    const tenonTip = new THREE.Mesh(createBeveledTimberGeo(0.045, 0.036, 0.046, 0.006), cedarWarmMat);
    tenonTip.position.set(sx + Math.sign(sx) * 0.048, 0.18, 0);
    outdoorTeaGroup.add(lowEnd, upEnd, tenonTip);
  });
  outdoorTeaGroup.add(
    lowerCenterStretcher,
    upperCenterStretcher,
    H.createContactShadowDecal(tracker, { w: 1.66, d: 1.18, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 热红茶暖壶与雪瓷杯（H.createTeaServiceSet，自带袅袅白气；与左侧书堆拉开净距零穿模）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.84,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xdcb45c,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(0.34, 0.79, 0.03);
  teaService.rotation.y = 0.22;
  outdoorTeaGroup.add(teaService);

  // 北境驿站路引手札、车马登记簿与折角地图（H.createDetailedBookstack）
  const ledgerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 88,
    withShadow: true,
  });
  ledgerBookstack.position.set(-0.43, 0.79, -0.02);
  ledgerBookstack.rotation.y = 0.16;
  outdoorTeaGroup.add(ledgerBookstack);

  // 桌旁两只 3A 榫卯拼接粗木旅人矮凳（倒角双板凳面 + 微外八方锥榫卯腿 + 双层四面横枨）
  const stoolPlankGeo = createBeveledTimberGeo(0.47, 0.052, 0.172, 0.011);
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.025, 0.43, 4));
  stoolLegGeo.rotateY(Math.PI * 0.25);
  const stoolRailXGeo = createBeveledTimberGeo(0.32, 0.038, 0.034, 0.006);
  const stoolRailZGeo = createBeveledTimberGeo(0.034, 0.038, 0.22, 0.006);
  function buildTimberStool(sx, sz, ry) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = ry;
    // 双块倒角厚木板拼接凳面
    [-0.09, 0.09].forEach((pz, pi) => {
      const plank = new THREE.Mesh(stoolPlankGeo, pi === 0 ? cedarWarmMat : cedarDarkMat);
      plank.position.set(0, 0.435, pz);
      plank.castShadow = true;
      plank.receiveShadow = true;
      sg.add(plank);
    });
    // 凳面下方穿带木托
    [-0.14, 0.14].forEach((bx) => {
      const batten = new THREE.Mesh(createBeveledTimberGeo(0.048, 0.036, 0.31, 0.006), cedarDarkMat);
      batten.position.set(bx, 0.395, 0);
      sg.add(batten);
    });
    // 4 根略外八的方锥榫卯木腿 + 顶面穿透榫楔
    [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(stoolLegGeo, cedarDarkMat);
      l.position.set(lx, 0.21, lz);
      l.rotation.z = -Math.sign(lx) * 0.065;
      l.rotation.x = Math.sign(lz) * 0.065;
      l.castShadow = true;
      const wedge = new THREE.Mesh(createBeveledTimberGeo(0.028, 0.012, 0.028, 0.003), cedarDarkMat);
      wedge.position.set(lx * 0.92, 0.462, lz * 0.92);
      sg.add(l, wedge);
    });
    // 双层四面横枨（上层紧靠凳肚 + 下层脚踏横枨）
    [0.14, 0.32].forEach((ryH) => {
      [-0.11, 0.11].forEach((rz) => {
        const rx = new THREE.Mesh(stoolRailXGeo, cedarDarkMat);
        rx.position.set(0, ryH, rz);
        sg.add(rx);
      });
      [-0.16, 0.16].forEach((rx) => {
        const rz = new THREE.Mesh(stoolRailZGeo, cedarWarmMat);
        rz.position.set(rx, ryH, 0);
        sg.add(rz);
      });
    });
    sg.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.58, opacity: 0.36, y: 0.012, shape: 'rect' }));
    return sg;
  }
  outdoorTeaGroup.add(buildTimberStool(-0.82, 0.08, 0.22));
  outdoorTeaGroup.add(buildTimberStool(0.32, 0.62, -0.18));

  /* ==========================================================================
   * 【R5 · 三】定制场景招牌物①：全场景唯一北上分岔木石路牌组（P0-3 右移前移至 x: -4.92, z: -2.72）
   * 利落深青石八角阶梯基座 + 覆雪檐帽 + 3 块清晰指向木牌，确保左尖端与里程碑亭立柱留出 >= 0.75m 清晰空隙！
   * ========================================================================== */
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'road_bifurcation_signpost';
  signpostGroup.position.set(-4.92, 0, -2.72);
  signpostGroup.rotation.y = -0.04;
  group.add(signpostGroup);

  // 利落深青灰石（0x5e6e82）八角阶梯石座 + 暗色灰浆缝线 + 锻铁柱脚箍
  const slatePlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5e6e82,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.76,
    metalness: 0.08,
    flatShading: true,
  }));
  const slateMortarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3444,
    roughness: 0.90,
    metalness: 0.05,
  }));

  const spBaseStone = new THREE.Group();
  const spTierSpecs = [
    { rt: 0.41, rb: 0.44, h: 0.15, y: 0.075, mat: slatePlinthMat },
    { rt: 0.365, rb: 0.365, h: 0.024, y: 0.162, mat: slateMortarMat },
    { rt: 0.33, rb: 0.36, h: 0.22, y: 0.284, mat: slatePlinthMat },
    { rt: 0.29, rb: 0.29, h: 0.022, y: 0.405, mat: slateMortarMat },
    { rt: 0.27, rb: 0.31, h: 0.13, y: 0.48, mat: slatePlinthMat },
    { rt: 0.19, rb: 0.25, h: 0.10, y: 0.595, mat: slatePlinthMat },
  ];
  spTierSpecs.forEach((ts) => {
    const tier = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ts.rt, ts.rb, ts.h, 8)), ts.mat);
    tier.rotation.y = Math.PI / 8;
    tier.position.y = ts.y;
    tier.castShadow = true;
    tier.receiveShadow = true;
    spBaseStone.add(tier);
  });
  // 锻铁八角柱脚包箍与四颗角螺栓
  const spIronCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.17, 0.16, 8)), forgedIronMat);
  spIronCollar.rotation.y = Math.PI / 8;
  spIronCollar.position.y = 0.72;
  spBaseStone.add(spIronCollar);

  // 铁箍加固厚实雪松主柱
  const spPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.132, 2.74, 10)), cedarDarkMat);
  spPost.position.y = 2.04;
  spPost.castShadow = true;
  [0.86, 1.48, 2.95].forEach((ry) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.018, 6, 16)), forgedIronMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    signpostGroup.add(band);
  });

  // 顶部双坡避雪檐帽 + 厚雪顶 + 挂冰棱（收束檐宽确保与左侧里程碑亭立柱零贴死）
  const spEaveL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.08, 0.58)), cedarDarkMat);
  spEaveL.position.set(-0.38, 3.38, 0);
  spEaveL.rotation.z = 0.38;
  const spEaveR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.08, 0.58)), cedarDarkMat);
  spEaveR.position.set(0.38, 3.38, 0);
  spEaveR.rotation.z = -0.38;
  const spSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.56)), snowCapMat);
  spSnowL.position.set(-0.38, 3.46, 0);
  spSnowL.rotation.z = 0.38;
  const spSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.56)), snowCapMat);
  spSnowR.position.set(0.38, 3.46, 0);
  spSnowR.rotation.z = -0.38;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), brassMat);
  spFinial.position.set(0, 3.72, 0);
  signpostGroup.add(spBaseStone, spPost, spEaveL, spEaveR, spSnowL, spSnowR, spFinial);

  // 檐下 6 枚晶莹冰棱（按双坡人字檐板倾角 0.38rad 精确推算每根冰凌处的檐底高程，令根部紧贴嵌入檐底 1.2cm 彻底零浮空！）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.026, 0.26, 5));
  const spEaveSlope = Math.tan(0.38);
  const spEaveHalfThickProj = 0.04 / Math.cos(0.38);
  for (let i = 0; i < 6; i++) {
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.66 + (i / 5) * 1.32;
    const sc = 0.82 + (i % 3) * 0.22;
    const eaveUnderY = 3.38 + (0.38 - Math.abs(ix)) * spEaveSlope - spEaveHalfThickProj;
    ic.position.set(ix, eaveUnderY + 0.012 - 0.13 * sc, 0.25);
    ic.rotation.x = Math.PI;
    ic.scale.setScalar(sc);
    signpostGroup.add(ic);
  }

  // 全域零文字木牌：移除三块指路文字木牌，保留屋檐石基引路立柱并挂载锻铁雪原提灯与三色皇家蓝/翠青/霜白风向布带
  const signpostGlowMats = [];
  const lanternArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.045)), forgedIronMat);
  lanternArm.position.set(0.24, 2.72, 0.04);
  const lanternBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.032)), forgedIronMat);
  lanternBrace.position.set(0.18, 2.56, 0.04);
  lanternBrace.rotation.z = 0.72;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), forgedIronMat);
  lanternCap.position.set(0.42, 2.60, 0.04);
  const lanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffbe66),
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.05,
  }));
  signpostGlowMats.push(lanternGlassMat);
  const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.22, 6)), lanternGlassMat);
  lanternCore.position.set(0.42, 2.43, 0.04);
  const lanternFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.06, 0.06, 6)), forgedIronMat);
  lanternFoot.position.set(0.42, 2.30, 0.04);
  signpostGroup.add(lanternArm, lanternBrace, lanternCap, lanternCore, lanternFoot);
  if (glowDiscTex) {
    const spHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const spHalo = new THREE.Sprite(spHaloMat);
    spHalo.position.set(0.42, 2.43, 0.04);
    spHalo.scale.set(1.08, 1.08, 1);
    const spPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffca72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const spPool = new THREE.Mesh(poolGeo, spPoolMat);
    spPool.position.set(0.42, 0.016, 0.04);
    spPool.scale.setScalar(0.86);
    spPool.renderOrder = 2;
    signpostGroup.add(spHalo, spPool);
  }

  // 三条系于立柱铁环的彩布风向飘带（非文字牌，象征南/中/北三路旅途风向）
  [
    { y: 2.34, color: 0x2b5096, angle: -0.26, len: 0.44 },
    { y: 2.14, color: 0x2f7d6e, angle: 0.18, len: 0.40 },
    { y: 1.94, color: 0x89c4eb, angle: 0.42, len: 0.46 },
  ].forEach((rb) => {
    const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: rb.color,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(rb.len, 0.085)), ribbonMat);
    ribbon.position.set(-rb.len * 0.48, rb.y, 0.06);
    ribbon.rotation.set(0.08, rb.angle, -0.18);
    signpostGroup.add(ribbon);
  });

  signpostGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.48, opacity: 0.46, y: 0.013, shape: 'oval' })
  );

  /* ==========================================================================
   * 【R5 · 四】定制场景招牌物②：驿站余烬棱角霜石篝火坑与精确落脚三脚吊锅架（x: +3.65, z: +3.85）
   * P0-4 彻底告别光滑黑气球围石！采用 3 套不规则多面棱角置换霜冷灰褐岩石（roughness=0.92）自然围圈 +
   * 三脚架铁腿严格落脚于围石外侧雪地（r=1.08m，零穿石零穿木柴）+ 交错叠放木柴 + 分层火苗（零 PointLight！）
   * ========================================================================== */
  const firepitGroup = new THREE.Group();
  firepitGroup.name = 'road_ember_cauldron_pit';
  firepitGroup.position.set(3.65, 0, 3.95);
  group.add(firepitGroup);

  firepitGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.48, d: 2.34, opacity: 0.48, y: 0.012, shape: 'oval' })
  );

  // 3 套多面棱角风化置换岩石几何（底面压平稳坐雪地，顶棱带轻霜冷灰褐顶点色，绝非光滑黑球！）
  function buildAngularFrostRockGeo(rad, seed) {
    const raw = new THREE.DodecahedronGeometry(rad, 0);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    tracker.geo(geo);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cSide = new THREE.Color(0x5d5b5a);
    const cGrey = new THREE.Color(0x7c8490);
    const cFrost = new THREE.Color(0xcbd8e8);
    const cTmp = new THREE.Color();
    // 按空间坐标确定性哈希位移，保证相邻面共顶点无缝裂开同时保持锐利棱角
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const qx = Math.round(vx * 50) / 50;
      const qy = Math.round(vy * 50) / 50;
      const qz = Math.round(vz * 50) / 50;
      const h1 = Math.sin(qx * 19.7 + qy * 23.1 + qz * 17.3 + seed * 3.1);
      const h2 = Math.cos(qx * 13.3 - qz * 21.7 + seed * 5.7);
      const disp = 1.0 + h1 * 0.18 + h2 * 0.12;
      const ny = vy < -rad * 0.25 ? -rad * 0.32 : vy * 0.72 * disp;
      pos.setXYZ(i, vx * 1.08 * disp, ny, vz * 0.90 * disp);
    }
    geo.computeVertexNormals();
    const norm = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const ny = Math.max(0, Math.min(1, norm.getY(i)));
      const warmMix = 0.5 + 0.5 * Math.sin(pos.getX(i) * 9.0 + seed);
      cTmp.copy(cSide).lerp(cGrey, warmMix * 0.72);
      // 仅顶面迎霜棱角薄敷一层寒霜
      const frostAmt = Math.max(0, (ny - 0.62) / 0.38) * 0.52;
      cTmp.lerp(cFrost, frostAmt);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }

  const pitRockGeos = [
    buildAngularFrostRockGeo(0.138, 1.3),
    buildAngularFrostRockGeo(0.148, 2.9),
    buildAngularFrostRockGeo(0.132, 4.7),
  ];
  const pitRingCount = 12;
  for (let i = 0; i < pitRingCount; i++) {
    const a = (i / pitRingCount) * Math.PI * 2 + (i % 2) * 0.04;
    const r = 0.58 + (i % 3) * 0.022; // 围石外缘严格 <= 0.85m，与三脚架铁腿落脚 r=1.12m 留出 >= 0.26m 清晰雪地净距
    const st = new THREE.Mesh(pitRockGeos[i % pitRockGeos.length], frostPitStoneMat);
    st.name = `firepit_frost_rock_${i}`;
    st.position.set(Math.cos(a) * r, 0.075 + (i % 2) * 0.018, Math.sin(a) * r);
    st.rotation.set((i % 3 - 1) * 0.14, a + (i % 2) * 0.6, ((i + 1) % 3 - 1) * 0.12);
    st.scale.set(1.02 + (i % 2) * 0.12, 0.82 + (i % 3) * 0.14, 0.92 + (i % 2) * 0.08);
    st.castShadow = true;
    st.receiveShadow = true;
    firepitGroup.add(st);
  }

  // 炽红余烬炭床 + 6 根交错星形叠放带炭火端头的劈柴木（绝不穿石、绝不穿铁腿）
  const pitEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff521b),
    emissiveIntensity: 1.08,
    roughness: 0.78,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.54, 0.09, 14)), pitEmberMat);
  emberBed.position.y = 0.05;
  firepitGroup.add(emberBed);

  const firewoodBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3324,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.022,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const charTipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a140c,
    emissive: new THREE.Color(0xff4c18),
    emissiveIntensity: 0.85,
    roughness: 0.82,
  }));
  const firewoodGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.56, 7));
  const charTipGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.16, 7));
  const upVec = new THREE.Vector3(0, 1, 0);
  const logStart = new THREE.Vector3();
  const logEnd = new THREE.Vector3();
  const logDir = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.22;
    const outerR = 0.42 - (i % 2) * 0.04;
    const innerR = 0.06;
    const topY = 0.24 + (i % 3) * 0.045;
    logStart.set(Math.cos(a) * outerR, 0.07, Math.sin(a) * outerR);
    logEnd.set(-Math.cos(a + 0.35) * innerR, topY, -Math.sin(a + 0.35) * innerR);
    logDir.subVectors(logEnd, logStart);
    const len = logDir.length();
    const lg = new THREE.Mesh(firewoodGeo, firewoodBarkMat);
    lg.position.copy(logStart).addScaledVector(logDir, 0.5);
    lg.quaternion.setFromUnitVectors(upVec, logDir.clone().normalize());
    lg.scale.set(1, len / 0.56, 1);
    lg.castShadow = true;
    // 内端炽炭焦红木心
    const tip = new THREE.Mesh(charTipGeo, charTipMat);
    tip.position.copy(logStart).addScaledVector(logDir, 0.84);
    tip.quaternion.copy(lg.quaternion);
    firepitGroup.add(lg, tip);
  }

  // 分层灵动篝火火苗（3 层水滴火舌精灵：橘红底座 + 亮橙主焰 + 金黄焰芯，零过曝烧白）
  const pitFlameSpecs = [
    { x: -0.08, y: 0.34, z: 0.03, w: 0.44, h: 0.58, col: 0xea4c14, op: 0.78, add: false },
    { x: 0.06,  y: 0.38, z: -0.02, w: 0.46, h: 0.64, col: 0xff8c28, op: 0.80, add: false },
    { x: 0.00,  y: 0.33, z: 0.05, w: 0.34, h: 0.46, col: 0xffd268, op: 0.70, add: true },
  ];
  const pitFlameTongues = [];
  for (let i = 0; i < pitFlameSpecs.length; i++) {
    const fs = pitFlameSpecs[i];
    const fm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: fs.col,
      transparent: true,
      opacity: fs.op,
      blending: fs.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fm);
    sp.position.set(fs.x, fs.y, fs.z);
    sp.scale.set(fs.w, fs.h, 1);
    firepitGroup.add(sp);
    pitFlameTongues.push({ sp, mat: fm, baseX: fs.x, baseY: fs.y, baseW: fs.w, baseH: fs.h, baseOp: fs.op, phase: i * 2.1 });
  }
  const pitGlowMat = pitFlameTongues[1].mat;
  const pitGlowSprite = pitFlameTongues[1].sp;

  const pitFloorWashMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff8228,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitFloorWash = new THREE.Mesh(poolGeo, pitFloorWashMat);
  pitFloorWash.scale.setScalar(1.22);
  pitFloorWash.position.y = 0.015;
  firepitGroup.add(pitFloorWash);

  // 锻铁三脚吊锅架（精确 Vector3 向量校准：3 根铁腿严格落脚于围石外侧雪地 r=1.12m，顶部精准交汇于 y=1.72m 铁环，零穿石零穿木柴！）
  const apexPos = new THREE.Vector3(0, 1.72, 0);
  const footPos = new THREE.Vector3();
  const legVec = new THREE.Vector3();
  const tripodLegUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.0, 8));
  const tripodShoeGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.056, 0.05, 8));
  const tripodAngles = [0.28, 0.28 + (Math.PI * 2) / 3, 0.28 + (Math.PI * 4) / 3];
  for (let i = 0; i < 3; i++) {
    const a = tripodAngles[i];
    const rFoot = 1.12;
    footPos.set(Math.cos(a) * rFoot, 0.02, Math.sin(a) * rFoot);
    legVec.subVectors(apexPos, footPos);
    const fullLen = legVec.length();
    const pole = new THREE.Mesh(tripodLegUnitGeo, forgedIronMat);
    pole.name = `firepit_tripod_leg_${i}`;
    pole.position.copy(footPos).addScaledVector(legVec, 0.5);
    pole.quaternion.setFromUnitVectors(upVec, legVec.clone().normalize());
    pole.scale.set(1, fullLen, 1);
    pole.castShadow = true;
    const shoe = new THREE.Mesh(tripodShoeGeo, forgedIronMat);
    shoe.position.set(footPos.x, 0.025, footPos.z);
    firepitGroup.add(pole, shoe);
  }
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.02, 8, 16)), forgedIronMat);
  apexRing.position.set(0, 1.71, 0);
  apexRing.rotation.x = Math.PI * 0.5;
  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 6)), forgedIronMat);
  chainRod.position.set(0, 1.38, 0);
  firepitGroup.add(apexRing, chainRod);

  // 车床旋削铸铁炖汤大吊锅（LatheGeometry 锅腹 + 弧形铁提梁 + 浓汤液面 + 木柄汤勺）
  const cauldronPivot = new THREE.Group();
  cauldronPivot.position.set(0, 1.06, 0);
  const cauldronProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.18, -0.43),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.36, -0.20),
    new THREE.Vector2(0.30, -0.06),
    new THREE.Vector2(0.34, -0.01),
    new THREE.Vector2(0.28, -0.01),
    new THREE.Vector2(0.26, -0.08),
  ];
  const cauldronBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronProfile, 18)), forgedIronMat);
  cauldronBody.castShadow = true;
  const bailArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.016, 6, 18, Math.PI)), forgedIronMat);
  bailArc.position.y = -0.02;
  const stewSurface = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.275, 16)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb96a2a,
      emissive: new THREE.Color(0x522108),
      emissiveIntensity: 0.35,
      roughness: 0.16,
      clearcoat: 0.85,
    }))
  );
  stewSurface.rotation.x = -Math.PI * 0.5;
  stewSurface.position.y = -0.05;
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.48, 6)), cedarWarmMat);
  ladleHandle.position.set(0.18, 0.08, 0.06);
  ladleHandle.rotation.z = -0.52;
  cauldronPivot.add(cauldronBody, bailArc, stewSurface, ladleHandle);
  firepitGroup.add(cauldronPivot);

  // 篝火旁 3A 凹凸树皮置换原木坐墩 + 双端年轮断面 + 两块风化稳固垫石 + 顶缘薄雪脊（彻底告别光滑10棱圆柱！）
  const seatLogGroup = new THREE.Group();
  seatLogGroup.position.set(-1.52, 0, 0.16);
  seatLogGroup.rotation.y = 0.28;

  // 手绘雪松年轮断面纹理（同心木轮 + 放射干裂 + 深色粗树皮环）
  const seatRingTex = (() => {
    const c = makeSafeCanvas(192, 192);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const cx = 96, cy = 96;
    const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 92);
    bg.addColorStop(0.0, '#7c583a');
    bg.addColorStop(0.55, '#a47d56');
    bg.addColorStop(0.84, '#c49d72');
    bg.addColorStop(0.90, '#442c1d');
    bg.addColorStop(1.0, '#2a1b12');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.fill();
    for (let r = 8; r < 80; r += 5.5) {
      ctx.strokeStyle = r % 11 < 5.5 ? 'rgba(54,32,18,0.52)' : 'rgba(86,56,34,0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let a = 0; a <= 36; a++) {
        const ang = (a / 36) * Math.PI * 2;
        const wob = Math.sin(ang * 3 + r * 0.22) * 2.0 + Math.cos(ang * 5) * 1.1;
        const px = cx + Math.cos(ang) * (r + wob);
        const py = cy + Math.sin(ang) * (r + wob);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(26,16,10,0.68)';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 5; k++) {
      const ang = k * 1.24 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6);
      ctx.lineTo(cx + Math.cos(ang) * (62 + (k % 3) * 8), cy + Math.sin(ang) * (62 + (k % 3) * 8));
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const seatRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(seatRingTex ? { map: seatRingTex } : { color: 0xa68058 }),
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughness: 0.84,
    metalness: 0.02,
  }));

  // 凹凸纵沟树皮置换空口原木柱身（带自然微弯与结疤起伏）
  const seatLen = 1.16;
  const seatLogGeo = tracker.geo(new THREE.CylinderGeometry(0.188, 0.214, seatLen, 20, 14, true));
  seatLogGeo.rotateZ(Math.PI * 0.5);
  const slPos = seatLogGeo.attributes.position;
  const slCols = new Float32Array(slPos.count * 3);
  const cBarkLo = new THREE.Color(0x523927);
  const cBarkHi = new THREE.Color(0x886446);
  const cMossHint = new THREE.Color(0x4c6852);
  const cBarkTmp = new THREE.Color();
  for (let i = 0; i < slPos.count; i++) {
    const vx = slPos.getX(i);
    const vy = slPos.getY(i);
    const vz = slPos.getZ(i);
    const ang = Math.atan2(vz, vy);
    const u = vx / (seatLen * 0.5);
    const ridge = Math.sin(ang * 9.0 + vx * 3.4) * 0.013 + Math.cos(ang * 15.0 - vx * 5.1) * 0.007;
    const knot = Math.exp(-Math.pow((vx - 0.18) / 0.14, 2) - Math.pow(ang - 0.6, 2) * 3.0) * 0.024;
    const bowY = Math.cos(u * Math.PI * 0.5) * 0.022;
    const scaleR = 1.0 + (ridge + knot) / 0.19;
    // 上坐面略微削平（斧劈平滑坐感）
    let ny = vy * scaleR + bowY;
    if (ny > 0.155) ny = 0.155 + (ny - 0.155) * 0.35;
    slPos.setXYZ(i, vx, ny, vz * scaleR);
    const rMix = Math.max(0, Math.min(1, 0.5 + ridge * 32));
    cBarkTmp.copy(cBarkLo).lerp(cBarkHi, rMix);
    if (vz < -0.06 && vy < 0.05) cBarkTmp.lerp(cMossHint, 0.28);
    slCols[i * 3] = cBarkTmp.r;
    slCols[i * 3 + 1] = cBarkTmp.g;
    slCols[i * 3 + 2] = cBarkTmp.b;
  }
  seatLogGeo.setAttribute('color', new THREE.BufferAttribute(slCols, 3));
  seatLogGeo.computeVertexNormals();
  const seatBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.032,
    roughnessMap: woodRough,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const seatLog = new THREE.Mesh(seatLogGeo, seatBarkMat);
  seatLog.position.set(0, 0.23, 0);
  seatLog.castShadow = true;
  seatLog.receiveShadow = true;
  seatLogGroup.add(seatLog);

  // 左右双端年轮截面盖
  const endCapL = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.208, 18)), seatRingMat);
  endCapL.rotation.y = -Math.PI * 0.5;
  endCapL.position.set(-seatLen * 0.5, 0.23, 0);
  const endCapR = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.188, 18)), seatRingMat);
  endCapR.rotation.y = Math.PI * 0.5;
  endCapR.position.set(seatLen * 0.5, 0.23, 0);
  seatLogGroup.add(endCapL, endCapR);

  // 两块压实风化棱角垫石稳固楔住坐木底腹（零悬空、零滚动感）
  [-0.36, 0.34].forEach((cx, ci) => {
    const chock = new THREE.Mesh(pitRockGeos[ci % pitRockGeos.length], frostPitStoneMat);
    chock.scale.set(1.18, 0.72, 1.55);
    chock.position.set(cx, 0.068, ci === 0 ? 0.02 : -0.02);
    chock.rotation.y = ci * 1.1 + 0.2;
    chock.castShadow = true;
    chock.receiveShadow = true;
    seatLogGroup.add(chock);
  });

  // 坐木背火一侧端头的柔化薄雪脊
  const logSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.16, 2));
  const lsp = logSnowGeo.attributes.position;
  for (let i = 0; i < lsp.count; i++) {
    const vx = lsp.getX(i), vy = lsp.getY(i), vz = lsp.getZ(i);
    lsp.setXYZ(i, vx * 1.85, vy < 0 ? vy * 0.14 : vy * 0.28 + Math.sin(vx * 9) * 0.012, vz * 0.85);
  }
  logSnowGeo.computeVertexNormals();
  const logSnowPatch = new THREE.Mesh(logSnowGeo, snowCapMat);
  logSnowPatch.position.set(-0.24, 0.39, -0.07);
  logSnowPatch.rotation.z = 0.04;
  seatLogGroup.add(logSnowPatch);

  const seatShadow = H.createContactShadowDecal(tracker, { w: 1.40, d: 0.72, opacity: 0.40, y: 0.012, shape: 'rect' });
  seatShadow.position.set(0, 0.012, 0);
  seatLogGroup.add(seatShadow);
  firepitGroup.add(seatLogGroup);

  // 篝火坑持续飘升余烬火星粒子 + 铁锅氤氲炖汤白气（对象池，零每帧 GC）
  const pitSparks = [];
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
  for (let i = 0; i < 18; i++) {
    const sm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xffe494 : 0xff7e26,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(sparkGeo, sm);
    firepitGroup.add(mesh);
    pitSparks.push({
      mesh,
      mat: sm,
      life: i / 18,
      seed: i * 1.93,
      rad: 0.08 + (i % 5) * 0.075,
    });
  }

  const brothSteam = [];
  for (let i = 0; i < 6; i++) {
    const bm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xfff5e4,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(bm);
    firepitGroup.add(sp);
    brothSteam.push({ sp, mat: bm, life: i / 6, seed: i * 2.15 });
  }

  /* ==========================================================================
   * 【R5 · 五】定制场景招牌物③：驿站雪山路线油画与驿务木榜（西移至里程碑亭西侧 x: -12.05, z: -4.35）
   * 让澄岚谷道牌坊与双翠金垂旗彻底对称舒朗！H.createOrnateFramePainting 'alpine' seed: 1 真雪山油画
   * ========================================================================== */
  const boardGroup = new THREE.Group();
  boardGroup.name = 'road_alpine_route_board';
  boardGroup.position.set(-12.25, 0, -4.75);
  boardGroup.rotation.y = 0.22;
  group.add(boardGroup);

  boardGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.66, d: 1.18, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 左右石砌柱础 + 雪松木立柱 + 背板与覆雪小檐
  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.30)), frostStoneMat);
    plinth.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.28, 0.13)), cedarDarkMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    boardGroup.add(plinth, post);
  });
  const backing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 1.30, 0.08)), cedarDarkMat);
  backing.position.set(0, 1.44, 0);
  backing.castShadow = true;
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.07, 0.20)), cedarWarmMat);
  ledge.position.set(0, 0.76, 0.04);
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.08, 0.54)), cedarDarkMat);
  eaveF.position.set(0, 2.44, 0.18);
  eaveF.rotation.x = 0.44;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.08, 0.50)), cedarDarkMat);
  eaveB.position.set(0, 2.44, -0.16);
  eaveB.rotation.x = -0.44;
  const eaveSnowF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.60, 0.07, 0.50)), snowCapMat);
  eaveSnowF.position.set(0, 2.51, 0.18);
  eaveSnowF.rotation.x = 0.44;
  boardGroup.add(backing, ledge, eaveF, eaveB, eaveSnowF);

  // 左侧：H.createOrnateFramePainting 'alpine' seed: 1 -> painting_gallery_alpine 真雪山油画
  const alpinePainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.94,
    frameWidth: 0.085,
    subject: 'alpine',
    seed: 1,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false, // 严格零新增 PointLight
    scale: 1.0,
  });
  alpinePainting.position.set(-0.36, 1.44, 0.055);
  if (alpinePainting.lampMat) {
    alpinePainting.lampMat.emissiveIntensity = 1.05;
  }
  boardGroup.add(alpinePainting);

  // 右侧：北境冻土驿路简图手绘木榜
  const noticeTex = createNorthernRouteNoticeTex(THREE, tracker, H);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.96, 0.04)), brassMat);
  noticeFrame.position.set(0.62, 1.44, 0.06);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.68, 0.90)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.72 }))
  );
  noticePlane.position.set(0.62, 1.44, 0.084);
  boardGroup.add(noticeFrame, noticePlane);

  /* ==========================================================================
   * 【R6】次级微细节：木质枝干锚定雪松矮灌木（杜绝悬空漂浮绿叶簇！）+ 严避茶桌 >= 1.75m 净空圈 +
   * 官道贴地柔化雪垄与干燥散落物（彻底清除红枫落叶与光滑半球雪蛋！）
   * ========================================================================== */
  const shrubBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3e2a1e,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.90,
    metalness: 0.02,
  }));

  /** 构建带多叉落地木质主枝干骨架的紧致雪松灌木，使全部绿叶簇稳固锚定于枝干，彻底消除最右缘悬空漂浮绿叶 */
  function buildAnchoredSnowPineShrub(sh) {
    const sg = new THREE.Group();
    sg.position.set(sh.x, 0, sh.z);

    // 1. 落地木质根茎 + 5 根放射状深褐分叉枝干（覆盖叶冠外缘，为所有外侧针叶提供真实枝干锚点）
    const rootBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.088, 0.22, 7)), shrubBarkMat);
    rootBase.position.y = 0.11;
    sg.add(rootBase);

    const branchCount = 5;
    const branchSpanX = sh.w * 0.30;
    const branchSpanZ = sh.d * 0.28;
    const branchTopY = sh.h * 0.62;
    const bUp = new THREE.Vector3(0, 1, 0);
    const bStart = new THREE.Vector3();
    const bEnd = new THREE.Vector3();
    const bDir = new THREE.Vector3();
    const stemUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 1.0, 6));
    for (let k = 0; k < branchCount; k++) {
      const ang = (k / branchCount) * Math.PI * 2 + (sh.seed % 7) * 0.4;
      bStart.set(Math.cos(ang) * 0.03, 0.10, Math.sin(ang) * 0.03);
      bEnd.set(Math.cos(ang) * branchSpanX, branchTopY * (0.76 + (k % 2) * 0.22), Math.sin(ang) * branchSpanZ);
      bDir.subVectors(bEnd, bStart);
      const len = bDir.length();
      const limb = new THREE.Mesh(stemUnitGeo, shrubBarkMat);
      limb.position.copy(bStart).addScaledVector(bDir, 0.5);
      limb.quaternion.setFromUnitVectors(bUp, bDir.clone().normalize());
      limb.scale.set(1, len, 1);
      limb.castShadow = true;
      sg.add(limb);
    }

    // 2. 紧凑聚焦叶冠（收束宽度至枝干承载范围，杜绝外缘脱离枝干的游离悬浮碎叶）
    const compactCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: sh.style,
      width: sh.w * 0.74,
      height: sh.h * 0.80,
      depth: sh.d * 0.74,
      layers: 6,
      seed: sh.seed,
      swayAmp: 0.032,
      withShadow: true,
    });
    compactCluster.position.set(0, 0.05, 0);
    sg.add(compactCluster);
    group.add(sg);
    foliageItems.push(compactCluster);
  }

  const shrubSpecs = [
    // 茶桌右后方雪松灌木后移至 (2.18, -5.45)，与茶桌背缘净距 > 1.75m 且带木质枝干锚点零浮叶！
    { x: 2.18,  z: -5.45, variant: 'bush',      style: 'snowPine',   w: 0.94, h: 0.68, d: 0.78, seed: 851 },
    { x: 14.35, z: -5.85, variant: 'bush',      style: 'snowPine',   w: 0.94, h: 0.68, d: 0.80, seed: 852 },
    // 移至矮石墙与里程碑亭后方净空，彻底杜绝穿墙穿台基！
    { x: -5.95, z: -5.65, variant: 'flowerbed', style: 'frostBloom', w: 0.96, h: 0.48, d: 0.68, seed: 853 },
    { x: -11.45, z: -3.55, variant: 'bush',     style: 'snowPine',   w: 1.04, h: 0.68, d: 0.82, seed: 854 },
    { x: -3.88, z: -5.55, variant: 'flowerbed', style: 'frostBloom', w: 0.86, h: 0.44, d: 0.66, seed: 855 },
    // 原切入茶桌左后角的白色雪灌木远移至牌坊右柱后方 (0.62, -5.85)，与茶桌零穿模！
    { x: 0.62,  z: -5.85, variant: 'flowerbed', style: 'frostBloom', w: 0.78, h: 0.42, d: 0.62, seed: 856 },
    // 移至南缘拴马护栏外侧 (6.95, 4.42)，彻底杜绝穿木栏！
    { x: 6.95,  z: 4.42,  variant: 'bush',      style: 'snowPine',   w: 1.06, h: 0.58, d: 0.78, seed: 857 },
    // 移至北侧矮石墙后方 (18.45, -4.45)，彻底避开石灯与石墙端墩！
    { x: 18.45, z: -4.45, variant: 'bush',      style: 'snowPine',   w: 1.18, h: 0.78, d: 0.88, seed: 858 },
    // 南缘近景路肩低矮雪松灌丛（远离篝火坑 >= 2.0m 且严避中央视廊）
    { x: -4.95, z: 4.25,  variant: 'bush',      style: 'snowPine',   w: 1.12, h: 0.50, d: 0.74, seed: 859 },
    { x: 5.85,  z: 4.42,  variant: 'bush',      style: 'snowPine',   w: 1.08, h: 0.48, d: 0.72, seed: 860 },
  ];

  shrubSpecs.forEach((sh) => {
    if (sh.variant === 'bush') {
      buildAnchoredSnowPineShrub(sh);
    } else {
      const cluster = H.createLayeredFoliageCluster(tracker, {
        variant: sh.variant,
        style: sh.style,
        width: sh.w,
        height: sh.h,
        depth: sh.d,
        layers: 5,
        seed: sh.seed,
        swayAmp: 0.036,
        withShadow: true,
      });
      cluster.position.set(sh.x, 0, sh.z);
      group.add(cluster);
      foliageItems.push(cluster);
    }
  });

  // 贴地柔化路缘雪垄构造器（替代光滑纯白半球雪蛋，带雪面微起伏与冷蓝底影，与石柱/火坑/茶桌零穿模）
  const softDriftMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  }));
  function buildSoftSnowDriftPatch(cx, cz, count, spanX, spanZ, seedVal) {
    let s = (seedVal * 9301 + 49297) >>> 0;
    const rng = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const driftGeo = tracker.geo(new THREE.IcosahedronGeometry(0.45, 2));
    const p = driftGeo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cHi = new THREE.Color(0xf0f6fe);
    const cLo = new THREE.Color(0xbcd2ec);
    const cTmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const wave = Math.sin(vx * 5.8 + vz * 4.2 + seedVal) * 0.025;
      const ny = vy < 0 ? vy * 0.05 : Math.pow(Math.max(0, vy / 0.45), 1.45) * 0.14 + wave * Math.max(0, vy / 0.45);
      p.setXYZ(i, vx * 1.45, ny, vz * 0.98);
      const t = Math.max(0, Math.min(1, ny / 0.13));
      cTmp.copy(cLo).lerp(cHi, t);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    driftGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    driftGeo.computeVertexNormals();

    const pts = [];
    for (let i = 0; i < count; i++) {
      const lx = cx + (rng() - 0.5) * spanX;
      const lz = cz + (rng() - 0.5) * spanZ;
      const ry = (rng() - 0.5) * 0.6;
      const scx = 0.85 + rng() * 0.85;
      const scy = 0.65 + rng() * 0.45;
      const scz = 0.78 + rng() * 0.72;
      // 严避露天茶桌、篝火坑、三向路标、牌坊双柱与里程碑亭
      if (Math.hypot(lx - 1.75, lz + 2.85) < 2.2) continue;
      if (Math.hypot(lx - 3.65, lz - 3.85) < 2.5) continue;
      if (Math.hypot(lx + 4.92, lz + 2.72) < 2.0) continue;
      if (Math.hypot(lx + 3.35, lz + 4.8) < 1.8) continue;
      if (Math.hypot(lx - 0.35, lz + 4.8) < 1.8) continue;
      pts.push({ lx, lz, ry, scx, scy, scz });
    }
    if (!pts.length) return;
    const inst = new THREE.InstancedMesh(driftGeo, softDriftMat, pts.length);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < pts.length; i++) {
      const it = pts[i];
      dObj.position.set(it.lx, 0.004, it.lz);
      dObj.rotation.set(0, it.ry, 0);
      dObj.scale.set(it.scx, it.scy, it.scz);
      dObj.updateMatrix();
      inst.setMatrixAt(i, dObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }
  buildSoftSnowDriftPatch(-10.8, -2.92, 9, 4.2, 0.72, 901);
  buildSoftSnowDriftPatch(-3.2,  3.15,  9, 5.2, 0.65, 902);
  buildSoftSnowDriftPatch(8.2,   3.18,  9, 4.8, 0.65, 903);
  buildSoftSnowDriftPatch(15.8,  -2.96, 9, 4.6, 0.72, 904);

  // 官道边缘自然散落物（仅保留冻土碎石与旧驿报/马车票根，严禁红枫落叶飘入极寒厚雪冻土！）
  const scatterSpecs = [
    // 冻土碎石（沿马车辙边缘散落，严避茶桌与篝火坑）
    { x: -8.6,  z: -2.18, opts: { type: 'stones', count: 18, width: 6.2, depth: 0.62, scale: 0.72, color: 0x6f7c8e, seed: 911 } },
    { x: -1.4,  z: 2.52,  opts: { type: 'stones', count: 18, width: 6.4, depth: 0.56, scale: 0.70, color: 0x6b788a, seed: 912 } },
    { x: 11.4,  z: -2.18, opts: { type: 'stones', count: 18, width: 6.8, depth: 0.62, scale: 0.72, color: 0x707d90, seed: 913 } },
    // 被风卷落的旧驿报与马车票根（干爽石板干净接地，木榜与分岔路牌下方）
    { x: -11.65, z: -3.25, opts: { type: 'papers', count: 5, radius: 0.92, scale: 0.84, color: 0x1658eb, y: 0.018, seed: 931 } },
    { x: -4.55,  z: -2.12, opts: { type: 'papers', count: 4, radius: 0.82, scale: 0.80, color: 0x9b1c2c, y: 0.018, seed: 932 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著第三卷北上旅途气质 [E] 微交互（严避既有 6 出口 + 4 交互）
   *   1. road_fork_signpost          @ (-4.92, -1.65) r=1.75 (距里程碑 3.58m, 澄岚出口 3.45m)
   *   2. road_ember_cauldron_ledger  @ ( 3.65,  2.45) r=1.85 (距茶棚炭炉 5.12m, 澄岚出口 6.87m)
   * ========================================================================== */
  const fxState = {
    signTimer: 0,
    signTotal: 4.0,
    signDialogIdx: 0,

    pitTimer: 0,
    pitTotal: 4.4,
    pitDialogIdx: 0,
  };

  const signpostLines = [
    '木牌漆面被北风刮得发白，三行地名倒还清楚——「南往利维莫尔镇」「中入澄岚镇」「北抵北风堡与赫兰雪原」。……回头看一眼，利维莫尔的方向早就被白桦林挡严实了。',
    '最底下那块指往赫兰雪原的松木板挂着一排细冰棱，侧面还刻着半截驿夫留下的记号：「雪封山道前尚可通车」。算算时日，刚好够先去澄岚镇歇上几天。',
    '石座背阴面卡着半张被冻硬的旧马车票根，墨迹化开了一半，只能辨出「王都东门」几个字。大概是哪位赶路的商贩掏口袋时漏掉的吧。',
    '风穿过分岔口时总带着一股干冷的松脂味。往北走的路越往后越静，不过只要包里还有干粮和暖手用的魔导暖石，慢慢走倒也不算难熬。',
  ];

  const cauldronLedgerLines = [
    '霜石火坑里还压着一层暗红的松炭，铁吊锅里炖着洋葱根茎汤，锅盖边偶尔噗地冒出一缕白气。驿站老板倒是实诚，连路边这口添柴的余烬火都一直温着。',
    '翻了翻路边茶桌上的车马登记簿，最近几页尽是运送冬麦与皮毛的商队，墨水字迹冻得有些发涩。我在末行随便画了个小雪花印子，姑且算作来过一趟。',
    '折了角的北境驿路简图上，北风堡与赫兰之间用炭笔圈出几处避风石屋。真要一路走到极北，看来还是得先在澄岚把厚斗篷和靴底再检查一遍。',
    '摊开掌心在铁锅边烤了片刻，指尖总算回过点暖意。远处的雪松林安静得很，只有炭火偶尔噼啪轻响一声，倒让人有点舍不得立刻起身赶路。',
  ];

  // P0-2 默认完全隐藏地面交互发光圈（visible=false / uOpacity=0），100% 保留 [E] 交互触发
  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    m.group.userData.isFloorMarker = true;
    let ringMat = null;
    m.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (m.ring) m.ring.visible = false;
    if (m.gem) m.gem.visible = false;
    m.group.visible = false;
    group.add(m.group);
    interactMarkers.push({ mk: m, ringMat, x, z });
  }
  addPropMarker(-4.92, -1.65, 0x93c5fd);
  addPropMarker(3.65, 2.45, 0xfdba74);

  const interactables = [
    {
      id: 'road_fork_signpost',
      label: '查验北上分岔路牌与冻土里程刻痕',
      prompt: '按 [E] 查验北境分岔木石路牌与旧马车票根',
      x: -4.92,
      z: -1.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.signTimer = fxState.signTotal;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -4.92, y: 2.3, z: -2.72 });

        const msg = signpostLines[fxState.signDialogIdx % signpostLines.length];
        fxState.signDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'road_ember_cauldron_ledger',
      label: '靠近驿站余烬铁锅与旅人登记簿',
      prompt: '按 [E] 烤火靠近余烬铁锅 · 翻看旅人登记簿',
      x: 3.65,
      z: 2.45,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.pitTimer = fxState.pitTotal;
        playSfx('fire');
        scheduleEvent(0.26, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xffb05c, intensity: 3.2, x: 3.65, y: 1.35, z: 3.85 });

        const msg = cauldronLedgerLines[fxState.pitDialogIdx % cauldronLedgerLines.length];
        fxState.pitDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【R7】每帧动态呼吸更新 update(dt, elapsed, env)（零堆内存分配 / 零 GC）
   * ========================================================================== */
  const flutterEnvScratch = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.35;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 微交互脉冲衰减
    let signBoost = 0;
    if (fxState.signTimer > 0) {
      fxState.signTimer = Math.max(0, fxState.signTimer - safeDt);
      signBoost = Math.sin((1 - fxState.signTimer / fxState.signTotal) * Math.PI);
    }
    let pitBoost = 0;
    if (fxState.pitTimer > 0) {
      fxState.pitTimer = Math.max(0, fxState.pitTimer - safeDt);
      pitBoost = Math.sin((1 - fxState.pitTimer / fxState.pitTotal) * Math.PI);
    }

    // 3. 严寒雪地露天木面保持干爽哑光（roughness 严控 >= 0.72，严禁油腻湿反光）
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = Math.max(0.72, THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.92, rain));
    }

    // 4. 替换后的驿站炭炉柔和半透明暖焰 + 轻盈微烟动态呼吸
    for (let i = 0; i < hearthTongues.length; i++) {
      const ht = hearthTongues[i];
      const f = 0.88 + 0.16 * Math.sin(elapsed * 8.6 + ht.phase);
      const sway = Math.sin(elapsed * (5.4 + wind * 1.8) + ht.phase) * 0.025;
      ht.sp.position.set(ht.baseX + sway, ht.baseY + (f - 0.88) * 0.14, ht.baseZ);
      ht.sp.scale.set(ht.baseW * (0.94 + 0.09 * Math.cos(elapsed * 7.2 + ht.phase)), ht.baseH * f, 1);
      ht.mat.opacity = Math.min(0.84, ht.baseOp * (0.86 + dusk * 0.08 + night * 0.12) * f);
    }
    for (let i = 0; i < hearthSmokeWisps.length; i++) {
      const hw = hearthSmokeWisps[i];
      hw.life = (hw.life + safeDt * 0.34) % 1.0;
      const t = hw.life;
      hw.sp.position.set(
        hearthOriginX + Math.sin(elapsed * 1.9 + hw.seed) * (0.06 + t * 0.14) - wind * t * 0.12,
        hearthOriginY + 0.22 + t * 0.56,
        hearthOriginZ + 0.04 + Math.cos(elapsed * 1.6 + hw.seed) * 0.04
      );
      const sc = 0.24 + t * 0.34;
      hw.sp.scale.set(sc, sc * 1.15, 1);
      hw.mat.opacity = Math.sin(t * Math.PI) * 0.20;
    }

    // 5. 4 盏车床雕花防风锻铁驿灯呼吸闪烁 + 雪面暖金反光碟片
    const nightWarm = 0.34 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'signpost' ? signBoost : cl.tag === 'firepit' ? pitBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.9 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.60,
        (0.12 + nightWarm * 0.17 + rain * 0.10 + tagBoost * 0.22) * breath
      );
    }

    // 6. 分岔路牌细微霜光与风颤
    for (let i = 0; i < signpostGlowMats.length; i++) {
      signpostGlowMats[i].emissiveIntensity = Math.min(0.45, 0.05 + night * 0.10 + signBoost * 0.30);
    }

    // 7. 驿站余烬棱角霜石篝火坑：炭床发光（严控 <= 1.30）、分层灵动火苗、吊锅微晃、上升火星与炖汤白气
    const emberWave = 0.88 + 0.14 * Math.sin(elapsed * 6.4) + 0.08 * Math.sin(elapsed * 13.2);
    pitEmberMat.emissiveIntensity = Math.min(1.30, (0.85 + nightWarm * 0.16 + pitBoost * 0.28) * emberWave);
    for (let i = 0; i < pitFlameTongues.length; i++) {
      const pf = pitFlameTongues[i];
      const fl = 0.88 + 0.16 * Math.sin(elapsed * (8.2 + i * 1.3) + pf.phase);
      const sw = Math.sin(elapsed * (4.8 + wind * 2.0) + pf.phase) * 0.028;
      pf.sp.position.set(pf.baseX + sw, pf.baseY + (fl - 0.88) * 0.12 + pitBoost * 0.05, pf.sp.position.z);
      pf.sp.scale.set(
        pf.baseW * (0.94 + 0.08 * Math.cos(elapsed * 7.1 + pf.phase) + pitBoost * 0.18),
        pf.baseH * (fl + pitBoost * 0.28),
        1
      );
      pf.mat.opacity = Math.min(0.88, pf.baseOp * (0.86 + nightWarm * 0.12 + pitBoost * 0.18) * fl);
    }
    pitFloorWashMat.opacity = Math.min(0.48, (0.16 + nightWarm * 0.12 + pitBoost * 0.18) * emberWave);

    cauldronPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.015 + wind * 0.032 + pitBoost * 0.025);
    cauldronPivot.rotation.x = Math.cos(elapsed * 1.45) * (0.010 + wind * 0.018);

    const sparkRate = 0.32 + pitBoost * 0.46;
    for (let i = 0; i < pitSparks.length; i++) {
      const sp = pitSparks[i];
      sp.life = (sp.life + safeDt * sparkRate) % 1.0;
      const t = sp.life;
      const ang = sp.seed + elapsed * 1.4;
      const driftX = -wind * t * 0.55;
      sp.mesh.position.set(
        Math.cos(ang) * sp.rad * (1.0 + t * 0.8) + driftX,
        0.16 + t * (1.45 + pitBoost * 0.72),
        Math.sin(ang) * sp.rad * (1.0 + t * 0.8)
      );
      sp.mesh.rotation.y = elapsed * 4.5 + sp.seed;
      const s = (1.0 - t * 0.65) * (0.85 + pitBoost * 0.45);
      sp.mesh.scale.setScalar(s);
      sp.mat.opacity = Math.sin(t * Math.PI) * (0.68 + pitBoost * 0.30);
    }

    const steamRate = 0.36 + pitBoost * 0.34;
    for (let i = 0; i < brothSteam.length; i++) {
      const bs = brothSteam[i];
      bs.life = (bs.life + safeDt * steamRate) % 1.0;
      const t = bs.life;
      bs.sp.position.set(
        Math.sin(elapsed * 2.0 + bs.seed) * 0.09 - wind * t * 0.32,
        1.04 + t * (0.88 + pitBoost * 0.42),
        Math.cos(elapsed * 1.7 + bs.seed) * 0.08
      );
      const sc = 0.20 + t * (0.44 + pitBoost * 0.22);
      bs.sp.scale.set(sc, sc * 1.15, 1);
      bs.mat.opacity = Math.sin(t * Math.PI) * (0.20 + pitBoost * 0.18);
    }

    // 8. 露天茶歇热茶白气、登记簿书签微动、雪山路线油画顶灯条联动
    steamClock += safeDt * (1.0 + pitBoost * 0.85);
    teaService.update(steamClock);
    ledgerBookstack.update(elapsed);
    alpinePainting.update(elapsed, safeEnv);
    if (alpinePainting.lampMat) {
      const baseLamp = Math.min(1.08, alpinePainting.lampMat.emissiveIntensity * 0.55);
      alpinePainting.lampMat.emissiveIntensity = Math.min(
        1.30,
        baseLamp + (signBoost > 0.02 ? signBoost * 0.22 : 0)
      );
    }

    // 9. 次级灌木花簇与路面散落物风摆（零分配复用 scratch）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnvScratch.windStrength =
      (signBoost > 0.05 || pitBoost > 0.05) ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnvScratch);
    }

    // 10. 新增 2 处微交互地面法阵圈默认 100% 隐藏（仅极近 < 1.15m 靠近时柔和微现）
    const hasLivePlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = hasLivePlayer ? Math.hypot(safeEnv.playerX - entry.x, safeEnv.playerZ - entry.z) : 999;
      if (!hasLivePlayer || dist >= 1.15) {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.mk.gem && entry.mk.gem.visible) entry.mk.gem.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      } else {
        const prox = Math.max(0, Math.min(1, (1.15 - dist) / 0.75));
        const smooth = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(elapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = Math.min(0.18, smooth * 0.18);
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < maskedRoughProps.length; i++) {
      try {
        maskedRoughProps[i].obj.visible = maskedRoughProps[i].prevVisible;
      } catch (_) {}
    }
    maskedRoughProps.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    hearthTongues.length = 0;
    hearthSmokeWisps.length = 0;
    pitFlameTongues.length = 0;
    pitSparks.length = 0;
    brothSteam.length = 0;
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
