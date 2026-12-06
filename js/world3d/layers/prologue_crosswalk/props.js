/**
 * js/world3d/layers/prologue_crosswalk/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 细致物品景与原著感微交互层（Props Layer）
 *
 * 严格遵循零 import、零新增 PointLight、全器物配接触阴影（H.createContactShadowDecal）与双幕色彩隔离规范：
 *   1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与散落微湿笔记（x = 3.15, z = -2.90）
 *      多部件精雕帆布主袋、斜搭肩带、金属拉链扣与一枚淡蓝雪花挂饰 + H.createDetailedBookstack 摊开笔记与课本。
 *   2. R5 英雄级器物②：夏日教室窗边细节组与值日课表公告木架
 *      - 窗台现代校园玻璃茶杯与不锈钢保温杯 + 折叠素白手帕与风吹落的白槐花枝；
 *      - 教室窗间清爽原木铝合金校园公告课表板（1024×768 高对比清晰手写夏日课表）。
 *   3. R5 英雄级器物③：雨夜街角现代日式极简铝合金 LED 路灯与人行照明矮柱（零 PointLight）
 *      克制冷白雾晕映照雨夜人行道，100% 契合现代东京霓虹十字路口。
 *   4. R6 次级微细节与记忆烟火气：
 *      左半飘落白槐花瓣与散页（H.createGroundScatterCluster petals/papers）+ 窗外矮灌丛；
 *      右半湿落叶与碎石（leaves/pebbles）+ 街角湿润水泥花坛灌丛，并配柔和羽化奶油白槐花瓣微粒。
 *   5. R8 3 处克制清淡的原著感 [E] 微交互（全部严格位于 walkBounds 内且与既有出口/交互点间距 >= 3.0m）：
 *      - 「人行道旁遗落的深蓝书包」(3.25, -2.15)
 *      - 「窗台风里落下的白色槐花」(-3.85, -2.35)
 *      - 「教室墙上的夏日值日课表」(-8.45, -2.45)
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 程序化绘制：高清晰高对比现代中学夏日课表与值日公告栏 CanvasTexture（1024×768）
 */
