/**
 * js/world3d/layers/beach/props.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R5/R6/R8 英雄级《海与贝壳》精致道具景与原著微交互层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 英雄道具组 A【海崖雪瓷野餐茶歇席】@ (-2.95, 0, 1.95)：
 *      - 顶点褶皱亚麻野餐毯（自绘皇家蓝格纹与香槟金蕾丝边纹理）+ 低矮藤编野餐匣（黄铜扣/皮带/毛毯）
 *      - H.createTeaServiceSet 雪瓷三层茶具（热气袅袅）+ H.createDetailedBookstack 素描本与海风丝带书签
 *      - 冰蓝刺绣软垫与雪瓷花瓶，全员配接触阴影
 *   2. 英雄道具组 B【潮池贝壳标本与月光漂流瓶】@ (-4.35, 0, -0.78)：
 *      - 湿润扁平玄武岩潮石台座 + 定制 LatheGeometry 透明软木塞玻璃漂流瓶（内嵌卷起羊皮纸信笺与微弱星芒自发光，零 PointLight）
 *      - 定制 LatheGeometry 螺旋海螺 + 珠母扇贝标本 + 敞盖木标本盒与黄铜小放大镜
 *   3. 英雄道具组 C【海崖雕花观景灯柱与海景画架】@ (5.35, 0, -1.42)：
 *      - 3 盏 H.createCarvedLanternPost（withLight: false，防风暖金玻璃罩 + 地面微光碟片）
 *      - 核桃木写生画架 + H.createOrnateFramePainting（subject: 'seascape', withPointLight: false）
 *      - 旋木圆凳 + ExtrudeGeometry 调色盘与六色油彩 + LatheGeometry 松节油瓶与画笔
 *   4. R6 海崖野花丛（H.createLayeredFoliageCluster frostBloom/rose/wisteria）与贝砾/落瓣/风吹素描纸散落
 *   5. R8 3 处克制西幻轻小说《海与贝壳》口吻 [E] 微交互（与既有出口/交互/NPC 全程间距 >= 2.2m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 自绘雪瓷亚麻野餐毯 CanvasTexture（皇家蓝格纹边框 + 香槟金蕾丝花边 + 四角冰晶暗纹） */
function createPicnicLinenTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 雪瓷暖白亚麻底布
  ctx.fillStyle = '#f6f8fc';
  ctx.fillRect(0, 0, w, h);

  // 细密亚麻经纬织纹
  ctx.strokeStyle = 'rgba(186, 206, 232, 0.24)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 柔和冰蓝菱格暗纹（中央主区）
  ctx.strokeStyle = 'rgba(125, 178, 240, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 56; x <= w - 56; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x, h - 48);
    ctx.stroke();
  }
  for (let y = 48; y <= h - 48; y += 36) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(w - 56, y);
    ctx.stroke();
  }

  // 皇家蓝外缘双织带
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 14;
  ctx.strokeRect(26, 24, w - 52, h - 48);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 40, w - 84, h - 80);

  // 香槟金细绣线与外缘蕾丝波浪金边
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(34, 32, w - 68, h - 64);

  ctx.fillStyle = '#f3d482';
  for (let x = 14; x < w - 10; x += 14) {
    ctx.beginPath();
    ctx.arc(x, 9, 4.2, 0, Math.PI * 2);
    ctx.arc(x, h - 9, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 14; y < h - 10; y += 14) {
    ctx.beginPath();
    ctx.arc(9, y, 4.2, 0, Math.PI * 2);
    ctx.arc(w - 9, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 四角小型威斯特利亚雪晶刺绣角徽
  const corners = [[68, 62], [w - 68, 62], [68, h - 62], [w - 68, h - 62]];
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 自绘藤编野餐匣编织纹理 CanvasTexture */
function createWickerWeaveTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#9a7144';
  ctx.fillRect(0, 0, sz, sz);

  const cell = 16;
  for (let y = 0; y < sz; y += cell) {
    for (let x = 0; x < sz; x += cell) {
      const alt = ((x / cell) + (y / cell)) % 2 === 0;
      const grad = alt
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0.0, '#78522d');
      grad.addColorStop(0.45, '#c49660');
      grad.addColorStop(0.55, '#d1a46d');
      grad.addColorStop(1.0, '#734d28');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制 LatheGeometry 优雅螺旋尖塔海螺（与扇贝组成潮池贝壳标本组） */
function createLatheSpiralConch(THREE, tracker, mat, goldRimMat) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.03),
    new THREE.Vector2(0.032, 0.06),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.052, 0.115),
    new THREE.Vector2(0.044, 0.132),
    new THREE.Vector2(0.076, 0.180),
    new THREE.Vector2(0.066, 0.198),
    new THREE.Vector2(0.104, 0.255),
    new THREE.Vector2(0.116, 0.310),
    new THREE.Vector2(0.092, 0.365),
    new THREE.Vector2(0.048, 0.405),
    new THREE.Vector2(0.002, 0.422),
  ];
  const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profile, 22)), mat);
  body.rotation.z = -Math.PI * 0.44;
  body.castShadow = true;
  g.add(body);

  // 螺旋壳脊珍珠细棱环
  const ridgeYs = [0.068, 0.125, 0.190, 0.268];
  const ridgeRs = [0.031, 0.051, 0.075, 0.106];
  for (let i = 0; i < ridgeYs.length; i++) {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ridgeRs[i], 0.0065, 6, 18)),
      goldRimMat
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ridgeYs[i];
    body.add(ring);
  }
  return g;
}

