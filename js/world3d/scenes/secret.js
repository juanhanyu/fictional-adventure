/**
 * scenes/secret.js
 * 场景 3：公爵府 · 地下秘道与暗河（Vesteria Manor — Subterranean Passage & Underground River）
 * 5 阶段只增不减打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * 零外部依赖浏览器 ES Module（THREE 与 ctx 由 world-engine 注入）
 */

export const SCENE_META = {
  id: 'secret',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.6, dist: 13.8, fov: 38, lookY: 2.3, minX: -13.0, maxX: 13.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔晶火把连锁引燃·极光蓝廊', '暗河投石·回声水纹雷达'],
};

// 确定性伪随机生成器，确保钟乳石/苔藓/晶簇布局每次一致
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 绘制六瓣维斯特利亚雪花盾徽（复用于石碑与河底青铜徽章）
function drawVesteriaSnowflake(ctx, cx, cy, r, color, lineWidth = 4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    const x2 = cx + Math.cos(a) * r;
    const y2 = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // 雪花分叉晶枝
    const midX = cx + Math.cos(a) * r * 0.62;
    const midY = cy + Math.sin(a) * r * 0.62;
    for (const s of [-1, 1]) {
      const ba = a + s * 0.58;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(ba) * r * 0.28, midY + Math.sin(ba) * r * 0.28);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 程序化生成：初代公爵逃生密文石碑（漫反射石刻 + 发光符文遮罩）
function createSteleTextures(THREE, tracker) {
  const w = 512, h = 768;
  const cMap = document.createElement('canvas');
  cMap.width = w; cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = w; cEm.height = h;
  const ectx = cEm.getContext('2d');

  // 玄灰石碑底色与湿润石纹噪点
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#364154');
  bg.addColorStop(0.5, '#252e3f');
  bg.addColorStop(1, '#1a2230');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const rng = mulberry32(30917);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(203,213,225,0.05)' : 'rgba(10,15,26,0.12)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 5);
  }
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 鎏金双线外框与哥特尖拱装饰
  const drawBorder = (g, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.lineWidth = lw * 0.5;
    g.strokeRect(40, 40, w - 80, h - 80);
    g.beginPath();
    g.moveTo(40, 145);
    g.quadraticCurveTo(w * 0.5, 42, w - 40, 145);
    g.stroke();
  };
  drawBorder(ctx, '#c8a65a', 6);
  drawBorder(ectx, '#38bdf8', 4);

  // 顶部：维斯特利亚初代雪花盾徽
  const drawShield = (g, strokeCol, snowCol) => {
    g.save();
    g.strokeStyle = strokeCol;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, 68);
    g.lineTo(w * 0.5 + 56, 94);
    g.lineTo(w * 0.5 + 46, 162);
    g.quadraticCurveTo(w * 0.5, 204, w * 0.5, 204);
    g.quadraticCurveTo(w * 0.5, 204, w * 0.5 - 46, 162);
    g.lineTo(w * 0.5 - 56, 94);
    g.closePath();
    g.stroke();
    drawVesteriaSnowflake(g, w * 0.5, 134, 34, snowCol, 3.2);
    g.restore();
  };
  drawShield(ctx, '#d9b86c', '#e2e8f0');
  drawShield(ectx, '#f5d07a', '#bae6fd');

  // 中段：地下暗道与暗河逃生地形图
  const drawMap = (g, lineCol, riverCol, nodeCol) => {
    g.save();
    g.strokeStyle = lineCol;
    g.lineWidth = 2.6;
    g.strokeRect(64, 232, w - 128, 178);
    // 秘道主轴线
    g.setLineDash([8, 6]);
    g.beginPath();
    g.moveTo(86, 322);
    g.lineTo(w - 86, 322);
    g.stroke();
    g.setLineDash([]);
    // 蜿蜒地下暗河脉络
    g.strokeStyle = riverCol;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(w * 0.5 - 16, 238);
    g.bezierCurveTo(w * 0.5 + 24, 286, w * 0.5 - 26, 355, w * 0.5 + 14, 404);
    g.stroke();
    // 三处关键地标节点（酒窖暗门、石拱桥、东侧铁栅雪径）
    [
      [108, 322],
      [w * 0.5, 322],
      [w - 108, 322],
    ].forEach(([nx, ny]) => {
      g.fillStyle = nodeCol;
      g.beginPath();
      g.arc(nx, ny, 7, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();
  };
  drawMap(ctx, '#94a3b8', '#1d4ed8', '#d9b86c');
  drawMap(ectx, '#38bdf8', '#67e8f9', '#fde68a');

  // 下段：初代公爵古篆铭文与誓词
  const lines = [
    '— VESTERIA · ANNO I —',
    '雪 落 无 声 · 暗 河 藏 锋',
    '三 砖 启 窖 · 寒 炬 引 途',
    '跨 桥 渡 渊 · 破 栅 奔 北',
    '雪 尽 之 时 · 维 斯 特 利 亚',
    '必 将 归 来',
  ];
  const drawText = (g, colMain, colAccent) => {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((txt, idx) => {
      const y = 456 + idx * 44;
      g.font = idx === 0
        ? 'bold 21px Georgia, serif'
        : idx >= 4
          ? 'bold 26px "Microsoft YaHei", serif'
          : '22px "Microsoft YaHei", serif';
      g.fillStyle = idx >= 4 ? colAccent : colMain;
      g.fillText(txt, w * 0.5, y);
    });
    g.restore();
  };
  drawText(ctx, '#cbd5e1', '#e6c57a');
  drawText(ectx, '#7dd3fc', '#fde68a');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(emissiveMap);
  return { map, emissiveMap };
}

// 程序化生成：沉没河底的巨大维斯特利亚古家族青铜浮雕徽章
function createCrestTextures(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = sz; cEm.height = sz;
  const ectx = cEm.getContext('2d');

  // 青铜浮雕底盘与绿锈沉水包浆
  const rad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
  rad.addColorStop(0, '#a6874a');
  rad.addColorStop(0.55, '#685534');
  rad.addColorStop(0.82, '#35494a');
  rad.addColorStop(1, '#1d2935');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  // 同心青铜铭文环与星轨刻度
  const drawRings = (g, colA, colB) => {
    g.strokeStyle = colA;
    g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, 188, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = colB;
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 146, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 188 : 198;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 226, cy + Math.sin(a) * 226);
      g.stroke();
    }
    // 交叉古剑剪影
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx, cy);
      g.rotate(s * 0.62);
      g.strokeStyle = colA;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -132);
      g.lineTo(0, 128);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-26, 72);
      g.lineTo(26, 72);
      g.stroke();
      g.restore();
    }
    // 中心六瓣维斯特利亚雪花
    drawVesteriaSnowflake(g, cx, cy, 108, colB, 6);
  };

  drawRings(ctx, '#d9b86c', '#e2d2a0');
  drawRings(ectx, '#38bdf8', '#a5f3fc');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(emissiveMap);
  return { map, emissiveMap };
}

