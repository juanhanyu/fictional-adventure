/**
 * js/world3d/layers/market/props.js
 * 王都 · 中央魔导材料市场（market）— 英雄级魔导材料市集道具群与原著克制微交互层
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、共享 worldTex 零污染、每帧零 GC、全量 tracker 释放铁律：
 *   1. 英雄道具组 A【精雕斜边胡桃木魔晶药剂柜与黄铜天平秤】（x: +2.25, z: -1.88，与后排东长椅留出 > 1.05m 净空）：
 *      - 斜边雕花抽屉面板 + 黄铜花片垂环拉手 + 24 段半透折射琉璃魔晶瓶阵 + 精密黄铜天平秤；
 *   2. 英雄道具组 B【完整桌布市场摊位 · 颗粒晶矿与异域香料篮】（x: -2.48, z: +2.22）：
 *      - 四腿雕花矮摊桌 + 垂褶雪瓷蓝金棉麻桌布 + 4 只 28 段编织藤篮/翻口麻袋 + 立体晶矿颗粒/番红花丝/霜薄荷干叶/星茴粉丘
 *        + 抛光金属小勺 + 2 座立体胡桃木雕价目立牌（彻底告别黏土圆锥与牙签纸片！）；
 *   3. 英雄道具组 C【精致羊皮卷轴与精装典籍书案】（x: +2.82, z: +2.46）：
 *      - 去“白保龄球瓶”感：做旧羊皮纹理卷轴 + 木轴芯棒 + 丝带火漆蜡封 + 立体烫金筋带精装典籍叠堆；
 *   4. 侧置斜放 1024px 高清羊皮纸鎏金行情立牌（移至东侧柱旁 x: +7.55, z: -2.25，100% 彻底解放暗红发 NPC 诺艾尔！）；
 *   5. 彻底删除喷泉前、炼金柜旁、告示牌旁 3 根冗余黑路灯杆（仅保留远西段 1 根独立雕花灯柱）；
 *      彻底清理地上散乱硬白纸片与平贴红叶贴纸；100% 保留 3 处克制轻小说 [E] 微交互。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 贴图①：手绘编织藤筐/亚麻袋斜纹 CanvasTexture */
function createWovenRattanTex(THREE, tracker, baseHex = '#9e7242', darkHex = '#6c4924', lightHex = '#c59963') {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 10) {
    for (let x = 0; x < 128; x += 16) {
      const shift = ((y / 10) % 2) * 8;
      ctx.fillStyle = lightHex;
      ctx.fillRect((x + shift) % 128, y + 1, 11, 6);
      ctx.fillStyle = darkHex;
      ctx.fillRect((x + shift + 11) % 128, y, 5, 10);
    }
    ctx.fillStyle = 'rgba(40,22,8,0.28)';
    ctx.fillRect(0, y + 8, 128, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图②：雪瓷棉麻桌布细织纹理与皇家蓝金丝垂边 CanvasTexture（匹配一体包角垂褶桌布 UV！） */
function createTableclothTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f3ece0';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和亚麻经纬织纹与微暖暗褶底调
  ctx.fillStyle = 'rgba(116, 132, 164, 0.08)';
  for (let y = 0; y < sz; y += 6) ctx.fillRect(0, y, sz, 1.5);
  for (let x = 0; x < sz; x += 6) ctx.fillRect(x, 0, 1.5, sz);

  // 边缘柔和织布暗影过渡（衬托下摆立体褶皱）
  const edgeG = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.28, sz * 0.5, sz * 0.5, sz * 0.68);
  edgeG.addColorStop(0.0, 'rgba(255, 252, 245, 0.08)');
  edgeG.addColorStop(0.74, 'rgba(130, 118, 102, 0.04)');
  edgeG.addColorStop(1.0, 'rgba(84, 72, 58, 0.20)');
  ctx.fillStyle = edgeG;
  ctx.fillRect(0, 0, sz, sz);

  // 外缘皇家蓝织带与香槟淡金双道绣边（精确落于垂裙底摆！）
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, sz - 40, sz - 40);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 5;
  ctx.strokeRect(38, 38, sz - 76, sz - 76);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, sz - 100, sz - 100);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图③：高对比细腻香料/干花颗粒质感贴图 + 配套凹凸高度图（彻底强化颗粒质感与暗缝对比！） */
function createGranularPowderTex(THREE, tracker, baseHex, lightHex, darkHex, creviceHex = '#1e1008') {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  const bc = makeSafeCanvas(sz, sz);
  if (!c || !bc) return { map: null, bumpMap: null };
  const ctx = c.getContext('2d');
  const bctx = bc.getContext('2d');
  if (!ctx || !bctx) return { map: null, bumpMap: null };

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, sz, sz);

  let s = baseHex.charCodeAt(1) * 97 + baseHex.charCodeAt(3) * 31 + darkHex.charCodeAt(2) * 17;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 先铺深色颗粒间隙暗缝，拉开明暗微对比
  for (let i = 0; i < 420; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const rx = 2.0 + rnd() * 5.2;
    const ry = 1.4 + rnd() * 3.8;
    ctx.fillStyle = creviceHex;
    ctx.globalAlpha = 0.24 + rnd() * 0.28;
    ctx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);

    bctx.fillStyle = '#202020';
    bctx.globalAlpha = 0.45 + rnd() * 0.35;
    bctx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);
  }

  // 再叠加粗、中、细三层有机香料团粒与受光高光点
  for (let i = 0; i < 1650; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const tier = i % 5;
    const r = tier === 0 ? (2.6 + rnd() * 3.2) : (0.9 + rnd() * 2.1);
    ctx.fillStyle = tier === 1 ? lightHex : (tier === 2 ? darkHex : (tier === 3 ? creviceHex : baseHex));
    ctx.globalAlpha = tier === 1 ? (0.48 + rnd() * 0.42) : (0.38 + rnd() * 0.48);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = tier === 1 ? '#f0f0f0' : (tier === 3 ? '#282828' : '#b8b8b8');
    bctx.globalAlpha = 0.50 + rnd() * 0.40;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.globalAlpha = 1.0;
  bctx.globalAlpha = 1.0;

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 2.2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);
  bumpMap.needsUpdate = true;

  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 贴图④：做旧卷轴羊皮纸纹理（带边缘柔和阴影与隐约手抄符文，告别死白保龄球瓶！） */
function createAgedParchmentTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#d8be90');
  g.addColorStop(0.14, '#efe0be');
  g.addColorStop(0.50, '#f5e8cb');
  g.addColorStop(0.86, '#ead6ae');
  g.addColorStop(1.0, '#cfa972');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 细微羊皮纤维与隐约淡墨卷痕
  ctx.fillStyle = 'rgba(110, 78, 42, 0.14)';
  for (let y = 34; y < 224; y += 18) {
    ctx.fillRect(24, y, 208, 2);
  }
  ctx.strokeStyle = 'rgba(155, 118, 66, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 14, 236, 228);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图⑤：放大清晰粗体大字木雕价目立牌 640×420 CanvasTexture（1080p 远景亦可一望即读！） */
