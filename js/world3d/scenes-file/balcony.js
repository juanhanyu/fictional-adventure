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

  // 共享核心材质库（雪瓷石、浅青雕石、香槟金、抛光黄铜、铸铁、胡桃木）
  const tileTex = createBalconyTileTextures(THREE, tracker);
  const compassTex = createCompassMedallionTexture(THREE, tracker);
  const pollenTex = createStarPollenTexture(THREE, tracker);
  const starChartTex = createStarChartTexture(THREE, tracker);
  const marbleRef = texLib.marble;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    map: marbleRef.map,
    normalMap: marbleRef.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: marbleRef.roughnessMap,
    roughness: 0.42,
    metalness: 0.06,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4e0ef,
    roughness: 0.52,
    metalness: 0.08,
  }));
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea0b8,
    map: worldTex.stoneWall('porcelain'),
    roughness: 0.72,
    metalness: 0.06,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c373,
    roughness: 0.28,
    metalness: 0.86,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.22,
    metalness: 0.92,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2533,
    roughness: 0.38,
    metalness: 0.84,
  }));
  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3ecf7,
    roughness: 0.36,
    metalness: 0.52,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2e1e,
    map: worldTex.woodPlanks('dark').map,
    roughness: 0.62,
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

  // 厚重挑檐石框与金线压条（营造悬空高台层次）
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.26, 0.58)), porcelainMat);
  corniceBack.position.set(0, -0.14, -3.42);
  const corniceSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.6, 0.42, 0.52)), trimStoneMat);
  corniceSub.position.set(0, -0.48, -3.34);
  const goldTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.8, 0.06, 0.08)), goldMat);
  goldTrimBack.position.set(0, -0.02, -3.72);
  root.add(corniceBack, corniceSub, goldTrimBack);

  // 前缘低矮收边石线（不遮镜头）
  const corniceFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.0, 0.28, 0.42)), trimStoneMat);
  corniceFront.position.set(0, -0.14, 4.25);
  root.add(corniceFront);

  // 露台下方二楼公爵府宏伟外墙与扶壁托拱（z ≈ -3.45, y = -0.6..-7.4）
  const lowerWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.0, 6.8, 7.1)), darkStoneMat);
  lowerWall.position.set(0, -3.9, 0.35);
  root.add(lowerWall);

  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.62, 1.45, 0.82));
  const corbelArchGeo = tracker.geo(new THREE.TorusGeometry(1.75, 0.16, 8, 18, Math.PI));
  for (let cx = -14; cx <= 14; cx += 4) {
    const corbel = new THREE.Mesh(corbelGeo, porcelainMat);
    corbel.position.set(cx, -1.15, -3.55);
    root.add(corbel);
    if (cx < 14) {
      const arch = new THREE.Mesh(corbelArchGeo, trimStoneMat);
      arch.position.set(cx + 2, -1.85, -3.48);
      root.add(arch);
    }
  }

  // 1.2 古典车削宝瓶石栏杆系统（LatheGeometry + InstancedMesh）
  const balusterPoints = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.11, 0.08),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.055, 0.22),
    new THREE.Vector2(0.105, 0.38),
    new THREE.Vector2(0.112, 0.48),
    new THREE.Vector2(0.068, 0.64),
    new THREE.Vector2(0.052, 0.72),
    new THREE.Vector2(0.095, 0.80),
    new THREE.Vector2(0.105, 0.86),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterPoints, 12));

  // 收集后沿与左右翼所有宝瓶柱坐标
  const balusterPositions = [];
  const pierXs = [-15.6, -12, -8, -4, 0, 4, 8, 12, 15.6];
  for (let seg = 0; seg < pierXs.length - 1; seg++) {
    const x0 = pierXs[seg] + 0.56;
    const x1 = pierXs[seg + 1] - 0.56;
    const count = Math.max(4, Math.floor((x1 - x0) / 0.44));
    for (let i = 0; i <= count; i++) {
      const bx = x0 + (i / count) * (x1 - x0);
      balusterPositions.push([bx, 0.14, -3.1]);
    }
  }
  // 左右翼前端局部栏杆（位于出口门前侧之外，z = -2.6..-1.1）
  [-15.6, 15.6].forEach((sx) => {
    for (let bz = -2.55; bz <= -1.25; bz += 0.42) {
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

  // 后沿与翼缘底槛 + 宽厚雪瓷扶手
  const plinthBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.6, 0.16, 0.34)), trimStoneMat);
  plinthBack.position.set(0, 0.08, -3.1);
  const railBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.8, 0.13, 0.40)), porcelainMat);
  railBack.position.set(0, 1.05, -3.1);
  railBack.castShadow = true;
  const railTopCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.7, 0.05, 0.32)), goldMat);
  railTopCap.position.set(0, 1.13, -3.1);
  root.add(plinthBack, railBack, railTopCap);

  [-15.6, 15.6].forEach((sx) => {
    const sidePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.16, 2.2)), trimStoneMat);
    sidePlinth.position.set(sx, 0.08, -2.0);
    const sideRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.13, 2.2)), porcelainMat);
    sideRail.position.set(sx, 1.05, -2.0);
    root.add(sidePlinth, sideRail);
  });

  // 雕花方墩 + 顶部石球 / 月季花盆
  const pierBodyGeo = tracker.geo(new THREE.BoxGeometry(0.54, 1.16, 0.54));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.12, 0.64));
  const orbGeo = tracker.geo(new THREE.SphereGeometry(0.21, 14, 12));
  const urnBowlGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.16, 0.36, 12));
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
    const pier = new THREE.Mesh(pierBodyGeo, porcelainMat);
    pier.position.set(px, 0.58, -3.1);
    pier.castShadow = true;
    const cap = new THREE.Mesh(pierCapGeo, trimStoneMat);
    cap.position.set(px, 1.20, -3.1);
    root.add(pier, cap);

    if (idx % 2 === 0) {
      // 雕花雪瓷花盆 + 蓝白月季簇
      const urn = new THREE.Mesh(urnBowlGeo, porcelainMat);
      urn.position.set(px, 1.44, -3.1);
      root.add(urn);
      buildRoseCluster(root, px, 1.66, -3.1, 7, 0.24);
    } else {
      // 古典雪瓷石球
      const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.12, 10)), trimStoneMat);
      neck.position.set(px, 1.32, -3.1);
      const orb = new THREE.Mesh(orbGeo, porcelainMat);
      orb.position.set(px, 1.54, -3.1);
      root.add(neck, orb);
    }
  });

  // 1.3 左出口实体建筑：公爵府雪瓷石雕拱廊侧门（通往 hallway，位于 x = -15.4, z = 0.6）
  const hallwayGate = new THREE.Group();
  hallwayGate.position.set(-15.5, 0, 0.6);
  hallwayGate.rotation.y = Math.PI * 0.5;
  root.add(hallwayGate);

  const hwWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.8, 6.0, 0.72)), porcelainMat);
  hwWall.position.set(0, 3.0, -0.36);
  hallwayGate.add(hwWall);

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
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 3.9, 14)), porcelainMat);
    col.position.set(px, 1.95, 0.22);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.26, 0.62)), trimStoneMat);
    cap.position.set(px, 3.98, 0.22);
    hallwayGate.add(col, cap);
  });
  const hwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.35, 0.22, 10, 24, Math.PI)), porcelainMat);
  hwArch.position.set(0, 3.95, 0.22);
  const hwPediment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.32, 0.92)), porcelainMat);
  hwPediment.position.set(0, 5.82, 0.14);
  const hwCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
  hwCrest.position.set(0, 5.26, 0.42);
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

  const stWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.8, 6.2, 0.72)), porcelainMat);
  stWall.position.set(0, 3.1, -0.36);
  studyGate.add(stWall);

  // 落地彩窗玻璃高门 + 暖金书灯透光层
  const studyPaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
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
    map: worldTex.stainedGlass('starry'),
    emissiveMap: worldTex.stainedGlass('starry'),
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
  const stCanopy = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.22, 1.25)), trimStoneMat);
  stCanopy.position.set(0, 5.78, 0.34);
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

  // 2.3 核心道具 1 · 精密三脚架黄铜天文望远镜（居中偏左 x = -3.8, z = -1.95）
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(-3.8, 0, -1.95);
  root.add(telescopeGroup);

  // 三脚架中心云台座与三条深胡桃木黄铜包脚支腿
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.18, 14)), brassMat);
  tripodHub.position.y = 1.46;
  const tripodTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.30, 0.05, 12)), walnutMat);
  tripodTray.position.y = 0.72;
  telescopeGroup.add(tripodHub, tripodTray);

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 1.62, 8)), walnutMat);
    leg.position.set(0.36, 0.74, 0);
    leg.rotation.z = 0.36;
    leg.castShadow = true;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.18, 8)), brassMat);
    brassFoot.position.set(0.64, 0.09, 0);
    brassFoot.rotation.z = Math.PI + 0.36;
    const brassCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 8)), brassMat);
    brassCollar.position.set(0.50, 0.42, 0);
    brassCollar.rotation.z = 0.36;
    legGroup.add(leg, brassFoot, brassCollar);
    telescopeGroup.add(legGroup);
  }

  // 赤道仪刻度齿轮底座（可水平旋转）
  const eqMountYaw = new THREE.Group();
  eqMountYaw.position.set(0, 1.56, 0);
  eqMountYaw.rotation.y = 0.32;
  telescopeGroup.add(eqMountYaw);

  const azimuthRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.028, 8, 24)), brassMat);
  azimuthRing.rotation.x = Math.PI * 0.5;
  const mountPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 12)), brassMat);
  mountPillar.position.y = 0.18;
  const decGear = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.045, 20)), goldMat);
  decGear.rotation.z = Math.PI * 0.5;
  decGear.position.set(0.11, 0.38, 0);
  // 配重杆与配重锤
  const counterRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8)), silverMat);
  counterRod.position.set(-0.24, 0.24, 0);
  counterRod.rotation.z = 0.72;
  const counterWeight = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14)), brassMat);
  counterWeight.position.set(-0.38, 0.10, 0);
  counterWeight.rotation.z = 0.72;
  eqMountYaw.add(azimuthRing, mountPillar, decGear, counterRod, counterWeight);

  // 可俯仰对焦的黄铜望远镜镜筒组
  const telescopePitch = new THREE.Group();
  telescopePitch.position.set(0, 0.42, 0);
  telescopePitch.rotation.x = 0.44; // 仰角望向星月夜空（-z 上方）
  eqMountYaw.add(telescopePitch);

  // 主镜筒三节（朝 -z 延伸指向夜空，目镜在 +z 侧便于观测）
  const tubeMain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.095, 1.58, 18)), brassMat);
  tubeMain.rotation.x = Math.PI * 0.5;
  tubeMain.position.z = -0.18;
  tubeMain.castShadow = true;
  const dewShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.132, 0.118, 0.38, 18)), goldMat);
  dewShield.rotation.x = Math.PI * 0.5;
  dewShield.position.z = -1.10;
  // 反光深蓝镀膜物镜玻璃
  const lensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
  }));
  const objectiveLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.112, 18)), lensMat);
  objectiveLens.position.z = -1.28;
  objectiveLens.rotation.y = Math.PI;
  // 金属箍环
  [-0.78, -0.22, 0.34].forEach((rz) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.114, 0.018, 8, 20)), goldMat);
    band.position.z = rz;
    telescopePitch.add(band);
  });
  // 后端调焦筒、调焦旋钮与目镜
  const focuserTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.072, 0.42, 12)), brassMat);
  focuserTube.rotation.x = Math.PI * 0.5;
  focuserTube.position.z = 0.78;
  const focusKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 12)), goldMat);
  focusKnob.rotation.z = Math.PI * 0.5;
  focusKnob.position.set(0, -0.04, 0.74);
  const eyepieceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.7,
    roughness: 0.12,
  }));
  const eyepiece = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.14, 10)), eyepieceMat);
  eyepiece.rotation.x = Math.PI * 0.5;
  eyepiece.position.z = 1.04;
  // 上方并联寻星镜
  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.022, 0.58, 10)), goldMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.09, 0.16, 0.08);
  const finderBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.14, 0.04)), brassMat);
  finderBracket.position.set(0.06, 0.10, 0.08);

  const eyepieceHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const eyepieceHalo = new THREE.Sprite(eyepieceHaloMat);
  eyepieceHalo.position.set(0, 0, 1.12);
  eyepieceHalo.scale.set(0.95, 0.95, 1);

  telescopePitch.add(
    tubeMain, dewShield, objectiveLens, focuserTube, focusKnob, eyepiece,
    finderTube, finderBracket, eyepieceHalo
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

    const capTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.18, 6)), ironMat);
    capTop.position.y = -sp.chainLen - 0.02;
    const finialBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.18, 6)), goldMat);
    finialBot.rotation.x = Math.PI;
    finialBot.position.y = -sp.chainLen - 0.76;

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
  const treeStyles = ['mapleBlue', 'mapleRed', 'cherry', 'oak'];
  const treeCoords = [
    [-21, -9.5, 1.25], [-16.5, -11.2, 1.38], [-12.2, -9.0, 1.15], [-8.8, -13.5, 1.48],
    [-4.8, -10.2, 1.22], [-1.2, -14.8, 1.44], [2.8, -10.6, 1.28], [6.4, -13.8, 1.52],
    [10.2, -9.4, 1.18], [14.0, -12.6, 1.42], [18.5, -10.0, 1.32], [22.8, -12.4, 1.35],
    [-19.2, -15.8, 1.55], [-10.5, -17.0, 1.62], [-2.5, -17.5, 1.50], [5.2, -17.2, 1.58],
    [13.4, -16.8, 1.60], [20.5, -16.5, 1.52],
  ];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const tr = H.createStylizedTree(tracker, {
      style: treeStyles[idx % treeStyles.length],
      scale: sc,
      seed: idx * 7 + 3,
    });
    tr.group.position.set(tx, -6.2, tz);
    root.add(tr.group);
    gardenTrees.push(tr);
  });

  // 花园隐约微光石灯
  const gardenLanterns = [];
  [-11, -3.5, 4.5, 12.5].forEach((lx) => {
    const sl = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd584, withLight: false });
    sl.group.position.set(lx, -6.2, -11.8);
    root.add(sl.group);
    gardenLanterns.push(sl);
  });

  // (B) 远景中层：蜿蜒低丘 + 利维莫尔镇错落尖顶剪影与数百点摇曳灯火（z = -25..-38）
  const hillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2640,
    roughness: 0.92,
  }));
  const hillSpecs = [
    [-26, -6.2, -29, 22, 5.2, 12],
    [0, -6.6, -32, 30, 5.8, 14],
    [26, -6.3, -30, 24, 5.2, 12],
  ];
  hillSpecs.forEach(([hx, hy, hz, sx, sy, sz]) => {
    const h = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1, 18, 12)), hillMat);
    h.position.set(hx, hy, hz);
    h.scale.set(sx, sy, sz);
    root.add(h);
  });

  // 利维莫尔镇错落哥特尖顶建筑群剪影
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
    const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(bw * 0.78, 1.3 + rng() * 1.5, 4)), townRoofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(tx, baseY + bh + 0.65, tz);
    townGroup.add(body, roof);

    // 尖顶小钟楼点缀
    if (i === 9 || i === 18) {
      const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.55, 3.8, 6)), townRoofMat);
      spire.position.set(tx, baseY + bh + 2.5, tz);
      townGroup.add(spire);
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

  // (C) 极远天际：星月夜海与远山剪影（z = -43..-62，月光海道清晰映现于石栏远方）
  const distantSea = H.createWaterPlane(tracker, {
    width: 130,
    depth: 24,
    deepColor: 0x091936,
    shallowColor: 0x1c3f78,
    moonPath: true,
  });
  distantSea.mesh.position.set(0, -6.1, -50);
  root.add(distantSea.mesh);

  const farMountainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111c36,
    roughness: 0.95,
  }));
  const peakSpecs = [
    [-44, -1.6, -61, 24, 11.5], [-18, -0.8, -62, 22, 13.0],
    [8, -1.4, -62, 26, 12.0], [36, -0.6, -61, 24, 13.8],
  ];
  peakSpecs.forEach(([mx, my, mz, r, h]) => {
    const pk = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r, h, 7)), farMountainMat);
    pk.position.set(mx, my, mz);
    pk.scale.set(1.3, 1.0, 0.42);
    root.add(pk);
  });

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
      eyepieceMat.emissiveIntensity = 1.85 + Math.sin(elapsed * 9.0) * 0.45;
      eyepieceHaloMat.opacity = 0.78 + Math.sin(elapsed * 7.0) * 0.18;
      eyepieceHalo.scale.setScalar(1.35 + Math.sin(elapsed * 6.0) * 0.18);
    } else {
      const idlePitch = 0.44 + (nearTele ? 0.06 : 0) + Math.sin(elapsed * 0.45) * 0.025;
      const idleYaw = 0.32 + Math.sin(elapsed * 0.28) * 0.05;
      telescopePitch.rotation.x += (idlePitch - telescopePitch.rotation.x) * Math.min(1, dt * 2.2);
      eqMountYaw.rotation.y += (idleYaw - eqMountYaw.rotation.y) * Math.min(1, dt * 2.0);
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
})(window);
