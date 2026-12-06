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

/** 绘制北上分岔木牌手绘文字贴图（覆霜木纹 + 锻铁角钉 + 清晰指向字样） */
function createDirectionalBoardTex(THREE, tracker, labelText, subText, accentHex = '#93c5fd', bgHex = '#3d281a') {
  const c = makeSafeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#26180f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // 水平木纹肌理
  for (let y = 6; y < 128; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(12,6,2,0.14)';
    ctx.fillRect(0, y, 512, 3);
  }

  // 外框线脚与四角铁铆钉
  ctx.strokeStyle = '#d4b178';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(224,242,254,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, 484, 100);
  [[22, 22], [490, 22], [22, 106], [490, 106]].forEach(([rx, ry]) => {
    ctx.fillStyle = '#c8a464';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 主方向汉字与小字里数注释
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf4e2';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText(labelText, 256, 52);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 19px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText(subText, 256, 94);

  // 牌檐顶部积雪霜线
  ctx.fillStyle = 'rgba(235,246,255,0.72)';
  ctx.fillRect(8, 0, 496, 9);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 绘制驿站北境驿路简图与雪情公告板 CanvasTexture（高反差羊皮纸+深皇家蓝+粗路线墨迹） */
function createNorthernRouteNoticeTex(THREE, tracker) {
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

  // 顶部北境驿路深皇家蓝纹章头
  const hdr = ctx.createLinearGradient(0, 18, 512, 162);
  hdr.addColorStop(0, '#0d224d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#0f2759');
  ctx.fillStyle = hdr;
  ctx.fillRect(18, 18, 476, 138);

  // 外层深蓝+内层鎏金双框
  ctx.strokeStyle = '#142d5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 644);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(26, 26, 460, 628);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9e6';
  ctx.font = 'bold 36px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('北境冻土驿路简图', 256, 70);
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText('雪松驿站 · 冬季车马雪情告示', 256, 122);

  // 地图区淡淡山脉轮廓线描 + 右上角简化罗盘星标
  ctx.strokeStyle = 'rgba(30, 58, 118, 0.24)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(46, 266);
  ctx.lineTo(96, 212);
  ctx.lineTo(138, 250);
  ctx.lineTo(192, 198);
  ctx.lineTo(240, 238);
  ctx.stroke();

  // 罗盘北向标
  ctx.save();
  ctx.translate(432, 212);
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
  ctx.fillStyle = '#0f2552';
  ctx.font = 'bold 14px serif';
  ctx.fillText('北', 0, -32);
  ctx.restore();

  // 加粗清晰北上双轨路线（外白光晕 + 粗深蓝实虚驿道）
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(86, 422);
  ctx.quadraticCurveTo(182, 382, 248, 330);
  ctx.quadraticCurveTo(318, 274, 412, 224);
  ctx.stroke();

  ctx.strokeStyle = '#1646a8';
  ctx.lineWidth = 5.5;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.moveTo(86, 422);
  ctx.quadraticCurveTo(182, 382, 248, 330);
  ctx.quadraticCurveTo(318, 274, 412, 224);
  ctx.stroke();
  ctx.setLineDash([]);

  const stops = [
    { x: 86,  y: 422, col: '#c2410c', label: '利维莫尔镇', dx: 18, dy: 28 },
    { x: 248, y: 330, col: '#047857', label: '澄岚镇（谷道）', dx: 0, dy: 30 },
    { x: 338, y: 266, col: '#1658eb', label: '北风堡', dx: 8, dy: 28 },
    { x: 412, y: 224, col: '#0284c7', label: '赫兰雪原', dx: -16, dy: -26 },
  ];
  stops.forEach((st) => {
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(st.label, st.x + st.dx, st.y + st.dy);
  });

  // 驿站高反差手写路况备注分隔线
  ctx.strokeStyle = '#1d4088';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(44, 478);
  ctx.lineTo(468, 478);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", serif';
  [
    '• 澄岚谷道晴好，青石小径无积冰',
    '• 往北风堡山道晨间薄霜，马车缓行',
    '• 驿站余烬炭锅全天温热，过客自取',
    '• 封雪前末班货车定于三日后启程',
  ].forEach((ln, idx) => {
    ctx.fillText(ln, 44, 514 + idx * 36);
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和分层火焰与汤雾粒子共享软圆精灵贴图 */
function createSoftFlameTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 72, 6, 64, 64, 58);
  g.addColorStop(0.0, 'rgba(255, 252, 232, 0.96)');
  g.addColorStop(0.28, 'rgba(255, 192, 92, 0.78)');
  g.addColorStop(0.62, 'rgba(255, 96, 32, 0.34)');
  g.addColorStop(1.0, 'rgba(180, 36, 12, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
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
  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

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

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f7ff,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.42,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  }));

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const softFlameTex = createSoftFlameTex(THREE, tracker);

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [cedarDarkMat, cedarWarmMat, basaltMat];
  const baseRoughness = [0.78, 0.74, 0.86];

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

  // 在凹嵌砖拱炭炉灶口前方（世界坐标 8.35, 0.85, -4.68，即 z_local ≈ +0.67）构建炽亮分层炉火舌
  const hearthTongues = [];
  const hearthOriginX = 8.35;
  const hearthOriginY = 0.85;
  const hearthOriginZ = -4.69;
  const hearthColors = [0xff4e14, 0xff8a24, 0xffcc52, 0xfff0b2, 0xff6e1e];
  for (let i = 0; i < 5; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: hearthColors[i],
      transparent: true,
      opacity: 0.90 - i * 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(hearthOriginX + (i - 2.0) * 0.11, hearthOriginY + (i % 3) * 0.045, hearthOriginZ + (i % 2) * 0.035);
    sp.scale.set(0.50 - i * 0.04, 0.64 - i * 0.05, 1);
    group.add(sp);
    hearthTongues.push({
      sp,
      mat: sm,
      baseX: sp.position.x,
      baseY: sp.position.y,
      baseW: 0.50 - i * 0.04,
      baseH: 0.64 - i * 0.05,
      phase: i * 1.45,
    });
  }

  /* ==========================================================================
   * 【R5 · 一】4 盏车床雕花防风锻铁驿灯柱（withLight: false，零新增 PointLight！）
   * 全部退守中央前景 x ∈ [-6, +7] 之外的左右外翼路肩，绝不切割路牌文字与茶棚入口
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -9.8,  z: 3.38,  style: 'curved',   height: 2.85, ry: Math.PI * 0.55, tag: 'signpost' },
    { x: 10.2,  z: 3.38,  style: 'curved',   height: 2.85, ry: Math.PI * 0.45, tag: 'firepit' },
    { x: -17.2, z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 17.6,  z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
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
   * 实木粗犷旅人方桌 + H.createTeaServiceSet + H.createDetailedBookstack + 双粗木方凳
   * ========================================================================== */
  const outdoorTeaGroup = new THREE.Group();
  outdoorTeaGroup.name = 'road_outdoor_tea_corner';
  outdoorTeaGroup.position.set(1.75, 0, -2.85);
  outdoorTeaGroup.rotation.y = -0.06;
  group.add(outdoorTeaGroup);

  // 粗犷实木旅人方桌（桌高 0.78，带横撑与锻铁角码 + 接触阴影）
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.075, 0.80)), cedarWarmMat);
  tblTop.position.y = 0.75;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  outdoorTeaGroup.add(tblTop);

  const tblApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.11, 0.66)), cedarDarkMat);
  tblApron.position.y = 0.67;
  outdoorTeaGroup.add(tblApron);

  const legGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.72, 0.085));
  [[-0.52, -0.29], [0.52, -0.29], [-0.52, 0.29], [0.52, 0.29]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, cedarDarkMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.105, 0.07, 0.105)), forgedIronMat);
    bracket.position.set(lx, 0.65, lz);
    outdoorTeaGroup.add(leg, bracket);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.06, 0.07)), cedarDarkMat);
  stretcher.position.set(0, 0.22, 0);
  outdoorTeaGroup.add(
    stretcher,
    H.createContactShadowDecal(tracker, { w: 1.64, d: 1.16, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 热红茶暖壶与雪瓷杯（H.createTeaServiceSet，自带袅袅白气）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xdcb45c,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(0.28, 0.79, 0.02);
  teaService.rotation.y = 0.22;
  outdoorTeaGroup.add(teaService);

  // 北境驿站路引手札、车马登记簿与折角地图（H.createDetailedBookstack）
  const ledgerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 88,
    withShadow: true,
  });
  ledgerBookstack.position.set(-0.36, 0.79, -0.02);
  ledgerBookstack.rotation.y = 0.16;
  outdoorTeaGroup.add(ledgerBookstack);

  // 桌旁两只粗木旅人矮凳（各自接触阴影接地）
  function buildTimberStool(sx, sz, ry) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = ry;
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.055, 0.36)), cedarWarmMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    sg.add(seat);
    const sLegGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.44, 6));
    [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(sLegGeo, cedarDarkMat);
      l.position.set(lx, 0.22, lz);
      sg.add(l);
    });
    sg.add(H.createContactShadowDecal(tracker, { w: 0.66, d: 0.56, opacity: 0.36, y: 0.012, shape: 'rect' }));
    return sg;
  }
  outdoorTeaGroup.add(buildTimberStool(-0.82, 0.08, 0.22));
  outdoorTeaGroup.add(buildTimberStool(0.32, 0.62, -0.18));

  /* ==========================================================================
   * 【R5 · 三】定制场景招牌物①：全场景唯一北上分岔木石路牌组（x: -5.55, z: -3.05）
   * 利落深青石八角阶梯基座（暗灰缝+锻铁柱箍，告别融化雪团感）+ 覆雪檐帽 + 3 块清晰指向木牌
   * ========================================================================== */
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'road_bifurcation_signpost';
  signpostGroup.position.set(-5.55, 0, -3.05);
  signpostGroup.rotation.y = 0.12;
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

  // 顶部双坡避雪檐帽 + 厚雪顶 + 挂冰棱
  const spEaveL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.08, 0.62)), cedarDarkMat);
  spEaveL.position.set(-0.44, 3.38, 0);
  spEaveL.rotation.z = 0.38;
  const spEaveR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.08, 0.62)), cedarDarkMat);
  spEaveR.position.set(0.44, 3.38, 0);
  spEaveR.rotation.z = -0.38;
  const spSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.09, 0.60)), snowCapMat);
  spSnowL.position.set(-0.44, 3.46, 0);
  spSnowL.rotation.z = 0.38;
  const spSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.09, 0.60)), snowCapMat);
  spSnowR.position.set(0.44, 3.46, 0);
  spSnowR.rotation.z = -0.38;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), brassMat);
  spFinial.position.set(0, 3.74, 0);
  signpostGroup.add(spBaseStone, spPost, spEaveL, spEaveR, spSnowL, spSnowR, spFinial);

  // 檐下 6 枚晶莹冰棱
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.28, 5));
  for (let i = 0; i < 6; i++) {
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.78 + (i / 5) * 1.56;
    ic.position.set(ix, 3.16 - (i % 2) * 0.04, 0.28);
    ic.rotation.x = Math.PI;
    ic.scale.setScalar(0.85 + (i % 3) * 0.22);
    signpostGroup.add(ic);
  }

  // 3 块箭头切角木指路牌（ExtrudeGeometry 箭尾造型 + 清晰手绘 CanvasTexture）
  const boardDefs = [
    {
      y: 2.74, offX: -0.22, dir: -1, ry: 0.06,
      title: '南 → 利维莫尔镇', sub: '领地滨水主街 · 王都大道', accent: '#fde68a', bg: '#462c1c',
    },
    {
      y: 2.26, offX: 0.06, dir: 1, ry: -0.05,
      title: '中 → 澄岚镇', sub: '清溪草叶渡 · 霁馆剑道庭院', accent: '#6ee7b7', bg: '#273a32',
    },
    {
      y: 1.78, offX: 0.24, dir: 1, ry: 0.08,
      title: '北 → 北风堡与赫兰雪原', sub: '极北冻土哨道 · 霜林驿站', accent: '#93c5fd', bg: '#22334c',
    },
  ];

  const signpostGlowMats = [];
  boardDefs.forEach((bd) => {
    const tex = createDirectionalBoardTex(THREE, tracker, bd.title, bd.sub, bd.accent, bd.bg);
    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(bd.accent),
      emissiveIntensity: 0.06,
      roughness: 0.68,
    }));
    signpostGlowMats.push(faceMat);

    // 切角木牌体 + 箭头尾端
    const plank = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.76, 0.36, 0.075)),
      [cedarDarkMat, cedarDarkMat, cedarDarkMat, cedarDarkMat, faceMat, cedarDarkMat]
    );
    plank.position.set(bd.offX, bd.y, 0.09);
    plank.rotation.y = bd.ry;
    plank.castShadow = true;

    const tipShape = new THREE.Shape();
    tipShape.moveTo(0, -0.18);
    tipShape.lineTo(0.24 * bd.dir, 0);
    tipShape.lineTo(0, 0.18);
    tipShape.closePath();
    const tipGeo = tracker.geo(new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    }));
    tipGeo.translate(0, 0, -0.036);
    const tipMesh = new THREE.Mesh(tipGeo, cedarDarkMat);
    tipMesh.position.set(bd.offX + bd.dir * 0.87, bd.y, 0.09);
    tipMesh.rotation.y = bd.ry;

    // 牌顶覆霜条
    const frostStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.042, 0.078)), snowCapMat);
    frostStrip.position.set(bd.offX, bd.y + 0.195, 0.09);
    frostStrip.rotation.y = bd.ry;

    signpostGroup.add(plank, tipMesh, frostStrip);
  });

  signpostGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.48, opacity: 0.46, y: 0.013, shape: 'oval' })
  );

  /* ==========================================================================
   * 【R5 · 四】定制场景招牌物②：驿站余烬石砌篝火坑与铁吊锅架（移至无遮挡开阔歇脚空地 x: +4.25, z: +1.25）
   * 黑曜石圈 + 炽红炭床 + 锻铁三脚架 + LatheGeometry 铸铁炖汤锅 + 上升火星与汤雾（零 PointLight！）
   * ========================================================================== */
  const firepitGroup = new THREE.Group();
  firepitGroup.name = 'road_ember_cauldron_pit';
  firepitGroup.position.set(4.25, 0, 1.25);
  group.add(firepitGroup);

  firepitGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.38, d: 2.24, opacity: 0.48, y: 0.012, shape: 'oval' })
  );

  // 12 块不规则黑曜石/玄武岩围坑石块
  const stoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.22, 1));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.72 + (i % 2) * 0.05;
    const st = new THREE.Mesh(stoneGeo, basaltMat);
    st.position.set(Math.cos(a) * r, 0.14 + (i % 3) * 0.025, Math.sin(a) * r);
    st.rotation.set(i * 0.5, a, i * 0.3);
    st.scale.set(1.18, 0.76 + (i % 2) * 0.20, 0.96);
    st.castShadow = true;
    firepitGroup.add(st);
  }

  // 炽红余烬炭床 + 交叉焦炭木柴
  const pitEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff521b),
    emissiveIntensity: 2.1,
    roughness: 0.72,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.68, 0.12, 14)), pitEmberMat);
  emberBed.position.y = 0.07;
  firepitGroup.add(emberBed);

  const charLogGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.76, 7));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.3;
    const lg = new THREE.Mesh(charLogGeo, basaltMat);
    lg.position.set(Math.cos(a) * 0.12, 0.16, Math.sin(a) * 0.12);
    lg.rotation.set(Math.PI * 0.44, a, 0.24);
    firepitGroup.add(lg);
  }

  // 坑心暖光柔晕精灵（零 PointLight，纯自发光+加色混合提供柔和暖光氛围）
  const pitGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: softFlameTex || glowDiscTex,
    color: 0xff8a30,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitGlowSprite = new THREE.Sprite(pitGlowMat);
  pitGlowSprite.position.set(0, 0.34, 0);
  pitGlowSprite.scale.set(1.35, 1.10, 1);
  firepitGroup.add(pitGlowSprite);

  const pitFloorWashMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff8228,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitFloorWash = new THREE.Mesh(poolGeo, pitFloorWashMat);
  pitFloorWash.scale.setScalar(1.35);
  pitFloorWash.position.y = 0.015;
  firepitGroup.add(pitFloorWash);

  // 锻铁三脚吊锅架（3 根斜铁杆 + 顶部铁环 + 垂挂铁链）
  const legLen = 1.98;
  const tripodLegGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, legLen, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const pole = new THREE.Mesh(tripodLegGeo, forgedIronMat);
    pole.position.set(Math.cos(a) * 0.46, 0.86, Math.sin(a) * 0.46);
    pole.rotation.z = Math.cos(a) * 0.44;
    pole.rotation.x = -Math.sin(a) * 0.44;
    pole.castShadow = true;
    firepitGroup.add(pole);
  }
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.02, 8, 16)), forgedIronMat);
  apexRing.position.set(0, 1.66, 0);
  apexRing.rotation.x = Math.PI * 0.5;
  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 6)), forgedIronMat);
  chainRod.position.set(0, 1.35, 0);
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

  // 篝火旁半截原木歇脚坐墩（x: +1.18, z: +0.18）
  const seatLog = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.22, 1.18, 10)), cedarDarkMat);
  seatLog.rotation.z = Math.PI * 0.5;
  seatLog.rotation.y = -0.32;
  seatLog.position.set(1.26, 0.21, 0.22);
  seatLog.castShadow = true;
  const seatShadow = H.createContactShadowDecal(tracker, { w: 1.38, d: 0.68, opacity: 0.38, y: 0.012, shape: 'rect' });
  seatShadow.position.set(1.26, 0.012, 0.22);
  seatShadow.rotation.y = -0.32;
  firepitGroup.add(seatLog, seatShadow);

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
  boardGroup.position.set(-12.05, 0, -4.35);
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
  boardGroup.add(alpinePainting);

  // 右侧：北境冻土驿路简图手绘木榜
  const noticeTex = createNorthernRouteNoticeTex(THREE, tracker);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.96, 0.04)), brassMat);
  noticeFrame.position.set(0.62, 1.44, 0.06);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.68, 0.90)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.72 }))
  );
  noticePlane.position.set(0.62, 1.44, 0.084);
  boardGroup.add(noticeFrame, noticePlane);

  /* ==========================================================================
   * 【R6】次级微细节：耐寒雪松矮灌木/冻霜花簇 + 官道边缘自然散落物（严避茶棚转角与室内地坪）
   * ========================================================================== */
  const shrubSpecs = [
    { x: 2.15,  z: -4.85, variant: 'bush',      style: 'snowPine',   w: 1.05, h: 0.74, d: 0.88, seed: 851 },
    { x: 11.00, z: -3.55, variant: 'bush',      style: 'snowPine',   w: 0.98, h: 0.70, d: 0.84, seed: 852 },
    { x: -6.25, z: -4.45, variant: 'flowerbed', style: 'frostBloom', w: 1.04, h: 0.54, d: 0.74, seed: 853 },
    { x: -9.52, z: -3.72, variant: 'bush',      style: 'snowPine',   w: 1.24, h: 0.80, d: 0.94, seed: 854 },
    { x: -3.96, z: -4.46, variant: 'flowerbed', style: 'frostBloom', w: 1.14, h: 0.58, d: 0.78, seed: 855 },
    { x: 0.98,  z: -4.46, variant: 'flowerbed', style: 'frostBloom', w: 1.14, h: 0.58, d: 0.78, seed: 856 },
    { x: 6.55,  z: 3.62,  variant: 'bush',      style: 'snowPine',   w: 1.12, h: 0.62, d: 0.82, seed: 857 },
    { x: 16.85, z: -3.20, variant: 'bush',      style: 'snowPine',   w: 1.26, h: 0.84, d: 0.96, seed: 858 },
    // 南缘近景路肩低矮雪松灌丛（点缀风蚀雪辙层次，严避中央视廊）
    { x: -4.85, z: 4.18,  variant: 'bush',      style: 'snowPine',   w: 1.18, h: 0.52, d: 0.78, seed: 859 },
    { x: 5.25,  z: 4.22,  variant: 'bush',      style: 'snowPine',   w: 1.14, h: 0.50, d: 0.76, seed: 860 },
  ];

  shrubSpecs.forEach((sh) => {
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: sh.variant,
      style: sh.style,
      width: sh.w,
      height: sh.h,
      depth: sh.d,
      layers: 6,
      seed: sh.seed,
      swayAmp: 0.042,
      withShadow: true,
    });
    cluster.position.set(sh.x, 0, sh.z);
    group.add(cluster);
    foliageItems.push(cluster);
  });

  // 官道边缘自然散落物（snow 积雪块 / stones 冻土碎石 / leaves 枯桦落叶 / papers 旧驿报与马车票根）
  const scatterSpecs = [
    // 积雪块（沿路缘自然收边）
    { x: -10.2, z: -2.68, opts: { type: 'snow', count: 14, width: 4.8, depth: 0.95, scale: 0.82, seed: 901 } },
    { x: -3.1,  z: 2.86,  opts: { type: 'snow', count: 16, width: 6.4, depth: 0.88, scale: 0.78, seed: 902 } },
    { x: 7.4,   z: 2.88,  opts: { type: 'snow', count: 16, width: 6.8, depth: 0.88, scale: 0.80, seed: 903 } },
    { x: 15.6,  z: -2.76, opts: { type: 'snow', count: 14, width: 5.2, depth: 0.95, scale: 0.82, seed: 904 } },
    // 冻土碎石（沿马车辙边缘散落）
    { x: -7.8,  z: -2.08, opts: { type: 'stones', count: 24, width: 8.6, depth: 0.72, scale: 0.78, color: 0x7b889c, seed: 911 } },
    { x: 0.6,   z: 2.38,  opts: { type: 'stones', count: 26, width: 10.5, depth: 0.68, scale: 0.76, color: 0x758296, seed: 912 } },
    { x: 10.2,  z: -2.18, opts: { type: 'stones', count: 24, width: 9.0, depth: 0.72, scale: 0.78, color: 0x7a879a, seed: 913 } },
    // 枯桦落叶（路牌、茶歇角与澄岚谷口）
    { x: -5.3,  z: -2.15, opts: { type: 'leaves', count: 18, width: 3.4, depth: 1.4, scale: 0.84, color: 0xe6c87a, seed: 921 } },
    { x: 1.75,  z: -2.05, opts: { type: 'leaves', count: 16, width: 3.2, depth: 1.2, scale: 0.82, color: 0xdcb464, seed: 922 } },
    { x: -1.4,  z: -3.25, opts: { type: 'leaves', count: 18, width: 3.6, depth: 1.8, scale: 0.84, color: 0xe8cc82, seed: 923 } },
    // 被风卷落的旧驿报与马车票根（木榜与路牌下方干燥路面）
    { x: -11.65, z: -3.25, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.86, color: 0x1658eb, y: 0.024, seed: 931 } },
    { x: -5.15,  z: -2.18, opts: { type: 'papers', count: 4, radius: 0.88, scale: 0.82, color: 0x9b1c2c, y: 0.024, seed: 932 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著第三卷北上旅途气质 [E] 微交互（严避既有 6 出口 + 4 交互）
   *   1. road_fork_signpost          @ (-5.45, -1.55) r=1.75 (距最近里程碑 3.05m, 澄岚出口 3.99m)
   *   2. road_ember_cauldron_ledger  @ ( 2.65,  1.45) r=1.75 (距茶棚炭炉 5.04m, 澄岚出口 5.46m)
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
    '黑石火坑里还压着一层暗红的松炭，铁吊锅里炖着洋葱根茎汤，锅盖边偶尔噗地冒出一缕白气。驿站老板倒是实诚，连路边这口添柴的余烬火都一直温着。',
    '翻了翻路边茶桌上的车马登记簿，最近几页尽是运送冬麦与皮毛的商队，墨水字迹冻得有些发涩。我在末行随便画了个小雪花印子，姑且算作来过一趟。',
    '折了角的北境驿路简图上，北风堡与赫兰之间用炭笔圈出几处避风石屋。真要一路走到极北，看来还是得先在澄岚把厚斗篷和靴底再检查一遍。',
    '摊开掌心在铁锅边烤了片刻，指尖总算回过点暖意。远处的雪松林安静得很，只有炭火偶尔噼啪轻响一声，倒让人有点舍不得立刻起身赶路。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(-5.55, -1.65, 0x93c5fd);
  addPropMarker(3.20, 0.65, 0xfdba74);

  const interactables = [
    {
      id: 'road_fork_signpost',
      label: '查验北上分岔路牌与冻土里程刻痕',
      prompt: '按 [E] 查验北境分岔木石路牌与旧马车票根',
      x: -5.55,
      z: -1.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.signTimer = fxState.signTotal;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -5.55, y: 2.3, z: -3.05 });

        const msg = signpostLines[fxState.signDialogIdx % signpostLines.length];
        fxState.signDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'road_ember_cauldron_ledger',
      label: '靠近驿站余烬铁锅与旅人登记簿',
      prompt: '按 [E] 烤火靠近余烬铁锅 · 翻看旅人登记簿',
      x: 3.20,
      z: 0.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.pitTimer = fxState.pitTotal;
        playSfx('fire');
        scheduleEvent(0.26, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xffb05c, intensity: 3.8, x: 4.25, y: 1.35, z: 1.25 });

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

    // 3. 雨雪打湿露天木石面轻微高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.52, rain);
    }

    // 4. 替换后的驿站炭炉分层火舌呼吸
    for (let i = 0; i < hearthTongues.length; i++) {
      const ht = hearthTongues[i];
      const f = 0.88 + 0.18 * Math.sin(elapsed * 9.5 + ht.phase);
      const sway = Math.sin(elapsed * (6.2 + wind * 2.0) + ht.phase) * 0.03;
      ht.sp.position.set(ht.baseX + sway, ht.baseY + (f - 0.88) * 0.18, hearthOriginZ + (i % 2) * 0.04);
      ht.sp.scale.set(ht.baseW * (0.94 + 0.10 * Math.cos(elapsed * 7.8 + ht.phase)), ht.baseH * f, 1);
      ht.mat.opacity = Math.min(0.95, (0.68 + dusk * 0.12 + night * 0.16) * f);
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
      signpostGlowMats[i].emissiveIntensity = 0.05 + night * 0.10 + signBoost * 0.38;
    }

    // 7. 驿站余烬石砌篝火坑：炭床发光、吊锅微晃、上升火星与炖汤白气
    const emberWave = 0.88 + 0.14 * Math.sin(elapsed * 6.4) + 0.08 * Math.sin(elapsed * 13.2);
    pitEmberMat.emissiveIntensity = (1.75 + nightWarm * 0.55 + pitBoost * 1.85) * emberWave;
    pitGlowMat.opacity = Math.min(0.94, (0.48 + nightWarm * 0.22 + pitBoost * 0.32) * emberWave);
    pitGlowSprite.scale.set(1.28 + pitBoost * 0.42, (1.04 + pitBoost * 0.48) * emberWave, 1);
    pitFloorWashMat.opacity = Math.min(0.62, (0.20 + nightWarm * 0.14 + pitBoost * 0.22) * emberWave);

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
    if (alpinePainting.lampMat && signBoost > 0.02) {
      alpinePainting.lampMat.emissiveIntensity += signBoost * 1.4;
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

    // 10. 新增 2 处微交互地面提示环脉动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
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
