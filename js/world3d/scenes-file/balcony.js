(function(global){
'use strict';
/**
 * balcony.js — 公爵府 · 星夜观景露台
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 独占精雕场景模块
 *
 * 5 阶段只增不减创作架构：
 *   1. 精制：高空雪瓷大理石棋盘格大露台、挑檐扶壁托拱、古典车削宝瓶石栏杆、双出口实体建筑
 *   2. 再精细化：三座缠绕夜光星藤与蓝白月季的双柱石拱门、星藤水晶风铃、精密黄铜天文望远镜、
 *               法式铸铁雕花茶桌与红茶马卡龙点心、多面体玻璃星灯、三层远景俯瞰世界
 *   3. 高质量化：体积月光丁达尔光束、3D 许愿流星雨系统、萤光花粉粒子群、热茶雾气、远镇摇曳灯海与星月夜海
 *   4. 创意化：望远镜观星唤流星雨、水晶风铃谐振唤萤光花粉、点燃玻璃风灯驱雾、凭栏远眺领地灯海致意
 *   5. 检查：全 tracker 资源回收、零封顶外景透空、全昼夜与五天气呼吸联动
 */

const SCENE_META = {
  id: 'balcony',
  name: '公爵府 · 星夜观景露台',
  subtitle: '雕花石栏、黄铜望远镜与夜风星藤',
  isInterior: false,
  defaultTime: 'night',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -14.5, maxX: 14.5, minZ: -2.0, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.5, fov: 38, lookY: 2.3, minX: -9.0, maxX: 9.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['黄铜天文望远镜·3D许愿流星雨', '星藤水晶风铃共振与萤光花粉'],
};

/* ============================================================================
 * 确定性伪随机与程序化 Canvas 贴图工具（所有自建贴图均由 tracker.tex 回收）
 * ============================================================================ */

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 棋盘格雪瓷与浅青大理石地砖（含霜纹、金丝嵌线与湿润星月反光 roughnessMap） */
function createBalconyTileTextures(THREE, tracker) {
  const sz = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = sz;
  colCanvas.height = sz;
  const ctx = colCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = sz;
  roughCanvas.height = sz;
  const rctx = roughCanvas.getContext('2d');

  const rng = makeRng(202607);
  const cells = 4;
  const step = sz / cells;

  ctx.fillStyle = '#8fa0b8';
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, sz, sz);

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const isLight = (row + col) % 2 === 0;

      // 雪瓷白 vs 浅青冷灰大理石底色
      const baseGrad = ctx.createLinearGradient(x, y, x + step, y + step);
      if (isLight) {
        baseGrad.addColorStop(0, '#eef4fb');
        baseGrad.addColorStop(0.5, '#e2ebf6');
        baseGrad.addColorStop(1, '#d7e3f2');
      } else {
        baseGrad.addColorStop(0, '#c2d3e8');
        baseGrad.addColorStop(0.5, '#b1c5df');
        baseGrad.addColorStop(1, '#a4bad6');
      }
      ctx.fillStyle = baseGrad;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // 细腻冰青大理石纹理与微霜结晶
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 3, y + 3, step - 6, step - 6);
      ctx.clip();
      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle = isLight
          ? `rgba(148, 178, 214, ${0.14 + rng() * 0.14})`
          : `rgba(232, 243, 255, ${0.16 + rng() * 0.14})`;
        ctx.lineWidth = 1 + rng() * 1.8;
        ctx.beginPath();
        let vx = x + rng() * step;
        let vy = y;
        ctx.moveTo(vx, vy);
        for (let k = 1; k <= 4; k++) {
          vx += (rng() - 0.5) * 38;
          vy = y + (k / 4) * step;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      // 淡霜星斑
      for (let f = 0; f < 10; f++) {
        const fx = x + 8 + rng() * (step - 16);
        const fy = y + 8 + rng() * (step - 16);
        const fr = 4 + rng() * 12;
        const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, fr);
        fg.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
        fg.addColorStop(1, 'rgba(220, 238, 255, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 贵族石砖斜切高光与极细香槟金角饰
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 3.5, y + 3.5, step - 7, step - 7);
      ctx.strokeStyle = 'rgba(218, 185, 114, 0.26)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);

      // 粗糙度：抛光雪瓷较滑，星月下呈现湿润微光
      const rv = isLight ? 72 + Math.floor(rng() * 34) : 88 + Math.floor(rng() * 38);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  // 局部微潮夜露光泽斑
  for (let i = 0; i < 8; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 36 + rng() * 68;
    const rg = rctx.createRadialGradient(px, py, 4, px, py, pr);
    rg.addColorStop(0, 'rgba(28, 28, 28, 0.85)');
    rg.addColorStop(1, 'rgba(120, 120, 120, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = tracker.tex(new THREE.CanvasTexture(colCanvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 2.5);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughCanvas));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(10, 2.5);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/** 中央观星罗盘星芒地徽贴图 */
function createCompassMedallionTexture(THREE, tracker) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, sz, sz);
  // 外圈雪瓷金环
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
  bg.addColorStop(0, 'rgba(30, 58, 138, 0.72)');
  bg.addColorStop(0.55, 'rgba(59, 130, 246, 0.34)');
  bg.addColorStop(0.84, 'rgba(226, 238, 252, 0.45)');
  bg.addColorStop(1, 'rgba(226, 238, 252, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 242, 0, Math.PI * 2);
  ctx.fill();

  // 双层香槟金刻度圆环
  ctx.strokeStyle = '#e7c677';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 218, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 192, 0, Math.PI * 2);
  ctx.stroke();

  // 36 道星象角度刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 3 === 0 ? 182 : 196;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 216, cy + Math.sin(a) * 216);
    ctx.stroke();
  }

  // 八芒星罗盘指针
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 182 : 126;
    const wid = i % 2 === 0 ? 22 : 15;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#f4d98d' : '#93c5fd';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(wid, 0);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#c39742' : '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-wid, 0);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 中心明月银辉核
  const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 32);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.55, '#bae6fd');
  cg.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d98a';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 萤光花粉与星芒微粒柔光精灵贴图 */
