(function(global){
'use strict';
/**
 * academy_cloister.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉魔法大学 核心场景 #2：圣阿斯拉 · 哥特教学回廊（七通枢纽）
 *
 * 严格遵循五阶段只增不减 HD-2D 3D 场景精工工艺：
 * - 【阶段 1：精制】56 单位雪白哥特石拱连廊骨架、三层景深中庭雪景、5 扇风格迥异雕花拱门、2 座东西端廊拱、7 处精准传送门
 * - 【阶段 2：再精细化】复合束柱柱础柱头、交叉肋架拱顶、4 张定制程序化 CanvasTexture、8 面蓝银院旗、8 座冬青霜蓝风铃草花箱、8 盏魔导水银壁灯、长凳书卷与 NPC 夏洛特
 * - 【阶段 3：高质量化】9 道平行斜切丁达尔光束与地面发光阳光斑、昼夜天气实时色温联动、暖琥珀壁灯与冰蓝窗光冷暖对比、光尘与中庭飘雪微粒系统、零泄漏 dispose()
 * - 【阶段 4：创意化】4 处原著微交互 + 2 大独创核心亮点（夏洛特赌约公告栏·冰火对决印记双色魔纹阵对撞；光影柱廊风琴步调·全廊脚步联动+连锁华彩乐章）
 * - 【阶段 5：检查】node --check 零语法错误、全资源 tracker 追踪、贴图克隆隔离、导出契约与坐标防冲突自检
 */

const SCENE_META = {
  id: 'academy_cloister',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.8, fov: 36, lookY: 2.3, minX: -18, maxX: 18 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['夏洛特赌约公告栏·冰火对决印记', '光影柱廊风琴步调'],
};

// 8 根对称主石柱 X 坐标（跨距严格 6.5 单位，避开全部 5 扇后壁拱门与 4 个微交互，完美构成八度风琴柱廊）
const PILLAR_XS = [-22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75];
const ALL_PILLAR_XS = [-27.6, ...PILLAR_XS, 27.6];
// 9 个窗跨中线（保证整条 56 单位长廊明暗交替的丁达尔光影节奏首尾贯通且严格对称）
const SUN_BAY_XS = [-25.1, -19.5, -13.0, -6.5, 0.0, 6.5, 13.0, 19.5, 25.1];

/** 安全创建离屏 Canvas（兼容无 DOM 校验环境） */
function createSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 确定性伪随机数生成器（保证程序化纹理每次渲染一致） */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 将自绘 Canvas 安全封装为受 tracker 追踪的 sRGB CanvasTexture */
function canvasToTrackedTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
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

/** 严格克隆共享纹理并配置独立 repeat（遵守贴图克隆铁律） */
function cloneTrackedTex(tracker, origTex, rx, ry) {
  const src = origTex && typeof origTex.clone === 'function' ? origTex : origTex?.map;
  if (!src || typeof src.clone !== 'function') return null;
  const t = src.clone();
  t.wrapS = src.wrapS;
  t.wrapT = src.wrapT;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全可选链挂接 PBR 法线/粗糙度/凹凸通道（绝不污染共享 worldTex，零 NaN） */
function buildPbrChannels(THREE, tracker, worldTex, kind, rx = 1, ry = 1, { normalScale = 0.65, bumpScale = 0.025 } = {}) {
  const out = {};
  const nSrc = worldTex?.normals?.[kind];
  const bSrc = worldTex?.bumps?.[kind];
  const rSrc = worldTex?.roughness?.[kind];
  const cloneChannel = (src) => {
    if (!src || typeof src.clone !== 'function') return null;
    const t = src.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  if (nSrc) {
    const nt = cloneChannel(nSrc);
    if (nt) {
      out.normalMap = nt;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
  } else if (bSrc) {
    const bt = cloneChannel(bSrc);
    if (bt) {
      out.bumpMap = bt;
      out.bumpScale = bumpScale;
    }
  }
  if (rSrc) {
    const rt = cloneChannel(rSrc);
    if (rt) out.roughnessMap = rt;
  }
  return out;
}

/** 构造精确双弧哥特尖拱外轮廓管状肋线（左/右两段三次 Bézier 汇聚于尖拱顶，零 NaN） */
function buildPointedArchHalfCurves(THREE, halfW, rise, zOff = 0) {
  const w = Math.max(0.15, halfW);
  const r = Math.max(0.18, rise);
  const leftCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-w, 0, zOff),
    new THREE.Vector3(-w, r * 0.56, zOff),
    new THREE.Vector3(-w * 0.42, r * 0.92, zOff),
    new THREE.Vector3(0, r, zOff)
  );
  const rightCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(w, 0, zOff),
    new THREE.Vector3(w, r * 0.56, zOff),
    new THREE.Vector3(w * 0.42, r * 0.92, zOff),
    new THREE.Vector3(0, r, zOff)
  );
  return { leftCurve, rightCurve };
}

/** 创建 3D 雕刻四叶花格（Quatrefoil Tracery）：外石环 + 四瓣内尖饰花叶 + 中心镀金花结 */
function buildQuatrefoilUnit(THREE, tracker, radius, tubeR, matStone, matTrim, matAccent) {
  const qg = new THREE.Group();
  const r = Math.max(0.08, radius);
  const tr = Math.max(0.012, tubeR);

  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tr * 1.15, 8, 24)), matStone);
  qg.add(outerRing);

  const foilGeo = tracker.geo(new THREE.TorusGeometry(r * 0.34, tr * 0.68, 7, 16));
  const cuspGeo = tracker.geo(new THREE.OctahedronGeometry(tr * 0.95, 0));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foil = new THREE.Mesh(foilGeo, matTrim);
    foil.position.set(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 0);
    qg.add(foil);

    const aCusp = (k / 4) * Math.PI * 2;
    const cusp = new THREE.Mesh(cuspGeo, matAccent);
    cusp.position.set(Math.cos(aCusp) * r * 0.26, Math.sin(aCusp) * r * 0.26, tr * 0.35);
    qg.add(cusp);
  }

  const centerBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(tr * 1.35, 0)), matAccent);
  centerBoss.position.z = tr * 0.45;
  qg.add(centerBoss);
  return qg;
}

/* ============================================================================
 * 定制程序化高清 CanvasTexture 工坊（共 4 张，均经 tracker.tex 追踪）
 * ============================================================================ */

/** 贴图 1：走廊大理石皇家蓝金几何拼花地砖（512×512，带石脉与深蓝滚边） */
function buildCloisterFloorTex(THREE, tracker) {
  const c = createSafeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeRng(2026041);

  // 雪瓷白底大理石
  ctx.fillStyle = '#e7edf6';
  ctx.fillRect(0, 0, 512, 512);

  // 天然浅冰灰石脉
  for (let i = 0; i < 42; i++) {
    ctx.strokeStyle = `rgba(148, 168, 198, ${0.07 + rng() * 0.1})`;
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    let x = rng() * 512;
    let y = rng() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 95;
      y += (rng() - 0.5) * 85;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 主体菱形雪瓷大理石砖格
  const tile = 64;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const px = gx * tile;
      const py = gy * tile;
      const alt = (gx + gy) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(248, 251, 255, 0.55)' : 'rgba(218, 229, 244, 0.52)';
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.strokeStyle = 'rgba(130, 149, 178, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);

      // 交汇处小皇家蓝菱形嵌石
      ctx.fillStyle = '#1e3a6e';
      ctx.beginPath();
      ctx.moveTo(px, py - 6);
      ctx.lineTo(px + 6, py);
      ctx.lineTo(px, py + 6);
      ctx.lineTo(px - 6, py);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 走廊上下滚边：深皇家蓝大理石镶边 + 双鎏金线
  const drawBorderBand = (yTop, bandH) => {
    ctx.fillStyle = '#1b3568';
    ctx.fillRect(0, yTop, 512, bandH);
    ctx.fillStyle = '#294c8e';
    ctx.fillRect(0, yTop + 6, 512, bandH - 12);
    ctx.fillStyle = '#d9b563';
    ctx.fillRect(0, yTop + 3, 512, 3);
    ctx.fillRect(0, yTop + bandH - 6, 512, 3);
    // 滚边菱形金纹
    ctx.strokeStyle = 'rgba(246, 217, 138, 0.72)';
    ctx.lineWidth = 1.8;
    for (let x = 16; x < 512; x += 32) {
      const cy = yTop + bandH * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, cy - 8);
      ctx.lineTo(x + 10, cy);
      ctx.lineTo(x, cy + 8);
      ctx.lineTo(x - 10, cy);
      ctx.closePath();
      ctx.stroke();
    }
  };
  drawBorderBand(34, 34);
  drawBorderBand(444, 34);

  // 中央主步行道对称星芒纹带
  ctx.strokeStyle = 'rgba(202, 166, 88, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 214);
  ctx.lineTo(512, 214);
  ctx.moveTo(0, 298);
  ctx.lineTo(512, 298);
  ctx.stroke();

  for (let x = 64; x < 512; x += 128) {
    ctx.fillStyle = '#23427d';
    ctx.beginPath();
    ctx.moveTo(x, 224);
    ctx.lineTo(x + 32, 256);
    ctx.lineTo(x, 288);
    ctx.lineTo(x - 32, 256);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 内雪花金星
    ctx.fillStyle = '#f4e4b5';
    ctx.beginPath();
    ctx.arc(x, 256, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: true, rx: 11, ry: 1 });
}

