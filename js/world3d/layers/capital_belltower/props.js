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

/** 手绘羊皮纸枫丹风市政巡防异世界花体通告与蜡封怀表纸片 CanvasTexture（严格零文字，调用 H.drawFantasyScript / H.drawFantasyGlyphBlock） */
function createCurfewNoticeTex(THREE, tracker, H) {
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

  // 王都钟楼十二齿星徽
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

  // 抬头底部：提瓦特/枫丹风鎏金花体市政署名
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 109, 306, {
      size: 13.5,
      color: '#f5e4b8',
      accentColor: '#bfa054',
      align: 'center',
      seed: 4401,
      density: 0.78,
      withFlourish: true,
    });
  }

  // 中段：枫丹风异世界花体市政巡防通告（含首字星辉框、菱星分割线与十三刻钟楼微徽）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 34, 152, 316, 206, {
      size: 12.5,
      lineHeight: 24,
      lines: 5,
      color: '#2c2620',
      titleColor: '#1f2937',
      accentColor: '#1d325e',
      seed: 4409,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#1d325e',
      withWaxSeal: true,
      sealColor: '#7c1c24',
    });
  } else {
    const dcx = 192;
    const dcy = 250;
    ctx.strokeStyle = 'rgba(30, 50, 94, 0.52)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(dcx, dcy, 74, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 右下角斜钉的泛黄蜡封纸片 + 素描黄铜怀表轮廓 + 提瓦特手写花体补记（严格零文字）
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

  // 左侧怀表素描圆徽
  ctx.strokeStyle = '#8b6324';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-92, 6, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-92, -20, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-92, 6);
  ctx.lineTo(-92, -8);
  ctx.moveTo(-92, 6);
  ctx.lineTo(-80, 12);
  ctx.stroke();

  // 右侧提瓦特花体小补记与暗红火漆封蜡印
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, -56, -30, 182, 74, {
      size: 9.5,
      lineHeight: 15,
      lines: 3,
      color: '#334155',
      titleColor: '#5b2121',
      accentColor: '#b8862d',
      seed: 4423,
      withHeader: true,
      withDivider: true,
      withWaxSeal: true,
      sealColor: '#8f1d24',
    });
  } else {
    ctx.fillStyle = '#8f1d24';
    ctx.beginPath();
    ctx.arc(98, 18, 17, 0, Math.PI * 2);
    ctx.fill();
  }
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

