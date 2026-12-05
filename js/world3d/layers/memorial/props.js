/**
 * js/world3d/layers/memorial/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 毕业生纪念林（memorial）— 细致物品景与学院回忆微交互层（Props Layer）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、无 DOM 安全兜底与全量 tracker 释放规范：
 *   1. 英雄物品景 ①「系满丝带的祈愿银桦枝架」（x: -5.35, z: -3.55）：
 *      白石八角基座 + 覆雪银桦曲木门架 + 5 条皇家蓝/冰青/银白/香槟金/浅樱窄幅丝绸祈愿带
 *      （H.createDrapedFabricBanner 错相风摆）+ 悬铃与木牌篮，与基底三姐妹主树形成诗意对景。
 *   2. 英雄物品景 ②「历届毕业生刻名白石纪念碑」（x: 12.35, z: -3.25）：
 *      精雕尖顶白石碑座 + H.createOrnateFramePainting（withPointLight: false）嵌入高精清晰
 *      历届毕业生刻名白石铭文 CanvasTexture，严格压低自发光保障字迹锐利绝不过曝。
 *   3. 英雄物品景 ③「林径白石长凳与毕业生手记书堆」（x: -8.55, z: 2.38）：
 *      雕花白石长凳 + H.createDetailedBookstack + 系蓝丝带毕业生手记与北极铃兰小花束。
 *   4. 英雄物品景 ④ 4 座雕花复古铸铁纪念林灯柱（H.createCarvedLanternPost, withLight: false），
 *      全部立于北侧林缘安全位，绝不遮挡中央行走通道、主角或主树/木桥视野。
 *   5. 次级微细节：耐寒北极铃兰与霜花花丛（H.createLayeredFoliageCluster flowerbed + 3D 垂钟花茎）、
 *      地面飘落光瓣 / 残雪 / 落叶 / 祈愿纸笺（H.createGroundScatterCluster）、局部光尘柱
 *      （H.createSunbeamDustMotes），每件器物必配 H.createContactShadowDecal 彻底去悬浮。
 *   6. 新增 3 处原著感 [E] 微交互（坐标严格在 walkBounds 内且与全部既有出口/交互点间距 >= 2.45m），
 *      均配 H.createFloorMarker 与可复用轻动画响应。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function safeGetPbrMaps(worldTex, kind) {
  if (!worldTex) return null;
  try {
    if (typeof worldTex.pbrMaps === 'function') return worldTex.pbrMaps(kind);
    const bumpMap = worldTex.bumps && worldTex.bumps[kind] ? worldTex.bumps[kind] : null;
    const roughnessMap = worldTex.roughness && worldTex.roughness[kind] ? worldTex.roughness[kind] : null;
    return (bumpMap || roughnessMap) ? { bumpMap, roughnessMap } : null;
  } catch (_) {
    return null;
  }
}

function safeGetGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
}

function safeGetStoneTex(worldTex, style) {
  if (!worldTex || typeof worldTex.stoneWall !== 'function') return null;
  try {
    return worldTex.stoneWall(style);
  } catch (_) {
    return null;
  }
}

/** 程序化银桦木皮贴图（用于祈愿银桦枝架，无 DOM 时安全返回 null） */
function createArborBirchBarkTexture(THREE, tracker) {
  const w = 256;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#dae4ef');
  g.addColorStop(0.45, '#f2f7fc');
  g.addColorStop(1, '#d5e0ec');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  let s = 82419;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 95; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const lw = 14 + rng() * 44;
    const lh = 1.5 + rng() * 3.2;
    ctx.fillStyle = `rgba(48, 60, 78, ${(0.34 + rng() * 0.40).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, lw * 0.5, lh * 0.5, (rng() - 0.5) * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  return createCanvasTex(THREE, tracker, canvas, { repeat: true, rx: 1, ry: 2.2 });
}

/**
 * 程序化绘制：「圣阿斯拉历届毕业生刻名白石铭文」高清纹理
 * 清透雪白石底 + 深蓝石刻阴文 + 香槟金细框与八芒冰晶校徽（低自发光绝不过曝）
 */
function createAlumniRollTabletTexture(THREE, tracker) {
  const w = 512;
  const h = 640;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 温润雪瓷白石碑面渐变
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#eff5fc');
  bg.addColorStop(0.5, '#e2ebf5');
  bg.addColorStop(1.0, '#d2dfee');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细腻天然白石颗粒纹理
  let s = 31907;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 620; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(56, 78, 112, 0.06)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 1.5 + rng() * 5);
  }

  // 双重皇家蓝与香槟金铭刻线框
  ctx.strokeStyle = '#c9a458';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // 顶部圣阿斯拉雪晶校徽
  const cx = w * 0.5;
  const crestY = 82;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, crestY, 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#b88f3d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 22 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, crestY);
    ctx.lineTo(cx + Math.cos(a) * len, crestY + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(cx, crestY, 5, 0, Math.PI * 2);
  ctx.fill();

  // 碑题
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#142952';
  ctx.font = 'bold 28px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('圣阿斯拉 · 毕业生刻名录', cx, 138);

  ctx.fillStyle = '#3b598a';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('ROLL OF GRADUATES · MEMORIAL GROVE', cx, 166);

  // 分隔金线
  ctx.strokeStyle = '#c59e50';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 188);
  ctx.lineTo(w - 64, 188);
  ctx.stroke();

  // 历届毕业生清雅刻名条列
  const entries = [
    { yr: '星历 712 届', name: '安娜·贝尔 · 水系首席', note: '“愿澄澈流水铭记每一次初雪”' },
    { yr: '星历 719 届', name: '艾诺 · 冰系静室八席', note: '“静默之霜，护佑归途安稳”' },
    { yr: '星历 726 届', name: '贝阿特丽丝·维斯特利亚', note: '“林间微风常在，长姐静候重逢”' },
    { yr: '星历 729 届', name: '爱丽丝·维斯特利亚', note: '“莫忘午后暖阳与并肩的笑声”' },
    { yr: '星历 735 届', name: '致每一位即将启程的学子', note: '“愿你从容行路，亦能悠闲度日”' },
  ];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const rowY = 232 + i * 74;

    // 淡蓝底纹分隔条
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 88, 235, 0.055)' : 'rgba(201, 164, 88, 0.065)';
    ctx.fillRect(46, rowY - 26, w - 92, 62);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1658eb';
    ctx.font = 'bold 16px "Microsoft YaHei", serif';
    ctx.fillText(`✦ ${e.yr}`, 58, rowY - 8);

    ctx.fillStyle = '#132447';
    ctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(e.name, 164, rowY - 8);

    ctx.fillStyle = '#475b78';
    ctx.font = '15px "Microsoft YaHei", serif';
    ctx.fillText(e.note, 72, rowY + 18);
  }

  // 底部印记
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 586);
  ctx.lineTo(w - 96, 586);
  ctx.stroke();

  ctx.fillStyle = '#29487a';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('霜花常青 · 纪念林白石堂立', cx, 606);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：「毕业生林间手记」皇家蓝烫金皮革封面贴图
 */
function createGraduateDiaryCoverTexture(THREE, tracker) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1e40af');
  g.addColorStop(0.55, '#173282');
  g.addColorStop(1, '#0f2057');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = 122;
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.stroke();

  // 简笔银桦叶与雪星
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.quadraticCurveTo(cx + 22, cy, cx, cy + 26);
  ctx.quadraticCurveTo(cx - 22, cy, cx, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24);
  ctx.lineTo(cx, cy + 24);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('纪念林手记', cx, 208);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('NOTES OF SAINT ASRA', cx, 240);

  ctx.fillStyle = '#e5c16b';
  ctx.font = '12px "Microsoft YaHei", serif';
  ctx.fillText('白桦林径 · 毕业生寄语', cx, 272);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 英雄物品景 ①：系满祈愿丝带的银桦枝架（H.createDrapedFabricBanner 错相轻摆 + 悬铃 + 接触阴影）
 */
function buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.85,
    d: 1.95,
    opacity: 0.42,
    y: 0.010,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角白石低台基 + 皇家蓝细饰带
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.12, 1.24, 0.14, 8)), mats.ashlarStone);
  plinthA.position.y = 0.07;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.96, 1.02, 0.08, 8)), mats.marbleTrim);
  plinthB.position.y = 0.18;
  const blueRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.99, 0.022, 6, 8)), mats.royalBlue);
  blueRim.rotation.x = Math.PI * 0.5;
  blueRim.rotation.z = Math.PI / 8;
  blueRim.position.y = 0.15;
  root.add(plinthA, plinthB, blueRim);

  // 左右弯曲银桦树干立柱 + 交错顶拱横枝（CatmullRomCurve3 + TubeGeometry）
  const leftPostCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.20, 0.04),
    new THREE.Vector3(-0.96, 1.25, 0.08),
    new THREE.Vector3(-0.82, 2.32, 0.02),
    new THREE.Vector3(-0.32, 2.82, -0.02),
  ]);
  const rightPostCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.88, 0.20, -0.04),
    new THREE.Vector3(0.96, 1.25, -0.06),
    new THREE.Vector3(0.82, 2.34, 0.0),
    new THREE.Vector3(0.32, 2.82, 0.02),
  ]);
  const crossBoughCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.28, 2.48, 0.06),
    new THREE.Vector3(-0.62, 2.66, 0.04),
    new THREE.Vector3(0.0, 2.74, 0.0),
    new THREE.Vector3(0.62, 2.66, -0.04),
    new THREE.Vector3(1.28, 2.50, -0.06),
  ]);

  const leftPost = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(leftPostCurve, 16, 0.082, 8, false)), mats.birchBark);
  leftPost.castShadow = true;
  const rightPost = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rightPostCurve, 16, 0.082, 8, false)), mats.birchBark);
  rightPost.castShadow = true;
  const crossBough = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crossBoughCurve, 18, 0.062, 8, false)), mats.birchBark);
  crossBough.castShadow = true;
  root.add(leftPost, rightPost, crossBough);

  // 白石柱袜、香槟金束环与顶心雪晶星饰
  for (const sx of [-0.88, 0.88]) {
    const sock = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.17, 0.26, 8)), mats.marbleTrim);
    sock.position.set(sx, 0.34, sx < 0 ? 0.04 : -0.04);
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 12)), mats.gold);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(sx, 0.46, sx < 0 ? 0.04 : -0.04);
    root.add(sock, ring);
  }
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), mats.gold);
  crestStar.scale.set(0.85, 1.45, 0.85);
  crestStar.position.set(0, 2.94, 0);
  root.add(crestStar);

  // 顶部一簇轻盈覆雪银桦枝叶点缀
  const crownLeaves = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'birch',
    width: 1.55,
    height: 0.95,
    depth: 0.85,
    layers: 6,
    seed: 719,
    color: 0xf2f8ff,
    swayAmp: 0.042,
    withShadow: false,
  });
  crownLeaves.position.set(-0.78, 2.82, 0.04);
  root.add(crownLeaves);

  // 5 条错落系挂的皇家蓝 / 冰青 / 银雪白 / 香槟金 / 浅樱丝绸祈愿带（H.createDrapedFabricBanner）
  const ribbonSpecs = [
    { x: -0.78, y: 2.58, z: 0.06, ry: 0.14, w: 0.15, h: 1.42, pCol: '#1658eb', aCol: '#e5c16b', phase: 0.2 },
    { x: -0.38, y: 2.68, z: 0.05, ry: -0.08, w: 0.14, h: 1.58, pCol: '#7dd3fc', aCol: '#f4f9ff', phase: 1.3 },
    { x: 0.0,   y: 2.71, z: 0.04, ry: 0.04, w: 0.16, h: 1.66, pCol: '#e5c16b', aCol: '#fff8dc', phase: 2.4 },
    { x: 0.38,  y: 2.68, z: 0.02, ry: 0.10, w: 0.14, h: 1.54, pCol: '#e6f2ff', aCol: '#60a5fa', phase: 3.5 },
    { x: 0.78,  y: 2.59, z: -0.02, ry: -0.16, w: 0.15, h: 1.40, pCol: '#e8a8bc', aCol: '#f6d88b', phase: 4.6 },
  ];
  const ribbons = [];
  const knotGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 6));
  for (let i = 0; i < ribbonSpecs.length; i++) {
    const rs = ribbonSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: rs.w,
      height: rs.h,
      primaryColor: rs.pCol,
      accentColor: rs.aCol,
      emblem: 'none',
      pleats: 2,
      foldDepth: 0.026,
      swallowtail: true,
      fringe: false,
      withRod: false,
      anchor: 'top',
    });
    banner.position.set(rs.x, rs.y, rs.z);
    banner.rotation.y = rs.ry;
    root.add(banner);

    const knot = new THREE.Mesh(knotGeo, mats.gold);
    knot.position.set(rs.x, rs.y + 0.015, rs.z);
    root.add(knot);
    ribbons.push({ banner, phase: rs.phase });
  }

  // 两枚小巧黄铜风铃悬于外端，交互时清脆摇摆
  const chimes = [];
  const bellGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.095, 8, 1, true));
  const cordGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 5));
  for (const side of [-1, 1]) {
    const chimePivot = new THREE.Group();
    chimePivot.position.set(side * 1.12, 2.52, side * -0.04);
    const cord = new THREE.Mesh(cordGeo, mats.gold);
    cord.position.y = -0.13;
    const bell = new THREE.Mesh(bellGeo, mats.gold);
    bell.position.y = -0.28;
    chimePivot.add(cord, bell);
    root.add(chimePivot);
    chimes.push({ pivot: chimePivot, side });
  }

  // 基座前缘胡桃木祈愿笺小篮
  const basket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.16, 8)), mats.walnut);
  basket.position.set(0.46, 0.30, 0.38);
  const tagMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.84 }));
  for (let k = 0; k < 4; k++) {
    const tag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.12, 0.01)), tagMat);
    tag.position.set(0.42 + k * 0.025, 0.39, 0.36 + (k % 2) * 0.03);
    tag.rotation.z = (k - 1.5) * 0.18;
    root.add(tag);
  }
  root.add(basket);

  // 祈愿共鸣柔和冰青微光环（无 PointLight）
  const glowTex = safeGetGlowDisc(worldTex);
  const auraMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let auraSprite = null;
  if (auraMat) {
    auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(0, 1.95, 0.18);
    auraSprite.scale.set(2.3, 2.1, 1);
    root.add(auraSprite);
  }

  let wishWaveTimer = 0;

  return {
    group: root,
    triggerWishWave() {
      wishWaveTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (wishWaveTimer > 0) wishWaveTimer = Math.max(0, wishWaveTimer - dt);
      const waveBoost = wishWaveTimer > 0 ? Math.sin(Math.min(1, wishWaveTimer / 3.2) * Math.PI) : 0;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      crownLeaves.update(elapsed, env);
      const swayStr = 0.55 + wind * 1.45 + waveBoost * 1.65;
      for (let i = 0; i < ribbons.length; i++) {
        ribbons[i].banner.sway(elapsed + ribbons[i].phase, swayStr);
      }
      for (let i = 0; i < chimes.length; i++) {
        const ch = chimes[i];
        ch.pivot.rotation.z = Math.sin(elapsed * (2.4 + waveBoost * 4.5) + ch.side) * (0.06 + wind * 0.08 + waveBoost * 0.24);
      }
      crestStar.rotation.y = elapsed * (0.65 + waveBoost * 2.2);

      if (auraMat && auraSprite) {
        auraMat.opacity = Math.min(0.68, 0.14 + duskF * 0.12 + nightF * 0.18 + waveBoost * 0.42);
        const sc = 2.1 + waveBoost * 0.85 + Math.sin(elapsed * 1.8) * 0.10;
        auraSprite.scale.set(sc, sc * 0.9, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ②：精雕「刻名白石毕业生纪念碑」（定制尖顶白石碑座 + H.createOrnateFramePainting 铭文）
 */
function buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.65,
    d: 1.65,
    opacity: 0.44,
    y: 0.010,
    color: 0x101c34,
    shape: 'rect',
  });
  root.add(shadow);

  // 两级倒角白石碑座 + 皇家蓝细饰条
  const stepA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.18, 1.08)), mats.ashlarStone);
  stepA.position.y = 0.09;
  stepA.receiveShadow = true;
  const stepB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.16, 0.88)), mats.marbleTrim);
  stepB.position.y = 0.26;
  stepB.receiveShadow = true;
  const blueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.90, 0.04, 0.92)), mats.royalBlue);
  blueBand.position.y = 0.20;
  root.add(stepA, stepB, blueBand);

  // 主白石碑体、左右雕花小石柱与哥特尖顶碑帽
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 2.15, 0.34)), mats.ashlarStone);
  steleBody.position.set(0, 1.42, 0);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  root.add(steleBody);

  for (const sx of [-0.78, 0.78]) {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, 2.18, 10)), mats.marbleTrim);
    col.position.set(sx, 1.43, 0.06);
    col.castShadow = true;
    const colCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.26)), mats.marbleTrim);
    colCap.position.set(sx, 2.52, 0.06);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.016, 6, 12)), mats.gold);
    colGold.rotation.x = Math.PI * 0.5;
    colGold.position.set(sx, 2.44, 0.06);
    root.add(col, colCap, colGold);
  }

  // 哥特尖顶白石碑檐与香槟金雪晶顶饰
  const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.14, 0.48)), mats.marbleTrim);
  cornice.position.set(0, 2.56, 0.02);
  const gableGeo = tracker.geo(new THREE.ConeGeometry(0.96, 0.68, 4));
  gableGeo.rotateY(Math.PI * 0.25);
  const gable = new THREE.Mesh(gableGeo, mats.ashlarStone);
  gable.scale.set(1.26, 1.0, 0.38);
  gable.position.set(0, 2.94, 0.02);
  gable.castShadow = true;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), mats.gold);
  finial.scale.set(0.8, 1.45, 0.8);
  finial.position.set(0, 3.42, 0.02);
  // 碑檐薄雪枕
  const roofSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 8, 6)), mats.snow);
  roofSnow.scale.set(1.65, 0.24, 0.62);
  roofSnow.position.set(-0.28, 2.66, 0.08);
  root.add(cornice, gable, finial, roofSnow);

  // 核心组件：H.createOrnateFramePainting（strictly withPointLight: false）嵌套高清历届刻名铭文
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.32,
    height: 1.66,
    frameWidth: 0.09,
    subject: 'alpine',
    seed: 712,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.46, 0.175);

  const rollTex = createAlumniRollTabletTexture(THREE, tracker);
  let tabletFaceMat = null;
  if (rollTex) {
    tabletFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: rollTex,
      emissiveMap: rollTex,
      emissive: new THREE.Color(0xcce4ff),
      // 严控常态低自发光，保障白石刻字清晰锐利绝不过曝！
      emissiveIntensity: 0.05,
      roughness: 0.56,
      metalness: 0.04,
    }));
    const tabletFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 1.40)), tabletFaceMat);
    tabletFace.position.z = 0.036;
    ornateFrame.add(tabletFace);
  }
  root.add(ornateFrame);

  // 碑前左右两座小巧白石献花钵
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.075, 0.08),
    new THREE.Vector2(0.145, 0.20),
    new THREE.Vector2(0.135, 0.26),
    new THREE.Vector2(0.155, 0.29),
    new THREE.Vector2(0.11, 0.29),
  ], 10));
  const flowerBudGeo = tracker.geo(new THREE.SphereGeometry(0.042, 6, 6));
  const flowerBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.22,
    roughness: 0.35,
  }));
  for (const sx of [-0.74, 0.74]) {
    const urn = new THREE.Mesh(urnGeo, mats.marbleTrim);
    urn.position.set(sx, 0.34, 0.30);
    root.add(urn);
    for (let k = 0; k < 3; k++) {
      const bud = new THREE.Mesh(flowerBudGeo, flowerBudMat);
      bud.position.set(sx + (k - 1) * 0.055, 0.65 + (k === 1 ? 0.04 : 0), 0.30 + (k % 2) * 0.03);
      root.add(bud);
    }
  }

  // 交互微光环（柔和冰蓝，绝不洗白碑文）
  const glowTex = safeGetGlowDisc(worldTex);
  const crestHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let crestHalo = null;
  if (crestHaloMat) {
    crestHalo = new THREE.Sprite(crestHaloMat);
    crestHalo.position.set(0, 3.42, 0.10);
    crestHalo.scale.set(1.45, 1.45, 1);
    root.add(crestHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateFrame.update(elapsed, env);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;

      if (tabletFaceMat) {
        // 压低自发光范围 [0.04, 0.24]，清晰可读
        tabletFaceMat.emissiveIntensity = Math.min(0.24, 0.04 + duskF * 0.04 + nightF * 0.09 + inspectPulse * 0.10);
      }
      finial.rotation.y = elapsed * (0.7 + inspectPulse * 2.6);
      if (crestHaloMat && crestHalo) {
        crestHaloMat.opacity = Math.min(0.62, 0.12 + duskF * 0.10 + nightF * 0.16 + inspectPulse * 0.36);
        const sc = 1.35 + inspectPulse * 0.55;
        crestHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ③：林径白石长凳 + 毕业生手记书堆（H.createDetailedBookstack + 铃兰花束）
 */
function buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 长凳必配接地接触阴影
  const benchShadow = H.createContactShadowDecal(tracker, {
    w: 2.18,
    d: 1.12,
    opacity: 0.42,
    y: 0.009,
    color: 0x101c34,
    shape: 'rect',
  });
  root.add(benchShadow);

  // 雕花白石长凳两侧石腿、横梁与倒角坐面
  for (const lx of [-0.54, 0.54]) {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.10, 0.54)), mats.ashlarStone);
    foot.position.set(lx, 0.05, 0);
    foot.receiveShadow = true;
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.44)), mats.marbleTrim);
    pier.position.set(lx, 0.27, 0);
    pier.castShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.48)), mats.gold);
    goldBand.position.set(lx, 0.42, 0);
    root.add(foot, pier, goldBand);
  }
  const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.10, 0.16)), mats.ashlarStone);
  tieBeam.position.set(0, 0.22, 0);
  const seatBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.06, 0.54)), mats.ashlarStone);
  seatBase.position.y = 0.46;
  const seatTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.08, 0.60)), mats.marbleTrim);
  seatTop.position.y = 0.51;
  seatTop.castShadow = true;
  seatTop.receiveShadow = true;
  const blueTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.025, 0.615)), mats.royalBlue);
  blueTrim.position.y = 0.49;
  root.add(tieBeam, seatBase, seatTop, blueTrim);

  // 坐面一角轻雪点缀
  const cornerSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 8, 6)), mats.snow);
  cornerSnow.scale.set(1.2, 0.20, 0.8);
  cornerSnow.position.set(0.56, 0.56, 0.10);
  root.add(cornerSnow);

  // 1. 长凳左端精装毕业生手记书堆（H.createDetailedBookstack）
  const seatBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 73,
    withShadow: false,
  });
  seatBookstack.position.set(-0.42, 0.55, -0.02);
  seatBookstack.rotation.y = 0.26;
  root.add(seatBookstack);

  // 2. 长凳中央系着冰蓝丝带的「林间毕业手记」可交互单本（微光轻浮响应）
  const diaryRig = new THREE.Group();
  diaryRig.position.set(0.14, 0.552, 0.04);
  diaryRig.rotation.y = -0.18;

  const coverTex = createGraduateDiaryCoverTexture(THREE, tracker);
  const diaryCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: coverTex ? 0xffffff : 0x1658eb,
    ...(coverTex ? { map: coverTex } : {}),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.06,
    roughness: 0.44,
    metalness: 0.12,
  }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x15368a, roughness: 0.55 }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));

  const bw = 0.24;
  const bd = 0.31;
  const bh = 0.048;
  const botB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.008, bd)), leatherMat);
  botB.position.y = 0.004;
  const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.016, bd - 0.018)), pageMat);
  pages.position.set(0.004, bh * 0.5, 0);
  const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), leatherMat);
  topB.position.y = bh - 0.0045;
  const coverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), diaryCoverMat);
  coverFace.rotation.x = -Math.PI * 0.5;
  coverFace.position.y = bh + 0.0015;

  // 垂出书脊外的冰青丝带书签
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.48,
  }));
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, bh * 0.55, 0.04),
    new THREE.Vector3(0.04, bh * 0.48, bd * 0.52),
    new THREE.Vector3(0.05, 0.01, bd * 0.62),
    new THREE.Vector3(0.06, -0.05, bd * 0.70),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 10, 0.005, 6, false)), ribbonMat);
  diaryRig.add(botB, pages, topB, coverFace, ribbon);

  const glowTex = safeGetGlowDisc(worldTex);
  const glintMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let glint = null;
  if (glintMat) {
    glint = new THREE.Sprite(glintMat);
    glint.position.set(0, 0.14, 0);
    glint.scale.set(0.48, 0.48, 1);
    diaryRig.add(glint);
  }
  root.add(diaryRig);

  // 3. 长凳右端系皇家蓝丝带的北极铃兰纪念花束
  const bouquet = new THREE.Group();
  bouquet.position.set(0.50, 0.57, -0.06);
  bouquet.rotation.set(0.12, -0.45, 0.06);
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f6d4f, roughness: 0.80 }));
  const bellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.22,
    roughness: 0.34,
  }));
  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.009, 0.34, 5));
  const budGeo = tracker.geo(new THREE.SphereGeometry(0.028, 7, 6));
  for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.18;
    const st = new THREE.Mesh(stemGeo, stemMat);
    st.rotation.z = Math.PI * 0.5 + a * 0.35;
    st.rotation.y = a;
    st.position.set(0, 0.015, (k - 2) * 0.018);
    const bud = new THREE.Mesh(budGeo, bellMat);
    bud.position.set(-0.14 - (k % 2) * 0.03, 0.03 + (k % 3) * 0.012, (k - 2) * 0.035);
    bouquet.add(st, bud);
  }
  const tieBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.011, 6, 12)), mats.royalBlue);
  tieBow.rotation.y = Math.PI * 0.5;
  tieBow.position.set(0.04, 0.02, 0);
  bouquet.add(tieBow);
  root.add(bouquet);

  // 4. 长凳旁落地伴生书捆（配独立接触阴影）
  const sideBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.88,
    seed: 137,
    withShadow: false,
  });
  sideBooks.position.set(-1.02, 0, 0.14);
  sideBooks.rotation.y = 0.42;
  const sideShadow = H.createContactShadowDecal(tracker, {
    w: 0.68,
    d: 0.68,
    opacity: 0.36,
    y: 0.009,
    color: 0x101c34,
    shape: 'oval',
  });
  sideShadow.position.set(-1.02, 0.009, 0.14);
  root.add(sideBooks, sideShadow);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      seatBookstack.update(elapsed);
      sideBooks.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      diaryRig.position.y = 0.552 + lift * 0.15 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      diaryRig.rotation.z = Math.sin(elapsed * 3.2) * 0.06 * lift;
      diaryRig.rotation.x = -0.14 * lift;
      diaryCoverMat.emissiveIntensity = 0.06 + duskF * 0.05 + nightF * 0.12 + lift * 0.36;

      if (glintMat && glint) {
        glintMat.opacity = Math.min(0.72, 0.16 + 0.08 * Math.sin(elapsed * 2.6) + nightF * 0.16 + lift * 0.46);
        const sc = 0.44 + lift * 0.46 + 0.05 * Math.sin(elapsed * 3.0);
        glint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ④：雕花复古铸铁纪念林灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, { height = 3.25, style = 'curved', idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.42,
    y: 0.009,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角白石灯座 + 皇家蓝细环 + 香槟金腰圈 + 轻雪点缀
  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.24, 8)), mats.ashlarStone);
  basePlinth.position.y = 0.12;
  basePlinth.receiveShadow = true;
  const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.36, 0.06, 8)), mats.royalBlue);
  collar.position.y = 0.16;
  const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.018, 6, 8)), mats.gold);
  goldRing.rotation.x = Math.PI * 0.5;
  goldRing.rotation.z = Math.PI / 8;
  goldRing.position.y = 0.24;
  const snowTouch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 8, 6)), mats.snow);
  snowTouch.scale.set(1.3, 0.30, 1.0);
  snowTouch.position.set(0.22, 0.05, 0.16);
  root.add(basePlinth, collar, goldRing, snowTouch);

  // 核心组件：H.createCarvedLanternPost（严格 withLight: false，绝不新增 PointLight）
  const post = H.createCarvedLanternPost(tracker, {
    height,
    style,
    color: 0xffd78a,
    ironColor: 0x202d42,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  post.position.y = 0.24;
  root.add(post);

  // 灯臂下系挂一条精致冰青丝带穗，随风微摆呼应纪念林主题
  const tasselPivot = new THREE.Group();
  tasselPivot.position.set(style === 'curved' ? 0.26 : 0.11, 0.24 + height - 0.18, 0);
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.58,
    side: THREE.DoubleSide,
  }));
  const tassel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.055, 0.46)), tasselMat);
  tassel.position.y = -0.23;
  tasselPivot.add(tassel);
  root.add(tasselPivot);

  return {
    group: root,
    update(elapsed, env) {
      post.update(elapsed, env);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      tasselPivot.rotation.z = Math.sin(elapsed * (2.2 + wind * 2.0) + idx * 1.4) * (0.08 + wind * 0.18);
      tasselPivot.rotation.x = Math.cos(elapsed * 1.7 + idx) * (0.05 + wind * 0.08);
    },
  };
}

/**
 * 次级微细节：耐寒北极铃兰与银雪花丛（H.createLayeredFoliageCluster flowerbed + 3D 垂钟铃兰花茎 + 接触阴影）
 */
function buildLilyOfTheValleyPatch(THREE, tracker, H, mats, { width = 1.25, depth = 0.85, seed = 1 } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: width + 0.35,
    d: depth + 0.35,
    opacity: 0.34,
    y: 0.009,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  const cluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width,
    height: 0.62,
    depth,
    layers: 6,
    seed,
    color: 0xf0f8ff,
    swayAmp: 0.048,
    withShadow: false,
  });
  root.add(cluster);

  // 3D 垂钟北极铃兰花茎（雪瓷白铃铛 + 淡金花蕊）
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2e6d56, roughness: 0.78 }));
  const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.24,
    roughness: 0.22,
    clearcoat: 0.8,
    side: THREE.DoubleSide,
  }));
  const bellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.072),
    new THREE.Vector2(0.020, 0.060),
    new THREE.Vector2(0.034, 0.030),
    new THREE.Vector2(0.048, 0.006),
    new THREE.Vector2(0.054, 0.0),
  ], 8));

  const stems = [];
  const count = 4;
  for (let i = 0; i < count; i++) {
    const sg = new THREE.Group();
    const ox = ((i / (count - 1)) - 0.5) * width * 0.56;
    const oz = (i % 2 === 0 ? 1 : -1) * depth * 0.16;
    const sh = 0.38 + (i % 3) * 0.09;
    const dir = i % 2 === 0 ? 1 : -1;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.05, sh * 0.65, 0.02),
      new THREE.Vector3(dir * 0.14, sh, 0.06),
      new THREE.Vector3(dir * 0.18, sh - 0.05, 0.09),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, 0.007, 5, false)), stemMat);
    const bell = new THREE.Mesh(bellGeo, bellMat);
    bell.position.set(dir * 0.18, sh - 0.12, 0.09);
    bell.rotation.z = -dir * 0.16;
    sg.add(stemMesh, bell);
    sg.position.set(ox, 0, oz);
    root.add(sg);
    stems.push({ group: sg, phase: seed * 1.3 + i * 1.4 });
  }

  return {
    group: root,
    update(elapsed, env) {
      cluster.update(elapsed, env);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;
      bellMat.emissiveIntensity = 0.20 + duskF * 0.14 + nightF * 0.32 + 0.06 * Math.sin(elapsed * 2.1 + seed);
      const amp = 0.04 + wind * 0.085;
      for (let i = 0; i < stems.length; i++) {
        const st = stems[i];
        st.group.rotation.z = Math.sin(elapsed * 2.0 + st.phase) * amp;
        st.group.rotation.x = Math.cos(elapsed * 1.55 + st.phase) * amp * 0.55;
      }
    },
  };
}

/* ============================================================================
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const ashlarPbr = safeGetPbrMaps(worldTex, 'ashlar');
  const marblePbr = safeGetPbrMaps(worldTex, 'marble');
  const stoneTex = safeGetStoneTex(worldTex, 'porcelain');
  const birchTex = createArborBirchBarkTexture(THREE, tracker);

  // 共享清透银雪白 + 皇家蓝 + 香槟金 + 银桦材质库
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4eef8,
      ...(stoneTex ? { map: stoneTex } : {}),
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.024 } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.68,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f7fe,
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.015 } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.38,
      metalness: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.38,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.06,
    })),
    birchBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f7fc,
      ...(birchTex ? { map: birchTex } : {}),
      roughness: 0.78,
      metalness: 0.03,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d3120,
      roughness: 0.74,
      metalness: 0.04,
    })),
    snow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.66,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
  };

  // ==========================================================================
  // 1. 英雄物品景 ①：系满丝带的祈愿银桦枝架（与基底三姐妹树形成左翼诗意对景）
  // ==========================================================================
  const prayerArbor = buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats);
  prayerArbor.group.position.set(-5.35, 0, -3.55);
  prayerArbor.group.rotation.y = 0.18;
  group.add(prayerArbor.group);

  // ==========================================================================
  // 2. 英雄物品景 ②：历届毕业生刻名白石纪念碑（东侧清旷林地，与西侧古碑遥相呼应）
  // ==========================================================================
  const alumniMonument = buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats);
  alumniMonument.group.position.set(12.35, 0, -3.25);
  alumniMonument.group.rotation.y = -0.26;
  group.add(alumniMonument.group);

  // ==========================================================================
  // 3. 英雄物品景 ③：林径白石长凳与毕业生手记书堆（西南低矮侧翼，绝不遮挡视野）
  // ==========================================================================
  const benchNotes = buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats);
  benchNotes.group.position.set(-8.55, 0, 2.38);
  benchNotes.group.rotation.y = Math.PI - 0.10;
  group.add(benchNotes.group);

  // ==========================================================================
  // 4. 英雄物品景 ④：4 座雕花复古铸铁纪念林灯柱（strictly withLight: false）
  // ==========================================================================
  const lampSpecs = [
    { x: -13.25, z: -2.55, ry: -0.42, height: 3.18, style: 'curved' },
    { x: -10.55, z: -3.25, ry: -0.28, height: 3.28, style: 'standing' },
    { x: 2.45,   z: -3.25, ry: 0.25,  height: 3.22, style: 'curved' },
    { x: 15.55,  z: -2.15, ry: -0.62, height: 3.18, style: 'curved' },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lampSpecs.length; i++) {
    const ls = lampSpecs[i];
    const lp = buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, {
      height: ls.height,
      style: ls.style,
      idx: i,
    });
    lp.group.position.set(ls.x, 0, ls.z);
    lp.group.rotation.y = ls.ry;
    group.add(lp.group);
    lanternPosts.push(lp);
  }

  // ==========================================================================
  // 5. 次级微细节：耐寒北极铃兰花丛 + 地面光瓣/残雪/落叶/祈愿纸笺 + 局部光尘柱
  // ==========================================================================
  const lilySpecs = [
    { x: -6.32, z: -3.22, width: 1.15, depth: 0.80, seed: 11 },
    { x: -4.42, z: -3.28, width: 1.10, depth: 0.78, seed: 23 },
    { x: 11.25, z: -3.12, width: 1.18, depth: 0.82, seed: 37 },
    { x: 13.45, z: -2.95, width: 1.15, depth: 0.80, seed: 53 },
    { x: -9.62, z: 2.38,  width: 1.02, depth: 0.72, seed: 67 },
    { x: -7.48, z: 2.38,  width: 1.02, depth: 0.72, seed: 79 },
    { x: -14.55, z: -3.65, width: 1.32, depth: 0.86, seed: 89 },
    { x: 15.85, z: -3.45, width: 1.24, depth: 0.84, seed: 97 },
  ];
  const lilyPatches = [];
  for (let i = 0; i < lilySpecs.length; i++) {
    const lp = buildLilyOfTheValleyPatch(THREE, tracker, H, mats, lilySpecs[i]);
    lp.group.position.set(lilySpecs[i].x, 0, lilySpecs[i].z);
    group.add(lp.group);
    lilyPatches.push(lp);
  }

  // 地面自然散落微细节（飘落光瓣 / 残雪 / 霜叶 / 祈愿纸笺）
  const scatters = [];
  const scatterDefs = [
    { type: 'petals', x: -2.0,  z: -1.85, count: 22, radius: 2.35, scale: 0.92, seed: 201 },
    { type: 'petals', x: -5.35, z: -2.55, count: 18, radius: 1.85, scale: 0.88, seed: 211 },
    { type: 'petals', x: 3.25,  z: 1.35,  count: 16, radius: 1.65, scale: 0.86, seed: 223 },
    { type: 'snow',   x: -11.4, z: -3.65, count: 12, radius: 1.55, scale: 0.72, color: 0xf2f8ff, seed: 307 },
    { type: 'snow',   x: 13.35, z: -3.55, count: 12, radius: 1.50, scale: 0.72, color: 0xf2f8ff, seed: 313 },
    { type: 'snow',   x: -12.4, z: 2.75,  count: 10, radius: 1.40, scale: 0.68, color: 0xf2f8ff, seed: 331 },
    { type: 'snow',   x: 13.65, z: 2.65,  count: 10, radius: 1.40, scale: 0.68, color: 0xf2f8ff, seed: 347 },
    { type: 'leaves', x: -9.45, z: 1.85,  count: 16, radius: 1.65, scale: 0.86, seed: 401 },
    { type: 'leaves', x: 14.35, z: -1.05, count: 16, radius: 1.65, scale: 0.86, seed: 409 },
    { type: 'papers', x: 12.35, z: -1.95, count: 7, width: 2.1, depth: 1.15, scale: 0.92, color: 0x1658eb, seed: 503 },
    { type: 'papers', x: -8.45, z: 1.82,  count: 6, width: 1.8, depth: 0.95, scale: 0.90, color: 0x1e40af, seed: 521 },
  ];
  for (let i = 0; i < scatterDefs.length; i++) {
    const sd = scatterDefs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sd.type,
      count: sd.count,
      ...(sd.width !== undefined ? { width: sd.width, depth: sd.depth } : { radius: sd.radius }),
      scale: sd.scale,
      ...(sd.color !== undefined ? { color: sd.color } : {}),
      seed: sd.seed,
      y: 0.015,
    });
    sc.position.set(sd.x, 0, sd.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 两束温柔局部斜阳微尘柱（连接祈愿枝架与毕业生白石碑）
  const arborMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 56,
    width: 3.4,
    height: 3.8,
    depth: 2.2,
    colors: [0xf4f9ff, 0x93c5fd, 0xfde68a, 0xfce7f3],
    size: 20,
    opacity: 0.56,
    speed: 0.26,
    seed: 811,
  });
  arborMotes.position.set(-5.35, 2.05, -3.25);
  group.add(arborMotes);

  const monumentMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 26 : 52,
    width: 3.2,
    height: 3.8,
    depth: 2.2,
    colors: [0xf4f9ff, 0xbae6fd, 0xfde68a],
    size: 20,
    opacity: 0.54,
    speed: 0.24,
    seed: 827,
  });
  monumentMotes.position.set(12.35, 2.05, -2.85);
  group.add(monumentMotes);

  // ==========================================================================
  // 6. 新增 3 处原著感 [E] 微交互（克制温柔的学院回忆轻小说笔触，全避开基底交互 >= 2.45m）
  // ==========================================================================
  const ribbonLore = [
    '几条皇家蓝与香槟金的丝带在银桦枝头轻晃，最外侧那条的末梢系着一枚小小的铜铃——风一吹过，细碎清音便落进树影里。',
    '丝带背面用工整的细笔写着往届学子的心愿：有人盼着北境早春少下几场雪，也有人只写了一句「希望下个秋日还能和朋友同桌喝热可可」。',
    '你替被晚风吹缠的一缕浅青丝带轻轻理顺，指尖还沾着微凉的露气；身旁的银桦枝沙沙作响，像是替这片林子温柔地道了一声谢。',
  ];

  const monumentLore = [
    '白石刻名碑打磨得温润素净，借着暮色还能辨认出排在前列的熟悉名字——安娜导师、艾诺老师，以及姐姐贝阿特丽丝与爱丽丝当年留下的那两行刻字。',
    '最末一行刻痕犹新，旁边留出了一小片尚待填满的空白石面：「星历 735 届 · 愿每一位从圣阿斯拉走出去的人，都能从容行路，也能悠闲度日。」',
    '石座两侧的小花钵里插着清晨新采的北极铃兰，花瓣上仍凝着一点融雪水珠，把刻在石面上的旧年星历映得清清亮亮。',
  ];

  const notesLore = [
    '白石长凳上放着一本系着冰蓝丝带的毕业生手记，翻开折角的那页写着：「林间西段石灯傍晚六点半亮起，七点前后林池边的萤火最静。」',
    '夹在书页间的干压铃兰散出淡淡草木香，旁注是一行略显潦草的小字：「听说在这里把烦恼讲给银桦树听，风就会顺路带去远山后面。」',
    '旁边的小花束用皇家蓝缎带收得整整齐齐——想必是哪位刚结束考核的毕业生留给下一位散步至此的学弟妹的小小礼物。',
  ];

  let ribbonIdx = 0;
  let monumentIdx = 0;
  let notesIdx = 0;

  const interactables = [
    {
      id: 'memorial_prayer_ribbons',
      label: '系满丝带的祈愿银桦架',
      prompt: '按 [E] 轻拂 · 系满丝带的祈愿银桦架',
      x: -5.35,
      z: -1.75,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        prayerArbor.triggerWishWave();
        sfx('chime');
        pulse({ color: 0x93c5fd, intensity: 3.4, x: -5.35, y: 2.3, z: -3.2 });
        msg(ribbonLore[ribbonIdx % ribbonLore.length], 4600);
        ribbonIdx++;
      },
    },
    {
      id: 'memorial_alumni_monument',
      label: '历届毕业生刻名白石碑',
      prompt: '按 [E] 驻足阅览 · 历届毕业生刻名白石碑',
      x: 12.65,
      z: -1.05,
      radius: 1.80,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        alumniMonument.triggerInspect();
        sfx('paper');
        pulse({ color: 0xbae6fd, intensity: 3.2, x: 12.35, y: 2.1, z: -3.0 });
        msg(monumentLore[monumentIdx % monumentLore.length], 4600);
        monumentIdx++;
      },
    },
    {
      id: 'memorial_graduate_notes',
      label: '林径石凳上的毕业手记',
      prompt: '按 [E] 翻阅 · 林径石凳上的毕业手记',
      x: -8.55,
      z: 1.35,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        benchNotes.triggerInspect();
        sfx('paper');
        pulse({ color: 0xfde68a, intensity: 3.0, x: -8.55, y: 1.1, z: 2.25 });
        msg(notesLore[notesIdx % notesLore.length], 4600);
        notesIdx++;
      },
    },
  ];

  // 为 3 处新增 [E] 微交互配置统一风格地面光环符印
  const markerColors = [0x93c5fd, 0xbae6fd, 0xfde68a];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0x93c5fd,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;

    prayerArbor.update(safeDt, safeElapsed, env);
    alumniMonument.update(safeDt, safeElapsed, env);
    benchNotes.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(safeElapsed, env);
    }
    for (let i = 0; i < lilyPatches.length; i++) {
      lilyPatches[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
    arborMotes.update(safeDt, safeElapsed, env);
    monumentMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