function createStarPollenTexture(THREE, tracker) {
  const sz = 128;
  const cx = 64;
  const cy = 64;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 60);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(204,238,255,0.92)');
  g.addColorStop(0.55, 'rgba(125,211,252,0.34)');
  g.addColorStop(1, 'rgba(96,165,250,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 十字纤细星芒
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, 12); ctx.lineTo(cx, 116);
  ctx.moveTo(12, cy); ctx.lineTo(116, cy);
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 羊皮纸古星图卷轴贴图 */
function createStarChartTexture(THREE, tracker) {
  const w = 256;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f4ead2');
  g.addColorStop(0.5, '#ead9b3');
  g.addColorStop(1, '#dcc492');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // 星图天球投影圈
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(w * 0.36, h * 0.5, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.5, 42, 0, Math.PI * 2);
  ctx.stroke();

  // 星座连线与金点
  const pts = [
    [66, 74], [92, 62], [116, 86], [98, 114], [74, 122],
    [156, 78], [178, 92], [198, 72], [184, 116],
  ];
  ctx.strokeStyle = 'rgba(30, 64, 175, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
  }
  for (let i = 5; i < 8; i++) {
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
  }
  ctx.stroke();

  for (const [px, py] of pts) {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_balcony';

  const rng = makeRng(88421);

  // 安全 PBR 纹理克隆与通道获取（可选链防空，兼容所有运行模式）
  function cloneRepeatTex(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function safePbr(kind, rx = 1, ry = 1) {
    try {
      const pack = worldTex?.pbrMaps?.(kind);
      const rawNormal = pack?.normalMap ?? worldTex?.normals?.[kind] ?? null;
      const rawBump = pack?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
      const rawRough = pack?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
      const useTex = (tex) => {
        if (!tex) return null;
        return (rx !== 1 || ry !== 1) ? cloneRepeatTex(tex, rx, ry) : tex;
      };
      return {
        normalMap: useTex(rawNormal),
        bumpMap: useTex(rawBump),
        roughnessMap: useTex(rawRough),
      };
    } catch (_) {
      return { normalMap: null, bumpMap: null, roughnessMap: null };
    }
  }

  // 共享核心材质库（全壁挂安全 PBR：雪瓷大理石、浅青隅石、香槟金、抛光黄铜、锻铁、胡桃木）
  const tileTex = createBalconyTileTextures(THREE, tracker);
  const compassTex = createCompassMedallionTexture(THREE, tracker);
  const pollenTex = createStarPollenTexture(THREE, tracker);
  const starChartTex = createStarChartTexture(THREE, tracker);
  const marbleRef = texLib?.marble || {};
  const marblePbr = safePbr('marble', 2, 2);
  const ashlarPbr = safePbr('ashlar', 3, 2);
  const quoinPbr = safePbr('ashlar', 1.4, 1.4);
  const walnutPbr = safePbr('walnut', 2, 2);
  const ironPbr = safePbr('iron', 2, 2);

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    map: marbleRef.map || null,
    normalMap: marbleRef.normalMap || marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: marbleRef.roughnessMap || marblePbr.roughnessMap,
    roughness: 0.38,
    metalness: 0.07,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4e0ef,
    normalMap: ashlarPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: ashlarPbr.roughnessMap,
    roughness: 0.50,
    metalness: 0.08,
  }));
  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe7f6,
    normalMap: quoinPbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: quoinPbr.roughnessMap,
    roughness: 0.48,
    metalness: 0.07,
  }));
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea0b8,
    map: worldTex?.stoneWall?.('porcelain') || null,
    normalMap: ashlarPbr.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: ashlarPbr.roughnessMap,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const slateTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263b5e,
    normalMap: quoinPbr.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.52,
    metalness: 0.16,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c373,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.005,
    roughness: 0.26,
    metalness: 0.88,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.006,
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.22,
    metalness: 0.92,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2533,
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.38,
    metalness: 0.84,
  }));
  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3ecf7,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.008,
    roughness: 0.36,
    metalness: 0.52,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2e1e,
    map: worldTex?.woodPlanks?.('dark')?.map || null,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2553a8,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f0f8,
    roughness: 0.16,
    metalness: 0.94,
  }));

  // ==========================================================================
  // 阶段 1：精制 — 高空雪瓷石雕大露台、挑檐托拱、宝瓶石栏与双出口实体建筑
  // ==========================================================================

  // 1.1 主露台棋盘格雪瓷地砖平台（x: -16.2..16.2, z: -3.3..4.2）
  const deckGeo = tracker.geo(new THREE.BoxGeometry(32.4, 0.38, 7.5));
  const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    map: tileTex.map,
    roughnessMap: tileTex.roughnessMap,
    roughness: 0.42,
    metalness: 0.1,
  }));
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.19, 0.45);
  deckMesh.receiveShadow = true;
  root.add(deckMesh);

  // 中央观星罗盘星芒地徽
  const medallionMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: compassTex,
    transparent: true,
    roughness: 0.28,
    metalness: 0.35,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    depthWrite: false,
  }));
  const medallion = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 4.4)), medallionMat);
  medallion.rotation.x = -Math.PI * 0.5;
  medallion.position.set(0, 0.012, 0.15);
  root.add(medallion);

  // 厚重古典挑檐线脚、齿饰带与金线压条（营造悬空高台大理石层次）
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.24, 0.62)), porcelainMat);
  corniceBack.position.set(0, -0.12, -3.44);
  const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.9, 0.16, 0.56)), quoinStoneMat);
  corniceMid.position.set(0, -0.32, -3.38);
  const corniceSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.5, 0.32, 0.50)), trimStoneMat);
  corniceSub.position.set(0, -0.56, -3.32);
  const goldTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.9, 0.055, 0.08)), goldMat);
  goldTrimBack.position.set(0, -0.02, -3.76);
  root.add(corniceBack, corniceMid, corniceSub, goldTrimBack);

  // 挑檐底部 64 枚古典石雕齿饰（InstancedMesh）
  const deckDentilGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.18, 0.24));
  const deckDentilInst = new THREE.InstancedMesh(deckDentilGeo, porcelainMat, 64);
  const ddDummy = new THREE.Object3D();
  for (let di = 0; di < 64; di++) {
    ddDummy.position.set(-15.75 + di * 0.50, -0.32, -3.68);
    ddDummy.rotation.set(0, 0, 0);
    ddDummy.scale.set(1, 1, 1);
    ddDummy.updateMatrix();
    deckDentilInst.setMatrixAt(di, ddDummy.matrix);
  }
  deckDentilInst.instanceMatrix.needsUpdate = true;
  root.add(deckDentilInst);

  // 前缘低矮收边石线（不遮镜头）
  const corniceFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.0, 0.28, 0.42)), trimStoneMat);
  corniceFront.position.set(0, -0.14, 4.25);
  root.add(corniceFront);

  // 露台下方二楼公爵府宏伟外墙、石材隅石与卷草石牛腿托拱（z ≈ -3.45, y = -0.6..-7.4）
  const lowerWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.0, 6.8, 7.1)), darkStoneMat);
  lowerWall.position.set(0, -3.9, 0.35);
  root.add(lowerWall);

  // 雕花 S 卷草石牛腿托座（ExtrudeGeometry）
  const stoneCorbelShape = new THREE.Shape();
  stoneCorbelShape.moveTo(0, 0);
  stoneCorbelShape.lineTo(0.86, 0);
  stoneCorbelShape.lineTo(0.86, -0.22);
  stoneCorbelShape.bezierCurveTo(0.76, -0.45, 0.58, -0.68, 0.44, -1.02);
  stoneCorbelShape.bezierCurveTo(0.32, -1.28, 0.22, -1.48, 0.08, -1.55);
  stoneCorbelShape.lineTo(0, -1.55);
  stoneCorbelShape.closePath();
  const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(stoneCorbelShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  corbelGeo.translate(0, 0, -0.24);
  const corbelArchGeo = tracker.geo(new THREE.TorusGeometry(1.75, 0.17, 10, 22, Math.PI));
  for (let cx = -14; cx <= 14; cx += 4) {
    const corbel = new THREE.Mesh(corbelGeo, porcelainMat);
    corbel.rotation.y = Math.PI * 0.5;
    corbel.position.set(cx, -0.58, -3.18);
    root.add(corbel);
    if (cx < 14) {
      const arch = new THREE.Mesh(corbelArchGeo, quoinStoneMat);
      arch.position.set(cx + 2, -1.88, -3.50);
      root.add(arch);
    }
  }

  // 1.2 精美古典大理石宝瓶栏杆系统（高精 LatheGeometry balusters + ExtrudeGeometry 倒角石扶手压顶 + 转角石瓮柱墩）
  const balusterPoints = [
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.118, 0.06),
    new THREE.Vector2(0.095, 0.095),
    new THREE.Vector2(0.068, 0.145),
    new THREE.Vector2(0.056, 0.205),
    new THREE.Vector2(0.084, 0.275),
    new THREE.Vector2(0.116, 0.365),
    new THREE.Vector2(0.122, 0.445),
    new THREE.Vector2(0.106, 0.53),
    new THREE.Vector2(0.072, 0.61),
    new THREE.Vector2(0.052, 0.675),
    new THREE.Vector2(0.064, 0.71),
    new THREE.Vector2(0.054, 0.745),
    new THREE.Vector2(0.088, 0.795),
    new THREE.Vector2(0.112, 0.835),
    new THREE.Vector2(0.112, 0.88),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterPoints, 18));

  // 收集后沿与左右翼所有宝瓶柱坐标
  const balusterPositions = [];
  const pierXs = [-15.6, -12, -8, -4, 0, 4, 8, 12, 15.6];
  for (let seg = 0; seg < pierXs.length - 1; seg++) {
    const x0 = pierXs[seg] + 0.54;
    const x1 = pierXs[seg + 1] - 0.54;
    const count = Math.max(5, Math.floor((x1 - x0) / 0.40));
    for (let i = 0; i <= count; i++) {
      const bx = x0 + (i / count) * (x1 - x0);
      balusterPositions.push([bx, 0.14, -3.1]);
    }
  }
  // 左右翼前端局部栏杆（位于出口门前侧之外，z = -2.6..-1.1）
  [-15.6, 15.6].forEach((sx) => {
    for (let bz = -2.55; bz <= -1.25; bz += 0.39) {
      balusterPositions.push([sx, 0.14, bz]);
    }
  });

  const balusterInst = new THREE.InstancedMesh(balusterGeo, porcelainMat, balusterPositions.length);
  const dummy = new THREE.Object3D();
  balusterPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(idx, dummy.matrix);
  });
  balusterInst.instanceMatrix.needsUpdate = true;
  balusterInst.castShadow = true;
  balusterInst.receiveShadow = true;
  root.add(balusterInst);

  // 倒角古典石扶手压顶与梯形底槛截面（ExtrudeGeometry）
  const copingShape = new THREE.Shape();
  copingShape.moveTo(-0.20, 0.0);
  copingShape.lineTo(0.20, 0.0);
  copingShape.lineTo(0.23, 0.035);
  copingShape.lineTo(0.23, 0.095);
  copingShape.lineTo(0.18, 0.145);
  copingShape.lineTo(0.11, 0.165);
  copingShape.lineTo(-0.11, 0.165);
  copingShape.lineTo(-0.18, 0.145);
  copingShape.lineTo(-0.23, 0.095);
  copingShape.lineTo(-0.23, 0.035);
  copingShape.closePath();

  const backCopingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 31.8,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  backCopingGeo.rotateY(Math.PI * 0.5);
  backCopingGeo.translate(-15.9, 0, 0);

  const sideCopingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 2.25,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  sideCopingGeo.translate(0, 0, -1.125);

  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-0.21, 0.0);
  plinthShape.lineTo(0.21, 0.0);
  plinthShape.lineTo(0.21, 0.10);
  plinthShape.lineTo(0.16, 0.16);
  plinthShape.lineTo(-0.16, 0.16);
  plinthShape.lineTo(-0.21, 0.10);
  plinthShape.closePath();
  const backPlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, { depth: 31.6, bevelEnabled: false }));
  backPlinthGeo.rotateY(Math.PI * 0.5);
  backPlinthGeo.translate(-15.8, 0, 0);
  const sidePlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, { depth: 2.25, bevelEnabled: false }));
  sidePlinthGeo.translate(0, 0, -1.125);

  const plinthBack = new THREE.Mesh(backPlinthGeo, trimStoneMat);
  plinthBack.position.set(0, 0.0, -3.1);
  const railBack = new THREE.Mesh(backCopingGeo, porcelainMat);
  railBack.position.set(0, 0.99, -3.1);
  railBack.castShadow = true;
  const railTopCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.7, 0.028, 0.14)), goldMat);
  railTopCap.position.set(0, 1.164, -3.1);
  root.add(plinthBack, railBack, railTopCap);

  [-15.6, 15.6].forEach((sx) => {
    const sidePlinth = new THREE.Mesh(sidePlinthGeo, trimStoneMat);
    sidePlinth.position.set(sx, 0.0, -2.0);
    const sideRail = new THREE.Mesh(sideCopingGeo, porcelainMat);
    sideRail.position.set(sx, 0.99, -2.0);
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.028, 2.22)), goldMat);
    sideGold.position.set(sx, 1.164, -2.0);
    root.add(sidePlinth, sideRail, sideGold);
  });

  // 雕花浮雕方柱墩 + 古典车削美第奇石瓮（LatheGeometry + 双弯耳）/ 雕花雪瓷柱顶球
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.18, 0.68));
  const pierBodyGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.94, 0.56));
  const pierPanelGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.64, 0.60));
  const pierPanelSideGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.64, 0.38));
  const pierNeckGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.08, 0.62));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.12, 0.72));

  // 古典美第奇大理石花瓮轮廓（LatheGeometry 20 段平滑车削）
  const mediciUrnProfile = [
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.19, 0.045),
    new THREE.Vector2(0.13, 0.08),
    new THREE.Vector2(0.082, 0.14),
    new THREE.Vector2(0.095, 0.18),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.265, 0.33),
    new THREE.Vector2(0.255, 0.43),
    new THREE.Vector2(0.225, 0.51),
    new THREE.Vector2(0.295, 0.565),
    new THREE.Vector2(0.315, 0.60),
    new THREE.Vector2(0.265, 0.605),
    new THREE.Vector2(0.225, 0.52),
  ];
  const urnBowlGeo = tracker.geo(new THREE.LatheGeometry(mediciUrnProfile, 20));
  const urnHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.52, 0),
    new THREE.Vector3(0.35, 0.49, 0),
    new THREE.Vector3(0.34, 0.34, 0),
    new THREE.Vector3(0.22, 0.26, 0),
  ]);
  const urnHandleGeo = tracker.geo(new THREE.TubeGeometry(urnHandleCurve, 14, 0.022, 8, false));

  // 古典车削石球顶饰底座（LatheGeometry）
  const finialBaseProfile = [
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.20, 0.05),
    new THREE.Vector2(0.13, 0.10),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.135, 0.21),
  ];
  const finialBaseGeo = tracker.geo(new THREE.LatheGeometry(finialBaseProfile, 16));
  const orbGeo = tracker.geo(new THREE.SphereGeometry(0.215, 18, 14));

  const roseBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.45,
    roughness: 0.45,
  }));
  const roseWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.38,
    roughness: 0.42,
  }));
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x164e3a,
    roughness: 0.68,
    metalness: 0.05,
  }));
  const roseGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));

  function buildRoseCluster(parent, cx, cy, cz, count = 6, spread = 0.24) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rng() * 0.5;
      const r = spread * (0.35 + rng() * 0.65);
      const leaf = new THREE.Mesh(roseGeo, vineLeafMat);
      leaf.position.set(cx + Math.cos(a) * r, cy - 0.04, cz + Math.sin(a) * r);
      leaf.scale.set(1.25, 0.65, 1.25);
      parent.add(leaf);

      const blossom = new THREE.Mesh(roseGeo, i % 2 === 0 ? roseBlueMat : roseWhiteMat);
      blossom.position.set(cx + Math.cos(a) * r * 0.85, cy + 0.05 + rng() * 0.1, cz + Math.sin(a) * r * 0.85);
      blossom.scale.setScalar(0.75 + rng() * 0.45);
      parent.add(blossom);
    }
  }

  pierXs.forEach((px, idx) => {
    const isCorner = idx === 0 || idx === pierXs.length - 1;
    const pScale = isCorner ? 1.12 : 1.0;
    const pierG = new THREE.Group();
    pierG.position.set(px, 0, -3.1);

    const pBase = new THREE.Mesh(pierBaseGeo, trimStoneMat);
    pBase.position.y = 0.09;
    pBase.scale.set(pScale, 1, pScale);
    const pier = new THREE.Mesh(pierBodyGeo, porcelainMat);
    pier.position.y = 0.65;
    pier.scale.set(pScale, 1, pScale);
    pier.castShadow = true;
    const panelF = new THREE.Mesh(pierPanelGeo, quoinStoneMat);
    panelF.position.y = 0.65;
    panelF.scale.set(pScale, 1, pScale);
    const panelS = new THREE.Mesh(pierPanelSideGeo, quoinStoneMat);
    panelS.position.y = 0.65;
    panelS.scale.set(pScale, 1, pScale);
    const pNeck = new THREE.Mesh(pierNeckGeo, goldMat);
    pNeck.position.y = 1.13;
    pNeck.scale.set(pScale, 1, pScale);
    const cap = new THREE.Mesh(pierCapGeo, porcelainMat);
    cap.position.y = 1.22;
    cap.scale.set(pScale, 1, pScale);
    pierG.add(pBase, pier, panelF, panelS, pNeck, cap);
    root.add(pierG);

    if (idx % 2 === 0) {
      // 古典雪瓷美第奇石瓮（含双侧卷耳与金环）+ 蓝白月季簇
      const urnG = new THREE.Group();
      urnG.position.set(px, 1.28, -3.1);
      if (isCorner) urnG.scale.setScalar(1.12);
      const urn = new THREE.Mesh(urnBowlGeo, porcelainMat);
      const urnRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 8, 22)), goldMat);
      urnRing.rotation.x = Math.PI * 0.5;
      urnRing.position.y = 0.34;
      const handleL = new THREE.Mesh(urnHandleGeo, trimStoneMat);
      const handleR = new THREE.Mesh(urnHandleGeo, trimStoneMat);
      handleR.rotation.y = Math.PI;
      urnG.add(urn, urnRing, handleL, handleR);
      root.add(urnG);
      buildRoseCluster(root, px, 1.88, -3.1, 7, 0.24);
    } else {
      // 古典车削底座 + 鎏金腰环雪瓷石球
      const neck = new THREE.Mesh(finialBaseGeo, trimStoneMat);
      neck.position.set(px, 1.28, -3.1);
      const orb = new THREE.Mesh(orbGeo, porcelainMat);
      orb.position.set(px, 1.66, -3.1);
      const orbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 8, 22)), goldMat);
      orbRing.rotation.x = Math.PI * 0.5;
      orbRing.position.set(px, 1.66, -3.1);
      const orbApex = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.06, 0)), goldMat);
      orbApex.position.set(px, 1.91, -3.1);
      root.add(neck, orb, orbRing, orbApex);
    }
  });

  // ==========================================================================
  // 宅邸双翼外立面精雕建筑套件：石材隅石（Quoins）、深凹哥特窗套、古典齿饰檐口线脚
  // ==========================================================================
  const quoinLongGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.34, 0.16));
  const quoinShortGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.34, 0.16));
  const facadeDentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.26));
  const recessedGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffca74),
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.12,
  }));

  // 共享深凹哥特尖拱窗套（ExtrudeGeometry 阶梯倒角石框 + 挑出窗台牛腿 + 窗棂与四叶草花格）
  const winSurroundShape = new THREE.Shape();
  winSurroundShape.moveTo(-0.74, 0);
  winSurroundShape.lineTo(-0.74, 2.05);
  winSurroundShape.quadraticCurveTo(-0.72, 2.75, 0, 3.08);
  winSurroundShape.quadraticCurveTo(0.72, 2.75, 0.74, 2.05);
  winSurroundShape.lineTo(0.74, 0);
  winSurroundShape.lineTo(0.48, 0);
  winSurroundShape.lineTo(0.48, 2.00);
  winSurroundShape.quadraticCurveTo(0.46, 2.54, 0, 2.78);
  winSurroundShape.quadraticCurveTo(-0.46, 2.54, -0.48, 2.00);
  winSurroundShape.lineTo(-0.48, 0);
  winSurroundShape.closePath();
  const winSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(winSurroundShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  winSurroundGeo.translate(0, 0, -0.22);

  function addManorFacadeDetails(parentGate, wallWidth = 7.4) {
    const halfW = wallWidth * 0.5;
    // 1. 两侧转角凹凸交错石材隅石（Rusticated Ashlar Quoins，14 层）
    [-halfW + 0.04, halfW - 0.04].forEach((qx) => {
      const sign = qx < 0 ? 1 : -1;
      for (let row = 0; row < 14; row++) {
        const isLong = row % 2 === 0;
        const w = isLong ? 0.56 : 0.36;
        const block = new THREE.Mesh(isLong ? quoinLongGeo : quoinShortGeo, quoinStoneMat);
        block.position.set(qx + sign * (w * 0.5 - 0.06), 0.24 + row * 0.38, 0.06);
        parentGate.add(block);
      }
    });

    // 2. 门廊左右两侧深凹哥特尖拱窗套（x = ±2.45, y = 1.38）
    [-2.45, 2.45].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 1.38, 0.04);

      const surround = new THREE.Mesh(winSurroundGeo, porcelainMat);
      // 深凹窗台、双小牛腿与拱心饰石
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.16, 0.62)), quoinStoneMat);
      sill.position.set(0, -0.06, 0.12);
      [-0.58, 0.58].forEach((cx) => {
        const sc = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.38)), trimStoneMat);
        sc.position.set(cx, -0.24, 0.10);
        wg.add(sc);
      });
      const winKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.34, 0.52)), quoinStoneMat);
      winKey.position.set(0, 2.94, 0.05);

      // 深凹 0.18m 的暖烛哥特彩玻窗面 + 石窗棂 + 顶部四叶草圆窗花
      const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 2.55)), recessedGlassMat);
      glassPane.position.set(0, 1.30, -0.14);
      const mullion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.28, 8)), porcelainMat);
      mullion.position.set(0, 1.15, -0.04);
      const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.065, 0.10)), porcelainMat);
      transom.position.set(0, 1.98, -0.04);
      const oculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.035, 8, 20)), porcelainMat);
      oculus.position.set(0, 2.34, -0.02);

      wg.add(surround, sill, winKey, glassPane, mullion, transom, oculus);
      parentGate.add(wg);
    });

    // 3. 顶部多层古典檐口线脚（额枋 + 雕花檐壁 + 齿饰托块 + 挑出倒角檐冠 + 蓝灰石板女儿墙）
    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.3, 0.22, 0.96)), trimStoneMat);
    architrave.position.set(0, 5.56, 0.06);
    const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.2, 0.38, 0.88)), quoinStoneMat);
    frieze.position.set(0, 5.84, 0.04);
    const goldFriezeLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.34, 0.055, 0.98)), goldMat);
    goldFriezeLine.position.set(0, 5.66, 0.08);
    const corona = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.65, 0.24, 1.24)), porcelainMat);
    corona.position.set(0, 6.18, 0.16);
    const parapet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.4, 0.42, 0.82)), slateTrimMat);
    parapet.position.set(0, 6.50, -0.02);
    parentGate.add(architrave, frieze, goldFriezeLine, corona, parapet);

    // 檐口下排密布雕刻齿饰（Dentil Molding）
    for (let dx = -halfW + 0.25; dx <= halfW - 0.25; dx += 0.42) {
      const dent = new THREE.Mesh(facadeDentilGeo, porcelainMat);
      dent.position.set(dx, 6.02, 0.48);
      parentGate.add(dent);
    }
  }

  // 1.3 左出口实体建筑：公爵府雪瓷石雕拱廊侧门（通往 hallway，位于 x = -15.5, z = 0.6）
  const hallwayGate = new THREE.Group();
  hallwayGate.position.set(-15.5, 0, 0.6);
  hallwayGate.rotation.y = Math.PI * 0.5;
  root.add(hallwayGate);

  const hwWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.4, 6.0, 0.72)), porcelainMat);
  hwWall.position.set(0, 3.0, -0.36);
  hallwayGate.add(hwWall);
  addManorFacadeDetails(hallwayGate, 7.4);

  // 门洞凹槽与暖烛内景发光屏
  const hwGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 1.45,
    roughness: 0.25,
  }));
  const hwInner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.05, 3.6)), hwGlowMat);
  hwInner.position.set(0, 1.85, 0.02);
  hallwayGate.add(hwInner);

  // 半掩深蓝胡桃木雕花双门
  const doorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243452,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.54,
    metalness: 0.14,
  }));
  const hwDoorL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 3.45, 0.12)), doorWoodMat);
  hwDoorL.position.set(-0.92, 1.78, 0.36);
  hwDoorL.rotation.y = 0.75;
  const hwDoorR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 3.45, 0.12)), doorWoodMat);
  hwDoorR.position.set(0.92, 1.78, 0.36);
  hwDoorR.rotation.y = -0.68;
  hallwayGate.add(hwDoorL, hwDoorR);

  // 双侧罗马雪瓷门柱与圆拱门楣
  [-1.35, 1.35].forEach((px) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 3.9, 16)), porcelainMat);
    col.position.set(px, 1.95, 0.22);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.28, 0.64)), quoinStoneMat);
    cap.position.set(px, 3.98, 0.22);
    hallwayGate.add(col, cap);
  });
  const hwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.35, 0.22, 10, 24, Math.PI)), porcelainMat);
  hwArch.position.set(0, 3.95, 0.22);
  const hwPediment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.5, 0.30, 0.92)), porcelainMat);
  hwPediment.position.set(0, 5.42, 0.16);
  const hwCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
  hwCrest.position.set(0, 5.26, 0.44);
  const hwStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.14, 0.88)), trimStoneMat);
  hwStep.position.set(0, 0.07, 0.44);
  hallwayGate.add(hwArch, hwPediment, hwCrest, hwStep);

  const hwLight = new THREE.PointLight(0xffbd66, 3.4, 12, 1.6);
  hwLight.position.set(0, 2.5, 1.15);
  hallwayGate.add(hwLight);

  const hwShaft = H.createVolumetricShaft(tracker, {
    topR: 0.65, botR: 1.95, height: 6.2, color: 0xffd18c, opacity: 0.16,
  });
  hwShaft.mesh.position.set(0, 1.4, 2.1);
  hwShaft.mesh.rotation.set(1.02, 0, 0);
  hallwayGate.add(hwShaft.mesh);

  // 1.4 右出口实体建筑：精致落地雕花彩窗高门（通往 study，位于 x = 15.5, z = 0.6）
  const studyGate = new THREE.Group();
  studyGate.position.set(15.5, 0, 0.6);
  studyGate.rotation.y = -Math.PI * 0.5;
  root.add(studyGate);

  const stWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.4, 6.0, 0.72)), porcelainMat);
  stWall.position.set(0, 3.0, -0.36);
  studyGate.add(stWall);
  addManorFacadeDetails(studyGate, 7.4);

  // 落地彩窗玻璃高门 + 暖金书灯透光层
  const studyPaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffc970),
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.12,
  }));
  const stGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 4.1)), studyPaneMat);
  stGlass.position.set(0, 2.15, 0.04);
  studyGate.add(stGlass);

  // 半圆星夜彩玻门头
  const stFanlightMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.stainedGlass?.('starry') || null,
    emissiveMap: worldTex?.stainedGlass?.('starry') || null,
    emissive: new THREE.Color(0xffe0a0),
    emissiveIntensity: 1.15,
    roughness: 0.18,
  }));
  const stFanlight = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.12, 24, 0, Math.PI)), stFanlightMat);
  stFanlight.position.set(0, 4.2, 0.05);
  studyGate.add(stFanlight);

  // 精致白色法式雕花门棂格 + 黄铜门把手
  const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 4.15, 0.16)), porcelainMat);
  mullionV.position.set(0, 2.15, 0.1);
  studyGate.add(mullionV);
  [1.05, 2.15, 3.25, 4.2].forEach((my) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.09, 0.16)), porcelainMat);
    bar.position.set(0, my, 0.1);
    studyGate.add(bar);
  });
  [-0.18, 0.18].forEach((hx) => {
    const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8)), brassMat);
    handle.position.set(hx, 1.38, 0.22);
    studyGate.add(handle);
  });

  // 落地高门双石柱、拱冠与雕花雨篷
  [-1.36, 1.36].forEach((px) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 4.4, 0.56)), porcelainMat);
    jamb.position.set(px, 2.2, 0.14);
    studyGate.add(jamb);
  });
  const stArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.20, 10, 24, Math.PI)), porcelainMat);
  stArch.position.set(0, 4.22, 0.18);
  const stCanopy = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 0.22, 1.15)), trimStoneMat);
  stCanopy.position.set(0, 5.44, 0.34);
  const stStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.14, 0.88)), trimStoneMat);
  stStep.position.set(0, 0.07, 0.44);
  studyGate.add(stArch, stCanopy, stStep);

  const stLight = new THREE.PointLight(0xffcb74, 3.2, 12, 1.6);
  stLight.position.set(0, 2.6, 1.15);
  studyGate.add(stLight);

  // 通过 H.buildPortalsFromMeta 绑定与 world-map-registry.js 严格一致的双出口
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      hallway: { x: -13.2, z: 0.6, spawnX: -11.4, spawnZ: 0.7, radius: 2.2, color: 0xffcf7d },
      study: { x: 13.2, z: 0.6, spawnX: 11.4, spawnZ: 0.7, radius: 2.2, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );

  // ==========================================================================
  // 阶段 2：再精细化 — 三座星藤石拱门、水晶风铃、黄铜天文望远镜、铸铁茶桌与远方全景世界
  // ==========================================================================

  // 2.1 三座缠绕夜光星藤与蓝白月季的雪瓷双柱圆拱门（露天无顶棚，开阔赏月）
  const starBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 1.55,
    roughness: 0.25,
  }));
  const starBloomGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  const vineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4336,
    roughness: 0.84,
  }));

  const archBloomMeshes = [];
  const archSpecs = [
    { x: 0.0, span: 4.8, colH: 4.35, z: -2.88 },
    { x: -8.4, span: 3.7, colH: 3.85, z: -2.88 },
    { x: 8.4, span: 3.7, colH: 3.85, z: -2.88 },
  ];

  archSpecs.forEach((sp, archIdx) => {
    const ag = new THREE.Group();
    ag.position.set(sp.x, 0, sp.z);
    root.add(ag);

    const halfSpan = sp.span * 0.5;
    // 左右双柱结构
    [-halfSpan, halfSpan].forEach((sideX) => {
      // 基座方台
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.76)), trimStoneMat);
      plinth.position.set(sideX, 0.21, 0);
      ag.add(plinth);
      // 孪生细柱（前后成对，打造优雅通透古典气质）
      [-0.17, 0.17].forEach((dz) => {
        const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.165, sp.colH, 12)), porcelainMat);
        col.position.set(sideX, 0.42 + sp.colH * 0.5, dz);
        col.castShadow = true;
        ag.add(col);
      });
      // 柱头与金线颈环
      const capital = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.26, 0.76)), porcelainMat);
      capital.position.set(sideX, 0.42 + sp.colH + 0.12, 0);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.70)), goldMat);
      collar.position.set(sideX, 0.42 + sp.colH - 0.04, 0);
      ag.add(capital, collar);

      // 螺旋缠绕柱身的 3D 星藤蔓
      const vinePts = [];
      const turns = 2.6;
      for (let k = 0; k <= 18; k++) {
        const t = k / 18;
        const ang = t * Math.PI * 2 * turns + (sideX > 0 ? Math.PI : 0);
        vinePts.push(new THREE.Vector3(
          sideX + Math.cos(ang) * 0.24,
          0.35 + t * (sp.colH + 0.2),
          Math.sin(ang) * 0.28
        ));
      }
      const vineCurve = new THREE.CatmullRomCurve3(vinePts);
      const vineMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 28, 0.038, 6, false)), vineBarkMat);
      ag.add(vineMesh);

      // 沿藤蔓点缀夜光星藤花与蓝白月季
      for (let k = 2; k <= 17; k += 2) {
        const pt = vinePts[k];
        const lf = new THREE.Mesh(roseGeo, vineLeafMat);
        lf.position.copy(pt).add(new THREE.Vector3((rng() - 0.5) * 0.14, 0, (rng() - 0.5) * 0.14));
        lf.scale.set(1.2, 0.55, 1.2);
        ag.add(lf);

        const fl = new THREE.Mesh(
          tracker.geo(new THREE.OctahedronGeometry(0.085, 0)),
          (k + archIdx) % 3 === 0 ? starBloomGoldMat : starBloomMat
        );
        fl.position.copy(pt).add(new THREE.Vector3((rng() - 0.5) * 0.12, 0.04, 0.08));
        ag.add(fl);
        archBloomMeshes.push(fl);
      }
    });

    // 优雅双肋半圆拱券 + 拱心星纹石
    const archY = 0.42 + sp.colH + 0.16;
    const archMain = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan, 0.21, 10, 32, Math.PI)),
      porcelainMat
    );
    archMain.position.set(0, archY, 0);
    archMain.castShadow = true;
    const archTrim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan - 0.16, 0.055, 8, 28, Math.PI)),
      goldMat
    );
    archTrim.position.set(0, archY, 0.14);
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.56, 0.56)), porcelainMat);
    keystone.position.set(0, archY + halfSpan, 0.02);
    const keyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), starBloomMat);
    keyGem.position.set(0, archY + halfSpan, 0.34);
    ag.add(archMain, archTrim, keystone, keyGem);
    archBloomMeshes.push(keyGem);

    // 沿拱券外缘螺旋攀附的星藤花环与垂藤
    const archVinePts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const a = Math.PI * t;
      const rOff = halfSpan + 0.18 + Math.sin(t * Math.PI * 5) * 0.08;
      archVinePts.push(new THREE.Vector3(
        Math.cos(a) * rOff,
        archY + Math.sin(a) * rOff,
        Math.cos(t * Math.PI * 6) * 0.22
      ));
    }
    const archVineCurve = new THREE.CatmullRomCurve3(archVinePts);
    const archVineMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archVineCurve, 32, 0.04, 6, false)), vineBarkMat);
    ag.add(archVineMesh);

    for (let k = 1; k < archVinePts.length - 1; k += 2) {
      const p = archVinePts[k];
      buildRoseCluster(ag, p.x, p.y, p.z + 0.05, 3, 0.18);
      const starFl = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 0)), starBloomMat);
      starFl.position.set(p.x, p.y - 0.08, p.z + 0.16);
      ag.add(starFl);
      archBloomMeshes.push(starFl);
    }
  });

  // 2.2 两串垂吊星藤水晶风铃（悬于中央主拱左右拱腹）
  const chimeAssemblies = [];
  const chimeRingGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 20));
  const chimeStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  function buildCrystalWindChime(cx, cy, cz, phaseSeed) {
    const pivot = new THREE.Group();
    pivot.position.set(cx, cy, cz);
    root.add(pivot);

    // 悬挂银链与冠环（自拱腹内缘垂落 1.42m 至最佳观赏视高）
    const topAnchor = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), goldMat);
    const topChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 1.42, 6)), silverMat);
    topChain.position.y = -0.71;
    const crown = new THREE.Mesh(chimeRingGeo, silverMat);
    crown.rotation.x = Math.PI * 0.5;
    crown.position.y = -1.44;
    pivot.add(topAnchor, topChain, crown);

    // 环绕 6 根长短递进的冰蓝水晶音管
    const tubes = [];
    const tubeLengths = [0.62, 0.74, 0.88, 0.96, 0.80, 0.68];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const len = tubeLengths[i];
      const tubePivot = new THREE.Group();
      tubePivot.position.set(Math.cos(a) * 0.23, -1.46, Math.sin(a) * 0.23);

      const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4)), silverMat);
      cord.position.y = -0.08;
      const tMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xcbeeff,
        emissive: new THREE.Color(i % 2 === 0 ? 0x60a5fa : 0xe0f2fe),
        emissiveIntensity: 0.48,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      }));
      const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, len, 8)), tMat);
      tube.position.y = -0.16 - len * 0.5;
      tubePivot.add(cord, tube);
      pivot.add(tubePivot);
      tubes.push({ pivot: tubePivot, mat: tMat, idx: i, basePhase: phaseSeed + i * 0.85 });
    }

    // 中央八芒星坠片与柔光光环
    const centerCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 1.35, 5)), silverMat);
    centerCord.position.y = -2.11;
    const starMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fcff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 1.25,
      roughness: 0.15,
      metalness: 0.6,
    }));
    const starPendant = new THREE.Mesh(chimeStarGeo, starMat);
    starPendant.position.y = -2.82;
    starPendant.scale.set(1.0, 1.5, 0.45);
    pivot.add(centerCord, starPendant);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -2.18;
    halo.scale.set(1.85, 1.85, 1);
    pivot.add(halo);

    chimeAssemblies.push({ pivot, tubes, starPendant, starMat, haloMat, phaseSeed });
  }

  // 精确铆接在中央主拱内腹左右两侧（archY 4.93 + sqrt(2.4^2 - 1.55^2) - 0.18 ≈ 6.58）
  buildCrystalWindChime(-1.55, 6.58, -2.76, 0.0);
  buildCrystalWindChime(1.55, 6.58, -2.76, 2.3);

  // 2.3 核心道具 1 · 精雕双联木脚赤道仪黄铜星象望远镜（带齿纹双侧调焦轮，x = -3.8, z = -1.95）
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(-3.8, 0, -1.95);
  root.add(telescopeGroup);

  // 精雕车削云台底座（LatheGeometry）+ 辐条黄铜目镜托盘（含 3 只备用铜目镜）
  const hubProfile = [
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.27, 0.045),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.24, 0.15),
    new THREE.Vector2(0.21, 0.21),
  ];
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(hubProfile, 20)), brassMat);
  tripodHub.position.y = 1.38;

  const trayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 24)), brassMat);
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.y = 0.72;
  const tripodTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.31, 0.29, 0.036, 18)), walnutMat);
  tripodTray.position.y = 0.72;
  telescopeGroup.add(tripodHub, trayRim, tripodTray);

  // 目镜盘上的 3 只备用黄铜目镜
  for (let oi = 0; oi < 3; oi++) {
    const oa = (oi / 3) * Math.PI * 2 + 0.6;
    const spareOc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.09, 10)), goldMat);
    spareOc.position.set(Math.cos(oa) * 0.18, 0.78, Math.sin(oa) * 0.18);
    telescopeGroup.add(spareOc);
  }

  // 三条精雕双联胡桃木支腿（每条含双木杆 + 黄铜连横档 + 车削铜尖脚 + 三叉中心拉杆）
  const brassSpikeProfile = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.022, 0.06),
    new THREE.Vector2(0.048, 0.14),
    new THREE.Vector2(0.056, 0.18),
    new THREE.Vector2(0.044, 0.22),
  ];
  const brassFootGeo = tracker.geo(new THREE.LatheGeometry(brassSpikeProfile, 12));

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;

    // 双联斜撑胡桃木支杆（前后成对呈现古典天文望远镜结构感）
    [-0.055, 0.055].forEach((dz) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.030, 1.56, 8)), walnutMat);
      strut.position.set(0.37, 0.77, dz);
      strut.rotation.z = 0.35;
      strut.castShadow = true;
      legGroup.add(strut);
    });
    // 支腿上中下三道黄铜抱箍横档 + 锁紧蝶形螺丝
    [
      [0.24, 1.18, 0.16],
      [0.42, 0.72, 0.15],
      [0.54, 0.36, 0.13],
    ].forEach(([cx, cy, cw]) => {
      const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.068, cw)), brassMat);
      clamp.position.set(cx, cy, 0);
      clamp.rotation.z = 0.35;
      legGroup.add(clamp);
    });
    // 车削铜脚锥座 + 中心三叉黄铜撑臂
    const brassFoot = new THREE.Mesh(brassFootGeo, brassMat);
    brassFoot.position.set(0.65, 0.0, 0);
    const spreaderArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.026, 0.036)), brassMat);
    spreaderArm.position.set(0.24, 0.72, 0);
    legGroup.add(brassFoot, spreaderArm);
    telescopeGroup.add(legGroup);
  }

  // 赤道仪刻度齿轮云台（可水平旋转，含赤经/赤纬双刻度盘与微调软轴旋钮）
  const eqMountYaw = new THREE.Group();
  eqMountYaw.position.set(0, 1.58, 0);
  eqMountYaw.rotation.y = 0.32;
  telescopeGroup.add(eqMountYaw);

  const azimuthRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.028, 10, 28)), goldMat);
  azimuthRing.rotation.x = Math.PI * 0.5;
  const mountPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.125, 0.36, 16)), brassMat);
  mountPillar.position.y = 0.18;
  const decGear = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.042, 24)), goldMat);
  decGear.rotation.z = Math.PI * 0.5;
  decGear.position.set(0.11, 0.38, 0);
  const wormHousing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.22, 10)), brassMat);
  wormHousing.rotation.x = Math.PI * 0.5;
  wormHousing.position.set(0.14, 0.24, 0.04);
  const slowMotionKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.032, 14)), goldMat);
  slowMotionKnob.rotation.x = Math.PI * 0.5;
  slowMotionKnob.position.set(0.14, 0.24, 0.18);
  // 配重杆与双片车削黄铜配重锤
  const counterRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8)), silverMat);
  counterRod.position.set(-0.25, 0.23, 0);
  counterRod.rotation.z = 0.72;
  const counterWeightA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.09, 16)), brassMat);
  counterWeightA.position.set(-0.36, 0.12, 0);
  counterWeightA.rotation.z = 0.72;
  const counterWeightB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.078, 0.07, 16)), goldMat);
  counterWeightB.position.set(-0.44, 0.04, 0);
  counterWeightB.rotation.z = 0.72;
  eqMountYaw.add(
    azimuthRing, mountPillar, decGear, wormHousing, slowMotionKnob,
    counterRod, counterWeightA, counterWeightB
  );

  // 可俯仰对焦的黄铜望远镜镜筒组
  const telescopePitch = new THREE.Group();
  telescopePitch.position.set(0, 0.42, 0);
  telescopePitch.rotation.x = 0.44; // 仰角望向星月夜空（-z 上方）
  eqMountYaw.add(telescopePitch);

  // 阶梯车削黄铜主镜筒（LatheGeometry 平滑过渡遮光罩 + 锥形镜身 + 尾部调焦座）
  const tubeProfile = [
    new THREE.Vector2(0.072, -0.92),
    new THREE.Vector2(0.088, -0.84),
    new THREE.Vector2(0.095, -0.64),
    new THREE.Vector2(0.114, 0.42),
    new THREE.Vector2(0.122, 0.44),
    new THREE.Vector2(0.122, 0.52),
    new THREE.Vector2(0.138, 0.56),
    new THREE.Vector2(0.140, 0.94),
    new THREE.Vector2(0.128, 0.94),
  ];
  const tubeMainGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 24));
  tubeMainGeo.rotateX(-Math.PI * 0.5); // 使 -Z 为物镜遮光罩端，+Z 为目镜端
  const tubeMain = new THREE.Mesh(tubeMainGeo, brassMat);
  tubeMain.position.z = -0.34;
  tubeMain.castShadow = true;

  // 反光深蓝镀膜微凸物镜玻璃
  const lensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
  }));
  const objectiveLens = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.116, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.35)), lensMat);
  objectiveLens.rotation.x = -Math.PI * 0.5;
  objectiveLens.position.z = -1.16;

  // 双抱环燕尾槽托座与鎏金镜筒箍环
  [-0.86, -0.36, 0.14, 0.44].forEach((rz, ri) => {
    const bandR = ri === 0 ? 0.136 : ri === 3 ? 0.096 : 0.115;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bandR, 0.017, 8, 22)), goldMat);
    band.position.z = rz;
    telescopePitch.add(band);
  });
  const dovetailBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.045, 0.62)), brassMat);
  dovetailBar.position.set(0, -0.12, -0.10);
  telescopePitch.add(dovetailBar);

  // 后端齿轮齿条调焦筒 + 精雕双侧滚花调焦大旋钮手轮（聚焦时旋转！）
  const focuserTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.074, 0.46, 16)), brassMat);
  focuserTube.rotation.x = Math.PI * 0.5;
  focuserTube.position.z = 0.78;
  const rackStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.024, 0.32)), goldMat);
  rackStrip.position.set(0, -0.068, 0.76);

  const focusWheelGroup = new THREE.Group();
  focusWheelGroup.position.set(0, -0.072, 0.74);
  const focusAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10)), silverMat);
  focusAxle.rotation.z = Math.PI * 0.5;
  focusWheelGroup.add(focusAxle);
  [-0.17, 0.17].forEach((wx) => {
    const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 8, 20)), goldMat);
    wheelRim.rotation.y = Math.PI * 0.5;
    wheelRim.position.x = wx;
    const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 12)), brassMat);
    wheelHub.rotation.z = Math.PI * 0.5;
    wheelHub.position.x = wx;
    focusWheelGroup.add(wheelRim, wheelHub);
    // 6 根辐条与轮缘滚花抓纹齿凸
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6)), brassMat);
      spoke.position.set(wx, 0, 0);
      spoke.rotation.x = sa;
      focusWheelGroup.add(spoke);
    }
    for (let k = 0; k < 10; k++) {
      const ka = (k / 10) * Math.PI * 2;
      const knurl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.012, 0.012)), goldMat);
      knurl.position.set(wx, Math.cos(ka) * 0.078, Math.sin(ka) * 0.078);
      focusWheelGroup.add(knurl);
    }
  });

  // 天顶棱镜折角座 + 蓝光目镜
  const starDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.078, 0.078, 0.095)), brassMat);
  starDiag.position.set(0, 0, 1.01);
  const eyepieceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.7,
    roughness: 0.12,
  }));
  const eyepiece = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.15, 14)), eyepieceMat);
  eyepiece.rotation.x = Math.PI * 0.5;
  eyepiece.position.z = 1.11;

  // 上方双环支架并联黄铜寻星镜
  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.64, 12)), goldMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.095, 0.175, 0.04);
  [-0.14, 0.22].forEach((fz) => {
    const fRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.008, 6, 14)), brassMat);
    fRing.position.set(0.095, 0.175, fz);
    const fPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 6)), brassMat);
    fPost.position.set(0.068, 0.118, fz);
    fPost.rotation.z = -0.35;
    telescopePitch.add(fRing, fPost);
  });

  const eyepieceHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const eyepieceHalo = new THREE.Sprite(eyepieceHaloMat);
  eyepieceHalo.position.set(0, 0, 1.18);
  eyepieceHalo.scale.set(0.95, 0.95, 1);

  telescopePitch.add(
    tubeMain, objectiveLens, focuserTube, rackStrip, focusWheelGroup,
    starDiag, eyepiece, finderTube, eyepieceHalo
  );

  // 望远镜旁观星羊皮纸星图小圆桌（x = -5.25, z = -1.85）
  const chartStand = new THREE.Group();
  chartStand.position.set(-5.25, 0, -1.85);
  root.add(chartStand);
  const csLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.075, 0.92, 10)), brassMat);
  csLeg.position.y = 0.46;
  const csBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 12)), brassMat);
  csBase.position.y = 0.04;
  const csBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.05, 0.62)), walnutMat);
  csBoard.position.set(0, 0.96, 0);
  csBoard.rotation.x = 0.24;
  const csMap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.72, 0.52)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: starChartTex, roughness: 0.78 }))
  );
  csMap.position.set(0, 0.99, 0.01);
  csMap.rotation.x = -Math.PI * 0.5 + 0.24;
  chartStand.add(csLeg, csBase, csBoard, csMap);

  // 2.4 核心道具 2 · 法式双人铸铁雕花茶桌、红茶马卡龙点心与垂吊玻璃星灯（x = 4.6, z = -1.55）
  const teaSetGroup = new THREE.Group();
  teaSetGroup.position.set(4.6, 0, -1.55);
  root.add(teaSetGroup);

  // 铸铁雕花圆茶桌
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.82, 0.07, 24)), porcelainMat);
  tableTop.position.y = 0.86;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.83, 0.032, 8, 28)), whiteIronMat);
  tableRim.rotation.x = Math.PI * 0.5;
  tableRim.position.y = 0.85;
  const tableStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.065, 0.82, 10)), whiteIronMat);
  tableStem.position.y = 0.42;
  const tableRingLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 20)), whiteIronMat);
  tableRingLow.rotation.x = Math.PI * 0.5;
  tableRingLow.position.y = 0.26;
  teaSetGroup.add(tableTop, tableRim, tableStem, tableRingLow);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.86, 8)), whiteIronMat);
    leg.position.set(Math.cos(a) * 0.28, 0.41, Math.sin(a) * 0.28);
    leg.rotation.z = -Math.cos(a) * 0.22;
    leg.rotation.x = Math.sin(a) * 0.22;
    teaSetGroup.add(leg);
  }

  // 两把法式卷草靠背铸铁茶椅
  function buildFrenchChair(cx, cz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = rotY;
    const seatFrame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16)), whiteIronMat);
    seatFrame.position.y = 0.50;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.31, 0.07, 16)), velvetMat);
    cushion.position.y = 0.54;
    const backLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.024, 8, 20)), whiteIronMat);
    backLoop.position.set(0, 0.88, -0.30);
    backLoop.scale.set(0.95, 1.25, 1);
    const backInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 6, 16)), goldMat);
    backInner.position.set(0, 0.90, -0.30);
    ch.add(seatFrame, cushion, backLoop, backInner);

    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.50, 6)), whiteIronMat);
      leg.position.set(lx, 0.25, lz);
      ch.add(leg);
    });
    teaSetGroup.add(ch);
  }
  buildFrenchChair(-1.12, 0.14, 1.25);
  buildFrenchChair(1.12, 0.14, -1.25);

  // 桌面银质红茶壶、青瓷茶杯与双层马卡龙点心架
  const teapotBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 14, 12)), silverMat);
  teapotBody.position.set(-0.22, 1.01, -0.08);
  teapotBody.scale.set(1.0, 0.88, 1.0);
  const teapotLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), goldMat);
  teapotLid.position.set(-0.22, 1.14, -0.08);
  const teapotSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.026, 0.15, 8)), silverMat);
  teapotSpout.position.set(-0.08, 1.04, -0.08);
  teapotSpout.rotation.z = -0.85;
  const teapotHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.014, 6, 14)), silverMat);
  teapotHandle.position.set(-0.35, 1.02, -0.08);
  teaSetGroup.add(teapotBody, teapotLid, teapotSpout, teapotHandle);

  // 两只青瓷茶杯 + 杯碟 + 琥珀红茶汤
  const cupMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.18, metalness: 0.08 }));
  const teaMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.12 }));
  [[-0.38, 0.24], [0.36, 0.22]].forEach(([cx, cz]) => {
    const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.018, 14)), cupMat);
    saucer.position.set(cx, 0.905, cz);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.044, 0.078, 12)), cupMat);
    cup.position.set(cx, 0.952, cz);
    const tea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.054, 12)), teaMat);
    tea.rotation.x = -Math.PI * 0.5;
    tea.position.set(cx, 0.985, cz);
    teaSetGroup.add(saucer, cup, tea);
  });

  // 双层银质马卡龙点心架
  const standStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.026, 0.38, 8)), silverMat);
  standStem.position.set(0.18, 1.08, -0.14);
  const tierLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.17, 0.02, 16)), silverMat);
  tierLow.position.set(0.18, 0.96, -0.14);
  const tierTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 16)), silverMat);
  tierTop.position.set(0.18, 1.15, -0.14);
  const standRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12)), goldMat);
  standRing.position.set(0.18, 1.29, -0.14);
  teaSetGroup.add(standStem, tierLow, tierTop, standRing);

  const macaronCols = [0xf9a8d4, 0x93c5fd, 0xfef08a, 0xc4b5fd, 0xfecdd3];
  const macGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.034, 10));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const mMat = tracker.mat(new THREE.MeshStandardMaterial({ color: macaronCols[i], roughness: 0.45 }));
    const m1 = new THREE.Mesh(macGeo, mMat);
    m1.position.set(0.18 + Math.cos(a) * 0.11, 0.985, -0.14 + Math.sin(a) * 0.11);
    teaSetGroup.add(m1);
    if (i < 3) {
      const a2 = (i / 3) * Math.PI * 2 + 0.5;
      const m2 = new THREE.Mesh(macGeo, mMat);
      m2.position.set(0.18 + Math.cos(a2) * 0.068, 1.175, -0.14 + Math.sin(a2) * 0.068);
      teaSetGroup.add(m2);
    }
  }

  // 桌面蓝白月季水晶小花瓶
  const vaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));
  const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, 0.18, 12)), vaseMat);
  vase.position.set(0.0, 0.985, 0.14);
  teaSetGroup.add(vase);
  buildRoseCluster(teaSetGroup, 0.0, 1.10, 0.14, 3, 0.075);

  // 2.5 四盏多面体垂吊玻璃星灯 + 2 座露台角落铁艺宫灯（吊链精确铆接拱顶与悬臂灯架）
  const starLanterns = [];
  const starLanternSpecs = [
    { x: 4.6, y: 2.95, z: -2.15, chainLen: 0.46, withPole: true, withLight: true },
    { x: 8.4, y: 5.15, z: -2.86, chainLen: 0.96, withPole: false, withLight: true },
    { x: -8.4, y: 5.15, z: -2.86, chainLen: 0.96, withPole: false, withLight: true },
    { x: 0.0, y: 6.25, z: -2.86, chainLen: 0.92, withPole: false, withLight: false },
  ];

  starLanternSpecs.forEach((sp, idx) => {
    const lg = new THREE.Group();
    lg.position.set(sp.x, sp.y, sp.z);
    root.add(lg);

    // 茶桌旁那盏玻璃星灯自带弯曲铸铁悬臂灯架
    if (sp.withPole) {
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.055, sp.y + 0.45, 8)), ironMat);
      pole.position.set(0.95, -sp.y * 0.5 + 0.22, -0.45);
      const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 0.18, 10)), ironMat);
      base.position.set(0.95, -sp.y + 0.09, -0.45);
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.055, 0.055)), ironMat);
      arm.position.set(0.48, 0.42, -0.22);
      arm.rotation.y = 0.42;
      lg.add(pole, base, arm);
    }

    const sway = new THREE.Group();
    sway.position.y = sp.chainLen;
    lg.add(sway);

    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, sp.chainLen, 6)), ironMat);
    chain.position.y = -sp.chainLen * 0.5;
    const cageGeo = tracker.geo(new THREE.OctahedronGeometry(0.32, 0));
    const cage = new THREE.Mesh(
      cageGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x202736, wireframe: true, roughness: 0.35, metalness: 0.85 }))
    );
    cage.position.y = -sp.chainLen - 0.32;
    cage.scale.set(0.86, 1.24, 0.86);

    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(0xffbe55),
      emissiveIntensity: 1.35,
      roughness: 0.14,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), coreMat);
    core.position.y = -sp.chainLen - 0.32;
    core.scale.set(0.82, 1.18, 0.82);

    const capProfile = [
      new THREE.Vector2(0.25, 0.0),
      new THREE.Vector2(0.22, 0.05),
      new THREE.Vector2(0.14, 0.11),
      new THREE.Vector2(0.055, 0.17),
      new THREE.Vector2(0.022, 0.21),
    ];
    const capTop = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(capProfile, 8)), ironMat);
    capTop.position.y = -sp.chainLen - 0.11;
    const finialProfile = [
      new THREE.Vector2(0.062, 0.0),
      new THREE.Vector2(0.048, -0.05),
      new THREE.Vector2(0.026, -0.12),
      new THREE.Vector2(0.006, -0.18),
    ];
    const finialBot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(finialProfile, 8)), goldMat);
    finialBot.position.y = -sp.chainLen - 0.68;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd078,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -sp.chainLen - 0.32;
    halo.scale.set(2.3, 2.3, 1);

    sway.add(chain, cage, core, capTop, finialBot, halo);

    let light = null;
    if (sp.withLight) {
      light = new THREE.PointLight(0xffc970, 2.4, 14, 1.6);
      light.position.set(0, -sp.chainLen - 0.35, 0.2);
      sway.add(light);
    }

    starLanterns.push({ sway, coreMat, halo, haloMat, light, idx, boost: 0 });
  });

  // 2 座露台前左右角落双头铁艺宫灯（营造 HD-2D 景深，绝不遮挡画面中央）
  const cornerLamps = [];
  [-12.2, 12.2].forEach((lx) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.9,
      doubleHead: true,
      color: 0xffcf7d,
      withLight: true,
    });
    lamp.group.position.set(lx, 0, 2.9);
    root.add(lamp.group);
    cornerLamps.push(lamp);
  });

  // 左右前景低矮雕花月季石盆（强化前景层次）
  [-14.4, 14.4].forEach((fx) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.26, 0.56, 12)), porcelainMat);
    pot.position.set(fx, 0.28, 3.25);
    root.add(pot);
    buildRoseCluster(root, fx, 0.62, 3.25, 8, 0.34);
  });

  // 2.6 远方全景俯瞰世界（z = -7 至 -62，经相机俯角射线验算精准分层，完整跃出石栏之外）

  // (A) 近中景：公爵府花园树冠海与微光白石小径（z = -8..-19, y = -6.2）
  const gardenGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(76, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e352d, roughness: 0.94 }))
  );
  gardenGround.rotation.x = -Math.PI * 0.5;
  gardenGround.position.set(0, -6.2, -13.2);
  root.add(gardenGround);

  // 蜿蜒花园白石小径
  const gardenPath = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 2.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbacbe0, roughness: 0.78 }))
  );
  gardenPath.rotation.x = -Math.PI * 0.5;
  gardenPath.rotation.z = 0.08;
  gardenPath.position.set(0, -6.14, -12.6);
  root.add(gardenPath);

  const gardenTrees = [];
  const treeStyles = ['mapleBlue', 'oak', 'cherry', 'snowPine'];
  const treeCoords = [
    [-21, -9.5, 1.25], [-16.5, -11.2, 1.38], [-12.2, -9.0, 1.15], [-8.8, -13.5, 1.48],
    [-4.8, -10.2, 1.22], [-1.2, -14.8, 1.44], [2.8, -10.6, 1.28], [6.4, -13.8, 1.52],
    [10.2, -9.4, 1.18], [14.0, -12.6, 1.42], [18.5, -10.0, 1.32], [22.8, -12.4, 1.35],
    [-19.2, -15.8, 1.55], [-10.5, -17.0, 1.62], [-2.5, -17.5, 1.50], [5.2, -17.2, 1.58],
    [13.4, -16.8, 1.60], [20.5, -16.5, 1.52],
  ];
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.90,
  }));
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const st = treeStyles[idx % treeStyles.length];
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const trG = new THREE.Group();
      trG.position.set(tx, -6.2, tz);
      const trunkH = 2.6 * sc;
      const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14 * sc, 0.28 * sc, trunkH, 8)), trunkMat);
      trunk.position.y = trunkH * 0.5;
      const canopy = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: st,
        width: 3.4 * sc,
        height: 2.8 * sc,
        depth: 2.9 * sc,
        layers: 7,
        swayAmp: 0.032,
        withShadow: false,
        seed: idx * 17 + 5,
      });
      canopy.position.set(0, trunkH + 0.65 * sc, 0);
      trG.add(trunk, canopy);
      root.add(trG);
      gardenTrees.push({ group: trG, update: (elapsed, env) => canopy.update(elapsed, env) });
    } else {
      const tr = H.createStylizedTree(tracker, { style: st, scale: sc, seed: idx * 7 + 3 });
      tr.group.position.set(tx, -6.2, tz);
      root.add(tr.group);
      gardenTrees.push(tr);
    }
  });

  // 花园隐约微光石灯
  const gardenLanterns = [];
  [-11, -3.5, 4.5, 12.5].forEach((lx) => {
    const sl = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd584, withLight: false });
    sl.group.position.set(lx, -6.2, -11.8);
    root.add(sl.group);
    gardenLanterns.push(sl);
  });

  // (B) 远景中层：起伏绵延丘陵地形网格 + 利维莫尔镇坡顶山墙剪影与数百点摇曳灯火（z = -25..-38，零圆锥）
  const hillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2640,
    roughness: 0.92,
  }));
  const foothillGeo = tracker.geo(new THREE.PlaneGeometry(92, 18, 48, 10));
  foothillGeo.rotateX(-Math.PI * 0.5);
  {
    const fPos = foothillGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fz = fPos.getZ(i);
      const edgeZ = Math.max(0, 1 - Math.pow(fz / 9.0, 2));
      const h = (
        Math.sin(fx * 0.085 + 0.4) * 2.1 +
        Math.cos(fx * 0.19 - fz * 0.22) * 1.15 +
        Math.sin(fx * 0.37 + fz * 0.16) * 0.55 +
        2.9
      ) * edgeZ;
      fPos.setY(i, h);
    }
    fPos.needsUpdate = true;
    foothillGeo.computeVertexNormals();
  }
  const foothillMesh = new THREE.Mesh(foothillGeo, hillMat);
  foothillMesh.position.set(0, -6.3, -31.2);
  root.add(foothillMesh);

  // 利维莫尔镇错落坡顶山墙建筑群剪影（全双坡斜顶 + 阶梯哥特钟塔，彻底消灭低模圆锥）
  const townWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263452,
    roughness: 0.86,
  }));
  const townRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x182542,
    roughness: 0.78,
  }));
  const townWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe6a3,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 1.85,
    roughness: 0.3,
  }));

  const townGroup = new THREE.Group();
  root.add(townGroup);
  for (let i = 0; i < 28; i++) {
    const tx = -36 + (i / 27) * 72 + (rng() - 0.5) * 2.2;
    const tz = -26 - rng() * 10.5;
    const bw = 1.4 + rng() * 1.9;
    const bh = 2.0 + rng() * 3.1;
    const bd = 1.4 + rng() * 1.4;
    const baseY = -4.6 + Math.sin(tx * 0.09) * 1.1;

    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), townWallMat);
    body.position.set(tx, baseY + bh * 0.5, tz);
    // 双坡中世纪陡峭石板斜顶 + 山墙脊梁（零圆锥）
    const roofH = 0.85 + rng() * 0.65;
    const slopeLen = Math.hypot(bw * 0.56, roofH);
    const slopeAng = Math.atan2(roofH, bw * 0.54);
    const slopeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.14, bd + 0.24)), townRoofMat);
    slopeL.position.set(tx - bw * 0.26, baseY + bh + roofH * 0.48, tz);
    slopeL.rotation.z = slopeAng;
    const slopeR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.14, bd + 0.24)), townRoofMat);
    slopeR.position.set(tx + bw * 0.26, baseY + bh + roofH * 0.48, tz);
    slopeR.rotation.z = -slopeAng;
    const gableFill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.64, roofH * 0.65, bd * 0.94)), townWallMat);
    gableFill.position.set(tx, baseY + bh + roofH * 0.30, tz);
    townGroup.add(body, slopeL, slopeR, gableFill);

    // 阶梯哥特小钟楼尖塔点缀（零圆锥）
    if (i === 9 || i === 18) {
      const belfry = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.55, 0.92)), townWallMat);
      belfry.position.set(tx, baseY + bh + 1.2, tz);
      const lantern = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 1.25, 0.56)), townRoofMat);
      lantern.position.set(tx, baseY + bh + 2.55, tz);
      const finial = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.05, 0.24)), townRoofMat);
      finial.position.set(tx, baseY + bh + 3.65, tz);
      townGroup.add(belfry, lantern, finial);
    }

    // 错落亮窗
    const wCount = 1 + Math.floor(rng() * 3);
    for (let w = 0; w < wCount; w++) {
      const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.38)), townWinMat);
      win.position.set(
        tx + (w - (wCount - 1) * 0.5) * 0.45,
        baseY + bh * (0.45 + rng() * 0.3),
        tz + bd * 0.52
      );
      townGroup.add(win);
    }
  }

  // 340 点摇曳城镇灯海自定义 Shader 粒子（支持凭栏远眺时的光波致意与大雾柔和消隐）
  const townLightCount = 340;
  const tlPos = new Float32Array(townLightCount * 3);
  const tlSeed = new Float32Array(townLightCount);
  const tlSize = new Float32Array(townLightCount);
  for (let i = 0; i < townLightCount; i++) {
    const lx = (rng() - 0.5) * 82;
    const lz = -24.5 - rng() * 13.5;
    const ly = -3.8 + Math.sin(lx * 0.09) * 1.1 + rng() * 3.4;
    tlPos[i * 3] = lx;
    tlPos[i * 3 + 1] = ly;
    tlPos[i * 3 + 2] = lz;
    tlSeed[i] = rng() * 6.283;
    tlSize[i] = 1.6 + rng() * 2.8;
  }
  const tlGeo = tracker.geo(new THREE.BufferGeometry());
  tlGeo.setAttribute('position', new THREE.BufferAttribute(tlPos, 3));
  tlGeo.setAttribute('aSeed', new THREE.BufferAttribute(tlSeed, 1));
  tlGeo.setAttribute('aSize', new THREE.BufferAttribute(tlSize, 1));

  const townLightsMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBrightness: { value: 1.0 },
      uWaveTime: { value: -10.0 },
      uFogFade: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uWaveTime;
      varying float vTwinkle;
      varying float vSeed;
      void main() {
        vSeed = aSeed;
        float tw = 0.65 + 0.35 * sin(uTime * (1.8 + fract(aSeed) * 2.2) + aSeed * 5.0);
        // 凭栏远眺时从左到右拂过城镇的致意光波
        float waveDt = uTime - uWaveTime;
        float waveBoost = 0.0;
        if (waveDt > 0.0 && waveDt < 4.5) {
          float frontX = -42.0 + waveDt * 22.0;
          float d = abs(position.x - frontX);
          waveBoost = exp(-d * d * 0.025) * (1.0 - waveDt / 4.5) * 1.45;
        }
        vTwinkle = tw + waveBoost;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (1.0 + waveBoost * 0.55) * (150.0 / max(10.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBrightness;
      uniform float uFogFade;
      varying float vTwinkle;
      varying float vSeed;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv);
        if (r > 0.5) discard;
        float glow = exp(-r * r * 14.0);
        vec3 colA = vec3(1.0, 0.84, 0.48);
        vec3 colB = vec3(1.0, 0.68, 0.38);
        vec3 colC = vec3(0.76, 0.90, 1.0);
        vec3 col = vSeed > 5.4 ? colC : mix(colA, colB, fract(vSeed * 3.7));
        gl_FragColor = vec4(col * (1.1 + vTwinkle * 0.45), glow * uBrightness * uFogFade * min(1.0, vTwinkle));
      }
    `,
  }));
  const townLights = new THREE.Points(tlGeo, townLightsMat);
  root.add(townLights);

  // (C) 极远天际：星月夜海与三层雕刻连绵雪山山脊（z = -62..-71，彻底消灭低模圆锥！）
  const distantSea = H.createWaterPlane(tracker, {
    width: 130,
    depth: 24,
    deepColor: 0x091936,
    shallowColor: 0x1c3f78,
    moonPath: true,
  });
  distantSea.mesh.position.set(0, -6.1, -50);
  root.add(distantSea.mesh);

  // 程序化构造三层空气透视绵延山脉脊线（含刀削山脊地形法线与月光霜雪棱线）
  function buildAlpineRidgeRange({ zPos, baseY, width, amp, depth, colorHex, snowHex, seedOffset }) {
    const segX = 64;
    const segZ = 6;
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const baseCol = new THREE.Color(colorHex);
    const snowCol = new THREE.Color(snowHex);
    const tmpC = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const nx = px / (width * 0.5);
      const ridgeEnv = Math.max(0, 1 - Math.pow(pz / (depth * 0.5), 2));
      const endTaper = Math.max(0.15, 1 - Math.pow(nx * 0.92, 4));
      // 多频锯齿褶皱山脊（尖锐脊峰 + 柔缓山谷，严防浮点负值 NaN）
      const r1 = Math.max(0, 1.0 - Math.abs(Math.sin(px * 0.048 + seedOffset)));
      const r2 = Math.max(0, 1.0 - Math.abs(Math.sin(px * 0.115 + seedOffset * 1.9 + pz * 0.08)));
      const r3 = Math.cos(px * 0.24 - seedOffset * 0.7) * 0.5 + 0.5;
      const elevation = (Math.pow(r1, 1.55) * 0.62 + Math.pow(r2, 1.35) * 0.28 + r3 * 0.10) * amp * ridgeEnv * endTaper;
      pos.setY(i, elevation);

      const snowMix = THREE.MathUtils.smoothstep(elevation / Math.max(1, amp), 0.52, 0.88);
      tmpC.copy(baseCol).lerp(snowCol, snowMix * 0.78);
      colors[i * 3] = tmpC.r;
      colors[i * 3 + 1] = tmpC.g;
      colors[i * 3 + 2] = tmpC.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, baseY, zPos);
    root.add(mesh);
    return mesh;
  }

  buildAlpineRidgeRange({ zPos: -62.5, baseY: -6.8, width: 152, amp: 13.5, depth: 11, colorHex: 0x162442, snowHex: 0x6b93c8, seedOffset: 0.9 });
  buildAlpineRidgeRange({ zPos: -67.0, baseY: -6.5, width: 168, amp: 17.8, depth: 13, colorHex: 0x1b2e54, snowHex: 0x9ac2ee, seedOffset: 2.7 });
  buildAlpineRidgeRange({ zPos: -72.0, baseY: -6.2, width: 184, amp: 21.5, depth: 15, colorHex: 0x223866, snowHex: 0xcbe4ff, seedOffset: 4.5 });

  // ==========================================================================
  // 阶段 3：高质量化 — 体积丁达尔星月光束、3D 许愿流星雨、萤光花粉之舞与热茶雾气
  // ==========================================================================

  // 3.1 三道穿越星藤石拱门的体积丁达尔月光/星辉光束
  const moonShafts = [];
  [-8.2, 0.0, 8.2].forEach((sx, i) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: i === 1 ? 1.05 : 0.82,
      botR: i === 1 ? 3.2 : 2.5,
      height: 15.5,
      color: 0xa5d8ff,
      opacity: i === 1 ? 0.16 : 0.12,
    });
    sh.mesh.position.set(sx - 1.2, 4.6, -1.6);
    sh.mesh.rotation.set(0.32, 0, 0.28);
    root.add(sh.mesh);
    moonShafts.push(sh);
  });

  // 3.2 创意奇观① · 3D 许愿流星雨系统（8 颗立体彗星 + 尾迹星尘粒子）
  const meteorGroup = new THREE.Group();
  root.add(meteorGroup);

  const meteorHeadGeo = tracker.geo(new THREE.SphereGeometry(0.18, 10, 10));
  // 翻转锥体使宽端贴紧彗头(y=0)、细尖向反方向拖尾至 y=-5.6，呈现真实炽亮彗尾
  const meteorTailGeo = tracker.geo(new THREE.ConeGeometry(0.17, 5.6, 10, 1, true));
  meteorTailGeo.rotateX(Math.PI);
  meteorTailGeo.translate(0, -2.8, 0);

  const meteors = [];
  for (let i = 0; i < 8; i++) {
    const mg = new THREE.Group();
    const headMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfff8dc : 0xdbeafe,
      transparent: true,
      opacity: 0,
    }));
    const head = new THREE.Mesh(meteorHeadGeo, headMat);

    const tailMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
        uHeadCol: { value: new THREE.Color(i % 2 === 0 ? 0xffffff : 0xbae6fd) },
        uTailCol: { value: new THREE.Color(i % 3 === 0 ? 0xfcd34d : 0x60a5fa) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uHeadCol;
        uniform vec3 uTailCol;
        varying vec2 vUv;
        void main() {
          float headFrac = 1.0 - vUv.y;
          float fade = pow(headFrac, 1.9);
          vec3 col = mix(uTailCol, uHeadCol, headFrac);
          gl_FragColor = vec4(col * 1.55, fade * uOpacity);
        }
      `,
    }));
    const tail = new THREE.Mesh(meteorTailGeo, tailMat);
    const flareMat = tracker.mat(new THREE.SpriteMaterial({
      map: pollenTex,
      color: i % 3 === 0 ? 0xfef08a : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const flare = new THREE.Sprite(flareMat);
    flare.scale.set(2.35, 2.35, 1);

    mg.add(head, tail, flare);
    mg.visible = false;
    meteorGroup.add(mg);

    meteors.push({
      group: mg,
      headMat,
      tailMat,
      flareMat,
      active: false,
      delay: 0,
      age: 0,
      life: 1.5,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    });
  }

  // 流星金色星尘尾迹粒子池（96 粒，禁用视锥裁剪避免动态顶点越界被剔除）
  const stardustCount = 96;
  const sdPos = new Float32Array(stardustCount * 3);
  const sdMeta = [];
  for (let i = 0; i < stardustCount; i++) {
    sdPos[i * 3 + 1] = -999;
    sdMeta.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const sdGeo = tracker.geo(new THREE.BufferGeometry());
  sdGeo.setAttribute('position', new THREE.BufferAttribute(sdPos, 3));
  const sdMat = tracker.mat(new THREE.PointsMaterial({
    map: pollenTex,
    color: 0xfde68a,
    size: 0.76,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const stardustPoints = new THREE.Points(sdGeo, sdMat);
  stardustPoints.frustumCulled = false;
  root.add(stardustPoints);
  let sdCursor = 0;

  function spawnStardust(x, y, z) {
    const idx = sdCursor;
    sdCursor = (sdCursor + 1) % stardustCount;
    sdPos[idx * 3] = x + (Math.random() - 0.5) * 0.4;
    sdPos[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.4;
    sdPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    sdMeta[idx].vx = (Math.random() - 0.5) * 0.8;
    sdMeta[idx].vy = -0.5 - Math.random() * 1.1;
    sdMeta[idx].vz = (Math.random() - 0.5) * 0.4;
    sdMeta[idx].life = 1.4 + Math.random() * 1.2;
    sdMeta[idx].maxLife = sdMeta[idx].life;
  }

  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();

  function triggerMeteorShower() {
    meteors.forEach((m, idx) => {
      m.active = true;
      m.delay = idx * 0.24 + Math.random() * 0.14;
      m.age = 0;
      m.life = 1.35 + Math.random() * 0.55;
      m.start.set(
        6.5 + Math.random() * 16.0 - idx * 1.1,
        11.5 + Math.random() * 5.2,
        -13.5 - Math.random() * 12.0
      );
      m.vel.set(
        -14.5 - Math.random() * 5.5,
        -6.8 - Math.random() * 2.8,
        0.5 - Math.random() * 1.6
      );
      tmpDir.copy(m.vel).normalize();
      m.group.quaternion.setFromUnitVectors(upVec, tmpDir);
      m.group.position.copy(m.start);
      m.group.visible = false;
    });
  }

  // 3.3 创意奇观② · 萤光花粉之舞粒子系统（140 粒盘旋闪烁星藤花粉）
  const pollenCount = 140;
  const polPos = new Float32Array(pollenCount * 3);
  const polData = [];
  for (let i = 0; i < pollenCount; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 0.6 + rng() * 6.5;
    const py = 0.8 + rng() * 5.6;
    polData.push({
      baseAngle: ang,
      radius: rad,
      y: py,
      speed: 0.35 + rng() * 0.65,
      lift: 0.22 + rng() * 0.48,
      phase: rng() * Math.PI * 2,
      centerX: (i % 3 === 0 ? 0 : i % 3 === 1 ? -8.2 : 8.2) * 0.55,
    });
    polPos[i * 3] = Math.cos(ang) * rad;
    polPos[i * 3 + 1] = py;
    polPos[i * 3 + 2] = -2.2 + Math.sin(ang) * 1.8;
  }
  const polGeo = tracker.geo(new THREE.BufferGeometry());
  polGeo.setAttribute('position', new THREE.BufferAttribute(polPos, 3));
  const polMat = tracker.mat(new THREE.PointsMaterial({
    map: pollenTex,
    color: 0xa5f3fc,
    size: 0.42,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenCloud = new THREE.Points(polGeo, polMat);
  pollenCloud.frustumCulled = false;
  root.add(pollenCloud);

  // 3.4 红茶热气粒子（茶桌上方 24 缕柔和升腾热雾）
  const steamCount = 24;
  const steamSprites = [];
  const steamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));
  for (let i = 0; i < steamCount; i++) {
    const sp = new THREE.Sprite(steamMat);
    const cupSide = i % 2 === 0 ? -0.38 : 0.36;
    sp.position.set(4.6 + cupSide, 1.05 + (i / steamCount) * 1.1, -1.32);
    sp.scale.set(0.24, 0.32, 1);
    root.add(sp);
    steamSprites.push({
      sp,
      baseX: 4.6 + cupSide,
      baseZ: -1.32,
      phase: (i / steamCount) * Math.PI * 2,
      speed: 0.36 + (i % 5) * 0.08,
    });
  }

  // ==========================================================================
  // 阶段 4：创意化 — 4 个高表现力微交互与状态联动机
  // ==========================================================================

  let telescopeFocusTimer = 0;
  let telescopeWishIdx = 0;
  let chimeEnergy = 0;
  let chimeNoteIdx = 0;
  let pollenBurst = 0;
  let lanternsLit = false;
  let lanternIgniteProgress = 0;
  let overlookStep = 0;
  let latestEnv = { timeOfDay: 'night', weather: 'clear', nightFactor: 1, duskFactor: 0, sunFactor: 0, fogDensity: 0, windStrength: 0.25 };
  let lastElapsed = 0;

  const telescopeMonologues = [
    '透过抛光黄铜目镜凝望苍穹，一场璀璨的许愿流星雨划破星夜——希尔维亚悄悄合掌：「愿这一世家人平安，每天都能悠闲地喝红茶晒太阳。」',
    '赤道仪齿轮轻响对焦，冰蓝星轨与遥远的双子座在镜筒中清晰浮现。流星拖着金色尾焰掠过海天之际，仿佛回应了银发少女的低语。',
    '物镜倒映出宛如冰晶宫殿般的幽蓝星云……流光掠过夜空，希尔维亚轻笑一声：「好啦，未来的麻烦留给明天，今晚只管看星星。」',
  ];

  const windChimeMonologues = [
    '指尖轻拨星藤水晶风铃，清越的冰蓝音色随夜风荡开，缠绕石拱的夜光星藤应声飘散出漫天盘旋的萤光花粉。',
    '两串水晶音管发出如雪水击玉般的和声共振，蓝白月季间的星光花粉在希尔维亚裙摆周围旋舞升腾。',
  ];

  const overlookMonologues = [
    '倚靠在微凉的雪瓷宝瓶石栏边俯瞰领地：脚下是公爵府繁茂的玫瑰花园，远方利维莫尔镇的万家灯火如回应般泛起温暖星波。',
    '夜风拂过银发，极远处月光海面波光粼粼。晚霞般的暮色微光在记忆与眼前交织，维斯特利亚领地一片安宁祥和。',
    '晨曦薄光轻漫过远山与树海，清晨的利维莫尔镇渐渐苏醒。希尔维亚托着下巴微笑：「果然，这片领地无论何时都很适合悠闲生活呢。」',
  ];

  const interactables = [
    {
      id: 'telescope_meteor',
      label: '黄铜天文望远镜 · 观测星轨与流星雨',
      prompt: '按 [E] 透过黄铜望远镜观测星夜（唤起许愿流星雨）',
      x: -3.8,
      z: -0.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        telescopeFocusTimer = 6.2;
        triggerMeteorShower();
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 5.5, x: -3.8, y: 5.5, z: -6 });
        notify(telescopeMonologues[telescopeWishIdx % telescopeMonologues.length], 4800);
        telescopeWishIdx++;
      },
    },
    {
      id: 'windchime_pollen',
      label: '星藤水晶风铃 · 谐振与萤光花粉之舞',
      prompt: '按 [E] 轻拨垂吊星藤水晶风铃',
      x: 0.0,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        chimeEnergy = 1.65;
        pollenBurst = 1.5;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 0, y: 4.8, z: -2.6 });
        notify(windChimeMonologues[chimeNoteIdx % windChimeMonologues.length], 4400);
        chimeNoteIdx++;
      },
    },
    {
      id: 'star_lanterns_tea',
      label: '玻璃星灯与夜茶桌 · 点亮暖辉驱散寒雾',
      prompt: '按 [E] 点亮露台玻璃星灯并温热红茶',
      x: 4.6,
      z: -0.3,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse, setWeather }) {
        lanternsLit = !lanternsLit;
        if (lanternsLit) {
          lanternIgniteProgress = 0.01;
          playSfx('fire');
          triggerAtmospherePulse({ color: 0xffcf7d, intensity: 4.8, x: 4.6, y: 2.9, z: -1.5 });
          cornerLamps.forEach((l) => l.setForcedOn(true));
          if (latestEnv.weather === 'fog') {
            setWeather('clear');
            notify('四盏多面体玻璃星灯依次亮起，暖金色魔导光晕扩张开来，轻柔驱散了露台的夜雾，银壶红茶香气四溢。', 4600);
          } else {
            notify('玻璃星灯与露台铁艺宫灯相继盛燃，暖金光环映亮了青瓷茶杯与双层马卡龙，夜露寒意顿时消散。', 4400);
          }
        } else {
          playSfx('wind');
          cornerLamps.forEach((l) => l.setForcedOn(false));
          notify('轻轻调暗了露台玻璃星灯，让清澈的星月银辉重新铺满雪瓷地砖。', 3600);
        }
      },
    },
    {
      id: 'overlook_territory',
      label: '雪瓷宝瓶石栏 · 凭栏远眺维斯特利亚领地',
      prompt: '按 [E] 倚靠雪瓷石栏凭栏远眺领地灯火',
      x: 9.0,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse, setTime }) {
        townLightsMat.uniforms.uWaveTime.value = lastElapsed;
        distantSea.triggerRipple(0.5, 0.42);
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 9.0, y: 3.2, z: -4.2 });

        const step = overlookStep % 3;
        if (overlookStep > 0) {
          const cycleTimes = ['night', 'dusk', 'dawn'];
          setTime(cycleTimes[step]);
        }
        notify(overlookMonologues[step], 4800);
        overlookStep++;
      },
    },
  ];

  // 为每个微交互配置地面呼吸光环标记
  const interactMarkers = [];
  const markerColors = [0x93c5fd, 0x7dd3fc, 0xffcf7d, 0xfde68a];
  interactables.forEach((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.68,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    root.add(mk.group);
    interactMarkers.push(mk);
  });

  // ==========================================================================
  // 每帧实时动态呼吸更新 update(dt, elapsed, env)
  // ==========================================================================

  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    latestEnv = env || latestEnv;
    const wind = env.windStrength ?? 0.25;
    const night = env.nightFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const sun = env.sunFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const flash = env.lightningFlash ?? 0.0;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 0.6;

    // 1. 更新全部出口与微交互光环标记
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed + i * 0.7);

    // 2. 出口烛光、书房暖灯与门廊光束呼吸
    const warmFactor = 0.55 + dusk * 0.5 + night * 0.75 + fog * 0.3;
    const candleFlicker = 0.94 + 0.06 * Math.sin(elapsed * 8.2);
    hwLight.intensity = 2.6 * warmFactor * candleFlicker;
    hwGlowMat.emissiveIntensity = 1.05 + warmFactor * 0.65;
    hwShaft.setState(0xffd28e, (0.09 + night * 0.1 + dusk * 0.08) * candleFlicker, elapsed);

    stLight.intensity = 2.5 * warmFactor * (0.95 + 0.05 * Math.cos(elapsed * 6.4));
    studyPaneMat.emissiveIntensity = 0.85 + warmFactor * 0.72;
    stFanlightMat.emissiveIntensity = 0.75 + warmFactor * 0.65 + flash * 1.2;

    // 罗盘地徽夜色星辉呼吸
    medallionMat.emissiveIntensity = 0.10 + night * 0.32 + Math.sin(elapsed * 1.8) * 0.06 + (telescopeFocusTimer > 0 ? 0.22 : 0);

    // 3. 体积星月丁达尔光束随昼夜、天气与流星爆发响应
    const shaftColor = dusk > 0.45 ? 0xffbe82 : night > 0.45 ? 0x93c5fd : 0xfff3d4;
    const meteorBoost = telescopeFocusTimer > 0 ? 0.08 : 0;
    const shaftBaseOp = (0.08 + sun * 0.10 + dusk * 0.12 + night * 0.11 + flash * 0.22 + meteorBoost) * (1 - fog * 0.35);
    moonShafts.forEach((sh, i) => {
      sh.setState(shaftColor, shaftBaseOp * (i === 1 ? 1.15 : 0.82), elapsed + i * 1.1);
    });

    // 4. 黄铜天文望远镜动画（玩家靠近自动微调 + 观星聚焦仰角巡天）
    const distTele = Math.hypot(px - (-3.8), pz - (-0.6));
    const nearTele = distTele < 3.2;
    if (telescopeFocusTimer > 0) {
      telescopeFocusTimer = Math.max(0, telescopeFocusTimer - dt);
      const targetPitch = 0.58 + Math.sin(elapsed * 1.1) * 0.10;
      const targetYaw = 0.22 + Math.sin(elapsed * 0.65) * 0.34;
      telescopePitch.rotation.x += (targetPitch - telescopePitch.rotation.x) * Math.min(1, dt * 3.5);
      eqMountYaw.rotation.y += (targetYaw - eqMountYaw.rotation.y) * Math.min(1, dt * 2.5);
      focusWheelGroup.rotation.x += dt * 2.4;
      eyepieceMat.emissiveIntensity = 1.85 + Math.sin(elapsed * 9.0) * 0.45;
      eyepieceHaloMat.opacity = 0.78 + Math.sin(elapsed * 7.0) * 0.18;
      eyepieceHalo.scale.setScalar(1.35 + Math.sin(elapsed * 6.0) * 0.18);
    } else {
      const idlePitch = 0.44 + (nearTele ? 0.06 : 0) + Math.sin(elapsed * 0.45) * 0.025;
      const idleYaw = 0.32 + Math.sin(elapsed * 0.28) * 0.05;
      telescopePitch.rotation.x += (idlePitch - telescopePitch.rotation.x) * Math.min(1, dt * 2.2);
      eqMountYaw.rotation.y += (idleYaw - eqMountYaw.rotation.y) * Math.min(1, dt * 2.0);
      if (nearTele) focusWheelGroup.rotation.x += dt * 0.35;
      eyepieceMat.emissiveIntensity = (nearTele ? 1.15 : 0.45) + night * 0.35;
      eyepieceHaloMat.opacity = nearTele ? 0.52 : 0.22 + night * 0.16;
      eyepieceHalo.scale.setScalar(nearTele ? 1.05 : 0.78);
    }

    // 5. 3D 许愿流星雨飞行与金色星尘飘落
    let sdDirty = false;
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      if (!m.active) continue;
      if (m.delay > 0) {
        m.delay -= dt;
        continue;
      }
      m.age += dt;
      if (m.age >= m.life) {
        m.active = false;
        m.group.visible = false;
        continue;
      }
      m.group.visible = true;
      const t = m.age / m.life;
      m.group.position.addScaledVector(m.vel, dt);
      const fade = Math.sin(t * Math.PI);
      m.headMat.opacity = fade;
      m.tailMat.uniforms.uOpacity.value = fade * 0.95;
      m.flareMat.opacity = fade * 0.92;
      if (Math.random() < 0.75) {
        spawnStardust(m.group.position.x, m.group.position.y, m.group.position.z);
        sdDirty = true;
      }
    }

    for (let i = 0; i < stardustCount; i++) {
      const s = sdMeta[i];
      if (s.life > 0) {
        s.life -= dt;
        if (s.life <= 0) {
          sdPos[i * 3 + 1] = -999;
        } else {
          sdPos[i * 3] += s.vx * dt;
          sdPos[i * 3 + 1] += s.vy * dt;
          sdPos[i * 3 + 2] += s.vz * dt;
        }
        sdDirty = true;
      }
    }
    if (sdDirty) sdGeo.attributes.position.needsUpdate = true;

    // 6. 垂吊星藤水晶风铃共振 + 音管荧光涟漪 + 拱门星花脉动
    const distChime = Math.hypot(px, pz - (-1.4));
    const nearChimeBoost = distChime < 3.0 ? 0.22 : 0;
    chimeEnergy = Math.max(0, chimeEnergy - dt * 0.36);
    const totalSwing = 0.045 + wind * 0.14 + nearChimeBoost * 0.18 + chimeEnergy * 0.22;

    chimeAssemblies.forEach((ch) => {
      ch.pivot.rotation.z = Math.sin(elapsed * (2.1 + chimeEnergy * 2.2) + ch.phaseSeed) * totalSwing;
      ch.pivot.rotation.x = Math.cos(elapsed * 1.7 + ch.phaseSeed) * totalSwing * 0.55;
      ch.starPendant.rotation.y = elapsed * (1.2 + chimeEnergy * 3.8);
      ch.starMat.emissiveIntensity = 0.9 + night * 0.65 + chimeEnergy * 1.4;
      ch.haloMat.opacity = Math.min(0.95, 0.26 + night * 0.25 + chimeEnergy * 0.42);

      ch.tubes.forEach((tb) => {
        const wave = Math.sin(elapsed * (4.8 + chimeEnergy * 5.2) - tb.idx * 0.72 + ch.phaseSeed);
        tb.pivot.rotation.z = wave * (0.04 + wind * 0.09 + chimeEnergy * 0.26);
        tb.pivot.rotation.x = Math.cos(elapsed * 3.9 + tb.basePhase) * (0.03 + chimeEnergy * 0.14);
        const noteGlow = chimeEnergy > 0.05 ? Math.max(0, Math.sin(elapsed * 7.5 - tb.idx * 0.85)) * chimeEnergy * 1.85 : 0;
        tb.mat.emissiveIntensity = 0.38 + night * 0.45 + noteGlow;
      });
    });

    // 拱门星藤花朵柔和夜光呼吸与微风星芒自转
    const starFlowerGlow = 0.55 + night * 1.15 + dusk * 0.45 + chimeEnergy * 0.95 + Math.sin(elapsed * 2.4) * 0.16;
    starBloomMat.emissiveIntensity = starFlowerGlow;
    starBloomGoldMat.emissiveIntensity = starFlowerGlow * 0.9;
    roseBlueMat.emissiveIntensity = 0.22 + night * 0.42 + chimeEnergy * 0.35;
    roseWhiteMat.emissiveIntensity = 0.18 + night * 0.34 + chimeEnergy * 0.3;
    for (let i = 0; i < archBloomMeshes.length; i++) {
      const bm = archBloomMeshes[i];
      bm.rotation.y = elapsed * 0.65 + i * 0.5;
      const pulse = 0.92 + 0.16 * Math.sin(elapsed * 2.6 + i * 0.9) + chimeEnergy * 0.14;
      bm.scale.setScalar(pulse);
    }

    // 7. 萤光花粉之舞粒子群盘旋更新
    pollenBurst = Math.max(0, pollenBurst - dt * 0.24);
    const swirlMult = 1.0 + pollenBurst * 2.4;
    polMat.opacity = Math.min(0.96, 0.22 + night * 0.34 + pollenBurst * 0.48);
    polMat.size = 0.38 + pollenBurst * 0.28;
    for (let i = 0; i < pollenCount; i++) {
      const pd = polData[i];
      const a = pd.baseAngle + elapsed * pd.speed * swirlMult;
      const rad = pd.radius * (0.85 + 0.15 * Math.sin(elapsed * 1.3 + pd.phase)) + pollenBurst * 0.7;
      pd.y += dt * pd.lift * swirlMult;
      if (pd.y > 6.8) pd.y = 0.55;
      polPos[i * 3] = pd.centerX + Math.cos(a) * rad;
      polPos[i * 3 + 1] = pd.y + Math.sin(elapsed * 2.2 + pd.phase) * 0.22;
      polPos[i * 3 + 2] = -2.2 + Math.sin(a) * (1.6 + pollenBurst * 1.4);
    }
    polGeo.attributes.position.needsUpdate = true;

    // 8. 玻璃星灯逐盏点亮与铁艺宫灯、热茶雾气呼吸
    if (lanternsLit && lanternIgniteProgress < 1) {
      lanternIgniteProgress = Math.min(1, lanternIgniteProgress + dt * 1.15);
    } else if (!lanternsLit && lanternIgniteProgress > 0) {
      lanternIgniteProgress = Math.max(0, lanternIgniteProgress - dt * 1.4);
    }

    starLanterns.forEach((sl, idx) => {
      const staggered = THREE.MathUtils.clamp((lanternIgniteProgress - idx * 0.16) * 2.2, 0, 1);
      const baseLv = 0.32 + night * 0.72 + dusk * 0.55 + fog * 0.35;
      const litBoost = staggered * 1.25;
      const fl = 0.94 + 0.06 * Math.sin(elapsed * 7.6 + idx * 1.9);
      const total = (baseLv + litBoost) * fl;

      sl.coreMat.emissiveIntensity = total * 1.75;
      sl.haloMat.opacity = Math.min(0.95, total * 0.48);
      const haloScale = 2.0 + staggered * 1.55;
      sl.halo.scale.set(haloScale, haloScale, 1);
      if (sl.light) {
        sl.light.intensity = total * 2.55;
        sl.light.distance = 13 + staggered * 7.5;
      }
      // 微风摇摆
      sl.sway.rotation.z = Math.sin(elapsed * 1.9 + idx * 1.4) * (0.03 + wind * 0.08);
      sl.sway.rotation.x = Math.cos(elapsed * 1.5 + idx) * (0.02 + wind * 0.04);
    });

    for (let i = 0; i < cornerLamps.length; i++) cornerLamps[i].update(elapsed, env);

    // 茶杯袅袅热气（点亮暖灯或玩家靠近茶桌时更浓郁）
    const distTea = Math.hypot(px - 4.6, pz - (-0.3));
    const teaSteamBoost = (lanternsLit ? 1.35 : 1.0) + (distTea < 3.0 ? 0.3 : 0);
    steamMat.opacity = Math.min(0.45, (0.14 + night * 0.12) * teaSteamBoost);
    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      const cyc = (elapsed * st.speed + st.phase) % 1.0;
      st.sp.position.x = st.baseX + Math.sin(elapsed * 1.8 + st.phase * 3.0) * 0.12 + wind * cyc * 0.25;
      st.sp.position.y = 1.02 + cyc * 1.15;
      st.sp.position.z = st.baseZ + Math.cos(elapsed * 1.4 + st.phase) * 0.06;
      const sc = (0.14 + cyc * 0.26) * teaSteamBoost;
      st.sp.scale.set(sc, sc * 1.35, 1);
    }

    // 9. 远方公爵府花园树海、石灯、利维莫尔镇灯火与极远星月夜海更新
    for (let i = 0; i < gardenTrees.length; i++) gardenTrees[i].update(elapsed, env);
    for (let i = 0; i < gardenLanterns.length; i++) gardenLanterns[i].update(elapsed, env);

    const townGlow = Math.max(0.08, night * 1.05 + dusk * 0.72 + fog * 0.12);
    townLightsMat.uniforms.uTime.value = elapsed;
    townLightsMat.uniforms.uBrightness.value = townGlow;
    townLightsMat.uniforms.uFogFade.value = Math.max(0.22, 1.0 - fog * 0.72);
    townWinMat.emissiveIntensity = 0.25 + townGlow * 1.65;

    distantSea.update(elapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["balcony"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["balcony"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/balcony/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 远景精修层（Far Layer · R1 / R7）
 *
 * 视觉构成（严格零外部模块引入，所有依赖由 (THREE, ctx, built) 注入）：
 *   1. 可逆隐藏原场景远景低模占位网格（粗锥远山、球形低丘、方盒远镇剪影、暗色平海面及高遮挡杂色庭园树），
 *      完整保留流星雨、星尘尾迹、340 点摇曳城镇灯海（及凭栏远眺光波致意）与全部互动；dispose() 100% 复原。
 *   2. 挂载 assets/world3d/backdrops/balcony_far.webp（104×46 微弧星河银月雪峰全景环幕）：
 *      精确对齐宝瓶石栏地平线与三座星藤拱门取景框，同时兼顾 hero / near / far 四机位仰俯视野，
 *      让冰蓝宫殿城邦、连绵雪峰、斜贯银河与满月银辉层次分明地展露于露台栏杆之外。
 *   3. 远景银月光晕与十字星芒、银河高空繁星过渡穹帘、山谷雪雾飘带、双翼低矮覆雪冷杉衔接与星海微粒。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和羽化的山谷雪雾飘带贴图（四边无硬边） */
function createValleyMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.18, 0.56, 0.19, 0.34, 0.36],
    [0.37, 0.48, 0.25, 0.42, 0.54],
    [0.54, 0.52, 0.27, 0.40, 0.52],
    [0.72, 0.49, 0.23, 0.38, 0.44],
    [0.86, 0.58, 0.16, 0.30, 0.30],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(228, 243, 255, ${alpha})`);
    grad.addColorStop(0.52, `rgba(176, 212, 248, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(148, 192, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 银月冰蓝纤细十字星芒与柔光核心贴图 */
function createMoonGlintTexture(THREE, tracker) {
  const sz = 256;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  // 柔和银蓝月华外圈
  const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
  rad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  rad.addColorStop(0.18, 'rgba(224, 244, 255, 0.58)');
  rad.addColorStop(0.48, 'rgba(147, 197, 253, 0.22)');
  rad.addColorStop(1.0, 'rgba(96, 165, 250, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 纤细雅致的水平与垂直冰晶星芒线
  const drawRay = (angle, len, width, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0.0, 'rgba(186, 230, 253, 0)');
    g.addColorStop(0.35, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.65, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-len, -width * 0.5, len * 2, width);
    ctx.restore();
  };
  drawRay(0, cx * 0.94, 4.0, 0.65);
  drawRay(Math.PI * 0.5, cy * 0.88, 3.6, 0.58);
  drawRay(Math.PI * 0.25, cx * 0.52, 2.2, 0.30);
  drawRay(-Math.PI * 0.25, cx * 0.52, 2.2, 0.30);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏 balcony.js 中与高清全景弧幕冲突的低模远景占位网格：
 *  - z <= -50 的 4 座低模锥形远山
 *  - z <= -25 且水平缩放 >= 10 的 3 座球形低丘
 *  - z ∈ [-42, -24] 的方盒/圆锥远镇低模建筑剪影（严格保留 THREE.Points 摇曳城镇灯海）
 *  - z <= -40, y <= -4 的远海平面
 *  - z ∈ [-22.5, -7.2], y <= 3.8 的低层杂色花园树冠墙与平铺底盘（杜绝暖红/粉樱色高树遮挡雪峰与星夜宫殿）
 * 所有隐藏项完整记录原始 visible，于 dispose() 100% 复原，绝不触及流星雨、星尘、风铃、拱门与交互。
 */
function hideLowPolyFarPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || obj === built.group || !obj.visible) return;
    // 严格保留所有点云（340 点城镇灯海、流星尾迹星尘、萤光花粉）
    if (obj.isPoints) return;
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(wp);
    const geoType = obj.geometry ? obj.geometry.type : '';
    const mat = obj.material;
    const isAdditive = !!(mat && mat.blending === THREE.AdditiveBlending);

    let shouldHide = false;

    // 1. 极远低模圆锥远山占位（z <= -50）
    if (obj.isMesh && geoType === 'ConeGeometry' && wp.z <= -50) {
      shouldHide = true;
    }
    // 2. 低模球形远丘（z <= -25 且大缩放）
    else if (obj.isMesh && geoType === 'SphereGeometry' && wp.z <= -25 && obj.scale && obj.scale.x >= 10) {
      shouldHide = true;
    }
    // 3. 远镇低模方盒/圆锥/方窗剪影（z ∈ [-42, -24]，排除高空流星与加色光效）
    else if (
      obj.isMesh &&
      !isAdditive &&
      wp.z <= -24 &&
      wp.z >= -42 &&
      wp.y <= 5.5 &&
      (geoType === 'BoxGeometry' || geoType === 'ConeGeometry' || geoType === 'PlaneGeometry')
    ) {
      shouldHide = true;
    }
    // 4. 远方低平海面（z <= -40, y <= -4）
    else if (obj.isMesh && wp.z <= -40 && wp.y <= -4 && mat && mat.isShaderMaterial) {
      shouldHide = true;
    }
    // 5. 露台下方杂色高树冠墙与平铺花园底盘（z ∈ [-22.5, -7.2], y <= 3.8），保留高空流星与前景露台
    else if (obj.isMesh && !isAdditive && wp.z <= -7.2 && wp.z >= -22.5 && wp.y <= 3.8) {
      shouldHide = true;
    }
    // 6. 露台下方低层花园石灯外光晕精灵（z ∈ [-20, -8], y <= -2.5）
    else if (obj.isSprite && wp.z <= -8.0 && wp.z >= -20.0 && wp.y <= -2.5) {
      shouldHide = true;
    }

    if (shouldHide) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });

  return hidden;
}

/** 确定性伪随机生成器 */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
 * 远景精修层主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_far_layer';

  // 1. 可逆隐藏与全景环幕穿帮/遮挡的低模远景占位网格
  const hiddenPlaceholders = hideLowPolyFarPlaceholders(THREE, built);

  // 2. 挂载星夜观景露台宽幅微弧全景环幕（balcony_far.webp · 104×46）
  //    y = 5.6, z = -56（纵跨 y ∈ [-17.4, +28.6]）：
  //    - 宫殿灯海落于 y ≈ +1.5..+5.5（在 hero / near / far 三视角均清晰跃出 y=1.13 宝瓶石栏之上）
  //    - 北境雪峰落于 y ≈ +8..+13（从三座星藤石拱门中雄伟展现）
  //    - 银河斜带落于 y ≈ +13..+22，银月位于右上 y ≈ +23（兼顾 hero 与 far 广角仰拍）
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/balcony_far.webp',
    fallbackType: 'night',
    width: 104,
    height: 46,
    curveRadius: 68,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.88,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
  });
  backdrop.position.set(0, 5.6, -56);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 左右极外翼低矮月光雪杉树梢过渡（仅压稳露台两侧最外缘跌落感，严禁侵入中央宫殿与雪峰视野）
  const flankPines = [];
  const pineSpecs = [
    { x: -24.5, y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 701 },
    { x: -18.8, y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 709 },
    { x: 18.8,  y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 719 },
    { x: 24.5,  y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 733 },
  ];
  for (let i = 0; i < pineSpecs.length; i++) {
    const sp = pineSpecs[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      layers: isSoftware ? 5 : 7,
      color: 0xc2daf8,
      swayAmp: 0.022,
      withShadow: false,
      seed: sp.seed,
    });
    pine.position.set(sp.x, sp.y, sp.z);
    group.add(pine);
    flankPines.push(pine);
  }

  // 4. 冰月银辉双层光晕（精准对齐弧幕右上银月位置，随视差同步微移）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const moonGlintTex = createMoonGlintTexture(THREE, tracker);
  const moonBaseX = 35.1;
  const moonBaseY = 23.1;
  const moonBaseZ = -44.8;

  let moonOuterAura = null;
  let moonOuterMat = null;
  let moonGlint = null;
  let moonGlintMat = null;

  if (glowTex) {
    moonOuterMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonOuterAura = new THREE.Sprite(moonOuterMat);
    moonOuterAura.position.set(moonBaseX, moonBaseY, moonBaseZ);
    moonOuterAura.scale.set(28, 28, 1);
    moonOuterAura.renderOrder = -4;
    group.add(moonOuterAura);
  }

  if (moonGlintTex) {
    moonGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: moonGlintTex,
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonGlint = new THREE.Sprite(moonGlintMat);
    moonGlint.position.set(moonBaseX, moonBaseY, moonBaseZ + 0.6);
    moonGlint.scale.set(17, 17, 1);
    moonGlint.renderOrder = -3;
    group.add(moonGlint);
  }

  // 银河中心极柔和冰蓝天光晕（增强银河星云的纵深层次）
  let galaxyAura = null;
  let galaxyAuraMat = null;
  if (glowTex) {
    galaxyAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    galaxyAura = new THREE.Sprite(galaxyAuraMat);
    galaxyAura.position.set(-7.5, 19.5, -49.5);
    galaxyAura.scale.set(42, 22, 1);
    galaxyAura.renderOrder = -5;
    group.add(galaxyAura);
  }

  // 5. 山谷星河轻云雾飘带（衔接露台下方与远方雪谷，随夜风与雾气缓缓流动）
  const mistRibbonTex = createValleyMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];
  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -28, y: -4.2, z: -38.5, w: 38, h: 7.8, baseOp: 0.22, speed: 0.24, phase: 0.4 },
      { x: -4,  y: -4.8, z: -41.0, w: 46, h: 8.6, baseOp: 0.24, speed: 0.20, phase: 1.8 },
      { x: 26,  y: -4.1, z: -39.2, w: 40, h: 7.6, baseOp: 0.21, speed: 0.22, phase: 3.1 },
      { x: -18, y: 1.4,  z: -45.5, w: 36, h: 6.4, baseOp: 0.13, speed: -0.18, phase: 4.2 },
      { x: 16,  y: 2.2,  z: -46.2, w: 38, h: 6.6, baseOp: 0.12, speed: -0.16, phase: 5.5 },
      { x: -10, y: 17.8, z: -48.0, w: 44, h: 7.4, baseOp: 0.08, speed: 0.14, phase: 2.4 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: 0xdbeeff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -4;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 6. 苍穹高空银河繁星点阵（衔接弧幕顶部与真实星穹，确保 far 广角仰拍星海浩瀚自然）
  const starCount = isSoftware ? 96 : 180;
  const starRng = makeRng(20261205);
  const stPos = new Float32Array(starCount * 3);
  const stCol = new Float32Array(starCount * 3);
  const stSize = new Float32Array(starCount);
  const stPhase = new Float32Array(starCount);
  const palette = [
    new THREE.Color(0xf8fbff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xdbeafe),
  ];

  for (let i = 0; i < starCount; i++) {
    const inGalaxyBand = i < starCount * 0.58;
    let sx;
    let sy;
    let sz;
    if (inGalaxyBand) {
      // 沿左上至中右的斜向银河轴排布
      const t = starRng();
      sx = -42 + t * 58 + (starRng() - 0.5) * 14;
      sy = 34 - t * 18 + (starRng() - 0.5) * 8.5;
      sz = -44 - starRng() * 9;
    } else {
      sx = (starRng() - 0.5) * 96;
      sy = 16 + starRng() * 26;
      sz = -42 - starRng() * 11;
    }
    stPos[i * 3] = sx;
    stPos[i * 3 + 1] = sy;
    stPos[i * 3 + 2] = sz;

    const c = palette[Math.floor(starRng() * palette.length)];
    stCol[i * 3] = c.r;
    stCol[i * 3 + 1] = c.g;
    stCol[i * 3 + 2] = c.b;

    stSize[i] = inGalaxyBand ? (10 + starRng() * 14) : (8 + starRng() * 12);
    stPhase[i] = starRng() * Math.PI * 2;
  }

  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(stCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(stSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(stPhase, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const starMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.42 + 0.58 * sin(uTime * (1.4 + fract(aPhase) * 1.9) + aPhase * 4.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / max(12.0, -mv.z)), 1.5, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 7.5);
        float crossRay = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.0)
          + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.0);
        float alpha = clamp(core + crossRay * 0.28, 0.0, 1.0) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));
  const celestialStars = new THREE.Points(starGeo, starMat);
  celestialStars.renderOrder = -3;
  group.add(celestialStars);

  // 7. 远方星海微粒漂浮层（H.createSunbeamDustMotes · 双纵深带）
  const farStarMotesLow = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 48 : 112,
    width: 52,
    height: 16,
    depth: 12,
    colors: [0xf0f9ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
    size: 22,
    opacity: 0.68,
    speed: 0.22,
    seed: 317,
  });
  farStarMotesLow.position.set(0, 7.8, -28.0);
  if (farStarMotesLow.points) farStarMotesLow.points.renderOrder = -2;
  group.add(farStarMotesLow);

  const farStarMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 56,
    height: 18,
    depth: 12,
    colors: [0xe0f2fe, 0x93c5fd, 0xf8fbff, 0xfde68a],
    size: 24,
    opacity: 0.62,
    speed: 0.18,
    seed: 449,
  });
  farStarMotesHigh.position.set(0, 19.5, -39.0);
  if (farStarMotesHigh.points) farStarMotesHigh.points.renderOrder = -2;
  group.add(farStarMotesHigh);

  // ==========================================================================
  // 零每帧 GC 动态氛围同步 update(dt, elapsed, env)
  // ==========================================================================
  const bdNightCol = new THREE.Color(0xedf4ff);
  const bdDuskCol = new THREE.Color(0xebd2e4);
  const bdDawnCol = new THREE.Color(0xdfefff);
  const mistNightCol = new THREE.Color(0x9ec2ec);
  const mistDuskCol = new THREE.Color(0xdcb8cc);
  const mistDawnCol = new THREE.Color(0xe4f1ff);
  const auraNightCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraDawnCol = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const sunF = e.sunFactor ?? 0;
    const duskF = e.duskFactor ?? 0;
    const nightF = e.nightFactor ?? 1;
    const fog = e.fogDensity ?? 0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0;

    const camX = typeof e.cameraX === 'number'
      ? e.cameraX
      : Math.max(-9, Math.min(9, e.playerX || 0));

    // 1. 全景弧幕视差与星夜保真光度调校（保持夜晚星河、银月与雪峰通透明亮）
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      tmpCol.copy(bdNightCol);
      if (duskF > 0.01) tmpCol.lerp(bdDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpCol.lerp(bdDawnCol, sunF * 0.55);
      if (fog > 0.02) tmpCol.lerp(mistNightCol, Math.min(0.38, fog * 0.38));
      backdrop.material.color.copy(tmpCol);

      const baseLum = 0.72 + nightF * 0.28 + duskF * 0.14 + sunF * 0.12;
      const fogAtten = Math.max(0.55, 1.0 - fog * 0.34);
      backdrop.material.emissiveIntensity = baseLum * fogAtten + flash * 0.42;
    }

    // 2. 银月冰华光晕与银河天光呼吸（随弧幕视差同步偏移）
    const parallaxShift = Math.max(-9.3, Math.min(9.3, camX * 0.22));
    const moonVisibility = Math.max(0.18, nightF * 1.0 + duskF * 0.55 + sunF * 0.18) * Math.max(0.35, 1.0 - fog * 0.55);
    const moonBreath = 0.90 + 0.10 * Math.sin(elapsed * 0.85);

    if (moonOuterAura && moonOuterMat) {
      moonOuterAura.position.x = moonBaseX + parallaxShift;
      tmpCol.copy(auraNightCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.45);
      if (sunF > 0.01) tmpCol.lerp(auraDawnCol, sunF * 0.4);
      moonOuterMat.color.copy(tmpCol);
      moonOuterMat.opacity = Math.min(0.56, 0.34 * moonVisibility * moonBreath + flash * 0.22);
      const s = 27.5 + 2.2 * moonBreath;
      moonOuterAura.scale.set(s, s, 1);
    }

    if (moonGlint && moonGlintMat) {
      moonGlint.position.x = moonBaseX + parallaxShift;
      moonGlintMat.opacity = Math.min(0.68, 0.44 * moonVisibility * (0.86 + 0.14 * Math.sin(elapsed * 1.65)));
      const gs = 16.5 + 1.4 * Math.sin(elapsed * 1.1);
      moonGlint.scale.set(gs, gs, 1);
    }

    if (galaxyAura && galaxyAuraMat) {
      galaxyAura.position.x = -7.5 + parallaxShift * 0.85;
      galaxyAuraMat.opacity = Math.min(0.32, (0.04 + nightF * 0.16 + duskF * 0.06) * moonBreath * Math.max(0.35, 1 - fog * 0.5));
    }

    // 3. 山谷轻云雾飘带缓动
    tmpCol.copy(mistNightCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (sunF > 0.01) tmpCol.lerp(mistDawnCol, sunF * 0.72);
    const windMult = 0.75 + wind * 1.5;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.13 * windMult + sp.phase) * 4.5 + camX * 0.14;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * 0.32;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.42, sp.baseOp * (0.85 + fog * 1.45 + nightF * 0.15) + flash * 0.1);
    }

    // 4. 极外翼覆雪冷杉微风拂动
    for (let i = 0; i < flankPines.length; i++) {
      flankPines[i].update(elapsed + i * 0.7, e);
    }

    // 5. 高空繁星穹帘与远方星海微粒
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uOpacity.value = Math.max(0.08, (nightF * 0.96 + duskF * 0.42 + sunF * 0.08) * Math.max(0.28, 1.0 - fog * 0.65));

    farStarMotesLow.update(safeDt, elapsed, e);
    farStarMotesHigh.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/balcony/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 近景框景与中景建筑精修层（Near Layer · R2 / R3 / R4 / R7）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceNear(THREE, ctx, built)
 *   - 新增 PointLight = 0（预算全数留予 props.js 精工冰蓝星灯柱）
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z >= 3.42），中央 x ∈ [-4.9, +4.9] 全净空，
 *     确保 hero / near / props / far 四机位零遮挡且可行走区完全畅通
 *   - 对原场景花钵粗糙多面体低模花团实行可逆隐藏并于 dispose() 100% 复原，原位精换分层冰白月季花丛
 */

