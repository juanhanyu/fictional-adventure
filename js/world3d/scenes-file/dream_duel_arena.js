(function(global){
'use strict';
/**
 * dream_duel_arena.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场（Ultra-Detailed HD-2D 3D 场景）
 *
 * 五阶段匠心打磨：
 * 1. 精制：直径 34.4 星雪镜面浮空擂台、倒锥水晶基底与棱刺、3 道巨型香槟金/冰青复合星轨光环、
 *          8 根悬浮断柱水晶碑、正后方宏伟「记忆晶门」、4 处连通出口地标精准落位。
 * 2. 再精细化：4 套专属高精度 CanvasTexture（星辰魔导法阵、星轨金属刻度、冰纹雪瓷大理石、
 *              浑天罗马星盘）、断柱星光连弧、240 枚 InstancedMesh 旋转冰屑 + 320 颗螺旋星尘光流、
 *              前景微景深悬浮星镜碎片。
 * 3. 高质量化：4 套自定义 GLSL ShaderMaterial（星雪镜面玩家足迹涟漪、三层银河星云云海、
 *              记忆晶门旋转星漩、宿敌全息扫描菲涅尔与冲天属性光柱）、全昼夜与五天气华丽响应、
 *              严格控制点光源数量（5 盏）并 100% 纳入 tracker 清理。
 * 4. 创意化：宿敌幻影投影台（贝阿特丽丝/爱丽丝/诺艾儿/艾诺 4 套独立全息轮廓+武器阵+重塑动画）、
 *            慢镜缩圈·星霜极限共振（3 道巨环平滑缩圈燃烧 + 6 道实时 3D 冰蓝雷电弧劈啪跃动）、
 *            星轨时流仪 4 档流速翻转与凝滞、星镜边界凝望全场波纹与独白、记忆残响星碑和鸣。
 * 5. 检查：零外部依赖标准 ES Module，完整语法与接口核验。
 */

const SCENE_META = {
  id: 'dream_duel_arena',
  walkBounds: { minX: -15.5, maxX: 15.5, minZ: -2.15, maxZ: 2.9 },
  camera: { height: 5.0, dist: 16.8, fov: 41, lookY: 3.35, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['宿敌幻影投影台', '慢镜缩圈·星霜极限共振'],
};

/* ============================================================================
 * 专属程序化 CanvasTexture 生成器（均通过 tracker.tex() 托管释放）
 * ============================================================================ */

/** 1. 星雪擂台同心魔法几何刻度与八芒霜星法阵（2048×2048 超清抗锯齿，去中心纯白粗圈） */
function createArenaRuneTexture(THREE, tracker) {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 外中圈精锐香槟金与细冰蓝星轨圆（彻底取消中心粗白同心圆，中心区极轻柔留白衬托主角）
  const rings = [
    { r: 966, w: 4.5, col: 'rgba(229, 193, 107, 0.86)' },
    { r: 944, w: 1.8, col: 'rgba(103, 212, 248, 0.62)' },
    { r: 906, w: 2.2, col: 'rgba(218, 180, 96, 0.72)' },
    { r: 836, w: 2.6, col: 'rgba(125, 211, 252, 0.64)' },
    { r: 742, w: 1.8, col: 'rgba(229, 193, 107, 0.54)' },
    { r: 618, w: 2.2, col: 'rgba(96, 186, 242, 0.52)' },
    { r: 472, w: 1.5, col: 'rgba(229, 193, 107, 0.42)' },
    // 中心人物站立区仅保留极纤细微弱的暗金经纬丝，彻底杜绝“出生白圈”
    { r: 326, w: 1.2, col: 'rgba(125, 211, 252, 0.24)' },
    { r: 214, w: 1.0, col: 'rgba(229, 193, 107, 0.22)' },
  ];
  rings.forEach(({ r, w, col }) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  });

  // 144 等分精密浑天星辰游标标尺刻度 + 12 宫精细星徽与罗马序数
  const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 144; i++) {
    const a = (i / 144) * Math.PI * 2;
    const isMajor = i % 12 === 0;
    const isMid = i % 6 === 0;
    const isSub = i % 3 === 0;
    const r0 = isMajor ? 842 : isMid ? 872 : isSub ? 892 : 914;
    const r1 = 944;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.strokeStyle = isMajor
      ? 'rgba(235, 198, 114, 0.88)'
      : isMid
        ? 'rgba(125, 211, 252, 0.56)'
        : 'rgba(147, 197, 253, 0.34)';
    ctx.lineWidth = isMajor ? 3.2 : isMid ? 1.8 : 1.0;
    ctx.stroke();

    if (isMajor) {
      const idx12 = Math.floor(i / 12);
      // 精细十二方位双层菱形香槟金星徽
      const rx = cx + Math.cos(a) * 788;
      const ry = cy + Math.sin(a) * 788;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-24, 0);
      ctx.lineTo(0, -11);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(235, 198, 114, 0.86)';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-11, 0);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.fill();
      ctx.restore();

      // 十二宫纯几何香槟金菱星刻符（零罗马数字与文字）
      const tx = cx + Math.cos(a + Math.PI / 12) * 874;
      const ty = cy + Math.sin(a + Math.PI / 12) * 874;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(a + Math.PI / 12 + Math.PI * 0.5);
      ctx.fillStyle = idx12 % 3 === 0 ? 'rgba(244, 215, 142, 0.86)' : 'rgba(235, 198, 114, 0.72)';
      ctx.beginPath();
      if (idx12 % 3 === 0) {
        for (let p = 0; p < 8; p++) {
          const sa = (p / 8) * Math.PI * 2 - Math.PI * 0.5;
          const sr = p % 2 === 0 ? 12 : 4.5;
          if (p === 0) ctx.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
          else ctx.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
        }
      } else {
        ctx.moveTo(0, -10);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-6, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 双层交错正八边形与十六角霜星精细几何（外中区清晰刻画）
  for (let pass = 0; pass < 2; pass++) {
    const rad = pass === 0 ? 738 : 614;
    const rot = pass === 0 ? 0 : Math.PI / 8;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = rot + (i / 8) * Math.PI * 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pass === 0 ? 'rgba(96, 186, 242, 0.44)' : 'rgba(229, 193, 107, 0.50)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // 外环八处精致六瓣冰晶雪花纹章（位于 r = 678 环带，抗锯齿纤锐）
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const sx = cx + Math.cos(a) * 678;
    const sy = cy + Math.sin(a) * 678;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
    ctx.lineWidth = 1.6;
    for (let arm = 0; arm < 6; arm++) {
      const aa = (arm / 6) * Math.PI * 2;
      const ex = Math.cos(aa) * 28;
      const ey = Math.sin(aa) * 28;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      // 雪晶侧枝
      const bx = Math.cos(aa) * 17;
      const by = Math.sin(aa) * 17;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(aa + 0.65) * 9, by + Math.sin(aa + 0.65) * 9);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(aa - 0.65) * 9, by + Math.sin(aa - 0.65) * 9);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.56)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 优雅细锐的中圈八芒星霜轨（低饱和香槟金+清透冰蓝，不糊白）
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 468 : 326;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 中外环精细雪晶符文短弧段（72 段星历符文）
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const rA = 516 + (i % 3) * 24;
    ctx.beginPath();
    ctx.arc(cx, cy, rA, a, a + 0.044);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(96, 192, 248, 0.48)' : 'rgba(229, 193, 107, 0.44)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // 四向演武星象经纬细基线（仅延伸至中环，留出中心洁净镜面）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isCard = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (isCard ? 330 : 474), cy + Math.sin(a) * (isCard ? 330 : 474));
    ctx.lineTo(cx + Math.cos(a) * 944, cy + Math.sin(a) * 944);
    ctx.strokeStyle = isCard ? 'rgba(229, 193, 107, 0.32)' : 'rgba(125, 211, 252, 0.24)';
    ctx.lineWidth = isCard ? 1.6 : 1.1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tracker.tex(tex);
}

/** 1b. 双圣坛凹陷雕刻香槟金星轨圆盘纹理（512×512，告别纯蓝贴纸平面） */
function createAltarStarDialTexture(THREE, tracker, accentHex = '#7dd3fc') {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s * 0.5;
  const cy = s * 0.5;

  // 凹陷深靛蓝宝石底盘（外缘暗凹AO、内层冰晶微光）
  const bg = ctx.createRadialGradient(cx, cy, 16, cx, cy, 250);
  bg.addColorStop(0.0, '#13316e');
  bg.addColorStop(0.45, '#0c2052');
  bg.addColorStop(0.84, '#071438');
  bg.addColorStop(0.95, '#040a1f');
  bg.addColorStop(1.0, '#c8a252');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 252, 0, Math.PI * 2);
  ctx.fill();

  // 凹槽同心香槟金浮雕环与冰晶细轨
  [234, 210, 174, 134, 86, 42].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(238, 202, 118, 0.88)' : accentHex;
    ctx.lineWidth = idx === 0 ? 4.5 : idx === 2 ? 2.4 : 1.5;
    ctx.stroke();
  });

  // 48 等分雕刻星历游标刻度
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const maj = i % 4 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (maj ? 176 : 194), cy + Math.sin(a) * (maj ? 176 : 194));
    ctx.lineTo(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210);
    ctx.strokeStyle = maj ? 'rgba(244, 215, 142, 0.92)' : 'rgba(147, 197, 253, 0.52)';
    ctx.lineWidth = maj ? 2.4 : 1.1;
    ctx.stroke();
  }

  // 精细八芒星轨雕刻花纹
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 132 : 66;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(238, 202, 118, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // 交错冰裂折射微丝
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.15;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    ctx.lineTo(cx + Math.cos(a + 0.18) * 112, cy + Math.sin(a + 0.18) * 112);
    ctx.lineTo(cx + Math.cos(a - 0.08) * 168, cy + Math.sin(a - 0.08) * 168);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tracker.tex(tex);
}

/** 1c. 深蓝 -> 冰晶青渐变多面裂纹冰晶程序化贴图组（绝对零 transmission，控曝宝石质感） */
function createCrackedIceCrystalTextures(THREE, tracker, {
  bottomHex = '#0a225c',
  midHex = '#1452d4',
  upperHex = '#38bdf8',
  tipHex = '#b8e8ff',
  crackHex = '#9ae6ff',
  seed = 101,
} = {}) {
  const s = 512;
  const mapC = document.createElement('canvas');
  mapC.width = s;
  mapC.height = s;
  const ctx = mapC.getContext('2d');

  // 垂直深蓝 -> 皇家蓝 -> 冰晶青宝石渐变（绝不发白塑料）
  const grad = ctx.createLinearGradient(0, s, 0, 0);
  grad.addColorStop(0.0, bottomHex);
  grad.addColorStop(0.38, midHex);
  grad.addColorStop(0.76, upperHex);
  grad.addColorStop(1.0, tipHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  const emC = document.createElement('canvas');
  emC.width = s;
  emC.height = s;
  const ectx = emC.getContext('2d');
  const eGrad = ectx.createLinearGradient(0, s, 0, 0);
  eGrad.addColorStop(0.0, '#07173f');
  eGrad.addColorStop(0.42, '#103b9c');
  eGrad.addColorStop(0.82, '#228be6');
  eGrad.addColorStop(1.0, '#5ec8f5');
  ectx.fillStyle = eGrad;
  ectx.fillRect(0, 0, s, s);

  let sd = seed * 997 + 13;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };

  // 内部切面晶体暗带（模拟深邃折射腔体层次）
  for (let i = 0; i < 16; i++) {
    const x0 = rnd() * s;
    const y0 = rnd() * s;
    const w = 36 + rnd() * 90;
    const h = 80 + rnd() * 160;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(6, 18, 52, 0.24)' : 'rgba(130, 224, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + w * 0.65, y0 + h * 0.35);
    ctx.lineTo(x0 + w * 0.15, y0 + h);
    ctx.lineTo(x0 - w * 0.45, y0 + h * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  // 清晰锐利的多分支冰晶裂纹脉络（同时写入漫反射与自发光）
  for (let i = 0; i < 28; i++) {
    let x = rnd() * s;
    let y = rnd() * s;
    const segs = 4 + Math.floor(rnd() * 5);
    ctx.beginPath();
    ectx.beginPath();
    ctx.moveTo(x, y);
    ectx.moveTo(x, y);
    for (let k = 0; k < segs; k++) {
      x += (rnd() - 0.5) * 92;
      y += (rnd() - 0.62) * 86;
      ctx.lineTo(x, y);
      ectx.lineTo(x, y);
    }
    const bright = rnd() > 0.45;
    ctx.strokeStyle = bright ? crackHex : 'rgba(6, 16, 44, 0.55)';
    ctx.lineWidth = bright ? 1.4 + rnd() * 1.4 : 1.6 + rnd() * 1.2;
    ctx.stroke();
    ectx.strokeStyle = bright ? 'rgba(136, 224, 255, 0.72)' : 'rgba(12, 34, 88, 0.32)';
    ectx.lineWidth = bright ? 1.6 : 1.0;
    ectx.stroke();
  }

  const mapTex = new THREE.CanvasTexture(mapC);
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;

  const emTex = new THREE.CanvasTexture(emC);
  emTex.wrapS = THREE.RepeatWrapping;
  emTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) emTex.colorSpace = THREE.SRGBColorSpace;
  emTex.anisotropy = 4;

  return { map: tracker.tex(mapTex), emissiveMap: tracker.tex(emTex) };
}

/** 1d. 记忆残响星碑高清浮雕铭文与星象碑面纹理（512×1024，原神/枫丹风异世界花体星碑铭刻，零拉丁字母数字） */
function createMemorySteleInscriptionTexture(THREE, tracker, H) {
  const w = 512;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const cx = w * 0.5;

  // 深皇家蓝圣殿碑龛底色
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102966');
  bg.addColorStop(0.45, '#0c2052');
  bg.addColorStop(1.0, '#071336');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 哥特尖拱双层鎏金铭框
  const drawArch = (inset, stroke, lw) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(inset, h - inset);
    ctx.lineTo(inset, h * 0.34);
    ctx.quadraticCurveTo(inset + 12, inset + 120, cx, inset + 18);
    ctx.quadraticCurveTo(w - inset - 12, inset + 120, w - inset, h * 0.34);
    ctx.lineTo(w - inset, h - inset);
    ctx.closePath();
    ctx.stroke();
  };
  drawArch(22, 'rgba(244, 215, 142, 0.90)', 4.5);
  drawArch(38, 'rgba(125, 211, 252, 0.56)', 2.0);

  // 上部维斯特利亚八芒霜星与星月徽记
  ctx.save();
  ctx.translate(cx, 255);
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.88)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 58 : 38) : 15;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#f4d78e';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();

  // 中部《原神》提瓦特/枫丹风异世界花体星碑铭文（香槟金 + 冰青微光，零拉丁字母与数字）
  const drawStarIcon = (sx, sy, rOut, rIn, col) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };

  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 76, 386, w - 152, 420, {
      size: 20,
      lineHeight: 54,
      lines: 6,
      color: 'rgba(224, 242, 254, 0.90)',
      titleColor: 'rgba(246, 224, 162, 0.96)',
      accentColor: '#f4d78e',
      align: 'center',
      seed: 5101,
      withHeader: true,
      withDivider: true,
      glowColor: 'rgba(125, 211, 252, 0.45)',
    });
  } else {
    drawStarIcon(cx, 404, 16, 6, 'rgba(186, 230, 253, 0.92)');
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(92, 444);
    ctx.lineTo(w - 92, 444);
    ctx.stroke();
  }

  // 底部对称霜花星环印（零罗马数字）
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.82)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, 885, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.56)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, 885, 42, 0, Math.PI * 2);
  ctx.stroke();
  drawStarIcon(cx, 885, 28, 10, 'rgba(244, 215, 142, 0.90)');

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tracker.tex(tex);
}

/** 1e. 希尔维亚双靴接触 AO 阴影双层纹理（外层柔和羽化 + 内层双靴深冰蓝/靛灰暗核） */
function createPlayerBootShadowTextures(THREE, tracker) {
  const mkTex = (drawFn) => {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, s, s);
    drawFn(ctx, s);
    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tracker.tex(tex);
  };

  // 外层羽化柔影（深冰蓝/靛灰自然衰减至边缘 0）
  const outerTex = mkTex((ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;
    const g = ctx.createRadialGradient(cx, cy, s * 0.04, cx, cy, s * 0.48);
    g.addColorStop(0.0, 'rgba(6, 14, 34, 0.94)');
    g.addColorStop(0.36, 'rgba(8, 18, 42, 0.66)');
    g.addColorStop(0.68, 'rgba(12, 24, 54, 0.24)');
    g.addColorStop(0.90, 'rgba(12, 24, 54, 0.04)');
    g.addColorStop(1.0, 'rgba(12, 24, 54, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  // 内层双靴紧凑接触 AO 核（左右靴印中心加重 + 中间轻柔桥接）
  const coreTex = mkTex((ctx, s) => {
    const spots = [
      { x: s * 0.37, y: s * 0.52, rx: s * 0.21, ry: s * 0.26, a: 1.0 },
      { x: s * 0.63, y: s * 0.52, rx: s * 0.21, ry: s * 0.26, a: 1.0 },
      { x: s * 0.50, y: s * 0.51, rx: s * 0.34, ry: s * 0.24, a: 0.78 },
    ];
    for (const sp of spots) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.scale(sp.rx, sp.ry);
      const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
      g.addColorStop(0.0, `rgba(4, 10, 26, ${sp.a})`);
      g.addColorStop(0.45, `rgba(7, 16, 38, ${(sp.a * 0.68).toFixed(2)})`);
      g.addColorStop(0.80, `rgba(10, 22, 48, ${(sp.a * 0.18).toFixed(2)})`);
      g.addColorStop(1.0, 'rgba(10, 22, 48, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  return { outerTex, coreTex };
}

/** 2. 巨型星轨光环香槟金/冰青刻度纹理（1024×128 无缝平铺） */
function createOrbitalTrackTexture(THREE, tracker, accentHex = '#f5d07a', glowHex = '#67e8f9') {
  const w = 1024;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // 金属丝绸渐变底
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.18, accentHex);
  grad.addColorStop(0.5, '#fffbeb');
  grad.addColorStop(0.82, accentHex);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 中心魔导发光滑轨
  ctx.fillStyle = glowHex;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(0, h * 0.46, w, h * 0.08);
  ctx.globalAlpha = 1.0;

  // 精细游标刻度与星钻镂空
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * w;
    const major = i % 4 === 0;
    ctx.fillStyle = major ? '#ffffff' : 'rgba(15, 23, 42, 0.58)';
    ctx.fillRect(x, major ? 12 : 24, major ? 4 : 2, major ? 26 : 14);
    ctx.fillRect(x, major ? h - 38 : h - 38, major ? 4 : 2, major ? 26 : 14);
    if (major) {
      ctx.save();
      ctx.translate(x + 16, h * 0.5);
      ctx.rotate(Math.PI * 0.25);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/** 3. 纯净雪瓷卡拉拉冰脉大理石纹理（512×512，纯自然矿物云纹与细腻冰脉，零竖条纹） */
function createFrostMarbleTexture(THREE, tracker) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  // 温润雪瓷冰白基底
  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0.0, '#f6faff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#e4effb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 柔和自然卡拉拉云雾石肌理（极淡柔雾过渡，绝无规则条栅）
  for (let i = 0; i < 18; i++) {
    const cx = rnd() * s;
    const cy = rnd() * s;
    const rad = 58 + rnd() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(196, 218, 244, 0.16)');
    g.addColorStop(1, 'rgba(236, 244, 252, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细腻斜向分叉卡拉拉冰蓝银灰与淡香槟金石脉
  for (let i = 0; i < 22; i++) {
    const isGold = i % 6 === 0;
    let x = rnd() * s;
    let y = rnd() * s * 0.35;
    const dir = rnd() > 0.5 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < s + 30) {
      y += 18 + rnd() * 26;
      x += dir * (8 + rnd() * 18) + (rnd() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.13)'
      : 'rgba(138, 170, 212, 0.14)';
    ctx.lineWidth = isGold ? 0.9 + rnd() * 1.1 : 1.0 + rnd() * 2.0;
    ctx.stroke();

    // 淡柔伴生次石脉
    ctx.strokeStyle = isGold
      ? 'rgba(244, 215, 142, 0.07)'
      : 'rgba(176, 202, 232, 0.09)';
    ctx.lineWidth = 4.2 + rnd() * 3.0;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/** 3b. 圣殿冰瓷大理石方砖 PBR 纹理套组（512×512 纯 TypedArray：漫反射 + 高频 Sobel 法线 + 精准磨砂/丝缎粗糙度） */
function createArenaMarbleSlabPbrSet(THREE, tracker, {
  size = 512,
  cols = 4,
  rows = 4,
  baseRgb = [234, 242, 252],
  veinRgb = [132, 166, 212],
  goldVeinRgb = [226, 194, 118],
  groutRgb = [92, 114, 152],
  repeatX = 3,
  repeatY = 3,
  seed = 3109,
  normalStrength = 3.9,
} = {}) {
  const w = size;
  const h = size;
  const diffData = new Uint8Array(w * h * 4);
  const roughData = new Uint8Array(w * h * 4);
  const heightBuf = new Float32Array(w * h);

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2 = (ix, iy, sd) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const tNoise = (u, v, px, py, sd) => {
    const x = ((u % 1) + 1) % 1 * px;
    const y = ((v % 1) + 1) % 1 * py;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = (x0 + 1) % px;
    const y1 = (y0 + 1) % py;
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return (hash2(x0, y0, sd) + (hash2(x1, y0, sd) - hash2(x0, y0, sd)) * sx) * (1 - sy)
         + (hash2(x0, y1, sd) + (hash2(x1, y1, sd) - hash2(x0, y1, sd)) * sx) * sy;
  };
  const tFbm = (u, v, px, py, sd) => {
    let sum = 0;
    let amp = 0.54;
    let norm = 0;
    for (let o = 0; o < 3; o++) {
      sum += tNoise(u, v, px << o, py << o, sd + o * 73) * amp;
      norm += amp;
      amp *= 0.48;
    }
    return sum / norm;
  };

  // 每块方砖独立的随机明暗微差、微倾角与丝缎抛光度
  const total = cols * rows;
  const tileLum = new Float32Array(total);
  const tileCool = new Float32Array(total);
  const tileElev = new Float32Array(total);
  const tileTiltX = new Float32Array(total);
  const tileTiltY = new Float32Array(total);
  const tilePolish = new Float32Array(total);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bi = r * cols + c;
      const h1 = hash2(c * 7 + 3, r * 11 + 5, seed + 17);
      const h2 = hash2(c * 13 + 7, r * 17 + 11, seed + 43);
      const h3 = hash2(c * 19 + 13, r * 23 + 17, seed + 79);
      const h4 = hash2(c * 29 + 19, r * 31 + 23, seed + 113);
      const h5 = hash2(c * 37 + 29, r * 41 + 31, seed + 157);
      const h6 = hash2(c * 43 + 37, r * 47 + 41, seed + 193);
      tileLum[bi] = 0.945 + h1 * 0.11 + (((r + c) & 1) ? 0.016 : -0.016);
      tileCool[bi] = (h2 - 0.5) * 9.0;
      tileElev[bi] = (h3 - 0.5) * 0.068;
      tileTiltX[bi] = (h4 - 0.5) * 0.095;
      tileTiltY[bi] = (h5 - 0.5) * 0.095;
      tilePolish[bi] = h6;
    }
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF) % rows;
    const fy = rowF - Math.floor(rowF);
    const stagger = (rowIdx & 1) * 0.5;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const colF = (u * cols + stagger) % cols;
      const colIdx = Math.floor(colF);
      const fx = colF - colIdx;
      const bi = rowIdx * cols + colIdx;

      // 精雕圆角倒角大理石方砖距离场 + 微细切边肌理
      const distX = Math.min(fx, 1.0 - fx);
      const distY = Math.min(fy, 1.0 - fy);
      const cR = 0.036;
      const cxC = cR - distX;
      const cyC = cR - distY;
      const edgeDist = (cxC > 0 && cyC > 0) ? (cR - Math.hypot(cxC, cyC)) : Math.min(distX, distY);

      const edgeMicro = (tNoise(u, v, 48, 48, seed + 241) - 0.5) * 0.008;
      const groutHalf = 0.022 + edgeMicro * 0.45;
      const bevelW = 0.048;
      const slabMask = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
      const bevelCurve = Math.sqrt(slabMask);
      const creviceAO = smoothstep(groutHalf * 0.35, groutHalf + bevelW * 2.1, edgeDist);

      // 卡拉拉雪瓷天然冰蓝/微金云纹 + 细腻矿物晶粒起伏
      const warpX = tFbm(u, v, 4, 4, seed + 307);
      const warpY = tFbm(u, v, 4, 4, seed + 359);
      const veinPhase = (u * 2.0 + v + (warpX * 1.4 + warpY * 1.05)) * Math.PI * 2.0;
      const veinRaw = 1.0 - Math.abs(Math.sin(veinPhase));
      const v2 = veinRaw * veinRaw;
      const primaryVein = v2 * v2 * v2 * v2;
      const fineRidge = tFbm(u + (warpX - 0.5) * 0.18, v + (warpY - 0.5) * 0.18, 12, 12, seed + 409);
      const secVein = Math.pow(clamp01((fineRidge - 0.56) * 2.4), 2.0);
      const goldVein = secVein * smoothstep(0.58, 0.80, warpY) * 0.45;
      const cloud = tFbm(u, v, 8, 8, seed + 467);
      const microGrain = tNoise(u, v, 64, 64, seed + 523);

      // 高度场：深凹哑光拼缝 vs 独立微倾角丝缎石面 + 天然冰脉浅凹
      const tiltOff = (fx - 0.5) * tileTiltX[bi] + (fy - 0.5) * tileTiltY[bi];
      const slabH = 0.74
        + tileElev[bi]
        + tiltOff
        + (cloud - 0.5) * 0.055
        + (microGrain - 0.5) * 0.028
        - primaryVein * 0.065
        - secVein * 0.042;
      const groutH = 0.10 + microGrain * 0.065;
      heightBuf[y * w + x] = clamp01(groutH + (slabH - groutH) * bevelCurve);

      // 漫反射：神圣雪瓷冰白（或皇家蓝）+ 单砖微明暗 + 倒角微亮边 + 深邃砖缝 AO
      const topLeftRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(fy, fx))) * slabMask;
      const botRightRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(1.0 - fy, 1.0 - fx))) * slabMask;
      const edgeCatch = topLeftRim * 9.5 - botRightRim * 9.0;
      const aoMul = 0.74 + creviceAO * 0.26;

      let sr = baseRgb[0] * tileLum[bi] - tileCool[bi] * 0.55 + (cloud - 0.5) * 14 + (microGrain - 0.5) * 6;
      let sg = baseRgb[1] * tileLum[bi] - tileCool[bi] * 0.15 + (cloud - 0.5) * 12 + (microGrain - 0.5) * 6;
      let sb = baseRgb[2] * tileLum[bi] + tileCool[bi] * 0.65 + (cloud - 0.5) * 10 + (microGrain - 0.5) * 6;

      const vMix = clamp01(primaryVein * 0.52 + secVein * 0.34);
      sr = sr * (1 - vMix) + veinRgb[0] * vMix;
      sg = sg * (1 - vMix) + veinRgb[1] * vMix;
      sb = sb * (1 - vMix) + veinRgb[2] * vMix;

      sr = (sr * (1 - goldVein) + goldVeinRgb[0] * goldVein + edgeCatch) * aoMul;
      sg = (sg * (1 - goldVein) + goldVeinRgb[1] * goldVein + edgeCatch) * aoMul;
      sb = (sb * (1 - goldVein) + goldVeinRgb[2] * goldVein + edgeCatch * 1.05) * aoMul;

      const mr = groutRgb[0] + (microGrain - 0.5) * 14;
      const mg = groutRgb[1] + (microGrain - 0.5) * 14;
      const mb = groutRgb[2] + (microGrain - 0.5) * 16;

      const idx = (y * w + x) * 4;
      diffData[idx] = Math.max(0, Math.min(255, Math.round(mr + (sr - mr) * slabMask)));
      diffData[idx + 1] = Math.max(0, Math.min(255, Math.round(mg + (sg - mg) * slabMask)));
      diffData[idx + 2] = Math.max(0, Math.min(255, Math.round(mb + (sb - mb) * slabMask)));
      diffData[idx + 3] = 255;

      // 精准哑光/丝缎粗糙度对比（配合 material.roughness = 1.0，彻底杜绝塑料感）：
      //   砖缝严格哑光 0.91~0.96 | 倒角/天然石脉微磨砂 0.62~0.82 | 哑光丝缎大理石砖心 0.38~0.58
      const bevelMatte = (1.0 - creviceAO) * 0.24;
      let stoneRgh = 0.40
        + (1.0 - tilePolish[bi]) * 0.11
        + (1.0 - cloud) * 0.085
        + (microGrain - 0.5) * 0.075
        + primaryVein * 0.20
        + secVein * 0.14
        + bevelMatte;
      stoneRgh = Math.max(0.36, Math.min(0.84, stoneRgh));
      const groutRgh = Math.max(0.91, Math.min(0.96, 0.935 + (1.0 - microGrain) * 0.025));
      const rByte = Math.max(88, Math.min(248, Math.round((groutRgh + (stoneRgh - groutRgh) * slabMask) * 255)));
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }

  // 高频 Sobel 法线生成
  const normData = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const gx = (heightBuf[ym * w + xp] + 2 * heightBuf[y * w + xp] + heightBuf[yp * w + xp])
               - (heightBuf[ym * w + xm] + 2 * heightBuf[y * w + xm] + heightBuf[yp * w + xm]);
      const gy = (heightBuf[yp * w + xm] + 2 * heightBuf[yp * w + x] + heightBuf[yp * w + xp])
               - (heightBuf[ym * w + xm] + 2 * heightBuf[ym * w + x] + heightBuf[ym * w + xp]);
      let nx = -gx * normalStrength;
      let ny = -gy * normalStrength;
      let nz = 1.0;
      const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
      nx *= inv; ny *= inv; nz *= inv;
      const idx = (y * w + x) * 4;
      normData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normData[idx + 3] = 255;
    }
  }

  const map = tracker.tex(new THREE.DataTexture(diffData, w, h, THREE.RGBAFormat));
  const normalMap = tracker.tex(new THREE.DataTexture(normData, w, h, THREE.RGBAFormat));
  const roughnessMap = tracker.tex(new THREE.DataTexture(roughData, w, h, THREE.RGBAFormat));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, normalMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 16;
    t.needsUpdate = true;
  });
  return { map, normalMap, roughnessMap };
}

/** 4. 星轨时流仪黄铜罗马星盘纹理（512×512） */
function createChronoDialTexture(THREE, tracker) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s * 0.5;
  const cy = s * 0.5;

  const rg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
  rg.addColorStop(0, '#13274a');
  rg.addColorStop(0.62, '#0c1b36');
  rg.addColorStop(0.88, '#1e3a5f');
  rg.addColorStop(1, '#d4af5c');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(cx, cy, 252, 0, Math.PI * 2);
  ctx.fill();

  // 金色星盘圆环与十二刻度
  [242, 210, 165, 112, 54].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? '#f5d07a' : '#67e8f9';
    ctx.lineWidth = idx === 0 ? 6 : 2.5;
    ctx.stroke();
  });

  // 十二方位纯几何鎏金菱形与冰青刻度时标（零罗马数字）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const mx = cx + Math.cos(a) * 188;
    const my = cy + Math.sin(a) * 188;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(a + Math.PI * 0.5);
    if (i % 3 === 0) {
      ctx.fillStyle = '#f8df94';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e5c16b';
      ctx.fillRect(-3.2, -10, 6.4, 20);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
    ctx.lineTo(cx + Math.cos(a) * 165, cy + Math.sin(a) * 165);
    ctx.strokeStyle = 'rgba(245, 208, 122, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 四象限星芒指针装饰
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 102 : 34;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
  ctx.fill();
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/* ============================================================================
 * 专属自定义 GLSL ShaderMaterial 构建器
 * ============================================================================ */

/** 1. 星雪镜面浮空决斗台着色器（冰瓷星海倒影 + 玩家实时足迹涟漪 + 全场脉冲） */
function createArenaMirrorMaterial(THREE, tracker, runeTex) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uFlowTime: { value: 0 },
      uRuneMap: { value: runeTex },
      uArenaRadius: { value: 17.2 },
      uPlayerPos: { value: new THREE.Vector2(0, 1.5) },
      uPlayerSpeed: { value: 0.0 },
      uPulseOrigin: { value: new THREE.Vector2(-8.6, 1.6) },
      uPulseTime: { value: -20.0 },
      uPulseColor: { value: new THREE.Color(0x7dd3fc) },
      uResonance: { value: 0.0 },
      uRivalColor: { value: new THREE.Color(0x67e8f9) },
      uRivalStrength: { value: 0.0 },
      uSunFactor: { value: 0.0 },
      uDuskFactor: { value: 0.0 },
      uNightFactor: { value: 1.0 },
      uRain: { value: 0.0 },
      uFlash: { value: 0.0 },
    },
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
      uniform float uFlowTime;
      uniform sampler2D uRuneMap;
      uniform float uArenaRadius;
      uniform vec2 uPlayerPos;
      uniform float uPlayerSpeed;
      uniform vec2 uPulseOrigin;
      uniform float uPulseTime;
      uniform vec3 uPulseColor;
      uniform float uResonance;
      uniform vec3 uRivalColor;
      uniform float uRivalStrength;
      uniform float uSunFactor;
      uniform float uDuskFactor;
      uniform float uNightFactor;
      uniform float uRain;
      uniform float uFlash;

      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      vec2 rot2(vec2 p, float a) {
        float c = cos(a);
        float s = sin(a);
        return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(7.3, 11.1);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec2 localXZ = vWorldPos.xz;
        float distR = length(localXZ);
        float normR = clamp(distR / uArenaRadius, 0.0, 1.0);
        vec2 centered = localXZ / uArenaRadius;

        // 昼夜基底色调（温润深邃星雪冰瓷大理石层次，衬托主角接触影与金蓝魔导阵）
        vec3 nightCore = vec3(0.14, 0.26, 0.48);
        vec3 nightMid  = vec3(0.08, 0.17, 0.37);
        vec3 nightEdge = vec3(0.04, 0.09, 0.23);

        vec3 duskCore  = vec3(0.38, 0.30, 0.45);
        vec3 duskMid   = vec3(0.20, 0.15, 0.32);
        vec3 duskEdge  = vec3(0.11, 0.08, 0.21);

        vec3 dawnCore  = vec3(0.46, 0.62, 0.80);
        vec3 dawnMid   = vec3(0.26, 0.43, 0.68);
        vec3 dawnEdge  = vec3(0.15, 0.30, 0.55);

        vec3 cCore = nightCore * uNightFactor + duskCore * uDuskFactor + dawnCore * uSunFactor;
        vec3 cMid  = nightMid  * uNightFactor + duskMid  * uDuskFactor + dawnMid  * uSunFactor;
        vec3 cEdge = nightEdge * uNightFactor + duskEdge * uDuskFactor + dawnEdge * uSunFactor;
        float wSum = max(0.001, uNightFactor + uDuskFactor + uSunFactor);
        cCore /= wSum; cMid /= wSum; cEdge /= wSum;

        // ======================================================================
        // 精雕冰瓷大理石同心扇砖拼缝 + 解析法线 + 磨砂(0.90-0.95)/丝缎微润粗糙度对比
        // ======================================================================
        float ringStep = 1.28;
        float ringF = distR / ringStep;
        float ringIdx = floor(ringF);
        float rLocal = fract(ringF);
        float rCenter = (ringIdx + 0.5) * ringStep;
        float ang = atan(localXZ.y, localXZ.x) + 3.14159265;
        float segs = max(8.0, floor((6.2831853 * max(1.1, rCenter)) / 1.48 + 0.5));
        float stagger = mod(ringIdx, 2.0) * 0.5;
        float secF = fract((ang / 6.2831853) * segs + stagger);
        float secIdx = floor(mod((ang / 6.2831853) * segs + stagger, segs));
        vec2 tileId = vec2(ringIdx, secIdx);

        // 单砖确定性随机参数（明暗微差、冷暖微偏、独立法线倾角、抛光微差）
        float hLum = hash21(tileId + vec2(3.1, 7.7));
        float hPol = hash21(tileId + vec2(19.3, 5.1));
        float hTiltR = (hash21(tileId + vec2(11.7, 29.3)) - 0.5) * 0.055;
        float hTiltA = (hash21(tileId + vec2(37.1, 13.9)) - 0.5) * 0.055;

        // 精切大理石拼缝距离场（米制真实宽度：缝宽 ~3.8cm + 倒角肩 ~7.2cm，中心 r<0.9m 保留整块八瓣星石）
        float edgeChip = (vnoise(localXZ * 8.5) - 0.5) * 0.008;
        float distRadM = min(rLocal, 1.0 - rLocal) * ringStep;
        float arcSpanM = (6.2831853 * max(0.85, distR)) / segs;
        float distAngM = min(secF, 1.0 - secF) * arcSpanM;
        float rawEdgeM = distR < 0.88 ? (0.88 - distR + 0.04) : min(distRadM, distAngM);
        float groutHalfM = 0.022 + edgeChip;
        float bevelW = 0.068;
        float slabMask = smoothstep(groutHalfM, groutHalfM + bevelW, rawEdgeM);
        float creviceAO = smoothstep(groutHalfM * 0.35, groutHalfM + bevelW * 2.25, rawEdgeM);

        // 天然卡拉拉冰蓝云纹 FBM + 双频细微结晶石粒起伏 + 决斗步法微磨砂环
        vec2 warp = vec2(fbm3(localXZ * 0.42 + vec2(1.7, 3.2)), fbm3(localXZ * 0.42 + vec2(8.4, 2.1)));
        float veinPhase = (localXZ.x * 0.72 + localXZ.y * 0.48 + (warp.x * 2.2 + warp.y * 1.6));
        float veinSin = 1.0 - abs(sin(veinPhase));
        float vein = pow(veinSin, 7.0);
        float cloud = fbm3(localXZ * 0.75 + warp * 0.9);
        float microGrain = vnoise(localXZ * 11.5);
        float microGrain2 = vnoise(localXZ * 29.0);
        float microGrainX = vnoise(localXZ * 11.5 + vec2(0.14, 0.0));
        float microGrainZ = vnoise(localXZ * 11.5 + vec2(0.0, 0.14));
        float duelWear = smoothstep(1.6, 4.2, distR) * (1.0 - smoothstep(6.2, 9.8, distR))
                       * fbm3(localXZ * 1.45 + vec2(3.4, 9.1));

        // 构造真实三维解析法线 N（砖缝凹槽斜坡 + 单砖微倾角 + 卡拉拉云纹与石粒起伏）
        vec2 radialDir = distR > 0.001 ? (localXZ / distR) : vec2(1.0, 0.0);
        vec2 tangentDir = vec2(-radialDir.y, radialDir.x);
        float radSlope = (smoothstep(groutHalfM, groutHalfM + bevelW, (1.0 - rLocal) * ringStep)
                        - smoothstep(groutHalfM, groutHalfM + bevelW, rLocal * ringStep)) * 0.36;
        float angSlope = (smoothstep(groutHalfM, groutHalfM + bevelW, (1.0 - secF) * arcSpanM)
                        - smoothstep(groutHalfM, groutHalfM + bevelW, secF * arcSpanM)) * 0.34;
        if (distR < 0.88) { radSlope = 0.0; angSlope = 0.0; }
        vec2 bevelGradXZ = radialDir * (radSlope + hTiltR) + tangentDir * (angSlope + hTiltA);
        vec2 stoneGradXZ = vec2(microGrainX - microGrain, microGrainZ - microGrain) * 0.28
                         + (warp - 0.5) * (0.09 + vein * 0.15);
        vec3 N = normalize(vec3(bevelGradXZ.x + stoneGradXZ.x * slabMask, 1.0, bevelGradXZ.y + stoneGradXZ.y * slabMask));

        // 细腻霜花几何微晶冰脉（受砖面掩膜调制，在砖缝处自然中断）
        float f1 = sin(localXZ.x * 1.55 + localXZ.y * 0.88);
        float f2 = sin(-localXZ.x * 0.88 + localXZ.y * 1.55);
        float f3 = sin((localXZ.x - localXZ.y) * 1.18 + 0.7);
        float frostLines = smoothstep(0.955, 0.996, abs(f1 * f2 * f3) + 0.14 * sin(distR * 2.0 - uFlowTime * 0.35));

        // 精准哑光/丝缎物理粗糙度（彻底杜绝塑料反光片）：
        //   砖缝严格哑光 0.91~0.96 | 步法磨砂区/倒角 0.54~0.80 | 哑光丝缎石心 0.38~0.58 | 霜花冰脉局部锐利微闪 0.26~0.36
        float groutRough = mix(0.91, 0.96, hash21(tileId + vec2(41.2, 17.8)));
        float stoneRough = clamp(
          0.38 + (1.0 - cloud) * 0.12 + (1.0 - hPol) * 0.09 + vein * 0.18
          + duelWear * 0.16 + (1.0 - creviceAO) * 0.24
          + (microGrain * 0.6 + microGrain2 * 0.4 - 0.5) * 0.08
          - frostLines * 0.14 - uRain * 0.05,
          0.26, 0.82
        );
        float roughness = mix(groutRough, stoneRough, slabMask);

        // 冰瓷大理石基底径向融合 + 单砖随机明暗微差 + 卡拉拉云纹 + 砖缝深皇家蓝灰 AO
        vec3 col = mix(cCore, cMid, smoothstep(0.08, 0.58, normR));
        col = mix(col, cEdge, smoothstep(0.52, 0.96, normR));

        float tileShade = 0.935 + hLum * 0.13 + (cloud - 0.5) * 0.09 + (microGrain * 0.6 + microGrain2 * 0.4 - 0.5) * 0.045;
        vec3 tileTint = mix(vec3(0.96, 0.99, 1.04), vec3(1.03, 1.00, 0.96), hPol * 0.45);
        col = col * tileShade * tileTint;
        col = mix(col, col * vec3(1.16, 1.24, 1.32) + vec3(0.03, 0.055, 0.09), vein * 0.34 * slabMask);

        // 砖缝深凹 AO 与冷靛石缝填色（深沉利落，保留雪瓷高贵感绝不发黑脏污）
        vec3 groutCol = col * 0.38 + vec3(0.012, 0.026, 0.058);
        col *= mix(0.72, 1.0, creviceAO);
        col = mix(groutCol, col, slabMask);

        // 基于解析法线 N 与局部 roughness 的昼夜主光漫反射斜面 + GGX 丝缎微润高光 + 掠射菲涅尔
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(mix(vec3(-0.34, 0.82, 0.46), vec3(0.42, 0.74, 0.52), uSunFactor * 0.65 + uDuskFactor * 0.35));
        vec3 Hvec = normalize(V + L);
        float NdotL = clamp(dot(N, L), 0.0, 1.0);
        float NdotH = clamp(dot(N, Hvec), 0.0, 1.0);
        float NdotV = clamp(dot(N, V), 0.001, 1.0);

        // 倒角斜面微迎光/背光明暗起伏（凸显真实砖沿雕刻深度）
        col *= (0.85 + NdotL * 0.24);

        // 粗糙度调制丝缎高光（砖缝与磨砂区自动哑光归零，砖心与霜脉呈现克制细腻石面光泽，零塑料炫光）
        float smoothGate = pow(clamp(1.0 - roughness, 0.0, 1.0), 1.55);
        float specExp = mix(28.0, 4.0, clamp((roughness - 0.26) / 0.70, 0.0, 1.0));
        float satinSpec = pow(NdotH, specExp) * smoothGate * slabMask;
        vec3 specCol = mix(vec3(0.42, 0.72, 0.96), vec3(0.96, 0.88, 0.74), uSunFactor * 0.45 + uDuskFactor * 0.65);
        col += specCol * satinSpec * (0.15 + 0.08 * uSunFactor + 0.07 * uRain);

        // 粗糙度调制掠射菲涅尔与斜向天光反射（在砖缝与磨砂步法带自然打散，杜绝纯平塑料镜面！）
        float fresnel = pow(1.0 - NdotV, 3.8) * smoothGate * slabMask;
        float mirrorSheen = exp(-pow(centered.y * 1.1 + 0.16, 2.0) * 3.8) * (0.42 + 0.58 * (1.0 - normR * 0.65));
        vec3 skyReflCol = mix(vec3(0.14, 0.28, 0.50), vec3(0.32, 0.40, 0.56), uSunFactor * 0.6 + uDuskFactor * 0.4);
        col += skyReflCol * (mirrorSheen * smoothGate * 0.20 + fresnel * 0.18) * (0.10 + 0.90 * slabMask);

        col += vec3(0.46, 0.74, 0.94) * frostLines * 0.095 * slabMask;

        // 镜面银河星屑微倒影（随流逝时间柔和闪烁，仅映在丝缎砖心，中心人物脚下克制减弱）
        vec2 starGrid = localXZ * 1.45 + vec2(uFlowTime * 0.06, -uFlowTime * 0.04);
        vec2 cell = floor(starGrid);
        vec2 sub = fract(starGrid) - 0.5;
        float rnd = hash21(cell);
        float starMask = step(0.86, rnd);
        float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + rnd * 4.2) + rnd * 31.4);
        float starDot = exp(-dot(sub, sub) * 52.0) * starMask * twinkle;
        vec3 starTint = mix(vec3(0.58, 0.84, 0.98), vec3(0.92, 0.80, 0.52), fract(rnd * 13.7));
        float centerStarAtten = mix(0.45, 1.0, smoothstep(0.08, 0.32, normR));
        col += starTint * starDot * centerStarAtten * slabMask * (1.0 - roughness * 0.55) * (0.28 + 0.30 * uNightFactor + 0.20 * uDuskFactor);

        // 银河带状柔光微倒影（受砖缝与砖面光泽自然切分）
        float milky = exp(-pow((centered.y * 1.35 - centered.x * 0.38 + sin(centered.x * 3.5 + uFlowTime * 0.12) * 0.14), 2.0) * 6.8);
        col += mix(vec3(0.20, 0.44, 0.78), vec3(0.76, 0.50, 0.46), uDuskFactor * 0.65) * milky * 0.13 * (0.20 + 0.80 * slabMask);

        // 单层超清 2048 精细星霜魔导阵（取消双层重叠糊白，中心区柔和衰减绝不抢主角脚底阴影）
        vec2 uvOuter = rot2(centered, uFlowTime * 0.032) * 0.5 + 0.5;
        vec4 runeOut = texture2D(uRuneMap, clamp(uvOuter, 0.0, 1.0));
        float centerCalm = mix(0.42, 1.0, smoothstep(0.14, 0.38, normR));
        float runeBoost = (0.48 + uResonance * 0.30 + 0.05 * sin(uTime * 2.2 - normR * 8.0)) * centerCalm;
        col = mix(col, max(col, runeOut.rgb * 0.82), runeOut.a * clamp(runeBoost * 0.62, 0.0, 0.68));
        col += runeOut.rgb * runeOut.a * runeBoost * 0.26;

        // 擂台中央宿敌全息法阵镜面倒影（待机态 uRivalStrength = 0 完全隐藏，激活宿敌投影时展开）
        if (uRivalStrength > 0.01) {
          float dCenter = length(localXZ - vec2(0.0, -0.6));
          float centerRing = smoothstep(0.12, 0.0, abs(dCenter - 2.35)) + smoothstep(0.09, 0.0, abs(dCenter - 1.42));
          float centerGlow = exp(-dCenter * dCenter * 0.24);
          col += uRivalColor * (centerGlow * 0.20 + centerRing * 0.34) * uRivalStrength;
        }

        // 仅在玩家移动时触发的细腻冰青星光足迹涟漪（静止出生点 0 亮圈，彻底告别脚底“出生圈”）
        float moveGate = smoothstep(0.05, 0.32, uPlayerSpeed);
        if (moveGate > 0.005) {
          float dPlayer = length(localXZ - uPlayerPos);
          float pAura = exp(-dPlayer * dPlayer * 1.65) * 0.16 * moveGate;
          float r1 = fract(uTime * 0.85);
          float r2 = fract(uTime * 0.85 + 0.5);
          float wave1 = smoothstep(0.11, 0.0, abs(dPlayer - (0.35 + r1 * 1.95))) * (1.0 - r1);
          float wave2 = smoothstep(0.09, 0.0, abs(dPlayer - (0.35 + r2 * 1.95))) * (1.0 - r2);
          col += vec3(0.36, 0.78, 0.94) * (pAura + (wave1 + wave2) * 0.28 * moveGate);
        }

        // 「星镜边界·凝望倒影」触发的全场璀璨双层星霜波纹
        float dtP = uTime - uPulseTime;
        if (dtP >= 0.0 && dtP < 4.6) {
          float fade = 1.0 - smoothstep(2.6, 4.6, dtP);
          float dP = length(localXZ - uPulseOrigin);
          float radA = dtP * 9.2;
          float radB = max(0.0, (dtP - 0.28) * 8.4);
          float ringA = smoothstep(0.65, 0.0, abs(dP - radA));
          float ringB = smoothstep(0.42, 0.0, abs(dP - radB));
          float sparkle = 0.65 + 0.35 * sin(atan(localXZ.y - uPulseOrigin.y, localXZ.x - uPulseOrigin.x + 1e-4) * 16.0 + uTime * 6.0);
          col += mix(uPulseColor, vec3(0.96, 0.88, 0.65), 0.35) * (ringA * 0.72 + ringB * 0.52) * fade * sparkle;
        }

        // 「慢镜缩圈·星霜极限共振」全场激荡能量环纹
        if (uResonance > 0.01) {
          float pulseW = sin(normR * 28.0 - uTime * 5.2) * 0.5 + 0.5;
          float sharpRing = pow(pulseW, 5.0) * smoothstep(0.15, 0.95, normR);
          vec3 resCol = mix(vec3(0.36, 0.86, 0.98), vec3(0.96, 0.82, 0.48), clamp(uResonance - 1.0, 0.0, 1.0));
          col += resCol * sharpRing * 0.38 * min(uResonance, 1.6);
        }

        // 雨天星雨落点涟漪
        if (uRain > 0.04) {
          vec2 rg = localXZ * 0.85;
          vec2 rc = floor(rg);
          vec2 rf = fract(rg) - 0.5;
          float rr = hash21(rc + 7.1);
          float ph = fract(uTime * 1.35 + rr * 5.0);
          float rRing = smoothstep(0.045, 0.0, abs(length(rf) - ph * 0.44)) * (1.0 - ph);
          col += vec3(0.70, 0.88, 0.98) * rRing * uRain * 0.42;
        }

        // 擂台边缘冰霜发光倒角与香槟金结界外圈
        float rimGlow = smoothstep(0.86, 0.985, normR);
        float rimGold = smoothstep(0.955, 0.995, normR);
        col += vec3(0.30, 0.78, 0.96) * rimGlow * (0.34 + uResonance * 0.28);
        col += vec3(0.94, 0.80, 0.46) * rimGold * 0.52;

        // 闪电镜面映射
        col += vec3(0.68, 0.84, 0.96) * uFlash * 0.42;

        // 柔和高光压缩，彻底杜绝星雪地板中心溢出死白
        col = col / (vec3(1.0) + max(col - vec3(0.68), vec3(0.0)) * 0.95);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
}

/** 2. 浩瀚旋转银河星云云海着色器（多层深空星雾翻涌，全昼夜自适应） */
function createNebulaCloudMaterial(THREE, tracker, {
  layerSeed = 1.0,
  spinSpeed = 0.045,
  opacity = 0.72,
} = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowTime: { value: 0 },
      uSeed: { value: layerSeed },
      uSpin: { value: spinSpeed },
      uOpacity: { value: opacity },
      uResonance: { value: 0.0 },
      uSunFactor: { value: 0.0 },
      uDuskFactor: { value: 0.0 },
      uNightFactor: { value: 1.0 },
      uStorm: { value: 0.0 },
      uFlash: { value: 0.0 },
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
      uniform float uFlowTime;
      uniform float uSeed;
      uniform float uSpin;
      uniform float uOpacity;
      uniform float uResonance;
      uniform float uSunFactor;
      uniform float uDuskFactor;
      uniform float uNightFactor;
      uniform float uStorm;
      uniform float uFlash;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = m * p * 2.02 + vec2(1.7, 2.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float edgeMask = (1.0 - smoothstep(0.55, 0.98, r)) * smoothstep(0.04, 0.24, r);

        float ang = atan(p.y, p.x + 1e-5) + uFlowTime * uSpin + r * 2.4;
        vec2 swirlUv = vec2(cos(ang), sin(ang)) * r * 2.6 + vec2(uSeed * 3.1, -uFlowTime * 0.03);
        float n1 = fbm(swirlUv);
        float n2 = fbm(swirlUv * 1.9 + vec2(n1 * 1.8, uSeed));
        float spiral = 0.5 + 0.5 * sin(ang * 2.0 - r * 5.2 + n1 * 3.2);
        float cloud = smoothstep(0.28, 0.88, n2 * 0.72 + spiral * 0.42);

        // 昼夜与天气星云配色
        vec3 colNightA = vec3(0.08, 0.22, 0.58);
        vec3 colNightB = vec3(0.32, 0.76, 0.98);
        vec3 colDuskA  = vec3(0.45, 0.16, 0.44);
        vec3 colDuskB  = vec3(0.96, 0.68, 0.46);
        vec3 colDawnA  = vec3(0.32, 0.58, 0.86);
        vec3 colDawnB  = vec3(0.82, 0.92, 1.00);

        vec3 baseA = colNightA * uNightFactor + colDuskA * uDuskFactor + colDawnA * uSunFactor;
        vec3 baseB = colNightB * uNightFactor + colDuskB * uDuskFactor + colDawnB * uSunFactor;
        float ws = max(0.001, uNightFactor + uDuskFactor + uSunFactor);
        baseA /= ws;
        baseB /= ws;

        vec3 col = mix(baseA, baseB, smoothstep(0.25, 0.85, n1));
        // 香槟金星带微光
        col += vec3(0.96, 0.82, 0.50) * smoothstep(0.66, 0.95, n2 * spiral) * 0.48;
        // 暴风雨雷云与共振增幅电青光
        col += vec3(0.42, 0.88, 1.0) * (uResonance * 0.22 + uStorm * 0.15 + uFlash * 0.55) * cloud;

        // 星云簇内微星点
        vec2 sg = floor(p * 34.0 + uSeed * 7.0);
        float sr = hash(sg);
        float st = step(0.965, sr) * (0.5 + 0.5 * sin(uTime * 3.5 + sr * 40.0));
        col += vec3(0.92, 0.97, 1.0) * st * 0.85;

        float alpha = cloud * edgeMask * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 3. 中央「记忆晶门」内部旋转星漩门幕着色器（NormalBlending 皇家蓝 -> 冰青 -> 淡金星漩，彻底杜绝纯白核爆） */
function createMemoryPortalMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFlowTime: { value: 0 },
      uResonance: { value: 0 },
      uDuskFactor: { value: 0 },
      uFlash: { value: 0 },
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
      uniform float uFlowTime;
      uniform float uResonance;
      uniform float uDuskFactor;
      uniform float uFlash;
      varying vec2 vUv;

      float hashP(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.12);
        return fract(p.x * p.y);
      }

      void main() {
        // 下半部 (vUv.y < 0.38 -> 世界高度 y < 3.25m) 保持沉静深蓝星夜负空间，彻底衬托希尔维亚银发头顶轮廓！
        // 漩涡中心上抬至 vUv.y = 0.67 (世界高度 y ≈ 5.38m)，严格收束于主拱门内且底缘清晰位于台阶与人物头顶之上
        vec2 p = (vUv - vec2(0.5, 0.67)) * vec2(2.35, 3.65);
        float r = length(p);
        float a = atan(p.y, p.x + 1e-5);

        // 垂直掩膜：确保门涡底缘完全抬升在希尔维亚头顶投影之上
        float vortexLiftMask = smoothstep(0.36, 0.48, vUv.y);
        float radialMask = 1.0 - smoothstep(0.74, 0.98, r);
        float vortexMask = vortexLiftMask * radialMask;

        // 清澈多层深皇家蓝 + 锐利冰晶青星霜涡旋丝纹（彻底替换模糊大白雾团）
        float logR = log(r + 0.09);
        float armA = sin(a * 3.0 - logR * 6.8 + uFlowTime * 1.05) * 0.5 + 0.5;
        float armB = cos(a * 5.0 - logR * 4.4 - uFlowTime * 0.78) * 0.5 + 0.5;
        float armC = sin(a * 8.0 + r * 9.5 + uFlowTime * 0.62) * 0.5 + 0.5;

        float ribbonPrimary = pow(smoothstep(0.42, 0.96, armA), 2.0);
        float ribbonFine = pow(smoothstep(0.55, 0.98, armB * (0.65 + 0.35 * armC)), 2.2);
        float ringDetail = smoothstep(0.08, 0.0, abs(fract(r * 3.6 - uFlowTime * 0.14) - 0.5)) * smoothstep(0.16, 0.75, r);

        // 细密深空微星尘（下部暗星夜保留极稀疏微星点，绝不抢人物银发）
        vec2 sg = floor(vUv * vec2(26.0, 44.0) + vec2(0.0, -uFlowTime * 0.16));
        vec2 sf = fract(vUv * vec2(26.0, 44.0) + vec2(0.0, -uFlowTime * 0.16)) - 0.5;
        float sr = hashP(sg);
        float starTw = 0.55 + 0.45 * sin(uTime * (2.2 + sr * 3.8) + sr * 31.4);
        float starPin = step(0.89, sr) * exp(-dot(sf, sf) * 48.0) * starTw;

        // 极克制的小星眼（无纯白光团）+ 清晰外缘星轨金细弧
        float eyeRing = smoothstep(0.055, 0.0, abs(r - 0.14));
        float eyeCore = exp(-r * r * 42.0);
        float goldArc = smoothstep(0.68, 0.96, armB) * smoothstep(0.32, 0.80, r) * radialMask;
        float outerRim = smoothstep(0.66, 0.84, r) * (1.0 - smoothstep(0.84, 0.98, r)) * vortexLiftMask;

        // 深邃午夜皇家蓝星夜负空间基底（高对比度衬托希尔维亚银发）
        vec3 midnightVoid = vec3(0.025, 0.055, 0.175);
        vec3 deepSapphire = vec3(0.05, 0.13, 0.38);
        vec3 royalBlue    = mix(vec3(0.08, 0.30, 0.80), vec3(0.24, 0.22, 0.58), uDuskFactor * 0.38);
        vec3 iceCyan      = mix(vec3(0.22, 0.68, 0.92), vec3(0.52, 0.48, 0.82), uDuskFactor * 0.30);
        vec3 paleGold     = vec3(0.84, 0.70, 0.40);

        // 下部星夜负空间向门涡平滑过渡
        vec3 col = mix(midnightVoid, deepSapphire, smoothstep(0.24, 0.54, vUv.y) * 0.85);
        col = mix(col, royalBlue, ribbonPrimary * 0.72 * vortexMask);
        col += iceCyan * (ribbonFine * 0.48 + ringDetail * 0.24 + eyeRing * 0.36) * vortexMask;
        col += paleGold * (goldArc * 0.26 + outerRim * 0.34);
        col += vec3(0.42, 0.76, 0.94) * eyeCore * (0.28 + uResonance * 0.10 + uFlash * 0.12) * vortexMask;
        col += mix(iceCyan, paleGold, step(0.94, sr)) * starPin * mix(0.22, 0.52, vortexLiftMask);

        // 严控峰值色值远低于泛光过曝阈值，彻底杜绝纯白雾团与人物头顶糊白
        col = min(col, vec3(0.66, 0.76, 0.88));

        // 主拱内沿柔滑边界收束，下部以实邃深蓝负空间隔绝远景地平线亮云
        float archEdgeX = 1.0 - smoothstep(0.44, 0.50, abs(vUv.x - 0.5));
        float archEdgeTop = 1.0 - smoothstep(0.93, 1.0, vUv.y);
        float archEdgeBot = smoothstep(0.0, 0.05, vUv.y);
        float alpha = clamp((0.86 - 0.10 * (1.0 - vortexMask) + (ribbonPrimary * 0.08 + outerRim * 0.06)) * archEdgeX * archEdgeTop * archEdgeBot, 0.0, 0.90);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 4. 宿敌幻影全息扫描线与菲涅尔边缘发光着色器 */
function createHologramMaterial(THREE, tracker, {
  primary = 0x67e8f9,
  accent = 0xf5d07a,
  opacity = 0.88,
} = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(primary) },
      uAccent: { value: new THREE.Color(accent) },
      uReveal: { value: 1.0 },
      uOpacity: { value: opacity },
      uPulse: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vLocalY;
      varying vec3 vWorldPos;
      void main() {
        vLocalY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uAccent;
      uniform float uReveal;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vLocalY;
      varying vec3 vWorldPos;

      void main() {
        float hNorm = clamp(vWorldPos.y / 3.8, 0.0, 1.25);
        float cut = uReveal * 1.18;
        if (hNorm > cut) discard;

        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.05);

        // 水平精密全息扫描线 + 轻微信号波动
        float scanFine = 0.72 + 0.28 * sin(vWorldPos.y * 56.0 - uTime * 7.8);
        float scanBand = pow(0.5 + 0.5 * sin(vWorldPos.y * 4.5 - uTime * 2.6), 4.0);
        float glitch = 0.94 + 0.06 * sin(uTime * 23.0 + vWorldPos.y * 19.0);

        // 重塑扫描前沿炽烈亮带
        float scanEdge = smoothstep(0.14, 0.0, abs(hNorm - cut)) * step(0.02, 1.05 - uReveal);

        vec3 col = mix(uPrimary, uAccent, fresnel * 0.65 + scanBand * 0.3);
        col += vec3(0.95, 0.99, 1.0) * (fresnel * 0.65 + scanEdge * 1.85 + uPulse * 0.5);

        float alpha = clamp((0.24 + fresnel * 0.88 + scanBand * 0.22 + scanEdge * 0.9) * scanFine * glitch * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 5. 宿敌专属冲天属性光柱着色器 */
function createAttributePillarMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x67e8f9) },
      uColorB: { value: new THREE.Color(0xf5d07a) },
      uIntensity: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      void main() {
        vec3 V = normalize(vViewPos);
        float soft = pow(abs(dot(normalize(vNormalV), V)), 1.35);
        float vFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
        float helix = 0.55 + 0.45 * sin(vUv.x * 25.1327 + vUv.y * 18.0 - uTime * 4.4);
        float streak = 0.62 + 0.38 * sin(vUv.x * 50.2654 - uTime * 2.8);
        vec3 col = mix(uColorA, uColorB, helix * 0.55 + vUv.y * 0.3);
        float alpha = soft * vFade * helix * streak * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/* ============================================================================
 * 精细子建筑与全息宿敌模型构建器
 * ============================================================================ */

/** 构建 1 道宏伟黄铜星象浑天仪立体环组（厚壁双梁黄铜浑天圈 + 蚀刻刻度环带 + 立体卡箍游标 + 切面星霜棱晶卫星） */
function buildOrbitalRing(THREE, tracker, {
  radius = 21.0,
  tubeWidth = 0.62,
  primaryHex = 0xf5d07a,
  secondaryHex = 0x67e8f9,
  trackTex,
  nodeCount = 16,
  tiltX = 0.38,
  tiltZ = 0.18,
  spinSpeed = 0.14,
  metalNormal = null,
  metalRough = null,
} = {}) {
  const pivot = new THREE.Group();
  pivot.rotation.set(tiltX, 0, tiltZ);

  const rotor = new THREE.Group();
  pivot.add(rotor);

  const brassMatCfg = {
    color: 0xf0d288,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.64,
  };
  if (metalNormal) {
    brassMatCfg.normalMap = metalNormal;
    brassMatCfg.normalScale = new THREE.Vector2(0.55, 0.55);
  }
  if (metalRough) brassMatCfg.roughnessMap = metalRough;
  const brassBeamMat = tracker.mat(new THREE.MeshStandardMaterial(brassMatCfg));

  const bandMatCfg = {
    color: primaryHex,
    map: trackTex,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.54,
    roughness: 0.26,
    metalness: 0.62,
    side: THREE.DoubleSide,
  };
  if (metalNormal) {
    bandMatCfg.normalMap = metalNormal;
    bandMatCfg.normalScale = new THREE.Vector2(0.45, 0.45);
  }
  if (metalRough) bandMatCfg.roughnessMap = metalRough;
  const bandMat = tracker.mat(new THREE.MeshStandardMaterial(bandMatCfg));

  // 主扁平蚀刻刻度星象环带 + 上下立体厚壁黄铜浑天圈梁 + 竖向金属立面护墙
  const bandGeo = tracker.geo(new THREE.RingGeometry(radius - tubeWidth * 0.52, radius + tubeWidth * 0.52, 96, 1));
  bandGeo.rotateX(Math.PI * 0.5);
  const band = new THREE.Mesh(bandGeo, bandMat);
  rotor.add(band);

  const rimWallH = Math.max(0.24, tubeWidth * 0.42);
  const outerWall = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(radius + tubeWidth * 0.52, radius + tubeWidth * 0.52, rimWallH, 96, 1, true)),
    brassBeamMat
  );
  const innerWall = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(radius - tubeWidth * 0.52, radius - tubeWidth * 0.52, rimWallH * 0.82, 96, 1, true)),
    brassBeamMat
  );
  rotor.add(outerWall, innerWall);

  // 双层立体黄铜圆管主圈梁（形成浑天仪立体方框断面）
  const beamR = Math.max(0.065, tubeWidth * 0.115);
  [-rimWallH * 0.5, rimWallH * 0.5].forEach((by) => {
    const outBeam = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius + tubeWidth * 0.54, beamR, 10, 96)), brassBeamMat);
    outBeam.rotation.x = Math.PI * 0.5;
    outBeam.position.y = by;
    const inBeam = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius - tubeWidth * 0.54, beamR * 0.82, 8, 96)), brassBeamMat);
    inBeam.rotation.x = Math.PI * 0.5;
    inBeam.position.y = by * 0.82;
    rotor.add(outBeam, inBeam);
  });

  // 内外魔导细丝辉线
  const wireMatA = tracker.mat(new THREE.MeshBasicMaterial({
    color: primaryHex,
    transparent: true,
    opacity: 0.86,
  }));
  const wireMatB = tracker.mat(new THREE.MeshBasicMaterial({
    color: secondaryHex,
    transparent: true,
    opacity: 0.84,
  }));
  const outerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius + tubeWidth * 0.72, 0.042, 8, 96)), wireMatA);
  outerRim.rotation.x = Math.PI * 0.5;
  const innerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius - tubeWidth * 0.72, 0.036, 8, 96)), wireMatB);
  innerRim.rotation.x = Math.PI * 0.5;
  rotor.add(outerRim, innerRim);

  // 虚线魔导星轨刻度（错开高度强化浑天仪纵深）
  const dashMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: secondaryHex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dashGeo = tracker.geo(new THREE.BoxGeometry(0.95, 0.04, 0.09));
  const dashCount = nodeCount * 2;
  for (let i = 0; i < dashCount; i++) {
    const a = (i / dashCount) * Math.PI * 2;
    const d = new THREE.Mesh(dashGeo, dashMat);
    const rDash = radius + (i % 2 === 0 ? 1.04 : -1.04);
    d.position.set(Math.cos(a) * rDash, (i % 2 === 0 ? 0.18 : -0.18), Math.sin(a) * rDash);
    d.rotation.y = -a + Math.PI * 0.5;
    rotor.add(d);
  }

  // 浑天仪黄铜径向游标卡箍、刻度尖针与悬浮切面星霜晶棱卫星
  const nodeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(secondaryHex),
    emissiveIntensity: 0.70,
    roughness: 0.14,
    metalness: 0.28,
  }));
  const clampGeo = tracker.geo(new THREE.BoxGeometry(0.26, rimWallH + 0.24, tubeWidth + 0.36));
  const pointerGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.56, 4));
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.36, 0));
  const prisms = [];
  for (let i = 0; i < nodeCount; i++) {
    const a = (i / nodeCount) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const clamp = new THREE.Mesh(clampGeo, brassBeamMat);
    clamp.position.set(ca * radius, 0, sa * radius);
    clamp.rotation.y = -a + Math.PI * 0.5;
    rotor.add(clamp);

    // 内指黄铜星象游标尖针 + 发光镶嵌星钻
    const needle = new THREE.Mesh(pointerGeo, brassBeamMat);
    needle.position.set(ca * (radius - tubeWidth * 0.85), 0, sa * (radius - tubeWidth * 0.85));
    needle.rotation.z = Math.PI * 0.5;
    needle.rotation.y = -a;
    rotor.add(needle);

    const gemNode = new THREE.Mesh(prismGeo, nodeMat);
    gemNode.position.set(ca * radius, rimWallH * 0.62, sa * radius);
    gemNode.scale.set(0.45, 0.72, 0.45);
    rotor.add(gemNode);

    if (i % 2 === 0) {
      const pr = new THREE.Mesh(prismGeo, nodeMat);
      const rP = radius + 1.48;
      pr.position.set(ca * rP, 0.38 * (i % 4 === 0 ? 1 : -1), sa * rP);
      pr.scale.set(0.76, 1.62, 0.76);
      rotor.add(pr);
      prisms.push({ mesh: pr, baseY: pr.position.y, phase: i * 0.9 });
    }
  }

  return {
    pivot,
    rotor,
    baseRadius: radius,
    spinSpeed,
    bandMat,
    nodeMat,
    dashMat,
    prisms,
  };
}

/** 构建 1 根切面星霜浮柱（雪瓷蓝金八棱切面柱身 + 倒锥浮石座 + 黄铜魔导束环 + 多面星霜尖碑与双黄铜仪环） */
function buildBrokenCrystalPillar(THREE, tracker, worldTex, marbleTex, {
  height = 5.6,
  seed = 1,
  marbleNormal = null,
  marbleRough = null,
  metalNormal = null,
  metalRough = null,
} = {}) {
  const g = new THREE.Group();

  const marbleCfg = {
    color: 0xeef5ff,
    map: marbleTex,
    roughness: 0.44,
    metalness: 0.08,
  };
  if (marbleNormal) {
    marbleCfg.normalMap = marbleNormal;
    marbleCfg.normalScale = new THREE.Vector2(0.72, 0.72);
  }
  if (marbleRough) marbleCfg.roughnessMap = marbleRough;
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial(marbleCfg));

  const royalCfg = {
    color: 0x1658eb,
    emissive: 0x0c2461,
    emissiveIntensity: 0.28,
    roughness: 0.32,
    metalness: 0.22,
  };
  if (marbleNormal) {
    royalCfg.normalMap = marbleNormal;
    royalCfg.normalScale = new THREE.Vector2(0.6, 0.6);
  }
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial(royalCfg));

  const goldCfg = {
    color: 0xf4d892,
    emissive: 0x8e6b24,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.64,
  };
  if (metalNormal) {
    goldCfg.normalMap = metalNormal;
    goldCfg.normalScale = new THREE.Vector2(0.55, 0.55);
  }
  if (metalRough) goldCfg.roughnessMap = metalRough;
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial(goldCfg));

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8ad8ff,
    emissive: new THREE.Color(0x1e88e5),
    emissiveIntensity: 0.62,
    roughness: 0.09,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
  }));

  // 雕花圆弧阶梯浮空底座 + 皇家蓝腰带 + 下垂多面倒锥冰晶龙骨（圆周分段 >= 32）
  const plinthPts = [
    new THREE.Vector2(0.01, -1.75),
    new THREE.Vector2(0.68, -0.45),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(0.96, 0.28),
    new THREE.Vector2(0.84, 0.42),
    new THREE.Vector2(0.74, 0.56),
  ];
  const baseBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthPts, 32)), marbleMat);
  const baseBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.98, 1.01, 0.14, 32)), royalBlueMat);
  baseBlueBand.position.y = 0.16;
  const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.055, 8, 24)), goldMat);
  baseGold.rotation.x = Math.PI * 0.5;
  baseGold.position.y = 0.54;
  const underCrystalTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.15, 6)), crystalMat);
  underCrystalTip.rotation.x = Math.PI;
  underCrystalTip.position.y = -1.72;
  g.add(baseBody, baseBlueBand, baseGold, underCrystalTip);

  // 八棱切面雪瓷大理石柱身 + 四向附贴皇家蓝星霜晶槽肋 + 双黄铜魔导束箍
  const shaftH = height * 0.68;
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.50, 0.64, shaftH, 8)), marbleMat);
  shaft.position.y = 0.54 + shaftH * 0.5;
  shaft.castShadow = true;
  g.add(shaft);

  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, shaftH * 0.92, 0.14)), royalBlueMat);
    rib.position.set(Math.cos(a) * 0.54, 0.54 + shaftH * 0.48, Math.sin(a) * 0.54);
    rib.rotation.y = -a;
    const crystalStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, shaftH * 0.84, 0.05)), crystalMat);
    crystalStrip.position.set(Math.cos(a) * 0.60, 0.54 + shaftH * 0.48, Math.sin(a) * 0.60);
    g.add(rib, crystalStrip);
  }

  [0.32, 0.72].forEach((ratio) => {
    const bandRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62 - ratio * 0.08, 0.052, 8, 24)), goldMat);
    bandRing.rotation.x = Math.PI * 0.5;
    bandRing.position.y = 0.54 + shaftH * ratio;
    g.add(bandRing);
  });

  // 顶部雕花切面斜断口残棱
  const breakY = 0.54 + shaftH;
  for (let i = 0; i < 4; i++) {
    const a = seed * 1.3 + i * (Math.PI * 0.5);
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 - i * 0.02, 0.62 + (i % 2) * 0.24, 5)), marbleMat);
    shard.position.set(Math.cos(a) * 0.24, breakY + 0.14 + (i % 2) * 0.08, Math.sin(a) * 0.24);
    shard.rotation.set((i - 1.5) * 0.14, a, (1.5 - i) * 0.12);
    g.add(shard);
  }

  // 浮柱上方悬浮的切面星霜主尖碑 + 四向悬浮副棱晶 + 双轴黄铜星象小环
  const crown = new THREE.Group();
  crown.position.y = breakY + 1.65;
  g.add(crown);

  const mainSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 0)), crystalMat);
  mainSpire.scale.set(0.72, 2.45, 0.72);
  const innerSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
  innerSpire.scale.set(0.7, 1.75, 0.7);
  crown.add(mainSpire, innerSpire);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sub = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), crystalMat);
    sub.position.set(Math.cos(a) * 0.58, -0.18 + (i % 2) * 0.22, Math.sin(a) * 0.58);
    sub.scale.set(0.55, 2.1, 0.55);
    sub.rotation.z = -Math.cos(a) * 0.24;
    sub.rotation.x = Math.sin(a) * 0.24;
    crown.add(sub);
  }

  const goldHaloA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.98, 0.038, 8, 28)), goldMat);
  goldHaloA.rotation.set(0.55, 0.2, 0.35);
  const goldHaloB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.80, 0.028, 8, 24)), goldMat);
  goldHaloB.rotation.set(-0.65, 0.5, -0.25);
  crown.add(goldHaloA, goldHaloB);

  // Additive 光晕精灵（零额外 PointLight 开销）
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const haloSp = new THREE.Sprite(haloMat);
  haloSp.scale.set(3.4, 3.4, 1);
  crown.add(haloSp);

  return {
    group: g,
    crown,
    goldHaloA,
    goldHaloB,
    crystalMat,
    haloMat,
    crownBaseY: crown.position.y,
    seed,
  };
}

/**
 * 构建环绕式雪瓷蓝金哥特尖拱大理石柱廊（簇柱 + 3D 倒角尖拱券 + 拱肩圆环花饰 + 雕花宝瓶栏杆 + 连贯檐口与小尖塔）
 * 精确落位在 R = 18.25、中层阶梯石台 y = -0.22 上，中轴 [-104°, -76°] 留空凸显中央记忆晶门！
 */
function buildGothicColonnade(THREE, tracker, {
  radius = 18.25,
  baseY = -0.22,
  marbleMat,
  royalBlueMarbleMat,
  champagneMat,
  iceGlassMat,
}) {
  const root = new THREE.Group();
  root.position.y = baseY;

  const wingAnglesList = [
    [-169, -156, -143, -130, -117, -104], // 西翼 6 簇柱 · 5 跨完整尖拱与宝瓶栏杆
    [-76, -63, -50, -37, -24, -11],       // 东翼 6 簇柱 · 5 跨完整尖拱与宝瓶栏杆
  ];

  // 共享高精度几何体（大幅降低显存与构建开销）
  const shaftH = 5.35;
  const plinthPts = [
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.24),
    new THREE.Vector2(0.64, 0.36),
    new THREE.Vector2(0.58, 0.50),
    new THREE.Vector2(0.48, 0.64),
  ];
  const pierBaseGeo = tracker.geo(new THREE.LatheGeometry(plinthPts, 32));
  const pierBluePlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.67, 0.72, 0.16, 32));
  const pierCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, shaftH, 32));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.155, shaftH, 16));
  const pierWaistGeo = tracker.geo(new THREE.TorusGeometry(0.52, 0.055, 10, 32));
  const capPts = [
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.54, 0.16),
    new THREE.Vector2(0.68, 0.34),
    new THREE.Vector2(0.76, 0.46),
    new THREE.Vector2(0.78, 0.58),
  ];
  const pierCapGeo = tracker.geo(new THREE.LatheGeometry(capPts, 32));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.62, 0.048, 10, 32));
  const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.18, 1.16));
  const pinnaclePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.64));
  const pinnacleShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.26, 1.35, 12));
  const pinnacleSpireGeo = tracker.geo(new THREE.ConeGeometry(0.22, 1.25, 12));
  const pinnacleGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  // 雕花宝瓶形栏柱共享几何体（LatheGeometry 18 段光滑古典宝瓶鼓腹轮廓）
  const balusterPts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.11, 0.09),
    new THREE.Vector2(0.068, 0.16),
    new THREE.Vector2(0.115, 0.30),
    new THREE.Vector2(0.125, 0.44),
    new THREE.Vector2(0.075, 0.62),
    new THREE.Vector2(0.058, 0.74),
    new THREE.Vector2(0.098, 0.84),
    new THREE.Vector2(0.105, 0.90),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterPts, 18));

  // 13° 弧跨精确弦长：2 * R * sin(6.5°)
  const dRad = THREE.MathUtils.degToRad(13);
  const baySpan = 2 * radius * Math.sin(dRad * 0.5);
  const archHalfOuter = baySpan * 0.5;
  const archHalfInner = Math.max(0.9, archHalfOuter - 0.48);
  const archRise = 2.05;
  const entabY = 6.0 + archRise;

  // 真正 3D 倒角挤出哥特尖拱券（外拱壁 + 尖拱净口）
  const archShape = new THREE.Shape();
  archShape.moveTo(-archHalfOuter, 0.0);
  archShape.lineTo(-archHalfOuter, archRise + 0.38);
  archShape.lineTo(archHalfOuter, archRise + 0.38);
  archShape.lineTo(archHalfOuter, 0.0);
  archShape.lineTo(archHalfInner, 0.0);
  archShape.quadraticCurveTo(archHalfInner * 0.92, archRise * 0.62, 0.0, archRise);
  archShape.quadraticCurveTo(-archHalfInner * 0.92, archRise * 0.62, -archHalfInner, 0.0);
  archShape.closePath();

  const archDepth = 0.58;
  const archExtrudeGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
    depth: archDepth,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  archExtrudeGeo.translate(0, 0, -archDepth * 0.5);
  // 将拱壁挤出 UV 缩放至建筑尺度，使卡拉拉大理石脉络自然舒展
  const aUv = archExtrudeGeo.attributes.uv;
  if (aUv) {
    for (let i = 0; i < aUv.count; i++) {
      aUv.setXY(i, aUv.getX(i) * 0.24, aUv.getY(i) * 0.24);
    }
    aUv.needsUpdate = true;
  }

  // 内层金色尖拱线脚肋条（沿双侧二次贝塞尔挤管）
  const innerCurveL = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-archHalfInner, 0.02, 0.24),
    new THREE.Vector3(-archHalfInner * 0.92, archRise * 0.62, 0.24),
    new THREE.Vector3(0.0, archRise, 0.24)
  );
  const innerCurveR = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(archHalfInner, 0.02, 0.24),
    new THREE.Vector3(archHalfInner * 0.92, archRise * 0.62, 0.24),
    new THREE.Vector3(0.0, archRise, 0.24)
  );
  const archTrimLGeo = tracker.geo(new THREE.TubeGeometry(innerCurveL, 16, 0.052, 8, false));
  const archTrimRGeo = tracker.geo(new THREE.TubeGeometry(innerCurveR, 16, 0.052, 8, false));
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.28, 0.045, 8, 18));
  const keystoneGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.14, 0.44, 6));
  const keyGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  const entabBeamGeo = tracker.geo(new THREE.BoxGeometry(baySpan + 0.18, 0.42, 0.92));
  const entabBlueGeo = tracker.geo(new THREE.BoxGeometry(baySpan + 0.12, 0.16, 0.96));
  const entabGoldGeo = tracker.geo(new THREE.BoxGeometry(baySpan + 0.22, 0.075, 1.04));

  const plinthRailGeo = tracker.geo(new THREE.BoxGeometry(baySpan - 0.72, 0.22, 0.42));
  const plinthBlueGeo = tracker.geo(new THREE.BoxGeometry(baySpan - 0.74, 0.08, 0.46));
  const handRailGeo = tracker.geo(new THREE.BoxGeometry(baySpan - 0.68, 0.14, 0.46));
  const handRailGoldGeo = tracker.geo(new THREE.BoxGeometry(baySpan - 0.66, 0.05, 0.50));

  const colonnadeGems = [];

  for (let wIdx = 0; wIdx < wingAnglesList.length; wIdx++) {
    const angles = wingAnglesList[wIdx];
    const pierPositions = [];

    // 1. 放置本翼每根哥特多束簇柱
    for (let i = 0; i < angles.length; i++) {
      const rad = THREE.MathUtils.degToRad(angles[i]);
      const px = Math.cos(rad) * radius;
      const pz = Math.sin(rad) * radius;
      pierPositions.push({ x: px, z: pz, rad });

      const pier = new THREE.Group();
      pier.position.set(px, 0, pz);
      pier.lookAt(0, 0, 0);

      const base = new THREE.Mesh(pierBaseGeo, marbleMat);
      const blueBase = new THREE.Mesh(pierBluePlinthGeo, royalBlueMarbleMat);
      blueBase.position.y = 0.28;
      const core = new THREE.Mesh(pierCoreGeo, marbleMat);
      core.position.y = 0.64 + shaftH * 0.5;
      core.castShadow = true;
      pier.add(base, blueBase, core);

      // 4 根半嵌式哥特附柱组成真正簇柱断面
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2;
        const col = new THREE.Mesh(colonnetteGeo, marbleMat);
        col.position.set(Math.cos(ca) * 0.36, 0.64 + shaftH * 0.5, Math.sin(ca) * 0.36);
        pier.add(col);
      }

      // 中段鎏金束腰箍环
      const waist = new THREE.Mesh(pierWaistGeo, champagneMat);
      waist.rotation.x = Math.PI * 0.5;
      waist.position.y = 0.64 + shaftH * 0.48;
      pier.add(waist);

      // 雕花柱头 + 鎏金环 + 冠板 + 顶部哥特尖塔与冰青棱晶
      const cap = new THREE.Mesh(pierCapGeo, marbleMat);
      cap.position.y = 0.64 + shaftH - 0.06;
      const capGold = new THREE.Mesh(capGoldRingGeo, champagneMat);
      capGold.rotation.x = Math.PI * 0.5;
      capGold.position.y = 0.64 + shaftH + 0.16;
      const abacus = new THREE.Mesh(capAbacusGeo, marbleMat);
      abacus.position.y = 0.64 + shaftH + 0.54;

      const pinBaseY = entabY + 0.58;
      const pinPlinth = new THREE.Mesh(pinnaclePlinthGeo, marbleMat);
      pinPlinth.position.y = pinBaseY + 0.10;
      const pinShaft = new THREE.Mesh(pinnacleShaftGeo, marbleMat);
      pinShaft.position.y = pinBaseY + 0.76;
      const pinSpire = new THREE.Mesh(pinnacleSpireGeo, marbleMat);
      pinSpire.position.y = pinBaseY + 2.00;
      const pinCollar = new THREE.Mesh(capGoldRingGeo, champagneMat);
      pinCollar.scale.setScalar(0.45);
      pinCollar.rotation.x = Math.PI * 0.5;
      pinCollar.position.y = pinBaseY + 1.40;
      const pinGem = new THREE.Mesh(pinnacleGemGeo, iceGlassMat);
      pinGem.position.y = pinBaseY + 2.82;
      pinGem.scale.set(0.75, 1.55, 0.75);
      colonnadeGems.push({ mesh: pinGem, baseY: pinBaseY + 2.82, phase: wIdx * 3.1 + i * 0.85 });

      pier.add(cap, capGold, abacus, pinPlinth, pinShaft, pinSpire, pinCollar, pinGem);
      root.add(pier);
    }

    // 2. 在相邻簇柱间架设哥特尖拱券 + 檐口 + 雕花宝瓶栏杆
    for (let i = 0; i < pierPositions.length - 1; i++) {
      const pA = pierPositions[i];
      const pB = pierPositions[i + 1];
      const midX = (pA.x + pB.x) * 0.5;
      const midZ = (pA.z + pB.z) * 0.5;
      const dx = pB.x - pA.x;
      const dz = pB.z - pA.z;
      const rotY = -Math.atan2(dz, dx);

      const bayGroup = new THREE.Group();
      bayGroup.position.set(midX, 0, midZ);
      bayGroup.rotation.y = rotY;

      // 3D 倒角哥特尖拱券 + 内侧香槟金拱肋 + 拱顶锁石与菱形徽章
      const archMesh = new THREE.Mesh(archExtrudeGeo, marbleMat);
      archMesh.position.y = 6.0;
      const trimL = new THREE.Mesh(archTrimLGeo, champagneMat);
      trimL.position.y = 6.0;
      const trimR = new THREE.Mesh(archTrimRGeo, champagneMat);
      trimR.position.y = 6.0;
      const keystone = new THREE.Mesh(keystoneGeo, marbleMat);
      keystone.position.set(0, 6.0 + archRise + 0.08, 0.08);
      const keyGem = new THREE.Mesh(keyGemGeo, champagneMat);
      keyGem.position.set(0, 6.0 + archRise + 0.08, 0.36);

      // 拱肩双侧镂空星环浮雕装饰
      [-archHalfOuter * 0.62, archHalfOuter * 0.62].forEach((sx) => {
        const spRing = new THREE.Mesh(spandrelRingGeo, champagneMat);
        spRing.position.set(sx, 6.0 + archRise * 0.72, 0.28);
        bayGroup.add(spRing);
      });

      // 柱廊顶部贯通雪瓷大理石檐口 + 皇家蓝饰带 + 香槟金压条
      const entab = new THREE.Mesh(entabBeamGeo, marbleMat);
      entab.position.y = entabY + 0.42;
      const entabBlue = new THREE.Mesh(entabBlueGeo, royalBlueMarbleMat);
      entabBlue.position.y = entabY + 0.36;
      const entabGold = new THREE.Mesh(entabGoldGeo, champagneMat);
      entabGold.position.y = entabY + 0.64;

      // 底部雕花宝瓶栏杆（底槛 + 皇家蓝线脚 + 7 根 Lathe 宝瓶柱 + 雕花金边扶手）
      const plinth = new THREE.Mesh(plinthRailGeo, marbleMat);
      plinth.position.y = 0.11;
      const plinthBlue = new THREE.Mesh(plinthBlueGeo, royalBlueMarbleMat);
      plinthBlue.position.y = 0.14;
      const handrail = new THREE.Mesh(handRailGeo, marbleMat);
      handrail.position.y = 1.18;
      const handrailGold = new THREE.Mesh(handRailGoldGeo, champagneMat);
      handrailGold.position.y = 1.26;
      bayGroup.add(archMesh, trimL, trimR, keystone, keyGem, entab, entabBlue, entabGold, plinth, plinthBlue, handrail, handrailGold);

      const balCount = 7;
      const balSpan = Math.max(1.2, baySpan - 1.32);
      for (let b = 0; b < balCount; b++) {
        const bx = -balSpan * 0.5 + (b / Math.max(1, balCount - 1)) * balSpan;
        const bal = new THREE.Mesh(balusterGeo, marbleMat);
        bal.position.set(bx, 0.22, 0);
        bayGroup.add(bal);
      }

      root.add(bayGroup);
    }
  }

  return { group: root, colonnadeGems };
}

/** 构建两侧悬浮宏伟黄铜星象副浑天仪（3 轴嵌套黄铜刻度环 + 子午指针轴 + 悬浮冰晶星核） */
function buildSatelliteArmillary(THREE, tracker, { brassMat, champagneMat, iceGlassMat, scale = 1.0 }) {
  const root = new THREE.Group();
  const outerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.35, 0.095, 10, 48)), brassMat);
  const midRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.88, 0.075, 10, 44)), champagneMat);
  midRing.rotation.set(0.55, 0.3, 0.2);
  const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.055, 8, 36)), brassMat);
  innerRing.rotation.set(-0.62, 0.8, 0.35);
  const axisNeedle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 5.4, 8)), champagneMat);
  axisNeedle.rotation.z = 0.38;
  const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.52, 0)), iceGlassMat);
  starCore.scale.set(0.85, 1.35, 0.85);
  root.add(outerRing, midRing, innerRing, axisNeedle, starCore);
  root.scale.setScalar(scale);
  return { group: root, outerRing, midRing, innerRing, starCore };
}

/**
 * 构建 4 位原著宿敌/挚友的独立 3D 全息轮廓与专属环绕魔导武器虚影
 * 0: 贝阿特丽丝（绯金皇家剑意 + 火凤晶刃）
 * 1: 爱丽丝（翠青疾风螺旋 + 疾旋风羽光环）
 * 2: 诺艾儿（圣银星辰圣光 + 双翼光羽几何体）
 * 3: 艾诺（极寒深蓝霜域 + 六棱冰晶长枪阵）
 */
function buildRivalHologramSet(THREE, tracker, worldTex) {
  const root = new THREE.Group();
  root.position.set(0, 0.08, -0.6);

  // 共享全息材质配置与角色档案
  const rivals = [
    {
      id: 'beatrice',
      name: '贝阿特丽丝',
      title: '绯金皇家剑意',
      primary: 0xff6b57,
      accent: 0xf5d07a,
      quote: '贝阿特丽丝幻影：「希尔维亚，拿出你真正的冰霜剑意来——可别在梦里放水呀！」',
    },
    {
      id: 'alice',
      name: '爱丽丝',
      title: '翠青疾风螺旋',
      primary: 0x34d399,
      accent: 0xa7f3d0,
      quote: '爱丽丝幻影：「风速可不会等你咏唱完哦？来试试追上这道翠青疾风吧！」',
    },
    {
      id: 'noelle',
      name: '诺艾儿',
      title: '圣银星辰光羽',
      primary: 0xdbeafe,
      accent: 0xfef08a,
      quote: '诺艾儿幻影：「星辉见证着姐妹间的约定——让我看看你如今守护他人的觉悟吧。」',
    },
    {
      id: 'aino',
      name: '艾诺',
      title: '极寒深蓝霜域',
      primary: 0x38bdf8,
      accent: 0x1d4ed8,
      quote: '艾诺幻影：「冰之理，贵在澄明而非蛮力。接住这八道六棱寒枪，再谈极境。」',
    },
  ];

  // 冲天属性光柱（高 14 单位，待机态彻底隐藏，仅唤醒宿敌幻影时优雅升起）
  const pillarMat = createAttributePillarMaterial(THREE, tracker);
  pillarMat.uniforms.uIntensity.value = 0.0;
  const pillarMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.05, 2.05, 14.0, 28, 1, true)),
    pillarMat
  );
  pillarMesh.position.y = 7.0;
  pillarMesh.visible = false;
  root.add(pillarMesh);

  // 地面双层旋转投影全息星环（待机态完全隐藏，仅唤醒宿敌幻影时优雅升起，杜绝主角脚底同心白圈）
  const baseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const baseRingOut = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.95, 2.10, 48)), baseRingMat);
  baseRingOut.rotation.x = -Math.PI * 0.5;
  baseRingOut.position.y = 0.03;
  baseRingOut.visible = false;
  const baseRingIn = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.18, 1.26, 36)), baseRingMat);
  baseRingIn.rotation.x = -Math.PI * 0.5;
  baseRingIn.position.y = 0.045;
  baseRingIn.visible = false;
  root.add(baseRingOut, baseRingIn);

  // 扫描重塑光环（切换宿敌时自下而上急速掠过）
  const scanRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.055, 8, 40)), scanRingMat);
  scanRing.rotation.x = Math.PI * 0.5;
  scanRing.visible = false;
  root.add(scanRing);

  // 待机态微星印（默认隐藏，避免与希尔维亚站位重叠成脚底光圈）
  const standbyGroup = new THREE.Group();
  standbyGroup.visible = false;
  const standbyMat = createHologramMaterial(THREE, tracker, { primary: 0x67e8f9, accent: 0xf5d07a, opacity: 0.36 });
  const standbyCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.20, 0)), standbyMat);
  standbyCore.position.y = 0.16;
  standbyCore.scale.set(0.85, 1.20, 0.85);
  const standbyOrbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 8, 40)), standbyMat);
  standbyOrbit.position.y = 0.06;
  standbyOrbit.rotation.x = Math.PI * 0.5;
  standbyGroup.add(standbyCore, standbyOrbit);
  root.add(standbyGroup);

  /** 工具：构建通用优雅少女全息雕像人偶基底（不同角色再叠穿披风/发饰/姿态差异） */
  function createElegantFigure(holoMat, { skirtTop = 0.28, skirtBot = 0.88, skirtH = 1.25, cape = false, ponyTail = false, crown = false } = {}) {
    const fg = new THREE.Group();
    // 飘逸裙摆
    const skirt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(skirtTop, skirtBot, skirtH, 16, 1, true)), holoMat);
    skirt.position.y = 0.24 + skirtH * 0.5;
    fg.add(skirt);
    // 束腰与优雅上身
    const bodice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.19, 0.68, 12)), holoMat);
    bodice.position.y = 0.24 + skirtH + 0.3;
    fg.add(bodice);
    // 披肩/双肩轮廓
    const shoulders = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 12, 8)), holoMat);
    shoulders.scale.set(1.38, 0.52, 0.72);
    shoulders.position.y = 0.24 + skirtH + 0.56;
    fg.add(shoulders);
    // 头部与长发轮廓
    const headY = 0.24 + skirtH + 0.94;
    const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 14, 12)), holoMat);
    head.position.y = headY;
    const hair = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.05, 10, 1, true)), holoMat);
    hair.position.set(0, headY - 0.36, -0.14);
    hair.rotation.x = 0.18;
    fg.add(head, hair);

    // 优雅双臂轮廓
    const armGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.055, 0.72, 8));
    const armL = new THREE.Mesh(armGeo, holoMat);
    armL.position.set(-0.36, headY - 0.52, 0.08);
    armL.rotation.set(-0.22, 0, 0.35);
    const armR = new THREE.Mesh(armGeo, holoMat);
    armR.position.set(0.38, headY - 0.44, 0.18);
    armR.rotation.set(-0.55, 0, -0.45);
    fg.add(armL, armR);

    if (cape) {
      const capeM = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.35, 0.98, 1.75, 12, 1, true, -Math.PI * 0.45, Math.PI * 0.9)), holoMat);
      capeM.position.set(0, 1.38, -0.18);
      capeM.rotation.x = 0.12;
      fg.add(capeM);
    }
    if (ponyTail) {
      const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.95, 8)), holoMat);
      tail.position.set(0.08, headY - 0.15, -0.34);
      tail.rotation.x = 0.72;
      fg.add(tail);
    }
    if (crown) {
      const cr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 6, 18)), holoMat);
      cr.rotation.x = Math.PI * 0.5;
      cr.position.y = headY + 0.24;
      fg.add(cr);
    }
    return fg;
  }

  // 组装 4 位宿敌独立模型组
  const avatarPacks = rivals.map((rv, idx) => {
    const packGroup = new THREE.Group();
    packGroup.visible = false;
    root.add(packGroup);

    const holoMat = createHologramMaterial(THREE, tracker, {
      primary: rv.primary,
      accent: rv.accent,
      opacity: 0.92,
    });
    const weaponMat = createHologramMaterial(THREE, tracker, {
      primary: rv.accent,
      accent: 0xffffff,
      opacity: 0.96,
    });

    // 1. 人偶主体
    const body = createElegantFigure(holoMat, {
      skirtTop: idx === 1 ? 0.24 : 0.28,
      skirtBot: idx === 2 ? 1.02 : idx === 1 ? 0.68 : 0.85,
      skirtH: idx === 1 ? 0.95 : 1.32,
      cape: idx === 0 || idx === 3,
      ponyTail: idx === 0 || idx === 1,
      crown: idx === 0 || idx === 2 || idx === 3,
    });
    packGroup.add(body);

    // 2. 专属环绕魔导武器虚影容器
    const weapons = new THREE.Group();
    packGroup.add(weapons);

    if (idx === 0) {
      // 贝阿特丽丝：6 柄环绕金红火凤晶刃 + 烈焰剑意光环
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sword = new THREE.Group();
        const blade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 1.52, 4)), weaponMat);
        blade.position.y = 0.76;
        const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.07, 0.08)), weaponMat);
        const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 6)), weaponMat);
        hilt.position.y = -0.18;
        sword.add(blade, guard, hilt);
        sword.position.set(Math.cos(a) * 1.95, 1.65 + Math.sin(i * 1.7) * 0.42, Math.sin(a) * 1.95);
        sword.rotation.set(0.32, -a, -0.28);
        weapons.add(sword);
      }
      const flameRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.045, 8, 48)), weaponMat);
      flameRing.rotation.set(Math.PI * 0.5 + 0.22, 0, 0.14);
      flameRing.position.y = 1.7;
      weapons.add(flameRing);
    } else if (idx === 1) {
      // 爱丽丝：双层倾斜疾旋风羽光环 + 12 枚翡翠风刃
      for (let tier = 0; tier < 2; tier++) {
        const ringG = new THREE.Group();
        ringG.position.y = 1.25 + tier * 0.85;
        ringG.rotation.set(tier === 0 ? 0.35 : -0.32, 0, tier === 0 ? -0.24 : 0.28);
        const r = 1.75 + tier * 0.42;
        const windTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.038, 8, 48)), weaponMat);
        windTorus.rotation.x = Math.PI * 0.5;
        ringG.add(windTorus);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const feather = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.82, 3)), weaponMat);
          feather.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
          feather.rotation.set(Math.PI * 0.5, 0, -a);
          ringG.add(feather);
        }
        weapons.add(ringG);
      }
    } else if (idx === 2) {
      // 诺艾儿：对称宏伟「双翼光羽几何体」（左右各 6 枚棱晶圣羽 + 背后圣银星轮）
      const wings = new THREE.Group();
      wings.position.set(0, 1.95, -0.32);
      const wingL = new THREE.Group();
      const wingR = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const len = 1.48 - i * 0.14;
        const fGeo = tracker.geo(new THREE.ConeGeometry(0.13, len, 4));
        const fL = new THREE.Mesh(fGeo, weaponMat);
        fL.position.set(-0.55 - i * 0.26, 0.42 - i * 0.16, -i * 0.05);
        fL.rotation.z = 0.72 + i * 0.16;
        wingL.add(fL);
        const fR = new THREE.Mesh(fGeo, weaponMat);
        fR.position.set(0.55 + i * 0.26, 0.42 - i * 0.16, -i * 0.05);
        fR.rotation.z = -(0.72 + i * 0.16);
        wingR.add(fR);
      }
      const halo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.035, 8, 40)), weaponMat);
      halo.position.set(0, 0.45, -0.18);
      wings.add(wingL, wingR, halo);
      wings.userData = { wingL, wingR };
      weapons.add(wings);
    } else {
      // 艾诺：8 杆悬空列阵「六棱冰晶长枪阵」+ 背后霜纹六芒轮
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lance = new THREE.Group();
        const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 6)), weaponMat);
        const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.095, 0.68, 6)), weaponMat);
        tip.position.y = 1.24;
        const tail = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), weaponMat);
        tail.position.y = -0.95;
        lance.add(shaft, tip, tail);
        lance.position.set(Math.cos(a) * 2.05, 1.95 + (i % 2) * 0.45, Math.sin(a) * 2.05);
        // 枪尖略向前外方蓄势齐指
        lance.rotation.set(Math.PI * 0.44, -a, 0.12);
        weapons.add(lance);
      }
      const frostWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.45, 0.04, 6, 6)), weaponMat);
      frostWheel.position.set(0, 2.15, -0.45);
      weapons.add(frostWheel);
    }

    // 专属氛围光晕精灵
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: rv.primary,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.y = 1.85;
    aura.scale.set(4.2, 5.2, 1);
    packGroup.add(aura);

    return {
      def: rv,
      group: packGroup,
      body,
      weapons,
      holoMat,
      weaponMat,
      auraMat,
    };
  });

  // 中央全息动态点光源（总 5 盏中的第 1 盏）
  const holoLight = new THREE.PointLight(0x67e8f9, 2.4, 15, 1.6);
  holoLight.position.set(0, 2.4, 0.4);
  root.add(holoLight);

  let activeIndex = -1; // -1 为待机星核，0~3 对应四位宿敌
  let revealProg = 1.0;
  let switchFlash = 0.0;

  return {
    group: root,
    rivals,
    getActiveDef() {
      return activeIndex >= 0 ? rivals[activeIndex] : null;
    },
    cycleNext() {
      activeIndex = (activeIndex + 1) % rivals.length;
      revealProg = 0.0;
      switchFlash = 1.0;
      standbyGroup.visible = false;
      baseRingOut.visible = true;
      baseRingIn.visible = true;
      pillarMesh.visible = true;
      avatarPacks.forEach((p, i) => { p.group.visible = i === activeIndex; });
      const rv = rivals[activeIndex];
      pillarMat.uniforms.uColorA.value.setHex(rv.primary);
      pillarMat.uniforms.uColorB.value.setHex(rv.accent);
      baseRingMat.color.setHex(rv.primary);
      scanRingMat.color.setHex(rv.accent);
      holoLight.color.setHex(rv.primary);
      return rv;
    },
    update(dt, elapsed, flowTime, resonanceLevel) {
      if (revealProg < 1.0) {
        revealProg = Math.min(1.0, revealProg + dt * 1.15);
      }
      switchFlash = Math.max(0.0, switchFlash - dt * 1.4);

      pillarMat.uniforms.uTime.value = elapsed;
      const isActive = activeIndex >= 0;
      pillarMesh.visible = isActive;
      pillarMat.uniforms.uIntensity.value = isActive ? (0.34 + switchFlash * 0.36 + resonanceLevel * 0.12) : 0.0;

      baseRingOut.visible = isActive;
      baseRingIn.visible = isActive;
      baseRingOut.rotation.z = flowTime * 0.35;
      baseRingIn.rotation.z = -flowTime * 0.58;
      baseRingMat.opacity = isActive ? (0.48 + switchFlash * 0.22) : 0.0;

      // 扫描重塑光环升腾
      if (revealProg < 0.99) {
        scanRing.visible = true;
        scanRing.position.y = revealProg * 3.85;
        scanRingMat.opacity = Math.sin(revealProg * Math.PI) * 0.92;
        scanRing.scale.setScalar(1.0 + (1.0 - revealProg) * 0.35);
      } else {
        scanRing.visible = false;
      }

      if (!isActive) {
        standbyMat.uniforms.uTime.value = elapsed;
        standbyCore.rotation.y = flowTime * 0.65;
        standbyCore.position.y = 0.16 + Math.sin(elapsed * 2.1) * 0.03;
        standbyOrbit.rotation.z = -flowTime * 0.72;
        standbyOrbit.position.y = 0.06;
        holoLight.intensity = 0.72 + Math.sin(elapsed * 2.4) * 0.16;
      } else {
        const p = avatarPacks[activeIndex];
        p.holoMat.uniforms.uTime.value = elapsed;
        p.holoMat.uniforms.uReveal.value = revealProg;
        p.holoMat.uniforms.uPulse.value = switchFlash + resonanceLevel * 0.25;
        p.weaponMat.uniforms.uTime.value = elapsed;
        p.weaponMat.uniforms.uReveal.value = revealProg;
        p.weaponMat.uniforms.uPulse.value = switchFlash + resonanceLevel * 0.35;

        p.body.position.y = Math.sin(elapsed * 2.0) * 0.08;
        p.body.rotation.y = Math.sin(elapsed * 0.65) * 0.16;

        if (activeIndex === 0) {
          p.weapons.rotation.y = flowTime * 0.72;
        } else if (activeIndex === 1) {
          p.weapons.children.forEach((tierG, ti) => {
            tierG.rotation.y = flowTime * (ti === 0 ? 1.85 : -2.35);
          });
        } else if (activeIndex === 2) {
          const wings = p.weapons.children[0];
          const flap = Math.sin(elapsed * 2.2) * 0.18;
          wings.userData.wingL.rotation.y = 0.18 + flap;
          wings.userData.wingR.rotation.y = -0.18 - flap;
          wings.children[2].rotation.z = flowTime * 0.55;
        } else if (activeIndex === 3) {
          p.weapons.rotation.y = -flowTime * 0.52;
          p.weapons.children[p.weapons.children.length - 1].rotation.z = flowTime * 0.9;
        }

        holoLight.intensity = Math.min(4.6, 1.95 + switchFlash * 1.65 + resonanceLevel * 0.45);
      }
    },
  };
}

/** 构建 6 道主电弧 + 6 道副分支的 3D 动态冰蓝雷电弧系统（共振与暴风雨触发） */
function buildDynamicLightningSystem(THREE, tracker) {
  const group = new THREE.Group();
  const mainSegs = 16;
  const branchSegs = 8;

  // 6 组环绕擂台的立体起止锚点（精准连结哥特柱廊尖顶、记忆晶门霜星王冠与外翼）
  const spans = [
    { a: new THREE.Vector3(-17.8, 7.6, -6.2), b: new THREE.Vector3(-9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(-9.6, 8.2, -14.8), b: new THREE.Vector3(0.0, 8.6, -5.5) },
    { a: new THREE.Vector3(0.0, 8.6, -5.5),   b: new THREE.Vector3(9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(9.6, 8.2, -14.8),  b: new THREE.Vector3(17.8, 7.6, -6.2) },
    { a: new THREE.Vector3(-12.2, 0.4, 4.2),  b: new THREE.Vector3(-4.5, 6.4, -3.8) },
    { a: new THREE.Vector3(12.2, 0.4, 4.2),   b: new THREE.Vector3(4.5, 6.4, -3.8) },
  ];

  const mainMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const branchMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const arcs = spans.map((sp, idx) => {
    const pos = new Float32Array((mainSegs + 1) * 3);
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const line = new THREE.Line(geo, idx % 2 === 0 ? coreMat : mainMat);
    group.add(line);

    const bPos = new Float32Array((branchSegs + 1) * 3);
    const bGeo = tracker.geo(new THREE.BufferGeometry());
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bLine = new THREE.Line(bGeo, branchMat);
    group.add(bLine);

    return { sp, pos, geo, line, bPos, bGeo, bLine, phase: idx * 1.13 };
  });

  let jitterAccum = 0;

  function regenerate(intensity, shrinkScale) {
    for (let k = 0; k < arcs.length; k++) {
      const arc = arcs[k];
      const ax = arc.sp.a.x * shrinkScale;
      const ay = arc.sp.a.y;
      const az = arc.sp.a.z * shrinkScale;
      const bx = arc.sp.b.x * shrinkScale;
      const by = arc.sp.b.y;
      const bz = arc.sp.b.z * shrinkScale;

      let midX = 0, midY = 0, midZ = 0;
      const amp = 0.65 + intensity * 0.55;

      for (let i = 0; i <= mainSegs; i++) {
        const t = i / mainSegs;
        const env = Math.sin(t * Math.PI);
        const x = ax + (bx - ax) * t + (Math.random() - 0.5) * amp * env * 1.45;
        const y = ay + (by - ay) * t + (Math.random() - 0.5) * amp * env * 1.65;
        const z = az + (bz - az) * t + (Math.random() - 0.5) * amp * env * 1.25;
        arc.pos[i * 3] = x;
        arc.pos[i * 3 + 1] = y;
        arc.pos[i * 3 + 2] = z;
        if (i === Math.floor(mainSegs * 0.5)) {
          midX = x; midY = y; midZ = z;
        }
      }
      arc.geo.attributes.position.needsUpdate = true;

      // 从主弧中段向擂台或斜上分叉放电
      const dirX = (Math.random() - 0.5) * 4.5;
      const dirY = -1.6 - Math.random() * 2.8;
      const dirZ = (Math.random() - 0.5) * 3.8;
      for (let i = 0; i <= branchSegs; i++) {
        const t = i / branchSegs;
        const env = Math.sin(t * Math.PI);
        arc.bPos[i * 3] = midX + dirX * t + (Math.random() - 0.5) * 0.55 * env;
        arc.bPos[i * 3 + 1] = Math.max(0.15, midY + dirY * t + (Math.random() - 0.5) * 0.55 * env);
        arc.bPos[i * 3 + 2] = midZ + dirZ * t + (Math.random() - 0.5) * 0.55 * env;
      }
      arc.bGeo.attributes.position.needsUpdate = true;
    }
  }

  return {
    group,
    update(dt, elapsed, activeStrength, shrinkScale = 1.0, goldTint = 0.0) {
      if (activeStrength <= 0.02) {
        group.visible = false;
        return;
      }
      group.visible = true;
      jitterAccum += dt;
      if (jitterAccum >= 0.045) {
        jitterAccum = 0;
        regenerate(activeStrength, shrinkScale);
      }
      const flicker = 0.65 + 0.35 * Math.sin(elapsed * 42.0);
      mainMat.opacity = Math.min(0.95, activeStrength * 0.85 * flicker);
      coreMat.opacity = Math.min(1.0, activeStrength * 0.95 * (0.7 + 0.3 * Math.cos(elapsed * 53.0)));
      branchMat.opacity = Math.min(0.8, activeStrength * 0.65 * flicker);
      mainMat.color.setHex(goldTint > 0.45 ? 0xf5d07a : 0x7dd3fc);
      branchMat.color.setHex(goldTint > 0.45 ? 0x67e8f9 : 0x38bdf8);
    },
  };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全克隆并设置独立平铺参数（绝不污染共享贴图缓存）
  function cloneRepeatTex(srcTex, rx = 1, ry = 1, { srgb = false } = {}) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb && 'SRGBColorSpace' in THREE) {
      t.colorSpace = THREE.SRGBColorSpace;
    } else if (!srgb && 'NoColorSpace' in THREE) {
      t.colorSpace = THREE.NoColorSpace;
    }
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链读取大理石 / 金属 PBR 法线与粗糙度通道（兼容 texLib 与 worldTex）
  function resolvePbrNormal(preferredTex, fallbackKey, rx = 1, ry = 1) {
    const raw = preferredTex || worldTex?.normals?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry, { srgb: false }) : null;
  }

  function resolvePbrRough(preferredTex, fallbackKey, rx = 1, ry = 1) {
    const raw = preferredTex || worldTex?.roughness?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry, { srgb: false }) : null;
  }

  function pbrParams(baseOpts, { normalMap = null, normalScale = 0.75, roughnessMap = null } = {}) {
    const out = Object.assign({}, baseOpts);
    if (normalMap) {
      out.normalMap = normalMap;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (roughnessMap) out.roughnessMap = roughnessMap;
    return out;
  }

  // ==========================================================================
  // 阶段 1 & 2：专属程序化纹理与雪瓷蓝金 PBR 材质集（全量挂载大理石与金属法线）
  // ==========================================================================
  const runeTex = createArenaRuneTexture(THREE, tracker);
  const goldTrackTex = createOrbitalTrackTexture(THREE, tracker, '#f5d07a', '#67e8f9');
  const cyanTrackTex = createOrbitalTrackTexture(THREE, tracker, '#38bdf8', '#fef08a');
  const marbleTex = createFrostMarbleTexture(THREE, tracker);
  const chronoTex = createChronoDialTexture(THREE, tracker);

  const marbleNorm = resolvePbrNormal(texLib?.marble?.normalMap, 'marble', 2.0, 2.0);
  const marbleRough = resolvePbrRough(texLib?.marble?.roughnessMap, 'marble', 2.0, 2.0);
  const metalNorm = resolvePbrNormal(null, 'iron', 2.0, 2.0);
  const metalRough = resolvePbrRough(null, 'iron', 2.0, 2.0);
  const iceNorm = resolvePbrNormal(texLib?.iceCrystal?.normalMap, 'marble', 1.5, 1.5);

  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xf0f6ff,
    map: marbleTex,
    roughness: 0.42,
    metalness: 0.08,
  }, {
    normalMap: marbleNorm,
    normalScale: 0.76,
    roughnessMap: marbleRough,
  })));
  const royalBlueMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x1658eb,
    emissive: 0x0b1f56,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.18,
  }, {
    normalMap: marbleNorm,
    normalScale: 0.68,
    roughnessMap: marbleRough,
  })));
  // 专供擂台阶梯石板与圣殿主台阶的雪瓷/皇家蓝大理石方砖 PBR 材质（砖缝哑光 0.90-0.95 vs 砖心丝缎微润 0.26-0.39）
  const arenaFloorSlabTex = createArenaMarbleSlabPbrSet(THREE, tracker, {
    size: 512, cols: 4, rows: 4,
    baseRgb: [232, 241, 252], veinRgb: [130, 165, 212], goldVeinRgb: [226, 194, 118], groutRgb: [88, 110, 148],
    repeatX: 4, repeatY: 2, seed: 3109, normalStrength: 4.0,
  });
  const arenaFloorSlabMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    map: arenaFloorSlabTex.map,
    normalMap: arenaFloorSlabTex.normalMap,
    normalScale: new THREE.Vector2(1.08, 1.08),
    roughnessMap: arenaFloorSlabTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.06,
    envMapIntensity: 0.52,
  }));
  const arenaRoyalSlabTex = createArenaMarbleSlabPbrSet(THREE, tracker, {
    size: 512, cols: 3, rows: 2,
    baseRgb: [30, 92, 224], veinRgb: [110, 178, 246], goldVeinRgb: [236, 204, 128], groutRgb: [14, 34, 86],
    repeatX: 1, repeatY: 1, seed: 3347, normalStrength: 3.8,
  });
  const arenaRoyalSlabMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: arenaRoyalSlabTex.map,
    normalMap: arenaRoyalSlabTex.normalMap,
    normalScale: new THREE.Vector2(1.02, 1.02),
    roughnessMap: arenaRoyalSlabTex.roughnessMap,
    emissive: 0x0b1f56,
    emissiveIntensity: 0.24,
    roughness: 1.0,
    metalness: 0.14,
    envMapIntensity: 0.48,
  }));
  const champagneMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xf6daa0,
    emissive: 0x947028,
    emissiveIntensity: 0.40,
    roughness: 0.28,
    metalness: 0.62,
  }, {
    normalMap: metalNorm,
    normalScale: 0.48,
    roughnessMap: metalRough,
  })));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xebd08c,
    emissive: 0x826020,
    emissiveIntensity: 0.34,
    roughness: 0.30,
    metalness: 0.64,
  }, {
    normalMap: metalNorm,
    normalScale: 0.56,
    roughnessMap: metalRough,
  })));
  const iceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0x9cdfff,
    emissive: 0x1668c8,
    emissiveIntensity: 0.50,
    roughness: 0.09,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.84,
  }, {
    normalMap: iceNorm,
    normalScale: 0.42,
  })));

  // 深蓝 -> 冰晶青渐变多面裂纹冰晶材质（专供双圣坛主晶与大柱脚冰晶簇，严控 emissiveIntensity <= 0.72 且零 transmission）
  const crackedIceTexBlue = createCrackedIceCrystalTextures(THREE, tracker, {
    bottomHex: '#0a2159',
    midHex: '#1550cf',
    upperHex: '#35b4f0',
    tipHex: '#a8e3ff',
    crackHex: '#8ee4ff',
    seed: 109,
  });
  const crackedIceTexGoldFrost = createCrackedIceCrystalTextures(THREE, tracker, {
    bottomHex: '#0d255e',
    midHex: '#1d58cc',
    upperHex: '#48b8ea',
    tipHex: '#d8e9ff',
    crackHex: '#e8cf86',
    seed: 211,
  });
  const deepCrackedIceMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xbce6ff,
    map: crackedIceTexBlue.map,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: crackedIceTexBlue.emissiveMap,
    emissiveIntensity: 0.60,
    roughness: 0.11,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true,
    transparent: true,
    opacity: 0.91,
  }, {
    normalMap: iceNorm,
    normalScale: 0.48,
  })));
  const altarBlueDialTex = createAltarStarDialTexture(THREE, tracker, 'rgba(125, 211, 252, 0.78)');
  const altarGoldDialTex = createAltarStarDialTexture(THREE, tracker, 'rgba(244, 215, 142, 0.84)');
  const steleInscriptionTex = createMemorySteleInscriptionTexture(THREE, tracker, H);

  // ==========================================================================
  // 1. 浩瀚旋转银河星云云海（3 层自定义 GLSL 深空星海平面）
  // ==========================================================================
  const nebulaLayers = [
    { y: -7.5,  r: 86, seed: 1.1, spin: 0.042, op: 0.64 },
    { y: -13.5, r: 108, seed: 2.7, spin: -0.028, op: 0.52 },
    { y: 19.5,  r: 96, seed: 4.3, spin: 0.022, op: 0.22 },
  ].map((cfg) => {
    const mat = createNebulaCloudMaterial(THREE, tracker, {
      layerSeed: cfg.seed,
      spinSpeed: cfg.spin,
      opacity: cfg.op,
    });
    const geo = tracker.geo(new THREE.PlaneGeometry(cfg.r * 2, cfg.r * 2, 1, 1));
    geo.rotateX(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.y;
    group.add(mesh);
    return { mesh, mat };
  });

  // ==========================================================================
  // 2. 多层阶梯大理石决斗台配镶金魔法阵石面 + 飞扶壁托架与倒锥冰晶基底
  // ==========================================================================
  const ARENA_RADIUS = 17.2;
  const arenaSurfaceMat = createArenaMirrorMaterial(THREE, tracker, runeTex);
  const arenaTopGeo = tracker.geo(new THREE.CircleGeometry(ARENA_RADIUS, 96));
  arenaTopGeo.rotateX(-Math.PI * 0.5);
  const arenaTop = new THREE.Mesh(arenaTopGeo, arenaSurfaceMat);
  arenaTop.receiveShadow = true;
  group.add(arenaTop);

  // 镶金魔法阵大理石立体嵌条（同心香槟金魔法圆环，平贴星雪镜面无水洼遮挡）
  [6.35, 11.45, 16.55].forEach((rInlay, idx) => {
    const goldInlayRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rInlay, idx === 2 ? 0.072 : 0.040, 12, 96)),
      champagneMat
    );
    goldInlayRing.rotation.x = Math.PI * 0.5;
    goldInlayRing.position.y = 0.012;
    group.add(goldInlayRing);
  });

  const zodiacSlabGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.026, 0.54));
  const zodiacSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.032, 2.35));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const zSlab = new THREE.Mesh(zodiacSlabGeo, arenaRoyalSlabMat);
    zSlab.position.set(ca * 15.65, 0.013, sa * 15.65);
    zSlab.rotation.y = -a + Math.PI * 0.5;
    const zSpoke = new THREE.Mesh(zodiacSpokeGeo, champagneMat);
    zSpoke.position.set(ca * 14.3, 0.016, sa * 14.3);
    zSpoke.rotation.y = -a + Math.PI * 0.5;
    group.add(zSlab, zSpoke);
  }

  // 一层决斗台雕花雪瓷大理石边沿 + 香槟金阶鼻环
  const bevelRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(ARENA_RADIUS + 0.10, 0.24, 14, 96)),
    marbleMat
  );
  bevelRing.rotation.x = Math.PI * 0.5;
  bevelRing.position.y = -0.06;
  const goldTrim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(ARENA_RADIUS + 0.32, 0.085, 10, 96)),
    champagneMat
  );
  goldTrim.rotation.x = Math.PI * 0.5;
  goldTrim.position.y = 0.03;
  group.add(bevelRing, goldTrim);

  // 二层宽阔大理石回廊阶梯台（y = -0.22，承托整圈哥特尖拱大理石柱廊与雕花宝瓶栏杆！）
  const STEP2_R = 19.35;
  const step2Deck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(STEP2_R, STEP2_R + 0.16, 0.48, 64)),
    arenaFloorSlabMat
  );
  step2Deck.position.y = -0.46;
  step2Deck.receiveShadow = true;
  const step2BlueFascia = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(STEP2_R + 0.12, STEP2_R + 0.14, 0.18, 64, 1, true)),
    arenaRoyalSlabMat
  );
  step2BlueFascia.position.y = -0.46;
  const step2GoldNose = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(STEP2_R + 0.04, 0.095, 10, 96)),
    champagneMat
  );
  step2GoldNose.rotation.x = Math.PI * 0.5;
  step2GoldNose.position.y = -0.22;
  group.add(step2Deck, step2BlueFascia, step2GoldNose);

  // 三层宏伟下沉裙台阶沿（y = -0.70 ~ -1.28，完整呈现三层阶梯竞技场层次）
  const STEP3_R = 20.15;
  const step3Deck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(STEP3_R, STEP3_R - 0.55, 0.62, 48)),
    arenaFloorSlabMat
  );
  step3Deck.position.y = -1.01;
  const step3GoldRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(STEP3_R + 0.02, 0.085, 10, 96)),
    brassMat
  );
  step3GoldRing.rotation.x = Math.PI * 0.5;
  step3GoldRing.position.y = -0.70;
  group.add(step3Deck, step3GoldRing);

  // 外缘 24 枚冰青棱晶锚点（沿顶层阶沿环布，克制控曝防白斑）
  const edgeAnchorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8e6ff,
    emissive: 0x2a9be8,
    emissiveIntensity: 0.66,
    roughness: 0.16,
  }));
  const edgeAnchorGeo = tracker.geo(new THREE.OctahedronGeometry(0.26, 0));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const m = new THREE.Mesh(edgeAnchorGeo, edgeAnchorMat);
    m.position.set(Math.cos(a) * (ARENA_RADIUS + 0.22), 0.16, Math.sin(a) * (ARENA_RADIUS + 0.22));
    m.scale.set(0.75, 1.65, 0.75);
    group.add(m);
  }

  // 擂台下方悬浮倒锥水晶基底 + 12 道哥特石质飞扶壁托架 + 16 根下垂冰晶棱刺
  const underGroup = new THREE.Group();
  group.add(underGroup);

  const upperSlab = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(ARENA_RADIUS * 0.96, ARENA_RADIUS * 0.80, 1.45, 32)),
    marbleMat
  );
  upperSlab.position.y = -1.95;
  const midTier = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(ARENA_RADIUS * 0.74, ARENA_RADIUS * 0.42, 2.6, 16)),
    marbleMat
  );
  midTier.position.y = -3.85;
  const crystalKeel = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(ARENA_RADIUS * 0.44, 9.2, 8)),
    iceGlassMat
  );
  crystalKeel.rotation.x = Math.PI;
  crystalKeel.position.y = -9.2;
  underGroup.add(upperSlab, midTier, crystalKeel);

  // 12 道环绕台底的精雕阶梯哥特飞扶壁石肋托架（ExtrudeGeometry 倒角弧线牛腿 + 鎏金脊线）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(2.65, 0);
  corbelShape.lineTo(2.65, -0.55);
  corbelShape.quadraticCurveTo(1.75, -0.95, 1.15, -2.15);
  corbelShape.quadraticCurveTo(0.70, -3.15, 0.0, -3.65);
  corbelShape.closePath();
  const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.58,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  corbelGeo.translate(-1.32, 1.65, -0.29);
  const corbelGoldGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 2.55));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cGrp = new THREE.Group();
    cGrp.position.set(Math.cos(a) * 15.8, -2.35, Math.sin(a) * 15.8);
    cGrp.rotation.y = -a;
    const corbel = new THREE.Mesh(corbelGeo, marbleMat);
    const goldSpine = new THREE.Mesh(corbelGoldGeo, champagneMat);
    goldSpine.rotation.y = Math.PI * 0.5;
    goldSpine.position.set(0.05, 1.54, 0);
    cGrp.add(corbel, goldSpine);
    underGroup.add(cGrp);
  }

  // 16 根环绕下垂的冰晶棱刺
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = ARENA_RADIUS * (0.62 + (i % 3) * 0.14);
    const len = 3.4 + (i % 4) * 1.5;
    const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.45 + (i % 2) * 0.22, len, 6)), iceGlassMat);
    spike.rotation.x = Math.PI + (Math.sin(a) * 0.14);
    spike.rotation.z = -Math.cos(a) * 0.14;
    spike.position.set(Math.cos(a) * rad, -1.9 - len * 0.46, Math.sin(a) * rad);
    underGroup.add(spike);
  }

  // 底部浮空反重力星环与冷辉点光源（总 5 盏中的第 2 盏）
  const keelRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const keelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(7.2, 0.14, 8, 48)), keelRingMat);
  keelRing.rotation.x = Math.PI * 0.5;
  keelRing.position.y = -6.4;
  underGroup.add(keelRing);

  const underLight = new THREE.PointLight(0x38bdf8, 2.2, 24, 1.6);
  underLight.position.set(0, -4.5, 4.0);
  underGroup.add(underLight);

  // ==========================================================================
  // 3. 3 道高穹巨型黄铜星象浑天仪环 + 左右两座悬浮副浑天仪（全环最低点 >= 10.78m，严守凌驾柱廊檐口之上）
  // ==========================================================================
  const orbitRingConfigs = [
    {
      radius: 30.8,
      baseY: 14.2,
      tubeWidth: 0.78,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x67e8f9,
      trackTex: goldTrackTex,
      nodeCount: 18,
      tiltX: THREE.MathUtils.degToRad(6.0),
      tiltZ: THREE.MathUtils.degToRad(2.2),
      spinSpeed: 0.12,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 28.8,
      baseY: 17.8,
      tubeWidth: 0.64,
      primaryHex: 0x67e8f9,
      secondaryHex: 0xf5d07a,
      trackTex: cyanTrackTex,
      nodeCount: 16,
      tiltX: THREE.MathUtils.degToRad(-2.2),
      tiltZ: THREE.MathUtils.degToRad(-2.0),
      spinSpeed: -0.17,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 27.2,
      baseY: 16.0,
      tubeWidth: 0.56,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x93c5fd,
      trackTex: goldTrackTex,
      nodeCount: 14,
      tiltX: THREE.MathUtils.degToRad(7.2),
      tiltZ: THREE.MathUtils.degToRad(2.4),
      spinSpeed: 0.22,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
  ];
  const orbitalRings = orbitRingConfigs.map((cfg) => {
    const rObj = buildOrbitalRing(THREE, tracker, cfg);
    rObj.baseY = cfg.baseY;
    rObj.pivot.position.set(0, cfg.baseY, -1.2);
    group.add(rObj.pivot);
    return rObj;
  });

  // 左右两翼悬浮黄铜星象副浑天仪（对称构图，外拓避开柱廊与浮柱）
  const satelliteArmillaries = [
    { x: -23.6, y: 12.6, z: -14.8, scale: 1.08, dir: 1 },
    { x: 23.6,  y: 12.6, z: -14.8, scale: 1.08, dir: -1 },
  ].map((sp) => {
    const arm = buildSatelliteArmillary(THREE, tracker, { brassMat, champagneMat, iceGlassMat, scale: sp.scale });
    arm.group.position.set(sp.x, sp.y, sp.z);
    group.add(arm.group);
    return Object.assign(arm, { baseY: sp.y, dir: sp.dir });
  });

  // 慢镜缩圈贴地警戒星霜光幕（激活星霜极限共振时向内紧缩点亮）
  const shrinkRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shrinkWall = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(16.2, 16.2, 2.4, 72, 1, true)),
    shrinkRingMat
  );
  shrinkWall.position.y = 1.2;
  group.add(shrinkWall);

  // ==========================================================================
  // 4a. 环绕式雪瓷蓝金哥特尖拱大理石柱廊（12 簇柱 + 10 跨尖拱券 + 雕花宝瓶栏杆）
  // ==========================================================================
  const colonnade = buildGothicColonnade(THREE, tracker, {
    radius: 18.25,
    baseY: -0.22,
    marbleMat,
    royalBlueMarbleMat,
    champagneMat,
    iceGlassMat,
  });
  group.add(colonnade.group);

  // ==========================================================================
  // 4b. 外圈凌空 8 根切面星霜浮柱（外拓至 R = 27.0 且精准错开哥特柱廊尖塔，彻底移除 1px 线框连弧）
  // ==========================================================================
  const pillarAnglesDeg = [-162.5, -136.5, -110.5, -96.5, -83.5, -69.5, -43.5, -17.5];
  const pillars = pillarAnglesDeg.map((deg, idx) => {
    const rad = THREE.MathUtils.degToRad(deg);
    const dist = 27.0;
    const h = 5.4 + (idx % 3) * 1.05 + (idx === 3 || idx === 4 ? 1.25 : 0);
    const p = buildBrokenCrystalPillar(THREE, tracker, worldTex, marbleTex, {
      height: h,
      seed: idx + 1,
      marbleNormal: marbleNorm,
      marbleRough: marbleRough,
      metalNormal: metalNorm,
      metalRough: metalRough,
    });
    p.group.position.set(Math.cos(rad) * dist, 1.55 + (idx % 2) * 0.65, Math.sin(rad) * dist);
    p.group.lookAt(0, p.group.position.y, 0);
    group.add(p.group);
    return p;
  });

  // ==========================================================================
  // 5. 正后方宏伟「记忆晶门」（x: 0, z: -5.5，拱顶 y ≈ 8.02、霜星王冠 y ≈ 8.60，1080p 完整取景留空）
  // ==========================================================================
  const memoryGate = new THREE.Group();
  memoryGate.position.set(0, 0, -5.5);
  group.add(memoryGate);

  // 门前收敛至 z = -2.85 的厚实雕花圣殿两级主台阶：厚倒角雪瓷踏板 + 三面皇家蓝踢面 + 香槟金全周压边 + 两侧雕花抱鼓侧腮
  // 第一级宽厚石基与加厚微挑踏板（y = 0 ~ 0.25）
  const step1Body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.68, 0.20, 2.92)), arenaFloorSlabMat);
  step1Body.position.set(0, 0.10, 1.15);
  step1Body.receiveShadow = true;
  const step1Tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.92, 0.068, 3.04)), arenaFloorSlabMat);
  step1Tread.position.set(0, 0.222, 1.15);
  step1Tread.receiveShadow = true;
  const step1BlueFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.74, 0.11, 0.055)), arenaRoyalSlabMat);
  step1BlueFront.position.set(0, 0.115, 2.615);
  const step1GoldFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.98, 0.044, 0.085)), champagneMat);
  step1GoldFront.position.set(0, 0.252, 2.655);
  const step1GoldUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.80, 0.030, 0.065)), champagneMat);
  step1GoldUnder.position.set(0, 0.042, 2.625);
  memoryGate.add(step1Body, step1Tread, step1BlueFront, step1GoldFront, step1GoldUnder);

  // 第二级加厚微挑踏板与全周金线脚（y = 0.25 ~ 0.50）
  const step2Body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.52, 0.20, 2.12)), arenaFloorSlabMat);
  step2Body.position.set(0, 0.35, 0.65);
  step2Body.receiveShadow = true;
  const step2Tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.76, 0.068, 2.24)), arenaFloorSlabMat);
  step2Tread.position.set(0, 0.472, 0.65);
  step2Tread.receiveShadow = true;
  const step2BlueFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.58, 0.11, 0.055)), arenaRoyalSlabMat);
  step2BlueFront.position.set(0, 0.365, 1.715);
  const step2GoldFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.82, 0.044, 0.085)), champagneMat);
  step2GoldFront.position.set(0, 0.502, 1.755);
  memoryGate.add(step2Body, step2Tread, step2BlueFront, step2GoldFront);

  // 左右两侧全周压边线脚与雕花阶梯抱鼓侧腮（告别薄片裸积木）
  for (const sgn of [-1, 1]) {
    // 一二阶侧面皇家蓝嵌带与香槟金压边
    const side1Blue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.11, 2.94)), royalBlueMarbleMat);
    side1Blue.position.set(sgn * 3.35, 0.115, 1.15);
    const side1Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.042, 3.06)), champagneMat);
    side1Gold.position.set(sgn * 3.455, 0.252, 1.15);
    const side2Blue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.11, 2.14)), royalBlueMarbleMat);
    side2Blue.position.set(sgn * 2.77, 0.365, 0.65);
    const side2Gold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.042, 2.26)), champagneMat);
    side2Gold.position.set(sgn * 2.875, 0.502, 0.65);

    // 雕花雪瓷抱鼓护腮石（上段齐二阶、下段齐一阶，带香槟金压顶与前缘宝珠柱头）
    const cheekUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.62, 1.65)), marbleMat);
    cheekUpper.position.set(sgn * 3.02, 0.31, 0.85);
    cheekUpper.castShadow = true;
    cheekUpper.receiveShadow = true;
    const cheekUpperCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.055, 1.72)), champagneMat);
    cheekUpperCap.position.set(sgn * 3.02, 0.64, 0.85);

    const cheekLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.42, 0.98)), marbleMat);
    cheekLower.position.set(sgn * 3.02, 0.21, 2.14);
    cheekLower.castShadow = true;
    cheekLower.receiveShadow = true;
    const cheekLowerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.050, 1.04)), champagneMat);
    cheekLowerCap.position.set(sgn * 3.02, 0.44, 2.14);

    // 前缘雕花雪瓷小新柱 + 香槟金宝珠顶饰
    const newelBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 0.54, 32)), marbleMat);
    newelBase.position.set(sgn * 3.02, 0.27, 2.52);
    const newelGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.020, 10, 32)), champagneMat);
    newelGoldRing.rotation.x = Math.PI * 0.5;
    newelGoldRing.position.set(sgn * 3.02, 0.52, 2.52);
    const newelOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 20, 14)), champagneMat);
    newelOrb.position.set(sgn * 3.02, 0.63, 2.52);

    memoryGate.add(
      side1Blue, side1Gold, side2Blue, side2Gold,
      cheekUpper, cheekUpperCap, cheekLower, cheekLowerCap,
      newelBase, newelGoldRing, newelOrb
    );
  }

  // 双重尖拱冰晶巨框（左右哥特四附柱簇柱 + 36 段圆滑雕花柱础柱头 + 皇家蓝金镶条 + 外偏碎冰过渡深蓝裂纹冰晶簇）
  const gateBasePts = [
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.72, 0.26),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.50, 0.60),
  ];
  const gateBaseGeo = tracker.geo(new THREE.LatheGeometry(gateBasePts, 36));
  const gateCapPts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.58, 0.16),
    new THREE.Vector2(0.70, 0.32),
    new THREE.Vector2(0.72, 0.44),
  ];
  const gateCapGeo = tracker.geo(new THREE.LatheGeometry(gateCapPts, 36));

  // 多面六棱不对称裂纹冰晶柱几何构造器（零黑蓝基岩硬切，底部由碎冰晶柔滑过渡贴地）
  function createFacetedCrystalSpireGeo(rad, shaftH, tipH) {
    const pts = [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(rad * 1.06, 0.02),
      new THREE.Vector2(rad * 0.96, shaftH * 0.55),
      new THREE.Vector2(rad * 0.80, shaftH),
      new THREE.Vector2(0.004, shaftH + tipH),
    ];
    return tracker.geo(new THREE.LatheGeometry(pts, 6));
  }
  const wingHeroGeo = createFacetedCrystalSpireGeo(0.24, 1.52, 0.68);
  const wingMidGeo = createFacetedCrystalSpireGeo(0.17, 1.06, 0.48);
  const wingSubGeo = createFacetedCrystalSpireGeo(0.125, 0.68, 0.34);
  const wingFragGeo = createFacetedCrystalSpireGeo(0.085, 0.28, 0.18);

  [-2.20, 2.20].forEach((px) => {
    const sgn = px < 0 ? -1 : 1;
    const colBase = new THREE.Mesh(gateBaseGeo, marbleMat);
    colBase.position.set(px, 0.50, 0);
    const colBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 10, 36)), champagneMat);
    colBaseGold.rotation.x = Math.PI * 0.5;
    colBaseGold.position.set(px, 0.74, 0);
    const colBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 36)), royalBlueMarbleMat);
    colBlueBand.position.set(px, 0.80, 0);
    const colShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.42, 4.30, 36)), marbleMat);
    colShaft.position.set(px, 3.17, 0);
    // 四周纤细半圆附柱组成圣殿哥特簇柱
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2;
      const subCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.145, 4.30, 20)), marbleMat);
      subCol.position.set(px + Math.cos(ca) * 0.35, 3.17, Math.sin(ca) * 0.35);
      memoryGate.add(subCol);
    }
    const midBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.50, 0.050, 12, 36)), champagneMat);
    midBand.rotation.x = Math.PI * 0.5;
    midBand.position.set(px, 3.18, 0);
    const colCap = new THREE.Mesh(gateCapGeo, marbleMat);
    colCap.position.set(px, 5.24, 0);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.16, 0.98)), champagneMat);
    colGold.position.set(px, 5.68, 0);
    memoryGate.add(colBase, colBaseGold, colBlueBand, colShaft, midBand, colCap, colGold);

    // 侧翼护卫深蓝裂纹冰晶簇：外移至 x = ±4.02, z = 0.08（世界 z = -5.42），彻底避开底阶 step1Tread (±3.46) 与 side1Gold (±3.49) 零硬切！
    const wingGroup = new THREE.Group();
    wingGroup.name = sgn < 0 ? 'gate_left_crystal_cluster' : 'gate_right_crystal_cluster';
    wingGroup.position.set(sgn * 4.02, 0.0, 0.08);

    // 7 枚高低错落深蓝->冰晶青裂纹主副晶柱（向外斜展，内缘严守距台阶边缘 >= 0.20m）
    const spireSpecs = [
      { geo: wingHeroGeo, x: 0.08 * sgn, z: 0.02, rx: 0.08, ry: 0.3, rz: -sgn * 0.20, sc: 1.04 },
      { geo: wingMidGeo,  x: 0.32 * sgn, z: 0.16, rx: 0.18, ry: 1.1, rz: -sgn * 0.34, sc: 1.00 },
      { geo: wingMidGeo,  x: 0.26 * sgn, z: -0.22, rx: -0.20, ry: 2.2, rz: -sgn * 0.28, sc: 0.94 },
      { geo: wingSubGeo,  x: -0.06 * sgn, z: 0.26, rx: 0.28, ry: 0.8, rz: -sgn * 0.12, sc: 0.90 },
      { geo: wingSubGeo,  x: 0.44 * sgn, z: -0.06, rx: -0.08, ry: 1.7, rz: -sgn * 0.44, sc: 0.88 },
      { geo: wingSubGeo,  x: 0.14 * sgn, z: 0.34, rx: 0.36, ry: 2.9, rz: -sgn * 0.18, sc: 0.82 },
      { geo: wingSubGeo,  x: -0.04 * sgn, z: -0.28, rx: -0.32, ry: 3.8, rz: -sgn * 0.14, sc: 0.78 },
    ];
    for (let k = 0; k < spireSpecs.length; k++) {
      const sp = spireSpecs[k];
      const m = new THREE.Mesh(sp.geo, deepCrackedIceMat);
      m.position.set(sp.x, -0.02, sp.z);
      m.rotation.set(sp.rx, sp.ry, sp.rz);
      m.scale.setScalar(sp.sc);
      m.castShadow = true;
      m.receiveShadow = true;
      wingGroup.add(m);
    }

    // 9 枚贴地环绕碎冰晶棱片（柔滑过渡衔接石面地基，内侧严控不碰阶边）
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2 + (sgn < 0 ? 0.2 : 0.6);
      const rDist = 0.24 + (f % 3) * 0.11;
      const fx = Math.cos(a) * rDist;
      const fz = Math.sin(a) * rDist;
      const clampedX = sgn < 0 ? Math.min(fx, 0.12) : Math.max(fx, -0.12);
      const frag = new THREE.Mesh(wingFragGeo, f % 2 === 0 ? deepCrackedIceMat : iceGlassMat);
      frag.position.set(clampedX, -0.01, fz);
      frag.rotation.set(Math.sin(a) * 0.46, a, -Math.cos(a) * 0.46);
      const fsc = 0.72 + (f % 3) * 0.22;
      frag.scale.set(fsc * 1.15, fsc * 0.88, fsc * 1.05);
      wingGroup.add(frag);
    }
    memoryGate.add(wingGroup);
  });

  // 双重尖拱圆弧（精确三角函数解：springY = 5.76 严格坐落于 colGold 顶面 [±1.71, ±2.69]，archR = 2.55, archOffset = 0.35 -> 4 道拱脚全部稳落柱冠零腰斩零悬空！）
  const springY = 5.76;
  const archOffset = 0.35;
  const archR = 2.55;
  const archArc = Math.acos(THREE.MathUtils.clamp(archOffset / archR, -1, 1));
  const archApexY = springY + Math.sqrt(archR * archR - archOffset * archOffset); // ≈ 8.286
  const archOuterL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.24, 12, 36, archArc)), marbleMat);
  archOuterL.position.set(archOffset, springY, 0);
  archOuterL.rotation.z = Math.PI - archArc;
  const archOuterR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.24, 12, 36, archArc)), marbleMat);
  archOuterR.position.set(-archOffset, springY, 0);
  archOuterR.rotation.z = 0.0;
  // 皇家蓝外拱肋 + 内层尖拱冰晶光肋 + 同源尖拱香槟金内肋（落脚 x ∈ [±1.83, ±2.38] 100% 坐实 colGold 顶面零悬空）
  const blueR = archR + 0.18;
  const blueArc = Math.acos(THREE.MathUtils.clamp(archOffset / blueR, -1, 1));
  const blueArchL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(blueR, 0.072, 10, 32, blueArc)), royalBlueMarbleMat);
  blueArchL.position.set(archOffset, springY, 0.10);
  blueArchL.rotation.z = Math.PI - blueArc;
  const blueArchR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(blueR, 0.072, 10, 32, blueArc)), royalBlueMarbleMat);
  blueArchR.position.set(-archOffset, springY, 0.10);
  blueArchR.rotation.z = 0.0;
  const innerR = 2.30;
  const innerArc = Math.acos(THREE.MathUtils.clamp(archOffset / innerR, -1, 1));
  const archIceL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.080, 10, 32, innerArc)), iceGlassMat);
  archIceL.position.set(archOffset, springY, 0.15);
  archIceL.rotation.z = Math.PI - innerArc;
  const archIceR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.080, 10, 32, innerArc)), iceGlassMat);
  archIceR.position.set(-archOffset, springY, 0.15);
  archIceR.rotation.z = 0.0;
  const goldR = 2.18;
  const goldArc = Math.acos(THREE.MathUtils.clamp(archOffset / goldR, -1, 1));
  const archGoldL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(goldR, 0.050, 10, 32, goldArc)), champagneMat);
  archGoldL.position.set(archOffset, springY, 0.20);
  archGoldL.rotation.z = Math.PI - goldArc;
  const archGoldR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(goldR, 0.050, 10, 32, goldArc)), champagneMat);
  archGoldR.position.set(-archOffset, springY, 0.20);
  archGoldR.rotation.z = 0.0;
  const gateKeystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.20, 0.56, 8)), marbleMat);
  gateKeystone.position.set(0, archApexY, 0.06);
  memoryGate.add(archOuterL, archOuterR, blueArchL, blueArchR, archIceL, archIceR, archGoldL, archGoldR, gateKeystone);

  // 顶部宏伟「霜星王冠」（随新拱顶精准抬升至 y = 8.86，洁净哥特冰晶拱顶零门牌零文字）
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, archApexY + 0.58, 0.10);
  memoryGate.add(crownGroup);
  const crownGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceGlassMat);
  crownGem.scale.set(0.80, 1.48, 0.80);
  const crownHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.032, 10, 32)), champagneMat);
  crownGroup.add(crownGem, crownHalo);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.082, i % 2 === 0 ? 0.86 : 0.54, 4)), champagneMat);
    ray.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    crownGroup.add(ray);
  }

  // 记忆晶门内部旋转星漩门幕 Shader（精准收束于新主拱金肋内廓 springY=5.76 ~ apex=7.86）
  const portalApexY = springY + Math.sqrt(Math.max(0.1, (goldR - 0.06) * (goldR - 0.06) - archOffset * archOffset));
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-1.76, 0.50);
  portalShape.lineTo(-1.76, springY);
  portalShape.quadraticCurveTo(-1.62, springY + (portalApexY - springY) * 0.70, 0, portalApexY);
  portalShape.quadraticCurveTo(1.62, springY + (portalApexY - springY) * 0.70, 1.76, springY);
  portalShape.lineTo(1.76, 0.50);
  portalShape.closePath();
  const portalGeo = tracker.geo(new THREE.ShapeGeometry(portalShape, 28));
  // 归一化 ShapeGeometry 的 UV 至 [0, 1]
  const pPos = portalGeo.attributes.position;
  const pUv = portalGeo.attributes.uv;
  const portalSpanY = Math.max(1.0, portalApexY - 0.50);
  for (let i = 0; i < pPos.count; i++) {
    pUv.setXY(i, (pPos.getX(i) + 1.76) / 3.52, (pPos.getY(i) - 0.50) / portalSpanY);
  }
  pUv.needsUpdate = true;
  const memoryPortalMat = createMemoryPortalMaterial(THREE, tracker);
  const memoryPortalMesh = new THREE.Mesh(portalGeo, memoryPortalMat);
  memoryPortalMesh.name = 'memory_gate_portal_vortex';
  memoryPortalMesh.position.z = -0.06;
  memoryGate.add(memoryPortalMesh);

  // 记忆晶门轻柔圣光点光源（总 5 盏中的第 3 盏，克制强度防洗白门幕与人物）+ 仅烘托拱顶的极柔高空微纱
  const gateLight = new THREE.PointLight(0x7dd3fc, 0.85, 13, 1.8);
  gateLight.position.set(0, 5.4, 0.9);
  memoryGate.add(gateLight);

  const gateShaft = H.createVolumetricShaft(tracker, {
    topR: 0.72,
    botR: 1.55,
    height: 5.2,
    color: 0x3b82f6,
    opacity: 0.022,
  });
  gateShaft.mesh.position.set(0, 6.45, 0.45);
  gateShaft.mesh.rotation.set(0.14, 0, 0);
  memoryGate.add(gateShaft.mesh);

  // ==========================================================================
  // 6. 其余 3 处连通出口专属地标建筑 + buildPortalsFromMeta 落位
  // ==========================================================================
  // 6a. 左后方「星光凯旋石门」-> training (x: -14.2, z: -1.45；3A 凹槽双柱 + 阶梯基座 + 倒角哥特尖拱 + 冰晶锁石)
  const trainingGate = new THREE.Group();
  trainingGate.position.set(-14.2, 0, -1.45);
  trainingGate.rotation.y = Math.PI * 0.42;
  const trainingStepGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 1.18));
  const trainingStep = new THREE.Mesh(trainingStepGeo, arenaFloorSlabMat);
  trainingStep.position.y = 0.07;
  const trainingStepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.99, 0.04, 1.21)), champagneMat);
  trainingStepTrim.position.y = 0.14;
  trainingGate.add(trainingStep, trainingStepTrim);

  const trainingColH = 2.58;
  const trainingColBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.36, 0.20, 18));
  const trainingColBlueGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.31, 0.09, 18));
  const trainingColShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, trainingColH, 20));
  const trainingFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, trainingColH - 0.12, 8));
  const trainingColNeckGeo = tracker.geo(new THREE.TorusGeometry(0.25, 0.024, 10, 24));
  const trainingColCapGeo = tracker.geo(new THREE.CylinderGeometry(0.33, 0.23, 0.18, 18));
  const trainingAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.68));
  const trainingCapTopY = 0.14 + trainingColH + 0.28;
  [-1.06, 1.06].forEach((ox) => {
    const pBase = new THREE.Mesh(trainingColBaseGeo, marbleMat);
    pBase.position.set(ox, 0.24, 0);
    const pBlue = new THREE.Mesh(trainingColBlueGeo, royalBlueMarbleMat);
    pBlue.position.set(ox, 0.36, 0);
    const pCol = new THREE.Mesh(trainingColShaftGeo, marbleMat);
    pCol.position.set(ox, 0.14 + trainingColH * 0.5, 0);
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(trainingFluteGeo, marbleMat);
      fl.position.set(ox + Math.cos(fa) * 0.23, 0.14 + trainingColH * 0.5, Math.sin(fa) * 0.23);
      trainingGate.add(fl);
    }
    const pNeck = new THREE.Mesh(trainingColNeckGeo, champagneMat);
    pNeck.rotation.x = Math.PI * 0.5;
    pNeck.position.set(ox, 0.14 + trainingColH, 0);
    const pCap = new THREE.Mesh(trainingColCapGeo, marbleMat);
    pCap.position.set(ox, 0.14 + trainingColH + 0.09, 0);
    const pAbacus = new THREE.Mesh(trainingAbacusGeo, marbleMat);
    pAbacus.position.set(ox, 0.14 + trainingColH + 0.22, 0);
    const pAbacusGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.71, 0.035, 0.71)), champagneMat);
    pAbacusGold.position.set(ox, trainingCapTopY - 0.01, 0);
    trainingGate.add(pBase, pBlue, pCol, pNeck, pCap, pAbacus, pAbacusGold);
  });
  const trArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.12, 12, 36, Math.PI)), marbleMat);
  trArchOuter.position.y = trainingCapTopY - 0.02;
  const trArchBlue = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.036, 10, 32, Math.PI)), royalBlueMarbleMat);
  trArchBlue.position.set(0, trainingCapTopY - 0.02, 0.06);
  const trainingArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.044, 10, 32, Math.PI)), champagneMat);
  trainingArch.position.set(0, trainingCapTopY - 0.02, 0.06);
  const trKeystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.11, 0.34, 8)), marbleMat);
  trKeystone.position.set(0, trainingCapTopY + 1.06, 0.04);
  const trKeyGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), iceGlassMat);
  trKeyGem.scale.set(0.82, 1.45, 0.82);
  trKeyGem.position.set(0, trainingCapTopY + 1.32, 0.04);
  const trainingHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null, color: 0xf5d07a, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  trainingHalo.position.y = 2.05;
  trainingHalo.scale.set(2.5, 2.9, 1);
  trainingGate.add(trArchOuter, trArchBlue, trainingArch, trKeystone, trKeyGem, trainingHalo);
  group.add(trainingGate);

  // 6b. 左前方「梦境星镜」-> dorm (x: -14.2, z: 1.55；阶梯雪瓷台基 + 洛可可鎏金托臂紧固承托 + 椭圆双环哥特星镜 + 顶冠霜星)
  const dormMirror = new THREE.Group();
  dormMirror.position.set(-14.2, 0, 1.55);
  dormMirror.rotation.y = Math.PI * 0.32;
  const dmBaseProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.82, 0.09),
    new THREE.Vector2(0.68, 0.17),
    new THREE.Vector2(0.58, 0.28),
    new THREE.Vector2(0.64, 0.36),
    new THREE.Vector2(0.005, 0.38),
  ];
  const mirrorStand = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(dmBaseProfile, 32)), marbleMat);
  const dmBlueBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.69, 0.74, 0.075, 32)), royalBlueMarbleMat);
  dmBlueBelt.position.y = 0.135;
  const dmTopGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.63, 0.022, 10, 32)), champagneMat);
  dmTopGold.rotation.x = Math.PI * 0.5;
  dmTopGold.position.y = 0.36;
  // 左右鎏金卷涡托臂精准焊接台基与镜框外侧（彻底消灭悬空缝隙）
  for (const sgn of [-1, 1]) {
    const dmArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.42, 0.35, 0),
      new THREE.Vector3(sgn * 0.74, 0.58, 0),
      new THREE.Vector3(sgn * 0.88, 1.05, 0),
      new THREE.Vector3(sgn * 0.84, 1.58, 0),
    ]);
    const dmArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(dmArmCurve, 18, 0.030, 10, false)), champagneMat);
    const dmClasp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 12, 10)), champagneMat);
    dmClasp.position.set(sgn * 0.84, 1.58, 0);
    dormMirror.add(dmArm, dmClasp);
  }
  const mirrorFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.088, 12, 40)), champagneMat);
  mirrorFrame.scale.set(0.84, 1.34, 1.0);
  mirrorFrame.position.y = 1.68;
  const mirrorInnerFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.032, 10, 36)), royalBlueMarbleMat);
  mirrorInnerFrame.scale.set(0.84, 1.34, 1.0);
  mirrorInnerFrame.position.set(0, 1.68, 0.03);
  const mirrorBackShell = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.90, 32)), royalBlueMarbleMat);
  mirrorBackShell.scale.set(0.82, 1.32, 1.0);
  mirrorBackShell.position.set(0, 1.68, -0.045);
  const mirrorGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.88, 32)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbfdbfe,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.36,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }))
  );
  mirrorGlass.scale.set(0.82, 1.32, 1.0);
  mirrorGlass.position.set(0, 1.68, 0.015);
  const dmCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 8, 24)), champagneMat);
  dmCrestRing.position.set(0, 3.08, 0.02);
  const dmCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), iceGlassMat);
  dmCrestGem.scale.set(0.80, 1.48, 0.80);
  dmCrestGem.position.set(0, 3.08, 0.02);
  dormMirror.add(mirrorStand, dmBlueBelt, dmTopGold, mirrorFrame, mirrorInnerFrame, mirrorBackShell, mirrorGlass, dmCrestRing, dmCrestGem);
  group.add(dormMirror);

  // 6c. 最右侧「星辉裂隙碑坛」-> training_field (x: 14.2, z: 0.2；阶梯星纹基座 + 双层六棱切面冰晶核 + 双倾香槟金星环 + 8 枚多面浮晶)
  const riftGroup = new THREE.Group();
  riftGroup.position.set(14.2, 0, 0.2);
  riftGroup.rotation.y = -Math.PI * 0.45;
  const riftPlinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.92, 1.06, 0.16, 24)), marbleMat);
  riftPlinthA.position.y = 0.08;
  const riftPlinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.78, 0.84, 0.10, 24)), royalBlueMarbleMat);
  riftPlinthBlue.position.y = 0.20;
  const riftPlinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.84, 0.024, 10, 32)), champagneMat);
  riftPlinthGold.rotation.x = Math.PI * 0.5;
  riftPlinthGold.position.y = 0.25;
  const riftRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.026, 10, 40)), champagneMat);
  riftRingOuter.position.y = 2.05;
  riftRingOuter.rotation.set(0.32, 0.18, 0.12);
  const riftRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.82, 0.020, 10, 36)), champagneMat);
  riftRingInner.position.y = 2.05;
  riftRingInner.rotation.set(-0.42, -0.35, 0.28);
  riftGroup.add(riftPlinthA, riftPlinthBlue, riftPlinthGold, riftRingOuter, riftRingInner);

  const riftCore = new THREE.Group();
  riftCore.position.y = 2.05;
  const riftCoreOuter = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -1.24),
      new THREE.Vector2(0.34, -0.35),
      new THREE.Vector2(0.38, 0.18),
      new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.004, 1.32),
    ], 6)),
    iceGlassMat
  );
  const riftCoreInner = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.26, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcffafe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.12,
      transparent: true,
      opacity: 0.84,
      flatShading: true,
    }))
  );
  riftCoreInner.scale.set(0.68, 2.65, 0.68);
  riftCore.add(riftCoreOuter, riftCoreInner);
  riftGroup.add(riftCore);

  const riftFacetShardGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.24),
    new THREE.Vector2(0.095, -0.04),
    new THREE.Vector2(0.082, 0.14),
    new THREE.Vector2(0.003, 0.34),
  ], 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const shard = new THREE.Mesh(riftFacetShardGeo, i % 2 === 0 ? deepCrackedIceMat : iceGlassMat);
    shard.position.set(Math.cos(a) * 1.18, 2.05 + Math.sin(a) * 1.32, (i % 2 - 0.5) * 0.28);
    shard.rotation.set(0.22 * (i % 2 === 0 ? 1 : -1), a, a * 0.45);
    shard.scale.setScalar(0.84 + (i % 3) * 0.14);
    riftGroup.add(shard);
  }
  group.add(riftGroup);

  // 权威连通出口注册（4 个出口零重叠，间距均 >= 3.0）
  const portalOverrides = {
    training: { x: -14.2, z: -1.45, spawnX: -12.1, spawnZ: -1.15, radius: 1.95, color: 0xf5d07a },
    dorm: { x: -14.2, z: 1.55, spawnX: -12.0, spawnZ: 1.4, radius: 1.95, color: 0x93c5fd },
    ice_palace_mind: { x: 0.0, z: -2.0, spawnX: 0.0, spawnZ: -1.35, radius: 2.15, color: 0x67e8f9 },
    training_field: { x: 14.2, z: 0.2, spawnX: 12.1, spawnZ: 0.2, radius: 2.15, color: 0x7dd3fc },
  };
  const portalPack = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  portalPack.spawns.default = [0.0, 1.55];

  // ==========================================================================
  // 7. 核心微交互地标装置、希尔维亚双靴接触影 & 创意交互核心系统
  // ==========================================================================
  // 强制所有 FloorMarker（传送门 & 交互光圈）在出生点 100% 隐藏，彻底告别脚底与地面杂乱白圈
  const hideFloorMarker = (mk) => {
    if (!mk) return;
    if (mk.group) mk.group.visible = false;
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material?.uniforms?.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0.0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  };
  const floorMarkers = portalPack.markers.map((mk) => {
    hideFloorMarker(mk);
    return mk;
  });
  const addInteractiveMarker = (x, z, color) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.88, isPortal: false, opacity: 0.0 });
    mk.group.position.set(x, 0, z);
    hideFloorMarker(mk);
    group.add(mk.group);
    floorMarkers.push(mk);
    return mk;
  };

  // --- 7.0 希尔维亚双靴双层深冰蓝/靛灰接触 AO 阴影（紧贴地面 y = 0.008 / 0.009，renderOrder 高于法阵） ---
  const bootShadowTex = createPlayerBootShadowTextures(THREE, tracker);
  const sylviaContactShadowGroup = new THREE.Group();
  sylviaContactShadowGroup.name = 'sylvia_boot_contact_shadow';
  sylviaContactShadowGroup.userData = { isPlayerContactShadow: true };
  sylviaContactShadowGroup.position.set(0.0, 0.0, 1.55);

  const bootPenumbraGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.68));
  bootPenumbraGeo.rotateX(-Math.PI * 0.5);
  const bootPenumbraMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootShadowTex.outerTex,
    color: 0x0a1736,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const bootPenumbraMesh = new THREE.Mesh(bootPenumbraGeo, bootPenumbraMat);
  bootPenumbraMesh.name = 'sylvia_boot_shadow_penumbra';
  bootPenumbraMesh.position.y = 0.008;
  bootPenumbraMesh.renderOrder = 6;

  const bootCoreGeo = tracker.geo(new THREE.PlaneGeometry(0.88, 0.38));
  bootCoreGeo.rotateX(-Math.PI * 0.5);
  const bootCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootShadowTex.coreTex,
    color: 0x061028,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const bootCoreMesh = new THREE.Mesh(bootCoreGeo, bootCoreMat);
  bootCoreMesh.name = 'sylvia_boot_shadow_core';
  bootCoreMesh.position.y = 0.009;
  bootCoreMesh.renderOrder = 7;

  sylviaContactShadowGroup.add(bootPenumbraMesh, bootCoreMesh);
  group.add(sylviaContactShadowGroup);

  // --- 7a. 左侧圣坛 · 宿敌幻影冰晶共鸣坛 (x: -3.2, z: 0.9；36段雪瓷柱台 + 凹陷金星轨冰盘 + 外扩双环焊接护栏 + 深蓝裂纹冰晶簇) ---
  const rivalHologram = buildRivalHologramSet(THREE, tracker, worldTex);
  group.add(rivalHologram.group);

  const projectorAltar = new THREE.Group();
  projectorAltar.name = 'rival_hologram_altar_structure';
  projectorAltar.position.set(-3.2, 0, 0.9);

  const altarProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.82, 0.10),
    new THREE.Vector2(0.72, 0.18),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.36, 0.38),
    new THREE.Vector2(0.27, 0.54),
    new THREE.Vector2(0.25, 0.84),
    new THREE.Vector2(0.32, 0.98),
    new THREE.Vector2(0.50, 1.12),
    new THREE.Vector2(0.60, 1.22),
    new THREE.Vector2(0.56, 1.26),
    new THREE.Vector2(0.49, 1.26),
    new THREE.Vector2(0.47, 1.21),
    new THREE.Vector2(0.005, 1.21),
  ];
  const altarPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(altarProfile, 36)), marbleMat);
  altarPedestal.castShadow = true;
  altarPedestal.receiveShadow = true;
  projectorAltar.add(altarPedestal);

  // 8 道细腻雪瓷竖棱 + 4 道皇家蓝镶槽 + 3 道 36 段香槟金车削箍环
  const altarFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.56, 12));
  const altarChannelGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.52, 0.055));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(altarFluteGeo, marbleMat);
    rib.position.set(Math.cos(a) * 0.268, 0.70, Math.sin(a) * 0.268);
    projectorAltar.add(rib);
    if (i % 2 === 0) {
      const ch = new THREE.Mesh(altarChannelGeo, royalBlueMarbleMat);
      ch.position.set(Math.cos(a + Math.PI / 8) * 0.255, 0.70, Math.sin(a + Math.PI / 8) * 0.255);
      ch.rotation.y = -(a + Math.PI / 8);
      projectorAltar.add(ch);
    }
  }
  const altarBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.73, 0.77, 0.09, 36)), royalBlueMarbleMat);
  altarBlueBand.position.y = 0.14;
  const altarGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.024, 12, 36)), champagneMat);
  altarGoldBase.rotation.x = Math.PI * 0.5;
  altarGoldBase.position.y = 0.28;
  const altarGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 12, 36)), champagneMat);
  altarGoldNeck.rotation.x = Math.PI * 0.5;
  altarGoldNeck.position.y = 0.98;
  const altarTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.57, 0.028, 12, 40)), champagneMat);
  altarTrayRim.rotation.x = Math.PI * 0.5;
  altarTrayRim.position.y = 1.24;

  // 凹陷雕刻香槟金星轨圆盘 + 冰晶覆层质感（彻底移除纯蓝贴纸平面）
  const altarDialDiscMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: altarBlueDialTex,
    emissiveMap: altarBlueDialTex,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.34,
    roughness: 0.26,
    metalness: 0.36,
  }));
  const altarWellDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.48, 36)), altarDialDiscMat);
  altarWellDisc.rotation.x = -Math.PI * 0.5;
  altarWellDisc.position.y = 1.222;
  const altarIceCoatingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbce8ff,
    roughness: 0.06,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }));
  const altarWellFrost = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.475, 36)), altarIceCoatingMat);
  altarWellFrost.rotation.x = -Math.PI * 0.5;
  altarWellFrost.position.y = 1.236;
  const altarWellInnerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.014, 10, 36)), champagneMat);
  altarWellInnerGold.rotation.x = Math.PI * 0.5;
  altarWellInnerGold.position.y = 1.235;
  projectorAltar.add(altarBlueBand, altarGoldBase, altarGoldNeck, altarTrayRim, altarWellDisc, altarWellFrost, altarWellInnerGold);

  // 4 根优雅外拱洛可可香槟金 S 形弧肋笼架（精准焊接于下基准金环 r=0.56, y=1.24 与上收束雕花冠环 r=0.48, y=2.08，距悬浮晶簇净空 >= 0.30m）
  const altarUpperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.024, 12, 40)), champagneMat);
  altarUpperRing.rotation.x = Math.PI * 0.5;
  altarUpperRing.position.y = 2.08;
  const altarCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.016, 10, 32)), champagneMat);
  altarCrownRing.rotation.x = Math.PI * 0.5;
  altarCrownRing.position.y = 2.24;
  projectorAltar.add(altarUpperRing, altarCrownRing);

  const guardCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.055, 16));
  const guardFinialGeo = tracker.geo(new THREE.SphereGeometry(0.034, 14, 12));
  const crownPetalGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.56, 1.24, sa * 0.56),
      new THREE.Vector3(ca * 0.62, 1.54, sa * 0.62),
      new THREE.Vector3(ca * 0.58, 1.84, sa * 0.58),
      new THREE.Vector3(ca * 0.48, 2.08, sa * 0.48),
      new THREE.Vector3(ca * 0.30, 2.24, sa * 0.30),
    ]);
    const ribMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 22, 0.019, 10, false)), champagneMat);
    const botFlange = new THREE.Mesh(guardCollarGeo, champagneMat);
    botFlange.position.set(ca * 0.56, 1.255, sa * 0.56);
    const midFlange = new THREE.Mesh(guardCollarGeo, royalBlueMarbleMat);
    midFlange.scale.set(0.84, 0.86, 0.84);
    midFlange.position.set(ca * 0.615, 1.64, sa * 0.615);
    const topFlange = new THREE.Mesh(guardCollarGeo, champagneMat);
    topFlange.position.set(ca * 0.48, 2.075, sa * 0.48);
    const topFinial = new THREE.Mesh(crownPetalGeo, iceGlassMat);
    topFinial.scale.set(0.75, 1.55, 0.75);
    topFinial.position.set(ca * 0.30, 2.30, sa * 0.30);
    projectorAltar.add(ribMesh, botFlange, midFlange, topFlange, topFinial);
  }

  // 深蓝 -> 冰晶青渐变多面裂纹冰晶主簇（altarGem @ y=1.64，最大半径 <= 0.24m，距护栏净空 >= 0.30m，严控 emissiveIntensity <= 0.72）
  const altarGemMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xbce6ff,
    map: crackedIceTexBlue.map,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: crackedIceTexBlue.emissiveMap,
    emissiveIntensity: 0.60,
    roughness: 0.11,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }, {
    normalMap: iceNorm,
    normalScale: 0.48,
  })));
  const altarGem = new THREE.Group();
  altarGem.name = 'left_altar_cracked_crystal';
  altarGem.position.y = 1.64;
  const altarCoreSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.27),
    new THREE.Vector2(0.145, -0.06),
    new THREE.Vector2(0.132, 0.11),
    new THREE.Vector2(0.004, 0.32),
  ], 6)), altarGemMat);
  altarGem.add(altarCoreSpire);
  const altarSubShardGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.14),
    new THREE.Vector2(0.056, -0.02),
    new THREE.Vector2(0.048, 0.06),
    new THREE.Vector2(0.003, 0.18),
  ], 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sub = new THREE.Mesh(altarSubShardGeo, i % 2 === 0 ? altarGemMat : deepCrackedIceMat);
    sub.position.set(Math.cos(a) * 0.165, -0.04 + (i % 2) * 0.06, Math.sin(a) * 0.165);
    sub.rotation.set(Math.sin(a) * 0.30, a, -Math.cos(a) * 0.30);
    altarGem.add(sub);
  }

  // 外置悬浮香槟金游标星环（altarDial：r = 0.68 严格位于 4 根护栏竖杆 r = 0.57 外侧，零碰擦）
  const altarDial = new THREE.Group();
  altarDial.position.y = 1.64;
  const altarDialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.018, 10, 40)), champagneMat);
  altarDialRing.rotation.x = Math.PI * 0.5;
  altarDial.add(altarDialRing);
  const dialBeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bead = new THREE.Mesh(dialBeadGeo, i % 2 === 0 ? champagneMat : iceGlassMat);
    bead.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
    altarDial.add(bead);
  }
  projectorAltar.add(altarGem, altarDial);
  group.add(projectorAltar);
  addInteractiveMarker(-3.2, 0.9, 0x67e8f9);

  // 左侧柔光点光源（总 5 盏中的第 4 盏）
  const leftAltarLight = new THREE.PointLight(0x7dd3fc, 1.35, 12, 1.7);
  leftAltarLight.position.set(-3.2, 2.2, 1.1);
  group.add(leftAltarLight);

  // --- 7b. 右侧圣坛 · 金色星环万向节共振祭坛 (x: 3.4, z: 0.9；36段柱台 + 凹陷星轨盘 + 闭合焊接支架/枢纽轴环 + 真嵌套双星环) ---
  const resonancePylon = new THREE.Group();
  resonancePylon.name = 'starfrost_resonance_pylon_structure';
  resonancePylon.position.set(3.4, 0, 0.9);

  const pylonProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(0.83, 0.11),
    new THREE.Vector2(0.70, 0.21),
    new THREE.Vector2(0.52, 0.32),
    new THREE.Vector2(0.32, 0.44),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.42, 1.20),
    new THREE.Vector2(0.56, 1.32),
    new THREE.Vector2(0.52, 1.36),
    new THREE.Vector2(0.45, 1.36),
    new THREE.Vector2(0.43, 1.31),
    new THREE.Vector2(0.005, 1.31),
  ];
  const pyPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pylonProfile, 36)), marbleMat);
  pyPedestal.castShadow = true;
  pyPedestal.receiveShadow = true;
  resonancePylon.add(pyPedestal);

  const pyFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.024, 0.68, 12));
  const pyChannelGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.64, 0.052));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(pyFluteGeo, marbleMat);
    rib.position.set(Math.cos(a) * 0.268, 0.80, Math.sin(a) * 0.268);
    resonancePylon.add(rib);
    if (i % 2 === 0) {
      const ch = new THREE.Mesh(pyChannelGeo, royalBlueMarbleMat);
      ch.position.set(Math.cos(a + Math.PI / 8) * 0.256, 0.80, Math.sin(a + Math.PI / 8) * 0.256);
      ch.rotation.y = -(a + Math.PI / 8);
      resonancePylon.add(ch);
    }
  }
  const pyBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.71, 0.76, 0.09, 36)), royalBlueMarbleMat);
  pyBlueBand.position.y = 0.16;
  const pyGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.53, 0.025, 12, 36)), champagneMat);
  pyGoldBase.rotation.x = Math.PI * 0.5;
  pyGoldBase.position.y = 0.32;
  const pyGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.022, 12, 36)), champagneMat);
  pyGoldWaist.rotation.x = Math.PI * 0.5;
  pyGoldWaist.position.y = 1.04;
  const pyGoldCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.028, 12, 40)), champagneMat);
  pyGoldCrown.rotation.x = Math.PI * 0.5;
  pyGoldCrown.position.y = 1.33;

  // 凹陷雕刻香槟金星轨圆盘 + 冰晶覆层（彻底移除纯蓝贴纸平面）
  const pyDialDiscMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: altarGoldDialTex,
    emissiveMap: altarGoldDialTex,
    emissive: new THREE.Color(0xf4d78e),
    emissiveIntensity: 0.30,
    roughness: 0.26,
    metalness: 0.38,
  }));
  const pyWellDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.445, 36)), pyDialDiscMat);
  pyWellDisc.rotation.x = -Math.PI * 0.5;
  pyWellDisc.position.y = 1.322;
  const pyWellFrost = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.44, 36)), altarIceCoatingMat);
  pyWellFrost.rotation.x = -Math.PI * 0.5;
  pyWellFrost.position.y = 1.336;
  const pyWellInnerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.014, 10, 36)), champagneMat);
  pyWellInnerGold.rotation.x = Math.PI * 0.5;
  pyWellInnerGold.position.y = 1.335;
  resonancePylon.add(pyBlueBand, pyGoldBase, pyGoldWaist, pyGoldCrown, pyWellDisc, pyWellFrost, pyWellInnerGold);

  // 完整闭合焊接的香槟金浑天仪外托支架 + 稳定腰环 + 左右香槟金枢纽轴环（抬高中心至 PY_CENTER_Y = 2.18，外环底缘 y = 1.512 > 台冠 1.36，净空 +0.152m 100% 零穿模！）
  const PY_CENTER_Y = 2.18;
  const pyStabilizerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.71, 0.020, 10, 40)), champagneMat);
  pyStabilizerRing.rotation.x = Math.PI * 0.5;
  pyStabilizerRing.position.y = 1.64;
  resonancePylon.add(pyStabilizerRing);

  // 前后两支短弧支肋：起点严格焊接于底座金环 (r=0.52, y=1.33)，终点严格焊接于稳定腰环 (r=0.71, y=1.64)
  for (const sgn of [-1, 1]) {
    const fbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.33, sgn * 0.52),
      new THREE.Vector3(0, 1.48, sgn * 0.66),
      new THREE.Vector3(0, 1.64, sgn * 0.71),
    ]);
    const fbStrut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(fbCurve, 14, 0.022, 10, false)), champagneMat);
    const fbFoot = new THREE.Mesh(guardCollarGeo, champagneMat);
    fbFoot.position.set(0, 1.34, sgn * 0.52);
    const fbJoint = new THREE.Mesh(guardFinialGeo, champagneMat);
    fbJoint.position.set(0, 1.64, sgn * 0.71);
    resonancePylon.add(fbStrut, fbFoot, fbJoint);
  }

  // 左右两支主外扩弧形承重臂（R = 0.79）：自底座台盘 (r=0.52, y=1.33) 焊接穿过稳定腰环 (r=0.71, y=1.64)，精准焊入枢纽轴环 (±0.79, 2.18, 0)
  for (const sgn of [-1, 1]) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.52, 1.33, 0),
      new THREE.Vector3(sgn * 0.71, 1.64, 0),
      new THREE.Vector3(sgn * 0.79, 1.92, 0),
      new THREE.Vector3(sgn * 0.79, PY_CENTER_Y, 0),
    ]);
    const cradleArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cradleCurve, 24, 0.025, 12, false)), champagneMat);
    const armFoot = new THREE.Mesh(guardCollarGeo, champagneMat);
    armFoot.position.set(sgn * 0.52, 1.34, 0);
    const armWaistJoint = new THREE.Mesh(guardFinialGeo, champagneMat);
    armWaistJoint.position.set(sgn * 0.71, 1.64, 0);

    // 香槟金枢纽轴环（Trunnion Hub）+ 水平耳轴销（从支架 ±0.79 精准衔接外环 ±0.64）
    const trunnionSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.11, 20)), champagneMat);
    trunnionSleeve.rotation.z = Math.PI * 0.5;
    trunnionSleeve.position.set(sgn * 0.79, PY_CENTER_Y, 0);
    const trunnionCapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.014, 8, 20)), brassMat);
    trunnionCapRing.rotation.y = Math.PI * 0.5;
    trunnionCapRing.position.set(sgn * 0.79, PY_CENTER_Y, 0);
    const trunnionPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16)), champagneMat);
    trunnionPin.rotation.z = Math.PI * 0.5;
    trunnionPin.position.set(sgn * 0.715, PY_CENTER_Y, 0);
    resonancePylon.add(cradleArm, armFoot, armWaistJoint, trunnionSleeve, trunnionCapRing, trunnionPin);
  }

  // 嵌套万向节双星环：外环 pyGyroA (R=0.64，仅绕 X 轴旋转) -> 内枢轴销 -> 内环 pyGyroB (R=0.45，作为子对象仅绕局部 Y 轴旋转)
  // 净距恒定：外支架内径 0.755 > 外环外径 0.668；外环内径 0.612 > 内环外径 0.472；内环内径 0.428 > 主晶最大包络 0.29，数学级零穿模！
  const pyGyroA = new THREE.Group();
  pyGyroA.name = 'right_altar_outer_gimbal';
  pyGyroA.position.y = PY_CENTER_Y;
  const pyGyroARing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.028, 12, 48)), champagneMat);
  pyGyroA.add(pyGyroARing);
  // 外环上下香槟金内枢纽轴环与极轴销（衔接内环 pyGyroB）
  for (const sgn of [-1, 1]) {
    const outerHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.075, 16)), champagneMat);
    outerHub.position.set(0, sgn * 0.625, 0);
    const innerPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.175, 14)), champagneMat);
    innerPin.position.set(0, sgn * 0.535, 0);
    const innerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 8, 16)), brassMat);
    innerCollar.rotation.x = Math.PI * 0.5;
    innerCollar.position.set(0, sgn * 0.46, 0);
    pyGyroA.add(outerHub, innerPin, innerCollar);
  }

  const pyGyroBMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x1e88e5),
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const pyGyroB = new THREE.Group();
  pyGyroB.name = 'right_altar_inner_gimbal';
  const pyGyroBRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.022, 12, 44)), pyGyroBMat);
  const pyGyroBGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.010, 8, 44)), champagneMat);
  pyGyroBGoldTrim.scale.set(1.03, 1.03, 1.0);
  pyGyroB.add(pyGyroBRing, pyGyroBGoldTrim);
  pyGyroA.add(pyGyroB);

  // 中心悬浮深蓝->冰晶青金脉裂纹多面晶簇（pyCore @ y=1.98，最大半径 <= 0.23m，严控 emissiveIntensity <= 0.72）
  const pyCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xc2e8ff,
    map: crackedIceTexGoldFrost.map,
    emissive: new THREE.Color(0x52b8ec),
    emissiveMap: crackedIceTexGoldFrost.emissiveMap,
    emissiveIntensity: 0.62,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }, {
    normalMap: iceNorm,
    normalScale: 0.46,
  })));
  const pyCore = new THREE.Group();
  pyCore.name = 'right_altar_cracked_crystal';
  pyCore.position.y = PY_CENTER_Y;
  const pyCenterSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.26),
    new THREE.Vector2(0.135, -0.05),
    new THREE.Vector2(0.122, 0.11),
    new THREE.Vector2(0.004, 0.28),
  ], 6)), pyCoreMat);
  pyCore.add(pyCenterSpire);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const shard = new THREE.Mesh(altarSubShardGeo, i % 2 === 0 ? pyCoreMat : deepCrackedIceMat);
    shard.scale.setScalar(0.84);
    shard.position.set(Math.cos(a) * 0.155, (i % 2 === 0 ? 0.03 : -0.04), Math.sin(a) * 0.155);
    shard.rotation.set(Math.sin(a) * 0.32, a, -Math.cos(a) * 0.32);
    pyCore.add(shard);
  }
  resonancePylon.add(pyCore, pyGyroA);
  group.add(resonancePylon);
  addInteractiveMarker(3.4, 0.9, 0xf5d07a);

  // 右侧共振中枢点光源（总 5 盏中的第 5 盏，也是最后一盏点光源）
  const resonanceLight = new THREE.PointLight(0xf5d07a, 1.45, 15, 1.5);
  resonanceLight.position.set(3.4, 2.4, 1.1);
  group.add(resonanceLight);

  // 6 道主 + 6 道副实时动态 3D 冰蓝雷电弧系统
  const lightningSystem = buildDynamicLightningSystem(THREE, tracker);
  group.add(lightningSystem.group);

  // --- 7c. 微交互③：星轨时流仪 (x: 9.2, z: -0.9；28段车削雕花黄铜底座柱台 + 双弯摇篮臂 + 镂空星象指针) ---
  const chronoStand = new THREE.Group();
  chronoStand.position.set(9.2, 0, -0.9);

  // 32 段雪瓷阶梯基座 + 皇家蓝镶带
  const chBaseProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.82, 0.0),
    new THREE.Vector2(0.80, 0.09),
    new THREE.Vector2(0.68, 0.18),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.44, 0.36),
    new THREE.Vector2(0.005, 0.38),
  ];
  const chBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(chBaseProfile, 32)), marbleMat);
  chBase.castShadow = true;
  chBase.receiveShadow = true;
  const chBaseBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.69, 0.74, 0.08, 32)), royalBlueMarbleMat);
  chBaseBlue.position.y = 0.14;
  const chBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.022, 10, 32)), champagneMat);
  chBaseGold.rotation.x = Math.PI * 0.5;
  chBaseGold.position.y = 0.28;

  // 32 段经典宝瓶形车削黄铜仪柱
  const chColProfile = [
    new THREE.Vector2(0.005, 0.36),
    new THREE.Vector2(0.36, 0.36),
    new THREE.Vector2(0.26, 0.48),
    new THREE.Vector2(0.18, 0.60),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.16, 0.90),
    new THREE.Vector2(0.22, 1.04),
    new THREE.Vector2(0.30, 1.14),
    new THREE.Vector2(0.18, 1.20),
    new THREE.Vector2(0.005, 1.22),
  ];
  const chCol = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(chColProfile, 32)), brassMat);
  chCol.castShadow = true;
  const chWaistBlue = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.024, 10, 32)), royalBlueMarbleMat);
  chWaistBlue.rotation.x = Math.PI * 0.5;
  chWaistBlue.position.y = 0.74;
  const chCapGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.022, 10, 32)), champagneMat);
  chCapGold.rotation.x = Math.PI * 0.5;
  chCapGold.position.y = 1.14;
  chronoStand.add(chBase, chBaseBlue, chBaseGold, chCol, chWaistBlue, chCapGold);

  // 左右双弯雕花黄铜摇篮支臂（精确收合匹配 1.16m 黄金比例星盘耳轴 ±0.64, y=1.56，告别头重脚轻！）
  for (const sgn of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.15, 1.06, 0.0),
      new THREE.Vector3(sgn * 0.46, 1.12, 0.02),
      new THREE.Vector3(sgn * 0.66, 1.32, 0.01),
      new THREE.Vector3(sgn * 0.64, 1.56, 0.0),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 22, 0.028, 12, false)), brassMat);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 8, 18)), champagneMat);
    armScroll.position.set(sgn * 0.46, 1.16, 0.02);
    const trunnion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.13, 16)), champagneMat);
    trunnion.rotation.z = Math.PI * 0.5;
    trunnion.position.set(sgn * 0.64, 1.56, 0.0);
    chronoStand.add(arm, armScroll, trunnion);
  }

  // 倾斜罗马星盘表盘组（chHead：黄金比例直径 1.16m，与 1.65m 主角视觉优雅平衡，表盘/背壳齿轮环/内外圈/顶冠/指针严格共轴）
  const chHead = new THREE.Group();
  chHead.position.set(0, 1.56, 0);
  chHead.rotation.x = -0.35;

  const chDial = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.54, 40)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chronoTex, emissiveMap: chronoTex, emissive: 0xffffff, emissiveIntensity: 0.60, roughness: 0.28, side: THREE.DoubleSide,
    }))
  );
  const chBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.54, 0.042, 40)), brassMat);
  chBack.position.set(0, 0, -0.026);
  chBack.rotation.x = Math.PI * 0.5;
  const chBackGear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.020, 8, 24)), champagneMat);
  chBackGear.position.set(0, 0, -0.048);
  const chRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.044, 12, 44)), champagneMat);
  const chInnerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.51, 0.018, 10, 40)), brassMat);
  chInnerRim.position.set(0, 0, 0.020);
  const chTopCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.018, 8, 24)), champagneMat);
  chTopCrown.position.set(0, 0.68, 0);
  const chTopGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), iceGlassMat);
  chTopGem.scale.set(0.8, 1.45, 0.8);
  chTopGem.position.set(0, 0.68, 0);

  // 镂空星象天体仪指针组（chHand：严格位于表盘中心法线 z = +0.036，纯绕表盘法线 Z 轴旋转零偏心）
  const chHand = new THREE.Group();
  chHand.position.set(0, 0, 0.036);
  const handSpear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.32, 4)), champagneMat);
  handSpear.position.y = 0.28;
  const handGlowSpine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.012, 0.27, 0.016)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }))
  );
  handGlowSpine.position.set(0, 0.22, 0.010);
  const handPiercedLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.010, 8, 20)), champagneMat);
  handPiercedLoop.position.y = 0.17;
  const handCrossbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.015, 0.014)), champagneMat);
  handCrossbar.position.y = 0.11;
  const handTail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.020, 0.18, 4)), brassMat);
  handTail.rotation.z = Math.PI;
  handTail.position.y = -0.11;
  const handHub = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), iceGlassMat);
  handHub.position.z = 0.012;
  chHand.add(handSpear, handGlowSpine, handPiercedLoop, handCrossbar, handTail, handHub);

  chHead.add(chDial, chBack, chBackGear, chRim, chInnerRim, chTopCrown, chTopGem, chHand);
  chronoStand.add(chHead);
  group.add(chronoStand);
  addInteractiveMarker(9.2, -0.9, 0x93c5fd);

  // --- 7d. 微交互④：星镜边界·凝望倒影贴地星盘石阶 (x: -8.6, z: 1.6；彻底移除遮挡记忆碑的断头蓝短柱，保持低矮通透) ---
  const gazeEdge = new THREE.Group();
  gazeEdge.name = 'starmirror_edge_gaze_plinth';
  gazeEdge.position.set(-8.6, 0, 1.6);
  const gazeBaseDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.92, 1.02, 0.09, 36)),
    marbleMat
  );
  gazeBaseDisc.position.y = 0.045;
  gazeBaseDisc.receiveShadow = true;
  const gazeGoldRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.94, 0.024, 10, 36)),
    champagneMat
  );
  gazeGoldRing.rotation.x = Math.PI * 0.5;
  gazeGoldRing.position.y = 0.092;
  const gazeStarDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.76, 36)),
    altarDialDiscMat
  );
  gazeStarDisc.rotation.x = -Math.PI * 0.5;
  gazeStarDisc.position.y = 0.095;
  const gazeFrostCoat = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.75, 36)),
    altarIceCoatingMat
  );
  gazeFrostCoat.rotation.x = -Math.PI * 0.5;
  gazeFrostCoat.position.y = 0.102;
  gazeEdge.add(gazeBaseDisc, gazeGoldRing, gazeStarDisc, gazeFrostCoat);
  group.add(gazeEdge);
  addInteractiveMarker(-8.6, 1.6, 0xbae6fd);

  // --- 7e. 微交互⑤：记忆残响星碑 (x: -9.4, z: -1.1；倒角哥特尖拱雪瓷晶碑 + 立体冰晶浮雕边框 + 高清铭文碑面 + 悬空共鸣晶核) ---
  const echoStele = new THREE.Group();
  echoStele.name = 'memory_echo_stele_monument';
  echoStele.position.set(-9.4, 0, -1.1);
  echoStele.rotation.y = 0.35;

  const makeChamferRectShape = (hw, hd, ch) => {
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    return sh;
  };

  // 双层倒角八角雪瓷阶座 + 皇家蓝腰带 + 香槟金压线
  const stPlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(makeChamferRectShape(0.56, 0.34, 0.10), {
    depth: 0.15, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.022, bevelSegments: 3,
  }));
  stPlinthGeo.rotateX(-Math.PI * 0.5);
  const stPlinth = new THREE.Mesh(stPlinthGeo, marbleMat);
  stPlinth.position.y = 0.02;
  stPlinth.castShadow = true;
  stPlinth.receiveShadow = true;

  const stWaistGeo = tracker.geo(new THREE.ExtrudeGeometry(makeChamferRectShape(0.45, 0.25, 0.08), {
    depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2,
  }));
  stWaistGeo.rotateX(-Math.PI * 0.5);
  const stWaistBlue = new THREE.Mesh(stWaistGeo, royalBlueMarbleMat);
  stWaistBlue.position.y = 0.20;

  const stCapGeo = tracker.geo(new THREE.ExtrudeGeometry(makeChamferRectShape(0.47, 0.27, 0.08), {
    depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2,
  }));
  stCapGeo.rotateX(-Math.PI * 0.5);
  const stBaseGold = new THREE.Mesh(stCapGeo, champagneMat);
  stBaseGold.position.y = 0.305;
  echoStele.add(stPlinth, stWaistBlue, stBaseGold);

  // 倒角哥特尖拱雪瓷主碑体（略加宽厚，让铭文与浮雕冰晶边框大气清晰）
  const stSlabShape = new THREE.Shape();
  stSlabShape.moveTo(-0.42, 0.0);
  stSlabShape.lineTo(-0.40, 1.56);
  stSlabShape.quadraticCurveTo(-0.38, 1.98, 0.0, 2.28);
  stSlabShape.quadraticCurveTo(0.38, 1.98, 0.40, 1.56);
  stSlabShape.lineTo(0.42, 0.0);
  stSlabShape.closePath();
  const stSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(stSlabShape, {
    depth: 0.20, bevelEnabled: true, bevelThickness: 0.032, bevelSize: 0.028, bevelSegments: 4, curveSegments: 24,
  }));
  stSlabGeo.translate(0, 0, -0.10);
  const stSlab = new THREE.Mesh(stSlabGeo, marbleMat);
  stSlab.position.y = 0.34;
  stSlab.castShadow = true;
  stSlab.receiveShadow = true;
  echoStele.add(stSlab);

  // 两侧纤细哥特附柱与上下鎏金柱箍
  const stColGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.050, 1.54, 16));
  const stColRingGeo = tracker.geo(new THREE.TorusGeometry(0.058, 0.012, 8, 20));
  for (const sgn of [-1, 1]) {
    const scCol = new THREE.Mesh(stColGeo, marbleMat);
    scCol.position.set(sgn * 0.435, 1.11, 0);
    const scRingBot = new THREE.Mesh(stColRingGeo, champagneMat);
    scRingBot.rotation.x = Math.PI * 0.5;
    scRingBot.position.set(sgn * 0.435, 0.42, 0);
    const scRingMid = new THREE.Mesh(stColRingGeo, champagneMat);
    scRingMid.rotation.x = Math.PI * 0.5;
    scRingMid.position.set(sgn * 0.435, 1.14, 0);
    const scRingTop = new THREE.Mesh(stColRingGeo, champagneMat);
    scRingTop.rotation.x = Math.PI * 0.5;
    scRingTop.position.set(sgn * 0.435, 1.86, 0);
    const scFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), champagneMat);
    scFinial.scale.set(0.8, 1.45, 0.8);
    scFinial.position.set(sgn * 0.435, 1.96, 0);
    echoStele.add(scCol, scRingBot, scRingMid, scRingTop, scFinial);
  }

  // 双面高清铭文尖拱碑面（清晰镌刻星象与圣殿古铭文，depthWrite 实心无穿模）
  const stNicheShape = new THREE.Shape();
  stNicheShape.moveTo(-0.29, 0.0);
  stNicheShape.lineTo(-0.28, 1.32);
  stNicheShape.quadraticCurveTo(-0.26, 1.68, 0.0, 1.92);
  stNicheShape.quadraticCurveTo(0.26, 1.68, 0.28, 1.32);
  stNicheShape.lineTo(0.29, 0.0);
  stNicheShape.closePath();
  const stFaceGeo = tracker.geo(new THREE.ShapeGeometry(stNicheShape, 24));
  const stfPos = stFaceGeo.attributes.position;
  const stfUv = stFaceGeo.attributes.uv;
  for (let i = 0; i < stfPos.count; i++) {
    stfUv.setXY(i, (stfPos.getX(i) + 0.29) / 0.58, stfPos.getY(i) / 1.92);
  }
  stfUv.needsUpdate = true;
  const stInscriptionMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleInscriptionTex,
    emissiveMap: steleInscriptionTex,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.16,
  }));
  const stFrontFace = new THREE.Mesh(stFaceGeo, stInscriptionMat);
  stFrontFace.position.set(0, 0.48, 0.135);
  const stBackFace = new THREE.Mesh(stFaceGeo, stInscriptionMat);
  stBackFace.rotation.y = Math.PI;
  stBackFace.position.set(0, 0.48, -0.135);
  echoStele.add(stFrontFace, stBackFace);

  // 正反香槟金尖拱浮雕框肋 + 立体多面冰晶浮雕边框（沿尖拱外廓镶嵌 12 枚切面冰晶浮雕）
  const stArchPts = [
    new THREE.Vector3(-0.31, 0.48, 0),
    new THREE.Vector3(-0.30, 1.80, 0),
    new THREE.Vector3(-0.18, 2.18, 0),
    new THREE.Vector3(0.0, 2.42, 0),
    new THREE.Vector3(0.18, 2.18, 0),
    new THREE.Vector3(0.30, 1.80, 0),
    new THREE.Vector3(0.31, 0.48, 0),
  ];
  const stArchRibGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stArchPts), 32, 0.018, 10, false));
  for (const faceZ of [-0.136, 0.136]) {
    const rib = new THREE.Mesh(stArchRibGeo, champagneMat);
    rib.position.z = faceZ;
    echoStele.add(rib);
  }

  const echoCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xbce6ff,
    map: crackedIceTexBlue.map,
    emissive: new THREE.Color(0x4f7df3),
    emissiveMap: crackedIceTexBlue.emissiveMap,
    emissiveIntensity: 0.56,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }, {
    normalMap: iceNorm,
    normalScale: 0.42,
  })));

  // 沿左右尖拱边缘镶嵌的立体冰晶浮雕边框饰片
  const borderShardGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.09),
    new THREE.Vector2(0.036, -0.01),
    new THREE.Vector2(0.032, 0.04),
    new THREE.Vector2(0.003, 0.11),
  ], 6));
  const reliefAnchors = [
    [0.37, 0.72, 0.18],
    [0.37, 1.06, 0.16],
    [0.37, 1.40, 0.16],
    [0.35, 1.74, 0.24],
    [0.27, 2.08, 0.48],
    [0.14, 2.34, 0.72],
  ];
  for (const sgn of [-1, 1]) {
    for (let r = 0; r < reliefAnchors.length; r++) {
      const [rx, ry, tilt] = reliefAnchors[r];
      const bShard = new THREE.Mesh(borderShardGeo, r % 2 === 0 ? deepCrackedIceMat : echoCrystalMat);
      bShard.position.set(sgn * rx, ry, 0.125);
      bShard.rotation.set(0.15, 0, -sgn * tilt);
      echoStele.add(bShard);
    }
  }

  // 碑顶雕花金座 + 悬空共鸣晶核（让完整清晰的铭文碑面居中呈现、不被遮挡）
  const stCrownPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.125, 0.11, 16)), champagneMat);
  stCrownPedestal.position.y = 2.66;
  const echoCrownGem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.18),
    new THREE.Vector2(0.105, -0.02),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.004, 0.22),
  ], 6)), echoCrystalMat);
  echoCrownGem.position.y = 2.98;
  const echoCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.014, 10, 28)), champagneMat);
  echoCrownRing.position.y = 2.98;
  echoCrownRing.rotation.x = Math.PI * 0.35;

  echoStele.add(stCrownPedestal, echoCrownGem, echoCrownRing);
  group.add(echoStele);
  addInteractiveMarker(-9.4, -1.1, 0xc4b5fd);

  // ==========================================================================
  // 8. 两翼通透微光冰晶（100 枚半透物理折光 InstancedMesh，严格避开前机位锥区 z > 4.5 与中央门轴 |x| < 4.5）
  // ==========================================================================
  const SHARD_COUNT = 100;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.36,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardMeta = [];
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const shardPalette = [0xe0f2fe, 0x7dd3fc, 0x93c5fd, 0xf4d78e, 0xeef6ff];

  let sRnd = 9421;
  const rand = () => { sRnd = (sRnd * 16807) % 2147483647; return (sRnd - 1) / 2147483646; };

  for (let i = 0; i < SHARD_COUNT; i++) {
    // 严格落位于左右两翼外围星海（|x| >= 5.2, z <= 3.4），绝不飞越前镜头锥区或中央记忆晶门
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = side * (6.2 + rand() * 14.2);
    const baseZ = -15.0 + rand() * 17.6; // [-15.0, +2.6]
    const y = 1.6 + rand() * 9.8;
    const sc = 0.30 + rand() * 0.42;
    const orbitRx = 0.45 + rand() * 0.95;
    const orbitRz = 0.45 + rand() * 0.95;
    const speed = (0.28 + rand() * 0.44) * (rand() > 0.35 ? 1 : -1);
    const bobAmp = 0.20 + rand() * 0.42;
    const bobSpd = 0.75 + rand() * 1.35;
    const phase = rand() * Math.PI * 2;
    shardMeta.push({ side, baseX, baseZ, y, sc, orbitRx, orbitRz, speed, bobAmp, bobSpd, phase });

    tmpCol.setHex(shardPalette[i % shardPalette.length]);
    shardInst.setColorAt(i, tmpCol);

    dummy.position.set(baseX, y, baseZ);
    dummy.scale.set(sc * 0.62, sc * 1.42, sc * 0.62);
    dummy.updateMatrix();
    shardInst.setMatrixAt(i, dummy.matrix);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  group.add(shardInst);

  // 320 颗螺旋上升星尘光流粒子
  const DUST_COUNT = 320;
  const dustPos = new Float32Array(DUST_COUNT * 3);
  const dustData = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    const r = 3.0 + rand() * 18.5;
    const a = rand() * Math.PI * 2;
    const y = rand() * 13.5;
    const vy = 0.32 + rand() * 0.68;
    const va = 0.14 + rand() * 0.26;
    dustData.push({ r, a, y, vy, va });
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xbae6fd,
    size: 0.44,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 星镜凝望爆发上升冰瓣粒子池（36 枚按需激射）
  const BURST_COUNT = 36;
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = [];
  for (let i = 0; i < BURST_COUNT; i++) {
    burstPos[i * 3] = -8.6;
    burstPos[i * 3 + 1] = -20;
    burstPos[i * 3 + 2] = 1.6;
    burstVel.push({ vx: 0, vy: 0, vz: 0, life: 0 });
  }
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xfef3c7,
    size: 0.62,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  group.add(burstPoints);

  function triggerGazeBurst(ox, oz) {
    for (let i = 0; i < BURST_COUNT; i++) {
      const a = (i / BURST_COUNT) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 1.2 + Math.random() * 3.4;
      burstPos[i * 3] = ox + Math.cos(a) * 0.4;
      burstPos[i * 3 + 1] = 0.25;
      burstPos[i * 3 + 2] = oz + Math.sin(a) * 0.4;
      burstVel[i].vx = Math.cos(a) * spd;
      burstVel[i].vy = 1.8 + Math.random() * 2.8;
      burstVel[i].vz = Math.sin(a) * spd;
      burstVel[i].life = 1.0;
    }
    burstGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // 9. 前景微景深星镜碎片（左右低处近景，不挡中心视线，增强史诗悬空感）
  // ==========================================================================
  const fgShards = [];
  const fgSpecs = [
    [-12.8, 1.35, 6.4, 0.58],
    [-10.4, 0.72, 7.2, 0.36],
    [-14.6, 2.25, 5.6, 0.44],
    [-8.2,  0.42, 7.8, 0.28],
    [12.6,  1.42, 6.3, 0.62],
    [10.2,  0.68, 7.3, 0.38],
    [14.5,  2.18, 5.5, 0.46],
    [8.4,   0.48, 7.7, 0.30],
  ];
  fgSpecs.forEach(([x, y, z, sc], idx) => {
    const sh = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(sc, 0)), iceGlassMat);
    sh.position.set(x, y, z);
    sh.scale.set(0.62, 1.68, 0.55);
    sh.rotation.set(idx * 0.4, idx * 0.8, 0.25);
    group.add(sh);
    fgShards.push({ mesh: sh, baseY: y, phase: idx * 1.1 });
  });

  // ==========================================================================
  // 10. 交互状态机与 5 项微交互定义
  // ==========================================================================
  // 状态①：星霜极限共振阶段（0: 常规演武态, 1: 星霜极限共振, 2: 绝对零域·慢镜缩圈极态）
  let resonanceStage = 0;
  let resonanceBlend = 0.0;
  let ringShrinkScale = 1.0;

  // 状态②：星轨时流仪 4 档流速
  const FLOW_MODES = [
    { name: '悠然流淌', mult: 1.0,  desc: '星轨依循梦境常律，如星河般从容流淌。' },
    { name: '疾风竞速', mult: 3.2,  desc: '星轨陡然提速，漫天冰屑化作银蓝流光疾驰！' },
    { name: '逆向回溯', mult: -1.9, desc: '时流倒转！三道星轨与漫天冰晶逆向回溯往昔。' },
    { name: '绝对凝滞', mult: 0.0,  desc: '万象一瞬定格——三道星轨与满天冰屑在半空凝停静止！' },
  ];
  let flowModeIdx = 0;
  let flowSpeedCurrent = 1.0;
  let flowTime = 0.0;

  // 状态③：星镜边界凝望独白轮换
  const GAZE_MONOLOGUES = [
    '希尔维亚轻声呢喃：「镜面里映出的，不仅是我的冰霜魔力……还有想要安稳守护的每一个明天。」',
    '希尔维亚望向星海倒影：「前世总在匆忙赶路，到了异世界，即便要在梦里练剑，也想留出一份从容。」',
    '希尔维亚指尖轻触冰镜：「贝阿特丽丝的烈焰、爱丽丝的疾风、诺艾儿的星光、艾诺的寒理……大家都在照亮我的剑。」',
    '星霜波纹荡向无垠银河，希尔维亚微微一笑：「今晚的梦境演武，状态绝佳呢。」',
  ];
  let gazeIdx = 0;
  let lastElapsed = 0.0;

  // 状态④：记忆残响星碑波浪点亮计时
  let echoWaveTime = -10.0;

  // 延迟音效计时器托管（dispose 时全部清理，确保零回调泄漏）
  const pendingTimers = new Set();
  const scheduleDelayed = (fn, ms) => {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
  };

  // 玩家移动追踪（用于星雪镜面实时足迹涟漪强度）
  let prevPlayerX = 0.0;
  let prevPlayerZ = 1.55;
  let smoothPlayerSpeed = 0.0;

  const interactables = [
    {
      id: 'rival_hologram_altar',
      label: '宿敌幻影投影台',
      prompt: '按 [E] 投影宿敌幻影（贝阿特丽丝 / 爱丽丝 / 诺艾儿 / 艾诺）',
      x: -3.2,
      z: 0.9,
      radius: 2.15,
      onInteract(api) {
        const rv = rivalHologram.cycleNext();
        altarGemMat.emissive.setHex(rv.primary);
        leftAltarLight.color.setHex(rv.primary);
        arenaSurfaceMat.uniforms.uRivalColor.value.setHex(rv.primary);
        arenaSurfaceMat.uniforms.uRivalStrength.value = 0.95;
        api.playSfx('magic');
        api.triggerAtmospherePulse({ color: rv.primary, intensity: 4.5, x: 0, y: 3.4, z: -0.6 });
        api.notify(`✦ 宿敌幻影展开：【${rv.name} · ${rv.title}】\n${rv.quote}`, 4800);
      },
    },
    {
      id: 'starfrost_resonance_pylon',
      label: '慢镜缩圈·星霜极限共振',
      prompt: '按 [E] 切换「慢镜缩圈·星霜极限共振」',
      x: 3.4,
      z: 0.9,
      radius: 2.15,
      onInteract(api) {
        resonanceStage = (resonanceStage + 1) % 3;
        if (resonanceStage === 1) {
          api.playSfx('thunder');
          scheduleDelayed(() => api.playSfx('crystal'), 140);
          api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 4.4, x: 0, y: 4.5, z: 0 });
          api.notify('⚡【星霜极限共振 · 启动】三道星轨光环向内紧缩燃烧，六道冰蓝雷电弧劈啪跃动！', 4600);
        } else if (resonanceStage === 2) {
          api.playSfx('thunder');
          scheduleDelayed(() => api.playSfx('magic'), 120);
          api.triggerAtmospherePulse({ color: 0xf5d07a, intensity: 4.8, x: 0, y: 5.0, z: 0 });
          api.notify('✦【绝对零域 · 慢镜缩圈极态】星轨缩至擂台近周、时空步入慢镜，金青雷霜共振达到顶峰！', 4800);
        } else {
          api.playSfx('chime');
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 2.8, x: 3.4, y: 2.2, z: 0.9 });
          api.notify('☾【星霜共振归宁】三道星轨光环舒缓回弹复位，雷电弧收束入星海。', 3600);
        }
      },
    },
    {
      id: 'orbital_chronometer',
      label: '星轨时流仪·翻转流速',
      prompt: '按 [E] 拨动星轨时流仪（切换梦境流速）',
      x: 9.2,
      z: -0.9,
      radius: 2.15,
      onInteract(api) {
        flowModeIdx = (flowModeIdx + 1) % FLOW_MODES.length;
        const m = FLOW_MODES[flowModeIdx];
        api.playSfx('chime');
        api.triggerAtmospherePulse({
          color: m.mult === 0 ? 0xe0f2fe : m.mult < 0 ? 0xc084fc : 0xf5d07a,
          intensity: 3.2,
          x: 9.2,
          y: 2.2,
          z: -0.9,
        });
        api.notify(`⏳ 星轨时流仪已切至【${m.name}】——${m.desc}`, 4200);
      },
    },
    {
      id: 'starmirror_edge_gaze',
      label: '星镜边界·凝望倒影',
      prompt: '按 [E] 俯身凝望星辰镜面',
      x: -8.6,
      z: 1.6,
      radius: 2.15,
      onInteract(api) {
        arenaSurfaceMat.uniforms.uPulseOrigin.value.set(-8.6, 1.6);
        arenaSurfaceMat.uniforms.uPulseTime.value = lastElapsed;
        arenaSurfaceMat.uniforms.uPulseColor.value.setHex(gazeIdx % 2 === 0 ? 0x67e8f9 : 0xf5d07a);
        triggerGazeBurst(-8.6, 1.6);
        const line = GAZE_MONOLOGUES[gazeIdx % GAZE_MONOLOGUES.length];
        gazeIdx++;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: -8.6, y: 1.4, z: 1.6 });
        api.notify(line, 4800);
      },
    },
    {
      id: 'memory_echo_stele',
      label: '记忆残响星碑',
      prompt: '按 [E] 触碰记忆残响星碑·奏响八柱星鸣',
      x: -9.4,
      z: -1.1,
      radius: 2.1,
      onInteract(api) {
        echoWaveTime = lastElapsed;
        arenaSurfaceMat.uniforms.uPulseOrigin.value.set(-9.4, -1.1);
        arenaSurfaceMat.uniforms.uPulseTime.value = lastElapsed;
        arenaSurfaceMat.uniforms.uPulseColor.value.setHex(0xc4b5fd);
        api.playSfx('bell');
        scheduleDelayed(() => api.playSfx('crystal'), 180);
        api.triggerAtmospherePulse({ color: 0xa78bfa, intensity: 4.0, x: -9.4, y: 2.5, z: -1.1 });
        api.notify('✧ 八根悬浮断柱的水晶尖顶依次泛起星光连弧，清越的梦境残响在星海间久久回荡。', 4200);
      },
    },
  ];

  // ==========================================================================
  // 11. 帧更新循环：全昼夜/五天气响应 + 玩家感应 + 创意交互物理插值
  // ==========================================================================
  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const rain = env.rainIntensity || 0;
    const flash = env.lightningFlash || 0;
    const storm = env.weather === 'storm' ? 1.0 : 0.0;
    const px = env.playerX !== undefined ? env.playerX : 0.0;
    const pz = env.playerZ !== undefined ? env.playerZ : 1.55;

    // 0. 同步希尔维亚双靴双层接触 AO 阴影至玩家足底（紧贴地面 y = 0.008 / 0.009，告别悬浮贴纸感）
    sylviaContactShadowGroup.position.set(px, 0.0, pz);
    const shadowDayGain = 0.96 + sunF * 0.06 + duskF * 0.02;
    bootCoreMat.opacity = Math.min(0.68, Math.max(0.60, 0.64 * shadowDayGain));
    bootPenumbraMat.opacity = Math.min(0.42, Math.max(0.30, 0.36 * shadowDayGain));

    // 1. 平滑计算玩家移速，驱动脚下星雪镜面实时足迹涟漪（静止出生点移速为 0，绝不生亮白圈）
    const moved = Math.hypot(px - prevPlayerX, pz - prevPlayerZ) / Math.max(dt, 0.008);
    prevPlayerX = px;
    prevPlayerZ = pz;
    smoothPlayerSpeed += (Math.min(1.0, moved * 0.16) - smoothPlayerSpeed) * (1 - Math.exp(-dt * 8.0));

    // 2. 共振状态与慢镜缩圈平滑过渡（严控缩圈后三道星环依然高悬于柱廊檐口之上）
    const targetRes = resonanceStage;
    resonanceBlend += (targetRes - resonanceBlend) * (1 - Math.exp(-dt * 4.2));
    const targetShrink = resonanceStage === 0 ? 1.0 : resonanceStage === 1 ? 0.76 : 0.64;
    ringShrinkScale += (targetShrink - ringShrinkScale) * (1 - Math.exp(-dt * 3.8));

    // 3. 星轨时流仪流速插值（二阶慢镜极态自动叠加 0.30x 电影慢镜系数，但凝滞档保持纯 0）
    const baseFlowMult = FLOW_MODES[flowModeIdx].mult;
    const slowMoFactor = (resonanceStage === 2 && baseFlowMult !== 0) ? 0.30 : (resonanceStage === 1 && baseFlowMult !== 0 ? 1.45 : 1.0);
    const targetFlowSpeed = baseFlowMult * slowMoFactor;
    flowSpeedCurrent += (targetFlowSpeed - flowSpeedCurrent) * (1 - Math.exp(-dt * 4.8));
    flowTime += dt * flowSpeedCurrent;

    // 4. 更新星雪镜面擂台着色器
    const au = arenaSurfaceMat.uniforms;
    au.uTime.value = elapsed;
    au.uFlowTime.value = flowTime;
    au.uPlayerPos.value.set(px, pz);
    au.uPlayerSpeed.value = smoothPlayerSpeed;
    au.uResonance.value = resonanceBlend;
    au.uSunFactor.value = sunF;
    au.uDuskFactor.value = duskF;
    au.uNightFactor.value = nightF;
    au.uRain.value = rain;
    au.uFlash.value = flash;

    // 5. 更新三层旋转银河星云云海
    for (let i = 0; i < nebulaLayers.length; i++) {
      const nu = nebulaLayers[i].mat.uniforms;
      nu.uTime.value = elapsed;
      nu.uFlowTime.value = flowTime;
      nu.uResonance.value = resonanceBlend;
      nu.uSunFactor.value = sunF;
      nu.uDuskFactor.value = duskF;
      nu.uNightFactor.value = nightF;
      nu.uStorm.value = storm;
      nu.uFlash.value = flash;
    }

    // 6. 更新 3 道高穹黄铜星象浑天仪环 + 2 座侧翼悬浮副浑天仪 + 柱廊小尖塔冰晶微浮
    for (let i = 0; i < orbitalRings.length; i++) {
      const r = orbitalRings[i];
      r.pivot.scale.setScalar(ringShrinkScale);
      r.rotor.rotation.y = flowTime * r.spinSpeed;
      r.pivot.position.y = r.baseY - (1.0 - ringShrinkScale) * 0.85 + Math.sin(elapsed * 0.65 + i * 1.4) * 0.14;
      r.bandMat.emissiveIntensity = Math.min(0.86, 0.44 + resonanceBlend * 0.18 + flash * 0.20);
      r.nodeMat.emissiveIntensity = Math.min(0.88, 0.68 + resonanceBlend * 0.10 + flash * 0.10);
      r.dashMat.opacity = Math.min(0.88, 0.54 + resonanceBlend * 0.20);
      for (let j = 0; j < r.prisms.length; j++) {
        const pr = r.prisms[j];
        pr.mesh.rotation.y = flowTime * 1.6 + pr.phase;
        pr.mesh.position.y = pr.baseY + Math.sin(flowTime * 1.8 + pr.phase) * 0.18;
      }
    }
    for (let i = 0; i < satelliteArmillaries.length; i++) {
      const arm = satelliteArmillaries[i];
      arm.group.position.y = arm.baseY + Math.sin(elapsed * 0.9 + i * 2.1) * 0.35;
      arm.outerRing.rotation.y = flowTime * 0.28 * arm.dir;
      arm.midRing.rotation.x = 0.55 + flowTime * 0.42 * arm.dir;
      arm.midRing.rotation.y = -flowTime * 0.35 * arm.dir;
      arm.innerRing.rotation.z = flowTime * 0.62 * arm.dir;
      arm.starCore.rotation.y = -flowTime * 0.95 * arm.dir;
    }
    for (let i = 0; i < colonnade.colonnadeGems.length; i++) {
      const cg = colonnade.colonnadeGems[i];
      cg.mesh.position.y = cg.baseY + Math.sin(elapsed * 1.5 + cg.phase) * 0.10;
      cg.mesh.rotation.y = flowTime * 0.75 + cg.phase;
    }

    // 慢镜缩圈贴地警戒星霜光幕
    shrinkWall.scale.set(ringShrinkScale, 1.0 + resonanceBlend * 0.45, ringShrinkScale);
    shrinkWall.rotation.y = -flowTime * 0.42;
    shrinkRingMat.opacity = Math.max(0.0, resonanceBlend * 0.24 * (0.75 + 0.25 * Math.sin(elapsed * 7.5)));
    shrinkRingMat.color.setHex(resonanceStage === 2 ? 0xf5d07a : 0x67e8f9);

    // 7. 更新 8 根悬浮断柱水晶碑（含玩家临近微亮与残响星碑涌亮波浪，已彻底移除 1px 线框蜘蛛网）
    const echoAge = elapsed - echoWaveTime;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      const bob = Math.sin(elapsed * 1.65 + p.seed * 0.9) * 0.24;
      p.crown.position.y = p.crownBaseY + bob;
      p.crown.rotation.y = flowTime * 0.68 + p.seed;
      p.goldHaloA.rotation.z = flowTime * 0.85;
      p.goldHaloB.rotation.x = -flowTime * 1.05;

      // 记忆残响星碑依次涌亮波
      const echoWave = (echoAge >= 0 && echoAge < 4.5)
        ? Math.exp(-Math.pow(echoAge * 2.6 - i, 2.0) * 1.2)
        : 0.0;
      const dPlayer = Math.hypot(px - p.group.position.x, pz - p.group.position.z);
      const prox = Math.max(0, 1.0 - dPlayer / 8.0) * 0.5;
      p.crystalMat.emissiveIntensity = Math.min(0.86, 0.60 + resonanceBlend * 0.12 + echoWave * 0.18 + prox * 0.10 + flash * 0.12);
      p.haloMat.opacity = Math.min(0.76, 0.40 + resonanceBlend * 0.18 + echoWave * 0.32);
    }

    // 7b. 更新记忆残响星碑悬空晶核与和鸣微光（严控 emissiveIntensity <= 0.84）
    const echoStelePulse = (echoAge >= 0 && echoAge < 3.6) ? Math.exp(-echoAge * 0.95) : 0.0;
    echoCrownGem.rotation.y = flowTime * 0.88 + echoStelePulse * 2.2;
    echoCrownGem.position.y = 2.98 + Math.sin(elapsed * 2.1) * 0.042 + echoStelePulse * 0.07;
    echoCrownRing.rotation.z = -flowTime * 0.72;
    echoCrownRing.position.y = echoCrownGem.position.y;
    echoCrystalMat.emissiveIntensity = Math.min(0.84, 0.56 + resonanceBlend * 0.10 + echoStelePulse * 0.22 + flash * 0.10);

    // 8. 更新中央「记忆晶门」星漩与高空拱顶微纱（克制亮度绝不过曝、不冲白人物银发头顶）
    memoryPortalMat.uniforms.uTime.value = elapsed;
    memoryPortalMat.uniforms.uFlowTime.value = flowTime;
    memoryPortalMat.uniforms.uResonance.value = resonanceBlend;
    memoryPortalMat.uniforms.uDuskFactor.value = duskF;
    memoryPortalMat.uniforms.uFlash.value = flash;
    crownGroup.rotation.z = Math.sin(flowTime * 0.45) * 0.12;
    crownGem.rotation.y = flowTime * 0.9;
    gateLight.intensity = Math.min(2.2, 0.85 + resonanceBlend * 0.42 + Math.sin(elapsed * 2.2) * 0.10 + flash * 0.45);
    const shaftCol = duskF > 0.45 ? 0xfbbf77 : resonanceStage === 2 ? 0xf5d07a : 0x3b82f6;
    gateShaft.setState(shaftCol, 0.018 + nightF * 0.008 + resonanceBlend * 0.016 + flash * 0.02, elapsed);

    // 9. 更新左侧冰晶共鸣坛与中央宿敌全息（严控主晶 emissiveIntensity <= 0.72，外游标环绕 Y 轴零碰擦）
    rivalHologram.update(dt, elapsed, flowTime, resonanceBlend);
    altarGem.rotation.y = flowTime * 1.15;
    altarGem.position.y = 1.64 + Math.sin(elapsed * 2.6) * 0.035;
    altarGemMat.emissiveIntensity = Math.min(0.72, 0.60 + resonanceBlend * 0.06 + flash * 0.06);
    altarDial.rotation.y = -flowTime * 0.68;

    // 10. 更新右侧金色星环万向节祭坛（外环纯绕 X 轴耳轴俯仰，内环作为子对象纯绕局部 Y 轴旋转，零硬插！）
    pyCore.rotation.y = flowTime * (1.1 + resonanceBlend * 1.6);
    pyCore.position.y = PY_CENTER_Y + Math.sin(elapsed * (2.4 + resonanceBlend * 2.0)) * 0.032;
    pyGyroA.rotation.x = Math.sin(flowTime * (0.55 + resonanceBlend * 0.65)) * 0.48;
    pyGyroB.rotation.y = flowTime * (0.95 + resonanceBlend * 1.45);
    pyCoreMat.emissiveIntensity = Math.min(0.72, 0.62 + resonanceBlend * 0.06 + flash * 0.04);
    pyGyroBMat.emissiveIntensity = Math.min(0.72, 0.62 + resonanceBlend * 0.05 + flash * 0.05);
    resonanceLight.intensity = Math.min(3.6, 1.35 + resonanceBlend * 0.95 + flash * 0.65);
    resonanceLight.color.setHex(resonanceStage === 1 ? 0x67e8f9 : 0xf5d07a);

    const lightningStrength = Math.max(
      resonanceBlend > 0.15 ? Math.min(1.0, resonanceBlend * 0.72) : 0.0,
      storm * Math.min(1.0, flash * 1.6)
    );
    lightningSystem.update(dt, elapsed, lightningStrength, 0.78 + ringShrinkScale * 0.22, resonanceStage === 2 ? 0.65 : 0.0);

    // 11. 更新星轨时流仪指针、出口裂隙与底部星环
    chHand.rotation.z = -flowTime * 0.95;
    riftCore.rotation.y = flowTime * 1.3;
    riftCore.position.y = 2.05 + Math.sin(elapsed * 2.4) * 0.14;
    keelRing.rotation.z = flowTime * 0.32;

    // 12. 更新 100 枚两翼半透折光微晶（每帧严守 |x| >= 4.7 且 z <= 4.1，绝不遮挡前镜头与中央记忆晶门）
    const shardRadiusFactor = 0.88 + ringShrinkScale * 0.12;
    for (let i = 0; i < SHARD_COUNT; i++) {
      const m = shardMeta[i];
      const a = m.phase + flowTime * m.speed;
      let wx = m.baseX * shardRadiusFactor + Math.cos(a) * m.orbitRx;
      if (Math.abs(wx) < 4.75) wx = m.side * 4.75;
      const wz = Math.min(4.1, m.baseZ * shardRadiusFactor + Math.sin(a) * m.orbitRz);
      const wy = m.y + Math.sin(flowTime * m.bobSpd + m.phase) * m.bobAmp;
      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(flowTime * 0.8 + m.phase, flowTime * 1.2 + m.phase, m.phase * 0.5);
      const pulseSc = m.sc * (1.0 + resonanceBlend * 0.14);
      dummy.scale.set(pulseSc * 0.60, pulseSc * 1.42, pulseSc * 0.60);
      dummy.updateMatrix();
      shardInst.setMatrixAt(i, dummy.matrix);
    }
    shardInst.instanceMatrix.needsUpdate = true;
    shardMat.emissiveIntensity = Math.min(0.72, 0.36 + resonanceBlend * 0.22 + flash * 0.14);

    // 13. 更新 320 颗螺旋上升星尘光流（自动绕开右侧战史镜镜腔防止粒子穿镜）
    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dustData[i];
      d.a += dt * d.va * flowSpeedCurrent;
      d.y += dt * d.vy * flowSpeedCurrent;
      if (d.y > 14.0) d.y = 0.2;
      if (d.y < 0.2) d.y = 13.8;
      const rr = d.r * shardRadiusFactor;
      let dx = Math.cos(d.a) * rr;
      let dz = Math.sin(d.a) * rr;
      if (d.y < 3.6 && Math.hypot(dx - 5.95, dz + 3.75) < 1.35) {
        dz -= 1.55;
      }
      dustPos[i * 3] = dx;
      dustPos[i * 3 + 1] = d.y;
      dustPos[i * 3 + 2] = dz;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = Math.min(0.84, 0.58 + nightF * 0.16 + resonanceBlend * 0.10);

    // 14. 更新星镜凝望冰瓣爆发粒子
    let anyBurst = false;
    for (let i = 0; i < BURST_COUNT; i++) {
      const bv = burstVel[i];
      if (bv.life > 0) {
        anyBurst = true;
        bv.life = Math.max(0, bv.life - dt * 0.45);
        burstPos[i * 3] += bv.vx * dt;
        burstPos[i * 3 + 1] += bv.vy * dt;
        burstPos[i * 3 + 2] += bv.vz * dt;
        bv.vy -= dt * 1.1;
        if (bv.life <= 0) burstPos[i * 3 + 1] = -20;
      }
    }
    if (anyBurst) burstGeo.attributes.position.needsUpdate = true;

    // 15. 更新前景微景深星镜碎片；所有 FloorMarker 严格保持默认 100% 隐藏（visibleFloorMarkersAtSpawn === 0）
    for (let i = 0; i < fgShards.length; i++) {
      const f = fgShards[i];
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.2 + f.phase) * 0.22;
      f.mesh.rotation.y = flowTime * 0.45 + f.phase;
    }
    for (let i = 0; i < floorMarkers.length; i++) {
      hideFloorMarker(floorMarkers[i]);
    }
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      for (const id of pendingTimers) clearTimeout(id);
      pendingTimers.clear();
      if (group.parent) group.parent.remove(group);
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["dream_duel_arena"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["dream_duel_arena"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/dream_duel_arena/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 星海冰棱幻境天穹全景弧幕（H.createPaintedBackdropPlane · 124×50 宽弧环幕）：
 *      加载 assets/world3d/backdrops/dream_duel_arena_far.webp（fallbackType: 'night'），
 *      以 72m 弧半径环绕星雪浮空擂台外穹（z = -58.5，严守与三道星轨光环 >= 7m 净距），
 *      精准校准 Y=17.0（覆盖 [-8.0, +42.0]），在 1080p 英雄视角上方及八根悬浮断柱缝隙
 *      壮阔清晰露头，同时在 far 仰拍广角中与星云云海、记忆晶门形成深邃层次。
 *   2. 外穹双层星海棱晶星环（中高层主穹双环 + 苍穹星冠高环）：
 *      雪瓷冰白 (#eef6ff) × 冰青 (#7dd3fc) × 皇家蓝 (#1658eb) × 香槟淡金 (#e5c16b)，
 *      配程序化高清星霜符文环带、切面棱晶星点与流转微粒，双向缓缓进动。
 *   3. 外域星雾极光飘带与远方冰棱浮空尖碑剪影：
 *      多层羽化星雾带柔和衔接全景天穹与基底银河云海，绝不遮挡中央记忆晶门与宿敌投影台。
 *   4. 双纵深星海冰晶尘（H.createSunbeamDustMotes）：
 *      全昼夜/天气/闪电响应，预分配临时 Color 对象杜绝每帧 GC。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化高清星海棱晶符文环带贴图（冰青 + 香槟淡金 + 皇家蓝刻度，无 DOM 自动降级 null） */
function createStarfrostGlyphBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层冰青与香槟金星轨细线
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26);
  ctx.stroke();

  // 中央淡皇家蓝星纱底纹带
  const bandGrad = ctx.createLinearGradient(0, 28, 0, h - 28);
  bandGrad.addColorStop(0.0, 'rgba(22, 88, 235, 0.0)');
  bandGrad.addColorStop(0.5, 'rgba(22, 88, 235, 0.22)');
  bandGrad.addColorStop(1.0, 'rgba(22, 88, 235, 0.0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 28, w, h - 56);

  // 72 等分精细浑天星盘刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    const tickH = isMajor ? 18 : isMid ? 11 : 6;
    ctx.strokeStyle = isMajor
      ? 'rgba(229, 193, 107, 0.90)'
      : 'rgba(186, 230, 253, 0.62)';
    ctx.lineWidth = isMajor ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 12 组八芒霜星与冰棱菱徽节点
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.88)'
      : 'rgba(238, 246, 255, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 14, cy);
    ctx.closePath();
    ctx.stroke();

    // 十字星芒与斜棱丝
    ctx.strokeStyle = isGold
      ? 'rgba(254, 243, 199, 0.94)'
      : 'rgba(125, 211, 252, 0.94)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 18);
    ctx.moveTo(cx - 10, cy - 10); ctx.lineTo(cx + 10, cy + 10);
    ctx.moveTo(cx + 10, cy - 10); ctx.lineTo(cx - 10, cy + 10);
    ctx.stroke();

    // 两侧伴生细星圆印
    const leftX = i * segW + 18;
    const rightX = (i + 1) * segW - 18;
    ctx.fillStyle = isGold
      ? 'rgba(229, 193, 107, 0.78)'
      : 'rgba(125, 211, 252, 0.80)';
    for (const gx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 246, 255, 0.44)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化高清柔和月海满月贴图（512×512，自然月海纹理 + 临边昏暗，严格无 #FFFFFF 死白像素） */
function createLunarMareTexture(THREE, tracker) {
  const s = 512;
  const canvas = makeSafeCanvas(s, s);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.5;
  const rad = s * 0.45;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.clip();

  // 温润银蓝象牙底面 + 物理临边昏暗（Limb Darkening，峰值严格低于死白）
  const baseGrad = ctx.createRadialGradient(cx - rad * 0.14, cy - rad * 0.14, rad * 0.05, cx, cy, rad);
  baseGrad.addColorStop(0.0, '#dce8f5');
  baseGrad.addColorStop(0.55, '#ccdcf0');
  baseGrad.addColorStop(0.84, '#b3c8e2');
  baseGrad.addColorStop(0.96, '#8ea9cc');
  baseGrad.addColorStop(1.0, '#7391b8');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, s, s);

  // 多片柔和月海暗斑（Maria：蓝灰冷玉质感，清晰不脏）
  const maria = [
    { x: -0.22, y: -0.18, rx: 0.28, ry: 0.22, rot: -0.35, a: 0.34 },
    { x: 0.16,  y: -0.14, rx: 0.22, ry: 0.19, rot: 0.25,  a: 0.30 },
    { x: 0.24,  y: 0.08,  rx: 0.18, ry: 0.16, rot: 0.48,  a: 0.28 },
    { x: -0.06, y: 0.06,  rx: 0.24, ry: 0.18, rot: -0.18, a: 0.24 },
    { x: -0.26, y: 0.18,  rx: 0.17, ry: 0.14, rot: 0.32,  a: 0.26 },
    { x: 0.04,  y: -0.32, rx: 0.20, ry: 0.11, rot: 0.10,  a: 0.22 },
  ];
  for (let i = 0; i < maria.length; i++) {
    const m = maria[i];
    ctx.save();
    ctx.translate(cx + m.x * rad, cy + m.y * rad);
    ctx.rotate(m.rot);
    ctx.scale(m.rx * rad, m.ry * rad);
    const mg = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1.0);
    mg.addColorStop(0.0, `rgba(116, 142, 178, ${m.a})`);
    mg.addColorStop(0.62, `rgba(130, 156, 192, ${(m.a * 0.58).toFixed(3)})`);
    mg.addColorStop(1.0, 'rgba(130, 156, 192, 0.0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 细腻环形山浅微影与亮缘（增添望远镜级月面细节）
  let sd = 4219;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  for (let i = 0; i < 24; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.80 * rad;
    const cr = (0.025 + rnd() * 0.055) * rad;
    const kx = cx + Math.cos(a) * d;
    const ky = cy + Math.sin(a) * d;
    ctx.fillStyle = 'rgba(104, 130, 168, 0.14)';
    ctx.beginPath();
    ctx.arc(kx + cr * 0.16, ky + cr * 0.14, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(222, 236, 250, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(kx, ky, cr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 边缘极柔羽化抗锯齿
  const rimFade = ctx.createRadialGradient(cx, cy, rad * 0.90, cx, cy, rad * 1.01);
  rimFade.addColorStop(0.0, 'rgba(180, 212, 244, 0.0)');
  rimFade.addColorStop(0.7, 'rgba(156, 198, 242, 0.18)');
  rimFade.addColorStop(1.0, 'rgba(156, 198, 242, 0.0)');
  ctx.fillStyle = rimFade;
  ctx.beginPath();
  ctx.arc(cx, cy, rad * 1.01, 0, Math.PI * 2);
  ctx.fill();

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

/** 柔和流光星雾带贴图（四边极柔羽化，绝不产生方框硬边） */
function createStarMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.20, 0.54, 0.20, 0.34, 0.42, '125, 211, 252'],
    [0.38, 0.46, 0.26, 0.40, 0.56, '238, 246, 255'],
    [0.54, 0.52, 0.28, 0.38, 0.52, '96, 165, 250'],
    [0.70, 0.48, 0.24, 0.36, 0.46, '125, 211, 252'],
    [0.82, 0.56, 0.18, 0.30, 0.36, '229, 193, 107'],
  ];
  for (const [bx, by, rx, ry, alpha, rgb] of puffs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    g.addColorStop(0.0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(0.48, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 纤细星光流丝与微星点
  const streakGrad = ctx.createLinearGradient(w * 0.08, 0, w * 0.92, 0);
  streakGrad.addColorStop(0.0, 'rgba(238, 246, 255, 0)');
  streakGrad.addColorStop(0.32, 'rgba(186, 230, 253, 0.34)');
  streakGrad.addColorStop(0.55, 'rgba(229, 193, 107, 0.28)');
  streakGrad.addColorStop(0.75, 'rgba(125, 211, 252, 0.26)');
  streakGrad.addColorStop(1.0, 'rgba(238, 246, 255, 0)');
  ctx.strokeStyle = streakGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.52);
  ctx.bezierCurveTo(w * 0.34, h * 0.34, w * 0.66, h * 0.68, w * 0.92, h * 0.48);
  ctx.stroke();

  for (let i = 0; i < 28; i++) {
    const sx = w * (0.12 + ((i * 37) % 76) * 0.01);
    const sy = h * (0.28 + ((i * 23) % 44) * 0.01);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 243, 199, 0.72)' : 'rgba(238, 246, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.0 : 1.1, 0, Math.PI * 2);
    ctx.fill();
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

/** 构建外穹双层星海棱晶星环（雪瓷冰青外环 + 香槟淡金内环 + 切面棱晶节点 + 流转微粒） */
function buildOuterStarPrismRings(THREE, tracker, {
  outerRadius = 23.5,
  innerRadius = 18.2,
  innerOffsetY = 1.1,
  outerTube = 0.085,
  innerTube = 0.064,
  outerPrismCount = 16,
  innerGemCount = 10,
  sparkCount = 48,
  withRuneBand = true,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.056,
  innerSpeed = -0.084,
  tiltX = 0.30,
  tiltZ = 0.06,
} = {}) {
  const root = new THREE.Group();
  root.rotation.set(tiltX, 0, tiltZ);

  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青/雪瓷主环轨 ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);

  const iceWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.42, false);

  const royalBlueHaloMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, false);

  const outerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 108)),
    cyanMainMat
  );
  outerMain.rotation.x = Math.PI * 0.5;
  outerMain.renderOrder = -2;

  const outerRimUp = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.78, outerTube * 0.44, 8, 96)),
    iceWhiteMat
  );
  outerRimUp.rotation.x = Math.PI * 0.5;
  outerRimUp.position.y = 0.22;
  outerRimUp.renderOrder = -2;

  const outerRimLow = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.72, outerTube * 0.48, 8, 96)),
    royalBlueHaloMat
  );
  outerRimLow.rotation.x = Math.PI * 0.5;
  outerRimLow.position.y = -0.18;
  outerRimLow.renderOrder = -2;

  outerPivot.add(outerMain, outerRimUp, outerRimLow);

  // 星霜符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.44, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.9, outerRadius - 1.9, 1.05, 84, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.45;
    bandMesh.renderOrder = -2;
    outerPivot.add(bandMesh);
  }

  // 外环切面棱晶星点
  const prismGeo = tracker.geo(new THREE.OctahedronGeometry(0.34, 0));
  const prismWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.84, false);
  const prismHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, false) : null;

  const outerPrisms = [];
  for (let i = 0; i < outerPrismCount; i++) {
    const a = (i / outerPrismCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerPrismCount / 4)) === 0;
    const px = Math.cos(a) * outerRadius;
    const pz = Math.sin(a) * outerRadius;

    const m = new THREE.Mesh(prismGeo, isCardinal ? prismWhiteMat : cyanMainMat);
    const sb = isCardinal ? 1.35 : 0.84;
    m.scale.set(0.68 * sb, 2.05 * sb, 0.68 * sb);
    m.position.set(px, 0, pz);
    m.renderOrder = -2;
    outerPivot.add(m);
    outerPrisms.push({ mesh: m, phase: i * 0.83, sb });

    if (prismHaloMat && (isCardinal || i % 2 === 0)) {
      const sp = new THREE.Sprite(prismHaloMat);
      sp.position.set(px, 0, pz);
      const sz = isCardinal ? 3.4 : 2.1;
      sp.scale.set(sz, sz, 1);
      sp.renderOrder = -2;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金星环 ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.54, true);

  const goldSoftMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const innerMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 96)),
    goldMainMat
  );
  innerMain.rotation.x = Math.PI * 0.5;
  innerMain.renderOrder = -2;

  const innerFine = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.68, innerTube * 0.42, 8, 84)),
    goldSoftMat
  );
  innerFine.rotation.x = Math.PI * 0.5;
  innerFine.renderOrder = -2;
  innerPivot.add(innerMain, innerFine);

  // 8 段香槟金弧形游标轨
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.66, innerTube * 0.48, 8, 20, Math.PI * 0.16));
  for (let k = 0; k < 8; k++) {
    const arc = new THREE.Mesh(arcGeo, goldSoftMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (k / 8) * Math.PI * 2;
    arc.renderOrder = -2;
    innerPivot.add(arc);
  }

  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.24, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.44, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const a = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(a) * innerRadius;
    const gz = Math.sin(a) * innerRadius;
    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.82, 1.65, 0.82);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = -2;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(2.2, 2.2, 1);
      sp.renderOrder = -2;
      innerPivot.add(sp);
    }
  }

  // 双轨伴生星尘微粒
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0x7dd3fc);
  const cWhite = new THREE.Color(0xeef6ff);
  const cGold = new THREE.Color(0xe5c16b);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.34
      : outerRadius + ((i % 7) - 3) * 0.32;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.37 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 2.1) * 0.46;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner ? cGold : (i % 2 === 0 ? cIce : cWhite);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = registerMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.85,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.76, false);
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.renderOrder = -2;
  outerPivot.add(sparks);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 1;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.x = tiltX + Math.cos(elapsed * 0.17) * 0.024;
    root.rotation.z = tiltZ + Math.sin(elapsed * 0.21) * 0.022;

    // 夜晚星海最璀璨、黄昏香槟金微暖、清晨清透澄明
    const timeGain = 0.74 + sunF * 0.10 + duskF * 0.24 + nightF * 0.36;
    const fogAtten = Math.max(0.48, 1.0 - fog * 0.34);
    const pulse = 0.91 + 0.09 * Math.sin(elapsed * 1.35);
    const lum = Math.min(1.36, timeGain * fogAtten * pulse + flash * 0.52);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const goldBoost = entry.isGold ? (1.0 + duskF * 0.20 + nightF * 0.14) : 1.0;
      entry.mat.opacity = Math.min(0.95, entry.baseOp * lum * goldBoost);
    }

    for (let i = 0; i < outerPrisms.length; i++) {
      const p = outerPrisms[i];
      const tw = 0.88 + 0.16 * Math.sin(elapsed * 2.0 + p.phase);
      p.mesh.rotation.y = elapsed * 0.85 + p.phase;
      p.mesh.scale.set(0.68 * p.sb * tw, 2.05 * p.sb * tw, 0.68 * p.sb * tw);
    }
  }

  return { group: root, update };
}

/** 构建远域浮空冰棱尖碑剪影（严格位于左右远穹外沿，不侵入中央记忆晶门视野） */
function buildDistantIceMonoliths(THREE, tracker, glowTex) {
  const root = new THREE.Group();
  const monoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dbdf2,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    fog: false,
  }));
  const edgeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })) : null;

  // 六角双尖切面冰棱轮廓（LatheGeometry 6 边形，棱面利落无粗糙圆锥感）
  const profile = [
    new THREE.Vector2(0.01, -4.6),
    new THREE.Vector2(0.75, -1.6),
    new THREE.Vector2(1.05, 0.4),
    new THREE.Vector2(0.72, 2.8),
    new THREE.Vector2(0.01, 5.2),
  ];
  const prismGeo = tracker.geo(new THREE.LatheGeometry(profile, 6));
  const ringGeo = tracker.geo(new THREE.TorusGeometry(1.55, 0.045, 6, 24));

  const specs = [
    { x: -34.0, y: 12.0, z: -44.5, sc: 1.25, rz: 0.14, phase: 0.4 },
    { x: -24.5, y: 17.5, z: -48.0, sc: 0.92, rz: -0.10, phase: 1.7 },
    { x: -39.5, y: 6.5,  z: -41.0, sc: 0.85, rz: 0.20, phase: 2.8 },
    { x: 34.0,  y: 12.6, z: -44.5, sc: 1.22, rz: -0.14, phase: 1.1 },
    { x: 24.5,  y: 18.0, z: -48.0, sc: 0.94, rz: 0.11, phase: 2.3 },
    { x: 39.5,  y: 6.8,  z: -41.0, sc: 0.88, rz: -0.19, phase: 3.6 },
  ];

  const items = specs.map((sp) => {
    const g = new THREE.Group();
    g.position.set(sp.x, sp.y, sp.z);
    g.rotation.z = sp.rz;
    g.scale.setScalar(sp.sc);

    const body = new THREE.Mesh(prismGeo, monoMat);
    body.renderOrder = -6;
    const ring = new THREE.Mesh(ringGeo, edgeMat);
    ring.rotation.x = Math.PI * 0.44;
    ring.position.y = 0.6;
    ring.renderOrder = -6;
    g.add(body, ring);

    if (haloMat) {
      const hSp = new THREE.Sprite(haloMat);
      hSp.scale.set(6.5, 9.5, 1);
      hSp.renderOrder = -6;
      g.add(hSp);
    }

    root.add(g);
    return { g, ring, sp };
  });

  return {
    group: root,
    monoMat,
    edgeMat,
    haloMat,
    items,
  };
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_far_layer';

  // 1. 挂载星海冰棱幻境天穹全景弧幕（124×50 弧半径 72，Y=17.0, Z=-58.5）
  //    严守与三道星轨光环 >= 7m 净距，并在 1080p hero 视角上方与八柱缝隙清晰壮阔露头
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/dream_duel_arena_far.webp',
    fallbackType: 'night',
    width: 124,
    height: 50,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.96,
    tint: 0xdceeff,
    emissiveIntensity: 0.66,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  backdrop.position.set(0, 17.0, -58.5);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  group.add(backdrop);

  // 1b. 专属控曝月海满月（emissiveIntensity <= 0.84 <= 0.88，彻底消除 #FFFFFF 死白，呈现柔和月晕与清晰月海）
  //     并可逆隐藏引擎全局过曝 moonMesh，在 dispose() 时 100% 还原
  let capturedAtmosMoon = null;
  function captureOverexposedAtmosphereMoon() {
    if (capturedAtmosMoon) return;
    let root = (built && built.group) || group;
    while (root && root.parent) root = root.parent;
    if (!root || !Array.isArray(root.children)) return;
    for (let i = 0; i < root.children.length; i++) {
      const obj = root.children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uPhaseOffset &&
        obj.material.uniforms.uColor
      ) {
        capturedAtmosMoon = { mesh: obj, prevVisible: obj.visible };
        obj.visible = false;
        break;
      }
    }
  }
  captureOverexposedAtmosphereMoon();

  const glowTex = worldTex?.glowDisc?.() || null;
  const lunarTex = createLunarMareTexture(THREE, tracker);
  const dreamMoonGroup = new THREE.Group();
  dreamMoonGroup.name = 'dream_duel_arena_lunar_moon';
  dreamMoonGroup.position.set(13.0, 24.4, -55.0);

  const dreamMoonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e6f6,
    ...(lunarTex ? { map: lunarTex, emissiveMap: lunarTex } : {}),
    emissive: new THREE.Color(0xc2daf4),
    emissiveIntensity: 0.78,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    fog: false,
  }));
  const dreamMoonDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.85, 48)), dreamMoonMat);
  dreamMoonDisc.name = 'dream_duel_arena_moon_disc';
  dreamMoonDisc.renderOrder = -9;
  dreamMoonGroup.add(dreamMoonDisc);

  let moonHaloMat = null;
  if (glowTex) {
    moonHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8ec8f8,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.name = 'dream_duel_arena_moon_halo';
    moonHalo.scale.set(18.5, 18.5, 1);
    moonHalo.renderOrder = -10;
    dreamMoonGroup.add(moonHalo);
  }
  group.add(dreamMoonGroup);

  // 2. 外域星雾流光飘带与天穹中央柔和圣晶星辉（零 PointLight）
  const mistTex = createStarMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];

  if (mistTex) {
    const ribbonSpecs = [
      { x: -30, y: 7.2,  z: -48.5, w: 42, h: 8.6, baseOp: 0.13, speed: 0.30, phase: 0.4, tint: 0x7dd3fc },
      { x: 0,   y: 12.8, z: -51.5, w: 54, h: 9.8, baseOp: 0.12, speed: 0.24, phase: 1.8, tint: 0xeef6ff },
      { x: 30,  y: 7.6,  z: -48.0, w: 42, h: 8.4, baseOp: 0.13, speed: -0.28, phase: 3.1, tint: 0x7dd3fc },
      { x: -16, y: 19.6, z: -52.5, w: 46, h: 9.2, baseOp: 0.10, speed: -0.22, phase: 4.3, tint: 0x93c5fd },
      { x: 18,  y: 20.4, z: -52.0, w: 46, h: 9.0, baseOp: 0.10, speed: 0.20, phase: 5.4, tint: 0xe5c16b },
      { x: 0,   y: 26.8, z: -53.5, w: 58, h: 10.5, baseOp: 0.09, speed: -0.18, phase: 2.5, tint: 0xbae6fd },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistTex,
        color: sp.tint,
        transparent: true,
        opacity: sp.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -7;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp, baseColor: new THREE.Color(sp.tint) });
    }
  }

  let zenithHalo = null;
  let zenithHaloMat = null;
  if (glowTex) {
    zenithHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithHalo = new THREE.Sprite(zenithHaloMat);
    zenithHalo.position.set(0, 23.0, -51.5);
    zenithHalo.scale.set(44, 24, 1);
    zenithHalo.renderOrder = -8;
    group.add(zenithHalo);
  }

  // 3. 远域浮空冰棱尖碑剪影（仅点缀左右深空，绝不遮挡记忆晶门）
  const monoliths = buildDistantIceMonoliths(THREE, tracker, glowTex);
  group.add(monoliths.group);

  // 4. 外穹双层星海棱晶星环（主穹双环 + 苍穹星冠高环）
  const runeBandTex = createStarfrostGlyphBandTexture(THREE, tracker);

  const primaryDomeRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 20.8,
    innerRadius: 15.8,
    innerOffsetY: 1.15,
    outerTube: 0.080,
    innerTube: 0.058,
    outerPrismCount: 16,
    innerGemCount: 10,
    sparkCount: isSoftware ? 24 : 48,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.052,
    innerSpeed: -0.078,
    tiltX: 0.16,
    tiltZ: 0.04,
  });
  primaryDomeRings.group.position.set(0, 24.6, -46.8);
  group.add(primaryDomeRings.group);

  const zenithCrownRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 14.2,
    innerRadius: 10.4,
    innerOffsetY: 0.95,
    outerTube: 0.066,
    innerTube: 0.048,
    outerPrismCount: 10,
    innerGemCount: 8,
    sparkCount: isSoftware ? 16 : 30,
    withRuneBand: false,
    glowTex,
    outerSpeed: -0.046,
    innerSpeed: 0.074,
    tiltX: 0.14,
    tiltZ: -0.05,
  });
  zenithCrownRings.group.position.set(0, 31.6, -49.2);
  group.add(zenithCrownRings.group);

  // 贯通上下星冠的纤细星霜光丝（严格偏高位于记忆晶门王冠正上方深空）
  const axisBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const axisBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.08, 0.30, 18.0, 10, 1, true)),
    axisBeamMat
  );
  axisBeam.position.set(0, 26.5, -47.0);
  axisBeam.renderOrder = -3;
  group.add(axisBeam);

  // 5. 星海冰晶尘（H.createSunbeamDustMotes · 双纵深层）
  const starMotesMid = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 64 : 140,
    width: 52,
    height: 20,
    depth: 16,
    colors: [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xe5c16b, 0x93c5fd],
    size: 26,
    opacity: 0.72,
    speed: 0.26,
    seed: 709,
  });
  starMotesMid.position.set(0, 13.5, -33.5);
  if (starMotesMid.points) starMotesMid.points.renderOrder = -1;
  group.add(starMotesMid);

  const starMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 96,
    width: 44,
    height: 18,
    depth: 14,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b, 0x60a5fa],
    size: 28,
    opacity: 0.68,
    speed: 0.22,
    seed: 919,
  });
  starMotesHigh.position.set(0, 24.5, -43.5);
  if (starMotesHigh.points) starMotesHigh.points.renderOrder = -1;
  group.add(starMotesHigh);

  // ==========================================================================
  // 预分配每帧临时色值（零每帧 GC）与昼夜/天气/闪电动态响应
  // ==========================================================================
  const colDawn = new THREE.Color(0xeef6ff);
  const colDusk = new THREE.Color(0xf6d4be);
  const colNight = new THREE.Color(0xc4dfff);
  const colFogTint = new THREE.Color(0x9bc4ec);
  const colMistDusk = new THREE.Color(0xf7d0a6);
  const colMistNight = new THREE.Color(0x88c4ff);
  const colHaloDawn = new THREE.Color(0xbae6fd);
  const colHaloDusk = new THREE.Color(0xf5d49e);
  const colHaloNight = new THREE.Color(0x60a5fa);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景弧幕视差 + 梦境夜穹控曝亮度校准 + 满月同步（emissiveIntensity 严格 <= 0.84 <= 0.88）
    captureOverexposedAtmosphereMoon();
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-9.5, Math.min(9.5, env.playerX || 0));
    backdrop.update(safeEl, env, camX);

    if (backdrop.material) {
      tmpCol.copy(colNight);
      if (sunF > 0.01) tmpCol.lerp(colDawn, Math.min(1, sunF));
      if (duskF > 0.01) tmpCol.lerp(colDusk, Math.min(1, duskF * 0.72));
      if (fog > 0.02) tmpCol.lerp(colFogTint, Math.min(0.36, fog * 0.36));
      backdrop.material.color.copy(tmpCol);
      backdrop.material.emissive.copy(tmpCol);
      const baseEm = 0.62 + sunF * 0.08 + duskF * 0.08 + nightF * 0.08;
      backdrop.material.emissiveIntensity = Math.min(0.86, baseEm * (1.0 - fog * 0.16) + flash * 0.16);
    }

    // 专属控曝月海满月随相机水平微移、昼夜显隐与柔和月晕呼吸
    dreamMoonGroup.position.x = camX * 0.85 + 13.0;
    const moonVis = Math.max(0.14, nightF * 0.94 + duskF * 0.48 + sunF * 0.16) * (1.0 - fog * 0.58);
    dreamMoonMat.opacity = Math.min(0.95, moonVis);
    dreamMoonMat.emissiveIntensity = Math.min(0.84, 0.74 + nightF * 0.06 + flash * 0.04);
    if (moonHaloMat) {
      moonHaloMat.opacity = Math.min(0.28, (0.18 + nightF * 0.06 + duskF * 0.03) * (1.0 - fog * 0.5) * (0.94 + 0.06 * Math.sin(safeEl * 0.9)));
    }

    // 2. 流光星雾飘带漂移与色温联动
    const windGain = 0.8 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeEl * 0.13 * windGain + sp.phase) * 4.5;
      r.mesh.position.x = sp.x + drift + camX * 0.15;
      r.mesh.position.y = sp.y + Math.cos(safeEl * 0.20 + sp.phase) * 0.42;

      tmpCol.copy(r.baseColor);
      if (duskF > 0.01) tmpCol.lerp(colMistDusk, duskF * 0.48);
      if (nightF > 0.01) tmpCol.lerp(colMistNight, nightF * 0.22);
      r.mat.color.copy(tmpCol);

      const targetOp = sp.baseOp * (0.86 + nightF * 0.28 + duskF * 0.18 + fog * 0.85);
      r.mat.opacity = Math.min(0.28, targetOp + flash * 0.10);
    }

    if (zenithHalo && zenithHaloMat) {
      tmpCol.copy(colHaloNight);
      if (sunF > 0.01) tmpCol.lerp(colHaloDawn, sunF * 0.75);
      if (duskF > 0.01) tmpCol.lerp(colHaloDusk, duskF * 0.65);
      zenithHaloMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(safeEl * 0.85);
      zenithHaloMat.opacity = Math.min(0.36, (0.14 + nightF * 0.08 + duskF * 0.06 + flash * 0.18) * breath);
      zenithHalo.position.x = camX * 0.18;
    }

    // 3. 远域浮空冰棱尖碑微悬浮与微光
    monoliths.monoMat.opacity = Math.min(0.48, (0.28 + nightF * 0.10 + sunF * 0.06) * Math.max(0.45, 1.0 - fog * 0.4));
    monoliths.edgeMat.opacity = Math.min(0.68, 0.36 + nightF * 0.16 + flash * 0.25);
    if (monoliths.haloMat) {
      monoliths.haloMat.opacity = Math.min(0.42, 0.18 + nightF * 0.10 + flash * 0.16);
    }
    for (let i = 0; i < monoliths.items.length; i++) {
      const it = monoliths.items[i];
      it.g.position.y = it.sp.y + Math.sin(safeEl * 0.52 + it.sp.phase) * 0.48;
      it.g.rotation.y = safeEl * 0.12 * (i % 2 === 0 ? 1 : -1) + it.sp.phase;
      it.ring.rotation.z = safeEl * 0.35 + it.sp.phase;
    }

    // 4. 外穹双层星海棱晶星环旋流进动（高于拱门顶冠冕净空）
    primaryDomeRings.group.position.y = 24.6 + Math.sin(safeEl * 0.48) * 0.26;
    zenithCrownRings.group.position.y = 31.6 + Math.cos(safeEl * 0.42) * 0.30;
    primaryDomeRings.update(safeEl, env);
    zenithCrownRings.update(safeEl, env);

    axisBeamMat.opacity = Math.min(
      0.34,
      (0.10 + nightF * 0.08 + duskF * 0.04 + flash * 0.18) * (0.86 + 0.14 * Math.sin(safeEl * 1.6)) * Math.max(0.45, 1.0 - fog * 0.35)
    );

    // 5. 星海冰晶尘流光
    starMotesMid.update(safeDt, safeEl, env);
    starMotesHigh.update(safeDt, safeEl, env);
  }

  function dispose() {
    // 100% 可逆还原被接管隐藏的全局过曝月亮
    if (capturedAtmosMoon && capturedAtmosMoon.mesh) {
      try {
        capturedAtmosMoon.mesh.visible = capturedAtmosMoon.prevVisible;
      } catch (_) {}
      capturedAtmosMoon = null;
    }
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/dream_duel_arena/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 近景折光棱晶与全场接地阴影精修层（Near Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 可逆替换粗糙占位：仅精准定位并可逆隐藏 built.group 中 8 枚低模单八面体前景浮晶
 *      （z >= 5.0, |x| >= 7.5, y >= 0.35, r < 16.5），不动宿敌投影台、记忆晶门、3 道星环、
 *      8 根浮柱、星轨时流仪及全部出口/交互，原位替换为高精多面切面折光棱晶簇，dispose() 100% 还原。
 *   2. 零视线遮挡与零冗余护栏：彻底移除阻挡茶案/鼓凳/时流仪的前景巨拱、碰撞翼屏及与外圈
 *      古典哥特柱廊重复的内圈护栏墩，保持中央决斗台、星雪镜面与两翼观景 100% 通透。
 *   3. 零浑浊水洼：彻底移除切割镶金魔法阵的暗灰水洼，完整呈现原生星雪镜面浮空擂台倒影。
 *   4. 全场记忆晶门、侧翼出口与核心交互法坛遍铺柔和 H.createContactShadowDecal，稳固接地。
 *   5. 色彩严守：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#f4d78e)。
 */

/**
 * 精准识别 built.group 中 8 枚低模单八面体前景浮晶占位网格（严禁触碰擂台外缘 24 锚点及任何核心装置）
 */
function findForegroundPlaceholderShards(built) {
  const found = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return found;
  const children = built.group.children;
  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'OctahedronGeometry' &&
      obj.position &&
      obj.position.z >= 5.0 &&
      obj.position.y >= 0.35 &&
      Math.abs(obj.position.x) >= 7.5
    ) {
      const radial = Math.hypot(obj.position.x, obj.position.z);
      if (radial < 16.5) {
        found.push({
          obj,
          prevVisible: obj.visible,
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          scaleY: obj.scale ? obj.scale.y : 1.0,
        });
      }
    }
  }
  return found;
}

/** 构建高精切面折光棱晶簇（替代单八面体占位：六角双尖主棱晶 + 伴生斜晶 + 香槟金悬戒环 + 折光星芒） */
function buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
  scale = 1.0,
  phase = 0,
} = {}) {
  const root = new THREE.Group();

  // 主切面六角双尖冰晶 + 内部柔和冰核
  const mainBody = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrism);
  mainBody.scale.setScalar(scale);
  const innerCore = new THREE.Mesh(sharedGeos.hexSpire, mats.iceCore);
  innerCore.scale.set(scale * 0.42, scale * 0.68, scale * 0.42);
  root.add(mainBody, innerCore);

  // 两枚错落斜插伴生切面副晶
  const subA = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subA.scale.set(scale * 0.44, scale * 0.54, scale * 0.44);
  subA.position.set(0.24 * scale, -0.18 * scale, 0.10 * scale);
  subA.rotation.set(0.22, 0.6, -0.44);

  const subB = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subB.scale.set(scale * 0.36, scale * 0.46, scale * 0.36);
  subB.position.set(-0.22 * scale, -0.24 * scale, -0.12 * scale);
  subB.rotation.set(-0.26, -0.7, 0.38);
  root.add(subA, subB);

  // 香槟金斜向浮空细戒环（外径宽松清晰，零穿模）
  const ring = new THREE.Mesh(sharedGeos.collarRing, mats.gold);
  ring.scale.setScalar(scale);
  ring.rotation.set(Math.PI * 0.38, 0.25, 0.32);
  root.add(ring);

  let glintMat = null;
  let glintSp = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glintSp = new THREE.Sprite(glintMat);
    glintSp.scale.set(1.25 * scale, 1.65 * scale, 1);
    root.add(glintSp);
  }

  return {
    group: root,
    ring,
    glintMat,
    glintSp,
    baseScale: scale,
    phase,
  };
}

/* ============================================================================
 * 近景与中景精修主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_near_layer';

  const glowTex = worldTex?.glowDisc?.() || null;

  const mats = {
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2ecff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.48,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.72,
    })),
    icePrismSub: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.36,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.64,
    })),
    iceCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 共享复用几何体（低 draw-call 友好 + 精雕切面轮廓）
  const sharedGeos = {
    hexSpire: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.78),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.004, 0.96),
    ], 6)),
    collarRing: tracker.geo(new THREE.TorusGeometry(0.46, 0.020, 10, 32)),
  };

  // ==========================================================================
  // 一、可逆替换粗糙前景单八面体占位 -> 高精多面切面折光棱晶簇
  // ==========================================================================
  const hiddenPlaceholders = findForegroundPlaceholderShards(built);
  const replacedPrisms = [];
  const prismGroup = new THREE.Group();
  prismGroup.name = 'dream_duel_arena_upgraded_fg_prisms';
  group.add(prismGroup);

  for (let i = 0; i < hiddenPlaceholders.length; i++) {
    const item = hiddenPlaceholders[i];
    item.obj.visible = false;

    const clusterScale = Math.max(0.42, Math.min(0.80, item.scaleY * 0.40));
    const prism = buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
      scale: clusterScale,
      phase: i * 1.15,
    });
    prism.group.position.set(item.x, item.y, item.z);
    prism.group.rotation.set((i % 2 === 0 ? 0.14 : -0.12), i * 0.85, (item.x < 0 ? 0.16 : -0.16));
    prismGroup.add(prism.group);
    replacedPrisms.push({
      prism,
      baseY: item.y,
      phase: i * 1.15,
      spinDir: i % 2 === 0 ? 1 : -1,
    });
  }

  // ==========================================================================
  // 二、全场基底装置、记忆晶门脚与出口地标柔和接触阴影（彻底去悬浮，无水洼无冗余护栏）
  // ==========================================================================
  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'dream_duel_arena_contact_shadows';
  group.add(shadowGroup);

  const shadowColor = 0x0b1630;
  const shadowSpecs = [
    // 记忆晶门厚实主台阶底阶贴地阴影（z ∈ [-5.85, -2.85]）、双主柱柱础阴影（抬升至 step2 顶面 y = 0.50 之上）与外移至 (±4.02, -5.42) 贴地裂纹冰晶簇阴影
    { x: 0.0,   z: -4.35, w: 7.6,  d: 3.65, op: 0.44, y: 0.009, shape: 'rect' },
    { x: -2.20, z: -5.45, w: 1.48, d: 1.38, op: 0.46, y: 0.512, shape: 'oval' },
    { x: 2.20,  z: -5.45, w: 1.48, d: 1.38, op: 0.46, y: 0.512, shape: 'oval' },
    { x: -4.02, z: -5.42, w: 1.66, d: 1.54, op: 0.44, y: 0.010, shape: 'oval' },
    { x: 4.02,  z: -5.42, w: 1.66, d: 1.54, op: 0.44, y: 0.010, shape: 'oval' },
    // 3 处侧翼出口地标脚（星光残柱门 / 梦境光镜 / 星辉裂隙）
    { x: -14.2, z: -1.45, w: 3.1,  d: 1.65, op: 0.40, y: 0.009, shape: 'rect', ry: Math.PI * 0.42 },
    { x: -14.2, z: 1.55,  w: 1.95, d: 1.95, op: 0.42, y: 0.009, shape: 'oval' },
    { x: 14.2,  z: 0.20,  w: 2.25, d: 1.85, op: 0.34, y: 0.009, shape: 'oval' },
    // 5 处基底核心微交互法坛/万向节晶柱/时流仪/星盘凝望台/记忆残响星碑基座
    { x: -3.2,  z: 0.90,  w: 2.25, d: 2.25, op: 0.48, y: 0.010, shape: 'oval' },
    { x: 3.4,   z: 0.90,  w: 2.25, d: 2.25, op: 0.48, y: 0.010, shape: 'oval' },
    { x: 9.2,   z: -0.90, w: 2.10, d: 2.10, op: 0.44, y: 0.010, shape: 'oval' },
    { x: -8.6,  z: 1.60,  w: 2.35, d: 2.35, op: 0.42, y: 0.009, shape: 'oval' },
    { x: -9.4,  z: -1.10, w: 1.85, d: 1.50, op: 0.46, y: 0.010, shape: 'rect', ry: 0.35 },
  ];

  const contactShadows = [];
  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    shadowGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 三、每帧动态联动 update(dt, elapsed, env) 与 100% 可逆释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const duskF = env.duskFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 替换后的高精折光棱晶簇缓转、呼吸与折射闪耀（严控 emissiveIntensity <= 0.72 防过曝死白）
    const prismGlow = Math.min(0.72, 0.42 + nightF * 0.16 + duskF * 0.08 + flash * 0.14);
    mats.icePrism.emissiveIntensity = prismGlow;
    mats.icePrismSub.emissiveIntensity = Math.min(0.62, prismGlow * 0.78);

    for (let i = 0; i < replacedPrisms.length; i++) {
      const rp = replacedPrisms[i];
      rp.prism.group.position.y = rp.baseY + Math.sin(safeEl * 1.15 + rp.phase) * 0.16;
      rp.prism.group.rotation.y = safeEl * 0.38 * rp.spinDir + rp.phase;
      rp.prism.ring.rotation.z = -safeEl * 0.65 * rp.spinDir + rp.phase;
      if (rp.prism.glintMat && rp.prism.glintSp) {
        const tw = 0.78 + 0.22 * Math.sin(safeEl * 2.6 + rp.phase);
        rp.prism.glintMat.opacity = Math.min(0.56, (0.20 + nightF * 0.12 + flash * 0.20) * tw);
        const sc = rp.prism.baseScale * (1.20 + 0.12 * tw);
        rp.prism.glintSp.scale.set(sc, sc * 1.32, 1);
      }
    }

    // 2. 接触阴影随昼夜亮度微调
    const shadowScale = 0.80 + 0.20 * Math.max(sunF, duskF * 0.6);
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    // 100% 可逆还原被隐藏的基底 8 枚低模前景浮晶
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      try {
        if (hiddenPlaceholders[i].obj) {
          hiddenPlaceholders[i].obj.visible = hiddenPlaceholders[i].prevVisible;
        }
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
    if (group.parent) group.parent.remove(group);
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
 * js/world3d/layers/dream_duel_arena/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 秘境 · 梦境虚拟决斗场 — 英雄级细致物品景与原著微交互层（Props Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放、DOM 无环境兜底）：
 *   1. R5 英雄级物品景：
 *      ① 悬浮法杖陈列柱群（x=-5.85, z=-3.65 主柱 + 左右辅柱）：
 *         32 段雕花雪瓷立柱 + 柱顶香槟金凹槽托杯与双层聚能金环 + 3 支原著多部件法杖模型
 *         （「极北圣晶杖」「晦轮杖」「冰晶演武杖」），控曝晶核与呼吸悬浮；
 *      ② 圣殿哥特星穹谱录鎏金星镜碑（x=+5.95, z=-3.75）：
 *         32 段雕花卷足雪瓷基座 + 实心 depthWrite 哥特尖拱镜体 + 1024×1536 高清四象限星象战绩图腾；
 *      ③ 星瓷观战茶案与魔导战术手札（x=+6.95, z=+4.15）：
 *         雕花雪瓷白+香槟金三脚洛可可茶几 + 细化银茶具 + 簇绒皇家蓝丝绒圆软垫雕花圆凳；
 *      ④ 4 盏对称雪瓷白+香槟金冰晶浮光灯柱（零黑铁复古街灯、零新增 PointLight，错开记忆碑 >= 4.9m）。
 *   2. R6 次级微细节（全底配双层接触 AO 阴影，远离魔杖展台 >= 3.85m）：
 *      4 尊 32 段雕花雪瓷高脚宝瓶 + 纯 3D 冰晶霜雪百合花簇、4 套差异化纹章/下摆/垂褶皇家立旗、
 *      外缘微光星霜晶屑（中央星雪镜面 100% 澄澈，所有 FloorMarker 出生点默认 100% 隐藏）。
 *   3. R7/R8 联动与 3 处原著感 [E] 微交互（严格位于 walkBounds 内，距全部既有出口与交互 >= 3.1m）：
 *      - dream_staff_gallery (-5.85, -1.85)
 *      - dream_duel_chronicle_mirror (+5.95, -1.95)
 *      - dream_tactical_tea_table (+6.45, +1.65)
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
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function safeMarblePbr(worldTex) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return null;
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    return worldTex.pbrMaps('marble');
  } catch (_) {
    return null;
  }
}

/**
 * 程序化古典彩绘星镜贴图（1024×1536 超清竖向哥特尖拱构图）：
 *   高对比度西幻古典纹章学与天体星象战绩图腾——顶部八芒霜星徽印、中央圆形四象限宿敌纹章星盘
 *   （绯金火凤剑 / 翠青疾风翼 / 圣银双羽星轮 / 极寒六棱冰枪）、外圈 72 刻度星历环与底部古典月相纪元铭文。
 */
function createDuelChronicleTexture(THREE, tracker, H) {
  const logicalW = 512;
  const logicalH = 768;
  const scale = 2;
  const canvas = makeSafeCanvas(logicalW * scale, logicalH * scale);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(scale, scale);
  const w = logicalW;
  const h = logicalH;
  const cx = w * 0.5;

  // 1. 深邃蓝宝石星海镜面底色（由拱顶星辉渐变至深海靛蓝）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102454');
  bg.addColorStop(0.32, '#132d6e');
  bg.addColorStop(0.68, '#0d1e4c');
  bg.addColorStop(1.0, '#091434');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和星云釉彩与镜面月华微光
  const upperMist = ctx.createRadialGradient(cx, 175, 16, cx, 175, 220);
  upperMist.addColorStop(0.0, 'rgba(125, 211, 252, 0.30)');
  upperMist.addColorStop(0.5, 'rgba(22, 88, 235, 0.16)');
  upperMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = upperMist;
  ctx.fillRect(0, 0, w, h);

  const roseMist = ctx.createRadialGradient(cx, 412, 24, cx, 412, 225);
  roseMist.addColorStop(0.0, 'rgba(229, 193, 107, 0.22)');
  roseMist.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
  roseMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = roseMist;
  ctx.fillRect(0, 0, w, h);

  // 细腻星辰光点与纤细星座连丝
  let s = 2713;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 86; i++) {
    const sx = 28 + rnd() * (w - 56);
    const sy = 36 + rnd() * (h - 72);
    const sr = rnd() > 0.86 ? 2.2 : 1.0 + rnd() * 0.8;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(244, 215, 142, 0.78)' : 'rgba(232, 244, 255, 0.70)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 沿哥特尖拱剪影绘制双层鎏金与冰银卷草描边
  function strokeLancetOutline(inset, strokeStyle, lineWidth) {
    const lx = inset;
    const rx = w - inset;
    const by = h - inset;
    const sy = h * 0.36;
    const topY = inset + 12;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(lx, by);
    ctx.lineTo(lx, sy);
    ctx.quadraticCurveTo(lx + 10, topY + (sy - topY) * 0.34, cx, topY);
    ctx.quadraticCurveTo(rx - 10, topY + (sy - topY) * 0.34, rx, sy);
    ctx.lineTo(rx, by);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  strokeLancetOutline(18, 'rgba(244, 215, 142, 0.90)', 4.0);
  strokeLancetOutline(30, 'rgba(125, 211, 252, 0.56)', 1.8);

  // 3. 尖拱上部：维斯特利亚八芒霜星圣徽与鎏金月桂星环
  const crestY = 178;
  ctx.save();
  ctx.translate(cx, crestY);
  // 外双层星盘金环 + 24 放射细芒
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.84)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 50 : 57;
    const r1 = i % 3 === 0 ? 74 : 66;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(244, 215, 142, 0.85)' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // 精致八芒雪星雕刻
  const starGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
  starGrad.addColorStop(0.0, '#f4fbff');
  starGrad.addColorStop(0.55, '#bae6fd');
  starGrad.addColorStop(1.0, '#e5c16b');
  ctx.fillStyle = starGrad;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 48 : 34) : 13;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.92)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 上方古典纤细新月冠弧
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -82, 20, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  // 4. 中央核心：古典四象限纹章玫瑰星盘（零方框！纯圆形星盘与雕刻十字象限）
  const roseY = 420;
  const roseR = 166;
  ctx.save();
  ctx.translate(cx, roseY);

  // 深蓝琉璃底圆 + 多层同心天体仪金环
  const dialFill = ctx.createRadialGradient(0, 0, 14, 0, 0, roseR);
  dialFill.addColorStop(0.0, 'rgba(24, 56, 128, 0.72)');
  dialFill.addColorStop(0.65, 'rgba(13, 30, 74, 0.82)');
  dialFill.addColorStop(1.0, 'rgba(8, 18, 46, 0.92)');
  ctx.fillStyle = dialFill;
  ctx.beginPath();
  ctx.arc(0, 0, roseR, 0, Math.PI * 2);
  ctx.fill();

  [roseR, roseR - 12, roseR - 22, 46].forEach((rr, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(244, 215, 142, 0.88)' : 'rgba(125, 211, 252, 0.56)';
    ctx.lineWidth = idx === 0 ? 3.2 : idx === 3 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 36 等分古典星盘刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMaj = i % 9 === 0;
    const r0 = isMaj ? roseR - 22 : roseR - 12;
    ctx.strokeStyle = isMaj ? 'rgba(244, 215, 142, 0.95)' : 'rgba(186, 230, 253, 0.50)';
    ctx.lineWidth = isMaj ? 2.6 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * roseR, Math.sin(a) * roseR);
    ctx.stroke();
  }

  // 古典鎏金十字星轴（温柔分割四象限纹章）
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-roseR + 18, 0); ctx.lineTo(roseR - 18, 0);
  ctx.moveTo(0, -roseR + 18); ctx.lineTo(0, roseR - 18);
  ctx.stroke();

  // 对角细星芒辅助线
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 1.2;
  const diag = (roseR - 26) * 0.707;
  ctx.beginPath();
  ctx.moveTo(-diag, -diag); ctx.lineTo(diag, diag);
  ctx.moveTo(diag, -diag); ctx.lineTo(-diag, diag);
  ctx.stroke();

  // --- 第一象限（左上 · 贝阿特丽丝：绯金火凤与皇家双剑纹章） ---
  ctx.save();
  ctx.translate(-70, -68);
  const q1Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q1Glow.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
  q1Glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = q1Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  // 交叉细剑与绯金凰羽弧
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, 26); ctx.lineTo(26, -26);
  ctx.moveTo(-19, 10); ctx.lineTo(-10, 19);
  ctx.moveTo(26, 26); ctx.lineTo(-26, -26);
  ctx.moveTo(19, 10); ctx.lineTo(10, 19);
  ctx.stroke();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, -2, 22, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.quadraticCurveTo(0, -34, 16, -8);
  ctx.stroke();
  ctx.restore();

  // --- 第二象限（右上 · 爱丽丝：翠青疾风螺旋与羽翼纹章） ---
  ctx.save();
  ctx.translate(70, -68);
  const q2Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q2Glow.addColorStop(0, 'rgba(52, 211, 153, 0.32)');
  q2Glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = q2Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.4;
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    ctx.beginPath();
    ctx.moveTo(-24 + wIdx * 5, 18 - wIdx * 7);
    ctx.quadraticCurveTo(-2, -26 + wIdx * 6, 28 - wIdx * 3, -16 + wIdx * 10);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(2, 4, 14, 0, Math.PI * 1.55);
  ctx.stroke();
  ctx.restore();

  // --- 第三象限（左下 · 诺艾儿：圣银双翼光羽与星辰圣环） ---
  ctx.save();
  ctx.translate(-70, 68);
  const q3Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q3Glow.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
  q3Glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = q3Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -14, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.2;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 4, 4);
    ctx.quadraticCurveTo(sgn * 28, -14, sgn * 30, 14);
    ctx.moveTo(sgn * 4, 10);
    ctx.quadraticCurveTo(sgn * 22, 0, sgn * 22, 22);
    ctx.stroke();
  }
  ctx.restore();

  // --- 第四象限（右下 · 艾诺：极寒六棱霜星与双寒枪纹章） ---
  ctx.save();
  ctx.translate(70, 68);
  const q4Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q4Glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  q4Glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = q4Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const rx = Math.cos(a) * 16;
    const ry = Math.sin(a) * 16;
    if (k === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.stroke();
  ctx.restore();

  // 中心剑与雪晶交汇小纹章
  ctx.fillStyle = '#0e2252';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4d78e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#eef8ff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 22 : 8;
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. 下部古典月相盈亏星轨弧与古典罗马序数（I · II · III · IV）
  const footY = 666;
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 150, Math.PI * 1.22, Math.PI * 1.78);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 134, Math.PI * 1.24, Math.PI * 1.76);
  ctx.stroke();

  // 五相月轮雕饰
  const phases = [-110, -56, 0, 56, 110];
  phases.forEach((dx, idx) => {
    const py = footY - 12 + Math.abs(dx) * 0.14;
    const rad = idx === 2 ? 12 : 8.5;
    ctx.strokeStyle = 'rgba(244, 215, 142, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + dx, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    if (idx === 2) {
      ctx.fillStyle = 'rgba(244, 215, 142, 0.85)';
      ctx.fill();
    } else if (idx === 1 || idx === 3) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + dx, py, rad * 0.72, idx === 1 ? Math.PI * 0.5 : -Math.PI * 0.5, idx === 1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.fill();
    }
  });

  // 下部《原神》枫丹风鎏金异世界花体星历题铭（零拉丁字母与罗马数字）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 712, 340, {
      size: 18,
      color: 'rgba(244, 215, 142, 0.94)',
      accentColor: '#7dd3fc',
      align: 'center',
      seed: 5301,
      density: 0.78,
      withFlourish: true,
      glowColor: 'rgba(125, 211, 252, 0.42)',
    });
  } else {
    ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 138, 712);
    ctx.lineTo(cx + 138, 712);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  return createCanvasTex(THREE, tracker, canvas);
}

/** 微型战术羊皮纸批注贴图（整齐叠放观战茶案桌面，零地面散纸） */
function createParchmentNoteTexture(THREE, tracker) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(212, 175, 92, 0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // 皇家蓝手绘星霜法阵草图与细密手写线
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.62)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 108, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.moveTo(128, 108);
    ctx.lineTo(128 + Math.cos(a) * 42, 108 + Math.sin(a) * 42);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 58, 138, 0.45)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    const y = 182 + row * 19;
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(row === 5 ? 168 : 222, y);
    ctx.stroke();
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建三支轮廓鲜明的原著多部件法杖模型（加粗雕花主杆与标志性杖首，清晰可辨）：
 *   'polar'   — 极北圣晶杖（雪银雕杖 + 粗实双弯金银弧爪 + 极北六棱圣晶核 + 晶翼）
 *   'umbral'  — 晦轮杖（深邃蓝金转轴 + 醒目香槟金晦轮大环 + 皇家蓝弦月 + 8 道金针 + 暮金星核）
 *   'sparring'— 冰晶演武杖（皇家蓝雪瓷演武杖 + 四瓣鎏金护萼 + 硕长八面寒晶枪首）
 */
function buildCanonicalStaffModel(THREE, tracker, mats, kind) {
  const root = new THREE.Group();

  // 加粗车削雕花法杖主杆（LatheGeometry 16 段光滑流线 + 握柄浮雕）
  const shaftProfile = [
    new THREE.Vector2(0.005, -0.88),
    new THREE.Vector2(0.044, -0.78),
    new THREE.Vector2(0.028, -0.64),
    new THREE.Vector2(0.032, -0.10),
    new THREE.Vector2(0.040, 0.06),
    new THREE.Vector2(0.030, 0.20),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.058, 0.68),
    new THREE.Vector2(0.038, 0.76),
  ];
  const shaftGeo = tracker.geo(new THREE.LatheGeometry(shaftProfile, 16));
  const shaftMat = kind === 'umbral' ? mats.midnightMetal : kind === 'sparring' ? mats.royalBlueLacquer : mats.silverPorcelain;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  root.add(shaft);

  // 握柄香槟金装饰箍环与底端冰晶配重锤
  [-0.64, -0.06, 0.18, 0.66].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 3 ? 0.060 : 0.038, 0.011, 8, 20)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  });
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.iceCoreSoft);
  pommel.scale.set(0.84, 1.48, 0.84);
  pommel.position.y = -0.94;
  root.add(pommel);

  let coreMat = null;
  let accentRing = null;

  if (kind === 'polar') {
    // 极北圣晶杖：左右双弯粗实香槟金弧月抱爪 + 双侧切面冰翼 + 硕大六棱极北圣晶
    for (const side of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.72, 0),
        new THREE.Vector3(side * 0.19, 0.84, 0),
        new THREE.Vector3(side * 0.26, 1.12, 0),
        new THREE.Vector3(side * 0.11, 1.36, 0),
      ]);
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 18, 0.024, 10, false)), mats.gold);
      root.add(prong);

      const iceBlade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.34, 6)), mats.icePrism);
      iceBlade.position.set(side * 0.25, 1.04, 0);
      iceBlade.rotation.z = -side * 0.28;
      root.add(iceBlade);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9cdfff,
      emissive: new THREE.Color(0x289ce8),
      emissiveIntensity: 0.64,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.24),
      new THREE.Vector2(0.132, -0.03),
      new THREE.Vector2(0.108, 0.14),
      new THREE.Vector2(0.004, 0.30),
    ], 6)), coreMat);
    core.position.y = 1.08;
    root.add(core);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 32)), mats.gold);
    accentRing.position.y = 1.08;
    accentRing.rotation.set(0.45, 0.2, 0.32);
    root.add(accentRing);
  } else if (kind === 'umbral') {
    // 晦轮杖：厚实醒目香槟金日蚀晦轮 + 深皇家蓝弦月内环 + 8 道放射金针 + 暮金星核
    const outerWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.028, 12, 36)), mats.gold);
    outerWheel.position.y = 1.06;
    const innerCrescent = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 10, 28, Math.PI * 1.48)),
      mats.royalBlueLacquer
    );
    innerCrescent.position.y = 1.06;
    innerCrescent.rotation.z = 0.45;
    root.add(outerWheel, innerCrescent);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.18, 4)), mats.gold);
      spoke.position.set(Math.cos(a) * 0.33, 1.06 + Math.sin(a) * 0.33, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      root.add(spoke);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4dca0,
      emissive: new THREE.Color(0xc89a42),
      emissiveIntensity: 0.64,
      roughness: 0.14,
      metalness: 0.28,
      clearcoat: 1.0,
      flatShading: true,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.102, 0)), coreMat);
    core.position.y = 1.06;
    root.add(core);

    accentRing = outerWheel;
  } else {
    // 冰晶演武杖：四瓣鎏金雕花护萼 + 硕长八面寒晶演武矛尖
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const petal = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.26, 4)), mats.gold);
      petal.position.set(Math.cos(a) * 0.095, 0.84, Math.sin(a) * 0.095);
      petal.rotation.z = -Math.cos(a) * 0.44;
      petal.rotation.x = Math.sin(a) * 0.44;
      root.add(petal);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x98d8ff,
      emissive: new THREE.Color(0x2e7ee8),
      emissiveIntensity: 0.62,
      roughness: 0.09,
      metalness: 0.12,
      clearcoat: 1.0,
      flatShading: true,
      transparent: true,
      opacity: 0.90,
    }));
    const spear = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.112, 0)), coreMat);
    spear.scale.set(0.84, 2.55, 0.84);
    spear.position.y = 1.08;
    root.add(spear);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.014, 8, 24)), mats.gold);
    accentRing.rotation.x = Math.PI * 0.5;
    accentRing.position.y = 0.88;
    root.add(accentRing);
  }

  return { group: root, coreMat, accentRing };
}

/**
 * R5 ①：悬浮法杖陈列柱群（3 座修长八棱凹槽雪瓷立柱 + 香槟金雕花柱箍 + 3 支原著悬浮法杖）
 *        已去除杂乱的双线框悬环，令极北圣晶杖/晦轮杖/演武杖剪影清晰挺拔
 */
function buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const glowTex = worldTex?.glowDisc?.() || null;

  // 修长优雅的 32 段雪瓷大理石古典柱台轮廓 + 柱顶香槟金凹槽托杯与双层聚能金环（消除魔杖底部悬空）
  const colProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.34, 0.09),
    new THREE.Vector2(0.28, 0.17),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.150, 1.12),
    new THREE.Vector2(0.20, 1.22),
    new THREE.Vector2(0.27, 1.32),
    new THREE.Vector2(0.24, 1.37),
    new THREE.Vector2(0.005, 1.38),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 32));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.74, 10));
  const blueCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.174, 0.174, 0.12, 32));
  const baseGoldGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 10, 32));
  const neckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.255, 0.017, 10, 32));

  // 柱顶香槟金凹槽托杯（LatheGeometry 32 段）+ 悬浮聚能双金环
  const socketCupProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.11, 0.05),
    new THREE.Vector2(0.13, 0.12),
    new THREE.Vector2(0.165, 0.20),
    new THREE.Vector2(0.135, 0.21),
    new THREE.Vector2(0.085, 0.11),
    new THREE.Vector2(0.004, 0.08),
  ];
  const socketCupGeo = tracker.geo(new THREE.LatheGeometry(socketCupProfile, 32));
  const socketPetalGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));
  const cradleRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.014, 10, 36));
  const innerFocusRingGeo = tracker.geo(new THREE.TorusGeometry(0.135, 0.011, 8, 32));
  const focusDiscMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const focusDiscGeo = tracker.geo(new THREE.CircleGeometry(0.125, 28));

  const specs = [
    { kind: 'polar',    x: -6.05, z: -3.62, hScale: 1.08, ry: 0.12, haloCol: 0x7dd3fc },
    { kind: 'umbral',   x: -7.50, z: -4.08, hScale: 0.94, ry: 0.34, haloCol: 0xe5c16b },
    { kind: 'sparring', x: -4.72, z: -4.15, hScale: 0.94, ry: -0.14, haloCol: 0x93c5fd },
  ];

  const entries = specs.map((sp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0, sp.z);
    pg.rotation.y = sp.ry;

    // 必配双层接地接触阴影
    pg.add(H.createContactShadowDecal(tracker, {
      w: 1.24,
      d: 1.24,
      opacity: 0.46,
      y: 0.009,
      color: 0x0b1630,
      shape: 'oval',
    }));

    const col = new THREE.Mesh(colGeo, mats.porcelainMarble);
    col.scale.set(1, sp.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    // 8 道纤细竖向柱肋（立体凹槽阴影）
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, mats.porcelainMarble);
      rib.position.set(Math.cos(a) * 0.156, 0.73 * sp.hScale, Math.sin(a) * 0.156);
      rib.scale.set(1, sp.hScale, 1);
      pg.add(rib);
    }

    const blueBelt = new THREE.Mesh(blueCollarGeo, mats.royalBlue);
    blueBelt.position.y = 0.74 * sp.hScale;
    const goldBase = new THREE.Mesh(baseGoldGeo, mats.gold);
    goldBase.rotation.x = Math.PI * 0.5;
    goldBase.position.y = 0.17 * sp.hScale;
    const goldNeck = new THREE.Mesh(neckGoldGeo, mats.gold);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = 1.32 * sp.hScale;
    pg.add(blueBelt, goldBase, goldNeck);

    // 柱顶香槟金凹槽托座（4 瓣雕花托爪 + 凹形金杯 + 双层悬浮聚能金环，彻底承接魔杖底端消除悬空感）
    const topY = 1.38 * sp.hScale;
    const socketCup = new THREE.Mesh(socketCupGeo, mats.gold);
    socketCup.position.y = topY;
    pg.add(socketCup);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const petal = new THREE.Mesh(socketPetalGeo, mats.gold);
      petal.position.set(Math.cos(a) * 0.135, topY + 0.14, Math.sin(a) * 0.135);
      petal.rotation.z = -Math.cos(a) * 0.42;
      petal.rotation.x = Math.sin(a) * 0.42;
      pg.add(petal);
    }

    const cradleRing = new THREE.Mesh(cradleRingGeo, mats.gold);
    cradleRing.rotation.x = Math.PI * 0.5;
    cradleRing.position.y = topY + 0.22;
    const innerFocusRing = new THREE.Mesh(innerFocusRingGeo, mats.gold);
    innerFocusRing.rotation.x = Math.PI * 0.5;
    innerFocusRing.position.y = topY + 0.14;
    const focusDisc = new THREE.Mesh(focusDiscGeo, focusDiscMat);
    focusDisc.rotation.x = -Math.PI * 0.5;
    focusDisc.position.y = topY + 0.145;
    pg.add(cradleRing, innerFocusRing, focusDisc);

    // 悬浮法杖容器（底部晶锤 pommel(-0.94) 精准安坐于凹槽金杯 + 聚能金环正上方 ~0.04m，彻底告别悬空）
    const hoverBaseY = topY + 1.04;
    const hoverRig = new THREE.Group();
    hoverRig.position.y = hoverBaseY;

    const staff = buildCanonicalStaffModel(THREE, tracker, mats, sp.kind);
    staff.group.rotation.z = 0.06 * (idx === 1 ? 1 : idx === 2 ? -1 : 0.35);
    hoverRig.add(staff.group);

    let haloMat = null;
    let haloSp = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.haloCol,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      haloSp = new THREE.Sprite(haloMat);
      haloSp.position.y = 0.65;
      haloSp.scale.set(1.30, 1.65, 1);
      hoverRig.add(haloSp);
    }

    pg.add(hoverRig);
    root.add(pg);

    return {
      spec: sp,
      hoverRig,
      hoverBaseY,
      staff,
      cradleRing,
      innerFocusRing,
      haloMat,
      haloSp,
      phase: idx * 1.85,
      focusBoost: 0,
    };
  });

  let activeFocus = -1;

  return {
    group: root,
    focusStaff(idx) {
      activeFocus = idx % entries.length;
      entries[activeFocus].focusBoost = 1.0;
    },
    update(dt, elapsed, env) {
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const flash = (env && env.lightningFlash) || 0;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.focusBoost > 0) e.focusBoost = Math.max(0, e.focusBoost - dt * 0.42);
        const boost = e.focusBoost;
        const spinGain = 1.0 + boost * 2.2;

        e.hoverRig.position.y = e.hoverBaseY + Math.sin(elapsed * 1.65 + e.phase) * 0.035 + boost * 0.14;
        e.staff.group.rotation.y = elapsed * 0.56 * spinGain + e.phase;
        if (e.staff.accentRing) {
          e.staff.accentRing.rotation.z = -elapsed * 0.85 * spinGain + e.phase;
        }
        e.cradleRing.rotation.z = elapsed * 0.52 * spinGain + e.phase;
        if (e.innerFocusRing) {
          e.innerFocusRing.rotation.z = -elapsed * 0.78 * spinGain + e.phase;
        }

        if (e.staff.coreMat) {
          e.staff.coreMat.emissiveIntensity = Math.min(0.84, 0.58 + nightF * 0.10 + boost * 0.14 + flash * 0.08);
        }
        if (e.haloMat && e.haloSp) {
          const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.2 + e.phase);
          e.haloMat.opacity = Math.min(0.46, (0.18 + nightF * 0.08 + boost * 0.18) * breath);
          const hs = 1.24 + boost * 0.42;
          e.haloSp.scale.set(hs, hs * 1.28, 1);
        }
      }
    },
  };
}

/**
 * R5 ②：圣殿哥特星穹谱录鎏金星镜碑（竖构图哥特尖拱雕塑石框 + 鎏金窗棂花饰 + 古典四象限星盘星镜）
 *        彻底替代旧矩形电视框 UI 看板，纯古典哥特高魔雕像质感
 */
function buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'duel_chronicle_mirror_stand';

  // 双层强化接地接触 AO 阴影（外层柔和宽影 + 内层深邃核心影）
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.38,
    d: 1.66,
    opacity: 0.38,
    y: 0.008,
    color: 0x08132b,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.04,
    opacity: 0.56,
    y: 0.010,
    color: 0x050c20,
    shape: 'oval',
  }));

  // 1. 阶梯切角哥特雪瓷方台基 + 皇家蓝凹嵌浮雕板 + 锐利香槟金线脚 + 4 支贴角雕花鎏金卷涡支脚（告别圆钝鼓胖压扁圆柱！）
  function makeChamferPlinthGeo(w, d, h, bevel = 0.025) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const c = Math.min(w, d) * 0.16;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + c, -hd);
    sh.lineTo(hw - c, -hd);
    sh.lineTo(hw, -hd + c);
    sh.lineTo(hw, hd - c);
    sh.lineTo(hw - c, hd);
    sh.lineTo(-hw + c, hd);
    sh.lineTo(-hw, hd - c);
    sh.lineTo(-hw, -hd + c);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    return g;
  }

  const plinthA = new THREE.Mesh(makeChamferPlinthGeo(1.88, 1.08, 0.13, 0.020), mats.porcelainMarble);
  plinthA.position.y = 0.02;
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;

  const plinthFootGold = new THREE.Mesh(makeChamferPlinthGeo(1.92, 1.12, 0.024, 0.008), mats.gold);
  plinthFootGold.position.y = 0.008;

  const plinthBlue = new THREE.Mesh(makeChamferPlinthGeo(1.64, 0.90, 0.08, 0.012), mats.royalBlue);
  plinthBlue.position.y = 0.17;

  const plinthB = new THREE.Mesh(makeChamferPlinthGeo(1.52, 0.78, 0.52, 0.018), mats.porcelainMarble);
  plinthB.position.y = 0.27;
  plinthB.castShadow = true;
  plinthB.receiveShadow = true;

  // 台座正面与背面镶嵌皇家蓝深槽镜板 + 香槟金纤细镶框
  for (const sz of [-1, 1]) {
    const panelBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.34, 0.04)), mats.royalBlue);
    panelBlue.position.set(0, 0.54, sz * 0.402);
    const panelGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.40, 0.022)), mats.gold);
    panelGold.position.set(0, 0.54, sz * 0.396);
    root.add(panelGold, panelBlue);
  }

  const plinthTopCap = new THREE.Mesh(makeChamferPlinthGeo(1.68, 0.92, 0.075, 0.016), mats.porcelainMarble);
  plinthTopCap.position.y = 0.805;

  const plinthGold = new THREE.Mesh(makeChamferPlinthGeo(1.72, 0.96, 0.022, 0.008), mats.gold);
  plinthGold.position.y = 0.892;

  // 四角雕花香槟金卷涡支脚（精准贴合切角方台边角接地，勾勒典雅贵族台座轮廓）
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const footCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.68, 0.74, sz * 0.34),
        new THREE.Vector3(sx * 0.84, 0.46, sz * 0.44),
        new THREE.Vector3(sx * 0.94, 0.14, sz * 0.50),
        new THREE.Vector3(sx * 0.93, 0.035, sz * 0.49),
      ]);
      const footScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 18, 0.022, 10, false)), mats.gold);
      const footBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 10)), mats.gold);
      footBall.position.set(sx * 0.93, 0.036, sz * 0.49);
      root.add(footScroll, footBall);
    }
  }

  root.add(plinthA, plinthBlue, plinthB, plinthTopCap, plinthGold, plinthFootGold);

  // 2. 竖向哥特尖拱雕塑框体（3D 倒角 ExtrudeGeometry 雪瓷拱壁 + 内圈鎏金线脚）
  const baseArchY = 0.90;
  const innerHW = 0.56;
  const outerHW = 0.72;
  const springH = 1.38;
  const innerApex = 2.12;
  const outerApex = 2.34;

  const frameShape = new THREE.Shape();
  frameShape.moveTo(-outerHW, 0);
  frameShape.lineTo(-outerHW, springH);
  frameShape.quadraticCurveTo(-outerHW, springH + (outerApex - springH) * 0.62, 0, outerApex);
  frameShape.quadraticCurveTo(outerHW, springH + (outerApex - springH) * 0.62, outerHW, springH);
  frameShape.lineTo(outerHW, 0);
  frameShape.lineTo(innerHW, 0);
  frameShape.lineTo(innerHW, springH);
  frameShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  frameShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, -innerHW, springH);
  frameShape.lineTo(-innerHW, 0);
  frameShape.closePath();

  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  frameGeo.translate(0, 0, -0.11);
  const frameMesh = new THREE.Mesh(frameGeo, mats.porcelainMarble);
  frameMesh.position.y = baseArchY;
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  root.add(frameMesh);

  // 拱壁两侧纤细哥特附柱与香槟金小尖塔
  const sideColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, springH + 0.16, 12));
  const sidePinGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.36, 8));
  [-outerHW - 0.04, outerHW + 0.04].forEach((sx) => {
    const col = new THREE.Mesh(sideColGeo, mats.porcelainMarble);
    col.position.set(sx, baseArchY + (springH + 0.16) * 0.5, 0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)), mats.gold);
    cap.rotation.x = Math.PI * 0.5;
    cap.position.set(sx, baseArchY + springH + 0.16, 0.02);
    const pin = new THREE.Mesh(sidePinGeo, mats.gold);
    pin.position.set(sx, baseArchY + springH + 0.36, 0.02);
    root.add(col, cap, pin);
  });

  // 内层鎏金哥特尖拱曲线描边 + 拱顶三叶草玫瑰花格窗棂（TubeGeometry 曲线雕塑）
  for (const sgn of [-1, 1]) {
    const archCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW, baseArchY + 0.04, 0.095),
      new THREE.Vector3(sgn * innerHW, baseArchY + springH + (innerApex - springH) * 0.60, 0.095),
      new THREE.Vector3(0, baseArchY + innerApex, 0.095)
    );
    const goldRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 22, 0.024, 8, false)), mats.gold);
    root.add(goldRib);

    // 拱顶内侧双弧鎏金哥特窗花翼
    const cuspCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW * 0.92, baseArchY + springH + 0.04, 0.092),
      new THREE.Vector3(sgn * innerHW * 0.42, baseArchY + springH + 0.36, 0.092),
      new THREE.Vector3(0, baseArchY + springH + 0.22, 0.092)
    );
    const cuspMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cuspCurve, 14, 0.015, 6, false)), mats.gold);
    root.add(cuspMesh);
  }

  // 拱顶锁石 + 雕塑鎏金八芒星冠顶饰
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 8, 24)), mats.gold);
  apexRing.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  const apexStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), mats.icePrism);
  apexStar.scale.set(0.80, 1.55, 0.80);
  apexStar.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  root.add(apexRing, apexStar);

  // 3. 竖向尖拱星镜镜面（实心 depthWrite: true 背板与高清战绩图腾镜面，100% 深度遮挡杜绝后方粒子穿透）
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-innerHW, 0);
  mirrorShape.lineTo(-innerHW, springH);
  mirrorShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  mirrorShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, innerHW, springH);
  mirrorShape.lineTo(innerHW, 0);
  mirrorShape.closePath();

  const backGeo = tracker.geo(new THREE.ExtrudeGeometry(mirrorShape, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 24,
  }));
  backGeo.translate(0, 0, -0.14);
  const backMesh = new THREE.Mesh(backGeo, mats.midnightMetal);
  backMesh.position.y = baseArchY;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  root.add(backMesh);

  const faceGeo = tracker.geo(new THREE.ShapeGeometry(mirrorShape, 28));
  const fPos = faceGeo.attributes.position;
  const fUv = faceGeo.attributes.uv;
  for (let i = 0; i < fPos.count; i++) {
    fUv.setXY(i, (fPos.getX(i) + innerHW) / (innerHW * 2), fPos.getY(i) / innerApex);
  }
  fUv.needsUpdate = true;

  const chronicleTex = createDuelChronicleTexture(THREE, tracker, H);
  let faceMat = null;
  if (chronicleTex) {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chronicleTex,
      emissiveMap: chronicleTex,
      emissive: new THREE.Color(0xc2e2ff),
      emissiveIntensity: 0.38,
      roughness: 0.20,
      metalness: 0.16,
      transparent: false,
      depthWrite: true,
      depthTest: true,
    }));
  } else {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c6b,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.22,
      transparent: false,
      depthWrite: true,
      depthTest: true,
    }));
  }
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.name = 'duel_chronicle_mirror_face';
  faceMesh.position.set(0, baseArchY, 0.045);
  root.add(faceMesh);

  // 4. 前侧半月雕花星瓷托台与悬浮冰晶录笔
  const ledge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.56, 0.44, 0.08, 20, 1, false, -Math.PI * 0.5, Math.PI)),
    mats.porcelainMarble
  );
  ledge.position.set(0, 0.90, 0.08);
  const ledgeGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.55, 0.018, 8, 24, Math.PI)),
    mats.gold
  );
  ledgeGold.rotation.x = Math.PI * 0.5;
  ledgeGold.position.set(0, 0.94, 0.08);
  const stylus = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), mats.icePrism);
  stylus.scale.set(0.62, 2.05, 0.62);
  stylus.position.set(0.32, 1.16, 0.28);
  root.add(ledge, ledgeGold, stylus);

  const glowTex = worldTex?.glowDisc?.() || null;
  let auraMat = null;
  if (glowTex) {
    auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 2.08, 0.22);
    aura.scale.set(1.65, 2.15, 1);
    root.add(aura);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      if (inspectPulse > 0) inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.20;
      if (faceMat) {
        faceMat.emissiveIntensity = 0.20 + nightBoost + inspectPulse * 0.48;
      }
      apexStar.rotation.y = elapsed * 0.85;
      stylus.position.y = 1.16 + Math.sin(elapsed * 2.4) * 0.042 + inspectPulse * 0.12;
      stylus.rotation.y = elapsed * (1.1 + inspectPulse * 4.2);
      if (auraMat) {
        auraMat.opacity = Math.min(0.58, 0.12 + nightBoost * 0.22 + inspectPulse * 0.36);
      }
    },
  };
}

/**
 * R5 ③：星瓷观战茶案、伴生鼓凳、下午茶具（H.createTeaServiceSet）与魔导战术手札（H.createDetailedBookstack）
 *        战术批注羊皮纸整齐收拢于茶案桌面，零地面散纸
 */
function buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'noble_tea_table_and_stool';

  // 桌底双层接触 AO 阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.22,
    d: 1.62,
    opacity: 0.38,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.02,
    opacity: 0.54,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段雕花雪瓷柱脚 + 洛可可香槟金三脚贵族卷足 + 金球垫脚 + 三向雕花金环撑
  const legProfile = [
    new THREE.Vector2(0.005, 0.02),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.18, 0.12),
    new THREE.Vector2(0.10, 0.20),
    new THREE.Vector2(0.145, 0.34),
    new THREE.Vector2(0.095, 0.48),
    new THREE.Vector2(0.140, 0.58),
    new THREE.Vector2(0.22, 0.68),
    new THREE.Vector2(0.005, 0.70),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(legProfile, 32)), mats.porcelainMarble);
  stem.castShadow = true;
  const stemGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.146, 0.015, 10, 32)), mats.gold);
  stemGoldWaist.rotation.x = Math.PI * 0.5;
  stemGoldWaist.position.y = 0.34;
  const stemBlueRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.014, 10, 32)), mats.royalBlue);
  stemBlueRing.rotation.x = Math.PI * 0.5;
  stemBlueRing.position.y = 0.48;
  const tripodRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.014, 8, 32)), mats.gold);
  tripodRing.rotation.x = Math.PI * 0.5;
  tripodRing.position.y = 0.20;
  root.add(stem, stemGoldWaist, stemBlueRing, tripodRing);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // 洛可可 S 形雕花香槟金三脚主腿
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.12, 0.56, s * 0.12),
      new THREE.Vector3(c * 0.24, 0.38, s * 0.24),
      new THREE.Vector3(c * 0.31, 0.20, s * 0.31),
      new THREE.Vector3(c * 0.46, 0.08, s * 0.46),
      new THREE.Vector3(c * 0.49, 0.03, s * 0.49),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 18, 0.024, 10, false)), mats.gold);
    const footOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 14, 10)), mats.gold);
    footOrb.position.set(c * 0.49, 0.034, s * 0.49);
    // 桌面下优雅雕花金托涡臂
    const underCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.14, 0.58, s * 0.14),
      new THREE.Vector3(c * 0.36, 0.65, s * 0.36),
      new THREE.Vector3(c * 0.58, 0.68, s * 0.44),
    ]);
    const underBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(underCurve, 12, 0.015, 8, false)), mats.gold);
    root.add(strut, footOrb, underBrace);
  }

  // 48 段光滑椭圆雪瓷桌面 + 皇家蓝釉裙边 + 双层香槟金雕花包边
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.78, 0.74, 0.068, 48)), mats.porcelainMarble);
  tableTop.scale.set(1.18, 1.0, 0.82);
  tableTop.position.y = 0.726;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.020, 12, 48)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.scale.set(1.18, 0.82, 1.0);
  rimGold.position.y = 0.752;

  const rimGoldLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.014, 10, 48)), mats.gold);
  rimGoldLow.rotation.x = Math.PI * 0.5;
  rimGoldLow.scale.set(1.18, 0.82, 1.0);
  rimGoldLow.position.y = 0.662;

  const apronBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.72, 0.70, 0.050, 40)), mats.royalBlue);
  apronBlue.scale.set(1.18, 1.0, 0.82);
  apronBlue.position.y = 0.685;
  root.add(tableTop, rimGold, rimGoldLow, apronBlue);

  const surfaceY = 0.760;

  // 桌左：贵族雪瓷下午茶具（后撤至 (-0.26, surfaceY, -0.06)）+ 细化雕花银茶具配件（前移至 (-0.22, surfaceY+0.008, 0.39) 彻底分离边沿零互切！）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    cups: 2,
    includeStand: true,
    laceDoily: true,
    withSteam: true,
  });
  teaSet.position.set(-0.26, surfaceY, -0.06);
  teaSet.rotation.y = 0.18;
  root.add(teaSet);

  const silverTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.15, 0.012, 28)), mats.silverPorcelain);
  silverTray.scale.set(1.35, 1.0, 0.85);
  silverTray.position.set(-0.22, surfaceY + 0.008, 0.39);
  const silverTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.006, 8, 28)), mats.gold);
  silverTrayRim.rotation.x = Math.PI * 0.5;
  silverTrayRim.scale.set(1.35, 0.85, 1.0);
  silverTrayRim.position.set(-0.22, surfaceY + 0.015, 0.39);
  const sugarBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.054, 0.038),
    new THREE.Vector2(0.044, 0.072),
    new THREE.Vector2(0.026, 0.094),
    new THREE.Vector2(0.003, 0.104),
  ], 20)), mats.silverPorcelain);
  sugarBowl.position.set(-0.28, surfaceY + 0.014, 0.39);
  const sugarFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 10, 8)), mats.gold);
  sugarFinial.position.set(-0.28, surfaceY + 0.125, 0.39);
  const creamer = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.040, 0.036),
    new THREE.Vector2(0.030, 0.076),
    new THREE.Vector2(0.034, 0.088),
  ], 18)), mats.silverPorcelain);
  creamer.position.set(-0.14, surfaceY + 0.014, 0.38);
  const spoonStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 8)), mats.gold);
  spoonStem.rotation.z = Math.PI * 0.5;
  spoonStem.rotation.y = 0.25;
  spoonStem.position.set(-0.20, surfaceY + 0.018, 0.46);
  root.add(silverTray, silverTrayRim, sugarBowl, sugarFinial, creamer, spoonStem);

  // 桌右：精装魔导战术手札与摊开批注（H.createDetailedBookstack）
  const tacticsStack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 73,
    withShadow: true,
  });
  tacticsStack.position.set(0.30, surfaceY, -0.05);
  tacticsStack.rotation.y = -0.42;
  root.add(tacticsStack);

  // 整齐叠放于茶案桌面的战术羊皮纸批注散页（压在寒晶镇纸之下，绝不散落镜面地板）
  const noteTex = createParchmentNoteTexture(THREE, tracker);
  const noteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf6ea,
    ...(noteTex ? { map: noteTex } : {}),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const noteGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30));
  noteGeo.rotateX(-Math.PI * 0.5);
  const tableNotes = [
    { x: 0.48, y: surfaceY + 0.004, z: 0.14, ry: 0.24 },
    { x: 0.50, y: surfaceY + 0.008, z: 0.13, ry: -0.14 },
    { x: 0.52, y: surfaceY + 0.012, z: 0.12, ry: 0.08 },
  ];
  for (let i = 0; i < tableNotes.length; i++) {
    const tn = tableNotes[i];
    const sheet = new THREE.Mesh(noteGeo, noteMat);
    sheet.position.set(tn.x, tn.y, tn.z);
    sheet.rotation.y = tn.ry;
    root.add(sheet);
  }

  // 寒晶镇纸与微光符印（交互响应主体，压在桌面羊皮手札上，控曝 <= 0.72）
  const weightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa6e0ff,
    emissive: new THREE.Color(0x289ce8),
    emissiveIntensity: 0.56,
    roughness: 0.09,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.054, 0)), weightMat);
  paperweight.scale.set(0.95, 1.35, 0.95);
  paperweight.position.set(0.51, surfaceY + 0.088, 0.12);
  root.add(paperweight);

  const glowTex = worldTex?.glowDisc?.() || null;
  let noteGlintMat = null;
  let noteGlint = null;
  if (glowTex) {
    noteGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    noteGlint = new THREE.Sprite(noteGlintMat);
    noteGlint.position.set(0.50, surfaceY + 0.19, 0.12);
    noteGlint.scale.set(0.46, 0.46, 1);
    root.add(noteGlint);
  }

  // 旁侧 32 段精致软垫雕花圆凳（雪瓷雕花凳身 + 8 道香槟金浮雕肋 + 饱满簇绒皇家蓝丝绒圆垫 + 金滚边流苏 + 双层接触影）
  const stool = new THREE.Group();
  stool.position.set(1.04, 0, 0.32);
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.92,
    d: 0.92,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.58,
    d: 0.58,
    opacity: 0.54,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));
  const stoolProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.042),
    new THREE.Vector2(0.18, 0.105),
    new THREE.Vector2(0.245, 0.205),
    new THREE.Vector2(0.235, 0.295),
    new THREE.Vector2(0.21, 0.355),
    new THREE.Vector2(0.23, 0.372),
    new THREE.Vector2(0.004, 0.372),
  ];
  const stoolBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stoolProfile, 32)), mats.porcelainMarble);
  stoolBody.castShadow = true;
  stoolBody.receiveShadow = true;
  const stoolBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.232, 0.013, 8, 32)), mats.gold);
  stoolBaseGold.rotation.x = Math.PI * 0.5;
  stoolBaseGold.position.y = 0.028;
  const stoolGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.232, 0.014, 10, 32)), mats.gold);
  stoolGoldTop.rotation.x = Math.PI * 0.5;
  stoolGoldTop.position.y = 0.368;
  const stoolGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.246, 0.010, 8, 32)), mats.gold);
  stoolGoldTrim.rotation.x = Math.PI * 0.5;
  stoolGoldTrim.position.y = 0.412;

  // 蓬松弧面饱满皇家蓝丝绒圆软垫 + 中央香槟金簇绒扣（座顶严格校准至 0.460m，与 0.76m 茶案及 1.65m 主角比例严丝合缝）
  const cushionProfile = [
    new THREE.Vector2(0.004, 0.370),
    new THREE.Vector2(0.242, 0.374),
    new THREE.Vector2(0.254, 0.405),
    new THREE.Vector2(0.238, 0.436),
    new THREE.Vector2(0.165, 0.456),
    new THREE.Vector2(0.052, 0.460),
    new THREE.Vector2(0.004, 0.448),
  ];
  const cushion = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cushionProfile, 32)), mats.royalBlue);
  cushion.castShadow = true;
  const tuftButton = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 12, 10)), mats.gold);
  tuftButton.scale.set(1.0, 0.55, 1.0);
  tuftButton.position.y = 0.454;

  // 凳身 8 道香槟金竖向雕花浮肋
  const stoolRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(stoolRibGeo, mats.gold);
    rib.position.set(Math.cos(a) * 0.238, 0.20, Math.sin(a) * 0.238);
    stool.add(rib);
  }
  stool.add(stoolBody, stoolBaseGold, stoolGoldTop, stoolGoldTrim, cushion, tuftButton);
  root.add(stool);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      teaSet.update(elapsed);
      tacticsStack.update(elapsed);

      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.12;

      paperweight.position.y = surfaceY + 0.088 + lift * 0.14 + Math.sin(elapsed * 2.2) * 0.012;
      paperweight.rotation.y = elapsed * (0.95 + lift * 3.8);
      weightMat.emissiveIntensity = Math.min(0.84, 0.52 + nightBoost + lift * 0.20);

      if (noteGlintMat && noteGlint) {
        noteGlintMat.opacity = Math.min(0.56, 0.16 + nightBoost * 0.24 + lift * 0.28);
        const sc = 0.46 + lift * 0.38 + 0.04 * Math.sin(elapsed * 3.0);
        noteGlint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * R5 ④：雪瓷白 + 香槟金冰晶浮光灯柱（彻底替代跨场景违和黑铁复古街灯，严禁新增 PointLight）
 *        32 段雕花雪瓷灯柱 + 皇家蓝釉带 + 闭合焊接香槟金灯笼弧爪 + 深蓝冰青切面浮光棱晶灯芯
 */
function buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.15, idx = 0 } = {}) {
  const root = new THREE.Group();
  root.name = `starfrost_crystal_lamp_${idx}`;

  // 双层扎实接地接触 AO 阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.56,
    d: 1.56,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.96,
    opacity: 0.52,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段雕花雪瓷灯柱基座与收腰修长雪瓷柱身
  const h = Math.max(2.4, height);
  const shaftProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.42, 0.09),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.115, 0.72),
    new THREE.Vector2(0.145, 0.80),
    new THREE.Vector2(0.102, 0.92),
    new THREE.Vector2(0.088, h * 0.62),
    new THREE.Vector2(0.118, h * 0.66),
    new THREE.Vector2(0.082, h * 0.70),
    new THREE.Vector2(0.076, h - 0.26),
    new THREE.Vector2(0.155, h - 0.12),
    new THREE.Vector2(0.235, h - 0.02),
    new THREE.Vector2(0.20, h + 0.04),
    new THREE.Vector2(0.005, h + 0.04),
  ];
  const column = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shaftProfile, 32)), mats.porcelainMarble);
  column.castShadow = true;
  column.receiveShadow = true;

  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.39, 0.08, 32)), mats.royalBlue);
  plinthBlue.position.y = 0.16;
  const waistBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.122, 0.122, 0.08, 32)), mats.royalBlue);
  waistBlue.position.y = h * 0.66;
  root.add(column, plinthBlue, waistBlue);

  // 多道香槟金车削柱箍与 4 道雪瓷柱身鎏金纵肋
  [
    [0.28, 0.285, 0.020],
    [0.80, 0.148, 0.016],
    [h * 0.66, 0.126, 0.015],
    [h + 0.02, 0.238, 0.020],
  ].forEach(([ry, r, tube]) => {
    const gRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tube, 10, 32)), mats.gold);
    gRing.rotation.x = Math.PI * 0.5;
    gRing.position.y = ry;
    root.add(gRing);
  });

  const fluteGoldGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.010, h - 1.25, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(fluteGoldGeo, mats.gold);
    rib.position.set(Math.cos(a) * 0.095, 0.92 + (h - 1.25) * 0.5, Math.sin(a) * 0.095);
    root.add(rib);
  }

  // 顶部闭合焊接香槟金浮光灯笼笼架（下托环 -> 4 根弧爪 -> 顶冠金环 + 顶尖，100% 闭环零断管）
  const topCrownY = h + 0.72;
  const topCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.016, 10, 32)), mats.gold);
  topCrownRing.rotation.x = Math.PI * 0.5;
  topCrownRing.position.y = topCrownY;
  const topFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 8)), mats.gold);
  topFinial.position.y = topCrownY + 0.14;
  root.add(topCrownRing, topFinial);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cageCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.22, h + 0.02, sa * 0.22),
      new THREE.Vector3(ca * 0.29, h + 0.26, sa * 0.29),
      new THREE.Vector3(ca * 0.27, h + 0.54, sa * 0.27),
      new THREE.Vector3(ca * 0.18, topCrownY, sa * 0.18),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cageCurve, 16, 0.014, 8, false)), mats.gold);
    root.add(strut);
  }

  // 浮光灯笼内部：深蓝 -> 冰晶青切面浮光棱晶灯芯（emissiveIntensity <= 0.72 防过曝烧白）+ 旋转金环
  const anchorY = h + 0.38;
  const rig = new THREE.Group();
  rig.position.y = anchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x92d8ff,
    emissive: new THREE.Color(0x289ae8),
    emissiveIntensity: 0.60,
    roughness: 0.09,
    metalness: 0.10,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.22),
    new THREE.Vector2(0.115, -0.04),
    new THREE.Vector2(0.105, 0.08),
    new THREE.Vector2(0.004, 0.24),
  ], 6)), crystalMat);
  const orbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.012, 8, 28)), mats.gold);
  orbit.rotation.x = Math.PI * 0.38;
  rig.add(crystal, orbit);

  const glowTex = worldTex?.glowDisc?.() || null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.38, 1.38, 1);
    rig.add(halo);
  }
  root.add(rig);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 2.1 + idx * 1.4);

      rig.position.y = anchorY + Math.sin(elapsed * 2.1 + idx * 1.1) * 0.032;
      crystal.rotation.y = elapsed * 0.90 + idx;
      orbit.rotation.z = -elapsed * 0.78 + idx;
      orbit.rotation.y = elapsed * 0.52;
      crystalMat.emissiveIntensity = Math.min(0.72, (0.52 + nightF * 0.12 + duskF * 0.06) * breath + flash * 0.08);
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.42, (0.20 + nightF * 0.12 + duskF * 0.06) * breath);
        const hs = 1.30 + nightF * 0.18 + 0.06 * breath;
        halo.scale.set(hs, hs, 1);
      }
    },
  };
}

/**
 * R6：雕花高足雪瓷霜雪百合宝瓶（32 段古典高足花瓶 + 皇家蓝釉带 + 双弯鎏金卷耳 + 纯 3D 冰晶霜雪百合花簇）
 *     彻底移除低模灰泥球花盆（不再使用 H.createLayeredFoliageCluster）
 */
function buildFrostBloomPlanter(THREE, tracker, H, mats, { seed = 1 } = {}) {
  const root = new THREE.Group();
  root.name = `frost_lily_urn_${seed}`;

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.34,
    d: 1.34,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.84,
    d: 0.84,
    opacity: 0.50,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  // 32 段古典高足雕花雪瓷宝瓶轮廓（高 0.82m）
  const urnProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.32, 0.065),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.135, 0.24),
    new THREE.Vector2(0.16, 0.33),
    new THREE.Vector2(0.29, 0.45),
    new THREE.Vector2(0.39, 0.57),
    new THREE.Vector2(0.36, 0.68),
    new THREE.Vector2(0.44, 0.77),
    new THREE.Vector2(0.40, 0.82),
    new THREE.Vector2(0.33, 0.77),
    new THREE.Vector2(0.005, 0.68),
  ];
  const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 32)), mats.porcelainMarble);
  urn.castShadow = true;
  urn.receiveShadow = true;

  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.017, 10, 32)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.065;

  const waistBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.395, 0.375, 0.09, 32)), mats.royalBlue);
  waistBlue.position.y = 0.58;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.422, 0.020, 10, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 0.79;

  // 瓶口纯净冰晶碎雪衬底（替代灰泥土球）
  const frostBed = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)), mats.iceCoreSoft);
  frostBed.scale.set(1.0, 0.32, 1.0);
  frostBed.position.y = 0.70;

  root.add(urn, footGold, waistBlue, rimGold, frostBed);

  // 左右对称古典鎏金卷草花瓶耳
  for (const sgn of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.35, 0.48, 0),
      new THREE.Vector3(sgn * 0.50, 0.55, 0),
      new THREE.Vector3(sgn * 0.49, 0.70, 0),
      new THREE.Vector3(sgn * 0.38, 0.74, 0),
    ]);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 16, 0.017, 10, false)), mats.gold);
    root.add(ear);
  }

  // 优雅银冰弯曲细长百合叶（8 枚舒展弯弧叶，通透冰青银蓝质感，告别圆球灰泥团）
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8cc8f2,
    emissive: new THREE.Color(0x1e5ea8),
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.055, 0.16, 0.028, 0.34);
  leafShape.quadraticCurveTo(0, 0.46, 0, 0.49);
  leafShape.quadraticCurveTo(0, 0.46, -0.028, 0.34);
  leafShape.quadraticCurveTo(-0.055, 0.16, 0, 0);
  const leafGeo = tracker.geo(new THREE.ShapeGeometry(leafShape, 8));
  // 为叶片赋予自然下垂弧度
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const ly = lPos.getY(i);
    const t = ly / 0.49;
    lPos.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.06 + t * t * 0.14);
  }
  lPos.needsUpdate = true;
  leafGeo.computeVertexNormals();

  const leavesGroup = new THREE.Group();
  leavesGroup.position.y = 0.74;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + seed * 0.42;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(a) * 0.12, 0.0, Math.sin(a) * 0.12);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = 0.52 + (i % 3) * 0.18;
    const lsc = 0.84 + (i % 3) * 0.16;
    leaf.scale.set(lsc, lsc, lsc);
    leavesGroup.add(leaf);
  }
  root.add(leavesGroup);

  // 6 朵立体雕琢冰晶霜雪百合花簇（纤细弯弧花茎 + 6 瓣弯曲百合冰瓷花冠 + 香槟金花蕊）
  const lilyPetalShape = new THREE.Shape();
  lilyPetalShape.moveTo(0, 0);
  lilyPetalShape.quadraticCurveTo(0.056, 0.08, 0.036, 0.18);
  lilyPetalShape.quadraticCurveTo(0, 0.25, 0, 0.27);
  lilyPetalShape.quadraticCurveTo(0, 0.25, -0.036, 0.18);
  lilyPetalShape.quadraticCurveTo(-0.056, 0.08, 0, 0);
  const lilyPetalGeo = tracker.geo(new THREE.ShapeGeometry(lilyPetalShape, 8));
  const lpPos = lilyPetalGeo.attributes.position;
  for (let i = 0; i < lpPos.count; i++) {
    const py = lpPos.getY(i);
    const t = py / 0.27;
    lpPos.setZ(i, t * t * 0.10);
  }
  lpPos.needsUpdate = true;
  lilyPetalGeo.computeVertexNormals();

  const stamenStemGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.10, 6));
  const antherGeo = tracker.geo(new THREE.OctahedronGeometry(0.015, 0));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9cd4f5,
    roughness: 0.34,
    metalness: 0.16,
  }));

  const lilySpecs = [
    { x: 0.0,   y: 1.24, z: 0.0,   tiltX: 0.06,  tiltZ: 0.04,  sc: 1.12 },
    { x: 0.22,  y: 1.12, z: 0.12,  tiltX: 0.28,  tiltZ: -0.34, sc: 0.94 },
    { x: -0.22, y: 1.10, z: 0.14,  tiltX: 0.30,  tiltZ: 0.36,  sc: 0.92 },
    { x: 0.16,  y: 1.08, z: -0.20, tiltX: -0.32, tiltZ: -0.28, sc: 0.90 },
    { x: -0.18, y: 1.11, z: -0.18, tiltX: -0.28, tiltZ: 0.30,  sc: 0.92 },
    { x: 0.02,  y: 1.02, z: 0.25,  tiltX: 0.42,  tiltZ: 0.02,  sc: 0.84 },
  ];
  const blooms = [];
  for (let b = 0; b < lilySpecs.length; b++) {
    const ls = lilySpecs[b];
    // 弯曲花茎连接瓶口与花蒂
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ls.x * 0.25, 0.72, ls.z * 0.25),
      new THREE.Vector3(ls.x * 0.65, 0.72 + (ls.y - 0.72) * 0.55, ls.z * 0.65),
      new THREE.Vector3(ls.x, ls.y, ls.z),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.011, 6, false)), stemMat);
    root.add(stemMesh);

    const bg = new THREE.Group();
    bg.position.set(ls.x, ls.y, ls.z);
    bg.rotation.set(ls.tiltX, seed * 0.7 + b * 1.1, ls.tiltZ);
    bg.scale.setScalar(ls.sc);

    // 六瓣交错立体冰瓷霜雪百合花冠
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const pWrap = new THREE.Group();
      pWrap.rotation.y = a;
      const pet = new THREE.Mesh(lilyPetalGeo, p % 2 === 0 ? mats.frostPetalWhite : mats.frostPetalCyan);
      pet.rotation.x = p % 2 === 0 ? 0.62 : 0.82;
      pWrap.add(pet);
      bg.add(pWrap);
    }
    // 3 根纤细香槟金花蕊与冰晶露珠
    for (let s = 0; s < 3; s++) {
      const sa = (s / 3) * Math.PI * 2;
      const st = new THREE.Mesh(stamenStemGeo, mats.gold);
      st.position.set(Math.cos(sa) * 0.018, 0.055, Math.sin(sa) * 0.018);
      st.rotation.set(Math.sin(sa) * 0.22, 0, -Math.cos(sa) * 0.22);
      const an = new THREE.Mesh(antherGeo, mats.gold);
      an.position.set(Math.cos(sa) * 0.032, 0.105, Math.sin(sa) * 0.032);
      bg.add(st, an);
    }
    root.add(bg);
    blooms.push({ group: bg, baseRx: ls.tiltX, baseRz: ls.tiltZ, phase: seed + b * 1.15 });
  }

  return {
    group: root,
    update(elapsed) {
      leavesGroup.rotation.y = Math.sin(elapsed * 0.75 + seed) * 0.035;
      for (let i = 0; i < blooms.length; i++) {
        const bl = blooms[i];
        bl.group.rotation.x = bl.baseRx + Math.sin(elapsed * 1.25 + bl.phase) * 0.04;
        bl.group.rotation.z = bl.baseRz + Math.cos(elapsed * 1.05 + bl.phase) * 0.04;
      }
    },
  };
}

/**
 * R6：阿斯拉与维斯特利亚差异化纹章立旗（32 段雪瓷旗座 + 香槟金立杆 + 差异化纹章/下摆/垂褶 + 双层强化接地影）
 */
function buildStandingRoyalBanner(THREE, tracker, H, mats, {
  phase = 0,
  textureKey = 'banner_asra_ice',
  width = 0.76,
  height = 1.48,
  hemStyle = 'pointed',
  pleats = 3,
  foldDepth = 0.054,
  swayMult = 1.0,
} = {}) {
  const root = new THREE.Group();

  // 双层强化接地 AO 阴影，彻底消除旗座悬浮感
  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.36,
    y: 0.008,
    color: 0x09142c,
    shape: 'oval',
  }));
  root.add(H.createContactShadowDecal(tracker, {
    w: 0.70,
    d: 0.70,
    opacity: 0.56,
    y: 0.010,
    color: 0x050c1e,
    shape: 'oval',
  }));

  const footProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.07),
    new THREE.Vector2(0.20, 0.14),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.045, 0.31),
  ];
  const foot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(footProfile, 32)), mats.porcelainMarble);
  foot.castShadow = true;
  foot.receiveShadow = true;
  const footBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.235, 0.055, 32)), mats.royalBlue);
  footBlue.position.y = 0.095;
  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.015, 10, 32)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.145;
  // 香槟金与雪银立杆（融入雪瓷金蓝圣殿审美）
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 2.58, 16)), mats.silverPorcelain);
  pole.position.y = 1.44;
  const poleGoldMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 8, 16)), mats.gold);
  poleGoldMid.rotation.x = Math.PI * 0.5;
  poleGoldMid.position.y = 1.25;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.078, 0)), mats.gold);
  finial.scale.set(0.85, 1.55, 0.85);
  finial.position.y = 2.82;
  root.add(foot, footBlue, footGold, pole, poleGoldMid, finial);

  const banner = typeof H.createHeraldicBannerMesh === 'function'
    ? H.createHeraldicBannerMesh(tracker, {
        textureKey,
        width,
        height,
        hemStyle: 'straight',
        pleats,
        foldDepth,
        withRod: true,
        withFringe: false,
        withBrackets: true,
        goldColor: 0xe5c16b,
        anchor: 'top',
      })
    : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width,
        height,
        primaryColor: '#1658eb',
        accentColor: '#e5c16b',
        emblem: 'crystal',
        pleats,
        foldDepth,
        swallowtail: false,
        fringe: true,
        withRod: true,
        anchor: 'top',
      });
  if (banner.clothMat && banner.artTex) {
    banner.clothMat.emissiveMap = banner.artTex;
    banner.clothMat.emissive = new THREE.Color(0xdbeafe);
    banner.clothMat.emissiveIntensity = 0.14;
  }
  banner.position.set(0, 2.60, 0.06);
  root.add(banner);

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      banner.sway(elapsed * swayMult + phase, (0.45 + wind * 1.35) * swayMult);
    },
  };
}

/* ============================================================================
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const marblePbr = safeMarblePbr(worldTex);

  // 严格统一色彩语言：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 均衡香槟金 (#f4d78e)
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f8ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.012,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.34,
      metalness: 0.05,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    silverPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.26,
      metalness: 0.44,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.34,
      metalness: 0.20,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.16,
    })),
    royalBlueLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a56e0,
      roughness: 0.26,
      metalness: 0.38,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    midnightMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f3666,
      roughness: 0.34,
      metalness: 0.56,
      emissive: new THREE.Color(0x0f1f44),
      emissiveIntensity: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.56,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    iceCoreSoft: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.52,
      roughness: 0.14,
    })),
    frostPetalWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.40,
      roughness: 0.24,
      metalness: 0.04,
    })),
    frostPetalCyan: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4f1ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.46,
      roughness: 0.18,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 1. R5 ① 悬浮法杖陈列柱群（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）
  // ==========================================================================
  const staffTrio = buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats);
  group.add(staffTrio.group);

  // ==========================================================================
  // 2. R5 ② 圣殿哥特星穹谱录鎏金星镜碑（东后翼对称落位 x=+5.95, z=-3.75）
  // ==========================================================================
  const mirrorStand = buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats);
  mirrorStand.group.position.set(5.95, 0, -3.75);
  mirrorStand.group.rotation.y = -0.26;
  group.add(mirrorStand.group);

  // ==========================================================================
  // 3. R5 ③ 星瓷观战茶案与魔导战术手札（东前观战外缘 x=+6.95, z=+4.15，完整撤出 walkBounds maxZ=+2.9）
  // ==========================================================================
  const teaTable = buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats);
  teaTable.group.position.set(6.95, 0, 4.15);
  teaTable.group.rotation.y = -0.34;
  group.add(teaTable.group);

  // ==========================================================================
  // 4. R5 ④ 4 盏雪瓷白+香槟金冰晶浮光灯柱（零新增 PointLight，全面错开记忆碑 >= 4.9m）
  // ==========================================================================
  const lanternSpecs = [
    { x: -12.4, z: -5.20, height: 3.10 },
    { x: 12.4,  z: -5.20, height: 3.10 },
    { x: -12.8, z: 3.90,  height: 2.90 },
    { x: 12.8,  z: 3.90,  height: 2.90 },
  ];
  const prismLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // 5. R6 次级微细节：4 尊高足雪瓷霜雪百合宝瓶（远离魔杖展台 >= 3.85m 零穿模）+ 4 套差异化纹章立旗
  // ==========================================================================
  const planterCoords = [
    [-9.60, -7.40],
    [9.60,  -7.40],
    [-11.80, 3.50],
    [11.80,  3.50],
  ];
  const planters = planterCoords.map(([px, pz], idx) => {
    const pl = buildFrostBloomPlanter(THREE, tracker, H, mats, { seed: idx + 1 });
    pl.group.position.set(px, 0, pz);
    group.add(pl.group);
    return pl;
  });

  // 4 套完全差异化 GPT 二次元纹章立旗（严格 1:2 比例零拉伸 + 完整流苏下摆 + 差异化垂褶/折深/相位）
  const bannerSpecs = [
    { x: -9.35, z: -5.55, ry: 0.36,  phase: 0.0,  key: 'banner_asra_ice',         w: 0.74, h: 1.48, hemStyle: 'straight', pleats: 3, foldDepth: 0.052, swayMult: 0.92 },
    { x: -4.25, z: -6.95, ry: 0.14,  phase: 1.75, key: 'banner_vesteria_hallway', w: 0.76, h: 1.52, hemStyle: 'straight', pleats: 4, foldDepth: 0.062, swayMult: 1.08 },
    { x: 4.25,  z: -6.95, ry: -0.14, phase: 3.35, key: 'banner_asra_grand',       w: 0.76, h: 1.52, hemStyle: 'straight', pleats: 3, foldDepth: 0.048, swayMult: 0.96 },
    { x: 9.35,  z: -5.55, ry: -0.36, phase: 4.90, key: 'banner_asra_combat',      w: 0.74, h: 1.48, hemStyle: 'straight', pleats: 5, foldDepth: 0.058, swayMult: 1.12 },
  ];
  const royalBanners = bannerSpecs.map((bs) => {
    const b = buildStandingRoyalBanner(THREE, tracker, H, mats, {
      phase: bs.phase,
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
      hemStyle: bs.hemStyle,
      pleats: bs.pleats,
      foldDepth: bs.foldDepth,
      swayMult: bs.swayMult,
    });
    b.group.position.set(bs.x, 0, bs.z);
    b.group.rotation.y = bs.ry;
    group.add(b.group);
    return b;
  });

  // 单批次 InstancedMesh：最外圈边沿 36 枚纤细星霜微晶星屑（中央星雪镜面 100% 澄澈无杂物）
  const FLECK_COUNT = isSoftware ? 18 : 36;
  const fleckGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.24,
  }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, FLECK_COUNT);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const fleckPalette = [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xf4d78e];
  let fSeed = 6151;
  const fRnd = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };
  for (let i = 0; i < FLECK_COUNT; i++) {
    const a = (i / FLECK_COUNT) * Math.PI * 2 + fRnd() * 0.2;
    const rad = 13.8 + fRnd() * 2.4;
    const sc = 0.55 + fRnd() * 0.75;
    tmpDummy.position.set(Math.cos(a) * rad, 0.020 + fRnd() * 0.025, Math.sin(a) * rad);
    tmpDummy.rotation.set(fRnd() * 0.5, fRnd() * Math.PI * 2, fRnd() * 0.5);
    tmpDummy.scale.set(sc * 1.0, sc * 0.36, sc * 0.85);
    tmpDummy.updateMatrix();
    fleckInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(fleckPalette[i % fleckPalette.length]);
    fleckInst.setColorAt(i, tmpCol);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  if (fleckInst.instanceColor) fleckInst.instanceColor.needsUpdate = true;
  group.add(fleckInst);

  // ==========================================================================
  // 6. R7 局部螺旋晶尘流光（法杖陈列柱群 + 星镜碑上空）
  // ==========================================================================
  const staffMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 24 : 48,
    width: 4.0,
    height: 3.2,
    depth: 2.0,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e, 0xbae6fd],
    size: 16,
    opacity: 0.56,
    speed: 0.26,
    seed: 811,
  });
  staffMotes.position.set(-5.85, 2.35, -3.75);
  group.add(staffMotes);

  const mirrorMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 16 : 32,
    width: 2.2,
    height: 2.2,
    depth: 0.8,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e],
    size: 14,
    opacity: 0.42,
    speed: 0.22,
    seed: 827,
  });
  // 严格置于战史镜实心背板后方，配合镜面 depthWrite 杜绝粒子穿透星镜正面
  mirrorMotes.position.set(6.05, 2.45, -4.65);
  group.add(mirrorMotes);

  // ==========================================================================
  // 7. R8 3 处原著感 [E] 微交互（严格在 walkBounds 内，距所有既有出口/交互 >= 3.14m）
  // ==========================================================================
  const staffLore = [
    '极北圣晶杖静静悬在雪瓷立柱之上，杖首冰棱清澈得像冬晨初雪。在梦里握起它时，魔力流转比平日轻快许多，仿佛连增幅后的余韵也柔和了半分。',
    '左侧的晦轮杖泛着沉静的暮金微光。纵使杖名带着日蚀的旧典，落到希尔维亚手中却只余澄澈安稳的魔力回路——不必惊涛骇浪，够护住身边人便好。',
    '右侧的冰晶演武杖还留着阿斯拉结界场上的细微霜痕。从最初笨拙凝出第一颗水球，到能在梦境里从容接下众人的剑与风，原来已经走了这么远。',
  ];

  const chronicleLore = [
    '鎏金哥特星镜上浮着四象限纹章星纹：贝阿特丽丝的火凤剑锋总爱抢先半拍，爱丽丝的疾风步会在第三息绕向身侧——梦里的切磋，倒把她们的小习惯记得一清二楚。',
    '星盘下弧刻着几枚月相与短注：诺艾儿的星辉护壁最怕沉不住气，艾诺学姐的六棱寒枪讲究澄明借力。比起硬碰硬，留一分余地反而看得更真切。',
    '星霜谱录星镜深处尚留半泓空明，像是在等下一次心血来潮的夜半演武。毕竟切磋归切磋，打完这一场，醒来还是得好好睡个懒觉。',
  ];

  const teaTableLore = [
    '雪瓷茶壶里的伯爵红茶还冒着细细热气，三层茶点架摆得一丝不苟。就算身在梦境决斗场，希尔维亚也绝不肯亏待中场歇脚的下午茶。',
    '整齐压在寒晶镇纸下的战术手札画着魔战循环的拍点记号：“一阶盈溢顺手就好，非到紧要关头，不必次次拉满星霜极限——省些魔力，才算悠闲。”',
    '书页一角沾着半片不知何时飘落的霜花，页脚用极小的字写着备忘：“明日醒后记得去花坊看看北极铃兰，再去食堂买布丁。”',
  ];

  let staffIdx = 0;
  let chronicleIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'dream_staff_gallery',
      label: '悬浮法杖陈列柱·极北圣晶杖',
      prompt: '按 [E] 细看悬浮法杖（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）',
      x: -5.85,
      z: -1.85,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        const idx = staffIdx % staffLore.length;
        const pulseCol = idx === 1 ? 0xf4d78e : idx === 2 ? 0x93c5fd : 0x7dd3fc;
        staffTrio.focusStaff(idx);
        sfx('crystal');
        pulse({ color: pulseCol, intensity: 3.4, x: -5.85, y: 2.4, z: -3.65 });
        msg(staffLore[idx], 4800);
        staffIdx++;
      },
    },
    {
      id: 'dream_duel_chronicle_mirror',
      label: '梦境决斗星霜谱录',
      prompt: '按 [E] 翻阅梦境决斗星霜谱录',
      x: 5.95,
      z: -1.95,
      radius: 1.95,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        mirrorStand.triggerInspect();
        sfx('chime');
        pulse({ color: 0x7dd3fc, intensity: 3.2, x: 5.95, y: 2.1, z: -3.75 });
        msg(chronicleLore[chronicleIdx % chronicleLore.length], 4800);
        chronicleIdx++;
      },
    },
    {
      id: 'dream_tactical_tea_table',
      label: '观战茶案上的战术批注',
      prompt: '按 [E] 翻看观战茶案上的战术手札与红茶',
      x: 6.85,
      z: 2.40,
      radius: 2.0,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        teaTable.triggerInspect();
        sfx('paper');
        pulse({ color: 0xf4d78e, intensity: 2.8, x: 6.95, y: 1.25, z: 4.15 });
        msg(teaTableLore[teaIdx % teaTableLore.length], 4800);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面星霜引导符印（默认 100% 隐藏，确保 visibleFloorMarkersAtSpawn === 0）
  const hideMarker = (mk) => {
    if (!mk) return;
    if (mk.group) mk.group.visible = false;
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material?.uniforms?.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0.0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  };
  const markerColors = [0x7dd3fc, 0xf4d78e, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.position.set(item.x, 0, item.z);
    hideMarker(mk);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 8. 每帧联动更新 update(dt, elapsed, env) 与完整释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeEl = elapsed || 0;
    const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
    const flash = (env && env.lightningFlash) || 0;

    staffTrio.update(safeDt, safeEl, env);
    mirrorStand.update(safeDt, safeEl, env);
    teaTable.update(safeDt, safeEl, env);

    for (let i = 0; i < prismLanterns.length; i++) {
      prismLanterns[i].update(safeEl, env);
    }
    for (let i = 0; i < planters.length; i++) {
      planters[i].update(safeEl, env);
    }
    for (let i = 0; i < royalBanners.length; i++) {
      royalBanners[i].update(safeEl, env);
    }

    fleckMat.emissiveIntensity = Math.min(0.72, 0.46 + nightF * 0.14 + 0.06 * Math.sin(safeEl * 2.4) + flash * 0.08);
    staffMotes.update(safeDt, safeEl, env);
    mirrorMotes.update(safeDt, safeEl, env);

    for (let i = 0; i < interactMarkers.length; i++) {
      hideMarker(interactMarkers[i]);
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