function createSummerTimetableTexture(THREE, tracker) {
  const w = 1024;
  const h = 768;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 温润软木公告底板 + 细腻木颗粒纹理
  ctx.fillStyle = '#c59c6d';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const px = ((i * 397) % 1024);
    const py = ((i * 613) % 768);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 86, 44, 0.12)' : 'rgba(255, 240, 212, 0.10)';
    ctx.fillRect(px, py, 5, 3);
  }

  // 左侧主白纸：高二（三）班夏日课表（高对比大字排版）
  ctx.fillStyle = 'rgba(42, 26, 12, 0.18)';
  ctx.fillRect(42, 46, 588, 686);
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(34, 36, 588, 686);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 36, 588, 686);

  // 顶部深蓝校园标题横条
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(48, 50, 560, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('高二（三）班 · 夏日课表', 328, 90);

  // 表格线
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.5;
  for (let r = 0; r <= 6; r++) {
    const y = 152 + r * 80;
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(604, y);
    ctx.stroke();
  }
  [52, 138, 294, 449, 604].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 152);
    ctx.lineTo(x, 632);
    ctx.stroke();
  });

  // 表头淡蓝底色
  ctx.fillStyle = 'rgba(219, 234, 254, 0.72)';
  ctx.fillRect(54, 154, 548, 76);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText('节次', 95, 192);
  ctx.fillText('周三', 216, 192);
  ctx.fillText('周四', 372, 192);
  ctx.fillText('周五', 526, 192);

  const rows = [
    ['一', '语文', '外语', '语文'],
    ['二', '数学', '数学', '几何'],
    ['三', '物理', '历史', '外语'],
    ['四', '历史', '地理', '历史'],
    ['五', '自习', '体活', '值日'],
  ];
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  for (let i = 0; i < rows.length; i++) {
    const ry = 272 + i * 80;
    ctx.fillText(rows[i][0], 95, ry);
    ctx.fillText(rows[i][1], 216, ry);
    ctx.fillText(rows[i][2], 372, ry);
    ctx.fillStyle = i === 4 ? '#b91c1c' : '#1e293b';
    ctx.fillText(rows[i][3], 526, ry);
    ctx.fillStyle = '#1e293b';
  }
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 23px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('注：五月放学延迟十五分钟，离室关窗。', 54, 678);

  // 右上淡绿卡片：周五值日安排
  ctx.fillStyle = 'rgba(42, 26, 12, 0.16)';
  ctx.fillRect(662, 56, 332, 336);
  ctx.fillStyle = '#f0fdf4';
  ctx.fillRect(654, 46, 332, 336);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.strokeRect(654, 46, 332, 336);

  // 红色图钉
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(820, 72, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 32px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('周五值日安排', 820, 126);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 25px "Microsoft YaHei", sans-serif';
  ctx.fillText('• 擦黑板：林晚', 682, 188);
  ctx.fillText('• 窗台浇花：周宁', 682, 240);
  ctx.fillText('• 锁推拉窗：值日长', 682, 292);
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('窗外白槐花开了', 688, 346);

  // 右下暖黄便签：气象提醒
  ctx.fillStyle = 'rgba(42, 26, 12, 0.16)';
  ctx.fillRect(662, 424, 332, 304);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(654, 414, 332, 304);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.strokeRect(654, 414, 332, 304);
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(820, 440, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#713f12';
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('傍晚小记', 820, 492);
  ctx.font = 'bold 25px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('晚间多阵雨，回家', 820, 552);
  ctx.fillText('过青槐通记得带伞', 820, 598);
  ctx.fillStyle = '#3f6212';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('—— 五月下旬', 820, 666);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：柔和羽化奶油白洋槐花瓣透明贴图（消除生硬白色方块纸屑）
 */
function createLocustPetalTex(THREE, tracker) {
  const sz = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.clearRect(0, 0, sz, sz);

  c.save();
  c.translate(sz * 0.5, sz * 0.5);
  c.rotate(-0.22);
  const g = c.createRadialGradient(-4, -10, 4, 0, 2, 52);
  g.addColorStop(0.0, 'rgba(255, 255, 252, 0.98)');
  g.addColorStop(0.55, 'rgba(254, 250, 224, 0.92)');
  g.addColorStop(0.85, 'rgba(246, 238, 198, 0.55)');
  g.addColorStop(1.0, 'rgba(246, 238, 198, 0.0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -48);
  c.bezierCurveTo(36, -34, 42, 16, 12, 46);
  c.quadraticCurveTo(0, 54, -12, 46);
  c.bezierCurveTo(-42, 16, -36, -34, 0, -48);
  c.closePath();
  c.fill();

  // 柔和花瓣中心浅黄嫩脉
  c.strokeStyle = 'rgba(232, 220, 162, 0.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 42);
  c.quadraticCurveTo(2, 6, 0, -28);
  c.stroke();
  c.restore();

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建英雄级道具①：路缘遗落的深蓝帆布书包与淡蓝雪花小挂饰 + 旁侧微湿笔记课本
 */
function buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影（主书包 + 散落课本）
  const bagShadow = H.createContactShadowDecal(tracker, {
    w: 1.05,
    d: 0.86,
    opacity: 0.52,
    y: 0.008,
    color: 0x050912,
    shape: 'oval',
  });
  bagShadow.position.set(0.0, 0.008, 0.02);
  root.add(bagShadow);

  // --- 1. 多部件精雕立体深蓝帆布书包（微斜靠在湿润路缘） ---
  const bagGroup = new THREE.Group();
  bagGroup.rotation.set(0.18, 0.34, -0.22);
  bagGroup.position.set(0, 0.21, 0);
  root.add(bagGroup);

  // 书包主袋身 + 湿润深色底包边
  const mainBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 0.20)), mats.navyCanvas);
  const wetBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.47, 0.09, 0.21)), mats.navyCanvasWet);
  wetBottom.position.y = -0.145;
  // 圆润两侧滚边
  const sidePipeGeo = tracker.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.35, 10));
  [-0.22, 0.22].forEach((sx) => {
    const sideRoll = new THREE.Mesh(sidePipeGeo, mats.navyCanvas);
    sideRoll.position.set(sx, 0, 0);
    bagGroup.add(sideRoll);
  });
  // 顶盖翻盖 + 两条搭扣帆布带
  const topFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.065, 0.22)), mats.navyCanvas);
  topFlap.position.set(0, 0.175, 0.01);
  topFlap.rotation.x = 0.08;
  const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.15, 0.032)), mats.navyCanvas);
  frontLip.position.set(0, 0.10, 0.112);
  frontLip.rotation.x = -0.10;

  // 前拉链兜 + 金属拉链齿条与双拉头
  const frontPocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.17, 0.055)), mats.navyCanvasWet);
  frontPocket.position.set(0, -0.06, 0.115);
  const zipTrack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.016, 0.016)), mats.silverZip);
  zipTrack.position.set(0, 0.015, 0.145);
  const zipPullA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.042, 0.012)), mats.silverZip);
  zipPullA.position.set(-0.04, -0.005, 0.154);
  zipPullA.rotation.z = 0.22;
  const zipPullB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.038, 0.012)), mats.silverZip);
  zipPullB.position.set(0.05, -0.004, 0.154);
  zipPullB.rotation.z = -0.18;

  // 双金属扣环与顶部手提耳
  [-0.13, 0.13].forEach((bx) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.19, 0.018)), mats.strapTrim);
    strap.position.set(bx, 0.085, 0.125);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 0.038, 0.026)), mats.brassBuckle);
    buckle.position.set(bx, 0.015, 0.132);
    bagGroup.add(strap, buckle);
  });
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0.205, -0.01),
    new THREE.Vector3(-0.05, 0.275, -0.02),
    new THREE.Vector3(0.05, 0.275, -0.02),
    new THREE.Vector3(0.09, 0.205, -0.01),
  ]);
  const handleMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 12, 0.014, 6, false)), mats.strapTrim);

  bagGroup.add(mainBody, wetBottom, topFlap, frontLip, frontPocket, zipTrack, zipPullA, zipPullB, handleMesh);

  // 斜搭垂落在湿沥青上的两条帆布肩带（世界接地自然贴合）
  const strapCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.28, -0.06),
    new THREE.Vector3(-0.34, 0.14, 0.14),
    new THREE.Vector3(-0.38, 0.028, 0.34),
    new THREE.Vector3(-0.18, 0.022, 0.42),
  ]);
  const strapCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.26, -0.06),
    new THREE.Vector3(0.28, 0.10, -0.20),
    new THREE.Vector3(0.12, 0.024, -0.26),
  ]);
  root.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveL, 16, 0.022, 6, false)), mats.strapTrim),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveR, 12, 0.020, 6, false)), mats.strapTrim)
  );

  // 挂在书包右侧 D 环上的淡蓝雪花小挂饰（柔和冷冰蓝，轻小说式伏笔）
  const charmPivot = new THREE.Group();
  charmPivot.position.set(0.25, 0.05, 0.11);
  bagGroup.add(charmPivot);

  const dRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 12)), mats.silverZip);
  const chainLink = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 6)), mats.silverZip);
  chainLink.position.y = -0.035;

  const snowflakeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.48,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const flakeRig = new THREE.Group();
  flakeRig.position.y = -0.095;
  const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.013, 0.010));
  for (let k = 0; k < 3; k++) {
    const sp = new THREE.Mesh(spokeGeo, snowflakeMat);
    sp.rotation.z = (k / 3) * Math.PI;
    flakeRig.add(sp);
  }
  const flakeCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), snowflakeMat);
  flakeRig.add(flakeCore);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const charmHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93d5ff,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const charmHalo = new THREE.Sprite(charmHaloMat);
  charmHalo.position.y = -0.095;
  charmHalo.scale.set(0.32, 0.32, 1);
  charmPivot.add(dRing, chainLink, flakeRig, charmHalo);

  // --- 2. 旁侧微湿摊开的笔记本与散落精装课本（H.createDetailedBookstack） ---
  const booksAnchor = new THREE.Group();
  booksAnchor.position.set(0.56, 0.0, 0.10);
  booksAnchor.rotation.y = -0.42;
  root.add(booksAnchor);

  const booksShadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 0.82,
    opacity: 0.44,
    y: 0.008,
    color: 0x050912,
    shape: 'oval',
  });
  booksShadow.position.set(0.14, 0.008, 0.05);
  booksAnchor.add(booksShadow);

  const bookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 42,
    withShadow: false,
  });
  booksAnchor.add(bookstack);

  // 落在一旁的一支银蓝自动铅笔与微湿松页
  const looseSheet = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.22, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6edf4, roughness: 0.62, side: THREE.DoubleSide }))
  );
  looseSheet.rotation.set(-Math.PI * 0.5, 0, 0.35);
  looseSheet.position.set(0.26, 0.015, 0.34);
  const pencil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6)), mats.silverZip);
  pencil.rotation.set(Math.PI * 0.5, 0, 0.88);
  pencil.position.set(0.32, 0.018, 0.30);
  root.add(looseSheet, pencil);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightF = (env && env.nightFactor) || 0.85;

      charmPivot.rotation.z = Math.sin(elapsed * 2.3) * (0.07 + wind * 0.10 + inspectPulse * 0.24);
      flakeRig.rotation.y = elapsed * (0.85 + inspectPulse * 2.8);
      snowflakeMat.emissiveIntensity = 0.42 + nightF * 0.35 + inspectPulse * 1.15;
      charmHaloMat.opacity = Math.min(0.75, 0.20 + nightF * 0.14 + inspectPulse * 0.42);
      const hs = 0.28 + inspectPulse * 0.24 + 0.03 * Math.sin(elapsed * 3.1);
      charmHalo.scale.set(hs, hs, 1);

      looseSheet.rotation.x = -Math.PI * 0.5 + Math.sin(elapsed * 3.4) * (0.02 + inspectPulse * 0.08);
    },
  };
}

