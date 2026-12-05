(function(global){
'use strict';
/**
 * chapel.js
 * 公爵府 · 冰蓝彩窗小礼拜堂（旗舰标杆 HD-2D 3D 场景）
 * 严格遵循 5 阶段只增不减创作法：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 */

const SCENE_META = {
  id: 'chapel',
  name: '公爵府 · 冰蓝彩窗小礼拜堂',
  subtitle: '哥特尖拱、丁达尔圣光、玫瑰彩窗与管风琴',
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -16.5, maxX: 16.5, minZ: -2.2, maxZ: 2.8 },
  camera: { height: 5.5, dist: 15.6, fov: 39, lookY: 3.35, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '巨型黄铜管风琴·圣光演奏律动',
    '圣坛百烛祈愿阵·星瀑圣尘',
  ],
};

/* ============================================================================
 * 本场景专属程序化 Canvas 贴图工坊（全部经 tracker.tex 注册并在 dispose 清理）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 抛光雪瓷大理石拼花石板（冷银大理石纹 + 深钴蓝与香槟金几何镶边） */
function createChapelMarbleTextures(THREE, tracker) {
  const sz = 512;
  const diff = makeCanvas(sz, sz);
  const ctx = diff.getContext('2d');
  const rough = makeCanvas(sz, sz);
  const rctx = rough.getContext('2d');

  // 冷银雪瓷底色
  ctx.fillStyle = '#dfe8f4';
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#3a3a3a';
  rctx.fillRect(0, 0, sz, sz);

  let seed = 73856093;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 4x4 拼花石板基底与微妙明暗差异
  const cells = 4;
  const step = sz / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const alt = (row + col) % 2 === 0;
      const tone = alt ? 228 : 212;
      const shift = Math.floor((rnd() - 0.5) * 10);
      ctx.fillStyle = `rgb(${tone + shift - 4}, ${tone + shift + 2}, ${Math.min(252, tone + shift + 14)})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // 石板内圈极细深钴蓝几何框线
      ctx.strokeStyle = alt ? 'rgba(30, 64, 155, 0.34)' : 'rgba(22, 48, 118, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);

      // 中心菱形深钴蓝镶嵌与香槟金边
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      const dr = alt ? 16 : 22;
      ctx.fillStyle = alt ? 'rgba(37, 78, 178, 0.28)' : 'rgba(24, 52, 128, 0.52)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 182, 102, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 大理石柔和银蓝脉络
      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle = `rgba(116, 138, 174, ${0.12 + rnd() * 0.14})`;
        ctx.lineWidth = 1 + rnd() * 1.8;
        ctx.beginPath();
        let vx = x + rnd() * step;
        let vy = y + rnd() * step;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (rnd() - 0.5) * 44;
          vy += (rnd() - 0.5) * 44;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }

      // 抛光高光与石缝粗糙度
      const rv = alt ? 48 : 64;
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      rctx.strokeStyle = '#bcbcbc';
      rctx.lineWidth = 4;
      rctx.strokeRect(x, y, step, step);
    }
  }

  // 板块接缝处的香槟金暗钉点缀
  ctx.fillStyle = 'rgba(214, 178, 98, 0.72)';
  for (let row = 0; row <= cells; row++) {
    for (let col = 0; col <= cells; col++) {
      ctx.beginPath();
      ctx.arc(col * step, row * step, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(diff));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rough));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 4);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/** 彩窗投射于大理石地面的彩色玻璃折射光斑贴图（支持尖拱菱格与玫瑰星花两种形态） */
function createStainedFloorPoolTex(THREE, tracker, mode = 'lancet') {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  if (mode === 'rose') {
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
    bg.addColorStop(0, 'rgba(255, 245, 210, 0.92)');
    bg.addColorStop(0.35, 'rgba(96, 165, 250, 0.65)');
    bg.addColorStop(0.7, 'rgba(129, 140, 248, 0.35)');
    bg.addColorStop(1, 'rgba(30, 64, 175, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();

    // 12 瓣彩绘花窗折射光影
    const pal = ['#60a5fa', '#fde68a', '#93c5fd', '#c4b5fd', '#7dd3fc', '#fcd34d'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = pal[i % pal.length];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(58, 0, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // 铅条暗纹叠层
    ctx.strokeStyle = 'rgba(10, 18, 40, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // 拉长哥特尖拱彩窗地板投影
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
    g.addColorStop(0, 'rgba(191, 219, 254, 0.90)');
    g.addColorStop(0.42, 'rgba(96, 165, 250, 0.55)');
    g.addColorStop(0.75, 'rgba(253, 224, 138, 0.25)');
    g.addColorStop(1, 'rgba(30, 58, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);

    const cols = ['#38bdf8', '#818cf8', '#fde68a', '#93c5fd', '#60a5fa'];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.quadraticCurveTo(sz - 28, 66, sz - 34, sz - 24);
    ctx.lineTo(34, sz - 24);
    ctx.quadraticCurveTo(28, 66, cx, 16);
    ctx.closePath();
    ctx.clip();

    const step = 32;
    for (let y = 16; y < sz - 16; y += step) {
      for (let x = 24; x < sz - 24; x += step) {
        const idx = (Math.floor(x / step) + Math.floor(y / step)) % cols.length;
        ctx.fillStyle = cols[idx];
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.moveTo(x + step * 0.5, y);
        ctx.lineTo(x + step, y + step * 0.5);
        ctx.lineTo(x + step * 0.5, y + step);
        ctx.lineTo(x, y + step * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 16);
    ctx.lineTo(cx, sz - 24);
    ctx.stroke();
    ctx.restore();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 手抄金箔圣诗乐谱（用于管风琴谱架与圣坛圣典） */
function createHymnScoreTex(THREE, tracker) {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6ebd2';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#c89e48';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 180);
  // 中缝折痕
  ctx.fillStyle = 'rgba(72, 46, 22, 0.24)';
  ctx.fillRect(125, 6, 6, 180);
  // 左右页五线谱与金色首字母花体装饰
  [18, 140].forEach((px) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(px, 20, 22, 22);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, 20, 22, 22);
    ctx.strokeStyle = '#473628';
    ctx.lineWidth = 1.2;
    for (let stave = 0; stave < 4; stave++) {
      const sy = 56 + stave * 30;
      for (let ln = 0; ln < 5; ln++) {
        ctx.beginPath();
        ctx.moveTo(px, sy + ln * 3.5);
        ctx.lineTo(px + 96, sy + ln * 3.5);
        ctx.stroke();
      }
      ctx.fillStyle = '#241911';
      for (let n = 0; n < 7; n++) {
        ctx.beginPath();
        ctx.arc(px + 10 + n * 13, sy + ((n * 3 + stave * 2) % 5) * 3.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 精细建筑构件构建器
 * ============================================================================ */

/** 哥特雕花束柱（Clustered Gothic Pier：八角底座 + 主柱 + 四附柱 + 三道金环 + 雕花柱头） */
function createClusteredPier(THREE, tracker, { height = 10.6, stoneMat, goldMat, accentMat }) {
  const g = new THREE.Group();

  // 三层阶梯八角雪瓷柱础
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.76, 0.34, 8)), stoneMat);
  plinthA.position.y = 0.17;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 0.38, 8)), stoneMat);
  plinthB.position.y = 0.52;
  const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.055, 8, 16)), goldMat);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.y = 0.72;
  g.add(plinthA, plinthB, baseRing);

  // 核心主柱
  const coreH = height - 1.4;
  const core = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.42, coreH, 12)), stoneMat);
  core.position.y = 0.7 + coreH * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  // 四根环形半嵌细附柱（Colonnettes）
  const colGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.125, coreH + 0.1, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cMesh = new THREE.Mesh(colGeo, accentMat);
    cMesh.position.set(Math.cos(a) * 0.39, 0.7 + coreH * 0.5, Math.sin(a) * 0.39);
    g.add(cMesh);
  }

  // 三道鎏金束柱装饰箍环
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.49, 0.04, 8, 18));
  [2.8, 5.8, height - 0.85].forEach((by) => {
    const band = new THREE.Mesh(bandGeo, goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = by;
    g.add(band);
  });

  // 华丽哥特展开式雕花柱头
  const capLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.64, 0.44, 0.48, 8)), stoneMat);
  capLower.position.y = height - 0.54;
  const capAbacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 1.36)), stoneMat);
  capAbacus.position.y = height - 0.18;
  const capGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.07, 1.42)), goldMat);
  capGold.position.y = height - 0.32;
  g.add(capLower, capAbacus, capGold);

  return g;
}

/** 哥特尖拱肋条曲线（沿两点之间优雅拱起至尖拱顶点） */
function createPointedRib(THREE, tracker, pA, pB, apexY, radius, mat) {
  const midX = (pA.x + pB.x) * 0.5;
  const midZ = (pA.z + pB.z) * 0.5;
  const q1 = new THREE.Vector3(
    THREE.MathUtils.lerp(pA.x, midX, 0.42),
    THREE.MathUtils.lerp(pA.y, apexY, 0.68),
    THREE.MathUtils.lerp(pA.z, midZ, 0.42)
  );
  const apex = new THREE.Vector3(midX, apexY, midZ);
  const q2 = new THREE.Vector3(
    THREE.MathUtils.lerp(midX, pB.x, 0.58),
    THREE.MathUtils.lerp(apexY, pB.y, 0.32),
    THREE.MathUtils.lerp(midZ, pB.z, 0.58)
  );
  const curve = new THREE.CatmullRomCurve3([pA, q1, apex, q2, pB]);
  const geo = tracker.geo(new THREE.TubeGeometry(curve, 20, radius, 8, false));
  return new THREE.Mesh(geo, mat);
}

/** 深色核桃木哥特祈祷长椅（含雕花尖拱侧板、绯红绒跪垫、圣诗谱槽与小烛杯） */
function createPrayerPew(THREE, tracker, { length = 4.6, woodMat, darkWoodMat, velvetMat, goldMat, scoreMat }) {
  const g = new THREE.Group();

  // 座板与微倾雕花高靠背
  const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.08, 0.48)), woodMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;

  const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length, 0.64, 0.075)), woodMat);
  back.position.set(0, 0.80, 0.22);
  back.rotation.x = 0.09;
  back.castShadow = true;

  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length + 0.08, 0.09, 0.13)), darkWoodMat);
  topRail.position.set(0, 1.13, 0.25);

  // 靠背顶部金线嵌条
  const trimBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.18, 0.024, 0.09)), goldMat);
  trimBar.position.set(0, 1.07, 0.23);

  // 绯红丝绒坐垫与前部折叠跪垫（Kneeler）
  const cushion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.16, 0.055, 0.38)), velvetMat);
  cushion.position.set(0, 0.525, -0.01);

  const kneelerBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.24, 0.05, 0.20)), darkWoodMat);
  kneelerBoard.position.set(0, 0.16, -0.34);
  const kneelerPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.30, 0.045, 0.16)), velvetMat);
  kneelerPad.position.set(0, 0.20, -0.34);

  // 后侧圣诗乐谱槽 + 摊开的圣诗册
  const bookRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length - 0.4, 0.06, 0.12)), darkWoodMat);
  bookRack.position.set(0, 0.84, 0.30);

  g.add(seat, back, topRail, trimBar, cushion, kneelerBoard, kneelerPad, bookRack);

  // 两侧哥特尖拱雕花侧板与尖顶球饰
  [-length * 0.5, length * 0.5].forEach((sx) => {
    const endPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.24, 0.58)), darkWoodMat);
    endPanel.position.set(sx, 0.62, 0.02);
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.26, 6)), darkWoodMat);
    finial.position.set(sx, 1.36, 0.18);
    const brassKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), goldMat);
    brassKnob.position.set(sx, 1.50, 0.18);
    // 侧板哥特小拱浮雕线
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.018, 6, 12, Math.PI)), goldMat);
    archTrim.rotation.y = Math.PI * 0.5;
    archTrim.position.set(sx + (sx > 0 ? 0.06 : -0.06), 0.72, 0.02);
    g.add(endPanel, finial, brassKnob, archTrim);
  });

  // 椅背上两本摊开的圣诗谱
  [-length * 0.26, length * 0.24].forEach((bx) => {
    const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.025, 0.22)), scoreMat);
    book.position.set(bx, 0.88, 0.30);
    book.rotation.x = 0.22;
    g.add(book);
  });

  return g;
}

/** 左侧/右侧宏伟哥特尖拱出口门廊 */
function createGothicPortalArch(THREE, tracker, {
  side = 'left',
  stoneMat,
  darkWoodMat,
  goldMat,
  bannerMat,
  glassTex = null,
  glowTex,
}) {
  const g = new THREE.Group();
  const isRight = side === 'right';

  // 厚重门廊石框柱
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.55, 4.4, 0.95));
  [-1.55, 1.55].forEach((ox) => {
    const j = new THREE.Mesh(jambGeo, stoneMat);
    j.position.set(ox, 2.2, 0);
    g.add(j);
  });

  // 哥特尖拱双层门楣
  const archOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.26, 10, 24, Math.PI)), stoneMat);
  archOuter.position.set(0, 4.25, 0.06);
  const archGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.055, 8, 22, Math.PI)), goldMat);
  archGold.position.set(0, 4.25, 0.24);
  const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), goldMat);
  keystone.position.set(0, 5.88, 0.22);
  g.add(archOuter, archGold, keystone);

  // 门扇主体
  const doorBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 4.25, 0.22)), darkWoodMat);
  doorBack.position.set(0, 2.12, -0.18);
  g.add(doorBack);

  let doorGlassMat = null;
  let portalGlowMat = null;

  if (isRight && glassTex) {
    // 右侧通往雪瓷花园：镶嵌冰蓝彩绘玻璃格窗与柔和天光缝隙
    doorGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: glassTex,
      emissiveMap: glassTex,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 1.4,
      roughness: 0.14,
      metalness: 0.06,
    }));
    const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.65)), doorGlassMat);
    glassPane.position.set(0, 2.35, -0.05);
    g.add(glassPane);

    // 门扇顶部半圆彩绘拱窗
    const fanPane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.32, 20, 0, Math.PI)), doorGlassMat);
    fanPane.position.set(0, 4.25, -0.06);
    g.add(fanPane);

    // 门缝透出柔和庭院花香天光晕
    portalGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(portalGlowMat);
    sp.position.set(0, 2.4, 0.45);
    sp.scale.set(3.8, 5.2, 1);
    g.add(sp);
  } else {
    // 左侧通往祖先长廊：庄严双开雕花胡桃木门 + 黄铜门环 + 中缝微光
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 4.25, 0.28)), goldMat);
    mullion.position.set(0, 2.12, -0.08);
    g.add(mullion);
    [-0.36, 0.36].forEach((rx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.025, 8, 16)), goldMat);
      ring.position.set(rx, 1.85, -0.03);
      g.add(ring);
    });
    // 门侧皇家蓝金纹雪花垂旗
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 8)), goldMat);
    pole.rotation.z = Math.PI * 0.5;
    pole.position.set(-2.25, 5.25, 0.25);
    const flag = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.08, 3.1)), bannerMat);
    flag.position.set(-2.25, 3.65, 0.24);
    g.add(pole, flag);
  }

  // 双侧壁挂鎏金圣烛火炬
  const sconceFlames = [];
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-1.95, 1.95].forEach((sx) => {
    const holder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.04, 0.42, 8)), goldMat);
    holder.position.set(sx, 2.85, 0.42);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.22, 6)), flameMat);
    fl.position.set(sx, 3.16, 0.42);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(sx, 3.16, 0.45);
    halo.scale.set(1.15, 1.15, 1);
    g.add(holder, fl, halo);
    sconceFlames.push(fl);
  });

  const sconceLight = new THREE.PointLight(isRight ? 0xbae6fd : 0xffcb78, 1.8, 10, 1.6);
  sconceLight.position.set(0, 3.2, 1.1);
  g.add(sconceLight);

  return {
    group: g,
    update(elapsed, env) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 8.2 + (isRight ? 1.7 : 0));
      for (let i = 0; i < sconceFlames.length; i++) {
        sconceFlames[i].scale.y = 0.9 + 0.2 * Math.sin(elapsed * 10.5 + i * 2.1);
      }
      if (doorGlassMat) {
        doorGlassMat.emissiveIntensity = 0.85 + env.sunFactor * 0.9 + env.duskFactor * 0.65 + env.lightningFlash * 1.8;
      }
      if (portalGlowMat) {
        portalGlowMat.opacity = (0.22 + env.sunFactor * 0.28 + env.duskFactor * 0.22 + env.lightningFlash * 0.4) * flk;
      }
      sconceLight.intensity = (1.4 + env.duskFactor * 0.8 + env.nightFactor * 1.1) * flk;
    },
  };
}

/**
 * 创意奇观① · 宏伟直通穹顶的黄铜管风琴（25 根独立可点亮律动的双尖塔音管 + 三层演奏台）
 */
function createGrandPipeOrgan(THREE, tracker, { woodMat, darkWoodMat, goldMat, velvetMat, scoreMat, glowTex }) {
  const g = new THREE.Group();

  // 双层哥特雕花胡桃木底座与风琴匣
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.34, 2.35)), darkWoodMat);
  plinth.position.set(0, 0.17, 0);
  const lowerCase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 2.85, 1.85)), woodMat);
  lowerCase.position.set(0, 1.76, -0.1);
  lowerCase.castShadow = true;
  lowerCase.receiveShadow = true;

  // 风琴匣正面哥特雕花立柱与横冠
  const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.55, 0.28, 2.12)), darkWoodMat);
  cornice.position.set(0, 3.28, -0.05);
  const goldCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.62, 0.08, 2.18)), goldMat);
  goldCornice.position.set(0, 3.44, -0.05);
  g.add(plinth, lowerCase, cornice, goldCornice);

  // 风琴匣正立面四根金饰哥特护柱 + 顶部双尖塔雕花山花
  [-2.42, -0.82, 0.82, 2.42].forEach((px, idx) => {
    const h = idx === 0 || idx === 3 ? 6.8 : 5.4;
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, h, 0.32)), darkWoodMat);
    pil.position.set(px, 3.2 + h * 0.5, 0.82);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.95, 6)), goldMat);
    spire.position.set(px, 3.2 + h + 0.45, 0.82);
    g.add(pil, spire);
  });

  // 上层音管横梁护栏（拉紧 25 根黄铜音管）
  [5.4, 7.6].forEach((ry) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 0.14, 0.14)), goldMat);
    rail.position.set(0, ry, 0.65);
    g.add(rail);
  });

  // 三层象牙白键 / 乌木黑键演奏台（Console）
  const consoleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 1.28, 0.96)), darkWoodMat);
  consoleBody.position.set(0, 0.88, 1.08);
  g.add(consoleBody);

  const ivoryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.26, metalness: 0.04 }));
  const ebonyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32, metalness: 0.12 }));

  for (let manual = 0; manual < 3; manual++) {
    const ky = 1.06 + manual * 0.145;
    const kz = 1.46 - manual * 0.14;
    const whiteBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.05, 0.20)), ivoryMat);
    whiteBed.position.set(0, ky, kz);
    g.add(whiteBed);
    // 乌木黑键组
    for (let k = -6; k <= 6; k++) {
      if (k === 0 || k === -3 || k === 4) continue;
      const bk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.042, 0.12)), ebonyMat);
      bk.position.set(k * 0.125, ky + 0.036, kz - 0.03);
      g.add(bk);
    }
  }

  // 两侧黄铜音栓拉杆（Drawstops）
  [-1.02, 1.02].forEach((sx) => {
    for (let row = 0; row < 3; row++) {
      const knob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 8)), goldMat);
      knob.rotation.x = Math.PI * 0.5;
      knob.position.set(sx, 1.15 + row * 0.13, 1.56);
      g.add(knob);
    }
  });

  // 金边乐谱架 + 摊开的《霜星圣咏》手抄谱 + 红绒琴凳 + 脚踏低音键阵
  const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.56, 0.04)), scoreMat);
  rack.position.set(0, 1.78, 1.14);
  rack.rotation.x = -0.26;
  const benchSeat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.09, 0.44)), velvetMat);
  benchSeat.position.set(0, 0.64, 2.02);
  [-0.66, 0.66].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.62, 0.42)), darkWoodMat);
    leg.position.set(lx, 0.31, 2.02);
    g.add(leg);
  });
  // 脚踏低音键阵
  for (let p = -6; p <= 6; p++) {
    const pedal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.04, 0.58)), woodMat);
    pedal.position.set(p * 0.11, 0.05, 1.58);
    g.add(pedal);
  }
  g.add(rack, benchSeat);

  // 25 根高低错落呈双尖塔对称排列、直插穹顶 y = 10.5 的闪耀黄铜音管！
  const pipes = [];
  const pipeCount = 25;
  const ringGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.022, 6, 14));

  for (let i = 0; i < pipeCount; i++) {
    const u = (i / (pipeCount - 1)) * 2 - 1; // -1 .. +1
    const absU = Math.abs(u);
    // 经典哥特双尖塔 + 中央高冠轮廓：两侧最高直达 10.45，中央次高，中间优雅下凹
    const twinWing = Math.pow(absU, 1.35) * 3.15;
    const centerCrown = Math.exp(-u * u * 7.5) * 2.55;
    const pipeH = 3.25 + twinWing + centerCrown; // 约 3.25 .. 7.15，从 y=3.35 升至 y=10.5！
    const pipeR = 0.058 + (pipeH - 3.2) * 0.011;
    const px = u * 2.34;
    const pz = 0.34 - Math.cos(absU * Math.PI * 1.5) * 0.16;

    // 每根音管独立可控自发光材质，实现波浪式逐根炽亮！
    const pipeMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c166,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.08,
      roughness: 0.22,
      metalness: 0.90,
    }));

    const pipeGroup = new THREE.Group();
    pipeGroup.position.set(px, 3.35, pz);

    // 音脚圆锥
    const footH = 0.52;
    const foot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(pipeR, footH, 10)), pipeMat);
    foot.rotation.x = Math.PI;
    foot.position.y = footH * 0.5;

    // 主音管柱体
    const bodyH = pipeH - footH;
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pipeR, pipeR * 0.96, bodyH, 10)), pipeMat);
    body.position.y = footH + bodyH * 0.5;
    body.castShadow = true;

    // 管口唇槽反光金环
    const lipRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lipRing = new THREE.Mesh(ringGeo, lipRingMat);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.scale.setScalar(pipeR / 0.085);
    lipRing.position.y = footH + 0.06;

    // 顶口圣光精灵（演奏时如星光喷涌）
    const topGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const topGlow = new THREE.Sprite(topGlowMat);
    topGlow.position.y = pipeH + 0.12;
    topGlow.scale.set(0.62, 0.62, 1);

    pipeGroup.add(foot, body, lipRing, topGlow);
    g.add(pipeGroup);

    pipes.push({
      group: pipeGroup,
      baseY: 3.35,
      pipeH,
      mat: pipeMat,
      lipRingMat,
      topGlowMat,
      topGlow,
      idx: i,
      u,
    });
  }

  // 管风琴圣光演出专属点光源
  const organLight = new THREE.PointLight(0xfde68a, 0.8, 16, 1.5);
  organLight.position.set(0, 6.2, 1.6);
  g.add(organLight);

  return {
    group: g,
    pipes,
    organLight,
  };
}

/* ============================================================================
 * 场景主构建入口
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();

  // 共享高精度材质集合（需要定制 repeat 的公共纹理均先 clone 再入 tracker，避免污染引擎缓存）
  const stoneTex = worldTex.stoneWall('porcelain').clone();
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(6, 3);
  stoneTex.needsUpdate = true;
  tracker.tex(stoneTex);
  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f4,
    map: stoneTex,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const pierStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef9,
    map: texLib.marble.map,
    normalMap: texLib.marble.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.44,
    metalness: 0.08,
  }));

  const pierAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ec,
    roughness: 0.48,
    metalness: 0.12,
  }));

  const darkVaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263552,
    roughness: 0.82,
    metalness: 0.12,
    side: THREE.BackSide,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5be68,
    roughness: 0.24,
    metalness: 0.88,
  }));

  const darkWoodTex = worldTex.woodPlanks('dark').map;
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3a24,
    map: darkWoodTex,
    roughness: 0.62,
    metalness: 0.06,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a2316,
    map: darkWoodTex,
    roughness: 0.66,
    metalness: 0.08,
  }));
  const velvetCrimsonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c1d30,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const royalBannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: texLib.bannerFabric.map,
    normalMap: texLib.bannerFabric.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.78,
    metalness: 0.1,
    side: THREE.DoubleSide,
  }));

  const hymnScoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createHymnScoreTex(THREE, tracker),
    roughness: 0.72,
  }));

  const glowTex = worldTex.glowDisc();

  /* ==========================================================================
   * 阶段 1 · 精制：雪瓷大理石拼花地面、绯红金边织锦长毯、墙体与哥特肋拱穹顶
   * ========================================================================== */

  // 1.1 抛光雪瓷大理石拼花地面（带冷银大理石纹与深钴蓝镶边，低 roughness 呈现柔和镜面感）
  const marbleFloorTex = createChapelMarbleTextures(THREE, tracker);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    map: marbleFloorTex.map,
    roughnessMap: marbleFloorTex.roughnessMap,
    normalMap: texLib.marble.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.26,
    metalness: 0.09,
  }));
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 20)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.4);
  floor.receiveShadow = true;
  root.add(floor);

  // 1.2 贯穿东西两门的主绯红金边织锦长毯 + 通往圣坛的中轴圣毯
  const carpetTex = worldTex.royalCarpet('#7a1c2e', '#f0cf7b').clone();
  carpetTex.wrapS = THREE.RepeatWrapping;
  carpetTex.wrapT = THREE.RepeatWrapping;
  carpetTex.repeat.set(8, 1);
  carpetTex.needsUpdate = true;
  tracker.tex(carpetTex);
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.76,
    metalness: 0.08,
  }));
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.6, 0.025, 2.35)), carpetMat);
  mainCarpet.position.set(0, 0.013, 0.4);
  mainCarpet.receiveShadow = true;
  root.add(mainCarpet);

  // 地毯两侧立体鎏金滚边条
  [-0.78, 1.58].forEach((cz) => {
    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.7, 0.032, 0.09)), goldMat);
    trim.position.set(0, 0.016, cz);
    root.add(trim);
  });

  // 垂直通向中央圣坛的引道织锦红毯（独立纹理比例不拉伸）
  const altarCarpetTex = worldTex.royalCarpet('#7a1c2e', '#f0cf7b').clone();
  altarCarpetTex.wrapS = THREE.RepeatWrapping;
  altarCarpetTex.wrapT = THREE.RepeatWrapping;
  altarCarpetTex.repeat.set(1, 1.4);
  altarCarpetTex.needsUpdate = true;
  tracker.tex(altarCarpetTex);
  const altarCarpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: altarCarpetTex,
    roughness: 0.78,
    metalness: 0.08,
  }));
  const altarRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.028, 3.6)), altarCarpetMat);
  altarRunner.position.set(0, 0.015, -1.65);
  altarRunner.receiveShadow = true;
  root.add(altarRunner);

  // 1.3 后墙、半圆圣坛壁龛背景墙、两侧端墙与护墙板
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38, 14.2, 0.8)), stoneWallMat);
  backWall.position.set(0, 7.1, -6.75);
  backWall.receiveShadow = true;
  root.add(backWall);

  // 左右两侧端墙
  [-17.8, 17.8].forEach((wx) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.8, 14.2, 18.5)), stoneWallMat);
    sideWall.position.set(wx, 7.1, 0.8);
    sideWall.receiveShadow = true;
    root.add(sideWall);
  });

  // 后墙底部深胡桃木雕花护墙板（Wainscoting）与雪瓷踢脚线
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.6, 1.28, 0.22)), darkWalnutMat);
  wainscot.position.set(0, 0.64, -6.28);
  const dadoRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.14, 0.30)), goldMat);
  dadoRail.position.set(0, 1.32, -6.25);
  const midStringcourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.8, 0.24, 0.32)), pierStoneMat);
  midStringcourse.position.set(0, 9.55, -6.25);
  root.add(wainscot, dadoRail, midStringcourse);

  // 中央圣坛后墙大型哥特尖拱礼赞框（环抱巨型玫瑰彩窗）
  const sanctuaryFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 9.8, 0.72)), pierStoneMat);
  sanctuaryFrameL.position.set(-3.45, 4.9, -6.12);
  const sanctuaryFrameR = sanctuaryFrameL.clone();
  sanctuaryFrameR.position.x = 3.45;
  const sanctuaryArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.45, 0.28, 12, 32, Math.PI)), pierStoneMat);
  sanctuaryArch.position.set(0, 7.25, -6.08);
  const sanctuaryGoldArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.22, 0.06, 8, 32, Math.PI)), goldMat);
  sanctuaryGoldArch.position.set(0, 7.25, -5.92);
  root.add(sanctuaryFrameL, sanctuaryFrameR, sanctuaryArch, sanctuaryGoldArch);

  // 1.4 前后双排 10 根高耸雕花束柱（Clustered Gothic Piers）+ 交错哥特肋拱穹顶直达 y = 13.5
  const backPierXs = [-14.6, -8.65, -3.25, 3.25, 8.65, 14.6];
  const frontPierXs = [-14.6, -8.65, 8.65, 14.6];
  const pierH = 10.2;

  backPierXs.forEach((px) => {
    const pier = createClusteredPier(THREE, tracker, {
      height: pierH,
      stoneMat: pierStoneMat,
      goldMat,
      accentMat: pierAccentMat,
    });
    pier.position.set(px, 0, -5.55);
    root.add(pier);
  });

  // 前景 4 根高耸束柱（位于相机两侧景深外缘 z = 4.55，绝不遮挡画面中心）
  frontPierXs.forEach((px) => {
    const pier = createClusteredPier(THREE, tracker, {
      height: pierH,
      stoneMat: pierStoneMat,
      goldMat,
      accentMat: pierAccentMat,
    });
    pier.position.set(px, 0, 4.55);
    root.add(pier);
  });

  // 交错哥特尖拱肋条（Ribbed Vaults）：横向主肋、纵向拱肋、对角交叉肋 + 鎏金拱心石
  const ribTopY = 13.45;
  const sideApexY = 12.15;

  // 横向跨堂尖拱主肋（后柱 -> 前柱/前上方）
  const spanXs = [-14.6, -8.65, -3.25, 3.25, 8.65, 14.6];
  spanXs.forEach((sx) => {
    const pBack = new THREE.Vector3(sx, pierH - 0.15, -5.55);
    const pFront = new THREE.Vector3(sx, pierH - 0.15, 4.55);
    root.add(createPointedRib(THREE, tracker, pBack, pFront, ribTopY, 0.21, pierStoneMat));
    // 穹顶中脊金线装饰肋
    root.add(createPointedRib(THREE, tracker, pBack, pFront, ribTopY - 0.16, 0.045, goldMat));
  });

  // 纵向拱廊尖拱与交叉对角肋（每两个相邻柱跨形成完整四分肋拱穹顶！）
  for (let i = 0; i < spanXs.length - 1; i++) {
    const x0 = spanXs[i];
    const x1 = spanXs[i + 1];
    const pBL = new THREE.Vector3(x0, pierH - 0.15, -5.55);
    const pBR = new THREE.Vector3(x1, pierH - 0.15, -5.55);
    const pFL = new THREE.Vector3(x0, pierH - 0.15, 4.55);
    const pFR = new THREE.Vector3(x1, pierH - 0.15, 4.55);

    // 后拱与前拱
    root.add(createPointedRib(THREE, tracker, pBL, pBR, sideApexY, 0.17, pierStoneMat));
    root.add(createPointedRib(THREE, tracker, pFL, pFR, sideApexY, 0.17, pierStoneMat));
    // 对角交叉肋（X 型交汇于穹顶拱心）
    root.add(createPointedRib(THREE, tracker, pBL, pFR, ribTopY, 0.15, pierAccentMat));
    root.add(createPointedRib(THREE, tracker, pBR, pFL, ribTopY, 0.15, pierAccentMat));

    // 穹顶肋条交汇处的鎏金玫瑰拱心石（Vault Boss）
    const boss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 1)), goldMat);
    boss.position.set((x0 + x1) * 0.5, ribTopY - 0.05, -0.5);
    root.add(boss);
  }

  // 穹顶纵贯中央脊肋（Ridge Rib）
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 34, 8)), goldMat);
  ridgeBeam.rotation.z = Math.PI * 0.5;
  ridgeBeam.position.set(0, ribTopY + 0.05, -0.5);
  root.add(ridgeBeam);

  // 高耸弧形石砌穹顶天棚（沿 X 轴完整覆顶 y = 8.2..14.6，严丝合缝笼罩所有哥特肋拱）
  const vaultCeiling = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(6.4, 6.4, 38, 22, 1, true, 0, Math.PI)),
    darkVaultMat
  );
  vaultCeiling.rotation.z = Math.PI * 0.5;
  vaultCeiling.position.set(0, 8.2, -0.5);
  root.add(vaultCeiling);

  // 1.5 严格通过 H.buildPortalsFromMeta 生成出口 + 双侧宏伟哥特门廊实体建筑
  const portalPositionOverrides = {
    hallway: { x: -15.2, z: 0.4, spawnX: -13.1, spawnZ: 0.55, radius: 2.3, color: 0xf5c86b },
    garden: { x: 15.2, z: 0.4, spawnX: 13.1, spawnZ: 0.55, radius: 2.3, color: 0x7dd3fc },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalPositionOverrides,
    SCENE_META.walkBounds
  );

  // 左侧出口门廊（通往公爵府长廊）
  const leftDoorArch = createGothicPortalArch(THREE, tracker, {
    side: 'left',
    stoneMat: pierStoneMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    bannerMat: royalBannerMat,
    glowTex,
  });
  leftDoorArch.group.position.set(-17.15, 0, 0.4);
  leftDoorArch.group.rotation.y = Math.PI * 0.5;
  root.add(leftDoorArch.group);

  // 右侧出口门廊（镶嵌冰蓝彩绘玻璃的侧院尖拱门，通往雪瓷玫瑰花园）
  const rightDoorArch = createGothicPortalArch(THREE, tracker, {
    side: 'right',
    stoneMat: pierStoneMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    bannerMat: royalBannerMat,
    glassTex: worldTex.stainedGlass('frost'),
    glowTex,
  });
  rightDoorArch.group.position.set(17.15, 0, 0.4);
  rightDoorArch.group.rotation.y = -Math.PI * 0.5;
  root.add(rightDoorArch.group);

  // 右侧花园门廊缠绕的银蓝常春藤与冰晶玫瑰饰簇
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d6a62, roughness: 0.72 }));
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  }));
  const vineLeafGeo = tracker.geo(new THREE.DodecahedronGeometry(0.16, 0));
  const roseBloomGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  for (let v = 0; v < 10; v++) {
    const t = v / 9;
    const vy = 0.85 + t * 4.4;
    const vz = 0.4 + (v % 2 === 0 ? -1.72 : 1.72) * (1 - t * 0.22);
    const leaf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
    leaf.position.set(16.72, vy, vz);
    leaf.scale.set(0.8, 1.25, 0.9);
    root.add(leaf);
    if (v % 2 === 1) {
      const bloom = new THREE.Mesh(roseBloomGeo, roseBloomMat);
      bloom.position.set(16.58, vy + 0.08, vz);
      root.add(bloom);
    }
  }

  /* ==========================================================================
   * 阶段 2 · 再精细化：巨型彩窗群、玫瑰彩窗、吊灯、烛火圣坛、祈祷长椅与黄铜管风琴
   * ========================================================================== */

  // 2.1 背面 4 扇巨型钴蓝/冰晶尖拱彩窗 + 倾斜丁达尔体积光束 + 地板折射光斑
  const lancetSpecs = [
    { x: -11.5, theme: 'cobalt', shaftAngleZ: 0.16, poolColor: 0x60a5fa },
    { x: -5.8, theme: 'frost', shaftAngleZ: 0.14, poolColor: 0x7dd3fc },
    { x: 5.8, theme: 'frost', shaftAngleZ: 0.12, poolColor: 0x7dd3fc },
    { x: 11.5, theme: 'cobalt', shaftAngleZ: 0.10, poolColor: 0x60a5fa },
  ];

  const lancetPoolTex = createStainedFloorPoolTex(THREE, tracker, 'lancet');
  const rosePoolTex = createStainedFloorPoolTex(THREE, tracker, 'rose');

  const gothicWindows = [];
  const floorLightPools = [];

  lancetSpecs.forEach((spec) => {
    const win = H.createGothicWindow(tracker, {
      width: 2.8,
      height: 7.4,
      theme: spec.theme,
      shaft: true,
      shaftAngleX: 0.50,
      shaftAngleZ: spec.shaftAngleZ,
      frameColor: 0xd6e0ef,
    });
    win.group.position.set(spec.x, 5.05, -6.18);
    root.add(win.group);

    // 窗顶哥特雕花尖塔帽饰（Pinnacle Finial）
    const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.85, 6)), goldMat);
    finial.position.set(spec.x, 9.95, -6.04);
    root.add(finial);

    // 彩窗光束落地处的彩色玻璃折射投影光斑（AdditiveBlending）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lancetPoolTex,
      color: spec.poolColor,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 5.4)), poolMat);
    pool.rotation.x = -Math.PI * 0.5;
    pool.rotation.z = -spec.shaftAngleZ * 0.65;
    pool.position.set(spec.x + Math.sin(spec.shaftAngleZ) * 2.4, 0.026, -0.85);
    root.add(pool);

    gothicWindows.push({ win, spec, poolMat });
    floorLightPools.push({ mat: poolMat, baseColor: new THREE.Color(spec.poolColor), isRose: false });
  });

  // 2.2 中央圣坛正上方巨型哥特玫瑰彩窗 + 可联动变色的专属玫瑰圣光束 + 地板星花投影
  const roseWindow = H.createRoseWindow(tracker, { radius: 2.85, theme: 'cobalt' });
  roseWindow.group.position.set(0, 6.95, -6.18);
  root.add(roseWindow.group);

  // 玫瑰彩窗外圈 16 枚鎏金星珠与哥特石雕外环
  const roseJewelGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const j = new THREE.Mesh(roseJewelGeo, goldMat);
    j.position.set(Math.cos(a) * 3.12, 6.95 + Math.sin(a) * 3.12, -5.98);
    root.add(j);
  }

  // 外侧叠加一条可随管风琴演奏与百烛祈愿独立变色律动的玫瑰圣光束
  const roseOrganShaft = H.createVolumetricShaft(tracker, {
    topR: 1.45,
    botR: 3.65,
    height: 15.2,
    color: 0x93c5fd,
    opacity: 0.16,
  });
  roseOrganShaft.mesh.position.set(0, 3.45, -0.72);
  roseOrganShaft.mesh.rotation.set(0.55, 0, -0.04);
  root.add(roseOrganShaft.mesh);

  // 玫瑰彩窗地板星花折射光斑
  const rosePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: rosePoolTex,
    color: 0xc7d2fe,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const rosePool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 5.6)), rosePoolMat);
  rosePool.rotation.x = -Math.PI * 0.5;
  rosePool.position.set(0, 0.029, 0.25);
  root.add(rosePool);
  floorLightPools.push({ mat: rosePoolMat, baseColor: new THREE.Color(0xc7d2fe), isRose: true });

  // 2.3 三盏宏伟悬垂鎏金烛火环吊灯（外加顶部金链与冰晶泪滴挂饰）
  const chandeliers = [];
  const crystalDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
  }));
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  const upperChainGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 6));
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.45, 5));

  [-8.5, 0, 8.5].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.75, candles: 12, withLight: true });
    ch.group.position.set(cx, 6.85, -1.6);

    // 延伸直达穹顶的顶部加长吊链与四根斜拉金索
    const upperChain = new THREE.Mesh(upperChainGeo, goldMat);
    upperChain.position.y = 5.3;
    ch.group.add(upperChain);

    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, goldMat);
      spoke.position.set(Math.cos(a) * 0.86, 0.92, Math.sin(a) * 0.86);
      spoke.rotation.z = Math.cos(a) * 0.72;
      spoke.rotation.x = -Math.sin(a) * 0.72;
      ch.group.add(spoke);
    }

    // 环底 6 枚悬垂冰蓝水晶泪滴
    for (let d = 0; d < 6; d++) {
      const a = (d / 6) * Math.PI * 2 + 0.26;
      const drop = new THREE.Mesh(dropGeo, crystalDropMat);
      drop.scale.set(0.7, 1.85, 0.7);
      drop.position.set(Math.cos(a) * 1.72, -0.26, Math.sin(a) * 1.72);
      ch.group.add(drop);
    }

    root.add(ch.group);
    chandeliers.push(ch);
  });

  // 2.4 铺金边织锦的烛火圣坛（居中 x = 0, z = -4.25）
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, -4.25);
  root.add(altarGroup);

  // 三层雪瓷白大理石广阶 + 金边镶条
  const stepSpecs = [
    { w: 6.8, d: 3.1, h: 0.22, y: 0.11, z: 0.35 },
    { w: 5.8, d: 2.55, h: 0.22, y: 0.33, z: 0.12 },
    { w: 4.8, d: 2.0, h: 0.22, y: 0.55, z: -0.10 },
  ];
  stepSpecs.forEach((st) => {
    const stepMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(st.w, st.h, st.d)), pierStoneMat);
    stepMesh.position.set(0, st.y, st.z);
    stepMesh.receiveShadow = true;
    const edgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(st.w + 0.04, 0.036, 0.05)), goldMat);
    edgeGold.position.set(0, st.y + st.h * 0.5 - 0.01, st.z + st.d * 0.5 + 0.01);
    altarGroup.add(stepMesh, edgeGold);
  });

  // 雕花大理石圣坛主台（底高 0.66，台面高 1.86）
  const altarBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 1.12, 1.32)), pierStoneMat);
  altarBase.position.set(0, 1.22, -0.22);
  altarBase.castShadow = true;
  altarBase.receiveShadow = true;
  const altarMensae = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.76, 0.16, 1.54)), pierStoneMat);
  altarMensae.position.set(0, 1.86, -0.22);
  const altarGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.80, 0.05, 1.58)), goldMat);
  altarGoldTrim.position.set(0, 1.76, -0.22);
  altarGroup.add(altarBase, altarMensae, altarGoldTrim);

  // 垂坠皇家蓝金边圣坛锦布（复用 texLib.bannerFabric + 鎏金下摆流苏）
  const altarClothFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 1.12)), royalBannerMat);
  altarClothFront.position.set(0, 1.24, 0.555);
  const altarClothTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.03, 1.56)), royalBannerMat);
  altarClothTop.position.set(0, 1.95, -0.22);
  const clothTassel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.055, 0.04)), goldMat);
  clothTassel.position.set(0, 0.69, 0.56);
  altarGroup.add(altarClothFront, altarClothTop, clothTassel);

  // 中央「维斯特利亚 · 银蓝冰晶十字星徽」圣徽（含背光金环与晶体折射）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.86, -0.26);
  altarGroup.add(crestGroup);

  const crestPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.24, 8)), goldMat);
  crestPedestal.position.y = -0.78;
  crestGroup.add(crestPedestal);

  const crestCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crossV = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), crestCrystalMat);
  crossV.scale.set(0.55, 2.65, 0.42);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), crestCrystalMat);
  crossH.scale.set(1.85, 0.52, 0.42);
  crossH.position.y = 0.12;
  const starHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.036, 8, 28)), goldMat);
  starHalo.position.y = 0.08;
  const starInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.02, 6, 6)), goldMat);
  starInner.position.y = 0.08;

  const crestGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestGlow = new THREE.Sprite(crestGlowMat);
  crestGlow.position.y = 0.08;
  crestGlow.scale.set(2.4, 2.4, 1);
  crestGroup.add(crossV, crossH, starHalo, starInner, crestGlow);

  // 圣坛台面翻开的金边羊皮圣典与鎏金圣杯
  const altarBible = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.08, 0.38)), hymnScoreMat);
  altarBible.position.set(-0.76, 1.99, 0.06);
  altarBible.rotation.y = 0.18;
  const chaliceCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.22, 12)), goldMat);
  chaliceCup.position.set(0.76, 2.18, 0.06);
  const chaliceStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.10, 0.20, 10)), goldMat);
  chaliceStem.position.set(0.76, 2.02, 0.06);
  altarGroup.add(altarBible, chaliceCup, chaliceStem);

  // 左右两座多叉鎏金圣烛台（Candelabra）
  const candelabraFlames = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.56 }));
  const candFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));

  [-2.18, 2.18].forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.66, -0.25);
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.16, 1.95, 10)), goldMat);
    stem.position.y = 0.97;
    const armBar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.03, 8, 18, Math.PI)), goldMat);
    armBar.rotation.z = Math.PI;
    armBar.position.y = 2.06;
    cg.add(stem, armBar);

    [-0.46, -0.23, 0, 0.23, 0.46].forEach((bx, bi) => {
      const by = 1.94 + (bi === 2 ? 0.22 : Math.abs(bi - 2) === 1 ? 0.10 : 0);
      const cw = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 6)), waxMat);
      cw.position.set(bx, by + 0.14, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 6)), candFlameMat);
      fl.position.set(bx, by + 0.34, 0);
      cg.add(cw, fl);
      candelabraFlames.push(fl);
    });
    altarGroup.add(cg);
  });

  // 圣坛前 18 支可分批次炽燃的祈愿蜡烛阵列（两排错落于弧形鎏金阶梯烛架上）
  const votiveCandles = [];
  const votiveHolderMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9b7a38, roughness: 0.34, metalness: 0.82 }));
  const votiveStandL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.32, 0.42)), votiveHolderMat);
  votiveStandL.position.set(-1.58, 0.38, 1.32);
  votiveStandL.rotation.y = 0.18;
  const votiveStandR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.32, 0.42)), votiveHolderMat);
  votiveStandR.position.set(1.58, 0.38, 1.32);
  votiveStandR.rotation.y = -0.18;
  altarGroup.add(votiveStandL, votiveStandR);

  for (let i = 0; i < 18; i++) {
    const side = i < 9 ? -1 : 1;
    const localIdx = i < 9 ? i : i - 9; // 0..8
    const row = localIdx % 2; // 0 前排, 1 后排
    const distFromCenter = Math.abs(localIdx - 4) + (row === 1 ? 0.3 : 0);
    // 沿左右斜列排布（由内向外对称）
    const baseOff = 0.62 + localIdx * 0.245;
    const vx = side * baseOff;
    const vz = 1.46 - row * 0.18 - baseOff * 0.14;
    const vy = 0.54 + row * 0.08;
    const candleH = 0.22 + ((i * 7) % 5) * 0.045;

    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, candleH, 7)), waxMat);
    wax.position.set(vx, vy + candleH * 0.5, vz);
    altarGroup.add(wax);

    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.95,
    }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.16, 6)), fMat);
    flame.position.set(vx, vy + candleH + 0.09, vz);
    altarGroup.add(flame);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc864,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.set(vx, vy + candleH + 0.12, vz);
    halo.scale.set(0.62, 0.62, 1);
    altarGroup.add(halo);

    // 平时仅最内侧 6 支常燃，祈愿时 18 支按由内向外波纹全数炽亮
    const initiallyLit = localIdx <= 2;
    votiveCandles.push({
      flame,
      fMat,
      halo,
      hMat,
      initiallyLit,
      orderRank: localIdx, // 0(最内侧) -> 8(最外侧)
      phase: i * 1.17 + distFromCenter,
      litAmount: initiallyLit ? 0.72 : 0.0,
    });
  }

  // 圣坛暖金核心补光灯
  const altarLight = new THREE.PointLight(0xffcf7a, 2.4, 16, 1.5);
  altarLight.position.set(0, 2.5, -2.55);
  root.add(altarLight);

  // 2.5 深色核桃木祈祷长椅阵列（左右对称双排，保持 z = -1.9..+2.8 通道极其顺畅）
  const pewPositions = [
    { x: -6.4, z: -3.55, len: 4.9 },
    { x: -6.4, z: -2.42, len: 4.9 },
    { x: 6.1, z: -3.55, len: 4.5 },
    { x: 6.1, z: -2.42, len: 4.5 },
  ];
  pewPositions.forEach((p) => {
    const pew = createPrayerPew(THREE, tracker, {
      length: p.len,
      woodMat: walnutMat,
      darkWoodMat: darkWalnutMat,
      velvetMat: velvetCrimsonMat,
      goldMat,
      scoreMat: hymnScoreMat,
    });
    pew.position.set(p.x, 0, p.z);
    root.add(pew);
  });

  // 2.6 右侧直通穹顶的宏伟黄铜管风琴（x = 11.4, z = -4.25，向中央微斜呈电影三分之二构图）
  const pipeOrgan = createGrandPipeOrgan(THREE, tracker, {
    woodMat: walnutMat,
    darkWoodMat: darkWalnutMat,
    goldMat,
    velvetMat: velvetCrimsonMat,
    scoreMat: hymnScoreMat,
    glowTex,
  });
  pipeOrgan.group.position.set(11.5, 0, -4.15);
  pipeOrgan.group.rotation.y = -0.34;
  root.add(pipeOrgan.group);

  // 管风琴演奏专属 36 粒圣光音符喷泉（从 25 根黄铜音管口升腾直冲穹顶）
  const organNoteCount = 36;
  const organNotes = [];
  const organNoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const organNoteGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < organNoteCount; i++) {
    const srcPipe = pipeOrgan.pipes[i % pipeOrgan.pipes.length];
    const m = new THREE.Mesh(organNoteGeo, organNoteMat);
    m.visible = false;
    pipeOrgan.group.add(m);
    organNotes.push({
      mesh: m,
      baseX: srcPipe.group.position.x,
      baseY: srcPipe.baseY + srcPipe.pipeH + 0.1,
      baseZ: srcPipe.group.position.z + 0.12,
      phase: (i / organNoteCount) * Math.PI * 2,
      speed: 1.45 + (i % 5) * 0.28,
    });
  }

  // 2.7 精细细节装饰：皇家蓝金线垂旗、雕花雪瓷圣水盆、花瓶供台与前景雕花低矮石栏
  const wallBanners = [];
  [-14.6, -8.65, 8.65, 14.6].forEach((bx, idx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 8)), goldMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(bx, 7.65, -4.92);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.22, 3.65, 4, 8)), royalBannerMat);
    cloth.position.set(bx, 5.80, -4.94);
    root.add(rod, cloth);
    wallBanners.push({ cloth, phase: idx * 1.35 });
  });

  // 左侧入口旁的雕花大理石圣水盆（含微光冰蓝圣水液面）
  const fontGroup = new THREE.Group();
  fontGroup.position.set(-12.2, 0, -2.55);
  const fontPed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.36, 0.96, 8)), pierStoneMat);
  fontPed.position.y = 0.48;
  const fontBasin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.24, 0.34, 12)), pierStoneMat);
  fontBasin.position.y = 1.08;
  const holyWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.2,
  }));
  const holyWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.46, 16)), holyWaterMat);
  holyWater.rotation.x = -Math.PI * 0.5;
  holyWater.position.y = 1.24;
  fontGroup.add(fontPed, fontBasin, holyWater);
  root.add(fontGroup);

  // 圣坛两侧冰蓝水晶玫瑰供瓶 + 前景左右两侧低矮哥特石栏（营造绝佳 HD-2D 景深不挡玩家）
  [-3.85, 3.85].forEach((vx) => {
    const vase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 0.82, 10)), goldMat);
    vase.position.set(vx, 0.41, -4.75);
    const crystalBouquet = H.createCrystalCluster(tracker, { scale: 0.56, color: 0xbae6fd, emissive: 0x0284c7 });
    crystalBouquet.group.position.set(vx, 0.78, -4.75);
    root.add(vase, crystalBouquet.group);
  });

  // 前景边缘低矮雕花栏杆（位于 z = 4.25 左右两翼，高度仅 0.72 绝不遮挡视角）
  [-11.6, 11.6].forEach((fx) => {
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.10, 0.24)), pierStoneMat);
    railTop.position.set(fx, 0.68, 4.35);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.14, 0.32)), pierStoneMat);
    railBot.position.set(fx, 0.07, 4.35);
    root.add(railTop, railBot);
    for (let b = -2; b <= 2; b++) {
      const bal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.085, 0.56, 8)), pierAccentMat);
      bal.position.set(fx + b * 1.15, 0.38, 4.35);
      root.add(bal);
    }
  });

  /* ==========================================================================
   * 阶段 3 · 高质量化：260 粒神圣微尘星瀑系统、霜蓝祝福 GLSL 魔法阵与冰晶微粒环
   * ========================================================================== */

  // 3.1 260 粒缓慢盘旋飘浮的金色/冰蓝神圣光尘粒子系统（祈愿时加速升腾如星瀑！）
  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  const moteColor = new Float32Array(moteCount * 3);
  const moteData = [];
  const goldCol = new THREE.Color(0xffe082);
  const iceCol = new THREE.Color(0x7dd3fc);
  const violetCol = new THREE.Color(0xc4b5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < moteCount; i++) {
    const mx = (Math.random() - 0.5) * 32;
    const my = 0.4 + Math.random() * 10.6;
    const mz = -5.6 + Math.random() * 9.2;
    motePos[i * 3] = mx;
    motePos[i * 3 + 1] = my;
    motePos[i * 3 + 2] = mz;

    const isIce = i % 3 === 0;
    tmpCol.copy(isIce ? iceCol : goldCol);
    moteColor[i * 3] = tmpCol.r;
    moteColor[i * 3 + 1] = tmpCol.g;
    moteColor[i * 3 + 2] = tmpCol.b;

    moteData.push({
      baseX: mx,
      x: mx,
      y: my,
      z: mz,
      speedY: 0.16 + Math.random() * 0.28,
      driftR: 0.35 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      isIce,
    });
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColor, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    map: glowTex,
    size: 0.34,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sacredMotes = new THREE.Points(moteGeo, moteMat);
  root.add(sacredMotes);

  // 3.2 左侧霜蓝彩窗光柱落地处的「霜蓝祝福魔法纹环」（被动靠近自动展开 + 主动祈福爆发）
  const frostSpot = { x: -5.8, z: -0.7 };
  const frostCircleGroup = new THREE.Group();
  frostCircleGroup.position.set(frostSpot.x, 0.036, frostSpot.z);
  root.add(frostCircleGroup);

  const frostDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostDecalMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.2, 4.2)), frostDecalMat);
  frostDecalMesh.rotation.x = -Math.PI * 0.5;
  frostCircleGroup.add(frostDecalMesh);

  // 自定义 GLSL 霜蓝流动脉冲光环 ShaderMaterial
  const frostRingShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.15 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float outerRing = exp(-pow((r - 0.82) * 18.0, 2.0));
        float innerRing = exp(-pow((r - 0.54) * 22.0, 2.0));
        float petals = 0.55 + 0.45 * sin(a * 12.0 + uTime * 2.4);
        float wave = exp(-pow((r - fract(uTime * 0.35) * 0.92) * 14.0, 2.0)) * (1.0 - r);
        float glow = (outerRing * petals + innerRing * 0.8 + wave * 0.65) * smoothstep(1.0, 0.86, r);
        vec3 col = mix(uColorA, uColorB, innerRing + wave * 0.6);
        gl_FragColor = vec4(col, glow * uPower);
      }
    `,
  }));
  const frostRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.8, 4.8)), frostRingShaderMat);
  frostRingMesh.rotation.x = -Math.PI * 0.5;
  frostRingMesh.position.y = 0.008;
  frostCircleGroup.add(frostRingMesh);

  // 环绕升腾的 24 颗冰晶微粒环
  const frostSparkCount = 24;
  const frostSparks = [];
  const frostSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  for (let i = 0; i < frostSparkCount; i++) {
    const sp = new THREE.Mesh(sparkGeo, frostSparkMat);
    frostCircleGroup.add(sp);
    frostSparks.push({
      mesh: sp,
      angle: (i / frostSparkCount) * Math.PI * 2,
      radius: 0.9 + (i % 3) * 0.45,
      offset: i * 0.31,
    });
  }
  const frostSpotLight = new THREE.PointLight(0x7dd3fc, 0.0, 11, 1.6);
  frostSpotLight.position.set(frostSpot.x, 1.8, frostSpot.z);
  root.add(frostSpotLight);

  /* ==========================================================================
   * 阶段 4 · 创意化：4 大微交互与 2 项震撼独家机关奇观状态机
   * ========================================================================== */

  const state = {
    // 创意奇观①：管风琴圣光演奏（持续 6.5 秒）
    organTimer: 0,
    organDuration: 6.5,
    organSongIdx: 0,
    organEncoreFired: false,

    // 创意奇观②：圣坛百烛祈愿阵（持续 8.0 秒）
    prayerTimer: 0,
    prayerDuration: 8.0,
    prayerCount: 0,
    allCandlesLit: false,
    chandelierBoost: 1.0,

    // 微交互③：步入彩窗光柱霜蓝祝福（被动响应 + 主动爆发）
    frostProximity: 0,
    frostBurstTimer: 0,

    // 微交互④：祈祷长椅静坐聆听穹顶回声
    pewMeditateIdx: 0,
    pewEchoTimer: 0,
  };

  // 管风琴演奏四重神圣律动色谱：钴蓝 -> 金琥珀 -> 圣紫 -> 冰青
  const organPalette = [
    new THREE.Color(0x60a5fa),
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xc084fc),
    new THREE.Color(0x67e8f9),
  ];
  const organCurrentCol = new THREE.Color(0x60a5fa);

  const organSongs = [
    '指尖轻压象牙键，25 根黄铜音管轰然共振！《维斯特利亚霜星颂》响彻尖拱穹顶，四扇彩窗的丁达尔圣光随乐声流转出钴蓝与金琥珀的华彩。',
    '三层键盘齐鸣低沉圣咏——《暮光玫瑰圣咏》如光瀑倾泻，玫瑰彩窗的圣辉随之变幻成深邃圣紫与冰青，整座小礼拜堂宛若悬浮于星海之间。',
    '希尔维亚轻踩低音踏板，奏起温柔的《致银发远行者的安眠曲》；黄铜管壁金光涟漪荡漾，连穹顶最幽暗的肋拱也温柔地回响起来。',
  ];

  const prayerWhispers = [
    '十八支祈愿圣烛由内向外依次炽燃！三盏巨型鎏金吊灯瞬间升辉，满堂金蓝圣尘化作星瀑涌向玫瑰彩窗——愿维斯特利亚公爵府的安宁岁月永不褪色。',
    '烛火连成金色涟漪，圣坛中央的银蓝冰晶星徽旋转放光。希尔维亚合十双掌轻声祈愿：「不求惊天动地的荣光，只愿红茶常暖、家人平安，悠闲度日便好。」',
  ];

  const pewEchoes = [
    '你在深胡桃木祈祷长椅上安静落座。高耸的哥特肋拱将微风与远处庭院的鸟鸣拢成悠远回声——小时候为了躲开枯燥的宫廷礼仪课，你总爱偷偷溜来这里发呆。',
    '穹顶间垂落的暖金烛光微微摇曳，彩窗斜射的光柱在雪瓷大理石上缓慢移动。你闭上眼，仿佛听见历代先祖在静谧石廊间留下的温和祝福。',
    '长椅木纹里沁着淡淡的松香与旧羊皮纸气息。在一切命运的风暴尚未叩门之前，这一刻的宁静与微光，是你最想私藏的珍宝。',
  ];

  const interactMarkers = [];
  const addInteractMarker = (x, z, color) => {
    const m = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    m.group.position.set(x, 0, z);
    root.add(m.group);
    interactMarkers.push(m);
  };

  // 4 个高表现力微交互定义
  const interactables = [
    {
      id: 'organ_play',
      label: '演奏巨型黄铜管风琴',
      prompt: '按 [E] 奏响巨型黄铜管风琴·圣光演奏',
      x: 10.4,
      z: -1.2,
      radius: 2.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.organTimer = state.organDuration;
        state.organEncoreFired = false;
        const msg = organSongs[state.organSongIdx % organSongs.length];
        state.organSongIdx++;
        playSfx('organ');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 7.2, x: 10.4, y: 5.5, z: -3.0 });
        notify(msg, 5200);
      },
    },
    {
      id: 'altar_candles',
      label: '点燃圣坛百烛祈愿阵',
      prompt: '按 [E] 点燃圣坛百烛祈愿阵·星瀑圣尘',
      x: 0.0,
      z: -1.45,
      radius: 2.35,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.prayerTimer = state.prayerDuration;
        state.allCandlesLit = true;
        state.chandelierBoost = 1.85;
        const msg = prayerWhispers[state.prayerCount % prayerWhispers.length];
        state.prayerCount++;
        playSfx('bell');
        playSfx('magic');
        triggerAtmospherePulse({ color: 0xffd580, intensity: 7.5, x: 0, y: 4.5, z: -2.0 });
        notify(msg, 5200);
      },
    },
    {
      id: 'frost_beam_blessing',
      label: '沐浴彩窗霜蓝光柱祈福',
      prompt: '按 [E] 沐浴彩窗霜蓝光柱·唤醒冰晶祝福',
      x: frostSpot.x,
      z: frostSpot.z,
      radius: 2.25,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.frostBurstTimer = 4.6;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.5, x: frostSpot.x, y: 4.2, z: frostSpot.z });
        notify(
          '你步入冰蓝尖拱彩窗倾泻的丁达尔光柱，脚下霜蓝星纹随魔力共鸣轰然绽放！清冽冰晶如羽翼般环绕银发升起，仿佛在回应体内沉睡的寒霜血脉。',
          4800
        );
      },
    },
    {
      id: 'pew_meditate',
      label: '在祈祷长椅静坐聆听回声',
      prompt: '按 [E] 于祈祷长椅静坐·聆听穹顶回声',
      x: -4.8,
      z: 0.6,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.pewEchoTimer = 4.2;
        const msg = pewEchoes[state.pewMeditateIdx % pewEchoes.length];
        state.pewMeditateIdx++;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xffe4b5, intensity: 4.2, x: -4.8, y: 3.4, z: -1.5 });
        notify(msg, 5000);
      },
    },
  ];

  // 为 4 个微交互部署地面光印标记
  addInteractMarker(10.4, -1.2, 0xfbbf24);
  addInteractMarker(0.0, -1.45, 0xffd580);
  addInteractMarker(frostSpot.x, frostSpot.z, 0x7dd3fc);
  addInteractMarker(-4.8, 0.6, 0xc4b5fd);

  /* ==========================================================================
   * 实时驱动循环 update(dt, elapsed, env)
   * ========================================================================== */

  const whiteCol = new THREE.Color(0xffffff);

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt, 0.08);

    // 1. 更新全部出口与交互地面标记、双侧出口门廊火炬
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);
    leftDoorArch.update(elapsed, env);
    rightDoorArch.update(elapsed, env);

    // 2. 管风琴演奏奇观驱动（25 根黄铜琴管波浪炽亮 + 高频震颤 + 四色圣光律动）
    let organIntensity = 0;
    if (state.organTimer > 0) {
      state.organTimer = Math.max(0, state.organTimer - clampDt);
      const prog = 1 - state.organTimer / state.organDuration;
      // 柔和淡入与结尾淡出包络
      const fadeIn = Math.min(1, prog * 5.0);
      const fadeOut = Math.min(1, state.organTimer * 1.15);
      organIntensity = fadeIn * fadeOut;

      // 中段叠加二次低沉和弦呼应
      if (!state.organEncoreFired && prog > 0.45) {
        state.organEncoreFired = true;
        if (typeof ctx.playSfx === 'function') ctx.playSfx('organ');
      }

      // 四重神圣色谱丝滑流转（钴蓝 -> 金琥珀 -> 圣紫 -> 冰青）
      const colorPhase = (prog * 3.8 + elapsed * 0.45) % organPalette.length;
      const idxA = Math.floor(colorPhase) % organPalette.length;
      const idxB = (idxA + 1) % organPalette.length;
      const frac = colorPhase - Math.floor(colorPhase);
      organCurrentCol.copy(organPalette[idxA]).lerp(organPalette[idxB], frac);
    }

    // 逐根更新 25 根黄铜音管
    for (let i = 0; i < pipeOrgan.pipes.length; i++) {
      const p = pipeOrgan.pipes[i];
      if (organIntensity > 0.01) {
        // 双向扫弦光波 + 对称和弦节拍
        const sweep = 0.5 + 0.5 * Math.sin(elapsed * 8.2 - Math.abs(p.u) * 7.5);
        const arpeggio = 0.5 + 0.5 * Math.sin(elapsed * 12.6 + p.idx * 0.65);
        const noteEnergy = (sweep * 0.6 + arpeggio * 0.4) * organIntensity;

        p.mat.emissive.copy(organCurrentCol);
        p.mat.emissiveIntensity = 0.14 + noteEnergy * 2.15;
        p.lipRingMat.color.copy(organCurrentCol);
        p.lipRingMat.opacity = 0.16 + noteEnergy * 0.78;
        p.topGlowMat.color.copy(organCurrentCol);
        p.topGlowMat.opacity = noteEnergy * 0.88;
        const glowScale = 0.48 + noteEnergy * 0.85;
        p.topGlow.scale.set(glowScale, glowScale, 1);

        // 管身高频轻微共鸣震颤
        const vib = Math.sin(elapsed * 46.0 + p.idx * 1.7) * 0.016 * noteEnergy;
        p.group.position.y = p.baseY + vib;
        p.group.scale.set(1 + noteEnergy * 0.04, 1 + noteEnergy * 0.012, 1 + noteEnergy * 0.04);
      } else {
        p.mat.emissive.setHex(0xfde68a);
        p.mat.emissiveIntensity = 0.06 + env.duskFactor * 0.05;
        p.lipRingMat.opacity = 0.08;
        p.topGlowMat.opacity = 0.0;
        p.group.position.y = p.baseY;
        p.group.scale.set(1, 1, 1);
      }
    }
    pipeOrgan.organLight.color.copy(organIntensity > 0.01 ? organCurrentCol : goldCol);
    pipeOrgan.organLight.intensity = 0.65 + env.duskFactor * 0.45 + organIntensity * 4.6;

    // 管风琴 36 粒彩光音符光粒从管口喷涌升腾
    const showNotes = organIntensity > 0.02;
    organNoteMat.color.copy(organCurrentCol);
    organNoteMat.opacity = organIntensity * 0.92;
    for (let i = 0; i < organNotes.length; i++) {
      const n = organNotes[i];
      n.mesh.visible = showNotes;
      if (showNotes) {
        const life = (elapsed * n.speed * 0.55 + n.phase) % 1.0;
        n.mesh.position.set(
          n.baseX + Math.sin(elapsed * 4.2 + n.phase) * 0.32 * life,
          n.baseY + life * 3.1,
          n.baseZ + life * 0.55
        );
        n.mesh.rotation.set(elapsed * 3.0, elapsed * 2.4 + n.phase, elapsed * 1.8);
        const sc = Math.sin(life * Math.PI) * (0.65 + organIntensity * 0.75);
        n.mesh.scale.set(sc * 0.75, sc * 1.45, sc * 0.75);
      }
    }

    // 3. 背面 4 扇彩窗、巨型玫瑰彩窗与地板折射光斑更新（随昼夜、雷电与管风琴演奏联动变色）
    const envBeamMult = 0.75 + env.sunFactor * 0.45 + env.duskFactor * 0.55 + env.nightFactor * 0.25 + env.lightningFlash * 1.3;
    const beatPulse = organIntensity > 0.01 ? (0.85 + 0.35 * Math.sin(elapsed * 9.0)) : 1.0;

    for (let i = 0; i < gothicWindows.length; i++) {
      const item = gothicWindows[i];
      item.win.update(elapsed, env);
      if (organIntensity > 0.01 && item.win.shaft) {
        const beatOp = (0.24 + 0.14 * organIntensity) * beatPulse;
        item.win.shaft.setState(organCurrentCol.getHex(), beatOp, elapsed);
        item.win.glassMat.emissive.copy(whiteCol).lerp(organCurrentCol, organIntensity * 0.55);
        item.win.glassMat.emissiveIntensity += organIntensity * 0.85 * beatPulse;
      } else {
        item.win.glassMat.emissive.copy(whiteCol);
      }
    }

    // 巨型玫瑰彩窗更新 + 外侧联动变色圣光束
    roseWindow.update(elapsed, env);
    const prayerEnergy = state.prayerTimer > 0 ? Math.min(1, state.prayerTimer / 1.5) : 0;
    const roseShaftCol = organIntensity > 0.01
      ? organCurrentCol.getHex()
      : prayerEnergy > 0.05
        ? 0xffdf80
        : env.duskFactor > 0.4
          ? 0xffc684
          : env.nightFactor > 0.5
            ? 0x7dd3fc
            : 0xc7d2fe;
    const roseShaftOp = (0.12 + env.duskFactor * 0.09 + env.sunFactor * 0.07 + env.lightningFlash * 0.22)
      + organIntensity * 0.19 * beatPulse
      + prayerEnergy * 0.16;
    roseOrganShaft.setState(roseShaftCol, roseShaftOp, elapsed);

    // 地板彩窗折射投影光斑随昼夜/雷电/管风琴演奏变色呼吸
    for (let i = 0; i < floorLightPools.length; i++) {
      const fp = floorLightPools[i];
      if (organIntensity > 0.01) {
        fp.mat.color.copy(fp.baseColor).lerp(organCurrentCol, organIntensity * 0.85);
        fp.mat.opacity = (0.44 + organIntensity * 0.28) * beatPulse;
      } else {
        fp.mat.color.copy(fp.baseColor);
        if (env.duskFactor > 0.45 && fp.isRose) fp.mat.color.lerp(goldCol, 0.35);
        fp.mat.opacity = Math.min(0.82, 0.28 * envBeamMult + prayerEnergy * 0.18);
      }
    }

    // 4. 圣坛百烛祈愿阵 + 三盏巨型鎏金吊灯 + 银蓝冰晶家族星徽动态呼吸
    if (state.prayerTimer > 0) {
      state.prayerTimer = Math.max(0, state.prayerTimer - clampDt);
    }
    if (state.pewEchoTimer > 0) {
      state.pewEchoTimer = Math.max(0, state.pewEchoTimer - clampDt);
    }

    // 吊灯亮度平滑控制（祈愿时 1.85 炽亮，平时 1.0，静坐时柔和暖波）
    const targetBoost = state.prayerTimer > 0
      ? 1.85
      : state.pewEchoTimer > 0
        ? 1.18 + 0.08 * Math.sin(elapsed * 3.2)
        : (0.95 + env.duskFactor * 0.18 + env.nightFactor * 0.28);
    state.chandelierBoost += (targetBoost - state.chandelierBoost) * (1 - Math.exp(-clampDt * 3.6));
    for (let i = 0; i < chandeliers.length; i++) {
      chandeliers[i].setBoost(state.chandelierBoost);
      chandeliers[i].update(elapsed);
    }

    // 多叉圣烛台火苗摇曳
    for (let i = 0; i < candelabraFlames.length; i++) {
      candelabraFlames[i].scale.y = (0.88 + 0.22 * Math.sin(elapsed * 10.2 + i * 1.5)) * (1 + prayerEnergy * 0.45);
    }

    // 18 支祈愿蜡烛由内向外逐支炽燃（每隔 0.09s 递推点燃）
    const prayerElapsed = state.prayerDuration - state.prayerTimer;
    for (let i = 0; i < votiveCandles.length; i++) {
      const vc = votiveCandles[i];
      let targetLit = vc.initiallyLit ? 0.72 : (state.allCandlesLit ? 0.58 : 0.0);
      if (state.prayerTimer > 0) {
        const delay = vc.orderRank * 0.095;
        if (prayerElapsed >= delay) {
          targetLit = 1.35;
        }
      }
      vc.litAmount += (targetLit - vc.litAmount) * (1 - Math.exp(-clampDt * 6.5));
      const vis = vc.litAmount > 0.03;
      vc.flame.visible = vis;
      vc.halo.visible = vis;
      if (vis) {
        const flk = 0.88 + 0.18 * Math.sin(elapsed * 11.4 + vc.phase);
        vc.flame.scale.set(
          Math.min(1.3, 0.75 + vc.litAmount * 0.35),
          vc.litAmount * flk,
          Math.min(1.3, 0.75 + vc.litAmount * 0.35)
        );
        vc.hMat.opacity = Math.min(0.92, vc.litAmount * 0.52 * flk);
        const hs = 0.45 + vc.litAmount * 0.36 * flk;
        vc.halo.scale.set(hs, hs, 1);
      }
    }

    // 圣坛中央银蓝冰晶家族星徽悬浮律动
    const crestBoost = 1 + prayerEnergy * 1.2 + organIntensity * 0.5;
    crestGroup.position.y = 2.86 + Math.sin(elapsed * 2.1) * 0.06 + prayerEnergy * 0.16;
    starInner.rotation.z = elapsed * (0.45 + prayerEnergy * 2.2);
    starHalo.rotation.z = -elapsed * (0.22 + prayerEnergy * 1.1);
    crestCrystalMat.emissiveIntensity = (0.65 + 0.25 * Math.sin(elapsed * 2.8)) * crestBoost;
    crestGlowMat.opacity = Math.min(0.95, 0.42 + prayerEnergy * 0.45 + organIntensity * 0.2);
    const cgScale = 2.2 + prayerEnergy * 1.45 + Math.sin(elapsed * 2.6) * 0.15;
    crestGlow.scale.set(cgScale, cgScale, 1);
    altarLight.intensity = 2.0 + env.duskFactor * 0.7 + env.nightFactor * 1.0 + prayerEnergy * 3.8;

    // 皇家蓝垂旗微风轻摆
    for (let i = 0; i < wallBanners.length; i++) {
      const b = wallBanners[i];
      b.cloth.rotation.x = Math.sin(elapsed * 1.2 + b.phase) * (0.018 + (env.windStrength || 0.2) * 0.025);
    }

    // 5. 步入彩窗光柱：玩家靠近自动霜蓝祝福光晕响应 + 主动祈福冰晶爆发
    const distFrost = Math.hypot((env.playerX || 0) - frostSpot.x, (env.playerZ || 0) - frostSpot.z);
    const targetProx = distFrost < 2.65 ? (1.0 - distFrost / 2.65) : 0.0;
    state.frostProximity += (targetProx - state.frostProximity) * (1 - Math.exp(-clampDt * 5.2));
    if (state.frostBurstTimer > 0) {
      state.frostBurstTimer = Math.max(0, state.frostBurstTimer - clampDt);
    }
    const burstPower = state.frostBurstTimer > 0 ? Math.min(1, state.frostBurstTimer * 0.85) : 0;
    const frostPower = Math.min(1.4, state.frostProximity * 0.92 + burstPower * 1.25);

    frostDecalMesh.rotation.z = elapsed * (0.28 + frostPower * 1.35);
    frostDecalMat.opacity = 0.08 + frostPower * 0.62;
    const decalScale = 0.76 + Math.min(1.1, frostPower * 0.42);
    frostDecalMesh.scale.setScalar(decalScale);

    frostRingShaderMat.uniforms.uTime.value = elapsed;
    frostRingShaderMat.uniforms.uPower.value = 0.12 + frostPower * 0.85;
    frostSpotLight.intensity = frostPower * 3.4;

    // 环绕升腾的冰晶微粒环
    frostSparkMat.opacity = Math.min(0.95, frostPower * 0.88);
    const sparkVis = frostPower > 0.06;
    for (let i = 0; i < frostSparks.length; i++) {
      const sp = frostSparks[i];
      sp.mesh.visible = sparkVis;
      if (sparkVis) {
        const ang = sp.angle + elapsed * (0.9 + frostPower * 1.6);
        const h = ((elapsed * (0.65 + frostPower * 0.9) + sp.offset) % 3.6);
        const r = sp.radius * (1.0 - h * 0.08);
        sp.mesh.position.set(Math.cos(ang) * r, h + 0.15, Math.sin(ang) * r);
        sp.mesh.rotation.set(elapsed * 2.0, ang, elapsed * 1.5);
        const sc = (0.55 + frostPower * 0.65) * Math.sin((h / 3.6) * Math.PI);
        sp.mesh.scale.setScalar(Math.max(0.05, sc));
      }
    }

    // 6. 260 粒神圣光尘粒子系统更新（百烛祈愿时加速升腾旋转如星瀑！）
    const posArr = moteGeo.attributes.position.array;
    const colArr = moteGeo.attributes.color.array;
    const starfall = prayerEnergy;
    for (let i = 0; i < moteCount; i++) {
      const m = moteData[i];
      const idx = i * 3;
      const spdMult = 1.0 + starfall * 4.2 + organIntensity * 1.5;
      m.y += m.speedY * spdMult * clampDt;

      if (starfall > 0.08) {
        // 向圣坛玫瑰彩窗（x=0, z=-3.6）螺旋汇流升腾
        const dx = 0 - m.x;
        const dz = -3.6 - m.z;
        const pull = clampDt * starfall * 0.72;
        const swirl = clampDt * starfall * 1.65;
        m.x += dx * pull - dz * swirl * 0.28;
        m.z += dz * pull + dx * swirl * 0.28;
      } else {
        m.x += (m.baseX + Math.sin(elapsed * 0.55 + m.phase) * m.driftR - m.x) * clampDt * 1.4;
      }

      if (m.y > 11.4) {
        m.y = 0.35 + Math.random() * 0.6;
        m.x = starfall > 0.2 ? (Math.random() - 0.5) * 20 : m.baseX;
        m.z = -5.4 + Math.random() * 8.6;
      }

      posArr[idx] = m.x;
      posArr[idx + 1] = m.y;
      posArr[idx + 2] = m.z;

      if (organIntensity > 0.05) {
        tmpCol.copy(m.isIce ? iceCol : goldCol).lerp(organCurrentCol, organIntensity * 0.75);
      } else if (starfall > 0.1) {
        tmpCol.copy(m.isIce ? violetCol : goldCol).lerp(goldCol, starfall * 0.65);
      } else {
        tmpCol.copy(m.isIce ? iceCol : goldCol);
      }
      colArr[idx] = tmpCol.r;
      colArr[idx + 1] = tmpCol.g;
      colArr[idx + 2] = tmpCol.b;
    }
    moteGeo.attributes.position.needsUpdate = true;
    moteGeo.attributes.color.needsUpdate = true;
    moteMat.size = 0.32 + starfall * 0.22 + organIntensity * 0.14;
    moteMat.opacity = Math.min(0.98, 0.62 + env.duskFactor * 0.18 + starfall * 0.28 + organIntensity * 0.2);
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
global.__WORLD3D_SCENES__["chapel"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["chapel"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/chapel/far.js
 * 冰蓝彩窗小礼拜堂（chapel）远景与圣光透窗层
 *
 * 严格零外部模块引入约束：全部依赖从 (THREE, ctx, built) 获取，资源全由 H.createTracker() 托管。
 * 核心层次：
 * 1. 可逆探测并透窗改造后墙（backWall）与高墙横带（midStringcourse）：
 *    精准开凿中央巨型玫瑰彩窗圆洞 + 四扇哥特尖拱彩窗洞，并补筑厚石窗洞内衬与外层石棂，
 *    将 5 扇彩绘玻璃融合为半透晶璃，让窗外圣洁蓝银圣殿远景透洒入堂（dispose 100% 复原）。
 * 2. 窗外严守 z < backWallZ - 1.2 挂载微弧全景画幅 chapel_far.webp，精确对齐玫瑰彩窗地平线与视差。
 * 3. 双层远景冰蓝极光/云霞神光雾幕、窗外高空星光微尘、斜泻入殿的 5 道丁达尔圣尘光柱与彩窗圣晕。
 * 4. 实时响应昼夜（dawn/dusk/night）、雾效、雷电与相机视差，零额外 PointLight、零每帧 GC。
 */

const BACK_WALL_Z = -6.75;
const BACK_WALL_FRONT_Z = -6.35;

// 与 chapel.js 完全对齐的 4 扇钴蓝/冰晶尖拱彩窗与中央巨型玫瑰彩窗坐标
const LANCET_WINDOWS = [
  { x: -11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.16 },
  { x: -5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.14 },
  { x: 5.8, y: 5.05, w: 2.8, h: 7.4, theme: 'frost', az: 0.12 },
  { x: 11.5, y: 5.05, w: 2.8, h: 7.4, theme: 'cobalt', az: 0.10 },
];

const ROSE_WINDOW = {
  x: 0.0,
  y: 6.95,
  radius: 2.85,
  holeRadius: 2.74,
};

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -10.5, maxX: 10.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_far';

  // 用于 dispose() 时 100% 无损恢复 chapel.js 原始网格可见性与材质状态
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测 chapel.js 既有后墙、高墙水平石带、4 扇尖拱彩窗与中央玫瑰彩窗
  // ---------------------------------------------------------------------------
  const found = {
    backWall: null,
    midStringcourse: null,
    lancetPanes: [],
    roseDisc: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 38) < 0.2 &&
        Math.abs((params.height || 0) - 14.2) < 0.2 &&
        Math.abs(tmpPos.z - BACK_WALL_Z) < 0.25
      ) {
        found.backWall = obj;
        return;
      }

      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 35.8) < 0.2 &&
        Math.abs((params.height || 0) - 0.24) < 0.06 &&
        Math.abs(tmpPos.y - 9.55) < 0.15 &&
        Math.abs(tmpPos.z - (-6.25)) < 0.2
      ) {
        found.midStringcourse = obj;
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 2.8) < 0.15 &&
        Math.abs((params.height || 0) - 7.4) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.lancetPanes.push(obj);
        return;
      }

      if (
        gType === 'CircleGeometry' &&
        Math.abs((params.radius || 0) - ROSE_WINDOW.radius) < 0.15 &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        Math.abs(tmpPos.x - ROSE_WINDOW.x) < 0.2 &&
        Math.abs(tmpPos.y - ROSE_WINDOW.y) < 0.25 &&
        Math.abs(tmpPos.z - (-6.18)) < 0.25
      ) {
        found.roseDisc = obj;
      }
    });
  }

  // 深石窗洞内衬与外层石棂共享 PBR 材质（仅由 tracker 托管，绝不触碰 built 材质）
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd5e2f2,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c26f,
    roughness: 0.28,
    metalness: 0.86,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 可逆替换后墙：精准开凿中央玫瑰窗圆洞 + 4 扇高耸尖拱彩窗洞，并补全厚石窗洞内壁
  if (found.backWall) {
    hideTemporarily(found.backWall);

    const wallMinX = -19.0;
    const wallWidth = 38.0;
    const wallMinY = 0.0;
    const wallHeight = 14.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.82;
    const revealCenterZ = BACK_WALL_Z;
    const revealThick = 0.09;

    // 4 扇哥特尖拱彩窗开孔（严格内缩 0.06m 藏于石窗框与尖拱内沿，零漏缝）
    for (let i = 0; i < LANCET_WINDOWS.length; i++) {
      const lw = LANCET_WINDOWS[i];
      const hw = lw.w * 0.5 - 0.06; // 1.34
      const yBot = lw.y - lw.h * 0.5 + 0.07; // 1.42
      const ySpring = lw.y + lw.h * 0.5 - 0.04; // 8.71
      const archR = hw;

      const hole = new THREE.Path();
      hole.moveTo(lw.x - hw, yBot);
      hole.lineTo(lw.x - hw, ySpring);
      hole.absarc(lw.x, ySpring, archR, Math.PI, 0, true);
      hole.lineTo(lw.x + hw, yBot);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚墙左右窗洞内壁、窗台内衬与顶部半圆石拱券筒壁
      const sideH = ySpring - yBot;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, sideH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(lw.x - hw - revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(lw.x + hw + revealThick * 0.44, (yBot + ySpring) * 0.5, revealCenterZ);

      const sillRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.18, revealThick, revealDepth)),
        revealStoneMat
      );
      sillRev.position.set(lw.x, yBot - revealThick * 0.44, revealCenterZ);

      // 顶部石拱筒壁（rotateX(-PI/2) 使半圆柱弧顶朝向 +Y，沿 Z 贯通墙厚）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(archR + 0.02, archR + 0.02, revealDepth, 20, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(lw.x, ySpring, revealCenterZ);

      // 窗洞深处外层哥特细石棂与鎏金横档（营造双层景深视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.065, sideH + archR * 0.92, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(lw.x, yBot + (sideH + archR * 0.92) * 0.5, BACK_WALL_Z - 0.30);

      const outerTransomA = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.06, 0.08)),
        revealStoneMat
      );
      outerTransomA.position.set(lw.x, yBot + sideH * 0.46, BACK_WALL_Z - 0.30);

      const outerTransomB = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.032, 0.09)),
        revealGoldMat
      );
      outerTransomB.position.set(lw.x, ySpring - 0.04, BACK_WALL_Z - 0.27);

      group.add(leftRev, rightRev, sillRev, soffit, outerMullion, outerTransomA, outerTransomB);
    }

    // 中央巨型玫瑰彩窗圆形开孔（内缩藏于石雕圆环后）
    const roseHole = new THREE.Path();
    roseHole.absarc(ROSE_WINDOW.x, ROSE_WINDOW.y, ROSE_WINDOW.holeRadius, 0, Math.PI * 2, true);
    wallShape.holes.push(roseHole);

    // 玫瑰窗深墙圆形石鼓内衬 + 外侧 12 辐哥特星轮石棂
    const roseDrumGeo = tracker.geo(
      new THREE.CylinderGeometry(ROSE_WINDOW.holeRadius + 0.02, ROSE_WINDOW.holeRadius + 0.02, revealDepth, 36, 1, true)
    );
    roseDrumGeo.rotateX(Math.PI * 0.5);
    const roseDrum = new THREE.Mesh(roseDrumGeo, revealStoneMat);
    roseDrum.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, revealCenterZ);

    const roseOuterWheel = new THREE.Group();
    roseOuterWheel.position.set(ROSE_WINDOW.x, ROSE_WINDOW.y, BACK_WALL_Z - 0.30);
    const roseInnerRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.18, 0.048, 8, 28)),
      revealStoneMat
    );
    const roseMidGold = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.96, 0.03, 6, 32)),
      revealGoldMat
    );
    roseOuterWheel.add(roseInnerRing, roseMidGold);
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.048, ROSE_WINDOW.holeRadius * 1.96, 0.065));
    for (let s = 0; s < 6; s++) {
      const spk = new THREE.Mesh(spokeGeo, revealStoneMat);
      spk.rotation.z = (s / 6) * Math.PI;
      roseOuterWheel.add(spk);
    }
    group.add(roseDrum, roseOuterWheel);

    // 替换后墙正面网格（严格复用原材质，不放入 tracker.mat 避免误释放）
    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 24));
    remapWallUv(wallGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    const wallMesh = new THREE.Mesh(wallGeo, found.backWall.material);
    wallMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    wallMesh.receiveShadow = true;
    group.add(wallMesh);
  }

  // 1b. 可逆拆分高墙水平石带 midStringcourse（避免横条拦腰穿过玫瑰彩窗顶部与 4 扇尖拱窗冠）
  if (found.midStringcourse) {
    hideTemporarily(found.midStringcourse);
    const spans = [
      [-17.9, -12.98],
      [-10.02, -7.28],
      [-4.32, -3.18],
      [3.18, 4.32],
      [7.28, 10.02],
      [12.98, 17.9],
    ];
    for (let i = 0; i < spans.length; i++) {
      const [x0, x1] = spans[i];
      const seg = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(x1 - x0, 0.24, 0.32)),
        found.midStringcourse.material
      );
      seg.position.set((x0 + x1) * 0.5, 9.55, -6.25);
      group.add(seg);
    }
  }

  // 1c. 彩绘玻璃与玫瑰彩窗可逆半透琉璃融合改造（既保留冰蓝彩绘纹样又清晰透显窗外圣殿神光）
  const translucentLancets = [];
  for (let i = 0; i < found.lancetPanes.length; i++) {
    const mat = found.lancetPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.32;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentLancets.push(mat);
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  let roseGlassMat = null;
  if (found.roseDisc && found.roseDisc.material) {
    const rMat = found.roseDisc.material;
    const prev = {
      transparent: rMat.transparent,
      opacity: rMat.opacity,
      depthWrite: rMat.depthWrite,
    };
    rMat.transparent = true;
    rMat.opacity = 0.38;
    rMat.depthWrite = false;
    rMat.needsUpdate = true;
    roseGlassMat = rMat;
    restorers.push(() => {
      rMat.transparent = prev.transparent;
      rMat.opacity = prev.opacity;
      rMat.depthWrite = prev.depthWrite;
      rMat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外圣洁蓝银远景全景弧幕 chapel_far.webp（全弧严格 z < backWallZ - 1.2 = -7.95）
  // ---------------------------------------------------------------------------
  // 几何校验：width=58, curveRadius=110 => thetaMax=0.2636 rad =>
  // 弧端前凸 deltaZ = (1 - cos(0.2636)) * 110 = 3.80m；弧心放 z = -14.2 =>
  // 弧端最前处 z = -10.40 < -7.95（余量 2.45m），零穿墙、零漏边；
  // height=22 居 y=3.0（覆盖 y∈[-8.0, +14.0]），令画幅圣光玫瑰窗（v≈0.72 → y≈7.8）与 3D 玫瑰彩窗精准同轴！
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chapel_far.webp',
    fallbackType: 'cathedral',
    width: 58,
    height: 22,
    curveRadius: 110,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f9ff,
    edgeFade: false,
    emissiveIntensity: 0.78,
    parallax: 0.09,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 3.0, -14.2);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外双层圣洁冰蓝极光/云霞微雾光幕 + 高空彩窗神光晕（均严格在 z < -7.95）
  // ---------------------------------------------------------------------------
  function createCelestialMistLayer({ zPos, width, height, baseOpacity, speed, freqX }) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x93c5fd) },
        uColorB: { value: new THREE.Color(0xe0f2fe) },
        uOpacity: { value: baseOpacity },
        uLightning: { value: 0 },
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
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        uniform float uLightning;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float n1 = noise(vec2(vUv.x * ${freqX.toFixed(1)} + uTime * ${speed.toFixed(3)}, vUv.y * 3.1));
          float n2 = noise(vec2(vUv.x * ${(freqX * 2.1).toFixed(1)} - uTime * ${(speed * 1.4).toFixed(3)}, vUv.y * 5.2 + 2.3));
          float veil = n1 * 0.62 + n2 * 0.38;
          // 柔和垂向云雾丝带与高空极光光缕
          float aurora = smoothstep(0.32, 0.88, vUv.y) * (0.5 + 0.5 * sin(vUv.x * 16.0 + veil * 4.2 + uTime * 0.45));
          float lowerMist = smoothstep(0.68, 0.06, vUv.y) * (0.55 + 0.45 * veil);
          float mask = clamp(lowerMist * 0.68 + aurora * 0.48, 0.0, 1.0);
          vec3 col = mix(uColorA, uColorB, clamp(aurora * 0.8 + veil * 0.35, 0.0, 1.0));
          col += vec3(0.86, 0.94, 1.0) * uLightning * 0.55;
          float alpha = mask * (uOpacity + uLightning * 0.16);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), mat);
    mesh.position.set(0, 5.8, zPos);
    group.add(mesh);
    return { mesh, mat, baseOpacity };
  }

  const mistLayers = [
    createCelestialMistLayer({ zPos: -11.6, width: 48, height: 18, baseOpacity: 0.16, speed: 0.055, freqX: 4.5 }),
    createCelestialMistLayer({ zPos: -8.9, width: 42, height: 15, baseOpacity: 0.13, speed: -0.075, freqX: 6.2 }),
  ];

  // 高空圣洁冰蓝光晕精灵（位于玫瑰窗与 4 扇高窗外侧 z = -8.25，柔和溢入堂内，零额外 PointLight）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const celestialHalos = [];
  const haloSpecs = [
    { x: 0.0, y: 7.05, z: -8.25, sx: 11.5, sy: 10.2, op: 0.42, col: 0xbae6fd, isRose: true },
    { x: -11.5, y: 5.5, z: -8.25, sx: 6.2, sy: 9.8, op: 0.28, col: 0x93c5fd, isRose: false },
    { x: -5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.30, col: 0xbae6fd, isRose: false },
    { x: 5.8, y: 5.5, z: -8.25, sx: 6.4, sy: 9.8, op: 0.30, col: 0xbae6fd, isRose: false },
    { x: 11.5, y: 5.5, z: -8.25, sx: 6.2, sy: 9.8, op: 0.28, col: 0x93c5fd, isRose: false },
  ];
  for (let i = 0; i < haloSpecs.length; i++) {
    const hs = haloSpecs[i];
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: hs.col,
      transparent: true,
      opacity: hs.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(hMat);
    sp.position.set(hs.x, hs.y, hs.z);
    sp.scale.set(hs.sx, hs.sy, 1);
    group.add(sp);
    celestialHalos.push({ mat: hMat, sprite: sp, baseOp: hs.op, sx: hs.sx, sy: hs.sy, isRose: hs.isRose, phase: i * 1.25 });
  }

  // ---------------------------------------------------------------------------
  // 4. R7 体积光尘：玫瑰窗与四扇高窗斜泻的冰蓝/淡金丁达尔圣尘柱 + 窗外远景星光微尘
  // ---------------------------------------------------------------------------
  const moteDensityScale = isSoftware ? 0.62 : 1.0;
  const moteGroups = [];

  // 4a. 玫瑰彩窗斜泻入圣坛与中殿的圣洁蓝金丁达尔光尘柱
  const roseMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(76 * moteDensityScale),
    width: 4.4,
    height: 8.6,
    depth: 3.6,
    colors: [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x93c5fd, 0xfff8e6],
    size: 24,
    opacity: 0.72,
    speed: 0.26,
    seed: 107,
  });
  roseMotes.group.position.set(0.0, 4.15, -2.55);
  roseMotes.group.rotation.set(0.50, 0, -0.04);
  group.add(roseMotes.group);
  moteGroups.push({ handle: roseMotes, baseOp: 0.72, kind: 'interior' });

  // 4b. 四扇哥特尖拱彩窗斜泻入堂的冰蓝/淡金体积光尘柱
  for (let i = 0; i < LANCET_WINDOWS.length; i++) {
    const lw = LANCET_WINDOWS[i];
    const colors = lw.theme === 'frost'
      ? [0xbae6fd, 0xe0f2fe, 0x7dd3fc, 0xfff3cc]
      : [0x93c5fd, 0xc7d2fe, 0xffe8a8, 0xe0f2fe];
    const bm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(44 * moteDensityScale),
      width: 2.55,
      height: 7.4,
      depth: 2.8,
      colors,
      size: 20,
      opacity: 0.64,
      speed: 0.24,
      seed: 211 + i * 37,
    });
    bm.group.position.set(lw.x + Math.sin(lw.az) * 1.45, 3.65, -3.15);
    bm.group.rotation.set(0.48, 0, lw.az);
    group.add(bm.group);
    moteGroups.push({ handle: bm, baseOp: 0.64, kind: 'interior' });
  }

  // 4c. 窗外远景高空神圣星尘漂浮层（z = -9.9，透过玫瑰窗与四扇彩窗清晰可见）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(96 * moteDensityScale),
    width: 34,
    height: 11.5,
    depth: 3.2,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff5d6, 0xc7d2fe],
    size: 26,
    opacity: 0.70,
    speed: 0.17,
    seed: 409,
  });
  extStarMotes.group.position.set(0, 6.2, -9.9);
  group.add(extStarMotes.group);
  moteGroups.push({ handle: extStarMotes, baseOp: 0.70, kind: 'exterior' });

  // ---------------------------------------------------------------------------
  // 5. 零 GC 帧更新
  // ---------------------------------------------------------------------------
  const colMistDawnA = new THREE.Color(0x93c5fd);
  const colMistDawnB = new THREE.Color(0xf0f9ff);
  const colMistDuskA = new THREE.Color(0x96b4ec);
  const colMistDuskB = new THREE.Color(0xffe1c2);
  const colMistNightA = new THREE.Color(0x3b76c8);
  const colMistNightB = new THREE.Color(0x93c5fd);

  const colHaloIce = new THREE.Color(0xbae6fd);
  const colHaloDusk = new THREE.Color(0xffdba8);
  const colHaloNight = new THREE.Color(0x7dd3fc);

  const colBackdropEmDawn = new THREE.Color(0xdbeeff);
  const colBackdropEmDusk = new THREE.Color(0xe6e0f8);
  const colBackdropEmNight = new THREE.Color(0x7cb8ff);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外圣洁远景弧幕与视差
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.5, camMeta.maxX ?? 10.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpColA.copy(colBackdropEmDawn);
      if (dusk > 0.01) tmpColA.lerp(colBackdropEmDusk, dusk * 0.55);
      if (night > 0.01) tmpColA.lerp(colBackdropEmNight, night * 0.72);
      backdrop.material.emissive.copy(tmpColA);
      backdrop.material.emissiveIntensity =
        0.68 + sun * 0.28 + dusk * 0.24 + night * 0.26 + lightning * 0.60;
    }

    // 5b. 彩窗半透融合度随昼夜微调（保持琉璃纹样与窗外蓝银圣殿全景清晰融合）
    const lancetOp = 0.30 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    for (let i = 0; i < translucentLancets.length; i++) {
      translucentLancets[i].opacity = lancetOp;
    }
    if (roseGlassMat) {
      roseGlassMat.opacity = 0.36 + sun * 0.05 + dusk * 0.04 - night * 0.03;
    }

    // 5c. 窗外双层极光/云霞神光雾幕
    tmpColA.copy(colMistDawnA);
    tmpColB.copy(colMistDawnB);
    if (dusk > 0.01) {
      tmpColA.lerp(colMistDuskA, dusk * 0.65);
      tmpColB.lerp(colMistDuskB, dusk * 0.52);
    }
    if (night > 0.01) {
      tmpColA.lerp(colMistNightA, night * 0.78);
      tmpColB.lerp(colMistNightB, night * 0.70);
    }
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      ml.mat.uniforms.uTime.value = elapsed;
      ml.mat.uniforms.uColorA.value.copy(tmpColA);
      ml.mat.uniforms.uColorB.value.copy(tmpColB);
      ml.mat.uniforms.uOpacity.value = ml.baseOpacity + fog * 0.16 + dusk * 0.05 + night * 0.08;
      ml.mat.uniforms.uLightning.value = lightning;
    }

    // 5d. 高空彩窗冰蓝神光晕柔和呼吸
    tmpColA.copy(colHaloIce);
    if (dusk > 0.01) tmpColA.lerp(colHaloDusk, dusk * 0.32);
    if (night > 0.01) tmpColA.lerp(colHaloNight, night * 0.55);
    const haloBoost = 0.78 + sun * 0.28 + dusk * 0.26 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < celestialHalos.length; i++) {
      const ch = celestialHalos[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 1.45 + ch.phase);
      ch.mat.color.copy(tmpColA);
      ch.mat.opacity = Math.min(0.82, ch.baseOp * haloBoost * breathe);
      const sc = 0.97 + 0.04 * Math.sin(elapsed * 1.1 + ch.phase);
      ch.sprite.scale.set(ch.sx * sc, ch.sy * sc, 1);
    }

    // 5e. 室内外体积光尘更新
    for (let i = 0; i < moteGroups.length; i++) {
      const mg = moteGroups[i];
      mg.handle.update(safeDt, elapsed, e);
      if (mg.kind === 'exterior' && mg.handle.material && mg.handle.material.uniforms && mg.handle.material.uniforms.uOpacity) {
        const extBoost = 0.76 + night * 0.36 + dusk * 0.24 + sun * 0.14;
        mg.handle.material.uniforms.uOpacity.value = Math.min(0.92, mg.baseOp * extBoost);
      }
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/chapel/near.js
 * 冰蓝彩窗小礼拜堂（chapel）近景框景、中景建筑解积木化与地坪扎根层
 *
 * 严格零外部模块引入约束：仅导出 enhanceNear(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 核心层次：
 * 1. R2 前景电影级哥特框景（严格 z = 4.55 > walkBounds.maxZ + 0.5，中央 11.4m 净空确保四机位零遮挡）：
 *    五跨连续斜角哥特尖拱廊 + 皇家蓝银霜刺绣圣仪垂幡/束腰帷幕 + 拱沿冰晶垂饰，吃足移轴景深虚化。
 * 2. R3 中景建筑解积木化与 PBR 浮雕精修（worldTex.bumps.marble / ashlar / walnut）：
 *    四扇高窗斜角尖拱石框与四叶草窗肋 + 圣坛大尖拱框与玫瑰窗石瓣环 + 束柱大理石柱础/柱头 +
 *    高墙齿饰檐口 + 三级雪瓷祭坛石阶镶金压边 + 管风琴胡桃木阁哥特浮雕 + 4 面墙旗可逆立体布艺替换。
 * 3. R4 地坪微镜倒影、圣道毯压毯金铜五金与全场景柱脚/长椅/祭坛/管风琴/烛台接触阴影全覆盖。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_near';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16.5,
    maxX: 16.5,
    minZ: -2.2,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z = 4.55 > walkBounds.maxZ + 0.5 = 3.3），与既有前排束柱精确共面
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.75, 4.55);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，绝不污染 worldTex 全局缓存
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享 PBR 微浮雕材质库（仅用允许的 marble / ashlar / walnut / iron 键）
  // =========================================================================
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3ecf7,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.032,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2e0f0,
      bumpMap: bumps.ashlar || null,
      bumpScale: 0.036,
      roughnessMap: roughs.ashlar || null,
      roughness: 0.56,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      bumpMap: cloneRepeatMap(bumps.ashlar, 14, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(roughs.ashlar, 14, 1),
      roughness: 0.60,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      bumpMap: bumps.marble || null,
      bumpScale: 0.022,
      roughnessMap: roughs.marble || null,
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      bumpMap: bumps.marble || null,
      bumpScale: 0.026,
      roughnessMap: roughs.marble || null,
      roughness: 0.34,
      metalness: 0.07,
    })),
    walnutRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2e1d,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.028,
      roughnessMap: roughs.walnut || null,
      roughness: 0.58,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.024,
      roughnessMap: roughs.walnut || null,
      roughness: 0.62,
      metalness: 0.08,
    })),
    royalCeramic: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.22,
      metalness: 0.14,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xead086,
      roughness: 0.24,
      metalness: 0.88,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4aa52,
      roughness: 0.28,
      metalness: 0.86,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x866332,
      roughness: 0.38,
      metalness: 0.82,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.20,
      metalness: 0.88,
    })),
    crystalPendant: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf4ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.38,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
  };

  // 收集全部布艺句柄用于柔和微风动画
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0f182a } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级哥特框景（z = 4.55，中央净宽 11.4m 确保 hero/near/props/far 零遮挡）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chapel_near_foreground_framing';
  group.add(fgGroup);

  // 五跨连续斜角哥特尖拱廊：中央主跨（±5.70 净空）+ 左右细长尖拱侧廊 + 外翼大跨（承接既有 ±8.65 / ±14.6 束柱）
  const frontArchSpecs = [
    { x: -11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
    { x: -7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 0.0, width: 11.4, height: 10.1, frameWidth: 0.56, depth: 0.54, springRatio: 0.64, tracery: false, bases: true, shadow: true },
    { x: 7.26, width: 1.48, height: 9.95, frameWidth: 0.34, depth: 0.46, springRatio: 0.65, tracery: true, bases: true, shadow: true },
    { x: 11.625, width: 4.65, height: 9.95, frameWidth: 0.44, depth: 0.48, springRatio: 0.64, tracery: false, bases: false, shadow: false },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: spec.height,
      frameWidth: spec.frameWidth,
      depth: spec.depth,
      springRatio: spec.springRatio,
      color: 0xe0eaf7,
      accentColor: 0xe6c776,
      tracery: spec.tracery,
      pillarBases: spec.bases,
      withShadow: spec.shadow,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 前景双联主柱接缝（±6.20）补建雪瓷大理石半圆线脚、鎏金盾徽与拱肩冰晶浮雕
  const fgSeamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.22, 6.22, 0.72));
  const fgSeamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.26, 0.84));
  const fgSeamCapGeo = tracker.geo(new THREE.BoxGeometry(1.38, 0.28, 0.84));
  const fgSeamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.075, 0.88));
  const fgBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  [-6.20, 6.20].forEach((px) => {
    const shaft = new THREE.Mesh(fgSeamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 3.11, frontArchZ);
    const base = new THREE.Mesh(fgSeamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.13, frontArchZ);
    const cap = new THREE.Mesh(fgSeamCapGeo, mats.ashlarTrim);
    cap.position.set(px, 6.32, frontArchZ);
    const gold = new THREE.Mesh(fgSeamGoldGeo, mats.champagneGold);
    gold.position.set(px, 6.48, frontArchZ);
    const boss = new THREE.Mesh(fgBossGeo, mats.iceSilver);
    boss.scale.set(0.82, 1.35, 0.45);
    boss.position.set(px, 8.75, frontArchZ + 0.34);
    fgGroup.add(shaft, base, cap, gold, boss);
  });

  // 前景连续拱肩檐口横梁（y = 9.95..10.52，严丝合缝衔入拱顶肋拱下方，绝不穿出穹顶天棚）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 0.48, 0.64)), mats.ashlarFrieze);
  fgFrieze.position.set(0, 10.22, frontArchZ);
  const fgGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.0, 0.075, 0.70)), mats.champagneGold);
  fgGoldLine.position.set(0, 9.96, frontArchZ);
  const fgTopCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.16, 0.78)), mats.ashlarTrim);
  fgTopCornice.position.set(0, 10.50, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgTopCornice);

  // 前景皇家蓝银霜刺绣圣仪束腰帷幕（内缘 ±5.01，完整留出 10m 中央圣坛与四机位视野）
  const fgCurtainZ = frontArchZ - 0.46; // 4.09，远大于 walkBounds.maxZ(2.8)
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.22, 8));

  [
    { x: -5.48, side: -1, phase: 0.5 },
    { x: 5.48, side: 1, phase: 2.1 },
    { x: -9.45, side: -1, phase: 3.4 },
    { x: 9.45, side: 1, phase: 4.8 },
  ].forEach((cc) => {
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.94,
      height: 5.85,
      primaryColor: '#133e99',
      accentColor: '#dceeff',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 3.16, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.38, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.32, 2.38, fgCurtainZ + 0.06);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.32, 2.18, fgCurtainZ + 0.06);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // 前景高柱圣仪垂幡（皇家蓝银霜雪晶/盾徽刺绣，挂于 ±6.20 与 ±8.65 高处，丝毫不遮挡中轴）
  [
    { x: -6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 0.8 },
    { x: 6.20, y: 7.45, z: frontArchZ - 0.52, emblem: 'crystal', phase: 1.9 },
    { x: -8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 2.8 },
    { x: 8.65, y: 7.35, z: frontArchZ - 0.62, emblem: 'crest', phase: 4.1 },
  ].forEach((fb) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.72,
      height: 2.15,
      primaryColor: '#1658eb',
      accentColor: '#e2efff',
      emblem: fb.emblem,
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(fb.x, fb.y, fb.z);
    fgGroup.add(banner);
    registerFabric(banner, fb.phase, 0.58);
  });

  // 前景中央拱券左右上沿悬垂冰晶棱镜吊饰（点缀左上/右上移轴景深角，绝不入中央视野）
  const fgPendants = [];
  const pChainGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6));
  const pPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const pRingGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.014, 6, 16));
  [
    { x: -4.75, y: 7.65, len: 0.78, phase: 0.3 },
    { x: -3.85, y: 8.32, len: 0.62, phase: 1.4 },
    { x: 3.85, y: 8.32, len: 0.62, phase: 2.6 },
    { x: 4.75, y: 7.65, len: 0.78, phase: 3.8 },
  ].forEach((pd) => {
    const pg = new THREE.Group();
    pg.position.set(pd.x, pd.y, frontArchZ - 0.28);
    const chain = new THREE.Mesh(pChainGeo, mats.iceSilver);
    chain.scale.y = pd.len / 0.72;
    chain.position.y = pd.len * 0.5;
    const ring = new THREE.Mesh(pRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    const prism = new THREE.Mesh(pPrismGeo, mats.crystalPendant);
    prism.scale.set(0.76, 1.95, 0.76);
    prism.position.y = -0.22;
    pg.add(chain, ring, prism);
    fgGroup.add(pg);
    fgPendants.push({ group: pg, phase: pd.phase });
  });

  // =========================================================================
  // 2. R3 中景礼拜堂立面解积木化（斜角哥特拱框 + PBR 浮雕束柱/阶梯/护墙/管风琴阁）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chapel_near_midground_facade';
  group.add(midGroup);

  // 2a. 四扇后墙哥特彩窗增设精致斜角尖拱石框与四叶草窗肋（z = -5.94，立体包覆彩璃）
  [-11.5, -5.8, 5.8, 11.5].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.74,
      height: 8.48,
      frameWidth: 0.22,
      depth: 0.24,
      springRatio: 0.72,
      color: 0xe2ecf8,
      accentColor: 0xe6c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.38, -5.94);
    midGroup.add(winArch);

    // 雕花雪瓷窗台滴水线与鎏金托条
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.14, 0.42)), mats.marblePlinth);
    sill.position.set(wx, 1.32, -5.96);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.56, 0.042, 0.46)), mats.champagneGold);
    sillGold.position.set(wx, 1.24, -5.94);
    midGroup.add(sill, sillGold);
  });

  // 2b. 中央圣坛后墙大尖拱框与玫瑰彩窗外圈十二叶石雕饰环
  const sanctuaryGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 6.52,
    height: 10.12,
    frameWidth: 0.34,
    depth: 0.36,
    springRatio: 0.64,
    color: 0xe6effa,
    accentColor: 0xe8c978,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  sanctuaryGothicArch.position.set(0, 0.66, -5.82);
  midGroup.add(sanctuaryGothicArch);

  const roseCuspGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.048, 8, 16));
  const roseOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.26, 0.085, 10, 40)), mats.ashlarRelief);
  roseOuterRing.position.set(0, 6.95, -5.92);
  midGroup.add(roseOuterRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cusp = new THREE.Mesh(roseCuspGeo, mats.ashlarTrim);
    cusp.position.set(Math.cos(a) * 3.12, 6.95 + Math.sin(a) * 3.12, -5.93);
    midGroup.add(cusp);
  }

  // 2c. 后墙东西两端盲拱间增补斜角哥特盲窗石肋（x = ±16.05，打破左右端面空白平板感）
  [-16.05, 16.05].forEach((bx) => {
    const blindArch = H.createExtrudedGothicArch(tracker, {
      width: 1.66,
      height: 6.75,
      frameWidth: 0.18,
      depth: 0.14,
      springRatio: 0.68,
      color: 0xd6e2f1,
      accentColor: 0xdfb968,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    blindArch.position.set(bx, 1.38, -6.22);
    midGroup.add(blindArch);
  });

  // 2d. 高墙石带下沿哥特石雕齿饰（ashlar PBR 浮雕 InstancedMesh，精准避开 5 处彩窗洞口）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilXs = [];
    for (let dx = -17.4; dx <= 17.41; dx += 0.56) {
      if (Math.abs(dx) < 3.45) continue;
      if (Math.abs(Math.abs(dx) - 5.8) < 1.65) continue;
      if (Math.abs(Math.abs(dx) - 11.5) < 1.65) continue;
      dentilXs.push(dx);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dDummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dDummy.position.set(dentilXs[i], 9.35, -6.12);
      dDummy.updateMatrix();
      dentilInst.setMatrixAt(i, dDummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);
  }

  // 2e. 全部 10 根哥特束柱（6 后 + 4 前）强化大理石柱础线脚、鎏金柱头箍环与拱肩石托
  const pierCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 0.84, 0.14, 8));
  const pierCapFriezeGeo = tracker.geo(new THREE.CylinderGeometry(0.74, 0.64, 0.16, 8));
  const pierCapGoldGeo = tracker.geo(new THREE.TorusGeometry(0.68, 0.036, 8, 16));
  pierCapGoldGeo.rotateX(Math.PI * 0.5);

  const allPierCoords = [
    [-14.6, -5.55], [-8.65, -5.55], [-3.25, -5.55], [3.25, -5.55], [8.65, -5.55], [14.6, -5.55],
    [-14.6, 4.55], [-8.65, 4.55], [8.65, 4.55], [14.6, 4.55],
  ];
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    const collar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, pz);
    const capFrieze = new THREE.Mesh(pierCapFriezeGeo, mats.ashlarRelief);
    capFrieze.position.set(px, 9.72, pz);
    const capRing = new THREE.Mesh(pierCapGoldGeo, mats.champagneGold);
    capRing.position.set(px, 9.58, pz);
    midGroup.add(collar, capFrieze, capRing);
  }

  // 2f. 后墙深胡桃木护墙板 PBR 木雕嵌框（避开中央圣坛基座 x∈[-3.6, +3.6]）
  const dadoPanelXs = [-16.05, -13.0, -10.1, -7.2, -4.5, 4.5, 7.2, 10.1, 13.0, 16.05];
  const dadoOuterGeo = tracker.geo(new THREE.BoxGeometry(1.72, 0.86, 0.048));
  const dadoInnerGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.66, 0.062));
  const dadoStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanelXs.length; i++) {
    const dx = dadoPanelXs[i];
    const outer = new THREE.Mesh(dadoOuterGeo, mats.walnutDark);
    outer.position.set(dx, 0.66, -6.16);
    const inner = new THREE.Mesh(dadoInnerGeo, mats.walnutRelief);
    inner.position.set(dx, 0.66, -6.15);
    midGroup.add(outer, inner);
    [-0.62, 0.62].forEach((ox) => {
      const stud = new THREE.Mesh(dadoStudGeo, mats.champagneGold);
      stud.position.set(dx + ox, 0.66, -6.112);
      midGroup.add(stud);
    });
  }

  // 2g. 三级雪瓷祭坛石阶 PBR 大理石镶边、皇家蓝陶瓷嵌带与香槟金转角压条
  const altarStepGroup = new THREE.Group();
  altarStepGroup.position.set(0, 0, -4.25);
  const tierDefs = [
    { w: 6.8, d: 3.1, yTop: 0.22, z: 0.35 },
    { w: 5.8, d: 2.55, yTop: 0.44, z: 0.12 },
    { w: 4.8, d: 2.0, yTop: 0.66, z: -0.10 },
  ];
  for (let i = 0; i < tierDefs.length; i++) {
    const td = tierDefs[i];
    const frontZ = td.z + td.d * 0.5 + 0.014;
    // 抛光雪瓷斜角踏沿与皇家蓝饰带
    const riserMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w + 0.06, 0.17, 0.032)), mats.marbleRelief);
    riserMarble.position.set(0, td.yTop - 0.11, frontZ);
    const blueStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(td.w - 0.18, 0.042, 0.038)), mats.royalCeramic);
    blueStrip.position.set(0, td.yTop - 0.11, frontZ + 0.004);
    altarStepGroup.add(riserMarble, blueStrip);
    // 左右两端香槟金折角护边与侧面收边金条
    for (const side of [-1, 1]) {
      const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.22, 0.11)), mats.champagneGold);
      cornerCap.position.set(side * (td.w * 0.5 + 0.01), td.yTop - 0.11, frontZ);
      const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.038, td.d + 0.04)), mats.champagneGold);
      sideGold.position.set(side * (td.w * 0.5 + 0.015), td.yTop - 0.015, td.z);
      altarStepGroup.add(cornerCap, sideGold);
    }
  }
  midGroup.add(altarStepGroup);

  // 2h. 黄铜管风琴胡桃木阁哥特浮雕框线、鎏金玫瑰花结与声学顶冠
  const organReliefGroup = new THREE.Group();
  organReliefGroup.position.set(11.5, 0, -4.15);
  organReliefGroup.rotation.y = -0.34;
  const organPanelGeo = tracker.geo(new THREE.BoxGeometry(1.18, 1.95, 0.055));
  const organRosetteGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 6, 14));
  [-1.68, 1.68].forEach((ox) => {
    const pan = new THREE.Mesh(organPanelGeo, mats.walnutRelief);
    pan.position.set(ox, 1.76, 0.855);
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 6, 16, Math.PI)), mats.champagneGold);
    archTrim.position.set(ox, 2.24, 0.89);
    const ros = new THREE.Mesh(organRosetteGeo, mats.gildedBrass);
    ros.position.set(ox, 1.72, 0.89);
    organReliefGroup.add(pan, archTrim, ros);
  });
  const organPediment = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), mats.champagneGold);
  organPediment.scale.set(0.85, 1.65, 0.55);
  organPediment.position.set(0, 10.65, 0.32);
  organReliefGroup.add(organPediment);
  midGroup.add(organReliefGroup);

  // 2i. 可逆升级原场景 4 面平面垂旗（PlaneGeometry(1.22, 3.65) -> 立体褶皱威斯特利亚蓝银圣仪垂旗）
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpP = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpP);
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.22) < 0.08 &&
        Math.abs((p.height || 0) - 3.65) < 0.08 &&
        Math.abs(tmpP.z - (-4.94)) < 0.25
      ) {
        hideTemporarily(obj);
      }
    });
  }
  [-14.6, -8.65, 8.65, 14.6].forEach((bx, idx) => {
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 1.22,
      height: 3.62,
      primaryColor: '#1658eb',
      accentColor: idx === 1 || idx === 2 ? '#e2f0ff' : '#e8c776',
      emblem: idx === 1 || idx === 2 ? 'crystal' : 'crest',
      pleats: 4,
      foldDepth: 0.085,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: false, // 沿用 chapel.js 既有鎏金横杆
      anchor: 'center',
    });
    banner.position.set(bx, 5.82, -4.92);
    midGroup.add(banner);
    registerFabric(banner, idx * 1.35 + 0.4, 0.52);
  });

  // =========================================================================
  // 3. R4 大理石中殿镜面微光反射、圣道毯压毯金铜五金与全场景接触阴影扎根
  // =========================================================================
  const mirrorHandles = [];
  // 3a. 克制高雅的雪瓷镜面微光倒影（中央玫瑰圣光反射晕 + 西圣水盆畔微澜 + 东花园门廊露水微光）
  const mirrorSpecs = [
    { x: 0.0, z: 0.42, rx: 2.35, rz: 1.45, color: 0xb8d8fa, opacity: 0.20, ripples: false, seed: 11 },
    { x: -12.2, z: -2.55, rx: 0.78, rz: 0.68, color: 0x93c5fd, opacity: 0.30, ripples: false, seed: 23 },
    { x: 15.35, z: 0.40, rx: 1.15, rz: 0.85, color: 0xaad2f5, opacity: 0.26, ripples: true, seed: 37 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: ms.ripples,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    mirrorHandles.push(m);
  }

  // 3b. 红蓝圣道毯压毯金铜杆、青铜地锚与车制橡果尾饰（总高 <= 0.055m，绝不绊脚挡路）
  const rodGroup = new THREE.Group();
  rodGroup.name = 'chapel_near_carpet_brass_rods';
  group.add(rodGroup);

  const mainRodXs = [-15.2, -13.1, -11.0, -8.9, -6.8, -4.7, -2.6, 0.0, 2.6, 4.7, 6.8, 8.9, 11.0, 13.1, 15.2];
  const altarRodZs = [-3.25, -2.35, -1.45, -0.55];

  const mainBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 2.52, 10));
  mainBarGeo.rotateX(Math.PI * 0.5);
  const altarBarGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 3.36, 10));
  altarBarGeo.rotateZ(Math.PI * 0.5);
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.024, 0.12));
  const eyeGeo = tracker.geo(new THREE.TorusGeometry(0.029, 0.009, 6, 12));
  const finialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.015),
    new THREE.Vector2(0.036, 0.038),
    new THREE.Vector2(0.028, 0.068),
    new THREE.Vector2(0.012, 0.095),
    new THREE.Vector2(0.002, 0.112),
  ], 10));

  const mainBarInst = new THREE.InstancedMesh(mainBarGeo, mats.gildedBrass, mainRodXs.length);
  const altarBarInst = new THREE.InstancedMesh(altarBarGeo, mats.gildedBrass, altarRodZs.length);
  const totalEnds = (mainRodXs.length + altarRodZs.length) * 2;
  const bracketInst = new THREE.InstancedMesh(bracketGeo, mats.antiqueBronze, totalEnds);
  const eyeInst = new THREE.InstancedMesh(eyeGeo, mats.champagneGold, totalEnds);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.champagneGold, totalEnds);

  const dummy = new THREE.Object3D();
  let eIdx = 0;

  for (let i = 0; i < mainRodXs.length; i++) {
    const rx = mainRodXs[i];
    dummy.position.set(rx, 0.033, 0.40);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mainBarInst.setMatrixAt(i, dummy.matrix);

    [-0.84, 1.64].forEach((cz, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(rx, 0.013, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.034, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(rx, 0.033, cz + sign * 0.055);
      dummy.rotation.set(sign * Math.PI * 0.5, 0, 0);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  for (let i = 0; i < altarRodZs.length; i++) {
    const rz = altarRodZs[i];
    dummy.position.set(0, 0.036, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarBarInst.setMatrixAt(i, dummy.matrix);

    [-1.66, 1.66].forEach((cx, si) => {
      const sign = si === 0 ? -1 : 1;
      dummy.position.set(cx, 0.014, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      bracketInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx, 0.036, rz);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
      dummy.updateMatrix();
      eyeInst.setMatrixAt(eIdx, dummy.matrix);

      dummy.position.set(cx + sign * 0.055, 0.036, rz);
      dummy.rotation.set(0, 0, -sign * Math.PI * 0.5);
      dummy.updateMatrix();
      finialInst.setMatrixAt(eIdx, dummy.matrix);
      eIdx++;
    });
  }

  mainBarInst.instanceMatrix.needsUpdate = true;
  altarBarInst.instanceMatrix.needsUpdate = true;
  bracketInst.instanceMatrix.needsUpdate = true;
  eyeInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  rodGroup.add(mainBarInst, altarBarInst, bracketInst, eyeInst, finialInst);

  // 3c. 全场景接触阴影扎根（彻底消除柱脚/长椅/祭坛/管风琴/烛台/圣水盆漂浮感）
  // 全部 10 根前后哥特束柱
  for (let i = 0; i < allPierCoords.length; i++) {
    const [px, pz] = allPierCoords[i];
    addContactShadow(px, pz, 2.05, 2.05, 0.46, { shape: 'oval', y: 0.009 });
  }
  // 前景双联主拱柱与低矮雕花石栏
  [-6.20, 6.20].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.85, 1.25, 0.44, { shape: 'rect', y: 0.009 });
  });
  [-11.6, 11.6].forEach((fx) => {
    addContactShadow(fx, 4.35, 6.05, 0.82, 0.38, { shape: 'rect', y: 0.009 });
  });

  // 4 排核桃木祈祷长椅（外圈柔和接地影 + 侧板咬地深影）
  [
    { x: -6.4, z: -3.55, len: 4.9 },
    { x: -6.4, z: -2.42, len: 4.9 },
    { x: 6.1, z: -3.55, len: 4.5 },
    { x: 6.1, z: -2.42, len: 4.5 },
  ].forEach((pew) => {
    addContactShadow(pew.x, pew.z - 0.06, pew.len + 0.55, 1.32, 0.46, { shape: 'rect', y: 0.009 });
  });

  // 水晶祭坛三级基座、祭坛主台、左右多叉烛台、百烛祈愿架与两侧供瓶
  addContactShadow(0, -3.90, 7.45, 3.65, 0.48, { shape: 'rect', y: 0.008 });
  addContactShadow(0, -4.47, 3.92, 1.72, 0.42, { shape: 'rect', y: 0.668 });
  [-2.18, 2.18].forEach((cx) => {
    addContactShadow(cx, -4.50, 0.78, 0.78, 0.40, { shape: 'oval', y: 0.668 });
  });
  [-1.58, 1.58].forEach((vx) => {
    addContactShadow(vx, -2.93, 2.65, 0.88, 0.42, { shape: 'rect', y: 0.228, rotY: vx < 0 ? 0.18 : -0.18 });
  });
  [-3.85, 3.85].forEach((vx) => {
    addContactShadow(vx, -4.75, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
  });

  // 巨型黄铜管风琴底座与红绒琴凳（与 -0.34 偏角精确对齐）
  addContactShadow(11.5, -4.15, 6.25, 3.05, 0.48, { shape: 'rect', y: 0.009, rotY: -0.34 });
  addContactShadow(10.83, -2.25, 1.98, 0.88, 0.42, { shape: 'rect', y: 0.009, rotY: -0.34 });

  // 西侧圣水盆与东西双侧哥特门廊柱脚
  addContactShadow(-12.2, -2.55, 1.24, 1.24, 0.45, { shape: 'oval', y: 0.009 });
  [-16.95, 16.95].forEach((dx) => {
    [-1.15, 1.95].forEach((dz) => {
      addContactShadow(dx, dz, 1.28, 0.96, 0.42, { shape: 'rect', y: 0.009 });
    });
  });

  // 主长毯两侧与后墙护墙板踢脚线柔和咬地影带
  for (let i = 0; i < 6; i++) {
    const sx = -13.0 + i * 5.2;
    addContactShadow(sx, -0.84, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, 1.64, 5.6, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(sx, -6.12, 5.8, 0.42, 0.30, { shape: 'rect', y: 0.007 });
  }

  // =========================================================================
  // 帧更新（零每帧 GC：室内气流帷幕垂幡轻摆 + 拱沿冰晶吊饰微摇 + 微镜水波）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.34;
    const n = swayingFabrics.length;
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    for (let i = 0; i < fgPendants.length; i++) {
      const pd = fgPendants[i];
      pd.group.rotation.z = Math.sin(elapsed * 0.95 + pd.phase) * (0.02 + rawWind * 0.03);
      pd.group.rotation.y = elapsed * 0.35 + pd.phase;
    }

    for (let i = 0; i < mirrorHandles.length; i++) {
      mirrorHandles[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    swayingFabrics.length = 0;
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
 * js/world3d/layers/chapel/props.js
 * 冰蓝彩窗小礼拜堂（chapel）英雄级礼仪细景、植物花艺、动态烛雾与原著微交互层
 *
 * 严格零外部模块引入约束：仅导出 enhanceProps(THREE, ctx, built)，资源全归 H.createTracker() 托管。
 * 预算铁律：全三层合计新增 PointLight <= 2（本层仅在 !isSoftware 时于圣坛双侧礼仪烛柱配置 2 盏，isSoftware 下为 0）。
 * 色彩协调：雪瓷冰白 + 皇家蓝 + 冰青银辉 + 香槟暖金，零荧光粉叶团。
 */

const PRAYERBOOK_NOTES = [
  '翻开烫银封面的《维斯特利亚圣霜祷文》，扉页上以银青墨水工整誊着先祖祝词：“愿霜雪止于北境，愿灯火常驻檐下。”读到最后一行，倒觉得历代公爵的心愿都挺朴实。',
  '书页间夹着一枚压平的干枯白玫瑰书签，页脚还留着年幼时歪歪扭扭的铅笔小字：“希望明天的宫廷礼仪课因为下雪取消，改在暖炉旁喝热可可。”',
  '指腹轻抚书脊上的冰晶纹章，羊皮纸残存的淡雅冷香与微弱水元素轻轻荡开——比起祈求显赫功业，还是祝愿家人平安、午后红茶常暖更合心意。',
];

const HOLY_FONT_NOTES = [
  '指尖轻触微凉的圣水，雪瓷钵面随即漾开一圈淡银涟漪。清冽的水元素顺着腕脉漫开，把方才在画廊里积攒的那点倦意涤得干干净净。',
  '钵心静得像一面冰蓝小镜，倒映着穹顶垂落的烛火与玫瑰彩窗的碎光。微微拨动水面，浮在中央的那朵冰晶白莲便慢悠悠地转了半圈。',
  '礼拜堂的圣水里融了北境雪泉与宁神魔纹，触手沁凉却不刺骨——要是盛夏能借一捧去冰镇果茶，大概会被神父兼礼拜堂管事念叨一整周吧。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chapel_layer_props';

  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prev = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prev; });
  }

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const bumps = (worldTex && worldTex.bumps) || {};
  const roughs = (worldTex && worldTex.roughness) || {};

  // =========================================================================
  // 共享程序化雪瓷钴青纹饰贴图（带无 DOM 防护，Node 环境安全降级）
  // =========================================================================
  function makeSacredPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f9fcff');
    bg.addColorStop(0.5, '#eef5fd');
    bg.addColorStop(1.0, '#dae8f8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝与香槟金圣礼纹带
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 25, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 八瓣冰莲与雪晶连纹
    g.strokeStyle = '#1d4fc4';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 128;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.74)' : 'rgba(96,165,250,0.52)';
        g.beginPath();
        g.ellipse(0, -18, 4.2, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // 菱格星纹边饰
    g.strokeStyle = 'rgba(22,88,235,0.42)';
    g.lineWidth = 1.5;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 58);
      g.lineTo(x + 8, 67);
      g.lineTo(x, 76);
      g.lineTo(x - 8, 67);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 180);
      g.lineTo(x + 8, 189);
      g.lineTo(x, 198);
      g.lineTo(x - 8, 189);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const sacredPorcelainTex = makeSacredPorcelainTex();

  const mats = {
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sacredPorcelainTex,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    snowPorcelainPure: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      bumpMap: bumps.marble || null,
      bumpScale: 0.012,
      roughnessMap: roughs.marble || null,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.10,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2ecf8,
      roughness: 0.18,
      metalness: 0.92,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc89e48,
      roughness: 0.34,
      metalness: 0.84,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdcf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.42,
      roughness: 0.07,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d301e,
      map: darkWoodMap || null,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.022,
      roughnessMap: roughs.walnut || null,
      roughness: 0.48,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x351f13,
      bumpMap: bumps.walnut || null,
      bumpScale: 0.020,
      roughness: 0.44,
      metalness: 0.08,
    })),
    velvetRoyalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x163d94,
      bumpMap: bumps.tapestry || null,
      bumpScale: 0.014,
      roughnessMap: roughs.tapestry || null,
      roughness: 0.84,
      metalness: 0.05,
    })),
    beeswax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdf5e0,
      roughness: 0.56,
      metalness: 0.02,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd97d,
      transparent: true,
      opacity: 0.92,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
    })),
    emberGlow: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb347,
    })),
    whiteLily: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 0.12,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    iceLotus: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf3ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5dced,
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // 共用精雕几何原件：柔美泪滴烛焰、圣杯、白百合花冠与冰莲花瓮
  // =========================================================================
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.026),
    new THREE.Vector2(0.028, 0.055),
    new THREE.Vector2(0.018, 0.095),
    new THREE.Vector2(0.007, 0.132),
    new THREE.Vector2(0.001, 0.155),
  ], 10));
  const teardropCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.012),
    new THREE.Vector2(0.013, 0.036),
    new THREE.Vector2(0.009, 0.072),
    new THREE.Vector2(0.001, 0.098),
  ], 8));

  const animatedFlames = [];
  function createSoftCandleFlame(parent, x, y, z, { scale = 1.0, haloScale = 0.56, haloColor = 0xffd27a, phase = 0 } = {}) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    const core = new THREE.Mesh(teardropCoreGeo, mats.flameCore);
    outer.scale.setScalar(scale);
    core.scale.setScalar(scale);
    fg.add(outer, core);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: haloColor,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.position.y = 0.075 * scale;
    halo.scale.set(haloScale, haloScale, 1);
    fg.add(halo);

    parent.add(fg);
    animatedFlames.push({ outer, core, halo, hMat, baseScale: scale, baseHalo: haloScale, phase });
    return fg;
  }

  // 车制雪瓷花瓮轮廓 + 纯洁白百合与冰莲花簇（零粉红，严格雪瓷冰蓝调性）
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.05),
    new THREE.Vector2(0.10, 0.12),
    new THREE.Vector2(0.095, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.24, 0.52),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.15, 0.75),
    new THREE.Vector2(0.22, 0.82),
    new THREE.Vector2(0.20, 0.84),
    new THREE.Vector2(0.13, 0.74),
  ], 22));
  const lilyTrumpetGeo = tracker.geo(new THREE.ConeGeometry(0.058, 0.145, 6, 1, true));
  const lotusPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.044, 0));
  const frondGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.24, 5));

  function createSacredLilyUrn({ scale = 1.0, seed = 13, withShadow = true } = {}) {
    const ug = new THREE.Group();
    const body = new THREE.Mesh(urnGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    ug.add(body);

    const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.012, 8, 22)), mats.gold);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = 0.828;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.176, 0.012, 8, 22)), mats.silver);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.028;
    ug.add(lip, footRing);

    // 底层冰蓝叶簇（H.createLayeredFoliageCluster，纯净冰白/浅蓝调）
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.76,
      height: 0.56,
      depth: 0.76,
      layers: 6,
      color: 0xf2f9ff,
      swayAmp: 0.015,
      withShadow: false,
      seed,
    });
    foliage.position.y = 0.76;
    ug.add(foliage);

    // 顶层舒展雪白百合与冰莲花苞
    const crown = new THREE.Group();
    crown.position.y = 0.86;
    const lilySpots = [
      [0.0, 0.28, 0.0, 0.0, 0.0, 1.15],
      [-0.14, 0.21, 0.11, 0.38, 0.45, 1.0],
      [0.15, 0.22, 0.10, 0.34, -0.48, 1.02],
      [-0.12, 0.18, -0.14, -0.42, 0.36, 0.94],
      [0.14, 0.19, -0.12, -0.38, -0.36, 0.96],
      [0.0, 0.15, 0.19, 0.52, 0.0, 0.90],
    ];
    for (let i = 0; i < lilySpots.length; i++) {
      const [lx, ly, lz, rx, rz, ls] = lilySpots[i];
      const lily = new THREE.Mesh(lilyTrumpetGeo, i % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      lily.position.set(lx, ly, lz);
      lily.rotation.set(Math.PI + rx, i * 0.9, rz);
      lily.scale.setScalar(ls);
      const stamen = new THREE.Mesh(lotusPetalGeo, mats.gold);
      stamen.position.set(lx, ly + 0.025, lz);
      stamen.scale.set(0.32, 0.75, 0.32);
      crown.add(lily, stamen);
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2 + 0.25;
      const leaf = new THREE.Mesh(frondGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(a) * 0.21, 0.08, Math.sin(a) * 0.21);
      leaf.rotation.set(Math.sin(a) * 0.82, a, -Math.cos(a) * 0.82);
      leaf.scale.set(1.0, 1.0, 0.32);
      crown.add(leaf);
    }
    ug.add(crown);

    if (withShadow) {
      ug.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.76, opacity: 0.42, y: 0.009 }));
    }
    if (scale !== 1.0) ug.scale.setScalar(scale);

    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.014;
    });
    return ug;
  }

  // 车制银金七枝圣烛台（LatheGeometry 柱身 + TubeGeometry 弧臂 + 7 支柔光泪滴圣烛）
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.135, 0.028),
    new THREE.Vector2(0.075, 0.068),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.056, 0.19),
    new THREE.Vector2(0.028, 0.24),
    new THREE.Vector2(0.024, 0.56),
    new THREE.Vector2(0.048, 0.60),
    new THREE.Vector2(0.032, 0.64),
  ], 16));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.042, 0.034),
  ], 12));
  const altarWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.24, 8));

  function createSevenBranchCandelabra(seedPhase = 0) {
    const cg = new THREE.Group();
    cg.add(new THREE.Mesh(candBaseGeo, mats.silver));

    const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.008, 6, 16)), mats.gold);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.y = 0.38;
    cg.add(midCollar);

    // 3 对对称拱形银金枝臂 + 中央主烛
    const branchSpecs = [
      { x: 0.0, y: 0.64, h: 0.28 },
      { x: -0.11, y: 0.59, h: 0.25 },
      { x: 0.11, y: 0.59, h: 0.25 },
      { x: -0.22, y: 0.54, h: 0.23 },
      { x: 0.22, y: 0.54, h: 0.23 },
      { x: -0.32, y: 0.48, h: 0.21 },
      { x: 0.32, y: 0.48, h: 0.21 },
    ];
    [0.11, 0.22, 0.32].forEach((span, bi) => {
      const yTop = 0.59 - bi * 0.055;
      const yJoin = 0.44 - bi * 0.055;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-span, yTop, 0),
        new THREE.Vector3(-span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(0, yJoin, 0),
        new THREE.Vector3(span * 0.68, yJoin - 0.03, 0),
        new THREE.Vector3(span, yTop, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 18, 0.010, 6, false)), bi === 1 ? mats.gold : mats.silver));
    });

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, 0);
      const wax = new THREE.Mesh(altarWaxGeo, mats.beeswax);
      wax.scale.y = bs.h / 0.24;
      wax.position.set(bs.x, bs.y + 0.02 + bs.h * 0.5, 0);
      cg.add(cup, wax);
      createSoftCandleFlame(cg, bs.x, bs.y + 0.02 + bs.h, 0, {
        scale: 0.58,
        haloScale: 0.36,
        haloColor: 0xffd98a,
        phase: seedPhase + i * 0.85,
      });
    }

    cg.add(H.createContactShadowDecal(tracker, { w: 0.36, d: 0.34, opacity: 0.36, y: 0.004 }));
    return cg;
  }

  // 车制精细雪瓷圣水钵构建器（用于入口英雄圣水钵与西门圣水盆可逆精修）
  const fontPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.13, 0.52),
    new THREE.Vector2(0.18, 0.62),
    new THREE.Vector2(0.14, 0.70),
    new THREE.Vector2(0.28, 0.82),
    new THREE.Vector2(0.47, 0.98),
    new THREE.Vector2(0.50, 1.08),
    new THREE.Vector2(0.45, 1.11),
    new THREE.Vector2(0.41, 1.04),
    new THREE.Vector2(0.26, 0.94),
    new THREE.Vector2(0.002, 0.92),
  ], 28));

  function createPorcelainHolyWaterFont({ interactive = false, scale = 1.0 } = {}) {
    const fg = new THREE.Group();
    const body = new THREE.Mesh(fontPedGeo, mats.porcelain);
    body.castShadow = true;
    body.receiveShadow = true;
    fg.add(body);

    // 钵沿香槟金箍环、银色束腰环与 4 道哥特细卷扶肋
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.018, 8, 28)), mats.gold);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 1.095;
    const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), mats.silver);
    waistRing.rotation.x = Math.PI * 0.5;
    waistRing.position.y = 0.62;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.016, 8, 24)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.05;
    fg.add(topRim, waistRing, baseRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.25, 0.14, Math.sin(a) * 0.25),
        new THREE.Vector3(Math.cos(a) * 0.19, 0.45, Math.sin(a) * 0.19),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.72, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.44, 0.96, Math.sin(a) * 0.44),
      ]);
      fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.018, 6, false)), mats.snowPorcelainPure));
    }

    // GLSL 清澈冰蓝圣水微澜镜面（支持交互触发扩圈魔力涟漪）
    const waterMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRippleTime: { value: -10.0 },
        uPulse: { value: 0.0 },
        uDeepCol: { value: new THREE.Color(0x1658eb) },
        uGlowCol: { value: new THREE.Color(0xbae6fd) },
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
        uniform float uRippleTime;
        uniform float uPulse;
        uniform vec3 uDeepCol;
        uniform vec3 uGlowCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float shimmer = 0.5 + 0.5 * sin(r * 16.0 - uTime * 2.2) * cos(atan(p.y, p.x) * 4.0 + uTime * 0.8);
          float age = uTime - uRippleTime;
          float wave = 0.0;
          if (age > 0.0 && age < 2.8) {
            float rad1 = age * 0.42;
            float rad2 = max(0.0, age - 0.35) * 0.40;
            float fade = 1.0 - age / 2.8;
            wave += smoothstep(0.09, 0.0, abs(r - rad1)) * fade;
            wave += smoothstep(0.08, 0.0, abs(r - rad2)) * fade * 0.7;
          }
          vec3 col = mix(uDeepCol, uGlowCol, 0.45 + shimmer * 0.28 + (1.0 - r) * 0.22);
          col += vec3(0.92, 0.98, 1.0) * (wave * 0.85 + uPulse * 0.35);
          float alpha = 0.84 + wave * 0.14;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const waterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.415, 28)), waterMat);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.position.y = 1.045;
    fg.add(waterDisc);

    // 浮于圣水中央的晶莹冰莲花朵
    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 1.055;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, p % 2 === 0 ? mats.whiteLily : mats.iceLotus);
      pet.position.set(Math.cos(a) * 0.068, 0.015, Math.sin(a) * 0.068);
      pet.scale.set(0.95, 0.36, 1.55);
      pet.rotation.y = -a + Math.PI * 0.5;
      lotusGroup.add(pet);
    }
    const lotusGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.crystal);
    lotusGem.position.y = 0.035;
    lotusGroup.add(lotusGem);
    fg.add(lotusGroup);

    // 圣水钵上方柔和冰蓝水波光晕精灵（交互时膨胀绽辉）
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: interactive ? 0.24 : 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.y = 1.24;
    aura.scale.set(1.05, 0.85, 1);
    fg.add(aura);

    fg.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.46, y: 0.009 }));
    if (scale !== 1.0) fg.scale.setScalar(scale);

    return { group: fg, waterMat, lotusGroup, aura, auraMat };
  }

  // =========================================================================
  // 1. 可逆精修原场景粗糙低模占位物（严格保留所有交互与出口，dispose 100% 还原）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 可逆替换祭坛双侧多叉烛台与东西门廊壁挂火炬的硬边 6 棱锥烛焰
      if (
        gType === 'ConeGeometry' &&
        (p.radialSegments || 0) <= 6 &&
        obj.material &&
        obj.material.isMeshBasicMaterial
      ) {
        const isCandelabraFlame =
          Math.abs((p.radius || 0) - 0.042) < 0.008 &&
          Math.abs((p.height || 0) - 0.15) < 0.015 &&
          tmpW.y > 2.4 &&
          Math.abs(tmpW.z - (-4.5)) < 0.6;
        const isSconceFlame =
          Math.abs((p.radius || 0) - 0.065) < 0.008 &&
          Math.abs((p.height || 0) - 0.22) < 0.015 &&
          Math.abs(tmpW.x) > 16.0;

        if (isCandelabraFlame || isSconceFlame) {
          hideTemporarily(obj);
          createSoftCandleFlame(group, tmpW.x, tmpW.y - (isSconceFlame ? 0.09 : 0.06), tmpW.z, {
            scale: isSconceFlame ? 1.25 : 0.88,
            haloScale: isSconceFlame ? 0.78 : 0.48,
            haloColor: 0xffd580,
            phase: flameIdx++ * 1.13,
          });
          return;
        }
      }

      // 1b. 可逆替换右侧花园门廊粗糙 12 面体藤蔓叶片与八面体花块
      if (
        tmpW.x > 16.35 &&
        tmpW.x < 17.0 &&
        tmpW.y > 0.6 &&
        tmpW.y < 5.6 &&
        ((gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.16) < 0.03) ||
          (gType === 'OctahedronGeometry' && Math.abs((p.radius || 0) - 0.11) < 0.03))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1c. 可逆替换祭坛两侧简陋圆柱供瓶（±3.85, 0.41, -4.75）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.82) < 0.06 &&
        Math.abs(Math.abs(tmpW.x) - 3.85) < 0.25 &&
        Math.abs(tmpW.z - (-4.75)) < 0.25
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1d. 可逆替换西门旁粗糙 8/12 棱柱圣水盆（-12.2, 0, -2.55）
      if (
        Math.abs(tmpW.x - (-12.2)) < 0.3 &&
        Math.abs(tmpW.z - (-2.55)) < 0.3 &&
        ((gType === 'CylinderGeometry' && (Math.abs((p.height || 0) - 0.96) < 0.06 || Math.abs((p.height || 0) - 0.34) < 0.06)) ||
          (gType === 'CircleGeometry' && Math.abs((p.radius || 0) - 0.46) < 0.06))
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1e. 可逆替换祭坛台面简陋圆柱圣杯（0.76, 2.02..2.18, -4.19）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - 0.76) < 0.15 &&
        Math.abs(tmpW.z - (-4.19)) < 0.20 &&
        tmpW.y > 1.9 &&
        tmpW.y < 2.35
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // 右侧花园门廊补建细腻垂藤与雪白冰莲花环（替换低模十二面体）
  const gardenVines = [];
  [-1.58, 1.58].forEach((oz, vi) => {
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vi === 0 ? 'ivy' : 'frostBloom',
      width: 0.82,
      height: 3.45,
      depth: 0.45,
      layers: 5,
      color: vi === 0 ? 0xdbeee8 : 0xeaf6ff,
      swayAmp: 0.025,
      withShadow: false,
      seed: 61 + vi * 17,
    });
    vine.position.set(16.72, 4.95, 0.4 + oz);
    vine.rotation.y = -Math.PI * 0.5;
    group.add(vine);
    gardenVines.push(vine);
  });

  // 西门精雕雪瓷圣水盆（原位 -12.2, 0, -2.55 升级）
  const westFont = createPorcelainHolyWaterFont({ interactive: false, scale: 1.08 });
  westFont.group.position.set(-12.2, 0, -2.55);
  group.add(westFont.group);

  // =========================================================================
  // 2. R5 ① 水晶祭坛圣烛与圣器礼仪组（七枝银金圣烛台 + 水晶圣杯 + 鎏金香炉 + 入口雪瓷圣水钵）
  // =========================================================================
  const altarSurfaceY = 1.966;

  // 双侧车制银金七枝圣烛台（坐落于祭坛台面 ±1.42, 1.966, -4.56）
  [-1.42, 1.42].forEach((cx, ci) => {
    const menorah = createSevenBranchCandelabra(ci * 3.1 + 0.5);
    menorah.position.set(cx, altarSurfaceY, -4.56);
    menorah.rotation.y = ci === 0 ? 0.16 : -0.16;
    group.add(menorah);
  });

  // 原位升级车制银金水晶圣杯与圣盘（0.76, 1.966, -4.19）
  const chaliceProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.080, 0.018),
    new THREE.Vector2(0.032, 0.048),
    new THREE.Vector2(0.022, 0.115),
    new THREE.Vector2(0.042, 0.142),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.072, 0.215),
    new THREE.Vector2(0.098, 0.305),
    new THREE.Vector2(0.108, 0.335),
    new THREE.Vector2(0.096, 0.335),
    new THREE.Vector2(0.068, 0.228),
    new THREE.Vector2(0.002, 0.205),
  ];
  const chaliceGeo = tracker.geo(new THREE.LatheGeometry(chaliceProfile, 22));

  const sacredChalice = new THREE.Group();
  sacredChalice.position.set(0.76, altarSurfaceY, -4.19);
  sacredChalice.add(new THREE.Mesh(chaliceGeo, mats.gold));
  const chaliceGemBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.008, 6, 20)), mats.crystal);
  chaliceGemBand.rotation.x = Math.PI * 0.5;
  chaliceGemBand.position.y = 0.292;
  const patenDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.112, 0.012, 20)), mats.silver);
  patenDisc.position.set(0.22, 0.006, 0.05);
  sacredChalice.add(chaliceGemBand, patenDisc, H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.34, y: 0.004 }));
  group.add(sacredChalice);

  // 左侧水晶圣杯与银边圣油瓶（-1.16, 1.966, -4.08）
  const crystalChalice = new THREE.Group();
  crystalChalice.position.set(-1.16, altarSurfaceY, -4.08);
  const cCup = new THREE.Mesh(chaliceGeo, mats.crystal);
  cCup.scale.setScalar(0.86);
  const cRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 6, 18)), mats.silver);
  cRim.rotation.x = Math.PI * 0.5;
  cRim.position.y = 0.288;
  crystalChalice.add(cCup, cRim, H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.32, y: 0.004 }));
  group.add(crystalChalice);

  // 右侧鎏金雕花三足香炉 + 袅袅升腾银雾（+1.16, 1.966, -4.08）
  const censerGroup = new THREE.Group();
  censerGroup.position.set(1.16, altarSurfaceY, -4.08);
  const censerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.122, 0.12),
    new THREE.Vector2(0.105, 0.17),
    new THREE.Vector2(0.116, 0.185),
    new THREE.Vector2(0.088, 0.22),
    new THREE.Vector2(0.045, 0.27),
    new THREE.Vector2(0.016, 0.31),
    new THREE.Vector2(0.002, 0.33),
  ], 18));
  censerGroup.add(new THREE.Mesh(censerBodyGeo, mats.gold));
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 6)), mats.antiqueGold);
    leg.position.set(Math.cos(a) * 0.078, 0.04, Math.sin(a) * 0.078);
    censerGroup.add(leg);
  }
  const ember = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.emberGlow);
  ember.position.y = 0.175;
  censerGroup.add(ember, H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: 0.004 }));

  // 香炉袅袅银雾粒子（5 枚缓慢旋升消散的柔光雾团，R7 呼吸感）
  const incenseWisps = [];
  for (let i = 0; i < 5; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(wm);
    sp.position.set(0, 0.34 + i * 0.16, 0);
    sp.scale.set(0.22, 0.28, 1);
    censerGroup.add(sp);
    incenseWisps.push({ sprite: sp, mat: wm, phase: i * 1.25 });
  }
  group.add(censerGroup);

  // 入口英雄级雪瓷圣水钵（位于南侧中殿入口黄金构图位 2.55, 0, 2.35，hero/near/props 三机位清晰呈现）
  const heroFont = createPorcelainHolyWaterFont({ interactive: true, scale: 1.0 });
  heroFont.group.position.set(2.55, 0, 2.35);
  group.add(heroFont.group);

  // =========================================================================
  // 3. R5 ② 礼拜长椅细节精修、胡桃木赞美诗诵经谱架与圣器侧供桌
  // =========================================================================

  // 3a. 英雄级胡桃木雕花赞美诗诵经谱架 + 烫银《维斯特利亚圣霜祷文》（位于 3.45, 0, -1.78，紧邻右前长椅扶手旁）
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(3.45, 0, -1.78);
  lecternGroup.rotation.y = -0.34;

  const lecternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.055),
    new THREE.Vector2(0.16, 0.11),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.068, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.062, 0.68),
    new THREE.Vector2(0.058, 0.96),
    new THREE.Vector2(0.11, 1.02),
    new THREE.Vector2(0.002, 1.05),
  ], 16));
  const lecternPed = new THREE.Mesh(lecternPedGeo, mats.walnut);
  lecternPed.castShadow = true;
  lecternGroup.add(lecternPed);

  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.012, 8, 18)), mats.gold);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.y = 0.62;
  lecternGroup.add(lecternCollar);

  // 倾斜雕花诵经台板 + 皇家蓝金边垂布 + 鎏金托书挡条
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.08, 0.02);
  deskGroup.rotation.x = 0.26;
  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.52)), mats.walnutDark);
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.048, 0.035)), mats.gold);
  deskLip.position.set(0, 0.032, 0.25);
  const deskCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.54)), mats.velvetRoyalBlue);
  deskCloth.position.set(0, 0.002, 0);
  const deskDrop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.36, 0.022)), mats.velvetRoyalBlue);
  deskDrop.position.set(0, -0.18, -0.265);
  const deskDropGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.028)), mats.gold);
  deskDropGold.position.set(0, -0.35, -0.265);
  deskGroup.add(deskBoard, deskLip, deskCloth, deskDrop, deskDropGold);

  // 谱架上摊开的烫银《维斯特利亚圣霜祷文》（H.createDetailedBookstack）
  const prayerBookStack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 42,
    withShadow: true,
  });
  prayerBookStack.position.set(0, 0.026, -0.02);
  deskGroup.add(prayerBookStack);
  lecternGroup.add(deskGroup);

  // 翻开祷文交互时的冰银柔光脉动精灵
  const prayerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prayerGlow = new THREE.Sprite(prayerGlowMat);
  prayerGlow.position.set(0, 1.38, 0.08);
  prayerGlow.scale.set(1.25, 1.05, 1);
  lecternGroup.add(prayerGlow);

  lecternGroup.add(H.createContactShadowDecal(tracker, { w: 0.88, d: 0.88, opacity: 0.44, y: 0.009 }));
  group.add(lecternGroup);
  updaters.push((dt, elapsed) => { prayerBookStack.update(elapsed); });

  // 3b. 4 排礼拜长椅细节精修：皇家蓝丝绒祈祷软垫、烫银《圣霜颂歌集》书叠与椅端细铜烛柱
  const pewCoords = [
    { x: -6.4, z: -3.55, len: 4.9, aisleEnd: -3.88, seed: 12 },
    { x: -6.4, z: -2.42, len: 4.9, aisleEnd: -3.88, seed: 24 },
    { x: 6.1, z: -3.55, len: 4.5, aisleEnd: 3.78, seed: 36 },
    { x: 6.1, z: -2.42, len: 4.5, aisleEnd: 3.78, seed: 48 },
  ];
  const cushionGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.34));
  const tasselDotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  const pewStemGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.34, 8));
  const pewWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 7));

  for (let i = 0; i < pewCoords.length; i++) {
    const pw = pewCoords[i];
    // 椅面整齐摆放 3 枚皇家蓝丝绒祈祷软垫 + 香槟金四角软穗
    [-pw.len * 0.32, 0.0, pw.len * 0.32].forEach((ox) => {
      const pad = new THREE.Mesh(cushionGeo, mats.velvetRoyalBlue);
      pad.position.set(pw.x + ox, 0.565, pw.z - 0.01);
      group.add(pad);
      [[-0.36, -0.15], [0.36, -0.15], [-0.36, 0.15], [0.36, 0.15]].forEach(([tx, tz]) => {
        const ts = new THREE.Mesh(tasselDotGeo, mats.gold);
        ts.position.set(pw.x + ox + tx, 0.568, pw.z - 0.01 + tz);
        group.add(ts);
      });
    });

    // 长椅坐席侧端陈列烫银《圣霜颂歌集》书叠（H.createDetailedBookstack）
    const hymnal = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: i % 2 === 1,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.44,
      seed: pw.seed,
      withShadow: true,
    });
    const hx = pw.x + (pw.x < 0 ? pw.len * 0.38 : -pw.len * 0.38);
    hymnal.position.set(hx, 0.555, pw.z + 0.02);
    hymnal.rotation.y = pw.x < 0 ? 0.24 : -0.24;
    group.add(hymnal);
    updaters.push((dt, elapsed) => { hymnal.update(elapsed); });

    // 长椅靠过道一侧精致细铜小烛架 + 柔光泪滴圣烛（零额外 PointLight）
    const stem = new THREE.Mesh(pewStemGeo, mats.gold);
    stem.position.set(pw.aisleEnd, 1.38, pw.z + 0.18);
    const cup = new THREE.Mesh(candCupGeo, mats.gold);
    cup.position.set(pw.aisleEnd, 1.54, pw.z + 0.18);
    const wax = new THREE.Mesh(pewWaxGeo, mats.beeswax);
    wax.position.set(pw.aisleEnd, 1.63, pw.z + 0.18);
    group.add(stem, cup, wax);
    createSoftCandleFlame(group, pw.aisleEnd, 1.71, pw.z + 0.18, {
      scale: 0.62,
      haloScale: 0.42,
      haloColor: 0xffd888,
      phase: i * 1.7 + 0.3,
    });
  }

  // 3c. 左侧南缘静谧胡桃木圣器侧供桌（-2.55, 0, 2.35，与右侧雪瓷圣水钵对称框住前景）
  // 桌上摆放一册银装礼仪诗篇与一盏雪瓷银边温热薄荷红茶（呼应原著希尔维亚躲避礼仪课来此发呆的静谧习惯）
  const credenceGroup = new THREE.Group();
  credenceGroup.position.set(-2.55, 0, 2.35);

  const credTopShape = new THREE.Shape();
  const cHw = 0.72, cHd = 0.34, cRad = 0.18;
  credTopShape.moveTo(-cHw + cRad, -cHd);
  credTopShape.lineTo(cHw - cRad, -cHd);
  credTopShape.quadraticCurveTo(cHw, -cHd, cHw, -cHd + cRad);
  credTopShape.lineTo(cHw, cHd - cRad);
  credTopShape.quadraticCurveTo(cHw, cHd, cHw - cRad, cHd);
  credTopShape.lineTo(-cHw + cRad, cHd);
  credTopShape.quadraticCurveTo(-cHw, cHd, -cHw, cHd - cRad);
  credTopShape.lineTo(-cHw, -cHd + cRad);
  credTopShape.quadraticCurveTo(-cHw, -cHd, -cHw + cRad, -cHd);
  credTopShape.closePath();

  const credTopGeo = tracker.geo(new THREE.ExtrudeGeometry(credTopShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  credTopGeo.rotateX(Math.PI * 0.5);
  const credTop = new THREE.Mesh(credTopGeo, mats.walnut);
  credTop.position.y = 0.80;
  credTop.castShadow = true;
  credTop.receiveShadow = true;

  const credMarble = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.016, 0.56)), mats.snowPorcelainPure);
  credMarble.position.y = 0.816;
  const credShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.028, 0.48)), mats.walnutDark);
  credShelf.position.y = 0.22;
  credenceGroup.add(credTop, credMarble, credShelf);

  const credLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.05),
    new THREE.Vector2(0.026, 0.14),
    new THREE.Vector2(0.040, 0.24),
    new THREE.Vector2(0.028, 0.34),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.046, 0.76),
  ], 10));
  [[-0.54, -0.22], [0.54, -0.22], [-0.54, 0.22], [0.54, 0.22]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(credLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.006, 6, 12)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.06, lz);
    credenceGroup.add(leg, collar);
  });

  const quietTea = H.createTeaServiceSet(tracker, {
    scale: 0.62,
    includeStand: false,
    cups: 1,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f6,
    accentBlue: 0x1658eb,
  });
  quietTea.position.set(-0.24, 0.825, 0.02);
  credenceGroup.add(quietTea);

  const psalterStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.54,
    seed: 73,
    withShadow: true,
  });
  psalterStack.position.set(0.36, 0.825, 0.0);
  psalterStack.rotation.y = -0.28;
  credenceGroup.add(psalterStack);

  credenceGroup.add(H.createContactShadowDecal(tracker, { w: 1.72, d: 0.96, opacity: 0.45, y: 0.009 }));
  group.add(credenceGroup);
  updaters.push((dt, elapsed) => {
    quietTea.update(elapsed);
    psalterStack.update(elapsed);
  });

  // =========================================================================
  // 4. R5 ③ 礼拜堂侧廊圣画（H.createOrnateFramePainting）与哥特礼仪烛柱（H.createCarvedLanternPost）
  // =========================================================================
  const paintings = [];

  // 4a. 东西两侧端墙 4 幅大幅描金圣画（北境雪峰 / 星夜圣穹，withPointLight: false 省光预算）
  [
    { x: -17.30, y: 3.65, z: -2.65, rotY: Math.PI * 0.5, subject: 'alpine', seed: 11 },
    { x: -17.30, y: 3.65, z: 3.35, rotY: Math.PI * 0.5, subject: 'starry', seed: 19 },
    { x: 17.30, y: 3.65, z: -2.65, rotY: -Math.PI * 0.5, subject: 'starry', seed: 23 },
    { x: 17.30, y: 3.65, z: 3.35, rotY: -Math.PI * 0.5, subject: 'alpine', seed: 29 },
  ].forEach((ps) => {
    const p = H.createOrnateFramePainting(tracker, {
      width: 1.75,
      height: 2.15,
      frameWidth: 0.13,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  });

  // 4b. 圣坛两翼雕花胡桃木立式圣画架（±4.55, 0, -5.25，面向中殿三分构图，hero/near 可见）
  [
    { x: -4.55, z: -5.25, rotY: 0.28, subject: 'alpine', seed: 37 },
    { x: 4.55, z: -5.25, rotY: -0.28, subject: 'starry', seed: 41 },
  ].forEach((ep) => {
    const eg = new THREE.Group();
    eg.position.set(ep.x, 0, ep.z);
    eg.rotation.y = ep.rotY;

    const frame = new THREE.Group();
    frame.rotation.x = -0.10;
    [-0.36, 0.36].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 2.25, 0.06)), mats.walnut);
      leg.position.set(lx * 0.72, 1.12, 0);
      leg.rotation.z = lx > 0 ? 0.12 : -0.12;
      frame.add(leg);
    });
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.068, 0.16)), mats.walnutDark);
    ledge.position.set(0, 0.92, 0.065);
    const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 2.15, 0.056)), mats.walnut);
    backLeg.position.set(0, 1.05, -0.32);
    backLeg.rotation.x = 0.26;
    frame.add(ledge);
    eg.add(backLeg);

    const art = H.createOrnateFramePainting(tracker, {
      width: 1.12,
      height: 1.38,
      frameWidth: 0.10,
      subject: ep.subject,
      seed: ep.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    art.position.set(0, 1.65, 0.055);
    frame.add(art);
    paintings.push(art);

    eg.add(frame, H.createContactShadowDecal(tracker, { w: 1.35, d: 1.18, opacity: 0.44, y: 0.009 }));
    group.add(eg);
  });

  // 4c. 4 盏哥特礼仪烛柱（H.createCarvedLanternPost）
  // 严格控制全三层总新增 PointLight <= 2（仅内殿双柱在 !isSoftware 下启用，isSoftware 下为 0）
  const lanternPosts = [];
  [
    { x: -3.78, z: -3.45, h: 2.85, col: 0x93c5fd, withLight: !isSoftware },
    { x: 3.78, z: -3.45, h: 2.85, col: 0xffd98a, withLight: !isSoftware },
    { x: -10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
    { x: 10.2, z: 2.45, h: 2.65, col: 0xffd584, withLight: false },
  ].forEach((ls) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.h,
      style: 'standing',
      color: ls.col,
      ironColor: 0x242c3e,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  });

  // =========================================================================
  // 5. R6 次级微细节：雪白百合与冰莲盆花、圣坛主柱垂旗与洁白礼仪花瓣微屑
  // =========================================================================
  // 祭坛阶前双侧与原位升级花瓮（±3.32, -2.55 + ±3.85, -4.75 + ±8.65, -4.65）
  [
    { x: -3.32, z: -2.55, s: 0.94, seed: 15 },
    { x: 3.32, z: -2.55, s: 0.94, seed: 25 },
    { x: -3.85, z: -4.75, s: 1.05, seed: 35 },
    { x: 3.85, z: -4.75, s: 1.05, seed: 45 },
    { x: -8.65, z: -4.65, s: 0.90, seed: 55 },
    { x: 8.65, z: -4.65, s: 0.90, seed: 65 },
  ].forEach((us) => {
    const urn = createSacredLilyUrn({ scale: us.s, seed: us.seed, withShadow: true });
    urn.position.set(us.x, 0, us.z);
    group.add(urn);
  });

  // 圣坛两侧核心束柱（±3.25）垂挂皇家蓝银霜雪晶圣仪长旗
  const sanctuaryBanners = [];
  [-3.25, 3.25].forEach((bx, bi) => {
    const sb = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.78,
      height: 2.55,
      primaryColor: '#1658eb',
      accentColor: '#e2f0ff',
      emblem: 'crystal',
      pleats: 3,
      foldDepth: 0.065,
      swallowtail: true,
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    sb.position.set(bx, 6.85, -4.92);
    group.add(sb);
    sanctuaryBanners.push({ handle: sb, phase: bi * 1.8 + 0.6 });
  });

  // 中殿大理石砖畔极少许洁白礼仪花瓣微屑（显式覆写为纯雪白/冰蓝，绝无粉红杂色）
  const petalClusters = [];
  const pureWhitePalette = [0xffffff, 0xf4f9ff, 0xe0f2fe, 0xf8fafc];
  const tmpPetalCol = new THREE.Color();
  [
    { x: -2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 71 },
    { x: 2.55, z: -2.05, w: 1.55, d: 0.75, count: 9, seed: 82 },
    { x: -1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 93 },
    { x: 1.65, z: 1.92, w: 1.75, d: 0.68, count: 8, seed: 104 },
  ].forEach((ps) => {
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.68,
      color: 0xffffff,
      y: 0.015,
      seed: ps.seed,
    });
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < ps.count; k++) {
        tmpPetalCol.setHex(pureWhitePalette[(k + ps.seed) % pureWhitePalette.length]);
        pc.mesh.setColorAt(k, tmpPetalCol);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  });

  // R7 低空圣坛与雪瓷圣水钵细碎星尘微光（H.createSunbeamDustMotes）
  const localMotes = [];
  const moteScale = isSoftware ? 0.62 : 1.0;
  [
    { x: 0.0, y: 2.45, z: -3.55, w: 3.8, h: 3.2, d: 2.6, count: 44, seed: 311 },
    { x: 2.55, y: 1.45, z: 2.35, w: 1.8, h: 2.0, d: 1.8, count: 24, seed: 353 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * moteScale),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xe0f2fe, 0xbae6fd, 0xfff3cc, 0x93c5fd],
      size: 18,
      opacity: 0.64,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    localMotes.push(dm);
  });

  // =========================================================================
  // 6. R8 原著剧情 [E] 微交互（2 处，坐标严格避开全部既有交互与出口半径）
  // =========================================================================
  const state = {
    prayerIdx: 0,
    prayerPulse: 0,
    fontIdx: 0,
    fontPulse: 0,
    lastElapsed: 0,
  };

  const interactDefs = [
    {
      id: 'chapel_frost_prayerbook',
      label: '翻开长椅上的《维斯特利亚圣霜祷文》',
      prompt: '按 [E] 翻开长椅上的《维斯特利亚圣霜祷文》',
      x: 4.10,
      z: -1.05,
      radius: 1.50,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = PRAYERBOOK_NOTES[state.prayerIdx % PRAYERBOOK_NOTES.length];
        state.prayerIdx++;
        state.prayerPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.6, x: 3.45, y: 1.55, z: -1.78 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
    {
      id: 'chapel_holy_water_font',
      label: '轻触礼拜堂入口的雪瓷圣水钵',
      prompt: '按 [E] 轻触礼拜堂入口的雪瓷圣水钵',
      x: 2.55,
      z: 1.85,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = HOLY_FONT_NOTES[state.fontIdx % HOLY_FONT_NOTES.length];
        state.fontIdx++;
        state.fontPulse = 1.0;
        heroFont.waterMat.uniforms.uRippleTime.value = state.lastElapsed;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('water');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: 2.55, y: 1.35, z: 2.35 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 5000);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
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
  // 7. 零 GC 实时帧更新
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.55,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };
  const draftEnv = { windStrength: 0.18 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    state.lastElapsed = elapsed;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    // 7a. 柔美泪滴烛焰微颤
    for (let i = 0; i < animatedFlames.length; i++) {
      const f = animatedFlames[i];
      const swayX = Math.sin(elapsed * 8.4 + f.phase) * 0.06;
      const stretchY = 0.90 + 0.18 * Math.sin(elapsed * 10.6 + f.phase * 1.4);
      const pulseW = 0.94 + 0.07 * Math.cos(elapsed * 7.5 + f.phase);
      f.outer.scale.set(f.baseScale * pulseW, f.baseScale * stretchY, f.baseScale * pulseW);
      f.outer.rotation.z = swayX;
      f.core.scale.set(f.baseScale * pulseW, f.baseScale * (0.94 + 0.12 * stretchY), f.baseScale * pulseW);
      const hPulse = 0.88 + 0.14 * Math.sin(elapsed * 9.2 + f.phase);
      f.hMat.opacity = Math.min(0.78, 0.46 * hPulse + indoorEnv.nightFactor * 0.14);
      const hs = f.baseHalo * (0.94 + 0.08 * hPulse);
      f.halo.scale.set(hs, hs, 1);
    }

    // 7b. 香炉袅袅银雾缓慢旋升
    for (let i = 0; i < incenseWisps.length; i++) {
      const w = incenseWisps[i];
      const life = ((elapsed * 0.24 + w.phase * 0.2) % 1.0);
      w.sprite.position.set(
        Math.sin(elapsed * 1.25 + w.phase) * (0.04 + life * 0.12),
        0.33 + life * 0.92,
        Math.cos(elapsed * 0.95 + w.phase) * (0.03 + life * 0.08)
      );
      const sc = 0.14 + life * 0.34;
      w.sprite.scale.set(sc, sc * 1.25, 1);
      w.mat.opacity = Math.sin(life * Math.PI) * 0.24;
    }

    // 7c. 双圣水钵镜面水波与冰莲轻旋
    westFont.waterMat.uniforms.uTime.value = elapsed;
    westFont.lotusGroup.rotation.y = elapsed * 0.18;
    heroFont.waterMat.uniforms.uTime.value = elapsed;
    heroFont.lotusGroup.rotation.y = elapsed * (0.20 + state.fontPulse * 1.4);

    if (state.fontPulse > 0.001) {
      state.fontPulse = Math.max(0, state.fontPulse - safeDt * 0.58);
      const p = Math.sin(state.fontPulse * Math.PI);
      heroFont.waterMat.uniforms.uPulse.value = p;
      heroFont.auraMat.opacity = 0.24 + p * 0.48;
      const sc = 1.05 + p * 0.65;
      heroFont.aura.scale.set(sc, sc * 0.82, 1);
    } else {
      heroFont.waterMat.uniforms.uPulse.value = 0;
      heroFont.auraMat.opacity = 0.22 + 0.05 * Math.sin(elapsed * 1.8);
      heroFont.aura.scale.set(1.05, 0.85, 1);
    }

    // 7d. 祷文谱架交互冰银光晕衰减
    if (state.prayerPulse > 0.001) {
      state.prayerPulse = Math.max(0, state.prayerPulse - safeDt * 0.62);
      const p = Math.sin(state.prayerPulse * Math.PI);
      prayerGlowMat.opacity = p * 0.52;
      const sc = 1.15 + (1.0 - state.prayerPulse) * 0.48;
      prayerGlow.scale.set(sc, sc * 0.86, 1);
    } else if (prayerGlowMat.opacity > 0) {
      prayerGlowMat.opacity = 0;
    }

    // 7e. 圣画灯条、礼仪烛柱、垂旗、花藤、星尘、花瓣与交互光印更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.55, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.85, indoorEnv);
    }
    draftEnv.windStrength = 0.14 + indoorEnv.windStrength * 0.36;
    for (let i = 0; i < sanctuaryBanners.length; i++) {
      sanctuaryBanners[i].handle.update(elapsed + sanctuaryBanners[i].phase, draftEnv);
    }
    for (let i = 0; i < gardenVines.length; i++) {
      gardenVines[i].update(elapsed + i * 0.9, indoorEnv);
    }
    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