/** 定制浮雕波纹扇贝壳（ExtrudeGeometry 扇形贝体 + 放射状珠母肋脊） */
function createFlutedScallopShell(THREE, tracker, mat) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const ribs = 9;
  const rOut = 0.145;
  for (let i = 0; i <= ribs * 2; i++) {
    const t = i / (ribs * 2);
    const a = -Math.PI * 0.42 + t * Math.PI * 0.84;
    const rad = i % 2 === 0 ? rOut : rOut * 0.90;
    shape.lineTo(Math.sin(a) * rad, Math.cos(a) * rad);
  }
  shape.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  geo.rotateX(-Math.PI * 0.5);
  const shell = new THREE.Mesh(geo, mat);
  shell.castShadow = true;
  g.add(shell);

  // 放射状贝壳肋线
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.006, 0.125, 5));
  ribGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < 5; i++) {
    const a = -0.58 + (i / 4) * 1.16;
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(Math.sin(a) * 0.068, 0.022, -Math.cos(a) * 0.068);
    rib.rotation.y = -a;
    g.add(rib);
  }
  return g;
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_props_layer';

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

  // 共用 PBR 贴图引用（绝不把共享 worldTex 贴图放进 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 共享精细材质
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3221,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a5e3c,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3bf68,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c2e1c,
    roughness: 0.56,
    metalness: 0.08,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.46,
    metalness: 0.12,
  }));

  const iceCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    bumpMap: tapestryBump,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const creamThrowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    bumpMap: tapestryBump,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const wetTideRockMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b485e,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.26,
    metalness: 0.10,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  }));

  const rainWetMats = [
    { mat: walnutMat, dryR: 0.72, wetR: 0.30 },
    { mat: honeyOakMat, dryR: 0.68, wetR: 0.28 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  // 0. 可逆清理落在野餐毯保护区内的基底野花草甸实例（scenes/beach.js meadow InstancedMesh），
  //    杜绝高草叶片捅穿野餐布面，dispose() 时 100% 恢复原矩阵
  const meadowRestorers = [];
  const PICNIC_CX = -2.95;
  const PICNIC_CZ = 1.95;
  const PICNIC_ROT_Y = 0.16;
  const PICNIC_COS = Math.cos(-PICNIC_ROT_Y);
  const PICNIC_SIN = Math.sin(-PICNIC_ROT_Y);
  // 毯面尺寸 2.38 × 1.78（半宽 1.19, 半深 0.89），外扩 ~0.38m 防止风摆草卡片斜插边缘
  const CLEAR_HALF_X = 1.58;
  const CLEAR_HALF_Z = 1.26;

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpInstMat = new THREE.Matrix4();
    const tmpWorldMat = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpHideMat = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -12, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0, 0, 0)
    );

    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.count) return;
      const isMeadow =
        (obj.parent && obj.parent.userData && obj.parent.userData.isWildflowerMeadow) ||
        (obj.userData && obj.userData.isWildflowerMeadow);
      if (!isMeadow) return;

      const savedEntries = [];
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpInstMat);
        tmpWorldMat.multiplyMatrices(obj.matrixWorld, tmpInstMat);
        tmpPos.setFromMatrixPosition(tmpWorldMat);
        const dx = tmpPos.x - PICNIC_CX;
        const dz = tmpPos.z - PICNIC_CZ;
        // 将草簇坐标旋入野餐毯局部坐标系（逆绕 Y 轴旋转 -PICNIC_ROT_Y）
        const lx = dx * PICNIC_COS - dz * PICNIC_SIN;
        const lz = dx * PICNIC_SIN + dz * PICNIC_COS;
        if (Math.abs(lx) < CLEAR_HALF_X && Math.abs(lz) < CLEAR_HALF_Z) {
          savedEntries.push({ idx: i, mat: tmpInstMat.clone() });
          obj.setMatrixAt(i, tmpHideMat);
        }
      }
      if (savedEntries.length > 0) {
        obj.instanceMatrix.needsUpdate = true;
        meadowRestorers.push(() => {
          for (let k = 0; k < savedEntries.length; k++) {
            obj.setMatrixAt(savedEntries[k].idx, savedEntries[k].mat);
          }
          obj.instanceMatrix.needsUpdate = true;
        });
      }
    });
  }

  /* ==========================================================================
   * 【一】英雄道具组 A：海崖雪瓷野餐茶歇席 @ (-2.95, 0, 1.95)
   *    坐落于主道南侧野花草甸，避开蜿蜒石径与默认出生点 (-1.6, 0.7)，
   *    在 hero 与 props 镜头中呈现极高质感《海与贝壳》贵族悠闲野餐小景。
   * ========================================================================== */
  const picnicGroup = new THREE.Group();
  picnicGroup.name = 'beach_picnic_spread';
  picnicGroup.position.set(PICNIC_CX, 0, PICNIC_CZ);
  picnicGroup.rotation.y = PICNIC_ROT_Y;
  group.add(picnicGroup);

  // 1. 厚实绗缝内衬垫层 + 顶点褶皱精织亚麻野餐毯（高出相邻白沙湾顶面 y=0.06，边缘柔和垂折贴地，零穿模）
  const BLANKET_TOP_Y = 0.076;
  const padShape = new THREE.Shape();
  const pw = 1.12;
  const pd = 0.82;
  const pr = 0.08;
  padShape.moveTo(-pw + pr, -pd);
  padShape.lineTo(pw - pr, -pd);
  padShape.quadraticCurveTo(pw, -pd, pw, -pd + pr);
  padShape.lineTo(pw, pd - pr);
  padShape.quadraticCurveTo(pw, pd, pw - pr, pd);
  padShape.lineTo(-pw + pr, pd);
  padShape.quadraticCurveTo(-pw, pd, -pw, pd - pr);
  padShape.lineTo(-pw, -pd + pr);
  padShape.quadraticCurveTo(-pw, -pd, -pw + pr, -pd);
  const blanketPadGeo = tracker.geo(new THREE.ExtrudeGeometry(padShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  blanketPadGeo.rotateX(-Math.PI * 0.5);
  const blanketPadMesh = new THREE.Mesh(blanketPadGeo, creamThrowMat);
  blanketPadMesh.position.y = 0.014; // 顶面 y = 0.070，稳居主布面 y = 0.076 之下形成柔和绗缝厚边，零穿面
  blanketPadMesh.castShadow = true;
  blanketPadMesh.receiveShadow = true;

  const linenTex = createPicnicLinenTex(THREE, tracker);
  const blanketGeo = tracker.geo(new THREE.PlaneGeometry(2.42, 1.82, 28, 22));
  blanketGeo.rotateX(-Math.PI * 0.5);
  const bPos = blanketGeo.attributes.position;
  const blanketRestY = new Float32Array(bPos.count);
  const blanketEdgeWeight = new Float32Array(bPos.count);
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vz = bPos.getZ(i);
    const nx = Math.abs(vx) / 1.21;
    const nz = Math.abs(vz) / 0.91;
    const edgeMetric = Math.max(nx, nz);
    const edge = Math.max(0, edgeMetric - 0.68) / 0.32;
    const cornerBoost = Math.max(0, nx * nz - 0.58) * 1.4;
    const ripple = (Math.sin(vx * 5.0 + vz * 3.1) * 0.008 + Math.cos(vx * 8.2 - vz * 6.0) * 0.005) * (0.24 + edge * 1.1);
    // 中心平整微鼓在 y=0.076..0.084，最外缘自然垂折形成立体裙边褶皱，四角略轻扬
    const drapeDrop = edgeMetric > 0.92 ? ((edgeMetric - 0.92) / 0.08) * 0.026 : 0;
    const py = BLANKET_TOP_Y + Math.max(-0.002, ripple) + cornerBoost * 0.014 - drapeDrop;
    bPos.setY(i, py);
    blanketRestY[i] = py;
    blanketEdgeWeight[i] = edge * edge;
  }
  bPos.needsUpdate = true;
  blanketGeo.computeVertexNormals();

  const blanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: linenTex,
    color: 0xffffff,
    bumpMap: tapestryBump,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const blanketMesh = new THREE.Mesh(blanketGeo, blanketMat);
  blanketMesh.receiveShadow = true;
  blanketMesh.castShadow = true;
  picnicGroup.add(
    blanketPadMesh,
    blanketMesh,
    H.createContactShadowDecal(tracker, { w: 2.74, d: 2.12, opacity: 0.38, y: 0.014, shape: 'rect' })
  );

  // 2. 低矮藤编野餐匣（压住亚麻毯左后角：藤编箱体 + 微掀盖板 + 皮革扣带 + 黄铜锁扣 + 弧形提手 + 卷毯）
  const hamperGroup = new THREE.Group();
  hamperGroup.position.set(-0.66, 0.078, -0.44);
  hamperGroup.rotation.y = 0.24;

  const wickerTex = createWickerWeaveTex(THREE, tracker);
  const wickerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wickerTex,
    color: 0xe6cda6,
    bumpMap: woodBump,
    bumpScale: 0.022,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const hamperBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.32, 0.42)), wickerMat);
  hamperBody.position.y = 0.16;
  hamperBody.castShadow = true;
  hamperBody.receiveShadow = true;

  // 微微掀开的野餐匣上盖（露出折叠的奶白毛毯）
  const hamperLidPivot = new THREE.Group();
  hamperLidPivot.position.set(0, 0.32, -0.21);
  hamperLidPivot.rotation.x = -0.18;
  const hamperLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.46)), wickerMat);
  hamperLid.position.set(0, 0.028, 0.21);
  hamperLid.castShadow = true;
  hamperLidPivot.add(hamperLid);

  // 两条棕皮绑带与前侧黄铜插扣
  [-0.17, 0.17].forEach((sx) => {
    const strapFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.33, 0.016)), leatherMat);
    strapFront.position.set(sx, 0.165, 0.214);
    const strapTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.016, 0.46)), leatherMat);
    strapTop.position.set(sx, 0.06, 0.21);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.052, 0.026)), brassMat);
    clasp.position.set(sx, 0.27, 0.222);
    hamperGroup.add(strapFront, clasp);
    hamperLidPivot.add(strapTop);
  });

  // 弧形藤编/黄铜提手
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.058, 0.22),
    new THREE.Vector3(-0.11, 0.145, 0.22),
    new THREE.Vector3(0.0, 0.172, 0.22),
    new THREE.Vector3(0.11, 0.145, 0.22),
    new THREE.Vector3(0.15, 0.058, 0.22),
  ]);
  const hamperHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.014, 7, false)), leatherMat);
  hamperLidPivot.add(hamperHandle);

  // 匣口隐约露出的折叠浅奶白防风披肩卷
  const rolledThrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 12)), creamThrowMat);
  rolledThrow.rotation.z = Math.PI * 0.5;
  rolledThrow.position.set(0, 0.29, 0.06);

  hamperGroup.add(
    hamperBody,
    hamperLidPivot,
    rolledThrow,
    H.createContactShadowDecal(tracker, { w: 0.86, d: 0.66, opacity: 0.42, y: 0.008, shape: 'rect' })
  );
  picnicGroup.add(hamperGroup);

  // 3. 雕花矮茶托盘 + H.createTeaServiceSet（雪瓷三层点心架 + 天鹅颈茶壶 + 三瓷杯 + 热气微升）
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.24, 0.078, -0.06);
  trayGroup.rotation.y = -0.18;
  const trayBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.036, 0.72)), honeyOakMat);
  trayBase.position.y = 0.042;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  // 托盘四矮脚 + 黄铜护边
  [[-0.42, -0.30], [0.42, -0.30], [-0.42, 0.30], [0.42, 0.30]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.018, 0.036, 8)), brassMat);
    foot.position.set(fx, 0.018, fz);
    trayGroup.add(foot);
  });
  const trayRimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.022, 0.022)), brassMat);
  trayRimL.position.set(0, 0.064, -0.35);
  const trayRimR = trayRimL.clone();
  trayRimR.position.z = 0.35;
  trayGroup.add(
    trayBase,
    trayRimL,
    trayRimR,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 0.86, opacity: 0.38, y: 0.006, shape: 'rect' })
  );

  const picnicTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  picnicTeaSet.position.set(0, 0.062, 0);
  trayGroup.add(picnicTeaSet);
  picnicGroup.add(trayGroup);

  // 4. H.createDetailedBookstack（摊开的滨海素描本 + 海风丝带书签 + 黄铜蘸水笔）
  const picnicBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  picnicBooks.position.set(-0.36, 0.084, 0.38);
  picnicBooks.rotation.y = 0.38;
  picnicGroup.add(picnicBooks);

  // 素描本旁精致黄铜墨水笔
  const penShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.22, 8)), brassMat);
  penShaft.rotation.z = Math.PI * 0.5;
  penShaft.rotation.y = 0.62;
  penShaft.position.set(0.18, 0.094, 0.48);
  picnicGroup.add(penShaft);

  // 5. 两只冰蓝/雪白刺绣坐垫 + 车床雪瓷小花瓶（插海崖野花）
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.11, 0.44));
  const c1 = new THREE.Mesh(cushionGeo, iceCushionMat);
  c1.position.set(-0.82, 0.132, 0.34);
  c1.rotation.y = 0.34;
  c1.scale.set(1.0, 0.92, 1.0);
  const c2 = new THREE.Mesh(cushionGeo, creamThrowMat);
  c2.position.set(0.76, 0.132, 0.42);
  c2.rotation.y = -0.45;
  picnicGroup.add(c1, c2);

  // 车床雪瓷细颈小花瓶
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.082, 0.075),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.050, 0.235),
    new THREE.Vector2(0.042, 0.240),
  ];
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(0.84, 0.080, -0.38);
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), porcelainMat);
  const vaseBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.005, 6, 18)), royalBlueMat);
  vaseBand.rotation.x = Math.PI * 0.5;
  vaseBand.position.y = 0.115;
  const vaseFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.34,
    height: 0.30,
    depth: 0.34,
    layers: 4,
    seed: 404,
    swayAmp: 0.055,
    withShadow: false,
  });
  vaseFlowers.position.y = 0.21;
  vaseGroup.add(
    vaseMesh,
    vaseBand,
    vaseFlowers,
    H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.36, y: 0.006 })
  );
  foliageItems.push(vaseFlowers);
  picnicGroup.add(vaseGroup);

  /* ==========================================================================
   * 【二】英雄道具组 B：潮池贝壳标本与月光漂流瓶 @ (-4.35, 0, -0.78)
   *    坐落于白沙湾东侧浅潮池旁的湿润扁平玄武岩潮石上，避开观贝栈台与既有 5 枚月虹螺，
   *    完全以定制 LatheGeometry / ExtrudeGeometry 打造，零 PointLight。
   * ========================================================================== */
  const tidalGroup = new THREE.Group();
  tidalGroup.name = 'beach_tidal_bottle_specimens';
  tidalGroup.position.set(-4.35, 0.06, -0.78); // 精准坐落于白沙湾 sandCove 顶面 y = 0.06，零埋入零悬空
  tidalGroup.rotation.y = 0.28;
  group.add(tidalGroup);

  // 1. 湿润扁平潮石底座（顶面 y ≈ 0.30，带高光潮湿岩面与厚实接触阴影）
  const slabGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.96, 0.30, 14, 3));
  const slPos = slabGeo.attributes.position;
  for (let i = 0; i < slPos.count; i++) {
    const sx = slPos.getX(i);
    const sy = slPos.getY(i);
    const sz = slPos.getZ(i);
    const a = Math.atan2(sz, sx);
    const mod = 1.0 + 0.14 * Math.sin(a * 3.0 + 0.8) + 0.08 * Math.cos(a * 5.0 - 0.4);
    slPos.setXYZ(i, sx * mod * 1.16, sy, sz * mod * 0.86);
  }
  slabGeo.computeVertexNormals();
  const tidalSlab = new THREE.Mesh(slabGeo, wetTideRockMat);
  tidalSlab.position.y = 0.15;
  tidalSlab.receiveShadow = true;
  tidalSlab.castShadow = true;
  tidalGroup.add(
    tidalSlab,
    H.createContactShadowDecal(tracker, { w: 2.38, d: 1.88, opacity: 0.46, y: 0.014 })
  );

  // 2. 定制 LatheGeometry 透明软木塞月光漂流瓶（斜卧潮石中央偏左，内嵌卷起羊皮纸信笺与星芒微光）
  const bottlePivot = new THREE.Group();
  bottlePivot.position.set(-0.22, 0.38, 0.06);
  bottlePivot.rotation.set(0.14, 0.32, -0.96);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.118, 0.025),
    new THREE.Vector2(0.128, 0.120),
    new THREE.Vector2(0.122, 0.220),
    new THREE.Vector2(0.088, 0.275),
    new THREE.Vector2(0.046, 0.315),
    new THREE.Vector2(0.044, 0.405),
    new THREE.Vector2(0.056, 0.420),
    new THREE.Vector2(0.046, 0.432),
  ];
  const seaGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbef0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.26,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  }));
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 24)), seaGlassMat);
  bottleMesh.renderOrder = 4;

  // 定制 LatheGeometry 软木塞 + 瓶颈麻绳缠环 + 暗红火漆印
  const corkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.044, 0.062),
    new THREE.Vector2(0.048, 0.095),
    new THREE.Vector2(0.002, 0.098),
  ];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68b5d,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.90,
  }));
  const corkMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(corkProfile, 14)), corkMat);
  corkMesh.position.y = 0.388;

  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4be98, roughness: 0.92 }));
  for (let t = 0; t < 3; t++) {
    const neckWrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.006, 6, 16)), twineMat);
    neckWrap.rotation.x = Math.PI * 0.5;
    neckWrap.position.y = 0.365 + t * 0.012;
    bottlePivot.add(neckWrap);
  }

  // 瓶内卷起的羊皮纸信笺 + 皇家蓝细丝带结 + 微弱星芒核心（零 PointLight）
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7ecd4,
    emissive: new THREE.Color(0xffe6a6),
    emissiveIntensity: 0.36,
    roughness: 0.76,
  }));
  const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.21, 14)), scrollMat);
  scrollMesh.position.set(0.012, 0.148, 0.006);
  scrollMesh.rotation.z = 0.14;
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.037, 0.005, 6, 16)), royalBlueMat);
  scrollTie.rotation.x = Math.PI * 0.5;
  scrollTie.position.copy(scrollMesh.position);

  const bottleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleStarCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), bottleCoreMat);
  bottleStarCore.position.set(-0.018, 0.175, 0.0);

  const bottleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleHalo = new THREE.Sprite(bottleHaloMat);
  bottleHalo.position.set(0, 0.17, 0);
  bottleHalo.scale.set(0.76, 0.76, 1);

  bottlePivot.add(scrollMesh, scrollTie, bottleStarCore, bottleMesh, corkMesh, bottleHalo);
  tidalGroup.add(bottlePivot);

  // 瓶周 6 枚漂浮星芒微粒（在潮石上方缓缓旋浮，交互时瞬时提亮）
  const bottleSparkles = [];
  const sparkleGeo = tracker.geo(new THREE.OctahedronGeometry(0.016, 0));
  const bottleSparkleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(sparkleGeo, bottleSparkleMat);
    tidalGroup.add(sp);
    bottleSparkles.push({
      mesh: sp,
      ang: (i / 6) * Math.PI * 2,
      rad: 0.18 + (i % 3) * 0.08,
      baseY: 0.42 + (i % 3) * 0.10,
      phase: i * 1.15,
    });
  }

  // 3. 定制 LatheGeometry 螺旋海螺与珠母扇贝标本组
  const pearlConchMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdf2e4,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const scallopPinkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfce1ec,
    emissive: new THREE.Color(0xf472b6),
    emissiveIntensity: 0.14,
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  }));
  const scallopBlueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));

  const spiralConch = createLatheSpiralConch(THREE, tracker, pearlConchMat, brassMat);
  spiralConch.position.set(0.26, 0.34, 0.18);
  spiralConch.rotation.y = -0.55;
  spiralConch.scale.setScalar(0.92);

  const scallopA = createFlutedScallopShell(THREE, tracker, scallopPinkMat);
  scallopA.position.set(0.18, 0.305, -0.22);
  scallopA.rotation.y = 0.62;

  const scallopB = createFlutedScallopShell(THREE, tracker, scallopBlueMat);
  scallopB.position.set(0.42, 0.305, -0.08);
  scallopB.rotation.y = -0.84;
  scallopB.scale.setScalar(0.84);

  tidalGroup.add(spiralConch, scallopA, scallopB);

  // 4. 敞盖迷你木质标本匣 + 绒布垫层 + 黄铜袖珍放大镜
  const specBox = new THREE.Group();
  specBox.position.set(-0.34, 0.302, -0.26);
  specBox.rotation.y = 0.42;
  const sbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.065, 0.22)), walnutMat);
  sbBase.position.y = 0.032;
  const sbVelvet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a366b, roughness: 0.90 }))
  );
  sbVelvet.position.y = 0.062;
  const sbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.022, 0.22)), honeyOakMat);
  sbLid.position.set(0, 0.145, -0.145);
  sbLid.rotation.x = -1.18;
  // 迷你黄铜放大镜斜靠匣沿
  const loupeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.006, 8, 18)), brassMat);
  loupeRim.rotation.x = Math.PI * 0.42;
  loupeRim.position.set(0.10, 0.086, 0.06);
  const loupeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.09, 6)), walnutMat);
  loupeHandle.rotation.z = Math.PI * 0.45;
  loupeHandle.position.set(0.16, 0.072, 0.08);
  specBox.add(sbBase, sbVelvet, sbLid, loupeRim, loupeHandle);
  tidalGroup.add(specBox);

  /* ==========================================================================
   * 【三】英雄道具组 C：海崖雕花观景灯柱（3 盏）与海景写生画架 @ (5.35, 0, -1.42)
   *    所有灯柱严格 withLight: false、画架 withPointLight: false，零新增 PointLight！
   * ========================================================================== */

  // 1. 3 盏海崖防风雕花观景灯柱（H.createCarvedLanternPost + 地面暖金微光碟片；精确匹配白沙湾 y=0.06 与崖草 y=0.0 标高）
  const lanternSpecs = [
    { x: 4.55, y: 0.0, z: -2.35, style: 'curved', height: 2.95, ry: -0.45, tag: 'easel' },
    { x: -4.65, y: 0.06, z: 2.08, style: 'curved', height: 2.95, ry: 0.25, tag: 'picnic' },
    { x: 15.25, y: 0.0, z: -1.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];
  const carvedLanterns = [];
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: ls.style,
      color: 0xffcf78,
      ironColor: 0x1d2534,
      goldTrim: true,
      withLight: false, // 严格零新增 PointLight
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(ls.x, ls.y, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd282,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, poolMat);
    const ox = ls.style === 'curved' ? Math.cos(ls.ry) * 0.62 : 0;
    const oz = ls.style === 'curved' ? -Math.sin(ls.ry) * 0.62 : 0;
    pool.position.set(ls.x + ox, ls.y + 0.015, ls.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.55, tag: ls.tag });
  }

  // 2. 海崖写生木质画架 + H.createOrnateFramePainting（subject: 'seascape'）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'beach_seascape_easel';
  easelGroup.position.set(5.35, 0, -1.42);
  easelGroup.rotation.y = -0.34;
  group.add(easelGroup);

  // 人字核桃木前双腿 + 后倾撑腿 + 横向托板
  const easelLegGeo = tracker.geo(new THREE.BoxGeometry(0.062, 1.98, 0.056));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(easelLegGeo, walnutMat);
    leg.position.set(lx, 0.94, 0.10);
    leg.rotation.x = -0.15;
    leg.rotation.z = lx < 0 ? -0.10 : 0.10;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const rearLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 1.92, 0.056)), walnutMat);
  rearLeg.position.set(0, 0.90, -0.44);
  rearLeg.rotation.x = 0.36;
  rearLeg.castShadow = true;
  const centerSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 1.66, 0.048)), honeyOakMat);
  centerSpine.position.set(0, 1.12, -0.02);
  centerSpine.rotation.x = -0.15;

  const paintLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.055, 0.18)), honeyOakMat);
  paintLedge.position.set(0, 0.88, 0.16);
  paintLedge.castShadow = true;
  const crossBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.05, 0.045)), walnutMat);
  crossBrace.position.set(0, 0.42, 0.16);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.075, 0.10)), brassMat);
  topClamp.position.set(0, 1.84, -0.04);

  easelGroup.add(
    rearLeg,
    centerSpine,
    paintLedge,
    crossBrace,
    topClamp,
    H.createContactShadowDecal(tracker, { w: 1.48, d: 1.24, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // H.createOrnateFramePainting 海景油画（附带顶灯条，严格 withPointLight: false）
  const seascapePainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.90,
    frameWidth: 0.082,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  seascapePainting.position.set(0, 1.36, 0.09);
  seascapePainting.rotation.x = -0.15;
  easelGroup.add(seascapePainting);

  // 托板上的颜料锡管与拭笔布
  const tubeColors = [0x1658eb, 0xfef08a, 0xf8fafc, 0x38bdf8];
  for (let i = 0; i < tubeColors.length; i++) {
    const tMat = tracker.mat(new THREE.MeshStandardMaterial({ color: tubeColors[i], roughness: 0.35, metalness: 0.42 }));
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.085, 7)), tMat);
    tube.rotation.z = Math.PI * 0.5;
    tube.rotation.y = (i - 1.5) * 0.18;
    tube.position.set(-0.32 + i * 0.11, 0.922, 0.21);
    easelGroup.add(tube);
  }

  // 3. 画架旁旋木写生圆凳 + ExtrudeGeometry 调色盘与六色油彩 + LatheGeometry 松节油瓶与画笔
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(6.18, 0, -1.32);
  stoolGroup.rotation.y = 0.22;
  group.add(stoolGroup);

  const stoolTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.045, 18)), honeyOakMat);
  stoolTop.position.y = 0.50;
  stoolTop.castShadow = true;
  stoolTop.receiveShadow = true;
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.024, 0.52, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const leg = new THREE.Mesh(stoolLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.14, 0.25, Math.sin(a) * 0.14);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    stoolGroup.add(leg);
  }
  const stoolRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.012, 6, 16)), walnutMat);
  stoolRing.rotation.x = Math.PI * 0.5;
  stoolRing.position.y = 0.22;

  // ExtrudeGeometry 肾形木质调色盘 + 6 处油画颜料点
  const palShape = new THREE.Shape();
  palShape.absellipse(0, 0, 0.165, 0.125, 0, Math.PI * 2, false, 0);
  const thumbHole = new THREE.Path();
  thumbHole.absarc(-0.085, -0.025, 0.022, 0, Math.PI * 2, true);
  palShape.holes.push(thumbHole);
  const palGeo = tracker.geo(new THREE.ExtrudeGeometry(palShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  }));
  palGeo.rotateX(-Math.PI * 0.5);
  const paletteMesh = new THREE.Mesh(palGeo, honeyOakMat);
  paletteMesh.position.set(-0.04, 0.525, 0.03);
  paletteMesh.rotation.y = 0.35;
  stoolGroup.add(paletteMesh);

  const dabColors = [0x1658eb, 0x38bdf8, 0xf8fafc, 0xfde047, 0xf472b6, 0x2d7a5e];
  const dabGeo = tracker.geo(new THREE.SphereGeometry(0.017, 8, 6));
  dabGeo.scale(1.15, 0.35, 1.0);
  for (let i = 0; i < dabColors.length; i++) {
    const a = -0.35 + (i / (dabColors.length - 1)) * 2.55;
    const dabMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: dabColors[i],
      roughness: 0.22,
      clearcoat: 0.85,
    }));
    const dab = new THREE.Mesh(dabGeo, dabMat);
    dab.position.set(Math.cos(a) * 0.105, 0.015, Math.sin(a) * 0.078);
    paletteMesh.add(dab);
  }

  // LatheGeometry 玻璃松节油瓶 + 3 支斜插画笔
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.046, 0.085),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.036, 0.132),
  ];
  const jarMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(jarProfile, 14)), seaGlassMat);
  jarMesh.position.set(0.11, 0.524, -0.07);
  stoolGroup.add(jarMesh);

  const brushHandleGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6));
  const brushTipGeo = tracker.geo(new THREE.ConeGeometry(0.008, 0.032, 6));
  const brushTipColors = [0x1658eb, 0xfef3c7, 0x38bdf8];
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group();
    bg.position.set(0.11, 0.58, -0.07);
    bg.rotation.set(-0.18 + i * 0.14, i * 1.15, 0.16 - i * 0.12);
    const stick = new THREE.Mesh(brushHandleGeo, i === 1 ? honeyOakMat : walnutMat);
    stick.position.y = 0.06;
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 6)), brassMat);
    ferrule.position.y = 0.185;
    const tip = new THREE.Mesh(
      brushTipGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: brushTipColors[i], roughness: 0.65 }))
    );
    tip.position.y = 0.21;
    bg.add(stick, ferrule, tip);
    stoolGroup.add(bg);
  }

  stoolGroup.add(
    stoolTop,
    stoolRing,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40, y: 0.012 })
  );

  /* ==========================================================================
   * 【四】R6 次级微细节：海崖野花丛（frostBloom/rose/wisteria）与地面自然散落物
   * ========================================================================== */

  const coastalFlowerSpecs = [
    // 外移至野餐毯左外侧干净草坡，与野餐毯左缘保持 >= 0.25m 净距，杜绝花叶插进毯面与坐垫
    { x: -4.92, y: 0.062, z: 2.52, variant: 'flowerbed', style: 'frostBloom', w: 1.16, h: 0.58, d: 0.78, seed: 501 },
    { x: 6.72, y: 0.012, z: -2.28, variant: 'flowerbed', style: 'rose', w: 1.38, h: 0.64, d: 0.82, seed: 502 },
    { x: -10.15, y: 0.012, z: 0.92, variant: 'bush', style: 'wisteria', w: 1.18, h: 0.74, d: 0.88, seed: 503 },
    { x: 15.85, y: 0.012, z: -2.48, variant: 'flowerbed', style: 'frostBloom', w: 1.48, h: 0.68, d: 0.90, seed: 504 },
  ];
  for (let i = 0; i < coastalFlowerSpecs.length; i++) {
    const cf = coastalFlowerSpecs[i];
    const fc = H.createLayeredFoliageCluster(tracker, {
      variant: cf.variant,
      style: cf.style,
      width: cf.w,
      height: cf.h,
      depth: cf.d,
      layers: 6,
      swayAmp: 0.048,
      seed: cf.seed,
      withShadow: true,
    });
    fc.position.set(cf.x, cf.y, cf.z);
    group.add(fc);
    foliageItems.push(fc);
  }

  // 地面自然散落微细节（H.createGroundScatterCluster：贝砾、落瓣、风吹素描纸页；严格避让野餐毯布面）
  const scatterSpecs = [
    // 白沙贝壳湾边缘细碎贝砾与海石
    { x: -5.85, z: 0.42, opts: { type: 'pebbles', count: 28, radius: 2.4, scale: 0.78, color: 0xcbd5e1, y: 0.064, seed: 601 } },
    { x: -8.65, z: 1.15, opts: { type: 'pebbles', count: 24, radius: 2.0, scale: 0.74, color: 0xd8e1ec, y: 0.064, seed: 602 } },
    // 崖顶蜿蜒小径两侧海石碎砾
    { x: 2.4, z: -0.65, opts: { type: 'pebbles', count: 26, width: 9.6, depth: 1.1, scale: 0.72, color: 0x8ea0b8, y: 0.018, seed: 603 } },
    // 野餐毯外缘草坡、别墅石阶与观海长椅周边落瓣（避开野餐毯布面）
    { x: -0.52, z: 2.24, opts: { type: 'petals', count: 22, radius: 0.95, scale: 0.94, y: 0.020, seed: 604 } },
    { x: -10.2, z: 0.15, opts: { type: 'petals', count: 20, radius: 1.8, scale: 0.92, y: 0.016, seed: 605 } },
    { x: 4.95, z: -1.65, opts: { type: 'petals', count: 22, radius: 2.0, scale: 0.94, y: 0.016, seed: 606 } },
    // 风吹海崖写生草图纸页（落于画架旁与野餐毯右前外侧草缘，零穿模）
    { x: 5.55, z: -0.92, opts: { type: 'papers', count: 5, radius: 0.98, scale: 0.88, color: 0x1658eb, y: 0.022, seed: 607 } },
    { x: -1.08, z: 2.52, opts: { type: 'papers', count: 4, radius: 0.50, scale: 0.82, color: 0x1e40af, y: 0.024, seed: 608 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  /* ==========================================================================
   * 【五】R8 新增 3 处克制西幻轻小说《海与贝壳》氛围 [E] 微交互
   *    所有坐标严格与 scenes/beach.js 既有出口/交互/NPC 及彼此保持 >= 2.2m 间距：
   *      1. beach_tidal_bottle  @ (-4.15, -0.35) r=1.65
   *      2. beach_cliff_picnic  @ (-2.15,  1.55) r=1.65
   *      3. beach_seascape_easel @ ( 5.45, -0.78) r=1.65
   * ========================================================================== */
  const fxState = {
    bottleTimer: 0,
    bottleTotal: 4.4,
    bottleIdx: 0,

    picnicTimer: 0,
    picnicTotal: 4.2,
    picnicIdx: 0,

    easelTimer: 0,
    easelTotal: 4.0,
    easelIdx: 0,
  };

  const bottleLines = [
    '软木塞被海盐泡得发白，玻璃瓶里卷着一张裁齐的羊皮纸，没写收信人，只画了半截歪歪扭扭的灯塔和一只海螺。……大概是领地里哪个孩子趁退潮丢进海里的。',
    '潮石上的扇贝壳还带着凉意，内壁泛着极浅的珠母蓝。艾丽丝以前总说，把耳朵贴在海螺口上能听见远海的潮声——其实凑近了，多半只是海风灌进壳缝的回响。',
    '浅水洼映着半片夜空，漂流瓶肚底积着一点细沙。难得来到海边，不必急着拆开别人的秘密，就让它在这块礁石上多晒一会儿月光好了。',
    '翻开旁边的木标本盒，夹层里夹着几枝风干的海滨薰衣草。海风把纸页吹得微微作响，咸润的气息里竟然还留着一点淡淡的花香。',
  ];

  const picnicLines = [
    '亚麻毯的边角被海风掀起来一点，又被藤编野餐匣稳稳压住。管家明明听说只是来吹吹海风，还是按公爵府下午茶的规格备齐了三层点心架。',
    '雪瓷茶壶摸上去还是温热的，红茶里添了一点橙皮与薄荷。坐在草甸上听浪声喝茶，比在王都的沙龙里端着茶杯听人寒暄自在多了。',
    '摊在毯子上的素描本夹着一条蓝丝带书签，翻开的那一页只勾了半道悬崖轮廓和几笔海鸥，墨迹早已被海风吹干。',
    '盘子最上层还剩两枚淡蓝糖霜马卡龙。……要是再晚一会儿回去，大概又要被艾丽丝笑着问是不是偷偷在海边加餐了。',
  ];

  const easelLines = [
    '画布上调的是钴蓝与浅金，远处灯塔的轮廓勾得很利落，唯独海面那道月光涂改过好几遍——大概不管用多少颜料，都很难把会流动的波光真正留下来。',
    '木凳上的调色盘边缘还留着未干的群青和铅白，几支细画笔泡在玻璃松节油瓶里。海风一吹，挂在画架顶上的黄铜小灯微微晃出暖光。',
    '顺着画框的角度望过去，正好能把白石露台、海蚀石拱和远处的灯塔一并收进视线里。挑在这里支画架的人，眼光确实不错。',
    '画架脚边被风吹落了几页草图，背面零散记着潮汐涨落的时辰。在这片海崖待久了，连时间好像都跟着潮水慢了下来。',
  ];

  function addPropMarker(x, y, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropMarker(-4.15, 0.072, -0.35, 0x7dd3fc); // 精准贴于白沙湾 sandCove 顶面 y = 0.06 之上
  addPropMarker(-2.15, 0.022, 1.55, 0xfde68a);
  addPropMarker(5.45, 0.022, -0.78, 0x93c5fd);

  const interactables = [
    {
      id: 'beach_tidal_bottle',
      label: '查看潮池贝壳标本与月光漂流瓶',
      prompt: '按 [E] 查看潮石上的贝壳标本与月光漂流瓶',
      x: -4.15,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.bottleTimer = fxState.bottleTotal;
        if (typeof playSfx === 'function') {
          playSfx('water');
          scheduleEvent(0.24, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.0, x: -4.35, y: 1.1, z: -0.78 });
        }
        const msg = bottleLines[fxState.bottleIdx % bottleLines.length];
        fxState.bottleIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_cliff_picnic',
      label: '小憩海崖雪瓷野餐茶歇席',
      prompt: '按 [E] 查看海崖野餐茶匣与雪瓷点心架',
      x: -2.15,
      z: 1.55,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.picnicTimer = fxState.picnicTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('paper'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: -2.95, y: 1.2, z: 1.95 });
        }
        const msg = picnicLines[fxState.picnicIdx % picnicLines.length];
        fxState.picnicIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_seascape_easel',
      label: '端详海崖写生画架与海景油画',
      prompt: '按 [E] 端详海崖写生画架与海景油画',
      x: 5.45,
      z: -0.78,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.easelTimer = fxState.easelTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.26, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 5.35, y: 1.8, z: -1.42 });
        }
        const msg = easelLines[fxState.easelIdx % easelLines.length];
        fxState.easelIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零 GC 复用）与资源清理 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处微交互柔和光效衰减曲线
    let bottleBoost = 0;
    if (fxState.bottleTimer > 0) {
      fxState.bottleTimer = Math.max(0, fxState.bottleTimer - safeDt);
      bottleBoost = Math.sin((1 - fxState.bottleTimer / fxState.bottleTotal) * Math.PI);
    }
    let picnicBoost = 0;
    if (fxState.picnicTimer > 0) {
      fxState.picnicTimer = Math.max(0, fxState.picnicTimer - safeDt);
      picnicBoost = Math.sin((1 - fxState.picnicTimer / fxState.picnicTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelTimer > 0) {
      fxState.easelTimer = Math.max(0, fxState.easelTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelTimer / fxState.easelTotal) * Math.PI);
    }

    // 3. 雨天露天木器湿润反光
    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.dryR, rw.wetR, wetT);
    }

    // 4. 亚麻野餐毯边角随海风轻拂（零分配原地更新顶点）
    const blanketAmp = (0.006 + wind * 0.015 + picnicBoost * 0.012);
    for (let i = 0; i < bPos.count; i++) {
      const ew = blanketEdgeWeight[i];
      if (ew > 0.001) {
        const vx = bPos.getX(i);
        const vz = bPos.getZ(i);
        const flutter = Math.sin(elapsed * (2.6 + wind * 2.2) + vx * 2.8 + vz * 2.4) * blanketAmp * ew;
        bPos.setY(i, blanketRestY[i] + Math.max(-0.005, flutter));
      }
    }
    bPos.needsUpdate = true;

    // 5. 月光漂流瓶微弱星芒自发光呼吸与 6 枚星粒旋浮
    const bottleGlowLevel = 0.42 + dusk * 0.35 + night * 0.65 + bottleBoost * 1.15;
    seaGlassMat.emissiveIntensity = 0.22 + bottleGlowLevel * 0.28;
    bottleCoreMat.opacity = Math.min(0.98, 0.55 + bottleGlowLevel * 0.32);
    bottleStarCore.rotation.y = elapsed * 1.4;
    bottleStarCore.rotation.x = elapsed * 0.9;
    bottleHaloMat.opacity = Math.min(0.92, (0.34 + night * 0.24 + bottleBoost * 0.38) * (0.90 + 0.10 * Math.sin(elapsed * 3.4)));
    const hSc = 0.68 + bottleBoost * 0.38 + Math.sin(elapsed * 2.8) * 0.06;
    bottleHalo.scale.set(hSc, hSc, 1);

    bottleSparkleMat.opacity = Math.min(0.95, 0.28 + night * 0.38 + bottleBoost * 0.52);
    for (let i = 0; i < bottleSparkles.length; i++) {
      const sp = bottleSparkles[i];
      const a = sp.ang + elapsed * (0.65 + bottleBoost * 1.2);
      const r = sp.rad + Math.sin(elapsed * 1.8 + sp.phase) * 0.03;
      sp.mesh.position.set(
        -0.22 + Math.cos(a) * r,
        sp.baseY + Math.sin(elapsed * 2.2 + sp.phase) * 0.06 + bottleBoost * 0.14,
        0.06 + Math.sin(a) * r
      );
      sp.mesh.rotation.y = elapsed * 2.4 + sp.phase;
    }

    // 6. 3 盏海崖防风观景灯柱呼吸与地面暖光碟片
    const nightWarm = 0.30 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'easel' ? easelBoost : cl.tag === 'picnic' ? picnicBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.11 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 7. 雪瓷茶具热气（单调时钟）、素描本书签微动、海景油画顶灯条联动
    steamClock += safeDt * (1.0 + picnicBoost * 0.95);
    picnicTeaSet.update(steamClock);
    picnicBooks.update(elapsed);
    seascapePainting.update(elapsed, safeEnv);
    if (seascapePainting.lampMat && easelBoost > 0.02) {
      seascapePainting.lampMat.emissiveIntensity += easelBoost * 1.5;
    }

    // 8. 海崖野花丛与地面落瓣/草图纸页随海风呼吸（复用预分配 flutterEnv，每帧零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (picnicBoost > 0.05 || easelBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 9. 微交互地面光环更新
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    for (let i = meadowRestorers.length - 1; i >= 0; i--) {
      try { meadowRestorers[i](); } catch (_) {}
    }
    meadowRestorers.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    bottleSparkles.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
