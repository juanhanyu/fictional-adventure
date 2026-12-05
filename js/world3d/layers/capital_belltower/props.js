/**
 * js/world3d/layers/capital_belltower/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 雾气煤气灯、侦探线索暗痕与克制推演微交互层
 *
 * 严格遵循零 import、零新增 PointLight、不与原场景 3 出口 / 5 交互重叠（间距均 >= 2.32m）、
 * 每帧零 GC 分配、无 document 安全降级、全量 tracker.dispose() 铁律：
 *   1. 英雄道具组 A【雾气铸铁煤气灯柱群】：4 盏 H.createCarvedLanternPost（withLight: false）
 *      + 双层圆锥雾气光晕罩 + 湿青石地面暖金反射池，随雨雾微颤；
 *   2. 英雄道具组 B【檐下侦探线索暗痕小景】（x=+0.55, z=-2.52）：定制 LatheGeometry 铁箍接雨水桶、
 *      半倾倒潮湿木箱、翻开旧记事册（H.createDetailedBookstack）、破损火漆印湿润信封、
 *      定制 LatheGeometry/ExtrudeGeometry 遗落黄铜怀表壳与八角袖扣、青石板淡冰蓝魔导残灰与泥靴暗痕贴花；
 *   3. 配套小景【雾中接水木桶倒影】（x=-2.35, z=+2.64）：紧邻弯臂煤气灯柱的接水木桶与动态滴水涟漪；
 *   4. 英雄道具组 C【旧城区宵禁与钟楼修缮告示栏】（x=+5.95, z=-2.85）：雨檐木框内嵌
 *      H.createOrnateFramePainting 夜景油画 + 手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》；
 *   5. 地面微细节（H.createGroundScatterCluster）：墙角湿苔藓、暗鹅卵石、风吹湿报残页与潮湿落叶；
 *   6. R8 新增 3 处克制冷静推演口吻的西幻轻小说 [E] 微交互（带 H.createFloorMarker）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》CanvasTexture（含怀表寻物暗线注记） */
function createCurfewNoticeTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 潮湿做旧羊皮纸底色
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#ebe0c8');
  bg.addColorStop(0.55, '#dfd0b0');
  bg.addColorStop(1, '#c8b58e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 雨渍边缘暗晕
  const edgeG = ctx.createRadialGradient(192, 256, 120, 192, 256, 300);
  edgeG.addColorStop(0, 'rgba(30, 41, 59, 0)');
  edgeG.addColorStop(1, 'rgba(38, 30, 22, 0.34)');
  ctx.fillStyle = edgeG;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部深靛市政纹章抬头
  const hdr = ctx.createLinearGradient(0, 14, 384, 134);
  hdr.addColorStop(0, '#13203d');
  hdr.addColorStop(0.5, '#1d325e');
  hdr.addColorStop(1, '#101b34');
  ctx.fillStyle = hdr;
  ctx.fillRect(16, 16, 352, 118);

  ctx.strokeStyle = '#bfa054';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 336, 102);

  // 简易王都钟楼齿轮星徽
  const cx = 192;
  const cy = 62;
  ctx.strokeStyle = '#e5c87a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
    ctx.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5e4b8';
  ctx.font = 'bold 19px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都旧城区市政署 · 巡防通告', 192, 108);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('夜间宵禁与钟楼修缮告示', 192, 166);

  ctx.strokeStyle = 'rgba(30, 50, 94, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(42, 186);
  ctx.lineTo(342, 186);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2c2620';
  ctx.font = '15px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '一、旧钟楼北翼齿轮修缮期间，子夜后偶有',
    '    余震误鸣，居民听闻钟响毋须惊慌。',
    '二、雨夜煤气路灯由书报亭侧闸统一调压，',
    '    行人切勿私自拨动黄铜总阀。',
    '三、星辰祭将近，拱洞直通夜市广场，旧巷',
    '    巡逻队自二更起每半刻巡检一次。',
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 34, 214 + i * 26);
  }

  // 右下角斜钉的一枚墨迹较新的泛黄寻物字条（与檐下遗落黄铜怀表壳形成暗线呼应）
  ctx.save();
  ctx.translate(202, 422);
  ctx.rotate(-0.055);
  ctx.fillStyle = '#f8f2e2';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 7;
  ctx.fillRect(-138, -50, 276, 100);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#b49e74';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-138, -50, 276, 100);

  // 黄铜图钉
  ctx.fillStyle = '#b8862d';
  ctx.beginPath();
  ctx.arc(0, -39, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5b2121';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('【补记 · 遗失协寻】', -122, -16);
  ctx.fillStyle = '#334155';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('昨夜雨急，于拱洞檐下遗失旧黄铜怀表壳', -122, 10);
  ctx.fillText('一枚，内盖刻有旧院星纹。拾获请交档案处。', -122, 32);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 檐下带雨水洇痕与破损火漆印的湿润信封 CanvasTexture */
function createDampLetterTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 192);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#dfd3b8';
  ctx.fillRect(0, 0, 256, 192);

  // 雨水洇湿暗角
  const wet = ctx.createRadialGradient(210, 152, 10, 210, 152, 128);
  wet.addColorStop(0, 'rgba(72, 62, 48, 0.42)');
  wet.addColorStop(1, 'rgba(72, 62, 48, 0)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, 0, 256, 192);

  // 信封折痕三角形
  ctx.strokeStyle = 'rgba(92, 76, 56, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(6, 6, 244, 180);
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(128, 104);
  ctx.lineTo(248, 8);
  ctx.stroke();

  // 潦草墨水字迹与被雨水晕开的字行
  ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28, 118 + i * 14, 118 + ((i * 29) % 70), 3);
  }

  // 破损暗红火漆封蜡印（裂开一角）
  ctx.fillStyle = '#8f1d24';
  ctx.beginPath();
  ctx.arc(128, 100, 22, 0.25, Math.PI * 1.82);
  ctx.lineTo(128, 100);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5c0f15';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 淡冰蓝魔导残灰与雨夜泥靴暗痕地面贴花 CanvasTexture（优雅克制，零血腥惊悚） */
function createArcaneAshBootDecalTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);

  // 1. 若隐若现的淡冰蓝魔导残灰微光粉末带（呈风吹星尘状轻散于石缝）
  const ashGlow = ctx.createRadialGradient(246, 240, 12, 246, 240, 175);
  ashGlow.addColorStop(0.0, 'rgba(186, 230, 253, 0.42)');
  ashGlow.addColorStop(0.45, 'rgba(125, 211, 252, 0.20)');
  ashGlow.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = ashGlow;
  ctx.fillRect(0, 0, sz, sz);

  // 细碎晶灰点粒
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996;
    const rad = 18 + (i % 13) * 12;
    const px = 248 + Math.cos(a) * rad * 1.15;
    const py = 244 + Math.sin(a) * rad * 0.85;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(125, 211, 252, 0.52)';
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 4) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 三枚克制的湿泥长靴暗痕（檐下短暂停顿后折向东侧旧钟楼方向）
  function drawBootPrint(bx, by, rot, alpha) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(18, 22, 30, ${alpha})`;
    // 前掌
    ctx.beginPath();
    ctx.ellipse(0, -18, 17, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    // 后跟
    ctx.beginPath();
    ctx.ellipse(0, 24, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // 沾染鞋缘的一丝冰蓝魔导微灰边
    ctx.strokeStyle = `rgba(147, 215, 253, ${(alpha * 0.62).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -18, 19, 29, 0, -0.6, 1.3);
    ctx.stroke();
    ctx.restore();
  }

  drawBootPrint(148, 290, 0.42, 0.44);
  drawBootPrint(252, 246, 0.78, 0.48);
  drawBootPrint(362, 210, 1.24, 0.40);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 遗落黄铜怀表精致表盘 CanvasTexture */
