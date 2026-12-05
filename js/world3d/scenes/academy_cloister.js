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

export const SCENE_META = {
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
export function buildScene(THREE, ctx) {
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