/** 贴图 2：圣阿斯拉皇家蓝银院旗纹章贴图（256×512，星冠 + 雪绒花 + 皇家蓝竖条） */
function buildAcademyBannerTex(THREE, tracker) {
  const c = createSafeCanvas(256, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 皇家深蓝织锦底色
  const bg = ctx.createLinearGradient(0, 0, 256, 512);
  bg.addColorStop(0, '#132857');
  bg.addColorStop(0.5, '#1e4085');
  bg.addColorStop(1, '#0f2148');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // 竖向银白与深蓝丝绒暗条纹
  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = x % 48 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(8,16,40,0.12)';
    ctx.fillRect(x, 0, 12, 512);
  }

  // 左右两侧银白与鎏金滚边
  ctx.fillStyle = '#dce9fa';
  ctx.fillRect(14, 0, 10, 512);
  ctx.fillRect(232, 0, 10, 512);
  ctx.fillStyle = '#e6c36c';
  ctx.fillRect(28, 0, 4, 512);
  ctx.fillRect(224, 0, 4, 512);

  // 顶部与底部金线纹框
  ctx.fillStyle = '#e6c36c';
  ctx.fillRect(14, 18, 228, 6);
  ctx.fillRect(14, 466, 228, 6);

  // 圣阿斯拉盾形徽章底盾
  const cx = 128;
  const cy = 225;
  ctx.fillStyle = '#0f2044';
  ctx.beginPath();
  ctx.moveTo(cx - 66, cy - 76);
  ctx.lineTo(cx + 66, cy - 76);
  ctx.lineTo(cx + 66, cy + 16);
  ctx.quadraticCurveTo(cx + 52, cy + 78, cx, cy + 98);
  ctx.quadraticCurveTo(cx - 52, cy + 78, cx - 66, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2d384';
  ctx.lineWidth = 5;
  ctx.stroke();

  // 上方星冠（三尖皇冠 + 中心星芒）
  ctx.fillStyle = '#f4d57c';
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy - 92);
  ctx.lineTo(cx - 48, cy - 126);
  ctx.lineTo(cx - 20, cy - 106);
  ctx.lineTo(cx, cy - 138);
  ctx.lineTo(cx + 20, cy - 106);
  ctx.lineTo(cx + 48, cy - 126);
  ctx.lineTo(cx + 42, cy - 92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 冠顶冰晶蓝宝石
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(cx, cy - 104, 6, 0, Math.PI * 2);
  ctx.fill();

  // 盾心六瓣雪绒花校徽
  ctx.save();
  ctx.translate(cx, cy + 4);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.fillStyle = i % 2 === 0 ? '#eef7ff' : '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(15, -34, 0, -54);
    ctx.quadraticCurveTo(-15, -34, 0, -8);
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 底部古典拉丁铭文与星饰
  ctx.fillStyle = '#f3d991';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ST. ASRA', cx, 376);
  ctx.fillStyle = '#bfdbfe';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('✦ MAGIA · GLACIES ✦', cx, 404);

  // 下摆雪花菱形连纹
  ctx.strokeStyle = '#dce9fa';
  ctx.lineWidth = 2.4;
  for (let x = 52; x <= 204; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, 428);
    ctx.lineTo(x + 12, 444);
    ctx.lineTo(x, 460);
    ctx.lineTo(x - 12, 444);
    ctx.closePath();
    ctx.stroke();
  }

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 贴图 3：「夏洛特赌约公告栏」木框布告板（512×384，羊皮纸、冰火赌约火漆印、通知与社团海报） */
function buildBulletinBoardTex(THREE, tracker) {
  const c = createSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);

  // 暖棕软木/深绿绒布底板
  ctx.fillStyle = '#473426';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#5c4331';
  ctx.fillRect(14, 14, 484, 356);

  // 软木颗粒纹理
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,235,205,0.06)' : 'rgba(25,14,8,0.11)';
    ctx.fillRect(16 + rng() * 480, 16 + rng() * 352, 2 + rng() * 4, 2 + rng() * 3);
  }

  // 顶部学院黄铜标题牌
  ctx.fillStyle = '#1e3a6e';
  ctx.fillRect(148, 22, 216, 30);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(148, 22, 216, 30);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('圣阿斯拉 · 学院公告栏', 256, 42);

  // 左侧羊皮纸：课程时间与演武通知
  const drawNote = (x, y, w, h, rot, bgHex, headerHex, title, lines) => {
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(15, 10, 6, 0.35)';
    ctx.fillRect(-w * 0.5 + 4, -h * 0.5 + 5, w, h);
    ctx.fillStyle = bgHex;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.strokeStyle = 'rgba(120, 88, 52, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = headerHex;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 0, -h * 0.5 + 14);
    ctx.fillStyle = '#3b2c20';
    ctx.font = '10px serif';
    ctx.textAlign = 'left';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, -w * 0.5 + 8, -h * 0.5 + 36 + idx * 16);
    });
    // 图钉
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -h * 0.5 + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawNote(28, 66, 128, 134, -0.05, '#f6ebd2', '#1d4ed8', '水/冰系课表', [
    '晨课：水系魔导',
    '  安娜·贝尔导师',
    '午课：冰系静室',
    '  艾诺导师(八座)',
    '地点：中央教学廊',
    '切勿迟到！',
  ]);

  drawNote(34, 218, 122, 124, 0.04, '#eef6ff', '#0284c7', '寻猫启事', [
    '特征：蓬松橘猫',
    '常于钟塔晒太阳',
    '爱吃焦糖布丁',
    '线索请交图书馆',
    '悬赏：红茶一壶',
  ]);

  // 右侧：星辰祭社团海报 + 甜品特供单
  drawNote(358, 64, 126, 142, 0.045, '#f3ecff', '#4f46e5', '星穹社招新', [
    '✦ 星辰观测会 ✦',
    '每周五夜 顶层',
    '共赏极光与月相',
    '附赠热红茶点心',
    '欢迎新生报名',
  ]);

  drawNote(354, 224, 130, 118, -0.035, '#fff4e0', '#b45309', '食堂今日限定', [
    '★ 焦糖布丁圣地',
    '双倍焦糖脆壳',
    '巴依香料炖锅',
    '出炉：黄昏五时',
  ]);

  // 正中央视觉焦点：《夏洛特冰火切磋赌约书》大羊皮纸 + 冰火双徽 + 鲜红火漆蜡印
  ctx.save();
  ctx.translate(256, 206);
  ctx.rotate(-0.018);
  ctx.fillStyle = 'rgba(10, 6, 4, 0.45)';
  ctx.fillRect(-86, -124, 178, 256);

  const pg = ctx.createLinearGradient(-88, -128, 88, 128);
  pg.addColorStop(0, '#fbf0d4');
  pg.addColorStop(0.55, '#f3dfa8');
  pg.addColorStop(1, '#e5c682');
  ctx.fillStyle = pg;
  ctx.fillRect(-88, -128, 176, 252);

  // 羊皮纸烧灼金红花边
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 3;
  ctx.strokeRect(-81, -121, 162, 238);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-76, -116, 152, 228);

  // 赌约标题
  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('冰火切磋赌约书', 0, -90);

  // 左右冰火对决微型双徽
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('❄', -44, -39);

  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(44, -46, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f97316';
  ctx.fillText('✦', 44, -39);

  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('VS', 0, -41);

  // 赌约正文横线与手写笔迹
  ctx.fillStyle = '#3f2718';
  ctx.font = '11px serif';
  ctx.fillText('立约人：夏洛特 × 希尔维亚', 0, -6);
  ctx.fillText('场地：结界演武训练场', 0, 14);
  ctx.fillText('赌注：一月食堂焦糖布丁', 0, 34);
  ctx.fillText('「赤焰绝不输于寒冰！」', 0, 56);

  // 鲜红火漆印章（立体高光 + 缎带）
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-10, 92);
  ctx.lineTo(-22, 118);
  ctx.lineTo(-4, 112);
  ctx.lineTo(6, 120);
  ctx.lineTo(14, 92);
  ctx.closePath();
  ctx.fill();

  const sealGrad = ctx.createRadialGradient(-4, 84, 3, 0, 88, 22);
  sealGrad.addColorStop(0, '#f87171');
  sealGrad.addColorStop(0.55, '#dc2626');
  sealGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, 88, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('C', 0, 93);

  // 顶部双红金图钉
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-62, -118, 5, 0, Math.PI * 2);
  ctx.arc(62, -118, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 内框木雕金钉边
  ctx.strokeStyle = '#c8a156';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 360);

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 贴图 4：斜切阳光地面光斑柔边贴图（256×256，打造《八方旅人》通透光影带） */
function buildSunPatchTex(THREE, tracker) {
  const c = createSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // 平行四边形哥特窗格光斑（带窗棂暗格投影！）
  ctx.save();
  ctx.translate(128, 128);
  const gr = ctx.createRadialGradient(0, 0, 12, 0, 0, 118);
  gr.addColorStop(0, 'rgba(255,255,255,0.92)');
  gr.addColorStop(0.58, 'rgba(255,250,235,0.58)');
  gr.addColorStop(0.86, 'rgba(255,244,214,0.16)');
  gr.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = gr;

  // 哥特尖拱斜影外形
  ctx.beginPath();
  ctx.moveTo(-74, 102);
  ctx.lineTo(-42, -56);
  ctx.quadraticCurveTo(-18, -104, 24, -110);
  ctx.quadraticCurveTo(64, -92, 76, -48);
  ctx.lineTo(44, 102);
  ctx.closePath();
  ctx.fill();

  // 精致哥特窗棂斜格暗影（营造绝美 HD-2D 窗光投射细节）
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-16, 105);
  ctx.lineTo(18, -110);
  ctx.moveTo(-64, 34);
  ctx.lineTo(66, 34);
  ctx.moveTo(-54, -28);
  ctx.lineTo(74, -28);
  ctx.stroke();
  ctx.restore();

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/** 辅助生成单个大门门楣专属纹章铭牌 CanvasTexture */
function buildDoorCrestTex(THREE, tracker, { title, sub, bgHex, accentHex, symbol }) {
  const c = createSafeCanvas(256, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 128);

  // 华丽双金/银边框
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 228, 100);

  // 角落星钻
  ctx.fillStyle = accentHex;
  [[20, 20], [236, 20], [20, 108], [236, 108]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.fillText(symbol, 128, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(title, 128, 82);

  ctx.fillStyle = accentHex;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(sub, 128, 104);

  return canvasToTrackedTex(THREE, tracker, c, { repeat: false });
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_academy_cloister';

  // 动态对象与更新句柄集合
  const animFlags = [];
  const wallLamps = [];
  const organRings = [];
  const sunShafts = [];
  const sunPatchMats = [];
  const chandeliers = [];
  const exteriorTrees = [];
  const foliageClusters = [];
  const interactMarkers = [];

  // ==========================================================================
  // 【阶段 1：精制】空间比例、三层景深构图、8 跨哥特石拱连廊骨架与 7 处出口地标
  // ==========================================================================

  // 1.1 共享基础 PBR 材质库（高精石材 ashlar/marble/plaster/iron 法线+粗糙度，安全可选链）
  const porcelainWallTex = cloneTrackedTex(tracker, worldTex?.stoneWall?.('porcelain'), 12, 2.2);
  const darkStoneTex = cloneTrackedTex(tracker, worldTex?.stoneWall?.('dark'), 6, 1.5);
  const floorTex = buildCloisterFloorTex(THREE, tracker);
  const bannerTex = buildAcademyBannerTex(THREE, tracker);
  const bulletinTex = buildBulletinBoardTex(THREE, tracker);
  const sunPatchTex = buildSunPatchTex(THREE, tracker);
  const woodDarkTex = cloneTrackedTex(tracker, worldTex?.woodPlanks?.('dark')?.map, 1, 2);
  const woodWarmTex = cloneTrackedTex(tracker, worldTex?.woodPlanks?.('warm')?.map, 1, 2);

  const matPorcelainWall = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f5fb,
    ...(porcelainWallTex ? { map: porcelainWallTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'ashlar', 12, 2.2, { normalScale: 0.72 }),
    roughness: 0.68,
    metalness: 0.05,
  }));
  const matCarvedStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f0fa,
    ...buildPbrChannels(THREE, tracker, worldTex, 'ashlar', 3.2, 3.2, { normalScale: 0.66 }),
    roughness: 0.58,
    metalness: 0.06,
  }));
  const matTrimStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8eb,
    ...buildPbrChannels(THREE, tracker, worldTex, 'ashlar', 4.5, 2.0, { normalScale: 0.76 }),
    roughness: 0.62,
    metalness: 0.08,
  }));
  const matRoyalSlate = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22365d,
    ...(darkStoneTex ? { map: darkStoneTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'ashlar', 6, 1.5, { normalScale: 0.64 }),
    roughness: 0.54,
    metalness: 0.14,
  }));
  const matGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    ...buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.3 }),
    roughness: 0.28,
    metalness: 0.86,
  }));
  const matIron = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x242c3b,
    ...buildPbrChannels(THREE, tracker, worldTex, 'iron', 2, 2, { normalScale: 0.55 }),
    roughness: 0.44,
    metalness: 0.8,
  }));
  const matSnow = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    ...buildPbrChannels(THREE, tracker, worldTex, 'plaster', 8, 4, { normalScale: 0.28 }),
    roughness: 0.72,
    metalness: 0.03,
  }));
  const matVaultCeiling = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f4,
    ...buildPbrChannels(THREE, tracker, worldTex, 'plaster', 10, 3, { normalScale: 0.48 }),
    roughness: 0.7,
    metalness: 0.05,
  }));

  // 1.2 长廊大理石拼花地面（58 × 9.2，高精大理石法线与微湿粗糙度贴图映出丁达尔光影）
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(floorTex ? { map: floorTex } : {}),
    ...buildPbrChannels(THREE, tracker, worldTex, 'marble', 11, 2.0, { normalScale: 0.46 }),
    roughness: 0.34,
    metalness: 0.12,
  }));
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(58, 9.2)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 0.2);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 两侧精致大理石踢脚台沿
  const curbGeo = tracker.geo(new THREE.BoxGeometry(57.2, 0.22, 0.55));
  const curbBack = new THREE.Mesh(curbGeo, matTrimStone);
  curbBack.position.set(0, 0.11, -3.55);
  curbBack.receiveShadow = true;
  const curbFront = new THREE.Mesh(curbGeo, matTrimStone);
  curbFront.position.set(0, 0.11, 3.65);
  group.add(curbBack, curbFront);

  // 1.3 后壁主体（z = -3.8，56 单位修长雪瓷白灰岩哥特拱墙，分段留出两扇真透景落地中庭尖拱窗洞！）
  // 真透景中庭落地拱窗位于 x = -3.95 和 x = +3.95（窗洞宽 2.1，高 5.9，透出外侧雪松中庭与漫天飘雪）
  const backWallSegments = [
    [-28.8, -5.0],  // 西段（涵括礼堂门、赌约公告栏、东区宿舍门）
    [-2.9, 2.9],    // 中央段（涵括水系魔导教室门）
    [5.0, 28.8],    // 东段（涵括冰系静室门、古典课程钟、星穹图书馆门）
  ];
  backWallSegments.forEach(([x0, x1]) => {
    const segW = x1 - x0;
    const segM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 8.6, 0.52)), matPorcelainWall);
    segM.position.set((x0 + x1) * 0.5, 4.3, -4.05);
    segM.receiveShadow = true;
    group.add(segM);
  });

  // 两扇真透景哥特落地中庭尖拱花窗（精确双弧尖拱 + 3D 雕刻石中挺 + 顶部四叶花格 Quatrefoil Tracery）
  const lancetOuterCurves = buildPointedArchHalfCurves(THREE, 1.06, 1.48, 0);
  const lancetHoodLGeo = tracker.geo(new THREE.TubeGeometry(lancetOuterCurves.leftCurve, 16, 0.135, 8, false));
  const lancetHoodRGeo = tracker.geo(new THREE.TubeGeometry(lancetOuterCurves.rightCurve, 16, 0.135, 8, false));
  const lancetInnerCurves = buildPointedArchHalfCurves(THREE, 0.94, 1.32, 0.04);
  const lancetInnerLGeo = tracker.geo(new THREE.TubeGeometry(lancetInnerCurves.leftCurve, 14, 0.055, 7, false));
  const lancetInnerRGeo = tracker.geo(new THREE.TubeGeometry(lancetInnerCurves.rightCurve, 14, 0.055, 7, false));
  const lancetSubCurves = buildPointedArchHalfCurves(THREE, 0.45, 0.62, 0);
  const lancetSubLGeo = tracker.geo(new THREE.TubeGeometry(lancetSubCurves.leftCurve, 12, 0.044, 6, false));
  const lancetSubRGeo = tracker.geo(new THREE.TubeGeometry(lancetSubCurves.rightCurve, 12, 0.044, 6, false));
  const lancetMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 4.78, 8));
  const lancetMullionCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.072, 0.07),
    new THREE.Vector2(0.088, 0.14),
    new THREE.Vector2(0.055, 0.18),
  ], 8));

  [-3.95, 3.95].forEach((wx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, -3.96);

    const winTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 1.42, 0.52)), matPorcelainWall);
    winTop.position.set(0, 7.89, -0.09);
    const winBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 1.15, 0.56)), matCarvedStone);
    winBot.position.set(0, 0.58, -0.06);
    const winSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.18, 0.72)), matTrimStone);
    winSill.position.set(0, 1.2, 0.04);
    const sillMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.07, 0.62)), matGold);
    sillMolding.position.set(0, 1.1, 0.08);
    wg.add(winTop, winBot, winSill, sillMolding);

    // 左右斜角窗侧柱墩
    [-1.04, 1.04].forEach((jx) => {
      const jamb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 4.75, 8)), matCarvedStone);
      jamb.position.set(jx, 3.58, 0.08);
      wg.add(jamb);
    });

    // 精确双弧尖拱主券 + 内凹尖拱线脚 + 拱顶鎏金尖饰
    const archSpringY = 5.82;
    const hoodL = new THREE.Mesh(lancetHoodLGeo, matCarvedStone);
    const hoodR = new THREE.Mesh(lancetHoodRGeo, matCarvedStone);
    hoodL.position.set(0, archSpringY, 0.06);
    hoodR.position.set(0, archSpringY, 0.06);
    const inL = new THREE.Mesh(lancetInnerLGeo, matTrimStone);
    const inR = new THREE.Mesh(lancetInnerRGeo, matTrimStone);
    inL.position.set(0, archSpringY, 0.06);
    inR.position.set(0, archSpringY, 0.06);
    const apexFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), matGold);
    apexFinial.position.set(0, archSpringY + 1.48, 0.12);
    wg.add(hoodL, hoodR, inL, inR, apexFinial);

    // 3D 雕刻石中挺（中央主中挺 + 两侧细中挺柱头 + 双道横棂）
    const centerMullion = new THREE.Mesh(lancetMullionGeo, matCarvedStone);
    centerMullion.position.set(0, 3.64, 0.0);
    const mulCap = new THREE.Mesh(lancetMullionCapGeo, matTrimStone);
    mulCap.position.set(0, 5.82, 0.0);
    const mullionH1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.09, 0.18)), matTrimStone);
    mullionH1.position.set(0, 3.35, 0.0);
    const mullionH2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.10, 0.20)), matCarvedStone);
    mullionH2.position.set(0, 5.76, 0.0);
    wg.add(centerMullion, mulCap, mullionH1, mullionH2);

    // 双尖拱子券（左右各一，撑起上部四叶花格）
    [-0.49, 0.49].forEach((sx) => {
      const subL = new THREE.Mesh(lancetSubLGeo, matTrimStone);
      const subR = new THREE.Mesh(lancetSubRGeo, matTrimStone);
      subL.position.set(sx, 5.78, 0.01);
      subR.position.set(sx, 5.78, 0.01);
      wg.add(subL, subR);
    });

    // 顶部精雕四叶花格（Quatrefoil Tracery）
    const quatrefoil = buildQuatrefoilUnit(THREE, tracker, 0.34, 0.042, matCarvedStone, matTrimStone, matGold);
    quatrefoil.position.set(0, 6.62, 0.03);
    wg.add(quatrefoil);

    // 窗外微蓝冰霜反光玻璃薄膜（通透可见窗外雪松中庭与飘雪）
    const glassSheen = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(2.06, 5.85)),
      tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      }))
    );
    glassSheen.position.set(0, 4.15, -0.08);
    wg.add(glassSheen);
    group.add(wg);
  });

  // 后壁护墙石板与皇家深蓝嵌石腰线、顶檐
  const dadoBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.0, 1.12, 0.18)), matTrimStone);
  dadoBack.position.set(0, 0.56, -3.72);
  const slateTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.2, 0.22, 0.24)), matRoyalSlate);
  slateTrimBack.position.set(0, 1.18, -3.69);
  const waistRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.2, 0.14, 0.28)), matCarvedStone);
  waistRail.position.set(0, 1.34, -3.67);
  const upperCorniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.6, 0.34, 0.45)), matCarvedStone);
  upperCorniceBack.position.set(0, 7.85, -3.62);
  const goldFriezeBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(57.2, 0.08, 0.32)), matGold);
  goldFriezeBack.position.set(0, 7.64, -3.56);
  group.add(dadoBack, slateTrimBack, waistRail, upperCorniceBack, goldFriezeBack);

  // 1.4 远景雪庭中庭（z = -6 ~ -18，透过后壁高挑中庭尖拱花窗与西端大拱门望见的冰雪世界！）
  const courtyardGroup = new THREE.Group();
  const snowGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(78, 22)), matSnow);
  snowGround.rotation.x = -Math.PI * 0.5;
  snowGround.position.set(0, -0.08, -14.5);
  courtyardGroup.add(snowGround);

  // 远景中庭白石回廊剪影墙（营造深远学院建筑层次，far.js 可按尺寸无损替换）
  const farCloisterWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(68, 7.2, 0.8)), matTrimStone);
  farCloisterWall.position.set(0, 3.6, -22.5);
  courtyardGroup.add(farCloisterWall);

  // 中庭雪松林（6 棵错落摇曳雪松，从西端拱门外与高窗外透出）
  const pinePositions = [
    [-31.2, -1.8, 1.15, 11],
    [-29.5, 4.2, 0.92, 17],
    [-19.2, -9.8, 1.18, 23],
    [-6.2, -11.4, 1.28, 31],
    [7.8, -10.5, 1.22, 43],
    [20.4, -10.0, 1.12, 57],
  ];
  pinePositions.forEach(([px, pz, sc, seed]) => {
    const pine = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed });
    pine.group.position.set(px, -0.08, pz);
    courtyardGroup.add(pine.group);
    exteriorTrees.push(pine);
  });

  // 庭院高精度多层片叶灌木与霜藤（彻底消灭圆球灌木，全采用多层交叉植物叶片卡）
  if (typeof H.createLayeredFoliageCluster === 'function') {
    const courtyardShrubSpecs = [
      { x: -13.5, z: -7.1, w: 2.3, h: 1.35, d: 1.5, style: 'snowPine', seed: 101 },
      { x: -5.4, z: -6.9, w: 2.0, h: 1.15, d: 1.3, style: 'frostBloom', seed: 103 },
      { x: -2.4, z: -7.4, w: 2.2, h: 1.3, d: 1.4, style: 'snowPine', seed: 107 },
      { x: 2.5, z: -7.2, w: 2.1, h: 1.25, d: 1.4, style: 'frostBloom', seed: 109 },
      { x: 5.8, z: -7.0, w: 2.3, h: 1.35, d: 1.5, style: 'snowPine', seed: 113 },
      { x: 13.8, z: -7.2, w: 2.2, h: 1.28, d: 1.4, style: 'snowPine', seed: 127 },
      { x: -28.8, z: -4.2, w: 2.4, h: 1.5, d: 1.6, style: 'snowPine', seed: 131 },
    ];
    courtyardShrubSpecs.forEach((sp) => {
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: sp.style,
        width: sp.w,
        height: sp.h,
        depth: sp.d,
        layers: 7,
        seed: sp.seed,
        color: sp.style === 'frostBloom' ? 0xdbeafe : 0xeaf4ff,
        withShadow: false,
      });
      bush.position.set(sp.x, -0.06, sp.z);
      courtyardGroup.add(bush);
      foliageClusters.push(bush);
    });

    // 落地中庭拱窗外沿垂挂覆霜常春藤（增添自然垂坠与格洛斯特庭院灵气）
    [-5.1, -2.8, 2.8, 5.1].forEach((vx, idx) => {
      const vine = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 1.1,
        height: 2.4,
        depth: 0.35,
        layers: 4,
        seed: 211 + idx * 17,
        color: 0xd6e8f5,
        withShadow: false,
      });
      vine.position.set(vx, 7.1, -4.45);
      courtyardGroup.add(vine);
      foliageClusters.push(vine);
    });
  }

  // 远景中庭冬青矮墙与蓝白雪光雾带（far.js 可按尺寸无损替换）
  const farRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.1, 0.4)), matCarvedStone);
  farRail.position.set(0, 0.5, -8.5);
  courtyardGroup.add(farRail);
  group.add(courtyardGroup);

  // 1.5 西端与东端宏伟哥特端拱门（精确双弧尖拱 + 镀金内券 + 附柱，衔接 academy_gate 与 cafeteria）
  const endArchOuterCurves = buildPointedArchHalfCurves(THREE, 2.38, 2.85, 0);
  const endArchOuterLGeo = tracker.geo(new THREE.TubeGeometry(endArchOuterCurves.leftCurve, 20, 0.22, 10, false));
  const endArchOuterRGeo = tracker.geo(new THREE.TubeGeometry(endArchOuterCurves.rightCurve, 20, 0.22, 10, false));
  const endArchGoldCurves = buildPointedArchHalfCurves(THREE, 2.15, 2.58, 0.06);
  const endArchGoldLGeo = tracker.geo(new THREE.TubeGeometry(endArchGoldCurves.leftCurve, 18, 0.058, 8, false));
  const endArchGoldRGeo = tracker.geo(new THREE.TubeGeometry(endArchGoldCurves.rightCurve, 18, 0.058, 8, false));

  function buildEndPortalArch(xPos, facingDir, { glowColor, glowOpacity, badgeTitle, badgeSub, badgeBg, badgeAccent, badgeSym }) {
    const g = new THREE.Group();
    g.position.set(xPos, 0, 0);

    // 两侧厚重端拱石墩（中间留宽阔 4.6 单位通行拱洞）
    const pierGeo = tracker.geo(new THREE.BoxGeometry(1.15, 8.2, 2.2));
    const pierBack = new THREE.Mesh(pierGeo, matPorcelainWall);
    pierBack.position.set(0, 4.1, -3.25);
    const pierFront = new THREE.Mesh(pierGeo, matPorcelainWall);
    pierFront.position.set(0, 4.1, 3.25);
    g.add(pierBack, pierFront);

    // 端拱上方横梁与双弧哥特尖拱主券
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 2.5, 8.6)), matPorcelainWall);
    lintel.position.set(0, 7.35, 0);
    g.add(lintel);

    const archGroup = new THREE.Group();
    archGroup.position.set(facingDir * 0.45, 4.85, 0);
    archGroup.rotation.y = Math.PI * 0.5;
    const archL = new THREE.Mesh(endArchOuterLGeo, matCarvedStone);
    const archR = new THREE.Mesh(endArchOuterRGeo, matCarvedStone);
    const goldL = new THREE.Mesh(endArchGoldLGeo, matGold);
    const goldR = new THREE.Mesh(endArchGoldRGeo, matGold);
    const endBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), matGold);
    endBoss.position.set(0, 2.85, 0.08);
    archGroup.add(archL, archR, goldL, goldR, endBoss);
    g.add(archGroup);

    // 拱门外溢出氛围柔光幕（西端冷蓝雪庭光 / 东端焦糖布丁琥珀暖香光）
    const veilMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: glowOpacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const veil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 6.2)), veilMat);
    veil.rotation.y = Math.PI * 0.5;
    veil.position.set(-facingDir * 1.15, 3.1, 0);
    g.add(veil);

    // 拱顶内侧指向纹章牌
    const crestTex = buildDoorCrestTex(THREE, tracker, {
      title: badgeTitle,
      sub: badgeSub,
      bgHex: badgeBg,
      accentHex: badgeAccent,
      symbol: badgeSym,
    });
    if (crestTex) {
      const signMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: crestTex,
        emissiveMap: crestTex,
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.28,
        roughness: 0.35,
      }));
      const sign = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 1.05)), signMat);
      sign.rotation.y = facingDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      sign.position.set(facingDir * 0.64, 6.55, 0);
      g.add(sign);
    }

    group.add(g);
    return veilMat;
  }

  const westVeilMat = buildEndPortalArch(-26.8, 1, {
    glowColor: 0x7dd3fc,
    glowOpacity: 0.2,
    badgeTitle: '学院正门雪庭',
    badgeSub: 'ACADEMY GATE',
    badgeBg: '#0f2547',
    badgeAccent: '#7dd3fc',
    badgeSym: '❄',
  });
  const eastVeilMat = buildEndPortalArch(26.8, -1, {
    glowColor: 0xfbbf24,
    glowOpacity: 0.24,
    badgeTitle: '长厅食堂',
    badgeSub: 'CAFETERIA · PUDDING',
    badgeBg: '#3f220d',
    badgeAccent: '#fcd34d',
    badgeSym: '✦',
  });

  // 1.6 后壁 5 扇风格迥异的雕花实木哥特拱门（精确对齐 5 个后排出口！）
  const doorSpecs = [
    {
      x: -18.2,
      width: 2.75,
      height: 4.55,
      doubleLeaf: true,
      woodColor: 0x5c2b22,
      woodTex: woodDarkTex,
      accent: 0xfde68a,
      emissive: 0xd97706,
      title: '皇家星穹礼堂',
      sub: 'AUDITORIUM',
      bgHex: '#3a1a16',
      accentHex: '#fde68a',
      symbol: '♛',
      style: 'ceremonial',
    },
    {
      x: -7.5,
      width: 2.15,
      height: 4.05,
      doubleLeaf: false,
      woodColor: 0x6e4a31,
      woodTex: woodWarmTex,
      accent: 0x93c5fd,
      emissive: 0x3b82f6,
      title: '东区宿舍 312',
      sub: 'EAST DORM',
      bgHex: '#172d54',
      accentHex: '#93c5fd',
      symbol: '☾',
      style: 'dorm',
    },
    {
      x: 0.0,
      width: 2.25,
      height: 4.15,
      doubleLeaf: true,
      woodColor: 0x24406e,
      woodTex: woodDarkTex,
      accent: 0x60a5fa,
      emissive: 0x2563eb,
      title: '水系魔导教室',
      sub: 'WATER MAGIC',
      bgHex: '#0f2957',
      accentHex: '#60a5fa',
      symbol: '◈',
      style: 'water',
    },
    {
      x: 7.5,
      width: 2.15,
      height: 4.05,
      doubleLeaf: false,
      woodColor: 0xb9d6ec,
      woodTex: woodWarmTex,
      accent: 0xa5f3fc,
      emissive: 0x06b6d4,
      title: '冰系八座静室',
      sub: 'ICE SANCTUM',
      bgHex: '#0e324d',
      accentHex: '#a5f3fc',
      symbol: '❄',
      style: 'ice',
    },
    {
      x: 18.2,
      width: 2.75,
      height: 4.55,
      doubleLeaf: true,
      woodColor: 0x3c2345,
      woodTex: woodDarkTex,
      accent: 0xc4b5fd,
      emissive: 0x7c3aed,
      title: '星穹藏书馆',
      sub: 'STAR LIBRARY',
      bgHex: '#25174a',
      accentHex: '#c4b5fd',
      symbol: '✶',
      style: 'library',
    },
  ];

  const doorGlowMats = [];

  doorSpecs.forEach((d) => {
    const dg = new THREE.Group();
    dg.position.set(d.x, 0, -3.72);

    // 凹嵌深色门框与立体哥特石拱券
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.32, d.height + 0.35, 0.44));
    const jL = new THREE.Mesh(jambGeo, matCarvedStone);
    jL.position.set(-d.width * 0.5 - 0.14, (d.height + 0.35) * 0.5, 0.16);
    const jR = jL.clone();
    jR.position.x = d.width * 0.5 + 0.14;
    dg.add(jL, jR);

    // 门阶雪白大理石踏步
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width + 0.8, 0.14, 0.65)), matCarvedStone);
    step.position.set(0, 0.07, 0.32);
    step.receiveShadow = true;
    dg.add(step);

    // 雕花实木门扇（单开/双开）
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: d.woodColor,
      map: d.woodTex,
      roughness: d.style === 'ice' ? 0.32 : 0.62,
      metalness: d.style === 'ice' ? 0.18 : 0.08,
    }));
    const leafBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width, d.height, 0.16)), leafMat);
    leafBody.position.set(0, d.height * 0.5 + 0.05, 0.04);
    dg.add(leafBody);

    // 门面几何雕刻面板与金属门环
    const panelFrameMat = d.style === 'ice' ? tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.32,
      roughness: 0.12,
      clearcoat: 1.0,
    })) : matGold;

    if (d.doubleLeaf) {
      const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, d.height - 0.15, 0.2)), matIron);
      seam.position.set(0, d.height * 0.5 + 0.05, 0.06);
      dg.add(seam);
      [-d.width * 0.24, d.width * 0.24].forEach((ox) => {
        const decTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width * 0.32, 1.35, 0.05)), panelFrameMat);
        decTop.position.set(ox, d.height * 0.68, 0.14);
        const decBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width * 0.32, 1.1, 0.05)), panelFrameMat);
        decBot.position.set(ox, d.height * 0.28, 0.14);
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 16)), matGold);
        ring.position.set(ox * 0.32, 1.75, 0.16);
        dg.add(decTop, decBot, ring);
      });
    } else {
      const dec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width * 0.62, d.height * 0.52, 0.05)), panelFrameMat);
      dec.position.set(0, d.height * 0.55, 0.14);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 16)), matGold);
      ring.position.set(d.width * 0.28, 1.72, 0.16);
      dg.add(dec, ring);
    }

    // 精确双弧哥特尖拱门楣（外石券 + 镀金内线 + 尖拱拱心花结）
    const archR = d.width * 0.56;
    const archRise = archR * 1.12;
    const doorCurves = buildPointedArchHalfCurves(THREE, archR, archRise, 0);
    const doorArchL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(doorCurves.leftCurve, 14, 0.165, 8, false)), matCarvedStone);
    const doorArchR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(doorCurves.rightCurve, 14, 0.165, 8, false)), matCarvedStone);
    doorArchL.position.set(0, d.height - 0.04, 0.18);
    doorArchR.position.set(0, d.height - 0.04, 0.18);
    const doorGoldCurves = buildPointedArchHalfCurves(THREE, archR * 0.86, archRise * 0.88, 0.04);
    const doorGoldL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(doorGoldCurves.leftCurve, 12, 0.036, 6, false)), matGold);
    const doorGoldR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(doorGoldCurves.rightCurve, 12, 0.036, 6, false)), matGold);
    doorGoldL.position.set(0, d.height - 0.04, 0.18);
    doorGoldR.position.set(0, d.height - 0.04, 0.18);
    const doorFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), matGold);
    doorFinial.position.set(0, d.height - 0.04 + archRise, 0.24);
    dg.add(doorArchL, doorArchR, doorGoldL, doorGoldR, doorFinial);

    // 门楣专属发光纹章铭牌
    const crestTex = buildDoorCrestTex(THREE, tracker, d);
    const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: crestTex,
      emissiveMap: crestTex,
      emissive: new THREE.Color(d.emissive),
      emissiveIntensity: 0.42,
      roughness: 0.28,
    }));
    doorGlowMats.push(crestMat);
    const crestPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width * 0.86, 0.78, 0.12)), crestMat);
    crestPlate.position.set(0, d.height + archR + 0.42, 0.24);
    dg.add(crestPlate);

    // 专属风格彩蛋构件：冰系门旁添小型冰晶棱簇；水系门楣嵌流动水波纹光条；礼堂门侧配双金烛台
    if (d.style === 'ice') {
      const icL = H.createCrystalCluster(tracker, { scale: 0.46, color: 0xa5f3fc, emissive: 0x0284c7 });
      icL.group.position.set(-d.width * 0.5 - 0.35, 0.08, 0.32);
      const icR = H.createCrystalCluster(tracker, { scale: 0.42, color: 0xbae6fd, emissive: 0x0284c7 });
      icR.group.position.set(d.width * 0.5 + 0.35, 0.08, 0.32);
      dg.add(icL.group, icR.group);
    } else if (d.style === 'water') {
      const waveGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.75 }));
      doorGlowMats.push(waveGlowMat);
      const waveBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(d.width * 0.92, 0.08, 0.12)), waveGlowMat);
      waveBar.position.set(0, d.height + 0.02, 0.24);
      dg.add(waveBar);
    } else if (d.style === 'ceremonial' || d.style === 'library') {
      [-d.width * 0.5 - 0.36, d.width * 0.5 + 0.36].forEach((sx) => {
        const sconce = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.1, 0.55, 8)), matGold);
        sconce.position.set(sx, 2.85, 0.32);
        const orb = new THREE.Mesh(
          tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)),
          tracker.mat(new THREE.MeshBasicMaterial({ color: d.accent }))
        );
        orb.position.set(sx, 3.22, 0.32);
        dg.add(sconce, orb);
      });
    }

    group.add(dg);
  });

  // 1.7 7 个精确出口传送门（严格遵循 positionOverrides 坐标与颜色，绝不重叠）
  const portalOverrides = {
    academy_gate: { x: -22.6, z: 0.8, spawnX: -20.2, spawnZ: 0.8, color: 0x38bdf8 },
    auditorium: { x: -18.2, z: -1.8, spawnX: -18.2, spawnZ: 0.2, color: 0xfde68a },
    dorm: { x: -7.5, z: -1.8, spawnX: -7.5, spawnZ: 0.2, color: 0x93c5fd },
    water_class: { x: 0.0, z: -1.8, spawnX: 0.0, spawnZ: 0.2, color: 0x60a5fa },
    ice_class: { x: 7.5, z: -1.8, spawnX: 7.5, spawnZ: 0.2, color: 0xa5f3fc },
    library: { x: 18.2, z: -1.8, spawnX: 18.2, spawnZ: 0.2, color: 0xc4b5fd },
    cafeteria: { x: 22.6, z: 0.8, spawnX: 20.2, spawnZ: 0.8, color: 0xfbbf24 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // 黄金开场落脚点：正中落于 [-3.25, +3.25] 前景哥特尖拱洞正中心（x=0.0），避开 x=-3.25 前景簇柱遮挡，正对水系魔导教室双门与中央丁达尔光束，左右对称映出双灯柱、先贤壁龛塑像与雪庭落地尖拱窗
  spawns.default = [0.0, 0.65];

  // ==========================================================================
  // 【阶段 2：再精细化】哥特复合束柱、交叉肋架拱顶、院旗、花箱、壁灯、长凳与 NPC
  // ==========================================================================

  // 2.1 格洛斯特大教堂级·哥特簇柱（中心主柱 + 4 主附柱 + 4 对角细肋柱 + Lathe 柱础/柱头 + 束环）
  // 全 LatheGeometry 严格保证径向半径 > 0 且相邻点不重合（零 NaN）
  const pierPlinthProfile = [
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.54, 0.16),
    new THREE.Vector2(0.49, 0.22),
    new THREE.Vector2(0.46, 0.34),
    new THREE.Vector2(0.42, 0.40),
    new THREE.Vector2(0.45, 0.47),
    new THREE.Vector2(0.36, 0.54),
    new THREE.Vector2(0.39, 0.61),
    new THREE.Vector2(0.31, 0.70),
    new THREE.Vector2(0.28, 0.76),
  ];
  const pierBaseLatheGeo = tracker.geo(new THREE.LatheGeometry(pierPlinthProfile, 8));
  pierBaseLatheGeo.rotateY(Math.PI / 8);

  const pierCapProfile = [
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.33, 0.05),
    new THREE.Vector2(0.29, 0.11),
    new THREE.Vector2(0.35, 0.25),
    new THREE.Vector2(0.45, 0.44),
    new THREE.Vector2(0.52, 0.54),
    new THREE.Vector2(0.49, 0.60),
    new THREE.Vector2(0.56, 0.68),
    new THREE.Vector2(0.56, 0.78),
    new THREE.Vector2(0.42, 0.80),
  ];
  const pierCapLatheGeo = tracker.geo(new THREE.LatheGeometry(pierCapProfile, 8));
  pierCapLatheGeo.rotateY(Math.PI / 8);

  const colonnetteBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.115, 0.15),
    new THREE.Vector2(0.125, 0.21),
    new THREE.Vector2(0.096, 0.28),
  ], 8));
  const colonnetteCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.118, 0.06),
    new THREE.Vector2(0.148, 0.19),
    new THREE.Vector2(0.165, 0.26),
    new THREE.Vector2(0.14, 0.29),
  ], 8));

  const mainShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.265, 5.42, 12));
  const subShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.096, 5.36, 8));
  const diagFilletGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.052, 5.38, 6));
  const annuletBandGeo = tracker.geo(new THREE.TorusGeometry(0.325, 0.036, 7, 16));
  const capGoldBandGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.034, 8, 16));
  const subAnnuletGeo = tracker.geo(new THREE.TorusGeometry(0.106, 0.022, 6, 12));

  function createGothicClusterPillar(x, z, isFront = false) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);

    // 雕刻八角形车旋柱础（Attic 线脚）
    const baseLathe = new THREE.Mesh(pierBaseLatheGeo, matTrimStone);
    baseLathe.receiveShadow = true;
    const shaft = new THREE.Mesh(mainShaftGeo, matCarvedStone);
    shaft.position.y = 3.45;
    shaft.castShadow = !isFront;
    shaft.receiveShadow = true;
    pg.add(baseLathe, shaft);

    // 4 根正交主附柱（配独立微型柱础、中段哥特石环与微型柱头）
    const subOff = 0.235;
    [[subOff, 0], [-subOff, 0], [0, subOff], [0, -subOff]].forEach(([ox, oz]) => {
      const ss = new THREE.Mesh(subShaftGeo, matPorcelainWall);
      ss.position.set(ox, 3.45, oz);
      const sb = new THREE.Mesh(colonnetteBaseGeo, matCarvedStone);
      sb.position.set(ox, 0.54, oz);
      const sc = new THREE.Mesh(colonnetteCapGeo, matCarvedStone);
      sc.position.set(ox, 6.08, oz);
      const sr = new THREE.Mesh(subAnnuletGeo, matTrimStone);
      sr.rotation.x = Math.PI * 0.5;
      sr.position.set(ox, 3.45, oz);
      pg.add(ss, sb, sc, sr);
    });

    // 4 根对角细肋附柱（强化簇柱垂直深阴影线脚）
    const dOff = 0.172;
    [[dOff, dOff], [-dOff, dOff], [dOff, -dOff], [-dOff, -dOff]].forEach(([ox, oz]) => {
      const df = new THREE.Mesh(diagFilletGeo, matTrimStone);
      df.position.set(ox, 3.45, oz);
      pg.add(df);
    });

    // 柱身两道经典哥特簇柱石束环（Annulet Shaft-Rings）
    [2.35, 4.55].forEach((ry) => {
      const ring = new THREE.Mesh(annuletBandGeo, matTrimStone);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      pg.add(ring);
    });

    // Lathe 车旋钟形雕叶柱头 + 鎏金颈环
    const capLathe = new THREE.Mesh(pierCapLatheGeo, matCarvedStone);
    capLathe.position.y = 6.14;
    const goldBand = new THREE.Mesh(capGoldBandGeo, matGold);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = 6.26;
    pg.add(capLathe, goldBand);

    group.add(pg);
    return pg;
  }

  ALL_PILLAR_XS.forEach((px) => {
    createGothicClusterPillar(px, -3.45, false);
    createGothicClusterPillar(px, 3.55, true);
  });

  // 2.2 格洛斯特大教堂级·天花交错 Bézier TubeGeometry 扇形/四分肋拱 + 镀金拱顶结 + 双弧尖拱花格连廊
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.36, 8.8)), matVaultCeiling);
  ceilingSlab.position.set(0, 8.88, 0.05);
  group.add(ceilingSlab);

  // 镀金拱顶结复合构建器（石雕八瓣底座 + 鎏金花环 + 立体星芒拱心石）
  const bossBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 8));
  const bossWreathGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.048, 7, 16));
  const bossStarGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  const subBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.115, 0));

  function createGildedVaultBoss(x, y, z, scale = 1.0) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    const bBase = new THREE.Mesh(bossBaseGeo, matCarvedStone);
    const bWreath = new THREE.Mesh(bossWreathGeo, matGold);
    bWreath.rotation.x = Math.PI * 0.5;
    bWreath.position.y = -0.05;
    const bStar = new THREE.Mesh(bossStarGeo, matGold);
    bStar.position.y = -0.10;
    bg.add(bBase, bWreath, bStar);
    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  // 构建平滑三次 Bézier 肋拱几何体（从柱头垂直升起并优雅汇聚至拱顶，零 NaN）
  function makeBezierVaultRibGeo(p0, p1, archLift, radius, tubSegs = 14) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const c1 = new THREE.Vector3(
      p0.x + dx * 0.14,
      p0.y + dy * 0.78 + archLift,
      p0.z + dz * 0.14
    );
    const c2 = new THREE.Vector3(
      p0.x + dx * 0.60,
      p1.y + archLift * 0.24,
      p0.z + dz * 0.60
    );
    const curve = new THREE.CubicBezierCurve3(p0, c1, c2, p1);
    return tracker.geo(new THREE.TubeGeometry(curve, tubSegs, radius, 6, false));
  }

  const vaultSpringY = 6.86;
  const vaultCrownY = 8.66;
  const zBackPier = -3.45;
  const zFrontPier = 3.55;
  const zVaultMid = 0.05;

  // 共享横向双弧尖拱主肋（每对簇柱跨廊对拱，中央配镀金拱顶结）
  const transHalfBGeo = makeBezierVaultRibGeo(
    new THREE.Vector3(0, vaultSpringY, zBackPier),
    new THREE.Vector3(0, vaultCrownY - 0.06, zVaultMid),
    0.42, 0.115, 14
  );
  const transHalfFGeo = makeBezierVaultRibGeo(
    new THREE.Vector3(0, vaultSpringY, zFrontPier),
    new THREE.Vector3(0, vaultCrownY - 0.06, zVaultMid),
    0.42, 0.115, 14
  );
  // 扇形拱顶喇叭口双道联肋圈（Gloucester Fan Conoid Concentric Ring Arcs）
  function makeFanConoidArcGeo(radius, yHeight, zSign) {
    const pts = [];
    const segs = 10;
    for (let s = 0; s <= segs; s++) {
      const a = -Math.PI * 0.46 + (s / segs) * Math.PI * 0.92;
      pts.push(new THREE.Vector3(
        Math.sin(a) * radius,
        yHeight,
        Math.cos(a) * radius * zSign
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return tracker.geo(new THREE.TubeGeometry(curve, 14, 0.048, 6, false));
  }
  const fanArcInnerBGeo = makeFanConoidArcGeo(1.42, 7.82, 1);
  const fanArcOuterBGeo = makeFanConoidArcGeo(2.38, 8.34, 1);
  const fanArcInnerFGeo = makeFanConoidArcGeo(1.42, 7.82, -1);
  const fanArcOuterFGeo = makeFanConoidArcGeo(2.38, 8.34, -1);

  ALL_PILLAR_XS.forEach((px, pIdx) => {
    const tRibB = new THREE.Mesh(transHalfBGeo, matCarvedStone);
    tRibB.position.x = px;
    const tRibF = new THREE.Mesh(transHalfFGeo, matCarvedStone);
    tRibF.position.x = px;
    group.add(tRibB, tRibF, createGildedVaultBoss(px, vaultCrownY - 0.05, zVaultMid, 0.82));

    // 内部簇柱加装格洛斯特标志性双圈扇形拱联肋（端柱省略外伸半圈防穿端墙）
    if (pIdx > 0 && pIdx < ALL_PILLAR_XS.length - 1) {
      const arcInB = new THREE.Mesh(fanArcInnerBGeo, matTrimStone);
      arcInB.position.set(px, 0, zBackPier);
      const arcOutB = new THREE.Mesh(fanArcOuterBGeo, matTrimStone);
      arcOutB.position.set(px, 0, zBackPier);
      const arcInF = new THREE.Mesh(fanArcInnerFGeo, matTrimStone);
      arcInF.position.set(px, 0, zFrontPier);
      const arcOutF = new THREE.Mesh(fanArcOuterFGeo, matTrimStone);
      arcOutF.position.set(px, 0, zFrontPier);
      group.add(arcInB, arcOutB, arcInF, arcOutF);
    }
  });

  // 纵贯全廊中央主脊肋（带鎏金脊线）
  const ridgeRib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 55.6, 8)), matCarvedStone);
  ridgeRib.rotation.z = Math.PI * 0.5;
  ridgeRib.position.set(0, vaultCrownY - 0.02, zVaultMid);
  const ridgeGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(55.4, 0.04, 0.05)), matGold);
  ridgeGoldLine.position.set(0, vaultCrownY - 0.10, zVaultMid);
  group.add(ridgeRib, ridgeGoldLine);

  // 按跨距缓存每跨（6.5m 标准跨 / 4.85m 端跨）的四分对角肋、扇形分支肋（Tierceron）与双弧尖拱花格几何体
  const bayGeoCache = Object.create(null);
  function getBayArchAndVaultGeos(span) {
    const key = span.toFixed(2);
    if (bayGeoCache[key]) return bayGeoCache[key];
    const half = span * 0.5;
    const zHalf = (zFrontPier - zBackPier) * 0.5; // 3.5

    // 4 根四分对角交叉主肋（从 4 角柱头至跨心拱顶）
    const diagGeos = [
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY, 0), 0.34, 0.092, 14),
    ];

    // 8 根格洛斯特扇形分支肋（Tierceron Ribs：从 4 角柱头呈扇面放射至纵横副拱顶结）
    const tierGeos = [
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, -zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(-half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), 0.38, 0.064, 12),
      makeBezierVaultRibGeo(new THREE.Vector3(half, vaultSpringY, zHalf), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), 0.38, 0.064, 12),
    ];

    // 4 根星形联肋（Lierne Ribs：连接 4 个副拱顶结形成八角星菱形天花网！）
    const liernePts = [
      [new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0), new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56)],
      [new THREE.Vector3(0, vaultCrownY - 0.05, -zHalf * 0.56), new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0)],
      [new THREE.Vector3(half * 0.48, vaultCrownY - 0.02, 0), new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56)],
      [new THREE.Vector3(0, vaultCrownY - 0.05, zHalf * 0.56), new THREE.Vector3(-half * 0.48, vaultCrownY - 0.02, 0)],
    ];
    const lierneGeos = liernePts.map(([a, b]) =>
      tracker.geo(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 4, 0.052, 6, false))
    );

    // 前景双弧尖拱连廊主券 + 双子尖拱 + 顶部花格中挺（全部位于 y = 6.56..8.56，下段 100% 通透零遮挡角色）
    const archHalfSpan = Math.max(1.2, half - 0.24);
    const archRise = 1.88;
    const outerCurves = buildPointedArchHalfCurves(THREE, archHalfSpan, archRise, 0);
    const outerLGeo = tracker.geo(new THREE.TubeGeometry(outerCurves.leftCurve, 18, 0.145, 8, false));
    const outerRGeo = tracker.geo(new THREE.TubeGeometry(outerCurves.rightCurve, 18, 0.145, 8, false));

    const innerCurves = buildPointedArchHalfCurves(THREE, archHalfSpan * 0.94, archRise * 0.91, 0.06);
    const innerLGeo = tracker.geo(new THREE.TubeGeometry(innerCurves.leftCurve, 16, 0.062, 6, false));
    const innerRGeo = tracker.geo(new THREE.TubeGeometry(innerCurves.rightCurve, 16, 0.062, 6, false));

    const subHalf = archHalfSpan * 0.48;
    const subCurves = buildPointedArchHalfCurves(THREE, subHalf, 0.86, 0);
    const subLGeo = tracker.geo(new THREE.TubeGeometry(subCurves.leftCurve, 12, 0.062, 6, false));
    const subRGeo = tracker.geo(new THREE.TubeGeometry(subCurves.rightCurve, 12, 0.062, 6, false));

    const transomGeo = tracker.geo(new THREE.BoxGeometry(span - 0.48, 0.13, 0.28));
    const upperMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 1.05, 8));
    const sideMullionGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 6));
    const railTopGeo = tracker.geo(new THREE.BoxGeometry(span - 0.5, 0.12, 0.46));

    bayGeoCache[key] = {
      half, zHalf, diagGeos, tierGeos, lierneGeos,
      outerLGeo, outerRGeo, innerLGeo, innerRGeo, subLGeo, subRGeo,
      transomGeo, upperMullionGeo, sideMullionGeo, railTopGeo, archHalfSpan, archRise, subHalf,
    };
    return bayGeoCache[key];
  }

  const parapetPanelGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.46, 0.22));
  const parapetFrameRingGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.026, 6, 12));

  for (let i = 0; i < ALL_PILLAR_XS.length - 1; i++) {
    const x0 = ALL_PILLAR_XS[i];
    const x1 = ALL_PILLAR_XS[i + 1];
    const span = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const bg = getBayArchAndVaultGeos(span);

    // A. 本跨格洛斯特扇形/四分肋拱组 + 镀金主副拱顶结
    const vaultBay = new THREE.Group();
    vaultBay.position.set(midX, 0, zVaultMid);
    bg.diagGeos.forEach((dg) => vaultBay.add(new THREE.Mesh(dg, matCarvedStone)));
    bg.tierGeos.forEach((tg) => vaultBay.add(new THREE.Mesh(tg, matTrimStone)));
    bg.lierneGeos.forEach((lg) => vaultBay.add(new THREE.Mesh(lg, matTrimStone)));

    // 中央大型镀金玫瑰拱顶结 + 4 枚副拱顶金结
    vaultBay.add(createGildedVaultBoss(0, vaultCrownY - 0.02, 0, 1.08));
    [
      [-bg.half * 0.48, vaultCrownY - 0.04, 0],
      [bg.half * 0.48, vaultCrownY - 0.04, 0],
      [0, vaultCrownY - 0.06, -bg.zHalf * 0.56],
      [0, vaultCrownY - 0.06, bg.zHalf * 0.56],
    ].forEach(([bx, by, bz]) => {
      const sb = new THREE.Mesh(subBossGeo, matGold);
      sb.position.set(bx, by, bz);
      vaultBay.add(sb);
    });
    group.add(vaultBay);

    // B. 前景双弧哥特尖拱连廊 + 3D 石雕中挺 + 顶部四叶花格（Quatrefoil Tracery，高悬 y = 6.56..8.56，完全不挡人物！）
    const arcadeHead = new THREE.Group();
    arcadeHead.position.set(midX, 6.58, zFrontPier);
    arcadeHead.add(
      new THREE.Mesh(bg.outerLGeo, matCarvedStone),
      new THREE.Mesh(bg.outerRGeo, matCarvedStone),
      new THREE.Mesh(bg.innerLGeo, matTrimStone),
      new THREE.Mesh(bg.innerRGeo, matTrimStone)
    );
    const transBar = new THREE.Mesh(bg.transomGeo, matCarvedStone);
    transBar.position.y = 0.02;
    arcadeHead.add(transBar);

    // 左右双子尖拱 + 中央石雕中挺（悬托四叶花格）
    [-bg.subHalf, bg.subHalf].forEach((sx) => {
      const sL = new THREE.Mesh(bg.subLGeo, matTrimStone);
      const sR = new THREE.Mesh(bg.subRGeo, matTrimStone);
      sL.position.set(sx, 0.04, 0);
      sR.position.set(sx, 0.04, 0);
      const sideM = new THREE.Mesh(bg.sideMullionGeo, matTrimStone);
      sideM.position.set(sx, 0.42, 0);
      arcadeHead.add(sL, sR, sideM);
    });
    const centerM = new THREE.Mesh(bg.upperMullionGeo, matCarvedStone);
    centerM.position.set(0, 0.55, 0);
    const apexFin = new THREE.Mesh(subBossGeo, matGold);
    apexFin.position.set(0, bg.archRise, 0.08);
    arcadeHead.add(centerM, apexFin);

    // 中央大型 3D 四叶花格 + 两侧小型附花格
    const mainQf = buildQuatrefoilUnit(THREE, tracker, 0.34, 0.042, matCarvedStone, matTrimStone, matGold);
    mainQf.position.set(0, 1.18, 0.02);
    arcadeHead.add(mainQf);
    if (span > 5.5) {
      [-1.12, 1.12].forEach((qx) => {
        const sideQf = buildQuatrefoilUnit(THREE, tracker, 0.20, 0.03, matTrimStone, matCarvedStone, matGold);
        sideQf.position.set(qx, 0.72, 0.02);
        arcadeHead.add(sideQf);
      });
    }
    group.add(arcadeHead);

    // C. 前景低矮哥特四叶花格石栏（高度 0.66，角色全身 100% 通透）
    const railTop = new THREE.Mesh(bg.railTopGeo, matCarvedStone);
    railTop.position.set(midX, 0.66, zFrontPier);
    group.add(railTop);

    const panelCount = Math.max(4, Math.floor((span - 0.8) / 0.88));
    for (let b = 0; b < panelCount; b++) {
      const bx = x0 + 0.72 + ((span - 1.44) * b) / Math.max(1, panelCount - 1);
      const pan = new THREE.Mesh(parapetPanelGeo, matTrimStone);
      pan.position.set(bx, 0.35, zFrontPier);
      const qRing = new THREE.Mesh(parapetFrameRingGeo, matCarvedStone);
      qRing.position.set(bx, 0.37, zFrontPier - 0.12);
      const qRingF = qRing.clone();
      qRingF.position.z = zFrontPier + 0.12;
      group.add(pan, qRing, qRingF);
    }
  }

  // 前景顶部连续挑檐与鎏金饰带
  const frontCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.42, 0.65)), matCarvedStone);
  frontCornice.position.set(0, 8.62, 3.65);
  const frontGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.07, 0.56)), matGold);
  frontGoldBand.position.set(0, 8.38, 3.60);
  group.add(frontCornice, frontGoldBand);

  // 2.3 后壁高处彩绘中庭透景哥特花窗（位于公告栏与课程钟上方高段，避开真透景落地拱窗，增强殿堂纵深感）
  const highWindowXs = [-13.0, 13.0];
  const highWindows = [];
  highWindowXs.forEach((wx, idx) => {
    const gw = H.createGothicWindow(tracker, {
      width: 1.9,
      height: 2.2,
      theme: idx === 0 ? 'frost' : 'cobalt',
      shaft: false,
      frameColor: 0xdbe6f4,
    });
    gw.group.position.set(wx, 5.75, -3.7);
    group.add(gw.group);
    highWindows.push(gw);
  });

  // 2.4 8 面皇家蓝银圣阿斯拉院旗（垂挂于 8 根主横拱下，随穿堂风柔和摆动）
  const flagRodGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8));
  const flagFinialGeo = tracker.geo(new THREE.SphereGeometry(0.068, 8, 8));
  const flagClothGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 2.25, 4, 8));
  // 向上平移使旋转轴位于旗杆顶部
  flagClothGeo.translate(0, -1.125, 0);
  const flagMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.58,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  const tasselGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 6));

  PILLAR_XS.forEach((px, idx) => {
    const fg = new THREE.Group();
    fg.position.set(px, 6.82, -1.45);

    const rod = new THREE.Mesh(flagRodGeo, matGold);
    rod.rotation.z = Math.PI * 0.5;
    const finL = new THREE.Mesh(flagFinialGeo, matGold);
    finL.position.x = -0.68;
    const finR = finL.clone();
    finR.position.x = 0.68;
    fg.add(rod, finL, finR);

    const pivot = new THREE.Group();
    const cloth = new THREE.Mesh(flagClothGeo, flagMat);
    pivot.add(cloth);
    // 底部三枚金色穗尾
    [-0.36, 0, 0.36].forEach((tx) => {
      const tas = new THREE.Mesh(tasselGeo, matGold);
      tas.position.set(tx, -2.35, 0);
      pivot.add(tas);
    });
    fg.add(pivot);
    group.add(fg);
    animFlags.push({ pivot, phase: idx * 0.85 });
  });

  // 2.5 8 盏魔导水银壁灯（挂在 8 根后壁主束柱 y = 3.15 处，与「光影柱廊风琴步调」深度联动！）
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.52, 0.42));
  const lampRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.03, 6, 12));
  const lampShadeGeo = tracker.geo(new THREE.CylinderGeometry(0.2, 0.13, 0.46, 6));
  const lampCapGeo = tracker.geo(new THREE.ConeGeometry(0.24, 0.24, 6));
  const lampCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const organRingGeo = tracker.geo(new THREE.RingGeometry(0.55, 0.92, 28));

  PILLAR_XS.forEach((px, idx) => {
    const lg = new THREE.Group();
    lg.position.set(px, 3.15, -2.92);

    const bracket = new THREE.Mesh(bracketGeo, matIron);
    bracket.position.set(0, -0.08, -0.18);
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.46)), matGold);
    arm.position.set(0, 0.14, 0.02);
    const ring = new THREE.Mesh(lampRingGeo, matGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.32, 0.22);
    const cap = new THREE.Mesh(lampCapGeo, matIron);
    cap.position.set(0, 0.56, 0.22);

    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: new THREE.Color(0xffc971),
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.88,
      roughness: 0.14,
    }));
    const shade = new THREE.Mesh(lampShadeGeo, glassMat);
    shade.position.set(0, 0.22, 0.22);

    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8e1 }));
    const core = new THREE.Mesh(lampCoreGeo, coreMat);
    core.position.set(0, 0.22, 0.22);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.24, 0.26);
    halo.scale.set(2.1, 2.1, 1);

    lg.add(bracket, arm, ring, cap, shade, core, halo);
    group.add(lg);

    wallLamps.push({
      index: idx,
      x: px,
      group: lg,
      glassMat,
      coreMat,
      haloMat,
      halo,
      core,
      resonance: 0, // 0..1 风琴步调共鸣激发值
    });

    // 对应柱脚地面的风琴共鸣音符魔法环（平常微光隐约，踏步或乐章模式时璀璨扩散！）
    const oRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const oRing = new THREE.Mesh(organRingGeo, oRingMat);
    oRing.rotation.x = -Math.PI * 0.5;
    oRing.position.set(px, 0.024, -1.05);
    group.add(oRing);

    const innerStarMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerStar = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.24, 0.34, 6)), innerStarMat);
    innerStar.rotation.x = -Math.PI * 0.5;
    innerStar.position.set(px, 0.026, -1.05);
    group.add(innerStar);

    organRings.push({
      x: px,
      ring: oRing,
      ringMat: oRingMat,
      star: innerStar,
      starMat: innerStarMat,
    });
  });

  // 2.6 8 座窗台雕花石质冬青与霜蓝风铃草花箱（彻底消灭圆球灌木，改用交叉叶片丛 + 雕叶枝 + Lathe 风铃花！）
  const planterBoxGeo = tracker.geo(new THREE.BoxGeometry(1.88, 0.54, 0.62));
  const planterPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.98, 0.10, 0.70));
  const planterRimGeo = tracker.geo(new THREE.BoxGeometry(2.04, 0.10, 0.74));
  const soilGeo = tracker.geo(new THREE.BoxGeometry(1.72, 0.12, 0.48));
  // 锯齿状冬青剑叶叶片几何体（非球体！）
  const hollyFrondShape = new THREE.Shape();
  hollyFrondShape.moveTo(0, 0);
  hollyFrondShape.quadraticCurveTo(0.085, 0.09, 0.055, 0.20);
  hollyFrondShape.quadraticCurveTo(0.03, 0.27, 0, 0.32);
  hollyFrondShape.quadraticCurveTo(-0.03, 0.27, -0.055, 0.20);
  hollyFrondShape.quadraticCurveTo(-0.085, 0.09, 0, 0);
  const hollyFrondGeo = tracker.geo(new THREE.ShapeGeometry(hollyFrondShape, 6));
  const berryGeo = tracker.geo(new THREE.SphereGeometry(0.032, 6, 6));
  // 弯曲风铃草花茎 + Lathe 钟形花冠
  const bellStemCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, 0.16, 0.01),
    new THREE.Vector3(0.07, 0.34, 0.02),
    new THREE.Vector3(0.11, 0.40, 0.03)
  );
  const bellStemGeo = tracker.geo(new THREE.TubeGeometry(bellStemCurve, 10, 0.011, 5, false));
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.008, 0.12),
    new THREE.Vector2(0.035, 0.09),
    new THREE.Vector2(0.058, 0.035),
    new THREE.Vector2(0.076, 0.0),
  ], 8));

  const matSoil = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.92 }));
  const matHolly = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x165339, roughness: 0.68, side: THREE.DoubleSide }));
  const matHollyDark = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f3b2a, roughness: 0.74, side: THREE.DoubleSide }));
  const matBerry = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }));
  const matBellBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.26,
    roughness: 0.32,
    side: THREE.DoubleSide,
  }));

  function createWindowPlanter(x, z, seed = 1) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    const rng = makeRng(seed * 7919);

    const plinth = new THREE.Mesh(planterPlinthGeo, matTrimStone);
    plinth.position.y = 0.04;
    const box = new THREE.Mesh(planterBoxGeo, matCarvedStone);
    box.position.y = 0.28;
    const rim = new THREE.Mesh(planterRimGeo, matTrimStone);
    rim.position.y = 0.55;
    const soil = new THREE.Mesh(soilGeo, matSoil);
    soil.position.y = 0.56;
    // 花箱立面精雕哥特四叶浮雕
    [-0.54, 0, 0.54].forEach((px) => {
      const qDec = new THREE.Mesh(parapetFrameRingGeo, matTrimStone);
      qDec.position.set(px, 0.30, -0.32);
      pg.add(qDec);
    });
    // 窗台薄霜雪沿
    const frostStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.055, 0.18)), matSnow);
    frostStrip.position.set(0, 0.62, 0.22);
    pg.add(plinth, box, rim, soil, frostStrip);

    // 立体放射冬青枝叶与浆果簇（全片叶枝条，零圆球！）
    for (let i = 0; i < 6; i++) {
      const lx = -0.66 + (i / 5) * 1.32 + (rng() - 0.5) * 0.08;
      const lz = (rng() - 0.5) * 0.18;
      for (let f = 0; f < 4; f++) {
        const ang = (f / 4) * Math.PI * 2 + rng() * 0.5;
        const frond = new THREE.Mesh(hollyFrondGeo, (i + f) % 2 === 0 ? matHolly : matHollyDark);
        frond.position.set(lx, 0.62, lz);
        frond.rotation.set(0.45 + rng() * 0.32, ang, (rng() - 0.5) * 0.22);
        frond.scale.setScalar(0.85 + rng() * 0.32);
        pg.add(frond);
      }
      if (i % 2 === 0) {
        for (let b = 0; b < 3; b++) {
          const ba = (b / 3) * Math.PI * 2;
          const berry = new THREE.Mesh(berryGeo, matBerry);
          berry.position.set(lx + Math.cos(ba) * 0.045, 0.72 + rng() * 0.06, lz + Math.sin(ba) * 0.045);
          pg.add(berry);
        }
      }
    }

    // 优雅弯曲的霜蓝风铃草垂铃花簇（TubeGeometry 弯茎 + LatheGeometry 钟冠）
    for (let f = 0; f < 4; f++) {
      const fx = -0.54 + f * 0.36 + (rng() - 0.5) * 0.06;
      const fz = (rng() - 0.5) * 0.14;
      const stemGrp = new THREE.Group();
      stemGrp.position.set(fx, 0.62, fz);
      stemGrp.rotation.y = rng() * Math.PI * 2;
      const stem = new THREE.Mesh(bellStemGeo, matHolly);
      const bell = new THREE.Mesh(bellCupGeo, matBellBlue);
      bell.position.set(0.11, 0.31, 0.03);
      bell.rotation.z = -0.25;
      stemGrp.add(stem, bell);
      pg.add(stemGrp);
    }

    group.add(pg);
    return pg;
  }

  // 沿前景窗台排布 8 座花箱（x = -3.6 为微交互③特写窗台霜花花箱，置入南侧窗台沿方便靠近浇水且零穿模）
  const planterCoords = [
    [-19.5, 3.05, 1],
    [-13.0, 3.05, 2],
    [-6.5, 3.05, 3],
    [-3.6, 2.58, 4], // 微交互③特写窗台花箱！
    [6.5, 3.05, 5],
    [13.0, 3.05, 6],
    [19.5, 3.05, 7],
    [24.5, 3.05, 8],
  ];
  const heroPlanter = planterCoords.map(([x, z, s]) => createWindowPlanter(x, z, s))[3];

  // 2.7 4 张古典木制长凳、散落书卷与 4 盏拱顶金铜水晶吊灯
  const benchXs = [-14.8, -4.8, 5.2, 14.8];
  benchXs.forEach((bx, idx) => {
    const bench = H.createWoodenBench(tracker, { scale: 0.96 });
    bench.position.set(bx, 0, -2.72);
    group.add(bench);
    // 在其中两张长凳上放置合上的魔导书与浅蓝丝巾
    if (idx === 1 || idx === 2) {
      const bookMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: idx === 1 ? 0x1e3a8a : 0x7f1d1d,
        roughness: 0.6,
      }));
      const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.06, 0.24)), bookMat);
      book.position.set(bx + 0.42, 0.52, -2.7);
      book.rotation.y = 0.28 * (idx === 1 ? 1 : -1);
      group.add(book);
    }
  });

  // 4 盏拱顶垂坠吊灯（关闭内置 PointLight 以严控总灯数在 6 盏以内，靠发光烛焰+光晕营造璀璨质感）
  [-19.5, -6.5, 6.5, 19.5].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.95, candles: 6, withLight: false });
    ch.group.position.set(cx, 6.15, 0.05);
    group.add(ch.group);
    chandeliers.push(ch);
  });

  // 2.8 定制道具①：夏洛特赌约公告栏（挂于后壁 x = -11.4, z = -3.62）
  const bulletinGroup = new THREE.Group();
  bulletinGroup.position.set(-11.4, 2.35, -3.62);
  const oakFrameMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.65 }));
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 2.02, 0.16)), oakFrameMat);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bulletinTex,
    roughness: 0.68,
    metalness: 0.05,
  }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.44, 1.8)), boardFaceMat);
  boardFace.position.z = 0.09;
  // 公告栏顶部哥特木雕檐帽与双小灯
  const boardCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.88, 0.16, 0.28)), oakFrameMat);
  boardCrown.position.y = 1.06;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.12, 0.24)), oakFrameMat);
  boardLedge.position.y = -1.04;
  // 立体鲜红火漆印章凸点（增强近景立体细节）
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.3, roughness: 0.32 }))
  );
  waxSeal.rotation.x = Math.PI * 0.5;
  waxSeal.position.set(0.0, -0.34, 0.11);
  bulletinGroup.add(boardBack, boardFace, boardCrown, boardLedge, waxSeal);
  group.add(bulletinGroup);

  // 2.9 定制道具②：回廊古典课程钟（挂于后壁 x = 12.6, z = -3.55）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(12.6, 3.65, -3.55);
  const clockBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 2.55, 0.32)), oakFrameMat);
  clockBody.position.y = -0.38;
  const clockCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.92, 0.68, 4)), oakFrameMat);
  clockCrown.rotation.y = Math.PI * 0.25;
  clockCrown.position.y = 1.2;
  const clockDialRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.08, 10, 28)), matGold);
  clockDialRim.position.set(0, 0.22, 0.17);
  const clockDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xfff3d1),
    emissiveIntensity: 0.22,
    roughness: 0.3,
  }));
  const clockDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.66, 28)), clockDialMat);
  clockDial.position.set(0, 0.22, 0.17);

  // 3D 立体表针（时针与分针）
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 0.22, 0.2);
  const hourHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.36, 0.02)), matIron);
  hourHand.position.y = 0.15;
  hourHandPivot.add(hourHand);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 0.22, 0.215);
  const minHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.5, 0.02)), matIron);
  minHand.position.y = 0.22;
  minHandPivot.add(minHand);

  // 下方雕花玻璃柜与实时摆动的黄铜大钟摆
  const pendBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.92, 1.08, 0.12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.85 }))
  );
  pendBox.position.set(0, -1.04, 0.14);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, -0.54, 0.22);
  const pendRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 6)), matGold);
  pendRod.position.y = -0.43;
  const pendDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16)), matGold);
  pendDisc.rotation.x = Math.PI * 0.5;
  pendDisc.position.y = -0.86;
  pendulumPivot.add(pendRod, pendDisc);

  // 钟面声波扩散金环（3 道，触发课程钟交互时由内向外绽放）
  const bellRings = [];
  for (let i = 0; i < 3; i++) {
    const bMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const bMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.82, 32)), bMat);
    bMesh.position.set(0, 0.22, 0.26 + i * 0.02);
    clockGroup.add(bMesh);
    bellRings.push({ mesh: bMesh, mat: bMat, delay: i * 0.22 });
  }

  clockGroup.add(clockBody, clockCrown, clockDialRim, clockDial, hourHandPivot, minHandPivot, pendBox, pendulumPivot);
  group.add(clockGroup);

  // 2.10 定制道具③：风琴柱廊魔导音叉共鸣台（置于 x = 3.8, z = 1.85 靠窗侧旁，留出宽敞走廊中央通道）
  const organStandGroup = new THREE.Group();
  organStandGroup.position.set(3.8, 0, 1.85); // 台座紧邻交互点(3.8, 0.9)南侧，零挡路且伸手可触
  const standBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 0.26, 8)), matCarvedStone);
  standBase.position.y = 0.13;
  const standCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.2, 0.88, 8)), matCarvedStone);
  standCol.position.y = 0.68;
  const standPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.26, 0.14, 8)), matGold);
  standPlate.position.y = 1.15;

  const organCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const organCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), organCrystalMat);
  organCrystal.position.y = 1.58;
  const organOrbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.022, 8, 24)), matGold);
  organOrbitRing.position.y = 1.58;

  const organHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const organHalo = new THREE.Sprite(organHaloMat);
  organHalo.position.y = 1.58;
  organHalo.scale.set(1.5, 1.5, 1);

  organStandGroup.add(standBase, standCol, standPlate, organCrystal, organOrbitRing, organHalo);
  group.add(organStandGroup);

  // ==========================================================================
  // 【阶段 3：高质量化】电影级 PBR 光影、平行丁达尔光柱、昼夜天气联动与微粒系统
  // ==========================================================================

  // 3.1 9 道平行斜切丁达尔体积光束 + 9 块发光平行四边形地面阳光斑（构建标志性 HD-2D 光影节奏）
  const sunPatchGeo = tracker.geo(new THREE.PlaneGeometry(3.85, 5.4));
  SUN_BAY_XS.forEach((sx, idx) => {
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.72,
      botR: 2.15,
      height: 11.4,
      color: 0xfff0d0,
      opacity: 0.19,
    });
    // 从南侧高挑尖拱窗斜切射向走廊地面与后壁下段
    shaft.mesh.position.set(sx + 0.35, 3.85, 1.35);
    shaft.mesh.rotation.set(-0.46, 0, 0.24);
    group.add(shaft.mesh);
    sunShafts.push({ shaft, baseX: sx, phase: idx * 0.6 });

    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: sunPatchTex,
      color: 0xfff3d4,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const patch = new THREE.Mesh(sunPatchGeo, pMat);
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = -0.14;
    patch.position.set(sx - 0.25, 0.018, 0.15);
    group.add(patch);
    sunPatchMats.push({ mat: pMat, mesh: patch, baseX: sx });
  });

  // 3.2 克制优雅的 6 盏分层动态 PointLight（严格位于 4~7 盏性能黄金区间！）
  const westWarmLight = new THREE.PointLight(0xffcb78, 2.2, 22, 1.5);
  westWarmLight.position.set(-11.8, 4.4, 0.2);

  const eastWarmLight = new THREE.PointLight(0xffcb78, 2.2, 22, 1.5);
  eastWarmLight.position.set(11.8, 4.4, 0.2);

  const centerSkyLight = new THREE.PointLight(0xdbeafe, 2.0, 20, 1.5);
  centerSkyLight.position.set(0.0, 4.8, 0.4);

  const cafeteriaWarmLight = new THREE.PointLight(0xf59e0b, 2.8, 16, 1.6);
  cafeteriaWarmLight.position.set(24.4, 3.3, 0.5);

  // 交互专属动态光 1：公告栏冰火对决印记动态光源
  const duelLight = new THREE.PointLight(0xf97316, 0.4, 13, 1.6);
  duelLight.position.set(-11.4, 2.5, -2.0);

  // 交互专属动态光 2：风琴步调追随共振光
  const organPulseLight = new THREE.PointLight(0x38bdf8, 0.35, 12, 1.6);
  organPulseLight.position.set(3.8, 2.6, 0.4);

  group.add(westWarmLight, eastWarmLight, centerSkyLight, cafeteriaWarmLight, duelLight, organPulseLight);

  // 3.3 环境微粒系统 A：阳光带细碎金白尘埃（200 颗缓慢旋浮）
  const dustCount = 200;
  const dustPos = new Float32Array(dustCount * 3);
  const dustMeta = [];
  const dustRng = makeRng(91207);
  for (let i = 0; i < dustCount; i++) {
    const bx = (dustRng() - 0.5) * 50;
    const by = 0.4 + dustRng() * 6.8;
    const bz = -2.8 + dustRng() * 6.0;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustMeta.push({ bx, by, bz, spd: 0.25 + dustRng() * 0.55, ph: dustRng() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5d6,
    size: 0.24,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.4 环境微粒系统 B：窗外中庭缓降细雪（120 颗，衬托廊内暖静与廊外寒冬）
  const snowCount = 120;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowRng = makeRng(44199);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (snowRng() - 0.5) * 64;
    snowPos[i * 3 + 1] = snowRng() * 11;
    snowPos[i * 3 + 2] = -5.5 - snowRng() * 11;
    snowSpeeds[i] = 0.7 + snowRng() * 0.9;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xe8f4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // ==========================================================================
  // 【阶段 4：创意化】4 处原著剧情微交互 + 2 大独创核心 3D 动态视觉亮点
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 创意亮点① 3D 装置：夏洛特赌约公告栏 · 冰火对决双色魔纹阵与对撞粒子流
  // --------------------------------------------------------------------------
  const duelFxGroup = new THREE.Group();
  duelFxGroup.position.set(-11.4, 2.48, -2.55);
  duelFxGroup.visible = false;
  group.add(duelFxGroup);

  // 左侧寒冰六芒晶环（#38bdf8）
  const iceRingGroup = new THREE.Group();
  iceRingGroup.position.set(-0.78, 0, 0.05);
  const iceRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceOuterRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 32)), iceRingMat);
  const iceHex1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.43, 3)), iceRingMat);
  const iceHex2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.43, 3)), iceRingMat);
  iceHex2.rotation.z = Math.PI;
  const iceCoreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.18, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.95 }))
  );
  iceRingGroup.add(iceOuterRing, iceHex1, iceHex2, iceCoreCrystal);
  duelFxGroup.add(iceRingGroup);

  // 右侧赤焰烈阳魔环（#f97316）
  const fireRingGroup = new THREE.Group();
  fireRingGroup.position.set(0.78, 0, 0.05);
  const fireRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireOuterRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 32)), fireRingMat);
  const fireOct1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.35, 0.44, 4)), fireRingMat);
  const fireOct2 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.35, 0.44, 4)), fireRingMat);
  fireOct2.rotation.z = Math.PI * 0.25;
  const fireCoreSun = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.18, 1)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 }))
  );
  fireRingGroup.add(fireOuterRing, fireOct1, fireOct2, fireCoreSun);
  duelFxGroup.add(fireRingGroup);

  // 中央冰火对撞交锋白金耀斑
  const clashHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clashHalo = new THREE.Sprite(clashHaloMat);
  clashHalo.scale.set(2.4, 2.4, 1);
  duelFxGroup.add(clashHalo);

  // 冰晶与火星双色对撞粒子流（80 颗顶点着色）
  const duelPartCount = 80;
  const duelPartPos = new Float32Array(duelPartCount * 3);
  const duelPartCol = new Float32Array(duelPartCount * 3);
  const duelPartVel = [];
  const colIce = new THREE.Color(0x38bdf8);
  const colFire = new THREE.Color(0xf97316);
  const duelRng = makeRng(5521);

  function resetDuelParticle(i) {
    const isIce = i < duelPartCount * 0.5;
    const c = isIce ? colIce : colFire;
    duelPartCol[i * 3] = c.r;
    duelPartCol[i * 3 + 1] = c.g;
    duelPartCol[i * 3 + 2] = c.b;
    const startX = isIce ? -0.78 + (duelRng() - 0.5) * 0.25 : 0.78 + (duelRng() - 0.5) * 0.25;
    duelPartPos[i * 3] = startX;
    duelPartPos[i * 3 + 1] = (duelRng() - 0.5) * 0.65;
    duelPartPos[i * 3 + 2] = (duelRng() - 0.5) * 0.22;
    duelPartVel[i] = {
      vx: (isIce ? 1 : -1) * (1.2 + duelRng() * 1.9),
      vy: (duelRng() - 0.5) * 1.6,
      vz: (duelRng() - 0.5) * 0.9,
      life: duelRng() * 0.9,
      maxLife: 0.65 + duelRng() * 0.75,
    };
  }
  for (let i = 0; i < duelPartCount; i++) resetDuelParticle(i);

  const duelPartGeo = tracker.geo(new THREE.BufferGeometry());
  duelPartGeo.setAttribute('position', new THREE.BufferAttribute(duelPartPos, 3));
  duelPartGeo.setAttribute('color', new THREE.BufferAttribute(duelPartCol, 3));
  const duelPartMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duelParticles = new THREE.Points(duelPartGeo, duelPartMat);
  duelFxGroup.add(duelParticles);

  let duelActiveTimer = 0;
  let duelInspectCount = 0;

  // --------------------------------------------------------------------------
  // 创意亮点② 3D 装置：光影柱廊风琴步调（全廊脚步联动 + 光羽上升粒子池 + 连锁乐章波）
  // --------------------------------------------------------------------------
  const featherCount = 72;
  const featherPos = new Float32Array(featherCount * 3);
  const featherData = [];
  for (let i = 0; i < featherCount; i++) {
    featherPos[i * 3] = 0;
    featherPos[i * 3 + 1] = -20; // 休眠隐藏在地下
    featherPos[i * 3 + 2] = 0;
    featherData.push({ active: false, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.4 });
  }
  const featherGeo = tracker.geo(new THREE.BufferGeometry());
  featherGeo.setAttribute('position', new THREE.BufferAttribute(featherPos, 3));
  const featherMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    size: 0.36,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const featherPoints = new THREE.Points(featherGeo, featherMat);
  group.add(featherPoints);

  let featherCursor = 0;
  function spawnOrganFeathers(pillarX, burst = 9) {
    for (let k = 0; k < burst; k++) {
      const fd = featherData[featherCursor];
      featherCursor = (featherCursor + 1) % featherCount;
      const ang = (k / burst) * Math.PI * 2 + Math.random() * 0.5;
      const rad = 0.25 + Math.random() * 0.65;
      fd.active = true;
      fd.x = pillarX + Math.cos(ang) * rad;
      fd.y = 0.2 + Math.random() * 0.4;
      fd.z = -1.05 + Math.sin(ang) * rad;
      fd.vx = Math.cos(ang) * 0.25;
      fd.vy = 1.65 + Math.random() * 1.4;
      fd.vz = Math.sin(ang) * 0.25;
      fd.life = 0;
      fd.maxLife = 1.15 + Math.random() * 0.75;
    }
  }

  let organMode = false;
  let organWaveTimer = -1; // >=0 时执行从左到右 8 跨逐一点亮连锁波
  let organWaveStep = 0;
  let lastFootPillarIdx = -1;
  let lastChimeTime = -10;
  let organTargetLightX = 3.8;

  // --------------------------------------------------------------------------
  // 微交互③ 3D 装置：寒冬窗台盆栽 · 温水绽放 3D 冰蓝霜花 + 水汽星尘
  // --------------------------------------------------------------------------
  // 在特写窗台花箱旁放一只白瓷小水壶
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(0.84, 0.62, -0.05);
  const matPorcelainKettle = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 }));
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)), matPorcelainKettle);
  kettleBody.scale.set(1.0, 0.85, 1.0);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.04, 0.22, 6)), matPorcelainKettle);
  kettleSpout.position.set(-0.14, 0.04, 0);
  kettleSpout.rotation.z = 0.9;
  kettleGroup.add(kettleBody, kettleSpout);
  heroPlanter.add(kettleGroup);

  // 7 朵可动态绽放的 3D 冰蓝霜花（六瓣水晶花瓣 + 鎏金花蕊）
  const frostBlooms = [];
  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.21, 5));
  const petalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.045, 8, 8));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

  const bloomSpots = [
    [-0.64, 0.96, 0.06],
    [-0.42, 1.04, -0.08],
    [-0.2, 0.98, 0.1],
    [0.02, 1.08, -0.04],
    [0.24, 1.01, 0.09],
    [0.46, 1.05, -0.07],
    [0.64, 0.95, 0.05],
  ];
  bloomSpots.forEach(([bx, by, bz], idx) => {
    const fl = new THREE.Group();
    fl.position.set(bx, by, bz);
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, petalMat);
      pet.position.set(Math.cos(a) * 0.09, 0.02, Math.sin(a) * 0.09);
      pet.rotation.z = -Math.cos(a) * 1.15;
      pet.rotation.x = Math.sin(a) * 1.15;
      fl.add(pet);
    }
    const core = new THREE.Mesh(stamenGeo, stamenMat);
    core.position.y = 0.04;
    fl.add(core);
    fl.scale.setScalar(0.14); // 常态含苞待放
    heroPlanter.add(fl);
    frostBlooms.push({ group: fl, baseY: by, phase: idx * 0.7 });
  });

  // 浇水蒸汽与淡蓝花瓣星尘粒子（48 颗）
  const steamCount = 48;
  const steamPos = new Float32Array(steamCount * 3);
  const steamMeta = [];
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = -3.6;
    steamPos[i * 3 + 1] = -15;
    steamPos[i * 3 + 2] = 2.58;
    steamMeta.push({ x: -3.6, y: -15, z: 2.58, vx: 0, vy: 0, vz: 0, life: 99, maxLife: 1.8 });
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xdbeafe,
    size: 0.32,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  group.add(steamPoints);

  let bloomProgress = 0;
  let bloomHoldTimer = 0;
  let waterCount = 0;

  function triggerPlanterBloom() {
    bloomHoldTimer = 10.0;
    for (let i = 0; i < steamCount; i++) {
      const sm = steamMeta[i];
      sm.x = -3.6 + (Math.random() - 0.5) * 1.65;
      sm.y = 0.82 + Math.random() * 0.25;
      sm.z = 2.58 + (Math.random() - 0.5) * 0.45;
      sm.vx = (Math.random() - 0.5) * 0.45;
      sm.vy = 0.75 + Math.random() * 1.1;
      sm.vz = (Math.random() - 0.5) * 0.35;
      sm.life = 0;
      sm.maxLife = 1.4 + Math.random() * 1.1;
    }
  }

  // --------------------------------------------------------------------------
  // 微交互④ 状态：回廊古典课程钟摆速激发与声波扩散
  // --------------------------------------------------------------------------
  let clockRingTimer = 0;
  let clockCheckCount = 0;

  // --------------------------------------------------------------------------
  // 统一注册 4 处原著微交互（每处均配置 H.createFloorMarker 地面呼吸印记！）
  // --------------------------------------------------------------------------
  const interactables = [
    {
      id: 'charlotte_duel_board',
      label: '检视「夏洛特赌约公告栏」',
      prompt: '按 [E] 检视夏洛特赌约公告栏 · 唤醒冰火印记',
      x: -11.4,
      z: -1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        duelInspectCount++;
        duelActiveTimer = 9.0;
        duelFxGroup.visible = true;
        for (let i = 0; i < duelPartCount; i++) resetDuelParticle(i);
        playSfx('magic');
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xf97316, intensity: 6.5, x: -11.4, y: 3.0, z: -2.0 });

        const lines = [
          '【夏洛特的冰火赌约书】火漆印记骤然共鸣，寒冰六芒环与赤焰魔环在半空交锋迸溅！「赌注：一个月食堂焦糖布丁——维斯特利亚，不许放水！」',
          '赌约书角落留着夏洛特工整却略显急躁的附注：「上次演武场不算！这次我练成了三重赤焰连环，一定要让你记住本小姐的名字！」',
          '公告栏侧角还贴着艾诺导师的清瘦批注：「演武场切磋请注意结界耐久度。另：赌注布丁可分导师一份。」',
        ];
        notify(lines[(duelInspectCount - 1) % lines.length], 4600);
      },
    },
    {
      id: 'cloister_organ_rhythm',
      label: '奏响「光影柱廊风琴步调」',
      prompt: '按 [E] 启动/切换光影柱廊风琴共鸣乐章',
      x: 3.8,
      z: 0.9,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        organMode = !organMode;
        if (organMode) {
          organWaveTimer = 0;
          organWaveStep = 0;
          playSfx('organ');
          playSfx('chime');
          triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.5, x: 3.8, y: 3.4, z: 0.9 });
          notify('【光影柱廊风琴 · 开启】八盏魔导壁灯依次跃亮如水晶琴键！此刻沿回廊漫步经过每根石柱，脚步都将奏响光影风琴乐音！', 4800);
        } else {
          playSfx('chime');
          notify('【光影柱廊风琴 · 静谧】回廊重归沉静，只余踏过石柱时柔和轻漾的冰蓝微光。', 3600);
        }
      },
    },
    {
      id: 'winter_planter_bloom',
      label: '给冬青霜蓝风铃草浇灌温水',
      prompt: '按 [E] 浇灌温水 · 令窗台霜花绽放',
      x: -3.6,
      z: 1.6,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        waterCount++;
        triggerPlanterBloom();
        playSfx('water');
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.4, x: -3.6, y: 1.5, z: 2.2 });
        const lines = [
          '温水倾入覆霜的冬青花箱，细白水汽氤氲升腾——七朵晶莹剔透的冰蓝霜花瞬间舒展绽放，空气里漫开清甜冷香。',
          '霜蓝风铃草的花瓣沾着温润露珠轻轻摇曳，仿佛在回应维斯特利亚家冰系魔力的温柔抚触。',
          '「到了异世界就要悠闲地生活呀……」给窗台花朵浇完温水，连寒冬回廊都变得格外惬意。',
        ];
        notify(lines[(waterCount - 1) % lines.length], 4200);
      },
    },
    {
      id: 'cloister_course_clock',
      label: '仰望回廊古典课程钟',
      prompt: '按 [E] 确认下节冰系课时间',
      x: 12.6,
      z: -1.6,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        clockCheckCount++;
        clockRingTimer = 4.2;
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 12.6, y: 3.6, z: -2.6 });
        const lines = [
          '【铛——】黄铜大钟摆清越回荡，金色钟波层层荡开。距离艾诺导师的冰系小课还有一刻钟——静室仅有八个座位，切勿迟到！',
          '钟面指针稳稳指向下一堂课刻：先去冰系八座静室听艾诺导师讲授冰晶构型，下课后正好去东端食堂抢焦糖布丁。',
        ];
        notify(lines[(clockCheckCount - 1) % lines.length], 4400);
      },
    },
  ];

  // 为所有微交互在地面放置 H.createFloorMarker 呼吸金光印记
  interactables.forEach((inter) => {
    const mk = H.createFloorMarker(tracker, { color: 0xfde68a, radius: 0.62, isPortal: false });
    mk.group.position.set(inter.x, 0, inter.z);
    group.add(mk.group);
    interactMarkers.push(mk);
  });

  // 4.5 原著 NPC 彩蛋：夏洛特（傲娇赤焰宿敌兼好友，守在赌约公告栏旁）
  const npcs = [
    {
      spriteId: 'charlotte',
      name: '夏洛特',
      x: -12.6,
      z: -0.6,
      facing: 1,
      height: 2.38,
      greeting: '哼，维斯特利亚，可别忘了公告栏上的冰火之约——下一次演武场切磋，我的赤焰绝对不会输给你的寒冰！',
    },
  ];

  // 辅助色彩对象（零帧内 GC 分配）
  const tmpColShaft = new THREE.Color();
  const tmpColLamp = new THREE.Color();
  const colWhite = new THREE.Color(0xffffff);
  const colDawnShaft = new THREE.Color(0xfff4d6);
  const colDuskShaft = new THREE.Color(0xffad66);
  const colNightShaft = new THREE.Color(0x7dd3fc);
  const colAmberLamp = new THREE.Color(0xffc971);
  const colOrganCyan = new THREE.Color(0x38bdf8);

  // ==========================================================================
  // 实时驱动循环 update(dt, elapsed, env)
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const clampDt = Math.min(dt || 0.016, 0.06);
    const sunF = env.sunFactor ?? 1.0;
    const duskF = env.duskFactor ?? 0.0;
    const nightF = env.nightFactor ?? 0.0;
    const rain = env.rainIntensity ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0.0;
    const playerX = env.playerX;

    // 1. 传送门与微交互地面印记呼吸旋转
    for (let i = 0; i < portalMarkers.length; i++) portalMarkers[i].update(elapsed);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);

    // 2. 窗外雪松、庭院片叶灌木微风摇曳 & 高处哥特彩窗呼吸联动
    for (let i = 0; i < exteriorTrees.length; i++) exteriorTrees[i].update(elapsed, env);
    for (let i = 0; i < foliageClusters.length; i++) foliageClusters[i].update(elapsed, env);
    for (let i = 0; i < highWindows.length; i++) highWindows[i].update(elapsed, env);
    for (let i = 0; i < chandeliers.length; i++) chandeliers[i].update(elapsed);

    // 3. 8 面皇家蓝银圣阿斯拉院旗随穿堂微风轻轻摆动
    const swayAmp = 0.045 + wind * 0.14;
    for (let i = 0; i < animFlags.length; i++) {
      const f = animFlags[i];
      f.pivot.rotation.x = Math.sin(elapsed * (1.45 + wind * 1.4) + f.phase) * swayAmp + 0.03;
      f.pivot.rotation.z = Math.cos(elapsed * 1.1 + f.phase * 1.3) * swayAmp * 0.35;
    }

    // 4. 平行丁达尔阳光光束 + 地面斜切阳光斑：实时昼夜色温 & 天气衰减联动
    const weatherAtten = Math.max(0.28, 1.0 - rain * 0.42 - fog * 0.48);
    if (duskF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colDuskShaft, Math.min(1, duskF));
    } else if (nightF > 0.35) {
      tmpColShaft.copy(colDawnShaft).lerp(colNightShaft, Math.min(1, nightF));
    } else {
      tmpColShaft.copy(colDawnShaft);
    }
    const shaftOp = (0.14 + sunF * 0.11 + duskF * 0.12 + nightF * 0.065) * weatherAtten + flash * 0.24;
    const patchOp = (0.24 + sunF * 0.28 + duskF * 0.3 + nightF * 0.14) * weatherAtten + flash * 0.3;
    const duskShiftX = duskF * 0.95 - sunF * 0.25;

    for (let i = 0; i < sunShafts.length; i++) {
      const item = sunShafts[i];
      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.9 + item.phase);
      item.shaft.setState(tmpColShaft, shaftOp * breathe, elapsed);
      item.shaft.mesh.rotation.z = 0.22 + duskF * 0.18;
      const pm = sunPatchMats[i];
      pm.mat.color.copy(tmpColShaft);
      pm.mat.opacity = patchOp * breathe;
      pm.mesh.position.x = pm.baseX + duskShiftX;
    }

    // 东西端出口柔光膜与 5 扇大门发光门楣随昼夜呼吸
    westVeilMat.opacity = (0.14 + sunF * 0.1 + nightF * 0.08 + flash * 0.18) * weatherAtten;
    eastVeilMat.opacity = 0.18 + duskF * 0.12 + nightF * 0.14 + Math.sin(elapsed * 2.2) * 0.025;
    for (let i = 0; i < doorGlowMats.length; i++) {
      const dm = doorGlowMats[i];
      if ('emissiveIntensity' in dm) {
        dm.emissiveIntensity = 0.34 + duskF * 0.25 + nightF * 0.45 + Math.sin(elapsed * 1.8 + i) * 0.06;
      } else {
        dm.opacity = 0.62 + Math.sin(elapsed * 2.6 + i) * 0.18;
      }
    }

    // 5. 核心亮点②：光影柱廊风琴步调（连锁华彩波 + 实时监听 env.playerX 脚步共鸣！）
    if (organWaveTimer >= 0) {
      organWaveTimer += clampDt;
      const targetStep = Math.floor(organWaveTimer / 0.15);
      while (organWaveStep <= targetStep && organWaveStep < wallLamps.length) {
        wallLamps[organWaveStep].resonance = 1.0;
        spawnOrganFeathers(wallLamps[organWaveStep].x, 10);
        organTargetLightX = wallLamps[organWaveStep].x;
        organWaveStep++;
      }
      if (organWaveStep >= wallLamps.length) {
        organWaveTimer = -1;
      }
    }

    // 实时监听玩家脚步 X 坐标，踏入任意主石柱区间即唤醒该柱风琴灯与光羽！
    if (typeof playerX === 'number' && Number.isFinite(playerX)) {
      let nearIdx = -1;
      for (let i = 0; i < PILLAR_XS.length; i++) {
        if (Math.abs(playerX - PILLAR_XS[i]) < 1.55) {
          nearIdx = i;
          break;
        }
      }
      if (nearIdx !== -1 && nearIdx !== lastFootPillarIdx) {
        lastFootPillarIdx = nearIdx;
        wallLamps[nearIdx].resonance = 1.0;
        spawnOrganFeathers(PILLAR_XS[nearIdx], organMode ? 10 : 5);
        organTargetLightX = PILLAR_XS[nearIdx];
        if (organMode && elapsed - lastChimeTime > 0.42 && typeof ctx.playSfx === 'function') {
          lastChimeTime = elapsed;
          ctx.playSfx('chime');
        }
      } else if (nearIdx === -1) {
        lastFootPillarIdx = -1;
      }
    }

    // 8 盏魔导水银壁灯昼夜冷暖对比 + 风琴共鸣色彩渐变
    const baseLampLv = 0.34 + duskF * 0.72 + nightF * 1.12 + fog * 0.35;
    let maxRes = 0;
    for (let i = 0; i < wallLamps.length; i++) {
      const wl = wallLamps[i];
      if (wl.resonance > 0) {
        wl.resonance = Math.max(0, wl.resonance - clampDt * (organMode ? 0.52 : 0.78));
      }
      if (wl.resonance > maxRes) maxRes = wl.resonance;

      const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + i * 1.9);
      tmpColLamp.copy(colAmberLamp).lerp(colOrganCyan, wl.resonance * 0.85);
      wl.glassMat.emissive.copy(tmpColLamp);
      wl.glassMat.emissiveIntensity = (baseLampLv * 1.85 + wl.resonance * 2.4) * flicker;
      wl.coreMat.color.copy(tmpColLamp).lerp(colWhite, 0.45);
      wl.core.rotation.y = elapsed * (1.2 + wl.resonance * 4.5) + i;

      wl.haloMat.color.copy(tmpColLamp);
      wl.haloMat.opacity = Math.min(0.95, (baseLampLv * 0.46 + wl.resonance * 0.52) * flicker);
      const hScale = 1.95 + wl.resonance * 1.45;
      wl.halo.scale.set(hScale, hScale, 1);

      // 柱脚风琴共鸣音符环缩放与光韵
      const or = organRings[i];
      const idleRingOp = organMode ? (0.18 + 0.08 * Math.sin(elapsed * 2.5 + i * 0.7)) : 0.05;
      or.ringMat.opacity = Math.min(0.92, idleRingOp + wl.resonance * 0.78);
      or.ring.scale.setScalar(1.0 + wl.resonance * 0.65);
      or.ring.rotation.z = elapsed * (0.4 + wl.resonance * 1.8) + i;
      or.starMat.opacity = Math.min(0.95, idleRingOp * 0.7 + wl.resonance * 0.82);
      or.star.rotation.z = -elapsed * (0.9 + wl.resonance * 2.5);
      or.star.scale.setScalar(1.0 + wl.resonance * 0.55);
    }

    // 共鸣台水晶动画与追随共振点光更新
    organCrystal.position.y = 1.58 + Math.sin(elapsed * (organMode ? 4.2 : 2.1)) * 0.09;
    organCrystal.rotation.y = elapsed * (organMode ? 2.6 : 0.9);
    organOrbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4) * 0.25;
    organOrbitRing.rotation.y = -elapsed * (organMode ? 2.2 : 0.7);
    organCrystalMat.emissiveIntensity = organMode ? (1.45 + 0.35 * Math.sin(elapsed * 5)) : 0.65;
    organHaloMat.opacity = organMode ? 0.82 : 0.42;

    organPulseLight.position.x += (organTargetLightX - organPulseLight.position.x) * Math.min(1, clampDt * 7.0);
    organPulseLight.intensity = (organMode ? 1.4 : 0.25) + maxRes * 4.2;

    // 更新风琴光羽上升粒子池
    let anyFeather = false;
    for (let i = 0; i < featherCount; i++) {
      const fd = featherData[i];
      if (!fd.active) continue;
      anyFeather = true;
      fd.life += clampDt;
      if (fd.life >= fd.maxLife) {
        fd.active = false;
        featherPos[i * 3 + 1] = -20;
      } else {
        fd.x += (fd.vx + Math.sin(elapsed * 5 + i) * 0.32) * clampDt;
        fd.y += fd.vy * clampDt;
        fd.z += fd.vz * clampDt;
        featherPos[i * 3] = fd.x;
        featherPos[i * 3 + 1] = fd.y;
        featherPos[i * 3 + 2] = fd.z;
      }
    }
    if (anyFeather) featherGeo.attributes.position.needsUpdate = true;

    // 6. 分层全局点光昼夜动态调光
    const warmInt = 1.15 + duskF * 1.65 + nightF * 2.15;
    westWarmLight.intensity = warmInt;
    eastWarmLight.intensity = warmInt;
    centerSkyLight.color.setHex(duskF > 0.4 ? 0xffd29d : nightF > 0.4 ? 0x93c5fd : 0xeef6ff);
    centerSkyLight.intensity = 1.55 + sunF * 0.75 + flash * 2.4;
    cafeteriaWarmLight.intensity = 2.4 + duskF * 0.9 + nightF * 1.2 + Math.sin(elapsed * 4.1) * 0.2;

    // 7. 核心亮点①动画：夏洛特赌约公告栏 · 冰火对决双色魔纹阵与粒子流
    if (duelActiveTimer > 0) {
      duelActiveTimer = Math.max(0, duelActiveTimer - clampDt);
      const fadeIn = Math.min(1, (9.0 - duelActiveTimer) * 3.5);
      const fadeOut = Math.min(1, duelActiveTimer * 0.9);
      const envAlpha = fadeIn * fadeOut;

      duelFxGroup.visible = envAlpha > 0.01;
      const scalePop = 0.25 + 0.75 * envAlpha;
      iceRingGroup.scale.setScalar(scalePop);
      fireRingGroup.scale.setScalar(scalePop);

      // 左右双环在中心来回冲击博弈并高速反向旋转
      const clashOsc = Math.sin(elapsed * 6.5) * 0.14;
      iceRingGroup.position.x = -0.66 + clashOsc;
      fireRingGroup.position.x = 0.66 - clashOsc;
      iceOuterRing.rotation.z = elapsed * 2.6;
      iceHex1.rotation.z = -elapsed * 3.4;
      iceHex2.rotation.z = Math.PI - elapsed * 3.4;
      iceCoreCrystal.rotation.y = elapsed * 4.2;

      fireOuterRing.rotation.z = -elapsed * 2.8;
      fireOct1.rotation.z = elapsed * 3.8;
      fireOct2.rotation.z = Math.PI * 0.25 + elapsed * 3.8;
      fireCoreSun.rotation.y = -elapsed * 4.5;

      iceRingMat.opacity = 0.92 * envAlpha;
      fireRingMat.opacity = 0.92 * envAlpha;
      clashHaloMat.opacity = (0.55 + 0.35 * Math.sin(elapsed * 14)) * envAlpha;
      const cs = 1.9 + Math.sin(elapsed * 11) * 0.45;
      clashHalo.scale.set(cs, cs, 1);

      // 公告栏交互灯在冰蓝与赤焰间剧烈闪烁
      duelLight.color.setHex(Math.sin(elapsed * 12) > 0 ? 0xf97316 : 0x38bdf8);
      duelLight.intensity = 4.6 * envAlpha;

      // 更新冰晶与火星对撞迸溅粒子流
      for (let i = 0; i < duelPartCount; i++) {
        const v = duelPartVel[i];
        v.life += clampDt;
        if (v.life >= v.maxLife) {
          resetDuelParticle(i);
        } else {
          const px = duelPartPos[i * 3] + v.vx * clampDt;
          // 越过中线碰撞区时爆发横向散射
          if (Math.abs(px) < 0.18) {
            v.vy += (Math.sin(elapsed * 17 + i) * 3.2) * clampDt;
          }
          duelPartPos[i * 3] = px;
          duelPartPos[i * 3 + 1] += v.vy * clampDt;
          duelPartPos[i * 3 + 2] += v.vz * clampDt;
        }
      }
      duelPartMat.opacity = 0.95 * envAlpha;
      duelPartGeo.attributes.position.needsUpdate = true;
      duelPartGeo.attributes.color.needsUpdate = true;
    } else {
      duelFxGroup.visible = false;
      duelLight.color.setHex(0xffd28a);
      duelLight.intensity = 0.25 + nightF * 0.45;
    }

    // 8. 微交互③动画：窗台冬青盆栽 · 冰蓝霜花绽放与水汽星尘
    if (bloomHoldTimer > 0) {
      bloomHoldTimer = Math.max(0, bloomHoldTimer - clampDt);
      bloomProgress = Math.min(1, bloomProgress + clampDt * 2.2);
    } else {
      bloomProgress = Math.max(0, bloomProgress - clampDt * 0.35);
    }
    const bloomScale = 0.14 + bloomProgress * 1.05;
    for (let i = 0; i < frostBlooms.length; i++) {
      const fb = frostBlooms[i];
      const wave = 1.0 + Math.sin(elapsed * 3.1 + fb.phase) * 0.06 * bloomProgress;
      fb.group.scale.setScalar(bloomScale * wave);
      fb.group.rotation.y = elapsed * (0.35 + bloomProgress * 0.9) + fb.phase;
      fb.group.position.y = fb.baseY + bloomProgress * 0.12;
    }
    petalMat.emissiveIntensity = 0.35 + bloomProgress * 0.85;

    let anySteam = false;
    for (let i = 0; i < steamCount; i++) {
      const sm = steamMeta[i];
      if (sm.life < sm.maxLife) {
        anySteam = true;
        sm.life += clampDt;
        sm.x += (sm.vx + Math.sin(elapsed * 3 + i) * 0.15) * clampDt;
        sm.y += sm.vy * clampDt;
        sm.z += sm.vz * clampDt;
        steamPos[i * 3] = sm.x;
        steamPos[i * 3 + 1] = sm.y;
        steamPos[i * 3 + 2] = sm.z;
      } else if (steamPos[i * 3 + 1] > -10) {
        anySteam = true;
        steamPos[i * 3 + 1] = -15;
      }
    }
    if (anySteam) steamGeo.attributes.position.needsUpdate = true;

    // 9. 微交互④动画：回廊古典课程钟指针、钟摆加速与金钟声波扩散
    const clockSpeedBoost = clockRingTimer > 0 ? 2.4 : 1.0;
    const pendAmp = clockRingTimer > 0 ? 0.42 : 0.18;
    pendulumPivot.rotation.z = Math.sin(elapsed * 3.1 * clockSpeedBoost) * pendAmp;
    minHandPivot.rotation.z = -elapsed * 0.08 - (clockRingTimer > 0 ? Math.sin(elapsed * 24) * 0.04 : 0);
    hourHandPivot.rotation.z = -1.65 - elapsed * 0.008;

    if (clockRingTimer > 0) {
      clockRingTimer = Math.max(0, clockRingTimer - clampDt);
      const tPassed = 4.2 - clockRingTimer;
      for (let i = 0; i < bellRings.length; i++) {
        const br = bellRings[i];
        const localT = (tPassed - br.delay) % 1.4;
        if (tPassed >= br.delay && localT >= 0 && localT < 1.25) {
          const prog = localT / 1.25;
          br.mesh.scale.setScalar(1.0 + prog * 2.6);
          br.mat.opacity = (1.0 - prog) * 0.85 * Math.min(1, clockRingTimer);
        } else {
          br.mat.opacity = 0;
        }
      }
    } else {
      for (let i = 0; i < bellRings.length; i++) bellRings[i].mat.opacity = 0;
    }

    // 10. 环境微粒更新：阳光带飘尘 + 窗外中庭细雪
    dustMat.color.copy(tmpColShaft);
    dustMat.opacity = (0.38 + sunF * 0.28 + duskF * 0.26 + nightF * 0.15) * weatherAtten;
    for (let i = 0; i < dustCount; i++) {
      const dm = dustMeta[i];
      dustPos[i * 3] = dm.bx + Math.sin(elapsed * dm.spd + dm.ph) * 0.55;
      dustPos[i * 3 + 1] = dm.by + Math.cos(elapsed * dm.spd * 0.8 + dm.ph) * 0.32;
      dustPos[i * 3 + 2] = dm.bz + Math.sin(elapsed * dm.spd * 0.6 + dm.ph * 1.4) * 0.35;
    }
    dustGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] -= (0.28 + wind * 0.85) * clampDt;
      snowPos[i * 3 + 1] -= snowSpeeds[i] * (0.8 + rain * 0.7) * clampDt;
      if (snowPos[i * 3 + 1] < 0) {
        snowPos[i * 3] = (Math.random() - 0.5) * 64;
        snowPos[i * 3 + 1] = 10.5 + Math.random() * 2;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // 零泄漏资源清理 dispose()
  // ==========================================================================
  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["academy_cloister"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["academy_cloister"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/academy_cloister/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 远景窗外雪庭与圣晶钟塔精修层（Far Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceFar(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R1 + R7 远景闭环）：
 *   1. 可逆隐藏基底遮挡视线的粗糙远景背板（farCloisterWall）与灰块矮墙（farRail），
 *      并将后壁东西段两扇哥特高窗（x = ±13.0）无损开洞 + 彩璃半透化，于 dispose() 中 100% 还原。
 *   2. 挂载圣阿斯拉雪庭钟塔高清弧形全景幕（H.createPaintedBackdropPlane · academy_cloister_far.webp），
 *      精准对准回廊两扇真透景落地拱窗（x = ±3.95）、两扇高窗（x = ±13.0）及西端拱门视域，
 *      随相机视差、晨昏星夜、雪雾与雷电实时调色融合。
 *   3. 原位精修中庭远景景深：雪瓷哥特雕花石栏（替代粗糙 farRail）、覆雪矮冬青/雪瓷花钵、
 *      多层柔边雪庭光雾飘带与圣晶钟塔高空微闪星辉光晕。
 *   4. 窗外雪庭飘雪微尘与斜切入廊的体积光尘（H.createSunbeamDustMotes），零每帧 GC。
 */

const BACK_WALL_Z = -4.05;

// 与 academy_cloister.js 两扇高处哥特花窗严格对齐（避开课程钟顶檐 y <= 5.19 与公告栏 y <= 3.5）
const HIGH_WINDOWS = [
  { x: -13.0, y: 5.75, w: 1.82, h: 2.12, side: -1 },
  { x: 13.0, y: 5.75, w: 1.82, h: 2.12, side: 1 },
];

// 与 academy_cloister.js 两扇真透景落地中庭拱窗对齐
const TALL_WINDOWS = [
  { x: -3.95, y: 4.15, w: 2.1, h: 5.8 },
  { x: 3.95, y: 4.15, w: 2.1, h: 5.8 },
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成柔和四边羽化的雪庭远景光雾飘带贴图（无 DOM 环境安全降级返回 null） */
function createSnowMistRibbonTex(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.56, 0.22, 0.36, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.54],
    [0.62, 0.52, 0.26, 0.38, 0.48],
    [0.80, 0.56, 0.20, 0.34, 0.36],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(240, 249, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(202, 232, 255, ${(alpha * 0.48).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(202, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 按原墙体宽高重映射开洞 ShapeGeometry 的 UV，确保石砌纹理 1:1 严丝合缝 */
function remapSegmentUv(geo, x0, segW, y0, segH) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - x0) / segW, (pos.getY(i) - y0) / segH);
  }
  uv.needsUpdate = true;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -18, maxX: 18 };
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_far_layer';

  // 所有对基底场景的可逆修改统一登记于 restorers，于 dispose() 100% 复原
  const restorers = [];
  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => {
      try { obj.visible = prevVisible; } catch (_) {}
    });
  }

  // ==========================================================================
  // 1. 探测并可逆隐藏基底远景遮挡件（farCloisterWall / farRail）+ 高窗透景开洞
  // ==========================================================================
  const found = {
    farCloisterWall: null,
    farRail: null,
    westBackWall: null,
    eastBackWall: null,
    highWindowPanes: [],
  };

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      if (gType === 'BoxGeometry') {
        // 1a. 遮挡中庭与钟塔视线的粗糙远墙（68 × 7.2 × 0.8 @ z = -22.5）
        if (
          Math.abs((p.width || 0) - 68) < 0.5 &&
          Math.abs((p.height || 0) - 7.2) < 0.3 &&
          tmpW.z < -20
        ) {
          found.farCloisterWall = obj;
          return;
        }
        // 1b. 落地窗外生硬灰盒矮墙（58 × 1.1 × 0.4 @ z = -8.5）
        if (
          Math.abs((p.width || 0) - 58) < 0.5 &&
          Math.abs((p.height || 0) - 1.1) < 0.15 &&
          Math.abs(tmpW.z - (-8.5)) < 0.6
        ) {
          found.farRail = obj;
          return;
        }
        // 1c. 后壁东西两段实心墙（width=23.8, height=8.6, depth=0.52 @ z = -4.05）
        if (
          Math.abs((p.width || 0) - 23.8) < 0.2 &&
          Math.abs((p.height || 0) - 8.6) < 0.2 &&
          Math.abs(tmpW.z - BACK_WALL_Z) < 0.25
        ) {
          if (tmpW.x < -10) found.westBackWall = obj;
          else if (tmpW.x > 10) found.eastBackWall = obj;
          return;
        }
      }

      // 1d. 后壁两扇高处哥特花窗的彩绘玻璃面（PlaneGeometry 1.9 × 2.2 @ x=±13, y=5.75, z=-3.7）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((p.width || 0) - 1.9) < 0.12 &&
        Math.abs((p.height || 0) - 2.2) < 0.12 &&
        Math.abs(tmpW.y - 5.75) < 0.25 &&
        Math.abs(tmpW.z - (-3.7)) < 0.25 &&
        obj.material &&
        obj.material.isMeshStandardMaterial
      ) {
        found.highWindowPanes.push(obj);
      }
    });
  }

  // 可逆隐藏遮挡全景画幅的远墙与粗块矮墙
  hideReversibly(found.farCloisterWall);
  hideReversibly(found.farRail);

  // 高窗内壁深石窗套与雪瓷材质（统一由 tracker 释放）
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c16b,
    roughness: 0.28,
    metalness: 0.84,
  }));

  // 1e. 将后壁东西两段在 x = ±13.0 高窗处无损开洞，让远景雪庭钟塔与蓝白尖顶同步透窗而出
  function pierceWallSegment(origWall, x0, x1, winCfg) {
    if (!origWall) return;
    hideReversibly(origWall);

    const segW = x1 - x0;
    const wallH = 8.6;
    const shape = new THREE.Shape();
    shape.moveTo(x0, 0);
    shape.lineTo(x1, 0);
    shape.lineTo(x1, wallH);
    shape.lineTo(x0, wallH);
    shape.closePath();

    const hx0 = winCfg.x - winCfg.w * 0.5;
    const hx1 = winCfg.x + winCfg.w * 0.5;
    const hy0 = winCfg.y - winCfg.h * 0.5;
    const hy1 = winCfg.y + winCfg.h * 0.5;

    const hole = new THREE.Path();
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);

    // 前面石墙板（与原 0.52m 墙厚齐平）+ 深窗洞四壁内衬
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(shape, 8));
    remapSegmentUv(frontGeo, x0, segW, 0, wallH);
    // 复用原墙材质，不交 tracker.mat 管理以免误释放基底材质
    const frontMesh = new THREE.Mesh(frontGeo, origWall.material);
    frontMesh.position.z = BACK_WALL_Z + 0.26;
    frontMesh.receiveShadow = true;

    const revDepth = 0.54;
    const revThick = 0.08;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(revThick, winCfg.h + 0.08, revDepth));
    const topGeo = tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.16, revThick, revDepth));

    const revL = new THREE.Mesh(sideGeo, revealStoneMat);
    revL.position.set(hx0 - revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revR = new THREE.Mesh(sideGeo, revealStoneMat);
    revR.position.set(hx1 + revThick * 0.45, winCfg.y, BACK_WALL_Z);
    const revT = new THREE.Mesh(topGeo, revealStoneMat);
    revT.position.set(winCfg.x, hy1 + revThick * 0.45, BACK_WALL_Z);
    const revB = new THREE.Mesh(topGeo, revealStoneMat);
    revB.position.set(winCfg.x, hy0 - revThick * 0.45, BACK_WALL_Z);

    // 窗洞深处纤细哥特石格与金线横梁（增添内外双层窗框立体视差）
    const outerV = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.055, winCfg.h, 0.065)),
      revealStoneMat
    );
    outerV.position.set(winCfg.x, winCfg.y, BACK_WALL_Z - 0.18);
    const outerH = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w, 0.055, 0.065)),
      revealStoneMat
    );
    outerH.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.18);
    const goldBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winCfg.w + 0.04, 0.026, 0.075)),
      revealGoldMat
    );
    goldBar.position.set(winCfg.x, winCfg.y + 0.14, BACK_WALL_Z - 0.15);

    group.add(frontMesh, revL, revR, revT, revB, outerV, outerH, goldBar);
  }

  pierceWallSegment(found.westBackWall, -28.8, -5.0, HIGH_WINDOWS[0]);
  pierceWallSegment(found.eastBackWall, 5.0, 28.8, HIGH_WINDOWS[1]);

  // 1f. 将两扇高处哥特彩窗玻璃改为清透琉璃（保留冰蓝/钴蓝花纹，同时清晰透出窗外雪庭与圣晶钟塔）
  for (let i = 0; i < found.highWindowPanes.length; i++) {
    const mat = found.highWindowPanes[i].material;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.36;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      try {
        mat.transparent = prev.transparent;
        mat.opacity = prev.opacity;
        mat.depthWrite = prev.depthWrite;
        mat.needsUpdate = true;
      } catch (_) {}
    });
  }

  // ==========================================================================
  // 2. 圣阿斯拉雪庭钟塔高清弧形全景幕（H.createPaintedBackdropPlane）
  //    精密几何校核：width=72, height=19.8, curveRadius=78, pos=(-5.5, 5.75, -18.4)
  //    - 弧端前凸仅 8.4m（最前处 z=-10.0），严格退让于后壁 z=-4.05 后方 6m；
  //    - 中左落地窗(x=-3.95) 映出覆雪中庭与蓝白哥特主翼；
  //    - 中右落地窗(x=+3.95) 与东高窗(x=+13.0) 正对中庭喷泉与高耸圣晶钟塔！
  // ==========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/academy_cloister_far.webp',
    fallbackType: 'academy',
    width: 72,
    height: 19.8,
    curveRadius: 78,
    fog: true,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xf4f9ff,
    emissiveIntensity: 0.48,
    parallax: 0.14,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(-5.5, 5.75, -18.4);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // ==========================================================================
  // 3. 原位精修中庭远景构件：雪瓷哥特雕花石栏（替代粗糙 farRail）+ 冬雪石钵 + 钟塔圣晶微辉
  // ==========================================================================
  const courtyardRefine = new THREE.Group();
  courtyardRefine.name = 'academy_cloister_far_courtyard_balustrade';
  group.add(courtyardRefine);

  const extStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    roughness: 0.56,
    metalness: 0.06,
  }));
  const extTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd9ec,
    roughness: 0.60,
    metalness: 0.08,
  }));
  const extSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.70,
    metalness: 0.02,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
  }));
  const extRoyalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    roughness: 0.44,
    metalness: 0.16,
  }));

  // 3a. 优雅雪瓷哥特中庭栏杆（z = -8.5，原位替代粗糙灰盒 farRail，透过两扇落地拱窗清晰可见！）
  const railZ = -8.5;
  const railBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(54, 0.24, 0.42)), extTrimMat);
  railBase.position.set(0, 0.08, railZ);
  const railCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(54, 0.14, 0.46)), extStoneMat);
  railCoping.position.set(0, 1.04, railZ);
  const railSnowCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.075, 0.34)), extSnowMat);
  railSnowCap.position.set(0, 1.14, railZ + 0.02);
  courtyardRefine.add(railBase, railCoping, railSnowCap);

  // 哥特纤细小石柱与四叶草镂空环（InstancedMesh 高效单批次渲染）
  const balPostXs = [];
  for (let x = -25.6; x <= 25.61; x += 0.72) {
    balPostXs.push(x);
  }
  const balColGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.064, 0.78, 8));
  const balRingGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 6, 14));
  const balColInst = new THREE.InstancedMesh(balColGeo, extStoneMat, balPostXs.length);
  const balRingInst = new THREE.InstancedMesh(balRingGeo, extTrimMat, Math.floor(balPostXs.length * 0.5));
  const dummy = new THREE.Object3D();
  let ringIdx = 0;
  for (let i = 0; i < balPostXs.length; i++) {
    const bx = balPostXs[i];
    dummy.position.set(bx, 0.58, railZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balColInst.setMatrixAt(i, dummy.matrix);
    if (i % 2 === 0 && ringIdx < balRingInst.count) {
      dummy.position.set(bx + 0.36, 0.68, railZ);
      dummy.updateMatrix();
      balRingInst.setMatrixAt(ringIdx++, dummy.matrix);
    }
  }
  balColInst.instanceMatrix.needsUpdate = true;
  balRingInst.instanceMatrix.needsUpdate = true;
  courtyardRefine.add(balColInst, balRingInst);

  // 中庭栏杆主石墩 + 雕花雪瓷花钵（配冬日耐寒 snowPine/frostBloom，严禁亮粉）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.16, 0.08),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.27, 0.54),
    new THREE.Vector2(0.22, 0.46),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 14));
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.56, 1.24, 0.56));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.68));
  const pierBlueGeo = tracker.geo(new THREE.BoxGeometry(0.59, 0.12, 0.59));
  const farFoliage = [];

  const courtyardPierXs = [-21.0, -13.0, -5.8, 0.0, 5.8, 13.0, 21.0];
  for (let i = 0; i < courtyardPierXs.length; i++) {
    const px = courtyardPierXs[i];
    const pier = new THREE.Mesh(pierGeo, extStoneMat);
    pier.position.set(px, 0.62, railZ);
    const blueBand = new THREE.Mesh(pierBlueGeo, extRoyalBlueMat);
    blueBand.position.set(px, 0.88, railZ);
    const cap = new THREE.Mesh(pierCapGeo, extTrimMat);
    cap.position.set(px, 1.28, railZ);
    courtyardRefine.add(pier, blueBand, cap);

    // 关键窗外视域石墩配雪瓷高脚花钵与寒冬覆雪冬青松枝
    if (Math.abs(px) < 15) {
      const urn = new THREE.Mesh(urnGeo, extStoneMat);
      urn.position.set(px, 1.35, railZ);
      courtyardRefine.add(urn);

      const sprig = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: i % 2 === 0 ? 'snowPine' : 'frostBloom',
        width: 0.72,
        height: 0.58,
        depth: 0.62,
        layers: 5,
        color: 0xeaf5ff,
        swayAmp: 0.042,
        withShadow: false,
        seed: 701 + i * 19,
      });
      sprig.position.set(px, 1.80, railZ);
      courtyardRefine.add(sprig);
      farFoliage.push(sprig);
    }
  }

  // 窗外雪庭柔雪矮坡与自然雪堆（z = -9.6..-12.8，增强透窗地面纵深过渡）
  const courtyardSnowScatter = H.createGroundScatterCluster(tracker, {
    type: 'snow',
    count: isSoftware ? 18 : 30,
    width: 44,
    depth: 5.5,
    scale: 1.45,
    color: 0xf2f8ff,
    seed: 911,
  });
  courtyardSnowScatter.position.set(0, -0.06, -11.4);
  courtyardRefine.add(courtyardSnowScatter);

  // ==========================================================================
  // 4. 雪庭远雾飘带 + 圣晶钟塔微闪圣晶光晕与天穹星辉（R1 & R7）
  // ==========================================================================
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistTex = createSnowMistRibbonTex(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -16.5, y: 2.8, z: -13.2, w: 22, h: 4.8, baseOp: 0.16, phase: 0.4 },
      { x: -3.2,  y: 3.1, z: -14.0, w: 26, h: 5.4, baseOp: 0.18, phase: 1.9 },
      { x: 10.5,  y: 3.4, z: -13.6, w: 24, h: 5.2, baseOp: 0.17, phase: 3.3 },
      { x: 4.5,   y: 6.4, z: -15.4, w: 30, h: 5.8, baseOp: 0.12, phase: 4.8 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xe6f4ff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 圣晶钟塔高空微闪圣晶光晕 + 纤细星环（与全景钟塔尖顶视差同步）
  const spireAuraGroup = new THREE.Group();
  const SPIRE_BASE_X = 11.4;
  spireAuraGroup.position.set(SPIRE_BASE_X, 9.6, -15.6);
  group.add(spireAuraGroup);

  let spireHaloMat = null;
  let spireHalo = null;
  let spireClockGlowMat = null;
  let spireClockGlow = null;
  const spireRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93d5ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.15, 0.032, 8, 48)),
    spireRingMat
  );
  spireRing.rotation.x = Math.PI * 0.44;
  spireRing.renderOrder = -3;
  spireAuraGroup.add(spireRing);

  const spireGoldRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireGoldRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.48, 0.024, 8, 40)),
    spireGoldRingMat
  );
  spireGoldRing.rotation.x = Math.PI * 0.48;
  spireGoldRing.position.y = 0.28;
  spireGoldRing.renderOrder = -3;
  spireAuraGroup.add(spireGoldRing);

  if (glowTex) {
    spireHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireHalo = new THREE.Sprite(spireHaloMat);
    spireHalo.scale.set(9.5, 9.5, 1);
    spireHalo.renderOrder = -3;
    spireAuraGroup.add(spireHalo);

    // 钟塔表盘暖金微光（晨昏与星夜透过东高窗/右落地窗隐约闪烁温暖学院钟辉）
    spireClockGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    spireClockGlow = new THREE.Sprite(spireClockGlowMat);
    spireClockGlow.position.set(0.2, -2.35, 0.2);
    spireClockGlow.scale.set(4.8, 4.8, 1);
    spireClockGlow.renderOrder = -3;
    spireAuraGroup.add(spireClockGlow);
  }

  // 两扇真透景落地拱窗与两扇高窗外侧柔和天光溢出精灵
  const windowLightSprites = [];
  if (glowTex) {
    const winGlowSpecs = [
      { x: -3.95, y: 4.4, z: -4.45, sx: 4.8, sy: 7.4, baseOp: 0.24, phase: 0.5 },
      { x: 3.95,  y: 4.4, z: -4.45, sx: 4.8, sy: 7.4, baseOp: 0.24, phase: 2.1 },
      { x: -13.0, y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 3.6 },
      { x: 13.0,  y: 5.8, z: -4.35, sx: 3.6, sy: 3.8, baseOp: 0.20, phase: 4.9 },
    ];
    for (let i = 0; i < winGlowSpecs.length; i++) {
      const wg = winGlowSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: wg.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(wg.x, wg.y, wg.z);
      sp.scale.set(wg.sx, wg.sy, 1);
      group.add(sp);
      windowLightSprites.push({ mat, spec: wg });
    }
  }

  // ==========================================================================
  // 5. 窗外飘雪/雪晶微尘 & 透窗冰金光尘（H.createSunbeamDustMotes · R1 & R7）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.58 : 1.0;
  const moteHandles = [];

  // 5a. 窗外雪庭广域飘雪与冰晶星尘（z = -7.8..-12.6）
  const exteriorSnowMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(136 * moteDensity),
    width: 48,
    height: 11.5,
    depth: 5.2,
    colors: [0xf8fcff, 0xe0f2fe, 0xbae6fd, 0x7dd3fc, 0xfef3c7],
    size: 25,
    opacity: 0.76,
    speed: 0.24,
    seed: 313,
  });
  exteriorSnowMotes.position.set(0, 5.6, -9.8);
  if (exteriorSnowMotes.points) exteriorSnowMotes.points.renderOrder = -2;
  group.add(exteriorSnowMotes);
  moteHandles.push(exteriorSnowMotes);

  // 5b. 透过两扇真透景落地拱窗斜洒入廊的冰白/香槟金微尘光帘
  for (let i = 0; i < TALL_WINDOWS.length; i++) {
    const tw = TALL_WINDOWS[i];
    const tallMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(48 * moteDensity),
      width: 2.6,
      height: 5.4,
      depth: 3.2,
      colors: [0xfff6dc, 0xffe8a6, 0xbae6fd, 0xe0f2fe],
      size: 20,
      opacity: 0.62,
      speed: 0.28,
      seed: 419 + i * 37,
    });
    tallMotes.position.set(tw.x + 0.18, 3.6, -2.45);
    tallMotes.rotation.set(0.32, 0, 0.14);
    group.add(tallMotes);
    moteHandles.push(tallMotes);
  }

  // 5c. 两扇高处哥特彩窗向廊内洒落的冷蓝/暖金细尘
  for (let i = 0; i < HIGH_WINDOWS.length; i++) {
    const hw = HIGH_WINDOWS[i];
    const highMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(34 * moteDensity),
      width: 2.3,
      height: 3.6,
      depth: 2.4,
      colors: i === 0
        ? [0xbae6fd, 0xe0f2fe, 0xfff5d6, 0x7dd3fc]
        : [0xffe9a8, 0xbae6fd, 0x93c5fd, 0xfff8e6],
      size: 19,
      opacity: 0.56,
      speed: 0.25,
      seed: 571 + i * 41,
    });
    highMotes.position.set(hw.x, 4.65, -2.15);
    highMotes.rotation.set(0.38, 0, hw.side * -0.10);
    group.add(highMotes);
    moteHandles.push(highMotes);
  }

  // ==========================================================================
  // 6. 每帧昼夜/天气/风力/视差动态联动（严格零每帧 GC）
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xe6f4ff);
  const mistDuskCol = new THREE.Color(0xffd2a8);
  const mistNightCol = new THREE.Color(0x4b74c2);
  const winDayCol = new THREE.Color(0xdbeafe);
  const winDuskCol = new THREE.Color(0xffcfa0);
  const winNightCol = new THREE.Color(0x7dd3fc);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};
    const sunF = e.sunFactor ?? 1.0;
    const duskF = e.duskFactor ?? 0.0;
    const nightF = e.nightFactor ?? 0.0;
    const fog = e.fogDensity ?? 0.0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0.0;

    // 1. 全景雪庭钟塔弧幕视差 + 昼夜/雾/闪电融合
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -18, camMeta.maxX ?? 18);
    backdrop.update(t, e, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.6);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.7);
        backdrop.material.color.lerp(tmpCol, Math.min(0.38, fog * 0.42));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.45;
      }
    }

    // 2. 中庭栏杆雪松/霜花花钵微风摇曳
    for (let i = 0; i < farFoliage.length; i++) {
      farFoliage[i].update(t, e);
    }

    // 3. 远景雪庭雾带缓慢漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.68);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.74);

    const windBoost = 0.72 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      r.mesh.position.x = sp.x + Math.sin(t * 0.16 * windBoost + sp.phase) * 3.4 + camX * 0.12;
      r.mesh.position.y = sp.y + Math.cos(t * 0.24 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      const targetOp = sp.baseOp * (0.85 + fog * 1.4 + duskF * 0.24 + nightF * 0.18);
      r.mat.opacity = Math.min(0.38, targetOp + flash * 0.14);
    }

    // 4. 圣晶钟塔远距星环与表盘暖金微辉呼吸（与弧幕视差同步）
    spireAuraGroup.position.x = SPIRE_BASE_X + Math.max(-6.4, Math.min(6.4, camX * 0.14));
    spireAuraGroup.position.y = 9.6 + Math.sin(t * 0.65) * 0.18;
    spireRing.rotation.z = t * 0.14;
    spireGoldRing.rotation.z = -t * 0.21;

    const beaconBoost = 0.65 + duskF * 0.35 + nightF * 0.65;
    const beaconPulse = 0.88 + 0.12 * Math.sin(t * 1.7);
    const fogMask = Math.max(0.45, 1.0 - fog * 0.35);
    spireRingMat.opacity = Math.min(0.75, 0.30 * beaconBoost * beaconPulse * fogMask + flash * 0.22);
    spireGoldRingMat.opacity = Math.min(0.72, 0.26 * beaconBoost * beaconPulse * fogMask + flash * 0.18);
    if (spireHaloMat && spireHalo) {
      spireHaloMat.opacity = Math.min(0.68, 0.28 * beaconBoost * beaconPulse * fogMask + flash * 0.24);
      const hs = 9.2 + Math.sin(t * 1.1) * 0.65;
      spireHalo.scale.set(hs, hs, 1);
    }
    if (spireClockGlowMat) {
      spireClockGlowMat.opacity = Math.min(0.65, (0.14 + duskF * 0.26 + nightF * 0.38) * beaconPulse);
    }

    // 5. 透窗天光晕染精灵昼夜色温切换
    tmpCol.copy(winDayCol);
    if (duskF > 0.01) tmpCol.lerp(winDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpCol.lerp(winNightCol, nightF * 0.65);
    for (let i = 0; i < windowLightSprites.length; i++) {
      const item = windowLightSprites[i];
      const br = 0.90 + 0.10 * Math.sin(t * 1.2 + item.spec.phase);
      item.mat.color.copy(tmpCol);
      item.mat.opacity = Math.min(
        0.52,
        item.spec.baseOp * (0.55 + sunF * 0.55 + duskF * 0.45 + nightF * 0.28) * fogMask * br + flash * 0.25
      );
    }

    // 6. 窗外飘雪/冰晶与透窗体积微尘更新
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].update(safeDt, t, e);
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
 * js/world3d/layers/academy_cloister/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 前景框景、中景解积木化与地坪水镜阴影精修层（Near Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceNear(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R2 + R3 + R4 + R7）：
 *   1. R2 前景电影级框景（z = 4.92 > walkBounds.maxZ = 2.6，留空中央通道与四机位 100% 通透）：
 *      - 4 跨宽幅斜角雪瓷哥特石拱框（H.createExtrudedGothicArch，中央主跨居中 x=-3.25、净宽 12.44m，
 *        柱墩严格对齐基底前柱 -22.75 / -9.75 / +3.25 / +16.25，确保 hero/near/props/far 四机位零遮挡）；
 *      - 严守冬日雪瓷蓝金配色：拱角垂挂覆霜冷银常春藤（ivy）与霜花冰藤（frostBloom），外柱脚点缀雪松丛（snowPine），
 *        严禁任何亮粉 cherry 叶簇；
 *      - 前景石柱内侧挂载圣阿斯拉皇家蓝金学院垂旗（H.createDrapedFabricBanner），随寒风舒缓微摆。
 *   2. R3 中景主建筑立面解积木化：
 *      - 后壁 2 扇落地中庭拱窗（x=±3.95）、2 扇高处哥特花窗（x=±13.0）、5 扇雕花拱门（-18.2/-7.5/0/+7.5/+18.2）、
 *        4 处高墙盲拱间及东西端大拱门全部增补斜角哥特石拱券（H.createExtrudedGothicArch）；
 *      - 以 worldTex.bumps.ashlar / marble 与 roughness 贴图精修石雕齿饰、大理石护墙浮雕板、
 *        皇家蓝金纹章饰带与全部 20 根束柱柱脚/柱头线脚。
 *   3. R4 地坪压条、窗下融雪水镜与全场接触阴影：
 *      - 长廊中央皇家蓝金嵌石步行道两侧增设低矮鎏金压边条与 5 扇拱门雪瓷门槛踏板；
 *      - 窗下与西拱门内侧点缀 3 处清浅融雪/窗露水镜（H.createWetPuddleMirror，支持主角踏水涟漪）；
 *      - 全场 20 根束柱、5 扇门阶、东西端拱墩、8 座花箱、4 张木长凳、风琴共鸣台、冰晶簇与前景拱墩
 *        全部铺设 H.createContactShadowDecal，彻底消除悬浮感。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区与基底前栏杆(z=3.55)外侧（z = 4.92 > maxZ + 2.3），同时留出 props 镜头(z≈6.87)清晰通廊
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 2.32, 4.92);

  // 安全克隆共享 PBR 纹理以配置独立 repeat（绝不污染 worldTex 缓存实例）
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // 共享雪瓷 / 皇家蓝 / 香槟金 / 覆雪 PBR 微浮雕材质库
  const mats = {
    ashlarRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf2fc,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.03 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.62,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f2,
      ...(ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.036 } : {}),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.58,
      metalness: 0.08,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0eaf7,
      ...(ashlarBump ? { bumpMap: cloneRepeatMap(ashlarBump, 20, 1), bumpScale: 0.032 } : {}),
      ...(ashlarRough ? { roughnessMap: cloneRepeatMap(ashlarRough, 20, 1) } : {}),
      roughness: 0.64,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fe,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.28,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      ...(marbleBump ? { bumpMap: marbleBump, bumpScale: 0.026 } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.36,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1649bd,
      roughness: 0.36,
      metalness: 0.20,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.88,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc29848,
      roughness: 0.34,
      metalness: 0.84,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2b42,
      roughness: 0.42,
      metalness: 0.80,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.68,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101c34 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, color, shape });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    contactShadows.push({ decal, baseOp: opacity });
    return decal;
  }

  // ==========================================================================
  // 一、R2 前景电影级框景（z = 4.92，中央通廊与四机位 100% 通透）
  //     主跨居中 x = -3.25（精准包裹默认出生点 -3.2 与 camX = 0 双视域，柱墩严格落于 -9.75 & +3.25）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'academy_cloister_foreground_frame';
  group.add(fgGroup);

  const fgArchSpecs = [
    { x: -16.25, width: 11.88 }, // 柱中心落于 -22.75 与 -9.75
    { x: -3.25,  width: 11.88 }, // 黄金中央主跨：柱中心落于 -9.75 与 +3.25，净宽 11.88m！
    { x: 9.75,   width: 11.88 }, // 柱中心落于 +3.25 与 +16.25
    { x: 21.55,  width: 9.48 },  // 柱中心落于 +16.25 与 +26.85
  ];

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: 8.45,
      frameWidth: 0.56,
      depth: 0.58,
      springRatio: 0.62,
      color: 0xecf4ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // 前景双联石墩接缝处雕花大理石线脚、皇家蓝腰带、香槟金菱徽与拱肩薄雪
  const fgPierXs = [-22.75, -9.75, 3.25, 16.25];
  const pierSeamGeo = tracker.geo(new THREE.BoxGeometry(0.24, 5.15, 0.76));
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.88));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.26, 0.88));
  const pierBlueGeo = tracker.geo(new THREE.BoxGeometry(1.44, 0.14, 0.90));
  const pierGoldGeo = tracker.geo(new THREE.BoxGeometry(1.54, 0.065, 0.92));
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const snowPillowGeo = tracker.geo(new THREE.SphereGeometry(0.45, 10, 8));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const seam = new THREE.Mesh(pierSeamGeo, mats.marbleRelief);
    seam.position.set(px, 2.58, frontArchZ);
    const pBase = new THREE.Mesh(pierBaseGeo, mats.marblePlinth);
    pBase.position.set(px, 0.12, frontArchZ);
    const pCap = new THREE.Mesh(pierCapGeo, mats.ashlarTrim);
    pCap.position.set(px, 5.20, frontArchZ);
    const pBlue = new THREE.Mesh(pierBlueGeo, mats.royalBlue);
    pBlue.position.set(px, 4.92, frontArchZ);
    const pGold = new THREE.Mesh(pierGoldGeo, mats.gold);
    pGold.position.set(px, 5.36, frontArchZ);
    const pGem = new THREE.Mesh(gemGeo, mats.gold);
    pGem.position.set(px, 7.45, frontArchZ + 0.40);
    pGem.scale.set(0.82, 1.38, 0.42);
    // 柱头外沿轻覆冬日柔雪
    const snowCap = new THREE.Mesh(snowPillowGeo, mats.snowCap);
    snowCap.scale.set(1.15, 0.24, 0.72);
    snowCap.position.set(px, 5.44, frontArchZ + 0.16);
    fgGroup.add(seam, pBase, pCap, pBlue, pGold, pGem, snowCap);

    // 前景石墩底部接触阴影
    addContactShadow(px, frontArchZ, 1.88, 1.32, 0.42, { shape: 'rect', y: 0.009 });
  }

  // 前景顶部连续雪瓷哥特拱肩横梁与香槟金细线（严丝合缝承接屋檐，高仰角远景无悬空感）
  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.92, 0.72)), mats.ashlarFrieze);
  fgFrieze.position.set(1.8, 8.76, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.5, 0.075, 0.78)), mats.gold);
  fgGoldFillet.position.set(1.8, 8.30, frontArchZ);
  const fgBlueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.14, 0.74)), mats.royalBlue);
  fgBlueBand.position.set(1.8, 8.50, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet, fgBlueBand);

  // 1.2 前景左右高拱角覆霜冷银常春藤（ivy）+ 冰霜花蔓（frostBloom）+ 外柱脚雪松丛（snowPine）
  //     严守圣阿斯拉冬雪瓷蓝金配色，绝不使用任何粉红 cherry 叶簇！
  const fgVineSpecs = [
    // 中央主跨左右拱角垂藤（外缘 x = -8.75 / +2.25，完整留空中央 -7.8..+1.3 主视野！）
    { x: -8.75, y: 7.45, z: frontArchZ - 0.12, style: 'ivy',        w: 1.55, h: 2.35, layers: 5, color: 0xd4eaf7, seed: 201 },
    { x: -8.25, y: 7.75, z: frontArchZ + 0.16, style: 'frostBloom', w: 1.35, h: 1.85, layers: 4, color: 0xecf6ff, seed: 207 },
    { x: 2.25,  y: 7.45, z: frontArchZ - 0.12, style: 'ivy',        w: 1.55, h: 2.35, layers: 5, color: 0xd4eaf7, seed: 211 },
    { x: 1.75,  y: 7.75, z: frontArchZ + 0.16, style: 'frostBloom', w: 1.35, h: 1.85, layers: 4, color: 0xecf6ff, seed: 223 },
    // 两侧相邻跨拱角对称垂藤
    { x: -10.75, y: 7.45, z: frontArchZ - 0.10, style: 'ivy',       w: 1.50, h: 2.20, layers: 5, color: 0xd8edf8, seed: 229 },
    { x: 4.25,   y: 7.45, z: frontArchZ - 0.10, style: 'ivy',       w: 1.50, h: 2.20, layers: 5, color: 0xd8edf8, seed: 233 },
    { x: 15.25,  y: 7.45, z: frontArchZ - 0.10, style: 'frostBloom', w: 1.45, h: 2.05, layers: 4, color: 0xebf5ff, seed: 239 },
    { x: -21.75, y: 7.45, z: frontArchZ - 0.10, style: 'frostBloom', w: 1.45, h: 2.05, layers: 4, color: 0xebf5ff, seed: 241 },
  ];
  for (let i = 0; i < fgVineSpecs.length; i++) {
    const v = fgVineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: v.style,
      width: v.w,
      height: v.h,
      depth: 0.45,
      layers: v.layers,
      color: v.color,
      swayAmp: 0.048,
      withShadow: false,
      seed: v.seed,
    });
    vine.position.set(v.x, v.y, v.z);
    fgGroup.add(vine);
    foliageClusters.push(vine);
  }

  // 外柱脚低矮耐寒雪松与霜花冬丛（紧贴前景外柱脚 z = 5.42，压稳底角景深且完全避开所有机位）
  const fgBushSpecs = [
    { x: -9.85,  z: frontArchZ + 0.50, style: 'snowPine',   w: 2.25, h: 1.45, d: 1.55, layers: 7, color: 0xf0f8ff, seed: 307 },
    { x: -8.65,  z: frontArchZ + 0.56, style: 'frostBloom', w: 1.35, h: 0.88, d: 1.15, layers: 5, color: 0xeef7ff, seed: 311 },
    { x: 3.35,   z: frontArchZ + 0.50, style: 'snowPine',   w: 2.25, h: 1.45, d: 1.55, layers: 7, color: 0xf0f8ff, seed: 313 },
    { x: 2.15,   z: frontArchZ + 0.56, style: 'frostBloom', w: 1.35, h: 0.88, d: 1.15, layers: 5, color: 0xeef7ff, seed: 317 },
    { x: 16.25,  z: frontArchZ + 0.50, style: 'snowPine',   w: 2.35, h: 1.55, d: 1.60, layers: 7, color: 0xf0f8ff, seed: 331 },
    { x: -22.75, z: frontArchZ + 0.50, style: 'snowPine',   w: 2.35, h: 1.55, d: 1.60, layers: 7, color: 0xf0f8ff, seed: 337 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      color: b.color,
      swayAmp: 0.032,
      withShadow: true,
      seed: b.seed,
    });
    bush.position.set(b.x, 0, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // 1.3 前景石柱内侧圣阿斯拉皇家蓝金学院垂旗（H.createDrapedFabricBanner，铸铁斜撑托臂锚接）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.075, 0.44));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 6));
  const fgBannerSpecs = [
    { x: -9.75,  y: 6.42, z: frontArchZ - 0.44, ry: 0.06,  w: 0.78, h: 2.25, emblem: 'crystal', phase: 0.4 },
    { x: 3.25,   y: 6.42, z: frontArchZ - 0.44, ry: -0.06, w: 0.78, h: 2.25, emblem: 'crystal', phase: 1.9 },
    { x: -22.75, y: 6.42, z: frontArchZ - 0.44, ry: 0.05,  w: 0.76, h: 2.18, emblem: 'crest',   phase: 3.1 },
    { x: 16.25,  y: 6.42, z: frontArchZ - 0.44, ry: -0.05, w: 0.76, h: 2.18, emblem: 'crest',   phase: 4.5 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, mats.ironBracket);
    arm.position.set(0, 0.03, 0.22);
    const brace = new THREE.Mesh(bracketBraceGeo, mats.ironBracket);
    brace.position.set(0, -0.12, 0.20);
    brace.rotation.x = -0.68;
    mount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.072,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    mount.add(banner);
    fgGroup.add(mount);
    drapedBanners.push({ banner, phase: bs.phase, strengthScale: 0.85 });
  }

  // ==========================================================================
  // 二、R3 中景主建筑立面解积木化（斜角尖拱券 + PBR 浮雕石雕 + 皇家蓝金纹章饰带）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'academy_cloister_midground_architecture';
  group.add(midGroup);

  // 2.1 两扇真透景落地中庭高窗（x = -3.95, +3.95）增补真斜角尖拱窗券与四叶草花窗石肋
  [-3.95, 3.95].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.08,
      height: 5.96,
      frameWidth: 0.22,
      depth: 0.34,
      springRatio: 0.72,
      color: 0xecf4ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.24, -3.76);
    midGroup.add(winArch);
    gothicArches.push(winArch);

    // 雕花雪瓷窗台滴水线、皇家蓝嵌条与托座
    const sillMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.62, 0.14, 0.56)), mats.marbleRelief);
    sillMold.position.set(wx, 1.24, -3.72);
    const sillBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.06, 0.52)), mats.royalBlue);
    sillBlue.position.set(wx, 1.13, -3.72);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.032, 0.54)), mats.gold);
    sillGold.position.set(wx, 1.32, -3.71);
    midGroup.add(sillMold, sillBlue, sillGold);
  });

  // 2.2 两扇高处哥特花窗（x = -13.0, +13.0）增补斜角哥特窗框与四叶草窗肋
  [-13.0, 13.0].forEach((wx) => {
    const hiArch = H.createExtrudedGothicArch(tracker, {
      width: 1.92,
      height: 2.46,
      frameWidth: 0.18,
      depth: 0.22,
      springRatio: 0.56,
      color: 0xe4eefb,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    hiArch.position.set(wx, 4.62, -3.56);
    midGroup.add(hiArch);
    gothicArches.push(hiArch);

    const hiSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.12, 0.30)), mats.ashlarTrim);
    hiSill.position.set(wx, 4.58, -3.56);
    const hiGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.034, 0.32)), mats.gold);
    hiGold.position.set(wx, 4.51, -3.55);
    midGroup.add(hiSill, hiGold);
  });

  // 2.3 5 扇后壁雕花实木拱门增补立体斜角哥特石拱券（精准贴合各门尺寸，丝毫不挡门楣纹章牌）
  const doorArchSpecs = [
    { x: -18.2, w: 2.92, h: 5.52, fw: 0.26, accent: 0xfde68a }, // 皇家星穹礼堂
    { x: -7.5,  w: 2.30, h: 4.86, fw: 0.22, accent: 0x93c5fd }, // 东区宿舍 312
    { x: 0.0,   w: 2.42, h: 4.98, fw: 0.24, accent: 0x60a5fa }, // 水系魔导教室
    { x: 7.5,   w: 2.30, h: 4.86, fw: 0.22, accent: 0xa5f3fc }, // 冰系八座静室
    { x: 18.2,  w: 2.92, h: 5.52, fw: 0.26, accent: 0xc4b5fd }, // 星穹藏书馆
  ];
  for (let i = 0; i < doorArchSpecs.length; i++) {
    const da = doorArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: da.w,
      height: da.h,
      frameWidth: da.fw,
      depth: 0.36,
      springRatio: 0.72,
      color: 0xe8f1fc,
      accentColor: da.accent,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(da.x, 0.08, -3.56);
    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.4 东西端宏伟拱门内圈斜角哥特门券精修（x = ±26.26）
  [-1, 1].forEach((side) => {
    const endArch = H.createExtrudedGothicArch(tracker, {
      width: 4.56,
      height: 7.45,
      frameWidth: 0.36,
      depth: 0.42,
      springRatio: 0.64,
      color: 0xecf4ff,
      accentColor: side < 0 ? 0x7dd3fc : 0xfbbf24,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    endArch.position.set(side * 26.26, 0, 0);
    endArch.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    midGroup.add(endArch);
    gothicArches.push(endArch);
  });

  // 2.5 后壁高段空墙处浅浮雕哥特盲拱（消除平白墙板感，避开所有门楣与高窗）
  const blindArchSpecs = [
    { x: -24.8, y: 4.45, w: 2.45, h: 2.95 },
    { x: -11.4, y: 4.15, w: 2.55, h: 3.20 },
    { x: 10.75, y: 4.50, w: 1.75, h: 2.85 },
    { x: 24.8,  y: 4.45, w: 2.45, h: 2.95 },
  ];
  for (let i = 0; i < blindArchSpecs.length; i++) {
    const ba = blindArchSpecs[i];
    const blind = H.createExtrudedGothicArch(tracker, {
      width: ba.w,
      height: ba.h,
      frameWidth: 0.15,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xd9e5f4,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    blind.position.set(ba.x, ba.y, -3.74);
    midGroup.add(blind);
  }

  // 2.6 后壁顶檐哥特石雕齿饰与皇家蓝金纹章饰带（InstancedMesh 单批次高效渲染）
  {
    const dentilXs = [];
    for (let dx = -25.8; dx <= 25.81; dx += 0.58) {
      dentilXs.push(dx);
    }
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.15, 0.16, 0.20));
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarTrim, dentilXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilXs.length; i++) {
      dummy.position.set(dentilXs[i], 7.50, -3.56);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentilInst);

    // 顶檐皇家蓝纹章饰带 + 香槟金菱形浮雕星点
    const blueFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56.6, 0.18, 0.26)), mats.royalBlue);
    blueFrieze.position.set(0, 7.30, -3.65);
    midGroup.add(blueFrieze);

    const starXs = [];
    for (let sx = -24.5; sx <= 24.51; sx += 1.75) starXs.push(sx);
    const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
    const starInst = new THREE.InstancedMesh(starGeo, mats.gold, starXs.length);
    for (let i = 0; i < starXs.length; i++) {
      dummy.position.set(starXs[i], 7.30, -3.50);
      dummy.scale.set(1.0, 1.25, 0.45);
      dummy.updateMatrix();
      starInst.setMatrixAt(i, dummy.matrix);
    }
    starInst.instanceMatrix.needsUpdate = true;
    midGroup.add(starInst);
  }

  // 2.7 后壁无门段雪瓷大理石护墙浮雕嵌板 + 全部 20 根束柱柱础/柱头线脚精修
  const dadoPanels = [
    { x: -24.8, w: 2.1 },
    { x: -21.1, w: 1.55 },
    { x: -14.8, w: 2.2 },
    { x: -11.4, w: 2.2 },
    { x: -2.28, w: 1.05 },
    { x: 2.28,  w: 1.05 },
    { x: 10.75, w: 1.45 },
    { x: 14.8,  w: 2.2 },
    { x: 21.1,  w: 1.55 },
    { x: 24.8,  w: 2.1 },
  ];
  const studGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < dadoPanels.length; i++) {
    const dp = dadoPanels[i];
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w, 0.84, 0.05)), mats.marblePlinth);
    outer.position.set(dp.x, 0.62, -3.62);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.66, 0.06)), mats.marbleRelief);
    inner.position.set(dp.x, 0.62, -3.612);
    const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.34, 0.05, 0.066)), mats.royalBlue);
    inlay.position.set(dp.x, 0.62, -3.606);
    midGroup.add(outer, inner, inlay);

    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.26], [hx, 0.26], [-hx, -0.26], [hx, -0.26]].forEach(([ox, oy]) => {
      const stud = new THREE.Mesh(studGeo, mats.gold);
      stud.position.set(dp.x + ox, 0.62 + oy, -3.578);
      midGroup.add(stud);
    });
  }

  // 全部 20 根主束柱增补 PBR 雪瓷大理石八角柱础裙沿与皇家蓝柱头箍环
  const allPillarXs = [-27.6, -22.75, -16.25, -9.75, -3.25, 3.25, 9.75, 16.25, 22.75, 27.6];
  const collarBaseGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.14, 0.96));
  const capBlueRingGeo = tracker.geo(new THREE.TorusGeometry(0.35, 0.034, 6, 16));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.41, 0.022, 6, 16));

  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    [-3.45, 3.55].forEach((pz) => {
      const baseCollar = new THREE.Mesh(collarBaseGeo, mats.marblePlinth);
      baseCollar.position.set(px, 0.07, pz);
      const blueRing = new THREE.Mesh(capBlueRingGeo, mats.royalBlue);
      blueRing.rotation.x = Math.PI * 0.5;
      blueRing.position.set(px, 6.24, pz);
      const goldRing = new THREE.Mesh(capGoldRingGeo, mats.gold);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.set(px, 6.74, pz);
      midGroup.add(baseCollar, blueRing, goldRing);
    });
  }

  // ==========================================================================
  // 三、R4 地坪压条精修、窗下融雪/窗露水镜（H.createWetPuddleMirror）与全场接触阴影
  // ==========================================================================
  const floorPolishGroup = new THREE.Group();
  floorPolishGroup.name = 'academy_cloister_floor_trim_and_puddles';
  group.add(floorPolishGroup);

  // 3.1 长廊中央皇家蓝金嵌石步行道两侧超低矮鎏金压边条与星纹铜扣（高度 <= 0.026m，绝对不绊脚挡路）
  const edgeRailGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.018, 0.055));
  const edgeBlueGeo = tracker.geo(new THREE.BoxGeometry(49.6, 0.014, 0.11));
  [-1.18, 1.38].forEach((rz) => {
    const goldStrip = new THREE.Mesh(edgeRailGeo, mats.antiqueBrass);
    goldStrip.position.set(0, 0.011, rz);
    const blueEdge = new THREE.Mesh(edgeBlueGeo, mats.royalBlue);
    blueEdge.position.set(0, 0.009, rz + (rz < 0 ? -0.06 : 0.06));
    floorPolishGroup.add(goldStrip, blueEdge);
  });

  // 沿压边条每隔 3.25m 点缀低矮黄铜菱钉锚座（InstancedMesh）
  {
    const rivetXs = [];
    for (let rx = -22.75; rx <= 22.76; rx += 3.25) rivetXs.push(rx);
    const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.018, 8));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mats.gold, rivetXs.length * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < rivetXs.length; i++) {
      for (const rz of [-1.18, 1.38]) {
        dummy.position.set(rivetXs[i], 0.015, rz);
        dummy.rotation.set(0, Math.PI / 8, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    floorPolishGroup.add(rivetInst);
  }

  // 5 扇后壁拱门门槛雪瓷精雕石阶压条
  doorArchSpecs.forEach((da) => {
    const brassNos = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(da.w + 0.66, 0.022, 0.06)),
      mats.gold
    );
    brassNos.position.set(da.x, 0.145, -3.08);
    floorPolishGroup.add(brassNos);
  });

  // 3.2 3 处清浅融雪/窗露水光镜面（H.createWetPuddleMirror，支持主角走过踏水涟漪）
  //     精准错开全部 7 处传送门与微交互印记，承接两扇高窗与西拱门冬雪反光！
  const puddleSpecs = [
    // ① 西端雪庭拱门内侧融雪镜面（承接门外冷蓝雪光）
    { x: -20.4, z: 0.25, rx: 1.24, rz: 0.74, ry: 0.18, color: 0x9ec9f6, opacity: 0.68, seed: 401 },
    // ② 西落地拱窗前窗露水光镜面（hero/props 黄金取景位，倒映尖拱窗与斜切暖光！）
    { x: -4.15, z: -0.35, rx: 1.12, rz: 0.64, ry: -0.16, color: 0xa4cff8, opacity: 0.66, seed: 419 },
    // ③ 东落地拱窗前窗露水光镜面（对称光影呼应）
    { x: 4.15,  z: -0.28, rx: 1.08, rz: 0.62, ry: 0.22, color: 0xa0cbf4, opacity: 0.65, seed: 431 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.014,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    floorPolishGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 3.3 全场既有与新增落地物件接触阴影（H.createContactShadowDecal）
  // 全部 20 根哥特束柱柱脚阴影
  for (let i = 0; i < allPillarXs.length; i++) {
    const px = allPillarXs[i];
    addContactShadow(px, -3.42, 1.38, 1.32, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(px, 3.52,  1.38, 1.32, 0.42, { shape: 'rect', y: 0.009 });
  }

  // 5 扇后壁拱门门阶底座阴影
  doorArchSpecs.forEach((da) => {
    addContactShadow(da.x, -3.32, da.w + 1.15, 0.98, 0.38, { shape: 'rect', y: 0.008 });
  });

  // 东西端大拱门两侧厚重石墩阴影
  [-26.8, 26.8].forEach((ex) => {
    addContactShadow(ex, -3.25, 1.75, 2.75, 0.44, { shape: 'rect', y: 0.009 });
    addContactShadow(ex, 3.25,  1.75, 2.75, 0.44, { shape: 'rect', y: 0.009 });
  });

  // 8 座窗台雕花花箱底座阴影（含 x=-3.6, z=2.58 特写花箱）
  const basePlanters = [
    [-19.5, 3.05], [-13.0, 3.05], [-6.5, 3.05], [-3.6, 2.58],
    [6.5, 3.05], [13.0, 3.05], [19.5, 3.05], [24.5, 3.05],
  ];
  for (let i = 0; i < basePlanters.length; i++) {
    addContactShadow(basePlanters[i][0], basePlanters[i][1], 2.38, 1.08, 0.44, { shape: 'rect', y: 0.009 });
  }

  // 4 张后壁古典木长凳阴影
  [-14.8, -4.8, 5.2, 14.8].forEach((bx) => {
    addContactShadow(bx, -2.72, 2.32, 1.04, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 风琴柱廊魔导音叉共鸣台底座阴影 & 冰系静室双侧冰晶棱簇阴影
  addContactShadow(3.8, 1.85, 1.32, 1.32, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(6.08, -3.40, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(8.92, -3.40, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.009 });

  // 前后墙踢脚台沿连续柔和环境光遮蔽暗带（8 段拼接覆盖 54m 长廊）
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -3.26, 6.4, 0.44, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 3.34,  6.4, 0.42, 0.26, { shape: 'rect', y: 0.007 });
  }

  // ==========================================================================
  // 四、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;
  let frameTick = 0;

  function update(dt, elapsed, env = {}) {
    const t = elapsed || 0;
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const sunF = typeof e.sunFactor === 'number' ? e.sunFactor : 1.0;
    const flash = typeof e.lightningFlash === 'number' ? e.lightningFlash : 0.0;

    // 1. 前景覆霜常春藤、冰霜花蔓与雪松丛微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(t, e);
    }

    // 2. 哥特拱券更新（如含彩窗/材质响应）
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(t, e);
    }

    // 3. 前景皇家蓝金垂旗错相缓摆（软件渲染隔帧节流，首帧全量同步）
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    const bannerStrength = 0.36 + wind * 1.35;
    for (let i = start; i < drapedBanners.length; i += stride) {
      const item = drapedBanners[i];
      item.banner.sway(t + item.phase, bannerStrength * item.strengthScale);
    }
    frameTick++;

    // 4. 融雪/窗露水光镜面天色反射 + 主角踏水动态涟漪
    const hasPlayer = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(e.playerX - lastPlayerX, e.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(t, e);
      if (playerMoved && t - wp.lastStepTime > 0.34) {
        const dx = e.playerX - wp.x;
        const dz = e.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = t;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = e.playerX;
      lastPlayerZ = e.playerZ;
    }

    // 5. 全场接触阴影随昼夜亮度微调，雪帽响应雷电微光
    const shadowScale = 0.74 + 0.26 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    mats.snowCap.emissiveIntensity = 0.05 + flash * 0.42;
  }

  function dispose() {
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
 * js/world3d/layers/academy_cloister/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 哥特教学回廊 (academy_cloister) — 英雄级学术器物、生活烟火气与原著微交互精修层（Props Layer）
 *
 * 严格零 import 铁律：全部依赖由 enhanceProps(THREE, ctx, built) 注入，支持 ESM 与 file:// 双轨加载。
 * 核心层次（R5 + R6 + R7 + R8 + 1080p 低模可逆替换）：
 *   1. 可逆隐藏并原位替换基底低模件（dispose() 100% 还原）：
 *      - 8 座窗台花箱中 64 枚低模 IcosahedronGeometry 冬青球与 40 枚硬锥风铃花（保留 x=-3.6 交互绽放冰花与水壶），
 *        原位换装冬日 snowPine + frostBloom 高精度 H.createLayeredFoliageCluster 与 Lathe/Tube 精雕冰蓝风铃草；
 *      - 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（ConeGeometry），原位换装 LatheGeometry 水滴柔焰与暖金辉晕。
 *   2. R5 英雄级学术招牌器物组：
 *      - 4 座雪瓷哥特壁龛学术雕塑组（LatheGeometry 大理石基座 + 鎏金铜牌 + 贤者半身雕像 + 星环）；
 *      - 窗下雕花雪瓷石凳（x=0, z=2.92）与学生遗落水/冰双修教材书堆（H.createDetailedBookstack + 牛皮书带）
 *        + 摊开手写双系魔法阵笔记 + 雕花鹅毛笔与钴蓝水晶墨水瓶；另丰富两张北侧木长凳书卷与讲义卷轴；
 *      - 4 幅廊道巴洛克描金框壁挂油画与「圣阿斯拉荣誉榜」（H.createOrnateFramePainting，withPointLight: false）；
 *      - 6 盏银蓝魔导水晶立柱灯（H.createCarvedLanternPost，withLight: false，晨昏星夜自动呼吸）。
 *   3. R6 次级微细节与生活烟火气：
 *      - 4 座窗台耐寒霜花银藤高脚石钵（严守冬日冷雅蓝银配色，零亮粉）；
 *      - 4 面壁挂褶皱皇家蓝金院旗（H.createDrapedFabricBanner）；
 *      - 墙根散落遗失草稿纸页与冬日冰白雪瓣（H.createGroundScatterCluster）。
 *   4. R7 沿哥特高窗斜切入廊的体积窗光金青浮尘（H.createSunbeamDustMotes），零每帧 GC。
 *   5. R8 3 处贴合原著第二卷圣阿斯拉课间氛围的 [E] 微交互（与基底 7 出口 + 4 交互距离均 >= 2.28m）。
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

/** 定制贴图 1：壁龛雕塑鎏金铜铭牌 */
function createPlaqueTex(THREE, tracker, title, sub) {
  const c = makeSafeCanvas(256, 80);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 256, 80);
  bg.addColorStop(0, '#13244a');
  bg.addColorStop(0.5, '#1d3770');
  bg.addColorStop(1, '#101f40');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 80);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 72);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(10, 10, 236, 60);

  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px "Microsoft YaHei", Georgia, serif';
  ctx.fillText(title, 128, 30);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(sub, 128, 56);

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 2：摊开的水/冰双系魔法阵手写笔记页 */
function createDualMagicNotesTex(THREE, tracker) {
  const w = 512;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润羊皮纸双页底色 + 中缝阴影
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(0, 0, w, h);
  const gutter = ctx.createLinearGradient(w * 0.5 - 24, 0, w * 0.5 + 24, 0);
  gutter.addColorStop(0, 'rgba(92, 68, 42, 0)');
  gutter.addColorStop(0.5, 'rgba(72, 52, 30, 0.34)');
  gutter.addColorStop(1, 'rgba(92, 68, 42, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.5 - 24, 0, 48, h);

  // 左右页纤细淡蓝页框
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w * 0.5 - 32, h - 32);
  ctx.strokeRect(w * 0.5 + 16, 16, w * 0.5 - 32, h - 32);

  // 左页：冰晶六芒构型与水系流转魔法阵手绘图
  const lcx = w * 0.25;
  const lcy = 148;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lcx, lcy, 58, 0, Math.PI * 2);
  ctx.stroke();

  // 六芒寒冰星阵
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI * 0.5 + tri * Math.PI;
      const px = lcx + Math.cos(a) * 56;
      const py = lcy + Math.sin(a) * 56;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = tri === 0 ? '#1d4ed8' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(lcx, lcy, 7, 0, Math.PI * 2);
  ctx.fill();

  // 左页标题与脚注
  ctx.fillStyle = '#142c63';
  ctx.font = 'bold 16px "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.fillText('水 / 冰双系共鸣构型', lcx, 44);
  ctx.fillStyle = '#475569';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillText('Ⅰ. 水核稳流 → Ⅱ. 零度晶化', lcx, 256);
  ctx.fillText('注：咏唱前需稳住魔力呼吸节拍', lcx, 282);

  // 右页：清秀工整手写课堂笔记与批注
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 16px "Microsoft YaHei", serif';
  ctx.textAlign = 'left';
  ctx.fillText('课间手记 · 圣阿斯拉回廊', w * 0.5 + 28, 46);

  const lines = [
    '• 安娜导师水系课要点：',
    '  凝水为镜，忌急躁耗蓝。',
    '• 艾诺导师冰系八座静室：',
    '  「冰非死寂，乃澄澈秩序」',
    '• 无咏唱过渡练习进度：',
    '  水弹 ✓  冰棱 ✓  霜步 ○',
    '• 下课后约定：',
    '  先去图书馆，再去食堂',
    '  抢黄昏限定的焦糖布丁！',
  ];
  ctx.fillStyle = '#2f3a4d';
  ctx.font = '13px "Microsoft YaHei", serif';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], w * 0.5 + 26, 78 + i * 26);
  }

  // 右下角细淡墨水渍与雪花小涂鸦
  ctx.fillStyle = 'rgba(22, 88, 235, 0.22)';
  ctx.beginPath();
  ctx.arc(w - 46, h - 38, 9, 0, Math.PI * 2);
  ctx.fill();

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 3：历届首席与优等生荣誉榜（嵌于巴洛克描金画框） */
function createHonorRollTex(THREE, tracker) {
  const w = 384;
  const h = 480;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝丝绒底衬 + 鎏金框线
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1f4b');
  bg.addColorStop(0.5, '#16357d');
  bg.addColorStop(1, '#0e2252');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // 顶部八芒雪晶校徽
  const cx = w * 0.5;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, 66, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 20 : 8;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, 66 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 22px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('圣阿斯拉 · 荣誉首席榜', cx, 118);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('HONOR ROLL · ST. ASRA ACADEMY', cx, 140);

  // 羊皮纸名录面板
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(34, 158, w - 68, 286);
  ctx.strokeStyle = '#cfa968';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 158, w - 68, 286);

  const entries = [
    ['★ 冰系八座特修席', '艾诺导师审定 · 本届优等'],
    ['  希尔维亚·维斯特利亚', '水/冰双系 · 十二岁特招优等'],
    ['★ 炽焰魔导实践席', '高阶咏唱与实战优等'],
    ['  夏洛特·洛兰', '火系一班 · 演武连胜纪录'],
    ['★ 风系灵动测风席', '速咏与气流操控优等'],
    ['  诺艾儿·克莱尔', '风系二班 · 观测社干事'],
    ['★ 学院历代名言', '「静心观雪，真理自明」'],
  ];
  ctx.textAlign = 'left';
  for (let i = 0; i < entries.length; i++) {
    const y = 186 + i * 36;
    ctx.fillStyle = i % 2 === 0 ? '#1645a8' : '#1e293b';
    ctx.font = i % 2 === 0 ? 'bold 14px "Microsoft YaHei", serif' : 'bold 15px "Microsoft YaHei", serif';
    ctx.fillText(entries[i][0], 48, y);
    ctx.fillStyle = '#475569';
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillText(entries[i][1], 56, y + 16);
  }

  return createCanvasTex(THREE, tracker, c);
}

