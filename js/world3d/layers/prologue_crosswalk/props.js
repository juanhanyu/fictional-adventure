/**
 * js/world3d/layers/prologue_crosswalk/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 细致物品景与原著感微交互层（Props Layer）
 *
 * 严格遵循零 import、零新增 PointLight、全器物配接触阴影（H.createContactShadowDecal）与双幕色彩隔离规范：
 *   1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与散落微湿笔记（x = 3.15, z = -2.90）
 *      多部件精雕帆布主袋、斜搭肩带、金属拉链扣与一枚淡蓝雪花挂饰 + H.createDetailedBookstack 摊开笔记与课本。
 *   2. R5 英雄级器物②：夏日教室窗边细节组与值日课表木架
 *      - 窗台青瓷白茶杯与暖水壶（H.createTeaServiceSet 简雅无三层塔）+ 折叠素白手帕与风吹落的白槐花枝；
 *      - 教室窗间木柱侧值日课表与荣誉画框架（H.createOrnateFramePainting, withPointLight: false + 手写夏日课表 CanvasTexture）。
 *   3. R5 英雄级器物③：雨夜街角纤细现代/铸铁路灯柱（H.createCarvedLanternPost, withLight: false）
 *      克制冷白雾晕映照雨夜人行道，绝不过曝。
 *   4. R6 次级微细节与记忆烟火气：
 *      左半飘落白槐花瓣与散页（H.createGroundScatterCluster petals/papers）+ 窗外矮灌丛；
 *      右半湿落叶与碎石（leaves/pebbles）+ 街角湿润水泥花坛灌丛，并配常驻微风飘落白槐花粒子。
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
 * 程序化绘制：教室夏日值日课表与班级荣誉栏 CanvasTexture（清晰手写蓝黑墨迹 + 槐叶铅笔小画）
 */
function createSummerTimetableTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 软木公告底板 + 暖阳泛白纸张
  ctx.fillStyle = '#b99365';
  ctx.fillRect(0, 0, w, h);

  // 左侧主白纸：高二（三）班夏日课程表
  ctx.fillStyle = '#fcf8ee';
  ctx.fillRect(22, 22, 286, 338);
  ctx.strokeStyle = '#c8b89d';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 286, 338);

  // 顶部蓝灰横条
  ctx.fillStyle = '#2d4a73';
  ctx.fillRect(30, 30, 270, 38);
  ctx.fillStyle = '#fdfaf2';
  ctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('高二（三）班 · 夏日课表', 165, 49);

  // 表格线
  ctx.strokeStyle = '#9bb2cf';
  ctx.lineWidth = 1.2;
  for (let r = 0; r <= 6; r++) {
    const y = 84 + r * 38;
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(296, y);
    ctx.stroke();
  }
  [32, 74, 148, 222, 296].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 84);
    ctx.lineTo(x, 312);
    ctx.stroke();
  });

  // 表头与课程手写文字
  ctx.fillStyle = '#1e3a5f';
  ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
  ctx.fillText('节次', 53, 103);
  ctx.fillText('周三', 111, 103);
  ctx.fillText('周四', 185, 103);
  ctx.fillText('周五', 259, 103);

  const rows = [
    ['一', '语文', '外语', '语文'],
    ['二', '数学', '数学', '几何'],
    ['三', '物理', '历史', '外语'],
    ['四', '历史', '地理', '历史'],
    ['五', '自习', '体活', '值日'],
  ];
  ctx.fillStyle = '#334155';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  for (let i = 0; i < rows.length; i++) {
    const ry = 141 + i * 38;
    ctx.fillText(rows[i][0], 53, ry);
    ctx.fillText(rows[i][1], 111, ry);
    ctx.fillText(rows[i][2], 185, ry);
    ctx.fillText(rows[i][3], 259, ry);
  }
  ctx.fillStyle = '#64748b';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('注：五月后放学延迟十五分钟，离室关窗。', 34, 336);

  // 右上淡绿便利贴：本周值日生
  ctx.fillStyle = '#eef8e6';
  ctx.fillRect(326, 28, 164, 164);
  ctx.strokeStyle = '#9ec498';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(326, 28, 164, 164);

  // 图钉
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.arc(408, 40, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1f4d36';
  ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('周五值日安排', 408, 66);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2f4f3e';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillText('• 黑板擦拭：林晚', 340, 96);
  ctx.fillText('• 窗台浇花：周宁', 340, 122);
  ctx.fillText('• 锁推拉窗：值日长', 340, 148);
  ctx.fillStyle = '#4d7c5f';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillText('窗外槐花开了', 344, 176);

  // 右下米黄便签：气象与小涂鸦
  ctx.fillStyle = '#fef6d8';
  ctx.fillRect(328, 212, 160, 146);
  ctx.strokeStyle = '#d4b46a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(328, 212, 160, 146);
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(408, 224, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#713f12';
  ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('傍晚小记', 408, 250);
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#57534e';
  ctx.fillText('晚间多阵雨，回家', 408, 280);
  ctx.fillText('过青槐通记得带伞', 408, 302);
  ctx.fillStyle = '#3f6212';
  ctx.fillText('—— 五月下旬', 408, 336);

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
 * 构建英雄级道具②-A：夏日教室窗台细节组（青瓷白茶杯与暖水壶 H.createTeaServiceSet + 落下的白槐花枝）
 */
function buildWindowsillSummerSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 窗台木托盘（承载简雅青瓷白茶具，含接触阴影）
  const trayShadow = H.createContactShadowDecal(tracker, {
    w: 0.72,
    d: 0.44,
    opacity: 0.30,
    y: 0.004,
    color: 0x2a1b0e,
    shape: 'rect',
  });
  root.add(trayShadow);

  const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.022, 0.34)), mats.cedarWood);
  tray.position.y = 0.011;
  root.add(tray);

  // 简雅白瓷青边茶杯与暖光水壶（复用 H.createTeaServiceSet，关闭贵族三层甜点塔与蕾丝）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.70,
    includeStand: false,
    cups: 1,
    laceDoily: false,
    withSteam: true,
    porcelainColor: 0xf4f8f7,
    goldColor: 0xc5a87a,
    accentBlue: 0x6ea4a8,
  });
  teaSet.position.set(0.04, 0.022, -0.02);
  root.add(teaSet);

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
      teaSet.update(elapsed);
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
 * 构建英雄级道具②-B：教室值日课表与荣誉画框木架（H.createOrnateFramePainting, withPointLight: false）
 */
function buildClassroomTimetableStand(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.38,
    d: 0.92,
    opacity: 0.42,
    y: 0.009,
    color: 0x261a10,
    shape: 'rect',
  });
  root.add(shadow);

  // 温润雪松木教室公告画架（前两斜柱 + 后撑腿 + 横向粉笔搁架）
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.068, 1.96, 0.068));
  [-0.44, 0.44].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, mats.cedarWood);
    leg.position.set(lx, 0.96, 0.06);
    leg.rotation.x = -0.10;
    root.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 1.88, 0.064)), mats.cedarWood);
  backLeg.position.set(0, 0.90, -0.34);
  backLeg.rotation.x = 0.32;
  const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.055, 0.16)), mats.cedarWood);
  shelf.position.set(0, 0.98, 0.12);
  const crossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.05, 0.05)), mats.cedarWood);
  crossLow.position.set(0, 0.38, 0.11);
  // 搁架上的粉笔盒与木直尺
  const chalkBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.16, 0.06, 0.10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.85 }))
  );
  chalkBox.position.set(-0.30, 1.038, 0.13);
  const ruler = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.42, 0.012, 0.042)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a462, roughness: 0.65 }))
  );
  ruler.position.set(0.18, 1.014, 0.13);
  ruler.rotation.y = 0.08;
  root.add(backLeg, shelf, crossLow, chalkBox, ruler);

  // H.createOrnateFramePainting 嵌入手写夏日课表与值日 CanvasTexture（严禁点光 withPointLight: false）
  const frameBoard = H.createOrnateFramePainting(tracker, {
    width: 1.08,
    height: 0.84,
    frameWidth: 0.06,
    subject: 'stilllife',
    seed: 28,
    frameColor: 0x9c6e44,
    withLightBar: false,
    withPointLight: false,
  });
  frameBoard.position.set(0, 1.44, 0.04);
  frameBoard.rotation.x = -0.10;

  const timetableTex = createSummerTimetableTexture(THREE, tracker);
  let boardFaceMat = null;
  if (timetableTex) {
    boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: timetableTex,
      emissiveMap: timetableTex,
      emissive: new THREE.Color(0xffdfa6),
      emissiveIntensity: 0.10,
      roughness: 0.68,
      metalness: 0.02,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 0.64)), boardFaceMat);
    face.position.z = 0.036;
    frameBoard.add(face);
  }
  root.add(frameBoard);

  // 侧边悬挂的木质「值日生」小牌（交互时轻摆）
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.54, 1.42, 0.06);
  const tagCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.10, 5)), mats.brassBuckle);
  tagCord.position.y = -0.05;
  const tagPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.18, 0.016)), mats.cedarWood);
  tagPlate.position.y = -0.17;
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
        boardFaceMat.emissiveIntensity = 0.08 + duskF * 0.10 + inspectPulse * 0.36;
      }
      tagPivot.rotation.z = Math.sin(elapsed * 2.5) * (0.04 + wind * 0.06 + inspectPulse * 0.26);
    },
  };
}

