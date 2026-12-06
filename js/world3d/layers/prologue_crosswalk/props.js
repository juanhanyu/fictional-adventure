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

function safeGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
}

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
 * 程序化绘制：高清晰《原神》枫丹风异世界花体夏日课表与便签公告栏 CanvasTexture（1024×768，零汉字/英文字母）
 */
function createSummerTimetableTexture(THREE, tracker, H) {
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

  // 左侧主白纸：枫丹风花体夏日课表（零汉字）
  ctx.fillStyle = 'rgba(42, 26, 12, 0.18)';
  ctx.fillRect(42, 46, 588, 686);
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(34, 36, 588, 686);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 36, 588, 686);

  // 顶部深蓝校园标题横条 + 居中花体题眉
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(48, 50, 560, 78);
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 328, 89, 440, {
      size: 26,
      color: '#ffffff',
      accentColor: '#f5d07a',
      align: 'center',
      seed: 6101,
      density: 0.78,
      withFlourish: true,
    });
  }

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

  // 表头淡蓝底色 + 异世界花体列头
  ctx.fillStyle = 'rgba(219, 234, 254, 0.72)';
  ctx.fillRect(54, 154, 548, 76);
  const colXs = [95, 216, 372, 526];
  const colWs = [58, 118, 118, 118];
  if (typeof H?.drawFantasyScript === 'function') {
    for (let c = 0; c < 4; c++) {
      H.drawFantasyScript(ctx, colXs[c], 192, colWs[c], {
        size: 18,
        color: '#0f172a',
        accentColor: '#1d4ed8',
        align: 'center',
        seed: 6120 + c * 11,
        density: 0.72,
      });
    }
    for (let r = 0; r < 5; r++) {
      const ry = 272 + r * 80;
      for (let c = 0; c < 4; c++) {
        const isLastCell = r === 4 && c === 3;
        H.drawFantasyScript(ctx, colXs[c], ry, colWs[c] * 0.92, {
          size: c === 0 ? 15 : 17,
          color: isLastCell ? '#b91c1c' : '#1e293b',
          accentColor: isLastCell ? '#dc2626' : '#334155',
          align: 'center',
          seed: 6200 + r * 31 + c * 13,
          density: c === 0 ? 0.56 : 0.76,
        });
      }
    }
    // 底部备注花体行
    H.drawFantasyScript(ctx, 56, 678, 520, {
      size: 16,
      color: '#334155',
      accentColor: '#1e3a5f',
      align: 'left',
      seed: 6399,
      density: 0.80,
    });
  }

  // 右上淡绿卡片：枫丹风花体便签（带红图钉与槐叶小画）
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

  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 680, 112, 280, 246, {
      size: 18,
      lineHeight: 42,
      lines: 4,
      color: '#1e293b',
      titleColor: '#14532d',
      accentColor: '#16a34a',
      seed: 6410,
      withHeader: true,
      withDivider: true,
    });
  }

  // 右下暖黄便签：傍晚雨夜花体小记（带蓝图钉与小蜡封）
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

  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 680, 474, 280, 224, {
      size: 18,
      lineHeight: 40,
      lines: 3,
      color: '#1e293b',
      titleColor: '#713f12',
      accentColor: '#ca8a04',
      seed: 6510,
      withHeader: true,
      withDivider: true,
      withWaxSeal: true,
      sealColor: '#1e40af',
    });
  }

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
 * 程序化绘制：现代高中摊开横格笔记本页面纹理（枫丹风蓝墨异世界花体笔记 + 雨滴微晕）
 */