/** 定制贴图 4：圣阿斯拉冬日雪庭与钟塔古典油画（挂于廊道壁面） */
function createAcademyWinterPaintingTex(THREE, tracker) {
  const w = 384;
  const h = 288;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 冬日清澄蓝天与暖阳云霞
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#2c5ba8');
  sky.addColorStop(0.48, '#7eb4e8');
  sky.addColorStop(1, '#eaf4ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 远山雪峰
  ctx.fillStyle = '#bfd6f2';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.lineTo(68, 128);
  ctx.lineTo(140, 166);
  ctx.lineTo(228, 108);
  ctx.lineTo(318, 152);
  ctx.lineTo(384, 122);
  ctx.lineTo(384, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  // 雪庭地面
  const snow = ctx.createLinearGradient(0, 188, 0, h);
  snow.addColorStop(0, '#e8f3ff');
  snow.addColorStop(1, '#c8ddf5');
  ctx.fillStyle = snow;
  ctx.fillRect(0, 188, w, h - 188);

  // 圣阿斯拉蓝白主塔与钟楼剪影
  ctx.fillStyle = '#f2f7ff';
  ctx.fillRect(156, 78, 54, 124);
  ctx.fillRect(92, 134, 68, 68);
  ctx.fillRect(206, 138, 76, 64);

  // 皇家蓝尖顶屋面
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.moveTo(150, 78);
  ctx.lineTo(183, 24);
  ctx.lineTo(216, 78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(86, 134);
  ctx.lineTo(126, 98);
  ctx.lineTo(164, 134);
  ctx.closePath();
  ctx.fill();

  // 鎏金钟盘
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(183, 106, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 覆雪雪松剪影
  const pines = [[46, 210, 42], [296, 206, 48], [336, 214, 38], [84, 216, 32]];
  for (let i = 0; i < pines.length; i++) {
    const [px, py, ph] = pines[i];
    ctx.fillStyle = '#254a54';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.42, py);
    ctx.lineTo(px - ph * 0.42, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px + ph * 0.25, py - ph * 0.45);
    ctx.lineTo(px - ph * 0.25, py - ph * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  return createCanvasTex(THREE, tracker, c);
}

/**
 * 构建单座：回廊雪瓷哥特壁龛 + 学术半身雕像（LatheGeometry 基座 + 鎏金铭牌 + 星环）
 */
function buildAcademicBustNiche(THREE, tracker, H, worldTex, mats, {
  title = '贤者星穹塑像',
  sub = 'FOUNDING ARCHMAGE',
  accentColor = 0x7dd3fc,
  seed = 1,
} = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 0.92,
    opacity: 0.44,
    y: 0.009,
    shape: 'rect',
  }));

  // 1. 壁龛皇家蓝凹背板 + 斜角雪瓷哥特尖拱龛框
  const backPanel = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.92, 2.55, 0.08)),
    mats.royalBlueVelvet
  );
  backPanel.position.set(0, 1.82, -0.24);
  root.add(backPanel);

  const nicheArch = H.createExtrudedGothicArch(tracker, {
    width: 0.92,
    height: 3.15,
    frameWidth: 0.14,
    depth: 0.26,
    springRatio: 0.72,
    color: 0xeef5fe,
    accentColor: 0xe5c16b,
    tracery: false,
    stainedGlass: false,
    pillarBases: false,
    withShadow: false,
  });
  nicheArch.position.set(0, 0.46, -0.15);
  root.add(nicheArch);

  // 2. LatheGeometry 精雕雪瓷大理石高脚基座（含皇家蓝腰环与鎏金铭牌）
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.18, 0.88),
    new THREE.Vector2(0.24, 1.02),
    new THREE.Vector2(0.32, 1.12),
    new THREE.Vector2(0.32, 1.20),
    new THREE.Vector2(0.002, 1.20),
  ];
  const pedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 12)), mats.porcelainMarble);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  pedestal.position.z = 0.04;
  root.add(pedestal);

  const pedBlueRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.022, 8, 20)), mats.royalBlue);
  pedBlueRing.rotation.x = Math.PI * 0.5;
  pedBlueRing.position.set(0, 0.86, 0.04);
  const pedGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.018, 8, 24)), mats.gold);
  pedGoldRing.rotation.x = Math.PI * 0.5;
  pedGoldRing.position.set(0, 1.16, 0.04);
  root.add(pedBlueRing, pedGoldRing);

  // 鎏金铭牌（CanvasTexture）
  const plaqueBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.15, 0.028)), mats.gold);
  plaqueBacking.position.set(0, 0.62, 0.24);
  root.add(plaqueBacking);
  const plaqueTex = createPlaqueTex(THREE, tracker, title, sub);
  if (plaqueTex) {
    const plaqueFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.42, 0.12)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.32,
        metalness: 0.25,
      }))
    );
    plaqueFace.position.set(0, 0.62, 0.256);
    root.add(plaqueFace);
  }

  // 3. 多部件雪瓷大理石魔导贤者半身塑像（肩披长袍 + 颈部 + 雕面头冠 + 悬浮星穹金环）
  const bustGroup = new THREE.Group();
  bustGroup.position.set(0, 1.21, 0.04);

  const bustSocle = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.15, 0),
      new THREE.Vector2(0.11, 0.06),
      new THREE.Vector2(0.08, 0.14),
      new THREE.Vector2(0.13, 0.18),
    ], 14)),
    mats.porcelainSculpt
  );
  const chest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 16, 12)), mats.porcelainSculpt);
  chest.scale.set(1.25, 0.92, 0.72);
  chest.position.set(0, 0.32, 0);
  chest.castShadow = true;

  // 披肩褶皱与胸前学院徽章
  const cloakFold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.055, 8, 18, Math.PI * 1.15)), mats.porcelainMarble);
  cloakFold.rotation.set(0.55, 0, -Math.PI * 0.08);
  cloakFold.position.set(0, 0.34, 0.05);
  const brooch = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
  brooch.position.set(0, 0.35, 0.18);

  const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.078, 0.16, 12)), mats.porcelainSculpt);
  neck.position.set(0, 0.56, 0.01);

  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 16, 14)), mats.porcelainSculpt);
  head.scale.set(0.88, 1.14, 0.96);
  head.position.set(0, 0.72, 0.02);
  head.castShadow = true;

  // 贤者月桂星冠与脑后星穹细环
  const diadem = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.016, 8, 18, Math.PI * 1.25)), mats.gold);
  diadem.rotation.set(0.45, 0, -Math.PI * 0.12);
  diadem.position.set(0, 0.80, 0.04);

  const astralRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astralRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.014, 8, 28)), astralRingMat);
  astralRing.position.set(0, 0.72, -0.10);

  const astralStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  astralStar.position.set(0, 1.04, -0.10);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: accentColor,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.72, -0.06);
  halo.scale.set(1.15, 1.15, 1);

  bustGroup.add(bustSocle, chest, cloakFold, brooch, neck, head, diadem, astralRing, astralStar, halo);
  root.add(bustGroup);

  let pulseTimer = 0;

  return {
    group: root,
    triggerInspect() {
      pulseTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (pulseTimer > 0) pulseTimer = Math.max(0, pulseTimer - dt);
      const boost = pulseTimer > 0 ? Math.sin(Math.min(1, pulseTimer / 3.2) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.28 + ((env && env.duskFactor) || 0) * 0.18;

      astralRing.rotation.z = elapsed * (0.45 + boost * 2.4) + seed;
      astralStar.rotation.y = elapsed * (1.2 + boost * 3.5);
      astralRingMat.opacity = Math.min(0.95, 0.28 + nightBoost * 0.45 + boost * 0.55);
      haloMat.opacity = Math.min(0.88, 0.16 + nightBoost * 0.30 + boost * 0.56);
      const sc = 1.05 + boost * 0.55 + Math.sin(elapsed * 2.2 + seed) * 0.06;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级：窗下雕花雪瓷石凳 + 遗落水/冰双修教材书堆 + 摊开魔法阵手记 + 鹅毛笔墨水瓶
 */
function buildHeroStudyBenchAssembly(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 1. 落地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.38,
    d: 1.12,
    opacity: 0.44,
    y: 0.009,
    shape: 'rect',
  }));

  // 2. 雪瓷雕花石凳本体（高 0.54m）
  [-0.68, 0.68].forEach((lx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.10, 0.56)), mats.porcelainStone);
    foot.position.set(lx, 0.05, 0);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.36, 0.46)), mats.porcelainMarble);
    pier.position.set(lx, 0.28, 0);
    pier.castShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.036, 0.50)), mats.gold);
    goldBand.position.set(lx, 0.44, 0);
    root.add(foot, pier, goldBand);
  });
  const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.10, 0.16)), mats.porcelainStone);
  tieBeam.position.set(0, 0.22, 0);
  const seatBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.06, 0.56)), mats.porcelainStone);
  seatBase.position.y = 0.47;
  const seatTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.08, 0.62)), mats.porcelainMarble);
  seatTop.position.y = 0.52;
  seatTop.castShadow = true;
  seatTop.receiveShadow = true;
  const royalInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.026, 0.635)), mats.royalBlue);
  royalInlay.position.y = 0.50;
  root.add(tieBeam, seatBase, seatTop, royalInlay);

  const benchY = 0.562;

  // 3. 石凳左侧：H.createDetailedBookstack + 牛皮书带与黄铜搭扣
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: false,
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 19,
    withShadow: true,
  });
  bookstack.position.set(-0.56, benchY, 0.02);
  bookstack.rotation.y = 0.22;

  // 捆书十字牛皮带与黄铜搭扣
  const strapH = 0.28;
  const strapW = 0.35;
  const strapD = 0.44;
  [-strapW * 0.5, strapW * 0.5].forEach((sx) => {
    const s = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.015, strapH, 0.032)), mats.leather);
    s.position.set(sx, strapH * 0.5, 0);
    bookstack.add(s);
  });
  const topStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW + 0.018, 0.015, 0.032)), mats.leather);
  topStrap.position.set(0, strapH, 0);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.016, 0.052)), mats.gold);
  buckle.position.set(0, strapH + 0.012, 0);
  bookstack.add(topStrap, buckle);
  root.add(bookstack);

  // 4. 石凳中央：摊开的水/冰双修魔法阵手写笔记（交互时优雅浮起发蓝金微光！）
  const noteRig = new THREE.Group();
  noteRig.position.set(0.08, benchY, 0.04);
  noteRig.rotation.y = -0.14;

  const noteCoverL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.32)), mats.royalBlue);
  noteCoverL.position.set(-0.122, 0.008, 0);
  noteCoverL.rotation.z = 0.05;
  const noteCoverR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.32)), mats.royalBlue);
  noteCoverR.position.set(0.122, 0.008, 0);
  noteCoverR.rotation.z = -0.05;

  // 微微拱起的摊开书页曲面
  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(0.45, 0.295, 20, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spos = spreadGeo.attributes.position;
  for (let i = 0; i < spos.count; i++) {
    const x = spos.getX(i);
    const halfT = Math.abs(x) / 0.225;
    spos.setY(i, 0.018 + Math.sin(halfT * Math.PI) * 0.022 + halfT * 0.006);
  }
  spos.needsUpdate = true;
  spreadGeo.computeVertexNormals();

  const noteTex = createDualMagicNotesTex(THREE, tracker);
  const notePageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(noteTex ? { map: noteTex } : { color: 0xf8f0dc }),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.06,
    roughness: 0.80,
    side: THREE.DoubleSide,
  }));
  const notePages = new THREE.Mesh(spreadGeo, notePageMat);

  // 冰蓝丝带书签从书脊垂出
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.024, 0.02),
    new THREE.Vector3(0.02, 0.022, 0.16),
    new THREE.Vector3(0.04, -0.004, 0.22),
  ]);
  const ribbon = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ribbonCurve, 10, 0.0048, 6, false)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.45 }))
  );

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const noteHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const noteHalo = new THREE.Sprite(noteHaloMat);
  noteHalo.position.set(0, 0.18, 0);
  noteHalo.scale.set(0.65, 0.55, 1);

  noteRig.add(noteCoverL, noteCoverR, notePages, ribbon, noteHalo);
  root.add(noteRig);

  // 5. 石凳右侧：黄铜小托盘 + 切面钴蓝水晶墨水瓶 + 雕花白羽鹅毛笔
  const inkSet = new THREE.Group();
  inkSet.position.set(0.58, benchY, 0.04);

  const tray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.014, 16)), mats.gold);
  tray.position.y = 0.007;
  const bottleBody = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.014),
      new THREE.Vector2(0.048, 0.014),
      new THREE.Vector2(0.052, 0.068),
      new THREE.Vector2(0.024, 0.095),
      new THREE.Vector2(0.028, 0.118),
      new THREE.Vector2(0.020, 0.122),
    ], 8)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1e40af,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.22,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }))
  );
  const bottleCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.004, 6, 14)), mats.gold);
  bottleCollar.rotation.x = Math.PI * 0.5;
  bottleCollar.position.y = 0.108;

  // 插于墨水瓶中的雕花白羽鹅毛笔
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.005, 0.11, 0);
  quillGroup.rotation.set(0.18, 0.35, -0.34);
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.012, 0.10, 0),
    new THREE.Vector3(0.045, 0.24, 0.01),
    new THREE.Vector3(0.09, 0.35, 0.02),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(shaftCurve, 12, 0.0045, 6, false)), mats.gold);
  const featherBlade = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.036, 0.24, 5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.55 }))
  );
  featherBlade.scale.set(0.28, 1.0, 1.15);
  featherBlade.position.set(0.056, 0.24, 0.012);
  featherBlade.rotation.z = -0.24;
  quillGroup.add(quillShaft, featherBlade);

  inkSet.add(tray, bottleBody, bottleCollar, quillGroup);
  root.add(inkSet);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.8;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.8) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.24;

      noteRig.position.y = benchY + lift * 0.15 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      noteRig.rotation.x = -0.16 * lift;
      notePageMat.emissiveIntensity = 0.06 + nightBoost + lift * 0.58;
      noteHaloMat.opacity = Math.min(0.88, 0.18 + 0.08 * Math.sin(elapsed * 2.5) + nightBoost * 0.35 + lift * 0.58);
      const sc = 0.62 + lift * 0.52 + 0.06 * Math.sin(elapsed * 3.0);
      noteHalo.scale.set(sc, sc * 0.85, 1);
      quillGroup.rotation.z = -0.34 + Math.sin(elapsed * 1.9) * 0.035 + lift * 0.18;
    },
  };
}

