/**
 * js/world3d/layers/auditorium/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 皇家星穹大礼堂 (auditorium) — 英雄级器物与礼典交互层（Props Layer）
 *
 * 设计铁律（严格零 import，零新增 PointLight，纯 LF，统一雪瓷冰白 × 皇家深蓝 × 香槟星金，严禁亮粉色块）：
 *   1. 1080p 审图可逆精修与原位替换（dispose() 100% 复原）：
 *      - 可逆隐藏基底 4 座黄铜圣火烛台硬圆锥焰，原位替换为精雕 LatheGeometry 双层暖金×冰青泪滴柔光焰；
 *      - 可逆隐藏基底 2 座雪瓷花瓶低模圆球铃兰与细杆，原位替换为高精 H.createLayeredFoliageCluster（frostBloom 冰白雪蓝）+ 3D 垂钟北极铃兰；
 *      - 可逆隐藏基底 4 盏魔晶吊灯 40 枚硬圆锥烛火，原位替换为精雕 LatheGeometry 泪滴柔光烛焰。
 *   2. R5 英雄级核心细致物品景（零新增 PointLight，全件必配 H.createContactShadowDecal）：
 *      - 悬浮星烛阵：24 组错落悬停的鎏金四角星托长烛（LatheGeometry 雕花烛身 + 冰青/暖金双层泪滴焰 + 柔光 Halo，缓慢起伏呼吸）；
 *      - 仪典讲台与星穹典籍组：4 座银蓝魔导礼灯柱（H.createCarvedLanternPost · withLight: false）、
 *        金狮鹫《阿斯拉建校星典》讲台与厚重精装书堆（H.createDetailedBookstack）、2 座巴洛克画框校徽/先贤星图画架（H.createOrnateFramePainting）；
 *      - 观礼席花饰柱列：6 座雪瓷高脚花瓶柱（LatheGeometry）+ 纯白/冰蓝礼典花簇（H.createLayeredFoliageCluster frostBloom）与香槟金绸缎带。
 *   3. R6 次级微细节与礼典仪式感：
 *      - 6 面皇家蓝金纹章廊旗（H.createDrapedFabricBanner）、毯边与阶前雪白冰蓝星穹花瓣与蓝漆烫金典礼节目单（H.createGroundScatterCluster）、
 *        前排观礼席遗留的 8 册烫金典礼流程册与 4 束白蓝铃兰胸花。
 *   4. R7 局部星穹圣光微尘（H.createSunbeamDustMotes）与零 GC 动态呼吸。
 *   5. R8 3 处呼应原著第二卷阿斯拉皇家礼堂仪典的克制 [E] 微交互（与基底全部交互/出口间距 >= 2.9m）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas) {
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

/**
 * 程序化绘制：《阿斯拉建校星典》摊开双页烫金典籍贴图（512×384）
 */
