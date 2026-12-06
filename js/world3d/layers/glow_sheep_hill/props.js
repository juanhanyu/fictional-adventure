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
 * 手绘「萤尾羊迁徙星图」复古暖米白羊皮纸观测图卷 CanvasTexture（安全兜底 typeof document !== 'undefined'，由 tracker.tex 管理）
 * 彻底摒弃黑屏白条与双圆怪脸，呈现温润制图师羊皮纸 + 深靛墨线等高线 + 八字星轨 + 古典罗盘玫瑰
 */
function createSheepMigrationChartTex(THREE, tracker, H) {
  const c = makeSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 温润手绘暖米白羊皮纸底色（柔和纸张渐变 + 边缘做旧茶晕）
  const bg = ctx.createLinearGradient(0, 0, 512, 384);
  bg.addColorStop(0.0, '#f3e7ce');
  bg.addColorStop(0.48, '#f7eedb');
  bg.addColorStop(0.52, '#efe0c2');
  bg.addColorStop(1.0, '#ead8b5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // 纸张边缘茶色暗角与微弱纤维纹
  const vig = ctx.createRadialGradient(256, 192, 110, 256, 192, 315);
  vig.addColorStop(0.0, 'rgba(255, 250, 238, 0.0)');
  vig.addColorStop(0.76, 'rgba(176, 142, 92, 0.12)');
  vig.addColorStop(1.0, 'rgba(128, 94, 54, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 384);

  for (let y = 10; y < 376; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(138, 108, 72, 0.045)' : 'rgba(255, 252, 244, 0.05)';
    ctx.fillRect(10, y, 492, 1.5);
  }

  // 翻开手稿中央装订折痕阴影（双页观测图卷感）
  const crease = ctx.createLinearGradient(240, 0, 272, 0);
  crease.addColorStop(0.0, 'rgba(120, 88, 52, 0.0)');
  crease.addColorStop(0.45, 'rgba(102, 74, 42, 0.22)');
  crease.addColorStop(0.55, 'rgba(255, 250, 238, 0.16)');
  crease.addColorStop(1.0, 'rgba(120, 88, 52, 0.0)');
  ctx.fillStyle = crease;
  ctx.fillRect(240, 0, 32, 384);

  // 2. 古典深靛与古铜双线图框
  ctx.strokeStyle = '#334e70';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 480, 352);
  ctx.strokeStyle = 'rgba(146, 106, 56, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(24, 24, 464, 336);

  // 3. 左页：深靛墨线北境星河山丘等高线地形图与溪流曲带
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.42)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    const rx = 86 - k * 14;
    const ry = 54 - k * 9;
    ctx.beginPath();
    ctx.ellipse(134 + k * 4, 178 - k * 3, rx, ry, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.34)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.ellipse(98, 256, 52 - k * 14, 28 - k * 7, 0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 蜿蜒浅溪双墨线（淡青水彩浅染）
  ctx.strokeStyle = 'rgba(56, 124, 168, 0.34)';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(34, 292);
  ctx.bezierCurveTo(106, 266, 168, 314, 236, 282);
  ctx.stroke();
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(34, 292);
  ctx.bezierCurveTo(106, 266, 168, 314, 236, 282);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 4. 右页：深靛经纬天球星轨仪 + 赭红金八字萤尾羊迁徙星轨
  const rcx = 372;
  const rcy = 188;
  ctx.strokeStyle = 'rgba(30, 58, 95, 0.32)';
  ctx.lineWidth = 1.2;
  [92, 66, 38].forEach((r) => {
    ctx.beginPath();
    ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(rcx + Math.cos(a) * 16, rcy + Math.sin(a) * 16);
    ctx.lineTo(rcx + Math.cos(a) * 96, rcy + Math.sin(a) * 96);
    ctx.stroke();
  }

  // 赭红古墨绘制八字迁徙星轨（清晰雅致）
  ctx.strokeStyle = '#9c3d28';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const px = rcx + Math.sin(a) * 76;
    const py = rcy + Math.sin(a * 2) * 34;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 8 枚纤巧四角墨金星标
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = rcx + Math.sin(a) * 76;
    const sy = rcy + Math.sin(a * 2) * 34;
    ctx.fillStyle = i === 0 ? '#1d4ed8' : '#b47824';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const rad = k % 2 === 0 ? 6.5 : 2.2;
      const x = sx + Math.cos(ka) * rad;
      const y = sy + Math.sin(ka) * rad;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 左下角精致古罗盘玫瑰
  const cmx = 76;
  const cmy = 322;
  ctx.strokeStyle = '#244166';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cmx, cmy, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#244166';
  ctx.beginPath();
  ctx.moveTo(cmx, cmy - 22);
  ctx.lineTo(cmx + 5, cmy);
  ctx.lineTo(cmx, cmy + 22);
  ctx.lineTo(cmx - 5, cmy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a66b28';
  ctx.beginPath();
  ctx.moveTo(cmx - 20, cmy);
  ctx.lineTo(cmx, cmy - 4);
  ctx.lineTo(cmx + 20, cmy);
  ctx.lineTo(cmx, cmy + 4);
  ctx.closePath();
  ctx.fill();

  // 5. 提瓦特/枫丹风纯矢量异世界花体星图页眉与观测手记（零汉字/英文字母）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 136, 56, 178, {
      size: 16, color: '#1e3554', accentColor: '#b47824', align: 'center', seed: 7101, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 372, 56, 178, {
      size: 16, color: '#1e3554', accentColor: '#b47824', align: 'center', seed: 7102, density: 0.78, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 136, 80, 152, {
      size: 10, color: '#6c5338', accentColor: '#a66b28', align: 'center', seed: 7103, density: 0.74,
    });
    H.drawFantasyScript(ctx, 372, 80, 152, {
      size: 10, color: '#6c5338', accentColor: '#a66b28', align: 'center', seed: 7104, density: 0.74,
    });
    H.drawFantasyScript(ctx, 274, 306, 206, {
      size: 11, color: '#33465c', accentColor: '#244166', align: 'left', seed: 7105, density: 0.84,
    });
    H.drawFantasyScript(ctx, 274, 330, 192, {
      size: 11, color: '#8b3a24', accentColor: '#a66b28', align: 'left', seed: 7106, density: 0.80,
    });
  }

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
    color: 0x353b47,
    emissive: new THREE.Color(0x6e2e0c),
    emissiveIntensity: 0.28,
    bumpMap: ironBump,
    bumpScale: 0.020,
    roughness: 0.44,
    metalness: 0.72,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c570,
    emissive: new THREE.Color(0x5c3c12),
    emissiveIntensity: 0.14,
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
    color: 0xc8cfd8,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.20,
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

  // 可逆清理落在篝火（半径 1.25m）与矮茶桌（半径 1.20m）内的水草/草甸实例（dispose 时 100% 复原）
  const grassRestorers = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpM = new THREE.Matrix4();
    const tmpW = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const hideM = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -12, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0, 0, 0)
    );
    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.count) return;
      const isTargetGrass =
        obj.name === 'glow_sheep_bank_reeds' ||
        (obj.parent && obj.parent.userData && obj.parent.userData.isWildflowerMeadow) ||
        (obj.userData && obj.userData.isWildflowerMeadow);
      if (!isTargetGrass) return;
      const saved = [];
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpM);
        tmpW.multiplyMatrices(obj.matrixWorld, tmpM);
        tmpP.setFromMatrixPosition(tmpW);
        if (Math.hypot(tmpP.x - 2.26, tmpP.z + 1.24) < 1.25 || Math.hypot(tmpP.x - 0.78, tmpP.z + 1.29) < 1.20) {
          saved.push({ idx: i, mat: tmpM.clone() });
          obj.setMatrixAt(i, hideM);
        }
      }
      if (saved.length > 0) {
        obj.instanceMatrix.needsUpdate = true;
        grassRestorers.push(() => {
          for (let k = 0; k < saved.length; k++) obj.setMatrixAt(saved[k].idx, saved[k].mat);
          obj.instanceMatrix.needsUpdate = true;
        });
      }
    });
  }

  /* ==========================================================================
   * 【R5 视觉焦点 ①】野营铁壶暖灯与热茶小景（x: +2.26, z: -1.24, rotY: -0.08）
   *   整体迁至平坦干燥开阔草地：三脚架篝火与围石圈彻底远离水岸斜坡、水草与东侧圆石台；
   *   蓝白格子桌布矮茶桌（连同茶具/书本）前移至 (0.78, -1.29)，距河岸木栅栏留出 >= 1.09m 净空过道！
   * ========================================================================== */
  const campGroup = new THREE.Group();
  campGroup.name = 'glow_sheep_camp_kettle_vignette';
  campGroup.position.set(2.26, 0, -1.24);
  campGroup.rotation.y = -0.08;
  group.add(campGroup);

  // 整体营地接地接触阴影
  const campBaseAo = H.createContactShadowDecal(tracker, { w: 2.85, d: 1.75, opacity: 0.36 });
  campBaseAo.position.set(-0.45, 0.011, -0.04);
  campGroup.add(campBaseAo);

  // 1.1 石砌炭火灶环 + 柔化多瓣暖橙余烬炉火（坐落平坦开阔草地 2.26, -1.24，严禁硬圆锥火焰、严禁 PointLight！）
  const hearthGroup = new THREE.Group();
  hearthGroup.name = 'glow_sheep_camp_hearth';
  hearthGroup.position.set(0.0, 0, 0.0);
  campGroup.add(hearthGroup);

  // 焦炭灰床底座
  const ashBed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a1f1c,
      emissive: new THREE.Color(0x6b2208),
      emissiveIntensity: 0.36,
      roughness: 0.94,
    }))
  );
  ashBed.position.y = 0.025;
  hearthGroup.add(ashBed);

  // 10 颗圆润溪岸围石（正面偏低微敞方便看清暖橙柴火余烬）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.115, 1));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const r = 0.45 + (i % 2) * 0.032;
    const st = new THREE.Mesh(rockGeo, hearthStoneMat);
    const frontLow = Math.sin(a) > 0.35 ? 0.68 : 1.0;
    st.position.set(Math.cos(a) * r, 0.068 * frontLow, Math.sin(a) * r);
    st.scale.set(1.18, (0.68 + (i % 3) * 0.09) * frontLow, 0.94);
    st.rotation.y = a + 0.4;
    hearthGroup.add(st);
  }

  // 【P1-2 篝火分层】清晰显露深炭色交叉柴木骨架 + 暗红炽炭 + 多层尖状琥珀金-橘红火舌（彻底告别白糊光晕！）
  const emberLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221510,
    emissive: new THREE.Color(0xb8380a),
    emissiveIntensity: 0.22,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.18,
  }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.62, 9));
  const hearthLogSpecs = [
    // 3 根底层交叉炭木 + 2 根微倾搭架柴木，在火焰下方清晰露出炭黑木纹骨架
    { x: 0.02, y: 0.088, z: 0.01, rx: Math.PI * 0.47, ry: 0.28, rz: 0.10, sx: 1.0, sy: 1.04 },
    { x: -0.02, y: 0.108, z: -0.02, rx: Math.PI * 0.46, ry: 1.38, rz: -0.14, sx: 0.96, sy: 1.00 },
    { x: 0.03, y: 0.122, z: 0.03, rx: Math.PI * 0.45, ry: 2.42, rz: 0.16, sx: 0.94, sy: 0.96 },
    { x: -0.05, y: 0.165, z: 0.04, rx: Math.PI * 0.34, ry: 0.85, rz: -0.22, sx: 0.84, sy: 0.88 },
    { x: 0.05, y: 0.170, z: -0.04, rx: Math.PI * 0.33, ry: -0.92, rz: 0.20, sx: 0.82, sy: 0.86 },
  ];
  for (let i = 0; i < hearthLogSpecs.length; i++) {
    const ls = hearthLogSpecs[i];
    const lg = new THREE.Mesh(logGeo, emberLogMat);
    lg.name = `hearth_charred_log_${i}`;
    lg.position.set(ls.x, ls.y, ls.z);
    lg.rotation.set(ls.rx, ls.ry, ls.rz);
    lg.scale.set(ls.sx, ls.sy, ls.sx);
    lg.castShadow = true;
    hearthGroup.add(lg);
  }

  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b180a,
    emissive: new THREE.Color(0xe6530c),
    emissiveIntensity: 0.54,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.18;
    const cr = i === 0 ? 0.02 : (0.11 + (i % 2) * 0.075);
    const coal = new THREE.Mesh(coalGeo, coalMat);
    coal.position.set(Math.cos(a) * cr, 0.068, Math.sin(a) * cr);
    coal.scale.set(1.16, 0.62, 0.94);
    hearthGroup.add(coal);
  }

  // 多层尖状雕塑火舌网格（NormalBlending 控曝防白糊，外橘红 → 中琥珀橙 → 内蜜金尖焰，3 圈交错立体）
  function buildPointedFlameTongueGeo(width, height, curveBow) {
    const geo = new THREE.PlaneGeometry(width, height, 4, 10);
    geo.translate(0, height * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const v = THREE.MathUtils.clamp(y / height, 0, 1);
      // 底部饱满收束、中腹微鼓、上端拉出纤细尖状火舌轮廓
      const taper = Math.sin(Math.pow(v, 0.55) * Math.PI) * (1.0 - 0.52 * v * v);
      pos.setX(i, pos.getX(i) * Math.max(0.04, taper));
      // 柔和弧面鼓曲增强立体层次
      const bend = Math.sin(v * Math.PI) * curveBow;
      pos.setZ(i, pos.getZ(i) + bend);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  function createFlameTongueMat(baseHex, midHex, tipHex, phase, opacity) {
    return tracker.mat(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uWind: { value: 0.32 },
        uBoost: { value: 0.0 },
        uOpacity: { value: opacity },
        uColorBase: { value: new THREE.Color(baseHex) },
        uColorMid: { value: new THREE.Color(midHex) },
        uColorTip: { value: new THREE.Color(tipHex) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        uniform float uBoost;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float tipFlex = h * h;
          float waveA = sin(uTime * 7.6 + uPhase + h * 5.2) * 0.032;
          float waveB = cos(uTime * 11.4 + uPhase * 1.7 + h * 7.8) * 0.014;
          p.x += (waveA + waveB + uWind * 0.045) * tipFlex;
          p.z += sin(uTime * 6.2 + uPhase * 1.3 + h * 4.4) * 0.022 * tipFlex;
          p.y *= (0.94 + 0.12 * sin(uTime * 8.4 + uPhase) + uBoost * 0.24);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uColorBase;
        uniform vec3 uColorMid;
        uniform vec3 uColorTip;
        varying vec2 vUv;
        void main() {
          float y = clamp(vUv.y, 0.0, 1.0);
          float sway = sin(uTime * 8.2 + uPhase + y * 6.5) * 0.09 * y;
          float x = (vUv.x - 0.5) * 2.0 + sway;
          // 锐利尖状火焰轮廓（带轻微双舌跃动锯齿）
          float lick = 0.08 * sin(y * 12.0 - uTime * 9.5 + uPhase) * smoothstep(0.25, 0.85, y);
          float halfW = (1.0 - pow(y, 1.18)) * sin(pow(y, 0.42) * 3.14159) + lick;
          float edge = 1.0 - smoothstep(max(0.02, halfW * 0.56), max(0.05, halfW * 1.04), abs(x));
          float bottomFade = smoothstep(0.0, 0.14, y);
          float topSharp = 1.0 - smoothstep(0.76, 1.0, y);
          float alpha = edge * bottomFade * topSharp * uOpacity;
          if (alpha < 0.02) discard;

          float core = 1.0 - smoothstep(0.0, max(0.08, halfW * 0.58), abs(x));
          vec3 col = mix(uColorBase, uColorMid, smoothstep(0.08, 0.58, y));
          col = mix(col, uColorTip, smoothstep(0.36, 0.88, y) * 0.65 + core * (1.0 - y * 0.55) * 0.45);
          // 严控上限杜绝过曝死白
          col = clamp(col, vec3(0.0), vec3(1.12, 0.84, 0.36));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    }));
  }

  const hearthFlameSpecs = [
    // 外层 4 瓣深橘红尖舌
    { tier: 'outer', x: -0.095, y: 0.14, z: 0.055, ry: 0.25, w: 0.16, h: 0.38, bow: 0.026, base: 0xbf2806, mid: 0xea580c, tip: 0xf59e24, phase: 0.2, op: 0.86 },
    { tier: 'outer', x: 0.098, y: 0.14, z: 0.042, ry: -0.45, w: 0.15, h: 0.36, bow: 0.024, base: 0xc22b08, mid: 0xef6110, tip: 0xf6a428, phase: 1.5, op: 0.85 },
    { tier: 'outer', x: 0.024, y: 0.15, z: -0.088, ry: 1.38, w: 0.17, h: 0.41, bow: 0.028, base: 0xb82406, mid: 0xe6530a, tip: 0xf59b22, phase: 2.8, op: 0.84 },
    { tier: 'outer', x: -0.032, y: 0.14, z: 0.094, ry: -1.18, w: 0.15, h: 0.35, bow: 0.022, base: 0xc42d08, mid: 0xee5f12, tip: 0xf6a32a, phase: 4.1, op: 0.84 },
    // 中层 3 瓣琥珀橙跃焰
    { tier: 'mid', x: -0.048, y: 0.16, z: 0.018, ry: 0.68, w: 0.14, h: 0.48, bow: 0.020, base: 0xe34c0b, mid: 0xf58418, tip: 0xf8c342, phase: 0.9, op: 0.88 },
    { tier: 'mid', x: 0.052, y: 0.16, z: -0.022, ry: -0.78, w: 0.135, h: 0.46, bow: 0.018, base: 0xe8530c, mid: 0xf68c1c, tip: 0xf9ca4c, phase: 2.3, op: 0.88 },
    { tier: 'mid', x: 0.004, y: 0.17, z: 0.044, ry: 2.12, w: 0.145, h: 0.50, bow: 0.022, base: 0xdf480a, mid: 0xf48216, tip: 0xf8c240, phase: 3.7, op: 0.87 },
    // 内芯 2 瓣纤细蜜金心火（温润琥珀金，严禁白糊！）
    { tier: 'inner', x: -0.014, y: 0.18, z: -0.008, ry: 0.18, w: 0.105, h: 0.39, bow: 0.012, base: 0xf27d16, mid: 0xf7b632, tip: 0xfde286, phase: 1.1, op: 0.86 },
    { tier: 'inner', x: 0.018, y: 0.18, z: 0.012, ry: 1.66, w: 0.098, h: 0.36, bow: 0.012, base: 0xf38218, mid: 0xf8bc38, tip: 0xfde690, phase: 3.2, op: 0.85 },
  ];
  const hearthFlames = [];
  for (let i = 0; i < hearthFlameSpecs.length; i++) {
    const fs = hearthFlameSpecs[i];
    const fGeo = buildPointedFlameTongueGeo(fs.w, fs.h, fs.bow);
    const fMat = createFlameTongueMat(fs.base, fs.mid, fs.tip, fs.phase, fs.op);
    const fMesh = new THREE.Mesh(fGeo, fMat);
    fMesh.name = `hearth_flame_tongue_${i}`;
    fMesh.position.set(fs.x, fs.y, fs.z);
    fMesh.rotation.y = fs.ry;
    fMesh.renderOrder = fs.tier === 'inner' ? 6 : (fs.tier === 'mid' ? 5 : 4);
    hearthGroup.add(fMesh);
    hearthFlames.push({ mesh: fMesh, mat: fMat, baseOp: fs.op, phase: fs.phase, tier: fs.tier });
  }

  // 极克制的低透明暖橙火心柔晕（<= 0.18，绝不遮挡炭木与尖火舌轮廓）
  const hearthHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xff8a24,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthHalo = new THREE.Sprite(hearthHaloMat);
  hearthHalo.name = 'hearth_soft_ambient_halo';
  hearthHalo.position.set(0, 0.28, 0);
  hearthHalo.scale.set(0.42, 0.38, 1);
  hearthGroup.add(hearthHalo);

  // 6 粒升腾琥珀火星微光
  const hearthSparks = [];
  for (let i = 0; i < 6; i++) {
    const spkMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: i % 2 === 0 ? 0xffb84a : 0xff7e22,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const spk = new THREE.Sprite(spkMat);
    spk.scale.set(0.034, 0.034, 1);
    hearthGroup.add(spk);
    hearthSparks.push({ sprite: spk, mat: spkMat, phase: i / 6, angle: i * 1.15 });
  }

  // 炉火地面暖橙反光池（零 PointLight 开销，克制通透烘托炭灶）
  const hearthPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xe87b22,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthPool = new THREE.Mesh(poolGeo, hearthPoolMat);
  hearthPool.position.set(0, 0.018, 0);
  hearthPool.scale.set(1.36, 1, 1.36);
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

  // 1.3 营地右侧偏后车床雕花提灯柱（让出炉火正面视野，严格 withLight: false 守预算！）
  const campLantern = H.createCarvedLanternPost(tracker, {
    height: 1.96,
    style: 'curved',
    color: 0xffc86b,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.88,
  });
  campLantern.position.set(0.96, 0, -0.46);
  campLantern.rotation.y = Math.PI - 0.34;
  campGroup.add(campLantern);

  const campLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const campLanternPool = new THREE.Mesh(poolGeo, campLanternPoolMat);
  campLanternPool.position.set(0.68, 0.015, -0.22);
  campGroup.add(campLanternPool);
  carvedLanterns.push({ post: campLantern, poolMat: campLanternPoolMat, phase: 0.4, tag: 'camp' });

  // 【P0-4 彻底废除实心积木箱】重构为四条雕刻斜撑木腿 + 倒角拼板桌面 + 垂边刺绣桌布的 3A 野餐矮茶几
  // 书本与双人雪瓷茶具均直接挂入桌面局部坐标系（y = 0.444），彻底杜绝与箱体或炉灶围石穿模！
  const warmCrateWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x623e27,
    emissive: new THREE.Color(0x4a2008),
    emissiveIntensity: 0.16,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.016,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.24,
  }));
  const warmCrateTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x916341,
    emissive: new THREE.Color(0x52260a),
    emissiveIntensity: 0.15,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.26,
  }));

  // 垂边桌布程序化纹理（雪瓷亚麻底 + 皇家蓝织边 + 香槟金绣纹，控曝不泛白）
  const runnerTex = tracker.tex((() => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#d7e0ec';
      ctx.fillRect(0, 0, 256, 256);
      // 细腻亚麻织纹
      ctx.fillStyle = 'rgba(130, 148, 174, 0.16)';
      for (let i = 0; i < 256; i += 4) {
        ctx.fillRect(i, 0, 1, 256);
        ctx.fillRect(0, i, 256, 1);
      }
      // 两侧皇家蓝竖织边与香槟金细镶边
      ctx.fillStyle = '#1e429f';
      ctx.fillRect(10, 0, 14, 256);
      ctx.fillRect(232, 0, 14, 256);
      ctx.fillStyle = '#d6b25c';
      ctx.fillRect(26, 0, 4, 256);
      ctx.fillRect(226, 0, 4, 256);
      // 前后垂边皇室蓝+金纹下摆
      ctx.fillStyle = '#1e429f';
      ctx.fillRect(0, 12, 256, 16);
      ctx.fillRect(0, 228, 256, 16);
      ctx.fillStyle = '#d8b662';
      ctx.fillRect(0, 30, 256, 5);
      ctx.fillRect(0, 221, 256, 5);
      // 金色菱形星芒绣点
      ctx.fillStyle = '#e4c77b';
      for (let x = 44; x <= 212; x += 28) {
        for (const y of [20, 236]) {
          ctx.beginPath();
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x + 5, y);
          ctx.lineTo(x, y + 5);
          ctx.lineTo(x - 5, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  })());
  const tableRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: runnerTex,
    emissive: new THREE.Color(0x3a200c),
    emissiveIntensity: 0.10,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  }));

  const picnicTableGroup = new THREE.Group();
  picnicTableGroup.name = 'glow_sheep_picnic_tea_table';
  // 沿前景草地方向前移 +0.64m（世界坐标约 0.78, 0, -1.29），四腿稳落平地且距河岸黑色木栅栏 z=-2.75 保持 >= 1.09m 净空过道
  picnicTableGroup.position.set(-1.48, 0, 0.06);
  picnicTableGroup.rotation.y = 0.12;
  const tableW = 1.12;
  const tableD = 0.70;
  const tableTopY = 0.440;
  picnicTableGroup.userData = {
    tableType: 'four_legged_picnic_table',
    legCount: 4,
    topY: tableTopY,
    width: tableW,
    depth: tableD,
  };
  campGroup.add(picnicTableGroup);

  // 1.4.1 四条车床雕刻斜撑木腿 + 底部铜套脚 + 斜拉木撑 + 横撑（下空通透，绝非实心箱！）
  const tableLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.019, 0.0),
    new THREE.Vector2(0.021, 0.045),
    new THREE.Vector2(0.018, 0.058),
    new THREE.Vector2(0.024, 0.24),
    new THREE.Vector2(0.030, 0.29),
    new THREE.Vector2(0.024, 0.32),
    new THREE.Vector2(0.028, 0.365),
    new THREE.Vector2(0.031, 0.412),
    new THREE.Vector2(0.002, 0.412),
  ];
  const tableLegGeo = tracker.geo(new THREE.LatheGeometry(tableLegProfile, 12));
  const footFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.0215, 0.020, 0.042, 10));
  const braceGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.028, 0.20));
  const legCorners = [
    { sx: -1, sz: -1, x: -0.43, z: -0.24 },
    { sx: 1, sz: -1, x: 0.43, z: -0.24 },
    { sx: -1, sz: 1, x: -0.43, z: 0.24 },
    { sx: 1, sz: 1, x: 0.43, z: 0.24 },
  ];
  for (let i = 0; i < legCorners.length; i++) {
    const lc = legCorners[i];
    const legWrap = new THREE.Group();
    legWrap.name = `picnic_table_leg_${i}`;
    // 脚尖外撇微斜支撑，底端严格贴地 y = 0
    legWrap.position.set(lc.x + lc.sx * 0.028, 0, lc.z + lc.sz * 0.022);
    legWrap.rotation.z = lc.sx * 0.075;
    legWrap.rotation.x = -lc.sz * 0.065;

    const legMesh = new THREE.Mesh(tableLegGeo, warmCrateWoodMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    const ferrule = new THREE.Mesh(footFerruleGeo, brassMat);
    ferrule.position.y = 0.021;
    legWrap.add(legMesh, ferrule);
    picnicTableGroup.add(legWrap);

    // 雕刻斜撑木托（连接腿身与桌面围裙梁）
    const braceX = new THREE.Mesh(braceGeo, warmCrateWoodMat);
    braceX.position.set(lc.x - lc.sx * 0.075, 0.325, lc.z);
    braceX.rotation.y = Math.PI * 0.5;
    braceX.rotation.x = -lc.sx * 0.64;
    braceX.castShadow = true;
    picnicTableGroup.add(braceX);

    // 独立桌腿接地微影
    const footAo = H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.46, y: 0.012 });
    footAo.position.set(lc.x + lc.sx * 0.028, 0.012, lc.z + lc.sz * 0.022);
    picnicTableGroup.add(footAo);
  }

  // 左右侧拉横撑 + 中央纵向穿榫拉杆
  const sideStretcherGeo = tracker.geo(new THREE.BoxGeometry(0.026, 0.030, 0.50));
  for (const sx of [-1, 1]) {
    const st = new THREE.Mesh(sideStretcherGeo, warmCrateWoodMat);
    st.position.set(sx * 0.445, 0.135, 0);
    st.castShadow = true;
    picnicTableGroup.add(st);
  }
  const centerTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.89, 0.028, 0.032)), warmCrateWoodMat);
  centerTie.position.set(0, 0.135, 0);
  centerTie.castShadow = true;
  picnicTableGroup.add(centerTie);

  // 桌面下围裙框架（4 根镶边梁，中空通透）
  const apronLongGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.044, 0.028));
  const apronShortGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.044, 0.52));
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(apronLongGeo, warmCrateWoodMat);
    rail.position.set(0, 0.382, sz * 0.245);
    rail.castShadow = true;
    picnicTableGroup.add(rail);
  }
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(apronShortGeo, warmCrateWoodMat);
    rail.position.set(sx * 0.445, 0.382, 0);
    rail.castShadow = true;
    picnicTableGroup.add(rail);
  }

  // 1.4.2 四块倒角雪松拼板桌面（ExtrudeGeometry 真实倒角木沿，精准顶面 y = 0.440）
  const plankCount = 4;
  const plankGap = 0.008;
  const plankD = (tableD - plankGap * (plankCount - 1)) / plankCount; // ~0.169m
  const plankShape = new THREE.Shape();
  const pwHalf = tableW * 0.5 - 0.007;
  const pdHalf = plankD * 0.5 - 0.007;
  plankShape.moveTo(-pwHalf, -pdHalf);
  plankShape.lineTo(pwHalf, -pdHalf);
  plankShape.lineTo(pwHalf, pdHalf);
  plankShape.lineTo(-pwHalf, pdHalf);
  plankShape.closePath();
  const bevelPlankGeo = tracker.geo(new THREE.ExtrudeGeometry(plankShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
  }));
  bevelPlankGeo.rotateX(-Math.PI * 0.5);
  // rotateX(-PI/2) 后局部 y ∈ [-0.007, +0.029]，顶面偏移 +0.029 → 置于 y = tableTopY - 0.029 即可精准平齐 0.440
  for (let p = 0; p < plankCount; p++) {
    const pz = -tableD * 0.5 + plankD * 0.5 + p * (plankD + plankGap);
    const plank = new THREE.Mesh(bevelPlankGeo, warmCrateTopMat);
    plank.name = `picnic_table_plank_${p}`;
    plank.position.set(0, tableTopY - 0.029, pz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    picnicTableGroup.add(plank);
  }

  // 四角黄铜雕花护角扣件
  const claspGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.012, 0.056));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const clasp = new THREE.Mesh(claspGeo, brassMat);
      clasp.position.set(sx * (tableW * 0.5 - 0.032), tableTopY - 0.003, sz * (tableD * 0.5 - 0.032));
      picnicTableGroup.add(clasp);
    }
  }

  // 1.4.3 精致垂边刺绣亚麻桌旗（贴合顶面 y = 0.442 并在前后桌沿优雅下垂 11.5cm，带柔波折痕）
  const runnerGeo = (() => {
    const rW = 0.88;
    const flatHalfD = tableD * 0.5 + 0.004;
    const dropLen = 0.115;
    const segX = 16;
    const segZ = 24;
    const g = new THREE.PlaneGeometry(rW, (flatHalfD + dropLen) * 2, segX, segZ);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const s = pos.getY(i); // 沿纵向展开坐标 ∈ [-(flatHalfD+dropLen), +(flatHalfD+dropLen)]
      const absS = Math.abs(s);
      const sgn = s < 0 ? -1 : 1;
      let wy = tableTopY + 0.002;
      let wz = s;
      if (absS > flatHalfD) {
        const over = absS - flatHalfD;
        // 桌沿处柔和弧度过渡再自然垂坠并附带织物褶皱波
        const bend = Math.min(over, 0.024);
        const hang = Math.max(0, over - 0.024);
        const fold = Math.sin(x * 22.0 + sgn * 0.8) * 0.007 * (over / dropLen);
        const scallop = Math.cos(x * 16.0) * 0.006 * (over / dropLen);
        wz = sgn * (flatHalfD + Math.sin((bend / 0.024) * Math.PI * 0.5) * 0.012 + fold);
        wy = tableTopY + 0.002 - (1.0 - Math.cos((bend / 0.024) * Math.PI * 0.5)) * 0.012 - hang + scallop;
      }
      pos.setXYZ(i, x, wy, wz);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const tableRunner = new THREE.Mesh(runnerGeo, tableRunnerMat);
  tableRunner.name = 'picnic_table_draped_runner';
  tableRunner.castShadow = true;
  tableRunner.receiveShadow = true;
  picnicTableGroup.add(tableRunner);

  // 桌下柔和宽幅地面投影
  picnicTableGroup.add(H.createContactShadowDecal(tracker, { w: 1.32, d: 0.90, opacity: 0.30, shape: 'rect', y: 0.010 }));

  // 1.4.4 雪瓷双人热茶具精准坐落于右侧桌面（0 穿模、0 悬空、与书堆间距 >= 12cm）
  const campTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: false,
    cups: 2,
    laceDoily: false,
    withSteam: true,
    porcelainColor: 0xf4f0e8,
    goldColor: 0xe3be68,
    accentBlue: 0x1658eb,
  });
  campTeaSet.name = 'glow_sheep_camp_tea_set';
  campTeaSet.position.set(0.34, tableTopY + 0.004, 0.01);
  campTeaSet.rotation.y = 0.06;
  picnicTableGroup.add(campTeaSet);

  // 1.4.5 翻开的星夜观测笔记本堆精准坐落于左侧桌面（openLayout: 'top', leaning: 0，彻底消除穿入桌箱/石块穿模！）
  const campBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.62,
    seed: 29,
    withShadow: false,
  });
  campBooks.name = 'glow_sheep_camp_books';
  campBooks.position.set(-0.26, tableTopY + 0.004, -0.01);
  campBooks.rotation.y = -0.12;
  picnicTableGroup.add(campBooks);
  const booksTopAo = H.createContactShadowDecal(tracker, { w: 0.38, d: 0.36, opacity: 0.28, y: tableTopY + 0.0032 });
  booksTopAo.position.set(-0.26, tableTopY + 0.0032, -0.01);
  picnicTableGroup.add(booksTopAo);

  // 火堆旁卷起的北境乳白羊毛毡垫（与篝火围石圈与东侧圆石台均保持清晰净空）
  const rolledMat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.50, 12)), feltCreamMat);
  rolledMat.rotation.z = Math.PI * 0.5;
  rolledMat.rotation.y = 0.42;
  rolledMat.position.set(0.66, 0.088, 0.28);
  const matTieL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.091, 0.009, 6, 14)), brassMat);
  matTieL.position.set(0.52, 0.088, 0.34);
  matTieL.rotation.y = Math.PI * 0.5 + 0.42;
  const matTieR = matTieL.clone();
  matTieR.position.set(0.80, 0.088, 0.22);
  campGroup.add(rolledMat, matTieL, matTieR);

  /* ==========================================================================
   * 【R5 视觉焦点 ②】东坡腰高黄铜观星讲台、星盘仪与折射望远镜（迁至东景 x: +8.85, z: -1.72, rotY: -0.24）
   *   彻底清空主角身后中轴 x ∈ [-2.5, +1.5] 银河溪流主视野！摒弃 1.7m 高黑色展板墙，
   *   改雕为腰高（<= 1.12m）胡桃木黄铜倾斜星图讲台 + 旋转三环黄铜星盘仪 + 三脚折射望远镜
   * ========================================================================== */
  const obsGroup = new THREE.Group();
  obsGroup.name = 'glow_sheep_observatory_vignette';
  obsGroup.position.set(8.85, 0, -1.72);
  obsGroup.rotation.y = -0.24;
  group.add(obsGroup);

  obsGroup.add(H.createContactShadowDecal(tracker, { w: 2.35, d: 1.32, opacity: 0.40, shape: 'oval' }));

  // 2.1 胡桃木复古画架观星讲台（按 1.65m 希尔维亚精准校准至 ~0.88m 案台高度，lecternCapital 顶缘止于 0.72m，零穿板！）
  const lecternGroup = new THREE.Group();
  obsGroup.add(lecternGroup);

  // 双阶八角青石脚座 + 车床胡桃木立柱 + 黄铜装饰领环（顶缘严格止于 y = 0.72）
  const lecternPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.11, 8)), hearthStoneMat);
  lecternPlinth.position.y = 0.055;
  lecternPlinth.receiveShadow = true;
  const lecternPlinthMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.23, 0.06, 8)), cedarMat);
  lecternPlinthMid.position.y = 0.135;
  const lecternBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.013, 6, 16)), brassMat);
  lecternBaseRing.rotation.x = Math.PI * 0.5;
  lecternBaseRing.position.y = 0.168;
  const lecternShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.115, 0.48, 12)), walnutMat);
  lecternShaft.position.y = 0.40;
  lecternShaft.castShadow = true;
  const lecternMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.014, 6, 16)), brassMat);
  lecternMidRing.rotation.x = Math.PI * 0.5;
  lecternMidRing.position.y = 0.44;
  const lecternCapital = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.082, 0.09, 10)), cedarMat);
  lecternCapital.position.y = 0.675; // 顶缘严格为 y = 0.72
  // 细巧黄铜转轴颈从柱顶 0.72 衔接至画架背面枢轴，绝不触碰前版面
  const lecternNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.040, 0.060, 0.15, 8)), brassMat);
  lecternNeck.position.set(0, 0.78, -0.04);
  lecternGroup.add(lecternPlinth, lecternPlinthMid, lecternBaseRing, lecternShaft, lecternMidRing, lecternCapital, lecternNeck);

  // 倾斜胡桃木复古画架与翻开暖米白羊皮纸观测图卷（deskPivot.y = 0.88，前端书挡 ~0.75m，中心 ~0.88m，零穿板！）
  const deskPivot = new THREE.Group();
  deskPivot.position.set(0, 0.88, 0.03);
  deskPivot.rotation.x = -0.52;
  lecternGroup.add(deskPivot);

  // 2 根对称黄铜卷草背撑严格挂入 deskPivot 背面（全程 z <= -0.055，物理零穿出前板！）
  [-0.24, 0.24].forEach((bx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * 0.35, -0.18, -0.14),
      new THREE.Vector3(bx * 0.78, -0.08, -0.095),
      new THREE.Vector3(bx, 0.12, -0.055),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 8, 0.012, 6, false)), brassMat);
    deskPivot.add(brace);
  });
  const backBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.032)), walnutMat);
  backBar.position.set(0, 0.0, -0.052);
  deskPivot.add(backBar);

  // 温润胡桃木复古画架背板 + 雕花木框四边 + 底部横木书挡
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.70, 0.048)), walnutMat);
  deskBoard.castShadow = true;
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.044, 0.066)), cedarMat);
  frameTop.position.set(0, 0.34, 0.008);
  const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.048, 0.105)), cedarMat);
  frameBot.position.set(0, -0.34, 0.032);
  const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.70, 0.066)), cedarMat);
  frameL.position.set(-0.48, 0, 0.008);
  const frameR = frameL.clone();
  frameR.position.x = 0.48;
  deskPivot.add(deskBoard, frameTop, frameBot, frameL, frameR);

  // 四角黄铜小护角
  [[-0.47, 0.33], [0.47, 0.33], [-0.47, -0.33], [0.47, -0.33]].forEach(([cx, cy]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.072)), brassMat);
    corner.position.set(cx, cy, 0.01);
    deskPivot.add(corner);
  });

  // 翻开的暖米白羊皮纸观测图卷（略带自然拱曲与两侧细木卷轴，彻底告别电子黑屏！）
  const chartTex = createSheepMigrationChartTex(THREE, tracker, H);
  const chartGeo = tracker.geo((() => {
    const gMap = new THREE.PlaneGeometry(0.84, 0.58, 12, 4);
    const p = gMap.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const u = Math.abs(lx) / 0.42; // 0 在中缝，1 在外侧页边
      const arch = Math.sin(u * Math.PI) * 0.018;
      p.setZ(i, arch);
    }
    p.needsUpdate = true;
    gMap.computeVertexNormals();
    return gMap;
  })());
  const chartPlane = new THREE.Mesh(
    chartGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chartTex,
      color: 0xfbf5e6,
      emissive: new THREE.Color(0xcab288),
      emissiveIntensity: 0.08,
      roughness: 0.78,
      metalness: 0.02,
    }))
  );
  chartPlane.position.set(0, 0.005, 0.032);
  deskPivot.add(chartPlane);

  // 左右精致卷轴木轴杆与铜端头
  [-0.43, 0.43].forEach((rx) => {
    const roller = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.60, 8)), cedarMat);
    roller.position.set(rx, 0.005, 0.036);
    const capT = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 7, 7)), brassMat);
    capT.position.set(rx, 0.315, 0.036);
    const capB = capT.clone();
    capB.position.y = -0.305;
    deskPivot.add(roller, capT, capB);
  });

  // 讲台书挡右下角安放一只小巧铜牧羊手铃（精简移除冗余星盘台，保留原著阿蓿铜铃彩蛋）
  const handBell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.056, 10)), brassMat);
  handBell.position.set(0.36, -0.30, 0.056);
  handBell.rotation.x = 0.52;
  const bellHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.009, 0.052, 6)), walnutMat);
  bellHandle.position.set(0.36, -0.255, 0.082);
  bellHandle.rotation.x = 0.52;
  deskPivot.add(handBell, bellHandle);

  // 讲台顶缘小巧黄铜阅读灯条（无 PointLight，柔和暖光照亮羊皮纸图卷）
  const lecternLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.85,
    roughness: 0.22,
  }));
  const lampHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 0.38, 8)), brassMat);
  lampHood.rotation.z = Math.PI * 0.5;
  lampHood.position.set(0, 0.37, 0.095);
  const lampBulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.32, 8)), lecternLampMat);
  lampBulb.rotation.z = Math.PI * 0.5;
  lampBulb.position.set(0, 0.355, 0.088);
  [-0.14, 0.14].forEach((lx) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 6)), brassMat);
    stem.rotation.x = Math.PI * 0.5;
    stem.position.set(lx, 0.37, 0.048);
    deskPivot.add(stem);
  });
  deskPivot.add(lampHood, lampBulb);

  // 2.2 观星讲台右侧：黄铜三脚架折射望远镜（微微仰望银河，左侧冗余 astrolabeStand 已清除减负！）
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(0.92, 0, 0.14);
  scopeGroup.rotation.y = -0.28;
  obsGroup.add(scopeGroup);

  scopeGroup.add(H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.34 }));

  const tripLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.022, 1.08, 8));
  const tripFootGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.055, 8));
  const spreaderStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(tripLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.18, 0.50, Math.sin(a) * 0.18);
    leg.lookAt(0, 1.00, 0);
    leg.rotateX(Math.PI * 0.5);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tripFootGeo, brassMat);
    foot.position.set(Math.cos(a) * 0.34, 0.028, Math.sin(a) * 0.34);
    const strut = new THREE.Mesh(spreaderStrutGeo, brassMat);
    strut.position.set(Math.cos(a) * 0.11, 0.42, Math.sin(a) * 0.11);
    strut.rotation.z = Math.PI * 0.5;
    strut.rotation.y = -a;
    scopeGroup.add(leg, foot, strut);
  }
  const spreaderRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 6, 16)), brassMat);
  spreaderRing.rotation.x = Math.PI * 0.5;
  spreaderRing.position.y = 0.42;
  const mountHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.068, 0.12, 12)), brassMat);
  mountHub.position.y = 1.00;
  // 赤道仪 U 型黄铜托叉 + 刻度赤纬圆环
  const forkBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.026, 0.06)), brassMat);
  forkBase.position.y = 1.07;
  [-0.072, 0.072].forEach((fx) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.12, 0.048)), brassMat);
    arm.position.set(fx, 1.12, 0);
    scopeGroup.add(arm);
  });
  const decCircle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.008, 6, 20)), copperMat);
  decCircle.rotation.y = Math.PI * 0.5;
  decCircle.position.set(-0.088, 1.16, 0);
  scopeGroup.add(spreaderRing, mountHub, forkBase, decCircle);

  // 仰望星空的黄铜折射望远镜镜筒（LatheGeometry 阶梯铜筒 + 冰蓝物镜 + 寻星镜 + 调焦铜轮）
  const scopeHead = new THREE.Group();
  scopeHead.position.set(0, 1.16, 0);
  scopeHead.rotation.x = 0.44;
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

  const focusAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.095, 6)), brassMat);
  focusAxle.rotation.z = Math.PI * 0.5;
  focusAxle.position.set(0, -0.028, 0.24);
  const focusWheelL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12)), copperMat);
  focusWheelL.rotation.z = Math.PI * 0.5;
  focusWheelL.position.set(-0.048, -0.028, 0.24);
  const focusWheelR = focusWheelL.clone();
  focusWheelR.position.x = 0.048;

  scopeHead.add(scopeTube, leatherGrip, frontLens, finderTube, focusAxle, focusWheelL, focusWheelR);

  // 东观星讲台外侧精致雕花提灯柱（随讲台东迁至 x ≈ 10.1，严格 withLight: false！）
  const obsLantern = H.createCarvedLanternPost(tracker, {
    height: 2.02,
    style: 'curved',
    color: 0xffd27d,
    ironColor: 0x1e2636,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.86,
  });
  obsLantern.position.set(1.26, 0, -0.28);
  obsLantern.rotation.y = Math.PI - 0.36;
  obsGroup.add(obsLantern);

  const obsLanternPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obsLanternPool = new THREE.Mesh(poolGeo, obsLanternPoolMat);
  obsLanternPool.position.set(0.88, 0.015, -0.02);
  obsGroup.add(obsLanternPool);
  carvedLanterns.push({ post: obsLantern, poolMat: obsLanternPoolMat, phase: 2.1, tag: 'chart' });

  /* ==========================================================================
   * 【R6】次级微细节与风动生机
   *   1) 星光草丛与冰蓝花簇（H.createLayeredFoliageCluster）点缀营地、观象架、长椅与桥头
   *   2) 3 面风动北境毛毡营地小旗（H.createDrapedFabricBanner，低矮不挡视野）
   *   3) 自然地表散落微细节（H.createGroundScatterCluster：星蓝落瓣/碎雪砾/观测草图/枯叶苔藓）
   * ========================================================================== */

  // 6.1 柔和低矮春夜草丛与野花簇（退出中轴 x ∈ [-2.5, +1.5] 与木桥口，柔和青绿色绝无荧光蓝块！）
  const midFoliageSpecs = [
    { x: 4.18, z: -2.32, variant: 'flowerbed', style: 'oak', w: 1.05, h: 0.38, d: 0.72, layers: 4, color: 0x548c7a, seed: 121 },
    { x: 7.45, z: -2.28, variant: 'flowerbed', style: 'birch', w: 1.08, h: 0.40, d: 0.72, layers: 4, color: 0x629684, seed: 122 },
    { x: 10.35, z: -2.26, variant: 'flowerbed', style: 'oak', w: 1.05, h: 0.38, d: 0.70, layers: 4, color: 0x568d7b, seed: 123 },
    { x: -8.65, z: -2.32, variant: 'flowerbed', style: 'birch', w: 1.08, h: 0.42, d: 0.74, layers: 4, color: 0x5d9282, seed: 124 },
    { x: 14.85, z: -2.32, variant: 'flowerbed', style: 'oak', w: 1.15, h: 0.44, d: 0.78, layers: 4, color: 0x548a78, seed: 125 },
  ];
  for (let i = 0; i < midFoliageSpecs.length; i++) {
    const mf = midFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: mf.variant,
      style: mf.style,
      width: mf.w,
      height: mf.h,
      depth: mf.d,
      layers: isSoftware ? Math.max(3, mf.layers - 1) : mf.layers,
      color: mf.color,
      swayAmp: 0.044,
      seed: mf.seed,
      withShadow: true,
    });
    cluster.position.set(mf.x, 0, mf.z);
    group.add(cluster);
    foliageItems.push(cluster);
  }

  // 6.2 远东缘 1 面低矮风动北境毛毡小旗（拉开距东提灯与草丛间距 + 补齐石基座、铜箍与横挑连杆零浮空！）
  const stakeBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.078, 0.108, 0.14, 8));
  const stakeGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.034, 1.44, 8));
  const stakeFinialGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  const stakeBracketGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.085, 6));
  stakeBracketGeo.rotateX(Math.PI * 0.5);
  [
    { x: 14.32, z: -2.08, ry: -0.32, p: '#2563eb', a: '#fde68a', emblem: 'crest' },
  ].forEach((ps, idx) => {
    const sg = new THREE.Group();
    sg.position.set(ps.x, 0, ps.z);
    sg.rotation.y = ps.ry;
    const baseStone = new THREE.Mesh(stakeBaseGeo, hearthStoneMat);
    baseStone.position.y = 0.06;
    const pole = new THREE.Mesh(stakeGeo, walnutMat);
    pole.position.y = 0.74;
    pole.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.34;
    const standOffArm = new THREE.Mesh(stakeBracketGeo, brassMat);
    standOffArm.position.set(0, 1.34, 0.036);
    const finial = new THREE.Mesh(stakeFinialGeo, brassMat);
    finial.position.y = 1.48;
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.36,
      height: 0.78,
      primaryColor: ps.p,
      accentColor: ps.a,
      emblem: ps.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(0, 1.34, 0.065);
    sg.add(
      baseStone,
      pole,
      collar,
      standOffArm,
      finial,
      banner,
      H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.34 })
    );
    group.add(sg);
    pennantBanners.push({ banner, phase: idx * 1.45 });
  });

  // 6.3 自然春夜地表贴地散落微细节（彻底清除飘浮白菱形纸片/白瓣与草地黑硬币圆饼 moss，仅保留细腻溪岸卵石与贴地柔绿落叶）
  const scatterSpecs = [
    // 溪岸鹅卵石微砾
    { x: 0.4, z: -2.44, opts: { type: 'pebbles', count: 22, width: 11.0, depth: 0.36, scale: 0.72, color: 0x7a8a9c, seed: 231 } },
    { x: 9.8, z: -2.44, opts: { type: 'pebbles', count: 18, width: 8.4, depth: 0.36, scale: 0.70, color: 0x7a8a9c, seed: 232 } },
    // 贴地柔绿小叶点缀（绝不浮空吹起）
    { x: 5.4, z: 2.05, opts: { type: 'leaves', count: 14, width: 6.4, depth: 0.95, scale: 0.68, color: 0x5c9480, y: 0.008, seed: 251 } },
    { x: -7.8, z: 2.05, opts: { type: 'leaves', count: 14, width: 6.0, depth: 0.90, scale: 0.68, color: 0x5c9480, y: 0.008, seed: 252 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【R8】2 处原著第三卷《萤尾羊》轻小说细腻口吻 [E] 微交互（保留完整 ID 与钩子！）
   *   1. glow_camp_kettle @ (2.75, -1.26)  r=1.45 （距领头羊 3.20m、距迎风石台 2.83m）
   *   2. glow_star_chart  @ (8.85, -1.02)  r=1.35 （距迎风石台 3.38m、距风车绞盘 2.38m，零冲突！）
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
    '星图讲台边夜露微凉，银蓝草坡顺着风势起伏。回想刚才伏在羊背上冲上坡顶的那阵风——耳边什么多余的念头都没留下，只剩铃铛声和笑声。',
    '铜星盘在指尖轻轻转过半圈，小铃铛随之低低一响。数羊的任务虽然只给了可怜的一点经验，但今夜这片星海，大概够我记很久了。',
  ];

  function addPropMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.22, showIdleGem: false });
    mk.group.position.set(x, 0, z);
    if (mk.gem) mk.gem.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z });
  }
  addPropMarker(2.26, -0.58, 0xffcf7a);
  addPropMarker(8.85, -1.02, 0x93c5fd);

  const interactables = [
    {
      id: 'glow_camp_kettle',
      label: '拨旺铁壶炭火 · 斟一杯星夜热茶',
      prompt: '按 [E] 掀开野营铸铁壶 · 倒一杯温热的春夜红茶',
      x: 2.26,
      z: -0.58,
      radius: 1.50,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.campBurstTimer = fxState.campBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf7a, intensity: 4.2, x: 2.26, y: 1.25, z: -1.24 });

        const msg = campKettleLines[fxState.campLineIdx % campKettleLines.length];
        fxState.campLineIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'glow_star_chart',
      label: '端详萤尾羊星图 · 借望远镜仰望银河',
      prompt: '按 [E] 细看手绘萤尾羊星图 · 调整黄铜望远镜',
      x: 8.85,
      z: -1.02,
      radius: 1.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chartBurstTimer = fxState.chartBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: 8.85, y: 1.35, z: -1.72 });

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
  // 贴地散落物严禁浮空吹起（避免出现空中硬边散落片）
  const flutterEnv = { windStrength: 0.0 };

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

    // 4. 【P1-2】野营炉火尖状多层火舌跃动 + 炭木清晰层次 + 升腾火星 + 单调时钟飘渺白气
    const hearthLevel = 0.72 + dusk * 0.28 + night * 0.52 + campBoost * 0.65;
    const hearthPulse = 0.92 + 0.08 * Math.sin(elapsed * 6.4) + 0.03 * Math.cos(elapsed * 13.2);
    coalMat.emissiveIntensity = Math.min(0.86, (0.42 + hearthLevel * 0.22) * hearthPulse);
    emberLogMat.emissiveIntensity = Math.min(0.44, (0.16 + hearthLevel * 0.14) * hearthPulse);
    castIronMat.emissiveIntensity = (0.16 + hearthLevel * 0.10) * hearthPulse;
    warmCrateWoodMat.emissiveIntensity = (0.11 + hearthLevel * 0.06) * hearthPulse;
    warmCrateTopMat.emissiveIntensity = (0.10 + hearthLevel * 0.06) * hearthPulse;
    hearthPoolMat.opacity = Math.min(0.38, (0.16 + hearthLevel * 0.11 + rain * 0.04) * hearthPulse);
    hearthHaloMat.opacity = Math.min(0.18, (0.09 + hearthLevel * 0.04) * hearthPulse);

    for (let i = 0; i < hearthFlames.length; i++) {
      const hf = hearthFlames[i];
      const u = hf.mat.uniforms;
      u.uTime.value = elapsed;
      u.uWind.value = wind;
      u.uBoost.value = campBoost;
      u.uOpacity.value = Math.min(0.92, hf.baseOp * (0.90 + 0.10 * Math.sin(elapsed * 7.2 + hf.phase) + campBoost * 0.12));
    }

    // 铁壶随微风和煮沸微颤
    kettlePivot.rotation.z = Math.sin(elapsed * (1.6 + wind * 1.8)) * (0.018 + wind * 0.025);
    kettlePivot.rotation.x = Math.cos(elapsed * 1.3) * 0.012;

    steamClock += safeDt * (1.0 + campBoost * 1.15);
    for (let i = 0; i < hearthSparks.length; i++) {
      const hs = hearthSparks[i];
      const cy = (steamClock * 0.55 + hs.phase) % 1.0;
      const rad = 0.05 + cy * 0.11;
      hs.sprite.position.set(
        Math.cos(hs.angle + cy * 2.2) * rad + wind * cy * 0.12,
        0.22 + cy * 0.62,
        Math.sin(hs.angle + cy * 2.2) * rad
      );
      const sc = 0.022 + (1.0 - cy) * 0.020;
      hs.sprite.scale.set(sc, sc, 1);
      hs.mat.opacity = Math.sin(cy * Math.PI) * (0.58 + campBoost * 0.25);
    }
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

    // 5. 茶具热气（复用单调 steamClock）、旧书书签微动、讲台阅读灯与望远镜微仰
    campTeaSet.update(steamClock);
    campBooks.update(elapsed);
    lecternLampMat.emissiveIntensity = Math.min(1.26, (0.66 + night * 0.32 + chartBoost * 0.30) * (0.94 + 0.06 * Math.sin(elapsed * 4.2)));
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

    // 7. 花簇、风动毛毡小旗、贴地散落物与近显远隐交互地标更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const penStrength = 0.45 + wind * 1.5;
    for (let i = 0; i < pennantBanners.length; i++) {
      pennantBanners[i].banner.sway(elapsed + pennantBanners[i].phase, penStrength);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -1.2;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.45;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.7);
      const dist = Math.hypot(px - im.x, pz - im.z);
      const ringProx = THREE.MathUtils.clamp((3.4 - dist) / 1.6, 0, 1);
      if (im.mk.ring && im.mk.ring.material && im.mk.ring.material.uniforms && im.mk.ring.material.uniforms.uOpacity) {
        im.mk.ring.material.uniforms.uOpacity.value = 0.04 + ringProx * 0.22;
      }
      if (im.mk.gem) {
        const gemProx = THREE.MathUtils.clamp((2.1 - dist) / 0.9, 0, 1);
        im.mk.gem.visible = gemProx > 0.02;
        if (im.mk.gem.visible && im.mk.gem.material) {
          im.mk.gem.material.opacity = 0.36 * gemProx;
        }
      }
    }
  }

  function dispose() {
    for (let i = grassRestorers.length - 1; i >= 0; i--) {
      try { grassRestorers[i](); } catch (_) {}
    }
    grassRestorers.length = 0;
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    pennantBanners.length = 0;
    interactMarkers.length = 0;
    hearthFlames.length = 0;
    hearthSparks.length = 0;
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