/**
 * 构建英雄级道具③：雨夜街角纤细路灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildRainyCornerLantern(THREE, tracker, H, worldTex, { height = 3.65, idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.18,
    d: 1.18,
    opacity: 0.44,
    y: 0.008,
    color: 0x060b14,
    shape: 'oval',
  });
  root.add(shadow);

  // 严格禁用点光（withLight: false），保持克制冷白雾灯晕
  const post = H.createCarvedLanternPost(tracker, {
    height,
    style: 'curved',
    color: 0xcfe8ff,
    ironColor: 0x1c2533,
    goldTrim: false,
    withLight: false,
    withShadow: false,
  });
  root.add(post);

  // 压低过曝并叠加一层细腻冷白雨雾垂晕（绝不泛白）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistConeMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xc6e2ff,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mistHalo = new THREE.Sprite(mistConeMat);
  mistHalo.position.set(0.68, height - 0.10, 0);
  mistHalo.scale.set(2.35, 2.35, 1);
  root.add(mistHalo);

  return {
    group: root,
    update(elapsed, env) {
      post.update(elapsed, env);
      const nightF = (env && env.nightFactor) ?? 0.85;
      const fogF = (env && env.fogDensity) || 0;
      const breath = 0.92 + 0.08 * Math.sin(elapsed * 2.1 + idx * 1.9);
      mistConeMat.opacity = Math.min(0.36, (0.10 + nightF * 0.16 + fogF * 0.10) * breath);
      const sc = 2.15 + breath * 0.22;
      mistHalo.scale.set(sc, sc, 1);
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
  timetableStand.group.position.set(-8.95, 0.0, -4.25);
  timetableStand.group.rotation.y = 0.24;
  group.add(timetableStand.group);

  // ==========================================================================
  // 3. R5 英雄级器物③：2 盏雨夜街角纤细路灯柱（withLight: false，避让电线杆与信号灯）
  // ==========================================================================
  const cornerLanternSpecs = [
    { x: 5.25, y: 0.18, z: -4.68, ry: Math.PI * 0.5, height: 3.65 },
    { x: 15.15, y: 0.18, z: -4.72, ry: Math.PI * 0.5, height: 3.65 },
  ];
  const cornerLanterns = cornerLanternSpecs.map((sp, idx) => {
    const ln = buildRainyCornerLantern(THREE, tracker, H, worldTex, { height: sp.height, idx });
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
  // 5. R7 左半段缓缓飘落的白色槐花瓣微粒系统（InstancedMesh，零每帧 GC）
  // ==========================================================================
  const PETAL_COUNT = isSoftware ? 20 : 36;
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.08));
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfffef2,
    transparent: true,
    opacity: 0.86,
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