function createOpenNoteSpreadTex(THREE, tracker, H) {
  const w = 512;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.fillStyle = '#efe9dc';
  c.fillRect(0, 0, w, h);

  // 中缝书脊折痕阴影
  const sp = c.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  sp.addColorStop(0, 'rgba(60, 50, 40, 0)');
  sp.addColorStop(0.5, 'rgba(42, 34, 28, 0.34)');
  sp.addColorStop(1, 'rgba(60, 50, 40, 0)');
  c.fillStyle = sp;
  c.fillRect(w * 0.44, 0, w * 0.12, h);

  // 浅蓝横格线
  c.strokeStyle = 'rgba(118, 162, 214, 0.52)';
  c.lineWidth = 1.4;
  for (let y = 38; y < h - 20; y += 22) {
    c.beginPath();
    c.moveTo(22, y); c.lineTo(w * 0.46, y);
    c.moveTo(w * 0.54, y); c.lineTo(w - 22, y);
    c.stroke();
  }

  // 蓝黑圆珠笔异世界花体手写笔记（零汉字/英文字母）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(c, 26, 28, w * 0.40, h - 54, {
      size: 12,
      lineHeight: 22,
      lines: 8,
      color: 'rgba(28, 56, 118, 0.76)',
      titleColor: 'rgba(20, 42, 98, 0.88)',
      accentColor: '#64748b',
      seed: 6601,
      withHeader: true,
      withDivider: true,
    });
    H.drawFantasyGlyphBlock(c, w * 0.56, 28, w * 0.38, h * 0.54, {
      size: 12,
      lineHeight: 22,
      lines: 5,
      color: 'rgba(28, 56, 118, 0.72)',
      accentColor: '#64748b',
      seed: 6611,
      withHeader: false,
    });
  } else {
    c.strokeStyle = 'rgba(28, 56, 118, 0.72)';
    c.lineWidth = 2.0;
    for (let r = 0; r < 9; r++) {
      const y = 34 + r * 22;
      c.beginPath();
      c.moveTo(28, y);
      for (let x = 34; x < w * 0.43 - (r % 3) * 24; x += 12) {
        c.lineTo(x, y + Math.sin(x * 0.38 + r) * 2.1);
      }
      c.stroke();
    }
  }
  // 雨滴微湿灰渍
  const damp = c.createRadialGradient(w * 0.76, h * 0.70, 6, w * 0.76, h * 0.70, 52);
  damp.addColorStop(0, 'rgba(130, 148, 168, 0.24)');
  damp.addColorStop(1, 'rgba(130, 148, 168, 0.0)');
  c.fillStyle = damp;
  c.fillRect(w * 0.54, h * 0.4, w * 0.46, h * 0.6);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建英雄级道具①（P0-4 外科重塑）：路缘遗落的深蓝帆布书包 + 精准分离零穿模平放课本与摊开笔记
 * 严保所有部件精确落于路面 y >= groundY + eps（绝不陷地）且书包与全部课本 Box3 两两零穿模、配清晰湿地面接触暗影！
 */
function buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'prologue_curbside_satchel_ensemble';

  // --- 1. 多部件精雕立体深蓝帆布书包（精准落地不陷地，独立清晰湿地面接触暗影） ---
  const bagShadow = H.createContactShadowDecal(tracker, {
    w: 0.78,
    d: 0.56,
    opacity: 0.62,
    y: 0.005,
    color: 0x03060c,
    shape: 'oval',
  });
  bagShadow.position.set(0.0, 0.005, 0.0);
  root.add(bagShadow);

  const bagGroup = new THREE.Group();
  bagGroup.name = 'prologue_curbside_satchel_bag';
  bagGroup.rotation.set(0.08, 0.24, -0.05);
  bagGroup.position.set(0, 0.20, 0);
  root.add(bagGroup);

  // 书包主袋身 + 湿润深色底包边
  const mainBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.34, 0.19)), mats.navyCanvas);
  const wetBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 0.085, 0.20)), mats.navyCanvasWet);
  wetBottom.position.y = -0.135;
  // 圆润两侧滚边
  const sidePipeGeo = tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.33, 10));
  [-0.21, 0.21].forEach((sx) => {
    const sideRoll = new THREE.Mesh(sidePipeGeo, mats.navyCanvas);
    sideRoll.position.set(sx, 0, 0);
    bagGroup.add(sideRoll);
  });
  // 顶盖翻盖 + 两条搭扣帆布带
  const topFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.06, 0.21)), mats.navyCanvas);
  topFlap.position.set(0, 0.165, 0.01);
  topFlap.rotation.x = 0.08;
  const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.14, 0.030)), mats.navyCanvas);
  frontLip.position.set(0, 0.095, 0.106);
  frontLip.rotation.x = -0.10;

  // 前拉链兜 + 金属拉链齿条与双拉头
  const frontPocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.16, 0.052)), mats.navyCanvasWet);
  frontPocket.position.set(0, -0.055, 0.108);
  const zipTrack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.015, 0.015)), mats.silverZip);
  zipTrack.position.set(0, 0.015, 0.138);
  const zipPullA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.040, 0.012)), mats.silverZip);
  zipPullA.position.set(-0.04, -0.005, 0.146);
  zipPullA.rotation.z = 0.22;
  const zipPullB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.036, 0.012)), mats.silverZip);
  zipPullB.position.set(0.05, -0.004, 0.146);
  zipPullB.rotation.z = -0.18;

  // 双金属扣环与顶部手提耳
  [-0.125, 0.125].forEach((bx) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.18, 0.018)), mats.strapTrim);
    strap.position.set(bx, 0.08, 0.118);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.036, 0.024)), mats.brassBuckle);
    buckle.position.set(bx, 0.014, 0.125);
    bagGroup.add(strap, buckle);
  });
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.085, 0.195, -0.01),
    new THREE.Vector3(-0.048, 0.260, -0.02),
    new THREE.Vector3(0.048, 0.260, -0.02),
    new THREE.Vector3(0.085, 0.195, -0.01),
  ]);
  const handleMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 12, 0.013, 6, false)), mats.strapTrim);

  bagGroup.add(mainBody, wetBottom, topFlap, frontLip, frontPocket, zipTrack, zipPullA, zipPullB, handleMesh);

  // 挂在书包左侧 D 环上的淡蓝雪花小挂饰（克制低亮防形成突兀青蓝鬼火光斑）
  const charmPivot = new THREE.Group();
  charmPivot.position.set(-0.24, 0.05, 0.09);
  bagGroup.add(charmPivot);

  const dRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.020, 0.0045, 6, 12)), mats.silverZip);
  const chainLink = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.048, 6)), mats.silverZip);
  chainLink.position.y = -0.030;

  const snowflakeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.15,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.90,
  }));
  const flakeRig = new THREE.Group();
  flakeRig.position.y = -0.084;
  const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.082, 0.011, 0.009));
  for (let k = 0; k < 3; k++) {
    const sp = new THREE.Mesh(spokeGeo, snowflakeMat);
    sp.rotation.z = (k / 3) * Math.PI;
    flakeRig.add(sp);
  }
  const flakeCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), snowflakeMat);
  flakeRig.add(flakeCore);

  const glowTex = safeGlowDisc(worldTex);
  const charmHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.04, // 默认近乎隐形，绝不产生路边青绿鬼火光斑，仅在 [E] 检视时轻亮
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const charmHalo = new THREE.Sprite(charmHaloMat);
  charmHalo.position.y = -0.084;
  charmHalo.scale.set(0.20, 0.20, 1);
  charmPivot.add(dRing, chainLink, flakeRig, charmHalo);

  // 自动精算旋转后书包精确包围盒最低点，抬升至精准贴地 y = 0.003（彻底消灭书包陷地！）
  bagGroup.updateMatrixWorld(true);
  const bagBox = new THREE.Box3().setFromObject(bagGroup);
  if (Number.isFinite(bagBox.min.y)) {
    bagGroup.position.y += (0.003 - bagBox.min.y);
  }

  // 斜搭垂落在湿沥青上的两条帆布肩带（严格位于书包左侧与前侧，绝不跨入右侧课本区且不陷地）
  const strapCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.19, 0.25, -0.05),
    new THREE.Vector3(-0.34, 0.12, 0.10),
    new THREE.Vector3(-0.38, 0.028, 0.26),
    new THREE.Vector3(-0.18, 0.022, 0.34),
  ]);
  const strapCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.24, -0.08),
    new THREE.Vector3(0.22, 0.11, -0.22),
    new THREE.Vector3(0.06, 0.024, -0.28),
  ]);
  const strapL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveL, 14, 0.020, 6, false)), mats.strapTrim);
  const strapR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveR, 12, 0.018, 6, false)), mats.strapTrim);
  root.add(strapL, strapR);

  // --- 2. 精准分离零穿模的现代高中散落课本与摊开笔记本（严禁立放/斜插穿入书包或书堆！全部精确平放于 y = 0.003 + 独立湿地面接触暗影） ---
  const booksGroup = new THREE.Group();
  booksGroup.name = 'prologue_curbside_books';
  root.add(booksGroup);

  const pageBlockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.84 }));
  const spineRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }));

  function buildFlatModernTextbook({ name, w, h, d, coverHex, bandHex, x, z, ry }) {
    const bg = new THREE.Group();
    bg.name = name;
    bg.position.set(x, 0.003, z);
    bg.rotation.y = ry;

    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: coverHex, roughness: 0.62, metalness: 0.06 }));
    const bandMat = tracker.mat(new THREE.MeshStandardMaterial({ color: bandHex, roughness: 0.52, metalness: 0.08 }));

    const boardT = 0.004;
    const innerH = Math.max(0.010, h - boardT * 2);
    const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    botCover.position.y = boardT * 0.5;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.012, innerH, d - 0.014)), pageBlockMat);
    pages.position.set(0.003, h * 0.5, 0);
    const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, boardT, d)), coverMat);
    topCover.position.y = h - boardT * 0.5;
    const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.009, h, d)), bandMat);
    spine.position.set(-w * 0.5 + 0.004, h * 0.5, 0);
    const titleStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.72, 0.002, d * 0.16)), bandMat);
    titleStrip.position.set(0.008, h + 0.001, -d * 0.16);
    bg.add(botCover, pages, topCover, spine, titleStrip);

    const sh = H.createContactShadowDecal(tracker, {
      w: w + 0.12,
      d: d + 0.12,
      opacity: 0.58,
      y: 0.005,
      color: 0x03060c,
      shape: 'rect',
    });
    sh.position.set(x, 0.005, z);
    sh.rotation.y = ry;
    root.add(sh);

    booksGroup.add(bg);
    return bg;
  }

  // 3 本现代高中平放课本（两两 XZ 间距 >= 0.10m，距书包外缘 >= 0.12m，100% 零穿模！）
  buildFlatModernTextbook({
    name: 'prologue_curbside_book_1',
    w: 0.21, h: 0.026, d: 0.28,
    coverHex: 0x1e3a6d, bandHex: 0x3b82f6,
    x: 0.62, z: -0.14, ry: 0.20,
  });
  buildFlatModernTextbook({
    name: 'prologue_curbside_book_2',
    w: 0.20, h: 0.024, d: 0.26,
    coverHex: 0x1d4d5a, bandHex: 0x38bdf8,
    x: 1.00, z: -0.18, ry: -0.28,
  });
  buildFlatModernTextbook({
    name: 'prologue_curbside_book_3',
    w: 0.17, h: 0.022, d: 0.22,
    coverHex: 0x56223c, bandHex: 0xd97798,
    x: 0.58, z: 0.28, ry: -0.36,
  });

  // 1 本摊开的微湿高中横格笔记本（位于 (1.06, 0.003, 0.24)，与全部课本与书包零重叠！）
  const openNote = new THREE.Group();
  openNote.name = 'prologue_curbside_open_notebook';
  openNote.position.set(1.06, 0.003, 0.24);
  openNote.rotation.y = 0.14;
  const openCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b365d, roughness: 0.64 }));
  const lw = 0.185;
  const ld = 0.255;
  [-1, 1].forEach((side) => {
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw, 0.007, ld)), openCoverMat);
    board.position.set(side * (lw * 0.5 + 0.004), 0.006, 0);
    board.rotation.z = -side * 0.04;
    const pBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw * 0.94, 0.014, ld * 0.94)), pageBlockMat);
    pBlock.position.set(side * (lw * 0.48 + 0.004), 0.015, 0);
    openNote.add(board, pBlock);
  });

  const spreadW = lw * 1.92;
  const spreadD = ld * 0.94;
  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(spreadW, spreadD, 18, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spPos = spreadGeo.attributes.position;
  for (let i = 0; i < spPos.count; i++) {
    const sx = spPos.getX(i);
    const halfT = Math.abs(sx) / (spreadW * 0.5);
    const arch = Math.sin(halfT * Math.PI) * 0.018 + halfT * 0.005;
    spPos.setY(i, 0.023 + arch);
  }
  spPos.needsUpdate = true;
  spreadGeo.computeVertexNormals();
  const openSpreadTex = createOpenNoteSpreadTex(THREE, tracker, H);
  const spreadMesh = new THREE.Mesh(
    spreadGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: openSpreadTex,
      color: 0xf4efe4,
      roughness: 0.80,
      side: THREE.DoubleSide,
    }))
  );
  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.003, 0.18)), spineRibbonMat);
  bookmarkRibbon.position.set(0.02, 0.032, 0.04);
  bookmarkRibbon.rotation.y = 0.22;
  openNote.add(spreadMesh, bookmarkRibbon);
  booksGroup.add(openNote);

  const openNoteShadow = H.createContactShadowDecal(tracker, {
    w: 0.48,
    d: 0.36,
    opacity: 0.58,
    y: 0.005,
    color: 0x03060c,
    shape: 'rect',
  });
  openNoteShadow.position.set(1.06, 0.005, 0.24);
  openNoteShadow.rotation.y = 0.14;
  root.add(openNoteShadow);

  // 落在一旁的一支银蓝自动铅笔与微湿松页（独立净空位置，不穿书包或课本）
  const looseSheet = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.18, 0.22)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdfe7ef, roughness: 0.66, side: THREE.DoubleSide }))
  );
  looseSheet.rotation.set(-Math.PI * 0.5, 0, 0.32);
  looseSheet.position.set(0.28, 0.007, 0.50);
  const pencil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6)), mats.silverZip);
  pencil.rotation.set(Math.PI * 0.5, 0, 0.88);
  pencil.position.set(0.78, 0.010, 0.48);
  root.add(looseSheet, pencil);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightF = (env && env.nightFactor) || 0.85;

      charmPivot.rotation.z = Math.sin(elapsed * 2.3) * (0.06 + wind * 0.08 + inspectPulse * 0.22);
      flakeRig.rotation.y = elapsed * (0.75 + inspectPulse * 2.5);
      snowflakeMat.emissiveIntensity = Math.min(0.82, 0.18 + nightF * 0.08 + inspectPulse * 0.52);
      charmHaloMat.opacity = Math.min(0.42, 0.03 + inspectPulse * 0.36);
      const hs = 0.18 + inspectPulse * 0.22 + 0.02 * Math.sin(elapsed * 3.1);
      charmHalo.scale.set(hs, hs, 1);

      looseSheet.rotation.x = -Math.PI * 0.5 + Math.sin(elapsed * 3.4) * (0.018 + inspectPulse * 0.07);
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

  const steamTex = safeGlowDisc(worldTex);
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

  const glowTex = safeGlowDisc(worldTex);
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
 * 构建英雄级道具②-B：现代原木与拉丝铝合金中学教室公告课表架（P1-2：稳固四腿原木画架 + 四腿逐脚独立接地接触暗影！）
 */