function createFoundingCodexTexture(THREE, tracker, H) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  // 象牙羊皮纸双页摊开基底 + 中缝阴影
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0.0, '#e5d9bc');
  pg.addColorStop(0.45, '#faf3e2');
  pg.addColorStop(0.5, '#b89f72');
  pg.addColorStop(0.55, '#faf3e2');
  pg.addColorStop(1.0, '#e4d5b6');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w, h);

  // 皇家蓝金双线内框
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 18, 224, h - 36);
  ctx.strokeRect(272, 18, 224, h - 36);
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 26, 208, h - 52);
  ctx.strokeRect(280, 26, 208, h - 52);

  // 左页：星穹仪典校徽 + 七星弧图
  const lcx = 128;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(lcx, 108, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#d4aa4f';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(lcx, 108, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 42 : 24;
    ctx.strokeStyle = i % 2 === 0 ? '#1d4ed8' : '#c89b3c';
    ctx.beginPath();
    ctx.moveTo(lcx, 108);
    ctx.lineTo(lcx + Math.cos(a) * len, 108 + Math.sin(a) * len);
    ctx.stroke();
  }
  // 左页星徽下提瓦特/枫丹风花体典籍铭文 + 右页皇家蓝金火漆宣誓星典（零汉字/拉丁字）
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 42, 174, 172, 168, {
      size: 12,
      lineHeight: 24,
      lines: 5,
      color: '#334155',
      titleColor: '#0f2454',
      accentColor: '#d4aa4f',
      align: 'center',
      seed: 3401,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: false,
    });
    H.drawFantasyGlyphBlock(ctx, 294, 48, 180, 298, {
      size: 12.5,
      lineHeight: 26,
      lines: 6,
      color: '#334155',
      titleColor: '#14327c',
      accentColor: '#d4aa4f',
      seed: 3402,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：阿斯拉皇家校徽挂画 / 先贤星图框艺术贴图（512×384）
 */
function createAcademyArtPlateTexture(THREE, tracker, variant = 'crest') {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a1942');
  bg.addColorStop(0.5, '#13317a');
  bg.addColorStop(1, '#091536');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 星海散点
  for (let i = 0; i < 64; i++) {
    const sx = 24 + ((i * 89) % (w - 48));
    const sy = 24 + ((i * 53) % (h - 48));
    ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.82)' : 'rgba(186, 230, 253, 0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#e6c36b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = h * 0.46;

  if (variant === 'crest') {
    // 阿斯拉皇家星穹盾徽 + 八芒冰晶星 + 桂冠
    const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 135);
    halo.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
    halo.addColorStop(0.55, 'rgba(22, 88, 235, 0.18)');
    halo.addColorStop(1, 'rgba(10, 25, 66, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();

    // 八芒冰晶星
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#eef6ff';
    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 64 : 22;
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(86, h - 54);
    ctx.lineTo(cx - 22, h - 54);
    ctx.moveTo(cx + 22, h - 54);
    ctx.lineTo(w - 86, h - 54);
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx, h - 64);
    ctx.lineTo(cx + 10, h - 54);
    ctx.lineTo(cx, h - 44);
    ctx.lineTo(cx - 10, h - 54);
    ctx.closePath();
    ctx.fill();
  } else {
    // 先贤星图仪观测图：倾斜黄道双环 + 七峰星位连线
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
    ctx.lineWidth = 2.2;
    [48, 86, 122].forEach((r, idx) => {
      ctx.beginPath();
      ctx.setLineDash(idx === 1 ? [8, 6] : []);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 134, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(0.64);
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.ellipse(0, 0, 122, 42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 七颗列强主星位
    const stars = [
      [cx - 108, cy + 16], [cx - 70, cy - 26], [cx - 34, cy - 48],
      [cx, cy - 72], [cx + 38, cy - 44], [cx + 74, cy - 20], [cx + 112, cy + 20],
    ];
    ctx.strokeStyle = 'rgba(254, 240, 199, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    stars.forEach(([sx, sy], i) => { if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); });
    ctx.stroke();
    stars.forEach(([sx, sy], i) => {
      ctx.fillStyle = i === 3 ? '#fde68a' : '#e0f2fe';
      ctx.beginPath(); ctx.arc(sx, sy, i === 3 ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = '#e6c36b';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(86, h - 54);
    ctx.lineTo(cx - 22, h - 54);
    ctx.moveTo(cx + 22, h - 54);
    ctx.lineTo(w - 86, h - 54);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx, h - 64);
    ctx.lineTo(cx + 10, h - 54);
    ctx.lineTo(cx, h - 44);
    ctx.lineTo(cx - 10, h - 54);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：雪瓷釉面鎏金回纹花柱纹理（512×512）
 */
function createPorcelainFretworkTexture(THREE, tracker) {
  const w = 512;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  // 纯净雪瓷釉面基底（与按物理高度归一化的 V 坐标精确对齐：顶部 0..135 为花钵、中段 150..445 为纤细雪瓷柱身、底部 450..512 为柱础，0 土黄拉丝污带！）
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#fcfdff');
  g.addColorStop(0.28, '#f5f9ff');
  g.addColorStop(0.72, '#edf4fe');
  g.addColorStop(1.0, '#e6eefb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 花钵上腹皇家蓝釉带 + 精致香槟金希腊连续回纹（精准落在物理高度 y=1.32..1.54m 对应画布 y=46..108）
  const bandY = 52;
  const bandH = 44;
  ctx.fillStyle = '#1642a6';
  ctx.fillRect(0, bandY, w, bandH);
  ctx.fillStyle = '#e6c36b';
  ctx.fillRect(0, bandY - 5, w, 5);
  ctx.fillRect(0, bandY + bandH, w, 5);

  ctx.strokeStyle = '#f6dfa0';
  ctx.lineWidth = 3.2;
  const step = w / 12;
  for (let i = 0; i < 12; i++) {
    const x = i * step;
    const y0 = bandY + 8;
    const y1 = bandY + bandH - 8;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x + step * 0.72, y1);
    ctx.lineTo(x + step * 0.72, y0);
    ctx.lineTo(x + step * 0.24, y0);
    ctx.lineTo(x + step * 0.24, y1 - 8);
    ctx.lineTo(x + step * 0.50, y1 - 8);
    ctx.lineTo(x + step * 0.50, y0 + 8);
    ctx.stroke();
  }

  // 纤细雪瓷柱身细腻冰蓝暗凹槽竖纹（清雅无拉丝）+ 颈部与底座极细淡金线
  ctx.strokeStyle = 'rgba(148, 178, 224, 0.34)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * (w / 16);
    ctx.beginPath();
    ctx.moveTo(cx, 178);
    ctx.lineTo(cx, 430);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5c470';
  ctx.fillRect(0, 10, w, 8);
  ctx.fillRect(0, 166, w, 5);
  ctx.fillRect(0, h - 18, w, 8);

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：清爽翠绿铃兰宽长叶纹理（256×512，带平行叶脉渐变，杜绝黑糊球）
 */
function createLilyLeafCardTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 10);
  ctx.bezierCurveTo(w * 0.10, h * 0.72, w * 0.08, h * 0.28, w * 0.5, 10);
  ctx.bezierCurveTo(w * 0.92, h * 0.28, w * 0.90, h * 0.72, w * 0.5, h - 10);
  ctx.closePath();

  const lg = ctx.createLinearGradient(0, h, 0, 0);
  lg.addColorStop(0.0, '#1f5e48');
  lg.addColorStop(0.45, '#318666');
  lg.addColorStop(0.84, '#4fa980');
  lg.addColorStop(1.0, '#7fd0a3');
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(208, 250, 224, 0.44)';
  ctx.lineWidth = 2.0;
  for (let s = -3; s <= 3; s++) {
    const f = s * 0.24;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h - 12);
    ctx.bezierCurveTo(w * (0.5 + f * 1.15), h * 0.68, w * (0.5 + f * 1.10), h * 0.30, w * 0.5, 12);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(228, 255, 238, 0.74)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 12);
  ctx.lineTo(w * 0.5, 14);
  ctx.stroke();
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：柔和透明渐变烛火纹理（128×192，轻灵通透无白疙瘩）
 */
function createSoftCandleFlameTexture(THREE, tracker) {
  const w = 128;
  const h = 192;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.68, 4, w * 0.5, h * 0.54, w * 0.44);
  g.addColorStop(0.0, 'rgba(255, 252, 234, 0.96)');
  g.addColorStop(0.35, 'rgba(255, 214, 118, 0.84)');
  g.addColorStop(0.72, 'rgba(255, 162, 60, 0.30)');
  g.addColorStop(1.0, 'rgba(255, 162, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 10);
  ctx.bezierCurveTo(w * 0.14, h * 0.82, w * 0.22, h * 0.38, w * 0.5, 12);
  ctx.bezierCurveTo(w * 0.78, h * 0.38, w * 0.86, h * 0.82, w * 0.5, h - 10);
  ctx.closePath();
  ctx.fill();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * R5 核心器物 ①：24 组高穹悬浮星烛阵（统一上移至挑高穹顶 y = 7.65 ~ 10.65，绝不挡二层木栏杆与座椅！
 * 彻底废除粗大圆锥拼成的“金色 T 字”，改用精致纤薄八芒鎏金星盘烛托 + 实针高透水晶滴坠 + 柔光渐变烛火）
 */
function buildFloatingAstralCandles(THREE, tracker, worldTex, mats, flameTex, group) {
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 精雕细长象牙白蜡烛身
  const waxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.044, 0.16),
    new THREE.Vector2(0.041, 0.52),
    new THREE.Vector2(0.049, 0.57),
    new THREE.Vector2(0.038, 0.61),
    new THREE.Vector2(0.002, 0.60),
  ], 12));

  // 纤薄优雅八芒鎏金星盘烛托（ExtrudeGeometry 精致星盘，彻底告别粗大“金色 T 字”穿模！）
  const starSaucerShape = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 0.20 : 0.088;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) starSaucerShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starSaucerShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starSaucerShape.closePath();
  const starSaucerGeo = tracker.geo(new THREE.ExtrudeGeometry(starSaucerShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  }));
  starSaucerGeo.rotateX(Math.PI * 0.5);
  starSaucerGeo.translate(0, 0.012, 0);

  const cupCollarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.09),
    new THREE.Vector2(0.030, -0.05),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.062, 0.035),
    new THREE.Vector2(0.002, 0.030),
  ], 12));
  const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6));
  const dropCrystalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.14),
    new THREE.Vector2(0.032, -0.07),
    new THREE.Vector2(0.036, -0.02),
    new THREE.Vector2(0.018, 0.04),
    new THREE.Vector2(0.002, 0.06),
  ], 10));

  // 交叉柔和渐变火焰卡片（清透飘逸）
  const flameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.28));
  flameCardGeo.translate(0, 0.13, 0);

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf5e6,
    emissive: new THREE.Color(0xffe4ad),
    emissiveIntensity: 0.14,
    roughness: 0.48,
  }));
  const dropCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd9f4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));
  const flameWarmMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: 0xffdf96,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const flameIceMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: 0xbce7ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const haloRingGeo = tracker.geo(new THREE.TorusGeometry(0.245, 0.010, 8, 28));
  const haloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf6d886,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 12 组高穹中殿星海悬浮星烛（全量高悬于 y = 10.80 ~ 11.25, z ∈ [-3.6 .. -2.4]；
  // 经透视投影全部落于后墙檐口 y=11.14 之上 2m+ 纯蓝星穹天幕内，0 挡高窗彩玻、0 切檐口、0 撞吊灯！）
  const candleSpecs = [
    // 左翼高穹星海弧（6 支）
    { x: -5.8,  y: 11.10, z: -2.4, s: 0.62, ice: true  },
    { x: -7.4,  y: 10.85, z: -3.4, s: 0.60, ice: false },
    { x: -8.8,  y: 11.25, z: -2.6, s: 0.58, ice: true  },
    { x: -10.4, y: 10.95, z: -3.6, s: 0.58, ice: false },
    { x: -12.6, y: 11.15, z: -2.8, s: 0.58, ice: true  },
    { x: -14.8, y: 10.90, z: -3.5, s: 0.56, ice: false },
    // 右翼高穹星海弧（6 支）
    { x:  5.8,  y: 11.15, z: -2.4, s: 0.62, ice: true  },
    { x:  7.4,  y: 10.80, z: -3.4, s: 0.60, ice: false },
    { x:  8.8,  y: 11.20, z: -2.6, s: 0.58, ice: true  },
    { x:  10.4, y: 10.90, z: -3.6, s: 0.58, ice: false },
    { x:  12.6, y: 11.10, z: -2.8, s: 0.58, ice: true  },
    { x:  14.8, y: 10.85, z: -3.5, s: 0.56, ice: false },
  ];

  const candleRig = new THREE.Group();
  candleRig.name = 'auditorium_floating_astral_candles';
  group.add(candleRig);

  const candles = [];
  for (let i = 0; i < candleSpecs.length; i++) {
    const sp = candleSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(sp.x, sp.y, sp.z);
    cg.scale.setScalar(sp.s);

    const saucer = new THREE.Mesh(starSaucerGeo, mats.gold);
    const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
    haloRing.rotation.x = Math.PI * 0.5;
    haloRing.position.y = 0.015;
    const collar = new THREE.Mesh(cupCollarGeo, mats.gold);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    const pin = new THREE.Mesh(pinGeo, mats.gold);
    pin.position.y = -0.12;
    const drop = new THREE.Mesh(dropCrystalGeo, dropCrystalMat);
    drop.position.y = -0.20;
    cg.add(saucer, haloRing, collar, wax, pin, drop);

    const fMat = sp.ice ? flameIceMat : flameWarmMat;
    const fA = new THREE.Mesh(flameCardGeo, fMat);
    fA.position.y = 0.59;
    const fB = new THREE.Mesh(flameCardGeo, fMat);
    fB.position.y = 0.59;
    fB.rotation.y = Math.PI * 0.5;
    cg.add(fA, fB);

    let haloMat = null;
    let halo = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.ice ? 0x7cc8ff : 0xf6cf78,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.72;
      halo.scale.set(0.82, 0.82, 1);
      cg.add(halo);
    }

    candleRig.add(cg);
    candles.push({
      group: cg,
      fA,
      fB,
      halo,
      haloMat,
      baseY: sp.y,
      phase: i * 0.87,
      speed: 0.90 + (i % 5) * 0.14,
      amp: 0.09 + (i % 3) * 0.03,
    });
  }

  let wavePulse = 0;

  return {
    triggerCeremonyWave() {
      wavePulse = 1.0;
    },
    update(dt, elapsed, env = {}) {
      if (wavePulse > 0) wavePulse = Math.max(0, wavePulse - dt * 0.48);
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const flash = env.lightningFlash ?? 0;
      const lum = 0.82 + duskF * 0.18 + nightF * 0.30 + wavePulse * 0.65 + flash * 0.35;

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const waveLift = wavePulse > 0.01 ? Math.sin(elapsed * 4.5 - i * 0.35) * 0.15 * wavePulse : 0;
        c.group.position.y = c.baseY + Math.sin(elapsed * c.speed + c.phase) * c.amp + waveLift;
        c.group.rotation.y = elapsed * 0.22 + c.phase;

        const flk = 0.92 + 0.10 * Math.sin(elapsed * 9.0 + c.phase * 2.1);
        const sx = 0.95 + 0.06 * Math.cos(elapsed * 7.2 + c.phase);
        const sy = flk * (1.0 + wavePulse * 0.24);
        c.fA.scale.set(sx, sy, 1);
        c.fB.scale.set(sx, sy, 1);

        if (c.haloMat && c.halo) {
          c.haloMat.opacity = Math.min(0.28, 0.15 * lum * flk);
          const sc = 0.80 + wavePulse * 0.34 + 0.06 * flk;
          c.halo.scale.set(sc, sc, 1);
        }
      }
    },
  };
}