/**
 * 构建英雄级道具②-A：夏日教室窗台细节组（现代校园玻璃水杯与不锈钢保温杯 + 落下的白槐花枝）
 */
function buildWindowsillSummerSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 窗台简约浅木杯垫托盘（含接触阴影）
  const trayShadow = H.createContactShadowDecal(tracker, {
    w: 0.64,
    d: 0.36,
    opacity: 0.28,
    y: 0.004,
    color: 0x2a1b0e,
    shape: 'rect',
  });
  root.add(trayShadow);

  const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.018, 0.28)), mats.cedarWood);
  tray.position.y = 0.009;
  root.add(tray);

  // 现代校园淡冰蓝不锈钢保温杯（彻底告别欧式贵族瓷茶壶）
  const thermosGroup = new THREE.Group();
  thermosGroup.position.set(-0.11, 0.018, -0.02);
  const thermosBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbad9ef,
    roughness: 0.26,
    metalness: 0.42,
    clearcoat: 0.65,
  }));
  const steelTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.90,
  }));
  const rubberBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    metalness: 0.05,
  }));
  const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.014, 16)), rubberBaseMat);
  tBase.position.y = 0.007;
  const tBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.043, 0.044, 0.225, 18)), thermosBodyMat);
  tBody.position.y = 0.126;
  const tCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.041, 0.043, 0.018, 18)), steelTrimMat);
  tCollar.position.y = 0.246;
  const tCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.039, 0.041, 0.052, 18)), steelTrimMat);
  tCap.position.y = 0.280;
  const tLidTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.039, 0.008, 18)), thermosBodyMat);
  tLidTop.position.y = 0.308;
  thermosGroup.add(tBase, tBody, tCollar, tCap, tLidTop);
  root.add(thermosGroup);

  // 现代透明学校玻璃直筒茶杯（内盛微温淡琥珀麦茶 + 淡淡水汽）
  const tumblerGroup = new THREE.Group();
  tumblerGroup.position.set(0.11, 0.018, 0.01);
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  }));
  const teaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd99b43,
    emissive: new THREE.Color(0x9a5b12),
    emissiveIntensity: 0.16,
    roughness: 0.18,
    transparent: true,
    opacity: 0.84,
  }));
  const cupBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.034, 0.016, 16)), glassMat);
  cupBase.position.y = 0.008;
  const cupWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.036, 0.125, 18, 1, true)), glassMat);
  cupWall.position.y = 0.072;
  const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.003, 6, 18)), glassMat);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.y = 0.135;
  const teaLiquid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.037, 0.033, 0.074, 16)), teaMat);
  teaLiquid.position.y = 0.052;
  tumblerGroup.add(cupBase, cupWall, cupRim, teaLiquid);
  root.add(tumblerGroup);

  const steamTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const steamWisps = [];
  if (steamTex) {
    for (let s = 0; s < 3; s++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xfff8eb,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set(0.11 + (s - 1) * 0.015, 0.18 + s * 0.06, 0.01);
      sp.scale.set(0.08 + s * 0.02, 0.11 + s * 0.02, 1);
      root.add(sp);
      steamWisps.push({ sp, sm, phase: s * 2.1 });
    }
  }

  // 窗台旁侧：叠好的素白手帕与微风吹落的白色槐花嫩枝（位置相对 root 偏移 -0.68m）
  const blossomRoot = new THREE.Group();
  blossomRoot.position.set(-0.68, 0.0, 0.02);
  root.add(blossomRoot);

  const hankyShadow = H.createContactShadowDecal(tracker, {
    w: 0.36,
    d: 0.30,
    opacity: 0.24,
    y: 0.004,
    color: 0x2a1b0e,
    shape: 'rect',
  });
  const hanky = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.88 }))
  );
  hanky.position.y = 0.007;
  hanky.rotation.y = 0.16;
  blossomRoot.add(hankyShadow, hanky);

  const sprigRig = new THREE.Group();
  sprigRig.position.set(0, 0.016, 0);
  blossomRoot.add(sprigRig);

  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.006, 0.04),
    new THREE.Vector3(-0.02, 0.018, 0.01),
    new THREE.Vector3(0.08, 0.024, -0.02),
    new THREE.Vector3(0.15, 0.014, -0.05),
  ]);
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4d6b3c, roughness: 0.82 }));
  const twigMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigCurve, 12, 0.006, 5, false)), twigMat);
  sprigRig.add(twigMesh);

  // 9 朵奶油白槐花小花苞 + 4 枚嫩绿槐叶
  const floretMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef4,
    emissive: new THREE.Color(0xffe7a8),
    emissiveIntensity: 0.18,
    roughness: 0.56,
  }));
  const calyxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8d688, roughness: 0.72 }));
  const leafletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.64 }));
  const floretGeo = tracker.geo(new THREE.SphereGeometry(0.018, 7, 6));
  const calyxGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));
  const leafletGeo = tracker.geo(new THREE.SphereGeometry(0.022, 7, 5));

  const floretCoords = [
    [-0.04, 0.028, 0.03], [0.0, 0.034, 0.01], [0.03, 0.036, -0.01],
    [0.06, 0.034, 0.02], [0.08, 0.032, -0.03], [0.11, 0.028, -0.01],
    [0.13, 0.024, -0.04], [0.02, 0.026, -0.04], [-0.07, 0.020, 0.05],
  ];
  for (let i = 0; i < floretCoords.length; i++) {
    const [fx, fy, fz] = floretCoords[i];
    const fl = new THREE.Mesh(floretGeo, floretMat);
    fl.scale.set(1.25, 0.85, 0.92);
    fl.position.set(fx, fy, fz);
    const cal = new THREE.Mesh(calyxGeo, calyxMat);
    cal.position.set(fx - 0.01, fy - 0.006, fz);
    sprigRig.add(fl, cal);
  }
  const leafCoords = [
    [-0.09, 0.018, 0.01, 0.3], [-0.06, 0.016, 0.07, -0.4],
    [-0.02, 0.022, -0.04, 0.5], [0.05, 0.020, 0.06, -0.3],
  ];
  for (let i = 0; i < leafCoords.length; i++) {
    const [lx, ly, lz, ry] = leafCoords[i];
    const lf = new THREE.Mesh(leafletGeo, leafletMat);
    lf.scale.set(1.35, 0.24, 0.68);
    lf.rotation.y = ry;
    lf.position.set(lx, ly, lz);
    sprigRig.add(lf);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const sunGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sunGlint = new THREE.Sprite(sunGlintMat);
  sunGlint.position.set(0.02, 0.14, 0);
  sunGlint.scale.set(0.46, 0.46, 1);
  blossomRoot.add(sunGlint);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      for (let i = 0; i < steamWisps.length; i++) {
        const w = steamWisps[i];
        const cycle = ((elapsed * 0.42 + w.phase) % 1);
        w.sp.position.y = 0.16 + cycle * 0.22;
        w.sp.position.x = 0.11 + Math.sin(elapsed * 1.8 + w.phase) * 0.018;
        w.sm.opacity = Math.sin(cycle * Math.PI) * 0.18;
      }
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const pulse = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;

      sprigRig.position.y = 0.016 + pulse * 0.045;
      sprigRig.rotation.z = Math.sin(elapsed * 2.8) * (0.025 + wind * 0.04 + pulse * 0.12);
      floretMat.emissiveIntensity = 0.16 + pulse * 0.55;
      sunGlintMat.opacity = 0.16 + 0.06 * Math.sin(elapsed * 2.1) + pulse * 0.36;
      const sc = 0.42 + pulse * 0.35;
      sunGlint.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级道具②-B：现代原木与拉丝铝合金中学教室公告课表架（清爽现代校园制式，彻底移除巴洛克雕花画框）
 */
function buildClassroomTimetableStand(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 0.86,
    opacity: 0.40,
    y: 0.009,
    color: 0x261a10,
    shape: 'rect',
  });
  root.add(shadow);

  const brushedAlumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd5dde8,
    roughness: 0.30,
    metalness: 0.82,
  }));
  const birchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc99c6b,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const darkCorkBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b4c30,
    roughness: 0.85,
  }));

  // 简洁现代原木 A 字公告画架（前双斜腿 + 后撑腿 + 横撑 + 粉笔搁板）
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.056, 1.88, 0.056));
  [-0.39, 0.39].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, birchMat);
    leg.position.set(lx, 0.92, 0.05);
    leg.rotation.x = -0.09;
    root.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 1.82, 0.054)), birchMat);
  backLeg.position.set(0, 0.87, -0.32);
  backLeg.rotation.x = 0.30;
  const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.044, 0.14)), birchMat);
  shelf.position.set(0, 0.97, 0.11);
  const crossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.044, 0.044)), birchMat);
  crossLow.position.set(0, 0.36, 0.10);
  // 搁架上的粉笔盒与木直尺
  const chalkBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.15, 0.055, 0.095)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.85 }))
  );
  chalkBox.position.set(-0.28, 1.02, 0.12);
  const ruler = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.40, 0.012, 0.040)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a462, roughness: 0.65 }))
  );
  ruler.position.set(0.16, 0.998, 0.12);
  ruler.rotation.y = 0.08;
  root.add(backLeg, shelf, crossLow, chalkBox, ruler);

  // 清爽现代铝合金包边 + 原木内框中学公告栏
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.44, 0.03);
  boardGroup.rotation.x = -0.09;
  root.add(boardGroup);

  const boardW = 1.02;
  const boardH = 0.78;
  const backing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boardW, boardH, 0.036)), darkCorkBackMat);
  boardGroup.add(backing);

  // 四边拉丝铝合金细框 + 四角连接护角
  const railHGeo = tracker.geo(new THREE.BoxGeometry(boardW + 0.05, 0.032, 0.052));
  const railVGeo = tracker.geo(new THREE.BoxGeometry(0.032, boardH + 0.05, 0.052));
  const topRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  topRail.position.set(0, boardH * 0.5 + 0.014, 0.004);
  const botRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  botRail.position.set(0, -boardH * 0.5 - 0.014, 0.004);
  const leftRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  leftRail.position.set(-boardW * 0.5 - 0.014, 0, 0.004);
  const rightRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  rightRail.position.set(boardW * 0.5 + 0.014, 0, 0.004);
  boardGroup.add(topRail, botRail, leftRail, rightRail);

  const timetableTex = createSummerTimetableTexture(THREE, tracker);
  let boardFaceMat = null;
  if (timetableTex) {
    boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: timetableTex,
      emissiveMap: timetableTex,
      emissive: new THREE.Color(0xfff1d2),
      emissiveIntensity: 0.14,
      roughness: 0.64,
      metalness: 0.02,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(boardW - 0.02, boardH - 0.02)), boardFaceMat);
    face.position.z = 0.022;
    boardGroup.add(face);
  }

  // 侧边悬挂的简约原木「值日生」小牌（交互时轻摆）
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.55, 1.44, 0.05);
  const tagCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5)), mats.brassBuckle);
  tagCord.position.y = -0.045;
  const tagPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.17, 0.014)), birchMat);
  tagPlate.position.y = -0.16;
  tagPivot.add(tagCord, tagPlate);
  root.add(tagPivot);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const duskF = (env && env.duskFactor) || 0.25;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;

      if (boardFaceMat) {
        boardFaceMat.emissiveIntensity = 0.12 + duskF * 0.10 + inspectPulse * 0.34;
      }
      tagPivot.rotation.z = Math.sin(elapsed * 2.5) * (0.04 + wind * 0.06 + inspectPulse * 0.26);
    },
  };
}