function hideChunkyUrnBlobs(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.visible || !obj.geometry) return;
    if (obj.geometry.type !== 'DodecahedronGeometry') return;
    obj.getWorldPosition(wp);
    // 仅隐藏栏杆 5 座石花盆顶部（z <= -2.65, y ∈ [1.45, 2.05]）与前翼 2 座花盆（|x| >= 13.6, z >= 2.85）的粗糙多面体花团
    const isPierUrnBlob = wp.z <= -2.65 && wp.y >= 1.45 && wp.y <= 2.05;
    const isFrontPotBlob = Math.abs(wp.x) >= 13.6 && wp.z >= 2.85 && wp.y <= 1.15;
    if (isPierUrnBlob || isFrontPotBlob) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.0,
    maxZ: 2.6,
  };
  const fgMinZ = Math.max(3.15, (walkBounds.maxZ || 2.6) + 0.55);

  const hiddenUrnBlobs = hideChunkyUrnBlobs(THREE, built);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全数归 tracker 托管释放）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.024,
      roughnessMap: marbleRough,
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.36,
      metalness: 0.08,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 1),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 1),
      roughness: 0.54,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202a3d,
      bumpMap: ironBump,
      bumpScale: 0.022,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.84,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c678,
      roughness: 0.24,
      metalness: 0.88,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf0ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.88,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3e34,
      roughness: 0.82,
      metalness: 0.04,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.24,
      roughness: 0.46,
      metalness: 0.04,
    })),
    frostBlueRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xaad4ff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.36,
      roughness: 0.42,
      metalness: 0.06,
    })),
    starBudGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 1.25,
      roughness: 0.18,
    })),
  };

  const swayingFabrics = [];
  const foliageClusters = [];
  const wetPuddles = [];
  const starCrystalFinials = [];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0e1729 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 精雕冰白/霜蓝月季簇辅助构建器（替代粗糙十二面体，零荧光粉）
  const petalOuterGeo = tracker.geo(new THREE.SphereGeometry(0.055, 8, 6));
  const petalInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));
  function addSculptedMoonRoses(parent, cx, cy, cz, count = 6, spread = 0.20, seed = 1) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seed * 0.41;
      const r = spread * (0.35 + ((i * 37 + seed * 13) % 10) * 0.065);
      const rx = cx + Math.cos(a) * r;
      const rz = cz + Math.sin(a) * r;
      const ry = cy + (i % 3) * 0.042;
      const isBlue = i % 2 === 1;
      const outer = new THREE.Mesh(petalOuterGeo, isBlue ? mats.frostBlueRose : mats.whiteRose);
      outer.position.set(rx, ry, rz);
      outer.scale.set(1.12, 0.72, 1.12);
      const inner = new THREE.Mesh(petalInnerGeo, isBlue ? mats.whiteRose : mats.frostBlueRose);
      inner.position.set(rx, ry + 0.025, rz);
      inner.rotation.y = a;
      parent.add(outer, inner);
    }
  }

  // =========================================================================
  // R2. 前景电影级框景（严格位于 z > walkBounds.maxZ + 0.5，中央 x ∈ [-4.9, +4.9] 全净空）
  //     左右哥特拱角石柱 + 冰雕雪瓷栏柱墩 + 垂落夜光星藤花蔓 + 晚风冰丝银纱帷幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'balcony_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 左右前景哥特拱角石柱（内柱边缘精准落于 x = ±5.55, z = 3.42，完整框取 hero 与 far 边缘且零侵扰 near/props）
  const fgArchZ = Math.max(fgMinZ + 0.77, 3.92);
  const fgArchSpecs = [
    { side: -1, x: -8.65, z: fgArchZ, ry: 0.16 },
    { side: 1,  x: 8.65,  z: fgArchZ, ry: -0.16 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.4,
      frameWidth: 0.44,
      depth: 0.52,
      springRatio: 0.62,
      color: 0xeef5ff,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, sp.z);
    arch.rotation.y = sp.ry;

    // 柱肩冰晶菱饰与鎏金悬坠
    const innerPierX = -sp.side * (5.4 * 0.5 + 0.22);
    const crystalGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), mats.iceCrystal);
    crystalGem.scale.set(0.82, 1.55, 0.82);
    crystalGem.position.set(innerPierX, 5.48, 0.28);
    arch.add(crystalGem);
    starCrystalFinials.push({ mesh: crystalGem, phase: i * 1.9, baseY: 5.48 });

    fgGroup.add(arch);
  }

  // 2.2 左右前景冰雕雪瓷栏杆柱墩与铸铁雕花栏板（x ∈ [-13.6, -5.85] 与 [+5.85, +13.6]，z = 3.88）
  const fgPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.19, 0.78),
    new THREE.Vector2(0.25, 0.88),
    new THREE.Vector2(0.27, 0.96),
    new THREE.Vector2(0.16, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ];
  const fgPierGeo = tracker.geo(new THREE.LatheGeometry(fgPierProfile, 8));
  const fgCrystalGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
  const fgGoldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.018, 6, 16));
  fgGoldCollarGeo.rotateX(Math.PI * 0.5);

  const fgPierXs = [-13.6, -10.6, -5.85, 5.85, 10.6, 13.6];
  const fgRailZ = Math.max(fgMinZ + 0.72, 3.88);
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Mesh(fgPierGeo, mats.marbleRelief);
    pier.position.set(px, 0, fgRailZ);
    pier.rotation.y = Math.PI / 8;
    pier.castShadow = true;

    const collar = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collar.position.set(px, 0.88, fgRailZ);

    const crystal = new THREE.Mesh(fgCrystalGeo, mats.iceCrystal);
    crystal.scale.set(0.85, 1.65, 0.85);
    crystal.position.set(px, 1.24, fgRailZ);
    starCrystalFinials.push({ mesh: crystal, phase: i * 0.85, baseY: 1.24 });

    fgGroup.add(pier, collar, crystal);
    addContactShadow(px, fgRailZ, 0.82, 0.82, 0.42, { shape: 'oval' });
  }

  // 外翼冰雕铸铁花艺栏板（严格避开中央 [-5.85, +5.85]）
  const fgRailSpans = [
    { x0: -13.6, x1: -10.6 },
    { x0: -10.6, x1: -5.85 },
    { x0: 5.85,  x1: 10.6 },
    { x0: 10.6,  x1: 13.6 },
  ];
  const scrollRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 6, 16));
  const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.76, 6));
  for (let i = 0; i < fgRailSpans.length; i++) {
    const sp = fgRailSpans[i];
    const len = sp.x1 - sp.x0 - 0.36;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.09, 0.24)), mats.marbleRelief);
    topRail.position.set(midX, 0.90, fgRailZ);
    const botPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.12, 0.22)), mats.marblePlinth);
    botPlinth.position.set(midX, 0.06, fgRailZ);
    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.028, 0.18)), mats.champagneGold);
    goldFillet.position.set(midX, 0.96, fgRailZ);
    fgGroup.add(topRail, botPlinth, goldFillet);

    const segs = Math.max(3, Math.round(len / 0.72));
    for (let k = 0; k < segs; k++) {
      const sx = (sp.x0 + 0.22) + ((k + 0.5) / segs) * (sp.x1 - sp.x0 - 0.44);
      const ring = new THREE.Mesh(scrollRingGeo, mats.wroughtIron);
      ring.position.set(sx, 0.48, fgRailZ);
      const picket = new THREE.Mesh(picketGeo, mats.wroughtIron);
      picket.position.set(sx, 0.48, fgRailZ);
      fgGroup.add(ring, picket);
    }
  }

  // 2.3 前景左右攀柱夜光星藤 + 垂落冰蓝白月季花蔓（H.createLayeredFoliageCluster · 纯银白/冰蓝/夜翠色调）
  const fgStarBudGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  [-1, 1].forEach((side, sIdx) => {
    const anchorX = side * 5.65;
    const anchorZ = fgArchZ - 0.42;
    const stemPts = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const ang = t * Math.PI * 3.2 + (side > 0 ? Math.PI : 0);
      stemPts.push(new THREE.Vector3(
        anchorX + Math.cos(ang) * 0.24 - side * t * 0.28,
        0.55 + t * 5.95,
        anchorZ + Math.sin(ang) * 0.20
      ));
    }
    const vineCurve = new THREE.CatmullRomCurve3(stemPts);
    fgGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 24, 0.032, 6, false)), mats.vineStem));

    for (let k = 3; k <= 13; k += 2) {
      const p = stemPts[k];
      const bud = new THREE.Mesh(fgStarBudGeo, mats.starBudGlow);
      bud.position.set(p.x, p.y, p.z + 0.07);
      fgGroup.add(bud);
      if (k % 4 === 3) addSculptedMoonRoses(fgGroup, p.x, p.y, p.z + 0.05, 3, 0.14, k + sIdx * 9);
    }

    // 上角垂挂分层星藤与霜蓝月季枝蔓（严格外偏 |x| >= 5.0，绝不侵入中央主轴与 near/props 视野）
    const vineSpecs = [
      { x: side * 5.88, y: 6.48, z: fgArchZ - 0.30, style: 'frostBloom', w: 1.48, h: 2.30, color: 0xe6f3ff, seed: 811 + sIdx * 31 },
      { x: side * 6.75, y: 6.95, z: fgArchZ - 0.22, style: 'ivy',        w: 1.62, h: 2.15, color: 0xb8d9e8, seed: 823 + sIdx * 31 },
      { x: side * 7.75, y: 7.25, z: fgArchZ - 0.12, style: 'frostBloom', w: 1.82, h: 2.05, color: 0xdbeeff, seed: 839 + sIdx * 31 },
    ];
    for (let v = 0; v < vineSpecs.length; v++) {
      const vs = vineSpecs[v];
      const vine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: vs.style,
        width: vs.w,
        height: vs.h,
        depth: 0.45,
        layers: isSoftware ? 4 : 6,
        color: vs.color,
        swayAmp: 0.052,
        withShadow: false,
        seed: vs.seed,
      });
      vine.position.set(vs.x, vs.y, vs.z);
      fgGroup.add(vine);
      foliageClusters.push(vine);
    }
  });

  // 2.4 前景晚风冰丝银纱束腰帷幔（H.createDrapedFabricBanner · 内缘与挂杆均稳居 |x| >= 4.95，柔和虚化取景框）
  const curtainZ = fgArchZ - 0.28;
  [-1, 1].forEach((side, idx) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.84,
      height: 4.85,
      primaryColor: '#c6dff8',
      accentColor: '#e6c678',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(side * 5.58, 3.02, curtainZ);
    curtain.rotation.y = -side * 0.16;
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.84;
    }
    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: 0.9 + idx * 2.1, windScale: 0.85 });

    // 束腰香槟金丝绳环
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 16)), mats.champagneGold);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.25, 0.56, 1.0);
    tie.position.set(side * 5.58, 2.38, curtainZ + 0.04);
    fgGroup.add(tie);

    // 上角拱肩斜挂冰纱垂幔
    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.52,
      height: 0.72,
      primaryColor: '#1b479e',
      accentColor: '#e6c678',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.08,
      tieBack: false,
      fringe: true,
      withRod: false,
      anchor: 'center',
    });
    swag.position.set(side * 6.38, 6.72, curtainZ + 0.06);
    swag.rotation.z = side * 0.36;
    fgGroup.add(swag);
    swayingFabrics.push({ handle: swag, phase: 2.4 + idx * 1.7, windScale: 0.55 });
  });

  // =========================================================================
  // R3. 中景建筑立面解积木化（三座石拱门 + 双出口建筑立面 + 宝瓶柱帽/齿饰/铸铁栏板）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'balcony_near_midground_architecture';
  group.add(midGroup);

  // 3.1 为三座星藤石拱门加装斜角尖拱哥特石拱框（H.createExtrudedGothicArch）
  const mainArchOverlays = [
    { x: 0.0,  w: 4.66, h: 7.42, fw: 0.34, d: 0.56, spring: 0.65 },
    { x: -8.4, w: 3.56, h: 6.38, fw: 0.30, d: 0.50, spring: 0.66 },
    { x: 8.4,  w: 3.56, h: 6.38, fw: 0.30, d: 0.50, spring: 0.66 },
  ];
  for (let i = 0; i < mainArchOverlays.length; i++) {
    const ao = mainArchOverlays[i];
    const gArch = H.createExtrudedGothicArch(tracker, {
      width: ao.w,
      height: ao.h,
      frameWidth: ao.fw,
      depth: ao.d,
      springRatio: ao.spring,
      color: 0xeaf3fe,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    gArch.position.set(ao.x, 0, -2.88);
    midGroup.add(gArch);

    // 拱门双柱柱头外侧加装精致冰晶星芒石雕托耳
    const halfSpan = ao.w * 0.5 + ao.fw * 0.5;
    [-halfSpan, halfSpan].forEach((sx) => {
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.24, 0.72)), mats.ashlarTrim);
      corbel.position.set(ao.x + sx, ao.h * ao.spring - 0.14, -2.88);
      midGroup.add(corbel);
    });
  }

  // 3.2 左右双出口建筑立面哥特石框、窗花肋与大理石浮雕护墙板精修
  const exitFacades = [
    { x: -15.22, rotY: Math.PI * 0.5, isStudy: false },
    { x: 15.22,  rotY: -Math.PI * 0.5, isStudy: true },
  ];
  const dadoFrameGeo = tracker.geo(new THREE.BoxGeometry(1.12, 2.35, 0.08));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(0.92, 2.12, 0.10));
  const doorDentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));

  for (let i = 0; i < exitFacades.length; i++) {
    const ef = exitFacades[i];
    const fg = new THREE.Group();
    fg.position.set(ef.x, 0, 0.6);
    fg.rotation.y = ef.rotY;
    midGroup.add(fg);

    // 出口门洞斜角哥特尖拱石框
    const portalArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.34,
      frameWidth: 0.28,
      depth: 0.36,
      springRatio: 0.66,
      color: 0xeaf2fc,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    portalArch.position.set(0, 0, 0.06);
    fg.add(portalArch);

    // 门框左右两侧大理石微浮雕壁板（消除素平板感）
    [-1.88, 1.88].forEach((ox) => {
      const outer = new THREE.Mesh(dadoFrameGeo, mats.marblePlinth);
      outer.position.set(ox, 1.65, -0.02);
      const inner = new THREE.Mesh(dadoInnerGeo, mats.marbleRelief);
      inner.position.set(ox, 1.65, 0.0);
      const pin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.champagneGold);
      pin.position.set(ox, 2.58, 0.06);
      fg.add(outer, inner, pin);
    });

    // 檐口下排哥特石雕齿饰
    for (let dx = -1.95; dx <= 1.96; dx += 0.39) {
      const dent = new THREE.Mesh(doorDentilGeo, mats.ashlarDentil);
      dent.position.set(dx, 5.58, 0.24);
      fg.add(dent);
    }

    // 右出口书房落地彩窗增加手锻铸铁放射状门楣窗肋
    if (ef.isStudy) {
      for (let r = 1; r <= 5; r++) {
        const ang = (r / 6) * Math.PI;
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 6)), mats.wroughtIron);
        rib.position.set(Math.cos(ang) * 0.56, 4.2 + Math.sin(ang) * 0.56, -0.14);
        rib.rotation.z = ang - Math.PI * 0.5;
        fg.add(rib);
      }
      const fanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.022, 6, 18, Math.PI)), mats.wroughtIron);
      fanRing.position.set(0, 4.2, -0.14);
      fg.add(fanRing);
    }

    // 出口石阶雪瓷斜切压边与香槟金防滑嵌条（R4）
    const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.92, 0.045, 0.94)), mats.marbleRelief);
    stepTrim.position.set(0, 0.145, 0.18);
    const stepGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.94, 0.025, 0.05)), mats.champagneGold);
    stepGold.position.set(0, 0.155, 0.64);
    fg.add(stepTrim, stepGold);
  }

  // 3.3 宝瓶石栏 9 座方墩 PBR 大理石浮雕柱帽、基座线脚、鎏金星徽 + 精换分层白月季花丛
  const pierXs = [-15.6, -12, -8, -4, 0, 4, 8, 12, 15.6];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.16, 0.68));
  const pierCrownGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.09, 0.72));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.045, 0.60));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const baseCollar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -3.1);
    const crown = new THREE.Mesh(pierCrownGeo, mats.marbleRelief);
    crown.position.set(px, 1.24, -3.1);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 1.11, -3.1);
    const boss = new THREE.Mesh(pierBossGeo, mats.champagneGold);
    boss.scale.set(1.0, 1.0, 0.35);
    boss.position.set(px, 0.64, -2.81);
    midGroup.add(baseCollar, crown, goldBand, boss);

    // 原花盆顶部精换分层冰白/霜蓝月季簇（替换粗糙 DodecahedronGeometry）
    if (i % 2 === 0) {
      const urnFlora = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.62,
        height: 0.44,
        depth: 0.62,
        layers: isSoftware ? 4 : 6,
        color: 0xeef6ff,
        swayAmp: 0.022,
        withShadow: false,
        seed: 511 + i * 17,
      });
      urnFlora.position.set(px, 1.58, -3.1);
      midGroup.add(urnFlora);
      foliageClusters.push(urnFlora);
      addSculptedMoonRoses(midGroup, px, 1.72, -3.1, 6, 0.20, 41 + i * 7);
    } else {
      // 石球底座镶金颈环
      const orbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 6, 16)), mats.champagneGold);
      orbRing.rotation.x = Math.PI * 0.5;
      orbRing.position.set(px, 1.38, -3.1);
      midGroup.add(orbRing);
    }
  }

  // 前翼 2 座低矮月季石盆同步精换高精分层冰白月季（±14.4, z = 3.25）
  [-14.4, 14.4].forEach((fx, idx) => {
    const potFlora = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.88,
      height: 0.56,
      depth: 0.88,
      layers: isSoftware ? 5 : 7,
      color: 0xeef6ff,
      swayAmp: 0.026,
      withShadow: false,
      seed: 601 + idx * 19,
    });
    potFlora.position.set(fx, 0.54, 3.25);
    midGroup.add(potFlora);
    foliageClusters.push(potFlora);
    addSculptedMoonRoses(midGroup, fx, 0.72, 3.25, 8, 0.28, 73 + idx * 11);

    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.024, 8, 20)), mats.champagneGold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(fx, 0.55, 3.25);
    midGroup.add(potRim);
  });

  // 3.4 露台后沿挑檐石雕齿饰（InstancedMesh 52 枚）与栏杆背后铸铁花艺镂空栏板
  {
    const dentGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentCount = 52;
    const dentInst = new THREE.InstancedMesh(dentGeo, mats.ashlarDentil, dentCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentCount; i++) {
      const dx = -15.3 + (i / (dentCount - 1)) * 30.6;
      dummy.position.set(dx, -0.24, -3.62);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentInst.setMatrixAt(i, dummy.matrix);
    }
    dentInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentInst);

    // 铸铁星纹花艺栏板嵌于宝瓶柱外侧（z = -3.26），立体强化栏杆通透层次
    const filigreeRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 6, 16));
    const filigreeStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
    const ringCoords = [];
    for (let seg = 0; seg < pierXs.length - 1; seg++) {
      const x0 = pierXs[seg] + 0.65;
      const x1 = pierXs[seg + 1] - 0.65;
      const n = Math.max(3, Math.floor((x1 - x0) / 0.78));
      for (let k = 0; k < n; k++) {
        ringCoords.push(x0 + ((k + 0.5) / n) * (x1 - x0));
      }
    }
    const fRingInst = new THREE.InstancedMesh(filigreeRingGeo, mats.wroughtIron, ringCoords.length);
    const fStarInst = new THREE.InstancedMesh(filigreeStarGeo, mats.champagneGold, ringCoords.length);
    for (let i = 0; i < ringCoords.length; i++) {
      dummy.position.set(ringCoords[i], 0.58, -3.26);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1.15, 1);
      dummy.updateMatrix();
      fRingInst.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(1, 1, 0.35);
      dummy.updateMatrix();
      fStarInst.setMatrixAt(i, dummy.matrix);
    }
    fRingInst.instanceMatrix.needsUpdate = true;
    fStarInst.instanceMatrix.needsUpdate = true;
    midGroup.add(fRingInst, fStarInst);
  }

  // =========================================================================
  // R4. 雨露月光水镜（H.createWetPuddleMirror）、中央罗盘石嵌边与全场景接触阴影贴片
  // =========================================================================

  // 4.1 中央观星罗盘雪瓷大理石嵌边环（消除贴片感，高度仅 0.018m 绝不绊脚）
  const compassFrameRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.24, 0.028, 8, 48)),
    mats.champagneGold
  );
  compassFrameRing.rotation.x = Math.PI * 0.5;
  compassFrameRing.position.set(0, 0.015, 0.15);
  const compassOuterStone = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.25, 2.42, 48)),
    mats.marblePlinth
  );
  compassOuterStone.rotation.x = -Math.PI * 0.5;
  compassOuterStone.position.set(0, 0.010, 0.15);
  group.add(compassFrameRing, compassOuterStone);

  // 4.2 露台边缘 4 处雅致夜露月光水镜（映照银月星芒与暖金灯影，严格避开中央罗盘）
  const puddleSpecs = [
    { x: -2.95, z: 1.05, rx: 1.18, rz: 0.66, col: 0x99c8f5, op: 0.66, always: true,  seed: 101 },
    { x: 3.15,  z: 1.08, rx: 1.12, rz: 0.64, col: 0xa6d0fa, op: 0.64, always: true,  seed: 202 },
    { x: -7.95, z: -1.62, rx: 1.42, rz: 0.74, col: 0x8ab8eb, op: 0.62, always: false, seed: 303 },
    { x: 8.65,  z: -1.88, rx: 1.32, rz: 0.70, col: 0x93c5fd, op: 0.60, always: false, seed: 404 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      ripples: true,
      alwaysRipple: ps.always,
      y: 0.011,
      seed: ps.seed,
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    wetPuddles.push(puddle);
  }

  // 4.3 全场景既有柱脚、栏杆墩、望远镜、茶桌椅、星灯架、宫灯与花盆接触阴影贴片（彻底消除悬浮感）
  // 三座星藤石拱门 6 处双柱基座
  [-10.25, -6.55, -2.4, 2.4, 6.55, 10.25].forEach((ax) => {
    addContactShadow(ax, -2.84, 1.38, 1.24, 0.44, { shape: 'rect' });
  });
  // 后沿 9 座宝瓶石墩与连续栏杆底槛柔和阴影带
  pierXs.forEach((px) => {
    addContactShadow(px, -3.0, 1.05, 0.88, 0.38, { shape: 'rect' });
  });
  for (let sx = -12.0; sx <= 12.01; sx += 6.0) {
    addContactShadow(sx, -2.92, 6.4, 0.48, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 左右双出口石阶与门柱
  addContactShadow(-14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  addContactShadow(14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  // 主黄铜天文望远镜三脚架与星图小圆桌
  addContactShadow(-3.8, -1.95, 1.65, 1.65, 0.44, { shape: 'oval' });
  addContactShadow(-5.25, -1.85, 0.96, 0.96, 0.40, { shape: 'oval' });
  // 既有铸铁茶桌、两把铸铁茶椅与星灯悬臂柱脚
  addContactShadow(4.6, -1.55, 1.82, 1.82, 0.44, { shape: 'oval' });
  addContactShadow(3.48, -1.41, 0.88, 0.88, 0.38, { shape: 'oval' });
  addContactShadow(5.72, -1.41, 0.88, 0.88, 0.38, { shape: 'oval' });
  addContactShadow(5.55, -2.6, 0.72, 0.72, 0.40, { shape: 'oval' });
  // 左右前景铁艺双头宫灯与月季石盆
  [-12.2, 12.2].forEach((lx) => addContactShadow(lx, 2.9, 1.15, 1.15, 0.42, { shape: 'oval' }));
  [-14.4, 14.4].forEach((fx) => addContactShadow(fx, 3.25, 1.25, 1.25, 0.44, { shape: 'oval' }));

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const breezeEnv = { windStrength: 0.25 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const night = e.nightFactor ?? 1;

    // 1. 晚风拂动前景冰丝银纱帷幔（软渲染环境隔帧分批更新）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      breezeEnv.windStrength = (0.24 + wind * 0.65) * item.windScale;
      item.handle.update(elapsed + item.phase, breezeEnv);
    }

    // 2. 前景垂落星藤与花钵冰白月季微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(elapsed + i * 0.55, e);
    }

    // 3. 冰晶柱顶星芒柔光呼吸
    mats.iceCrystal.emissiveIntensity = 0.26 + night * 0.38 + Math.sin(elapsed * 1.9) * 0.08;
    for (let i = 0; i < starCrystalFinials.length; i++) {
      const sc = starCrystalFinials[i];
      sc.mesh.rotation.y = elapsed * 0.45 + sc.phase;
    }

    // 4. 月光水镜微波泛辉与雨滴涟漪
    for (let i = 0; i < wetPuddles.length; i++) {
      wetPuddles[i].update(elapsed + i * 0.6, e);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenUrnBlobs.length; i++) {
      const item = hiddenUrnBlobs[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenUrnBlobs.length = 0;
    swayingFabrics.length = 0;
    foliageClusters.length = 0;
    wetPuddles.length = 0;
    starCrystalFinials.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/balcony/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 英雄级细致物品景与原著微交互层（Props Layer · R5 / R6 / R7 / R8）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceProps(THREE, ctx, built)
 *   - 新增 PointLight 严格 <= 2（仅两盏立式冰蓝星灯柱在非软渲染模式下启用；isSoftware 下为 0）
 *   - 每件落地家具与花钵均配置 H.createContactShadowDecal 接触阴影，彻底去悬浮
 *   - 新增 2 处原著感 [E] 微交互严格避开 balcony.js 既有 4 处交互与 2 处出口半径（数学零重叠）
 *   - 全部资源经 H.createTracker() 托管并于 dispose() 彻底释放
 */

const STAR_CHART_LINES = [
  '拂去羊皮纸角上的夜露，用冰晶镇纸压稳卷轴：纸面以银蓝细墨绘着北境冬夜的星轨，一旁还留着父亲当年教我辨认天霜星座时画下的小批注。',
  '指尖轻拨矮案上的黄铜寻星仪，三重刻度环在月色下缓缓转开细碎金芒——对照望远镜里的星海，今夜的北风比往年还要柔和些。',
  '卷轴边缘夹着一页被姐妹们画满小星星的观星手记，页尾潦草地记着“看完流星就去喝热白花茶”——果然，比起复杂的宫廷星占，还是这样最让人安心。',
];

const TERRACE_TEA_LINES = [
  '在雪瓷圆案旁落座，夜风里带着微凉的冰月季香气。端起温润的蓝金雪瓷茶杯轻抿一口白花红茶，清甜的余韵正好化开深夜的微寒。',
  '三层点心架上摆着厨房新烤的冰蓝莓与香草马卡龙，配着尚冒柔雾的红茶，抬头便是满天银河——能这样安安静静地发呆，真是不虚此生呀。',
  '翻开桌角那本夹着铜书签的夜话手记，烛火在防风玻璃杯里微微跳动。远处利维莫尔镇灯火如星，露台这一隅却静得只剩茶香与风声。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化北境星图羊皮纸卷轴高清贴图（深蓝星穹双球投影 + 金色黄道刻度 + 霜星连线） */
function createNorthernStarScrollTexture(THREE, tracker) {
  const w = 384;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  // 温润古羊皮纸基底
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#f4ecd8');
  bg.addColorStop(0.5, '#eadbc0');
  bg.addColorStop(1.0, '#dcc7a0');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 皇家蓝与香槟金双层装帧边框
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 4;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#b48735';
  g.lineWidth = 1.6;
  g.strokeRect(17, 17, w - 34, h - 34);

  // 左右两座深邃午夜蓝星象天球盘
  const drawHemisphere = (cx, cy, r) => {
    const sg = g.createRadialGradient(cx, cy, 4, cx, cy, r);
    sg.addColorStop(0.0, '#1d3d8f');
    sg.addColorStop(0.62, '#13285e');
    sg.addColorStop(1.0, '#0c193d');
    g.fillStyle = sg;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // 金色赤道/黄道网格环
    g.strokeStyle = 'rgba(232, 199, 118, 0.72)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.0;
    g.beginPath();
    g.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    g.stroke();

    // 经纬星轨线
    g.strokeStyle = 'rgba(147, 197, 253, 0.32)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      g.beginPath();
      g.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
    }
  };

  drawHemisphere(116, 128, 72);
  drawHemisphere(272, 128, 62);

  // 星座连线与银白/淡金星点
  const constellations = [
    [[78, 106], [104, 92], [134, 108], [148, 138], [118, 156], [88, 144]],
    [[242, 104], [268, 96], [296, 118], [284, 150], [254, 142]],
  ];
  for (let c = 0; c < constellations.length; c++) {
    const pts = constellations[c];
    g.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();

    for (let i = 0; i < pts.length; i++) {
      g.fillStyle = i % 2 === 0 ? '#fef3c7' : '#e0f2fe';
      g.beginPath();
      g.arc(pts[i][0], pts[i][1], i === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 雪瓷青花釉面花钵贴图（纯白雪瓷 + 皇家蓝冰莲纹 + 银金边线） */
function createSnowPorcelainUrnTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0.0, '#f8fbff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#dbe8f7');
  g.fillStyle = bg;
  g.fillRect(0, 0, sz, sz);

  g.fillStyle = '#1658eb';
  g.fillRect(0, 14, sz, 9);
  g.fillRect(0, 224, sz, 9);
  g.fillStyle = '#e5c16b';
  g.fillRect(0, 24, sz, 3);
  g.fillRect(0, 219, sz, 3);

  g.strokeStyle = 'rgba(22, 88, 235, 0.65)';
  g.lineWidth = 2.0;
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 128;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.stroke();
    }
    g.fillStyle = '#bfdbfe';
    g.beginPath();
    g.arc(cx, cy, 6, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 细致物品景与原著微交互主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_props_layer';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark').map : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const mats = {
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: marbleRough,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.10,
    })),
    porcelainUrn: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createSnowPorcelainUrnTexture(THREE, tracker),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      map: darkWoodMap,
      roughness: 0.44,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x382115,
      roughness: 0.40,
      metalness: 0.10,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202a3d,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.38,
      metalness: 0.84,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9ad56,
      roughness: 0.22,
      metalness: 0.92,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c678,
      roughness: 0.25,
      metalness: 0.88,
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b459c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcbeeff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.55,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createNorthernStarScrollTexture(THREE, tracker),
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.18,
      roughness: 0.48,
    })),
    frostHydrangea: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ecaff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.28,
      roughness: 0.46,
    })),
    votiveGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0xffcf78),
      emissiveIntensity: 0.95,
      roughness: 0.14,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1.0,
    })),
    flameMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe49a,
    })),
  };

  // =========================================================================
  // R5-① 英雄级核心道具组：露台双人雪瓷茶案精雕组（位于 2.35, 0, 2.05）
  //      车削大理石圆桌 + 两把锻铁软垫靠背椅 + 蓝金雪瓷茶具组 + 桌角翻开手记 + 烛杯
  // =========================================================================
  const heroTeaSuite = new THREE.Group();
  heroTeaSuite.name = 'balcony_hero_porcelain_tea_suite';
  heroTeaSuite.position.set(2.35, 0, 2.05);
  group.add(heroTeaSuite);

  // 车削雪瓷大理石圆桌台座（LatheGeometry 柱身 + 斜边圆桌面 + 香槟金嵌边）
  const teaPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.18, 0.11),
    new THREE.Vector2(0.10, 0.18),
    new THREE.Vector2(0.072, 0.42),
    new THREE.Vector2(0.115, 0.48),
    new THREE.Vector2(0.068, 0.55),
    new THREE.Vector2(0.088, 0.68),
    new THREE.Vector2(0.22, 0.74),
    new THREE.Vector2(0.56, 0.745),
    new THREE.Vector2(0.58, 0.768),
    new THREE.Vector2(0.56, 0.785),
    new THREE.Vector2(0.002, 0.785),
  ], 28));
  const teaTableMesh = new THREE.Mesh(teaPedestalGeo, mats.snowMarble);
  teaTableMesh.castShadow = true;
  teaTableMesh.receiveShadow = true;
  heroTeaSuite.add(teaTableMesh);

  const teaTableGoldRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.576, 0.014, 8, 36)),
    mats.gold
  );
  teaTableGoldRim.rotation.x = Math.PI * 0.5;
  teaTableGoldRim.position.y = 0.772;
  const teaFootRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.27, 0.012, 8, 24)),
    mats.gold
  );
  teaFootRing.rotation.x = Math.PI * 0.5;
  teaFootRing.position.y = 0.032;
  heroTeaSuite.add(teaTableGoldRim, teaFootRing);

  heroTeaSuite.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.44,
    y: 0.008,
  }));

  // 两把锻铁丝绒软垫靠背椅（轻度斜向星夜远景）
  const chairBackArchGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 20));
  const chairInnerScrollGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.012, 6, 16));
  const chairLegGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.46, 8));
  function buildBalconyTeaChair(ox, oz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(ox, 0, oz);
    ch.rotation.y = rotY;
    const frame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 18)), mats.wroughtIron);
    frame.position.y = 0.46;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.235, 0.245, 0.065, 18)), mats.velvetBlue);
    cushion.position.y = 0.50;
    const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.008, 6, 20)), mats.gold);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.50;
    const back = new THREE.Mesh(chairBackArchGeo, mats.wroughtIron);
    back.position.set(0, 0.78, -0.24);
    back.scale.set(0.95, 1.24, 1.0);
    const scroll = new THREE.Mesh(chairInnerScrollGeo, mats.gold);
    scroll.position.set(0, 0.80, -0.24);
    ch.add(frame, cushion, trim, back, scroll);

    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(chairLegGeo, mats.wroughtIron);
      leg.position.set(lx, 0.23, lz);
      ch.add(leg);
    });
    ch.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.76, opacity: 0.38, y: 0.008 }));
    heroTeaSuite.add(ch);
  }
  buildBalconyTeaChair(-0.79, 0.07, 1.18);
  buildBalconyTeaChair(0.79, 0.07, -1.18);

  // 桌面雪瓷蓝金下午茶具组（H.createTeaServiceSet）+ 翻开夜话手记（H.createDetailedBookstack）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.74,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe6c678,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.08, 0.788, -0.02);
  heroTeaSuite.add(teaService);

  const teaDiary = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.48,
    seed: 19,
    withShadow: true,
  });
  teaDiary.position.set(0.32, 0.788, 0.16);
  teaDiary.rotation.y = -0.45;
  heroTeaSuite.add(teaDiary);

  // 桌面玻璃防风烛杯与互动暖金茶光柔晕
  const votive = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.036, 0.095, 12)), mats.votiveGlass);
  votive.position.set(0.06, 0.835, -0.34);
  const votiveFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.042, 6)), mats.flameMat);
  votiveFlame.position.set(0.06, 0.855, -0.34);
  heroTeaSuite.add(votive, votiveFlame);

  const teaPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaPulseHalo = new THREE.Sprite(teaPulseMat);
  teaPulseHalo.position.set(0.04, 1.02, -0.06);
  teaPulseHalo.scale.set(1.15, 1.05, 1);
  heroTeaSuite.add(teaPulseHalo);

  updaters.push((dt, elapsed) => {
    teaService.update(elapsed);
    teaDiary.update(elapsed);
    votiveFlame.scale.y = 0.88 + 0.18 * Math.sin(elapsed * 9.2);
  });

  // =========================================================================
  // R5-② 英雄级核心道具组：观星角星图矮案、黄铜寻星仪与北境星图卷轴（位于 -2.55, 0, 2.05）
  // =========================================================================
  const starDeskGroup = new THREE.Group();
  starDeskGroup.name = 'balcony_hero_starchart_desk';
  starDeskGroup.position.set(-2.55, 0, 2.05);
  starDeskGroup.rotation.y = 0.14;
  group.add(starDeskGroup);

  // 双弧形倒角胡桃木与雪瓷嵌面观星矮案
  const deskW = 1.44;
  const deskD = 0.68;
  const deskH = 0.78;
  function makeSalonTopGeo(wHalf, dVal, thick, bevel) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.06, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  const deskTop = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5, deskD, 0.042, 0.014), mats.walnut);
  deskTop.position.y = deskH - 0.014;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.05, deskD - 0.05, 0.010, 0.004), mats.snowMarble);
  deskInlay.position.y = deskH - 0.002;
  const deskShelf = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.16, deskD - 0.16, 0.022, 0.005), mats.walnutDark);
  deskShelf.position.y = 0.21;
  starDeskGroup.add(deskTop, deskInlay, deskShelf);

  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.036, 0.05),
    new THREE.Vector2(0.024, 0.12),
    new THREE.Vector2(0.034, 0.36),
    new THREE.Vector2(0.044, 0.62),
    new THREE.Vector2(0.038, 0.72),
  ], 10));
  const ferruleGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 14));
  ferruleGeo.rotateX(Math.PI * 0.5);
  [[-0.44, -0.21], [0.44, -0.21], [-0.44, 0.21], [0.44, 0.21]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const f1 = new THREE.Mesh(ferruleGeo, mats.brass);
    f1.position.set(lx, 0.06, lz);
    const f2 = new THREE.Mesh(ferruleGeo, mats.brass);
    f2.position.set(lx, 0.62, lz);
    starDeskGroup.add(leg, f1, f2);
  });

  starDeskGroup.add(H.createContactShadowDecal(tracker, {
    w: deskW + 0.32,
    d: deskD + 0.32,
    opacity: 0.45,
    y: 0.008,
  }));

  // 展开的北境星图羊皮纸卷轴 + 两端黄铜卷轴木柄 + 冰晶镇纸
  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.64, 0.42, 16, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const sPos = scrollGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const edgeCurl = Math.pow(Math.abs(sx) / 0.32, 3.0) * 0.022;
    sPos.setY(i, 0.006 + edgeCurl);
  }
  sPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  const scrollMesh = new THREE.Mesh(scrollGeo, mats.scrollPaper);
  scrollMesh.position.set(-0.08, deskH + 0.003, 0.02);
  scrollMesh.rotation.y = 0.08;
  starDeskGroup.add(scrollMesh);

  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 12));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  [-0.33, 0.33].forEach((rx) => {
    const roller = new THREE.Mesh(rollerGeo, mats.walnutDark);
    roller.position.set(-0.08 + rx, deskH + 0.026, 0.02);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(-0.08 + rx, deskH + 0.026, -0.22);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(-0.08 + rx, deskH + 0.026, 0.26);
    starDeskGroup.add(roller, k1, k2);
  });

  // 压在卷轴一角的冰晶镇纸（Translucent Frost Crystal Paperweight）
  const crystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), mats.iceCrystal);
  crystalWeight.scale.set(1.0, 1.38, 1.0);
  crystalWeight.position.set(0.18, deskH + 0.072, 0.16);
  starDeskGroup.add(crystalWeight);

  // 精雕黄铜浑天寻星仪（LatheGeometry 底座 + 双层互旋黄道/子午刻度环 + 星针）
  const astrolabe = new THREE.Group();
  astrolabe.position.set(0.46, deskH + 0.002, -0.06);
  const astroBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.095, 0.024),
    new THREE.Vector2(0.042, 0.055),
    new THREE.Vector2(0.028, 0.135),
    new THREE.Vector2(0.048, 0.155),
    new THREE.Vector2(0.002, 0.165),
  ], 16));
  astrolabe.add(new THREE.Mesh(astroBaseGeo, mats.brass));
  astrolabe.add(H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.34, y: 0.004 }));

  const astroOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.011, 8, 28)), mats.brass);
  astroOuterRing.position.y = 0.32;
  const astroPivot = new THREE.Group();
  astroPivot.position.y = 0.32;
  const astroMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.009, 8, 24)), mats.gold);
  astroMidRing.rotation.y = Math.PI * 0.35;
  const astroEcliptic = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.008, 8, 24)), mats.brass);
  astroEcliptic.rotation.x = 0.42;
  const astroAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 8)), mats.gold);
  astroAxis.rotation.z = 0.36;
  const astroCoreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.iceCrystal);
  astroPivot.add(astroMidRing, astroEcliptic, astroAxis, astroCoreStar);
  astrolabe.add(astroOuterRing, astroPivot);
  starDeskGroup.add(astrolabe);

  // 便携黄铜单筒观星小镜（平置案左，呼应主望远镜）
  const spyglass = new THREE.Group();
  spyglass.position.set(-0.48, deskH + 0.036, 0.14);
  spyglass.rotation.y = 0.62;
  const spTube1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.24, 14)), mats.brass);
  spTube1.rotation.z = Math.PI * 0.5;
  const spTube2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.018, 0.18, 12)), mats.gold);
  spTube2.rotation.z = Math.PI * 0.5;
  spTube2.position.x = 0.18;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.027, 0.005, 6, 14)), mats.gold);
  spBand.rotation.y = Math.PI * 0.5;
  spBand.position.x = 0.08;
  spyglass.add(spTube1, spTube2, spBand);
  starDeskGroup.add(spyglass);

  // 案头观星手札书叠（H.createDetailedBookstack）
  const astroBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.46,
    seed: 31,
    withShadow: true,
  });
  astroBooks.position.set(-0.48, deskH + 0.002, -0.14);
  astroBooks.rotation.y = 0.28;
  starDeskGroup.add(astroBooks);

  // 互动银蓝星芒柔光晕
  const scrollPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollPulseHalo = new THREE.Sprite(scrollPulseMat);
  scrollPulseHalo.position.set(0.04, deskH + 0.36, 0.02);
  scrollPulseHalo.scale.set(1.45, 1.15, 1);
  starDeskGroup.add(scrollPulseHalo);

  // =========================================================================
  // R5-③ 精工露台立式冰蓝星灯柱（H.createCarvedLanternPost）与描金观星挂画
  //      全三层合计新增 PointLight <= 2（仅两盏主冰蓝星灯柱启用；isSoftware 下为 0）
  // =========================================================================
  const lanternPosts = [];
  const lanternConfigs = [
    { x: -4.25, z: 2.22, h: 2.58, style: 'curved',   rotY: 0.0,     color: 0x93c5fd, withLight: !isSoftware },
    { x: 4.25,  z: 2.22, h: 2.58, style: 'curved',   rotY: Math.PI, color: 0x93c5fd, withLight: !isSoftware },
    { x: -10.8, z: -2.25, h: 1.94, style: 'standing', rotY: 0.0,     color: 0xbae6fd, withLight: false },
    { x: 10.8,  z: -2.25, h: 1.94, style: 'standing', rotY: 0.0,     color: 0xbae6fd, withLight: false },
  ];
  for (let i = 0; i < lanternConfigs.length; i++) {
    const lc = lanternConfigs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: lc.h,
      style: lc.style,
      color: lc.color,
      ironColor: 0x202a3d,
      goldTrim: true,
      withLight: lc.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(lc.x, 0, lc.z);
    post.rotation.y = lc.rotY;
    group.add(post);
    lanternPosts.push(post);
  }

  // 露台左右出口内侧墙面描金星夜挂画 + 西拱旁观星画架（H.createOrnateFramePainting, subject: 'starry'）
  const starryPaintings = [];
  const wallPaintingSpecs = [
    { x: -15.08, y: 2.88, z: 2.24, ry: Math.PI * 0.5,  w: 1.02, h: 1.24, seed: 11 },
    { x: 15.08,  y: 2.88, z: 2.24, ry: -Math.PI * 0.5, w: 1.02, h: 1.24, seed: 23 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const painting = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.095,
      subject: 'starry',
      seed: wp.seed,
      frameColor: 0xe2be6c,
      withLightBar: true,
      withPointLight: false,
    });
    painting.position.set(wp.x, wp.y, wp.z);
    painting.rotation.y = wp.ry;
    group.add(painting);
    starryPaintings.push(painting);
  }

  // 西翼星藤拱旁便携观星油画木架（-6.25, 0, -2.18，面向中央视野，不挡望远镜与走道）
  const starEasel = new THREE.Group();
  starEasel.position.set(-6.25, 0, -2.18);
  starEasel.rotation.y = 0.34;
  starEasel.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 1.05, opacity: 0.42, y: 0.008 }));
  [-0.28, 0.28].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 1.96, 0.052)), mats.walnut);
    leg.position.set(lx * 0.85, 0.98, 0);
    leg.rotation.z = lx > 0 ? 0.12 : -0.12;
    starEasel.add(leg);
  });
  const eBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.88, 0.048)), mats.walnutDark);
  eBack.position.set(0, 0.92, -0.28);
  eBack.rotation.x = 0.26;
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.055, 0.14)), mats.walnut);
  eLedge.position.set(0, 0.84, 0.06);
  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 0.94,
    height: 1.12,
    frameWidth: 0.088,
    subject: 'starry',
    seed: 37,
    frameColor: 0xe6c678,
    withLightBar: true,
    withPointLight: false,
  });
  easelPainting.position.set(0, 1.44, 0.04);
  easelPainting.rotation.x = -0.10;
  starEasel.add(eBack, eLedge, easelPainting);
  group.add(starEasel);
  starryPaintings.push(easelPainting);

  // =========================================================================
  // R6. 次级微细节与星夜浪漫氛围
  //     雪瓷高脚花钵白月季与霜蓝绣球 + 栏杆星辰银边垂旗 + 冰白/浅蓝月季落瓣与微霜晶
  // =========================================================================
  const urnPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.095, 0.34),
    new THREE.Vector2(0.16, 0.42),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.35, 0.76),
    new THREE.Vector2(0.28, 0.77),
    new THREE.Vector2(0.24, 0.64),
  ], 20));
  const urnGoldLipGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.014, 8, 22));
  urnGoldLipGeo.rotateX(Math.PI * 0.5);
  const bloomSphereGeo = tracker.geo(new THREE.SphereGeometry(0.056, 8, 6));

  const floralClusters = [];
  const urnPlacements = [
    { x: -1.92, z: -2.52, sc: 0.94, seed: 101 },
    { x: 1.92,  z: -2.52, sc: 0.94, seed: 113 },
    { x: -6.05, z: 2.24,  sc: 0.98, seed: 127 },
    { x: 6.05,  z: 2.24,  sc: 0.98, seed: 139 },
    { x: -11.2, z: -2.42, sc: 0.92, seed: 151 },
    { x: 11.2,  z: -2.42, sc: 0.92, seed: 163 },
  ];
  for (let i = 0; i < urnPlacements.length; i++) {
    const up = urnPlacements[i];
    const ug = new THREE.Group();
    ug.position.set(up.x, 0, up.z);
    ug.scale.setScalar(up.sc);

    const bowl = new THREE.Mesh(urnPedestalGeo, mats.porcelainUrn);
    bowl.castShadow = true;
    const lip = new THREE.Mesh(urnGoldLipGeo, mats.gold);
    lip.position.y = 0.755;
    ug.add(bowl, lip);
    ug.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.42, y: 0.008 }));

    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.72,
      height: 0.52,
      depth: 0.72,
      layers: isSoftware ? 4 : 6,
      color: 0xeef6ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: up.seed,
    });
    bouquet.position.set(0, 0.72, 0);
    ug.add(bouquet);
    floralClusters.push(bouquet);

    // 盛放的白月季与霜蓝绣球花团（纯冰白与霜蓝，零刺眼荧光粉）
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2 + i * 0.5;
      const rad = b === 0 ? 0.02 : 0.16 + (b % 2) * 0.07;
      const bl = new THREE.Mesh(bloomSphereGeo, b % 2 === 0 ? mats.whiteRose : mats.frostHydrangea);
      bl.position.set(Math.cos(a) * rad, 0.86 + (b === 0 ? 0.11 : (b % 3) * 0.04), Math.sin(a) * rad);
      bl.scale.set(1.15, 0.82, 1.15);
      ug.add(bl);
    }

    group.add(ug);
  }

  // 栏杆与拱柱星辰纹银边垂旗（H.createDrapedFabricBanner · 皇家蓝 × 银霜冰莲）
  const banners = [];
  const bannerSpecs = [
    { x: -10.55, y: 2.52, z: -2.74, w: 0.60, h: 1.78, sw: true,  phase: 0.4 },
    { x: 10.55,  y: 2.52, z: -2.74, w: 0.60, h: 1.78, sw: true,  phase: 1.8 },
    { x: -6.0,   y: 0.58, z: -2.84, w: 0.78, h: 0.86, sw: false, phase: 3.1 },
    { x: 6.0,    y: 0.58, z: -2.84, w: 0.78, h: 0.86, sw: false, phase: 4.5 },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: bs.sw ? 'banner' : 'tapestry',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1645a8',
      accentColor: '#dceeff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.055,
      swallowtail: bs.sw,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(bs.x, bs.y, bs.z);
    group.add(ban);
    banners.push({ handle: ban, phase: bs.phase });
  }

  // 微风吹落大理石砖缝的蓝白月季花瓣（H.createGroundScatterCluster，色彩纯化为冰白与浅霜蓝）
  const petalClusters = [];
  const coolPetalPalette = [0xf8fbff, 0xe0f2fe, 0xbfdbfe, 0xdbeafe, 0xf1f5f9];
  const coolTmp = new THREE.Color();
  const petalZones = [
    { x: 2.35,  z: 1.48, w: 2.2, d: 1.2, count: 14, seed: 41 },
    { x: -2.55, z: 1.42, w: 2.2, d: 1.2, count: 14, seed: 53 },
    { x: 0.0,   z: -2.32, w: 3.8, d: 0.9, count: 16, seed: 67 },
    { x: 7.4,   z: -2.18, w: 2.8, d: 1.0, count: 12, seed: 79 },
  ];
  for (let i = 0; i < petalZones.length; i++) {
    const pz = petalZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.74,
      color: 0xf4f9ff,
      y: 0.014,
      seed: pz.seed,
    });
    // 覆写花瓣实例色为纯雪瓷冰白与霜蓝（彻底杜绝任何暖粉色）
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < pz.count; k++) {
        coolTmp.setHex(coolPetalPalette[(k + i * 2) % coolPetalPalette.length]);
        pc.mesh.setColorAt(k, coolTmp);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // 砖缝细碎微霜晶粒（单批次 InstancedMesh，24 粒微光冰晶点缀地坪边缘）
  {
    const frostGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    const frostInst = new THREE.InstancedMesh(frostGeo, mats.iceCrystal, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const fx = -11.5 + (i / 23) * 23.0 + Math.sin(i * 2.7) * 0.45;
      const fz = (i % 2 === 0 ? -2.42 : 2.38) + Math.cos(i * 3.1) * 0.25;
      dummy.position.set(fx, 0.016, fz);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.3);
      dummy.scale.set(1.1, 0.48, 1.1);
      dummy.updateMatrix();
      frostInst.setMatrixAt(i, dummy.matrix);
    }
    frostInst.instanceMatrix.needsUpdate = true;
    group.add(frostInst);
  }

  // =========================================================================
  // R7. 体积银月冷蓝光尘束（H.createSunbeamDustMotes · 三拱门与案台区域）
  // =========================================================================
  const dustSpecs = [
    { x: 0.0,  y: 2.6, z: -0.35, w: 5.2, h: 4.8, d: 4.2, count: isSoftware ? 32 : 68, seed: 211 },
    { x: -7.8, y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 24 : 48, seed: 307 },
    { x: 7.8,  y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 24 : 48, seed: 401 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ds.count,
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 20,
      opacity: 0.68,
      speed: 0.26,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // R8. 新增 2 处原著感 [E] 微交互（与 balcony.js 既有 4 交互 & 双出口半径严格零重叠）
  //     ① star_chart_scroll (-1.45, 2.15, r=1.30)：展开观星案上的北境星图卷轴
  //     ② terrace_porcelain_tea (1.55, 2.05, r=1.35)：坐下享用露台白花红茶与马卡龙
  // =========================================================================
  const state = {
    chartIdx: 0,
    chartPulse: 0,
    teaIdx: 0,
    teaPulse: 0,
  };

  const interactDefs = [
    {
      id: 'star_chart_scroll',
      label: '北境星图卷轴与黄铜寻星仪',
      prompt: '按 [E] 展开观星案上的北境星图卷轴',
      x: -1.45,
      z: 2.15,
      radius: 1.30,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = STAR_CHART_LINES[state.chartIdx % STAR_CHART_LINES.length];
        state.chartIdx++;
        state.chartPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.55, y: 1.35, z: 2.05 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'terrace_porcelain_tea',
      label: '露台雪瓷茶案 · 白花红茶与马卡龙',
      prompt: '按 [E] 坐下享用露台白花红茶与马卡龙',
      x: 1.55,
      z: 2.05,
      radius: 1.35,
      markerColor: 0xe6c678,
      onInteract(api) {
        const msg = TERRACE_TEA_LINES[state.teaIdx % TERRACE_TEA_LINES.length];
        state.teaIdx++;
        state.teaPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffdf9a, intensity: 4.2, x: 2.35, y: 1.25, z: 2.05 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const fallbackEnv = { sunFactor: 0, duskFactor: 0, nightFactor: 1, fogDensity: 0, windStrength: 0.25 };
  let astroSpin = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || fallbackEnv;

    // 1. 冰蓝星灯柱与描金观星画灯呼吸
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.65, e);
    }
    for (let i = 0; i < starryPaintings.length; i++) {
      starryPaintings[i].update(elapsed + i * 0.5, e);
    }

    // 2. 花钵花丛、栏杆垂旗、花瓣微动与银月光尘
    for (let i = 0; i < floralClusters.length; i++) {
      floralClusters[i].update(elapsed + i * 0.6, e);
    }
    for (let i = 0; i < banners.length; i++) {
      banners[i].handle.update(elapsed + banners[i].phase, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.85);
    }

    // 3. 黄铜寻星仪缓速星轨进动（互动展开星图时轻快旋转并泛起银蓝星辉）
    astroSpin += safeDt * (0.28 + state.chartPulse * 2.6);
    astroPivot.rotation.y = astroSpin;
    astroEcliptic.rotation.z = Math.sin(elapsed * 0.55) * 0.22;
    crystalWeight.rotation.y = elapsed * 0.4;

    if (state.chartPulse > 0.001) {
      state.chartPulse = Math.max(0, state.chartPulse - safeDt * 0.58);
      const pulse = Math.sin(state.chartPulse * Math.PI);
      scrollPulseMat.opacity = pulse * 0.54;
      const sc = 1.25 + (1.0 - state.chartPulse) * 0.45;
      scrollPulseHalo.scale.set(sc, sc * 0.82, 1);
      mats.iceCrystal.emissiveIntensity = 0.55 + pulse * 1.15;
    } else {
      if (scrollPulseMat.opacity > 0) scrollPulseMat.opacity = 0;
      mats.iceCrystal.emissiveIntensity = 0.42 + (e.nightFactor ?? 1) * 0.25 + Math.sin(elapsed * 1.8) * 0.06;
    }

    // 4. 茶案暖金微光脉动
    if (state.teaPulse > 0.001) {
      state.teaPulse = Math.max(0, state.teaPulse - safeDt * 0.62);
      const pulse = Math.sin(state.teaPulse * Math.PI);
      teaPulseMat.opacity = 0.22 + pulse * 0.46;
      const sc = 1.15 + pulse * 0.45;
      teaPulseHalo.scale.set(sc, sc * 0.9, 1);
      mats.votiveGlass.emissiveIntensity = 0.95 + pulse * 1.1;
    } else {
      const nightGlow = 0.14 + (e.nightFactor ?? 1) * 0.12 + (e.duskFactor ?? 0) * 0.08;
      teaPulseMat.opacity = nightGlow * (0.9 + 0.1 * Math.sin(elapsed * 4.5));
      teaPulseHalo.scale.set(1.12, 1.02, 1);
      mats.votiveGlass.emissiveIntensity = 0.72 + (e.nightFactor ?? 1) * 0.42;
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    starryPaintings.length = 0;
    floralClusters.length = 0;
    banners.length = 0;
    petalClusters.length = 0;
    dustMotes.length = 0;
    interactMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