/**
 * R5 核心器物 ②：雪瓷大理石雕花立柱 + 香槟金 5 臂水晶烛台（彻底撤除违和户外黑路灯与悬空天使金环！
 * 所有金属环均有实体黄铜卷草托爪实打实铆接，0 悬空环、0 新增 PointLight！）
 */
function buildPorcelainCandelabraColumn(THREE, tracker, H, worldTex, mats, flameTex, {
  columnH = 1.82,
  warmTone = false,
  idx = 0,
} = {}) {
  const root = new THREE.Group();

  // 柔和冷灰蓝贴地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.44,
    d: 1.44,
    opacity: 0.38,
    y: 0.011,
    shape: 'oval',
    color: 0x1b3052,
  }));

  // 1. 雪瓷白大理石八角雕花立柱（高细分 LatheGeometry + 垂直槽影 AO + 凹槽石肋 + 香槟金莲瓣柱头）
  const octPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.44, 0.20, 8));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(octPlinthGeo, { shadowColor: 0x526992, bottomBand: 0.36, bottomStrength: 0.24, downwardStrength: 0.20 });
  }
  const octPlinth = new THREE.Mesh(octPlinthGeo, mats.porcelainAo || mats.porcelain);
  octPlinth.position.y = 0.10;
  octPlinth.castShadow = true;
  octPlinth.receiveShadow = true;

  const colProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.33, 0.0),
    new THREE.Vector2(0.30, 0.10),
    new THREE.Vector2(0.21, 0.22),
    new THREE.Vector2(0.175, columnH - 0.38),
    new THREE.Vector2(0.24, columnH - 0.20),
    new THREE.Vector2(0.31, columnH - 0.08),
    new THREE.Vector2(0.29, columnH),
    new THREE.Vector2(0.002, columnH),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 24));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(colGeo, {
      shadowColor: 0x566d96,
      bottomBand: 0.18,
      bottomStrength: 0.22,
      topBand: 0.14,
      topStrength: 0.16,
      downwardStrength: 0.22,
    });
  }
  const colMesh = new THREE.Mesh(colGeo, mats.porcelainAo || mats.porcelain);
  colMesh.position.y = 0.18;
  colMesh.castShadow = true;
  colMesh.receiveShadow = true;

  // 8 道优雅贴柱雪瓷细纵肋 + 贴合柱颈的皇家蓝细环与香槟金压箍
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, columnH - 0.62, 8));
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, mats.porcelain);
    rib.position.set(Math.cos(a) * 0.178, 0.18 + 0.22 + (columnH - 0.62) * 0.5, Math.sin(a) * 0.178);
    root.add(rib);
  }
  const neckBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.09, 20)), mats.royalBlue);
  neckBlue.position.y = 0.18 + columnH - 0.34;
  const goldCollarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.295, 0.022, 8, 24)), mats.gold);
  goldCollarTop.rotation.x = Math.PI * 0.5;
  goldCollarTop.position.y = 0.18 + columnH - 0.04;
  const goldCollarBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.020, 8, 24)), mats.gold);
  goldCollarBot.rotation.x = Math.PI * 0.5;
  goldCollarBot.position.y = 0.22;
  root.add(octPlinth, colMesh, neckBlue, goldCollarTop, goldCollarBot);

  // 2. 香槟金 5 臂花蔓水晶烛台（立于柱顶 yBase = 0.18 + columnH，全部实体焊连 0 悬空环！）
  const yBase = 0.18 + columnH;
  const candRoot = new THREE.Group();
  candRoot.position.y = yBase;
  root.add(candRoot);

  // 烛台雕花黄铜中轴花柱
  const stemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.052, 0.42),
    new THREE.Vector2(0.105, 0.52),
    new THREE.Vector2(0.050, 0.64),
    new THREE.Vector2(0.046, 0.92),
    new THREE.Vector2(0.11, 0.98),
    new THREE.Vector2(0.08, 1.01),
    new THREE.Vector2(0.002, 1.00),
  ], 18));
  candRoot.add(new THREE.Mesh(stemGeo, mats.gold));

  // 外围雕花护环（由 4 支 S 形烛臂实打实穿过铆接，绝非悬空环！）
  const braceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.015, 8, 28)), mats.gold);
  braceRing.rotation.x = Math.PI * 0.5;
  braceRing.position.y = 0.54;
  candRoot.add(braceRing);

  const bobecheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.105, 0.032),
    new THREE.Vector2(0.095, 0.052),
    new THREE.Vector2(0.048, 0.044),
    new THREE.Vector2(0.002, 0.042),
  ], 14));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfcf6e8, roughness: 0.48 }));
  const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.30, 10));
  const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.075, 6));
  const dropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.13),
    new THREE.Vector2(0.028, -0.06),
    new THREE.Vector2(0.030, -0.01),
    new THREE.Vector2(0.014, 0.04),
    new THREE.Vector2(0.002, 0.05),
  ], 10));
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(warmTone ? 0xfde68a : 0x7dd3fc),
    emissiveIntensity: 0.38,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  }));
  const flameCardGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.22));
  flameCardGeo.translate(0, 0.10, 0);
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(flameTex ? { map: flameTex } : {}),
    color: warmTone ? 0xffdc88 : 0xd4efff,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const flamePairs = [];
  function addCandleUnit(px, py, pz, tall = false) {
    const bob = new THREE.Mesh(bobecheGeo, mats.gold);
    bob.position.set(px, py, pz);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.scale.y = tall ? 1.18 : 1.0;
    wax.position.set(px, py + 0.04 + (tall ? 0.175 : 0.15), pz);
    const fY = py + 0.04 + (tall ? 0.35 : 0.30);
    const fA = new THREE.Mesh(flameCardGeo, flameMat);
    fA.position.set(px, fY, pz);
    const fB = new THREE.Mesh(flameCardGeo, flameMat);
    fB.position.set(px, fY, pz);
    fB.rotation.y = Math.PI * 0.5;
    candRoot.add(bob, wax, fA, fB);
    flamePairs.push({ fA, fB, phase: flamePairs.length * 1.15 + idx * 0.8 });

    if (!tall) {
      // 烛碟下方实针垂挂冰晶泪滴吊坠（0 悬空！）
      const pin = new THREE.Mesh(pinGeo, mats.gold);
      pin.position.set(px, py - 0.04, pz);
      const drop = new THREE.Mesh(dropGeo, crystalMat);
      drop.position.set(px, py - 0.12, pz);
      candRoot.add(pin, drop);
    }
  }

  // 中心高主烛
  addCandleUnit(0, 0.98, 0, true);

  // 四周 4 支 S 形花蔓曲线黄铜支臂（从中心轴 y=0.50 穿出并牢牢焊连外围护环 braceRing y=0.54，再优雅上扬至 y=0.80 承托烛碟！）
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.06, 0.52, sa * 0.06),
      new THREE.Vector3(ca * 0.22, 0.42, sa * 0.22),
      new THREE.Vector3(ca * 0.28, 0.54, sa * 0.28),
      new THREE.Vector3(ca * 0.38, 0.68, sa * 0.38),
      new THREE.Vector3(ca * 0.36, 0.80, sa * 0.36),
    ]);
    candRoot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.018, 8, false)), mats.gold));
    // 支臂下侧精致卷草小支托爪
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.06, 0.32, sa * 0.06),
      new THREE.Vector3(ca * 0.18, 0.34, sa * 0.18),
      new THREE.Vector3(ca * 0.22, 0.44, sa * 0.22),
    ]);
    candRoot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.011, 6, false)), mats.gold));
    addCandleUnit(ca * 0.36, 0.80, sa * 0.36, false);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: warmTone ? 0xffe094 : 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.24;
    halo.scale.set(1.85, 1.85, 1);
    candRoot.add(halo);
  }

  return {
    group: root,
    update(elapsed, env = {}) {
      const duskF = env.duskFactor ?? 0.35;
      const nightF = env.nightFactor ?? 0;
      const boost = 0.78 + duskF * 0.24 + nightF * 0.36;
      for (let i = 0; i < flamePairs.length; i++) {
        const fp = flamePairs[i];
        const flk = 0.90 + 0.12 * Math.sin(elapsed * 9.2 + fp.phase);
        const sx = 0.94 + 0.07 * Math.cos(elapsed * 7.6 + fp.phase);
        fp.fA.scale.set(sx, flk, 1);
        fp.fB.scale.set(sx, flk, 1);
      }
      crystalMat.emissiveIntensity = 0.34 * boost;
      if (haloMat) {
        haloMat.opacity = Math.min(0.28, 0.15 * boost * (0.92 + 0.08 * Math.sin(elapsed * 2.8 + idx)));
      }
    },
  };
}