function createSpicePriceTagTex(THREE, tracker, { name, origin, price, accentHex = '#9a3412' }) {
  const w = 640;
  const h = 420;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#3d2414';
  ctx.fillRect(0, 0, w, h);
  const pg = ctx.createLinearGradient(0, 0, w, h);
  pg.addColorStop(0, '#fdf6e4');
  pg.addColorStop(1, '#f0deb8');
  ctx.fillStyle = pg;
  ctx.fillRect(16, 16, w - 32, h - 32);

  // 单层典雅镶金直框 + 四角黄铜圆铆钉（绝不嵌套双圆框）
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]].forEach(([x, y]) => {
    ctx.fillStyle = '#c89b3c';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b0f06';
  ctx.font = 'bold 90px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText(name, w * 0.5, 134);

  // 1px/3px 清晰鎏金分隔线
  ctx.strokeStyle = '#c89e42';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(86, 214);
  ctx.lineTo(w - 86, 214);
  ctx.stroke();

  if (origin) {
    ctx.fillStyle = '#573f2c';
    ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(origin, w * 0.5, 258);
  }

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 72px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText(price, w * 0.5, origin ? 332 : 306);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图⑥：高清摊开的《王都魔导材料旬报》羊皮卷 768×512 CanvasTexture */
function createScrollLedgerTex(THREE, tracker) {
  const c = makeSafeCanvas(768, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 768, 512);
  bg.addColorStop(0, '#f8eed3');
  bg.addColorStop(0.5, '#f1e1bc');
  bg.addColorStop(1, '#e4ce9e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 7;
  ctx.strokeRect(22, 22, 724, 468);
  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 696, 440);

  // 左侧八芒冰晶结构图谱
  const cx = 184;
  const cy = 256;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 88 : 54;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#291a0e';
  ctx.font = 'bold 38px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('王都魔导材料旬报', 324, 108);

  ctx.strokeStyle = 'rgba(139, 98, 57, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(324, 144);
  ctx.lineTo(696, 144);
  ctx.stroke();

  ctx.font = '26px "Microsoft YaHei", "PingFang SC", serif';
  const rows = [
    ['三阶冰晶溶露', '12 银'],
    ['导魔银丝（卷）', '8 银'],
    ['北境霜薄荷', '6 银'],
    ['防潮羊皮符纸', '3 银'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 196 + i * 56;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3f2c1b';
    ctx.fillText(k, 324, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e40af';
    ctx.fillText(v, 692, y);
  });

  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(652, 424, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 贴图⑦：1024×1360 超清羊皮纸鎏金王都商会行情立牌 CanvasTexture（精简清晰 4 行粗体大字，主镜远看一望即读！） */
function createGuildRegistryPlaqueTex(THREE, tracker) {
  const w = 1024;
  const h = 1360;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 皇家深蓝丝绒抬头 + 温润做旧羊皮纸主栏
  const headH = 384;
  const headG = ctx.createLinearGradient(0, 0, 0, headH);
  headG.addColorStop(0, '#0e245c');
  headG.addColorStop(1, '#184299');
  ctx.fillStyle = headG;
  ctx.fillRect(0, 0, w, headH);

  const bodyG = ctx.createLinearGradient(0, headH, w, h);
  bodyG.addColorStop(0, '#fbf4e2');
  bodyG.addColorStop(0.55, '#f4e6c7');
  bodyG.addColorStop(1, '#e8d4a6');
  ctx.fillStyle = bodyG;
  ctx.fillRect(0, headH, w, h - headH);

  // 细腻羊皮纸古韵肌理
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(176, 142, 86, 0.055)' : 'rgba(255, 252, 240, 0.14)';
    ctx.beginPath();
    ctx.ellipse((i * 173) % w, headH + 40 + ((i * 127) % (h - headH - 80)), 62, 24, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外层香槟鎏金直框与细分隔线（零圆框套圆框！）
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = '#c89e42';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  // 顶部皇家商会纤细金丝天平纹章
  const cx = w * 0.5;
  const cy = 152;
  ctx.strokeStyle = '#f8e094';
  ctx.fillStyle = '#f8e094';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 64);
  ctx.lineTo(cx, cy + 66);
  ctx.moveTo(cx - 98, cy - 26);
  ctx.quadraticCurveTo(cx, cy - 52, cx + 98, cy - 26);
  ctx.stroke();
  ctx.fillRect(cx - 48, cy + 58, 96, 12);
  [-90, 90].forEach((ox) => {
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx + ox, cy - 26);
    ctx.lineTo(cx + ox - 28, cy + 28);
    ctx.moveTo(cx + ox, cy - 26);
    ctx.lineTo(cx + ox + 28, cy + 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + ox - 34, cy + 28);
    ctx.lineTo(cx + ox + 34, cy + 28);
    ctx.lineTo(cx + ox + 22, cy + 40);
    ctx.lineTo(cx + ox - 22, cy + 40);
    ctx.closePath();
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9df';
  ctx.font = 'bold 78px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都商会 · 晨市行情', cx, 304);

  // 简洁醒目的 4 行高对比大字行情（字号 64-68px，1080p 英雄远景亦可一望即读！）
  const entries = [
    ['极北苍晶原矿', '18 银'],
    ['星露冰系溶露', '12 银'],
    ['导魔银丝(卷)', '8 银'],
    ['北境霜薄荷叶', '6 银'],
  ];
  entries.forEach(([label, price], i) => {
    const rowY = 502 + i * 176;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 88, 235, 0.09)' : 'rgba(202, 162, 74, 0.10)';
    ctx.fillRect(72, rowY - 64, w - 144, 128);

    ctx.textAlign = 'left';
    ctx.font = 'bold 64px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillStyle = '#170d06';
    ctx.fillText(label, 98, rowY);

    ctx.textAlign = 'right';
    ctx.font = 'bold 68px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillStyle = '#0f44c8';
    ctx.fillText(price, w - 98, rowY);

    if (i < entries.length - 1) {
      ctx.strokeStyle = 'rgba(184, 140, 48, 0.64)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(92, rowY + 88);
      ctx.lineTo(w - 92, rowY + 88);
      ctx.stroke();
    }
  });

  // 底部清晰落款与皇家火漆印章
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2816';
  ctx.font = 'bold 38px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('王都中央商会 · 晨时核准', 98, 1228);

  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(w - 144, 1222, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'market_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function safeTex(getter) {
    if (typeof document === 'undefined') return null;
    try { return getter() || null; } catch (_) { return null; }
  }
  const woodBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const glowDiscTex = safeTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  const darkPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5));
  const warmPlankMap = safeTex(() => worldTex && typeof worldTex.woodPlanks === 'function'
    && cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.015,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825736,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.013,
    roughnessMap: woodRough,
    roughness: 0.66,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4bf66,
    roughness: 0.22,
    metalness: 0.90,
  }));

  const pewterSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e0ec,
    roughness: 0.20,
    metalness: 0.92,
  }));

  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x996b3d,
    roughness: 0.34,
    metalness: 0.82,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6ebf3,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  }));

  const royalVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x173c8a,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const agedParchmentTex = createAgedParchmentTex(THREE, tracker);
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6ead0,
    map: agedParchmentTex,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9f1722,
    roughness: 0.34,
    metalness: 0.10,
  }));

  const ribbonBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.56,
    metalness: 0.10,
  }));

  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68a5a,
    roughness: 0.88,
  }));

  // 高通透折射琉璃玻璃外壳（用于 24 段精雕药剂瓶）
  const glassShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef9ff,
    roughness: 0.04,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));

  const rainWetMats = [walnutMat, honeyOakMat];
  const rainBaseRough = [0.70, 0.66];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const elixirVialMats = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：精雕斜边魔晶药剂炼金木柜与黄铜天平秤（x: +2.25, z: -1.88, ry: -0.14）
   *   与后排东长椅（4.55, -3.38）拉开 > 1.05m 宽敞净空，彻底消除贴脸穿模！
   * ========================================================================== */
  const apothecaryGroup = new THREE.Group();
  apothecaryGroup.name = 'market_hero_apothecary';
  apothecaryGroup.position.set(2.25, 0, -1.88);
  apothecaryGroup.rotation.y = -0.14;
  group.add(apothecaryGroup);

  apothecaryGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.96, d: 1.18, opacity: 0.44, shape: 'rect' })
  );

  // 1. 精雕胡桃木台柜（多级底座裙脚 + 四角凹槽壁柱 + 斜边雕花双抽屉 + 垂环黄铜拉手 + 皇家蓝绒垫）
  const apoPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.09, 0.76)), walnutMat);
  apoPlinth.position.set(0, 0.045, 0);
  const apoCabinet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.68, 0.66)), walnutMat);
  apoCabinet.position.set(0, 0.42, 0);
  apoCabinet.castShadow = true;
  apoCabinet.receiveShadow = true;

  // 四角雕花胡桃木立柱 + 黄铜包角护片
  [[-0.74, 0.32], [0.74, 0.32], [-0.74, -0.32], [0.74, -0.32]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.70, 10)), honeyOakMat);
    pil.position.set(px, 0.42, pz);
    const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.05, 0.095)), brassMat);
    cornerCap.position.set(px, 0.74, pz);
    const cornerFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.06, 0.095)), brassMat);
    cornerFoot.position.set(px, 0.08, pz);
    apothecaryGroup.add(pil, cornerCap, cornerFoot);
  });

  // 斜切倒角压线桌面（双层出挑线脚）
  const apoTopSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.04, 0.74)), walnutMat);
  apoTopSub.position.set(0, 0.745, 0);
  const apoTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.055, 0.80)), honeyOakMat);
  apoTop.position.set(0, 0.79, 0);
  apoTop.castShadow = true;
  apoTop.receiveShadow = true;
  const apoGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.022, 0.76)), brassMat);
  apoGoldTrim.position.set(0, 0.758, 0);
  const apoVelvetPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.014, 0.64)), royalVelvetMat);
  apoVelvetPad.position.set(0, 0.824, 0);
  apothecaryGroup.add(apoPlinth, apoCabinet, apoTopSub, apoTop, apoGoldTrim, apoVelvetPad);

  // 正面斜边雕花双抽屉 + 下层斜切镶板门 + 精细黄铜花片背板与垂环拉手
  [-0.36, 0.36].forEach((dx) => {
    // 上排斜切雕花抽屉
    const drawerOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.23, 0.036)), walnutMat);
    drawerOuter.position.set(dx, 0.56, 0.34);
    const drawerBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.16, 0.048)), honeyOakMat);
    drawerBevel.position.set(dx, 0.56, 0.348);
    const backplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.055, 0.016)), brassMat);
    backplate.position.set(dx, 0.56, 0.376);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), brassMat);
    knob.position.set(dx, 0.56, 0.39);
    const dropRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.007, 8, 16)), brassMat);
    dropRing.position.set(dx, 0.532, 0.392);

    // 下排斜切画框门板 + 中心黄铜小菱花
    const doorOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.28, 0.032)), walnutMat);
    doorOuter.position.set(dx, 0.26, 0.34);
    const doorBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.20, 0.046)), honeyOakMat);
    doorBevel.position.set(dx, 0.26, 0.346);
    const doorStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), brassMat);
    doorStud.scale.set(1.0, 1.0, 0.45);
    doorStud.position.set(dx, 0.26, 0.375);

    apothecaryGroup.add(drawerOuter, drawerBevel, backplate, knob, dropRing, doorOuter, doorBevel, doorStud);
  });

  // 2. 双层阶梯胡桃木药剂瓶陈列架（右半台面，开放镂空防遮挡背景）
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.28, 0.832, -0.06);
  const rackShelfLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.030, 0.26)), honeyOakMat);
  rackShelfLow.position.set(0, 0.04, 0.06);
  const rackShelfHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.030, 0.22)), honeyOakMat);
  rackShelfHigh.position.set(0, 0.26, -0.10);
  [-0.41, 0.41].forEach((sx) => {
    const sidePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.54, 0.38)), walnutMat);
    sidePost.position.set(sx, 0.27, -0.02);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 8)), brassMat);
    finial.position.set(sx, 0.56, -0.02);
    rackGroup.add(sidePost, finial);
  });
  const rackRailLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 8)), brassMat);
  rackRailLow.rotation.z = Math.PI * 0.5;
  rackRailLow.position.set(0, 0.12, 0.18);
  const rackRailHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 8)), brassMat);
  rackRailHigh.rotation.z = Math.PI * 0.5;
  rackRailHigh.position.set(0, 0.34, 0.0);
  rackGroup.add(rackShelfLow, rackShelfHigh, rackRailLow, rackRailHigh);
  apothecaryGroup.add(rackGroup);

  // 3. 24 段高光滑半透折射琉璃魔晶瓶/细颈烧瓶阵（11 支发光试剂，带内液面、迷你羊皮标签与水晶塞）
  const vialProfileTeardrop = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.062, 0.045),
    new THREE.Vector2(0.056, 0.105),
    new THREE.Vector2(0.022, 0.165),
    new THREE.Vector2(0.018, 0.215),
    new THREE.Vector2(0.028, 0.232),
  ];
  const vialProfileFlask = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.068, 0.055),
    new THREE.Vector2(0.048, 0.115),
    new THREE.Vector2(0.017, 0.165),
    new THREE.Vector2(0.017, 0.235),
    new THREE.Vector2(0.026, 0.252),
  ];
  const vialProfileDecanter = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.036, 0.022),
    new THREE.Vector2(0.072, 0.082),
    new THREE.Vector2(0.066, 0.145),
    new THREE.Vector2(0.024, 0.195),
    new THREE.Vector2(0.034, 0.220),
  ];

  const vialGeos = [
    tracker.geo(new THREE.LatheGeometry(vialProfileTeardrop, 24)),
    tracker.geo(new THREE.LatheGeometry(vialProfileFlask, 24)),
    tracker.geo(new THREE.LatheGeometry(vialProfileDecanter, 24)),
  ];

  const potionVialSpecs = [
    // 上排 5 支精雕水晶瓶（均匀内收，距左右木立柱内壁 x=±0.391 净空均 >= 0.055m）
    { x: -0.27, y: 0.276, z: -0.10, shape: 0, col: 0x38bdf8, em: 0x0ea5e9, sc: 0.94 },
    { x: -0.135, y: 0.276, z: -0.10, shape: 1, col: 0xf59e0b, em: 0xd97706, sc: 0.98 },
    { x: 0.00, y: 0.276, z: -0.10, shape: 2, col: 0xa855f7, em: 0x9333ea, sc: 1.04 },
    { x: 0.135, y: 0.276, z: -0.10, shape: 0, col: 0x7dd3fc, em: 0x0284c7, sc: 0.92 },
    { x: 0.27, y: 0.276, z: -0.10, shape: 1, col: 0xfbbf24, em: 0xd97706, sc: 0.94 },
    // 下排 4 支精雕水晶瓶（整体收紧左移，最右大圆肚蓝药瓶右缘 x=0.312 距右木立柱内壁 0.391 净空 0.079m >= 0.04m，100% 完整落于双立柱内侧层板上！）
    { x: -0.27, y: 0.056, z: 0.06, shape: 1, col: 0xc084fc, em: 0x7e22ce, sc: 0.90 },
    { x: -0.10, y: 0.056, z: 0.06, shape: 0, col: 0x38bdf8, em: 0x0284c7, sc: 0.95 },
    { x: 0.07, y: 0.056, z: 0.06, shape: 2, col: 0xf59e0b, em: 0xb45309, sc: 0.92 },
    { x: 0.24, y: 0.056, z: 0.06, shape: 2, col: 0x7dd3fc, em: 0x0ea5e9, sc: 1.00 },
    // 层板前侧独立展示瓶（左移至安全空位 x=-0.22, z=0.28，彻底远离左右木立柱 zMax=0.17 与铜护栏！）
    { x: -0.22, y: 0.0, z: 0.28, shape: 0, col: 0xa855f7, em: 0x7c3aed, sc: 0.98 },
  ];

  const neckRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 8, 16));
  const corkStopGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.014, 0.032, 10));
  const crystalStopGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 0));
  const vialLabelGeo = tracker.geo(new THREE.CylinderGeometry(0.061, 0.061, 0.042, 12, 1, true, -0.75, 1.5));

  for (let i = 0; i < potionVialSpecs.length; i++) {
    const vs = potionVialSpecs[i];
    const vg = new THREE.Group();
    vg.position.set(vs.x, vs.y, vs.z);
    vg.scale.setScalar(vs.sc);

    const liquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: vs.col,
      emissive: new THREE.Color(vs.em),
      emissiveIntensity: 0.68,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.78,
    }));
    const liquidCore = new THREE.Mesh(vialGeos[vs.shape], liquidMat);
    liquidCore.scale.set(0.84, 0.74, 0.84);
    const outerGlass = new THREE.Mesh(vialGeos[vs.shape], glassShellMat);

    const neckRing = new THREE.Mesh(neckRingGeo, brassMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = vs.shape === 1 ? 0.22 : 0.195;

    const label = new THREE.Mesh(vialLabelGeo, parchmentMat);
    label.position.y = 0.088;

    const stopper = new THREE.Mesh(
      vs.shape === 2 ? crystalStopGeo : corkStopGeo,
      vs.shape === 2 ? liquidMat : corkMat
    );
    stopper.position.y = vs.shape === 1 ? 0.262 : 0.238;

    vg.add(liquidCore, outerGlass, neckRing, label, stopper);
    rackGroup.add(vg);
    elixirVialMats.push({ mat: liquidMat, phase: i * 0.65 });
  }

  // 4. 定制精密黄铜天平秤（左半台面）
  const scaleRoot = new THREE.Group();
  scaleRoot.position.set(-0.38, 0.832, 0.06);
  apothecaryGroup.add(scaleRoot);

  const scaleBaseProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.082, 0.044),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.032, 0.175),
    new THREE.Vector2(0.018, 0.255),
    new THREE.Vector2(0.026, 0.345),
    new THREE.Vector2(0.014, 0.435),
    new THREE.Vector2(0.028, 0.468),
    new THREE.Vector2(0.002, 0.505),
  ];
  const scalePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(scaleBaseProfile, 20)), brassMat);
  scalePedestal.castShadow = true;
  const scaleDialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.006, 6, 18, Math.PI)), bronzeMat);
  scaleDialArc.position.set(0, 0.39, 0.018);
  scaleRoot.add(scalePedestal, scaleDialArc);

  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.438, 0);
  scaleRoot.add(scaleBeamPivot);

  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.018, 0.018)), brassMat);
  const pointerNeedle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.088, 4)), bronzeMat);
  pointerNeedle.rotation.z = Math.PI;
  pointerNeedle.position.set(0, -0.045, 0.012);
  scaleBeamPivot.add(beamBar, pointerNeedle);

  const panProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.055, 0.004),
    new THREE.Vector2(0.088, 0.018),
    new THREE.Vector2(0.094, 0.028),
    new THREE.Vector2(0.084, 0.028),
  ];
  const panGeo = tracker.geo(new THREE.LatheGeometry(panProfile, 20));
  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.21, 5));

  const scalePanGroups = [];
  [-0.21, 0.21].forEach((sideX, idx) => {
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 10)), brassMat);
    hook.position.set(sideX, -0.008, 0);
    scaleBeamPivot.add(hook);

    const panHang = new THREE.Group();
    panHang.position.set(sideX, -0.012, 0);
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(chainGeo, brassMat);
      chain.position.set(Math.cos(ang) * 0.040, -0.102, Math.sin(ang) * 0.040);
      chain.rotation.z = Math.cos(ang) * 0.36;
      chain.rotation.x = -Math.sin(ang) * 0.36;
      panHang.add(chain);
    }
    const panDish = new THREE.Mesh(panGeo, brassMat);
    panDish.position.y = -0.218;
    panHang.add(panDish);

    if (idx === 0) {
      const sampleShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.78,
        roughness: 0.08,
        clearcoat: 1.0,
      }));
      const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), sampleShardMat);
      shard.scale.set(0.85, 1.35, 0.85);
      shard.position.set(0, -0.175, 0);
      panHang.add(shard);
      elixirVialMats.push({ mat: sampleShardMat, phase: 9.2 });
    } else {
      const wA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.034, 12)), bronzeMat);
      wA.position.set(-0.018, -0.190, 0.01);
      const wB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.024, 12)), brassMat);
      wB.position.set(0.022, -0.195, -0.01);
      panHang.add(wA, wB);
    }

    scaleBeamPivot.add(panHang);
    scalePanGroups.push(panHang);
  });

  // 砝码盒
  const weightBox = new THREE.Group();
  weightBox.position.set(-0.18, 0.832, 0.24);
  weightBox.rotation.y = 0.22;
  const wbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.048, 0.11)), walnutMat);
  wbBase.position.y = 0.024;
  const wbVelvet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.012, 0.085)), royalVelvetMat);
  wbVelvet.position.y = 0.048;
  const wbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.016, 0.11)), walnutMat);
  wbLid.position.set(0, 0.095, -0.068);
  wbLid.rotation.x = -1.25;
  weightBox.add(wbBase, wbVelvet, wbLid);
  for (let w = 0; w < 5; w++) {
    const r = 0.016 - w * 0.0022;
    const h = 0.032 - w * 0.0038;
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r * 0.88, r, h, 10)), brassMat);
    wt.position.set(-0.08 + w * 0.04, 0.052 + h * 0.5, 0);
    weightBox.add(wt);
  }
  apothecaryGroup.add(weightBox);

  /* ==========================================================================
   * 【二】英雄道具组 B：左下完整精致市场摊位 · 颗粒晶矿/干花/粉末篮 + 金属小勺 + 立体木雕价牌
   *   （x: -2.48, z: +2.22, ry: +0.24，彻底告别“4 个黏土冰激凌圆锥 + 牙签纸片”！）
   * ========================================================================== */
  const spiceGroup = new THREE.Group();
  spiceGroup.name = 'market_hero_spices';
  spiceGroup.position.set(-2.48, 0, 2.22);
  spiceGroup.rotation.y = 0.24;
  group.add(spiceGroup);

  spiceGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.28, d: 1.38, opacity: 0.44, shape: 'rect' })
  );

  // 1. 完整精致的四腿车木矮摊桌 + 垂褶雪瓷蓝金棉麻桌布（高 0.56m，优雅不挡后方喷泉！）
  const spiceTableH = 0.56;
  const spTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.052, 0.92)), honeyOakMat);
  spTop.position.set(0, spiceTableH, 0);
  spTop.castShadow = true;
  spTop.receiveShadow = true;
  const spApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.09, 0.78)), walnutMat);
  spApron.position.set(0, spiceTableH - 0.068, 0);
  const spLowerShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.034, 0.62)), walnutMat);
  spLowerShelf.position.set(0, 0.16, 0);
  spiceGroup.add(spTop, spApron, spLowerShelf);

  const spLegGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, spiceTableH - 0.02, 10));
  [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(spLegGeo, walnutMat);
    leg.position.set(lx, (spiceTableH - 0.02) * 0.5, lz);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.055, 10)), brassMat);
    foot.position.set(lx, 0.028, lz);
    spiceGroup.add(leg, foot);
  });

  // 一体化包角垂褶雪瓷棉麻桌布（单张连续高密网格沿桌沿 0.032m 圆角自然包裹垂落，四角柔褶绝不开裂！）
  const clothTex = createTableclothTex(THREE, tracker);
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clothTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const drapedClothGeo = tracker.geo(new THREE.PlaneGeometry(2.36, 1.50, 44, 30));
  drapedClothGeo.rotateX(-Math.PI * 0.5);
  const dcPos = drapedClothGeo.attributes.position;
  const clothHx = 0.90;
  const clothHz = 0.47;
  const clothTopY = spiceTableH + 0.035;
  const rEdge = 0.032;
  const arcLen = rEdge * Math.PI * 0.5;
  for (let i = 0; i < dcPos.count; i++) {
    const x = dcPos.getX(i);
    const z = dcPos.getZ(i);
    const ox = Math.max(0, Math.abs(x) - clothHx);
    const oz = Math.max(0, Math.abs(z) - clothHz);
    const overhang = Math.hypot(ox, oz);
    if (overhang <= 1e-5) {
      const microCrease = Math.sin(x * 9.0) * Math.cos(z * 11.0) * 0.002;
      dcPos.setXYZ(i, x, clothTopY + microCrease, z);
    } else {
      const cx = THREE.MathUtils.clamp(x, -clothHx, clothHx);
      const cz = THREE.MathUtils.clamp(z, -clothHz, clothHz);
      const nx = (ox / overhang) * (x >= 0 ? 1 : -1);
      const nz = (oz / overhang) * (z >= 0 ? 1 : -1);
      let radialOut;
      let drop;
      if (overhang <= arcLen) {
        const theta = overhang / rEdge;
        radialOut = rEdge * Math.sin(theta);
        drop = rEdge * (1.0 - Math.cos(theta));
      } else {
        const dVert = overhang - arcLen;
        const dropFrac = Math.min(1.0, dVert / 0.22);
        const cornerFactor = (ox > 0 && oz > 0) ? Math.min(1.0, Math.min(ox, oz) / 0.14) : 0;
        const pleat = Math.sin(Math.atan2(z, x) * 18.0) * 0.015 * dropFrac
          + cornerFactor * 0.022 * dropFrac;
        radialOut = rEdge + dVert * 0.065 + pleat;
        drop = rEdge + dVert;
      }
      dcPos.setXYZ(i, cx + nx * radialOut, clothTopY - drop, cz + nz * radialOut);
    }
  }
  dcPos.needsUpdate = true;
  drapedClothGeo.computeVertexNormals();
  const drapedClothMesh = new THREE.Mesh(drapedClothGeo, clothMat);
  drapedClothMesh.castShadow = true;
  drapedClothMesh.receiveShadow = true;
  spiceGroup.add(drapedClothMesh);

  // 后排低矮橡木斜托架，让 4 只编织篮自然错落展示
  const tableY = spiceTableH + 0.04;
  const spiceTierBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.09, 0.36)), honeyOakMat);
  spiceTierBlock.position.set(0, tableY + 0.045, -0.20);
  spiceGroup.add(spiceTierBlock);

  const rattanTex = createWovenRattanTex(THREE, tracker, '#a47644', '#6d4a23', '#cba06a');
  const burlapTex = createWovenRattanTex(THREE, tracker, '#b99d73', '#8a704c', '#d8c39e');
  const rattanMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rattanTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: burlapTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));

  // 28 段高精度浅口宽编织篮 & 翻边麻袋（中空壁厚真实！）
  const shallowBasketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.27, 0.19),
    new THREE.Vector2(0.285, 0.23),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.18, 0.04),
  ];
  const sackProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.24, 0.11),
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.27, 0.26),
    new THREE.Vector2(0.25, 0.28),
    new THREE.Vector2(0.21, 0.22),
  ];
  const basketGeo = tracker.geo(new THREE.LatheGeometry(shallowBasketProfile, 28));
  const sackGeo = tracker.geo(new THREE.LatheGeometry(sackProfile, 28));
  const rimRopeGeo = tracker.geo(new THREE.TorusGeometry(0.268, 0.016, 8, 28));

  /** 构建 6 环细分高低起伏颗粒床（真实多环凹凸立体丘壑，彻底告别单环光滑塑料饼！） */
  function createOrganicPowderBed(radius, seedOffset, mat) {
    const rings = 6;
    const segs = 28;
    const positions = [0, 0, 0];
    const uvs = [0.5, 0.5];
    const indices = [];

    const evalH = (vx, vz) => {
      const rn = Math.min(1.0, Math.hypot(vx, vz) / radius);
      const dome = Math.pow(Math.max(0, 1.0 - rn * rn), 0.85) * 0.072;
      const ridge = (Math.sin(vx * 24.0 + seedOffset) * Math.cos(vz * 22.0 - seedOffset) * 0.018
        + Math.sin((vx * 1.3 - vz) * 38.0 + seedOffset * 1.9) * 0.010) * Math.max(0.18, 1.0 - rn * 0.65);
      // 靠边缘微凹收口，形成与篮壁的真实阴影暗缝！
      const rimDip = -Math.pow(rn, 4.0) * 0.024;
      return dome + ridge + rimDip;
    };

    positions[1] = evalH(0, 0);
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const rad = radius * frac;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const vx = Math.cos(a) * rad;
        const vz = Math.sin(a) * rad;
        positions.push(vx, evalH(vx, vz), vz);
        uvs.push(0.5 + (vx / (radius * 2)), 0.5 + (vz / (radius * 2)));
      }
    }
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(0, 1 + next, 1 + s);
    }
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(rowA + s, rowA + next, rowB + next);
        indices.push(rowA + s, rowB + next, rowB + s);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** 构建精致抛光金属小勺（LatheGeometry 弧面勺斗 + 纤细带卷环柄） */
  function createMetalScoop(mat) {
    const sg = new THREE.Group();
    const bowlGeo = tracker.geo(new THREE.SphereGeometry(0.038, 12, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58));
    bowlGeo.scale(1.15, 0.65, 1.45);
    const bowl = new THREE.Mesh(bowlGeo, mat);
    const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.19, 8)), mat);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(0, 0.016, -0.12);
    const endLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), mat);
    endLoop.rotation.x = Math.PI * 0.5;
    endLoop.position.set(0, 0.016, -0.22);
    sg.add(bowl, neck, endLoop);
    return sg;
  }

  const saffronPack = createGranularPowderTex(THREE, tracker, '#cf7910', '#f7c244', '#8a3908', '#331204');
  const pepperPack = createGranularPowderTex(THREE, tracker, '#981d14', '#df4c34', '#5c0c08', '#240504');
  const mintPack = createGranularPowderTex(THREE, tracker, '#3c96b8', '#9be2f7', '#1d5672', '#0d2638');
  const crystalSandPack = createGranularPowderTex(THREE, tracker, '#8ac6ec', '#e8f8ff', '#3a76b2', '#173454');

  const innerCreviceRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26180d,
    roughness: 0.98,
    metalness: 0.0,
  }));
  const innerCreviceRimGeo = tracker.geo(new THREE.TorusGeometry(0.242, 0.014, 6, 28));

  const crystalShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x2898e0),
    emissiveIntensity: 0.34,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const saffronThreadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
  const mintLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ca6be, roughness: 0.76, side: THREE.DoubleSide }));
  const starAniseMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4a2210, roughness: 0.84 }));

  const basketContents = [
    { x: -0.58, y: tableY + 0.09, z: -0.18, isSack: false, kind: 'crystal', tiltX: 0.14, scoop: 'silver' },
    { x: 0.00, y: tableY + 0.09, z: -0.20, isSack: true, kind: 'saffron', tiltX: 0.12, scoop: 'brass' },
    { x: 0.58, y: tableY + 0.09, z: -0.18, isSack: false, kind: 'mint', tiltX: 0.14, scoop: null },
    { x: -0.34, y: tableY, z: 0.19, isSack: true, kind: 'pepper', tiltX: 0.08, scoop: null },
  ];

  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const dryLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.062, 0.038));
  const threadGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.060, 5));
  const clodGeo = tracker.geo(new THREE.DodecahedronGeometry(0.022, 0));

  basketContents.forEach((bc, bi) => {
    const bg = new THREE.Group();
    bg.position.set(bc.x, bc.y, bc.z);
    bg.rotation.x = bc.tiltX;

    const vessel = new THREE.Mesh(bc.isSack ? sackGeo : basketGeo, bc.isSack ? burlapMat : rattanMat);
    vessel.castShadow = true;
    vessel.receiveShadow = true;
    const rimRope = new THREE.Mesh(rimRopeGeo, bc.isSack ? walnutMat : honeyOakMat);
    rimRope.rotation.x = Math.PI * 0.5;
    rimRope.position.y = bc.isSack ? 0.255 : 0.225;
    // 篮口内侧暗缝遮蔽圈（加强香料堆与藤篮内壁的暗缝对比层次！）
    const innerCrevice = new THREE.Mesh(innerCreviceRimGeo, innerCreviceRimMat);
    innerCrevice.rotation.x = Math.PI * 0.5;
    innerCrevice.position.y = 0.196;
    bg.add(vessel, rimRope, innerCrevice);

    const bedPack = bc.kind === 'crystal'
      ? crystalSandPack
      : bc.kind === 'saffron'
        ? saffronPack
        : bc.kind === 'mint'
          ? mintPack
          : pepperPack;
    const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: bedPack.map,
      bumpMap: bedPack.bumpMap,
      bumpScale: 0.042,
      color: 0xffffff,
      roughness: bc.kind === 'crystal' ? 0.34 : 0.94,
      metalness: bc.kind === 'crystal' ? 0.12 : 0.01,
    }));
    const bed = createOrganicPowderBed(0.24, bi * 3.7 + 1.2, bedMat);
    bed.position.y = 0.196;
    bg.add(bed);

    // 真实立体表面颗粒/晶簇/干花/星茴与香料团粒细节堆叠（彻底杜绝平滑黏土！）
    if (bc.kind === 'crystal') {
      for (let k = 0; k < 30; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 30) * 0.20;
        const sh = new THREE.Mesh(shardGeo, crystalShardMat);
        const hSc = 0.65 + (k % 5) * 0.28;
        sh.scale.set(0.62 + (k % 3) * 0.18, hSc, 0.62 + ((k + 1) % 3) * 0.18);
        sh.position.set(Math.cos(a) * r, 0.238 + Math.max(0, 1 - r / 0.22) * 0.056, Math.sin(a) * r);
        sh.rotation.set((k % 5 - 2) * 0.24, a, ((k * 3) % 5 - 2) * 0.22);
        bg.add(sh);
      }
    } else if (bc.kind === 'saffron') {
      for (let k = 0; k < 32; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 32) * 0.20;
        const th = new THREE.Mesh(threadGeo, saffronThreadMat);
        th.position.set(Math.cos(a) * r, 0.242 + Math.max(0, 1 - r / 0.22) * 0.052, Math.sin(a) * r);
        th.rotation.set(0.75 + (k % 3) * 0.28, a, (k % 4 - 1.5) * 0.35);
        bg.add(th);
      }
      for (let c = 0; c < 10; c++) {
        const a = c * 2.39996 + 0.4;
        const r = 0.04 + (c % 4) * 0.042;
        const cl = new THREE.Mesh(clodGeo, bedMat);
        cl.scale.set(1.1, 0.65, 0.9);
        cl.position.set(Math.cos(a) * r, 0.235 + (1 - r / 0.22) * 0.04, Math.sin(a) * r);
        bg.add(cl);
      }
    } else if (bc.kind === 'mint') {
      for (let k = 0; k < 30; k++) {
        const a = k * 2.39996;
        const r = Math.sqrt((k + 0.5) / 30) * 0.21;
        const lf = new THREE.Mesh(dryLeafGeo, mintLeafMat);
        lf.position.set(Math.cos(a) * r, 0.238 + Math.max(0, 1 - r / 0.22) * 0.055, Math.sin(a) * r);
        lf.rotation.set(-Math.PI * 0.36 + (k % 3 - 1) * 0.26, a, (k % 4 - 1.5) * 0.22);
        bg.add(lf);
      }
    } else {
      // 八角星茴果、肉桂卷与粗砾香料团粒立体点缀
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + 0.3;
        const r = 0.04 + (k % 4) * 0.045;
        const pod = new THREE.Mesh(k % 2 === 0 ? shardGeo : clodGeo, starAniseMat);
        pod.scale.set(1.15, 0.52, 1.15);
        pod.position.set(Math.cos(a) * r, 0.244 + (1 - r / 0.22) * 0.044, Math.sin(a) * r);
        pod.rotation.set((k % 3) * 0.2, a, 0);
        bg.add(pod);
      }
    }

    // 抛光金属小勺优雅斜倚篮沿
    if (bc.scoop) {
      const scoop = createMetalScoop(bc.scoop === 'silver' ? pewterSilverMat : brassMat);
      scoop.position.set(0.08, 0.265, 0.06);
      scoop.rotation.set(-0.32, 0.55, 0.16);
      bg.add(scoop);
    }

    spiceGroup.add(bg);
  });

  // 2 座放大清晰粗体大字胡桃木雕价目立牌（实木托座 + 鎏金雕框 + 640×420 清晰粗体大字，远景清晰可读！）
  const priceTagPivots = [];
  const woodPlaqueSpecs = [
    {
      x: 0.24, z: 0.27, ry: -0.16,
      tag: { name: '极北苍晶', origin: '甲等魔晶碎矿', price: '8 银 / 勺', accentHex: '#1248c8' },
    },
    {
      x: 0.70, z: 0.24, ry: -0.24,
      tag: { name: '霜薄荷·番红', origin: '晨卸异域干花', price: '6 银起', accentHex: '#9a3412' },
    },
  ];
  woodPlaqueSpecs.forEach((wp, wi) => {
    const pg = new THREE.Group();
    pg.position.set(wp.x, tableY, wp.z);
    pg.rotation.y = wp.ry;

    // 实木梯形雕花立牌底座
    const standBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.41, 0.040, 0.14)), walnutMat);
    standBase.position.y = 0.020;
    const standGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.012, 0.146)), brassMat);
    standGold.position.y = 0.042;
    pg.add(standBase, standGold);

    // 放大后的立体斜置胡桃木雕画框 + 清晰粗体双面价牌
    const boardPivot = new THREE.Group();
    boardPivot.position.set(0, 0.188, 0.0);
    boardPivot.rotation.x = -0.24;
    const frameBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.275, 0.028)), walnutMat);
    const frameGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.416, 0.288, 0.015)), brassMat);
    const tagTex = createSpicePriceTagTex(THREE, tracker, wp.tag);
    const tagFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tagTex,
      emissiveMap: tagTex,
      emissive: new THREE.Color(0xfff1d2),
      emissiveIntensity: 0.08,
      roughness: 0.52,
      metalness: 0.04,
    }));
    const faceF = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.365, 0.242)), tagFaceMat);
    faceF.position.z = 0.016;
    const faceB = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.365, 0.242)), tagFaceMat);
    faceB.rotation.y = Math.PI;
    faceB.position.z = -0.016;
    boardPivot.add(frameBody, frameGold, faceF, faceB);
    pg.add(boardPivot);

    spiceGroup.add(pg);
    priceTagPivots.push({ pivot: boardPivot, phase: wi * 1.4 });
  });

  /* ==========================================================================
   * 【三】英雄道具组 C：精致羊皮卷轴与精装典籍书案（x: +2.36, z: +2.46, ry: -0.22）
   *   紧凑精巧（宽 1.54m，与诺艾尔双靴拉开 +60px 黄金留白并与西侧香料摊对称！），卷轴带木轴丝带蜡封与烫金书脊！
   * ========================================================================== */
  const scrollTableGroup = new THREE.Group();
  scrollTableGroup.name = 'market_hero_scroll_stall';
  scrollTableGroup.position.set(2.36, 0, 2.46);
  scrollTableGroup.rotation.y = -0.22;
  group.add(scrollTableGroup);

  scrollTableGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.94, d: 1.16, opacity: 0.44, shape: 'rect' })
  );

  // 1. 实木雕花四腿长摊桌 + 皇家蓝金边绒布桌旗
  const stTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.060, 0.80)), honeyOakMat);
  stTop.position.set(0, 0.74, 0);
  stTop.castShadow = true;
  stTop.receiveShadow = true;
  const stApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.095, 0.68)), walnutMat);
  stApron.position.set(0, 0.665, 0);
  const stRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.016, 0.86)), royalVelvetMat);
  stRunner.position.set(0, 0.778, 0);
  const stRunnerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.010, 0.82)), brassMat);
  stRunnerTrim.position.set(0, 0.774, 0);
  scrollTableGroup.add(stTop, stApron, stRunner, stRunnerTrim);

  const tableLegGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, 0.72, 10));
  [[-0.68, -0.30], [0.68, -0.30], [-0.68, 0.30], [0.68, 0.30]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, walnutMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.046, 0.055, 10)), brassMat);
    brassFoot.position.set(lx, 0.028, lz);
    scrollTableGroup.add(leg, brassFoot);
  });
  const lowerRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.038, 0.52)), walnutMat);
  lowerRack.position.set(0, 0.21, 0);
  scrollTableGroup.add(lowerRack);

  // 2. 精致束丝带火漆羊皮卷轴架（5 卷错落带木轴芯棒、金端珠、双圈绸带、垂尾与红蜡封，告别白保龄球瓶！）
  const scrollRack = new THREE.Group();
  scrollRack.position.set(-0.46, 0.775, 0.02);
  const cradleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.032, 0.40)), walnutMat);
  cradleBase.position.y = 0.016;
  [-0.20, 0.20].forEach((cx) => {
    const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.16, 0.38)), walnutMat);
    side.position.set(cx, 0.09, 0);
    const barGold = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
    barGold.position.set(cx, 0.175, 0.17);
    scrollRack.add(side, barGold);
  });
  scrollRack.add(cradleBase);

  function createDetailedScroll(len, rad, ribbonMat) {
    const sg = new THREE.Group();
    // 做旧羊皮卷筒本体
    const paper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad, rad, len, 14)), parchmentMat);
    // 内穿深胡桃木卷轴芯棒 + 两端车削鎏金端珠
    const coreRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.36, rad * 0.36, len + 0.12, 10)), walnutMat);
    const finialT = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(rad * 0.68, 10, 8)), brassMat);
    finialT.position.y = (len + 0.12) * 0.5;
    const finialB = finialT.clone();
    finialB.position.y = -(len + 0.12) * 0.5;
    // 双圈绸缎丝带 + 飘垂丝带尾 + 立体凸起鲜红皇家火漆印章
    const bandA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad + 0.004, rad + 0.004, 0.032, 14)), ribbonMat);
    const bandTrim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad + 0.005, rad + 0.005, 0.008, 14)), brassMat);
    bandTrim.position.y = 0.014;
    const tailL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.075, 0.004)), ribbonMat);
    tailL.position.set(0.012, -0.04, rad + 0.008);
    tailL.rotation.z = 0.24;
    const tailR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.068, 0.004)), ribbonMat);
    tailR.position.set(-0.012, -0.036, rad + 0.008);
    tailR.rotation.z = -0.26;
    const seal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.012, 12)), waxRedMat);
    seal.rotation.x = Math.PI * 0.5;
    seal.position.set(0, 0, rad + 0.007);
    sg.add(paper, coreRod, finialT, finialB, bandA, bandTrim, tailL, tailR, seal);
    return sg;
  }

  const scrollStackSpecs = [
    { x: -0.105, y: 0.064, z: 0.00, len: 0.42, r: 0.032, ry: 0.04, rib: ribbonBlueMat },
    { x: 0.00, y: 0.064, z: 0.01, len: 0.44, r: 0.034, ry: -0.03, rib: waxRedMat },
    { x: 0.108, y: 0.064, z: -0.01, len: 0.40, r: 0.031, ry: 0.05, rib: ribbonBlueMat },
    { x: -0.055, y: 0.124, z: 0.01, len: 0.43, r: 0.032, ry: -0.05, rib: waxRedMat },
    { x: 0.058, y: 0.124, z: -0.01, len: 0.41, r: 0.031, ry: 0.06, rib: ribbonBlueMat },
  ];
  scrollStackSpecs.forEach((ss) => {
    const scr = createDetailedScroll(ss.len, ss.r, ss.rib);
    scr.rotation.x = Math.PI * 0.5;
    scr.rotation.z = ss.ry;
    scr.position.set(ss.x, ss.y, ss.z);
    scrollRack.add(scr);
  });
  scrollTableGroup.add(scrollRack);

  // 3. 摊开的高清《王都魔导材料旬报》羊皮卷 + 黄铜镇纸
  const ledgerTex = createScrollLedgerTex(THREE, tracker);
  const ledgerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ledgerTex,
    emissiveMap: ledgerTex,
    emissive: new THREE.Color(0xffe8b0),
    emissiveIntensity: 0.10,
    roughness: 0.74,
  }));
  const openLedger = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.44, 0.30)), ledgerMat);
  openLedger.rotation.x = -Math.PI * 0.5;
  openLedger.position.set(0.05, 0.792, 0.04);
  const ledgerRollL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.31, 10)), parchmentMat);
  ledgerRollL.rotation.x = Math.PI * 0.5;
  ledgerRollL.position.set(-0.17, 0.802, 0.04);
  const ledgerRollR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.31, 10)), parchmentMat);
  ledgerRollR.rotation.x = Math.PI * 0.5;
  ledgerRollR.position.set(0.27, 0.802, 0.04);
  scrollTableGroup.add(openLedger, ledgerRollL, ledgerRollR);

  // 4. 精雕立体精装魔导典籍叠堆（弧形书脊 + 4 道烫金筋带 + 金属护角 + 垂落红丝绸书签带！）
  const bookStackGroup = new THREE.Group();
  bookStackGroup.position.set(0.52, 0.775, -0.02);
  bookStackGroup.rotation.y = -0.32;

  const bookCovers = [0x1b3a78, 0x6b1d2e, 0x1e4d42, 0x4b2f1f];
  const pageBlockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.88 }));
  let stackY = 0;
  [
    { w: 0.24, d: 0.32, h: 0.054, ry: 0.04 },
    { w: 0.22, d: 0.30, h: 0.048, ry: -0.10 },
    { w: 0.20, d: 0.28, h: 0.044, ry: 0.08 },
    { w: 0.19, d: 0.26, h: 0.040, ry: -0.04 },
  ].forEach((bk, bi) => {
    const bg = new THREE.Group();
    bg.position.set(0, stackY + bk.h * 0.5, 0);
    bg.rotation.y = bk.ry;
    const covMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: bookCovers[bi % bookCovers.length],
      roughness: 0.62,
      metalness: 0.08,
    }));
    // 上下精装皮面 + 内夹发黄纸页块
    const coverTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w, 0.008, bk.d)), covMat);
    coverTop.position.y = bk.h * 0.5 - 0.004;
    const coverBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w, 0.008, bk.d)), covMat);
    coverBot.position.y = -bk.h * 0.5 + 0.004;
    const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bk.w - 0.014, bk.h - 0.014, bk.d - 0.016)), pageBlockMat);
    pages.position.x = 0.004;
    // 立体半圆弧形精装书脊 + 4 道凸起烫金脊筋带
    const spine = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(bk.h * 0.52, bk.h * 0.52, bk.d, 10, 1, false, 0, Math.PI)),
      covMat
    );
    spine.rotation.x = Math.PI * 0.5;
    spine.rotation.z = Math.PI;
    spine.position.x = -bk.w * 0.5 + 0.004;
    bg.add(coverTop, coverBot, pages, spine);

    for (let rib = -1.5; rib <= 1.5; rib += 1.0) {
      const band = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(bk.h * 0.54, 0.0045, 6, 12, Math.PI)),
        brassMat
      );
      band.rotation.z = Math.PI * 0.5;
      band.position.set(-bk.w * 0.5 + 0.003, 0, rib * (bk.d * 0.22));
      bg.add(band);
    }

    // 顶册增加黄铜护角与飘垂红绸书签带
    if (bi === 3) {
      const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.004, 0.14)), waxRedMat);
      bookmarkRibbon.position.set(0.02, 0.0, bk.d * 0.5 + 0.04);
      bookmarkRibbon.rotation.x = 0.45;
      bg.add(bookmarkRibbon);
    }
    bookStackGroup.add(bg);
    stackY += bk.h;
  });
  scrollTableGroup.add(bookStackGroup);

  // 5. 魔导卷轴摊前缘专属 GPT 彩绘金框挂牌（sign_scroll_shop，稳固嵌装于前裙档与下层架之间，绝不挡视线与 NPC！）
  let scrollSignMat = null;
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const cleatGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.44, 0.036));
    [-0.24, 0.24].forEach((cx) => {
      const cleat = new THREE.Mesh(cleatGeo, walnutMat);
      cleat.position.set(cx, 0.42, 0.345);
      scrollTableGroup.add(cleat);
    });
    const scrollSignPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'sign_scroll_shop',
      width: 0.715,
      height: 0.48,
      depth: 0.038,
      frameStyle: 'gold',
      mounting: 'wall',
      labelPlate: false,
    });
    scrollSignPlaque.name = 'market_sign_scroll_shop';
    scrollSignPlaque.position.set(0, 0.43, 0.388);
    scrollSignPlaque.rotation.x = -0.10;
    scrollTableGroup.add(scrollSignPlaque);
    const sMat = scrollSignPlaque.plateMesh && scrollSignPlaque.plateMesh.material;
    if (sMat) {
      if (sMat.color) sMat.color.setHex(0xf4f5f8);
      sMat.roughness = 0.56;
      sMat.metalness = 0.08;
      const sTex = scrollSignPlaque.artTex || sMat.map || null;
      if (sTex) {
        sMat.emissiveMap = sTex;
        sMat.emissive = new THREE.Color(0xffe4b5);
        sMat.emissiveIntensity = 0.0;
      }
      scrollSignMat = sMat;
    }
  }

  /* ==========================================================================
   * 【四】超清 4 行易读羊皮纸鎏金行情立牌（移至开阔东侧广场 x: +7.50, z: -0.45, ry: -0.22）
   *   与诺艾尔 (4.90, 1.05) 拉开 +61px 黄金留白、与红枫树池 (7.92, -4.92) 及炼金摊 (11.75, -3.35) 零遮挡！
   * ========================================================================== */
  const guildEaselGroup = new THREE.Group();
  guildEaselGroup.name = 'market_guild_easel';
  guildEaselGroup.position.set(7.50, 0, -0.45);
  guildEaselGroup.rotation.y = -0.22;
  group.add(guildEaselGroup);

  guildEaselGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.28, d: 0.88, opacity: 0.44, shape: 'rect' })
  );

  // 优雅胡桃木鎏金小立牌架（高 1.62m、宽 0.98m，前后四脚稳固带黄铜脚套零扎地，清晰挺拔易读！）
  [-0.43, 0.43].forEach((px) => {
    const legF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.030, 1.58, 8)), walnutMat);
    legF.position.set(px, 0.79, 0.08);
    legF.rotation.x = -0.09;
    legF.castShadow = true;
    const legB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.028, 1.48, 8)), walnutMat);
    legB.position.set(px, 0.75, -0.19);
    legB.rotation.x = 0.20;
    const footGoldF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.048, 10)), brassMat);
    footGoldF.position.set(px, 0.024, 0.15);
    const footGoldB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.046, 10)), brassMat);
    footGoldB.position.set(px, 0.023, -0.34);
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), brassMat);
    finial.position.set(px, 1.62, 0.01);
    guildEaselGroup.add(legF, legB, footGoldF, footGoldB, finial);
  });

  const boardTilt = new THREE.Group();
  boardTilt.position.set(0, 0.99, 0.05);
  boardTilt.rotation.x = -0.09;

  const easelBacking = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 1.22, 0.044)), walnutMat);
  const easelTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 1.26, 0.028)), brassMat);
  const plaqueTex = createGuildRegistryPlaqueTex(THREE, tracker);
  const plaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xffe7aa),
    emissiveIntensity: 0.07,
    roughness: 0.56,
  }));
  const plaqueFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.90, 1.14)), plaqueMat);
  plaqueFront.position.z = 0.025;
  const plaqueBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.90, 1.14)), plaqueMat);
  plaqueBack.rotation.y = Math.PI;
  plaqueBack.position.z = -0.025;
  boardTilt.add(easelBacking, easelTrim, plaqueFront, plaqueBack);
  guildEaselGroup.add(boardTilt);

  /* ==========================================================================
   * 【五】精简市集雕花灯柱（彻底删除喷泉前、炼金柜旁、告示牌旁 3 根冗余黑杆！仅留远西 1 座）
   *       + 3 座街角雪瓷花槽 + 东段市集小景
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -14.85, z: 2.75, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < carvedLanternSpecs.length; i++) {
    const spec = carvedLanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffca6e,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd07a,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x, 0.015, spec.z);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: i * 1.48, tag: spec.tag });
  }

  // 3 座街角雪瓷镶金花槽（全面升级为起伏暗土 + 纯绿体积叶团 + 真实 3D 立体绣球/玫瑰花序 + 贴沿自然收尖 3D 叶脉常春藤！）
  function mergePropBotanicalGeos(parts) {
    let totalVerts = 0;
    let totalIdx = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      totalVerts += g.attributes.position.count;
      totalIdx += g.index ? g.index.count : g.attributes.position.count;
    }
    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = new Float32Array(totalVerts * 2);
    const colArr = new Float32Array(totalVerts * 3);
    const idxArr = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);
    let vOff = 0;
    let iOff = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position;
      const n = g.attributes.normal;
      const u = g.attributes.uv;
      const c = g.attributes.color;
      const cnt = p.count;
      for (let v = 0; v < cnt; v++) {
        const o3 = (vOff + v) * 3;
        const o2 = (vOff + v) * 2;
        posArr[o3] = p.getX(v);
        posArr[o3 + 1] = p.getY(v);
        posArr[o3 + 2] = p.getZ(v);
        normArr[o3] = n ? n.getX(v) : 0;
        normArr[o3 + 1] = n ? n.getY(v) : 1;
        normArr[o3 + 2] = n ? n.getZ(v) : 0;
        uvArr[o2] = u ? u.getX(v) : 0.5;
        uvArr[o2 + 1] = u ? u.getY(v) : 0.5;
        colArr[o3] = c ? c.getX(v) : 1;
        colArr[o3 + 1] = c ? c.getY(v) : 1;
        colArr[o3 + 2] = c ? c.getZ(v) : 1;
      }
      if (g.index) {
        const src = g.index.array;
        for (let k = 0; k < src.length; k++) idxArr[iOff++] = src[k] + vOff;
      } else {
        for (let k = 0; k < cnt; k++) idxArr[iOff++] = k + vOff;
      }
      vOff += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    merged.setIndex(new THREE.BufferAttribute(idxArr, 1));
    return merged;
  }

  function tintPropGeo(geo, hex, yBoost = 0.14) {
    const col = new THREE.Color(hex);
    const p = geo.attributes.position;
    const cArr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const mul = 0.94 + Math.min(0.20, Math.max(0, p.getY(i)) * yBoost);
      cArr[i * 3] = Math.min(1, col.r * mul);
      cArr[i * 3 + 1] = Math.min(1, col.g * mul);
      cArr[i * 3 + 2] = Math.min(1, col.b * mul);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return geo;
  }

  function makePropVeinedLeaf(len, wid, hex) {
    const pos = new Float32Array([
      0, 0, 0,
      -wid * 0.44, 0.007, len * 0.28,
      0, -0.005, len * 0.38,
      wid * 0.44, 0.007, len * 0.28,
      -wid * 0.34, 0.003, len * 0.72,
      0, -0.007, len * 0.74,
      wid * 0.34, 0.003, len * 0.72,
      0, -0.018, len,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6]);
    g.computeVertexNormals();
    const base = new THREE.Color(hex);
    const vein = base.clone().offsetHSL(0.014, 0.04, 0.10);
    const cArr = new Float32Array(24);
    for (let i = 0; i < 8; i++) {
      const cc = (i === 2 || i === 5) ? vein : base;
      cArr[i * 3] = cc.r;
      cArr[i * 3 + 1] = cc.g;
      cArr[i * 3 + 2] = cc.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return g;
  }

  function addPorcelainPlanterTrough(x, z, ry, style, vineStyle, seed, baseY = 0) {
    const pg = new THREE.Group();
    pg.position.set(x, baseY, z);
    pg.rotation.y = ry;

    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.34, 0.46)), porcelainMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.06, 0.54)), porcelainMat);
    rim.position.y = 0.36;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.40, 0.030, 0.49)), brassMat);
    goldBand.position.y = 0.20;

    // 填满槽口 100% 的起伏松软暗褐培养土丘（零空洞、零平盖！）
    const soilGeo = tracker.geo(new THREE.BoxGeometry(1.32, 0.09, 0.42, 10, 1, 4));
    const sp = soilGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      if (sp.getY(i) > 0) {
        const sx = sp.getX(i);
        const sz = sp.getZ(i);
        const mound = Math.max(0, 1 - (sx * sx) / 0.56 - (sz * sz) / 0.065) * 0.055;
        sp.setY(i, 0.045 + mound + Math.sin(sx * 9 + seed) * 0.012);
      }
    }
    soilGeo.computeVertexNormals();
    const soil = new THREE.Mesh(
      soilGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x322115, roughness: 0.96 }))
    );
    soil.position.y = 0.35;

    // 1. 纯绿锯齿体积多层叶丛（采用 oak 真实锯齿叶贴图 + 3D 核心 + 掠角渐隐，彻底杜绝波点纸帽！）
    const isFrost = style === 'frostBloom';
    const foliageBase = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'oak',
      width: 1.24,
      height: 0.42,
      depth: 0.44,
      layers: 7,
      color: isFrost ? 0xd9f0e4 : 0xe4f2d8,
      seed,
      swayAmp: 0.030,
      withShadow: false,
    });
    foliageBase.position.set(0, 0.36, 0);

    // 2. 真实 3D 立体碗状玫瑰 / 霜蓝绣球花序 + 竖向薰衣草花穗 + 贴沿自然垂落 3D 常春藤叶脉蔓（零悬浮绿帘！）
    const swayTop = new THREE.Group();
    swayTop.position.set(0, 0.38, 0);
    const blossomParts = [];
    const ivyParts = [];
    const dummy = new THREE.Object3D();
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const palette = isFrost
      ? [0x60a5fa, 0x93c5fd, 0x818cf8, 0xdbeafe, 0x7dd3fc]
      : [0xf472b6, 0xe11d48, 0xfda4af, 0xffe4e6, 0xfb7185];

    // 9 朵错落分布的 3D 多瓣花簇（霜蓝绣球花球或分层碗状玫瑰）
    for (let i = 0; i < 9; i++) {
      const u = (i / 8) - 0.5;
      const fx = u * 1.06 + Math.sin(i * 2.1 + seed) * 0.04;
      const fy = 0.22 + (1 - Math.abs(u) * 1.35) * 0.14 + (i % 2) * 0.045;
      const fz = ((i % 3) - 1) * 0.11;
      dirV.set(u * 0.4, 0.9, fz * 1.1).normalize();
      q.setFromUnitVectors(upV, dirV);
      dummy.position.set(fx, fy, fz);
      dummy.quaternion.copy(q);
      dummy.scale.setScalar(0.92 + (i % 3) * 0.10);
      dummy.updateMatrix();

      if (isFrost) {
        const uR = 0.115;
        for (let fl = 0; fl < 9; fl++) {
          const frac = (fl + 0.5) / 9;
          const uy = 0.28 + (1 - frac) * 0.70;
          const spR = Math.sqrt(Math.max(0, 1 - uy * uy));
          const th = fl * 2.39996 + i * 1.3;
          const fd = new THREE.Vector3(spR * Math.cos(th), uy, spR * Math.sin(th)).normalize();
          const fm = new THREE.Matrix4().compose(
            fd.clone().multiplyScalar(uR * 0.80),
            new THREE.Quaternion().setFromUnitVectors(upV, fd),
            new THREE.Vector3(1, 1, 1)
          ).premultiply(dummy.matrix);
          const fCol = new THREE.Color(palette[(fl + i) % palette.length]);
          const pR = uR * 0.44;
          for (let p = 0; p < 4; p++) {
            const pg2 = new THREE.BufferGeometry();
            pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
              0, 0, 0, -pR * 0.36, pR * 0.15, pR * 0.52, 0, pR * 0.22, pR, pR * 0.36, pR * 0.15, pR * 0.52,
            ]), 3));
            pg2.setIndex([0, 1, 2, 0, 2, 3]);
            pg2.rotateY((p / 4) * Math.PI * 2 + fl * 0.3);
            pg2.applyMatrix4(fm);
            pg2.computeVertexNormals();
            const ca = new Float32Array(12);
            for (let v = 0; v < 4; v++) {
              ca[v * 3] = fCol.r;
              ca[v * 3 + 1] = fCol.g;
              ca[v * 3 + 2] = fCol.b;
            }
            pg2.setAttribute('color', new THREE.BufferAttribute(ca, 3));
            blossomParts.push(pg2);
          }
        }
      } else {
        const rRad = 0.088;
        const cOut = new THREE.Color(palette[i % palette.length]);
        const cIn = new THREE.Color(palette[(i + 1) % palette.length]);
        for (let k = 0; k < 5; k++) {
          [
            [rRad, rRad * 0.84, rRad * 0.36, 0.24, (k / 5) * Math.PI * 2, 0.0, cOut],
            [rRad * 0.68, rRad * 0.62, rRad * 0.32, 0.58, (k / 5) * Math.PI * 2 + 0.62, rRad * 0.10, cIn],
          ].forEach(([pl, pw, cy, tl, yw, ly, col]) => {
            const pg2 = new THREE.BufferGeometry();
            pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
              0, 0, 0, -pw * 0.48, cy * 0.55, pl * 0.45, 0, cy * 0.25, pl * 0.5, pw * 0.48, cy * 0.55, pl * 0.45,
              -pw * 0.36, cy * 0.90, pl * 0.88, 0, cy * 0.78, pl, pw * 0.36, cy * 0.90, pl * 0.88,
            ]), 3));
            pg2.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3]);
            pg2.rotateX(-tl);
            pg2.translate(0, ly, 0);
            pg2.rotateY(yw);
            pg2.applyMatrix4(dummy.matrix);
            pg2.computeVertexNormals();
            const ca = new Float32Array(21);
            for (let v = 0; v < 7; v++) {
              ca[v * 3] = col.r;
              ca[v * 3 + 1] = col.g;
              ca[v * 3 + 2] = col.b;
            }
            pg2.setAttribute('color', new THREE.BufferAttribute(ca, 3));
            blossomParts.push(pg2);
          });
        }
        const core = new THREE.OctahedronGeometry(rRad * 0.22, 0);
        core.translate(0, rRad * 0.22, 0);
        core.applyMatrix4(dummy.matrix);
        tintPropGeo(core, 0xfef08a, 0.1);
        blossomParts.push(core);
      }
    }

    // 5 条紧密贴合花槽雪瓷前缘弧落的自然收尖 3D 常春藤叶脉蔓
    const ivyHexes = [0x295932, 0x3b7642, 0x4f8e4d, 0x629f58];
    for (let v = 0; v < 5; v++) {
      const vx = -0.50 + v * 0.25;
      const drop = 0.26 + (v % 2 === 0 ? 0.08 : 0.02);
      const swayX = (v % 2 === 0 ? 1 : -1) * 0.045;
      const vCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(vx, 0.045, 0.12),
        new THREE.Vector3(vx, 0.068, 0.294),
        new THREE.Vector3(vx + swayX, -drop * 0.34, 0.284),
        new THREE.Vector3(vx - swayX * 0.5, -drop * 0.70, 0.270),
        new THREE.Vector3(vx + swayX * 0.3, -drop, 0.260),
      ]);
      const tGeo = new THREE.TubeGeometry(vCurve, 10, 1.0, 5, false);
      const tPos = tGeo.attributes.position;
      const cPt = new THREE.Vector3();
      const vv = new THREE.Vector3();
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        vCurve.getPointAt(t, cPt);
        const r = THREE.MathUtils.lerp(0.0075, 0.0022, t);
        for (let j = 0; j <= 5; j++) {
          const idx = i * 6 + j;
          vv.fromBufferAttribute(tPos, idx).sub(cPt).multiplyScalar(r).add(cPt);
          tPos.setXYZ(idx, vv.x, vv.y, vv.z);
        }
      }
      tPos.needsUpdate = true;
      tGeo.computeVertexNormals();
      tintPropGeo(tGeo, 0x2e5930, 0.1);
      ivyParts.push(tGeo);

      for (let lf = 1; lf <= 8; lf++) {
        const lt = lf / 8.5;
        const lp = vCurve.getPointAt(lt);
        const side = lf % 2 === 0 ? 1 : -1;
        const fade = 1.0 - lt * 0.38;
        const leaf = makePropVeinedLeaf(0.078 * fade, 0.064 * fade, ivyHexes[(v + lf) % ivyHexes.length]);
        dummy.position.set(lp.x + side * 0.016, lp.y, lp.z + 0.012);
        dummy.rotation.set(0.62 + lt * 0.28, side * 0.56, side * 0.20);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        leaf.applyMatrix4(dummy.matrix);
        ivyParts.push(leaf);
      }
    }

    const blossomGeo = tracker.geo(mergePropBotanicalGeos(blossomParts));
    const blossomMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.58,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(blossomMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: isFrost ? 0xcbeeff : 0xffd2de,
        sssStrength: 0.30,
        cacheTag: 'props_trough_blossom',
      });
    }
    const blossomMesh = new THREE.Mesh(blossomGeo, blossomMat);
    blossomMesh.castShadow = true;

    const ivyGeo = tracker.geo(mergePropBotanicalGeos(ivyParts));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(ivyGeo, { x: 0, y: 0.0, z: 0.10 }, { upBias: 0.24, innerAO: 0.78, outerAO: 1.04 });
    }
    const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(ivyMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: 0x9ed88c,
        sssStrength: 0.26,
        cacheTag: 'props_trough_ivy',
      });
    }
    const ivyMesh = new THREE.Mesh(ivyGeo, ivyMat);
    swayTop.add(blossomMesh, ivyMesh);

    pg.add(
      base,
      rim,
      goldBand,
      soil,
      foliageBase,
      swayTop,
      H.createContactShadowDecal(tracker, { w: 1.62, d: 0.70, opacity: 0.38, shape: 'rect' })
    );
    foliageItems.push(foliageBase, {
      update(elapsed = 0, env = null) {
        const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
        swayTop.rotation.z = Math.sin(elapsed * 1.45 + seed * 0.6) * (0.010 + w * 0.020);
      },
    });
    group.add(pg);
  }

  addPorcelainPlanterTrough(-8.15, -5.45, 0.0, 'frostBloom', 'ivy', 81, 0.12);
  addPorcelainPlanterTrough(9.15, 2.58, -0.06, 'rose', 'ivy', 97, 0);
  addPorcelainPlanterTrough(-16.15, 2.58, 0.05, 'rose', 'ivy', 113, 0);

  // 东段商道补充生活小景（香料麻袋与精雕羊皮卷货箱）
  const eastCrateVignette = new THREE.Group();
  eastCrateVignette.position.set(15.35, 0, 2.52);
  eastCrateVignette.rotation.y = -0.18;
  const ecBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.44, 0.54)), walnutMat);
  ecBox.position.y = 0.22;
  ecBox.castShadow = true;
  const ecSack = new THREE.Mesh(sackGeo, burlapMat);
  ecSack.position.set(0.62, 0.0, 0.04);
  ecSack.scale.setScalar(1.05);
  const ecSpiceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: saffronPack.map,
    bumpMap: saffronPack.bumpMap,
    bumpScale: 0.036,
    color: 0xffffff,
    roughness: 0.92,
  }));
  const ecSpice = createOrganicPowderBed(0.24, 7.1, ecSpiceMat);
  ecSpice.position.set(0.62, 0.21, 0.04);
  const ecScroll = createDetailedScroll(0.42, 0.034, ribbonBlueMat);
  ecScroll.rotation.z = Math.PI * 0.5;
  ecScroll.position.set(0, 0.475, 0);
  eastCrateVignette.add(
    ecBox,
    ecSack,
    ecSpice,
    ecScroll,
    H.createContactShadowDecal(tracker, { w: 1.68, d: 0.88, opacity: 0.38, shape: 'oval' })
  );
  group.add(eastCrateVignette);

  /* ==========================================================================
   * 【六】克制干净的路面自然细碎石粒与喷泉边细瓣（彻底清零地上散乱硬白纸片与平贴红叶贴纸！）
   * ========================================================================== */
  const scatterSpecs = [
    // 沿南侧道牙石缝自然点缀的柔和淡灰细石粒
    { x: -8.6, z: 2.98, opts: { type: 'pebbles', count: 16, width: 9.2, depth: 0.36, scale: 0.66, color: 0x8a97ab, seed: 511 } },
    { x: 9.4, z: 2.98, opts: { type: 'pebbles', count: 16, width: 9.2, depth: 0.36, scale: 0.66, color: 0x8a97ab, seed: 513 } },
    // 星辉喷泉外缘极细微的轻盈花瓣
    { x: -4.15, z: -1.78, opts: { type: 'petals', count: 12, radius: 1.25, scale: 0.78, seed: 521 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【七】R8 完整保留 3 处贴合原著王都采买日常的克制轻小说 [E] 微交互
   * ========================================================================== */
  const fxState = {
    apothecaryTimer: 0,
    apothecaryTotal: 4.0,
    apothecaryIdx: 0,

    spiceTimer: 0,
    spiceTotal: 3.8,
    spiceIdx: 0,

    scrollTimer: 0,
    scrollTotal: 4.0,
    scrollIdx: 0,
  };

  const apothecaryLines = [
    '「三阶冰晶溶露，市价十二银币」。瓶壁透出干净的浅蓝色微光，纯度倒还扎实——至少比公爵府外头那几家专宰贵族的药铺实在多了。',
    '黄铜天平的指针晃了两下才停稳。右盘压着半钱重的星砂砝码，左盘那枚碎冰晶在晨光里折射出细碎蓝斑，拿来校对基础魔导具正合手。',
    '木盒里整整齐齐码着五枚铜砝码，边角已被掌柜摸得发亮。做正经生意的摊主通常会在秤盘底下擦得很干净，这家大概可以记进采买清单里。',
    '紫罗兰色的安神剂闻着带一点冷松香。若是装两小瓶带回圣阿斯拉宿舍，夜里看书困了滴在手帕上……算了，还是早点睡觉比较划算。',
  ];

  const spiceLines = [
    '编织藤筐里堆满细碎的极北苍晶与番红花丝，晨风里飘来一阵淡淡辛香。木雕价牌刻得方方正正，摊主倒是讲究人。',
    '最靠边那筐浅蓝色的干叶标着「北境霜薄荷」。凑近一闻，凉意顺着鼻尖直冲脑门——用来配热红茶或者醒神点心，比学院的苦药水讨喜多了。',
    '小金属勺斜倚在番红花与碎晶之间，掌柜给路过的女仆舀了一小撮试香。……悄悄买半袋霜薄荷寄回威斯特利亚，厨房大概会高兴吧。',
    '桌布角熨得服服帖帖，麻袋口卷得很仔细，生怕清晨的水汽打湿干花。王都的早市总是这样，还没到正午便飘满暖香。',
  ];

  const scrollLines = [
    '摊桌上摊着一份刚盖过火漆的《王都魔导材料旬报》，冰系导魔银丝的价格比上月回落了两成。抄在随身笔记里，往后采购省得被人糊弄。',
    '卷轴架里束着蓝红丝带的羊皮卷码得齐齐整整，大多是基础法阵抄本与防潮符纸。比起学院藏书馆那些大部头，市集上的实用笔记反而更接地气。',
    '翻开压在最上头的烫金精装图鉴，书页间夹着红绸书签，页边密密麻麻记着各家工坊的成色评语——前一位翻书的客人，多半也是个精打细算的行家。',
    '东边石柱旁立着王都中央商会核准的行情立牌。逛完市场顺路去东头圣阿斯拉正门看看，时间应当刚好。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    // 永久隐藏悬浮八面体菱晶，且默认隐匿地环（仅玩家靠近 < 2.6m 才柔和淡入！）
    const ring = m.group && m.group.children && m.group.children[0];
    const gem = m.group && m.group.children && m.group.children[1];
    if (gem) {
      gem.visible = false;
      if (gem.material) gem.material.opacity = 0;
    }
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, x, z });
  }
  addPropMarker(2.32, -1.08, 0x7dd3fc);
  addPropMarker(-2.45, 1.55, 0xf59e0b);
  addPropMarker(2.36, 1.62, 0xe5c16b);

  const interactables = [
    {
      id: 'market_potion_scale',
      label: '端详魔晶药剂瓶架与黄铜天平秤',
      prompt: '按 [E] 细看魔晶试剂瓶与黄铜天平秤',
      x: 2.32,
      z: -1.08,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.apothecaryTimer = fxState.apothecaryTotal;
        if (typeof playSfx === 'function') playSfx('crystal');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: 2.25, y: 1.55, z: -1.88 });
        }
        const msg = apothecaryLines[fxState.apothecaryIdx % apothecaryLines.length];
        fxState.apothecaryIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_exotic_spices',
      label: '细闻异域香料编织筐',
      prompt: '按 [E] 俯身细看魔导碎晶与异域香料篮',
      x: -2.45,
      z: 1.55,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.spiceTimer = fxState.spiceTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfbbf24, intensity: 3.4, x: -2.48, y: 1.15, z: 2.22 });
        }
        const msg = spiceLines[fxState.spiceIdx % spiceLines.length];
        fxState.spiceIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'market_scroll_ledger',
      label: '翻阅羊皮卷轴与魔导材料名录',
      prompt: '按 [E] 翻看束带羊皮卷轴与精装魔导图鉴',
      x: 2.36,
      z: 1.62,
      radius: 1.65,
      onInteract(api) {
        const { notify, playSfx, triggerAtmospherePulse } = api || {};
        fxState.scrollTimer = fxState.scrollTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.36, y: 1.35, z: 2.46 });
        }
        const msg = scrollLines[fxState.scrollIdx % scrollLines.length];
        fxState.scrollIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【八】零 GC 每帧动态更新与资源清理
   * ========================================================================== */
  const flutterEnv = {
    windStrength: 0.3,
    rainIntensity: 0,
    duskFactor: 0,
    nightFactor: 0,
    sunFactor: 0,
    fogDensity: 0,
    lightningFlash: 0,
  };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    let apoBoost = 0;
    if (fxState.apothecaryTimer > 0) {
      fxState.apothecaryTimer = Math.max(0, fxState.apothecaryTimer - safeDt);
      apoBoost = Math.sin((1 - fxState.apothecaryTimer / fxState.apothecaryTotal) * Math.PI);
    }
    let spiceBoost = 0;
    if (fxState.spiceTimer > 0) {
      fxState.spiceTimer = Math.max(0, fxState.spiceTimer - safeDt);
      spiceBoost = Math.sin((1 - fxState.spiceTimer / fxState.spiceTotal) * Math.PI);
    }
    let scrollBoost = 0;
    if (fxState.scrollTimer > 0) {
      fxState.scrollTimer = Math.max(0, fxState.scrollTimer - safeDt);
      scrollBoost = Math.sin((1 - fxState.scrollTimer / fxState.scrollTotal) * Math.PI);
    }

    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(rainBaseRough[i], rainBaseRough[i] * 0.46, rain);
    }

    const scaleTilt = Math.sin(elapsed * 1.45) * (0.045 + wind * 0.04)
      + Math.sin(elapsed * 6.4) * 0.16 * apoBoost;
    scaleBeamPivot.rotation.z = scaleTilt;
    for (let i = 0; i < scalePanGroups.length; i++) {
      scalePanGroups[i].rotation.z = -scaleTilt;
    }

    const nightWarm = 0.24 + dusk * 0.66 + night * 1.02;
    for (let i = 0; i < elixirVialMats.length; i++) {
      const ev = elixirVialMats[i];
      ev.mat.emissiveIntensity = 0.48 + nightWarm * 0.56 + apoBoost * 1.15
        + 0.14 * Math.sin(elapsed * 2.8 + ev.phase);
    }

    for (let i = 0; i < priceTagPivots.length; i++) {
      const tp = priceTagPivots[i];
      tp.pivot.rotation.z = Math.sin(elapsed * 5.5 + tp.phase) * 0.03 * spiceBoost;
    }
    ledgerMat.emissiveIntensity = 0.08 + nightWarm * 0.16 + scrollBoost * 0.50;
    plaqueMat.emissiveIntensity = 0.07 + nightWarm * 0.14 + scrollBoost * 0.40;
    if (scrollSignMat) {
      const isDay = dusk < 0.2 && night < 0.2;
      scrollSignMat.emissiveIntensity = (isDay ? 0.0 : (dusk * 0.14 + night * 0.24)) + scrollBoost * 0.22;
    }

    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.52,
        (0.10 + nightWarm * 0.16 + rain * 0.10) * breath
      );
    }

    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (apoBoost > 0.05 || spiceBoost > 0.05 || scrollBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    flutterEnv.rainIntensity = rain;
    flutterEnv.duskFactor = dusk;
    flutterEnv.nightFactor = night;
    flutterEnv.sunFactor = safeEnv.sunFactor || 0;
    flutterEnv.fogDensity = safeEnv.fogDensity || 0;
    flutterEnv.lightningFlash = safeEnv.lightningFlash || 0;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.2;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed);
      const ring = im.marker.group && im.marker.group.children && im.marker.group.children[0];
      const gem = im.marker.group && im.marker.group.children && im.marker.group.children[1];
      if (gem) {
        gem.visible = false;
        if (gem.material) gem.material.opacity = 0;
      }
      if (ring) {
        const dist = Math.hypot(pX - im.x, pZ - im.z);
        const t = THREE.MathUtils.clamp((2.6 - dist) / 1.15, 0.0, 1.0);
        const fade = t * t * (3.0 - 2.0 * t);
        ring.visible = fade > 0.004;
        if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
          ring.material.uniforms.uOpacity.value *= fade;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    elixirVialMats.length = 0;
    priceTagPivots.length = 0;
    carvedLanterns.length = 0;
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