/**
 * 构建单座：圣阿斯拉银蓝魔晶立柱灯（H.createCarvedLanternPost，严格 withLight: false，晨昏星夜自动呼吸）
 */
function buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 2.75, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.42,
    y: 0.009,
    shape: 'oval',
  }));

  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.36, 0.20, 8)), mats.porcelainMarble);
  plinth.position.y = 0.10;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.32, 0.06, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.13;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.018, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.20;
  root.add(plinth, plinthBlue, plinthGold);

  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x264170,
    goldTrim: true,
    withLight: false, // 严格遵守零新增 PointLight 预算铁律
    withShadow: false,
    scale: 0.90,
  });
  lantern.position.y = 0.20;
  root.add(lantern);

  // 顶部悬浮冰蓝圣晶 + 金环 + 柔光 Halo
  const crystalY = 0.20 + height * 0.90 + 0.98;
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.90,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), crystalMat);
  crystal.scale.set(0.82, 1.48, 0.82);
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.012, 8, 22)), mats.gold);
  ring.rotation.x = Math.PI * 0.36;

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.32, 1.32, 1);

  crystalRig.add(crystal, ring, halo);
  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const isDawn = env && env.timeOfDay === 'dawn' ? 0.85 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const active = Math.min(1.25, Math.max(nightF * 1.15, isDawn, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + idx * 1.35);
      crystalRig.position.y = crystalY + Math.sin(elapsed * 2.2 + idx) * 0.055;
      crystal.rotation.y = elapsed * (0.95 + active * 0.5) + idx;
      ring.rotation.z = -elapsed * 0.85 + idx;

      crystalMat.emissiveIntensity = (0.45 + breath * 0.25 + active * (0.9 + breath * 0.7)) + flash * 1.5;
      haloMat.opacity = Math.min(0.88, (0.22 + active * 0.42) * (0.74 + breath * 0.34));
      const sc = 1.15 + active * 0.42 + breath * 0.16;
      halo.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建单个高精花箱内冬日植被替换簇（snowPine + frostBloom + 精雕 Lathe/Tube 冰蓝风铃草，严禁粉红）
 */
function buildPlanterWinterFlora(THREE, tracker, H, mats, { isHero = false, seed = 1 } = {}) {
  const root = new THREE.Group();

  // 耐寒矮生雪松针叶丛 + 冰蓝霜花叶簇（H.createLayeredFoliageCluster flowerbed）
  const pineCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: 1.62,
    height: isHero ? 0.42 : 0.64,
    depth: 0.48,
    layers: 7,
    color: 0xeaf5ff,
    swayAmp: 0.028,
    withShadow: false,
    seed: seed * 17 + 5,
  });
  pineCluster.position.set(0, 0.56, -0.02);
  root.add(pineCluster);

  const frostCluster = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.56,
    height: isHero ? 0.34 : 0.48,
    depth: 0.44,
    layers: 6,
    color: 0xe6f4ff,
    swayAmp: 0.042,
    withShadow: false,
    seed: seed * 29 + 13,
  });
  frostCluster.position.set(0, 0.58, 0.05);
  root.add(frostCluster);

  // 垂出石花箱前缘的覆霜银绿常春藤小蔓
  const rimVine = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 1.48,
    height: 0.44,
    depth: 0.14,
    layers: 4,
    color: 0xd4eaf6,
    swayAmp: 0.035,
    withShadow: false,
    seed: seed * 43 + 7,
  });
  rimVine.position.set(0, 0.60, 0.32);
  root.add(rimVine);

  // 精雕弧形冰蓝风铃草花茎与 LatheGeometry 铃铛花冠（特写花箱避让 y=0.95..1.08 的交互绽放霜花）
  const bellProfile = [
    new THREE.Vector2(0.004, 0.072),
    new THREE.Vector2(0.020, 0.060),
    new THREE.Vector2(0.034, 0.030),
    new THREE.Vector2(0.048, 0.008),
    new THREE.Vector2(0.055, 0.0),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 8));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.011, 6, 6));
  const stems = [];

  const xs = isHero ? [-0.72, -0.44, 0.42, 0.68] : [-0.66, -0.32, 0.02, 0.34, 0.66];
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i];
    const dir = i % 2 === 0 ? 1 : -1;
    const sh = isHero ? 0.28 : 0.36 + (i % 3) * 0.06;
    const sg = new THREE.Group();
    sg.position.set(sx, 0.58, (i % 2 === 0 ? 0.08 : -0.06));

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.04, sh * 0.64, 0.02),
      new THREE.Vector3(dir * 0.11, sh, 0.06),
      new THREE.Vector3(dir * 0.15, sh - 0.05, 0.08),
    ]);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 8, 0.007, 5, false)), mats.frostStem);
    const bell = new THREE.Mesh(bellGeo, mats.frostBell);
    bell.position.set(dir * 0.15, sh - 0.115, 0.08);
    bell.rotation.z = -dir * 0.18;
    const st = new THREE.Mesh(stamenGeo, mats.stamenGold);
    st.position.set(dir * 0.15, sh - 0.115, 0.08);
    sg.add(stem, bell, st);
    root.add(sg);
    stems.push({ g: sg, phase: seed * 1.4 + i * 1.2 });
  }

  return {
    group: root,
    update(elapsed, env) {
      pineCluster.update(elapsed, env);
      frostCluster.update(elapsed, env);
      rimVine.update(elapsed, env);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const amp = 0.035 + wind * 0.08;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        s.g.rotation.z = Math.sin(elapsed * 2.0 + s.phase) * amp;
        s.g.rotation.x = Math.cos(elapsed * 1.5 + s.phase) * amp * 0.5;
      }
    },
  };
}