/**
 * R5 核心器物 ③：流线金翼《阿斯拉建校星典》仪典书台 + 精装典籍书堆 + 整齐鎏金请柬
 */
function buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  const codexShadow = H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.48,
    opacity: 0.40,
    y: 0.011,
    shape: 'oval',
    color: 0x15223e,
  });
  codexShadow.renderOrder = 4;
  root.add(codexShadow);

  // 车制雪瓷石台底座与立柱（高细分 LatheGeometry，校准至 1.12m 书台高度以匹配 1.65m 主角人体工学）
  const standGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.50, 0.0),
    new THREE.Vector2(0.48, 0.11),
    new THREE.Vector2(0.36, 0.20),
    new THREE.Vector2(0.21, 0.31),
    new THREE.Vector2(0.175, 0.82),
    new THREE.Vector2(0.27, 0.94),
    new THREE.Vector2(0.33, 1.02),
    new THREE.Vector2(0.002, 1.04),
  ], 18));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(standGeo, {
      shadowColor: 0x566d96,
      bottomBand: 0.20,
      bottomStrength: 0.22,
      topBand: 0.14,
      topStrength: 0.14,
      downwardStrength: 0.22,
    });
  }
  const stand = new THREE.Mesh(standGeo, mats.porcelainAo || mats.porcelain);
  stand.castShadow = true;
  stand.receiveShadow = true;
  const standBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.021, 8, 24)), mats.gold);
  standBand.rotation.x = Math.PI * 0.5;
  standBand.position.y = 0.56;
  root.add(stand, standBand);

  // 倾斜雕花书托架（y=1.12m）+ 流畅曲线黄铜星芒羽翼浮雕（告别方块锯齿翅膀！）
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.12, 0.02);
  deskGroup.rotation.x = 0.28;

  const deskPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.07, 0.74)), mats.walnut);
  const deskRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.04, 0.06)), mats.gold);
  deskRim.position.set(0, 0.04, 0.35);
  deskGroup.add(deskPlate, deskRim);

  const wingSh = new THREE.Shape();
  wingSh.moveTo(0, -0.02);
  wingSh.bezierCurveTo(0.12, 0.02, 0.28, 0.10, 0.40, 0.20);
  wingSh.bezierCurveTo(0.34, 0.09, 0.28, 0.02, 0.33, -0.04);
  wingSh.bezierCurveTo(0.22, -0.09, 0.10, -0.10, 0, -0.08);
  wingSh.closePath();
  const smoothWingGeo = tracker.geo(new THREE.ExtrudeGeometry(wingSh, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  [-1, 1].forEach((side) => {
    const w = new THREE.Mesh(smoothWingGeo, mats.gold);
    w.position.set(side * 0.26, -0.04, 0.18);
    w.scale.set(side * 0.90, 0.94, 1.0);
    deskGroup.add(w);
  });

  // 摊开的《阿斯拉建校星典》厚重精装大典
  const codexRig = new THREE.Group();
  codexRig.position.set(-0.08, 0.06, 0);
  const codexTex = createFoundingCodexTexture(THREE, tracker, H);
  const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x123482,
    roughness: 0.48,
    metalness: 0.16,
  }));
  const spreadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(codexTex ? { map: codexTex, emissiveMap: codexTex } : { color: 0xf7efe0 }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.14,
    roughness: 0.64,
    side: THREE.DoubleSide,
  }));

  const coverBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.04, 0.58)), coverMat);
  const pageGeo = tracker.geo(new THREE.PlaneGeometry(0.80, 0.54, 20, 4));
  pageGeo.rotateX(-Math.PI * 0.5);
  const pp = pageGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const t = Math.abs(x) / 0.40;
    pp.setY(i, 0.025 + Math.sin(t * Math.PI) * 0.036 + t * 0.008);
  }
  pp.needsUpdate = true;
  pageGeo.computeVertexNormals();
  const pageMesh = new THREE.Mesh(pageGeo, spreadMat);

  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.02),
    new THREE.Vector3(0.03, 0.03, 0.30),
    new THREE.Vector3(0.05, -0.08, 0.38),
    new THREE.Vector3(0.07, -0.22, 0.42),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.008, 6, false)), mats.royalBlue);
  codexRig.add(coverBase, pageMesh, ribbon);

  // 书台右角整齐摆放 1 张精致鎏金火漆典礼请柬（零散落地面！）
  const invite = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.24)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfcf4e3, roughness: 0.65 }))
  );
  invite.position.set(0.43, 0.042, 0.06);
  invite.rotation.y = 0.12;
  const inviteSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 12)), mats.royalBlue);
  inviteSeal.position.set(0.43, 0.048, 0.12);
  deskGroup.add(codexRig, invite, inviteSeal);
  root.add(deskGroup);

  // 书台基座前左脚叠放的厚重精装典籍组（连同自带接触影远离右侧铃兰花钵，彻底释放呼吸间距！）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 1.05,
    seed: 24,
    withShadow: true,
  });
  bookstack.position.set(-0.44, 0, 0.22);
  bookstack.rotation.y = 0.38;
  root.add(bookstack);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.44, 0.08);
    halo.scale.set(1.42, 1.12, 1);
    root.add(halo);
  }

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.6;
    },
    update(dt, elapsed, env = {}) {
      bookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.6) * Math.PI) : 0;
      const nightBoost = (env.nightFactor || 0) * 0.24 + (env.duskFactor || 0) * 0.14;

      codexRig.position.y = 0.06 + lift * 0.14 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      spreadMat.emissiveIntensity = 0.14 + nightBoost + lift * 0.65;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.82, 0.18 + nightBoost * 0.35 + lift * 0.52 + 0.06 * Math.sin(elapsed * 2.5));
        const sc = 1.32 + lift * 0.65;
        halo.scale.set(sc, sc * 0.82, 1);
      }
    },
  };
}

/**
 * R5 核心器物 ④：雪瓷鎏金画架展板 + 高清博物馆级 GPT 艺术画（painting_gallery_tapestry / painting_gallery_starchart）
 */
function buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
  artKey = 'painting_gallery_starchart',
  fallbackVariant = 'starmap',
  width = 1.72,
  height = 1.24,
  seed = 11,
} = {}) {
  const root = new THREE.Group();

  const easelShadow = H.createContactShadowDecal(tracker, {
    w: width + 0.52,
    d: 1.02,
    opacity: 0.40,
    y: 0.011,
    shape: 'rect',
    color: 0x15223e,
  });
  easelShadow.renderOrder = 4;
  root.add(easelShadow);

  // 博物馆级双层斜边雪瓷大理石阶梯展座 + 车花巴洛克雪瓷廊柱 + 卷草黄铜托臂 + 拱顶鎏金山花冠饰（彻底告别双杆广告牌！）
  const plinthW = width + 0.34;
  const plinthLowerGeo = tracker.geo(new THREE.BoxGeometry(plinthW, 0.11, 0.70));
  const plinthUpperGeo = tracker.geo(new THREE.BoxGeometry(plinthW - 0.14, 0.10, 0.54));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(plinthLowerGeo, { shadowColor: 0x546b94, bottomBand: 0.44, bottomStrength: 0.24, downwardStrength: 0.20 });
    H.applyVerticalCavityAO(plinthUpperGeo, { shadowColor: 0x546b94, bottomBand: 0.36, bottomStrength: 0.18, downwardStrength: 0.16 });
  }
  const plinthLower = new THREE.Mesh(plinthLowerGeo, mats.porcelainAo || mats.porcelain);
  plinthLower.position.y = 0.055;
  plinthLower.castShadow = true;
  plinthLower.receiveShadow = true;
  const plinthUpper = new THREE.Mesh(plinthUpperGeo, mats.porcelainAo || mats.porcelain);
  plinthUpper.position.y = 0.16;
  plinthUpper.castShadow = true;
  plinthUpper.receiveShadow = true;
  const plinthGoldCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(plinthW - 0.10, 0.032, 0.58)), mats.gold);
  plinthGoldCollar.position.y = 0.215;
  const plinthInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.18, 0.065, 0.025)), mats.royalBlue);
  plinthInlay.position.set(0, 0.155, 0.275);
  root.add(plinthLower, plinthUpper, plinthGoldCollar, plinthInlay);

  const postX = width * 0.5 + 0.065;
  const frameCenterY = 0.92 + height * 0.5;
  const postBaseY = 0.22;
  const postTopY = frameCenterY + height * 0.5 + 0.16;
  const postH = postTopY - postBaseY;
  const turnedPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.06),
    new THREE.Vector2(0.064, 0.12),
    new THREE.Vector2(0.052, 0.22),
    new THREE.Vector2(0.048, postH * 0.45),
    new THREE.Vector2(0.056, postH * 0.50),
    new THREE.Vector2(0.046, postH * 0.55),
    new THREE.Vector2(0.044, postH - 0.16),
    new THREE.Vector2(0.066, postH - 0.08),
    new THREE.Vector2(0.078, postH),
    new THREE.Vector2(0.002, postH),
  ], 14));
  [-postX, postX].forEach((px, pIdx) => {
    const side = pIdx === 0 ? -1 : 1;
    const post = new THREE.Mesh(turnedPostGeo, mats.porcelainAo || mats.porcelain);
    post.position.set(px, postBaseY, -0.05);
    post.castShadow = true;
    const ringBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 8, 18)), mats.gold);
    ringBot.rotation.x = Math.PI * 0.5;
    ringBot.position.set(px, postBaseY + 0.11, -0.05);
    const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.058, 0.012, 8, 16)), mats.gold);
    ringMid.rotation.x = Math.PI * 0.5;
    ringMid.position.set(px, postBaseY + postH * 0.50, -0.05);
    const ringTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 8, 18)), mats.gold);
    ringTop.rotation.x = Math.PI * 0.5;
    ringTop.position.set(px, postTopY - 0.07, -0.05);
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.gold);
    fin.scale.set(0.80, 1.48, 0.80);
    fin.position.set(px, postTopY + 0.095, -0.05);
    // 后方斜撑底座与黄铜卷草角托（实体承托画框下沿）
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, postBaseY + 0.05, -0.22),
      new THREE.Vector3(px, postBaseY + 0.28, -0.14),
      new THREE.Vector3(px, postBaseY + 0.52, -0.06),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 10, 0.022, 8, false)), mats.gold);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px - side * 0.04, frameCenterY - height * 0.5 - 0.30, -0.03),
      new THREE.Vector3(px - side * 0.12, frameCenterY - height * 0.5 - 0.16, -0.01),
      new THREE.Vector3(px - side * 0.26, frameCenterY - height * 0.5 - 0.06, -0.01),
    ]);
    const scrollBracket = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.016, 8, false)), mats.gold);
    root.add(post, ringBot, ringMid, ringTop, fin, brace, scrollBracket);
  });

  // 雕花上下横梁 + 巴洛克流线拱形鎏金山花冠饰
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.12, 0.068, 0.11)), mats.porcelain);
  topRail.position.set(0, frameCenterY + height * 0.5 + 0.075, -0.05);
  const topRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.16, 0.028, 0.13)), mats.gold);
  topRailGold.position.set(0, frameCenterY + height * 0.5 + 0.115, -0.05);
  const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.12, 0.075, 0.15)), mats.porcelain);
  botRail.position.set(0, frameCenterY - height * 0.5 - 0.065, -0.02);
  const botRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(postX * 2 + 0.16, 0.026, 0.17)), mats.gold);
  botRailGold.position.set(0, frameCenterY - height * 0.5 - 0.025, -0.02);
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width * 0.34, frameCenterY + height * 0.5 + 0.115, -0.04),
    new THREE.Vector3(-width * 0.16, frameCenterY + height * 0.5 + 0.24, -0.03),
    new THREE.Vector3(0, frameCenterY + height * 0.5 + 0.30, -0.025),
    new THREE.Vector3(width * 0.16, frameCenterY + height * 0.5 + 0.24, -0.03),
    new THREE.Vector3(width * 0.34, frameCenterY + height * 0.5 + 0.115, -0.04),
  ]);
  const crestArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crestCurve, 18, 0.022, 8, false)), mats.gold);
  const crestMedal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  crestMedal.scale.set(0.95, 1.38, 0.42);
  crestMedal.position.set(0, frameCenterY + height * 0.5 + 0.28, -0.01);
  root.add(topRail, topRailGold, botRail, botRailGold, crestArch, crestMedal);

  const frame = H.createOrnateFramePainting(tracker, {
    width,
    height,
    frameWidth: 0.10,
    subject: 'starry',
    seed,
    frameColor: 0xe6c36b,
    withLightBar: true,
    withPointLight: false,
  });
  frame.position.set(0, frameCenterY, 0.02);

  // 优先直连高清博物馆级 GPT 艺术资产（painting_gallery_tapestry / painting_gallery_starchart）
  const artRaw = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(artKey) : null;
  const artTex = (artRaw && artRaw.isTexture)
    ? artRaw
    : (artRaw && artRaw.map ? artRaw.map : createAcademyArtPlateTexture(THREE, tracker, fallbackVariant));
  const artNorm = artTex && artTex.userData ? artTex.userData.normalMap : null;

  let artMat = null;
  if (artTex) {
    artMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      emissiveMap: artTex,
      ...(artNorm ? { normalMap: artNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      emissive: new THREE.Color(0xe6f0ff),
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.05,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width - 0.28, height - 0.28)), artMat);
    face.position.z = 0.040;
    frame.add(face);
  }
  root.add(frame);

  return {
    group: root,
    update(elapsed, env = {}) {
      frame.update(elapsed, env);
      if (artMat) {
        artMat.emissiveIntensity = 0.16 + (env.duskFactor || 0) * 0.06 + (env.nightFactor || 0) * 0.12;
      }
    },
  };
}

/**
 * R5 核心器物 ⑤：高细分雪瓷釉面鎏金回纹高脚花柱 + 分层翠绿长叶与弯垂铃兰钟形白蕾
 * 100% 彻底清除黑糊圆球、塑料交通锥假花、穿模浮空细黄铁丝与廉价蓝橡皮筋！
 */