/**
 * 构建英雄级道具③：现代日式极简铝合金 LED 街角路灯与人行道照明柱（零 PointLight，100% 契合现代东京街头）
 */
function buildModernTokyoStreetLamp(THREE, tracker, H, worldTex, { height = 3.85, idx = 0, isBollard = false } = {}) {
  const root = new THREE.Group();

  const charcoalAlumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263142,
    roughness: 0.34,
    metalness: 0.82,
  }));
  const satinSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const ledPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: new THREE.Color(isBollard ? 0xffe4b0 : 0xc8e4ff),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.08,
  }));

  const shadow = H.createContactShadowDecal(tracker, {
    w: isBollard ? 0.56 : 0.92,
    d: isBollard ? 0.56 : 0.92,
    opacity: 0.42,
    y: 0.008,
    color: 0x060b14,
    shape: 'oval',
  });
  root.add(shadow);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let mistConeMat = null;
  let mistHalo = null;

  if (isBollard) {
    // 现代极简铝合金人行道矮柱照明灯（格栅百叶发光口）
    const basePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.125, 0.04, 14)), charcoalAlumMat);
    basePlate.position.y = 0.02;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.084, 0.64, 16)), charcoalAlumMat);
    shaft.position.y = 0.36;
    const diffuser = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.14, 16)), ledPanelMat);
    diffuser.position.y = 0.74;
    // 防眩水平百叶遮光环
    for (let k = 0; k < 3; k++) {
      const louver = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.077, 0.006, 6, 16)), charcoalAlumMat);
      louver.rotation.x = Math.PI * 0.5;
      louver.position.y = 0.70 + k * 0.04;
      root.add(louver);
    }
    const topCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.045, 16)), satinSilverMat);
    topCap.position.y = 0.835;
    root.add(basePlate, shaft, diffuser, topCap);

    if (glowTex) {
      mistConeMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe4b0,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      mistHalo = new THREE.Sprite(mistConeMat);
      mistHalo.position.set(0, 0.74, 0);
      mistHalo.scale.set(0.95, 0.95, 1);
      root.add(mistHalo);
    }
  } else {
    // 现代日式极简纤细铝合金悬臂 LED 街灯柱（无任何维多利亚卷草铁艺）
    const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 0.07, 12)), charcoalAlumMat);
    flange.position.y = 0.035;
    const baseSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.115, 0.72, 12)), charcoalAlumMat);
    baseSleeve.position.y = 0.42;
    const trimRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.04, 12)), satinSilverMat);
    trimRing.position.y = 0.78;
    const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.078, height - 0.78, 12)), charcoalAlumMat);
    mast.position.y = 0.78 + (height - 0.78) * 0.5;
    const topCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.060, 0.056, 0.06, 12)), satinSilverMat);
    topCap.position.y = height + 0.02;

    // 极简水平铝合金平板 LED 灯头悬臂
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.075)), charcoalAlumMat);
    arm.position.set(0.38, height - 0.06, 0);
    const housing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.22)), satinSilverMat);
    housing.position.set(0.74, height - 0.055, 0);
    const ledFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.018, 0.17)), ledPanelMat);
    ledFace.position.set(0.74, height - 0.088, 0);

    root.add(flange, baseSleeve, trimRing, mast, topCap, arm, housing, ledFace);

    if (glowTex) {
      mistConeMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xc6e2ff,
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      mistHalo = new THREE.Sprite(mistConeMat);
      mistHalo.position.set(0.74, height - 0.16, 0);
      mistHalo.scale.set(2.10, 2.10, 1);
      root.add(mistHalo);
    }
  }

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) ?? 0.85;
      const fogF = (env && env.fogDensity) || 0;
      const breath = 0.94 + 0.06 * Math.sin(elapsed * 2.1 + idx * 1.9);
      ledPanelMat.emissiveIntensity = (0.55 + nightF * 0.52) * breath;
      if (mistConeMat && mistHalo) {
        mistConeMat.opacity = Math.min(0.32, (0.08 + nightF * 0.14 + fogF * 0.09) * breath);
        const sc = (isBollard ? 0.90 : 1.95) + breath * 0.18;
        mistHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/* ============================================================================
 * Props 增强层入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享精雕材质库
  const mats = {
    navyCanvas: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b3256,
      roughness: 0.82,
      metalness: 0.05,
    })),
    navyCanvasWet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x11213a,
      roughness: 0.48,
      metalness: 0.12,
    })),
    strapTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263b5a,
      roughness: 0.78,
      metalness: 0.06,
    })),
    silverZip: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2ee,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brassBuckle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a35b,
      roughness: 0.30,
      metalness: 0.86,
    })),
    cedarWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6239,
      roughness: 0.62,
      metalness: 0.04,
    })),
    planterConcrete: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.76,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与散落微湿笔记（x = 3.15, z = -2.90）
  // ==========================================================================
  const satchelEnsemble = buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats);
  satchelEnsemble.group.position.set(3.15, 0.005, -2.90);
  group.add(satchelEnsemble.group);

  // ==========================================================================
  // 2. R5 英雄级器物②：夏日教室窗台茶具与白槐花枝 + 窗间木架夏日值日课表
  // ==========================================================================
  const windowsillSet = buildWindowsillSummerSet(THREE, tracker, H, worldTex, mats);
  windowsillSet.group.position.set(-3.82, 1.39, -4.80);
  group.add(windowsillSet.group);

  const timetableStand = buildClassroomTimetableStand(THREE, tracker, H, mats);
  timetableStand.group.position.set(-8.62, 0.0, -4.08);
  timetableStand.group.rotation.y = 0.14;
  group.add(timetableStand.group);

  // ==========================================================================
  // 3. R5 英雄级器物③：现代日式极简铝合金 LED 路灯与人行照明矮柱（彻底替代维多利亚铸铁路灯）
  // ==========================================================================
  const cornerLanternSpecs = [
    { x: 1.95, y: 0.18, z: -4.75, ry: -Math.PI * 0.5, height: 3.85, isBollard: false },
    { x: 18.05, y: 0.18, z: -4.78, ry: -Math.PI * 0.5, height: 3.85, isBollard: false },
    { x: 10.05, y: 0.18, z: -4.58, ry: 0.0, height: 0.86, isBollard: true },
  ];
  const cornerLanterns = cornerLanternSpecs.map((sp, idx) => {
    const ln = buildModernTokyoStreetLamp(THREE, tracker, H, worldTex, {
      height: sp.height,
      idx,
      isBollard: sp.isBollard,
    });
    ln.group.position.set(sp.x, sp.y, sp.z);
    ln.group.rotation.y = sp.ry;
    group.add(ln.group);
    return ln;
  });

  // ==========================================================================
  // 4. R6 次级微细节与记忆烟火气（分域落花/书页/湿落叶/碎石/窗外矮灌丛/街角花坛）
  // ==========================================================================
  const scatters = [];
  const bushes = [];

  // 4.1 左半教室：窗下与课桌边微风飘落的白色槐花瓣 & 讲台侧滑落讲义纸页
  const leftScatterSpecs = [
    { type: 'petals', x: -5.25, z: -3.45, count: 26, width: 4.8, depth: 2.2, scale: 0.92, color: 0xfffef2, seed: 301, y: 0.012 },
    { type: 'petals', x: -8.35, z: -1.65, count: 16, width: 3.2, depth: 1.9, scale: 0.84, color: 0xfefce8, seed: 313, y: 0.012 },
    { type: 'papers', x: -13.65, z: -3.25, count: 6, width: 1.8, depth: 1.2, scale: 0.88, color: 0x3b82f6, seed: 331, y: 0.013 },
  ];
  // 4.2 右半雨夜路缘：避开斑马线（x ∈ [4.4, 9.6]）的雨后湿落叶与细碎石
  const rightScatterSpecs = [
    { type: 'leaves', x: 2.45, z: -3.02, count: 14, width: 1.8, depth: 0.72, scale: 0.82, color: 0x6f827c, seed: 401, y: 0.011 },
    { type: 'leaves', x: 16.05, z: -3.02, count: 16, width: 2.4, depth: 0.72, scale: 0.82, color: 0x677974, seed: 419, y: 0.011 },
    { type: 'pebbles', x: 3.85, z: -3.14, count: 10, width: 1.1, depth: 0.42, scale: 0.72, color: 0x5c6b7c, seed: 433, y: 0.010 },
    { type: 'pebbles', x: 14.35, z: -3.16, count: 12, width: 1.6, depth: 0.44, scale: 0.72, color: 0x586678, seed: 449, y: 0.010 },
  ];
  const allScatterSpecs = leftScatterSpecs.concat(rightScatterSpecs);
  for (let i = 0; i < allScatterSpecs.length; i++) {
    const sp = allScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sp.type,
      count: sp.count,
      width: sp.width,
      depth: sp.depth,
      scale: sp.scale,
      color: sp.color,
      seed: sp.seed,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 4.3 左侧窗外矮灌丛（严格位于窗外 z <= -7.0，透过玻璃窗下缘呼应古槐树根）
  const outdoorBushSpecs = [
    { x: -7.25, y: 0, z: -7.15, w: 2.6, h: 1.65, d: 1.8, color: 0xcbf5b8, seed: 601 },
    { x: -3.05, y: 0, z: -7.45, w: 2.4, h: 1.50, d: 1.7, color: 0xdaf6be, seed: 613 },
  ];
  for (let i = 0; i < outdoorBushSpecs.length; i++) {
    const b = outdoorBushSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'oak',
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: isSoftware ? 5 : 7,
      color: b.color,
      seed: b.seed,
      swayAmp: 0.036,
      withShadow: true,
    });
    cl.position.set(b.x, b.y, b.z);
    group.add(cl);
    bushes.push(cl);
  }

  // 4.4 右侧街角湿润水泥花坛灌丛（x = 18.65, z = -4.45，位于自动贩卖机与电线杆外侧）
  const streetPlanter = new THREE.Group();
  streetPlanter.position.set(18.65, 0.18, -4.45);
  const planterShadow = H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.16,
    opacity: 0.42,
    y: 0.008,
    color: 0x060b14,
    shape: 'rect',
  });
  const planterBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 0.84)), mats.planterConcrete);
  planterBox.position.y = 0.21;
  const planterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.07, 0.92)), mats.planterConcrete);
  planterRim.position.y = 0.43;
  const streetHedge = H.createLayeredFoliageCluster(tracker, {
    variant: 'bush',
    style: 'oak',
    width: 1.38,
    height: 0.88,
    depth: 0.78,
    layers: isSoftware ? 5 : 6,
    color: 0x5c7f72,
    seed: 647,
    swayAmp: 0.032,
    withShadow: false,
  });
  streetHedge.position.y = 0.42;
  streetPlanter.add(planterShadow, planterBox, planterRim, streetHedge);
  group.add(streetPlanter);
  bushes.push(streetHedge);

  // ==========================================================================
  // 5. R7 左半段缓缓飘落的奶油白槐花瓣微粒系统（柔和羽化透明花瓣贴图，零生硬白方块）
  // ==========================================================================
  const PETAL_COUNT = isSoftware ? 20 : 36;
  const locustPetalTex = createLocustPetalTex(THREE, tracker);
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.13, 0.11));
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: locustPetalTex,
    color: 0xfffef4,
    transparent: true,
    opacity: 0.88,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const driftingPetals = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
  const petalData = [];
  const petalDummy = new THREE.Object3D();

  for (let i = 0; i < PETAL_COUNT; i++) {
    const f1 = ((i * 0.6180339887) % 1);
    const f2 = ((i * 0.3819660113) % 1);
    const f3 = ((i * 0.7548776662) % 1);
    petalData.push({
      x: -8.3 + f1 * 6.8,
      y: 1.2 + f2 * 3.8,
      z: -4.85 + f3 * 4.2,
      vx: -0.18 - f2 * 0.26,
      vy: -0.20 - f3 * 0.24,
      vz: 0.32 + f1 * 0.42,
      rx: f1 * Math.PI * 2,
      ry: f2 * Math.PI * 2,
      rz: f3 * Math.PI * 2,
      phase: f3 * Math.PI * 2,
      scale: 0.72 + f1 * 0.56,
    });
  }
  group.add(driftingPetals);

  let blossomBurst = 0;
  function triggerBlossomDriftBurst() {
    blossomBurst = 1.0;
    for (let i = 0; i < PETAL_COUNT; i++) {
      if (i % 2 === 0) {
        const p = petalData[i];
        p.x = -5.4 + ((i * 0.37) % 1) * 2.8;
        p.y = 1.6 + ((i * 0.53) % 1) * 2.2;
        p.z = -4.82 + ((i * 0.29) % 1) * 0.4;
      }
    }
  }

  // ==========================================================================
  // 6. R8 3 处克制清淡的原著感 [E] 微交互（全部位于 walkBounds 内且间距 >= 3.0m）
  // ==========================================================================
  const satchelLore = [
    '深蓝帆布书包靠在微湿的路沿边，底部沾着雨渍。拉链头旁挂着一枚在车站小店随手买来的淡蓝雪花挂饰，在路口余光里静静反着微亮。',
    '摊开的笔记本边角已被细雨打软，蓝墨字迹顺着纸纹晕开了一点——最后一页只列着几样回程顺手要买的日用品，没来得及画上勾。',
    '隔着不过几步的距离，教室里的晚风和街角的细雨互不打扰。你把被风掀起的一页纸轻轻按平，留在这段不再继续的归途旁。',
  ];

  const blossomLore = [
    '被五月傍晚晒暖的木窗台上，落着一小枝刚被风折下的白槐花，旁边摆着半杯早就放温的清茶。花瓣带着极淡的清甜，像放学后空荡教室里最寻常的气味。',
    '薄纱窗帘贴着窗棂轻轻鼓起又落下。那时候总觉得这样平淡无事的午后还会有很多个，连伸手把槐花夹进书页里都慢悠悠的。',
    '微风拂过素白手帕，带起几瓣奶油色的槐花往课桌间飘去。没有什么告别仪式，只是把这一缕干净的暖阳留在了旧时光里。',
  ];

  const timetableLore = [
    '软木架上的夏日课表写得工工整整，周五最后一格用铅笔添了“值日”二字。右下角便签上留着一句随手记下的提醒：晚间多阵雨，过青槐通记得带伞。',
    '粉笔盒里还剩着半截白粉笔，木直尺压在搁架一端。窗台浇花、擦黑板、离开前合上推拉窗——原来以前每天操心的，不过是这些很轻的小事。',
    '木质值日牌在穿堂风里轻轻晃了一下。旧世界的日程就停在五月下旬的这一页，而下一段漫长又悠闲的日子，已在雪色彼岸展开。',
  ];

  let satchelIdx = 0;
  let blossomIdx = 0;
  let timetableIdx = 0;

  const interactables = [
    {
      id: 'curbside_dropped_satchel',
      label: '人行道旁遗落的深蓝书包',
      prompt: '按 [E] 俯身看一眼路缘的深蓝帆布书包',
      x: 3.25,
      z: -2.15,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        satchelEnsemble.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 2.8, x: 3.15, y: 0.85, z: -2.90 });
        msg(satchelLore[satchelIdx % satchelLore.length], 4600);
        satchelIdx++;
      },
    },
    {
      id: 'windowsill_locust_blossom',
      label: '窗台风里落下的白色槐花',
      prompt: '按 [E] 轻拾窗台边被风吹落的白色槐花',
      x: -3.85,
      z: -2.35,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('wind');
        windowsillSet.triggerInspect();
        triggerBlossomDriftBurst();
        pulse({ color: 0xffd78a, intensity: 3.0, x: -4.15, y: 1.85, z: -4.65 });
        msg(blossomLore[blossomIdx % blossomLore.length], 4600);
        blossomIdx++;
      },
    },
    {
      id: 'classroom_summer_timetable',
      label: '教室墙上的夏日值日课表',
      prompt: '按 [E] 细看木架上的夏日值日课表',
      x: -8.45,
      z: -2.45,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        timetableStand.triggerInspect();
        pulse({ color: 0xffe29e, intensity: 2.6, x: -8.95, y: 1.65, z: -4.15 });
        msg(timetableLore[timetableIdx % timetableLore.length], 4600);
        timetableIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置呼应左右双幕色温的地面引导光环
  const markerColors = [0x93c5fd, 0xffe29a, 0xf7c97e];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0xfde68a,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 7. 每帧动态联动 update(dt, elapsed, env) 与 dispose() 完整释放
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;

    satchelEnsemble.update(safeDt, t, env);
    windowsillSet.update(safeDt, t, env);
    timetableStand.update(safeDt, t, env);

    for (let i = 0; i < cornerLanterns.length; i++) {
      cornerLanterns[i].update(t, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(t, env);
    }
    for (let i = 0; i < bushes.length; i++) {
      bushes[i].update(t, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t);
    }

    // 左半段飘落白槐花瓣更新（严格约束在左半教室 x < -1.1，绝不越界）
    blossomBurst = Math.max(0, blossomBurst - safeDt * 0.42);
    const windBoost = 0.72 + wind * 1.15 + blossomBurst * 1.35;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = petalData[i];
      p.x += (p.vx * windBoost + Math.sin(t * 1.8 + p.phase) * 0.22) * safeDt;
      p.y += (p.vy + Math.cos(t * 1.4 + p.phase) * 0.06) * safeDt;
      p.z += (p.vz * windBoost + Math.cos(t * 1.6 + p.phase) * 0.16) * safeDt;
      p.rx += 1.2 * safeDt;
      p.ry += 0.9 * safeDt;
      p.rz += Math.sin(t * 2.0 + p.phase) * 0.8 * safeDt;

      if (p.y < 0.06 || p.z > 2.6 || p.x < -15.5 || p.x > -1.1) {
        p.x = -8.3 + ((i * 0.618 + t * 0.07) % 1) * 6.7;
        p.y = 2.4 + ((i * 0.381) % 1) * 2.8;
        p.z = -4.88 + ((i * 0.237) % 1) * 0.55;
      }

      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(p.rx, p.ry, p.rz);
      petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix();
      driftingPetals.setMatrixAt(i, petalDummy.matrix);
    }
    driftingPetals.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