/** 铁箍接雨水桶竖向湿木条拼缝漫反射与凹凸贴图（16 条木板拼缝+底部潮湿青苔+铁锈渗渍） */
function createBarrelStaveTextures(THREE, tracker) {
  const sz = 512;
  const cDiff = makeSafeCanvas(sz, sz);
  const cBump = makeSafeCanvas(sz, sz);
  if (!cDiff || !cBump) return { map: null, bumpMap: null };
  const ctx = cDiff.getContext('2d');
  const bCtx = cBump.getContext('2d');
  if (!ctx || !bCtx) return { map: null, bumpMap: null };

  const staveCount = 16;
  const staveW = sz / staveCount;

  // 逐条绘制 16 块橡木桶板（错色、木纹、湿暗深沟拼缝）
  for (let i = 0; i < staveCount; i++) {
    const x0 = i * staveW;
    const toneShift = ((i * 37) % 15) - 7;
    const r = Math.max(24, Math.min(92, 68 + toneShift));
    const g = Math.max(18, Math.min(68, 46 + Math.round(toneShift * 0.7)));
    const b = Math.max(12, Math.min(48, 32 + Math.round(toneShift * 0.5)));

    const grad = ctx.createLinearGradient(x0, 0, x0 + staveW, 0);
    grad.addColorStop(0.0, `rgb(${Math.round(r * 0.58)},${Math.round(g * 0.58)},${Math.round(b * 0.58)})`);
    grad.addColorStop(0.14, `rgb(${r},${g},${b})`);
    grad.addColorStop(0.55, `rgb(${Math.min(110, r + 10)},${Math.min(82, g + 8)},${Math.min(58, b + 5)})`);
    grad.addColorStop(0.88, `rgb(${r},${g},${b})`);
    grad.addColorStop(1.0, `rgb(${Math.round(r * 0.52)},${Math.round(g * 0.52)},${Math.round(b * 0.52)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, staveW + 0.5, sz);

    // 凹凸贴图板面隆起与板缝深槽
    const bGrad = bCtx.createLinearGradient(x0, 0, x0 + staveW, 0);
    bGrad.addColorStop(0.0, '#181818');
    bGrad.addColorStop(0.09, '#b8b8b8');
    bGrad.addColorStop(0.50, '#dcdcdc');
    bGrad.addColorStop(0.91, '#b4b4b4');
    bGrad.addColorStop(1.0, '#141414');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x0, 0, staveW + 0.5, sz);

    // 纵向细木纹肌理
    for (let k = 0; k < 10; k++) {
      const gx = x0 + 3 + ((k * 13 + i * 7) % Math.max(4, Math.floor(staveW - 6)));
      ctx.fillStyle = k % 2 === 0 ? 'rgba(20,12,8,0.26)' : 'rgba(105,78,52,0.16)';
      ctx.fillRect(gx, 0, 1.4, sz);
      bCtx.fillStyle = k % 2 === 0 ? 'rgba(40,40,40,0.34)' : 'rgba(235,235,235,0.22)';
      bCtx.fillRect(gx, 0, 1.2, sz);
    }

    // 深暗拼缝线
    ctx.fillStyle = 'rgba(10, 7, 5, 0.85)';
    ctx.fillRect(x0, 0, 2.2, sz);
    bCtx.fillStyle = '#080808';
    bCtx.fillRect(x0, 0, 2.6, sz);
  }

  // 底部雨夜浸湿暗晕与微苔绿渍
  const dampGrad = ctx.createLinearGradient(0, sz * 0.62, 0, sz);
  dampGrad.addColorStop(0, 'rgba(16, 26, 20, 0)');
  dampGrad.addColorStop(0.65, 'rgba(16, 30, 22, 0.34)');
  dampGrad.addColorStop(1, 'rgba(10, 18, 14, 0.62)');
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, sz * 0.62, sz, sz * 0.38);

  // 三道铁箍位置下方的微弱铁锈与雨水流痕
  [0.18, 0.50, 0.82].forEach((hy) => {
    const y = hy * sz;
    const rust = ctx.createLinearGradient(0, y, 0, y + 42);
    rust.addColorStop(0, 'rgba(22, 14, 10, 0.42)');
    rust.addColorStop(0.45, 'rgba(64, 34, 18, 0.22)');
    rust.addColorStop(1, 'rgba(30, 18, 12, 0)');
    ctx.fillStyle = rust;
    ctx.fillRect(0, y, sz, 42);
  });

  const map = new THREE.CanvasTexture(cDiff);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(cBump);
  if ('NoColorSpace' in THREE) bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 雾灯透光磨砂琥珀玻璃贴图（带内暖琥珀渐层、暗锻铁棱阴影与细微雨雾水珠，杜绝死白塑料感） */
function createMistLanternGlassTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 顶部与底部熏暗，中下部保留温润深琥珀橙火晕
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, '#2a1a10');
  bg.addColorStop(0.22, '#7d4416');
  bg.addColorStop(0.54, '#d9892a');
  bg.addColorStop(0.74, '#f0b858');
  bg.addColorStop(0.90, '#8a4c18');
  bg.addColorStop(1.0, '#2c1b10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 六面磨砂窗格暗铁影压边
  const paneW = 256 / 6;
  for (let i = 0; i < 6; i++) {
    const px = i * paneW;
    const rg = ctx.createRadialGradient(px + paneW * 0.5, 148, 4, px + paneW * 0.5, 148, paneW * 0.72);
    rg.addColorStop(0, 'rgba(255, 214, 130, 0.36)');
    rg.addColorStop(0.65, 'rgba(180, 96, 28, 0.12)');
    rg.addColorStop(1, 'rgba(20, 14, 12, 0.42)');
    ctx.fillStyle = rg;
    ctx.fillRect(px, 0, paneW, 256);

    ctx.fillStyle = 'rgba(16, 18, 24, 0.72)';
    ctx.fillRect(px, 0, 3, 256);
  }

  // 磨砂玻璃雾汽与雨滴微粒
  for (let i = 0; i < 110; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const r = 1.2 + (i % 3) * 0.9;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 232, 182, 0.16)' : 'rgba(28, 22, 18, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 旧化油蜡皮革斗篷卷筒漫反射与凹凸贴图（含褶皱压痕、车缝针脚与雨水浸渍） */
function createWeatheredLeatherRollTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const cDiff = makeSafeCanvas(w, h);
  const cBump = makeSafeCanvas(w, h);
  if (!cDiff || !cBump) return { map: null, bumpMap: null };
  const ctx = cDiff.getContext('2d');
  const bCtx = cBump.getContext('2d');
  if (!ctx || !bCtx) return { map: null, bumpMap: null };

  // 深靛青旧化油蜡防水布与磨白折痕底色
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#172133');
  bg.addColorStop(0.35, '#25334a');
  bg.addColorStop(0.68, '#1b2638');
  bg.addColorStop(1.0, '#121a28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // 细密斜纹帆布/皮革肌理与折叠褶皱
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(12, 18, 28, 0.24)' : 'rgba(72, 92, 120, 0.10)';
    ctx.fillRect(0, y, w, 1.5);
    bCtx.fillStyle = y % 6 === 0 ? '#686868' : '#969696';
    bCtx.fillRect(0, y, w, 1.5);
  }
  for (let i = 0; i < 24; i++) {
    const cx = (i * 47) % w;
    const cy = (i * 61) % h;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 114, 144, 0.22)' : 'rgba(8, 12, 20, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - 8);
    ctx.quadraticCurveTo(cx, cy + ((i % 3) - 1) * 14, cx + 34, cy + 6);
    ctx.stroke();

    bCtx.strokeStyle = i % 2 === 0 ? '#c0c0c0' : '#404040';
    bCtx.lineWidth = 2.4;
    bCtx.beginPath();
    bCtx.moveTo(cx - 28, cy - 8);
    bCtx.quadraticCurveTo(cx, cy + ((i % 3) - 1) * 14, cx + 34, cy + 6);
    bCtx.stroke();
  }

  // 两端包边暗棕车缝线与压印折边
  [18, h - 18].forEach((sy) => {
    ctx.strokeStyle = 'rgba(134, 108, 72, 0.55)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  const map = new THREE.CanvasTexture(cDiff);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(cBump);
  if ('NoColorSpace' in THREE) bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 卷筒两端螺旋卷层断面贴图（清晰表现布料/皮革层层卷叠） */
function createRollSpiralEndTex(THREE, tracker) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1b2638';
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = '#0c121c';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 7.5; t += 0.14) {
    const r = 3 + t * 2.45;
    const x = 64 + Math.cos(t) * r;
    const y = 64 + Math.sin(t) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(104, 126, 158, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let t = 0.25; t < Math.PI * 7.4; t += 0.16) {
    const r = 4.5 + t * 2.45;
    const x = 64 + Math.cos(t) * r;
    const y = 64 + Math.sin(t) * r;
    if (t === 0.25) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 叠放古籍书页侧切面细密书页层贴图 */
function createBookPagesEdgeTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ddd0b2';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(66, 52, 36, 0.42)' : 'rgba(250, 242, 222, 0.55)';
    ctx.fillRect(0, y, 128, 1.3);
  }
  const edge = ctx.createLinearGradient(0, 0, 128, 0);
  edge.addColorStop(0, 'rgba(42, 32, 22, 0.32)');
  edge.addColorStop(0.15, 'rgba(42, 32, 22, 0)');
  edge.addColorStop(0.85, 'rgba(42, 32, 22, 0)');
  edge.addColorStop(1, 'rgba(42, 32, 22, 0.32)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 128, 128);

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
  const glowDiscTex = worldTex?.glowDisc?.() || null;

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

  const slateRoofMap = worldTex && typeof worldTex.slateRoof === 'function'
    ? cloneTex(worldTex.slateRoof('#1b2944'), 2.2, 1.4)
    : null;

  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x33445e,
    map: slateRoofMap,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.62,
    metalness: 0.14,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526178,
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

  const barrelStaveTex = createBarrelStaveTextures(THREE, tracker);
  const barrelWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6a08c,
    map: barrelStaveTex.map || darkPlankMap,
    bumpMap: barrelStaveTex.bumpMap || woodBump,
    bumpScale: 0.032,
    roughnessMap: woodRough,
    roughness: 0.58,
    metalness: 0.05,
  }));

  const leatherRollTex = createWeatheredLeatherRollTex(THREE, tracker);
  const rollSpiralTex = createRollSpiralEndTex(THREE, tracker);
  const darkCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8d2e2,
    map: leatherRollTex.map,
    bumpMap: leatherRollTex.bumpMap || woodBump,
    bumpScale: 0.022,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const rollEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cde0,
    map: rollSpiralTex,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const saddleLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452a19,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const rainWetMats = [
    { mat: wetOakMat, base: 0.62, minRough: 0.40 },
    { mat: barrelWoodMat, base: 0.60, minRough: 0.44 },
    { mat: crateWoodMat, base: 0.66, minRough: 0.44 },
    { mat: wetSlateMat, base: 0.64, minRough: 0.46 },
    { mat: plinthStoneMat, base: 0.56, minRough: 0.36 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainBarrels = [];

  /* ==========================================================================
   * 【一】外翼雾气铸铁煤气灯柱（仅置东西远端探索段 x = -15.8 / +14.2，彻底清理阻挡中央主画面与钟楼的重复路灯！）
   *       且彻底删除硬边 ConeGeometry 光锥，换装超柔和指数衰减雾晕光瀑 Shader！
   * ========================================================================== */
  // 移至南路缘前净空区 z=2.54（底座外缘 2.79 < 南路缘 2.91，彻底根除切入南路缘 22cm！）
  const lanternSpecs = [
    { x: -15.8, z: 2.54, style: 'curved', height: 3.05, ry: -0.14, tag: 'west_flank' },
    { x: 14.2,  z: 2.54, style: 'standing', height: 3.12, ry: 0.0, tag: 'east_flank' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.38, 24));
  poolGeo.rotateX(-Math.PI * 0.5);
  const softPlumeGeo = tracker.geo(new THREE.PlaneGeometry(2.8, 3.2, 1, 1));

  function createSoftLanternHaloMat(seedVal) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0xea9836) },
        uCoreColor: { value: new THREE.Color(0xffd27e) },
        uOpacity: { value: 0.10 },
        uMist: { value: 0.45 },
        uTime: { value: 0 },
        uSeed: { value: seedVal },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvCenter.xy += position.xy;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uCoreColor;
        uniform float uOpacity;
        uniform float uMist;
        uniform float uTime;
        uniform float uSeed;
        varying vec2 vUv;
        void main() {
          float dx = (vUv.x - 0.5) * 2.0;
          float dy = (vUv.y - 0.80) * 2.2;
          float core = exp(-(dx * dx * 6.0 + dy * dy * 6.8)) * 0.42;
          float mid = exp(-(dx * dx * 2.2 + dy * dy * 2.6)) * 0.28;
          float tDown = clamp((0.80 - vUv.y) / 0.80, 0.0, 1.0);
          float spread = mix(0.24, 0.54, pow(tDown, 0.72));
          float plume = exp(-pow(dx / spread, 2.0) * 3.0)
            * exp(-tDown * (2.6 - uMist * 0.5))
            * smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.84, vUv.y) * (0.32 + uMist * 0.26);
          float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
            * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float flk = 0.94 + 0.06 * sin(uTime * 3.6 + uSeed);
          float alpha = clamp((core + mid + plume) * edge * flk * uOpacity, 0.0, 0.16);
          if (alpha < 0.003) discard;
          vec3 col = mix(uColor, uCoreColor, clamp(core * 0.64, 0.0, 0.68));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
  }

  for (let i = 0; i < lanternSpecs.length; i++) {
    const spec = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xe69234,
      ironColor: 0x151b26,
      goldTrim: true,
      withLight: false, // 严格守住零新增 PointLight 红线
      withShadow: true,
      scale: 1.0,
    });
    // 去重多层光晕并压低内灯芯/灯罩过曝（严禁 toneMapped:false 触发 Bloom 烧白）
    const lanternGlassMats = [];
    post.traverse((ch) => {
      if (ch && ch.isSprite) {
        ch.visible = false;
      } else if (ch && ch.isMesh && ch.material) {
        if (ch.material.toneMapped === false) {
          ch.material.toneMapped = true;
          if (ch.material.color) ch.material.color.setHex(0xe8a448);
          ch.material.needsUpdate = true;
        }
        const hasEmissiveColor = !!(ch.material.emissive && ch.material.emissive.getHex() !== 0);
        if (hasEmissiveColor && typeof ch.material.emissiveIntensity === 'number' && ch.material.emissiveIntensity > 0.1) {
          ch.material.emissiveIntensity = Math.min(0.84, ch.material.emissiveIntensity);
          lanternGlassMats.push(ch.material);
        }
      }
    });
    // 为弯臂款路灯加装锻铁双 S 卷草斜撑与黄铜花饰箍环，彻底消除裸弯管单薄感
    if (spec.style === 'curved') {
      const h = spec.height;
      const scrollA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, h - 0.56, 0),
        new THREE.Vector3(0.18, h - 0.36, 0),
        new THREE.Vector3(0.14, h - 0.12, 0),
        new THREE.Vector3(0.36, h + 0.14, 0),
        new THREE.Vector3(0.50, h + 0.24, 0),
      ]);
      const scrollB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.08, h - 0.26, 0),
        new THREE.Vector3(0.24, h - 0.28, 0),
        new THREE.Vector3(0.30, h - 0.16, 0),
        new THREE.Vector3(0.22, h - 0.08, 0),
      ]);
      post.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollA, 16, 0.015, 6, false)), forgedIronMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollB, 12, 0.011, 6, false)), forgedIronMat)
      );
      const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.011, 6, 14)), antiqueBrassMat);
      collarRing.rotation.x = Math.PI * 0.5;
      collarRing.position.y = h - 0.58;
      post.add(collarRing);
    }
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const armOut = spec.style === 'curved' ? 0.68 : 0.0;
    const headX = spec.x + Math.cos(spec.ry) * armOut;
    const headZ = spec.z - Math.sin(spec.ry) * armOut;
    const headY = spec.style === 'curved' ? (spec.height + 0.08) : (spec.height + 0.34);

    // 唯一柔和单层指数衰减雾晕光瀑（零 ConeGeometry 硬边、零多层叠白！）
    const plumeMat = createSoftLanternHaloMat(i * 1.52);
    const plume = new THREE.Mesh(softPlumeGeo, plumeMat);
    plume.position.set(headX, headY - 0.90, headZ);
    plume.frustumCulled = false;
    plume.renderOrder = 5;

    // 克制贴地暖金湿石反光池（拉开 Y=0.028 并配 polygonOffset 彻底消除 Z-fighting）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xeaa246,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(headX, 0.028, headZ);
    pool.renderOrder = 5;

    group.add(plume, pool);
    carvedLanterns.push({
      post,
      lanternGlassMats,
      plumeMat,
      poolMat,
      phase: i * 1.52,
      tag: spec.tag,
    });
  }

  /* ==========================================================================
   * 辅助构件：定制高模 LatheGeometry（28 段圆周）铁箍接雨水桶
   *           含竖向湿木条拼缝凹凸、铁箍铆钉搭接片与低高光柔漫散雨夜涟漪水面（零死白反光团/死白环！）
   * ========================================================================== */
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.282, 0.0),
    new THREE.Vector2(0.324, 0.18),
    new THREE.Vector2(0.358, 0.44),
    new THREE.Vector2(0.338, 0.68),
    new THREE.Vector2(0.304, 0.855),
    new THREE.Vector2(0.294, 0.865),
    new THREE.Vector2(0.274, 0.860),
    new THREE.Vector2(0.272, 0.775),
  ];
  const barrelBodyGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 28));
  const barrelHoopGeoA = tracker.geo(new THREE.TorusGeometry(0.328, 0.017, 8, 28));
  const barrelHoopGeoB = tracker.geo(new THREE.TorusGeometry(0.356, 0.017, 8, 28));
  const barrelHoopGeoC = tracker.geo(new THREE.TorusGeometry(0.314, 0.016, 8, 28));
  const barrelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  barrelRivetGeo.scale(1.0, 0.65, 1.0);
  const barrelLapGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.042, 0.014));
  const barrelWaterGeo = tracker.geo(new THREE.CircleGeometry(0.276, 28));
  barrelWaterGeo.rotateX(-Math.PI * 0.5);
  const dripDropGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  dripDropGeo.scale(0.82, 1.58, 0.82);

  function createSoftBarrelRippleMat(warmReflect, phase) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uCycle: { value: 0 },
        uBoost: { value: 0 },
        uLightning: { value: 0 },
        uTint: { value: new THREE.Color(warmReflect ? 0xbd813e : 0x5c85b0) },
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
        uniform float uPhase;
        uniform float uCycle;
        uniform float uBoost;
        uniform float uLightning;
        uniform vec3 uTint;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 0.99) discard;

          // 桶壁内沿深色遮蔽暗角，杜绝死白硬边圆盘
          float wallAO = smoothstep(1.0, 0.68, r);
          // 柔和漫散雨夜倒影（偏离中心形成自然灯影渐变，严控明度绝不发白）
          float offCenter = length(p - vec2(0.14, -0.18));
          float softReflect = exp(-offCenter * offCenter * 2.6) * (0.34 + 0.06 * sin(uTime * 3.1 + uPhase));

          // 两道柔边漫散雨滴同心微涟漪（非硬线死白环！）
          float r1 = smoothstep(0.085, 0.0, abs(r - uCycle * 0.86)) * pow(1.0 - uCycle, 1.55);
          float c2 = fract(uCycle + 0.48);
          float r2 = smoothstep(0.075, 0.0, abs(r - c2 * 0.82)) * pow(1.0 - c2, 1.85) * 0.58;
          float ripple = (r1 + r2) * wallAO;

          vec3 baseWater = vec3(0.055, 0.092, 0.145);
          vec3 reflCol = uTint * (softReflect * (0.55 + uBoost * 0.25) + ripple * (0.48 + uBoost * 0.26));
          vec3 flashCol = vec3(0.18, 0.26, 0.36) * uLightning * 0.32 * wallAO;
          vec3 col = clamp(baseWater + reflCol + flashCol, 0.0, 0.58);
          float alpha = clamp((0.26 + softReflect * 0.22 + ripple * 0.24) * wallAO, 0.0, 0.44);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
  }

  function buildIronHoopedRainBarrel({ x, z, warmReflect = false, phase = 0, hasEaveDrip = true }) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);

    const body = new THREE.Mesh(barrelBodyGeo, barrelWoodMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);

    // 三道锻铁箍 + 每道 8 颗铸铁铆钉头与 1 块铁箍搭接压片
    const hoopSpecs = [
      { geo: barrelHoopGeoA, y: 0.16, r: 0.340 },
      { geo: barrelHoopGeoB, y: 0.46, r: 0.368 },
      { geo: barrelHoopGeoC, y: 0.76, r: 0.325 },
    ];
    for (let hi = 0; hi < hoopSpecs.length; hi++) {
      const hs = hoopSpecs[hi];
      const hoop = new THREE.Mesh(hs.geo, forgedIronMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.y = hs.y;
      bg.add(hoop);

      for (let ri = 0; ri < 8; ri++) {
        const ang = (ri / 8) * Math.PI * 2 + hi * 0.22;
        const rivet = new THREE.Mesh(barrelRivetGeo, forgedIronMat);
        rivet.position.set(Math.cos(ang) * hs.r, hs.y, Math.sin(ang) * hs.r);
        rivet.lookAt(Math.cos(ang) * (hs.r + 1), hs.y, Math.sin(ang) * (hs.r + 1));
        bg.add(rivet);
      }
      const lapAng = 0.42 + hi * 0.65;
      const lap = new THREE.Mesh(barrelLapGeo, forgedIronMat);
      lap.position.set(Math.cos(lapAng) * hs.r, hs.y, Math.sin(lapAng) * hs.r);
      lap.rotation.y = -lapAng + Math.PI * 0.5;
      bg.add(lap);
    }

    // 桶内深暗低高光雨水面（压低 metalness 与镜面高光、提高 roughness，彻底消除死白光斑！）
    const waterMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: warmReflect ? 0x1e2a3c : 0x152336,
      emissive: new THREE.Color(warmReflect ? 0x4a2f16 : 0x1b324e),
      emissiveIntensity: warmReflect ? 0.16 : 0.12,
      roughness: 0.54,
      metalness: 0.03,
    }));
    const waterMesh = new THREE.Mesh(barrelWaterGeo, waterMat);
    waterMesh.position.y = 0.788;
    waterMesh.receiveShadow = true;
    bg.add(waterMesh);

    // 柔和漫散雨夜涟漪 Shader（NormalBlending，彻底取代刺眼 AdditiveBlending 死白光片与死白圆环）
    const rippleShaderMat = createSoftBarrelRippleMat(warmReflect, phase);
    const rippleOverlay = new THREE.Mesh(barrelWaterGeo, rippleShaderMat);
    rippleOverlay.position.y = 0.794;
    rippleOverlay.renderOrder = 3;
    bg.add(rippleOverlay);

    let drop = null;
    if (hasEaveDrip) {
      const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xa6c8e8,
        transparent: true,
        opacity: 0.56,
      }));
      drop = new THREE.Mesh(dripDropGeo, dropMat);
      drop.position.set(0.02, 1.8, -0.02);
      bg.add(drop);
    }

    // 底部深接触阴影贴花
    bg.add(H.createContactShadowDecal(tracker, { w: 1.08, d: 1.08, opacity: 0.52, color: 0x060a14 }));
    group.add(bg);

    const entry = {
      group: bg,
      waterMat,
      rippleShaderMat,
      drop,
      hasEaveDrip,
      phase,
      boostTimer: 0,
      warmReflect,
    };
    rainBarrels.push(entry);
    return entry;
  }

  /* ==========================================================================
   * 【二】英雄道具组 B：檐下侦探线索暗痕小景（x = +0.55, z = -2.52）
   *       紧靠 3 号过街楼东石墩与守钟人附墙雨檐下，正落于 hero / near / props 三机位黄金景窗，
   *       严避过街拱洞出口(-2.0,-2.0)与旧信箱交互(+2.85,-1.7)
   * ========================================================================== */
  const clueVignette = new THREE.Group();
  clueVignette.name = 'capital_alley_clue_vignette';
  group.add(clueVignette);

  // 1. 铁箍接雨水桶（前移至 (1.44, -2.52)，后沿 -2.88 > 北路缘 -2.94 零切路缘，避让邮筒与路灯 #3）
  const northClueBarrel = buildIronHoopedRainBarrel({ x: 1.44, z: -2.52, warmReflect: false, phase: 0.4, hasEaveDrip: true });

  // 辅助精工木箱构造（带四边外框木条、角铁包边，严格对齐 [-h/2, +h/2] 杜绝任何底棱悬空或穿地）
  function addCrateCarpentry(targetGroup, w, h, d, bodyMat, trimMat) {
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, h - 0.02, d - 0.04)), bodyMat);
    core.castShadow = true;
    core.receiveShadow = true;
    targetGroup.add(core);
    // 顶部与底部木质围框板条（外沿严格齐平 ±h/2，精准落地 y=0）
    const railH = 0.056;
    [-(h * 0.5 - railH * 0.5), h * 0.5 - railH * 0.5].forEach((ry) => {
      const fRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, railH, d + 0.008)), trimMat);
      fRail.position.y = ry;
      fRail.castShadow = true;
      fRail.receiveShadow = true;
      targetGroup.add(fRail);
    });
    // 四角垂直加强角木与铸铁包角条
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cleat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, h, 0.056)), trimMat);
      cleat.position.set(sx * (w * 0.5 - 0.022), 0, sz * (d * 0.5 - 0.022));
      const cornerIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.050, 0.068)), forgedIronMat);
      cornerIron.position.set(sx * (w * 0.5 - 0.020), h * 0.5 - 0.028, sz * (d * 0.5 - 0.020));
      targetGroup.add(cleat, cornerIron);
    });
    // 中腰铸铁加固箍带
    const ironBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.012, 0.034, d + 0.012)), forgedIronMat);
    targetGroup.add(ironBand);
  }

  // 2. 檐下精工旧货木箱（前移至 (0.22, -2.56) 彻底脱离北路缘 -2.94 与拱洞右防撞柱 (-0.22, -3.18)，零互插零悬空！）
  const uprightCrate = new THREE.Group();
  uprightCrate.name = 'clue_upright_crate';
  uprightCrate.position.set(0.22, 0, -2.56);
  uprightCrate.rotation.y = 0.08;
  const ucInner = new THREE.Group();
  ucInner.position.y = 0.20;
  addCrateCarpentry(ucInner, 0.60, 0.40, 0.46, wetOakMat, crateWoodMat);
  const ucLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.036, 0.50)), crateWoodMat);
  ucLid.position.y = 0.418;
  ucLid.castShadow = true;
  ucLid.receiveShadow = true;
  uprightCrate.add(
    ucInner,
    ucLid,
    H.createContactShadowDecal(tracker, { w: 0.86, d: 0.72, opacity: 0.52, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(uprightCrate);

  // 侧倒线索木箱：稳固平躺于湿石板 (0.86, 0, -2.38)，与立放箱及木桶均留足 >= 0.12m 净空！
  const tiltedCrateW = 0.52;
  const tiltedCrateH = 0.32;
  const tiltedCrateD = 0.40;
  const tiltedCrate = new THREE.Group();
  tiltedCrate.name = 'clue_tilted_crate';
  tiltedCrate.position.set(0.86, 0, -2.38);
  tiltedCrate.rotation.y = -0.20;
  const tcInner = new THREE.Group();
  tcInner.position.set(0, tiltedCrateH * 0.5, 0);
  addCrateCarpentry(tcInner, tiltedCrateW, tiltedCrateH, tiltedCrateD, crateWoodMat, wetOakMat);
  const tcTopPlank = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tiltedCrateW - 0.02, 0.020, tiltedCrateD - 0.02)),
    crateWoodMat
  );
  tcTopPlank.position.y = tiltedCrateH * 0.5 - 0.008;
  tcTopPlank.receiveShadow = true;
  tcInner.add(tcTopPlank);

  // 侧倒木箱前缘斜靠的松脱木箱盖板（下沿精确落地 y=0.000，上沿紧贴木箱前顶棱，呈现真实翻倒叙事感且零悬空）
  const looseLidRx = -0.58;
  const looseLidLen = 0.38;
  const looseLidThick = 0.024;
  const looseLidCenterY = (looseLidLen * 0.5) * Math.cos(Math.abs(looseLidRx))
    + (looseLidThick * 0.5) * Math.sin(Math.abs(looseLidRx));
  const looseLid = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.44, looseLidLen, looseLidThick)),
    wetOakMat
  );
  looseLid.name = 'clue_tilted_crate_loose_lid';
  looseLid.position.set(0.02, looseLidCenterY, tiltedCrateD * 0.5 + 0.114);
  looseLid.rotation.x = looseLidRx;
  looseLid.castShadow = true;
  looseLid.receiveShadow = true;

  tiltedCrate.add(
    tcInner,
    looseLid,
    H.createContactShadowDecal(tracker, { w: 0.86, d: 0.92, opacity: 0.52, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(tiltedCrate);

  // 3. 檐下翻开的旧记事册 + 精细皮革硬壳叠放古籍（书页纹理层、凸起书脊棱、黄铜搭扣，全员稳居中于立箱顶面零悬边）
  const clueNotebook = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.66,
    seed: 29,
    withShadow: false,
  });
  clueNotebook.position.set(-0.11, 0.438, -0.02);
  clueNotebook.rotation.y = 0.14;
  uprightCrate.add(clueNotebook);

  const bookPagesTex = createBookPagesEdgeTex(THREE, tracker);
  const bookPagesMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4d7b9,
    map: bookPagesTex,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const fineBookSpecs = [
    { w: 0.21, d: 0.155, h: 0.036, ry: -0.18, coverHex: 0x3b1d22 },
    { w: 0.195, d: 0.142, h: 0.032, ry: 0.09, coverHex: 0x1d2b45 },
    { w: 0.175, d: 0.128, h: 0.028, ry: -0.06, coverHex: 0x3a2a1e },
  ];
  let bookStackY = 0.437;
  for (let bi = 0; bi < fineBookSpecs.length; bi++) {
    const bs = fineBookSpecs[bi];
    const bGroup = new THREE.Group();
    bGroup.position.set(0.15, bookStackY + bs.h * 0.5, 0.03);
    bGroup.rotation.y = bs.ry;
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: bs.coverHex,
      bumpMap: woodBump,
      bumpScale: 0.010,
      roughness: 0.72,
      metalness: 0.06,
    }));
    const coverT = 0.0055;
    const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bs.w, coverT, bs.d)), coverMat);
    botCover.position.y = -(bs.h * 0.5 - coverT * 0.5);
    const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bs.w, coverT, bs.d)), coverMat);
    topCover.position.y = bs.h * 0.5 - coverT * 0.5;
    // 内缩书页块（显露清晰厚书皮外沿与细密书页层）
    const pages = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bs.w - 0.016, bs.h - coverT * 2.0, bs.d - 0.016)),
      bookPagesMat
    );
    pages.position.x = 0.004;
    // 弧形精装书脊 + 4 道烫金/压花脊棱
    const spine = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(bs.h * 0.50, bs.h * 0.50, bs.d, 10, 1, false, 0, Math.PI)),
      coverMat
    );
    spine.rotation.x = Math.PI * 0.5;
    spine.rotation.z = Math.PI;
    spine.position.x = -bs.w * 0.5 + 0.002;
    bGroup.add(botCover, topCover, pages, spine);
    for (let rib = -1.5; rib <= 1.5; rib += 1.0) {
      const ribBand = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.006, bs.h + 0.002, 0.007)),
        antiqueBrassMat
      );
      ribBand.position.set(-bs.w * 0.5 - 0.002, 0, rib * (bs.d * 0.22));
      bGroup.add(ribBand);
    }
    // 书口小黄铜搭扣
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.010, bs.h * 0.62, 0.018)), antiqueBrassMat);
    clasp.position.set(bs.w * 0.5 - 0.002, 0, 0);
    bGroup.add(clasp);

    uprightCrate.add(bGroup);
    bookStackY += bs.h;
  }

  // 4. 散落带破损火漆印的湿润信封 + 碎红封蜡屑（箱顶信封精准贴合平躺箱顶面 y=tiltedCrateH/2+0.004，零悬空零穿箱）
  const dampLetterTex = createDampLetterTex(THREE, tracker);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dampLetterTex,
    color: 0xeae0c8,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const envGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.17));
  const waxSealGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.008, 10));
  const waxChipGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  // 地面两封湿润信封（严格位于残灰贴花 y=0.030 之上，并避开前移后的侧倒木箱与斜靠木盖）
  const groundLetterPlacements = [
    { x: 0.34, y: 0.034, z: -1.96, ry: 0.42, rx: -Math.PI * 0.5 },
    { x: 1.06, y: 0.035, z: -1.92, ry: -0.68, rx: -Math.PI * 0.5 },
  ];
  for (let i = 0; i < groundLetterPlacements.length; i++) {
    const lp = groundLetterPlacements[i];
    const envMesh = new THREE.Mesh(envGeo, letterMat);
    envMesh.position.set(lp.x, lp.y, lp.z);
    envMesh.rotation.set(lp.rx, 0, lp.ry);
    clueVignette.add(envMesh);

    const seal = new THREE.Mesh(waxSealGeo, waxRedMat);
    seal.position.set(lp.x + 0.01, lp.y + 0.005, lp.z);
    clueVignette.add(seal);
  }

  // 第三封红蜡封信封与火漆印直接归入侧倒箱子组 tcInner，严丝合缝贴合箱顶面 + 信封微接触影
  const envShadow = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.27, 0.20)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x060a12,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }))
  );
  envShadow.position.set(-0.02, tiltedCrateH * 0.5 + 0.003, 0.01);
  envShadow.rotation.set(-Math.PI * 0.5, 0, 0.22);
  tcInner.add(envShadow);

  const crateTopEnv = new THREE.Mesh(envGeo, letterMat);
  crateTopEnv.position.set(-0.02, tiltedCrateH * 0.5 + 0.005, 0.01);
  crateTopEnv.rotation.set(-Math.PI * 0.5, 0, 0.22);
  tcInner.add(crateTopEnv);

  const crateTopSeal = new THREE.Mesh(waxSealGeo, waxRedMat);
  crateTopSeal.position.set(-0.01, tiltedCrateH * 0.5 + 0.010, 0.01);
  tcInner.add(crateTopSeal);

  // 零星散落暗红碎封蜡片
  [[0.52, -1.96], [0.60, -2.02], [0.76, -2.00]].forEach(([wx, wz], idx) => {
    const chip = new THREE.Mesh(waxChipGeo, waxRedMat);
    chip.position.set(wx, 0.035, wz);
    chip.rotation.set(idx * 0.8, idx * 1.3, 0.4);
    clueVignette.add(chip);
  });

  // 5. 定制 LatheGeometry + ExtrudeGeometry 遗落黄铜怀表壳与八角雕纹袖扣（x = 0.68, z = -1.92）
  const watchGroup = new THREE.Group();
  watchGroup.position.set(0.68, 0.032, -1.92);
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
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  }));
  const arcaneAshDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 1.35)), arcaneAshDecalMat);
  arcaneAshDecal.rotation.x = -Math.PI * 0.5;
  arcaneAshDecal.position.set(0.68, 0.030, -1.88);
  arcaneAshDecal.renderOrder = 5;
  clueVignette.add(arcaneAshDecal);

  // 细微飘散的淡冰蓝魔导残灰晶点（18 粒，冷静克制不夸张）
  const ashCount = 18;
  const ashPos = new Float32Array(ashCount * 3);
  const ashBaseY = new Float32Array(ashCount);
  for (let i = 0; i < ashCount; i++) {
    const a = i * 2.39996;
    const r = 0.14 + (i % 6) * 0.11;
    ashPos[i * 3] = 0.66 + Math.cos(a) * r;
    ashBaseY[i] = 0.08 + (i % 5) * 0.14;
    ashPos[i * 3 + 1] = ashBaseY[i];
    ashPos[i * 3 + 2] = -1.92 + Math.sin(a) * r * 0.78;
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
   * 【三】南侧路缘左前配套小景：雾中矮式铸铁煤气柱灯、露天铁箍接水木桶与精工雨具箱（z = 2.48~2.50，彻底脱离南路缘 z=2.91！）
   *       露天水桶无屋檐（hasEaveDrip: false）杜绝空中凭空滴水，彻底避让主角希尔维亚 (-1.6, 0.9) 视线！
   * ========================================================================== */
  const southMistBarrel = buildIronHoopedRainBarrel({ x: -3.55, z: 2.48, warmReflect: true, phase: 2.1, hasEaveDrip: false });

  // 紧邻接水木桶的精工维多利亚铸铁矮雾灯（高 1.24m：八角石础 + 6 根铸铁笼框棱条 + 磨砂琥珀玻璃 + 暖琥珀双层火芯 + 曲面铸铁灯帽提环）
  const bollardLamp = new THREE.Group();
  bollardLamp.name = 'foreground_mist_lantern';
  bollardLamp.position.set(-4.34, 0, 2.50);

  // 八角青石柱础底座
  const bolStoneBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.215, 0.08, 8)), plinthStoneMat);
  bolStoneBase.position.y = 0.04;
  bolStoneBase.receiveShadow = true;

  // 16 段车床铸铁灯柱身 + 黄铜腰环
  const bolPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.075),
    new THREE.Vector2(0.165, 0.075),
    new THREE.Vector2(0.155, 0.13),
    new THREE.Vector2(0.108, 0.24),
    new THREE.Vector2(0.090, 0.42),
    new THREE.Vector2(0.082, 0.62),
    new THREE.Vector2(0.128, 0.71),
    new THREE.Vector2(0.138, 0.745),
    new THREE.Vector2(0.105, 0.765),
  ], 16));
  const bolPed = new THREE.Mesh(bolPedGeo, forgedIronMat);
  bolPed.castShadow = true;
  bolPed.receiveShadow = true;

  const bolBrassCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.011, 8, 18)), antiqueBrassMat);
  bolBrassCollar.rotation.x = Math.PI * 0.5;
  bolBrassCollar.position.y = 0.71;

  // 透光磨砂琥珀玻璃灯罩（非死白塑料截锥，emissiveIntensity <= 0.88 绝不触发 Bloom 过曝）
  const mistGlassTex = createMistLanternGlassTex(THREE, tracker);
  const bollardGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6b672,
    map: mistGlassTex,
    emissive: new THREE.Color(0xd97a1e),
    emissiveMap: mistGlassTex,
    emissiveIntensity: 0.76,
    roughness: 0.44,
    metalness: 0.04,
    transparent: true,
    opacity: 0.80,
  }));
  const bolGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.114, 0.086, 0.27, 6, 1, true)), bollardGlassMat);
  bolGlass.position.y = 0.895;

  // 6 根铸铁笼框棱条 + 上下六角压环 + 中腰横档（彻底告别裸截锥塑料感！）
  const bolCageGroup = new THREE.Group();
  for (let ci = 0; ci < 6; ci++) {
    const ang = (ci / 6) * Math.PI * 2 + Math.PI / 6;
    const xBot = Math.cos(ang) * 0.092;
    const zBot = Math.sin(ang) * 0.092;
    const xTop = Math.cos(ang) * 0.122;
    const zTop = Math.sin(ang) * 0.122;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0095, 0.295, 6)), forgedIronMat);
    rib.position.set((xBot + xTop) * 0.5, 0.895, (zBot + zTop) * 0.5);
    const tiltOut = Math.atan2(0.030, 0.27);
    rib.rotation.set(Math.sin(ang) * tiltOut, 0, -Math.cos(ang) * tiltOut);
    bolCageGroup.add(rib);
  }
  const bolRingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.011, 6, 6)), forgedIronMat);
  bolRingBot.rotation.x = Math.PI * 0.5;
  bolRingBot.rotation.z = Math.PI / 6;
  bolRingBot.position.y = 0.765;
  const bolRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.109, 0.007, 6, 6)), forgedIronMat);
  bolRingMid.rotation.x = Math.PI * 0.5;
  bolRingMid.rotation.z = Math.PI / 6;
  bolRingMid.position.y = 0.895;
  const bolRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 6)), forgedIronMat);
  bolRingTop.rotation.x = Math.PI * 0.5;
  bolRingTop.rotation.z = Math.PI / 6;
  bolRingTop.position.y = 1.028;
  bolCageGroup.add(bolRingBot, bolRingMid, bolRingTop);

  // 内部黄铜油灯座与暖金→琥珀橙双层火芯（toneMapped: true 柔和发光不烧白）
  const burnerCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, 0.042, 12)), antiqueBrassMat);
  burnerCup.position.y = 0.79;
  const flameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xd96814,
    transparent: true,
    opacity: 0.90,
    toneMapped: true,
  }));
  const flameOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.026, 0.088, 10)), flameOuterMat);
  flameOuter.position.y = 0.862;
  const flameInnerMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4be56,
    toneMapped: true,
  }));
  const flameInner = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.056, 8)), flameInnerMat);
  flameInner.position.y = 0.852;

  // 多段曲面铸铁钟形灯帽（LatheGeometry 16 段：卷边滴水檐 + 弧面穹顶 + 排气颈 + 黄铜基座 + 尖顶锻铁提环）
  const bolCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.120, 1.024),
    new THREE.Vector2(0.172, 1.028),
    new THREE.Vector2(0.168, 1.044),
    new THREE.Vector2(0.128, 1.076),
    new THREE.Vector2(0.082, 1.116),
    new THREE.Vector2(0.046, 1.152),
    new THREE.Vector2(0.038, 1.174),
    new THREE.Vector2(0.048, 1.186),
    new THREE.Vector2(0.022, 1.202),
    new THREE.Vector2(0.002, 1.210),
  ], 16));
  const bolCap = new THREE.Mesh(bolCapGeo, forgedIronMat);
  bolCap.castShadow = true;
  const bolFinialMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.028, 0.028, 10)), antiqueBrassMat);
  bolFinialMount.position.y = 1.214;
  const bolCarryRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.0065, 8, 16)), forgedIronMat);
  bolCarryRing.position.set(0, 1.250, 0);
  bolCarryRing.rotation.y = 0.42;

  const bollardHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xe69530,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bolHalo = new THREE.Sprite(bollardHaloMat);
  bolHalo.position.y = 0.895;
  bolHalo.scale.set(1.22, 1.22, 1);

  bollardLamp.add(
    bolStoneBase,
    bolPed,
    bolBrassCollar,
    bolGlass,
    bolCageGroup,
    burnerCup,
    flameOuter,
    flameInner,
    bolCap,
    bolFinialMount,
    bolCarryRing,
    bolHalo,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.50, color: 0x060a14 })
  );
  group.add(bollardLamp);

  // 紧邻矮柱灯的精工木箱与旧化油蜡皮革束带卷筒包袱（拉至 -5.12, 2.48，后缘 2.70 < 南路缘 2.91 彻底零切路缘！）
  const southCrate = new THREE.Group();
  southCrate.name = 'foreground_cloak_roll_crate';
  southCrate.position.set(-5.12, 0, 2.48);
  southCrate.rotation.y = 0.24;
  const scFrame = new THREE.Group();
  scFrame.position.y = 0.19;
  addCrateCarpentry(scFrame, 0.56, 0.38, 0.44, wetOakMat, crateWoodMat);

  const rollGroup = new THREE.Group();
  rollGroup.position.set(0, 0.466, -0.02);
  rollGroup.rotation.y = 0.18;
  const cloakRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.092, 0.44, 20, 1, true)), darkCloakMat);
  cloakRoll.rotation.z = Math.PI * 0.5;
  cloakRoll.castShadow = true;
  cloakRoll.receiveShadow = true;
  // 卷筒左右螺旋卷叠端面盖板（凸显层层布料皮革卷叠，告别塑料实心圆筒）
  const rollEndGeo = tracker.geo(new THREE.CircleGeometry(0.089, 20));
  const rollEndL = new THREE.Mesh(rollEndGeo, rollEndMat);
  rollEndL.rotation.y = -Math.PI * 0.5;
  rollEndL.position.x = -0.2205;
  const rollEndR = new THREE.Mesh(rollEndGeo, rollEndMat);
  rollEndR.rotation.y = Math.PI * 0.5;
  rollEndR.position.x = 0.2205;
  rollGroup.add(cloakRoll, rollEndL, rollEndR);

  // 双道旧化深棕马鞍皮束带 + 黄铜滚扣与皮带铆钉
  const strapGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.0115, 8, 22));
  [-0.12, 0.12].forEach((sx) => {
    const strap = new THREE.Mesh(strapGeo, saddleLeatherMat);
    strap.rotation.y = Math.PI * 0.5;
    strap.position.set(sx, 0, 0);
    const buckleFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.014, 0.036)), antiqueBrassMat);
    buckleFrame.position.set(sx, 0.096, 0.012);
    const bucklePin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.034, 6)), forgedIronMat);
    bucklePin.rotation.x = Math.PI * 0.5;
    bucklePin.position.set(sx, 0.102, 0.012);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.006, 6, 6)), antiqueBrassMat);
    rivet.position.set(sx, 0.086, -0.044);
    rollGroup.add(strap, buckleFrame, bucklePin, rivet);
  });

  const cloakFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.024, 0.24)), darkCloakMat);
  cloakFlap.position.set(0.02, 0.394, 0.05);
  cloakFlap.rotation.y = 0.12;
  southCrate.add(
    scFrame,
    rollGroup,
    cloakFlap,
    H.createContactShadowDecal(tracker, { w: 0.82, d: 0.70, opacity: 0.48, shape: 'rect', color: 0x060a14 })
  );
  group.add(southCrate);

  /* ==========================================================================
   * 【四】英雄道具组 C：旧城区宵禁与钟楼修缮告示栏（前移至 x = +7.15, z = -2.52，彻底避开北路缘 -2.94！）
   *       重铸为枫丹/维多利亚精工哥特告示亭：倒角青石柱础 + 车削铜箍八角橡木柱 + 锻铁卷草牛腿 + 叠瓦石板双坡檐！
   * ========================================================================== */
  const noticeGroup = new THREE.Group();
  noticeGroup.name = 'capital_curfew_noticeboard_prop';
  noticeGroup.position.set(7.15, 0, -2.44);
  noticeGroup.rotation.y = -0.08;
  group.add(noticeGroup);

  noticeGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.44, d: 1.12, opacity: 0.50, shape: 'rect', color: 0x060a14 })
  );

  // 共享倒角八角青石柱础 + 锻铁卷草檐托弧线
  const noticePlinthShape = new THREE.Shape();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const vx = Math.cos(a) * 0.145;
    const vy = Math.sin(a) * 0.145;
    if (k === 0) noticePlinthShape.moveTo(vx, vy);
    else noticePlinthShape.lineTo(vx, vy);
  }
  noticePlinthShape.closePath();
  const noticePlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(noticePlinthShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 2,
  }));
  noticePlinthGeo.rotateX(-Math.PI * 0.5);
  const noticeScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.88, 0.05),
    new THREE.Vector3(0, 2.04, 0.15),
    new THREE.Vector3(0, 2.16, 0.12),
    new THREE.Vector3(0, 2.26, 0.34),
  ]);
  const noticeScrollGeo = tracker.geo(new THREE.TubeGeometry(noticeScrollCurve, 12, 0.015, 6, false));
  const noticeCurlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.02, 0.14),
    new THREE.Vector3(0, 2.00, 0.24),
    new THREE.Vector3(0, 2.10, 0.26),
    new THREE.Vector3(0, 2.13, 0.18),
  ]);
  const noticeCurlGeo = tracker.geo(new THREE.TubeGeometry(noticeCurlCurve, 10, 0.011, 5, false));

  // 左右倒角湿青石柱础 + 八角倒角深橡木立柱 + 黄铜上下箍环 + 锻铁卷草牛腿
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(noticePlinthGeo, plinthStoneMat);
    plinth.position.set(px, 0.022, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.145, 0.06, 8)), plinthStoneMat);
    plinthCap.position.set(px, 0.26, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.074, 2.08, 8)), wetOakMat);
    post.position.set(px, 1.31, 0);
    post.castShadow = true;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.012, 6, 12)), antiqueBrassMat);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.set(px, 0.30, 0);
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.076, 0.075, 8)), forgedIronMat);
    collar.position.set(px, 2.30, 0);
    const scrollA = new THREE.Mesh(noticeScrollGeo, forgedIronMat);
    scrollA.position.x = px;
    const scrollB = new THREE.Mesh(noticeCurlGeo, forgedIronMat);
    scrollB.position.x = px;
    const backScroll = new THREE.Mesh(noticeScrollGeo, forgedIronMat);
    backScroll.position.x = px;
    backScroll.rotation.y = Math.PI;
    noticeGroup.add(plinth, plinthCap, post, baseRing, collar, scrollA, scrollB, backScroll);
  });

  // 背板、倒角托檐与三层叠瓦深石板双坡挡雨檐（含雕花封檐板 + 黄铜屋脊顶饰 + 檐下椽条）
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.84, 1.22, 0.082)), wetOakMat);
  boardBack.position.set(0, 1.44, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.072, 0.20)), crateWoodMat);
  boardLedge.position.set(0, 0.80, 0.05);
  const boardLedgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.026, 0.22)), antiqueBrassMat);
  boardLedgeTrim.position.set(0, 0.84, 0.055);
  const boardBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.095, 0.21)), wetOakMat);
  boardBeam.position.set(0, 2.16, 0);

  // 分层叠瓦前后屋面（3 级微阶石板叠瓦，彻底告别平直厚方块板！）
  for (let tier = 0; tier < 3; tier++) {
    const fZ = 0.09 + tier * 0.145;
    const fY = 2.455 - tier * 0.056;
    const fRow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32 + tier * 0.02, 0.036, 0.19)), wetSlateMat);
    fRow.position.set(0, fY, fZ);
    fRow.rotation.x = 0.36;
    fRow.castShadow = true;
    const bRow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32 + tier * 0.02, 0.036, 0.175)), wetSlateMat);
    bRow.position.set(0, fY, -0.05 - tier * 0.13);
    bRow.rotation.x = -0.36;
    noticeGroup.add(fRow, bRow);
  }
  const eaveFrontTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.052, 0.048)), wetOakMat);
  eaveFrontTrim.position.set(0, 2.29, 0.45);
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 2.38, 8)), antiqueBrassMat);
  eaveRidge.rotation.z = Math.PI * 0.5;
  eaveRidge.position.set(0, 2.52, 0.02);
  [-1.16, 0, 1.16].forEach((fx, fi) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(fi === 1 ? 0.072 : 0.048, 0)), antiqueBrassMat);
    fin.scale.set(0.8, 1.35, 0.8);
    fin.position.set(fx, fi === 1 ? 2.63 : 2.59, 0.02);
    noticeGroup.add(fin);
  });
  noticeGroup.add(boardBack, boardLedge, boardLedgeTrim, boardBeam, eaveFrontTrim, eaveRidge);
  for (let r = -3; r <= 3; r++) {
    const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.052, 0.46)), wetOakMat);
    rafter.position.set(r * 0.33, 2.34, 0.18);
    rafter.rotation.x = 0.36;
    noticeGroup.add(rafter);
  }

  // 左展格：H.createOrnateFramePainting 复古星夜王都油画（withPointLight: false 守预算，钳位画灯 <= 1.15）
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
  if (nightPainting.lampMat) {
    nightPainting.lampMat.emissiveIntensity = Math.min(0.84, nightPainting.lampMat.emissiveIntensity);
  }
  nightPainting.position.set(-0.38, 1.44, 0.06);
  noticeGroup.add(nightPainting);

  // 右展格：手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》
  const curfewTex = createCurfewNoticeTex(THREE, tracker, H);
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
    height: 0.28,
    depth: 0.20,
    layers: 4,
    color: 0x5c846b,
    swayAmp: 0.038,
    seed: 88,
    withShadow: false,
  });
  troughIvy.position.set(0, 0.36, 0.32);
  noticeGroup.add(troughBox, troughIvy);
  foliageItems.push(troughIvy);

  /* ==========================================================================
   * 【五】R6 次级地面生活烟火气微细节（H.createGroundScatterCluster）
   *       墙角湿苔藓、暗鹅卵石边、风吹湿报残页与卷边秋叶，打破规则地面平面感
   * ========================================================================== */
  const scatterSpecs = [
    // 墙角与路缘湿润深绿苔藓团（同步避让西移后的书报亭）
    { x: -11.35, z: -2.92, opts: { type: 'moss', count: 14, width: 2.2, depth: 0.44, scale: 0.82, color: 0x21442e, seed: 501 } },
    { x: 7.2,    z: -2.92, opts: { type: 'moss', count: 14, width: 3.8, depth: 0.44, scale: 0.80, color: 0x1e3f2b, seed: 502 } },
    { x: 14.4,   z: -2.92, opts: { type: 'moss', count: 14, width: 3.4, depth: 0.44, scale: 0.78, color: 0x224630, seed: 503 } },
    // 沿南北湿石路缘缝隙的暗青鹅卵石
    { x: -6.5,  z: -2.84, opts: { type: 'pebbles', count: 22, width: 10.5, depth: 0.44, scale: 0.72, color: 0x4b586d, seed: 511 } },
    { x: 8.6,   z: -2.84, opts: { type: 'pebbles', count: 22, width: 10.5, depth: 0.44, scale: 0.72, color: 0x4b586d, seed: 512 } },
    { x: 0.4,   z: 2.86,  opts: { type: 'pebbles', count: 24, width: 19.0, depth: 0.42, scale: 0.70, color: 0x445166, seed: 513 } },
    // 紧贴墙根的少数浸湿旧羊皮纸碎页（y=0.032 高于地面反射与残灰层，西侧对齐新书报亭）
    { x: 0.65,   z: -1.78, opts: { type: 'papers', count: 2, radius: 0.42, scale: 0.68, color: 0x5c5244, y: 0.032, seed: 521 } },
    { x: 7.05,   z: -1.96, opts: { type: 'papers', count: 2, radius: 0.46, scale: 0.68, color: 0x4a4c56, y: 0.032, seed: 522 } },
    { x: -14.15, z: -0.42, opts: { type: 'papers', count: 2, radius: 0.50, scale: 0.68, color: 0x524c44, y: 0.032, seed: 523 } },
    // 沿南路缘与雨桶旁堆积的湿润秋叶
    { x: -3.6,  z: 2.34,  opts: { type: 'leaves', count: 16, width: 5.6, depth: 0.85, scale: 0.80, color: 0x9e7444, seed: 531 } },
    { x: 8.8,   z: 2.28,  opts: { type: 'leaves', count: 14, width: 6.0, depth: 0.85, scale: 0.78, color: 0x946b3e, seed: 532 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    // 鹅卵石微微嵌入湿石板缝隙（y = -0.008）并叠加贴地接触暗影带，杜绝小石子浮空发灰
    const embedY = sc.opts.type === 'pebbles' ? -0.008 : 0;
    cluster.position.set(sc.x, embedY, sc.z);
    group.add(cluster);
    if (sc.opts.type === 'pebbles') {
      const sh = H.createContactShadowDecal(tracker, {
        w: sc.opts.width || 6.0,
        d: (sc.opts.depth || 0.44) * 1.45,
        opacity: 0.34,
        y: 0.008,
        shape: 'rect',
        color: 0x050810,
      });
      sh.position.set(sc.x, 0.008, sc.z);
      group.add(sh);
    }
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
    '细雨一滴一滴落进铁箍木桶，把水面上的暖金灯影敲碎，又在两息之后重新合拢。看着倒影发一会儿呆，倒比在礼堂听客套话清净得多。',
    '木桶边塞着一只旧木箱和叠得整整齐齐的暗蓝防水斗篷，像是谁原本打算在这里等雨小些，结果却没来得及带走。',
    '暖琥珀色的煤气雾光铺在湿漉漉的青石板上，远处拱洞那头隐约透出星辰祭的暖灯。趁雨还没下大，顺手把刚才留意的几条线索理一理吧。',
  ];

  // 默认彻底隐藏全部交互地面发光圆环（uOpacity=0 & visible=false），100% 保留 [E] 交互热点
  function addPropMarker(x, z) {
    const m = H.createFloorMarker(tracker, { color: 0x7cb8e8, radius: 0.56, isPortal: false, opacity: 0.0 });
    let ringMesh = null;
    if (m && m.group && Array.isArray(m.group.children)) {
      for (let i = 0; i < m.group.children.length; i++) {
        const ch = m.group.children[i];
        if (!ch) continue;
        ch.visible = false;
        if (ch.isMesh && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ringMesh.material.uniforms.uOpacity.value = 0.0;
        }
      }
      m.group.visible = false;
    }
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z });
  }
  addPropMarker(0.50, -1.40);
  addPropMarker(7.15, -1.55);
  addPropMarker(-3.65, 1.80);

  const interactables = [
    {
      id: 'capital_alley_clue_traces',
      label: '细察檐下火漆残信与魔导残灰暗痕',
      prompt: '按 [E] 蹲身细察檐下火漆残信、怀表壳与魔导残灰',
      x: 0.50,
      z: -1.40,
      radius: 1.12,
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
      x: 7.15,
      z: -1.55,
      radius: 1.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.noticeTimer = fxState.noticeTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.4, x: 7.15, y: 1.95, z: -2.75 });

        const msg = noticeLines[fxState.noticeIdx % noticeLines.length];
        fxState.noticeIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'capital_mist_lantern_barrel',
      label: '驻足聆听雾中煤气灯与接水木桶倒影',
      prompt: '按 [E] 靠近雾中煤气灯柱 · 俯瞰接水木桶灯影',
      x: -3.65,
      z: 1.80,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.barrelTimer = fxState.barrelTotal;
        southMistBarrel.boostTimer = 3.8;
        playSfx('water');
        scheduleEvent(0.20, () => playSfx('fire'));
        triggerAtmospherePulse({ color: 0xffc86b, intensity: 3.6, x: -3.95, y: 1.45, z: 2.68 });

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

    // 3. 雨湿材质粗糙度实时响应（保留最低粗糙度地板，避免石板雨檐过曝泛白）
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.base, rw.minRough, Math.min(1, 0.35 + rain * 0.65));
    }

    // 4. 外翼 2 盏雾气铸铁煤气灯柱呼吸微颤 + 唯一柔和单层雾晕光瀑 + 贴地暖金湿石反光（严格防过曝 <= 0.88）
    const nightWarm = Math.min(1.18, 0.28 + dusk * 0.50 + night * 0.78 + fog * 0.20);
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      cl.post.setForcedOn(false);
      cl.post.update(elapsed, safeEnv);
      for (let gi = 0; gi < cl.lanternGlassMats.length; gi++) {
        cl.lanternGlassMats[gi].emissiveIntensity = Math.min(0.86, cl.lanternGlassMats[gi].emissiveIntensity);
      }

      const tremble = 0.90 + 0.07 * Math.sin(elapsed * 5.8 + cl.phase) + 0.03 * Math.cos(elapsed * 13.4 + cl.phase);
      cl.plumeMat.uniforms.uTime.value = elapsed;
      cl.plumeMat.uniforms.uMist.value = Math.min(1.0, 0.32 + fog * 0.65 + rain * 0.20);
      cl.plumeMat.uniforms.uOpacity.value = Math.min(0.11, (0.055 + fog * 0.036 + rain * 0.014) * nightWarm * tremble);
      cl.poolMat.opacity = Math.min(
        0.16,
        (0.05 + nightWarm * 0.055 + rain * 0.04) * tremble
      );
    }

    // 4b. 南路缘接水木桶旁矮式雾灯呼吸微颤（玻璃严格钳位 <= 0.88 防 Bloom 烧白，内部暖琥珀火芯轻摇）
    const bolTremble = 0.93 + 0.045 * Math.sin(elapsed * 6.4 + 0.8) + 0.025 * Math.cos(elapsed * 14.2);
    bollardGlassMat.emissiveIntensity = Math.min(0.88, (0.56 + nightWarm * 0.19 + barrelBoost * 0.14) * bolTremble);
    bollardHaloMat.opacity = Math.min(0.16, (0.08 + fog * 0.04 + barrelBoost * 0.06) * nightWarm * bolTremble);
    flameOuter.scale.set(0.96 + 0.05 * Math.sin(elapsed * 11.2), 0.92 + 0.12 * bolTremble, 0.96 + 0.05 * Math.cos(elapsed * 9.6));
    flameInner.scale.set(0.95 + 0.05 * Math.cos(elapsed * 13.4), 0.94 + 0.10 * bolTremble, 0.95 + 0.05 * Math.sin(elapsed * 10.8));

    // 5. 铁箍接雨水桶动态滴水（仅檐下桶有下落水滴）+ 柔和漫散雨夜水面涟漪 Shader（彻底零死白高光团/死白环）
    const dropRate = 0.62 + Math.max(0.25, rain) * 0.58;
    for (let i = 0; i < rainBarrels.length; i++) {
      const rb = rainBarrels[i];
      if (rb.boostTimer > 0) {
        rb.boostTimer = Math.max(0, rb.boostTimer - safeDt);
      }
      const boost = rb.boostTimer > 0 ? Math.min(1, rb.boostTimer / 1.5) : 0;
      const cyc = (elapsed * (dropRate + boost * 0.45) + rb.phase) % 1.0;

      // 仅带屋檐水桶播放檐下落水滴；露天水桶彻底消除空中凭空滴水
      if (rb.hasEaveDrip && rb.drop) {
        if (cyc < 0.38) {
          const t = cyc / 0.38;
          rb.drop.visible = true;
          rb.drop.position.y = 2.05 - t * t * 1.25;
        } else {
          rb.drop.visible = false;
        }
      }

      const rT = cyc >= 0.38 ? (cyc - 0.38) / 0.62 : (cyc + 0.62) / 0.62;
      const clampedRT = Math.min(1, rT);
      if (rb.rippleShaderMat && rb.rippleShaderMat.uniforms) {
        rb.rippleShaderMat.uniforms.uTime.value = elapsed;
        rb.rippleShaderMat.uniforms.uCycle.value = clampedRT;
        rb.rippleShaderMat.uniforms.uBoost.value = boost;
        rb.rippleShaderMat.uniforms.uLightning.value = lightning;
      }

      const shimmer = 0.88 + 0.12 * Math.sin(elapsed * 4.2 + rb.phase);
      rb.waterMat.emissiveIntensity = Math.min(0.28, (rb.warmReflect ? 0.15 : 0.11) * shimmer + boost * 0.08 + lightning * 0.08);
    }

    // 6. 檐下侦探线索微细节动态：怀表/袖扣微反光（全部严格 <= 0.88）、淡冰蓝魔导残灰微颤与旧记事册书签
    clueNotebook.update(elapsed);
    dialMat.emissiveIntensity = Math.min(0.62, 0.14 + night * 0.12 + clueBoost * 0.24 + lightning * 0.12);
    cuffGemMat.emissiveIntensity = Math.min(0.86, 0.44 + 0.14 * Math.sin(elapsed * 2.8) + clueBoost * 0.30);
    arcaneAshDecalMat.opacity = 0.64 + 0.08 * Math.sin(elapsed * 2.1) + clueBoost * 0.20;

    const ashAttr = ashGeo.attributes.position;
    for (let i = 0; i < ashCount; i++) {
      const lift = ((elapsed * (0.12 + clueBoost * 0.16) + i * 0.19) % 1.0);
      ashAttr.setY(i, ashBaseY[i] + lift * 0.34);
    }
    ashAttr.needsUpdate = true;
    ashPointsMat.opacity = 0.28 + 0.10 * Math.sin(elapsed * 2.6) + clueBoost * 0.36;

    // 7. 告示栏夜景油画顶灯条（严格钳位 <= 0.88 防过曝）、苔藓常春藤与散落湿页随风微动（零 GC 复用 flutterEnv）
    nightPainting.update(elapsed, safeEnv);
    if (nightPainting.lampMat) {
      const baseLamp = Math.min(0.76, nightPainting.lampMat.emissiveIntensity * 0.42);
      nightPainting.lampMat.emissiveIntensity = Math.min(0.88, baseLamp + noticeBoost * 0.16);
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

    // 8. 保持全部地面交互圆环严格不可见（零地面蓝/白发光圆环，保留全部 [E] 交互热点）
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      if (im.marker && im.marker.group) im.marker.group.visible = false;
      if (im.ringMesh) {
        im.ringMesh.visible = false;
        if (im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
          im.ringMesh.material.uniforms.uOpacity.value = 0.0;
        }
      }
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