function buildCeremonialFloralColumn(THREE, tracker, H, mats, sharedFloral, { seed = 1, scale = 1.0 } = {}) {
  const root = new THREE.Group();

  const floralShadow = H.createContactShadowDecal(tracker, {
    w: 1.38 * scale,
    d: 1.38 * scale,
    opacity: 0.38,
    y: 0.011,
    shape: 'oval',
    color: 0x15223e,
  });
  floralShadow.renderOrder = 4;
  root.add(floralShadow);

  // 28 段高细分雪瓷釉面鎏金回纹高脚花柱（回纹与蓝釉直接烧绘在瓷釉表面，0 浮空铁丝 / 0 蓝橡皮筋！）
  const urn = new THREE.Mesh(sharedFloral.columnGeo, sharedFloral.urnMat);
  urn.castShadow = true;
  urn.receiveShadow = true;
  root.add(urn);

  // 精准贴合收腰古典花柱对应高度半径的口沿金环、颈部金环与底座金环（误差 < 0.002m，0 悬空穿模！）
  const mouthGold = new THREE.Mesh(sharedFloral.mouthGoldGeo, mats.gold);
  mouthGold.rotation.x = Math.PI * 0.5;
  mouthGold.position.y = 1.672;
  const neckGold = new THREE.Mesh(sharedFloral.neckGoldGeo, mats.gold);
  neckGold.rotation.x = Math.PI * 0.5;
  neckGold.position.y = 1.08;
  const footGold = new THREE.Mesh(sharedFloral.footGoldGeo, mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.085;
  root.add(mouthGold, neckGold, footGold);

  // 分层清爽翠绿铃兰宽长叶卡片（外圈 8 片弧弯基叶 + 内圈 6 片嫩碧上叶，绝非黑糊球！）
  const foliagePivot = new THREE.Group();
  foliagePivot.position.y = 1.58;
  root.add(foliagePivot);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed * 0.43;
    const leaf = new THREE.Mesh(sharedFloral.leafGeoLg, sharedFloral.leafMatDark);
    leaf.position.set(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.44 + (i % 2) * 0.12;
    foliagePivot.add(leaf);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.77 + 0.32;
    const leaf = new THREE.Mesh(sharedFloral.leafGeoSm, sharedFloral.leafMatLight);
    leaf.position.set(Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.22 + (i % 2) * 0.08;
    foliagePivot.add(leaf);
  }

  // 8 支优雅弯垂弧形细茎 + 每支串生 3 朵玲珑铃兰钟形白蕾 + 顶蕾（全由实体细花梗连接，0 塑料交通锥！）
  const branchCount = 8;
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + seed * 0.31;
    const isInner = i < 2;
    const rad = isInner ? 0.22 : (0.35 + (i % 3) * 0.06);
    const peakH = isInner ? 0.64 : (0.46 + (i % 2) * 0.10);
    const ca = Math.cos(a), sa = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.04, -0.02, sa * 0.04),
      new THREE.Vector3(ca * rad * 0.34, peakH * 0.78, sa * rad * 0.34),
      new THREE.Vector3(ca * rad * 0.80, peakH, sa * rad * 0.80),
      new THREE.Vector3(ca * (rad + 0.10), peakH * 0.78, sa * (rad + 0.10)),
      new THREE.Vector3(ca * (rad + 0.13), peakH * 0.60, sa * (rad + 0.13)),
    ]);
    foliagePivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.0072, 6, false)), sharedFloral.stemMat));

    const bellTs = [0.52, 0.72, 0.88];
    for (let b = 0; b < bellTs.length; b++) {
      const pt = curve.getPoint(bellTs[b]);
      const sc = 1.04 - b * 0.14;
      const ped = new THREE.Mesh(sharedFloral.pedicelGeo, sharedFloral.stemMat);
      ped.position.set(pt.x, pt.y - 0.016, pt.z);
      const bell = new THREE.Mesh(sharedFloral.bellGeo, sharedFloral.bellMat);
      bell.position.set(pt.x, pt.y - 0.088 * sc, pt.z);
      bell.scale.setScalar(sc);
      bell.rotation.set(sa * 0.18, a, -ca * 0.18);
      const stm = new THREE.Mesh(sharedFloral.stamenGeo, sharedFloral.stamenMat);
      stm.position.set(pt.x, pt.y - 0.068 * sc, pt.z);
      foliagePivot.add(ped, bell, stm);
    }
    const tipPt = curve.getPoint(0.99);
    const bud = new THREE.Mesh(sharedFloral.budGeo, sharedFloral.bellMat);
    bud.position.set(tipPt.x, tipPt.y - 0.013, tipPt.z);
    foliagePivot.add(bud);
  }

  if (scale !== 1.0) root.scale.setScalar(scale);

  let shimmerTimer = 0;

  return {
    group: root,
    triggerShimmer() {
      shimmerTimer = 2.4;
    },
    update(dt, elapsed, env = {}) {
      const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.2;
      foliagePivot.rotation.z = Math.sin(elapsed * 1.45 + seed) * (0.014 + wind * 0.015);
      foliagePivot.rotation.x = Math.cos(elapsed * 1.15 + seed * 0.7) * (0.010 + wind * 0.010);
      if (shimmerTimer > 0) shimmerTimer = Math.max(0, shimmerTimer - dt);
      const boost = shimmerTimer > 0 ? Math.sin(Math.min(1, shimmerTimer / 2.4) * Math.PI) : 0;
      sharedFloral.bellMat.emissiveIntensity = Math.max(sharedFloral.bellMat.emissiveIntensity, 0.14 + boost * 0.85);
    },
  };
}