function createPocketWatchDialTex(THREE, tracker) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b241c';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
    ctx.stroke();
  }
  // 指针定格于子夜前后
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(69, 26);
  ctx.moveTo(64, 64);
  ctx.lineTo(54, 34);
  ctx.stroke();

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
  group.name = 'capital_belltower_layer_props';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图引用（严禁传给 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.6, 1.6)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  const wetOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const crateWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x573c28,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.016,
    roughnessMap: woodRough,
    roughness: 0.66,
    metalness: 0.05,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c26,
    bumpMap: ironBump,
    bumpScale: 0.016,
    roughnessMap: ironRough,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a34e,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26354d,
    bumpMap: ashlarBump,
    bumpScale: 0.018,
    roughness: 0.44,
    metalness: 0.18,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b576b,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.56,
    metalness: 0.10,
  }));

  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b24,
    roughness: 0.36,
    metalness: 0.08,
  }));

  const darkCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const rainWetMats = [
    { mat: wetOakMat, base: 0.62 },
    { mat: crateWoodMat, base: 0.66 },
    { mat: wetSlateMat, base: 0.44 },
    { mat: plinthStoneMat, base: 0.56 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainBarrels = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：雾气铸铁煤气灯柱群（4 盏 H.createCarvedLanternPost，零 PointLight）
   *       深黑锻铁 + 暖琥珀雾感玻璃罩 + 双层柔和圆锥雾光晕罩 + 湿石地面暖金反射池
   * ========================================================================== */
  const lanternSpecs = [
    { x: -4.68, z: 2.92, style: 'curved', height: 3.05, ry: -0.14, tag: 'barrel' },
    { x: 3.15, z: 2.88, style: 'standing', height: 3.12, ry: 0.0, tag: 'lane_mid' },
    { x: 5.02, z: -2.76, style: 'curved', height: 2.95, ry: 0.14, tag: 'notice' },
    { x: 11.95, z: 2.88, style: 'standing', height: 3.20, ry: 0.0, tag: 'bell_east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.48, 24));
  poolGeo.rotateX(-Math.PI * 0.5);
  const innerConeGeo = tracker.geo(new THREE.ConeGeometry(0.92, 2.35, 16, 1, true));
  const outerConeGeo = tracker.geo(new THREE.ConeGeometry(1.58, 2.95, 18, 1, true));

  for (let i = 0; i < lanternSpecs.length; i++) {
    const spec = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffbe5c,
      ironColor: 0x151b26,
      goldTrim: true,
      withLight: false, // 严格守住零新增 PointLight 红线
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 计算灯笼玻璃罩在世界空间的中心位置，精确对齐多层雾气光晕锥与地面反光池
    const armOut = spec.style === 'curved' ? 0.68 : 0.0;
    const headX = spec.x + Math.cos(spec.ry) * armOut;
    const headZ = spec.z - Math.sin(spec.ry) * armOut;
    const headY = spec.style === 'curved' ? (spec.height + 0.08) : (spec.height + 0.34);

    // 内外双层柔和圆锥雾气光晕罩（零 PointLight 表达潮湿煤气灯氤氲感）
    const innerConeMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc668,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const innerCone = new THREE.Mesh(innerConeGeo, innerConeMat);
    innerCone.position.set(headX, headY - 1.16, headZ);

    const outerConeMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb854,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const outerCone = new THREE.Mesh(outerConeGeo, outerConeMat);
    outerCone.position.set(headX, headY - 1.46, headZ);

    // 湿石路面暖金反射池
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc466,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(headX, 0.013, headZ);

    group.add(innerCone, outerCone, pool);
    carvedLanterns.push({
      post,
      innerConeMat,
      outerConeMat,
      poolMat,
      phase: i * 1.52,
      tag: spec.tag,
    });
  }

  /* ==========================================================================
   * 辅助构件：定制 LatheGeometry 铁箍接雨水桶（含波光水面、动态滴水珠与扩散涟漪环）
   * ========================================================================== */
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.355, 0.44),
    new THREE.Vector2(0.335, 0.68),
    new THREE.Vector2(0.30, 0.86),
    new THREE.Vector2(0.275, 0.86),
    new THREE.Vector2(0.275, 0.78),
  ];
  const barrelBodyGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 18));
  const barrelHoopGeoA = tracker.geo(new THREE.TorusGeometry(0.326, 0.016, 6, 20));
  const barrelHoopGeoB = tracker.geo(new THREE.TorusGeometry(0.354, 0.016, 6, 20));
  const barrelHoopGeoC = tracker.geo(new THREE.TorusGeometry(0.312, 0.015, 6, 20));
  const barrelWaterGeo = tracker.geo(new THREE.CircleGeometry(0.276, 20));
  barrelWaterGeo.rotateX(-Math.PI * 0.5);
  const barrelRippleGeo = tracker.geo(new THREE.RingGeometry(0.04, 0.068, 20));
  barrelRippleGeo.rotateX(-Math.PI * 0.5);
  const dripDropGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));
  dripDropGeo.scale(0.85, 1.65, 0.85);

  function buildIronHoopedRainBarrel({ x, z, warmReflect = false, phase = 0 }) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);

    const body = new THREE.Mesh(barrelBodyGeo, wetOakMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);

    const h1 = new THREE.Mesh(barrelHoopGeoA, forgedIronMat);
    h1.rotation.x = Math.PI * 0.5;
    h1.position.y = 0.16;
    const h2 = new THREE.Mesh(barrelHoopGeoB, forgedIronMat);
    h2.rotation.x = Math.PI * 0.5;
    h2.position.y = 0.46;
    const h3 = new THREE.Mesh(barrelHoopGeoC, forgedIronMat);
    h3.rotation.x = Math.PI * 0.5;
    h3.position.y = 0.76;
    bg.add(h1, h2, h3);

    // 桶内高反光雨水面
    const waterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: warmReflect ? 0x3b4d6e : 0x263f64,
      emissive: new THREE.Color(warmReflect ? 0xffb852 : 0x5c9be0),
      emissiveIntensity: warmReflect ? 0.34 : 0.22,
      roughness: 0.05,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }));
    const waterMesh = new THREE.Mesh(barrelWaterGeo, waterMat);
    waterMesh.position.y = 0.79;
    bg.add(waterMesh);

    // 桶内暖光或冷银倒影柔和光片
    const sheenMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: warmReflect ? 0xffcb74 : 0x93c5fd,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sheen = new THREE.Mesh(barrelWaterGeo, sheenMat);
    sheen.scale.setScalar(0.84);
    sheen.position.y = 0.796;
    bg.add(sheen);

    // 桶内雨滴扩散涟漪环 + 檐下落水滴
    const rippleMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: warmReflect ? 0xffe4ad : 0xcbe8ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ripple = new THREE.Mesh(barrelRippleGeo, rippleMat);
    ripple.position.y = 0.802;
    bg.add(ripple);

    const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.75,
    }));
    const drop = new THREE.Mesh(dripDropGeo, dropMat);
    drop.position.set(0.02, 1.8, -0.02);
    bg.add(drop);

    // 底部深接触阴影贴花
    bg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.48, color: 0x060a14 }));
    group.add(bg);

    const entry = {
      group: bg,
      waterMat,
      sheenMat,
      ripple,
      rippleMat,
      drop,
      phase,
      boostTimer: 0,
      warmReflect,
    };
    rainBarrels.push(entry);
    return entry;
  }

  /* ==========================================================================
   * 【二】英雄道具组 B：檐下侦探线索暗痕小景（x = +0.55, z = -2.52）
   *       紧靠 3 号过街楼东石墩雨檐下，正落于 hero / near / props 三机位黄金景窗，
   *       严避过街拱洞出口(-2.0,-2.0)与旧信箱交互(+2.8,-1.7)
   * ========================================================================== */
  const clueVignette = new THREE.Group();
  clueVignette.name = 'capital_alley_clue_vignette';
  group.add(clueVignette);

  // 1. 铁箍接雨水桶（贴靠拱楼石墩右侧滴水线）
  const northClueBarrel = buildIronHoopedRainBarrel({ x: 1.16, z: -2.66, warmReflect: false, phase: 0.4 });

  // 2. 檐下干爽旧货木箱（立放底座箱 + 半倾倒潮湿木箱，带铸铁包角条与深接触阴影）
  const uprightCrate = new THREE.Group();
  uprightCrate.position.set(0.06, 0, -2.84);
  uprightCrate.rotation.y = 0.12;
  const ucBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.42, 0.52)), wetOakMat);
  ucBody.position.y = 0.21;
  ucBody.castShadow = true;
  ucBody.receiveShadow = true;
  const ucLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.04, 0.56)), crateWoodMat);
  ucLid.position.y = 0.43;
  const ucStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.04, 0.54)), forgedIronMat);
  ucStrap.position.y = 0.12;
  uprightCrate.add(
    ucBody,
    ucLid,
    ucStrap,
    H.createContactShadowDecal(tracker, { w: 0.94, d: 0.78, opacity: 0.48, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(uprightCrate);

  const tiltedCrate = new THREE.Group();
  tiltedCrate.position.set(0.46, 0, -2.52);
  tiltedCrate.rotation.y = -0.34;
  const tcInner = new THREE.Group();
  tcInner.position.set(0, 0.22, 0);
  tcInner.rotation.z = -0.34;
  tcInner.rotation.x = 0.14;
  const tcBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.36, 0.44)), crateWoodMat);
  tcBox.castShadow = true;
  tcBox.receiveShadow = true;
  const tcFrameA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.045, 0.46)), forgedIronMat);
  tcFrameA.position.y = 0.14;
  const tcFrameB = tcFrameA.clone();
  tcFrameB.position.y = -0.14;
  tcInner.add(tcBox, tcFrameA, tcFrameB);
  tiltedCrate.add(
    tcInner,
    H.createContactShadowDecal(tracker, { w: 0.88, d: 0.72, opacity: 0.46, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(tiltedCrate);

  // 3. 檐下翻开的旧记事册与卷宗书堆（H.createDetailedBookstack）
  const clueNotebook = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 29,
    withShadow: true,
  });
  clueNotebook.position.set(0.04, 0.452, -2.82);
  clueNotebook.rotation.y = 0.24;
  clueVignette.add(clueNotebook);

  // 4. 散落带破损火漆印的湿润信封 + 碎红封蜡屑
  const dampLetterTex = createDampLetterTex(THREE, tracker);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dampLetterTex,
    color: 0xf4ecd8,
    roughness: 0.76,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const letterPlacements = [
    { x: 0.38, y: 0.022, z: -2.18, ry: 0.42, rx: -Math.PI * 0.5 },
    { x: 0.74, y: 0.023, z: -2.28, ry: -0.68, rx: -Math.PI * 0.5 },
    { x: 0.42, y: 0.42, z: -2.48, ry: 0.18, rx: -Math.PI * 0.5 + 0.16 },
  ];
  const envGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.17));
  const waxSealGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.008, 9));
  const waxChipGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  for (let i = 0; i < letterPlacements.length; i++) {
    const lp = letterPlacements[i];
    const envMesh = new THREE.Mesh(envGeo, letterMat);
    envMesh.position.set(lp.x, lp.y, lp.z);
    envMesh.rotation.set(lp.rx, 0, lp.ry);
    clueVignette.add(envMesh);

    // 立体半裂火漆印
    const seal = new THREE.Mesh(waxSealGeo, waxRedMat);
    seal.position.set(lp.x + 0.01, lp.y + 0.005, lp.z);
    clueVignette.add(seal);
  }
  // 零星散落暗红碎封蜡片
  [[0.48, -2.14], [0.54, -2.20], [0.68, -2.24]].forEach(([wx, wz], idx) => {
    const chip = new THREE.Mesh(waxChipGeo, waxRedMat);
    chip.position.set(wx, 0.014, wz);
    chip.rotation.set(idx * 0.8, idx * 1.3, 0.4);
    clueVignette.add(chip);
  });

  // 5. 定制 LatheGeometry + ExtrudeGeometry 遗落黄铜怀表壳与八角雕纹袖扣（x = 0.62, z = -2.12）
  const watchGroup = new THREE.Group();
  watchGroup.position.set(0.62, 0.012, -2.12);
  watchGroup.rotation.y = 0.52;

  // 车床旋削怀表外金壳体
  const watchCaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.002),
    new THREE.Vector2(0.078, 0.014),
    new THREE.Vector2(0.078, 0.028),
    new THREE.Vector2(0.066, 0.032),
    new THREE.Vector2(0.058, 0.026),
  ], 18));
  const watchCase = new THREE.Mesh(watchCaseGeo, antiqueBrassMat);
  const dialTex = createPocketWatchDialTex(THREE, tracker);
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: new THREE.Color(0xffe6a8),
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.12,
  }));
  const watchDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.058, 18)), dialMat);
  watchDial.rotation.x = -Math.PI * 0.5;
  watchDial.position.y = 0.027;

  // 微微弹开的铰链黄铜表盖 + 表冠挂环
  const watchLidPivot = new THREE.Group();
  watchLidPivot.position.set(0, 0.030, -0.074);
  watchLidPivot.rotation.x = -1.12;
  const watchLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.075, 0.012, 18)), antiqueBrassMat);
  watchLid.position.set(0, 0.006, 0.074);
  watchLidPivot.add(watchLid);

  const crownBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.0045, 6, 14)), antiqueBrassMat);
  crownBow.rotation.x = Math.PI * 0.5;
  crownBow.position.set(0, 0.018, 0.092);

  // 旁边一枚 ExtrudeGeometry 八角雕纹黄铜袖扣
  const cuffShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 0.034;
    const cy = Math.sin(a) * 0.034;
    if (i === 0) cuffShape.moveTo(cx, cy);
    else cuffShape.lineTo(cx, cy);
  }
  cuffShape.closePath();
  const cuffGeo = tracker.geo(new THREE.ExtrudeGeometry(cuffShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  cuffGeo.rotateX(-Math.PI * 0.5);
  const cufflink = new THREE.Mesh(cuffGeo, antiqueBrassMat);
  cufflink.position.set(0.14, 0.004, 0.06);
  const cuffGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.25,
  }));
  const cuffGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.014, 0)), cuffGemMat);
  cuffGem.position.set(0.14, 0.020, 0.06);

  watchGroup.add(watchCase, watchDial, watchLidPivot, crownBow, cufflink, cuffGem);
  clueVignette.add(watchGroup);

  // 6. 青石板淡冰蓝魔导残灰与湿泥靴暗痕贴花 + 18 粒细微悬浮残灰晶屑
  const arcaneAshDecalTex = createArcaneAshBootDecalTex(THREE, tracker);
  const arcaneAshDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: arcaneAshDecalTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const arcaneAshDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 1.35)), arcaneAshDecalMat);
  arcaneAshDecal.rotation.x = -Math.PI * 0.5;
  arcaneAshDecal.position.set(0.62, 0.016, -2.02);
  arcaneAshDecal.renderOrder = 3;
  clueVignette.add(arcaneAshDecal);

  // 细微飘散的淡冰蓝魔导残灰晶点（18 粒，冷静克制不夸张）
  const ashCount = 18;
  const ashPos = new Float32Array(ashCount * 3);
  const ashBaseY = new Float32Array(ashCount);
  for (let i = 0; i < ashCount; i++) {
    const a = i * 2.39996;
    const r = 0.14 + (i % 6) * 0.11;
    ashPos[i * 3] = 0.58 + Math.cos(a) * r;
    ashBaseY[i] = 0.08 + (i % 5) * 0.14;
    ashPos[i * 3 + 1] = ashBaseY[i];
    ashPos[i * 3 + 2] = -2.08 + Math.sin(a) * r * 0.78;
  }
  const ashGeo = tracker.geo(new THREE.BufferGeometry());
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
  const ashPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0x9ee2ff,
    size: 0.11,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  const ashPoints = new THREE.Points(ashGeo, ashPointsMat);
  clueVignette.add(ashPoints);

  /* ==========================================================================
   * 【三】南侧路缘配套小景：雾中嗡鸣煤气灯旁的铁箍接水木桶与潮湿雨具箱（x = -2.35, z = +2.64）
   * ========================================================================== */
  const southMistBarrel = buildIronHoopedRainBarrel({ x: -2.35, z: 2.64, warmReflect: true, phase: 2.1 });

  // 紧邻接水木桶的矮式维多利亚铸铁煤气柱灯（高 1.12m，不挡 hero/near/props 视野，零 PointLight）
  const bollardLamp = new THREE.Group();
  bollardLamp.position.set(-2.90, 0, 2.68);
  const bolPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.15, 0.09),
    new THREE.Vector2(0.10, 0.22),
    new THREE.Vector2(0.085, 0.62),
    new THREE.Vector2(0.125, 0.72),
    new THREE.Vector2(0.09, 0.76),
  ], 12));
  const bolPed = new THREE.Mesh(bolPedGeo, forgedIronMat);
  bolPed.castShadow = true;
  const bollardGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffbe5c),
    emissiveIntensity: 1.85,
    roughness: 0.16,
  }));
  const bolCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.082, 0.26, 6)), bollardGlassMat);
  bolCage.position.y = 0.88;
  const bolCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.16, 6)), forgedIronMat);
  bolCap.position.y = 1.08;
  const bolFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), antiqueBrassMat);
  bolFinial.position.y = 1.18;
  const bollardHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffc062,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bolHalo = new THREE.Sprite(bollardHaloMat);
  bolHalo.position.y = 0.89;
  bolHalo.scale.set(1.75, 1.75, 1);
  bollardLamp.add(
    bolPed,
    bolCage,
    bolCap,
    bolFinial,
    bolHalo,
    H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.44, color: 0x060a14 })
  );
  group.add(bollardLamp);

  // 紧邻接水木桶的小木箱与束带卷叠的暗蓝防水斗篷包袱（杜绝原始球体占位）
  const southCrate = new THREE.Group();
  southCrate.position.set(-1.74, 0, 2.74);
  southCrate.rotation.y = -0.22;
  const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.38, 0.44)), wetOakMat);
  scBody.position.y = 0.19;
  scBody.castShadow = true;
  const cloakRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.092, 0.44, 12)), darkCloakMat);
  cloakRoll.rotation.z = Math.PI * 0.5;
  cloakRoll.rotation.y = 0.18;
  cloakRoll.position.set(0, 0.465, -0.02);
  const cloakFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.026, 0.24)), darkCloakMat);
  cloakFlap.position.set(0.02, 0.395, 0.05);
  cloakFlap.rotation.y = 0.12;
  const strapGeo = tracker.geo(new THREE.TorusGeometry(0.094, 0.011, 6, 16));
  const strapL = new THREE.Mesh(strapGeo, crateWoodMat);
  strapL.rotation.y = Math.PI * 0.5 + 0.18;
  strapL.position.set(-0.12, 0.465, -0.02);
  const strapR = strapL.clone();
  strapR.position.set(0.12, 0.465, -0.02);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.026, 0.032)), antiqueBrassMat);
  buckle.position.set(-0.12, 0.555, -0.01);
  southCrate.add(
    scBody,
    cloakRoll,
    cloakFlap,
    strapL,
    strapR,
    buckle,
    H.createContactShadowDecal(tracker, { w: 0.80, d: 0.68, opacity: 0.44, shape: 'rect', color: 0x060a14 })
  );
  group.add(southCrate);

  /* ==========================================================================
   * 【四】英雄道具组 C：旧城区宵禁与钟楼修缮告示栏（x = +5.95, z = -2.85）
   *       紧靠 4 号老宅东段湿青石墙，避开门洞(x=4.1)与钟楼扶壁(x=7.05)
   * ========================================================================== */
  const noticeGroup = new THREE.Group();
  noticeGroup.name = 'capital_curfew_noticeboard_prop';
  noticeGroup.position.set(5.95, 0, -2.85);
  noticeGroup.rotation.y = -0.06;
  group.add(noticeGroup);

  noticeGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.48, d: 1.18, opacity: 0.50, shape: 'rect', color: 0x060a14 })
  );

  // 左右湿青石柱础 + 深橡木立柱 + 锻铁抱箍斜撑
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.30)), plinthStoneMat);
    plinth.position.set(px, 0.12, 0);
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.26, 0.13)), wetOakMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.055, 0.17)), forgedIronMat);
    collar.position.set(px, 2.30, 0);
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.40, 0.38)), wetOakMat);
    brace.position.set(px, 0.22, 0);
    noticeGroup.add(plinth, post, collar, brace);
  });

  // 背板、压条与倾斜青石板挡雨小檐
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 1.24, 0.085)), wetOakMat);
  boardBack.position.set(0, 1.44, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.075, 0.20)), crateWoodMat);
  boardLedge.position.set(0, 0.80, 0.05);
  const boardBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.22)), wetOakMat);
  boardBeam.position.set(0, 2.16, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.075, 0.56)), wetSlateMat);
  eaveFront.position.set(0, 2.40, 0.20);
  eaveFront.rotation.x = 0.46;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.075, 0.48)), wetSlateMat);
  eaveBack.position.set(0, 2.40, -0.16);
  eaveBack.rotation.x = -0.46;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.06, 0.08)), antiqueBrassMat);
  eaveRidge.position.set(0, 2.54, 0.02);
  const eaveFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), antiqueBrassMat);
  eaveFinial.position.set(0, 2.66, 0.02);
  noticeGroup.add(boardBack, boardLedge, boardBeam, eaveFront, eaveBack, eaveRidge, eaveFinial);

  // 左展格：H.createOrnateFramePainting 复古星夜王都油画（withPointLight: false 守预算）
  const nightPainting = H.createOrnateFramePainting(tracker, {
    width: 0.92,
    height: 0.82,
    frameWidth: 0.078,
    subject: 'starry',
    seed: 13,
    frameColor: 0xb89648,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  nightPainting.position.set(-0.38, 1.44, 0.06);
  noticeGroup.add(nightPainting);

  // 右展格：手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》
  const curfewTex = createCurfewNoticeTex(THREE, tracker);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.042)), antiqueBrassMat);
  noticeFrame.position.set(0.50, 1.44, 0.062);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.66, 0.88)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: curfewTex,
      roughness: 0.72,
      metalness: 0.04,
    }))
  );
  noticePlane.position.set(0.50, 1.44, 0.086);
  noticeGroup.add(noticeFrame, noticePlane);

  // 告示栏底前矮青石苔藓常春藤槽
  const troughBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.32)), plinthStoneMat);
  troughBox.position.set(0, 0.12, 0.22);
  const troughIvy = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 1.24,
    height: 0.38,
    depth: 0.22,
    layers: 4,
    color: 0x5c846b,
    swayAmp: 0.038,
    seed: 88,
    withShadow: false,
  });
  troughIvy.position.set(0, 0.28, 0.34);
  noticeGroup.add(troughBox, troughIvy);
  foliageItems.push(troughIvy);

  /* ==========================================================================
   * 【五】R6 次级地面生活烟火气微细节（H.createGroundScatterCluster）
   *       墙角湿苔藓、暗鹅卵石边、风吹湿报残页与卷边秋叶，打破规则地面平面感
   * ========================================================================== */
  const scatterSpecs = [
    // 墙角与路缘湿润深绿苔藓团
    { x: -13.2, z: -2.92, opts: { type: 'moss', count: 14, width: 3.6, depth: 0.44, scale: 0.82, color: 0x21442e, seed: 501 } },
    { x: 6.8, z: -2.92, opts: { type: 'moss', count: 16, width: 4.2, depth: 0.46, scale: 0.84, color: 0x1e3f2b, seed: 502 } },
    { x: 14.4, z: -2.92, opts: { type: 'moss', count: 14, width: 3.4, depth: 0.44, scale: 0.78, color: 0x224630, seed: 503 } },
    // 沿南北湿石路缘缝隙的暗青鹅卵石
    { x: -6.5, z: -2.84, opts: { type: 'pebbles', count: 24, width: 10.5, depth: 0.44, scale: 0.74, color: 0x4b586d, seed: 511 } },
    { x: 8.6, z: -2.84, opts: { type: 'pebbles', count: 24, width: 10.5, depth: 0.44, scale: 0.74, color: 0x4b586d, seed: 512 } },
    { x: 0.4, z: 2.86, opts: { type: 'pebbles', count: 28, width: 19.0, depth: 0.42, scale: 0.72, color: 0x445166, seed: 513 } },
    // 风吹散落的潮湿晚报残页与告示纸片（错开既有积水洼）
    { x: 0.82, z: -1.72, opts: { type: 'papers', count: 5, radius: 0.88, scale: 0.82, color: 0x8f1d24, y: 0.020, seed: 521 } },
    { x: 5.55, z: -2.02, opts: { type: 'papers', count: 5, radius: 0.92, scale: 0.84, color: 0x1d325e, y: 0.020, seed: 522 } },
    { x: -9.8, z: -1.78, opts: { type: 'papers', count: 5, radius: 1.05, scale: 0.82, color: 0x4b5563, y: 0.020, seed: 523 } },
    // 沿南路缘与雨桶旁堆积的湿润秋叶
    { x: -2.6, z: 2.28, opts: { type: 'leaves', count: 18, width: 6.2, depth: 0.92, scale: 0.84, color: 0xc29258, seed: 531 } },
    { x: 8.8, z: 2.26, opts: { type: 'leaves', count: 16, width: 6.4, depth: 0.92, scale: 0.82, color: 0xb88650, seed: 532 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【六】R8 新增 3 处冷静推演口吻的西幻轻小说 [E] 微交互
   *       坐标经全量距离核验：距原场景 3 出口 / 5 交互与彼此间距均 >= 2.32m
   *       1. capital_alley_clue_traces    @ ( 0.50, -1.40) r = 1.75
   *       2. capital_curfew_noticeboard   @ ( 5.95, -1.55) r = 1.75
   *       3. capital_mist_lantern_barrel  @ (-2.35,  1.78) r = 1.75
   * ========================================================================== */
  const fxState = {
    clueTimer: 0,
    clueTotal: 4.4,
    clueIdx: 0,

    noticeTimer: 0,
    noticeTotal: 4.2,
    noticeIdx: 0,

    barrelTimer: 0,
    barrelTotal: 4.2,
    barrelIdx: 0,
  };

  const clueLines = [
    '信封的火漆被匆忙掰开了一角，蜡面上没有贵族家徽，只留着一道极浅的细划痕。雨下得这么密，信纸折痕里却还干着——落在这里最多不过半刻钟。',
    '半倾的木箱边躺着一枚黄铜怀表壳，内盖的铰链还松着，表针停在子夜前后。旁边那枚八角袖扣嵌着淡蓝晶石，倒不像是普通信使会戴的物件。',
    '青石板缝里残留着极淡的冰蓝魔导微灰，连雨水都没立刻冲散。……能留下这种纯度的冷属性魔力余烬，绝不是寻常街头戏法。',
    '三枚湿泥靴印在拱洞檐下顿了半步，随后干脆地转向东侧旧钟楼。看来今晚在这条雨巷里绕路的人，不止我一个。',
  ];

  const noticeLines = [
    '市政署的通告写得很体面：「旧钟楼北翼齿轮修缮，子夜后偶有余震误鸣，居民毋须惊慌。」……若真是齿轮松动，钟盘上怎么会多出一道冰蓝刻度。',
    '告示右下角斜钉着一张新墨写就的寻物纸条，说昨夜遗失了一枚刻有旧院星纹的黄铜怀表壳。墨迹比主告示新上许多，倒像是天黑之后才补钉上去的。',
    '木框左侧挂着一幅王都雨夜旧城油画，拱桥与钟楼画得规整，却偏偏省去了运河下层的旧水闸口。画师要么是偷懒，要么是被嘱咐过什么。',
    '通告里写着巡逻队每半刻巡巷一次，可自打踏进这条青石暗巷，连半个提灯哨兵的影子都没见着。……星辰祭前夕的旧城区，规矩果然都留在纸面上。',
  ];

  const barrelLines = [
    '铸铁灯罩里的煤气火苗发出极轻的嘶嘶声，被水汽裹着，连三步之外的石墙都只剩一层模糊剪影。雨夜里的旧城区，最省心的藏身处反而就在灯下。',
    '屋檐积水一滴一滴落进铁箍木桶，把水面上的暖金灯影敲碎，又在两息之后重新合拢。看着倒影发一会儿呆，倒比在礼堂听客套话清净得多。',
    '木桶边塞着一只旧木箱和叠得整整齐齐的暗蓝防水斗篷，像是谁原本打算在这里等雨小些，结果却没来得及带走。',
    '暖琥珀色的煤气雾光铺在湿漉漉的青石板上，远处拱洞那头隐约透出星辰祭的暖灯。趁雨还没下大，顺手把刚才留意的几条线索理一理吧。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(0.50, -1.40, 0x7dd3fc);
  addPropMarker(5.95, -1.55, 0xe5c16b);
  addPropMarker(-2.35, 1.78, 0xffc86b);

  const interactables = [
    {
      id: 'capital_alley_clue_traces',
      label: '细察檐下火漆残信与魔导残灰暗痕',
      prompt: '按 [E] 蹲身细察檐下火漆残信、怀表壳与魔导残灰',
      x: 0.50,
      z: -1.40,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clueTimer = fxState.clueTotal;
        northClueBarrel.boostTimer = 3.2;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.6, x: 0.58, y: 1.15, z: -2.15 });

        const msg = clueLines[fxState.clueIdx % clueLines.length];
        fxState.clueIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'capital_curfew_noticeboard',
      label: '细读旧城区宵禁与钟楼修缮告示栏',
      prompt: '按 [E] 细读雨檐下的旧城宵禁与钟楼修缮告示栏',
      x: 5.95,
      z: -1.55,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.noticeTimer = fxState.noticeTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.4, x: 5.95, y: 1.95, z: -2.75 });

        const msg = noticeLines[fxState.noticeIdx % noticeLines.length];
        fxState.noticeIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'capital_mist_lantern_barrel',
      label: '驻足聆听雾中煤气灯与接水木桶倒影',
      prompt: '按 [E] 靠近雾中煤气灯柱 · 俯瞰接水木桶灯影',
      x: -2.35,
      z: 1.78,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.barrelTimer = fxState.barrelTotal;
        southMistBarrel.boostTimer = 3.8;
        playSfx('water');
        scheduleEvent(0.20, () => playSfx('fire'));
        triggerAtmospherePulse({ color: 0xffc86b, intensity: 3.6, x: -2.65, y: 1.65, z: 2.65 });

        const msg = barrelLines[fxState.barrelIdx % barrelLines.length];
        fxState.barrelIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【七】每帧动态更新循环 update(dt, elapsed, env) — 严守零 GC 分配
   * ========================================================================== */
  const reusableFlutterEnv = { windStrength: 0.35 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.36;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减计算
    let clueBoost = 0;
    if (fxState.clueTimer > 0) {
      fxState.clueTimer = Math.max(0, fxState.clueTimer - safeDt);
      clueBoost = Math.sin((1 - fxState.clueTimer / fxState.clueTotal) * Math.PI);
    }
    let noticeBoost = 0;
    if (fxState.noticeTimer > 0) {
      fxState.noticeTimer = Math.max(0, fxState.noticeTimer - safeDt);
      noticeBoost = Math.sin((1 - fxState.noticeTimer / fxState.noticeTotal) * Math.PI);
    }
    let barrelBoost = 0;
    if (fxState.barrelTimer > 0) {
      fxState.barrelTimer = Math.max(0, fxState.barrelTimer - safeDt);
      barrelBoost = Math.sin((1 - fxState.barrelTimer / fxState.barrelTotal) * Math.PI);
    }

    // 3. 雨湿材质粗糙度实时响应
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.base, rw.base * 0.44, Math.min(1, 0.35 + rain * 0.65));
    }

    // 4. 4 盏雾气铸铁煤气灯柱呼吸微颤 + 双层雾光锥 + 地面暖金反光池
    const nightWarm = 0.32 + dusk * 0.68 + night * 1.10 + fog * 0.34;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'barrel' ? barrelBoost : (cl.tag === 'notice' ? noticeBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);

      const tremble = 0.88 + 0.08 * Math.sin(elapsed * 5.8 + cl.phase) + 0.04 * Math.cos(elapsed * 13.4 + cl.phase);
      const mistFactor = 0.85 + fog * 0.65;
      cl.innerConeMat.opacity = Math.min(0.22, (0.065 + fog * 0.055 + tagBoost * 0.06) * nightWarm * tremble);
      cl.outerConeMat.opacity = Math.min(0.13, (0.032 + fog * 0.042 + tagBoost * 0.035) * nightWarm * mistFactor * tremble);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.12 + nightWarm * 0.16 + rain * 0.14 + tagBoost * 0.18) * tremble
      );
    }

    // 4b. 南路缘接水木桶旁矮式煤气柱灯呼吸微颤
    const bolTremble = 0.90 + 0.07 * Math.sin(elapsed * 6.4 + 0.8) + 0.03 * Math.cos(elapsed * 14.2);
    bollardGlassMat.emissiveIntensity = (1.35 + nightWarm * 0.85 + barrelBoost * 1.45) * bolTremble;
    bollardHaloMat.opacity = Math.min(0.86, (0.34 + fog * 0.24 + barrelBoost * 0.30) * nightWarm * bolTremble);

    // 5. 铁箍接雨水桶动态滴水、桶内涟漪扩散与灯影倒影微颤
    const dropRate = 0.62 + Math.max(0.25, rain) * 0.58;
    for (let i = 0; i < rainBarrels.length; i++) {
      const rb = rainBarrels[i];
      if (rb.boostTimer > 0) {
        rb.boostTimer = Math.max(0, rb.boostTimer - safeDt);
      }
      const boost = rb.boostTimer > 0 ? Math.min(1, rb.boostTimer / 1.5) : 0;
      const cyc = (elapsed * (dropRate + boost * 0.45) + rb.phase) % 1.0;

      // 0..0.38 水滴由屋檐坠落至桶面；0.38..1.0 水面激起同心涟漪
      if (cyc < 0.38) {
        const t = cyc / 0.38;
        rb.drop.visible = true;
        rb.drop.position.y = 2.05 - t * t * 1.25;
      } else {
        rb.drop.visible = false;
      }

      const rT = cyc >= 0.38 ? (cyc - 0.38) / 0.62 : (cyc + 0.62) / 0.62;
      const clampedRT = Math.min(1, rT);
      rb.ripple.scale.setScalar(0.55 + clampedRT * 3.15);
      rb.rippleMat.opacity = Math.pow(1.0 - clampedRT, 1.8) * (0.48 + boost * 0.36);

      const shimmer = 0.86 + 0.14 * Math.sin(elapsed * 4.4 + rb.phase);
      rb.sheenMat.opacity = Math.min(0.68, (rb.warmReflect ? 0.34 : 0.24) * shimmer + boost * 0.24 + lightning * 0.22);
      rb.waterMat.emissiveIntensity = (rb.warmReflect ? 0.32 : 0.20) * shimmer + boost * 0.26 + lightning * 0.35;
    }

    // 6. 檐下侦探线索微细节动态：怀表/袖扣微反光、淡冰蓝魔导残灰微颤与旧记事册书签
    clueNotebook.update(elapsed);
    dialMat.emissiveIntensity = 0.14 + night * 0.14 + clueBoost * 0.45 + lightning * 0.25;
    cuffGemMat.emissiveIntensity = 0.55 + 0.22 * Math.sin(elapsed * 2.8) + clueBoost * 1.15;
    arcaneAshDecalMat.opacity = 0.70 + 0.08 * Math.sin(elapsed * 2.1) + clueBoost * 0.22;

    const ashAttr = ashGeo.attributes.position;
    for (let i = 0; i < ashCount; i++) {
      const lift = ((elapsed * (0.12 + clueBoost * 0.16) + i * 0.19) % 1.0);
      ashAttr.setY(i, ashBaseY[i] + lift * 0.34);
    }
    ashAttr.needsUpdate = true;
    ashPointsMat.opacity = 0.30 + 0.12 * Math.sin(elapsed * 2.6) + clueBoost * 0.44;

    // 7. 告示栏夜景油画顶灯条、苔藓常春藤与散落湿页随风微动（零 GC 复用 flutterEnv）
    nightPainting.update(elapsed, safeEnv);
    if (nightPainting.lampMat && noticeBoost > 0.02) {
      nightPainting.lampMat.emissiveIntensity += noticeBoost * 1.5;
    }
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }

    reusableFlutterEnv.windStrength = (clueBoost > 0.05 || noticeBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 微交互地面提示符律动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    rainBarrels.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    rainWetMats.length = 0;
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