/* ============================================================================
 * 细部器物增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_cloister_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const restorers = [];
  const detachedNodes = [];
  const softFlames = [];
  const updaters = [];

  // 共享圣阿斯拉雪瓷 / 皇家蓝 / 香槟金 / 冬青冷绿材质库
  const stoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('porcelain') : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fe,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })),
    porcelainSculpt: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.80,
      clearcoatRoughness: 0.14,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0ebf7,
      ...(stoneTex ? { map: stoneTex } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c68,
      roughness: 0.84,
      metalness: 0.06,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.88,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.06,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    frostStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x265e4d,
      roughness: 0.76,
    })),
    frostBell: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5ff,
      emissive: new THREE.Color(0x1d62d8),
      emissiveIntensity: 0.30,
      roughness: 0.20,
      clearcoat: 0.88,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    })),
    stamenGold: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
  };

  // ==========================================================================
  // 1. 1080p 低模扫描可逆隐藏 + 原位高精替换（窗台花箱低模球 + 吊灯硬圆锥烛焰）
  // ==========================================================================
  const softFlameOuterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.028),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.012, 0.128),
    new THREE.Vector2(0.002, 0.155),
  ], 10));
  const softFlameInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.008),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.012, 0.078),
    new THREE.Vector2(0.002, 0.105),
  ], 8));
  const softFlameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffc864,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const softFlameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
  }));
  const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd782,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 1a. 隐藏 8 座花箱中低模 IcosahedronGeometry(0.18) 冬青球与 ConeGeometry(0.075, 0.14) 粗糙花锥
      //     严格放行特写花箱(x=-3.6)中 radius=0.065, height=0.21 的交互绽放霜花花瓣！
      if (gType === 'IcosahedronGeometry' && Math.abs((p.radius || 0) - 0.18) < 0.03 && tmpW.z > 2.0) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.075) < 0.008 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.z > 2.0 &&
        tmpW.y < 1.5
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });
        return;
      }

      // 1b. 隐藏 4 盏拱顶吊灯上 24 枚硬圆锥烛焰（ConeGeometry 0.045 × 0.14 @ world y ≈ 6.48），
      //     并在其父节点原位换装水滴柔焰 + 暖金光晕（随吊灯同步缓摆，dispose 完整卸除还原）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((p.radius || 0) - 0.045) < 0.006 &&
        Math.abs((p.height || 0) - 0.14) < 0.015 &&
        tmpW.y > 5.8 &&
        tmpW.y < 7.2 &&
        obj.parent
      ) {
        const prev = obj.visible;
        obj.visible = false;
        restorers.push(() => { try { obj.visible = prev; } catch (_) {} });

        const flameRig = new THREE.Group();
        flameRig.position.set(obj.position.x, obj.position.y - 0.07, obj.position.z);
        const outer = new THREE.Mesh(softFlameOuterGeo, softFlameOuterMat);
        const inner = new THREE.Mesh(softFlameInnerGeo, softFlameInnerMat);
        const halo = new THREE.Sprite(softFlameHaloMat);
        halo.position.y = 0.085;
        halo.scale.set(0.46, 0.46, 1);
        flameRig.add(outer, inner, halo);
        obj.parent.add(flameRig);
        detachedNodes.push(flameRig);
        softFlames.push({ rig: flameRig, phase: tmpW.x * 0.7 + obj.position.z * 2.1 });
      }
    });
  }

  // 在 8 座窗台花箱原位换装高精度冬日松针与冰蓝风铃草丛（零粉红！）
  const planterCoords = [
    { x: -19.5, z: 3.05, isHero: false, seed: 1 },
    { x: -13.0, z: 3.05, isHero: false, seed: 2 },
    { x: -6.5,  z: 3.05, isHero: false, seed: 3 },
    { x: -3.6,  z: 2.58, isHero: true,  seed: 4 },
    { x: 6.5,   z: 3.05, isHero: false, seed: 5 },
    { x: 13.0,  z: 3.05, isHero: false, seed: 6 },
    { x: 19.5,  z: 3.05, isHero: false, seed: 7 },
    { x: 24.5,  z: 3.05, isHero: false, seed: 8 },
  ];
  for (let i = 0; i < planterCoords.length; i++) {
    const pc = planterCoords[i];
    const flora = buildPlanterWinterFlora(THREE, tracker, H, mats, pc);
    flora.group.position.set(pc.x, 0, pc.z);
    group.add(flora.group);
    updaters.push((dt, elapsed, env) => flora.update(elapsed, env));
  }

  // ==========================================================================
  // 2. R5 英雄器物①：4 座雪瓷哥特壁龛学术雕塑组（核心交互位 x = -2.28 紧邻水系教室！）
  // ==========================================================================
  const bustSpecs = [
    { x: -2.28, z: -3.38, title: '贤者星穹塑像', sub: 'FOUNDING STAR SAGE', accent: 0x7dd3fc, seed: 11 },
    { x: 2.28,  z: -3.38, title: '霜晶先贤塑像', sub: 'FIRST FROST MAGUS',  accent: 0x93c5fd, seed: 23 },
    { x: -21.1, z: -3.38, title: '水律学宗塑像', sub: 'MASTER OF TIDES',    accent: 0x60a5fa, seed: 37 },
    { x: 21.1,  z: -3.38, title: '典籍院长塑像', sub: 'KEEPER OF ARCHIVES', accent: 0xc4b5fd, seed: 53 },
  ];
  const bustHandles = bustSpecs.map((bs) => {
    const bh = buildAcademicBustNiche(THREE, tracker, H, worldTex, mats, {
      title: bs.title,
      sub: bs.sub,
      accentColor: bs.accent,
      seed: bs.seed,
    });
    bh.group.position.set(bs.x, 0, bs.z);
    group.add(bh.group);
    updaters.push((dt, elapsed, env) => bh.update(dt, elapsed, env));
    return bh;
  });
  const heroSageBust = bustHandles[0];

  // ==========================================================================
  // 3. R5 英雄器物②：窗下雕花雪瓷石凳（x=0, z=2.92）与水/冰双修手记书堆 + 北侧长凳学具
  // ==========================================================================
  const heroStudyBench = buildHeroStudyBenchAssembly(THREE, tracker, H, worldTex, mats);
  heroStudyBench.group.position.set(0.0, 0, 2.92);
  heroStudyBench.group.rotation.y = Math.PI; // 面向走廊中央步行道
  group.add(heroStudyBench.group);
  updaters.push((dt, elapsed, env) => heroStudyBench.update(dt, elapsed, env));

  // 北侧两张靠落地窗的既有木长凳（x=-4.8, +5.2）增设高精课本堆与讲义羊皮纸卷
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.82 }));
  [
    { x: -5.28, z: -2.70, rotY: 0.32, seed: 41 },
    { x: 4.72,  z: -2.70, rotY: -0.28, seed: 67 },
  ].forEach((nb) => {
    const bs = H.createDetailedBookstack(tracker, {
      count: 3,
      openBook: true,
      openLayout: 'top',
      bookmark: true,
      leaning: 0,
      scale: 0.62,
      seed: nb.seed,
      withShadow: true,
    });
    bs.position.set(nb.x, 0.495, nb.z);
    bs.rotation.y = nb.rotY;
    group.add(bs);
    updaters.push((dt, elapsed) => bs.update(elapsed));

    // 紧邻书堆的系金丝羊皮纸讲义卷轴
    const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 10)), scrollMat);
    scroll.rotation.set(0.08, nb.rotY + 0.5, Math.PI * 0.5);
    scroll.position.set(nb.x + 0.28, 0.522, nb.z + 0.06);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.005, 6, 12)), mats.royalBlue);
    band.position.copy(scroll.position);
    band.rotation.y = nb.rotY + 0.5;
    group.add(scroll, band);
  });

  // ==========================================================================
  // 4. R5 英雄器物③：4 幅巴洛克描金框壁挂油画与「历届荣誉榜」（withPointLight: false）
  // ==========================================================================
  const honorRollTex = createHonorRollTex(THREE, tracker);
  const winterPaintingTex = createAcademyWinterPaintingTex(THREE, tracker);

  const wallFrameSpecs = [
    { x: -14.8, y: 3.15, z: -3.66, w: 1.66, h: 1.26, subject: 'alpine', customTex: winterPaintingTex, seed: 5 },
    { x: 10.75, y: 2.88, z: -3.66, w: 1.48, h: 1.84, subject: 'starry', customTex: honorRollTex,      seed: 12 },
    { x: 14.8,  y: 3.15, z: -3.66, w: 1.66, h: 1.26, subject: 'starry', customTex: null,              seed: 17 },
    { x: -24.8, y: 3.15, z: -3.66, w: 1.54, h: 1.20, subject: 'alpine', customTex: null,              seed: 23 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const frame = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.11,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xe5c16b,
      withLightBar: true,
      withPointLight: false, // 严格零新增 PointLight
    });
    frame.position.set(wf.x, wf.y, wf.z);

    if (wf.customTex) {
      const innerW = Math.max(0.2, wf.w - 0.30);
      const innerH = Math.max(0.2, wf.h - 0.30);
      const customMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: wf.customTex,
        emissiveMap: wf.customTex,
        emissive: new THREE.Color(0x93c5fd),
        emissiveIntensity: 0.10,
        roughness: 0.44,
        metalness: 0.05,
      }));
      const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(innerW, innerH)), customMat);
      face.position.z = 0.036;
      frame.add(face);
      updaters.push((dt, elapsed, env) => {
        const nb = ((env && env.nightFactor) || 0) * 0.24 + ((env && env.duskFactor) || 0) * 0.16;
        customMat.emissiveIntensity = 0.08 + nb;
      });
    }

    group.add(frame);
    updaters.push((dt, elapsed, env) => frame.update(elapsed, env));
  }

  // ==========================================================================
  // 5. R5 英雄器物④：6 盏对称银蓝魔导水晶立柱灯（withLight: false，自动呼吸）
  // ==========================================================================
  const lanternCoords = [
    { x: -20.2, z: -3.02, h: 2.75 },
    { x: 20.2,  z: -3.02, h: 2.75 },
    { x: -5.65, z: -3.02, h: 2.68 },
    { x: 5.65,  z: -3.02, h: 2.68 },
    { x: -1.65, z: 2.96,  h: 2.52 },
    { x: 1.65,  z: 2.96,  h: 2.52 },
  ];
  for (let i = 0; i < lanternCoords.length; i++) {
    const lc = lanternCoords[i];
    const lp = buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: lc.h,
      idx: i,
    });
    lp.group.position.set(lc.x, 0, lc.z);
    group.add(lp.group);
    updaters.push((dt, elapsed, env) => lp.update(elapsed, env));
  }

  // ==========================================================================
  // 6. R6 次级微细节与生活烟火气：窗台冰蓝花钵 + 壁挂褶皱院旗 + 散落草稿纸与冬日雪瓣
  // ==========================================================================

  // 6a. 两扇真透景落地拱窗台（y=1.32）上的 4 座耐寒霜花银藤高脚石钵（严守冬雪冷色调）
  const sillPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.09, 0.05),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.15, 0.26),
  ], 12));
  const sillPotXs = [-4.64, -3.26, 3.26, 4.64];
  for (let i = 0; i < sillPotXs.length; i++) {
    const px = sillPotXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 1.32, -3.72);

    const pot = new THREE.Mesh(sillPotGeo, mats.porcelainMarble);
    const potRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.010, 6, 16)), mats.royalBlue);
    potRing.rotation.x = Math.PI * 0.5;
    potRing.position.y = 0.20;
    pg.add(pot, potRing);

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.42,
      height: 0.34,
      depth: 0.36,
      layers: 5,
      color: 0xe6f4ff,
      swayAmp: 0.036,
      withShadow: false,
      seed: 601 + i * 17,
    });
    bloom.position.set(0, 0.22, 0);
    const ivyTrail = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.34,
      height: 0.52,
      depth: 0.14,
      layers: 3,
      color: 0xd5ecf8,
      swayAmp: 0.044,
      withShadow: false,
      seed: 641 + i * 19,
    });
    ivyTrail.position.set(0, 0.22, 0.14);
    pg.add(bloom, ivyTrail);
    group.add(pg);
    updaters.push((dt, elapsed, env) => {
      bloom.update(elapsed, env);
      ivyTrail.update(elapsed, env);
    });
  }

  // 6b. 4 面回廊壁挂褶皱皇家蓝金院旗（H.createDrapedFabricBanner，避开既有 z=-1.45 8 面吊旗）
  const wallBannerSpecs = [
    { x: -2.28, y: 5.55, z: -3.58, w: 0.86, h: 2.15, emblem: 'crystal', phase: 0.6 },
    { x: 2.28,  y: 5.55, z: -3.58, w: 0.86, h: 2.15, emblem: 'crystal', phase: 2.2 },
    { x: -24.8, y: 5.45, z: -3.54, w: 1.02, h: 2.45, emblem: 'crest',   phase: 3.4 },
    { x: 24.8,  y: 5.45, z: -3.54, w: 1.02, h: 2.45, emblem: 'crest',   phase: 4.8 },
  ];
  for (let i = 0; i < wallBannerSpecs.length; i++) {
    const wb = wallBannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: wb.w,
      height: wb.h,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: wb.emblem,
      pleats: 3,
      foldDepth: 0.068,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(wb.x, wb.y, wb.z);
    group.add(ban);
    updaters.push((dt, elapsed, env) => {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.22;
      ban.sway(elapsed + wb.phase, 0.34 + wind * 0.92);
    });
  }

  // 6c. 地面自然散落：墙根遗失魔导草稿纸页 + 飘入廊内的冬日冰白雪瓣（H.createGroundScatterCluster）
  const paperSpecs = [
    { x: 0.15,  z: 2.18,  w: 1.85, d: 0.95, count: 7, color: 0x1658eb, seed: 811 },
    { x: -4.65, z: -2.18, w: 1.75, d: 0.88, count: 6, color: 0x1e40af, seed: 821 },
    { x: 5.15,  z: -2.18, w: 1.75, d: 0.88, count: 6, color: 0x1658eb, seed: 827 },
    { x: -11.6, z: -2.62, w: 2.15, d: 0.92, count: 8, color: 0x9b1c2c, seed: 839 },
  ];
  for (let i = 0; i < paperSpecs.length; i++) {
    const ps = paperSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.92,
      color: ps.color,
      y: 0.013,
      seed: ps.seed,
    });
    sc.position.set(ps.x, 0, ps.z);
    group.add(sc);
    updaters.push((dt, elapsed, env) => sc.update(elapsed, env));
  }

  const frostPetalSpecs = [
    { x: -22.0, z: 0.35,  r: 2.35, count: 16, seed: 907 },
    { x: -3.95, z: -2.42, r: 1.45, count: 12, seed: 919 },
    { x: 3.95,  z: -2.42, r: 1.45, count: 12, seed: 929 },
  ];
  for (let i = 0; i < frostPetalSpecs.length; i++) {
    const fp = frostPetalSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: fp.count,
      radius: fp.r,
      scale: 0.95,
      color: 0xdff2ff, // 纯冬日冰白雪瓣色调
      y: 0.012,
      seed: fp.seed,
    });
    sc.position.set(fp.x, 0, fp.z);
    group.add(sc);
    updaters.push((dt, elapsed, env) => sc.update(elapsed, env));
  }

  // ==========================================================================
  // 7. R7 沿哥特高窗斜切入廊的体积窗光金青浮尘（H.createSunbeamDustMotes）
  // ==========================================================================
  const moteDensity = isSoftware ? 0.56 : 1.0;
  const sunMoteXs = [-13.0, -6.5, 0.0, 6.5, 13.0];
  for (let i = 0; i < sunMoteXs.length; i++) {
    const mx = sunMoteXs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((mx === 0 ? 52 : 36) * moteDensity),
      width: 3.4,
      height: 5.8,
      depth: 3.4,
      colors: [0xfff5d4, 0xffe59e, 0xbae6fd, 0x7dd3fc],
      size: 21,
      opacity: 0.64,
      speed: 0.28,
      seed: 1103 + i * 37,
    });
    motes.position.set(mx + 0.25, 3.25, 0.75);
    motes.rotation.set(-0.42, 0, 0.22);
    group.add(motes);
    updaters.push((dt, elapsed, env) => motes.update(dt, elapsed, env));
  }

  // 东落地窗前遥望钟塔交互专属冰晶微风闪烁光环（触发时点亮）
  const vistaSparkMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vistaSpark = new THREE.Sprite(vistaSparkMat);
  vistaSpark.position.set(3.95, 3.85, -3.55);
  vistaSpark.scale.set(3.2, 4.6, 1);
  group.add(vistaSpark);
  let vistaPulseTimer = 0;

  // ==========================================================================
  // 8. R8 3 处贴合原著第二卷圣阿斯拉课间回廊氛围的克制 [E] 微交互
  //    坐标严检：距全部 7 处传送门与 4 处基底交互 >= 2.28m，且全部位于 walkBounds 内！
  // ==========================================================================
  const dualNotesLines = [
    '翻开石凳上摊开的水/冰双修课堂手记：左侧仔细勾勒着六芒霜晶构型，右侧批注着安娜导师的提醒——「凝水为镜，先听魔力如溪流，再化零度寒晶。」',
    '书页间夹着一枚冰蓝丝带书签，旁注着细小笔迹：「上午听完安娜导师的水系课，午后去艾诺导师仅有八座的冰系静室，下课再去东端食堂抢焦糖布丁！」',
    '微风拂过白羽鹅毛笔与钴蓝墨水瓶，泛黄纸页浮起淡淡冰青微光——在圣阿斯拉的冬阳回廊里慢慢抄录魔导笔记，真是再惬意不过的日常了。',
  ];
  const sageBustLines = [
    '仰望雪瓷壁龛中的「贤者星穹塑像」，鎏金铭牌镌刻着圣阿斯拉创校铭言：「真理如冬雪般澄澈，魔力随静心而长流。」',
    '塑像脑后的星穹细环微微旋亮，铭文小字记述着学院七座圣晶塔与冰系八座小班的渊源——艾诺导师也是这支清冷学脉的传承者呢。',
    '指尖轻触冰凉如玉的大理石基座，回廊上空仿佛回荡着数百年前魔导先贤踏雪讲学的静谧余韵。',
  ];
  const belltowerVistaLines = [
    '驻足落地哥特尖拱窗前极目远眺：覆雪中庭喷泉静谧澄明，远处高耸的圣晶钟塔在冬阳下泛起皇家蓝与香槟金辉。',
    '穿廊寒风携来钟塔悠远的课前预备铃声——安娜·贝尔导师的水系魔导课快要开讲了，教室就在左手边几步之外。',
    '几片细雪拂过冰冷的石窗棂，映出钟塔尖顶微闪的结界星环：十二岁踏入圣阿斯拉后的每一个雪日，都比想象中温柔明亮许多。',
  ];

  let notesIdx = 0;
  let bustIdx = 0;
  let vistaIdx = 0;

  const interactables = [
    {
      id: 'cloister_dual_magic_notes',
      label: '翻阅石凳上的水/冰双修笔记',
      prompt: '按 [E] 翻阅石凳上遗落的水/冰双修笔记',
      x: 0.0,
      z: 1.95,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        sfx('crystal');
        heroStudyBench.triggerInspect();
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 0.0, y: 1.2, z: 2.8 });
        msg(dualNotesLines[notesIdx % dualNotesLines.length], 4600);
        notesIdx++;
      },
    },
    {
      id: 'cloister_sage_bust_plaque',
      label: '端详壁龛「贤者星穹塑像」铭文',
      prompt: '按 [E] 端详壁龛「贤者星穹塑像」铭文',
      x: -2.28,
      z: -1.65,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        heroSageBust.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -2.28, y: 2.0, z: -3.2 });
        msg(sageBustLines[bustIdx % sageBustLines.length], 4600);
        bustIdx++;
      },
    },
    {
      id: 'cloister_belltower_vista',
      label: '临窗遥望雪庭与圣晶钟塔',
      prompt: '按 [E] 临窗遥望圣阿斯拉雪庭与钟塔',
      x: 3.95,
      z: -1.75,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('bell');
        vistaPulseTimer = 3.4;
        pulse({ color: 0xbae6fd, intensity: 3.8, x: 3.95, y: 3.6, z: -3.6 });
        msg(belltowerVistaLines[vistaIdx % belltowerVistaLines.length], 4600);
        vistaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互铺设统一冰青地面呼吸印记（H.createFloorMarker）
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x7dd3fc,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧零 GC 联动 update(dt, elapsed, env) 与全量释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const e = env || {};

    // 1. 更新替换后的吊灯水滴柔焰轻颤
    const nightBoost = (e.nightFactor || 0) * 0.35 + (e.duskFactor || 0) * 0.22;
    softFlameHaloMat.opacity = Math.min(0.78, 0.36 + nightBoost * 0.42 + Math.sin(t * 7.2) * 0.05);
    for (let i = 0; i < softFlames.length; i++) {
      const sf = softFlames[i];
      const sy = 0.88 + 0.18 * Math.sin(t * 8.6 + sf.phase);
      const sx = 0.94 + 0.06 * Math.cos(t * 7.1 + sf.phase);
      sf.rig.scale.set(sx, sy, sx);
    }

    // 2. 更新窗台冰蓝风铃草材质夜光
    mats.frostBell.emissiveIntensity = 0.24 + nightBoost * 0.55 + Math.sin(t * 2.0) * 0.06;

    // 3. 更新临窗遥望钟塔交互微风闪烁光辉
    if (vistaPulseTimer > 0) {
      vistaPulseTimer = Math.max(0, vistaPulseTimer - safeDt);
      const envA = Math.sin(Math.min(1, vistaPulseTimer / 3.4) * Math.PI);
      vistaSparkMat.opacity = envA * 0.48 * (0.86 + 0.14 * Math.sin(t * 6.5));
      const vs = 1.0 + envA * 0.22;
      vistaSpark.scale.set(3.2 * vs, 4.6 * vs, 1);
    } else {
      vistaSparkMat.opacity = 0;
    }

    // 4. 更新全部器物、花箱植被、壁龛雕像、灯柱、院旗与体积光尘
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, e);
    }

    // 5. 更新地面微交互印记
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t);
    }
  }

  function dispose() {
    for (let i = detachedNodes.length - 1; i >= 0; i--) {
      try {
        const node = detachedNodes[i];
        if (node && node.parent) node.parent.remove(node);
      } catch (_) {}
    }
    detachedNodes.length = 0;

    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;

    updaters.length = 0;
    softFlames.length = 0;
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