export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = mulberry32(90731);

  // =========================================================================
  // 共享与克隆材质准备（安全可选链读取湿石 PBR 法线/粗糙度，严禁共享纹理入 tracker.tex）
  // =========================================================================
  const cloneTexRepeat = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const cobblePbr = safePbr('cobble');
  const ashlarPbr = safePbr('ashlar');
  const ironPbr = safePbr('iron');
  const walnutPbr = safePbr('walnut');

  const wetCobbleSrc = worldTex?.wetCobble?.() || {};
  const darkStoneSrc = worldTex?.stoneWall?.('dark') || null;
  const darkWoodSrc = worldTex?.woodPlanks?.('dark') || {};
  const stoneNormalSrc = cobblePbr?.normalMap || texLib?.courtyardStone?.normalMap || null;
  const ashlarNormalSrc = ashlarPbr?.normalMap || stoneNormalSrc;

  const floorWalkMap = cloneTexRepeat(wetCobbleSrc.map, 7, 2.2);
  const floorWalkRough = cloneTexRepeat(wetCobbleSrc.roughnessMap || cobblePbr?.roughnessMap, 7, 2.2);
  const floorWalkNorm = cloneTexRepeat(stoneNormalSrc, 7, 2.2);

  const wallRockMap = cloneTexRepeat(darkStoneSrc, 10, 3);
  const wallRockNorm = cloneTexRepeat(ashlarNormalSrc, 10, 3);
  const wallRockRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 10, 3);

  const archStoneMap = cloneTexRepeat(darkStoneSrc, 2.5, 4.5);
  const archStoneNorm = cloneTexRepeat(ashlarNormalSrc, 2.5, 4.5);
  const archStoneRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 2.5, 4.5);

  const woodChestMap = cloneTexRepeat(darkWoodSrc.map, 1.5, 1.2);
  const woodNorm = cloneTexRepeat(walnutPbr?.normalMap, 1.5, 1.2);

  // 全面挂载湿石 PBR 法线与低粗糙度湿润反光
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d68,
    map: floorWalkMap,
    ...(floorWalkRough ? { roughnessMap: floorWalkRough } : {}),
    ...(floorWalkNorm ? { normalMap: floorWalkNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    roughness: 0.28,
    metalness: 0.22,
  }));
  const rockWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222e42,
    map: wallRockMap,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    ...(wallRockRough ? { roughnessMap: wallRockRough } : {}),
    roughness: 0.44,
    metalness: 0.16,
  }));
  const darkRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x172030,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    ...(wallRockRough ? { roughnessMap: wallRockRough } : {}),
    roughness: 0.48,
    metalness: 0.14,
  }));
  const vaultRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x151e2e,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
    roughness: 0.56,
    metalness: 0.14,
    side: THREE.BackSide,
  }));
  const archStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x303f58,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.78, 0.78) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.36,
    metalness: 0.18,
  }));
  const voussoirAltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263449,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.32,
    metalness: 0.2,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x435675,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.34,
    metalness: 0.2,
  }));
  // 近水线高光泽湿石物理材质（用于驳岸水线、石砌岸阶与浸水系缆墩）
  const wetQuayStoneMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x28384f,
    map: archStoneMap,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    ...(archStoneRough ? { roughnessMap: archStoneRough } : {}),
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222936,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(ironPbr?.roughnessMap ? { roughnessMap: ironPbr.roughnessMap } : {}),
    roughness: 0.38,
    metalness: 0.86,
  }));
  const rustedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x45352d,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.6,
    metalness: 0.74,
  }));
  const bronzeGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) } : {}),
    roughness: 0.3,
    metalness: 0.86,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3525,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.64,
    metalness: 0.08,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f5a3e,
    roughness: 0.78,
    metalness: 0.05,
  }));

  // 地下暗窟基础冷峻补光（保持幽暗对比又令石拱与暗河清晰可读）
  const caveAmbient = new THREE.HemisphereLight(0x3a6499, 0x0d1524, 0.62);
  group.add(caveAmbient);
  const riverUnderGlow = new THREE.PointLight(0x0ea5e9, 2.2, 20, 1.5);
  riverUnderGlow.position.set(0.3, 1.1, -1.6);
  group.add(riverUnderGlow);

  // =========================================================================
  // PASS 1 · 精制：三层景深哥特拱肋岩洞、地下暗河、石拱小桥与双出口实体
  // =========================================================================

  // 1.1 左右潮湿反光石板步道（在暗河区间 x: -4.4..+5.0 断开）
  const leftWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 1.4, 6.2)), floorMat);
  leftWalk.position.set(-13.1, -0.7, 0.25);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.8, 1.4, 6.2)), floorMat);
  rightWalk.position.set(13.4, -0.7, 0.25);
  rightWalk.receiveShadow = true;
  group.add(leftWalk, rightWalk);

  // 步道前后石砌路缘石与排水暗槽
  const curbGeoL = tracker.geo(new THREE.BoxGeometry(17.2, 0.14, 0.26));
  const curbGeoR = tracker.geo(new THREE.BoxGeometry(16.6, 0.14, 0.26));
  [-2.55, 2.95].forEach((cz) => {
    const cL = new THREE.Mesh(curbGeoL, trimStoneMat);
    cL.position.set(-13.1, 0.05, cz);
    const cR = new THREE.Mesh(curbGeoR, trimStoneMat);
    cR.position.set(13.4, 0.05, cz);
    group.add(cL, cR);
  });

  // 1.2 地下暗河河槽、驳岸护壁、沉没古家族青铜徽章与水体
  const riverBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(12.2, 22.0)), darkRockMat);
  riverBed.rotation.x = -Math.PI * 0.5;
  riverBed.position.set(0.3, -2.26, -1.8);
  group.add(riverBed);

  // 暗河东西两侧石砌垂直驳岸墙（延伸进前后岩洞深处 + 湿润压顶石沿 + 水线潮湿石裙）
  const bankGeo = tracker.geo(new THREE.BoxGeometry(1.1, 2.5, 22.0));
  const bankL = new THREE.Mesh(bankGeo, wetQuayStoneMat);
  bankL.position.set(-4.85, -1.05, -1.8);
  const bankR = new THREE.Mesh(bankGeo, wetQuayStoneMat);
  bankR.position.set(5.45, -1.05, -1.8);
  // 驳岸顶部厚重倒角石砌压顶帽石
  const bankCapGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 22.2));
  const bankCapL = new THREE.Mesh(bankCapGeo, trimStoneMat);
  bankCapL.position.set(-4.82, 0.1, -1.8);
  const bankCapR = new THREE.Mesh(bankCapGeo, trimStoneMat);
  bankCapR.position.set(5.42, 0.1, -1.8);
  // 近水线高光湿石砌块带
  const waterlineSkirtGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.52, 21.8));
  const skirtL = new THREE.Mesh(waterlineSkirtGeo, wetQuayStoneMat);
  skirtL.position.set(-4.78, -1.02, -1.8);
  const skirtR = new THREE.Mesh(waterlineSkirtGeo, wetQuayStoneMat);
  skirtR.position.set(5.38, -1.02, -1.8);
  group.add(bankL, bankR, bankCapL, bankCapR, skirtL, skirtR);

  // 精雕石砌岸阶（探入暗河水面的古老船坞下水台阶 + 护阶矮壁）
  const buildQuayStairs = (baseX, baseZ, dirX, width = 2.65) => {
    const qg = new THREE.Group();
    qg.position.set(baseX, 0, baseZ);
    const stepCount = 6;
    for (let s = 0; s < stepCount; s++) {
      const sy = -0.08 - s * 0.21;
      const sx = dirX * (0.28 + s * 0.34);
      const tread = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.42, 0.22, width)),
        s >= 3 ? wetQuayStoneMat : trimStoneMat
      );
      tread.position.set(sx, sy, 0);
      tread.receiveShadow = true;
      // 阶沿防滑石唇
      const nosing = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.08, 0.06, width + 0.04)),
        wetQuayStoneMat
      );
      nosing.position.set(sx + dirX * 0.2, sy + 0.09, 0);
      qg.add(tread, nosing);
    }
    // 岸阶南北两侧斜切石护壁
    [-width * 0.5 - 0.16, width * 0.5 + 0.16].forEach((cz) => {
      const cheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 1.38, 0.3)), wetQuayStoneMat);
      cheek.position.set(dirX * 1.12, -0.58, cz);
      const cheekCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.12, 0.36)), trimStoneMat);
      cheekCap.position.set(dirX * 1.12, 0.12, cz);
      cheekCap.rotation.z = -dirX * 0.44;
      qg.add(cheek, cheekCap);
    });
    group.add(qg);
  };
  // 西岸桥北地下船坞石砌岸阶 + 东岸桥南辅助靠泊石阶
  buildQuayStairs(-4.35, -3.55, 1, 2.75);
  buildQuayStairs(4.92, 3.1, -1, 2.25);

  // 船坞锻铁系缆铁环（厚铁盾座 + 铜铆钉 + 垂挂大铁环）与蘑菇头石砌系缆桩
  const ringPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.08, 8));
  const ringBoltGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 5));
  const ringLoopGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.036, 8, 18));
  const ringEyeGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 8));

  const addMooringRing = (x, y, z, facingDirX) => {
    const mg = new THREE.Group();
    mg.position.set(x, y, z);
    mg.rotation.y = facingDirX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const plate = new THREE.Mesh(ringPlateGeo, wroughtIronMat);
    plate.rotation.x = Math.PI * 0.5;
    const eye = new THREE.Mesh(ringEyeGeo, rustedIronMat);
    eye.rotation.x = Math.PI * 0.5;
    eye.position.z = 0.08;
    const loop = new THREE.Mesh(ringLoopGeo, wroughtIronMat);
    loop.position.set(0, -0.17, 0.14);
    loop.rotation.x = 0.18;
    mg.add(plate, eye, loop);
    for (let rv = 0; rv < 4; rv++) {
      const ra = (rv / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
      bolt.position.set(Math.cos(ra) * 0.16, Math.sin(ra) * 0.16, 0.045);
      mg.add(bolt);
    }
    group.add(mg);
    return new THREE.Vector3(x + facingDirX * 0.16, y - 0.22, z);
  };

  const mooringAnchorW1 = addMooringRing(-4.26, -0.32, -2.05, 1);
  const mooringAnchorW2 = addMooringRing(-4.26, -0.36, -5.25, 1);
  addMooringRing(-4.26, -0.34, 2.65, 1);
  addMooringRing(4.86, -0.32, -2.25, -1);
  addMooringRing(4.86, -0.36, -5.45, -1);
  addMooringRing(4.86, -0.34, 1.95, -1);

  // 岸畔石砌系缆桩（3 座蘑菇头凿石墩 + 缠绕粗缆）
  [[-4.62, -2.02], [-4.62, -5.05], [5.18, 2.02]].forEach(([bx, bz]) => {
    const bollard = new THREE.Group();
    bollard.position.set(bx, 0.2, bz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.62, 10)), wetQuayStoneMat);
    shaft.position.y = 0.31;
    const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 10, 8)), trimStoneMat);
    head.scale.set(1, 0.62, 1);
    head.position.y = 0.64;
    const wrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.036, 6, 16)), wetRopeMat);
    wrap.rotation.x = Math.PI * 0.5;
    wrap.position.y = 0.42;
    const wrap2 = wrap.clone();
    wrap2.position.y = 0.35;
    bollard.add(shaft, head, wrap, wrap2);
    group.add(bollard);
  });

  // 地下暗河逃生木舟（停泊于西岸石阶北侧河湾 z = -5.4，随水轻轻摇曳，绝不遮挡河底徽章与声呐雷达）
  const dockSkiff = new THREE.Group();
  dockSkiff.position.set(-2.35, -1.13, -5.45);
  dockSkiff.rotation.y = 0.24;
  const hullProfile = new THREE.Shape();
  hullProfile.moveTo(0, 1.55);
  hullProfile.quadraticCurveTo(0.68, 0.72, 0.58, -1.35);
  hullProfile.lineTo(-0.58, -1.35);
  hullProfile.quadraticCurveTo(-0.68, 0.72, 0, 1.55);
  const hullGeo = tracker.geo(new THREE.ExtrudeGeometry(hullProfile, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  }));
  hullGeo.rotateX(Math.PI * 0.5);
  const hullMesh = new THREE.Mesh(hullGeo, darkOakMat);
  hullMesh.position.y = 0.36;
  const innerDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.08, 2.25)), darkRockMat);
  innerDeck.position.set(0, 0.12, -0.08);
  // 船内两道木坐板 + 船首铁系缆环 + 斜靠长木桨
  [-0.55, 0.32].forEach((tz) => {
    const benchPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.07, 0.28)), darkOakMat);
    benchPlank.position.set(0, 0.32, tz);
    dockSkiff.add(benchPlank);
  });
  const bowIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.02, 6, 12)), wroughtIronMat);
  bowIron.position.set(0, 0.38, 1.52);
  const oarShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 2.3, 6)), darkOakMat);
  oarShaft.rotation.set(Math.PI * 0.48, 0.14, 0.06);
  oarShaft.position.set(0.24, 0.4, -0.1);
  const oarBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.025, 0.58)), darkOakMat);
  oarBlade.position.set(0.38, 0.46, -1.18);
  oarBlade.rotation.y = 0.14;
  dockSkiff.add(hullMesh, innerDeck, bowIron, oarShaft, oarBlade);
  group.add(dockSkiff);

  // 连接西岸系缆铁环与逃生木舟船首的自然垂坠粗麻系缆绳
  const skiffBowWorld = new THREE.Vector3(-2.0, -0.75, -3.95);
  const tetherMid = mooringAnchorW2.clone().lerp(skiffBowWorld, 0.5);
  tetherMid.y -= 0.38;
  const tetherCurve = new THREE.QuadraticBezierCurve3(mooringAnchorW2, tetherMid, skiffBowWorld);
  const tetherRope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tetherCurve, 18, 0.032, 6, false)), wetRopeMat);
  // 另有一段系在桥北铁环上的闲置垂水铁链
  const looseEnd = new THREE.Vector3(-4.1, -1.18, -2.35);
  const looseMid = mooringAnchorW1.clone().lerp(looseEnd, 0.5);
  looseMid.x += 0.25;
  looseMid.y -= 0.22;
  const looseChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(mooringAnchorW1, looseMid, looseEnd), 12, 0.025, 6, false)),
    rustedIronMat
  );
  group.add(tetherRope, looseChain);

  // 暗河水体（H.createWaterPlane · 幽蓝极光水面着色）
  const water = H.createWaterPlane(tracker, {
    width: 10.6,
    depth: 19.6,
    deepColor: 0x071b36,
    shallowColor: 0x0e4f88,
    moonPath: true,
  });
  water.mesh.position.set(0.3, -1.16, -1.8);
  group.add(water.mesh);

  // 沉没于河底的巨大维斯特利亚古家族青铜浮雕徽章（精准对齐投石落点）
  const crestTex = createCrestTextures(THREE, tracker);
  const sunkenCrestGroup = new THREE.Group();
  sunkenCrestGroup.position.set(0.3, -2.14, -2.2);
  const crestBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.55, 2.72, 0.18, 36)),
    darkRockMat
  );
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex.map,
    emissiveMap: crestTex.emissiveMap,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.72,
  }));
  const crestDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.38, 2.38, 0.14, 36)), crestMat);
  crestDisc.position.y = 0.08;
  const crestOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.42, 0.11, 10, 36)), bronzeGoldMat);
  crestOuterRim.rotation.x = Math.PI * 0.5;
  crestOuterRim.position.y = 0.14;
  sunkenCrestGroup.add(crestBaseRing, crestDisc, crestOuterRim);
  group.add(sunkenCrestGroup);

  // 通用高精立体楔形石拱券构建器（Voussoirs + 凸出锁心石 Keystone + 起拱石托）
  const unitStoneGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const buildVoussoirArch = ({
    parent = group,
    x = 0,
    y = 0,
    z = 0,
    radius = 4.45,
    scaleY = 0.92,
    rotY = 0,
    count = 19,
    blockRadial = 0.56,
    blockDepth = 0.74,
    matA = archStoneMat,
    matB = voussoirAltMat,
    keystoneMat = trimStoneMat,
  }) => {
    const ag = new THREE.Group();
    ag.position.set(x, y, z);
    ag.rotation.y = rotY;
    const arcLen = Math.PI * radius;
    const stepTang = (arcLen / count) * 0.92;
    const midIdx = Math.floor(count * 0.5);

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const a = t * Math.PI;
      const isKey = i === midIdx;
      const alt = i % 2 === 0;
      const vx = Math.cos(a) * radius;
      const vy = Math.sin(a) * radius * scaleY;
      // 沿椭圆弧切线精确计算径向倾角
      const tx = -Math.sin(a) * radius;
      const ty = Math.cos(a) * radius * scaleY;
      const rotZ = Math.atan2(ty, tx);

      const radial = isKey ? blockRadial * 1.38 : blockRadial * (alt ? 1.08 : 0.94);
      const tang = isKey ? stepTang * 1.18 : stepTang;
      const dep = isKey ? blockDepth * 1.18 : blockDepth * (alt ? 1.05 : 0.96);

      const block = new THREE.Mesh(unitStoneGeo, isKey ? keystoneMat : (alt ? matA : matB));
      block.position.set(vx, vy, 0);
      block.rotation.z = rotZ;
      block.scale.set(tang, radial, dep);
      ag.add(block);
    }
    // 两侧起拱挑石托（Impost blocks）
    [-radius, radius].forEach((ix) => {
      const imp = new THREE.Mesh(unitStoneGeo, keystoneMat);
      imp.position.set(ix, -0.1, 0);
      imp.scale.set(blockRadial * 1.35, 0.28, blockDepth * 1.2);
      ag.add(imp);
    });
    parent.add(ag);
    return ag;
  };

  // 1.3 古老湿滑石拱小桥（H.createArchedBridge + 桥洞楔形石拱券 + 引桥石阶与铁链护栏）
  const bridge = H.createArchedBridge(tracker, {
    length: 8.6,
    width: 3.4,
    archHeight: 0.85,
    style: 'stone',
  });
  // 精准微沉使拱顶齐平人物靴底、引桥三级石阶自然对接两侧地面
  bridge.position.set(0.3, -0.74, 0.2);
  group.add(bridge);

  // 桥下双道加固石拱肋券 + 密集楔形石拱券（Voussoirs）
  for (const bz of [-1.2, 1.6]) {
    const underArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(4.4, 0.22, 10, 24, Math.PI)),
      wetQuayStoneMat
    );
    underArch.position.set(0.3, -1.52, bz);
    underArch.scale.set(1.0, 0.44, 1.0);
    group.add(underArch);

    buildVoussoirArch({
      x: 0.3,
      y: -1.48,
      z: bz + (bz > 0 ? 0.08 : -0.08),
      radius: 4.32,
      scaleY: 0.44,
      rotY: 0,
      count: 15,
      blockRadial: 0.34,
      blockDepth: 0.38,
      matA: wetQuayStoneMat,
      matB: archStoneMat,
    });
  }
  [-4.25, 4.85].forEach((ax) => {
    const dir = ax < 0 ? 1 : -1;
    const abutment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 1.25, 3.85)), wetQuayStoneMat);
    abutment.position.set(ax, -0.58, 0.2);
    group.add(abutment);
    // 三级引桥衔接石阶，平顺过渡步道与桥端
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.2, 3.32)), trimStoneMat);
      step.position.set(ax + dir * (0.28 + s * 0.26), -0.06 - s * 0.16, 0.2);
      group.add(step);
    }
    // 桥头矮石狮墩与鎏金八面体顶饰
    for (const pz of [-1.52, 1.92]) {
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.88, 0.46)), archStoneMat);
      cap.position.set(ax, 0.42, pz);
      const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), bronzeGoldMat);
      orb.position.set(ax, 0.96, pz);
      group.add(cap, orb);
    }
  });
  // 沿桥栏南北两侧垂挂的锻铁护栏链条（增强哥特古桥质感）
  for (const bz of [-1.36, 1.76]) {
    for (let seg = 0; seg < 6; seg++) {
      const t0 = (seg + 0.5) / 6;
      const cx = -3.85 + t0 * 8.3;
      const cy = Math.sin(t0 * Math.PI) * 0.85 - 0.16;
      const chainBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.42, 6)), wroughtIronMat);
      chainBar.rotation.z = Math.PI * 0.5 + Math.cos(t0 * Math.PI) * 0.26;
      chainBar.position.set(cx, cy, bz);
      group.add(chainBar);
    }
  }

  // 1.4 绵延 42 米的哥特拱肋岩洞后壁、穹顶与远景暗河水洞
  const backWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(18.0, 8.8, 1.2)), rockWallMat);
  backWallL.position.set(-13.6, 3.8, -3.7);
  const backWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.6, 8.8, 1.2)), rockWallMat);
  backWallR.position.set(13.9, 3.8, -3.7);
  // 后壁近地湿润渗水石勒脚
  const wallPlinthL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.8, 0.72, 1.48)), wetQuayStoneMat);
  wallPlinthL.position.set(-13.6, 0.36, -3.6);
  const wallPlinthR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 0.72, 1.48)), wetQuayStoneMat);
  wallPlinthR.position.set(13.9, 0.36, -3.6);
  group.add(backWallL, backWallR, wallPlinthL, wallPlinthR);

  // 暗河后景深邃水洞侧壁与远景端岩壁（构成宏大纵深第三层）
  const cavernWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallL.position.set(-5.05, 3.6, -7.8);
  const cavernWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallR.position.set(5.65, 3.6, -7.8);
  const cavernBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(12.2, 9.2, 1.2)), darkRockMat);
  cavernBack.position.set(0.3, 3.6, -12.1);
  group.add(cavernWallL, cavernWallR, cavernBack);

  // 暗河水洞远景三道深邃立体楔形石拱券门（拉出宏伟百年哥特水道纵深）
  [-4.2, -7.4, -10.4].forEach((cz, idx) => {
    const rad = 5.1 - idx * 0.28;
    const caveArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rad, 0.42, 10, 26, Math.PI)),
      idx === 0 ? archStoneMat : darkRockMat
    );
    caveArch.position.set(0.3, 1.1 - idx * 0.15, cz);
    caveArch.scale.set(1.04, 1.08, 1.15);
    group.add(caveArch);

    buildVoussoirArch({
      x: 0.3,
      y: 1.1 - idx * 0.15,
      z: cz + 0.14,
      radius: rad * 1.02,
      scaleY: 1.08,
      rotY: 0,
      count: 19,
      blockRadial: 0.68 - idx * 0.06,
      blockDepth: 0.86,
      matA: idx === 0 ? wetQuayStoneMat : archStoneMat,
      matB: idx === 0 ? voussoirAltMat : darkRockMat,
      keystoneMat: idx === 0 ? trimStoneMat : archStoneMat,
    });
  });

  // 地下弧形穹顶天花（绵延 44 米，使用独立 BackSide 材质避免污染 darkRockMat）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(7.2, 7.2, 44.5, 22, 1, true, 0, Math.PI));
  vaultGeo.rotateZ(Math.PI * 0.5);
  vaultGeo.rotateX(-Math.PI * 0.5);
  const vaultRoof = new THREE.Mesh(vaultGeo, vaultRockMat);
  vaultRoof.position.set(0, 2.35, 0.3);
  vaultRoof.scale.set(1, 0.82, 0.78);
  group.add(vaultRoof);

  // 穹顶纵向脊梁石肋（沿 X 轴串联 9 道哥特主拱券）
  const crownRidgeRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.0, 0.42, 0.52)), archStoneMat);
  crownRidgeRib.position.set(0, 7.12, 0.2);
  group.add(crownRidgeRib);

  // 每 4.5 米立一道厚重凿石哥特立体楔形石拱券（Voussoirs）与束柱扶壁墩（共 9 道）
  const archXPositions = [-18.0, -13.5, -9.0, -4.5, 0.0, 4.5, 9.0, 13.5, 18.0];
  const pilasterGeo = tracker.geo(new THREE.BoxGeometry(0.84, 5.55, 0.92));
  const pilShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 5.4, 8));
  const plinthGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.48, 1.22));
  const ribGeo = tracker.geo(new THREE.TorusGeometry(4.45, 0.24, 10, 24, Math.PI));

  archXPositions.forEach((ax, idx) => {
    const isRiverSpan = ax > -4.2 && ax < 4.4;
    // 内衬圆弧石肋 + 密集 19 块立体楔形拱券石（Voussoirs）
    const rib = new THREE.Mesh(ribGeo, archStoneMat);
    rib.rotation.y = Math.PI * 0.5;
    rib.position.set(ax, 3.1, 0.2);
    rib.scale.set(1.0, 0.92, 1.0);
    group.add(rib);

    buildVoussoirArch({
      x: ax,
      y: 3.1,
      z: 0.2,
      radius: 4.46,
      scaleY: 0.92,
      rotY: Math.PI * 0.5,
      count: 19,
      blockRadial: 0.58,
      blockDepth: 0.78,
      matA: archStoneMat,
      matB: voussoirAltMat,
      keystoneMat: trimStoneMat,
    });

    // 相邻两拱间的哥特拱腹对角斜撑石肋（形成肋拱穹顶节奏）
    if (idx < archXPositions.length - 1) {
      const midX = (ax + archXPositions[idx + 1]) * 0.5;
      [-0.58, 0.58].forEach((rz) => {
        const diagRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.2, 0.22)), voussoirAltMat);
        diagRib.position.set(midX, 6.28, -1.65);
        diagRib.rotation.set(0.32, rz, 0);
        group.add(diagRib);
      });
    }

    if (!isRiverSpan) {
      // 后壁哥特束柱扶壁墩（阶梯湿石柱础 + 主墩身 + 双侧半圆附柱 + 多层柱头托座）
      const pil = new THREE.Mesh(pilasterGeo, archStoneMat);
      pil.position.set(ax, 2.78, -3.1);
      const pl = new THREE.Mesh(plinthGeo, wetQuayStoneMat);
      pl.position.set(ax, 0.24, -3.02);
      const plMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.0, 0.22, 1.06)), trimStoneMat);
      plMid.position.set(ax, 0.58, -3.04);
      const shaftL = new THREE.Mesh(pilShaftGeo, trimStoneMat);
      shaftL.position.set(ax - 0.44, 2.86, -2.74);
      const shaftR = new THREE.Mesh(pilShaftGeo, trimStoneMat);
      shaftR.position.set(ax + 0.44, 2.86, -2.74);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.36, 1.18)), trimStoneMat);
      cap.position.set(ax, 5.45, -3.02);
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.32, 0.96)), wetQuayStoneMat);
      corbel.position.set(ax, 5.14, -2.96);
      group.add(pil, pl, plMid, shaftL, shaftR, cap, corbel);
    }
  });

  // 1.5 左侧出口实体（cellar · x = -16.8）：旋转移开的暗砖石阶入口、齿轮链条暗扣与立体石拱券
  const cellarExitGroup = new THREE.Group();
  cellarExitGroup.position.set(-18.6, 0, 0.2);
  // 门洞石拱框 + 密集楔形拱石
  const leftFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.7, 4.6, 0.75)), archStoneMat);
  leftFrameL.position.set(0.2, 2.3, -1.65);
  const leftFrameR = leftFrameL.clone();
  leftFrameR.position.z = 1.65;
  buildVoussoirArch({
    parent: cellarExitGroup,
    x: 0.24,
    y: 4.35,
    z: 0,
    radius: 1.72,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 13,
    blockRadial: 0.44,
    blockDepth: 0.78,
  });
  const leftArchTop = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.72, 0.36, 10, 20, Math.PI)),
    archStoneMat
  );
  leftArchTop.rotation.y = Math.PI * 0.5;
  leftArchTop.position.set(0.2, 4.35, 0);
  const leftBackHollow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.5, 5.8, 4.6)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b0f19 }))
  );
  leftBackHollow.position.set(-2.35, 2.7, 0);
  cellarExitGroup.add(leftFrameL, leftFrameR, leftArchTop, leftBackHollow);

  // 向酒窖延伸的 8 级凿石阶梯 + 顶部暖黄透光微晕
  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.26, 2.65)), trimStoneMat);
    step.position.set(-0.2 - i * 0.26, 0.14 + i * 0.24, 0);
    cellarExitGroup.add(step);
  }
  const cellarGlow = new THREE.PointLight(0xf6c478, 1.35, 9, 1.7);
  cellarGlow.position.set(-1.3, 3.2, 0);
  cellarExitGroup.add(cellarGlow);

  // 旋转半移开的厚重暗砖石门扉（斜开 34°）
  const pivotStoneDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 4.1, 2.2)), rockWallMat);
  pivotStoneDoor.position.set(0.55, 2.05, -1.35);
  pivotStoneDoor.rotation.y = 0.58;
  // 门扉背面锻铁箍带
  for (const hy of [0.9, 2.05, 3.2]) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.12, 2.24)), wroughtIronMat);
    band.position.set(0.55, hy, -1.35);
    band.rotation.y = 0.58;
    cellarExitGroup.add(band);
  }
  cellarExitGroup.add(pivotStoneDoor);

  // 齿轮链条暗扣机关（大小咬合齿轮 + 垂挂铁链环）
  const gearMain = new THREE.Group();
  gearMain.position.set(0.58, 3.55, 1.48);
  const gearWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 16)), wroughtIronMat);
  gearWheel.rotation.z = Math.PI * 0.5;
  gearMain.add(gearWheel);
  for (let t = 0; t < 10; t++) {
    const a = (t / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.14, 0.16)), wroughtIronMat);
    tooth.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
    tooth.rotation.x = a;
    gearMain.add(tooth);
  }
  const gearSub = new THREE.Group();
  gearSub.position.set(0.58, 2.75, 1.52);
  const gearSubWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12)), bronzeGoldMat);
  gearSubWheel.rotation.z = Math.PI * 0.5;
  gearSub.add(gearSubWheel);
  cellarExitGroup.add(gearMain, gearSub);

  // 垂落粗铁链（9 环）
  for (let c = 0; c < 9; c++) {
    const link = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.028, 6, 12)), wroughtIronMat);
    link.position.set(0.58, 2.4 - c * 0.19, 1.74);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    cellarExitGroup.add(link);
  }
  group.add(cellarExitGroup);

  // 1.6 右侧出口实体（manor_escape_night · x = 16.8）：锈蚀哥特铁栅逃生门 + 蓝白风雪丁达尔体积光柱
  const escapeGateGroup = new THREE.Group();
  escapeGateGroup.position.set(18.6, 0, 0.2);

  // 哥特厚重石门框 + 立体楔形石拱券（Voussoirs）
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 4.9, 0.76)), archStoneMat);
  rFrameL.position.set(-0.2, 2.45, -1.85);
  const rFrameR = rFrameL.clone();
  rFrameR.position.z = 1.85;
  const rArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.9, 0.32, 10, 22, Math.PI)),
    archStoneMat
  );
  rArch.rotation.y = Math.PI * 0.5;
  rArch.position.set(-0.2, 4.65, 0);
  escapeGateGroup.add(rFrameL, rFrameR, rArch);
  buildVoussoirArch({
    parent: escapeGateGroup,
    x: -0.26,
    y: 4.65,
    z: 0,
    radius: 1.92,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 15,
    blockRadial: 0.46,
    blockDepth: 0.82,
  });

  // 门外冷冽雪夜背景透光面
  const snowNightBackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbce6ff,
    transparent: true,
    opacity: 0.72,
  }));
  const snowBackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.7, 5.8)), snowNightBackMat);
  snowBackPlane.rotation.y = -Math.PI * 0.5;
  snowBackPlane.position.set(0.65, 2.85, 0);
  escapeGateGroup.add(snowBackPlane);

  // 门外透过铁栅隐约可见的夜雪松林剪影（使用羽状叶卡告别低模圆锥）
  const pineCardTex = typeof worldTex?.foliageCluster === 'function' ? worldTex.foliageCluster('snowPine') : null;
  const outerPineMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: pineCardTex || null,
    color: 0x26446b,
    transparent: true,
    alphaTest: pineCardTex ? 0.28 : 0.0,
    opacity: 0.82,
    side: THREE.DoubleSide,
  }));
  [[-0.85, 1.0], [0.78, 0.88]].forEach(([pz, sc]) => {
    const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06 * sc, 0.11 * sc, 3.6 * sc, 6)), darkRockMat);
    trunk.position.set(0.48, 1.8 * sc, pz);
    escapeGateGroup.add(trunk);
    for (let t = 0; t < 4; t++) {
      const bough = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry((1.9 - t * 0.28) * sc, (1.15 - t * 0.08) * sc)), outerPineMat);
      bough.rotation.y = -Math.PI * 0.5 + (t % 2 === 0 ? 0.18 : -0.18);
      bough.position.set(0.45, (1.35 + t * 0.72) * sc, pz);
      escapeGateGroup.add(bough);
    }
  });

  // 锈蚀哥特铁栅双扇逃生门（右扇微启透出逃生缝隙）
  const buildIronGateLeaf = (isOpen) => {
    const leaf = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const bz = -0.76 + i * 0.38;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 4.5, 8)), rustedIronMat);
      bar.position.set(0, 2.25, bz);
      const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.28, 6)), rustedIronMat);
      spear.position.set(0, 4.62, bz);
      leaf.add(bar, spear);
    }
    [0.55, 2.15, 3.85].forEach((hy) => {
      const cross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 1.66)), rustedIronMat);
      cross.position.set(0, hy, 0);
      leaf.add(cross);
    });
    // 哥特铁艺圆饰
    const ringOrn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.035, 6, 16)), rustedIronMat);
    ringOrn.rotation.y = Math.PI * 0.5;
    ringOrn.position.set(0, 3.0, 0);
    leaf.add(ringOrn);
    if (isOpen) leaf.rotation.y = -0.44;
    return leaf;
  };
  const gateLeafA = buildIronGateLeaf(false);
  gateLeafA.position.set(-0.15, 0, -0.88);
  const gateLeafB = buildIronGateLeaf(true);
  gateLeafB.position.set(-0.35, 0, 0.92);
  escapeGateGroup.add(gateLeafA, gateLeafB);

  // 栅缝外斜射进暗道的凛冽蓝白风雪丁达尔体积光柱（双束叠加更有层次）
  const snowShaftMain = H.createVolumetricShaft(tracker, {
    topR: 0.72,
    botR: 2.85,
    height: 11.5,
    color: 0xcbeeff,
    opacity: 0.29,
  });
  snowShaftMain.mesh.position.set(-3.1, 2.5, 0.05);
  snowShaftMain.mesh.rotation.set(0.06, 0, -0.88);
  escapeGateGroup.add(snowShaftMain.mesh);

  const snowShaftSub = H.createVolumetricShaft(tracker, {
    topR: 0.45,
    botR: 1.9,
    height: 9.2,
    color: 0x93c5fd,
    opacity: 0.21,
  });
  snowShaftSub.mesh.position.set(-2.3, 1.85, 0.58);
  snowShaftSub.mesh.rotation.set(-0.12, 0, -0.78);
  escapeGateGroup.add(snowShaftSub.mesh);

  const gateSnowLight = new THREE.PointLight(0xbae6fd, 3.8, 16, 1.45);
  gateSnowLight.position.set(-0.6, 3.1, 0.15);
  escapeGateGroup.add(gateSnowLight);
  group.add(escapeGateGroup);

  // 1.7 通过 H.buildPortalsFromMeta 构建权威双出口与精准返回出生点
  const portalOverrides = {
    cellar: { x: -16.8, z: 0.2, spawnX: -14.6, spawnZ: 0.5, color: 0x93c5fd, radius: 2.2 },
    manor_escape_night: { x: 16.8, z: 0.2, spawnX: 14.6, spawnZ: 0.5, color: 0xbae6fd, radius: 2.2 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );

  // =========================================================================
  // PASS 2 · 再精细化：钟乳石群、荧光苔藓、幽蓝魔晶簇、6座魔导壁炬、石碑与补给箱
  // =========================================================================

  // 2.1 InstancedMesh：64 根顶部垂挂滴水钟乳石与石笋（挂湿石 PBR + 低粗糙度反光）
  const stalGeo = tracker.geo(new THREE.ConeGeometry(0.24, 1.45, 8));
  const stalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2c3b54,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
  }));
  const wetTipMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const stalCount = 64;
  const stalInst = new THREE.InstancedMesh(stalGeo, stalMat, stalCount);
  const dummy = new THREE.Object3D();
  const dripTips = [];
  for (let i = 0; i < stalCount; i++) {
    const isStalagmite = i >= 50;
    const sx = -19.0 + rng() * 38.0;
    const sz = isStalagmite
      ? (rng() > 0.5 ? -3.05 + rng() * 0.45 : 3.25 + rng() * 0.8)
      : (-3.2 + rng() * 5.8);
    const scR = 0.55 + rng() * 1.15;
    const scH = 0.65 + rng() * 1.45;
    if (isStalagmite) {
      dummy.position.set(sx, scH * 0.48 - 0.15, sz);
      dummy.rotation.set((rng() - 0.5) * 0.12, rng() * Math.PI * 2, (rng() - 0.5) * 0.12);
    } else {
      const roofY = 7.45 - Math.abs(sz - 0.2) * 0.22;
      dummy.position.set(sx, roofY - scH * 0.48, sz);
      dummy.rotation.set(Math.PI + (rng() - 0.5) * 0.1, rng() * Math.PI * 2, (rng() - 0.5) * 0.1);
      if (dripTips.length < 34 && sx > -16.5 && sx < 16.5) {
        dripTips.push({ x: sx, y: roofY - scH * 1.18, z: sz, isOverRiver: sx > -4.5 && sx < 5.0 });
      }
    }
    dummy.scale.set(scR, scH, scR);
    dummy.updateMatrix();
    stalInst.setMatrixAt(i, dummy.matrix);
  }
  stalInst.instanceMatrix.needsUpdate = true;
  group.add(stalInst);

  // 多节段高精滴水钟乳群与钙华流石柱（附顶钙结盘 + 垂坠瘤结 + 晶莹高亮水滴尖端）
  const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.18, 0.36, 8));
  const midDropGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.08, 0.72, 7));
  const tipBeadGeo = tracker.geo(new THREE.SphereGeometry(0.055, 7, 6));
  const featuredDripCoords = [
    [-15.8, -2.55, 1.05], [-11.2, -2.2, 1.18], [-6.8, -1.9, 1.25],
    [-3.1, -2.8, 1.42], [-1.2, -4.6, 1.5], [1.6, -3.5, 1.38],
    [3.4, -2.4, 1.28], [6.8, -2.1, 1.15], [11.4, -2.5, 1.12],
    [15.6, -2.1, 1.0], [-2.0, -7.2, 1.65], [2.4, -7.0, 1.55],
  ];
  featuredDripCoords.forEach(([dx, dz, sc]) => {
    const roofY = 7.32 - Math.abs(dz - 0.2) * 0.18;
    const fg = new THREE.Group();
    fg.position.set(dx, roofY, dz);
    const collar = new THREE.Mesh(collarGeo, stalMat);
    collar.position.y = -0.18 * sc;
    collar.scale.setScalar(sc);
    const mid = new THREE.Mesh(midDropGeo, stalMat);
    mid.position.y = -0.68 * sc;
    mid.scale.setScalar(sc);
    const tip = new THREE.Mesh(stalGeo, stalMat);
    tip.rotation.x = Math.PI;
    tip.position.y = -1.42 * sc;
    tip.scale.set(0.42 * sc, 0.78 * sc, 0.42 * sc);
    const bead = new THREE.Mesh(tipBeadGeo, wetTipMat);
    bead.position.y = -1.98 * sc;
    bead.scale.set(0.85, 1.45, 0.85);
    fg.add(collar, mid, tip, bead);
    group.add(fg);
    dripTips.push({ x: dx, y: roofY - 1.98 * sc, z: dz, isOverRiver: dx > -4.5 && dx < 5.0 });
  });

  // 暗河滴水落点微小循环涟漪环（在 update() 中轻柔呼吸扩散）
  const dripRipples = [];
  const dripRippleGeo = tracker.geo(new THREE.RingGeometry(0.08, 0.16, 18));
  [[-3.1, -2.8], [-1.2, -4.6], [1.6, -3.5], [3.4, -2.4], [-2.0, -7.2], [2.4, -7.0]].forEach(([rx, rz], ri) => {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const rMesh = new THREE.Mesh(dripRippleGeo, rMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(rx, -1.12, rz);
    group.add(rMesh);
    dripRipples.push({ mesh: rMesh, mat: rMat, phase: ri * 0.37 });
  });

  // 2.2 InstancedMesh：210 簇桥栏、驳岸水线、石阶边角与后壁砖缝湿润青苔/荧光苔
  const mossGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22996e,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.52,
    roughness: 0.36,
    metalness: 0.12,
  }));
  const mossCount = 210;
  const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, mossCount);
  const mCol = new THREE.Color();
  for (let i = 0; i < mossCount; i++) {
    let mx, my, mz;
    let isSeamMoss = false;
    if (i < 42) {
      // 攀附在石拱小桥南北两侧桥栏与桥墩上
      const t = (i % 21) / 20;
      mx = -3.8 + t * 8.2 + (rng() - 0.5) * 0.22;
      const archY = Math.sin(t * Math.PI) * 0.85 - 0.74;
      my = archY + 0.18 + rng() * 0.65;
      mz = (i < 21 ? -1.42 : 1.82) + (rng() - 0.5) * 0.18;
    } else if (i < 102) {
      // 沿暗河驳岸水线与石砌岸阶侧面潮湿缝隙蔓延
      const west = i < 72;
      mx = west ? (-4.32 + (rng() - 0.5) * 0.26) : (4.92 + (rng() - 0.5) * 0.26);
      my = -1.08 + rng() * 1.15;
      mz = -7.2 + rng() * 11.8;
    } else {
      // 沿后壁砖缝水平缝隙、扶壁柱脚与步道石缝滋生的湿润深翠青苔
      isSeamMoss = true;
      const onLeft = i % 2 === 0;
      mx = onLeft ? (-17.8 + rng() * 12.6) : (5.8 + rng() * 12.2);
      const seamRow = Math.floor(rng() * 5);
      my = seamRow === 0 ? (0.04 + rng() * 0.14) : (0.55 + seamRow * 0.92 + (rng() - 0.5) * 0.18);
      mz = seamRow === 0 ? (-2.55 + (rng() - 0.5) * 0.3) : (-3.04 + (rng() - 0.5) * 0.12);
    }
    dummy.position.set(mx, my, mz);
    dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    const ms = isSeamMoss ? (0.48 + rng() * 0.95) : (0.62 + rng() * 1.18);
    dummy.scale.set(ms * (isSeamMoss ? 1.85 : 1.3), ms * 0.56, ms * 0.85);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
    if (isSeamMoss) {
      mCol.setHex(rng() > 0.35 ? 0x1e6f4c : 0x2dd4bf);
    } else {
      mCol.setHex(rng() > 0.48 ? 0x38bdf8 : 0x16a34a);
    }
    mossInst.setColorAt(i, mCol);
  }
  mossInst.instanceMatrix.needsUpdate = true;
  if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
  group.add(mossInst);

  // 后壁竖向渗水湿亮痕（表现地下岩石长年滴水渗湿的高光水渍带）
  const seepageMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x14263d,
    roughness: 0.08,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.56,
  }));
  [-15.6, -12.4, -7.8, -6.2, 6.6, 8.2, 11.8, 15.1].forEach((sx, si) => {
    const streakH = 3.2 + (si % 3) * 1.1;
    const streak = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42 + (si % 2) * 0.24, streakH)), seepageMat);
    streak.position.set(sx, streakH * 0.5 + 0.15, -3.07);
    group.add(streak);
  });

  // 2.3 岩壁与驳岸镶嵌的 18 组自发光幽蓝魔晶簇（复用并微调 H.createCrystalCluster）
  const crystalSpecs = [
    [-16.2, 0.0, -2.95, 0.92, 0x38bdf8, 0x0284c7, 0.12, 0.15],
    [-14.8, 3.1, -3.15, 0.72, 0x67e8f9, 0x0369a1, 0.68, -0.2],
    [-12.1, 0.0, -2.92, 1.05, 0x7dd3fc, 0x0284c7, 0.08, -0.1],
    [-8.1, 0.0, -2.9, 0.88, 0x38bdf8, 0x0369a1, 0.14, 0.18],
    [-6.2, 2.75, -3.15, 0.78, 0x67e8f9, 0x0284c7, 0.72, 0.22],
    [-4.9, -0.4, -3.3, 1.18, 0x38bdf8, 0x0284c7, 0.25, -0.35],
    [-4.6, -0.8, -6.4, 1.32, 0x7dd3fc, 0x0284c7, 0.22, -0.4],
    [5.1, -0.7, -6.1, 1.25, 0x67e8f9, 0x0369a1, 0.24, 0.42],
    [5.2, -0.35, -3.2, 1.12, 0x38bdf8, 0x0284c7, 0.18, 0.35],
    [7.2, 0.0, -2.95, 0.96, 0x7dd3fc, 0x0284c7, 0.1, -0.15],
    [11.4, 2.85, -3.1, 0.8, 0x67e8f9, 0x0284c7, 0.74, -0.18],
    [12.3, 0.0, -2.92, 1.08, 0x38bdf8, 0x0369a1, 0.12, 0.14],
    [15.4, 0.0, -2.95, 0.92, 0xbae6fd, 0x0284c7, 0.08, -0.2],
    [-11.8, 0.0, 3.25, 0.86, 0x38bdf8, 0x0284c7, -0.18, 0.12],
    [-5.3, -0.4, 3.55, 1.02, 0x67e8f9, 0x0369a1, -0.22, -0.24],
    [5.8, -0.35, 3.55, 0.98, 0x38bdf8, 0x0284c7, -0.22, 0.25],
    [11.5, 0.0, 3.28, 0.85, 0x7dd3fc, 0x0284c7, -0.16, -0.15],
    [0.3, -0.9, -9.8, 1.48, 0x67e8f9, 0x0284c7, 0.12, 0.0],
  ];
  const crystals = [];
  crystalSpecs.forEach(([cx, cy, cz, sc, col, em, rx, rz], idx) => {
    const cr = H.createCrystalCluster(tracker, { scale: sc, color: col, emissive: em });
    cr.group.position.set(cx, cy, cz);
    cr.group.rotation.set(rx, idx * 0.9, rz);
    group.add(cr.group);
    crystals.push({ mat: cr.mat, phase: idx * 0.73 });
  });

  // 2.4 6 座冷蓝魔导壁炬（沿后壁等距安装：x = -13.5, -8.5, -3.5, 3.5, 8.5, 13.5）
  const torchXs = [-13.5, -8.5, -3.5, 3.5, 8.5, 13.5];
  const torches = [];
  const glowDiscShared = worldTex.glowDisc();

  torchXs.forEach((tx, idx) => {
    const tg = new THREE.Group();
    const isBridgeSide = Math.abs(tx) < 4.0;
    const tz = isBridgeSide ? -2.35 : -2.92;
    tg.position.set(tx, 0, tz);

    if (isBridgeSide) {
      // 暗河段壁炬采用精雕八角湿石柱墩 + 四向锻铁卷草托臂与护笼底座
      const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 8)), wetQuayStoneMat);
      basePlinth.position.set(0, 0.05, 0);
      const pillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 2.55, 8)), archStoneMat);
      pillar.position.set(0, 1.25, 0);
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 8, 16)), bronzeGoldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 2.42, 0);
      tg.add(basePlinth, pillar, collar);
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2;
        const cScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 12, Math.PI * 1.25)), wroughtIronMat);
        cScroll.position.set(Math.cos(ca) * 0.24, 2.38, Math.sin(ca) * 0.24);
        cScroll.rotation.y = -ca;
        tg.add(cScroll);
      }
    } else {
      // 哥特锻铁壁挂火把架：尖顶盾形铆钉背板 + S形锻铁卷草悬臂 + 斜撑 + 底部锥饰
      const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.88, 0.1)), wroughtIronMat);
      plate.position.set(0, 2.52, -0.18);
      const plateTopTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.34, 4)), wroughtIronMat);
      plateTopTip.rotation.y = Math.PI * 0.25;
      plateTopTip.position.set(0, 3.12, -0.18);
      const plateBotTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.28, 4)), wroughtIronMat);
      plateBotTip.rotation.set(Math.PI, Math.PI * 0.25, 0);
      plateBotTip.position.set(0, 1.94, -0.18);
      const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), bronzeGoldMat);
      emblem.position.set(0, 2.74, -0.11);
      // 4 颗背板锻铁铆钉
      [[-0.15, 2.86], [0.15, 2.86], [-0.15, 2.18], [0.15, 2.18]].forEach(([rx, ry]) => {
        const rv = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
        rv.position.set(rx, ry, -0.12);
        tg.add(rv);
      });
      // S 形弧线悬臂主杆 + 下方涡卷斜撑 + 底部垂坠锥尖
      const bracketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.12, -0.14),
        new THREE.Vector3(0, 2.28, 0.04),
        new THREE.Vector3(0, 2.48, 0.16),
        new THREE.Vector3(0, 2.54, 0.22),
      ]);
      const armCurve = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bracketCurve, 14, 0.036, 6, false)), wroughtIronMat);
      const brace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.56, 6)), wroughtIronMat);
      brace.rotation.x = Math.PI * 0.34;
      brace.position.set(0, 2.34, 0.04);
      const vineScrollA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 14, Math.PI * 1.45)), wroughtIronMat);
      vineScrollA.rotation.y = Math.PI * 0.5;
      vineScrollA.position.set(0, 2.24, -0.01);
      const vineScrollB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI * 1.35)), wroughtIronMat);
      vineScrollB.rotation.set(0, Math.PI * 0.5, Math.PI);
      vineScrollB.position.set(0, 2.42, 0.12);
      const pendant = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.22, 6)), wroughtIronMat);
      pendant.rotation.x = Math.PI;
      pendant.position.set(0, 2.42, 0.22);
      tg.add(plate, plateTopTip, plateBotTip, emblem, armCurve, brace, vineScrollA, vineScrollB, pendant);
    }

    // 冰蓝晶碗 + 铜金双箍 + 6 爪立体锻铁护笼（Wrought-Iron Flame Cage）
    const bowlMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const bowlZ = isBridgeSide ? 0 : 0.22;
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.12, 0.24, 6)), bowlMat);
    bowl.position.set(0, 2.66, bowlZ);
    const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.028, 6, 12)), bronzeGoldMat);
    bowlRim.rotation.x = Math.PI * 0.5;
    bowlRim.position.set(0, 2.77, bowlZ);
    const cageUpperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.3, 0.022, 6, 14)), wroughtIronMat);
    cageUpperRing.rotation.x = Math.PI * 0.5;
    cageUpperRing.position.set(0, 2.94, bowlZ);
    tg.add(bowl, bowlRim, cageUpperRing);
    for (let cg = 0; cg < 6; cg++) {
      const ca = (cg / 6) * Math.PI * 2;
      const ribBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 5)), wroughtIronMat);
      ribBar.position.set(Math.cos(ca) * 0.25, 2.76, bowlZ + Math.sin(ca) * 0.25);
      ribBar.rotation.set(Math.sin(ca) * 0.28, 0, -Math.cos(ca) * 0.28);
      tg.add(ribBar);
    }

    // 三层冷青魔导火焰锥（外蓝、中青、内白）
    const fz = isBridgeSide ? 0 : 0.22;
    const outerMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0284c7, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const midMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x67e8f9, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe0f7ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const flameOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.92, 8)), outerMat);
    flameOuter.position.set(0, 3.16, fz);
    const flameMid = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.72, 7)), midMat);
    flameMid.position.set(0, 3.08, fz);
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.44, 6)), coreMat);
    flameCore.position.set(0, 2.96, fz);

    // 火焰柔和光晕 Sprite（直接引用共享 glowDisc，绝不放入 tracker.tex）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 3.08, fz);
    halo.scale.set(2.4, 2.4, 1);

    // 每盏壁炬独立动态 PointLight（初始微弱待燃）
    const light = new THREE.PointLight(0x38bdf8, 0.45, 13.5, 1.55);
    light.position.set(0, 3.15, fz + 0.45);

    tg.add(flameOuter, flameMid, flameCore, halo, light);
    group.add(tg);

    torches.push({
      idx,
      x: tx,
      y: 2.88,
      z: tz + fz,
      lit: false,
      level: 0.14,
      targetLevel: 0.14,
      burst: 0,
      bowlMat,
      flameOuter,
      flameMid,
      flameCore,
      halo,
      haloMat,
      light,
    });
  });

  // 2.5 初代公爵逃生密文碑壁（位于 x: -10.4, z: -2.9）
  const steleTex = createSteleTextures(THREE, tracker);
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-10.4, 0, -2.92);

  const steleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.34, 0.76)), trimStoneMat);
  steleBase.position.set(0, 0.17, 0.08);
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 3.55, 0.36)), archStoneMat);
  steleBody.position.set(0, 2.08, -0.05);
  // 雪瓷镶边线脚与鎏金纹饰顶冠
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe, roughness: 0.35, metalness: 0.18,
  }));
  const trimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.52, 0.42)), porcelainTrimMat);
  trimL.position.set(-1.14, 2.08, -0.02);
  const trimR = trimL.clone();
  trimR.position.x = 1.14;
  const trimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.22, 0.48)), porcelainTrimMat);
  trimTop.position.set(0, 3.92, 0.02);
  const crestCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), bronzeGoldMat);
  crestCrown.position.set(0, 4.24, 0.06);

  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.32,
    roughness: 0.54,
    metalness: 0.18,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.06, 3.18)), steleFaceMat);
  steleFace.position.set(0, 2.08, 0.145);

  // 石碑拓印时的蓝金寒冰流光扫描 GLSL 贴层
  const steleScanMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: -1.0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (uProgress < 0.0 || uProgress > 1.3) discard;
        float band = exp(-pow((1.0 - vUv.y - uProgress) * 9.0, 2.0));
        float frost = 0.65 + 0.35 * sin(vUv.x * 32.0 + uTime * 7.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        vec3 col = mix(vec3(0.45, 0.84, 1.0), vec3(1.0, 0.88, 0.55), band);
        float alpha = band * frost * edge * (1.0 - smoothstep(0.95, 1.3, uProgress)) * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const steleScanOverlay = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.08, 3.2)), steleScanMat);
  steleScanOverlay.position.set(0, 2.08, 0.16);

  const steleLight = new THREE.PointLight(0x7dd3fc, 0.35, 7.5, 1.7);
  steleLight.position.set(0, 2.2, 0.95);
  steleGroup.add(steleBase, steleBody, trimL, trimR, trimTop, crestCrown, steleFace, steleScanOverlay, steleLight);
  group.add(steleGroup);

  // 2.6 应急逃生行囊箱区（位于 x: 9.8, z: -2.4）：可掀开箱盖补给箱 + 叙事微道具
  const supplyGroup = new THREE.Group();
  supplyGroup.position.set(9.8, 0, -2.4);

  const chestBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.72, 0.88)), darkOakMat);
  chestBox.position.set(0, 0.36, 0);
  // 包铜加固角条与前锁扣
  for (const bx of [-0.74, 0, 0.74]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.74, 0.92)), bronzeGoldMat);
    strap.position.set(bx, 0.36, 0);
    supplyGroup.add(strap);
  }
  const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.22, 0.06)), bronzeGoldMat);
  lockPlate.position.set(0, 0.62, 0.46);

  // 可平滑掀开的箱盖（铰链支点位于箱体后上沿）
  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.72, -0.44);
  const lidBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.22, 0.92)), darkOakMat);
  lidBody.position.set(0, 0.11, 0.44);
  const lidTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.24, 0.94)), bronzeGoldMat);
  lidTrimL.position.set(-0.74, 0.11, 0.44);
  const lidTrimR = lidTrimL.clone();
  lidTrimR.position.x = 0.74;
  chestLidPivot.add(lidBody, lidTrimL, lidTrimR);

  // 箱内精致陈列物（开启后清晰可见并亮起暖金微光）
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.88 }));
  const woolCloak = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.16, 0.56)), velvetMat);
  woolCloak.position.set(-0.34, 0.64, 0.02);
  const coinPouch = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb4863c, roughness: 0.62 }))
  );
  coinPouch.scale.set(1.15, 0.85, 1.0);
  coinPouch.position.set(0.38, 0.68, 0.12);
  const letterScroll = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e8c8, roughness: 0.75 }))
  );
  letterScroll.rotation.z = Math.PI * 0.5;
  letterScroll.rotation.y = 0.28;
  letterScroll.position.set(0.18, 0.72, -0.15);
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 }))
  );
  waxSeal.position.set(0.18, 0.76, -0.15);
  const spareCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.1, roughness: 0.15,
  }));
  const spareCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), spareCoreMat);
  spareCore.position.set(0.05, 0.74, 0.16);
  const chestInnerLight = new THREE.PointLight(0xfde68a, 0.0, 5.5, 1.6);
  chestInnerLight.position.set(0, 1.08, 0.08);
  supplyGroup.add(chestBox, lockPlate, chestLidPivot, woolCloak, coinPouch, letterScroll, waxSeal, spareCore, chestInnerLight);

  // 箱旁叙事微道具：防水油布卷、备用法杖晶体、干粮铁罐与旧油灯
  const tarpRoll = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.96, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d3b4e, roughness: 0.84 }))
  );
  tarpRoll.rotation.z = Math.PI * 0.5;
  tarpRoll.rotation.y = -0.32;
  tarpRoll.position.set(-1.18, 0.16, 0.18);
  const staffPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.045, 2.05, 8)), darkOakMat);
  staffPole.position.set(-1.32, 1.0, -0.35);
  staffPole.rotation.z = -0.22;
  const staffGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), spareCoreMat);
  staffGem.position.set(-1.54, 1.98, -0.35);
  const rationTinA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10)), rustedIronMat);
  rationTinA.position.set(1.06, 0.12, 0.16);
  const rationTinB = rationTinA.clone();
  rationTinB.position.set(1.26, 0.12, -0.06);
  const oldLanternBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 6)), bronzeGoldMat);
  oldLanternBody.position.set(1.05, 0.15, -0.24);
  const oldLanternGlass = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.65 }))
  );
  oldLanternGlass.position.set(1.05, 0.2, -0.24);
  supplyGroup.add(tarpRoll, staffPole, staffGem, rationTinA, rationTinB, oldLanternBody, oldLanternGlass);
  group.add(supplyGroup);

  // 2.7 石板湿滑镜面积水洼、青铜水位标尺与前景景框暗岩
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0b2648,
    roughness: 0.04,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.72,
  }));
  [[-12.2, 0.85, 1.4, 0.9], [-7.4, -0.45, 1.15, 0.72], [7.8, 0.62, 1.3, 0.85], [13.2, -0.28, 1.45, 0.92]].forEach(([px, pz, rx, rz]) => {
    const pud = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 24)), puddleMat);
    pud.rotation.x = -Math.PI * 0.5;
    pud.scale.set(rx, rz, 1);
    pud.position.set(px, 0.016, pz);
    group.add(pud);
  });

  // 桥畔驳岸青铜水位标尺（记录暗河枯汛水位）
  const gaugePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.35, 0.08)), bronzeGoldMat);
  gaugePost.position.set(-4.35, -0.25, -1.78);
  group.add(gaugePost);

  // 暗河低空飘动的 3 层半透明寒雾薄纱（随 env.fogDensity 联动呼吸）
  const riverMistLayers = [];
  for (let m = 0; m < 3; m++) {
    const mMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: m === 1 ? 0x38bdf8 : 0x64748b,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mMat);
    sp.position.set(-1.4 + m * 1.8, -0.42 + m * 0.24, -4.2 - m * 2.1);
    sp.scale.set(9.5, 2.8, 1);
    group.add(sp);
    riverMistLayers.push({ sprite: sp, mat: mMat, baseX: sp.position.x, phase: m * 2.1 });
  }

  // 前景边缘低调暗岩柱景框剪影（增强镜头层次而不遮挡核心视线）
  [-15.8, 15.8].forEach((fx) => {
    const fgRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(1.15, 0)), darkRockMat);
    fgRock.position.set(fx, 0.55, 4.4);
    fgRock.scale.set(0.85, 1.6, 0.75);
    group.add(fgRock);
  });

  // =========================================================================
  // PASS 3 · 高质量化：2 个定制 GLSL Shader + 4 套实时粒子系统
  // =========================================================================

  // 3.1 GLSL Shader 1：极光蓝廊穹顶光幕 & 暗河倒影极光（双层联动）
  const auroraUniforms = {
    uTime: { value: 0 },
    uActivation: { value: 0.0 },
    uWaveFront: { value: -24.0 },
  };
  const auroraVaultMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: auroraUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uActivation;
      uniform float uWaveFront;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float waveRibbon(vec2 p, float t) {
        float w1 = sin(p.x * 5.2 + t * 0.95 + sin(p.y * 4.0 - t * 0.6));
        float w2 = cos(p.x * 11.4 - t * 1.35 + p.y * 6.5);
        float w3 = sin((p.x + p.y * 0.8) * 18.0 + t * 2.1) * 0.35;
        return smoothstep(-0.25, 0.95, (w1 * 0.55 + w2 * 0.35 + w3) * 0.5 + 0.5);
      }

      void main() {
        if (uActivation < 0.005) discard;
        float veil = waveRibbon(vUv, uTime);
        float curtain = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float endFade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 42.0 - uTime * 2.4 + vUv.y * 16.0);
        float spread = smoothstep(uWaveFront + 4.0, uWaveFront - 4.0, abs(vWorldPos.x + 6.0));
        vec3 colCyan = vec3(0.22, 0.84, 1.0);
        vec3 colIndigo = vec3(0.32, 0.42, 0.98);
        vec3 colMint = vec3(0.58, 0.96, 0.92);
        vec3 col = mix(colIndigo, colCyan, veil);
        col = mix(col, colMint, smoothstep(0.62, 0.96, veil) * shimmer);
        float alpha = veil * curtain * endFade * (0.35 + 0.65 * spread) * uActivation * 0.46;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 穹顶流光极光幕（弧形贴合拱顶内壁）
  const auroraVaultGeo = tracker.geo(new THREE.CylinderGeometry(5.6, 5.6, 38.0, 24, 1, true, 0.25, Math.PI - 0.5));
  auroraVaultGeo.rotateZ(Math.PI * 0.5);
  auroraVaultGeo.rotateX(-Math.PI * 0.5);
  const auroraVaultMesh = new THREE.Mesh(auroraVaultGeo, auroraVaultMat);
  auroraVaultMesh.position.set(0, 2.55, -0.2);
  auroraVaultMesh.scale.set(1, 0.72, 0.68);
  group.add(auroraVaultMesh);

  // 暗河水面上方极光蓝廊倒影光层
  const auroraReflectMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.2, 18.8)), auroraVaultMat);
  auroraReflectMesh.rotation.x = -Math.PI * 0.5;
  auroraReflectMesh.position.set(0.3, -1.13, -1.8);
  group.add(auroraReflectMesh);

  // 3.2 GLSL Shader 2：暗河多圈声呐回声水纹雷达 & 河底青铜徽章全息浮影
  const sonarMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPingTime: { value: -20.0 },
      uCenter: { value: new THREE.Vector2(0.5, 0.52) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPingTime;
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        float age = uTime - uPingTime;
        if (age < 0.0 || age > 7.5) discard;

        // 修正长宽比让雷达圆环为正圆
        vec2 delta = vUv - uCenter;
        delta.y *= 1.82;
        float dist = length(delta);
        float angle = atan(delta.y, delta.x);

        // 4 道间隔发射的多圈声呐回波
        float rings = 0.0;
        for (int i = 0; i < 4; i++) {
          float delay = float(i) * 0.42;
          float a = age - delay;
          if (a > 0.0 && a < 4.2) {
            float rad = a * 0.19;
            float width = 0.014 + a * 0.004;
            float ring = smoothstep(width, 0.0, abs(dist - rad));
            float tick = 0.72 + 0.28 * sin(angle * 24.0 + float(i) * 1.5);
            rings += ring * tick * (1.0 - a / 4.2);
          }
        }

        // 旋转声呐探测扫描扇区
        float sweepAngle = mod(age * 2.2, 6.283185) - 3.141592;
        float dAng = mod(angle - sweepAngle + 6.283185, 6.283185);
        float sector = smoothstep(0.85, 0.0, dAng) * smoothstep(0.55, 0.04, dist) * (1.0 - smoothstep(4.5, 7.5, age));

        // 中心落水符文十字脉冲
        float corePulse = exp(-dist * 18.0) * smoothstep(3.5, 0.0, age);
        float fadeOut = 1.0 - smoothstep(5.2, 7.5, age);

        vec3 col = mix(vec3(0.15, 0.72, 1.0), vec3(0.76, 0.98, 1.0), clamp(rings, 0.0, 1.0));
        float alpha = (rings * 0.95 + sector * 0.34 + corePulse * 0.7) * fadeOut;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(0.95, alpha));
      }
    `,
  }));
  const sonarPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.4, 19.2)), sonarMat);
  sonarPlane.rotation.x = -Math.PI * 0.5;
  sonarPlane.position.set(0.3, -1.11, -1.8);
  group.add(sonarPlane);

  // 水下青铜徽章升起的幽蓝全息浮影（GLSL 扫描线全息柱 + 悬浮旋转徽章圆盘）
  const holoUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0.0 },
    uMap: { value: crestTex.emissiveMap },
  };
  const holoDiscMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: holoUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        vec3 tex = texture2D(uMap, vUv).rgb;
        float scan = 0.75 + 0.25 * sin(vUv.y * 88.0 - uTime * 7.5);
        float rad = length(vUv - 0.5);
        float rim = smoothstep(0.49, 0.44, rad) * smoothstep(0.35, 0.46, rad);
        vec3 col = mix(vec3(0.24, 0.8, 1.0), vec3(0.85, 0.97, 1.0), tex.b) * (tex.r + tex.g + tex.b + rim * 1.4);
        float alpha = (max(tex.b, rim * 0.85) * scan) * uStrength;
        gl_FragColor = vec4(col, min(0.92, alpha));
      }
    `,
  }));
  const holoBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: holoUniforms.uTime, uStrength: holoUniforms.uStrength },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        float vFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float stripes = 0.55 + 0.45 * sin(vUv.x * 37.699 + uTime * 1.8);
        float scan = 0.78 + 0.22 * sin(vUv.y * 56.0 - uTime * 5.2);
        gl_FragColor = vec4(vec3(0.35, 0.86, 1.0), vFade * stripes * scan * uStrength * 0.34);
      }
    `,
  }));

  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.3, -1.05, -2.2);
  const holoBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.75, 2.25, 3.6, 28, 1, true)), holoBeamMat);
  holoBeam.position.y = 1.65;
  const holoCrestDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.05, 36)), holoDiscMat);
  holoCrestDisc.position.y = 1.45;
  const holoCrestFlat = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.25, 36)), holoDiscMat);
  holoCrestFlat.rotation.x = -Math.PI * 0.5;
  holoCrestFlat.position.y = 0.05;
  holoGroup.add(holoBeam, holoCrestDisc, holoCrestFlat);
  group.add(holoGroup);

  // 投石抛物线飞行魔晶石本体 + 入水溅射水花粒子
  const stoneOrbGroup = new THREE.Group();
  stoneOrbGroup.visible = false;
  const stoneOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 2.2, roughness: 0.12,
  }));
  const stoneOrbMesh = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)), stoneOrbMat);
  const stoneHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared, color: 0x67e8f9, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  stoneHalo.scale.set(0.78, 0.78, 1);
  stoneOrbGroup.add(stoneOrbMesh, stoneHalo);
  group.add(stoneOrbGroup);

  // 3.3 实时粒子系统集合（洞顶滴水 + 壁炬火星/水花 + 东侧风雪斜吹 + 魔晶微尘）
  const snowSpriteShared = worldTex.leafSprite('snow');

  // (A) 洞顶钟乳石滴水粒子（28 颗加速垂落水珠）
  const dripCount = dripTips.length || 1;
  const dripPos = new Float32Array(dripCount * 3);
  const dripState = dripTips.map((tip) => ({
    x: tip.x,
    topY: tip.y,
    floorY: tip.isOverRiver ? -1.16 : 0.02,
    z: tip.z,
    y: tip.y,
    vy: 0,
    wait: rng() * 3.8,
  }));
  const dripGeo = tracker.geo(new THREE.BufferGeometry());
  dripGeo.setAttribute('position', new THREE.BufferAttribute(dripPos, 3));
  const dripPoints = new THREE.Points(dripGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.14,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(dripPoints);

  // (B) 瞬态爆发粒子池（壁炬轰燃冰蓝火星 + 投石入水水花共 72 颗）
  const burstCount = 72;
  const burstPos = new Float32Array(burstCount * 3);
  const burstPool = Array.from({ length: burstCount }, () => ({
    active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1,
  }));
  const spawnBurst = (ox, oy, oz, count, speedUp, spread) => {
    let spawned = 0;
    for (let i = 0; i < burstCount && spawned < count; i++) {
      const p = burstPool[i];
      if (!p.active) {
        p.active = true;
        p.x = ox + (Math.random() - 0.5) * 0.22;
        p.y = oy;
        p.z = oz + (Math.random() - 0.5) * 0.22;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * spread;
        p.vx = Math.cos(a) * r;
        p.vy = speedUp * (0.55 + Math.random() * 0.75);
        p.vz = Math.sin(a) * r;
        p.life = 0;
        p.maxLife = 0.65 + Math.random() * 0.65;
        spawned++;
      }
    }
  };
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstPoints = new THREE.Points(burstGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0x99f6ff,
    size: 0.26,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(burstPoints);

  // (C) 右侧铁栅逃生门飘入暗道的冰寒雪屑（110 颗斜风飘落渐隐）
  const snowCount = 110;
  const snowPos = new Float32Array(snowCount * 3);
  const snowData = Array.from({ length: snowCount }, () => {
    const x = 11.2 + rng() * 7.6;
    const y = 0.15 + rng() * 4.8;
    const z = -1.9 + rng() * 4.1;
    return { x, y, z, vx: -(1.25 + rng() * 1.45), vy: -(0.55 + rng() * 0.75), phase: rng() * 6.28 };
  });
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.22,
    map: snowSpriteShared,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(snowPoints);

  // (D) 秘道悬浮魔晶星尘（130 颗随极光激活而提速闪烁）
  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  const moteData = Array.from({ length: moteCount }, () => ({
    x: -17.5 + rng() * 35.0,
    y: 0.35 + rng() * 5.2,
    z: -3.1 + rng() * 5.6,
    spd: 0.18 + rng() * 0.35,
    ph: rng() * 6.28,
  }));
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.18,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const motePoints = new THREE.Points(moteGeo, moteMat);
  group.add(motePoints);

  // =========================================================================
  // PASS 4 · 创意化：4 大高完成度微交互状态机（零 setTimeout，全由 update 精准驱动）
  // =========================================================================
  const scheduledEvents = []; // { at: elapsedTime, fn }
  let currentElapsed = 0;
  const scheduleAction = (delaySec, fn) => {
    scheduledEvents.push({ at: currentElapsed + delaySec, fn });
  };

  // 状态机变量
  let torchState = 'dormant'; // 'dormant' | 'igniting' | 'lit'
  let auroraTarget = 0.0;
  let auroraWaveTarget = -24.0;
  let stoneThrow = null; // { startTime, duration, api }
  let sonarCount = 0;
  let holoTargetStrength = 0.0;
  let holoExpireAt = -1;
  let chestOpen = false;
  let chestAngle = 0;
  let chestClueIdx = 0;
  let stelePulse = 0;
  let steleScanProgress = -1;
  let steleIdx = 0;

  // 为 4 个微交互安放地面发光引导标（全部严格在 walkBounds 内且于 update 更新）
  const extraMarkers = [];
  const addInteractMarker = (x, z, color, y = 0) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    extraMarkers.push(mk);
  };
  addInteractMarker(-6.4, -0.6, 0x38bdf8, 0);
  addInteractMarker(0.4, 0.9, 0x67e8f9, 0.23);
  addInteractMarker(9.8, -1.1, 0xd9b86c, 0);
  addInteractMarker(-10.4, -1.3, 0x93c5fd, 0);

  const torchInteractable = {
    id: 'crystal_torch_chain',
    label: '魔晶火把连锁引燃 · 极光蓝廊',
    prompt: '按 [E] 注入魔力 · 连锁引燃冷蓝魔导壁炬',
    x: -6.4,
    z: -0.6,
    radius: 2.5,
    onInteract(api) {
      if (torchState === 'igniting') {
        api.notify('魔力正沿壁炬锁链奔涌，整条秘道即将被尽数照亮……', 2200);
        return;
      }
      if (torchState === 'lit') {
        // 再次按 [E] 令火把沉眠熄暗以便前后对比赏景
        torchState = 'dormant';
        auroraTarget = 0.0;
        auroraWaveTarget = -24.0;
        torches.forEach((t) => { t.lit = false; t.targetLevel = 0.14; });
        torchInteractable.prompt = '按 [E] 注入魔力 · 重燃极光蓝廊壁炬';
        api.playSfx('wind');
        api.notify('希尔维亚轻敛指尖寒息，六盏魔导壁炬齐齐沉眠，极光隐入玄黑穹顶。再次触碰可令其重燃。', 4200);
        return;
      }

      // 启动多米诺骨牌式连锁引燃（从靠近玩家的壁炬向左右深处每隔 0.28s 接力轰燃）
      torchState = 'igniting';
      torchInteractable.prompt = '按 [E] 魔力连锁轰燃中……';
      const order = [1, 2, 0, 3, 4, 5]; // -8.5 → -3.5 → -13.5 → 3.5 → 8.5 → 13.5
      api.playSfx('magic');
      api.notify('希尔维亚将冰蓝魔力注入首个壁炬晶碗——冷青魔火顺着暗藏导魔脉络轰然接力！', 3400);

      order.forEach((tIdx, step) => {
        scheduleAction(step * 0.28, () => {
          const t = torches[tIdx];
          t.lit = true;
          t.targetLevel = 1.25;
          t.burst = 1.35;
          auroraWaveTarget = Math.max(auroraWaveTarget, Math.abs(t.x + 6.0) + 2.5);
          spawnBurst(t.x, t.y + 0.18, t.z, 12, 3.1, 1.4);
          api.playSfx(step % 2 === 0 ? 'fire' : 'magic');
          api.triggerAtmospherePulse({
            color: step % 2 === 0 ? 0x38bdf8 : 0x67e8f9,
            intensity: 3.4 + step * 0.45,
            x: t.x,
            y: 3.6,
            z: -1.6,
          });
        });
      });

      // 全部 6 盏引燃完毕瞬间：极光蓝廊盛大展开！
      scheduleAction(order.length * 0.28 + 0.12, () => {
        torchState = 'lit';
        auroraTarget = 1.0;
        auroraWaveTarget = 32.0;
        torchInteractable.prompt = '按 [E] 令魔晶火把沉眠 · 对比暗窟光影';
        api.playSfx('magic');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 6.4, x: 0, y: 5.2, z: -1.0 });
        api.notify('六盏冷蓝壁炬尽数燃透！穹顶与暗河间绽放出流动的「极光蓝廊」，幽闭秘道恍若星海雪境。', 5200);
      });
    },
  };

  const riverSonarInteractable = {
    id: 'river_echo_sonar',
    label: '暗河投石 · 回声水纹雷达',
    prompt: '按 [E] 拾起发光魔晶石投入暗河 · 探测河底回声',
    x: 0.4,
    z: 0.9,
    radius: 2.5,
    onInteract(api) {
      if (stoneThrow) {
        api.notify('魔晶石正划破幽暗坠向暗河……', 1600);
        return;
      }
      sonarCount++;
      stoneThrow = { startTime: currentElapsed, duration: 0.62, api };
      stoneOrbGroup.visible = true;
      api.playSfx('paper');
    },
  };

  const supplyClues = [
    '箱内最上层压着父亲亲笔封蜡密信：「若雪夜变故来临，切勿回头，携两妹沿暗河出栅，直赴澄岚驿站。」',
    '翻开叠得一丝不苟的深蓝羊毛披风，底层整齐码着三袋无记名银币与高纯度备用冰晶核——父亲早在数年前便为她们留好了后路。',
    '备用法杖晶体旁附有一枚维斯特利亚旧印铜牌，背面刻着王都旧友商行的暗记。希尔维亚轻轻颔首，将线索收入心底。',
  ];
  const supplyInteractable = {
    id: 'emergency_supply_chest',
    label: '应急补给箱 · 开启获取逃生线索',
    prompt: '按 [E] 掀开包铜补给箱 · 查验公爵预留后手',
    x: 9.8,
    z: -1.1,
    radius: 2.3,
    onInteract(api) {
      if (!chestOpen) {
        chestOpen = true;
        supplyInteractable.prompt = '按 [E] 翻阅箱内其余逃生线索（再按可合上）';
        api.playSfx('wood');
        scheduleAction(0.24, () => api.playSfx('paper'));
      } else if (chestClueIdx >= supplyClues.length) {
        chestOpen = false;
        chestClueIdx = 0;
        supplyInteractable.prompt = '按 [E] 掀开包铜补给箱 · 查验公爵预留后手';
        api.playSfx('wood');
        api.notify('希尔维亚细致地将箱内干粮、披风与银币归位合盖，只待必要之夜再启封。', 3600);
        return;
      } else {
        api.playSfx('paper');
      }
      const msg = supplyClues[chestClueIdx % supplyClues.length];
      chestClueIdx++;
      if (chestClueIdx >= supplyClues.length) {
        supplyInteractable.prompt = '按 [E] 合上应急补给箱盖';
      }
      api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.2, x: 9.8, y: 1.5, z: -2.0 });
      api.notify(`【公爵的后手 ${chestClueIdx}/${supplyClues.length}】${msg}`, 5400);
    },
  };

  const steleReadings = [
    '寒冰微光拂过碑面，古银符文泛起蓝金流光——初代公爵训诫：「居安思危，冰棱藏锋；莫令维斯特利亚之血断于长夜。」',
    '碑中暗河水脉图次第亮起，标注着从酒窖第三排暗砖出发、跨过青铜徽章暗河、直通北境雪夜后径的整条秘道走向。',
    '流光汇集至石碑最末两行深镌铭文，希尔维亚轻声低诵那句庄严誓词——「雪尽之时，维斯特利亚必将归来。」',
  ];
  const steleInteractable = {
    id: 'founder_inscription_stele',
    label: '石壁密文 · 拓印初代公爵铭文',
    prompt: '按 [E] 以寒冰微光拂过石碑 · 拓印初代公爵铭文',
    x: -10.4,
    z: -1.3,
    radius: 2.3,
    onInteract(api) {
      stelePulse = 1.0;
      steleScanProgress = 0.0;
      const msg = steleReadings[steleIdx % steleReadings.length];
      steleIdx++;
      spawnBurst(-10.4, 2.0, -2.65, 10, 1.4, 0.85);
      api.playSfx('chime');
      api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -10.4, y: 2.4, z: -2.1 });
      api.notify(msg, 5200);
    },
  };

  const interactables = [
    torchInteractable,
    riverSonarInteractable,
    supplyInteractable,
    steleInteractable,
  ];

  // =========================================================================
  // 实时更新循环：光影联动、极光蓝廊、声呐投石、4 套粒子与全标记动画
  // =========================================================================
  const sonarLore = [
    '清脆的水滴回响在穹顶层层荡开！声呐波扫过河底，将沉没的维斯特利亚古青铜徽章唤醒——三百年前初代公爵正是借此暗河修筑逃生水道。',
    '幽蓝全息浮影自青铜徽章升起，水下石槽直通西林引水渠。希尔维亚凝望微光，静静记下了暗河的流向与潮汐刻度。',
    '回声水纹再次掠过冰冷河谷，沉睡百年的雪花盾徽在水中熠熠生辉，仿佛在默默守护着公爵府最后的退路。',
  ];

  function update(dt, elapsed, env) {
    currentElapsed = elapsed;
    const clampDt = Math.min(dt, 0.08);
    const lerpFast = 1 - Math.exp(-clampDt * 5.2);
    const lerpSlow = 1 - Math.exp(-clampDt * 2.2);

    // 1. 推进定时事件队列（无 setTimeout，切换场景自动安全中止）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const ev = scheduledEvents.splice(i, 1)[0];
        ev.fn();
      }
    }

    // 2. 更新所有传送点与微交互地面光环
    for (const m of markers) m.update(elapsed);
    for (const m of extraMarkers) m.update(elapsed);

    // 3. 更新地下暗河水面与声呐/极光/全息 Shader uniforms
    water.update(elapsed, env);
    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uActivation.value += (auroraTarget - auroraUniforms.uActivation.value) * lerpSlow;
    auroraUniforms.uWaveFront.value += (auroraWaveTarget - auroraUniforms.uWaveFront.value) * lerpSlow;
    sonarMat.uniforms.uTime.value = elapsed;
    holoUniforms.uTime.value = elapsed;

    // 4. 投石抛物线动画与入水触发回声雷达 + 水下青铜徽章全息投影
    if (stoneThrow) {
      const p = (elapsed - stoneThrow.startTime) / stoneThrow.duration;
      if (p < 1.0) {
        const sx = 0.4 + (0.3 - 0.4) * p;
        const sz = 0.62 + (-2.2 - 0.62) * p;
        const sy = 1.45 * (1 - p) + (-1.16) * p + Math.sin(p * Math.PI) * 1.48;
        stoneOrbGroup.position.set(sx, sy, sz);
        stoneOrbMesh.rotation.set(elapsed * 8, elapsed * 6, 0);
      } else {
        const api = stoneThrow.api;
        stoneThrow = null;
        stoneOrbGroup.visible = false;
        // 精准同步水面涟漪与自定义 GLSL 多圈声呐雷达
        water.triggerRipple(0.5, 0.52);
        sonarMat.uniforms.uPingTime.value = elapsed;
        spawnBurst(0.3, -1.08, -2.2, 16, 2.75, 1.35);
        api.playSfx('water');
        scheduleAction(0.18, () => api.playSfx('crystal'));
        api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 5.4, x: 0.3, y: 0.9, z: -1.8 });
        holoTargetStrength = 1.0;
        holoExpireAt = elapsed + 7.2;
        const text = sonarLore[(sonarCount - 1) % sonarLore.length];
        api.notify(text, 5400);
      }
    }

    // 河底古徽章自发光与全息浮影平滑淡入淡出
    if (holoExpireAt > 0 && elapsed > holoExpireAt) {
      holoTargetStrength = 0.0;
      holoExpireAt = -1;
    }
    holoUniforms.uStrength.value += (holoTargetStrength - holoUniforms.uStrength.value) * lerpSlow;
    const hStr = holoUniforms.uStrength.value;
    crestMat.emissiveIntensity = 0.22 + hStr * 2.15 + auroraUniforms.uActivation.value * 0.45;
    holoCrestDisc.rotation.z = elapsed * 0.35;
    holoCrestFlat.rotation.z = -elapsed * 0.28;
    holoCrestDisc.position.y = 1.42 + Math.sin(elapsed * 2.1) * 0.14;

    // 5. 6 座冷蓝魔导壁炬火焰跳动、晶碗发光与 PointLight 更新
    const auroraGlow = auroraUniforms.uActivation.value;
    for (let i = 0; i < torches.length; i++) {
      const t = torches[i];
      t.level += (t.targetLevel - t.level) * lerpFast;
      t.burst = Math.max(0, t.burst - clampDt * 2.4);
      const flk = 0.9 + 0.12 * Math.sin(elapsed * 11.5 + i * 2.3) + 0.06 * Math.cos(elapsed * 18.2 + i);
      const amp = (t.level + t.burst) * flk;
      t.flameOuter.scale.set(0.45 + amp * 0.65, 0.28 + amp * 0.95, 0.45 + amp * 0.65);
      t.flameMid.scale.set(0.42 + amp * 0.58, 0.26 + amp * 0.9, 0.42 + amp * 0.58);
      t.flameCore.scale.set(0.4 + amp * 0.52, 0.24 + amp * 0.85, 0.4 + amp * 0.52);
      t.flameOuter.rotation.y = elapsed * 1.6 + i;
      t.halo.scale.setScalar(1.3 + amp * 1.75);
      t.haloMat.opacity = Math.min(0.92, 0.16 + amp * 0.52);
      t.bowlMat.emissiveIntensity = 0.35 + amp * 1.15;
      t.light.intensity = 0.25 + amp * 2.85;
    }

    // 6. 岩壁魔晶簇与荧光苔藓共振呼吸（极光激活时共振增强）
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      c.mat.emissiveIntensity = 0.48 + 0.22 * Math.sin(elapsed * 1.9 + c.phase) + auroraGlow * 0.68;
    }
    mossMat.emissiveIntensity = 0.62 + 0.25 * Math.sin(elapsed * 2.4) + hStr * 0.55;
    riverUnderGlow.intensity = 2.0 + auroraGlow * 2.4 + hStr * 2.2 + Math.sin(elapsed * 1.7) * 0.3;

    // 7. 补给箱平滑掀盖动画与箱内晶核悬浮自转
    const targetLidAngle = chestOpen ? -(Math.PI * 75) / 180 : 0;
    chestAngle += (targetLidAngle - chestAngle) * lerpFast;
    chestLidPivot.rotation.x = chestAngle;
    chestInnerLight.intensity = Math.abs(chestAngle) * 1.9;
    spareCore.rotation.y = elapsed * 1.8;
    spareCore.position.y = 0.74 + (chestOpen ? 0.08 + Math.sin(elapsed * 3.2) * 0.04 : 0);

    // 8. 初代公爵石壁密文蓝金流光脉冲与酒窖齿轮细微机械张力
    stelePulse = Math.max(0, stelePulse - clampDt * 0.24);
    if (steleScanProgress >= 0 && steleScanProgress <= 1.35) {
      steleScanProgress += clampDt * 0.58;
    } else {
      steleScanProgress = -1;
    }
    steleScanMat.uniforms.uProgress.value = steleScanProgress;
    steleScanMat.uniforms.uTime.value = elapsed;
    const steleWave = stelePulse > 0.01 ? (0.55 + 0.45 * Math.sin(elapsed * 8.5)) : 0;
    steleFaceMat.emissiveIntensity = 0.3 + stelePulse * (1.85 + steleWave * 0.85) + auroraGlow * 0.32;
    steleLight.intensity = 0.35 + stelePulse * 2.8 + auroraGlow * 0.6;
    gearMain.rotation.x = Math.sin(elapsed * 0.45) * 0.04;
    gearSub.rotation.x = -Math.sin(elapsed * 0.45) * 0.07;

    // 暗河薄雾随雾气浓度漂浮呼吸 + 停泊逃生木舟随水轻轻摇曳 + 钟乳滴水水面微涟漪
    const fogLv = 0.1 + (env.fogDensity || 0.35) * 0.16 + auroraGlow * 0.08;
    for (let i = 0; i < riverMistLayers.length; i++) {
      const ml = riverMistLayers[i];
      ml.sprite.position.x = ml.baseX + Math.sin(elapsed * 0.35 + ml.phase) * 0.95;
      ml.mat.opacity = fogLv * (0.8 + 0.2 * Math.sin(elapsed * 0.9 + ml.phase));
    }
    dockSkiff.position.y = -1.13 + Math.sin(elapsed * 1.35) * 0.035;
    dockSkiff.rotation.z = Math.sin(elapsed * 1.1 + 0.6) * 0.045;
    dockSkiff.rotation.x = Math.cos(elapsed * 0.95) * 0.025;
    for (let i = 0; i < dripRipples.length; i++) {
      const dr = dripRipples[i];
      const cyc = (elapsed * 0.42 + dr.phase) % 1.0;
      dr.mesh.scale.setScalar(0.5 + cyc * 3.2);
      dr.mat.opacity = Math.sin(cyc * Math.PI) * (0.36 + auroraGlow * 0.22);
    }

    // 9. 右侧铁栅门外蓝白风雪体积光柱随天气/昼夜/雷电动态呼吸
    const fogBoost = 0.24 + (env.fogDensity || 0.35) * 0.14 + (env.lightningFlash || 0) * 0.25;
    const shaftCol = (env.duskFactor || 0) > 0.45 ? 0xdbeafe : 0xcbeeff;
    snowShaftMain.setState(shaftCol, fogBoost, elapsed);
    snowShaftSub.setState(0x93c5fd, fogBoost * 0.76, elapsed * 1.2);
    gateSnowLight.intensity = 3.4 + (env.windStrength || 0.3) * 1.2 + (env.lightningFlash || 0) * 3.5;

    // 10. 实时粒子更新：(A) 洞顶钟乳石滴水
    const dArr = dripGeo.attributes.position.array;
    for (let i = 0; i < dripState.length; i++) {
      const d = dripState[i];
      if (d.wait > 0) {
        d.wait -= clampDt;
        d.y = d.topY;
        d.vy = 0;
      } else {
        d.vy += 8.6 * clampDt;
        d.y -= d.vy * clampDt;
        if (d.y <= d.floorY) {
          d.y = d.topY;
          d.vy = 0;
          d.wait = 1.4 + (i % 5) * 0.65;
        }
      }
      dArr[i * 3] = d.x;
      dArr[i * 3 + 1] = d.y;
      dArr[i * 3 + 2] = d.z;
    }
    dripGeo.attributes.position.needsUpdate = true;

    // (B) 瞬态壁炬火星 & 入水水花
    const bArr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      const p = burstPool[i];
      if (p.active) {
        p.life += clampDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.y = -50;
        } else {
          p.vy -= 4.2 * clampDt;
          p.x += p.vx * clampDt;
          p.y += p.vy * clampDt;
          p.z += p.vz * clampDt;
        }
      }
      bArr[i * 3] = p.x;
      bArr[i * 3 + 1] = p.y;
      bArr[i * 3 + 2] = p.z;
    }
    burstGeo.attributes.position.needsUpdate = true;

    // (C) 右侧铁栅门斜飘入暗道的风雪雪屑
    const windMult = 0.85 + (env.windStrength || 0.3) * 1.35;
    const sArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const s = snowData[i];
      s.x += s.vx * windMult * clampDt;
      s.y += (s.vy + Math.sin(elapsed * 2.6 + s.phase) * 0.22) * clampDt;
      s.z += Math.cos(elapsed * 2.1 + s.phase) * 0.28 * clampDt;
      if (s.x < 10.6 || s.y < 0.05) {
        s.x = 18.2 + (i % 7) * 0.12;
        s.y = 0.9 + ((i * 37) % 39) * 0.1;
        s.z = -1.6 + ((i * 53) % 34) * 0.1;
      }
      sArr[i * 3] = s.x;
      sArr[i * 3 + 1] = s.y;
      sArr[i * 3 + 2] = s.z;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // (D) 秘道悬浮魔晶星尘
    const mArr = moteGeo.attributes.position.array;
    const moteBoost = 1.0 + auroraGlow * 1.5;
    moteMat.opacity = 0.44 + auroraGlow * 0.36;
    for (let i = 0; i < moteCount; i++) {
      const m = moteData[i];
      const my = m.y + Math.sin(elapsed * m.spd * moteBoost + m.ph) * 0.45;
      const mx = m.x + Math.cos(elapsed * m.spd * 0.7 + m.ph) * 0.35;
      mArr[i * 3] = mx;
      mArr[i * 3 + 1] = my;
      mArr[i * 3 + 2] = m.z;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    scheduledEvents.length = 0;
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}