/* ============================================================================
 * 细致物品与礼典微交互层主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'auditorium_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const hasCavityAO = typeof H.applyVerticalCavityAO === 'function';
  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null;
  const woodTex = woodRaw && woodRaw.isTexture ? woodRaw : (woodRaw && woodRaw.map ? woodRaw.map : null);
  const woodNorm = (woodRaw && woodRaw.normalMap) || (woodTex && woodTex.userData && woodTex.userData.normalMap) || (worldTex && worldTex.normals && worldTex.normals.walnut) || null;
  const woodRough = (woodRaw && woodRaw.roughnessMap) || (woodTex && woodTex.userData && woodTex.userData.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ironNorm = (worldTex && worldTex.normals && worldTex.normals.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const marbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const marbleTex = marbleRaw && marbleRaw.isTexture ? marbleRaw : (marbleRaw && marbleRaw.map ? marbleRaw.map : null);
  const marbleNorm = (marbleRaw && marbleRaw.normalMap) || (marbleTex && marbleTex.userData && marbleTex.userData.normalMap) || (worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleRough = (marbleRaw && marbleRaw.roughnessMap) || (marbleTex && marbleTex.userData && marbleTex.userData.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      ...(marbleTex ? { map: marbleTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      color: 0xf0f5fd,
      roughness: 0.44,
      metalness: 0.05,
    })),
    porcelainAo: tracker.mat(new THREE.MeshStandardMaterial({
      ...(marbleTex ? { map: marbleTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      color: 0xf0f5fd,
      roughness: 0.46,
      metalness: 0.05,
      vertexColors: hasCavityAO,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1644a8,
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
      roughness: 0.38,
      metalness: 0.18,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4c068,
      ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.30,
      metalness: 0.84,
      envMapIntensity: 1.40,
      emissive: new THREE.Color(0x5c4215),
      emissiveIntensity: 0.20,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3c29,
      ...(woodTex ? { map: woodTex } : {}),
      ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      ...(woodRough ? { roughnessMap: woodRough } : {}),
      roughness: 0.56,
      metalness: 0.08,
    })),
  };

  const flameTex = createSoftCandleFlameTexture(THREE, tracker);
  const fretworkTex = createPorcelainFretworkTexture(THREE, tracker);
  const lilyLeafTex = createLilyLeafCardTexture(THREE, tracker);

  // 共享高细分雪瓷高脚花柱与铃兰花艺资源（零重复分配）
  function makeCurvedLeafGeo(len, maxW) {
    const geo = new THREE.PlaneGeometry(maxW, len, 4, 10);
    geo.translate(0, len * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = THREE.MathUtils.clamp(vy / len, 0, 1);
      const archZ = Math.pow(u, 1.85) * len * 0.46 - Math.abs(vx) * 0.18;
      const droopY = vy * (1.0 - u * 0.16);
      pos.setXYZ(i, vx, droopY, archZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 优雅收腰古典花柱轮廓（消除腰部保龄球鼓包）+ 按物理高度精准归一化 V 坐标，彻底消灭柱身中段土黄拉丝污带！
  function buildHeightNormalizedFloralColumnGeo() {
    const profile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.31, 0.09),
      new THREE.Vector2(0.24, 0.17),
      new THREE.Vector2(0.185, 0.25),
      new THREE.Vector2(0.148, 0.36),
      new THREE.Vector2(0.136, 0.56),
      new THREE.Vector2(0.132, 0.78),
      new THREE.Vector2(0.142, 0.98),
      new THREE.Vector2(0.162, 1.07),
      new THREE.Vector2(0.156, 1.11),
      new THREE.Vector2(0.118, 1.18),
      new THREE.Vector2(0.155, 1.28),
      new THREE.Vector2(0.245, 1.42),
      new THREE.Vector2(0.315, 1.58),
      new THREE.Vector2(0.352, 1.675),
      new THREE.Vector2(0.312, 1.675),
      new THREE.Vector2(0.205, 1.48),
      new THREE.Vector2(0.002, 1.44),
    ];
    const geo = new THREE.LatheGeometry(profile, 28);
    const maxY = 1.675;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const vNorm = THREE.MathUtils.clamp(py / maxY, 0.0, 1.0);
      uv.setY(i, vNorm);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const sharedFloral = {
    columnGeo: buildHeightNormalizedFloralColumnGeo(),
    urnMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      ...(fretworkTex ? { map: fretworkTex } : {}),
      ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.12, 0.12) } : {}),
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })),
    mouthGoldGeo: tracker.geo(new THREE.TorusGeometry(0.336, 0.016, 10, 32)),
    neckGoldGeo: tracker.geo(new THREE.TorusGeometry(0.160, 0.013, 8, 24)),
    footGoldGeo: tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 8, 28)),
    leafGeoLg: makeCurvedLeafGeo(0.50, 0.15),
    leafGeoSm: makeCurvedLeafGeo(0.36, 0.115),
    leafMatDark: tracker.mat(new THREE.MeshStandardMaterial({
      ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
      color: 0xdff5e8,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })),
    leafMatLight: tracker.mat(new THREE.MeshStandardMaterial({
      ...(lilyLeafTex ? { map: lilyLeafTex } : {}),
      color: 0xf0fff6,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.50,
      side: THREE.DoubleSide,
    })),
    stemMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b8461, roughness: 0.64 })),
    bellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfafdff,
      emissive: new THREE.Color(0xcbe8ff),
      emissiveIntensity: 0.14,
      roughness: 0.20,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    })),
    bellGeo: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.066),
      new THREE.Vector2(0.014, 0.062),
      new THREE.Vector2(0.025, 0.046),
      new THREE.Vector2(0.029, 0.023),
      new THREE.Vector2(0.034, 0.006),
      new THREE.Vector2(0.030, 0.0),
    ], 14)),
    budGeo: tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)),
    stamenGeo: tracker.geo(new THREE.SphereGeometry(0.0085, 8, 6)),
    stamenMat: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf7d881 })),
    pedicelGeo: tracker.geo(new THREE.CylinderGeometry(0.0030, 0.0036, 0.040, 6)),
  };

  // ==========================================================================
  // 1. R5 英雄器物 ①：24 组高穹悬浮星烛阵（全部上移至 y=7.65..10.65，0 挡栏杆 / 0 金色 T 字穿模）
  // ==========================================================================
  const floatingCandles = buildFloatingAstralCandles(THREE, tracker, worldTex, mats, flameTex, group);

  // ==========================================================================
  // 2. R5 英雄器物 ②：4 座雪瓷大理石雕花立柱 + 香槟金 5 臂水晶烛台（外移至 ±11.4 / ±15.8，彻底消除与首排阶梯柱墩及左翼讲台群挤撞！）
  // ==========================================================================
  const candelabraSpecs = [
    { x: -11.4, z: -2.95, columnH: 1.50, warmTone: false },
    { x:  11.4, z: -2.95, columnH: 1.50, warmTone: false },
    { x: -15.8, z: -2.75, columnH: 1.74, warmTone: true },
    { x:  15.8, z: -2.75, columnH: 1.74, warmTone: true },
  ];
  const ceremonialCandelabras = candelabraSpecs.map((sp, idx) => {
    const cd = buildPorcelainCandelabraColumn(THREE, tracker, H, worldTex, mats, flameTex, {
      columnH: sp.columnH,
      warmTone: sp.warmTone,
      idx,
    });
    cd.group.position.set(sp.x, 0, sp.z);
    group.add(cd.group);
    return cd;
  });

  // ==========================================================================
  // 3. R5 英雄器物 ③：流线金翼《阿斯拉建校星典》仪典讲台 + 精装书堆 + 整齐请柬（与左铃兰花钵 -3.55 及浑天仪 -6.35 保持舒展留白！）
  // ==========================================================================
  const foundingCodex = buildFoundingCodexPedestal(THREE, tracker, H, worldTex, mats);
  foundingCodex.group.position.set(-4.55, 0, -1.70);
  foundingCodex.group.rotation.y = 0.22;
  group.add(foundingCodex.group);

  // ==========================================================================
  // 4. R5 英雄器物 ④：2 座博物馆级雪瓷鎏金画架展板（左右严格对称置于 ±8.90, -2.55，与浑天仪 -6.35 及荣誉名录 5.75 舒展留白！）
  // ==========================================================================
  const westEasel = buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
    artKey: 'mural_septem_montes',
    fallbackVariant: 'crest',
    width: 1.84,
    height: 1.14,
    seed: 17,
  });
  westEasel.group.position.set(-8.90, 0, -2.55);
  westEasel.group.rotation.y = 0.24;
  group.add(westEasel.group);

  const eastEasel = buildCeremonialArtEasel(THREE, tracker, H, worldTex, mats, {
    artKey: 'painting_gallery_starchart',
    fallbackVariant: 'starmap',
    width: 1.84,
    height: 1.18,
    seed: 29,
  });
  eastEasel.group.position.set(8.90, 0, -2.55);
  eastEasel.group.rotation.y = -0.24;
  group.add(eastEasel.group);

  // ==========================================================================
  // 5. R5 英雄器物 ⑤：6 座礼堂侧翼高细分收腰雪瓷回纹花柱 + 翠绿长叶弯垂铃兰花艺
  //    前排花柱全部外移至前景主柱外侧翼（|x| >= 9.85），让左右织锦画架、星盘拉杆台与荣誉读经台 100% 舒展无遮挡！
  // ==========================================================================
  const floralColSpecs = [
    { x: -9.85, z: 2.85, scale: 0.95, seed: 11 },
    { x:  9.85, z: 2.85, scale: 0.95, seed: 23 },
    { x: -13.6, z: 2.85, scale: 0.94, seed: 37 },
    { x:  13.6, z: 2.85, scale: 0.94, seed: 53 },
    { x: -17.4, z: 2.75, scale: 0.92, seed: 67 },
    { x:  17.4, z: 2.75, scale: 0.92, seed: 79 },
  ];
  const floralColumns = floralColSpecs.map((sp) => {
    const fc = buildCeremonialFloralColumn(THREE, tracker, H, mats, sharedFloral, sp);
    fc.group.position.set(sp.x, 0, sp.z);
    group.add(fc.group);
    return fc;
  });

  // ==========================================================================
  // 6. R6 次级微细节：4 套不重样院系分支挂旗（H.createHeraldicBannerMesh）+ 前排贵宾席整齐流程册
  //    包厢承重托柱 6 面（上抬并精炼至 y=4.02, h=1.48，顶缘 <=4.79 稳悬于包厢底梁之下、底缘 >=3.28 彻底高于前方烛台白焰！）
  //    + 左右侧墙空壁柱 2 面（x=±21.38, z=-2.15, y=7.65，完整避让侧墙高窗 z<=-2.92 / z>=1.98 与下方拱门楼 y<=6.1！）
  // ==========================================================================
  const galleryBanners = [];
  const bannerSpecs = [
    { x: -18.2, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 0.4, mount: 'col' },
    { x: -12.5, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true,  phase: 1.2, mount: 'col' },
    { x:  -6.8, y: 4.04, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_dorm',   hem: 'straight',    fringe: false, phase: 2.0, mount: 'col' },
    { x:   6.8, y: 4.04, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_water',  hem: 'swallowtail', fringe: true,  phase: 2.8, mount: 'col' },
    { x:  12.5, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_ice',    hem: 'pointed',     fringe: true,  phase: 3.6, mount: 'col' },
    { x:  18.2, y: 4.02, z: -7.12, ry: 0, w: 0.78, h: 1.48, key: 'banner_asra_combat', hem: 'pointed',     fringe: true,  phase: 4.4, mount: 'col' },
    { x: -21.38, y: 7.65, z: -2.15, ry:  Math.PI * 0.5, w: 1.00, h: 2.00, key: 'banner_asra_dorm', hem: 'straight', fringe: false, phase: 5.1, mount: 'wallL' },
    { x:  21.38, y: 7.65, z: -2.15, ry: -Math.PI * 0.5, w: 1.00, h: 2.00, key: 'banner_asra_ice',  hem: 'pointed',  fringe: true,  phase: 5.9, mount: 'wallR' },
  ];
  const bannerColArmGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.40));
  const bannerWallArmGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.052, 0.052));
  const useHeraldicHelper = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const ban = useHeraldicHelper
      ? H.createHeraldicBannerMesh(tracker, {
        textureKey: bs.key,
        width: bs.w,
        height: bs.h,
        hemStyle: bs.hem,
        pleats: 3,
        foldDepth: 0.052,
        withRod: true,
        withFringe: bs.fringe,
        withBrackets: true,
        goldColor: 0xe2bc62,
        anchor: 'center',
      })
      : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bs.w,
        height: bs.h,
        primaryColor: '#1644a8',
        accentColor: '#e6c36b',
        emblem: 'crest',
        pleats: 4,
        foldDepth: 0.068,
        swallowtail: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
    if (ban && ban.clothMat && ban.artTex) {
      ban.clothMat.emissiveMap = ban.artTex;
      ban.clothMat.emissive = new THREE.Color(0xdbe8ff);
      ban.clothMat.emissiveIntensity = 0.14;
      ban.clothMat.needsUpdate = true;
    }
    ban.position.set(bs.x, bs.y, bs.z);
    ban.rotation.y = bs.ry;
    group.add(ban);

    const rodWorldY = bs.y + bs.h * 0.5 + 0.032;
    if (bs.mount === 'col') {
      const mountArm = new THREE.Mesh(bannerColArmGeo, mats.gold);
      mountArm.position.set(bs.x, rodWorldY, bs.z - 0.19);
      group.add(mountArm);
    } else if (bs.mount === 'wallL' || bs.mount === 'wallR') {
      const dirX = bs.mount === 'wallL' ? -1 : 1;
      [-0.36, 0.36].forEach((dz) => {
        const wArm = new THREE.Mesh(bannerWallArmGeo, mats.gold);
        wArm.position.set(bs.x + dirX * 0.20, rodWorldY, bs.z + dz);
        group.add(wArm);
      });
    }
    galleryBanners.push({ handle: ban, phase: bs.phase });
  }

  // 观礼席第一排贵宾席坐垫上整齐搁置的 8 册烫金典礼流程册（y = 0.87, z = -4.15）
  const bookletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf2e1, roughness: 0.72 }));
  const bookletGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.018, 0.30));
  const bookletTrimGeo = tracker.geo(new THREE.BoxGeometry(0.244, 0.020, 0.045));

  const seatBookletXs = [-13.4, -10.8, -8.2, -6.5, 6.5, 8.2, 10.8, 13.4];
  for (let i = 0; i < seatBookletXs.length; i++) {
    const bx = seatBookletXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.87, -4.15);
    bg.rotation.y = (i % 2 === 0 ? 0.14 : -0.16);
    const bk = new THREE.Mesh(bookletGeo, bookletMat);
    const bTrim = new THREE.Mesh(bookletTrimGeo, mats.royalBlue);
    bTrim.position.z = -0.10;
    const bSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10)), mats.gold);
    bSeal.position.set(0.05, 0.012, 0.06);
    bg.add(bk, bTrim, bSeal);
    group.add(bg);
  }

  // ==========================================================================
  // 7. R7 局部蓝紫星穹光尘（环绕《建校星典》与高穹悬浮星烛弧，呼应蓝紫彩窗光斑）
  // ==========================================================================
  const localMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 14.5,
    height: 6.2,
    depth: 5.4,
    colors: [0xc4b5fd, 0xfde68a, 0x93c5fd, 0x7dd3fc],
    size: 18,
    opacity: 0.52,
    speed: 0.22,
    seed: 809,
  });
  localMotes.position.set(0, 4.6, -1.6);
  group.add(localMotes);

  // ==========================================================================
  // 8. R8 原著第二卷克制西幻 [E] 微交互（3 处完整保留，距基底全部交互/出口 >= 2.9m）
  // ==========================================================================
  const codexLore = [
    '翻开《阿斯拉建校星典》扉页，烫金古体铭文映着星烛微光：「以星穹为穹，以寒霜为镜——凡踏入此殿者，皆以求真之心立誓。」',
    '书页旁留着几行清秀的新生报到墨迹，记载着十二岁入学那年开学典礼的钟声、水冰分院授徽礼，以及全礼堂一齐点亮的悬浮星烛。',
    '蓝金丝带书签正停在《七贤训诫》一章：「天赋只是推开殿门的微风，唯日复一日的沉心修炼，方能望见苍穹之上的星海。」',
  ];

  const flowerProgramLore = [
    '雪瓷鎏金回纹花柱上插满优雅弯垂的北极铃兰与翠绿长叶；微风拂过时，清冽淡雅的花香仿佛带人回到开学盛典初启的那一刻。',
    '花柱旁整齐卷放的皇家蓝火漆鎏金典礼节目单上，依次列着：迎新星烛齐明、新生分院宣誓、以及魔法史特别讲座。',
    '前排贵宾席上还整齐摆放着烫金典礼流程册，扉页角落勾勒着一枚小小的冰晶雪花——那是阿斯拉水冰系独有的雅致徽记。',
  ];

  const domeGazeLore = [
    '仰望大礼堂高穹，巨型蓝金星象仪正随星轨缓缓进动，十二星宿菱晶与高空二十四支悬浮星烛交相辉映，宛如置身静谧星海。',
    '细碎的蓝金星尘沿高耸哥特彩窗倾泻而下——据说每逢开学盛典与毕业仪典，穹顶星象仪都会与《七座山》星图同频共鸣。',
    '在这里深吸一口清凉的圣堂空气，连悬浮在穹顶之下的星烛也应和着魔力律动轻柔起伏，将整座阿斯拉的静雅与宏大尽收眼底。',
  ];

  let codexIdx = 0;
  let flowerIdx = 0;
  let domeIdx = 0;

  const interactables = [
    {
      id: 'asra_founding_star_codex',
      label: '翻阅《阿斯拉建校星典》',
      prompt: '按 [E] 翻阅《阿斯拉建校星典》 · 诵读新生入学誓词',
      x: -4.35,
      z: -1.25,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        foundingCodex.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.6, x: -4.55, y: 1.65, z: -1.70 });
        msg(codexLore[codexIdx % codexLore.length], 4800);
        codexIdx++;
      },
    },
    {
      id: 'ceremonial_flower_program',
      label: '查看仪典花柱与典礼节目单',
      prompt: '按 [E] 端详雪瓷铃兰花柱与烫金开学典礼节目单',
      x: 8.85,
      z: 2.25,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        if (floralColumns[1]) floralColumns[1].triggerShimmer();
        if (floralColumns[0]) floralColumns[0].triggerShimmer();
        pulse({ color: 0xfde68a, intensity: 3.4, x: 9.85, y: 2.2, z: 2.85 });
        msg(flowerProgramLore[flowerIdx % flowerProgramLore.length], 4800);
        flowerIdx++;
      },
    },
    {
      id: 'astral_dome_observatory_gaze',
      label: '仰观穹顶蓝金星象仪',
      prompt: '按 [E] 驻足长廊 · 仰观穹顶蓝金星象仪与悬浮星烛阵',
      x: -10.8,
      z: 1.85,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('crystal');
        floatingCandles.triggerCeremonyWave();
        pulse({ color: 0x7dd3fc, intensity: 4.5, x: -10.8, y: 8.4, z: -1.6 });
        msg(domeGazeLore[domeIdx % domeGazeLore.length], 5000);
        domeIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置远离隐藏、走近柔显的地面光环符印（彻底隐藏闲置悬浮八面体地标！）
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: idx === 1 ? 0xfde68a : 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    let ringMat = null;
    let gemMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          gemMesh = ch;
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMat = ch.material;
        }
      }
      mk.group.visible = false;
    }
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, ringMat, gemMesh };
  });

  // ==========================================================================
  // 零 GC 每帧动态联动 update(dt, elapsed, env) 与 100% 可逆 dispose()
  // ==========================================================================
  const draftEnv = { windStrength: 0.2 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const px = typeof env.playerX === 'number' ? env.playerX : 0;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 2.05;

    // 1. 24 组高穹悬浮星烛阵起伏呼吸与仪式波纹
    floatingCandles.update(safeDt, safeElapsed, env);

    // 2. 4 座雪瓷大理石多臂水晶烛台、建校星典书台、双雪瓷画架与 6 座雪瓷回纹铃兰花柱
    for (let i = 0; i < ceremonialCandelabras.length; i++) {
      ceremonialCandelabras[i].update(safeElapsed, env);
    }
    foundingCodex.update(safeDt, safeElapsed, env);
    westEasel.update(safeElapsed, env);
    eastEasel.update(safeElapsed, env);

    sharedFloral.bellMat.emissiveIntensity = 0.14 + (env.nightFactor || 0) * 0.18;
    for (let i = 0; i < floralColumns.length; i++) {
      floralColumns[i].update(safeDt, safeElapsed, env);
    }

    // 3. 4 套院系分支纹章廊旗轻摆、织锦微光与局部蓝紫星穹光尘
    draftEnv.windStrength = 0.14 + wind * 0.28;
    const banEm = 0.14 + (env.duskFactor || 0) * 0.03 + (env.nightFactor || 0) * 0.05;
    for (let i = 0; i < galleryBanners.length; i++) {
      const gb = galleryBanners[i];
      gb.handle.update(safeElapsed + gb.phase, draftEnv);
      if (gb.handle.clothMat && gb.handle.clothMat.emissiveMap) {
        gb.handle.clothMat.emissiveIntensity = banEm;
      }
    }
    localMotes.update(safeDt, safeElapsed, env);

    // 4. 新增 [E] 微交互地面光环符印：远离隐藏、走近柔和浮现（零闲置悬浮八面体！）
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(px - entry.x, pz - entry.z);
      const t = THREE.MathUtils.clamp((3.4 - dist) / 1.8, 0, 1);
      const prox = t * t * (3 - 2 * t);
      if (prox <= 0.005) {
        if (entry.mk.group) entry.mk.group.visible = false;
      } else {
        if (entry.mk.group) entry.mk.group.visible = true;
        entry.mk.update(safeElapsed);
        if (entry.gemMesh) entry.gemMesh.visible = false;
        if (entry.ringMat && entry.ringMat.uniforms && entry.ringMat.uniforms.uOpacity) {
          entry.ringMat.uniforms.uOpacity.value *= prox;
        }
      }
    }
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
