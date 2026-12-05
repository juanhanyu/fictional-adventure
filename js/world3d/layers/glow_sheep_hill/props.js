/**
 * js/world3d/layers/glow_sheep_hill/props.js
 * 《转生千金～到了异世界就要悠闲地生活》 · HD-2D 3D 场景细致物品景与微交互层
 * 番外 · 萤尾羊星河山丘（glow_sheep_hill）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight（withLight: false）、绝不误释共享 worldTex 铁律：
 *   - R5 视觉焦点 ①：野营铁壶暖灯与热茶小景（x: +2.75, z: -2.02）
 *       石砌炭火灶 + 柔化多瓣暖橙余烬炉火（无硬圆锥、零 PointLight）+ 三脚锻铁吊架 + LatheGeometry 铸铁茶壶与单调时钟白气
 *       + H.createCarvedLanternPost 车床雕花提灯柱（withLight: false）+ 暖琥珀地面光晕碟片
 *       + 矮木茶箱与雪瓷双人热茶具（H.createTeaServiceSet）+ 裹毡观测笔记本堆（H.createDetailedBookstack）
 *   - R5 视觉焦点 ②：星河观象木架与手绘星图画框（x: -1.25, z: -2.08，总高 <= 1.72m 严保中轴银河畅通）
 *       胡桃木观象展架 + H.createOrnateFramePainting 极光星夜油画 + CanvasTexture 手绘「萤尾羊迁徙星图」观测板
 *       + 车床黄铜望远镜三脚架 + 旋转黄铜星盘仪与阿蓿小铜铃 + 左侧暖光雕花灯柱（withLight: false）
 *   - R6 次级微细节与风动生机：星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）、
 *       3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner）、星蓝落瓣/碎雪砾/观测草图羊皮纸/枯叶苔藓（H.createGroundScatterCluster）
 *   - R7 体积光尘与动态呼吸：单调递增 steamClock、柔化余烬与灯芯呼吸闪烁、旋转星盘与风动毛毡旗，update 热循环零 GC 分配
 *   - R8 2 处原著第三卷《萤尾羊》克制细腻笔触 [E] 微交互（坐标严格在 walkBounds 内且与既有 4 出口/5 交互零重叠）：
 *       1. glow_camp_kettle @ (2.75, -1.26)  r=1.45
 *       2. glow_star_chart  @ (-1.15, -1.32) r=1.45
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 手绘「萤尾羊迁徙星图」观测板 CanvasTexture（安全兜底 typeof document !== 'undefined'，由 tracker.tex 管理）
 */
function createSheepMigrationChartTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 深邃星夜靛蓝羊皮纸星图底色（通透明亮星蓝，不发暗灰）
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0.0, '#132752');
  bg.addColorStop(0.52, '#1a366b');
  bg.addColorStop(1.0, '#122449');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 柔和银河斜带晕染
  ctx.save();
  ctx.translate(192, 224);
  ctx.rotate(-0.42);
  const mw = ctx.createRadialGradient(0, 0, 12, 0, 0, 195);
  mw.addColorStop(0.0, 'rgba(186, 230, 253, 0.32)');
  mw.addColorStop(0.45, 'rgba(110, 231, 183, 0.16)');
  mw.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.scale(1.35, 0.45);
  ctx.fillStyle = mw;
  ctx.beginPath();
  ctx.arc(0, 0, 195, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 香槟金双线装饰框与星图经纬环
  ctx.strokeStyle = '#e8c776';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 336, 464);

  const cx = 192;
  const cy = 236;
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.34)';
  ctx.lineWidth = 1.4;
  [126, 94, 58].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130);
    ctx.stroke();
  }

  // 3. 萤尾羊 8 字迁徙星轨与 8 颗萤光主星节点
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const px = cx + Math.sin(a) * 102;
    const py = cy + Math.sin(a * 2) * 44;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = cx + Math.sin(a) * 102;
    const sy = cy + Math.sin(a * 2) * 44;
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 11);
    sg.addColorStop(0.0, '#ffffff');
    sg.addColorStop(0.42, i === 0 ? '#7dd3fc' : '#d9f99d');
    sg.addColorStop(1.0, 'rgba(167, 243, 208, 0.0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 顶部手写星图标题与底部风向注记
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('萤尾羊迁徙星图', 192, 58);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— SPRING NIGHT CELESTIAL FIELD LOG —', 192, 84);

  // 底部淡米色羊皮纸折角批注贴条（呼应原著阿蓿扣圈门彩蛋）
  ctx.save();
  ctx.translate(192, 426);
  ctx.rotate(-0.025);
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(-138, -42, 276, 84);
  ctx.strokeStyle = '#d4b46c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -42, 276, 84);

  // 简易可爱小羊头墨水速写
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(-100, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(-106, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(-94, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.arc(-78, 8, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 15px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('夜游观测备忘 · 澄岚北坡', -64, -14);
  ctx.fillStyle = '#475569';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('• 梦中贪食者尾光倍增', -64, 8);
  ctx.fillStyle = '#1658eb';
  ctx.fillText('• 注：圈门务必反复推三下', -64, 28);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'glow_sheep_hill_layer_props';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全帧驱动延迟事件队列（dispose 时清空，零 setTimeout 泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享贴图引用（绝不将共享 worldTex 原贴图放入 tracker.tex()）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 精制材质库
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3222,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const cedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b5437,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2532,
    bumpMap: ironBump,
    bumpScale: 0.016,
    roughnessMap: ironRough,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const castIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262c38,
    bumpMap: ironBump,
    bumpScale: 0.020,
    roughness: 0.56,
    metalness: 0.72,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c16b,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd48b48,
    roughness: 0.30,
    metalness: 0.85,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.20,
    metalness: 0.05,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
  }));

  const hearthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c6d82,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const feltBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x234c9c,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const feltCreamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef3fa,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const lensGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));

  const rainWetMats = [walnutMat, cedarMat, hearthStoneMat];
  const baseRoughness = [0.72, 0.70, 0.86];

  const carvedLanterns = [];
  const foliageItems = [];
  const scatterClusters = [];
  const pennantBanners = [];
  const interactMarkers = [];

  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  /* ==========================================================================
   * 【R5 视觉焦点 ①】野营铁壶暖灯与热茶小景（x: +2.75, z: -2.02, rotY: -0.24）
   *   避开主步径、领头羊(0.65,1.15)与迎风石台(5.5,-0.6)，与中央水洼错开 1.97m
   * ========================================================================== */
  const campGroup = new THREE.Group();
  campGroup.name = 'glow_sheep_camp_kettle_vignette';
  campGroup.position.set(2.75, 0, -2.02);
  campGroup.rotation.y = -0.24;
  group.add(campGroup);

  // 整体营地接地接触阴影
  campGroup.add(H.createContactShadowDecal(tracker, { w: 2.55, d: 1.95, opacity: 0.44 }));

  // 1.1 石砌炭火灶环 + 柔化多瓣暖橙余烬炉火（严禁硬圆锥火焰、严禁 PointLight！）
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(0.08, 0, 0.04);
  campGroup.add(hearthGroup);

  // 焦炭灰床底座
  const ashBed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262124, roughness: 0.96 }))
  );
  ashBed.position.y = 0.025;
  hearthGroup.add(ashBed);

  // 10 颗圆润溪岸玄武岩围石（自然错落环抱火灶）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.115, 1));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const r = 0.44 + (i % 2) * 0.035;
    const st = new THREE.Mesh(rockGeo, hearthStoneMat);
    st.position.set(Math.cos(a) * r, 0.075, Math.sin(a) * r);
    st.scale.set(1.22, 0.72 + (i % 3) * 0.10, 0.96);
    st.rotation.y = a + 0.4;
    hearthGroup.add(st);
  }

  // 交叉炭木与温润余烬块
  const emberLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2419,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.85,
    roughness: 0.86,
  }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.56, 8));
  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Mesh(logGeo, emberLogMat);
    const a = (i / 4) * Math.PI + 0.35;
    lg.position.set(Math.cos(a) * 0.04, 0.09 + (i % 2) * 0.03, Math.sin(a) * 0.04);
    lg.rotation.set(Math.PI * 0.44, a, 0.16 * (i % 2 === 0 ? 1 : -1));
    hearthGroup.add(lg);
  }

  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: new THREE.Color(0xff7a1a),
    emissiveIntensity: 1.75,
    roughness: 0.38,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const cr = i === 0 ? 0.02 : (0.12 + (i % 2) * 0.07);
    const coal = new THREE.Mesh(coalGeo, coalMat);
    coal.position.set(Math.cos(a) * cr, 0.07, Math.sin(a) * cr);
    coal.scale.set(1.15, 0.62, 0.95);
    hearthGroup.add(coal);
  }

  // 柔化多瓣发光炉火（交叉柔边暖橙/蜜金花瓣火舌 + 暖金光晕碟片，彻底告别生硬圆锥）
  const flamePetalMats = [0xff8c2b, 0xffb84d, 0xffe494].map((hex, idx) => tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: hex,
    transparent: true,
    opacity: 0.72 - idx * 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  const hearthFlames = [];
  for (let i = 0; i < 5; i++) {
    const mat = flamePetalMats[i % flamePetalMats.length];
    const sp = new THREE.Sprite(mat);
    const ox = (i - 2) * 0.055;
    const oz = ((i % 2) - 0.5) * 0.07;
    const baseY = 0.20 + (i % 3) * 0.05;
    sp.position.set(ox, baseY, oz);
    sp.scale.set(0.28 - (i % 2) * 0.04, 0.42 + (i % 3) * 0.08, 1);
    hearthGroup.add(sp);
    hearthFlames.push({ sprite: sp, baseX: ox, baseY, phase: i * 1.45, idx: i });
  }

  // 炉火地面暖橙反光池（零 PointLight 开销）
  const hearthPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffa84c,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPool = new THREE.Mesh(poolGeo, hearthPoolMat);
  hearthPool.position.set(0, 0.018, 0);
  hearthPool.scale.set(1.38, 1, 1.38);
  hearthGroup.add(hearthPool);

  // 1.2 三脚锻铁吊架 + LatheGeometry 铸铁茶壶与飘渺白气
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.024, 1.28, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.52;
    const footR = 0.52;
    const leg = new THREE.Mesh(legGeo, forgedIronMat);
    leg.position.set(Math.cos(a) * footR * 0.5, 0.58, Math.sin(a) * footR * 0.5);
    leg.lookAt(0, 1.16, 0);
    leg.rotateX(Math.PI * 0.5);
    hearthGroup.add(leg);
  }
  const tripodRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.018, 8, 16)), brassMat);
  tripodRing.rotation.x = Math.PI * 0.5;
  tripodRing.position.y = 1.14;
  hearthGroup.add(tripodRing);

  // 悬链与可微摆铸铁茶壶体
  const kettlePivot = new THREE.Group();
  kettlePivot.position.set(0, 1.12, 0);
  hearthGroup.add(kettlePivot);

  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.34, 6)), forgedIronMat);
  chainRod.position.y = -0.17;
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
  hookRing.position.y = -0.35;
  kettlePivot.add(chainRod, hookRing);

  const kettleBodyGroup = new THREE.Group();
  kettleBodyGroup.position.y = -0.68;
  kettlePivot.add(kettleBodyGroup);

  const kettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.168, 0.055),
    new THREE.Vector2(0.176, 0.115),
    new THREE.Vector2(0.148, 0.175),
    new THREE.Vector2(0.105, 0.212),
    new THREE.Vector2(0.112, 0.228),
    new THREE.Vector2(0.095, 0.232),
  ];
  const kettleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 20)), castIronMat);
  kettleMesh.castShadow = true;
  const kettleLid = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.098, 0.228),
      new THREE.Vector2(0.078, 0.258),
      new THREE.Vector2(0.032, 0.274),
      new THREE.Vector2(0.002, 0.278),
    ], 16)),
    castIronMat
  );
  const lidKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
  lidKnob.position.y = 0.292;
  const kettleBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.007, 6, 22)), copperMat);
  kettleBand.rotation.x = Math.PI * 0.5;
  kettleBand.position.y = 0.115;

  // 铸铁鹅颈壶嘴与拱形铁提梁
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.135, 0.085, 0),
    new THREE.Vector3(0.215, 0.112, 0),
    new THREE.Vector3(0.252, 0.195, 0),
    new THREE.Vector3(0.282, 0.235, 0),
  ]);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.019, 8, false)), castIronMat);

  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, 0.195, 0),
    new THREE.Vector3(-0.145, 0.305, 0),
    new THREE.Vector3(0.0, 0.345, 0),
    new THREE.Vector3(0.145, 0.305, 0),
    new THREE.Vector3(0.125, 0.195, 0),
  ]);
  const kettleBail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 16, 0.012, 6, false)), forgedIronMat);
  kettleBodyGroup.add(kettleMesh, kettleLid, lidKnob, kettleBand, kettleSpout, kettleBail);

  // 铸铁壶嘴飘渺白气精灵（6 缕，使用单调递增 steamClock 绝不倒流）
  const kettleSteamWisps = [];
  for (let i = 0; i < 6; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xf4faff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(0.28, 0.26, 0);
    kettleBodyGroup.add(sp);
    kettleSteamWisps.push({ sprite: sp, mat: sm, phase: i / 6 });
  }

  // 1.3 营地右侧车床雕花提灯柱（H.createCarvedLanternPost，严格 withLight: false 守预算！）
  const campLantern = H.createCarvedLanternPost(tracker, {
    height: 2.32,
    style: 'curved',
    color: 0xffc86b,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.96,
  });
  campLantern.position.set(0.92, 0, -0.14);
  campLantern.rotation.y = Math.PI - 0.32;
  campGroup.add(campLantern);

  const campLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const campLanternPool = new THREE.Mesh(poolGeo, campLanternPoolMat);
  campLanternPool.position.set(0.54, 0.015, 0.04);
  campGroup.add(campLanternPool);
  carvedLanterns.push({ post: campLantern, poolMat: campLanternPoolMat, phase: 0.4, tag: 'camp' });

  // 1.4 营地左侧木茶箱矮几 + 雪瓷双人热茶具（H.createTeaServiceSet）+ 裹毡观测旧书堆（H.createDetailedBookstack）
  const teaCrateGroup = new THREE.Group();
  teaCrateGroup.position.set(-0.82, 0, 0.20);
  teaCrateGroup.rotation.y = 0.22;
  const crateBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.56)), walnutMat);
  crateBase.position.y = 0.21;
  crateBase.castShadow = true;
  crateBase.receiveShadow = true;
  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.045, 0.62)), cedarMat);
  crateTop.position.y = 0.44;
  const crateStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.032, 0.58)), brassMat);
  crateStrap.position.y = 0.12;
  teaCrateGroup.add(
    crateBase,
    crateTop,
    crateStrap,
    H.createContactShadowDecal(tracker, { w: 1.04, d: 0.84, opacity: 0.42, shape: 'rect' })
  );
  campGroup.add(teaCrateGroup);

  const campTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.82,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  campTeaSet.position.set(-0.82, 0.464, 0.20);
  campTeaSet.rotation.y = 0.28;
  campGroup.add(campTeaSet);

  // 裹毛毡旅行木墩 + 翻开的观测笔记本堆
  const journalMatGroup = new THREE.Group();
  journalMatGroup.position.set(-0.76, 0, -0.34);
  journalMatGroup.rotation.y = -0.18;
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 0.30, 12)), walnutMat);
  stump.position.y = 0.15;
  const feltBlanket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.33, 0.035, 14)), feltBlueMat);
  feltBlanket.position.y = 0.31;
  const blanketTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.322, 0.008, 6, 18)), brassMat);
  blanketTrim.rotation.x = Math.PI * 0.5;
  blanketTrim.position.y = 0.315;
  journalMatGroup.add(
    stump,
    feltBlanket,
    blanketTrim,
    H.createContactShadowDecal(tracker, { w: 0.82, d: 0.82, opacity: 0.38 })
  );
  campGroup.add(journalMatGroup);

  const campBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 29,
    withShadow: true,
  });
  campBooks.position.set(-0.78, 0.33, -0.34);
  campBooks.rotation.y = -0.10;
  campGroup.add(campBooks);

  // 火堆旁卷起的北境乳白羊毛毡垫（坐歇看星细节）
  const rolledMat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.54, 12)), feltCreamMat);
  rolledMat.rotation.z = Math.PI * 0.5;
  rolledMat.rotation.y = 0.42;
  rolledMat.position.set(0.62, 0.095, 0.44);
  const matTieL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.010, 6, 14)), brassMat);
  matTieL.position.set(0.46, 0.095, 0.50);
  matTieL.rotation.y = Math.PI * 0.5 + 0.42;
  const matTieR = matTieL.clone();
  matTieR.position.set(0.76, 0.095, 0.38);
  campGroup.add(rolledMat, matTieL, matTieR);

  /* ==========================================================================
   * 【R5 视觉焦点 ②】星河观象木架与手绘星图画框（x: -1.25, z: -2.08, rotY: +0.20）
   *   紧凑低矮（顶高 1.72m，严守中轴星空视野 0 遮挡），正对 hero 与 props 双机位
   * ========================================================================== */
  const obsGroup = new THREE.Group();
  obsGroup.name = 'glow_sheep_observatory_vignette';
  obsGroup.position.set(-1.25, 0, -2.08);
  obsGroup.rotation.y = 0.20;
  group.add(obsGroup);

  obsGroup.add(H.createContactShadowDecal(tracker, { w: 2.55, d: 1.38, opacity: 0.44, shape: 'rect' }));

  // 2.1 胡桃木观象双展画架（左挂极光星夜油画，右嵌手绘「萤尾羊迁徙星图」观测板）
  const easelGroup = new THREE.Group();
  obsGroup.add(easelGroup);

  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.16, 0.28)), porcelainMat);
    plinth.position.set(px, 0.08, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 1.56, 0.10)), walnutMat);
    post.position.set(px, 0.88, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), brassMat);
    cap.position.set(px, 1.70, 0);
    // 后斜撑稳固展架
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 1.05, 0.065)), walnutMat);
    strut.position.set(px, 0.46, -0.26);
    strut.rotation.x = 0.48;
    easelGroup.add(plinth, post, cap, strut);
  });

  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 1.02, 0.075)), walnutMat);
  backBoard.position.set(0, 1.06, 0);
  backBoard.castShadow = true;
  const trayLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.065, 0.20)), cedarMat);
  trayLedge.position.set(0, 0.52, 0.06);
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.085, 0.18)), walnutMat);
  topRail.position.set(0, 1.62, 0);
  const topBrassStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.025, 0.19)), brassMat);
  topBrassStrip.position.set(0, 1.67, 0);
  easelGroup.add(backBoard, trayLedge, topRail, topBrassStrip);

  // 左侧：H.createOrnateFramePainting 定制极光星河风景油画（带暖金画廊顶灯条，withPointLight: false）
  const auroraPainting = H.createOrnateFramePainting(tracker, {
    width: 1.02,
    height: 0.80,
    frameWidth: 0.072,
    subject: 'starry',
    seed: 17,
    frameColor: 0xe2be68,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  auroraPainting.position.set(-0.36, 1.06, 0.05);
  easelGroup.add(auroraPainting);

  // 右侧：CanvasTexture 手绘「萤尾羊迁徙星图」观测板
  const chartTex = createSheepMigrationChartTex(THREE, tracker);
  const chartFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.84, 0.04)), brassMat);
  chartFrame.position.set(0.54, 1.06, 0.052);
  const chartPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.60, 0.78)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.16,
      roughness: 0.56,
      metalness: 0.04,
    }))
  );
  chartPlane.position.set(0.54, 1.06, 0.076);
  easelGroup.add(chartFrame, chartPlane);

  // 2.2 观象木架右侧：黄铜三脚架折射望远镜（微微仰望银河）
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(1.16, 0, 0.16);
  scopeGroup.rotation.y = -0.35;
  obsGroup.add(scopeGroup);

  scopeGroup.add(H.createContactShadowDecal(tracker, { w: 0.82, d: 0.82, opacity: 0.36 }));

  const tripLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 1.12, 7));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(tripLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.18, 0.52, Math.sin(a) * 0.18);
    leg.lookAt(0, 1.04, 0);
    leg.rotateX(Math.PI * 0.5);
    scopeGroup.add(leg);
  }
  const mountHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.12, 10)), brassMat);
  mountHub.position.y = 1.04;
  scopeGroup.add(mountHub);

  // 仰望星空的黄铜折射望远镜镜筒（LatheGeometry 阶梯铜筒 + 冰蓝物镜 + 寻星镜）
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 1.12, 0);
  scopeHead.rotation.x = 0.44; // 优雅仰望星夜银河
  scopeGroup.add(scopeHead);

  const tubeProfile = [
    new THREE.Vector2(0.022, -0.36),
    new THREE.Vector2(0.028, -0.28),
    new THREE.Vector2(0.042, -0.22),
    new THREE.Vector2(0.048, 0.12),
    new THREE.Vector2(0.062, 0.16),
    new THREE.Vector2(0.066, 0.44),
    new THREE.Vector2(0.072, 0.46),
    new THREE.Vector2(0.056, 0.46),
  ];
  const scopeTubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 16));
  scopeTubeGeo.rotateX(-Math.PI * 0.5);
  const scopeTube = new THREE.Mesh(scopeTubeGeo, brassMat);
  scopeTube.castShadow = true;

  const leatherGrip = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.050, 0.048, 0.24, 14)),
    walnutMat
  );
  leatherGrip.rotation.x = Math.PI * 0.5;
  leatherGrip.position.z = 0.02;

  const frontLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.056, 16)), lensGlassMat);
  frontLens.position.z = -0.455;
  frontLens.rotation.y = Math.PI;

  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 8)), copperMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.048, 0.065, -0.10);

  scopeHead.add(scopeTube, leatherGrip, frontLens, finderTube);

  // 2.3 观象架左侧：矮木仪架 + 旋转黄铜星盘仪与阿蓿小铜铃 + 暖光雕花提灯柱（withLight: false）
  const astrolabeStand = new THREE.Group();
  astrolabeStand.position.set(-1.14, 0, 0.18);
  obsGroup.add(astrolabeStand);

  const standCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.20, 0.68, 8)), walnutMat);
  standCol.position.y = 0.34;
  const standTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.05, 14)), cedarMat);
  standTop.position.y = 0.70;
  astrolabeStand.add(
    standCol,
    standTop,
    H.createContactShadowDecal(tracker, { w: 0.68, d: 0.68, opacity: 0.36 })
  );

  // 旋转三环黄铜星盘仪
  const astrolabePivot = new THREE.Group();
  astrolabePivot.position.set(0, 0.96, 0);
  const astBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.10, 0.08, 10)), brassMat);
  astBase.position.y = -0.20;
  const astroRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.010, 8, 24)), brassMat);
  const astroRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.009, 8, 22)), copperMat);
  astroRingB.rotation.y = Math.PI * 0.5;
  const astroRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.008, 8, 20)), brassMat);
  astroRingC.rotation.x = Math.PI * 0.35;
  const astroStarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 1.45,
    roughness: 0.18,
  }));
  const astroCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), astroStarMat);
  astrolabePivot.add(astBase, astroRingA, astroRingB, astroRingC, astroCore);
  astrolabeStand.add(astrolabePivot);

  // 仪架台边放着一只铜色牧羊小手铃（呼应原著阿蓿的铜铃铛）
  const handBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.068, 10)), brassMat);
  handBell.position.set(0.14, 0.755, 0.10);
  const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.010, 0.065, 6)), walnutMat);
  bellHandle.position.set(0.14, 0.815, 0.10);
  astrolabeStand.add(handBell, bellHandle);

  // 观象架外侧车床雕花提灯柱（withLight: false 守预算）
  const obsLantern = H.createCarvedLanternPost(tracker, {
    height: 2.26,
    style: 'curved',
    color: 0xffd27d,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.94,
  });
  obsLantern.position.set(-1.38, 0, -0.22);
  obsLantern.rotation.y = 0.38;
  obsGroup.add(obsLantern);

  const obsLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obsLanternPool = new THREE.Mesh(poolGeo, obsLanternPoolMat);
  obsLanternPool.position.set(-0.92, 0.015, 0.02);
  obsGroup.add(obsLanternPool);
  carvedLanterns.push({ post: obsLantern, poolMat: obsLanternPoolMat, phase: 2.1, tag: 'chart' });

  /* ==========================================================================
   * 【R6】次级微细节与风动生机
   *   1) 星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）点缀营地、观象架、长椅与桥头
   *   2) 3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner，低矮不挡视野）
   *   3) 自然地表散落微细节（H.createGroundScatterCluster：星蓝落瓣/碎雪砾/观测草图/枯叶苔藓）
   * ========================================================================== */

  // 6.1 柔和星光草丛与冰蓝花簇
  const midFoliageSpecs = [
    { x: 3.92, z: -2.28, variant: 'flowerbed', style: 'frostBloom', w: 1.25, h: 0.56, d: 0.85, layers: 5, color: 0xdff4ff, seed: 121 },
    { x: -2.55, z: -2.35, variant: 'flowerbed', style: 'wisteria', w: 1.18, h: 0.54, d: 0.78, layers: 5, color: 0xd8ecff, seed: 122 },
    { x: -5.95, z: -2.26, variant: 'flowerbed', style: 'frostBloom', w: 1.15, h: 0.52, d: 0.72, layers: 5, color: 0xd8f3ff, seed: 123 },
    { x: -7.55, z: -2.22, variant: 'bush', style: 'frostBloom', w: 1.32, h: 0.68, d: 0.92, layers: 5, color: 0xd0edff, seed: 124 },
    { x: 13.85, z: -2.28, variant: 'bush', style: 'frostBloom', w: 1.48, h: 0.76, d: 1.02, layers: 6, color: 0xd8f2ff, seed: 125 },
  ];
  for (let i = 0; i < midFoliageSpecs.length; i++) {
    const mf = midFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: mf.variant,
      style: mf.style,
      width: mf.w,
      height: mf.h,
      depth: mf.d,
      layers: isSoftware ? Math.max(4, mf.layers - 1) : mf.layers,
      color: mf.color,
      swayAmp: 0.048,
      seed: mf.seed,
      withShadow: true,
    });
    cluster.position.set(mf.x, 0, mf.z);
    group.add(cluster);
    foliageItems.push(cluster);
  }

  // 6.2 3 面低矮风动北境毛毡营地小旗（高 1.48m，点缀营地、观象架与东坡边界）
  const stakeGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 1.48, 7));
  const stakeFinialGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  [
    { x: 4.02, z: -2.18, ry: -0.25, p: '#1658eb', a: '#fde68a', emblem: 'crystal' },
    { x: -2.68, z: -2.22, ry: 0.24, p: '#1e40af', a: '#bae6fd', emblem: 'fleur' },
    { x: 13.72, z: -2.02, ry: -0.32, p: '#2563eb', a: '#fde68a', emblem: 'crest' },
  ].forEach((ps, idx) => {
    const sg = new THREE.Group();
    sg.position.set(ps.x, 0, ps.z);
    sg.rotation.y = ps.ry;
    const pole = new THREE.Mesh(stakeGeo, walnutMat);
    pole.position.y = 0.74;
    const finial = new THREE.Mesh(stakeFinialGeo, brassMat);
    finial.position.y = 1.50;
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.40,
      height: 0.86,
      primaryColor: ps.p,
      accentColor: ps.a,
      emblem: ps.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 1.38, 0.06);
    sg.add(
      pole,
      finial,
      banner,
      H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.34 })
    );
    group.add(sg);
    pennantBanners.push({ banner, phase: idx * 1.45 });
  });

  // 6.3 自然地表散落微细节（星蓝落瓣 / 碎雪砾 / 观测草图羊皮纸 / 霜草苔藓与枯枝叶）
  const scatterSpecs = [
    // 星蓝落瓣散落于营地、观象架与长椅周围
    { x: 2.65, z: -1.48, opts: { type: 'petals', count: 22, width: 3.4, depth: 1.6, scale: 0.96, color: 0xdbeafe, seed: 211 } },
    { x: -1.35, z: -1.52, opts: { type: 'petals', count: 20, width: 3.2, depth: 1.5, scale: 0.96, color: 0xe0f2fe, seed: 212 } },
    { x: -5.15, z: -1.58, opts: { type: 'petals', count: 18, radius: 1.75, scale: 0.92, color: 0xc7d2fe, seed: 213 } },
    // 观测草图羊皮纸页（轻落于观象架干燥草缘）
    { x: -0.68, z: -1.62, opts: { type: 'papers', count: 5, radius: 0.78, scale: 0.84, color: 0x1658eb, y: 0.025, seed: 221 } },
    // 溪岸与矮石栏边碎雪砾与鹅卵石
    { x: 0.4, z: -2.46, opts: { type: 'pebbles', count: 26, width: 12.0, depth: 0.44, scale: 0.78, color: 0x8ea4be, seed: 231 } },
    { x: 9.8, z: -2.44, opts: { type: 'pebbles', count: 22, width: 9.2, depth: 0.44, scale: 0.76, color: 0x8ea4be, seed: 232 } },
    { x: -9.5, z: 3.32, opts: { type: 'snow', count: 10, width: 7.5, depth: 0.75, scale: 0.48, color: 0xeaf4ff, seed: 241 } },
    { x: 9.8, z: 3.32, opts: { type: 'snow', count: 10, width: 7.5, depth: 0.75, scale: 0.48, color: 0xeaf4ff, seed: 242 } },
    // 枯松枝落叶与草甸苔藓点缀
    { x: 5.4, z: 2.05, opts: { type: 'leaves', count: 18, width: 6.8, depth: 1.05, scale: 0.82, color: 0xa5c8e8, seed: 251 } },
    { x: -6.4, z: 2.10, opts: { type: 'moss', count: 14, width: 6.2, depth: 0.95, scale: 0.85, color: 0x2d6a5e, seed: 261 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【R8】新增 2 处原著第三卷《萤尾羊》轻小说细腻口吻 [E] 微交互
   *   1. glow_camp_kettle @ (2.75, -1.26)  r=1.45 （距领头羊 3.20m、距迎风石台 2.83m）
   *   2. glow_star_chart  @ (-1.15, -1.32) r=1.45 （距牧笛木桩 2.68m、距领头羊 3.06m）
   * ========================================================================== */
  const fxState = {
    campBurstTimer: 0,
    campBurstTotal: 4.5,
    campLineIdx: 0,
    chartBurstTimer: 0,
    chartBurstTotal: 4.2,
    chartLineIdx: 0,
  };

  const campKettleLines = [
    '铸铁壶嘴里慢慢吐出一缕白气，壶身被炭火烘得微烫。刚才跟着羊群跑得太急，这会儿捧着热茶杯，才发觉指尖早就被夜露沾凉了。',
    '瓷盘边摆着两只杯子。霁岚总说夜里睡不着就坐在廊下等困意自己来，可真吹了半宿原野的风，她端起热茶时眼睛都眯成了一条缝。',
    '毡垫上的旧本子夹着几根晒干的苜蓿草——大概是阿蓿落下的。她说那只最瘦的萤尾羊一梦见好吃的，尾巴就会亮得像提灯，害得整圈羊都睡不着。',
    '炭火噼啪响了一声，茶面映出一点细碎的星光。不用算计明天的账，也不用摆出公爵家千金的架子，只守着一壶热茶看星星，好像也不坏。',
  ];

  const starChartLines = [
    '羊皮纸上密密麻麻描着山坡等高线，红墨水圈出一条弯弯曲曲的八字星轨。落款处画了只圆滚滚的羊头，旁边批注：「圈门务必反复推三下」。',
    '凑近黄铜目镜望过去，漫天星子几乎要从镜片里满出来。地平线尽头泛着淡青的极光，风从北风堡那边吹过来，带着一点雪融后的清气。',
    '画框里的夜色笔触很软，银蓝草坡顺着风势起伏。回想刚才伏在羊背上冲上坡顶的那阵风——耳边什么多余的念头都没留下，只剩铃铛声和笑声。',
    '铜星盘在指尖轻轻转过半圈，小铃铛随之低低一响。数羊的任务虽然只给了可怜的一点经验，但今夜这片星海，大概够我记很久了。',
  ];

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropMarker(2.75, -1.26, 0xffcf7a);
  addPropMarker(-1.15, -1.32, 0x93c5fd);

  const interactables = [
    {
      id: 'glow_camp_kettle',
      label: '拨旺铁壶炭火 · 斟一杯星夜热茶',
      prompt: '按 [E] 掀开野营铸铁壶 · 倒一杯温热的春夜红茶',
      x: 2.75,
      z: -1.26,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.campBurstTimer = fxState.campBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf7a, intensity: 4.2, x: 2.75, y: 1.25, z: -2.02 });

        const msg = campKettleLines[fxState.campLineIdx % campKettleLines.length];
        fxState.campLineIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'glow_star_chart',
      label: '端详萤尾羊星图 · 借望远镜仰望银河',
      prompt: '按 [E] 细看手绘萤尾羊星图 · 调整黄铜望远镜',
      x: -1.15,
      z: -1.32,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chartBurstTimer = fxState.chartBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: -1.25, y: 1.75, z: -2.08 });

        const msg = starChartLines[fxState.chartLineIdx % starChartLines.length];
        fxState.chartLineIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【R7】每帧动态呼吸更新 — 单调递增 steamClock、零每帧 GC 分配
   * ========================================================================== */
  let steamClock = 0;
  let astrolabeClock = 0;
  // 预分配复用 env 对象，杜绝 update 热循环中 Object.assign 产生每帧垃圾
  const flutterEnv = { windStrength: 0.35 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 双焦点交互脉冲衰减
    let campBoost = 0;
    if (fxState.campBurstTimer > 0) {
      fxState.campBurstTimer = Math.max(0, fxState.campBurstTimer - safeDt);
      campBoost = Math.sin((1 - fxState.campBurstTimer / fxState.campBurstTotal) * Math.PI);
    }
    let chartBoost = 0;
    if (fxState.chartBurstTimer > 0) {
      fxState.chartBurstTimer = Math.max(0, fxState.chartBurstTimer - safeDt);
      chartBoost = Math.sin((1 - fxState.chartBurstTimer / fxState.chartBurstTotal) * Math.PI);
    }

    // 3. 雨天木材与石面轻微湿润反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 野营炉火柔化多瓣余烬呼吸 + 铸铁壶轻摆 + 单调时钟飘渺白气
    const hearthLevel = 0.72 + dusk * 0.35 + night * 0.65 + campBoost * 0.85;
    const hearthPulse = 0.90 + 0.10 * Math.sin(elapsed * 6.4) + 0.04 * Math.cos(elapsed * 13.2);
    coalMat.emissiveIntensity = hearthLevel * 1.45 * hearthPulse;
    emberLogMat.emissiveIntensity = hearthLevel * 0.68 * hearthPulse;
    hearthPoolMat.opacity = Math.min(0.68, (0.24 + hearthLevel * 0.18 + rain * 0.08) * hearthPulse);

    for (let i = 0; i < hearthFlames.length; i++) {
      const hf = hearthFlames[i];
      const sway = Math.sin(elapsed * 7.8 + hf.phase) * 0.026;
      const lift = Math.sin(elapsed * 9.6 + hf.phase * 1.4) * 0.035;
      hf.sprite.position.x = hf.baseX + sway + wind * 0.03;
      hf.sprite.position.y = hf.baseY + lift + campBoost * 0.05;
      const sy = (0.38 + (hf.idx % 3) * 0.08) * (0.88 + 0.20 * Math.sin(elapsed * 8.4 + hf.phase)) * (1.0 + campBoost * 0.35);
      hf.sprite.scale.set(0.24 + campBoost * 0.06, sy, 1);
    }
    for (let i = 0; i < flamePetalMats.length; i++) {
      flamePetalMats[i].opacity = Math.min(0.92, (0.52 + night * 0.24 + campBoost * 0.24 - i * 0.06) * hearthPulse);
    }

    // 铁壶随微风和煮沸微颤
    kettlePivot.rotation.z = Math.sin(elapsed * (1.6 + wind * 1.8)) * (0.018 + wind * 0.025);
    kettlePivot.rotation.x = Math.cos(elapsed * 1.3) * 0.012;

    steamClock += safeDt * (1.0 + campBoost * 1.15);
    for (let i = 0; i < kettleSteamWisps.length; i++) {
      const sw = kettleSteamWisps[i];
      const cycle = (steamClock * 0.42 + sw.phase) % 1.0;
      sw.sprite.position.x = 0.28 + Math.sin(steamClock * 2.2 + i * 1.7) * 0.045 + cycle * (0.06 + wind * 0.14);
      sw.sprite.position.y = 0.24 + cycle * 0.56;
      sw.sprite.position.z = Math.cos(steamClock * 1.8 + i) * 0.035;
      const wSc = 0.10 + cycle * 0.22;
      sw.sprite.scale.set(wSc, wSc * 1.35, 1);
      sw.mat.opacity = Math.sin(cycle * Math.PI) * (0.24 + campBoost * 0.18 + night * 0.06);
    }

    // 5. 茶具热气（复用单调 steamClock）、旧书书签微动、星夜画框顶灯与星盘仪旋转
    campTeaSet.update(steamClock);
    campBooks.update(elapsed);
    auroraPainting.update(elapsed, safeEnv);
    if (auroraPainting.lampMat && chartBoost > 0.02) {
      auroraPainting.lampMat.emissiveIntensity += chartBoost * 1.45;
    }

    astrolabeClock += safeDt * (1.0 + chartBoost * 3.4);
    astroRingA.rotation.y = astrolabeClock * 0.55;
    astroRingB.rotation.x = astrolabeClock * 0.82;
    astroRingC.rotation.z = -astrolabeClock * 1.05;
    astroStarMat.emissiveIntensity = (0.95 + night * 0.65 + chartBoost * 1.15) * (0.90 + 0.10 * Math.sin(elapsed * 3.8));
    scopeHead.rotation.x = 0.44 + Math.sin(elapsed * 0.7) * 0.025 + chartBoost * 0.08;

    // 6. 两盏车床雕花提灯柱烛芯呼吸 + 地面暖琥珀光晕池
    const nightWarm = 0.34 + dusk * 0.65 + night * 1.02;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'camp' ? campBoost : cl.tag === 'chart' ? chartBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.12 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.18) * breath
      );
    }

    // 7. 花簇、风动毛毡营地小旗、地表落瓣/纸页与交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const penStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < pennantBanners.length; i++) {
      pennantBanners[i].banner.sway(elapsed + pennantBanners[i].phase, penStrength);
    }

    flutterEnv.windStrength = (campBoost > 0.05 || chartBoost > 0.05) ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    pennantBanners.length = 0;
    interactMarkers.length = 0;
    hearthFlames.length = 0;
    kettleSteamWisps.length = 0;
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