function buildClassroomTimetableStand(THREE, tracker, H, mats) {
  const root = new THREE.Group();
  root.name = 'prologue_classroom_timetable_easel';

  // 柔和整体底影 + 四条画架腿脚底逐一补足清晰接地 AO 暗影（彻底消灭画架腿悬浮感！）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.28,
    d: 0.98,
    opacity: 0.28,
    y: 0.008,
    color: 0x22160c,
    shape: 'rect',
  });
  shadow.position.set(0, 0.008, -0.20);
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
  const footPadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e242d,
    roughness: 0.88,
  }));

  // 稳固四腿现代原木 A 字公告画架（前双斜腿 + 后双八字撑腿 + 防滑橡胶脚垫 + 横撑 + 粉笔搁板）
  const frontLegGeo = tracker.geo(new THREE.BoxGeometry(0.056, 1.86, 0.056));
  const backLegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 1.82, 0.052));
  const footCapGeo = tracker.geo(new THREE.BoxGeometry(0.064, 0.036, 0.064));

  [-0.39, 0.39].forEach((lx) => {
    const leg = new THREE.Mesh(frontLegGeo, birchMat);
    leg.position.set(lx, 0.93, 0.06);
    leg.rotation.x = -0.09;
    const footX = lx;
    const footZ = 0.06 + 0.93 * Math.sin(0.09); // 底部脚垫落点 z ≈ +0.144
    const footCap = new THREE.Mesh(footCapGeo, footPadMat);
    footCap.position.set(footX, 0.018, footZ);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.28,
      d: 0.28,
      opacity: 0.56,
      y: 0.010,
      color: 0x1c1108,
      shape: 'oval',
    });
    legAo.position.set(footX, 0.010, footZ);
    root.add(leg, footCap, legAo);
  });

  [-0.32, 0.32].forEach((lx) => {
    const bLeg = new THREE.Mesh(backLegGeo, birchMat);
    bLeg.position.set(lx, 0.89, -0.28);
    bLeg.rotation.x = 0.28;
    const footX = lx;
    const footZ = -0.28 - 0.91 * Math.sin(0.28); // 后腿底部脚垫落点 z ≈ -0.531
    const footCap = new THREE.Mesh(footCapGeo, footPadMat);
    footCap.position.set(footX, 0.018, footZ);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.28,
      d: 0.28,
      opacity: 0.54,
      y: 0.010,
      color: 0x1c1108,
      shape: 'oval',
    });
    legAo.position.set(footX, 0.010, footZ);
    root.add(bLeg, footCap, legAo);
  });

  const backCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.042, 0.042)), birchMat);
  backCross.position.set(0, 0.38, -0.42);
  const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.044, 0.14)), birchMat);
  shelf.position.set(0, 0.97, 0.11);
  const crossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.044, 0.044)), birchMat);
  crossLow.position.set(0, 0.36, 0.11);
  // 顶铰黄铜合页 + 左右金属防滑限位拉杆（加强 A 字公告木架结构真实感）
  [-0.34, 0.34].forEach((hx) => {
    const hingePin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 10)), mats.brassBuckle);
    hingePin.rotation.z = Math.PI * 0.5;
    hingePin.position.set(hx, 1.78, -0.025);
    const stayBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.022, 0.50)), brushedAlumMat);
    stayBar.position.set(hx, 0.58, -0.14);
    root.add(hingePin, stayBar);
  });
  // 搁架上的粉笔盒、木直尺、磁性黑板擦与 3 支彩色粉笔
  const chalkBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.15, 0.055, 0.095)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.85 }))
  );
  chalkBox.position.set(-0.28, 1.02, 0.12);
  const eraser = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.13, 0.036, 0.048)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b485b, roughness: 0.72 }))
  );
  eraser.position.set(-0.08, 1.01, 0.13);
  [0xfef9c3, 0xfecdd3, 0xbfdbfe].forEach((chHex, ci) => {
    const ch = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.068, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: chHex, roughness: 0.90 }))
    );
    ch.rotation.z = Math.PI * 0.5;
    ch.rotation.y = (ci - 1) * 0.12;
    ch.position.set(-0.14 + ci * 0.05, 0.998, 0.155);
    root.add(ch);
  });
  const ruler = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.40, 0.012, 0.040)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a462, roughness: 0.65 }))
  );
  ruler.position.set(0.18, 0.998, 0.12);
  ruler.rotation.y = 0.08;
  root.add(backCross, shelf, crossLow, chalkBox, eraser, ruler);

  // 清爽现代铝合金包边 + 四角防撞护角 + 原木内框中学公告栏
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.44, 0.03);
  boardGroup.rotation.x = -0.09;
  root.add(boardGroup);

  const boardW = 1.02;
  const boardH = 0.78;
  const backing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boardW, boardH, 0.036)), darkCorkBackMat);
  boardGroup.add(backing);

  // 四边拉丝铝合金细框 + 四角金属连接护角
  const railHGeo = tracker.geo(new THREE.BoxGeometry(boardW + 0.05, 0.032, 0.052));
  const railVGeo = tracker.geo(new THREE.BoxGeometry(0.032, boardH + 0.05, 0.052));
  const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.058));
  const topRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  topRail.position.set(0, boardH * 0.5 + 0.014, 0.004);
  const botRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  botRail.position.set(0, -boardH * 0.5 - 0.014, 0.004);
  const leftRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  leftRail.position.set(-boardW * 0.5 - 0.014, 0, 0.004);
  const rightRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  rightRail.position.set(boardW * 0.5 + 0.014, 0, 0.004);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    const corner = new THREE.Mesh(cornerGeo, mats.brassBuckle);
    corner.position.set(sx * (boardW * 0.5 + 0.014), sy * (boardH * 0.5 + 0.014), 0.005);
    boardGroup.add(corner);
  });
  boardGroup.add(topRail, botRail, leftRail, rightRail);

  const timetableTex = createSummerTimetableTexture(THREE, tracker, H);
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

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const duskF = (env && env.duskFactor) || 0.25;

      if (boardFaceMat) {
        boardFaceMat.emissiveIntensity = 0.12 + duskF * 0.10 + inspectPulse * 0.34;
      }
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
    color: 0xeaf4fc,
    emissive: new THREE.Color(isBollard ? 0xffe0a8 : 0xbce0ff),
    emissiveIntensity: 0.78,
    roughness: 0.22,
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

  const glowTex = safeGlowDisc(worldTex);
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
      ledPanelMat.emissiveIntensity = Math.min(0.84, (0.48 + nightF * 0.34) * breath);
      if (mistConeMat && mistHalo) {
        mistConeMat.opacity = Math.min(0.24, (0.06 + nightF * 0.10 + fogF * 0.06) * breath);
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
  // 1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与精准分离平放课本（x = 2.95, z = -2.58，留足距斑马线左缘 >= 0.20m 与排水沟净空，零陷地零穿模！）
  // ==========================================================================
  const satchelEnsemble = buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats);
  satchelEnsemble.group.position.set(2.95, 0.001, -2.58);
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
  // 3. R5 英雄级器物③：现代日式极简铝合金 LED 路灯与人行照明矮柱（cornerLanternSpecs[1] 东移至 (20.15, 0.18, -4.78)，距花坛右缘 72cm、东树池 89cm，100% 根治扎穿花坛！）
  // ==========================================================================
  const cornerLanternSpecs = [
    { x: 4.55, y: 0.18, z: -5.85, ry: -Math.PI * 0.5, height: 3.55, isBollard: false },
    { x: 20.15, y: 0.18, z: -4.78, ry: -Math.PI * 0.5, height: 3.85, isBollard: false },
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
  // 4.2 右半雨夜路缘：彻底清理书包旁无纹理灰白扁丸碎石（P0-4），仅保留远侧洁净深色湿落叶点缀
  const rightScatterSpecs = [
    { type: 'leaves', x: 16.05, z: -3.02, count: 14, width: 2.4, depth: 0.68, scale: 0.80, color: 0x4c5e5a, seed: 419, y: 0.011 },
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

  // 4.3 左侧窗外矮灌丛（精准落在教室外墙 z = -5.19 与前排国槐树根/叶冠 z <= -7.60 之间的安全带，零叠冠穿模）
  const outdoorBushSpecs = [
    { x: -6.65, y: 0, z: -6.55, w: 2.0, h: 1.25, d: 1.15, color: 0xcbf5b8, seed: 601 },
    { x: -2.85, y: 0, z: -6.60, w: 1.9, h: 1.20, d: 1.15, color: 0xdaf6be, seed: 613 },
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

  // 4.4 右侧街角精雕湿润水洗石花坛灌丛（x = 18.65, z = -4.45，带基座踢脚、倒角压顶与立面凹缝饰线，与东移后的 LED 路灯 20.15 保持 72cm 净距零穿模！）
  const streetPlanter = new THREE.Group();
  streetPlanter.name = 'prologue_street_corner_planter';
  streetPlanter.position.set(18.65, 0.18, -4.45);
  const planterShadow = H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.16,
    opacity: 0.42,
    y: 0.008,
    color: 0x060b14,
    shape: 'rect',
  });
  const planterTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.64,
    metalness: 0.10,
  }));
  const planterPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.07, 0.90)), planterTrimMat);
  planterPlinth.position.y = 0.035;
  const planterBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.34, 0.82)), mats.planterConcrete);
  planterBox.position.y = 0.24;
  // 正面两道现代建筑凹缝饰条与深暗培土顶面
  [-0.44, 0.44].forEach((px) => {
    const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.30, 0.84)), planterTrimMat);
    seam.position.set(px, 0.24, 0);
    streetPlanter.add(seam);
  });
  const planterSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.36, 0.04, 0.72)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.96 }))
  );
  planterSoil.position.y = 0.41;
  const planterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.068, 0.92)), planterTrimMat);
  planterRim.position.y = 0.435;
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
  streetPlanter.add(planterShadow, planterPlinth, planterBox, planterSoil, planterRim, streetHedge);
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

  // P0-2：默认 100% 隐藏 3 处微交互地面裸露发光圆环（visible = false, uOpacity = 0；100% 保留全部 [E] 交互触发热区！）
  const markerColors = [0x93c5fd, 0xffe29a, 0xf7c97e];
  function hidePropsFloorMarker(mk) {
    if (!mk) return;
    if (mk.group) {
      mk.group.visible = false;
      mk.group.userData = Object.assign({}, mk.group.userData, { isFloorMarker: true });
    }
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  }
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0xfde68a,
      radius: 0.56,
      isPortal: false,
      opacity: 0,
    });
    mk.group.position.set(item.x, 0, item.z);
    hidePropsFloorMarker(mk);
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
      hidePropsFloorMarker(interactMarkers[i]);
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
