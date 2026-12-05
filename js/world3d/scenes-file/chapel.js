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
})(window);
