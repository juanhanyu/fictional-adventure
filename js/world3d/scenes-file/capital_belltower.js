(function(global){
'use strict';
/**
 * capital_belltower.js
 * 《转生千金～到了异世界就要悠闲地生活》 Ultra-Detailed HD-2D 3D 场景模块
 * 场景：王都 · 旧钟楼与雨夜暗巷（维多利亚哥特雨夜悬疑美学）
 *
 * 五阶段精雕工艺：
 * 1. 精制：潮湿深邃青石板暗巷、5 栋维多利亚哥特老宅夹道、高耸入雾旧钟楼、前后景多层剪影与精准出口。
 * 2. 再精细化：拱券肋条、檐口线脚、旧书报亭与报纸堆、铸铁消防铁梯、生锈排水铜管、暗巷旧信箱、5 处积水洼与专属 CanvasTexture。
 * 3. 高质量化：PBR 雨湿反光响应、昼夜/雷电/大雾联动、6 盏瓦斯路灯双层雾晕与 3 档调光、自定义 GLSL 镜面暗语水洼与十三响体积光柱。
 * 4. 创意化：旧钟楼深夜十三响、雨洼镜面暗语探测、暗巷墙洞匿名密信、书报亭瓦斯闸门调光、轻叩排水管惊起屋檐雨幕（5 大微交互）。
 * 5. 检查：PointLight <= 7、严格资源追踪与定时器清理、零共享纹理误释放、完整出口与语法自检。
 */

const SCENE_META = {
  id: 'capital_belltower',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 2.75, dist: 16.4, fov: 42, lookY: 3.6, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['旧钟楼深夜十三响', '雨洼镜面暗语探测'],
};

/* ============================================================================
 * 工具函数：确定性伪随机数与专属高精细 CanvasTexture 工厂
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function configureTex(THREE, tex, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 克隆共享 worldTex 纹理以安全设置独立 repeat，并注册到场景 tracker（带可选链与零 NaN 防护）
 */
function cloneTex(THREE, tracker, baseTex, rx = 1, ry = 1, srgb = true) {
  if (!baseTex || typeof baseTex.clone !== 'function') return null;
  const t = baseTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  const safeRx = Number.isFinite(rx) && rx > 0 ? rx : 1;
  const safeRy = Number.isFinite(ry) && ry > 0 ? ry : 1;
  t.repeat.set(safeRx, safeRy);
  if (srgb && 'SRGBColorSpace' in THREE) {
    t.colorSpace = THREE.SRGBColorSpace;
  } else if (!srgb && 'NoColorSpace' in THREE) {
    t.colorSpace = THREE.NoColorSpace;
  }
  t.needsUpdate = true;
  return tracker.tex(t);
}

/**
 * 安全挂装全套 PBR 法线 / 凹凸 / 粗糙度通道（严格可选链、零 NaN、零共享缓存污染）
 */
function attachPbr(THREE, tracker, worldTex, params, kind = 'ashlar', rx = 1, ry = 1, {
  normalStrength = 0.85,
  bumpScale = 0.045,
  useRoughness = true,
} = {}) {
  const pbr = worldTex?.pbrMaps?.(kind);
  const nSrc = pbr?.normalMap ?? worldTex?.normals?.[kind];
  const bSrc = pbr?.bumpMap ?? worldTex?.bumps?.[kind];
  const rSrc = useRoughness ? (pbr?.roughnessMap ?? worldTex?.roughness?.[kind]) : null;
  const nMap = cloneTex(THREE, tracker, nSrc, rx, ry, false);
  const bMap = nMap ? null : cloneTex(THREE, tracker, bSrc, rx, ry, false);
  const rMap = cloneTex(THREE, tracker, rSrc, rx, ry, false);
  const ns = Number.isFinite(normalStrength) ? normalStrength : 0.85;
  if (nMap) {
    params.normalMap = nMap;
    params.normalScale = new THREE.Vector2(ns, ns);
  } else if (bMap) {
    params.bumpMap = bMap;
    params.bumpScale = Number.isFinite(bumpScale) ? bumpScale : 0.045;
  }
  if (rMap && !params.roughnessMap) {
    params.roughnessMap = rMap;
  }
  return params;
}

/**
 * 专属纹理 1：旧钟楼暗金哥特十三刻度钟盘（旧羊皮纸/做旧珐琅暖褐径向暗角 + 顶部檐影压暗，绝不过曝吞字）
 */
function createThirteenClockTexture(THREE, tracker) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 做旧羊皮纸/复古珐琅径向渐变盘面（压低高亮峰值，杜绝 Bloom 烧白）
  const bg = ctx.createRadialGradient(cx, cy + 12, 16, cx, cy, 246);
  bg.addColorStop(0.0, '#d8c292');
  bg.addColorStop(0.42, '#c4a975');
  bg.addColorStop(0.76, '#967848');
  bg.addColorStop(0.92, '#5c4628');
  bg.addColorStop(1.0, '#241b12');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // 中上部石檐柔影压暗（抵消顶光直射，确保 XII / XI / I 清晰锐利绝不发白）
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.clip();
  const topShade = ctx.createLinearGradient(0, 0, 0, sz * 0.58);
  topShade.addColorStop(0.0, 'rgba(18, 14, 10, 0.34)');
  topShade.addColorStop(0.55, 'rgba(26, 20, 14, 0.14)');
  topShade.addColorStop(1.0, 'rgba(26, 20, 14, 0.0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, sz, sz);

  // 岁月雨渍、旧珐琅细斑与做旧羊皮纸纹理
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996;
    const rad = 36 + (i % 9) * 23;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 30, 44, 0.085)' : 'rgba(92, 62, 24, 0.10)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 12 + (i % 6) * 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细微旧珐琅龟裂纹
  ctx.strokeStyle = 'rgba(42, 30, 18, 0.16)';
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 10; k++) {
    const a = k * 0.63 + 0.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.16) * 135,
      cy + Math.sin(a + 0.16) * 135,
      cx + Math.cos(a - 0.08) * 218,
      cy + Math.sin(a - 0.08) * 218
    );
    ctx.stroke();
  }
  ctx.restore();

  // 外圈黑铁哥特环与分钟刻度
  ctx.strokeStyle = '#121826';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#222c40';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI * 0.5;
    const isHour = i % 5 === 0;
    ctx.strokeStyle = isHour ? '#090d16' : 'rgba(18, 24, 38, 0.68)';
    ctx.lineWidth = isHour ? 5.5 : 2.2;
    const r0 = isHour ? 198 : 208;
    const r1 = 224;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 十二枚哥特鎏金菱形时标（零罗马数字/文字，12/3/6/9 点采用加粗双层鎏金星菱）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const isCardinal = i % 3 === 0;
    const tx = cx + Math.cos(a) * 170;
    const ty = cy + Math.sin(a) * 170;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(a + Math.PI * 0.5);
    const rx = isCardinal ? 11 : 7;
    const ry = isCardinal ? 22 : 16;
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.lineTo(rx, 0);
    ctx.lineTo(0, ry);
    ctx.lineTo(-rx, 0);
    ctx.closePath();
    ctx.fillStyle = '#090e18';
    ctx.fill();
    ctx.strokeStyle = isCardinal ? '#d4b05c' : 'rgba(232, 210, 158, 0.55)';
    ctx.lineWidth = isCardinal ? 2.8 : 1.8;
    ctx.stroke();
    if (isCardinal) {
      ctx.fillStyle = '#e5c77a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 隐秘的第十三刻度（位于顶刻度与一时正中间，克制冷冰蓝蚀刻星菱与长刻线，零文字不溢光）
  const a13 = (0.5 / 12) * Math.PI * 2 - Math.PI * 0.5;
  ctx.save();
  ctx.shadowColor = '#0ea5e9';
  ctx.shadowBlur = 4;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(a13) * 188, cy + Math.sin(a13) * 188);
  ctx.lineTo(cx + Math.cos(a13) * 226, cy + Math.sin(a13) * 226);
  ctx.stroke();
  const x13 = cx + Math.cos(a13) * 144;
  const y13 = cy + Math.sin(a13) * 144;
  ctx.translate(x13, y13);
  ctx.rotate(a13 + Math.PI * 0.5);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 13);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 中央哥特星盘玫瑰花纹
  ctx.strokeStyle = '#5c4318';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(92, 67, 24, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
    ctx.stroke();
  }

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b9913c';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 2：雨洼镜面暗语符文贴图（用于核心大水洼 GLSL 与空中全息水光投影；枫丹风古秘探花体铭文，零文字）
 */
function createPuddleCipherTexture(THREE, tracker, H) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);

  // 柔和发光星环底晕
  const rg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 232);
  rg.addColorStop(0, 'rgba(186, 230, 253, 0.35)');
  rg.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
  rg.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, sz, sz);

  ctx.save();
  ctx.shadowColor = '#7dd3fc';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#bae6fd';

  // 双层秘探罗盘圆环
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 188, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 128, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒星霜印几何阵列
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * Math.PI * 2 + k * (Math.PI / 4);
      const px = cx + Math.cos(a) * 184;
      const py = cy + Math.sin(a) * 184;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // 外环十三枚秘探刻度点（第 13 枚星芒特亮）
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 - Math.PI * 0.5;
    const rx = cx + Math.cos(a) * 200;
    const ry = cy + Math.sin(a) * 200;
    ctx.fillStyle = i === 0 ? '#fde68a' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(rx, ry, i === 0 ? 7 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央纯几何冰晶星纹核心 + 提瓦特古秘探发光花体铭文（零文字）
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, cy - 26, 210, {
      size: 22,
      color: '#f0f9ff',
      accentColor: '#fde68a',
      align: 'center',
      seed: 4101,
      density: 0.78,
      withFlourish: true,
      glowColor: '#7dd3fc',
    });
    H.drawFantasyScript(ctx, cx, cy + 16, 186, {
      size: 18,
      color: '#7dd3fc',
      accentColor: '#e0f2fe',
      align: 'center',
      seed: 4117,
      density: 0.74,
      withFlourish: true,
      glowColor: '#38bdf8',
    });
    H.drawFantasyScript(ctx, cx, cy + 54, 152, {
      size: 13,
      color: 'rgba(224,242,254,0.9)',
      accentColor: '#bae6fd',
      align: 'center',
      seed: 4133,
      density: 0.72,
      glowColor: '#7dd3fc',
    });
  } else {
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rad = k % 2 === 0 ? 34 : 13;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}


/**
 * 专属纹理 4：高清晰泛黄《王都夜报》枫丹风异世界花体排印贴图（零文字，调用 H.drawFantasyScript / H.drawFantasyGlyphBlock）
 */
function createNewspaperTexture(THREE, tracker, H) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#d8caa9';
  ctx.fillRect(0, 0, sz, sz);

  // 泛黄潮湿边缘与纸张折叠竖缝
  const rg = ctx.createRadialGradient(256, 256, 70, 256, 256, 330);
  rg.addColorStop(0, 'rgba(252,246,228,0.22)');
  rg.addColorStop(0.72, 'rgba(130,108,76,0.18)');
  rg.addColorStop(1, 'rgba(68,54,36,0.52)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, sz, sz);

  // 顶部双线报头框 + 枫丹风花体报头铭文（零文字）
  ctx.fillStyle = '#1f1b17';
  ctx.fillRect(24, 24, sz - 48, 8);
  ctx.fillRect(24, 36, sz - 48, 2);
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, sz * 0.5, 74, sz - 84, {
      size: 28,
      color: '#1f1b17',
      accentColor: '#7f1d1d',
      align: 'center',
      seed: 4201,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, sz * 0.5, 108, sz - 110, {
      size: 12,
      color: '#3c342b',
      accentColor: '#7f1d1d',
      align: 'center',
      seed: 4207,
      density: 0.72,
    });
  } else {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(sz * 0.5, 78, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1f1b17';
  ctx.fillRect(24, 122, sz - 48, 4);
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, sz * 0.5, 152, sz - 72, {
      size: 18,
      color: '#1f1b17',
      accentColor: '#8b6324',
      align: 'center',
      seed: 4219,
      density: 0.84,
      withFlourish: true,
    });
  }

  // 左侧木刻版画插图（钟楼剪影）
  ctx.fillStyle = '#2d2720';
  ctx.fillRect(28, 178, 210, 152);
  ctx.fillStyle = '#8b7e68';
  ctx.fillRect(36, 186, 194, 136);
  ctx.fillStyle = '#25211c';
  ctx.fillRect(108, 216, 48, 106);
  ctx.beginPath();
  ctx.moveTo(100, 216); ctx.lineTo(132, 190); ctx.lineTo(164, 216); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dfd2b5';
  ctx.beginPath(); ctx.arc(132, 244, 15, 0, Math.PI * 2); ctx.fill();

  // 右栏与下栏：异世界花体报刊排印块（带火漆封章）
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 254, 180, 226, 300, {
      size: 11,
      lineHeight: 21,
      lines: 10,
      color: '#2c261f',
      titleColor: '#1f1b17',
      accentColor: '#7f1d1d',
      seed: 4231,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#3c342b',
      withWaxSeal: true,
      sealColor: '#7f1d1d',
    });
    H.drawFantasyGlyphBlock(ctx, 28, 344, 210, 136, {
      size: 10,
      lineHeight: 19,
      lines: 5,
      color: '#2c261f',
      accentColor: '#7f1d1d',
      seed: 4247,
      withHeader: false,
      withDivider: false,
    });
  } else {
    ctx.fillStyle = '#2c261f';
    for (let row = 0; row < 20; row++) {
      const y = 182 + row * 15;
      if (row < 11) {
        ctx.fillRect(256, y, 224 - ((row * 31) % 36), 5);
      } else {
        ctx.fillRect(28, y, 206 - ((row * 19) % 28), 5);
        ctx.fillRect(256, y, 224 - ((row * 23) % 32), 5);
      }
    }
  }

  // 中央折痕阴影
  const foldG = ctx.createLinearGradient(0, 248, 0, 266);
  foldG.addColorStop(0, 'rgba(30, 22, 14, 0)');
  foldG.addColorStop(0.5, 'rgba(30, 22, 14, 0.24)');
  foldG.addColorStop(1, 'rgba(30, 22, 14, 0)');
  ctx.fillStyle = foldG;
  ctx.fillRect(0, 248, sz, 18);

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 5：煤气路灯 / 壁灯 / 吊灯暖琥珀磨砂灯罩纹理（深暖金→琥珀橙火苗层次 + 顶部烟熏暗角，杜绝死白烧穿）
 */
function createLanternGlassTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 垂直暖琥珀火焰晕染梯度（上下烟熏暗角，中下微暖金核）
  const vg = ctx.createLinearGradient(0, 0, 0, sz);
  vg.addColorStop(0.0, '#4c260c');
  vg.addColorStop(0.22, '#a35116');
  vg.addColorStop(0.52, '#df8f2c');
  vg.addColorStop(0.74, '#f0b854');
  vg.addColorStop(0.90, '#964914');
  vg.addColorStop(1.0, '#3d1f0a');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, sz, sz);

  // 6 面垂直窗格边缘压暗，模拟深锻铁棱条与厚玻璃边缘折光阴影
  const cols = 6;
  const cw = sz / cols;
  for (let i = 0; i < cols; i++) {
    const x0 = i * cw;
    // 每面窗格中心柔和暖金光晕
    const rg = ctx.createRadialGradient(x0 + cw * 0.5, sz * 0.58, 3, x0 + cw * 0.5, sz * 0.56, cw * 0.65);
    rg.addColorStop(0.0, 'rgba(255, 224, 146, 0.55)');
    rg.addColorStop(0.55, 'rgba(232, 138, 42, 0.18)');
    rg.addColorStop(1.0, 'rgba(42, 20, 8, 0.32)');
    ctx.fillStyle = rg;
    ctx.fillRect(x0, 0, cw, sz);

    // 窗格铅条深暗边
    ctx.fillStyle = 'rgba(18, 14, 14, 0.72)';
    ctx.fillRect(x0, 0, 3.5, sz);
  }

  // 磨砂玻璃微粒与细雨痕
  for (let i = 0; i < 110; i++) {
    const gx = (i * 59) % sz;
    const gy = (i * 97) % sz;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 178, 0.09)' : 'rgba(44, 22, 8, 0.10)';
    ctx.fillRect(gx, gy, 3 + (i % 4), 2 + (i % 5));
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 6：5 套差异化建筑二楼内景拱窗贴图（彻底去重，消除复制粘贴感）
 *   0: warm_study   — 暖琥珀书房（对称酒红丝绒拉帘 + 满墙书架 + 台灯）
 *   1: honey_parlor — 柔和蜂蜜金客厅（单侧半拢米纱窗帘 + 绿植盆栽 + 吊灯剪影 + 木方窗格）
 *   2: dim_hearth   — 幽暗壁炉百叶窗（半闭木百叶透出温暖炉火余烬橙光）
 *   3: cold_alchemy — 清冷月蓝占星/炼金窗（星象仪与药瓶剪影 + 细菱形铅条）
 *   4: dark_rain    — 熄灯雨夜暗窗（深靛玻璃微映远处暖灯与斜雨痕）
 */
function createInteriorWindowVariantTextures(THREE, tracker) {
  const variants = ['warm_study', 'honey_parlor', 'dim_hearth', 'cold_alchemy', 'dark_rain'];
  const out = {};
  const w = 256;
  const h = 384;

  for (let v = 0; v < variants.length; v++) {
    const key = variants[v];
    const c = makeCanvas(w, h);
    if (!c) { out[key] = null; continue; }
    const ctx = c.getContext('2d');
    if (!ctx) { out[key] = null; continue; }

    if (key === 'warm_study') {
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.58, 14, w * 0.5, h * 0.54, h * 0.62);
      rg.addColorStop(0.0, '#f8d896');
      rg.addColorStop(0.42, '#d89140');
      rg.addColorStop(0.78, '#7a3e16');
      rg.addColorStop(1.0, '#1f1310');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      // 书架与书脊剪影
      ctx.fillStyle = 'rgba(38, 20, 14, 0.44)';
      for (let sy = 92; sy < 336; sy += 60) {
        ctx.fillRect(28, sy, w - 56, 8);
        for (let bx = 36; bx < w - 44; bx += 14) {
          ctx.fillRect(bx, sy - 24 - ((bx * 7 + sy) % 18), 10, 24 + ((bx * 7 + sy) % 18));
        }
      }
      // 对称深红丝绒拉帘
      ctx.fillStyle = 'rgba(54, 16, 20, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(74, 0); ctx.quadraticCurveTo(36, h * 0.48, 58, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, 0); ctx.lineTo(w - 74, 0); ctx.quadraticCurveTo(w - 36, h * 0.48, w - 58, h); ctx.lineTo(w, h); ctx.closePath();
      ctx.fill();
      // 菱形铅条
      ctx.strokeStyle = 'rgba(18, 22, 34, 0.68)';
      ctx.lineWidth = 3;
      for (let k = -h; k < w + h; k += 46) {
        ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h * 0.52, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k - h * 0.52, h); ctx.stroke();
      }
    } else if (key === 'honey_parlor') {
      const rg = ctx.createRadialGradient(w * 0.58, h * 0.42, 16, w * 0.55, h * 0.5, h * 0.64);
      rg.addColorStop(0.0, '#f4dba4');
      rg.addColorStop(0.40, '#cfa052');
      rg.addColorStop(0.76, '#6e4e24');
      rg.addColorStop(1.0, '#201b16');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      // 室内小型吊灯剪影
      ctx.strokeStyle = 'rgba(32, 22, 14, 0.62)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(w * 0.58, 0); ctx.lineTo(w * 0.58, 112); ctx.stroke();
      ctx.fillStyle = 'rgba(38, 26, 16, 0.66)';
      ctx.beginPath(); ctx.ellipse(w * 0.58, 126, 34, 14, 0, 0, Math.PI * 2); ctx.fill();

      // 右下窗台盆栽剪影
      ctx.fillStyle = 'rgba(24, 34, 28, 0.65)';
      ctx.fillRect(w - 94, h - 78, 48, 44);
      for (let lf = 0; lf < 5; lf++) {
        ctx.beginPath();
        ctx.ellipse(w - 70 + (lf - 2) * 14, h - 98 - (lf % 2) * 14, 10, 26, (lf - 2) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // 左侧不对称半拢半透米金蕾丝纱帘
      ctx.fillStyle = 'rgba(72, 58, 40, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(106, 0); ctx.quadraticCurveTo(64, h * 0.52, 92, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();

      // 经典正交深木窗格
      ctx.strokeStyle = 'rgba(20, 24, 34, 0.74)';
      ctx.lineWidth = 5;
      [w * 0.33, w * 0.67].forEach((mx) => { ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, h); ctx.stroke(); });
      [h * 0.32, h * 0.58, h * 0.82].forEach((my) => { ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(w, my); ctx.stroke(); });
    } else if (key === 'dim_hearth') {
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.74, 12, w * 0.5, h * 0.65, h * 0.65);
      rg.addColorStop(0.0, '#d87834');
      rg.addColorStop(0.45, '#8a3e18');
      rg.addColorStop(0.82, '#341c14');
      rg.addColorStop(1.0, '#141218');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      // 半闭百叶窗暗条（仅底中缝隙透出壁炉余烬橙光）
      ctx.fillStyle = 'rgba(14, 16, 24, 0.72)';
      for (let by = 14; by < h - 20; by += 24) {
        const gap = by > h * 0.52 ? 12 : 16;
        ctx.fillRect(10, by, w - 20, gap);
      }
      ctx.fillStyle = 'rgba(18, 22, 30, 0.82)';
      ctx.fillRect(w * 0.5 - 5, 0, 10, h);
    } else if (key === 'cold_alchemy') {
      const rg = ctx.createRadialGradient(w * 0.45, h * 0.48, 12, w * 0.5, h * 0.5, h * 0.64);
      rg.addColorStop(0.0, '#8cc8ee');
      rg.addColorStop(0.42, '#4176b0');
      rg.addColorStop(0.78, '#1e365c');
      rg.addColorStop(1.0, '#0f182a');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      // 室内星象仪与长颈炼金瓶剪影
      ctx.strokeStyle = 'rgba(14, 24, 42, 0.68)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(w * 0.52, h * 0.48, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(w * 0.52, h * 0.48, 42, 16, 0.45, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(14, 24, 42, 0.68)';
      ctx.fillRect(w * 0.52 - 4, h * 0.48 + 42, 8, 52);
      ctx.fillRect(36, h * 0.72, w - 72, 10);
      // 小菱形密格铅条
      ctx.strokeStyle = 'rgba(12, 18, 30, 0.66)';
      ctx.lineWidth = 2.6;
      for (let k = -h; k < w + h; k += 34) {
        ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h * 0.5, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k - h * 0.5, h); ctx.stroke();
      }
    } else {
      // dark_rain: 熄灯雨夜玻璃，深靛微反光
      const lg = ctx.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0.0, '#131d30');
      lg.addColorStop(0.48, '#1d2d48');
      lg.addColorStop(0.76, '#142036');
      lg.addColorStop(1.0, '#0b1220');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);
      // 远处微弱路灯倒映光晕
      const refl = ctx.createRadialGradient(w * 0.35, h * 0.64, 4, w * 0.35, h * 0.64, 58);
      refl.addColorStop(0.0, 'rgba(218, 162, 86, 0.24)');
      refl.addColorStop(1.0, 'rgba(218, 162, 86, 0)');
      ctx.fillStyle = refl;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(10, 14, 22, 0.76)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, h * 0.48); ctx.lineTo(w, h * 0.48); ctx.stroke();
    }

    // 统一细斜雨痕高光
    ctx.strokeStyle = key === 'cold_alchemy' || key === 'dark_rain'
      ? 'rgba(186, 224, 255, 0.24)'
      : 'rgba(255, 238, 206, 0.18)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const rx = 18 + ((i * 41 + v * 23) % (w - 36));
      const ry = 20 + ((i * 73 + v * 19) % (h - 90));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 34 + (i % 3) * 14); ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    out[key] = tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
  }

  return out;
}

/**
 * 专属纹理 7：温暖旧书报亭/旧书店橱窗贴图（精装皮脊书架 + 暖金台灯 + 报纸陈列 + 湿润木框玻璃）
 */
function createBookshopWindowTexture(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温暖琥珀室内灯火基底（略控峰值避免橱窗中心发白）
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 22, w * 0.5, h * 0.5, w * 0.58);
  bg.addColorStop(0.0, '#f5dea6');
  bg.addColorStop(0.38, '#dc9d4c');
  bg.addColorStop(0.74, '#7c421a');
  bg.addColorStop(1.0, '#1e1310');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 三层橡木旧书架与参差彩色皮面精装书脊
  const spineColors = ['#6e2226', '#1e3a5f', '#274d3b', '#7c4a1e', '#4c2c4f', '#5c3c24', '#8b6930'];
  const shelves = [74, 146, 214];
  for (let s = 0; s < shelves.length; s++) {
    const sy = shelves[s];
    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(14, sy, w - 28, 10);
    ctx.fillStyle = 'rgba(18, 10, 6, 0.35)';
    ctx.fillRect(14, sy + 10, w - 28, 8);

    let bx = 24;
    let idx = s * 19;
    while (bx < w - 34) {
      idx++;
      const bw = 9 + (idx * 7) % 11;
      const bh = 36 + (idx * 13) % 24;
      if (s === 1 && bx > 205 && bx < 296) {
        bx += 20;
        continue;
      }
      ctx.fillStyle = spineColors[idx % spineColors.length];
      ctx.fillRect(bx, sy - bh, bw - 1, bh);
      ctx.fillStyle = 'rgba(246, 212, 126, 0.65)';
      ctx.fillRect(bx + 1, sy - bh + 7, bw - 3, 2);
      ctx.fillRect(bx + 1, sy - 10, bw - 3, 2);
      bx += bw + 1;
    }
  }

  // 中央悬垂黄铜阅读灯罩与柔和暖金光瀑
  const lampGlow = ctx.createRadialGradient(w * 0.5, 118, 6, w * 0.5, 134, 110);
  lampGlow.addColorStop(0.0, 'rgba(255, 232, 174, 0.72)');
  lampGlow.addColorStop(0.38, 'rgba(245, 186, 92, 0.36)');
  lampGlow.addColorStop(1.0, 'rgba(235, 160, 62, 0.0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(120, 40, 272, 200);

  ctx.strokeStyle = '#2b1e16';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, 84); ctx.stroke();
  ctx.fillStyle = '#1e463a';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 32, 102); ctx.lineTo(w * 0.5 - 12, 82);
  ctx.lineTo(w * 0.5 + 12, 82); ctx.lineTo(w * 0.5 + 32, 102);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 深色橡木玻璃窗棂分隔（4 格传统英伦书店橱窗）
  ctx.fillStyle = '#1b2421';
  [0, 128, 256, 384, w - 10].forEach((mx) => ctx.fillRect(mx - 4, 0, 9, h));
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillRect(0, 124, w, 7);

  ctx.strokeStyle = 'rgba(220, 236, 255, 0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 24; i++) {
    const rx = 18 + ((i * 53) % (w - 36));
    const ry = 16 + ((i * 31) % (h - 70));
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 34); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 8：厚重双开拱木门贴图 + 配套竖向木板拼缝法线/凹凸贴图（512×1024 高精实木门板 + 湿润木纹）
 */
function createArchOakDoorTextures(THREE, tracker) {
  const w = 512;
  const h = 1024;
  const c = makeCanvas(w, h);
  const bc = makeCanvas(w, h);
  if (!c || !bc) return { map: null, bumpMap: null };
  const ctx = c.getContext('2d');
  const bctx = bc.getContext('2d');
  if (!ctx || !bctx) return { map: null, bumpMap: null };

  // 深核桃老橡木底色渐变（底部雨浸略潮暗）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#5a3d2b');
  bg.addColorStop(0.62, '#473022');
  bg.addColorStop(0.88, '#302016');
  bg.addColorStop(1.0, '#20150e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#9a9a9a';
  bctx.fillRect(0, 0, w, h);

  // 6 块厚重竖向实木门板 + 深拼缝槽 + 木纹纤维 + 木节
  const plankCount = 6;
  const pw = w / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = i * pw;
    const tone = (i % 2 === 0 ? 12 : -10) + ((i * 7) % 9 - 4);
    ctx.fillStyle = `rgba(${104 + tone}, ${70 + tone}, ${48 + tone}, 0.22)`;
    ctx.fillRect(px + 4, 0, pw - 8, h);

    // 木板微妙弧面凸起（在 bumpMap 中呈现立体厚板）
    const pBump = bctx.createLinearGradient(px, 0, px + pw, 0);
    pBump.addColorStop(0.0, '#181818');
    pBump.addColorStop(0.08, '#b8b8b8');
    pBump.addColorStop(0.50, '#d2d2d2');
    pBump.addColorStop(0.92, '#b4b4b4');
    pBump.addColorStop(1.0, '#181818');
    bctx.fillStyle = pBump;
    bctx.fillRect(px, 0, pw, h);

    // 纵向木纤维与粗糙老木纹
    for (let g = 0; g < 10; g++) {
      const gx = px + 8 + g * ((pw - 16) / 10);
      ctx.strokeStyle = g % 3 === 0 ? 'rgba(20, 12, 7, 0.30)' : 'rgba(130, 94, 64, 0.14)';
      ctx.lineWidth = g % 3 === 0 ? 2.0 : 1.2;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 5, h * 0.34, gx - 5, h * 0.68, gx + 2, h);
      ctx.stroke();

      bctx.strokeStyle = g % 2 === 0 ? 'rgba(60, 60, 60, 0.45)' : 'rgba(235, 235, 235, 0.28)';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      bctx.moveTo(gx, 0);
      bctx.bezierCurveTo(gx + 5, h * 0.34, gx - 5, h * 0.68, gx + 2, h);
      bctx.stroke();
    }
    // 门板深V拼缝阴影与微亮倒角边
    ctx.fillStyle = 'rgba(10, 6, 4, 0.82)';
    ctx.fillRect(px - 2, 0, 6, h);
    ctx.fillStyle = 'rgba(154, 118, 86, 0.22)';
    ctx.fillRect(px + 4, 0, 2.5, h);
  }

  // 中央双开门深缝
  ctx.fillStyle = 'rgba(6, 4, 3, 0.94)';
  ctx.fillRect(w * 0.5 - 5, 0, 10, h);
  bctx.fillStyle = '#050505';
  bctx.fillRect(w * 0.5 - 6, 0, 12, h);

  // 合页、横饰带与门环底部的接触阴影与木钉凹痕
  [h * 0.22, h * 0.48, h * 0.72, h * 0.86].forEach((hy) => {
    const sg = ctx.createLinearGradient(0, hy, 0, hy + 34);
    sg.addColorStop(0, 'rgba(6, 4, 3, 0.62)');
    sg.addColorStop(1, 'rgba(6, 4, 3, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(14, hy, w - 28, 34);
    bctx.fillStyle = '#3a3a3a';
    bctx.fillRect(14, hy - 3, w - 28, 6);
  });
  [w * 0.38, w * 0.62].forEach((kx) => {
    const kg = ctx.createRadialGradient(kx, h * 0.57, 8, kx, h * 0.59, 46);
    kg.addColorStop(0, 'rgba(6, 4, 3, 0.70)');
    kg.addColorStop(1, 'rgba(6, 4, 3, 0)');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(kx, h * 0.58, 46, 0, Math.PI * 2); ctx.fill();
  });

  const mapTex = tracker.tex(configureTex(THREE, new THREE.CanvasTexture(c), { repeat: false, srgb: true }));
  const bumpTex = tracker.tex(configureTex(THREE, new THREE.CanvasTexture(bc), { repeat: false, srgb: false }));
  return { map: mapTex, bumpMap: bumpTex };
}

/**
 * 专属纹理 9：哥特大拱门与石柱精琢错缝切石（Ashlar Cut-Stone）高对比贴图
 * 强化单砖 ±8.5% 随机明暗/冷暖岩色微差、深凹砖缝双层 AO 与粗粝石面矿物颗粒
 */
function createCutStoneArchTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深凹砂浆砖缝底色（比砖面低 ~48% 亮度，强化欧式粗粝深缝 AO）
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, 0, sz, sz);

  const rows = 8;
  const rowH = sz / rows;
  const hash2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = sz / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      const h1 = hash2(r + 3.1, col + 7.7);
      const h2 = hash2(r * 2.3 + 11.4, col * 1.9 + 5.2);
      const h3 = hash2(r * 5.7 + 1.3, col * 3.1 + 9.8);

      // 单砖 ±8.5% 随机明暗与微妙冷暖岩灰分化（冷青岩 / 中性灰岩 / 微暖古灰石）
      const lumMul = 0.915 + h1 * 0.17;
      const warmShift = (h2 - 0.5) * 14;
      const baseR = Math.round(Math.max(48, Math.min(138, (76 + warmShift * 0.7) * lumMul)));
      const baseG = Math.round(Math.max(54, Math.min(144, (84 + warmShift * 0.2) * lumMul)));
      const baseB = Math.round(Math.max(66, Math.min(164, (104 - warmShift * 0.6) * lumMul)));

      const pad = 4;
      const iw = colW - pad * 2;
      const ih = rowH - pad * 2;

      // 砖面微渐变（顶缘受冷月斜光略亮、底缘渐深）
      const grad = ctx.createLinearGradient(bx, by + pad, bx, by + pad + ih);
      grad.addColorStop(0.0, `rgb(${Math.min(168, baseR + 9)}, ${Math.min(176, baseG + 10)}, ${Math.min(194, baseB + 12)})`);
      grad.addColorStop(0.55, `rgb(${baseR}, ${baseG}, ${baseB})`);
      grad.addColorStop(1.0, `rgb(${Math.max(30, baseR - 14)}, ${Math.max(34, baseG - 14)}, ${Math.max(42, baseB - 14)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(bx + pad, by + pad, iw, ih);

      // 砖缘接触 AO 内阴影（强化砖缝立体凹陷感）
      ctx.strokeStyle = 'rgba(10, 15, 24, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.strokeRect(bx + pad + 1.5, by + pad + 1.5, iw - 3, ih - 3);

      // 受光左上磨损倒角亮边 & 背光右下压暗边
      ctx.fillStyle = 'rgba(196, 218, 245, 0.22)';
      ctx.fillRect(bx + pad + 1, by + pad + 1, iw - 2, 3.5);
      ctx.fillRect(bx + pad + 1, by + pad + 1, 2.5, ih - 4);
      ctx.fillStyle = 'rgba(8, 13, 22, 0.48)';
      ctx.fillRect(bx + pad, by + rowH - pad - 4, iw, 4);
      ctx.fillRect(bx + colW - pad - 3, by + pad, 3, ih);

      // 粗粝石面矿物颗粒、凿痕微孔与风化斑点
      for (let p = 0; p < 18; p++) {
        const pn1 = hash2(r * 19 + p, col * 23 + p * 1.7);
        const pn2 = hash2(r * 31 + p * 2.1, col * 13 + p);
        const px = bx + pad + 4 + pn1 * Math.max(6, iw - 10);
        const py = by + pad + 4 + pn2 * Math.max(6, ih - 10);
        const isPit = p % 3 !== 0;
        ctx.fillStyle = isPit ? 'rgba(12, 18, 28, 0.28)' : 'rgba(186, 206, 232, 0.13)';
        ctx.fillRect(px, py, isPit ? (2 + (p % 4)) : (3 + (p % 3)), 2 + (p % 3));
      }
      // 竖向雨水微渍条纹
      if (h3 > 0.52) {
        const sx = bx + pad + 10 + h2 * Math.max(8, iw - 24);
        ctx.fillStyle = 'rgba(12, 18, 30, 0.22)';
        ctx.fillRect(sx, by + pad, 4 + (r % 3), ih);
      }
    }
    // 水平深凹灰缝沟槽与细砂浆颗粒
    ctx.fillStyle = 'rgba(8, 12, 20, 0.86)';
    ctx.fillRect(0, r * rowH - 1, sz, 5.5);
    ctx.fillStyle = 'rgba(42, 52, 68, 0.26)';
    ctx.fillRect(0, r * rowH + 4.5, sz, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: true, rx: 1.5, ry: 2.2, srgb: true }));
}

/**
 * 专属纹理 10：墙基柱墩、石阶与前排路缘石风化错缝青石切块贴图
 * 强化逐砖 ±9% 明暗微差、深凹砖缝 AO、粗粝微孔颗粒、倒角磨损高光与雨夜缝隙青苔
 */
function createWeatheredCutStoneTexture(THREE, tracker, rx = 2.0, ry = 2.0) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深邃砂浆砖缝底衬（深灰蓝黑 AO）
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, sz, sz);

  const rows = 6;
  const rowH = sz / rows;
  const hash2 = (a, b) => {
    const s = Math.sin(a * 149.3 + b * 277.9) * 43758.5453;
    return s - Math.floor(s);
  };

  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const colW = sz / cols;
    const off = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + off;
      const by = r * rowH;
      const h1 = hash2(r + 5.3, col + 11.7);
      const h2 = hash2(r * 3.1 + 1.9, col * 2.7 + 8.3);
      const h3 = hash2(r * 7.3 + 4.1, col * 4.9 + 2.5);

      // 逐砖 ±9% 明度起伏 + 冷青/暖灰岩微偏
      const lumMul = 0.91 + h1 * 0.18;
      const warmTint = (h2 - 0.5) * 16;
      const baseR = Math.round(Math.max(44, Math.min(132, (72 + warmTint * 0.72) * lumMul)));
      const baseG = Math.round(Math.max(50, Math.min(140, (80 + warmTint * 0.22) * lumMul)));
      const baseB = Math.round(Math.max(62, Math.min(158, (98 - warmTint * 0.55) * lumMul)));

      const pad = 5;
      const iw = colW - pad * 2;
      const ih = rowH - pad * 2;

      const bGrad = ctx.createLinearGradient(bx, by + pad, bx, by + pad + ih);
      bGrad.addColorStop(0.0, `rgb(${Math.min(162, baseR + 10)}, ${Math.min(170, baseG + 11)}, ${Math.min(188, baseB + 13)})`);
      bGrad.addColorStop(0.50, `rgb(${baseR}, ${baseG}, ${baseB})`);
      bGrad.addColorStop(1.0, `rgb(${Math.max(26, baseR - 16)}, ${Math.max(32, baseG - 16)}, ${Math.max(40, baseB - 15)})`);
      ctx.fillStyle = bGrad;
      ctx.fillRect(bx + pad, by + pad, iw, ih);

      // 砖块四周接触 AO 渐暗边框
      ctx.strokeStyle = 'rgba(8, 12, 20, 0.46)';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + pad + 1.5, by + pad + 1.5, iw - 3, ih - 3);

      // 切石耐磨倒角受光顶边与深暗底缘阴影
      ctx.fillStyle = 'rgba(192, 214, 242, 0.24)';
      ctx.fillRect(bx + pad + 1, by + pad + 1, iw - 2, 4.5);
      ctx.fillStyle = 'rgba(8, 13, 22, 0.54)';
      ctx.fillRect(bx + pad, by + rowH - pad - 5, iw, 5);

      // 粗粝石面矿物微孔、风化麻点与浅色石英微晶
      for (let p = 0; p < 24; p++) {
        const pn1 = hash2(r * 29 + p * 1.3, col * 37 + p);
        const pn2 = hash2(r * 17 + p * 2.7, col * 23 + p * 1.9);
        const px = bx + pad + 5 + pn1 * Math.max(10, iw - 12);
        const py = by + pad + 5 + pn2 * Math.max(10, ih - 12);
        if (p % 4 === 0) {
          ctx.fillStyle = 'rgba(182, 202, 226, 0.14)';
          ctx.fillRect(px, py, 3 + (p % 4), 2 + (p % 3));
        } else {
          ctx.fillStyle = 'rgba(10, 16, 26, 0.30)';
          ctx.fillRect(px, py, 3 + (p % 5), 2.5 + (p % 4));
        }
      }

      // 细微石面自然风化发丝裂纹
      if (h3 > 0.56) {
        ctx.strokeStyle = 'rgba(12, 18, 28, 0.34)';
        ctx.lineWidth = 1.2;
        const cx0 = bx + pad + 18 + h1 * (iw - 40);
        const cy0 = by + pad + 8;
        ctx.beginPath();
        ctx.moveTo(cx0, cy0);
        ctx.lineTo(cx0 + (h2 - 0.5) * 18, cy0 + ih * 0.42);
        ctx.lineTo(cx0 + (h3 - 0.5) * 26, cy0 + ih * 0.82);
        ctx.stroke();
      }

      // 靠近砖缝与底部的雨夜潮湿青苔暗绿污迹
      if (h2 > 0.40) {
        const mg = ctx.createRadialGradient(bx + colW * 0.45, by + rowH - 6, 4, bx + colW * 0.45, by + rowH - 6, 40);
        mg.addColorStop(0.0, 'rgba(30, 64, 44, 0.52)');
        mg.addColorStop(0.55, 'rgba(22, 46, 36, 0.24)');
        mg.addColorStop(1.0, 'rgba(18, 34, 28, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(bx, by, colW, rowH);
      }
    }
    // 深凹水平砖缝沟槽（双层 AO）
    ctx.fillStyle = 'rgba(7, 11, 18, 0.88)';
    ctx.fillRect(0, r * rowH - 1, sz, 6.5);
    ctx.fillStyle = 'rgba(36, 46, 62, 0.24)';
    ctx.fillRect(0, r * rowH + 5.5, sz, 2.5);
  }

  // 底部湿渍浸暗过渡
  const damp = ctx.createLinearGradient(0, sz * 0.66, 0, sz);
  damp.addColorStop(0.0, 'rgba(12, 22, 20, 0)');
  damp.addColorStop(1.0, 'rgba(14, 26, 22, 0.48)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, sz * 0.66, sz, sz * 0.34);

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: true, rx, ry, srgb: true }));
}

/**
 * 专属纹理 12：水洼密文边缘冷灰浸水旧纸片贴图（微折起伏浸湿边缘 + 洇开墨迹）
 */
function createSoakedPaperTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  // 略微不规则撕裂旧纸轮廓
  ctx.beginPath();
  ctx.moveTo(22, 18);
  ctx.lineTo(230, 24);
  ctx.lineTo(238, 132);
  ctx.lineTo(224, 234);
  ctx.lineTo(136, 226);
  ctx.lineTo(26, 238);
  ctx.lineTo(16, 128);
  ctx.closePath();
  ctx.save();
  ctx.clip();

  // 中央潮灰米白 + 四周冷灰深浸水边缘
  const rg = ctx.createRadialGradient(128, 126, 20, 128, 126, 134);
  rg.addColorStop(0.0, '#b5b2a6');
  rg.addColorStop(0.55, '#868b92');
  rg.addColorStop(0.84, '#505c6b');
  rg.addColorStop(1.0, '#2c3746');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, sz, sz);

  // 洇湿模糊的报纸栏线与星纹残字
  ctx.fillStyle = 'rgba(24, 30, 42, 0.62)';
  ctx.fillRect(42, 46, 168, 8);
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(42, 70 + i * 18, 152 - ((i * 29) % 44), 5);
  }
  ctx.strokeStyle = 'rgba(56, 146, 198, 0.34)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(176, 166, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/* ============================================================================
 * 自定义 GLSL Shader 1：物理级湿青石水洼反射层（统一全巷，取代默认杂色噪点覆层）
 *   - 柔和羽化低 roughness 湿洼暗底（杜绝“蓝白牙膏迷彩斑”）
 *   - 仅在真实路灯/橱窗/拱灯/钟楼正下方叠加柔和暖金/幽蓝竖条微扰倒影
 *   - 雨滴涟漪严格限定于湿洼内部（干砖上 0.000 绝不出现橙/蓝空心圆环！）
 * ============================================================================ */

function createWetCobbleReflectionOverlay(THREE, tracker, lightSources) {
  const geo = tracker.geo(new THREE.PlaneGeometry(54, 18, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const MAX_LIGHTS = 8;
  const lampPosArr = [];
  const lampColArr = [];
  for (let i = 0; i < MAX_LIGHTS; i++) {
    const src = lightSources[i];
    if (src) {
      lampPosArr.push(new THREE.Vector3(src.x, src.strength || 1.0, src.z));
      lampColArr.push(new THREE.Color(src.color || 0xffbe5c));
    } else {
      lampPosArr.push(new THREE.Vector3(999, 0, 999));
      lampColArr.push(new THREE.Color(0x000000));
    }
  }

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0.52 },
      uLampBoost: { value: 1.0 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uLightning: { value: 0.0 },
      uPlayerPos: { value: new THREE.Vector2(-1.6, 0.9) },
      uLampPos: { value: lampPosArr },
      uLampCol: { value: lampColArr },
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
      uniform float uRain;
      uniform float uLampBoost;
      uniform float uNight;
      uniform float uDusk;
      uniform float uLightning;
      uniform vec2 uPlayerPos;
      uniform vec3 uLampPos[8];
      uniform vec3 uLampCol[8];
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        v += vnoise(p) * 0.58;
        v += vnoise(p * 2.17 + vec2(11.3, 4.7)) * 0.28;
        v += vnoise(p * 4.31 - vec2(5.2, 9.1)) * 0.14;
        return v;
      }

      void main() {
        float edgeFade =
          smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x) *
          smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        if (edgeFade <= 0.002) discard;

        vec2 wp = vWorldPos.xz;

        // 1. 有机自然低洼积水遮罩（沿街道低洼与雨槽柔边汇聚，绝非高饱和蓝白迷彩）
        float macro = fbm(wp * vec2(0.19, 0.34) + vec2(2.4, 5.1));
        float detail = vnoise(wp * 0.85 + vec2(7.1, 3.3));
        float streetBand = smoothstep(4.2, 2.2, abs(wp.y - 0.15));
        float puddleField = (macro * 0.78 + detail * 0.22) * (0.76 + 0.28 * streetBand);
        float wetBoost = clamp(0.45 + uRain * 0.55, 0.0, 1.0);
        float puddleMask = smoothstep(0.56 - wetBoost * 0.14, 0.78 - wetBoost * 0.08, puddleField);

        // 2. 微细水波扰动
        float ripAmp = 0.04 + uRain * 0.08;
        float w1 = sin(wp.x * 4.6 + wp.y * 2.8 + uTime * 2.1);
        float w2 = cos(wp.x * 3.1 - wp.y * 6.8 - uTime * 2.7);
        float nx = (w1 * 0.6 + w2 * 0.4) * ripAmp;
        float nz = (w2 * 0.6 - w1 * 0.4) * ripAmp;

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.16 + 0.84 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.8);

        // 3. 压暗湿洼水底（物理浸湿吸光，深邃海军青石镜面感）
        vec3 darkPoolBase = mix(vec3(0.030, 0.045, 0.080), vec3(0.016, 0.028, 0.056), clamp(uNight, 0.0, 1.0));
        vec3 skyMirror = vec3(0.07, 0.12, 0.24) * fresnel * puddleMask * (0.44 + uLightning * 0.8);

        // 4. 仅在真实光源投影下方叠加柔和暖金/幽蓝竖条微扰倒影
        float nightWeight = clamp(0.30 + uDusk * 0.60 + uNight * 0.86, 0.24, 1.15);
        float shimmerWave = 0.68 + 0.32 * sin(wp.y * 11.5 - uTime * 3.0 + nz * 14.0);
        float microGlint = pow(0.5 + 0.5 * cos(wp.y * 19.0 + uTime * 3.8 + nx * 16.0), 3.0) * 0.36;
        vec3 reflAccum = vec3(0.0);

        for (int i = 0; i < 8; i++) {
          float str = uLampPos[i].y;
          if (str > 0.01) {
            float dx = (wp.x - uLampPos[i].x) + nx * 0.65;
            float dz = wp.y - uLampPos[i].z;
            float forwardGate = smoothstep(-0.8, 0.6, dz) * exp(-max(0.0, dz) * 0.28);
            float colNarrow = exp(-dx * dx * 1.45);
            float colSoft = exp(-dx * dx * 0.26) * 0.26;
            float reflFactor = (colNarrow + colSoft) * forwardGate * (shimmerWave + microGlint);
            reflAccum += uLampCol[i] * reflFactor * str;
          }
        }
        vec3 lampRefl = reflAccum * nightWeight * uLampBoost * (0.08 + 0.68 * puddleMask) * fresnel * 0.46;

        // 5. 雨滴涟漪严格限定于湿洼内部且严避主角脚下与出生位（透明度 < 0.14，杜绝高亮蓝白圆环！）
        float playerClear = smoothstep(1.05, 1.75, length(wp - uPlayerPos))
          * smoothstep(1.05, 1.75, length(wp - vec2(-1.6, 0.9)));
        float rippleGate = smoothstep(0.66, 0.90, puddleMask) * playerClear;
        float rippleEnergy = 0.0;
        if (uRain > 0.05 && rippleGate > 0.005) {
          vec2 cellUv = wp * 1.75;
          vec2 cid = floor(cellUv);
          vec2 f = fract(cellUv) - 0.5;
          float h = hash21(cid);
          if (h > 0.52) {
            float ph = fract(uTime * (0.90 + uRain * 0.42) + h * 6.283);
            float r = length(f);
            float ring = smoothstep(0.020, 0.0, abs(r - ph * 0.34)) * pow(1.0 - ph, 1.9);
            rippleEnergy = ring * uRain * rippleGate * 0.13;
          }
        }
        vec3 rippleCol = mix(vec3(0.32, 0.48, 0.72), vec3(0.84, 0.66, 0.40), clamp(length(lampRefl) * 1.6, 0.0, 0.60)) * rippleEnergy;

        vec3 litOverlay = skyMirror + lampRefl + rippleCol;
        float litPeak = max(litOverlay.r, max(litOverlay.g, litOverlay.b));
        float poolAlpha = puddleMask * (0.46 + uRain * 0.14);
        float finalAlpha = clamp(max(poolAlpha, litPeak * 0.88) * edgeFade, 0.0, 0.76);
        if (finalAlpha < 0.004) discard;

        float blendLit = clamp(litPeak / (litPeak + 0.24), 0.0, 1.0);
        vec3 finalCol = mix(darkPoolBase, litOverlay / max(finalAlpha, 0.24), blendLit);
        finalCol = min(finalCol, vec3(0.95));
        gl_FragColor = vec4(finalCol, finalAlpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.014, -2.0);
  mesh.renderOrder = 2;
  mesh.userData = mesh.userData || {};
  // 显式声明本场景自有物理湿面覆层，彻底禁用 world-engine 自动挂载的杂色圆环覆层！
  mesh.userData.isWetGroundOverlay = true;
  mesh.userData.isWetGroundSheenOverlay = true;
  return { mesh, mat };
}

/* ============================================================================
 * 自定义 GLSL Shader 2：核心暗语镜面雨洼（不规则石板缝隙侵蚀羽化边缘，告别硬边蓝饼贴纸）
 * ============================================================================ */

function createMirrorPuddle(THREE, tracker, {
  radiusX = 2.4,
  radiusZ = 1.25,
  cipherTex = null,
  seed = 1.0,
  isHero = false,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0.52 },
      uLampBoost: { value: 1.0 },
      uNight: { value: 1.0 },
      uLightning: { value: 0.0 },
      uSeed: { value: seed },
      uHasCipher: { value: isHero && cipherTex ? 1.0 : 0.0 },
      uCipherTex: { value: cipherTex || null },
      uCipherReveal: { value: 0.0 },
      uPulseTime: { value: -20.0 },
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
      uniform float uRain;
      uniform float uLampBoost;
      uniform float uNight;
      uniform float uLightning;
      uniform float uSeed;
      uniform float uHasCipher;
      uniform sampler2D uCipherTex;
      uniform float uCipherReveal;
      uniform float uPulseTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        v += vnoise(p) * 0.55;
        v += vnoise(p * 2.13 + vec2(4.2, 8.7)) * 0.30;
        v += vnoise(p * 4.41 - vec2(7.5, 2.3)) * 0.15;
        return v;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        vec2 wp = vWorldPos.xz;
        float ang = atan(p.y, p.x);

        // 1. 不规则多叶自然低洼轮廓 + 石板砖缝侵蚀羽化（水沿青石砖缝漫延、高石面自然露头）
        float macroLobe = 0.72
          + 0.12 * sin(ang * 2.0 + uSeed * 1.1)
          + 0.09 * cos(ang * 3.0 - uSeed * 2.4)
          + 0.05 * sin(ang * 5.0 + uSeed * 0.7);
        float noisePerturb = (fbm(wp * 1.45 + vec2(uSeed * 2.1, uSeed * 1.3)) - 0.5) * 0.36;

        // 模拟交错青石板砖缝（沿缝处积水自然延伸出不规则指状细分支）
        vec2 tileUv = wp * vec2(2.35, 3.15);
        float rowIdx = floor(tileUv.y);
        tileUv.x += mod(rowIdx, 2.0) * 0.5;
        vec2 tf = abs(fract(tileUv) - 0.5);
        float stoneGroove = max(smoothstep(0.36, 0.50, tf.x), smoothstep(0.34, 0.50, tf.y));
        float tileHeight = hash21(floor(tileUv)) * 0.16;

        float dist = (length(p) + noisePerturb + tileHeight - stoneGroove * 0.20) / macroLobe;
        float boxFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
          * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float mask = (1.0 - smoothstep(0.38, 0.96, dist)) * boxFade;
        if (mask <= 0.004) discard;

        // 砖面微露干石斑驳（边缘区仅石缝积水，过渡极其写实自然）
        float stonePoke = smoothstep(0.45, 0.88, dist) * (1.0 - stoneGroove) * 0.55;
        mask = clamp(mask * (1.0 - stonePoke), 0.0, 1.0);
        if (mask <= 0.004) discard;

        vec2 waveOff = vec2(
          sin(vUv.y * 24.0 + uTime * 2.2 + uSeed) * 0.005,
          cos(vUv.x * 20.0 - uTime * 1.8) * 0.005
        ) * (0.40 + uRain * 0.7);

        // 深邃压暗湿水镜面底色（与周围湿青石无缝融为一体，不呈亮蓝饼）
        vec3 deepWater = mix(vec3(0.032, 0.052, 0.095), vec3(0.014, 0.024, 0.048), uNight);
        vec3 col = deepWater;

        // 对应正上方瓦斯路灯的柔和暖金竖向波光倒影
        float lx = abs(p.x + sin(p.y * 9.0 + uTime * 2.6 + uSeed) * 0.07);
        float lampColumn = exp(-lx * lx * 7.5) * exp(-p.y * p.y * 1.9);
        float lampShimmer = 0.74 + 0.26 * sin(p.y * 24.0 - uTime * 3.2 + p.x * 5.0);
        col += vec3(0.90, 0.64, 0.30) * lampColumn * lampShimmer * (0.28 * uLampBoost);

        // 闪电瞬态倒映
        col += vec3(0.46, 0.66, 0.88) * uLightning * 0.40 * mask;

        // 仅在水洼核心内部显现的微弱细雨涟漪（压低透明度 < 0.14）
        float innerPool = 1.0 - smoothstep(0.30, 0.68, dist);
        float rainAmt = clamp(uRain, 0.0, 1.0);
        if (rainAmt > 0.05 && innerPool > 0.01) {
          vec2 gridUv = vUv * (4.8 + uSeed * 0.3);
          vec2 cell = floor(gridUv);
          vec2 f = fract(gridUv) - 0.5;
          float h = hash21(cell + uSeed);
          if (h > 0.48) {
            float phase = fract(uTime * (0.82 + rainAmt * 0.45) + h * 6.283);
            float r = length(f);
            float ring = smoothstep(0.020, 0.0, abs(r - phase * 0.36)) * pow(1.0 - phase, 1.9);
            col += vec3(0.42, 0.60, 0.82) * ring * rainAmt * innerPool * 0.13;
          }
        }

        // [E] 探测交互扩散银蓝波纹
        float dt = uTime - uPulseTime;
        if (dt >= 0.0 && dt < 4.2) {
          float rad1 = dt * 0.34;
          float rad2 = max(0.0, dt - 0.45) * 0.32;
          float rLen = length(p) * 0.55;
          float w1 = smoothstep(0.032, 0.0, abs(rLen - rad1)) * (1.0 - dt / 4.2);
          float w2 = smoothstep(0.026, 0.0, abs(rLen - rad2)) * max(0.0, 1.0 - (dt - 0.45) / 3.75);
          col += vec3(0.50, 0.84, 0.96) * (w1 * 0.88 + w2 * 0.62);
        }

        // [E] 暗语铭文镜面浮现层（平时 uCipherReveal === 0 完全隐匿于深暗水底）
        if (uHasCipher > 0.5 && uCipherReveal > 0.01) {
          vec2 cuv = clamp(vUv + waveOff * 1.35, 0.0, 1.0);
          vec4 cSample = texture2D(uCipherTex, cuv);
          float glowBreath = 0.88 + 0.12 * sin(uTime * 4.8);
          vec3 cipherCol = mix(vec3(0.32, 0.78, 0.96), vec3(0.88, 0.94, 0.98), cSample.r);
          col += cipherCol * cSample.a * uCipherReveal * 1.10 * glowBreath;
        }

        float alpha = mask * (0.54 + uRain * 0.14 + uCipherReveal * 0.24);
        gl_FragColor = vec4(min(col, vec3(0.95)), clamp(alpha, 0.0, 0.86));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, mat };
}

/* ============================================================================
 * 自定义 GLSL Shader 3：冷青雾景深帷幕（无硬边柔化雾层，拉出三层空气透视）
 * ============================================================================ */

function createDepthMistVeil(THREE, tracker, {
  width = 36,
  height = 6.5,
  colorHex = 0x5d90cc,
  opacity = 0.14,
  seed = 1.0,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uSeed: { value: seed },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float xFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float yFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        vec2 uv1 = vec2(vUv.x * 3.8 + uTime * 0.018 + uSeed, vUv.y * 2.1);
        vec2 uv2 = vec2(vUv.x * 7.2 - uTime * 0.012 + uSeed * 1.7, vUv.y * 3.6);
        float wisp = 0.58 + 0.28 * vnoise(uv1) + 0.14 * vnoise(uv2);
        float alpha = xFade * yFade * wisp * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.42));
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, mat };
}

/* ============================================================================
 * 自定义 GLSL Shader 4：主角希尔维亚双靴贴地深柔 Contact Shadow + 平滑湿面倒影（零锯齿横条、零白糊块）
 * ============================================================================ */

function createPlayerGroundingRig(THREE, tracker) {
  const rig = new THREE.Group();
  rig.name = 'sylvia_grounding_rig';

  // 1. 强化双靴贴地深邃柔和 Contact Shadow（精准落于双靴底面，外缘丝滑羽化，杜绝漂浮感）
  const aoGeo = tracker.geo(new THREE.PlaneGeometry(1.56, 0.84));
  aoGeo.rotateX(-Math.PI * 0.5);
  const aoMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -8,
    polygonOffsetUnits: -8,
    uniforms: {
      uOpacity: { value: 0.86 },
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
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // 双靴精准接触暗核 + 脚跟下方紧凑深影 + 外部柔和自然半影
        float dL = length((p - vec2(-0.18, 0.02)) * vec2(2.15, 2.35));
        float dR = length((p - vec2( 0.18, 0.02)) * vec2(2.15, 2.35));
        float bootContact = max(exp(-dL * dL * 3.0), exp(-dR * dR * 3.0));
        float coreOval = exp(-(p.x * p.x * 2.6 + p.y * p.y * 3.4)) * 0.72;
        float softPenumbra = exp(-dot(p, p) * 1.65) * 0.42;
        float edge = 1.0 - smoothstep(0.62, 1.0, length(p));
        float alpha = clamp((bootContact * 0.92 + coreOval * 0.56 + softPenumbra) * edge * uOpacity, 0.0, 0.90);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(0.010, 0.016, 0.036, alpha);
      }
    `,
  }));
  const aoMesh = new THREE.Mesh(aoGeo, aoMat);
  aoMesh.position.set(0, 0.026, 0.0);
  aoMesh.renderOrder = 7;
  rig.add(aoMesh);

  // 2. 湿青石地面平滑克制暗蓝微润倒影（紧接双靴脚跟零错位，彻底去除高频锯齿横条与白糊块！）
  const reflGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 1.04));
  reflGeo.rotateX(-Math.PI * 0.5);
  const reflMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -7,
    polygonOffsetUnits: -7,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.14 },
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
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // t = 0 紧接双靴前缘，t = 1 柔和消融于前方湿石板（零错位断开）
        float t = 1.0 - vUv.y;
        float gentleSway = sin(t * 7.5 - uTime * 1.8) * 0.024 * t;
        float x = (vUv.x - 0.5) * 2.0 + gentleSway;

        // 柔和连贯的暗蓝裙摆与双靴投影（无高频条纹切片、无刺眼纯白发块）
        float widthCurve = mix(0.28, 0.44, smoothstep(0.0, 0.36, t)) * (1.0 - 0.42 * smoothstep(0.45, 0.95, t));
        float bodySoft = exp(-pow(x / max(0.12, widthCurve), 2.0) * 1.85);
        float longFade = smoothstep(0.0, 0.12, t) * pow(1.0 - smoothstep(0.20, 0.98, t), 1.45);
        float softWave = 0.90 + 0.10 * sin(t * 9.0 - uTime * 2.1);

        vec3 bootDark = vec3(0.04, 0.06, 0.12);
        vec3 dressBlue = vec3(0.10, 0.20, 0.40);
        vec3 silverHint = vec3(0.22, 0.30, 0.44);
        vec3 col = mix(bootDark, dressBlue, smoothstep(0.08, 0.38, t));
        col = mix(col, silverHint, smoothstep(0.58, 0.88, t) * 0.45);

        float alpha = bodySoft * longFade * softWave * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.18));
      }
    `,
  }));
  const reflMesh = new THREE.Mesh(reflGeo, reflMat);
  reflMesh.position.set(0, 0.022, 0.52);
  reflMesh.renderOrder = 6;
  rig.add(reflMesh);

  return { rig, aoMat, reflMat };
}

/* ============================================================================
 * 场景核心构建入口
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const pendingTimers = [];
  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(fn, ms);
    pendingTimers.push(id);
    return id;
  };

  // 动态更新组件收集池
  const updateCallbacks = [];
  const floorMarkers = [];
  const wetStoneMaterials = [];

  /* --------------------------------------------------------------------------
   * 共享基础材质（压低路面高频白点镜面噪点，彻底告别“白胡椒搓衣板”；挂装全套 PBR 法线与粗糙度）
   * -------------------------------------------------------------------------- */
  const cobbleRaw = worldTex?.wetCobble?.() || {};
  const cobbleMap = cloneTex(THREE, tracker, cobbleRaw?.map, 12.0, 4.2, true);
  const cobbleNormalMap = cloneTex(THREE, tracker, cobbleRaw?.normalMap, 12.0, 4.2, false);
  const cobbleRoughMap = cloneTex(THREE, tracker, cobbleRaw?.roughnessMap, 12.0, 4.2, false);

  // 湿润粗粝欧式错缝石板路面：接入完整 wet_cobble PBR 通道，强化深缝法线 (0.76) 与颗粒粗糙度对比（砖面微润 vs 深缝粗糙）
  const groundMatParams = {
    map: cobbleMap,
    roughnessMap: cobbleRoughMap,
    color: 0x5c6d84,
    roughness: 0.70,
    metalness: 0.05,
  };
  if (cobbleNormalMap) {
    groundMatParams.normalMap = cobbleNormalMap;
    groundMatParams.normalScale = new THREE.Vector2(0.76, 0.76);
  } else {
    attachPbr(THREE, tracker, worldTex, groundMatParams, 'cobble', 12.0, 4.2, { normalStrength: 0.76, useRoughness: false });
  }
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(groundMatParams));
  wetStoneMaterials.push({ mat: groundMat, dryRough: 0.78, wetRough: 0.50 });

  const darkStoneTexA = cloneTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 2.4, 3.6, true);
  const darkStoneTexB = cloneTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 1.8, 5.2, true);
  const halfTimberRaw = worldTex?.halfTimberWall?.('#8c8882', '#221d1a') || null;
  const timberDarkTex = cloneTex(THREE, tracker, halfTimberRaw, 2.0, 2.2, true);
  const timberNormalMap = cloneTex(THREE, tracker, halfTimberRaw?.userData?.normalMap, 2.0, 2.2, false);
  const timberRoughMap = cloneTex(THREE, tracker, halfTimberRaw?.userData?.roughnessMap, 2.0, 2.2, false);
  const slateTex = cloneTex(THREE, tracker, worldTex?.slateRoof?.('#1b2944'), 3.0, 2.0, true);
  const woodDarkTex = cloneTex(THREE, tracker, worldTex?.woodPlanks?.('dark')?.map, 1.5, 1.5, true);

  // 专属纹理实例化
  const thirteenClockTex = createThirteenClockTexture(THREE, tracker);
  const cipherTex = createPuddleCipherTexture(THREE, tracker, H);
  const newspaperTex = createNewspaperTexture(THREE, tracker, H);
  const lanternGlassTex = createLanternGlassTexture(THREE, tracker);
  const winVariantTex = createInteriorWindowVariantTextures(THREE, tracker);
  const bookshopWinTex = createBookshopWindowTexture(THREE, tracker);
  const archOakDoorMaps = createArchOakDoorTextures(THREE, tracker);
  const cutStoneArchTex = createCutStoneArchTexture(THREE, tracker);
  const weatheredTrimTex = createWeatheredCutStoneTexture(THREE, tracker, 1.8, 1.8);
  const weatheredQuoinTex = createWeatheredCutStoneTexture(THREE, tracker, 1.2, 1.4);
  const weatheredCurbTex = createWeatheredCutStoneTexture(THREE, tracker, 1.0, 0.5);
  const soakedPaperTex = createSoakedPaperTexture(THREE, tracker);

  const stoneFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexA,
    color: 0x6d7788,
    roughness: 0.78,
    metalness: 0.06,
  }, 'ashlar', 2.4, 3.6, { normalStrength: 0.82 })));
  wetStoneMaterials.push({ mat: stoneFacadeMat, dryRough: 0.82, wetRough: 0.48 });

  const cutStoneArchMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cutStoneArchTex,
    color: 0x8090a8,
    roughness: 0.68,
    metalness: 0.07,
  }, 'ashlar', 1.6, 2.4, { normalStrength: 0.88 })));
  wetStoneMaterials.push({ mat: cutStoneArchMat, dryRough: 0.76, wetRough: 0.44 });

  const belltowerStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexB,
    color: 0x6f7f98,
    roughness: 0.68,
    metalness: 0.08,
  }, 'ashlar', 2.0, 4.2, { normalStrength: 0.88 })));
  wetStoneMaterials.push({ mat: belltowerStoneMat, dryRough: 0.74, wetRough: 0.42 });

  const timberFacadeParams = {
    map: timberDarkTex,
    color: 0x868a90,
    roughness: 0.90,
    metalness: 0.03,
  };
  if (timberNormalMap) {
    timberFacadeParams.normalMap = timberNormalMap;
    timberFacadeParams.normalScale = new THREE.Vector2(0.84, 0.84);
    if (timberRoughMap) timberFacadeParams.roughnessMap = timberRoughMap;
  } else {
    attachPbr(THREE, tracker, worldTex, timberFacadeParams, 'plaster', 2.2, 2.4, { normalStrength: 0.76 });
  }
  const timberFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(timberFacadeParams));

  // 墙基柱墩、线脚与勒脚青石切块材质（全面接入风化错缝青石切块 + 深凹砖缝 AO + PBR 法线凹凸）
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: weatheredTrimTex,
    color: 0x7a8aa0,
    roughness: 0.72,
    metalness: 0.07,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.88 })));
  wetStoneMaterials.push({ mat: trimStoneMat, dryRough: 0.78, wetRough: 0.46 });

  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: weatheredQuoinTex,
    color: 0x8a9ab2,
    roughness: 0.68,
    metalness: 0.08,
  }, 'ashlar', 1.5, 1.5, { normalStrength: 0.90 })));
  wetStoneMaterials.push({ mat: quoinStoneMat, dryRough: 0.74, wetRough: 0.44 });

  // 前排与北侧路缘石专用青石切块湿润青苔材质
  const curbStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: weatheredCurbTex,
    color: 0x76879e,
    roughness: 0.68,
    metalness: 0.07,
  }, 'ashlar', 1.4, 0.8, { normalStrength: 0.92 })));
  wetStoneMaterials.push({ mat: curbStoneMat, dryRough: 0.78, wetRough: 0.44 });

  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: slateTex,
    color: 0x4c5d78,
    roughness: 0.54,
    metalness: 0.16,
  }, 'ashlar', 6.0, 4.0, { normalStrength: 0.68 })));
  wetStoneMaterials.push({ mat: slateRoofMat, dryRough: 0.64, wetRough: 0.34 });

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1a202c,
    roughness: 0.42,
    metalness: 0.82,
  }, 'iron', 2.5, 2.5, { normalStrength: 0.52 })));
  wetStoneMaterials.push({ mat: darkIronMat, dryRough: 0.46, wetRough: 0.24 });

  const rustCopperMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3b635a,
    roughness: 0.56,
    metalness: 0.58,
  }, 'ashlar', 2.0, 4.0, { normalStrength: 0.50 })));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd4a94e,
    roughness: 0.30,
    metalness: 0.88,
  }, 'marble', 2.0, 2.0, { normalStrength: 0.22, useRoughness: false })));

  // 大铜钟古旧青铜材质（温暖古铜高光，便于在镂空钟室剪影辨识）
  const castBronzeBellMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x7c613d,
    roughness: 0.34,
    metalness: 0.84,
  }, 'ashlar', 3.0, 2.0, { normalStrength: 0.46 })));

  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: woodDarkTex,
    color: 0x5c4030,
    roughness: 0.78,
  }, 'walnut', 1.6, 1.6, { normalStrength: 0.76 })));

  const oakDoorParams = attachPbr(THREE, tracker, worldTex, {
    map: archOakDoorMaps.map,
    color: 0xa28166,
    roughness: 0.70,
    metalness: 0.06,
  }, 'walnut', 1.2, 1.8, { normalStrength: 0.86 });
  if (archOakDoorMaps.bumpMap) {
    oakDoorParams.bumpMap = archOakDoorMaps.bumpMap;
    oakDoorParams.bumpScale = 0.048;
  }
  const oakDoorMat = tracker.mat(new THREE.MeshStandardMaterial(oakDoorParams));

  const recessDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x090e18,
    roughness: 0.94,
    metalness: 0.04,
  }));

  // 5 套差异化建筑二楼窗户材质（暖书房 / 蜂蜜客厅 / 暗壁炉百叶 / 冷月占星室 / 熄灯湿雨玻璃，严格防过曝 <= 0.88）
  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVariantTex.warm_study,
    emissiveMap: winVariantTex.warm_study,
    emissive: new THREE.Color(0xf2ad52),
    emissiveIntensity: 0.78,
    roughness: 0.28,
  }));

  const honeyWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVariantTex.honey_parlor,
    emissiveMap: winVariantTex.honey_parlor,
    emissive: new THREE.Color(0xeac174),
    emissiveIntensity: 0.72,
    roughness: 0.30,
  }));

  const hearthWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVariantTex.dim_hearth,
    emissiveMap: winVariantTex.dim_hearth,
    emissive: new THREE.Color(0xd96e2c),
    emissiveIntensity: 0.62,
    roughness: 0.34,
  }));

  const coldWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVariantTex.cold_alchemy || worldTex?.windowPanes?.(false),
    emissiveMap: winVariantTex.cold_alchemy || worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x5fa6ea),
    emissiveIntensity: 0.54,
    roughness: 0.26,
  }));

  const darkGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVariantTex.dark_rain,
    color: 0x1a263c,
    emissiveMap: winVariantTex.dark_rain,
    emissive: new THREE.Color(0x2a3c5c),
    emissiveIntensity: 0.14,
    roughness: 0.22,
    metalness: 0.24,
  }));

  const windowMatMap = {
    warm: warmWinMat,
    honey: honeyWinMat,
    hearth: hearthWinMat,
    cold: coldWinMat,
    dark: darkGlassMat,
  };

  /* ==========================================================================
   * 阶段一（精制）：湿滑青石板主暗巷 + 钟楼前庭石地 + 物理级湿洼倒影层 + 冷蓝月光轮廓背光 + 雾层
   * ========================================================================== */

  // 冷蓝月光轮廓斜照光（DirectionalLight，零阴影开销、不占 PointLight 预算，同时勾勒正面切石浮雕与哥特尖顶银蓝边缘！）
  const moonRimLight = new THREE.DirectionalLight(0x84bcff, 0.72);
  moonRimLight.position.set(-14, 22, 12);
  moonRimLight.castShadow = false;
  group.add(moonRimLight);

  // 1. 主暗巷地面与钟楼前庭延展基底（向北延展至 z = -15.2，支撑钟楼前庭石地）
  const mainRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 22.0)), groundMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.position.set(0, 0, -4.4);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // 2. 南北两侧精琢倒角分段青石路缘石（28 段独立切石块 + 45° 磨圆倒角 + 石缝暗槽 + 微沉降起伏，告别素灰长方块！）
  const curbProfile = new THREE.Shape();
  curbProfile.moveTo(-0.31, 0.0);
  curbProfile.lineTo(0.31, 0.0);
  curbProfile.lineTo(0.31, 0.125);
  curbProfile.lineTo(0.255, 0.175);
  curbProfile.lineTo(-0.255, 0.175);
  curbProfile.lineTo(-0.31, 0.125);
  curbProfile.closePath();

  const curbSegLen = 1.58;
  const curbBlockGeo = tracker.geo(new THREE.ExtrudeGeometry(curbProfile, {
    depth: curbSegLen,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  // 旋转使 Extrude 长度沿 X 轴、截面宽度沿 Z 轴、高沿 Y 轴，且原点在 X 中心底面 Y=0
  curbBlockGeo.rotateY(Math.PI * 0.5);
  curbBlockGeo.translate(-curbSegLen * 0.5, 0, 0);

  const curbCount = 28;
  const curbPitch = 1.64;
  const curbStartX = -((curbCount - 1) * curbPitch) * 0.5;
  const curbInst = new THREE.InstancedMesh(curbBlockGeo, curbStoneMat, curbCount * 2);
  curbInst.receiveShadow = true;
  curbInst.castShadow = true;
  const curbDummy = new THREE.Object3D();
  let ci = 0;
  [-3.25, 3.22].forEach((cz, rowIdx) => {
    for (let k = 0; k < curbCount; k++) {
      const hash = Math.sin(k * 12.7 + rowIdx * 43.1);
      curbDummy.position.set(curbStartX + k * curbPitch, -0.008 + hash * 0.007, cz + Math.cos(k * 5.3) * 0.008);
      curbDummy.rotation.set(hash * 0.010, Math.sin(k * 7.1) * 0.008, Math.cos(k * 9.7) * 0.006);
      curbDummy.scale.set(1.0, 0.96 + (hash * 0.5 + 0.5) * 0.08, 1.0);
      curbDummy.updateMatrix();
      curbInst.setMatrixAt(ci++, curbDummy.matrix);
    }
  });
  curbInst.instanceMatrix.needsUpdate = true;
  group.add(curbInst);

  // 南北路缘底部雨槽接缝深影带（强化路缘石贴地锚定感与石缝浸湿暗影）
  const curbGutterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x060a14,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  [-2.89, 2.86].forEach((gz) => {
    const gutter = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 0.22)), curbGutterMat);
    gutter.rotation.x = -Math.PI * 0.5;
    gutter.position.set(0, 0.011, gz);
    group.add(gutter);
  });

  // 3. 沿北路缘布置 5 处铸铁排水雨水箅子
  const grateGeo = tracker.geo(new THREE.BoxGeometry(0.95, 0.03, 0.42));
  [-14.5, -7.8, 0.4, 7.6, 15.1].forEach((gx) => {
    const grate = new THREE.Mesh(grateGeo, darkIronMat);
    grate.position.set(gx, 0.02, -2.74);
    group.add(grate);
    for (let s = -3; s <= 3; s++) {
      const slot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.036, 0.34)), trimStoneMat);
      slot.position.set(gx + s * 0.12, 0.025, -2.74);
      group.add(slot);
    }
  });

  // 4. 全巷统一物理级湿青石水洼反射层（仅在真实光源投影下产生微扰倒影，涟漪严限湿洼内！）
  const wetGroundOverlay = createWetCobbleReflectionOverlay(THREE, tracker, [
    { x: -11.40, z: -2.55, color: 0xf2a648, strength: 1.00 }, // 书报亭东 / 2 号老宅西侧路灯
    { x: -13.45, z: -2.65, color: 0xe89b3c, strength: 0.80 }, // 温暖旧书店橱窗
    { x: -7.8,   z: -2.55, color: 0xf2aa4e, strength: 1.05 }, // 核心暗语水洼上方路灯
    { x: -2.0,   z: -2.60, color: 0xf0a64c, strength: 0.74 }, // 中央拱门暖金六角花丝吊灯（告别紫粉）
    { x: 3.78,   z: -2.48, color: 0xf2a648, strength: 1.00 }, // 邮筒东侧前庭门柱旁路灯（与邮筒拉出 1.60m 间距）
    { x: 5.5,    z: -5.20, color: 0x7cb8ff, strength: 0.78 }, // 旧钟楼蓝金辉光前庭漫射
    { x: 10.6,   z: -2.60, color: 0xf2a648, strength: 0.96 }, // 钟楼前庭东侧路灯
    { x: 15.8,   z: -2.55, color: 0xf2a648, strength: 0.90 }, // 东段排水管路灯
  ]);
  group.add(wetGroundOverlay.mesh);

  // 5. 核心镜面暗语大水洼（x = -7.8, z = 0.35，石板缝隙不规则羽化边缘，[E] 唤醒星图）
  const puddles = [];
  const heroPuddle = createMirrorPuddle(THREE, tracker, {
    radiusX: 2.35,
    radiusZ: 1.25,
    cipherTex,
    seed: 2.7,
    isHero: true,
  });
  heroPuddle.mesh.position.set(-7.8, 0.024, 0.35);
  group.add(heroPuddle.mesh);
  puddles.push(heroPuddle);

  // 水洼边缘 2 片带冷灰浸水边缘与微折起伏的湿润旧纸片（3D 细腻起伏网格，非扁平贴纸）
  const soakedPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: soakedPaperTex,
    transparent: true,
    alphaTest: 0.12,
    roughness: 0.54,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  [
    { x: -9.12, z: 0.62, ry: 0.48, w: 0.34, h: 0.26, curl: 0.022 },
    { x: -6.48, z: -0.22, ry: -0.74, w: 0.30, h: 0.24, curl: 0.018 },
  ].forEach((sp, idx) => {
    const pGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h, 6, 5));
    pGeo.rotateX(-Math.PI * 0.5);
    const pp = pGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i) / (sp.w * 0.5);
      const pz = pp.getZ(i) / (sp.h * 0.5);
      // 模拟纸片被雨水润湿贴合石板，同时边角略微卷翘折皱
      const fold = Math.max(0, px * px + pz * pz - 0.55) * sp.curl * (idx === 0 ? 1.1 : 0.9);
      const crinkle = Math.sin(px * 4.5 + idx) * Math.cos(pz * 3.8) * 0.005;
      pp.setY(i, Math.max(0.0, fold + crinkle));
    }
    pp.needsUpdate = true;
    pGeo.computeVertexNormals();
    const pMesh = new THREE.Mesh(pGeo, soakedPaperMat);
    pMesh.position.set(sp.x, 0.028, sp.z);
    pMesh.rotation.y = sp.ry;
    pMesh.receiveShadow = true;
    group.add(pMesh);
  });

  // 6. 主角希尔维亚动态接地 Contact Shadow + 平滑湿面倒影
  const playerGroundRig = createPlayerGroundingRig(THREE, tracker);
  playerGroundRig.rig.position.set(-1.6, 0, 0.9);
  group.add(playerGroundRig.rig);

  // 7. 三层冷青雾景深（Layer 1 暗巷低雾 z=-4.3 + Layer 2 钟楼前庭景深雾 z=-8.4；Layer 3 位于 far.js z=-18.2）
  const depthMistLayer1 = createDepthMistVeil(THREE, tracker, {
    width: 34,
    height: 3.2,
    colorHex: 0x5c96d4,
    opacity: 0.11,
    seed: 1.4,
  });
  depthMistLayer1.mesh.position.set(1.5, 1.4, -4.3);
  group.add(depthMistLayer1.mesh);

  const depthMistLayer2 = createDepthMistVeil(THREE, tracker, {
    width: 24,
    height: 8.2,
    colorHex: 0x5288ca,
    opacity: 0.16,
    seed: 3.9,
  });
  depthMistLayer2.mesh.position.set(5.4, 3.8, -8.4);
  group.add(depthMistLayer2.mesh);

  // 核心大水洼专用全息水光星图投影组 + 探测冰蓝点光源（PointLight #7）
  const cipherHoloGroup = new THREE.Group();
  cipherHoloGroup.position.set(-7.8, 0.05, 0.35);
  cipherHoloGroup.visible = false;
  group.add(cipherHoloGroup);

  const cipherHoloMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: cipherTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const cipherHoloDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.2, 3.2)), cipherHoloMat);
  cipherHoloDisc.rotation.x = -Math.PI * 0.5;
  cipherHoloDisc.position.y = 0.25;
  cipherHoloGroup.add(cipherHoloDisc);

  const cipherHoloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const cipherHoloRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.42, 1.54, 48)), cipherHoloRingMat);
  cipherHoloRing.rotation.x = -Math.PI * 0.5;
  cipherHoloRing.position.y = 0.95;
  cipherHoloGroup.add(cipherHoloRing);

  const cipherHoloUprightMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: cipherTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const cipherHoloUpright = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 2.35)), cipherHoloUprightMat);
  cipherHoloUpright.position.set(0, 1.48, -0.1);
  cipherHoloGroup.add(cipherHoloUpright);

  // PointLight #7：探测水洼暗语时唤醒的冷冰蓝微光（平时强度为 0）
  const puddleCipherLight = new THREE.PointLight(0x38bdf8, 0, 10, 1.6);
  puddleCipherLight.position.set(-7.8, 1.15, 0.35);
  group.add(puddleCipherLight);

  /* ==========================================================================
   * 阶段一 & 二：北侧 5 栋高耸哥特老宅夹道（深凹尖拱门窗、石隅石、飞扶壁与排水石兽/檐口）
   * ========================================================================== */

  /** 哥特构件①：镂空尖拱石框（ExtrudeGeometry 真实二心尖拱洞 + 滴水眉线 + 尖拱石棂） */
  function buildPointedGothicArchFrame({
    outerW = 1.32,
    outerH = 1.98,
    innerW = 0.92,
    springH = 1.08,
    apexH = 1.72,
    depth = 0.28,
    mat = trimStoneMat,
    withHood = true,
    withTracery = true,
  }) {
    const fg = new THREE.Group();
    const hw = outerW * 0.5;
    const ihw = Math.min(innerW * 0.5, hw - 0.08);
    const sH = Math.min(springH, apexH - 0.18);
    const aH = Math.min(apexH, outerH - 0.08);

    const frameShape = new THREE.Shape();
    frameShape.moveTo(-hw, 0);
    frameShape.lineTo(hw, 0);
    frameShape.lineTo(hw, sH + 0.12);
    frameShape.quadraticCurveTo(hw, outerH - 0.08, 0, outerH + 0.16);
    frameShape.quadraticCurveTo(-hw, outerH - 0.08, -hw, sH + 0.12);
    frameShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-ihw, 0.02);
    hole.lineTo(ihw, 0.02);
    hole.lineTo(ihw, sH);
    hole.quadraticCurveTo(ihw * 0.94, aH - 0.08, 0, aH);
    hole.quadraticCurveTo(-ihw * 0.94, aH - 0.08, -ihw, sH);
    hole.closePath();
    frameShape.holes.push(hole);

    const frameMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(frameShape, { depth, bevelEnabled: false })),
      mat
    );
    frameMesh.castShadow = true;
    fg.add(frameMesh);

    if (withHood) {
      // 凸出尖拱滴水眉线（Hood Moulding + 两侧止水雕块）
      const hoodR = new THREE.Shape();
      const pad = 0.09;
      hoodR.moveTo(-hw - pad, sH - 0.04);
      hoodR.quadraticCurveTo(-hw - pad, outerH + 0.02, 0, outerH + 0.28);
      hoodR.quadraticCurveTo(hw + pad, outerH + 0.02, hw + pad, sH - 0.04);
      hoodR.lineTo(hw - 0.01, sH - 0.04);
      hoodR.quadraticCurveTo(hw - 0.01, outerH - 0.06, 0, outerH + 0.16);
      hoodR.quadraticCurveTo(-hw + 0.01, outerH - 0.06, -hw + 0.01, sH - 0.04);
      hoodR.closePath();
      const hoodMesh = new THREE.Mesh(
        tracker.geo(new THREE.ExtrudeGeometry(hoodR, { depth: depth + 0.1, bevelEnabled: false })),
        quoinStoneMat
      );
      hoodMesh.position.z = 0.02;
      fg.add(hoodMesh);

      // 拱顶尖花饰（Finial）与两侧起拱止水石
      const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.1, 0)), quoinStoneMat);
      fin.scale.set(0.75, 1.4, 0.75);
      fin.position.set(0, outerH + 0.34, depth * 0.65);
      fg.add(fin);
    }

    if (withTracery) {
      const tStyle = typeof withTracery === 'string' ? withTracery : 'quatrefoil';
      const subSpring = sH * 0.86;
      const subApex = sH + (aH - sH) * 0.34;
      const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, tStyle === 'lattice' ? aH * 0.92 : subApex, depth * 0.56)), mat);
      mullion.position.set(0, (tStyle === 'lattice' ? aH * 0.92 : subApex) * 0.5, depth * 0.54);
      const trans = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ihw * 1.94, 0.058, depth * 0.52)), mat);
      trans.position.set(0, sH * 0.52, depth * 0.54);
      fg.add(mullion, trans);

      if (tStyle === 'lattice') {
        // 密格铁艺横竖分窗棂 + 上拱细放射条
        const transHi = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ihw * 1.90, 0.048, depth * 0.48)), mat);
        transHi.position.set(0, sH * 0.96, depth * 0.54);
        fg.add(transHi);
        [-ihw * 0.48, ihw * 0.48].forEach((mx) => {
          const subM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.040, sH * 1.02, depth * 0.46)), mat);
          subM.position.set(mx, sH * 0.51, depth * 0.54);
          fg.add(subM);
        });
      } else if (tStyle === 'arched_mullion') {
        // 经典双拱宽窗棂 + 中央圆环顶饰
        const subW = ihw * 0.5;
        [-1, 1].forEach((side) => {
          const cx = side * subW;
          const arc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(subW * 0.88, 0.024, 6, 14, Math.PI)), mat);
          arc.position.set(cx, subSpring, depth * 0.54);
          fg.add(arc);
        });
        const ringY = sH + (aH - sH) * 0.54;
        const ringR = Math.max(0.10, Math.min(ihw * 0.36, (aH - sH) * 0.28));
        const simpleOculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ringR, 0.028, 6, 18)), mat);
        simpleOculus.position.set(0, ringY, depth * 0.56);
        fg.add(simpleOculus);
      } else {
        // 标准哥特三叶/四叶石窗棂（双尖拱子窗券 + 顶部四叶石雕花窗玫瑰）
        const subW = ihw * 0.5;
        [-1, 1].forEach((side) => {
          const cx = side * subW;
          const subArchCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx - subW + 0.02, subSpring, depth * 0.54),
            new THREE.Vector3(cx - subW * 0.58, subApex - 0.05, depth * 0.54),
            new THREE.Vector3(cx, subApex + 0.05, depth * 0.54),
            new THREE.Vector3(cx + subW * 0.58, subApex - 0.05, depth * 0.54),
            new THREE.Vector3(cx + subW - 0.02, subSpring, depth * 0.54),
          ]);
          const subArchMesh = new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(subArchCurve, 12, 0.026, 6, false)),
            mat
          );
          fg.add(subArchMesh);
          const cusp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(subW * 0.36, 0.018, 5, 10, Math.PI)), mat);
          cusp.position.set(cx, subSpring + (subApex - subSpring) * 0.38, depth * 0.54);
          fg.add(cusp);
        });

        const roseY = sH + (aH - sH) * 0.54;
        const roseR = Math.max(0.11, Math.min(ihw * 0.42, (aH - sH) * 0.32));
        const outerOculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR, 0.030, 6, 20)), mat);
        outerOculus.position.set(0, roseY, depth * 0.56);
        fg.add(outerOculus);
        for (let q = 0; q < 4; q++) {
          const qa = (q / 4) * Math.PI * 2;
          const lobe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR * 0.42, 0.018, 5, 12)), mat);
          lobe.position.set(Math.cos(qa) * roseR * 0.42, roseY + Math.sin(qa) * roseR * 0.42, depth * 0.56);
          fg.add(lobe);
        }
      }
    }

    return fg;
  }

  /** 哥特构件②：深凹尖拱窗（支持多种差异化窗格风格与内景窗帘，杜绝二楼窗户复制粘贴） */
  function buildGothicPointedWindow({
    width = 1.0,
    height = 1.72,
    glassMat = darkGlassMat,
    hasIronRail = false,
    traceryStyle = 'quatrefoil',
  }) {
    const wg = new THREE.Group();
    const outerW = width + 0.34;
    const springH = height * 0.62;
    const apexH = height;

    const archGlassShape = new THREE.Shape();
    const ghw = width * 0.49;
    archGlassShape.moveTo(-ghw, 0);
    archGlassShape.lineTo(ghw, 0);
    archGlassShape.lineTo(ghw, springH);
    archGlassShape.quadraticCurveTo(ghw * 0.94, apexH - 0.08, 0, apexH);
    archGlassShape.quadraticCurveTo(-ghw * 0.94, apexH - 0.08, -ghw, springH);
    archGlassShape.closePath();

    const glassGeo = tracker.geo(new THREE.ShapeGeometry(archGlassShape, 16));
    const gPos = glassGeo.attributes.position;
    const gUv = glassGeo.attributes.uv;
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, (gPos.getX(i) + ghw) / (ghw * 2), gPos.getY(i) / Math.max(0.01, apexH));
    }
    gUv.needsUpdate = true;

    const recessBack = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(archGlassShape, { depth: 0.04, bevelEnabled: false })),
      recessDarkMat
    );
    recessBack.position.z = -0.02;
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.z = 0.032;
    wg.add(recessBack, glassMesh);

    const stoneArch = buildPointedGothicArchFrame({
      outerW,
      outerH: height + 0.16,
      innerW: width,
      springH,
      apexH,
      depth: 0.28,
      mat: trimStoneMat,
      withHood: true,
      withTracery: traceryStyle,
    });
    wg.add(stoneArch);

    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(outerW + 0.18, 0.16, 0.40)), quoinStoneMat);
    sill.position.set(0, -0.07, 0.16);
    wg.add(sill);
    [-width * 0.4, width * 0.4].forEach((cx) => {
      const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.22, 0.24)), trimStoneMat);
      corb.position.set(cx, -0.24, 0.12);
      wg.add(corb);
    });

    if (hasIronRail) {
      for (let b = -2; b <= 2; b++) {
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6)), darkIronMat);
        bar.position.set(b * (width * 0.2), 0.3, 0.30);
        const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.09, 4)), darkIronMat);
        spear.position.set(b * (width * 0.2), 0.62, 0.30);
        wg.add(bar, spear);
      }
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.036, 0.04)), darkIronMat);
      topRail.position.set(0, 0.56, 0.30);
      wg.add(topRail);
    }

    return wg;
  }

  /** 哥特构件③：深凹两层套叠尖拱石门（竖向厚木板拼缝法线 + 锻铁铆钉饰带 + 石质门框柱墩与磨旧石阶） */
  function buildGothicPointedDoor({ width = 1.48, height = 2.65 }) {
    const dg = new THREE.Group();
    const outerArch = buildPointedGothicArchFrame({
      outerW: width + 0.58,
      outerH: height + 0.28,
      innerW: width + 0.14,
      springH: height * 0.62,
      apexH: height + 0.04,
      depth: 0.38,
      mat: quoinStoneMat,
      withHood: true,
      withTracery: false,
    });
    const innerArch = buildPointedGothicArchFrame({
      outerW: width + 0.24,
      outerH: height + 0.06,
      innerW: width - 0.14,
      springH: height * 0.60,
      apexH: height - 0.14,
      depth: 0.22,
      mat: trimStoneMat,
      withHood: false,
      withTracery: false,
    });
    innerArch.position.z = 0.02;
    dg.add(outerArch, innerArch);

    // 门框两侧雕花石质门柱墩座与顶帽（稳固承托尖拱门框）
    [-1, 1].forEach((side) => {
      const jambBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.44, 0.48)), cutStoneArchMat);
      jambBase.position.set(side * (width * 0.5 + 0.16), 0.22, 0.22);
      const jambCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.09, 0.52)), quoinStoneMat);
      jambCap.position.set(side * (width * 0.5 + 0.16), 0.46, 0.22);
      const jambShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, height * 0.56, 10)), quoinStoneMat);
      jambShaft.position.set(side * (width * 0.5 + 0.06), 0.48 + height * 0.28, 0.36);
      dg.add(jambBase, jambCap, jambShaft);
    });

    const dhw = (width - 0.10) * 0.5;
    const doorShape = new THREE.Shape();
    doorShape.moveTo(-dhw, 0);
    doorShape.lineTo(dhw, 0);
    doorShape.lineTo(dhw, height * 0.60);
    doorShape.quadraticCurveTo(dhw * 0.94, height - 0.18, 0, height - 0.10);
    doorShape.quadraticCurveTo(-dhw * 0.94, height - 0.18, -dhw, height * 0.60);
    doorShape.closePath();

    const doorGeo = tracker.geo(new THREE.ExtrudeGeometry(doorShape, { depth: 0.10, bevelEnabled: false }));
    const dPos = doorGeo.attributes.position;
    const dUv = doorGeo.attributes.uv;
    for (let i = 0; i < dPos.count; i++) {
      dUv.setXY(i, (dPos.getX(i) + dhw) / (dhw * 2), dPos.getY(i) / Math.max(0.01, height));
    }
    dUv.needsUpdate = true;
    const doorMesh = new THREE.Mesh(doorGeo, oakDoorMat);
    doorMesh.position.z = 0.02;
    dg.add(doorMesh);

    // 立体竖向厚木板拼缝压槽 + 中央压缝柱（Astragal Molding）
    for (let p = -2; p <= 2; p++) {
      if (p === 0) continue;
      const groove = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, height * 0.72, 0.014)), recessDarkMat);
      groove.position.set(p * (dhw * 0.34), height * 0.37, 0.123);
      dg.add(groove);
    }
    const seamDark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, height * 0.88, 0.018)), recessDarkMat);
    seamDark.position.set(0, height * 0.44, 0.122);
    const astragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, height * 0.87, 0.042)), darkWoodMat);
    astragal.position.set(0, height * 0.44, 0.132);
    dg.add(seamDark, astragal);

    const hingeShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x070504,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    }));
    const studGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));

    // 两道横贯门板的锻铁铆钉饰带（上下三分位）+ 三对矛尖长折页合页
    [height * 0.14, height * 0.62].forEach((by) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dhw * 1.94, 0.068, 0.022)), darkIronMat);
      band.position.set(0, by, 0.131);
      const bandSh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(dhw * 1.96, 0.095)), hingeShadowMat);
      bandSh.position.set(0, by - 0.024, 0.123);
      dg.add(bandSh, band);
      for (let rv = -3; rv <= 3; rv++) {
        if (rv === 0) continue;
        const stud = new THREE.Mesh(studGeo, darkIronMat);
        stud.position.set(rv * (dhw * 0.27), by, 0.148);
        dg.add(stud);
      }
    });

    const strapLen = dhw * 0.80;
    [height * 0.26, height * 0.48, height * 0.74].forEach((hy) => {
      [-1, 1].forEach((side) => {
        const sx = side * (dhw - strapLen * 0.5 - 0.02);
        const sh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(strapLen + 0.04, 0.085)), hingeShadowMat);
        sh.position.set(sx, hy - 0.022, 0.124);
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapLen, 0.052, 0.026)), darkIronMat);
        strap.position.set(sx, hy, 0.134);
        const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.095, 4)), darkIronMat);
        spearTip.rotation.z = side * Math.PI * 0.5;
        spearTip.position.set(sx - side * (strapLen * 0.5 + 0.03), hy, 0.136);
        for (let st = -1; st <= 1; st++) {
          const rivet = new THREE.Mesh(studGeo, darkIronMat);
          rivet.position.set(sx + st * (strapLen * 0.28), hy, 0.150);
          dg.add(rivet);
        }
        dg.add(sh, strap, spearTip);
      });
    });

    // 左右厚重锻铁梅花座 + 黄铜门环 + 门环背后柔和落影
    [-0.19, 0.19].forEach((rx) => {
      const kSh = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.115, 14)), hingeShadowMat);
      kSh.position.set(rx + 0.012, 1.13, 0.124);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.082, 0.024, 8)), darkIronMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(rx, 1.18, 0.136);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)), brassMat);
      ring.position.set(rx, 1.11, 0.154);
      dg.add(kSh, rosette, ring);
    });

    // 双层切石磨旧台阶 + 踏步倒角边沿与台阶接缝阴影
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.72, 0.18, 0.76)), cutStoneArchMat);
    step1.position.set(0, 0.09, 0.36);
    step1.receiveShadow = true;
    const step1Lip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.76, 0.04, 0.80)), quoinStoneMat);
    step1Lip.position.set(0, 0.19, 0.36);
    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.40, 0.16, 0.44)), cutStoneArchMat);
    step2.position.set(0, 0.28, 0.22);
    step2.receiveShadow = true;
    const step2Lip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.44, 0.04, 0.48)), quoinStoneMat);
    step2Lip.position.set(0, 0.37, 0.22);
    const stepAO = H.createContactShadowDecal(tracker, { w: width + 1.05, d: 1.05, opacity: 0.48, shape: 'rect', color: 0x050810 });
    stepAO.position.set(0, 0.012, 0.40);
    dg.add(step1, step1Lip, step2, step2Lip, stepAO);

    return dg;
  }

  /** 哥特构件④：精雕哥特排水石兽（蹲伏飞翼石兽 + 出挑雨槽吻部 + 承托石牛腿，零方木棍！） */
  function buildGargoyleSpout(scale = 1.0, mat = quoinStoneMat) {
    const gg = new THREE.Group();
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.38, 0.44)), trimStoneMat);
    corbel.position.set(0, -0.14, 0.16);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.18, 0.74, 8)), mat);
    body.rotation.x = Math.PI * 0.46;
    body.position.set(0, 0.04, 0.42);
    const head = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.14, 0)), mat);
    head.scale.set(0.95, 0.85, 1.25);
    head.position.set(0, 0.12, 0.82);
    const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.08, 0.34, 6)), mat);
    spout.rotation.x = Math.PI * 0.56;
    spout.position.set(0, 0.05, 0.98);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.48, 4)), mat);
      wing.position.set(side * 0.19, 0.22, 0.45);
      wing.rotation.set(-0.42, side * 0.35, side * -0.78);
      wing.scale.set(0.45, 1.0, 1.15);
      const horn = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.15, 5)), mat);
      horn.position.set(side * 0.08, 0.24, 0.78);
      horn.rotation.x = -0.5;
      horn.rotation.z = side * -0.25;
      gg.add(wing, horn);
    });
    gg.add(corbel, body, head, spout);
    gg.scale.setScalar(scale);
    return gg;
  }

  /** 哥特构件⑤：哥特石飞扶壁（外墩 + 尖顶小塔 + 悬空弧形石飞券肋，构建于局部 +X 向） */
  function buildFlyingButtress({ span = 1.45, baseY = 4.6, topY = 8.4, pierH = 6.2, mat = trimStoneMat }) {
    const fg = new THREE.Group();
    const outerPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, pierH, 0.62)), mat);
    outerPier.position.set(span, pierH * 0.5, 0);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.18, 0.72)), quoinStoneMat);
    pierCap.position.set(span, pierH + 0.08, 0);
    const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.25, 4)), quoinStoneMat);
    pinnacle.rotation.y = Math.PI * 0.25;
    pinnacle.position.set(span, pierH + 0.78, 0);
    fg.add(outerPier, pierCap, pinnacle);

    const pts = [
      new THREE.Vector3(span - 0.12, baseY, 0),
      new THREE.Vector3(span * 0.52, (baseY + topY) * 0.5 + 0.62, 0),
      new THREE.Vector3(0.0, topY, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const flyer = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.16, 6, false)), quoinStoneMat);
    flyer.castShadow = true;
    const slopeLen = Math.hypot(span, topY - baseY);
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.16, 0.34)), mat);
    coping.position.set(span * 0.5, (baseY + topY) * 0.5 + 0.42, 0);
    coping.rotation.z = -Math.atan2(topY - baseY, span);
    fg.add(flyer, coping);
    return fg;
  }

  /**
   * 哥特构件⑥：半木构墙面真实 3D 凸出橡木梁架（底枋/腰枋/顶枋 + 窗间立柱 + 斜撑，告别平面贴图！）
   */
  function addHalfTimberFraming(parentGroup, { w, yStart, yEnd, zFront, bays = 3 }) {
    const hSpan = yEnd - yStart;
    const midY = yStart + hSpan * 0.5;
    const beamD = 0.11;
    // 底枋 / 中腰枋 / 顶枋
    [yStart + 0.08, midY, yEnd - 0.08].forEach((by) => {
      const hBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.16, 0.15, beamD)), darkWoodMat);
      hBeam.position.set(0, by, zFront + 0.045);
      hBeam.castShadow = true;
      parentGroup.add(hBeam);
    });
    // 竖向窗间主立柱
    for (let b = 0; b <= bays; b++) {
      const bx = -w * 0.46 + (b / bays) * (w * 0.92);
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, hSpan, beamD + 0.02)), darkWoodMat);
      post.position.set(bx, midY, zFront + 0.05);
      post.castShadow = true;
      parentGroup.add(post);
    }
    // 左右外跨斜向半木构人字撑木（避开窗户开口）
    [-1, 1].forEach((side) => {
      const bx = side * (w * 0.37);
      const braceA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hSpan * 0.42, beamD * 0.9)), darkWoodMat);
      braceA.position.set(bx, yStart + hSpan * 0.26, zFront + 0.04);
      braceA.rotation.z = side * 0.62;
      const braceB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hSpan * 0.42, beamD * 0.9)), darkWoodMat);
      braceB.position.set(bx, yStart + hSpan * 0.74, zFront + 0.04);
      braceB.rotation.z = -side * 0.62;
      parentGroup.add(braceA, braceB);
    });
  }

  // 共享低浮雕倒角石隅石（Beveled Stone Quoins · 彻底淘汰厚重积木方块，仅突出墙面 0.045m！）
  const makeBeveledQuoinGeo = (qw, qh, qd) => {
    const hw = Math.max(0.04, qw * 0.5 - 0.014);
    const hh = Math.max(0.04, qh * 0.5 - 0.014);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, qd - 0.028),
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    g.center();
    return tracker.geo(g);
  };
  const houseQuoinLongGeo = makeBeveledQuoinGeo(0.34, 0.38, 0.14);
  const houseQuoinShortGeo = makeBeveledQuoinGeo(0.20, 0.38, 0.14);
  const towerQuoinLongGeo = makeBeveledQuoinGeo(0.24, 0.36, 0.24);
  const towerQuoinShortGeo = makeBeveledQuoinGeo(0.17, 0.36, 0.17);

  /**
   * 构建一栋带深凹尖拱门窗、精致倒角石隅石、按开敞侧配置的飞扶壁、雕花檐口与排水石兽的哥特雨夜老宅
   */
  function buildVictorianHouse({
    x, z, w, h, d,
    useHalfTimber = false,
    floors = 3,
    cols = 3,
    warmMask = [],
    traceryMask = ['quatrefoil', 'arched_mullion', 'lattice'],
    hasBalcony = false,
    balconyWidth = 2.60,
    hasChimney = true,
    flyingButtressSides = [],
  }) {
    const hg = new THREE.Group();
    hg.position.set(x, 0, z);
    const frontZ = d * 0.5;

    const baseH = 3.4;
    const baseBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, baseH, d)), stoneFacadeMat);
    baseBody.position.y = baseH * 0.5;
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;
    hg.add(baseBody);

    const upperH = h - baseH;
    const upperMat = useHalfTimber ? timberFacadeMat : stoneFacadeMat;
    const upperBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, upperH, d - 0.08)), upperMat);
    upperBody.position.y = baseH + upperH * 0.5;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    hg.add(upperBody);

    if (useHalfTimber) {
      addHalfTimberFraming(hg, { w: w - 0.14, yStart: baseH + 0.10, yEnd: h - 0.16, zFront: frontZ - 0.04, bays: cols });
    }

    // 底层风化青石切块勒脚 + 倒角挑檐线脚 + 切石竖缝暗纹（告别素面灰块！）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.18, 0.62, d + 0.22)), cutStoneArchMat);
    plinth.position.y = 0.31;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, 0.12, d + 0.30)), quoinStoneMat);
    plinthCap.position.y = 0.66;
    const plinthBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.20, 0.055, d + 0.24)), trimStoneMat);
    plinthBevel.position.y = 0.74;
    hg.add(plinth, plinthCap, plinthBevel);

    // 两侧建筑转角【精致低浮雕倒角切石隅石（Beveled Ashlar Quoins）】紧贴墙面微浮雕 0.045m，杜绝厚重积木块！
    const quoinRows = Math.max(10, Math.floor((h - 1.0) / 0.52));
    [-1, 1].forEach((side) => {
      for (let q = 0; q < quoinRows; q++) {
        const isLong = q % 2 === 0;
        const qw = isLong ? 0.34 : 0.20;
        const qy = 0.98 + q * 0.52;
        if (qy > h - 0.36) break;
        const isUpper = qy > baseH;
        const wallHalfW = isUpper ? (w - 0.08) * 0.5 : w * 0.5;
        const wallFrontZ = isUpper ? (frontZ - 0.04) : frontZ;
        const quoin = new THREE.Mesh(isLong ? houseQuoinLongGeo : houseQuoinShortGeo, quoinStoneMat);
        quoin.position.set(side * (wallHalfW - qw * 0.5 + 0.025), qy, wallFrontZ - 0.025);
        hg.add(quoin);
      }
    });

    for (let fl = 1; fl <= floors; fl++) {
      const ly = baseH + (fl - 1) * (upperH / Math.max(1, floors - 1));
      if (ly < h - 0.4) {
        const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.16, 0.18, d + 0.18)), trimStoneMat);
        band.position.y = ly;
        hg.add(band);
      }
    }

    const corniceLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, 0.16, d + 0.28)), trimStoneMat);
    corniceLow.position.y = h - 0.14;
    const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.24, d + 0.48)), quoinStoneMat);
    corniceTop.position.y = h + 0.10;
    const parapet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.20, 0.42, 0.22)), trimStoneMat);
    parapet.position.set(0, h + 0.43, frontZ + 0.10);
    hg.add(corniceLow, corniceTop, parapet);

    const corbelCount = Math.max(6, Math.floor(w * 1.3));
    for (let i = 0; i < corbelCount; i++) {
      const cx = -w * 0.46 + (i / (corbelCount - 1)) * (w * 0.92);
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.28, 0.24)), quoinStoneMat);
      corbel.position.set(cx, h - 0.24, frontZ + 0.12);
      hg.add(corbel);
      if (i < corbelCount - 1) {
        const nx = -w * 0.46 + ((i + 1) / (corbelCount - 1)) * (w * 0.92);
        const arc = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry((nx - cx) * 0.46, 0.04, 6, 10, Math.PI)),
          trimStoneMat
        );
        arc.position.set((cx + nx) * 0.5, h - 0.22, frontZ + 0.14);
        hg.add(arc);
      }
    }

    [-1, 1].forEach((side) => {
      const garg = buildGargoyleSpout(0.82, quoinStoneMat);
      garg.position.set(side * (w * 0.45), h + 0.08, frontZ + 0.16);
      garg.rotation.y = side * 0.32;
      hg.add(garg);
    });

    // 建筑前壁两侧阶梯青石切块扶壁柱墩（内收不越边界）+ 仅在开敞侧生成【哥特飞扶壁】，彻底杜绝飞扶壁捅穿邻宅外墙！
    [-1, 1].forEach((side) => {
      const bx = side * (w * 0.5 - 0.22);
      const bFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.54, 0.44)), cutStoneArchMat);
      bFoot.position.set(bx, 0.27, frontZ + 0.12);
      bFoot.receiveShadow = true;
      const bFootCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.08, 0.48)), quoinStoneMat);
      bFootCap.position.set(bx, 0.58, frontZ + 0.12);
      const bLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, baseH + 0.32, 0.38)), cutStoneArchMat);
      bLower.position.set(bx, (baseH + 0.32) * 0.5, frontZ + 0.11);
      bLower.receiveShadow = true;
      const bBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.10, 0.44)), quoinStoneMat);
      bBelt.position.set(bx, 2.08, frontZ + 0.11);
      const bSlope = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.46, 4)), quoinStoneMat);
      bSlope.rotation.y = Math.PI * 0.25;
      bSlope.position.set(bx, baseH + 0.55, frontZ + 0.11);
      hg.add(bFoot, bFootCap, bLower, bBelt, bSlope);

      if (flyingButtressSides.indexOf(side) !== -1) {
        const flyerPivot = new THREE.Group();
        flyerPivot.position.set(side * (w * 0.5 - 0.08), 0, frontZ - 0.22);
        flyerPivot.rotation.y = side > 0 ? 0 : Math.PI;
        const fb = buildFlyingButtress({
          span: 0.74,
          baseY: baseH + 2.2,
          topY: h - 1.2,
          pierH: baseH + 2.8,
          mat: trimStoneMat,
        });
        flyerPivot.add(fb);
        hg.add(flyerPivot);
      }
    });

    const roofH = 2.85;
    const roofGeo = tracker.geo(new THREE.ConeGeometry(Math.hypot(w, d) * 0.55, roofH, 4));
    const roof = new THREE.Mesh(roofGeo, slateRoofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(w / Math.hypot(w, d) * 1.48, 1, d / Math.hypot(w, d) * 1.48);
    roof.position.y = h + 0.24 + roofH * 0.5;
    hg.add(roof);

    const dormer = new THREE.Group();
    dormer.position.set(0, h + 0.52, d * 0.35);
    const dormBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.32, 1.0)), trimStoneMat);
    dormBox.position.y = 0.66;
    const dormCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.92, 0.95, 4)), slateRoofMat);
    dormCap.rotation.y = Math.PI * 0.25;
    dormCap.position.y = 1.75;
    const dormFin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.45, 5)), darkIronMat);
    dormFin.position.y = 2.42;
    const dormWin = buildGothicPointedWindow({
      width: 0.68, height: 0.96, glassMat: hearthWinMat, hasIronRail: false, traceryStyle: 'arched_mullion',
    });
    dormWin.position.set(0, 0.14, 0.48);
    dormer.add(dormBox, dormCap, dormFin, dormWin);
    hg.add(dormer);

    if (hasChimney) {
      const chim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 2.35, 0.72)), trimStoneMat);
      chim.position.set(w * 0.28, h + 2.15, -d * 0.14);
      const chimRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.18, 0.88)), quoinStoneMat);
      chimRim.position.set(w * 0.28, h + 3.34, -d * 0.14);
      hg.add(chim, chimRim);
    }

    // 各楼层【深凹哥特尖拱窗】差异化分配（5 套室内窗贴图 × 3 套窗格，告别重复！）
    let winIdx = 0;
    for (let fl = 1; fl < floors; fl++) {
      const wy = baseH + (fl - 0.5) * (upperH / (floors - 1)) - 0.82;
      for (let c = 0; c < cols; c++) {
        const wx = -w * 0.33 + (cols > 1 ? (c / (cols - 1)) * (w * 0.66) : 0);
        const mode = warmMask[winIdx % Math.max(1, warmMask.length)] || 'dark';
        const tStyle = traceryMask[(winIdx + fl) % Math.max(1, traceryMask.length)] || 'quatrefoil';
        winIdx++;
        const wMat = windowMatMap[mode] || darkGlassMat;

        const gWin = buildGothicPointedWindow({
          width: 0.92,
          height: 1.62,
          glassMat: wMat,
          hasIronRail: fl === 1,
          traceryStyle: tStyle,
        });
        gWin.position.set(wx, wy, frontZ - 0.04);
        hg.add(gWin);
      }
    }

    if (hasBalcony) {
      const balY = baseH + 0.12;
      const bw = balconyWidth;
      const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.16, 0.84)), quoinStoneMat);
      slab.position.set(0, balY, frontZ + 0.40);
      const slabTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.08, 0.055, 0.90)), trimStoneMat);
      slabTrim.position.set(0, balY + 0.095, frontZ + 0.41);
      hg.add(slab, slabTrim);
      const brSpan = bw * 0.38;
      [-brSpan, 0, brSpan].forEach((bx) => {
        const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.34, 0.48)), trimStoneMat);
        br.position.set(bx, balY - 0.23, frontZ + 0.24);
        hg.add(br);
      });
      const railSpan = bw - 0.08;
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(railSpan, 0.055, 0.055)), darkIronMat);
      railTop.position.set(0, balY + 0.88, frontZ + 0.78);
      const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(railSpan, 0.036, 0.036)), darkIronMat);
      railBot.position.set(0, balY + 0.16, frontZ + 0.78);
      hg.add(railTop, railBot);
      const postCount = Math.max(7, Math.round(railSpan / 0.24));
      for (let i = 0; i <= postCount; i++) {
        const px = -railSpan * 0.5 + (i / postCount) * railSpan;
        const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.76, 6)), darkIronMat);
        post.position.set(px, balY + 0.50, frontZ + 0.78);
        hg.add(post);
      }
      // 阳台左右侧边锻铁封护栏，彻底补全立体结构
      [-railSpan * 0.5, railSpan * 0.5].forEach((sx) => {
        const sideTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.76)), darkIronMat);
        sideTop.position.set(sx, balY + 0.88, frontZ + 0.40);
        const sideMid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.76, 6)), darkIronMat);
        sideMid.position.set(sx, balY + 0.50, frontZ + 0.42);
        hg.add(sideTop, sideMid);
      });
    }

    // 底层【深凹套叠尖拱哥特石门 + 包铁老橡木双开门】
    const gDoor = buildGothicPointedDoor({ width: 1.38, height: 2.55 });
    gDoor.position.set(0, 0.0, frontZ - 0.04);
    hg.add(gDoor);

    group.add(hg);
    return hg;
  }

  // 1 号老宅（西端，紧邻 market 入口；紧贴西街门与 2 号宅，故不设侧向飞扶壁杜绝穿邻墙）
  buildVictorianHouse({
    x: -16.8, z: -6.2, w: 6.4, h: 9.6, d: 4.8,
    useHalfTimber: true, floors: 3, cols: 3,
    warmMask: ['dark', 'honey', 'hearth', 'cold', 'dark', 'warm'],
    traceryMask: ['lattice', 'arched_mullion', 'quatrefoil'],
    hasBalcony: false, hasChimney: true,
    flyingButtressSides: [],
  });

  // 西端石砌街口哥特尖拱门框（导向王都中央材料市场）
  const westArchGroup = new THREE.Group();
  westArchGroup.position.set(-19.8, 0, -0.2);
  const wPillarN = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 5.2, 0.95)), cutStoneArchMat);
  wPillarN.position.set(0, 2.6, -2.9);
  const wPillarS = wPillarN.clone();
  wPillarS.position.z = 2.9;
  const wArchBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.05, 0.72, 6.8)), trimStoneMat);
  wArchBeam.position.set(0, 5.4, 0);
  const wArchSpan = buildPointedGothicArchFrame({
    outerW: 5.8, outerH: 2.35, innerW: 4.75, springH: 0.75, apexH: 1.95,
    depth: 0.9, mat: quoinStoneMat, withHood: true, withTracery: false,
  });
  wArchSpan.rotation.y = Math.PI * 0.5;
  wArchSpan.position.set(-0.45, 3.65, 0);
  const wIronFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.65, 6)), darkIronMat);
  wIronFinial.position.set(0, 6.05, -2.9);
  const wIronFinial2 = wIronFinial.clone();
  wIronFinial2.position.z = 2.9;
  westArchGroup.add(wPillarN, wPillarS, wArchBeam, wArchSpan, wIronFinial, wIronFinial2);
  group.add(westArchGroup);

  // 2 号老宅（旧书报亭背靠的灰石联排宅；仅东侧面对 1.4m 开敞巷隙配置单侧飞扶壁）
  buildVictorianHouse({
    x: -10.0, z: -6.3, w: 6.8, h: 10.2, d: 5.0,
    useHalfTimber: false, floors: 3, cols: 3,
    warmMask: ['warm', 'hearth', 'honey', 'cold', 'dark', 'warm'],
    traceryMask: ['arched_mullion', 'quatrefoil', 'lattice'],
    hasBalcony: true, balconyWidth: 2.60, hasChimney: true,
    flyingButtressSides: [1],
  });

  // 3 号老宅：跨街哥特尖拱过街楼（精琢切石大拱门 + 14 枚放射状拱石 + 3D 凸出半木构阁楼 + 暖金六角锻铁吊灯）
  const archHouse = new THREE.Group();
  archHouse.position.set(-2.0, 0, -6.2);

  const leftPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 5.1, 5.4)), cutStoneArchMat);
  leftPier.position.set(-2.35, 2.55, 0);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  const rightPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 5.1, 5.4)), cutStoneArchMat);
  rightPier.position.set(2.35, 2.55, 0);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;

  [-2.35, 2.35].forEach((px) => {
    const pPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.58, 5.66)), cutStoneArchMat);
    pPlinth.position.set(px, 0.29, 0);
    pPlinth.receiveShadow = true;
    const pPlinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.10, 5.74)), quoinStoneMat);
    pPlinthTrim.position.set(px, 0.61, 0);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.26, 5.62)), quoinStoneMat);
    pCap.position.set(px, 3.16, 0);
    archHouse.add(pPlinth, pPlinthTrim, pCap);
  });

  const archSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 1.35, 5.4)), cutStoneArchMat);
  archSpandrel.position.set(0, 5.1 + 0.675, 0);
  const archUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 3.95, 5.36)), timberFacadeMat);
  archUpper.position.set(0, 6.45 + 1.975, 0);
  archUpper.castShadow = true;
  const archBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.72, 0.22, 5.68)), quoinStoneMat);
  archBand.position.set(0, 6.50, 0);
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.95, 0.34, 5.85)), quoinStoneMat);
  archCornice.position.set(0, 10.45, 0);
  const archRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(4.85, 2.55, 4)), slateRoofMat);
  archRoof.rotation.y = Math.PI * 0.25;
  archRoof.scale.set(1.10, 1, 0.85);
  archRoof.position.set(0, 11.88, 0);
  archHouse.add(leftPier, rightPier, archSpandrel, archUpper, archBand, archCornice, archRoof);

  // 为过街阁楼二层半木构墙面补足真实 3D 凸出橡木梁架（竖柱 + 底/腰/顶横梁 + 窗间斜撑 + X 构撑，凸出 0.11m！）
  addHalfTimberFraming(archHouse, { w: 6.18, yStart: 6.62, yEnd: 10.26, zFront: 2.68, bays: 3 });
  // 阁楼窗下挑梁短撑与中央对称人字撑
  [-0.95, 0.95].forEach((tx) => {
    const midPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 3.64, 0.12)), darkWoodMat);
    midPost.position.set(tx, 8.44, 2.72);
    midPost.castShadow = true;
    const diagU = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.05, 0.10)), darkWoodMat);
    diagU.position.set(tx + (tx < 0 ? -0.34 : 0.34), 9.65, 2.71);
    diagU.rotation.z = tx < 0 ? 0.68 : -0.68;
    archHouse.add(midPost, diagU);
  });

  [-1, 1].forEach((side) => {
    for (let q = 0; q < 17; q++) {
      const isLong = q % 2 === 0;
      const qw = isLong ? 0.34 : 0.20;
      const qy = 0.88 + q * 0.54;
      if (qy > 10.12) break;
      const quoin = new THREE.Mesh(isLong ? houseQuoinLongGeo : houseQuoinShortGeo, quoinStoneMat);
      quoin.position.set(side * (3.20 - qw * 0.5 + 0.024), qy, 2.66);
      archHouse.add(quoin);
    }
    const garg = buildGargoyleSpout(0.84, quoinStoneMat);
    garg.position.set(side * 3.06, 10.38, 2.84);
    garg.rotation.y = side * 0.34;
    archHouse.add(garg);
  });

  const frontPointedPortal = buildPointedGothicArchFrame({
    outerW: 4.10, outerH: 4.82, innerW: 3.16, springH: 3.12, apexH: 4.56,
    depth: 0.46, mat: cutStoneArchMat, withHood: false, withTracery: false,
  });
  frontPointedPortal.position.set(0, 0.0, 2.46);
  archHouse.add(frontPointedPortal);

  const archSpanX = 1.66;
  const archSpringY = 3.12;
  const archCrownY = 4.80;
  for (let side = -1; side <= 1; side += 2) {
    for (let v = 0; v < 7; v++) {
      const t = (v + 0.5) / 7.5;
      const omt = 1 - t;
      const px = side * (omt * omt * archSpanX + 2 * omt * t * (archSpanX * 0.92));
      const py = omt * omt * archSpringY + 2 * omt * t * (archCrownY - 0.14) + t * t * archCrownY;
      const dx = side * (-2 * omt * archSpanX + 2 * (1 - 2 * t) * (archSpanX * 0.92));
      const dy = -2 * omt * archSpringY + 2 * (1 - 2 * t) * (archCrownY - 0.14) + 2 * t * archCrownY;
      const normalAng = Math.atan2(dy, dx) + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const vStone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.26, 0.42, 0.52)),
        v % 2 === 0 ? quoinStoneMat : cutStoneArchMat
      );
      vStone.position.set(px, py, 2.74);
      vStone.rotation.z = normalAng - Math.PI * 0.5;
      archHouse.add(vStone);
    }
  }
  // 精琢倒角深青石拱心石 + 做旧暗古铜纹章圆徽（消除原圆锥体强反光白三角）
  const keyShape = new THREE.Shape();
  keyShape.moveTo(-0.18, -0.26);
  keyShape.lineTo(0.18, -0.26);
  keyShape.lineTo(0.24, 0.28);
  keyShape.lineTo(-0.24, 0.28);
  keyShape.closePath();
  const keystoneMainGeo = tracker.geo(new THREE.ExtrudeGeometry(keyShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  keystoneMainGeo.center();
  const keystoneMain = new THREE.Mesh(keystoneMainGeo, cutStoneArchMat);
  keystoneMain.position.set(0, 4.90, 2.76);
  const keystoneCrestMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b6336,
    roughness: 0.48,
    metalness: 0.72,
  }));
  const keystoneCrest = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 8)), keystoneCrestMat);
  keystoneCrest.rotation.x = Math.PI * 0.5;
  keystoneCrest.position.set(0, 4.92, 3.00);
  archHouse.add(keystoneMain, keystoneCrest);

  const tunnelDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cutStoneArchTex,
    color: 0x263248,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 2.4, 2.0, { normalStrength: 0.65 })));

  [-1.72, 1.72].forEach((wx) => {
    const tWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.75, 13.0)), tunnelDarkStoneMat);
    tWall.position.set(wx, 2.38, -3.7);
    archHouse.add(tWall);
  });
  const tunnelCeiling = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.35, 13.0)), recessDarkMat);
  tunnelCeiling.position.set(0, 4.88, -3.7);
  archHouse.add(tunnelCeiling);

  [1.4, -1.5, -4.5, -7.6].forEach((rz, idx) => {
    const ribMat = idx === 0 ? trimStoneMat : tunnelDarkStoneMat;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.60, 0.21, 10, 24, Math.PI)), ribMat);
    rib.position.set(0, 3.12, rz);
    archHouse.add(rib);
    [-1.56, 1.56].forEach((px) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.15, 0.28)), ribMat);
      col.position.set(px, 1.57, rz);
      archHouse.add(col);
    });
  });

  // 拱洞深处左右石壁暖琥珀微型壁灯点（统一暖金琥珀色，告别紫粉溢色）
  const tunnelSconceHalos = [];
  [-1.8, -5.2, -8.2].forEach((sz, idx) => {
    [-1.46, 1.46].forEach((sx, sideIdx) => {
      const sCore = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.052, 8, 6)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf4b656 }))
      );
      sCore.position.set(sx, 2.42 - idx * 0.08, sz);
      const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.() || null,
        color: idx === 2 ? 0xeaa248 : 0xe59c3e,
        transparent: true,
        opacity: 0.28 - idx * 0.04,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sHalo = new THREE.Sprite(sHaloMat);
      sHalo.position.set(sx * 0.94, 2.42 - idx * 0.08, sz);
      const sc = 0.98 - idx * 0.12;
      sHalo.scale.set(sc, sc, 1);
      archHouse.add(sCore, sHalo);
      tunnelSconceHalos.push({ mat: sHaloMat, base: 0.26 - idx * 0.04, phase: idx * 1.4 + sideIdx });
    });
  });

  const tunnelFloorGeo = tracker.geo(new THREE.PlaneGeometry(3.46, 13.0, 1, 1));
  tunnelFloorGeo.rotateX(-Math.PI * 0.5);
  const tunnelFloorMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uMap: { value: cobbleMap },
      uTime: { value: 0 },
      uFogCol: { value: new THREE.Color(0x162440) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform vec3 uFogCol;
      varying vec2 vUv;
      void main() {
        float depthT = vUv.y;
        vec2 tileUv = vec2(vUv.x * 2.2, vUv.y * 6.5);
        vec3 stone = texture2D(uMap, tileUv).rgb * vec3(0.32, 0.39, 0.52);
        float shade = mix(0.95, 0.24, smoothstep(0.0, 0.85, depthT));
        float cx = abs(vUv.x - 0.5) * 2.0;
        float warmRefl = exp(-cx * cx * 3.8) * smoothstep(0.12, 0.78, depthT) * (0.78 + 0.22 * sin(vUv.y * 28.0 - uTime * 2.4));
        vec3 col = stone * shade + vec3(0.56, 0.38, 0.22) * warmRefl * 0.34;
        col = mix(col, uFogCol, smoothstep(0.55, 0.96, depthT));
        float endFade = 1.0 - smoothstep(0.76, 1.0, depthT);
        gl_FragColor = vec4(col, endFade);
      }
    `,
  }));
  const tunnelFloor = new THREE.Mesh(tunnelFloorGeo, tunnelFloorMat);
  tunnelFloor.position.set(0, 0.006, -3.9);
  tunnelFloor.renderOrder = 1;
  archHouse.add(tunnelFloor);

  const tunnelExitMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x28436e) },
      uWarmCol: { value: new THREE.Color(0xdca86c) },
      uOpacity: { value: 0.60 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uWarmCol;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float groundVeil = smoothstep(0.72, 0.0, vUv.y);
        float centerWarm = exp(-pow((vUv.x - 0.5) * 2.4, 2.0)) * exp(-pow((vUv.y - 0.42) * 2.8, 2.0));
        vec3 col = mix(uColor, uWarmCol, centerWarm * 0.30);
        float alpha = clamp((groundVeil * 0.78 + 0.14) * uOpacity, 0.0, 0.80);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const tunnelExitMist = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.6, 4.9)), tunnelExitMistMat);
  tunnelExitMist.position.set(0, 2.4, -9.8);
  archHouse.add(tunnelExitMist);

  // 【拱门中轴六角锻铁花丝吊灯】（改回暖琥珀金火光防过曝 <= 0.88 + 加粗连续金属挂链彻底消除虚线断裂感！）
  const archLanternPivot = new THREE.Group();
  archLanternPivot.position.set(0, 4.42, 1.62);
  // 顶部嵌入式铸铁天花锚座 + 连续加粗铁挂杆芯 + 12 枚紧密咬合厚铁链环（0 虚线断裂）
  const alCeilingMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.10, 8)), darkIronMat);
  alCeilingMount.position.y = -0.02;
  const alTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.016, 8, 14)), darkIronMat);
  alTopRing.position.y = -0.08;
  const alChainCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8)), darkIronMat);
  alChainCore.position.y = -0.36;
  archLanternPivot.add(alCeilingMount, alTopRing, alChainCore);
  for (let lk = 0; lk < 11; lk++) {
    const link = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.012, 6, 12)), darkIronMat);
    link.position.y = -0.11 - lk * 0.052;
    link.rotation.y = (lk % 2) * Math.PI * 0.5;
    archLanternPivot.add(link);
  }
  const lanternBodyY = -0.96;
  const alCrownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), brassMat);
  alCrownFinial.position.y = lanternBodyY + 0.36;
  const alHoodUpper = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.155, 0.14, 6)), darkIronMat);
  alHoodUpper.position.y = lanternBodyY + 0.26;
  const alHoodLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.255, 0.10, 6)), darkIronMat);
  alHoodLower.position.y = lanternBodyY + 0.16;
  const alBrassRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.014, 6, 6)), brassMat);
  alBrassRimTop.rotation.x = Math.PI * 0.5;
  alBrassRimTop.position.y = lanternBodyY + 0.11;

  // 暖琥珀磨砂灯罩（严格压低 emissiveIntensity <= 0.88，绝不触发 Bloom 烧白）
  const alGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: lanternGlassTex,
    emissiveMap: lanternGlassTex,
    color: 0xf2c682,
    emissive: new THREE.Color(0xe68824),
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.78,
    roughness: 0.36,
    metalness: 0.05,
  }));
  const alGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.125, 0.34, 6)), alGlassMat);
  alGlass.position.y = lanternBodyY - 0.06;
  // 双层暖金→琥珀橙火苗层次（toneMapped: true 防死白）
  const alFlameOuter = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.056, 8, 8)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe66a16, transparent: true, opacity: 0.82 }))
  );
  alFlameOuter.scale.set(0.76, 1.55, 0.76);
  alFlameOuter.position.y = lanternBodyY - 0.06;
  const alFlameCore = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd272 }))
  );
  alFlameCore.scale.set(0.72, 1.35, 0.72);
  alFlameCore.position.y = lanternBodyY - 0.08;
  // 加粗 6 根深锻铁垂直窗格棱骨
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.37, 6)), darkIronMat);
    rib.position.set(Math.cos(a) * 0.158, lanternBodyY - 0.06, Math.sin(a) * 0.158);
    rib.rotation.z = Math.cos(a) * 0.13;
    rib.rotation.x = -Math.sin(a) * 0.13;
    archLanternPivot.add(rib);
  }
  const alMidBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.012, 6, 6)), darkIronMat);
  alMidBand.rotation.x = Math.PI * 0.5;
  alMidBand.position.y = lanternBodyY - 0.05;
  const alBottomCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.145, 0.12, 6)), darkIronMat);
  alBottomCup.rotation.x = Math.PI;
  alBottomCup.position.y = lanternBodyY - 0.28;
  const alDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), brassMat);
  alDrop.scale.set(0.75, 1.5, 0.75);
  alDrop.position.y = lanternBodyY - 0.38;

  const alHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xea9a3c,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const alHalo = new THREE.Sprite(alHaloMat);
  alHalo.position.y = lanternBodyY - 0.06;
  alHalo.scale.set(1.48, 1.48, 1);
  archLanternPivot.add(
    alCrownFinial, alHoodUpper, alHoodLower, alBrassRimTop,
    alGlass, alFlameOuter, alFlameCore, alMidBand, alBottomCup, alDrop, alHalo
  );
  archHouse.add(archLanternPivot);

  // 跨楼二层三扇差异化哥特拱窗（左蜂蜜金双拱 / 中暖琥珀四叶玫瑰 / 右冷月密格铅棂）
  const archWinSpecs = [
    { col: -1, mat: honeyWinMat, style: 'arched_mullion' },
    { col:  0, mat: warmWinMat,  style: 'quatrefoil' },
    { col:  1, mat: coldWinMat,  style: 'lattice' },
  ];
  archWinSpecs.forEach(({ col, mat: pMat, style }) => {
    const aWin = buildGothicPointedWindow({
      width: 0.96,
      height: 1.72,
      glassMat: pMat,
      hasIronRail: true,
      traceryStyle: style,
    });
    aWin.position.set(col * 1.90, 7.05, 2.66);
    archHouse.add(aWin);
  });

  // 过街楼与建筑入口门牌已按全局无门牌无匾额规范彻底移除

  [-1.78, 1.78].forEach((bx) => {
    const bolShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.13, 0.92, 10)), darkIronMat);
    bolShaft.position.set(bx, 0.46, 3.02);
    const bolCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
    bolCap.position.set(bx, 0.96, 3.02);
    archHouse.add(bolShaft, bolCap);
  });
  group.add(archHouse);

  // 【旧钟楼前庭石墙与锻铁围栏】（x = +1.4 ~ +9.2，低矮通透彻底打开右侧黄金纵深景窗）
  const forecourtGroup = new THREE.Group();
  const annexWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 2.75, 0.72)), cutStoneArchMat);
  annexWall.position.set(2.60, 1.375, -3.76);
  annexWall.castShadow = true;
  annexWall.receiveShadow = true;
  const annexCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.18, 0.88)), quoinStoneMat);
  annexCoping.position.set(2.60, 2.82, -3.76);
  const annexSlateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.12, 0.96)), slateRoofMat);
  annexSlateTop.position.set(2.60, 2.98, -3.72);
  annexSlateTop.rotation.x = 0.22;
  forecourtGroup.add(annexWall, annexCoping, annexSlateTop);

  const dwarfWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.90, 0.86, 0.44)), cutStoneArchMat);
  dwarfWall.position.set(6.22, 0.43, -3.72);
  dwarfWall.receiveShadow = true;
  const dwarfCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.04, 0.12, 0.56)), quoinStoneMat);
  dwarfCoping.position.set(6.22, 0.90, -3.72);
  const railTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.82, 0.055, 0.055)), darkIronMat);
  railTopBar.position.set(6.22, 1.72, -3.72);
  const railMidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.82, 0.04, 0.04)), darkIronMat);
  railMidBar.position.set(6.22, 1.18, -3.72);
  forecourtGroup.add(dwarfWall, dwarfCoping, railTopBar, railMidBar);

  for (let i = 0; i < 18; i++) {
    const sx = 3.92 + i * 0.258;
    const picket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 5)), darkIronMat);
    picket.position.set(sx, 1.34, -3.72);
    const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 4)), darkIronMat);
    spear.position.set(sx, 1.80, -3.72);
    forecourtGroup.add(picket, spear);
  }
  [3.78, 5.62, 8.68].forEach((px, idx) => {
    const pH = idx === 2 ? 2.85 : 1.92;
    const pierFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.34, 0.70)), cutStoneArchMat);
    pierFoot.position.set(px, 0.17, -3.70);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, pH, 0.58)), quoinStoneMat);
    pier.position.set(px, pH * 0.5, -3.70);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.42, 0.44, 4)), trimStoneMat);
    pCap.rotation.y = Math.PI * 0.25;
    pCap.position.set(px, pH + 0.22, -3.70);
    forecourtGroup.add(pierFoot, pier, pCap);
  });

  // 3. 4 号老宅西角暗铃拉索机构（微交互 #1 `belltower_thirteen`）：
  //    拉索彻底改道至低层前庭东门柱滑轮 + 自然悬链挂向钟楼东侧低层扶壁檐口 (x=7.64, y=3.44, z=-9.12)，
  //    再沿东侧墙外贴壁垂直导索管上行至钟室底檐，100% 彻底远离正面钟表表盘与石框投影区！
  const bellRopeGroup = new THREE.Group();
  bellRopeGroup.position.set(9.18, 0, -3.42);
  const ropeVert = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 6)), darkIronMat);
  ropeVert.position.set(0, 1.94, 0.02);
  const ropeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.030, 8, 18)), brassMat);
  ropeRing.position.set(0, 1.24, 0.02);
  const ropeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ropeGlow = new THREE.Sprite(ropeGlowMat);
  ropeGlow.position.set(0, 1.24, 0.06);
  ropeGlow.scale.set(0.86, 0.86, 1);
  bellRopeGroup.add(ropeVert, ropeRing, ropeGlow);
  forecourtGroup.add(bellRopeGroup);

  // 静态铁墙锚座、中继滑轮、自然悬链铁索与钟楼东侧贴壁导索管（绝不劈穿或遮挡钟面！）
  const ropeAnchor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.26, 0.24)), darkIronMat);
  ropeAnchor.position.set(9.18, 2.55, -3.50);
  const ropeGuide = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.026, 6, 14)), darkIronMat);
  ropeGuide.position.set(9.18, 2.55, -3.40);
  const pierPulley = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 6, 12)), darkIronMat);
  pierPulley.position.set(8.68, 2.86, -3.70);
  pierPulley.rotation.y = Math.PI * 0.35;
  const towerLowPulley = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.024, 6, 12)), darkIronMat);
  towerLowPulley.position.set(7.64, 3.44, -9.12);
  towerLowPulley.rotation.y = Math.PI * 0.5;

  // 低位自然悬链垂度铁索（全程 y ∈ [2.58, 3.44]、x ∈ [7.64, 9.18]，远低于钟面底缘 y=5.91 与右缘 x=6.74）
  const lowCatenaryCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(9.18, 2.58, -3.40),
    new THREE.Vector3(8.68, 2.86, -3.70),
    new THREE.Vector3(8.18, 2.74, -6.48),
    new THREE.Vector3(7.64, 3.44, -9.12),
  ]);
  const ropeCable = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowCatenaryCurve, 18, 0.016, 6, false)), darkIronMat);
  ropeCable.name = 'belltower_rerouted_low_cable';

  // 钟楼东侧贴壁竖直导索铁管（紧贴东壁外侧 x=7.62, z=-9.36 上行至钟室底檐 y=8.48，严避正面表盘与石框）
  const eastConduit = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 5.04, 6)), darkIronMat);
  eastConduit.position.set(7.62, 3.44 + 2.52, -9.36);
  eastConduit.name = 'belltower_east_wall_cable_conduit';
  forecourtGroup.add(ropeAnchor, ropeGuide, pierPulley, towerLowPulley, ropeCable, eastConduit);
  group.add(forecourtGroup);

  // 4 号老宅（东移收束至 x=11.12, w=4.24 -> [9.00, 13.24]，与 5 号宅留出 0.28m 净巷隙彻底根除 30cm 互叠！仅西侧开敞面设飞扶壁）
  buildVictorianHouse({
    x: 11.12, z: -6.2, w: 4.24, h: 9.6, d: 4.6,
    useHalfTimber: false, floors: 3, cols: 2,
    warmMask: ['honey', 'cold', 'hearth', 'warm'],
    traceryMask: ['lattice', 'quatrefoil', 'arched_mullion'],
    hasBalcony: false, hasChimney: true,
    flyingButtressSides: [-1],
  });

  // 5 号老宅（东侧高宅 x=16.80, w=6.56 -> [13.52, 20.08]；阳台收束至 w=2.16 与排水管/消防梯留足净距零穿模！）
  buildVictorianHouse({
    x: 16.80, z: -6.2, w: 6.56, h: 10.4, d: 5.0,
    useHalfTimber: true, floors: 3, cols: 3,
    warmMask: ['cold', 'hearth', 'honey', 'warm', 'dark', 'cold'],
    traceryMask: ['quatrefoil', 'lattice', 'arched_mullion'],
    hasBalcony: true, balconyWidth: 2.16, hasChimney: true,
    flyingButtressSides: [],
  });

  // 东端学院广场方向的铁艺石柱门墩（导向 academy_gate）
  const eastGateGroup = new THREE.Group();
  eastGateGroup.position.set(19.7, 0, 0);
  [-2.6, 2.6].forEach((pz) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 4.1, 0.86)), cutStoneArchMat);
    col.position.set(0, 2.05, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.24, 1.06)), quoinStoneMat);
    cap.position.set(0, 4.18, pz);
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9fd8f8, emissive: 0x38bdf8, emissiveIntensity: 0.78, roughness: 0.24,
    })));
    orb.position.set(0, 4.62, pz);
    eastGateGroup.add(col, cap, orb);
  });
  group.add(eastGateGroup);

  /* ==========================================================================
   * 阶段二（再精细化）：西段街边书卷摊升级为方案 C 旅商双轮木车书摊（H.createArtisanWagonStall）
   *   - waresType: 'scrolls'，严格 y=0 双轮铁箍接地、零条纹棚、无招牌
   *   - 前移至 (-14.15, 0, -1.98) 彻底避开北路缘 (-2.94) 与东侧路灯 #1 (-11.05)，零车轮切路缘！
   *   - 保留独立贴墙铸铁黄铜瓦斯总闸箱（微交互 #4，贴靠 1 号楼实墙）与避雨木长凳（离北路缘 16cm）
   * ========================================================================== */

  // --- A. 西段卷轴书摊（方案 C H.createArtisanWagonStall，x: -14.15, z: -1.72，实测最外后轮毂 z=-2.913 > -2.94 零穿路缘！）---
  const newsstand = new THREE.Group();
  newsstand.name = 'belltower_scroll_wagon_group';
  newsstand.position.set(-14.15, 0, -1.72);

  const scrollWagon = H.createArtisanWagonStall(tracker, {
    width: 2.95,
    depth: 1.55,
    tarpColor: 0xeae0cc,
    accentColor: 0x1e4096,
    waresType: 'scrolls',
    withLight: false,
  });
  scrollWagon.name = 'belltower_scroll_wagon';
  newsstand.add(scrollWagon);
  updateCallbacks.push((_dt, elapsed, env) => {
    if (typeof scrollWagon.update === 'function') scrollWagon.update(elapsed, env);
  });

  // 兼容 update() 中对书摊微光与小灯的联动控制（直接复用方案 C 挂灯发光核，零报错、零过曝）
  const boothGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0a648,
    emissive: new THREE.Color(0xf0a648),
    emissiveIntensity: 0.72,
    roughness: 0.30,
  }));
  const boothMiniLampMat = (scrollWagon.lantern && scrollWagon.lantern.coreMat) || boothGlowMat;
  const boothMiniLampHalos = [];

  // 躲雨木长凳（前移至 x=-6.10, z=-2.50，后腿 z=-2.78 距北路缘 -2.94 留足 16cm 净距，且离 x=-7.80 路灯 0.84m 零穿模！）
  const shelterBench = H.createWoodenBench(tracker, { scale: 0.92 });
  shelterBench.position.set(-6.10, 0, -2.50);
  shelterBench.traverse((ch) => {
    if (!ch || !ch.isMesh || !ch.material) return;
    if (ch.material.metalness < 0.3) {
      ch.material.color.setHex(0x8a6443);
      ch.material.roughness = 0.56;
    } else {
      ch.material.color.setHex(0x1e2636);
      ch.material.roughness = 0.34;
      ch.material.metalness = 0.84;
    }
    ch.material.needsUpdate = true;
  });
  group.add(shelterBench);

  // 独立贴靠 1 号楼实墙的维多利亚铸铁黄铜瓦斯总闸箱（微交互 #4，世界坐标 (-15.72, 1.24, -3.56)，双管直插地基 y=0，背板锚入 z=-3.80 实墙！）
  const valveBox = new THREE.Group();
  valveBox.name = 'gaslamp_wall_valve_box';
  valveBox.position.set(-15.72, 1.24, -3.56);
  const valveWallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.84, 0.08)), darkIronMat);
  valveWallPlate.position.set(0, 0, -0.20);
  [-0.14, 0.14].forEach((px) => {
    const pipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 1.24, 10)), darkIronMat);
    pipe.position.set(px, -0.62, -0.08);
    const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.06, 10)), brassMat);
    flange.position.set(px, -1.21, -0.08);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(px, -0.44, -0.08);
    valveBox.add(pipe, flange, collar);
  });
  const vBoxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.66, 0.28)), darkIronMat);
  const vBoxCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.07, 0.34)), darkIronMat);
  vBoxCap.position.set(0, 0.35, 0.01);
  const vGaugeRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 16)), brassMat);
  vGaugeRim.rotation.x = Math.PI * 0.5;
  vGaugeRim.position.set(0.11, 0.15, 0.145);
  const vGaugeDial = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.068, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8dcc2, emissive: 0x3b311e, emissiveIntensity: 0.24, roughness: 0.55 }))
  );
  vGaugeDial.position.set(0.11, 0.15, 0.170);
  const vWheelGroup = new THREE.Group();
  vWheelGroup.position.set(-0.27, 0.04, 0);
  const vRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.025, 8, 20)), brassMat);
  vRim.rotation.y = Math.PI * 0.5;
  const vSpoke1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6)), brassMat);
  const vSpoke2 = vSpoke1.clone();
  vSpoke2.rotation.x = Math.PI * 0.5;
  vWheelGroup.add(vRim, vSpoke1, vSpoke2);

  const vLeverPivot = new THREE.Group();
  vLeverPivot.position.set(-0.08, -0.10, 0.16);
  const vLeverArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.32, 0.044)), brassMat);
  vLeverArm.position.y = 0.14;
  const vLeverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b1b, roughness: 0.36,
  })));
  vLeverKnob.position.y = 0.30;
  vLeverPivot.add(vLeverArm, vLeverKnob);

  const vStatusMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4cf76,
    emissive: new THREE.Color(0xe69c28),
    emissiveIntensity: 0.80,
    roughness: 0.28,
  }));
  const vStatusBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 8)), vStatusMat);
  vStatusBulb.position.set(-0.11, 0.22, 0.155);
  valveBox.add(valveWallPlate, vBoxBody, vBoxCap, vGaugeRim, vGaugeDial, vWheelGroup, vLeverPivot, vStatusBulb);
  group.add(valveBox);
  group.add(newsstand);

  // 沿街商铺悬挑招牌与配套墙锚铁支架已按全局无牌匾规范彻底移除

  // --- B. 重构维多利亚铸铁立柱邮筒 & 松动砖石墙洞（微交互 #3，邮筒落座北路缘顶面 y=0.172 且按 1.65m 主角校尺至 1.44m 真实柱高，零切路缘！）---
  const mailCorner = new THREE.Group();
  mailCorner.position.set(2.8, 0, -3.52);

  // 铸铁颗粒凹凸质感深红维多利亚邮筒（接入 iron PBR 铸铁颗粒法线 + 顶冠雕花）
  const postboxMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x7c1d25,
    roughness: 0.46,
    metalness: 0.56,
  }, 'iron', 3.5, 3.5, { normalStrength: 0.72, bumpScale: 0.028 })));
  wetStoneMaterials.push({ mat: postboxMat, dryRough: 0.52, wetRough: 0.30 });

  const postboxGroup = new THREE.Group();
  // 精准立于北路缘石台顶面 (world x=2.18, y=0.172, z=-3.25)，缩尺 0.76× 使总柱高 1.44m（对照 1.65m 主角比例真实，底径 0.48m 全落于 0.62m 路缘内零削边！）
  postboxGroup.position.set(-0.62, 0.172, 0.27);
  postboxGroup.scale.setScalar(0.76);
  const pbBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.32, 0.10),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.28, 0.30),
    new THREE.Vector2(0.24, 0.34),
  ];
  const pbBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pbBaseProfile, 24)), darkIronMat);
  pbBase.castShadow = true;
  pbBase.receiveShadow = true;

  const pbBodyProfile = [
    new THREE.Vector2(0.245, 0.33),
    new THREE.Vector2(0.256, 0.38),
    new THREE.Vector2(0.242, 0.42),
    new THREE.Vector2(0.238, 1.36),
    new THREE.Vector2(0.272, 1.40),
    new THREE.Vector2(0.294, 1.44),
    new THREE.Vector2(0.294, 1.49),
    new THREE.Vector2(0.262, 1.55),
    new THREE.Vector2(0.198, 1.65),
    new THREE.Vector2(0.108, 1.72),
    new THREE.Vector2(0.044, 1.75),
    new THREE.Vector2(0.056, 1.79),
    new THREE.Vector2(0.032, 1.83),
    new THREE.Vector2(0.002, 1.87),
  ];
  const pbBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pbBodyProfile, 24)), postboxMat);
  pbBody.castShadow = true;
  pbBody.receiveShadow = true;

  // 顶冠铸铁哥特雕花莲瓣环带 + 顶冠鎏金橡果雕花尖顶 + 垂直铸铁肋纹
  const pbCrownRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.264, 0.015, 8, 24)), darkIronMat);
  pbCrownRing.rotation.x = Math.PI * 0.5;
  pbCrownRing.position.y = 1.52;
  const pbFinialAcorn = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 1)), brassMat);
  pbFinialAcorn.scale.set(0.85, 1.35, 0.85);
  pbFinialAcorn.position.y = 1.89;
  for (let c = 0; c < 8; c++) {
    const ca = (c / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), brassMat);
    petal.scale.set(0.75, 1.3, 0.75);
    petal.position.set(Math.sin(ca) * 0.255, 1.56, Math.cos(ca) * 0.255);
    postboxGroup.add(petal);
  }

  // 投信口防雨唇檐 + 深凹黑铁信槽 + 鎏金皇家星徽（移除带字取信时刻小牌）
  const pbSlotHood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.055, 0.10)), darkIronMat);
  pbSlotHood.position.set(0, 1.29, 0.24);
  pbSlotHood.rotation.x = 0.22;
  const pbSlot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.04)), recessDarkMat);
  pbSlot.position.set(0, 1.24, 0.245);
  const pbCrest = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 12)), brassMat);
  pbCrest.rotation.x = Math.PI * 0.5;
  pbCrest.position.set(0, 1.04, 0.242);
  const pbCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.248, 0.014, 8, 24)), brassMat);
  pbCollar.rotation.x = Math.PI * 0.5;
  pbCollar.position.y = 1.38;
  postboxGroup.add(pbBase, pbBody, pbCrownRing, pbFinialAcorn, pbSlotHood, pbSlot, pbCrest, pbCollar);
  mailCorner.add(postboxGroup);

  // 墙面松动砖石暗格（贴合守钟人附墙，交互时滑移并泄出琥珀微光）
  const brickHoleBackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0b0d14,
  }));
  const brickHoleBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 0.36)), brickHoleBackMat);
  brickHoleBack.position.set(0.32, 1.24, 0.10);
  const looseBrick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.32, 0.24)), cutStoneArchMat);
  looseBrick.position.set(0.32, 1.24, 0.16);

  const holeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const holeGlow = new THREE.Sprite(holeGlowMat);
  holeGlow.position.set(0.32, 1.24, 0.30);
  holeGlow.scale.set(0.95, 0.95, 1);
  mailCorner.add(brickHoleBack, looseBrick, holeGlow);

  // 密信火漆蜡屑粒子（交互时飘旋飞落，平时隐藏）
  const waxShards = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9f1d24,
    emissive: 0x5c0f15,
    emissiveIntensity: 0.35,
    roughness: 0.38,
  }));
  for (let i = 0; i < 8; i++) {
    const sh = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), waxMat);
    sh.visible = false;
    mailCorner.add(sh);
    waxShards.push({
      mesh: sh,
      vx: 0, vy: 0, vz: 0,
      life: 0,
    });
  }
  // 浮现片刻的密信纸影
  const letterGhostMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: newspaperTex,
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  }));
  const letterGhost = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 0.52)), letterGhostMat);
  letterGhost.position.set(0.32, 1.35, 0.36);
  mailCorner.add(letterGhost);
  group.add(mailCorner);

  // --- C. 东侧 5 号老宅外墙：铸铁消防爬梯 & 生锈铜质排水管（微交互 #5，精准落于窗间实墙净距，零切窗零穿阳台！）---
  const pipeLadderGroup = new THREE.Group();
  pipeLadderGroup.position.set(15.46, 0, -3.66);

  // 生锈铜质排水主管道、屋檐雨水斗、墙箍与底部弯头（落于左窗右框 15.20 与阳台左缘 15.72 正中 x=15.46）
  const drainPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 9.8, 12)), rustCopperMat);
  drainPipe.position.set(0, 5.15, 0.08);
  const rainHopper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.11, 0.40, 8)), rustCopperMat);
  rainHopper.position.set(0, 10.12, 0.11);
  const bottomSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.084, 0.084, 0.48, 10)), rustCopperMat);
  bottomSpout.rotation.x = 0.72;
  bottomSpout.position.set(0, 0.34, 0.25);
  pipeLadderGroup.add(drainPipe, rainHopper, bottomSpout);

  for (let y = 1.4; y <= 9.2; y += 2.0) {
    const clamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.022, 6, 14)), darkIronMat);
    clamp.rotation.x = Math.PI * 0.5;
    clamp.position.set(0, y, 0.08);
    pipeLadderGroup.add(clamp);
  }

  // 5 号楼铸铁消防铁梯精准落于阳台右缘 (17.88) 与右窗左框 (18.405) 净实墙正中 (world x=18.14 -> local ladderX=2.68)，
  // 梯宽 0.27m (纵杆 18.005/18.275)，休憩平台收束至 w=0.52m 置于二三层实墙腰带 y=6.18，彻底零穿阳台、零切窗户！
  const ladderX = 2.68;
  [-0.135, 0.135].forEach((ox) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 8.2, 6)), darkIronMat);
    rail.position.set(ladderX + ox, 5.5, 0.08);
    pipeLadderGroup.add(rail);
    [2.0, 4.4, 6.8, 9.0].forEach((sy) => {
      const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.22)), darkIronMat);
      tie.position.set(ladderX + ox, sy, -0.02);
      pipeLadderGroup.add(tie);
    });
  });
  for (let r = 0; r < 19; r++) {
    const rung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.29, 5)), darkIronMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(ladderX, 1.7 + r * 0.42, 0.08);
    pipeLadderGroup.add(rung);
  }
  const firePlatform = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.07, 0.54)), darkIronMat);
  firePlatform.position.set(ladderX, 6.18, 0.26);
  const fireGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.034, 0.034)), darkIronMat);
  fireGuard.position.set(ladderX, 6.94, 0.51);
  pipeLadderGroup.add(firePlatform, fireGuard);
  [-0.24, 0.24].forEach((sx) => {
    const sideGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.03, 0.50)), darkIronMat);
    sideGuard.position.set(ladderX + sx, 6.94, 0.26);
    const kneeBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.42, 0.035)), darkIronMat);
    kneeBrace.position.set(ladderX + sx, 5.96, 0.14);
    kneeBrace.rotation.x = 0.62;
    pipeLadderGroup.add(sideGuard, kneeBrace);
  });
  for (let p = -1; p <= 1; p++) {
    const gPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.76, 5)), darkIronMat);
    gPost.position.set(ladderX + p * 0.24, 6.56, 0.51);
    pipeLadderGroup.add(gPost);
  }
  group.add(pipeLadderGroup);

  /* ==========================================================================
   * 阶段一 ~ 三（核心主角地标）：哥特四面镂空钟室旧钟楼（黄金三分构图位 x: 5.5, z: -11.2，总高 13.85m）
   * 1920×1080 Hero 镜头一眼完整清晰呈现：发光十三刻度钟盘 + 哥特尖拱钟室 + 悬荡大铜钟 + 八角尖顶十字（位于右上 HUD 下方安全区内！）
   * ========================================================================== */

  const belltower = new THREE.Group();
  belltower.position.set(5.5, 0, -11.2);
  group.add(belltower);

  // 1. 厚重深灰石砌底座（y: 0 ~ 3.4）+ 四角哥特阶梯扶壁与石隅石 + 飞扶壁
  const btBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 3.4, 4.1)), belltowerStoneMat);
  btBase.position.y = 1.7;
  btBase.castShadow = true;
  btBase.receiveShadow = true;
  belltower.add(btBase);

  const btPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.56, 4.62)), trimStoneMat);
  btPlinth.position.y = 0.28;
  const btPlinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.14, 4.42)), quoinStoneMat);
  btPlinthCap.position.y = 0.62;
  belltower.add(btPlinth, btPlinthCap);

  // 四角阶梯石扶壁 + 飞扶壁拱肋支撑中段塔身
  [[-2.14, 2.14], [2.14, 2.14], [-2.14, -2.14], [2.14, -2.14]].forEach(([bx, bz]) => {
    const b1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 3.4, 0.68)), trimStoneMat);
    b1.position.set(bx, 1.7, bz);
    const b1Slope = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.50, 0.56, 4)), quoinStoneMat);
    b1Slope.rotation.y = Math.PI * 0.25;
    b1Slope.position.set(bx, 3.68, bz);
    const b2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 2.65, 0.52)), trimStoneMat);
    b2.position.set(bx * 0.92, 4.78, bz * 0.92);
    const b2Pin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.92, 4)), quoinStoneMat);
    b2Pin.rotation.y = Math.PI * 0.25;
    b2Pin.position.set(bx * 0.92, 6.56, bz * 0.92);
    belltower.add(b1, b1Slope, b2, b2Pin);

    // 塔身四角向上收束飞扶壁弧肋
    const flyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * 0.92, 5.65, bz * 0.92),
      new THREE.Vector3(bx * 0.78, 6.9, bz * 0.78),
      new THREE.Vector3(bx * 0.72, 7.7, bz * 0.72),
    ]);
    const flyArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(flyCurve, 10, 0.11, 6, false)), quoinStoneMat);
    belltower.add(flyArch);
  });

  // 塔基正面套叠【深凹尖拱哥特大门】+ 包铁橡木双开门
  const btPortal = buildGothicPointedDoor({ width: 1.72, height: 2.65 });
  btPortal.position.set(0, 0.0, 1.96);
  belltower.add(btPortal);

  // 2. 中段塔身（y: 3.4 ~ 5.86）+ 冰霜主题哥特尖拱彩窗（无乱穿庭院斜片）
  const btMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.68, 2.46, 3.68)), belltowerStoneMat);
  btMid.position.y = 4.63;
  btMid.castShadow = true;
  belltower.add(btMid);

  const btBelt1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 0.28, 4.12)), quoinStoneMat);
  btBelt1.position.y = 3.44;
  const btBelt2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.18, 0.28, 4.18)), quoinStoneMat);
  btBelt2.position.y = 5.88;
  belltower.add(btBelt1, btBelt2);

  const btGothicWin = H.createGothicWindow(tracker, {
    width: 1.32,
    height: 2.12,
    theme: 'cathedral_violet',
    shaft: false,
    frameColor: 0x5d6a82,
  });
  btGothicWin.group.position.set(0, 4.64, 1.88);
  const btGothicGlassMats = [];
  btGothicWin.group.traverse((ch) => {
    const hasEmissiveCol = ch && ch.isMesh && ch.material && ch.material.emissive && ch.material.emissive.getHex() !== 0;
    if (hasEmissiveCol && ch.material.emissiveIntensity > 0.3) {
      ch.material.emissiveIntensity = Math.min(0.56, ch.material.emissiveIntensity);
      btGothicGlassMats.push(ch.material);
    }
  });
  belltower.add(btGothicWin.group);

  // 3. 四面立体发光金针钟盘段（y: 5.88 ~ 8.40，钟心 y = 7.15、盘径 R = 1.24m，旧羊皮纸防过曝清晰读数！）
  const btClockDrum = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 2.52, 3.86)), belltowerStoneMat);
  btClockDrum.position.y = 7.15;
  btClockDrum.castShadow = true;
  belltower.add(btClockDrum);

  // 钟盘层四角精致倒角低浮雕石隅石（告别厚重方块积木） + 钟室底檐
  [[-1.88, 1.88], [1.88, 1.88], [-1.88, -1.88], [1.88, -1.88]].forEach(([qx, qz]) => {
    for (let q = 0; q < 5; q++) {
      const quoin = new THREE.Mesh(q % 2 === 0 ? towerQuoinLongGeo : towerQuoinShortGeo, quoinStoneMat);
      quoin.position.set(qx, 6.20 + q * 0.46, qz);
      belltower.add(quoin);
    }
  });
  const btBelfrySill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.30, 4.36)), quoinStoneMat);
  btBelfrySill.position.y = 8.42;
  belltower.add(btBelfrySill);

  // 压低表盘镜面反光与自发光峰值（roughness=0.72, emissiveIntensity=0.56），确保黄铜指针与 XII 等罗马数字锐利清晰不吞字！
  const clockFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thirteenClockTex,
    emissiveMap: thirteenClockTex,
    color: 0xd8c6a2,
    emissive: new THREE.Color(0xdcb05c),
    emissiveIntensity: 0.56,
    roughness: 0.72,
    metalness: 0.04,
  }));

  const clockSpecs = [
    { pos: [0, 7.15, 1.98], rotY: 0, main: true },
    { pos: [-1.98, 7.15, 0], rotY: -Math.PI * 0.5, main: false },
    { pos: [1.98, 7.15, 0], rotY: Math.PI * 0.5, main: false },
    { pos: [0, 7.15, -1.98], rotY: Math.PI, main: false },
  ];

  const clockRimStarMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  let hourHandPivot = null;
  let minHandPivot = null;
  let mainStarRing = null;

  const handBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa67c2e,
    roughness: 0.36,
    metalness: 0.84,
  }));

  /** 构造立体鎏金镂空雕花钟表指针（加深锻铁描边背衬确保在羊皮纸钟盘上高对比度锐利可读） */
  function createFiligreeGoldHand(length, width, isMinute) {
    const hg = new THREE.Group();
    // 深黑锻铁描边底板（略宽于黄铜针身，彻底杜绝表盘反光吞没指针）
    const backShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 1.48, length * 0.88, 0.022)), darkIronMat);
    backShaft.position.set(0, length * 0.41, -0.018);
    const backTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 1.25, length * 0.31, 4)), darkIronMat);
    backTip.position.set(0, length * 0.93, -0.018);
    const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.92, length * 0.25, 4)), darkIronMat);
    tail.rotation.z = Math.PI;
    tail.position.y = -length * 0.14;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, length * 0.84, 0.044)), handBrassMat);
    shaft.position.y = length * 0.4;
    const filigreeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 1.15, 0.024, 6, 12)), darkIronMat);
    filigreeRing.position.y = length * (isMinute ? 0.62 : 0.54);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.95, length * 0.28, 4)), handBrassMat);
    tip.position.y = length * 0.92;
    hg.add(backShaft, backTip, tail, shaft, filigreeRing, tip);
    return hg;
  }

  const studGoldGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 0));
  clockSpecs.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
    cg.rotation.y = cs.rotY;

    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.24, 40)), clockFaceMat);
    const ironBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.30, 0.11, 10, 36)), darkIronMat);
    const brassOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.20, 0.044, 8, 36)), brassMat);
    brassOuterRing.position.z = 0.04;
    const brassInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.022, 6, 32)), brassMat);
    brassInnerRing.position.z = 0.04;
    cg.add(disc, ironBezel, brassOuterRing, brassInnerRing);

    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const st = new THREE.Mesh(studGoldGeo, brassMat);
      st.position.set(Math.sin(a) * 1.10, Math.cos(a) * 1.10, 0.055);
      cg.add(st);
    }

    // 钟盘上方哥特尖顶山花钟眉（Gablet Hood）
    [-1, 1].forEach((side) => {
      const rake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.13, 0.20)), quoinStoneMat);
      rake.position.set(side * 0.58, 1.22, 0.07);
      rake.rotation.z = side * -0.56;
      cg.add(rake);
    });
    const gableFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassMat);
    gableFin.scale.set(0.8, 1.45, 0.8);
    gableFin.position.set(0, 1.66, 0.09);
    cg.add(gableFin);

    if (cs.main) {
      mainStarRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.38, 1.56, 48)), clockRimStarMat);
      mainStarRing.position.z = 0.045;
      cg.add(mainStarRing);

      hourHandPivot = new THREE.Group();
      hourHandPivot.position.z = 0.085;
      hourHandPivot.add(createFiligreeGoldHand(0.76, 0.082, false));
      hourHandPivot.rotation.z = 0.06;

      minHandPivot = new THREE.Group();
      minHandPivot.position.z = 0.125;
      minHandPivot.add(createFiligreeGoldHand(1.06, 0.058, true));
      minHandPivot.rotation.z = 0.16;

      const centerBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.16, 12)), brassMat);
      centerBoss.rotation.x = Math.PI * 0.5;
      centerBoss.position.z = 0.10;
      cg.add(hourHandPivot, minHandPivot, centerBoss);
    } else {
      const sideH = createFiligreeGoldHand(0.74, 0.074, false);
      sideH.position.z = 0.08;
      sideH.rotation.z = 0.06;
      const sideM = createFiligreeGoldHand(1.02, 0.052, true);
      sideM.position.z = 0.115;
      sideM.rotation.z = 0.16;
      cg.add(sideH, sideM);
    }

    belltower.add(cg);
  });

  // 4. 【哥特四面镂空钟室】（y: 8.54 ~ 10.92）：四角簇柱石墩 + 四面通透尖拱石框 + 雕花石栏 + 醒目悬荡大铜钟！
  const belfryFloorY = 8.54;
  const belfryH = 2.38;
  const belfryFloorSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.72, 0.20, 3.72)), trimStoneMat);
  belfryFloorSlab.position.y = belfryFloorY;
  belltower.add(belfryFloorSlab);

  [[-1.54, 1.54], [1.54, 1.54], [-1.54, -1.54], [1.54, -1.54]].forEach(([px, pz]) => {
    const corePier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, belfryH, 0.64)), belltowerStoneMat);
    corePier.position.set(px, belfryFloorY + belfryH * 0.5, pz);
    corePier.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.22, 0.80)), quoinStoneMat);
    cap.position.set(px, belfryFloorY + belfryH - 0.11, pz);
    belltower.add(corePier, cap);
    [[-0.29, 0.29], [0.29, 0.29], [-0.29, -0.29], [0.29, -0.29]].forEach(([ox, oz]) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.072, belfryH - 0.24, 8)), quoinStoneMat);
      col.position.set(px + ox, belfryFloorY + belfryH * 0.5, pz + oz);
      belltower.add(col);
    });
  });

  const belfryFaces = [
    { pos: [0, belfryFloorY, 1.58], rotY: 0 },
    { pos: [0, belfryFloorY, -1.58], rotY: Math.PI },
    { pos: [-1.58, belfryFloorY, 0], rotY: -Math.PI * 0.5 },
    { pos: [1.58, belfryFloorY, 0], rotY: Math.PI * 0.5 },
  ];
  const stoneBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.042, 0.0), new THREE.Vector2(0.044, 0.06), new THREE.Vector2(0.028, 0.14),
    new THREE.Vector2(0.052, 0.26), new THREE.Vector2(0.034, 0.38), new THREE.Vector2(0.046, 0.46),
    new THREE.Vector2(0.048, 0.52),
  ], 10));

  belfryFaces.forEach((bf) => {
    const fg = new THREE.Group();
    fg.position.set(bf.pos[0], bf.pos[1], bf.pos[2]);
    fg.rotation.y = bf.rotY;

    const openArch = buildPointedGothicArchFrame({
      outerW: 2.52,
      outerH: belfryH - 0.08,
      innerW: 1.98,
      springH: 1.38,
      apexH: 2.18,
      depth: 0.34,
      mat: quoinStoneMat,
      withHood: true,
      withTracery: false,
    });
    openArch.position.z = -0.17;
    fg.add(openArch);

    // 钟室开口底部矮雕花石栏杆（让大铜钟轮廓 100% 居中清晰展现！）
    const balRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.09, 0.18)), quoinStoneMat);
    balRail.position.set(0, 0.54, 0.0);
    fg.add(balRail);
    for (let b = -3; b <= 3; b++) {
      const bal = new THREE.Mesh(stoneBalusterGeo, trimStoneMat);
      bal.position.set(b * 0.28, 0.04, 0.0);
      fg.add(bal);
    }

    // 顶冠廊道护栏
    const crownRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.72, 0.11, 0.18)), quoinStoneMat);
    crownRail.position.set(0, belfryH + 0.64, 0.32);
    fg.add(crownRail);
    for (let b = -4; b <= 4; b++) {
      const cBal = new THREE.Mesh(stoneBalusterGeo, trimStoneMat);
      cBal.position.set(b * 0.38, belfryH + 0.12, 0.32);
      fg.add(cBal);
    }
    belltower.add(fg);
  });

  // 钟室内部黑橡木大梁 + 醒目悬荡铸铜大钟（LatheGeometry 古铜大钟 + 鎏金三道铭文环 + 钟舌）
  const bellBeamA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 0.20, 0.22)), darkWoodMat);
  bellBeamA.position.set(0, belfryFloorY + 2.02, 0);
  const bellBeamB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.20, 3.4)), darkWoodMat);
  bellBeamB.position.set(0, belfryFloorY + 2.02, 0);
  belltower.add(bellBeamA, bellBeamB);

  const greatBellPivot = new THREE.Group();
  greatBellPivot.position.set(0, belfryFloorY + 1.94, 0);
  const yoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.22, 0.28)), darkWoodMat);
  const ringWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.036, 6, 18)), darkIronMat);
  ringWheel.rotation.y = Math.PI * 0.5;
  ringWheel.position.x = -0.66;
  const bellProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.26, -0.04),
    new THREE.Vector2(0.38, -0.18),
    new THREE.Vector2(0.45, -0.46),
    new THREE.Vector2(0.54, -0.82),
    new THREE.Vector2(0.70, -1.12),
    new THREE.Vector2(0.78, -1.26),
    new THREE.Vector2(0.70, -1.28),
    new THREE.Vector2(0.62, -1.14),
  ];
  const greatBellMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 22)), castBronzeBellMat);
  greatBellMesh.position.y = -0.08;
  greatBellMesh.castShadow = true;
  const bellBand1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.024, 6, 24)), brassMat);
  bellBand1.rotation.x = Math.PI * 0.5;
  bellBand1.position.y = -0.34;
  const bellBand2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.026, 6, 24)), brassMat);
  bellBand2.rotation.x = Math.PI * 0.5;
  bellBand2.position.y = -0.88;
  const bellBand3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.74, 0.030, 6, 24)), brassMat);
  bellBand3.rotation.x = Math.PI * 0.5;
  bellBand3.position.y = -1.28;
  const clapperRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 1.24, 8)), darkIronMat);
  clapperRod.position.y = -0.74;
  const clapperBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 10, 10)), brassMat);
  clapperBall.position.y = -1.36;
  greatBellPivot.add(yoke, ringWheel, greatBellMesh, bellBand1, bellBand2, bellBand3, clapperRod, clapperBall);
  belltower.add(greatBellPivot);

  // 钟室内部克制深暖铜背光晕（大幅压暗至 0.11，彻底杜绝尖顶拱窗内刺眼死白光块！）
  const belfryInnerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xc27a2c,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const belfryInnerGlow = new THREE.Sprite(belfryInnerGlowMat);
  belfryInnerGlow.position.set(0, belfryFloorY + 1.18, -0.35);
  belfryInnerGlow.scale.set(2.35, 2.05, 1);
  belltower.add(belfryInnerGlow);

  // 钟室顶冠大挑檐 + 四角飞翼排水石兽
  const btCrownCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.34, 4.42)), quoinStoneMat);
  btCrownCornice.position.y = belfryFloorY + belfryH + 0.08;
  belltower.add(btCrownCornice);

  [[-2.08, 2.08], [2.08, 2.08], [-2.08, -2.08], [2.08, -2.08]].forEach(([gx, gz]) => {
    const garg = buildGargoyleSpout(0.84, quoinStoneMat);
    garg.position.set(gx, belfryFloorY + belfryH - 0.04, gz);
    garg.rotation.y = Math.atan2(gx, gz);
    belltower.add(garg);
  });

  // 钟盘星辉柔和微晕 Sprite + PointLight #6（严格压低避免烧穿羊皮纸表盘与 XII 罗马数字！）
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xd99b44,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 7.15, 2.38);
  clockHalo.scale.set(3.2, 3.2, 1);
  belltower.add(clockHalo);

  // PointLight #6：旧钟楼前庭柔光灯（下移离表盘，避免直射表盘中上部发白）
  const belltowerLight = new THREE.PointLight(0x9bc4f2, 1.38, 25, 1.45);
  belltowerLight.position.set(0, 6.4, 4.4);
  belltower.add(belltowerLight);

  // 十三响爆发专属：蓝金星辉体积光柱 + 横扫冲击雾环
  const thirteenShaft = H.createVolumetricShaft(tracker, {
    topR: 0.95,
    botR: 3.8,
    height: 14.5,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  thirteenShaft.mesh.position.set(-0.6, 5.2, 5.4);
  thirteenShaft.mesh.rotation.set(0.56, 0, 0.14);
  belltower.add(thirteenShaft.mesh);

  const shockRingGeo = tracker.geo(new THREE.RingGeometry(0.65, 1.0, 56));
  const shockRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0x93c5fd) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        float band = smoothstep(0.65, 0.88, d) * (1.0 - smoothstep(0.92, 1.0, d));
        gl_FragColor = vec4(uColor, band * uOpacity);
      }
    `,
  }));
  const shockRing = new THREE.Mesh(shockRingGeo, shockRingMat);
  shockRing.position.set(0, 7.15, 2.35);
  belltower.add(shockRing);

  // 5. 【八角石板瓦尖顶冠冕】（y: 11.16 ~ 13.85）
  const spireBaseY = belfryFloorY + belfryH + 0.24; // 11.16
  const octDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.66, 1.82, 0.38, 8)), quoinStoneMat);
  octDrum.position.y = spireBaseY + 0.19;
  belltower.add(octDrum);

  const spireH = 1.72;
  const spireR = 1.72;
  const mainSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(spireR, spireH, 8)), slateRoofMat);
  mainSpire.position.y = spireBaseY + 0.38 + spireH * 0.5;
  mainSpire.castShadow = true;
  belltower.add(mainSpire);

  // 八道鎏金屋脊肋 + 哥特卷叶饰点
  const spireApexY = spireBaseY + 0.38 + spireH; // 13.26
  const ribLen = Math.hypot(spireR, spireH);
  const ribTilt = Math.atan2(spireR, spireH);
  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
    const midR = spireR * 0.5;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.042, ribLen, 5)), brassMat);
    rib.position.set(Math.sin(a) * midR, spireBaseY + 0.38 + spireH * 0.5, Math.cos(a) * midR);
    rib.rotation.order = 'YXZ';
    rib.rotation.y = a;
    rib.rotation.x = -ribTilt;
    belltower.add(rib);

    for (let c = 1; c <= 3; c++) {
      const t = c / 4;
      const cr = spireR * (1 - t) + 0.03;
      const ck = new THREE.Mesh(crocketGeo, quoinStoneMat);
      ck.position.set(Math.sin(a) * cr, spireBaseY + 0.38 + spireH * t, Math.cos(a) * cr);
      belltower.add(ck);
    }
  }

  // 四面尖顶百叶石气窗（Spire Lucarnes：改用深幽百叶暗窗材质 + 3D 竖石棂，彻底消除尖顶刺眼死白光块！）
  const spireSlitMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161d2c,
    emissive: new THREE.Color(0x8c5218),
    emissiveIntensity: 0.18,
    roughness: 0.72,
    metalness: 0.08,
  }));
  [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5].forEach((rotY) => {
    const luc = new THREE.Group();
    luc.position.y = spireBaseY + 0.40;
    luc.rotation.y = rotY;
    const lBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.70, 0.62)), trimStoneMat);
    lBox.position.set(0, 0.35, 1.24);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 0.56, 4)), slateRoofMat);
    lCap.rotation.y = Math.PI * 0.25;
    lCap.position.set(0, 0.96, 1.24);
    const lSlit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.44)), spireSlitMat);
    lSlit.position.set(0, 0.35, 1.555);
    const lMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.44, 0.03)), darkIronMat);
    lMullion.position.set(0, 0.35, 1.565);
    for (let lv = -1; lv <= 1; lv++) {
      const louver = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.025, 0.03)), trimStoneMat);
      louver.position.set(0, 0.35 + lv * 0.11, 1.565);
      louver.rotation.x = 0.38;
      luc.add(louver);
    }
    luc.add(lBox, lCap, lSlit, lMullion);
    belltower.add(luc);
  });

  // 顶冠铸铁鎏金哥特十字与星月风向标
  const finialOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
  finialOrb.position.y = spireApexY + 0.06;
  const finialPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.048, 0.58, 6)), darkIronMat);
  finialPole.position.y = spireApexY + 0.34;
  const finialCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.055, 0.055)), brassMat);
  finialCross.position.y = spireApexY + 0.46;
  belltower.add(finialOrb, finialPole, finialCross);

  // 四角雕花哥特石尖小塔（Corner Pinnacle Spirelets）
  [[-1.74, 1.74], [1.74, 1.74], [-1.74, -1.74], [1.74, -1.74]].forEach(([px, pz]) => {
    const pinBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.82, 0.54)), quoinStoneMat);
    pinBase.position.set(px, spireBaseY + 0.40, pz);
    const pinCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.38, 1.32, 4)), slateRoofMat);
    pinCone.rotation.y = Math.PI * 0.25;
    pinCone.position.set(px, spireBaseY + 1.46, pz);
    const pinTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 6, 6)), brassMat);
    pinTip.position.set(px, spireBaseY + 2.16, pz);
    belltower.add(pinBase, pinCone, pinTip);
  });

  // 缠绕钟楼塔腰的轻薄冷蓝高空雾带
  const towerMistSprites = [];
  const towerMistMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0x76a8dc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(towerMistMat);
    sp.position.set((i - 1.5) * 2.1, 6.2 + (i % 2) * 2.4, 2.1 + (i % 2) * 0.8);
    sp.scale.set(6.4, 2.1, 1);
    belltower.add(sp);
    towerMistSprites.push({ sp, baseX: sp.position.x, speed: 0.26 + i * 0.06 });
  }

  /* ==========================================================================
   * 阶段三（高质量化）：6 盏暖琥珀铁艺瓦斯路灯（仅 5 盏含 PointLight，emissiveIntensity 严控 <= 0.92 零死白！）
   *   灯 #3 移至 x=3.78, z=-2.48，与 x=2.18 红邮筒拉出 1.60m 宽敞人行间距不贴死！
   * ========================================================================== */

  const gasLampConfigs = [
    { x: -18.2,  z: -2.56, withLight: false, height: 3.48 },
    { x: -11.05, z: -2.54, withLight: true,  height: 3.62 }, // PointLight #1（与西移后的方案 C 卷轴手推车推把留足 0.93m 净距！）
    { x: -7.80,  z: -2.54, withLight: true,  height: 3.68 }, // PointLight #2（核心暗语水洼正上方，校尺 2.25× 贴合 1.65m 主角）
    { x: 3.78,   z: -2.48, withLight: true,  height: 3.62 }, // PointLight #3（前庭西石柱旁，与 x=2.18 邮筒保持 1.77m 人行间距）
    { x: 10.60,  z: -2.56, withLight: true,  height: 3.66 }, // PointLight #4（钟楼前庭东侧，距告示亭 >= 2.27m）
    { x: 15.80,  z: -2.54, withLight: true,  height: 3.62 }, // PointLight #5（东侧排水管旁，全员离北路缘 -2.94 >= 12cm！）
  ];

  // 共享双层暖金→琥珀橙火苗材质（toneMapped: true 严禁死白爆点！）
  const gasFlameOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe66816,
    transparent: true,
    opacity: 0.84,
    toneMapped: true,
  }));
  const gasFlameCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd06e,
    toneMapped: true,
  }));
  const gasFlameOuterGeo = tracker.geo(new THREE.OctahedronGeometry(0.056, 1));
  gasFlameOuterGeo.scale(0.74, 1.62, 0.74);
  const gasFlameCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 1));
  gasFlameCoreGeo.scale(0.68, 1.35, 0.68);
  const gasExtraRibGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6));
  const gasExtraMidRingGeo = tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 6, 6));
  gasExtraMidRingGeo.rotateX(Math.PI * 0.5);

  const gasLamps = [];
  gasLampConfigs.forEach((cfg) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: cfg.height,
      doubleHead: false,
      color: 0xea902e,
      withLight: cfg.withLight,
    });
    lamp.group.position.set(cfg.x, 0, cfg.z);

    let innerPointLight = null;
    const innerGlassMats = [];
    const innerHaloMats = [];
    const lanternHeadCenterY = (cfg.height - 0.14) + 0.06 + 0.05 + 0.42 * 0.48;
    lamp.group.traverse((child) => {
      if (child.isPointLight) {
        innerPointLight = child;
        child.intensity = Math.min(2.6, child.intensity);
      } else if (child.isMesh && child.material) {
        const hasWarmEmissive = !!(child.material.emissive && child.material.emissive.getHex() !== 0);
        if (child.material.isMeshBasicMaterial && child.material.toneMapped === false) {
          // 替换原 toneMapped:false 纯白火芯为柔和双层暖金→琥珀橙火苗层次
          child.material = gasFlameCoreMat;
          child.scale.set(0.72, 0.86, 0.72);
          const outerFlame = new THREE.Mesh(gasFlameOuterGeo, gasFlameOuterMat);
          outerFlame.position.copy(child.position);
          outerFlame.position.y -= 0.01;
          lamp.group.add(outerFlame);
        } else if (child.material.transparent && hasWarmEmissive) {
          // 仅匹配半透发光玻璃罩（严禁误改默认 emissiveIntensity=1.0 的黑锻铁灯柱与黄铜件！）
          if (lanternGlassTex) {
            child.material.map = lanternGlassTex;
            child.material.emissiveMap = lanternGlassTex;
          }
          child.material.color.setHex(0xf0c47e);
          child.material.emissive.setHex(0xe48422);
          child.material.emissiveIntensity = 0.78;
          child.material.opacity = 0.74;
          child.material.roughness = 0.36;
          child.material.needsUpdate = true;
          innerGlassMats.push(child.material);
        } else if (child.material.isMeshStandardMaterial && !child.material.transparent) {
          // 精调雨夜湿润深锻铁灯柱与古香槟黄铜饰环，确保金属冷峻质感零橘红塑料化！
          if (child.material.color && child.material.color.r < 0.35) {
            child.material.color.setHex(0x18202c);
            child.material.roughness = 0.32;
            child.material.metalness = 0.86;
            wetStoneMaterials.push({ mat: child.material, dryRough: 0.40, wetRough: 0.22 });
          } else {
            child.material.color.setHex(0xd4ae5c);
            child.material.roughness = 0.28;
            child.material.metalness = 0.88;
          }
          child.material.needsUpdate = true;
        }
      } else if (child.isSprite && child.material) {
        child.userData = child.userData || {};
        child.userData.isGasLampInnerHalo = true;
        child.material.color.setHex(0xe89638);
        child.material.opacity = Math.min(0.14, child.material.opacity);
        innerHaloMats.push(child.material);
      }
    });

    // 为每盏煤气路灯灯罩外圈加装 6 根高对比度深锻铁垂直窗格棱条 + 中腰铁箍环
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(gasExtraRibGeo, darkIronMat);
      rib.position.set(Math.cos(a) * 0.168, lanternHeadCenterY, Math.sin(a) * 0.168);
      rib.rotation.z = -Math.cos(a) * 0.15;
      rib.rotation.x = Math.sin(a) * 0.15;
      lamp.group.add(rib);
    }
    const midBand = new THREE.Mesh(gasExtraMidRingGeo, darkIronMat);
    midBand.position.set(0, lanternHeadCenterY, 0);
    lamp.group.add(midBand);

    group.add(lamp.group);
    gasLamps.push({
      handle: lamp,
      innerPointLight,
      innerGlassMats,
      innerHaloMats,
    });
  });

  // 墙面 4 盏【紧贴砖墙安装的锻铁卷草墙架壁灯】（暖琥珀磨砂灯罩 emissiveIntensity <= 0.90 + 双层火苗 + 加粗 6 棱铁框！）
  const wallLanternHalos = [];
  const wallLanternIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1a212e,
    roughness: 0.38,
    metalness: 0.86,
  }, 'iron', 2.0, 2.0, { normalStrength: 0.58 })));
  wetStoneMaterials.push({ mat: wallLanternIronMat, dryRough: 0.44, wetRough: 0.22 });

  const wallLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: lanternGlassTex,
    emissiveMap: lanternGlassTex,
    color: 0xf0c27a,
    emissive: new THREE.Color(0xe28220),
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.76,
    roughness: 0.38,
    metalness: 0.05,
  }));

  const wallArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, -0.04),
    new THREE.Vector3(0, 0.28, 0.24),
    new THREE.Vector3(0, 0.08, 0.48),
  ]);
  const wallArmGeo = tracker.geo(new THREE.TubeGeometry(wallArmCurve, 14, 0.026, 6, false));
  const wallScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.28, -0.02),
    new THREE.Vector3(0, -0.14, 0.16),
    new THREE.Vector3(0, 0.06, 0.14),
    new THREE.Vector3(0, 0.20, 0.34),
  ]);
  const wallScrollGeo = tracker.geo(new THREE.TubeGeometry(wallScrollCurve, 14, 0.018, 6, false));
  const wallCurlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0.14),
    new THREE.Vector3(0, -0.10, 0.26),
    new THREE.Vector3(0, 0.02, 0.30),
    new THREE.Vector3(0, 0.06, 0.22),
  ]);
  const wallCurlGeo = tracker.geo(new THREE.TubeGeometry(wallCurlCurve, 12, 0.013, 5, false));

  [
    { x: -15.55, y: 3.12, z: -3.74 },
    // 避让 2 号楼东侧阶梯扶壁 ([-7.03, -6.61])，贴牢 2 号楼底层实墙面
    { x: -7.45,  y: 3.12, z: -3.74 },
    { x: 0.95,   y: 3.12, z: -3.46 },
    { x: 14.45,  y: 3.12, z: -3.66 },
  ].forEach(({ x: wx, y: wy, z: wz }) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const backStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.68, 0.16)), quoinStoneMat);
    backStone.position.z = -0.04;
    const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.56, 0.06)), wallLanternIronMat);
    backPlate.position.z = 0.04;
    [-0.22, 0.22].forEach((ry) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 6, 6)), brassMat);
      bolt.position.set(0, ry, 0.075);
      wg.add(bolt);
    });
    const arm = new THREE.Mesh(wallArmGeo, wallLanternIronMat);
    const scrollBrace = new THREE.Mesh(wallScrollGeo, wallLanternIronMat);
    const scrollCurl = new THREE.Mesh(wallCurlGeo, wallLanternIronMat);

    // 六棱磨砂灯笼 + 内部深暖金→琥珀橙双层火苗 + 加粗 6 根深锻铁垂直窗格棱条 + 中腰铁箍
    const cage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.10, 0.36, 6)), wallLanternGlassMat);
    cage.position.set(0, -0.18, 0.48);
    const wFlameOuter = new THREE.Mesh(gasFlameOuterGeo, gasFlameOuterMat);
    wFlameOuter.position.set(0, -0.20, 0.48);
    const wFlameCore = new THREE.Mesh(gasFlameCoreGeo, gasFlameCoreMat);
    wFlameCore.position.set(0, -0.21, 0.48);
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.20, 6)), wallLanternIronMat);
    hood.position.set(0, 0.08, 0.48);
    const hoodFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.034, 0.13, 6)), brassMat);
    hoodFinial.position.set(0, 0.23, 0.48);
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.105, 0.11, 6)), wallLanternIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.set(0, -0.41, 0.48);
    const wMidBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.138, 0.012, 6, 6)), wallLanternIronMat);
    wMidBand.rotation.x = Math.PI * 0.5;
    wMidBand.position.set(0, -0.18, 0.48);
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.38, 6)), wallLanternIronMat);
      rib.position.set(Math.cos(a) * 0.142, -0.18, 0.48 + Math.sin(a) * 0.142);
      rib.rotation.z = -Math.cos(a) * 0.14;
      rib.rotation.x = Math.sin(a) * 0.14;
      wg.add(rib);
    }

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: 0xe69436,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hSp = new THREE.Sprite(hMat);
    hSp.position.set(0, -0.18, 0.52);
    hSp.scale.set(1.32, 1.32, 1);
    wg.add(
      backStone, backPlate, arm, scrollBrace, scrollCurl,
      cage, wFlameOuter, wFlameCore, wMidBand, hood, hoodFinial, bottomCap, hSp
    );
    group.add(wg);
    wallLanternHalos.push(hMat);
  });

  /* ==========================================================================
   * 阶段一 & 三：远景旧城区剪影 + 星辰祭遥远灯火 + 前景清障与精雕安全构图黑猫
   * ========================================================================== */

  // 远景王都旧城尖塔剪影层（far.js 可逆掩隐后由高清弧幕接管）
  const skylineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.92,
    metalness: 0.05,
  }));
  const skylineSpecs = [
    [-28, -22, 6.5, 16, true], [-20, -25, 7.2, 20, false], [-12, -21, 5.8, 17, true],
    [-6, -28, 8.2, 23, true], [2, -24, 6.4, 18, false], [12, -29, 9.0, 26, true],
    [20, -23, 6.8, 19, true], [28, -26, 7.6, 21, false],
  ];
  skylineSpecs.forEach(([sx, sz, sw, sh, hasSpire]) => {
    const b = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw, sh, 4.2)), skylineMat);
    b.position.set(sx, sh * 0.5, sz);
    group.add(b);
    if (hasSpire) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sw * 0.36, 6.8, 5)), skylineMat);
      sp.position.set(sx, sh + 3.4, sz);
      group.add(sp);
    }
  });

  // 哥特钟楼街区多树种生态景观（绯红枫 mapleRed / 银白金桦 birchGold / 银白桦 birch / 冰紫树 iceViolet 交替）
  // 全部安全落于旧钟楼前庭侧翼、暗巷深景与东西街口外缘（零穿房屋/路灯/书车/黑猫/栏杆，零遮正面钟盘与拱洞！）
  const belltowerTrees = [];
  if (typeof H?.createStylizedTree === 'function') {
    const streetTreeSpecs = [
      // 旧钟楼左翼前庭：纤秀银白金桦 + 后景深庭冰紫树（与钟楼紫罗兰彩窗及蓝金钟盘冷暖映衬）
      { style: 'birchGold', x: 1.88,   z: -11.20, scale: 0.80, seed: 401 },
      { style: 'iceViolet', x: 1.55,   z: -14.45, scale: 0.92, seed: 433 },
      // 旧钟楼右翼后院：绚丽绯红枫 + 后景双干银白桦（透出钟楼与 4 号老宅之间的黄金景窗）
      { style: 'mapleRed',  x: 10.25,  z: -12.60, scale: 0.96, seed: 419 },
      { style: 'birch',     x: 9.55,   z: -14.75, scale: 1.00, seed: 449 },
      // 2 号 / 3 号老宅 1.4m 暗巷缝隙深景：幽冷冰紫树影
      { style: 'iceViolet', x: -6.15,  z: -12.40, scale: 0.92, seed: 479 },
      // 东西街口门外收边林景：西拱门外绯红枫 + 东门墩外银白金桦与冰紫树（衔接学院林荫）
      { style: 'mapleRed',  x: -22.60, z: -5.40,  scale: 0.96, seed: 461 },
      { style: 'birchGold', x: 22.80,  z: -5.20,  scale: 0.98, seed: 491 },
      { style: 'iceViolet', x: 22.80,  z: 5.40,   scale: 0.88, seed: 503 },
    ];
    for (let i = 0; i < streetTreeSpecs.length; i++) {
      const ts = streetTreeSpecs[i];
      const tree = H.createStylizedTree(tracker, {
        style: ts.style,
        scale: ts.scale,
        seed: ts.seed,
        inPlanter: false,
        withGroundMound: false,
        withCreepingRoots: false,
      });
      if (tree && tree.group) {
        tree.group.position.set(ts.x, 0, ts.z);
        group.add(tree.group);
        belltowerTrees.push(tree);
        if (typeof H.createContactShadowDecal === 'function') {
          const tShadow = H.createContactShadowDecal(tracker, {
            w: 1.65 * ts.scale,
            d: 1.65 * ts.scale,
            opacity: 0.42,
            y: 0.011,
            shape: 'oval',
            color: 0x060a14,
          });
          tShadow.position.set(ts.x, 0.011, ts.z);
          group.add(tShadow);
        }
      }
    }
    if (belltowerTrees.length > 0) {
      updateCallbacks.push((_dt, elapsed, env) => {
        for (let i = 0; i < belltowerTrees.length; i++) {
          if (typeof belltowerTrees[i].update === 'function') {
            belltowerTrees[i].update(elapsed, env);
          }
        }
      });
    }
  }

  // 透过中段石拱洞可见的远方星辰祭广场温暖灯火（落在拱洞纵深出口后方，与雾幕自然融合）
  const distantFestivalLights = [];
  const festColors = [0xf472b6, 0xfbbf24, 0xc084fc, 0xfda4af, 0xfde047];
  for (let i = 0; i < 7; i++) {
    const fMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || null,
      color: festColors[i % festColors.length],
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fMat);
    sp.position.set(-2.0 + (i - 3) * 0.42, 1.55 + (i % 3) * 0.55, -16.8 - (i % 2) * 1.8);
    sp.scale.set(0.95 + (i % 3) * 0.28, 0.95 + (i % 3) * 0.28, 1);
    group.add(sp);
    distantFestivalLights.push({ sp, fMat, baseY: sp.position.y, phase: i * 1.1 });
  }

  // 前景侧翼哥特矮石围栏（彻底删除主角正前方阻挡双腿的 x=-3.2 栏杆与 10 边形黑油桶！仅保留东西远端探索收边）
  const fgFencePositions = [-16.8, -12.6, 12.6, 16.8];
  fgFencePositions.forEach((fx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, 3.68);
    const lowWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.48, 0.36)), trimStoneMat);
    lowWall.position.y = 0.24;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.09, 0.44)), quoinStoneMat);
    coping.position.y = 0.52;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.055, 0.055)), darkIronMat);
    topBar.position.y = 1.32;
    fg.add(lowWall, coping, topBar);
    [-1.62, 1.62].forEach((px) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 1.32, 0.42)), quoinStoneMat);
      pier.position.set(px, 0.66, 0);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.28, 4)), trimStoneMat);
      pCap.rotation.y = Math.PI * 0.25;
      pCap.position.set(px, 1.46, 0);
      fg.add(pier, pCap);
    });
    for (let i = -5; i <= 5; i++) {
      const spike = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 5)), darkIronMat);
      spike.position.set(i * 0.26, 0.94, 0);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.04, 0.12, 4)), darkIronMat);
      tip.position.set(i * 0.26, 1.40, 0);
      fg.add(spike, tip);
    }
    group.add(fg);
  });

  // 【精雕黑猫安全构图小景】（前移至 x=3.65, z=2.56 彻底避开南路缘 z=2.91；perchStone/clothPad 缩尺 0.78×，黑猫缩尺 0.46× 真实坐高 ~0.34m！）
  const catPerch = new THREE.Group();
  catPerch.position.set(3.65, 0, 2.56);

  // 风化粗糙暗苔青石低阶（roughness 0.90 零塑料反光 + 自然倒角边缘，整体 0.78× 精致尺幅）
  const roughStepMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: weatheredCurbTex,
    color: 0x3b4452,
    roughness: 0.90,
    metalness: 0.02,
  }, 'ashlar', 1.2, 0.8, { normalStrength: 0.92, useRoughness: false })));
  const stepShape = new THREE.Shape();
  stepShape.moveTo(-0.36, -0.28);
  stepShape.lineTo(0.36, -0.28);
  stepShape.lineTo(0.38, 0.26);
  stepShape.lineTo(-0.34, 0.29);
  stepShape.closePath();
  const roughStepGeo = tracker.geo(new THREE.ExtrudeGeometry(stepShape, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  roughStepGeo.rotateX(-Math.PI * 0.5);
  const perchStone = new THREE.Mesh(roughStepGeo, roughStepMat);
  perchStone.scale.setScalar(0.78);
  perchStone.position.y = 0.014;
  perchStone.castShadow = true;
  perchStone.receiveShadow = true;

  // 旧化深酒红粗纺亚麻织布垫（同步 0.78× 精准贴合石阶顶面 y = 0.176m）
  const oldClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x45242b,
    roughness: 0.94,
    metalness: 0.01,
  }));
  const clothPadGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.27, 0.024, 18, 1));
  const cPos = clothPadGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const pz = cPos.getZ(i);
    const ang = Math.atan2(pz, px);
    const ripple = 1.0 + 0.06 * Math.sin(ang * 3.0 + 0.5) + 0.04 * Math.cos(ang * 5.0);
    cPos.setX(i, px * ripple * 1.12);
    cPos.setZ(i, pz * ripple * 0.92);
    cPos.setY(i, cPos.getY(i) + Math.sin(ang * 4.0) * 0.004);
  }
  cPos.needsUpdate = true;
  clothPadGeo.computeVertexNormals();
  const clothPad = new THREE.Mesh(clothPadGeo, oldClothMat);
  clothPad.scale.setScalar(0.78);
  clothPad.position.set(0.0, 0.184, 0.0);
  clothPad.receiveShadow = true;

  const catStepAO = H.createContactShadowDecal(tracker, { w: 0.86, d: 0.74, opacity: 0.54, shape: 'oval', color: 0x050810 });
  catStepAO.position.set(0, 0.010, 0);
  const catPadAO = H.createContactShadowDecal(tracker, { w: 0.42, d: 0.39, opacity: 0.58, shape: 'oval', color: 0x04060c });
  catPadAO.position.set(0, 0.196, 0.016);
  catPerch.add(perchStone, clothPad, catStepAO, catPadAO);
  group.add(catPerch);

  const catGroup = new THREE.Group();
  catGroup.position.set(3.65, 0.192, 2.56);
  catGroup.rotation.y = -0.58;
  catGroup.scale.setScalar(0.46);

  // 哑光玄黑猫毛材质 + 柔和微蓝月光边缘轮廓（onBeforeCompile Fresnel rim，绝无塑料反光也不糊成死黑！）
  const catMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.84,
    metalness: 0.04,
  }));
  catMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 catV = normalize(vViewPosition);
      vec3 catN = normalize(normal);
      float catRim = pow(1.0 - clamp(abs(dot(catN, catV)), 0.0, 1.0), 2.8);
      gl_FragColor.rgb += vec3(0.16, 0.30, 0.52) * catRim * 0.55;
      #include <dithering_fragment>
      `
    );
  };
  catMat.customProgramCacheKey = () => 'belltower_blackcat_moonrim_v1';

  const catInnerEarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a3442,
    roughness: 0.86,
  }));
  const catEyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x86e8be }));
  const catPupilMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x05100c }));

  // 1. 优雅坐姿臀腹与挺拔胸背（20 段圆润流线）
  const catTorsoProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.008),
    new THREE.Vector2(0.174, 0.11),
    new THREE.Vector2(0.158, 0.23),
    new THREE.Vector2(0.122, 0.34),
    new THREE.Vector2(0.088, 0.42),
    new THREE.Vector2(0.058, 0.46),
  ];
  const catBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(catTorsoProfile, 20)), catMat);
  catBody.scale.set(0.92, 1.0, 1.14);
  catBody.castShadow = true;

  [-0.105, 0.105].forEach((hx) => {
    const haunch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 14, 12)), catMat);
    haunch.scale.set(0.76, 1.05, 1.25);
    haunch.position.set(hx, 0.115, -0.04);
    catGroup.add(haunch);
  });

  [-0.056, 0.056].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.026, 0.31, 12)), catMat);
    leg.position.set(lx, 0.165, 0.125);
    leg.rotation.x = 0.08;
    const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 10)), catMat);
    paw.scale.set(0.95, 0.56, 1.38);
    paw.position.set(lx, 0.020, 0.158);
    catGroup.add(leg, paw);
  });

  const catNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.076, 0.12, 14)), catMat);
  catNeck.position.set(0, 0.455, 0.045);
  catNeck.rotation.x = 0.18;
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 8, 18)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7f1d22, roughness: 0.65 })));
  collar.rotation.x = Math.PI * 0.5 + 0.18;
  collar.position.set(0, 0.435, 0.048);
  const collarBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
  collarBell.position.set(0, 0.412, 0.118);

  // 精雕猫咪头颅组（圆润饱满颊部 + 柔和曲面尖耳 + 幽绿竖瞳猫眼）
  const catHead = new THREE.Group();
  catHead.position.set(0, 0.545, 0.075);
  const skull = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 16, 14)), catMat);
  skull.scale.set(1.04, 0.94, 1.02);
  const muzzle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 12, 10)), catMat);
  muzzle.scale.set(1.08, 0.78, 1.05);
  muzzle.position.set(0, -0.028, 0.098);
  const nose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), catInnerEarMat);
  nose.position.set(0, -0.012, 0.146);
  catHead.add(skull, muzzle, nose);

  // 柔和曲面圆润猫耳（LatheGeometry 弧面收尖，告别生硬 6 棱锥）
  const earProfile = [
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.044, 0.028),
    new THREE.Vector2(0.036, 0.064),
    new THREE.Vector2(0.022, 0.098),
    new THREE.Vector2(0.008, 0.118),
    new THREE.Vector2(0.002, 0.124),
  ];
  const earOuterGeo = tracker.geo(new THREE.LatheGeometry(earProfile, 12));
  const earInnerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.022, 0.036),
    new THREE.Vector2(0.012, 0.072),
    new THREE.Vector2(0.002, 0.086),
  ], 10));
  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(earOuterGeo, catMat);
    earOuter.scale.set(0.92, 1.0, 0.62);
    earOuter.position.set(side * 0.064, 0.068, -0.008);
    earOuter.rotation.set(0.14, side * 0.22, side * -0.26);
    const earInner = new THREE.Mesh(earInnerGeo, catInnerEarMat);
    earInner.scale.set(0.88, 1.0, 0.42);
    earInner.position.set(side * 0.064, 0.074, 0.012);
    earInner.rotation.set(0.14, side * 0.22, side * -0.26);

    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), catEyeMat);
    eye.scale.set(1.18, 0.88, 0.58);
    eye.position.set(side * 0.048, 0.012, 0.104);
    const pupil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.006, 0.026, 0.008)), catPupilMat);
    pupil.position.set(side * 0.048, 0.012, 0.118);
    catHead.add(earOuter, earInner, eye, pupil);
  });

  // 优雅 S 形弧卷锥度长尾（24 段顺滑曲线 + 平滑收细尾尖 + 圆润尾端）
  const catTailPivot = new THREE.Group();
  catTailPivot.position.set(0, 0.08, -0.145);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.07, 0.03, -0.15),
    new THREE.Vector3(0.17, 0.14, -0.21),
    new THREE.Vector3(0.23, 0.30, -0.13),
    new THREE.Vector3(0.19, 0.42, -0.03),
    new THREE.Vector3(0.14, 0.46, 0.03),
  ]);
  const tailSegs = 24;
  const tailRadSegs = 10;
  const tailGeo = tracker.geo(new THREE.TubeGeometry(tailCurve, tailSegs, 0.026, tailRadSegs, false));
  const tPos = tailGeo.attributes.position;
  for (let i = 0; i <= tailSegs; i++) {
    const t = i / tailSegs;
    const center = tailCurve.getPointAt(t);
    const taper = 1.0 - 0.52 * Math.pow(t, 1.3);
    for (let j = 0; j <= tailRadSegs; j++) {
      const vi = i * (tailRadSegs + 1) + j;
      if (vi < tPos.count) {
        tPos.setXYZ(
          vi,
          center.x + (tPos.getX(vi) - center.x) * taper,
          center.y + (tPos.getY(vi) - center.y) * taper,
          center.z + (tPos.getZ(vi) - center.z) * taper
        );
      }
    }
  }
  tPos.needsUpdate = true;
  tailGeo.computeVertexNormals();
  const catTail = new THREE.Mesh(tailGeo, catMat);
  const tailTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 8)), catMat);
  tailTip.position.set(0.14, 0.46, 0.03);
  catTailPivot.add(catTail, tailTip);

  catGroup.add(catBody, catNeck, collar, collarBell, catHead, catTailPivot);
  group.add(catGroup);

  /* ==========================================================================
   * 阶段三：全场景统一微风倾角（~13°）极细半透明渐变雨丝 + 排水管交互水幕 + 十三响星屑
   *   彻底消除垂直粗白棒与双套分裂雨！与全局微风向（左下斜落）100% 统一！
   * ========================================================================== */

  // 1. 统一微风斜落极细渐变雨丝（ShaderMaterial 细长雨线，头尾柔和渐变，绝不出现 6px 实心粗白棍！）
  const dropCount = 88;
  const rainStreakPos = new Float32Array(dropCount * 6);
  const rainStreakAlpha = new Float32Array(dropCount * 2);
  const dropData = [];
  const dummy = new THREE.Object3D();

  // 52 缕沿檐细腻微风斜雨丝 + 36 缕专属东侧排水管交互雨幕
  for (let i = 0; i < dropCount; i++) {
    const isBurstDrop = i >= 52;
    dropData.push({
      isBurstDrop,
      x: isBurstDrop ? (14.4 + ((i - 52) / 36) * 2.2) : (-16.5 + (i / 52) * 33.0),
      y: Math.random() * 7.2,
      z: isBurstDrop ? (-3.25 + (Math.random() - 0.5) * 0.45) : (-3.35 + (Math.random() - 0.5) * 0.40),
      vy: isBurstDrop ? (7.5 + Math.random() * 3.2) : (10.5 + Math.random() * 4.5),
      len: isBurstDrop ? (0.48 + Math.random() * 0.32) : (0.72 + Math.random() * 0.46),
      maxY: isBurstDrop ? (5.4 + Math.random() * 3.8) : (4.8 + Math.random() * 4.4),
      active: !isBurstDrop,
    });
    rainStreakAlpha[i * 2] = 0.0;     // 雨丝尾端柔化归零
    rainStreakAlpha[i * 2 + 1] = 1.0; // 雨丝下端清晰微亮
  }

  const rainStreakGeo = tracker.geo(new THREE.BufferGeometry());
  rainStreakGeo.setAttribute('position', new THREE.BufferAttribute(rainStreakPos, 3));
  rainStreakGeo.setAttribute('aGrad', new THREE.BufferAttribute(rainStreakAlpha, 1));
  const dropMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xbcdbff) },
      uOpacity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      attribute float aGrad;
      varying float vGrad;
      void main() {
        vGrad = aGrad;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vGrad;
      void main() {
        float a = smoothstep(0.0, 0.85, vGrad) * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  }));
  const dropInst = new THREE.LineSegments(rainStreakGeo, dropMat);
  dropInst.frustumCulled = false;
  group.add(dropInst);

  // 排水管落地水花环（仅在玩家按 [E] 敲响排水管时在管口下方显现，绝不在干砖上常驻漂浮！）
  const splashRings = [];
  for (let i = 0; i < 6; i++) {
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }));
    const sMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.10, 0.18, 20)), sMat);
    sMesh.rotation.x = -Math.PI * 0.5;
    sMesh.position.set(14.8 + (i % 3) * 0.45, 0.032, -2.75 + Math.floor(i / 3) * 0.35);
    sMesh.renderOrder = 6;
    group.add(sMesh);
    splashRings.push({ mesh: sMesh, mat: sMat, phase: i * 0.35 });
  }

  // 2. 钟楼十三响飘散的蓝金星屑粒子（与旧钟楼 x=5.5, z=-11.2 对齐）
  const starShardCount = 48;
  const starShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  const starShardMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  }));
  const starShardInst = new THREE.InstancedMesh(starShardGeo, starShardMat, starShardCount);
  const starShards = [];
  for (let i = 0; i < starShardCount; i++) {
    starShards.push({
      x: 5.5, y: 9.6, z: -9.9,
      vx: (Math.random() - 0.5) * 4.2,
      vy: -0.8 - Math.random() * 2.0,
      vz: 0.8 + Math.random() * 2.6,
      spin: Math.random() * 6,
    });
  }
  group.add(starShardInst);

  /* ==========================================================================
   * 阶段一：权威出口传送门（严格对齐 meta.connections）
   * ========================================================================== */

  const positionOverrides = {
    market: { x: -18.8, z: 0.4, spawnX: -16.5, spawnZ: 0.4, color: 0xfbbf24, radius: 1.75 },
    star_festival_plaza: { x: -2.0, z: -2.0, spawnX: -2.0, spawnZ: -0.4, color: 0x7cb8f0, radius: 1.35 },
    academy_gate: { x: 18.8, z: 0.5, spawnX: 16.5, spawnZ: 0.5, color: 0x38bdf8, radius: 1.75 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    positionOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [-1.6, 0.9];
  const portalMetaPositions = [
    { x: -18.8, z: 0.4 },
    { x: -2.0, z: -2.0 },
    { x: 18.8, z: 0.5 },
  ];
  portalMarkers.forEach((m, idx) => {
    const pp = (m && m.group && m.group.position) || portalMetaPositions[idx] || { x: 0, z: 0 };
    floorMarkers.push({ marker: m, x: pp.x, z: pp.z, isPortal: true });
  });

  /* ==========================================================================
   * 阶段四（创意化）：5 大高质感微交互与 2 项核心创意亮点状态机
   * ========================================================================== */

  // 状态变量：创意亮点① 旧钟楼深夜十三响
  const bellState = {
    activeTimer: 0,
    shockProgress: 0,
    ropePull: 0,
    ringCount: 0,
    targetHourZ: 0.06,
    targetMinZ: 0.16,
  };
  const thirteenWhispers = [
    '沉闷如远古叹息的钟声连震雨巷——表盘指针竟越过 XII，悄然停在了冰蓝的「第十三刻度」：“传说唯有守秘者，方能听见子夜多出的那一响。”',
    '第十三响的余波震散了塔顶冷雾，星辉自彩窗倾泻而下。暗巷深处似乎有旧案卷宗的封蜡悄然松动……',
    '蓝金星环在钟盘外缓缓旋开，十三声钟鸣在青石板上回荡。希尔维亚轻拢斗篷：看来王都老城藏着的秘密，比书上写得有趣多了。',
  ];

  // 状态变量：创意亮点② 雨洼镜面暗语探测
  const cipherState = {
    reveal: 0,
    targetReveal: 0,
    holdTimer: 0,
    pulseCount: 0,
    lastElapsed: 0,
  };
  const cipherDecodes = [
    '雨洼倒影的银蓝涟漪逐渐凝成古王都密探铭文——『子夜钟十三 · 霜印启封』，星图指针正隐隐朝向东侧旧钟楼！',
    '水面折射出一枚维斯特利亚霜花暗纹与细小注记——『第七钟隙藏旧档，莫于全明灯下启封』。',
    '路灯倒影与水光星图交织成王都旧城暗道草图，几息之后便随细雨涟漪悄然隐回深黑石板之下。',
  ];

  // 状态变量：交互 #3 暗巷墙洞匿名密信
  const letterState = {
    openTimer: 0,
    readIdx: 0,
  };
  const secretLetters = [
    '你从潮湿砖缝抽出一封沾有暗红碎蜡的火漆密信：「致知晓霜纹者——北境归来前，切勿轻信礼堂议席上的三枚伪印。」',
    '砖洞深处又摸出一张折成星芒状的旧羊皮纸：「星辰祭子夜将近，旧钟楼第十三响落下时，穿出拱洞即可甩脱尾随的眼线。」',
    '最后一张泛黄纸条字迹仓促：「书报亭老板今夜提前收摊，只留下一句口信——“路灯压至潜行微光，雨洼里的字才最清晰。”」',
  ];

  // 状态变量：交互 #4 瓦斯街灯 3 档照明控制（严格控制亮度倍率防过曝烧白）
  const lampModes = [
    { name: '暖金雾夜', mult: 1.0, haloScale: 1.0, bulbColor: 0xfbbf24, leverAngle: 0.0, desc: '黄铜气阀稳在柔和刻度，雨巷重归朦胧温暖的电影夜色。' },
    { name: '高亮探照', mult: 1.35, haloScale: 1.18, bulbColor: 0xfef08a, leverAngle: -0.58, desc: '瓦斯阀门全开！六盏铁艺路灯轰然炽亮，潮湿青石板泛起耀眼金波。' },
    { name: '潜行微光', mult: 0.34, haloScale: 0.72, bulbColor: 0xef4444, leverAngle: 0.58, desc: '气阀压至最低，瓦斯火苗缩成幽微豆火——暗巷瞬间沉入极富悬疑感的深蓝冷影。' },
  ];
  const lampState = {
    modeIdx: 0,
    currentMult: 1.0,
    wheelSpin: 0,
  };

  // 状态变量：交互 #5 轻叩生锈排水管惊起屋檐雨幕
  const pipeState = {
    burstTimer: 0,
    shakeTimer: 0,
    tapCount: 0,
  };
  const pipeThoughts = [
    '“咚”的一声清脆铜响！三楼屋檐积蓄的雨水哗啦倾泻成幕，连躲在石阶上的黑猫都机警地竖起了耳朵。',
    '生锈排水管发出闷响，又一阵晶莹雨珠顺着铁梯飞溅而下——希尔维亚敏捷后退半步，完美避开水花：“优雅，绝不能输给一根老旧铜管。”',
  ];

  // 注册 5 个微交互热点及其干净地面星环提示符（收敛交互半径确保与 3 出口及 props.js 3 交互 100% 零重叠）
  const interactableDefs = [
    {
      id: 'belltower_thirteen',
      label: '旧钟楼深夜十三响',
      prompt: '按 [E] 拉动旧钟楼暗铃铁索 · 敲响深夜十三响',
      x: 9.60,
      z: -1.45,
      radius: 1.18,
      markerColor: 0x60a5fa,
      onInteract() {
        bellState.activeTimer = 7.5;
        bellState.shockProgress = 0.001;
        bellState.ropePull = 1.0;
        bellState.targetHourZ = -Math.PI / 12;
        bellState.targetMinZ = -Math.PI / 12 - Math.PI * 2;

        for (let i = 0; i < starShardCount; i++) {
          const s = starShards[i];
          const ang = (i / starShardCount) * Math.PI * 2;
          s.x = 5.5 + Math.cos(ang) * (0.7 + Math.random() * 1.2);
          s.y = 9.6 + (Math.random() - 0.5) * 1.8;
          s.z = -9.9 + Math.random() * 0.8;
          s.vx = Math.cos(ang) * (1.2 + Math.random() * 2.4);
          s.vy = -0.6 - Math.random() * 1.9;
          s.vz = 1.2 + Math.random() * 2.4;
        }

        playSfx('bell');
        playSfx('thunder');
        scheduleTimer(() => playSfx('bell'), 580);
        scheduleTimer(() => playSfx('crystal'), 1120);
        triggerAtmospherePulse({ color: 0x60a5fa, intensity: 8.5, x: 5.5, y: 8.0, z: -9.8 });

        const msg = thirteenWhispers[bellState.ringCount % thirteenWhispers.length];
        bellState.ringCount++;
        notify(msg, 4600);
      },
    },
    {
      id: 'puddle_cipher',
      label: '雨洼镜面暗语探测',
      prompt: '按 [E] 俯身凝视路灯雨洼 · 探测镜面暗语',
      x: -7.8,
      z: 0.35,
      radius: 1.65,
      markerColor: 0x38bdf8,
      onInteract() {
        cipherState.targetReveal = 1.0;
        cipherState.holdTimer = 7.2;
        if (heroPuddle) {
          heroPuddle.mat.uniforms.uPulseTime.value = cipherState.lastElapsed;
        }
        playSfx('water');
        scheduleTimer(() => playSfx('crystal'), 180);
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.8, x: -7.8, y: 1.5, z: 0.35 });

        const msg = cipherDecodes[cipherState.pulseCount % cipherDecodes.length];
        cipherState.pulseCount++;
        notify(msg, 4600);
      },
    },
    {
      id: 'wall_secret_letter',
      label: '暗巷墙洞匿名密信',
      prompt: '按 [E] 探查砖墙暗洞与旧信箱 · 取出匿名密信',
      x: 2.85,
      z: -1.70,
      radius: 1.12,
      markerColor: 0xf59e0b,
      onInteract() {
        letterState.openTimer = 5.2;
        for (let i = 0; i < waxShards.length; i++) {
          const w = waxShards[i];
          w.mesh.visible = true;
          w.mesh.position.set(0.32 + (Math.random() - 0.5) * 0.2, 1.28, 0.24);
          w.vx = (Math.random() - 0.5) * 0.9;
          w.vy = 0.65 + Math.random() * 0.85;
          w.vz = 0.55 + Math.random() * 0.7;
          w.life = 2.1 + Math.random() * 0.8;
        }
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xf59e0b, intensity: 4.5, x: 2.8, y: 1.8, z: -3.2 });

        const msg = secretLetters[letterState.readIdx % secretLetters.length];
        letterState.readIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'gaslamp_valve',
      label: '调节瓦斯街灯亮度',
      prompt: '按 [E] 扳动书报亭瓦斯阀闸 · 切换全巷街灯模式',
      x: -15.05,
      z: -1.45,
      radius: 1.55,
      markerColor: 0xfbbf24,
      onInteract() {
        lampState.modeIdx = (lampState.modeIdx + 1) % lampModes.length;
        lampState.wheelSpin = 6.2;
        const m = lampModes[lampState.modeIdx];
        vStatusMat.emissive.setHex(m.bulbColor);
        vStatusMat.color.setHex(m.bulbColor);

        playSfx('wood');
        scheduleTimer(() => playSfx('fire'), 120);
        triggerAtmospherePulse({
          color: m.bulbColor,
          intensity: 3.0 + m.mult * 1.8,
          x: -15.05,
          y: 2.2,
          z: -2.65,
        });
        notify(`瓦斯街灯切换至【${m.name}】：${m.desc}`, 4200);
      },
    },
    {
      id: 'drainpipe_rainburst',
      label: '轻叩排水管惊起雨幕',
      prompt: '按 [E] 轻叩生锈排水管与铁梯 · 惊起屋檐雨幕',
      x: 15.2,
      z: -1.3,
      radius: 1.55,
      markerColor: 0x7dd3fc,
      onInteract() {
        pipeState.burstTimer = 4.6;
        pipeState.shakeTimer = 1.25;
        for (let i = 52; i < dropCount; i++) {
          dropData[i].active = true;
          dropData[i].y = dropData[i].maxY - Math.random() * 2.2;
        }
        playSfx('water');
        scheduleTimer(() => playSfx('chime'), 160);
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.0, x: 15.2, y: 3.6, z: -2.9 });

        const msg = pipeThoughts[pipeState.tapCount % pipeThoughts.length];
        pipeState.tapCount++;
        notify(msg, 4200);
      },
    },
  ];

  // 彻底隐藏所有默认可见的出生点/传送门/交互地面发光圆环与菱形（100% 保留全部传送门与 [E] 交互逻辑！）
  function prepareDiegeticMarker(marker) {
    let ringMesh = null;
    if (!marker || !marker.group || !Array.isArray(marker.group.children)) return null;
    marker.group.visible = false;
    for (let i = 0; i < marker.group.children.length; i++) {
      const ch = marker.group.children[i];
      if (!ch) continue;
      ch.visible = false;
      if (ch.isMesh && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.material.uniforms.uOpacity.value = 0.0;
        ringMesh = ch;
      }
    }
    return ringMesh;
  }
  for (let i = 0; i < floorMarkers.length; i++) {
    floorMarkers[i].ringMesh = prepareDiegeticMarker(floorMarkers[i].marker);
  }

  const interactables = interactableDefs.map((def) => {
    const marker = H.createFloorMarker(tracker, {
      color: 0x7cb8e8,
      radius: 0.58,
      isPortal: false,
      opacity: 0.0,
    });
    const ringMesh = prepareDiegeticMarker(marker);
    marker.group.position.set(def.x, 0, def.z);
    group.add(marker.group);
    floorMarkers.push({ marker, ringMesh, x: def.x, z: def.z, isPortal: false });
    return {
      id: def.id,
      label: def.label,
      prompt: def.prompt,
      x: def.x,
      z: def.z,
      radius: def.radius,
      onInteract: def.onInteract,
    };
  });

  /* ==========================================================================
   * 实时每帧动画与环境联动 update(dt, elapsed, env)
   * ========================================================================== */

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt, 0.08);
    cipherState.lastElapsed = elapsed;
    const rain = env.rainIntensity || 0;
    const fog = env.fogDensity || 0;
    const wind = env.windStrength || 0.35;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const flash = env.lightningFlash || 0;

    // 1. 地面与建筑 PBR 雨湿粗糙度实时响应 + 冷蓝月光轮廓光联动
    for (let i = 0; i < wetStoneMaterials.length; i++) {
      const item = wetStoneMaterials[i];
      item.mat.roughness = THREE.MathUtils.lerp(item.dryRough, item.wetRough, Math.min(1, 0.35 + rain * 0.65));
    }
    moonRimLight.intensity = 0.26 + night * 0.58 + dusk * 0.20 + flash * 0.85;

    // 1b. 主角希尔维亚双靴 Contact Shadow 与平滑湿面倒影实时同步（严控低透防横条白糊块）
    const curPx = typeof env.playerX === 'number' ? env.playerX : -1.6;
    const curPz = typeof env.playerZ === 'number' ? env.playerZ : 0.9;
    playerGroundRig.rig.position.set(curPx, 0, curPz);
    playerGroundRig.reflMat.uniforms.uTime.value = elapsed;
    playerGroundRig.reflMat.uniforms.uOpacity.value = 0.11 + Math.min(1, rain) * 0.04;
    playerGroundRig.aoMat.uniforms.uOpacity.value = 0.82 + night * 0.06;

    // 1c. 三层冷青雾景深（Layer 1 / Layer 2）缓动呼吸与拱洞纵深路面更新
    depthMistLayer1.mat.uniforms.uTime.value = elapsed;
    depthMistLayer1.mat.uniforms.uOpacity.value = 0.08 + fog * 0.14 + rain * 0.04;
    depthMistLayer2.mat.uniforms.uTime.value = elapsed;
    depthMistLayer2.mat.uniforms.uOpacity.value = 0.14 + fog * 0.18 + rain * 0.05;
    tunnelFloorMat.uniforms.uTime.value = elapsed;
    tunnelExitMistMat.uniforms.uOpacity.value = 0.54 + fog * 0.22;

    // 2. 全部传送门与交互地面发光圆环严格保持隐藏（保留 100% 传送门与 [E] 交互触发！）
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      if (fm.marker && fm.marker.group) {
        fm.marker.group.visible = false;
      }
      if (fm.ringMesh) {
        fm.ringMesh.visible = false;
        if (fm.ringMesh.material && fm.ringMesh.material.uniforms && fm.ringMesh.material.uniforms.uOpacity) {
          fm.ringMesh.material.uniforms.uOpacity.value = 0.0;
        }
      }
    }

    // 3. 瓦斯路灯 3 档调光 + 墙面壁灯 + 拱门暖金吊灯（所有灯罩自发光严格 <= 0.92，严防 Bloom 烧白！）
    const targetLamp = lampModes[lampState.modeIdx];
    lampState.currentMult += (targetLamp.mult - lampState.currentMult) * (1 - Math.exp(-clampDt * 4.5));

    if (lampState.wheelSpin > 0.01) {
      vWheelGroup.rotation.x += lampState.wheelSpin * clampDt * 2.4;
      lampState.wheelSpin = Math.max(0, lampState.wheelSpin - clampDt * 4.5);
    }
    vLeverPivot.rotation.z += (targetLamp.leverAngle - vLeverPivot.rotation.z) * (1 - Math.exp(-clampDt * 8.0));

    const envLightLevel = Math.min(1.20, 0.26 + dusk * 0.52 + night * 0.76 + fog * 0.18);
    for (let i = 0; i < gasLamps.length; i++) {
      const gl = gasLamps[i];
      gl.handle.update(elapsed, env);
      const flk = 0.95 + 0.05 * Math.sin(elapsed * 7.2 + i * 2.1);
      const effMult = lampState.currentMult * flk;
      if (gl.innerPointLight) {
        gl.innerPointLight.intensity = Math.min(2.6, (0.85 + night * 0.72 + dusk * 0.38 + fog * 0.20) * effMult);
      }
      for (let g = 0; g < gl.innerGlassMats.length; g++) {
        gl.innerGlassMats[g].emissiveIntensity = Math.min(0.92, (0.46 + night * 0.28 + dusk * 0.18) * effMult);
      }
      for (let h = 0; h < gl.innerHaloMats.length; h++) {
        gl.innerHaloMats[h].opacity = Math.min(0.14, (0.07 + fog * 0.04) * envLightLevel * effMult);
      }
    }

    wallLanternGlassMat.emissiveIntensity = Math.min(0.90, (0.50 + night * 0.26 + dusk * 0.16) * lampState.currentMult);
    for (let i = 0; i < wallLanternHalos.length; i++) {
      wallLanternHalos[i].opacity = Math.min(0.16, (0.08 + fog * 0.05) * envLightLevel * lampState.currentMult);
    }
    for (let i = 0; i < tunnelSconceHalos.length; i++) {
      const ts = tunnelSconceHalos[i];
      ts.mat.opacity = Math.min(0.24, ts.base * (0.88 + 0.12 * Math.sin(elapsed * 4.2 + ts.phase)));
    }

    // 拱门中轴暖金六角锻铁吊灯随夜风轻摆（自发光严格 <= 0.88）
    archLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.0)) * (0.032 + wind * 0.05);
    alGlassMat.emissiveIntensity = Math.min(0.88, (0.52 + night * 0.24 + dusk * 0.16) * (0.86 + lampState.currentMult * 0.14));
    alHaloMat.opacity = Math.min(0.18, 0.11 + 0.03 * Math.sin(elapsed * 3.1) + fog * 0.05);

    // 5 套差异化二楼窗户 + 书报亭橱窗与檐下微暖小灯联动（严格钳位 <= 0.88 防烧白）
    warmWinMat.emissiveIntensity = Math.min(0.84, 0.34 + night * 0.42 + dusk * 0.28 + flash * 0.12);
    honeyWinMat.emissiveIntensity = Math.min(0.78, 0.30 + night * 0.38 + dusk * 0.24 + flash * 0.10);
    hearthWinMat.emissiveIntensity = Math.min(0.68, 0.28 + night * 0.32 + 0.06 * Math.sin(elapsed * 5.2));
    coldWinMat.emissiveIntensity = Math.min(0.64, 0.20 + night * 0.34 + flash * 0.18);
    boothGlowMat.emissiveIntensity = Math.min(0.86, (0.44 + night * 0.34 + dusk * 0.22) * (0.76 + lampState.currentMult * 0.24));
    boothMiniLampMat.emissiveIntensity = Math.min(0.82, (0.46 + night * 0.28 + dusk * 0.16) * (0.82 + lampState.currentMult * 0.18));
    for (let i = 0; i < boothMiniLampHalos.length; i++) {
      boothMiniLampHalos[i].opacity = Math.min(0.16, (0.09 + fog * 0.04) * envLightLevel);
    }

    // 4. 远方星辰祭浮空星火轻缓漂浮
    for (let i = 0; i < distantFestivalLights.length; i++) {
      const fl = distantFestivalLights[i];
      fl.sp.position.y = fl.baseY + Math.sin(elapsed * 1.4 + fl.phase) * 0.22;
      fl.fMat.opacity = (0.30 + night * 0.28 + dusk * 0.18) * (0.78 + 0.22 * Math.sin(elapsed * 2.8 + fl.phase));
    }

    // 5. 物理级湿青石水洼反射层 & 创意亮点②（雨洼镜面暗语探测）演出
    const wu = wetGroundOverlay.mat.uniforms;
    wu.uTime.value = elapsed;
    wu.uRain.value = Math.max(0.22, rain);
    wu.uLampBoost.value = lampState.currentMult;
    wu.uNight.value = night;
    wu.uDusk.value = dusk;
    wu.uLightning.value = flash;
    wu.uPlayerPos.value.set(curPx, curPz);

    if (cipherState.holdTimer > 0) {
      cipherState.holdTimer = Math.max(0, cipherState.holdTimer - clampDt);
      if (cipherState.holdTimer <= 0) cipherState.targetReveal = 0;
    }
    cipherState.reveal += (cipherState.targetReveal - cipherState.reveal) * (1 - Math.exp(-clampDt * 2.8));

    for (let i = 0; i < puddles.length; i++) {
      const u = puddles[i].mat.uniforms;
      u.uTime.value = elapsed;
      u.uRain.value = Math.max(0.18, rain);
      u.uLampBoost.value = lampState.currentMult * (0.4 + night * 0.7 + dusk * 0.5);
      u.uNight.value = night;
      u.uLightning.value = flash;
      if (puddles[i] === heroPuddle) {
        u.uCipherReveal.value = cipherState.reveal;
      }
    }

    const cr = cipherState.reveal;
    cipherHoloGroup.visible = cr > 0.01;
    if (cipherHoloGroup.visible) {
      cipherHoloDisc.rotation.z = elapsed * 0.35;
      cipherHoloDisc.position.y = 0.12 + cr * 0.24;
      cipherHoloMat.opacity = cr * 0.85;

      cipherHoloRing.rotation.z = -elapsed * 0.72;
      cipherHoloRing.position.y = 0.55 + cr * 0.55 + Math.sin(elapsed * 2.4) * 0.08;
      cipherHoloRingMat.opacity = cr * 0.72;

      cipherHoloUpright.position.y = 1.15 + cr * 0.42 + Math.sin(elapsed * 2.1) * 0.06;
      cipherHoloUprightMat.opacity = cr * 0.68;
      puddleCipherLight.intensity = Math.min(3.0, cr * 2.6);
    } else {
      puddleCipherLight.intensity = 0;
    }

    // 6. 旧钟楼彩窗、高空雾带 & 创意亮点①（旧钟楼深夜十三响）演出
    btGothicWin.update(elapsed, env);
    for (let i = 0; i < btGothicGlassMats.length; i++) {
      btGothicGlassMats[i].emissiveIntensity = Math.min(0.60, btGothicGlassMats[i].emissiveIntensity);
    }
    towerMistMat.opacity = 0.09 + fog * 0.18 + night * 0.07;
    for (let i = 0; i < towerMistSprites.length; i++) {
      const tm = towerMistSprites[i];
      tm.sp.position.x = tm.baseX + Math.sin(elapsed * tm.speed * (1 + wind) + i) * 1.8;
    }

    if (bellState.activeTimer > 0) {
      bellState.activeTimer = Math.max(0, bellState.activeTimer - clampDt);
      if (bellState.activeTimer <= 0) {
        bellState.targetHourZ = 0.06;
        bellState.targetMinZ = 0.16;
      }
    }
    const bellGlow = Math.min(1, bellState.activeTimer / 3.2);

    if (bellState.ropePull > 0.005) {
      bellState.ropePull = Math.max(0, bellState.ropePull - clampDt * 1.45);
      bellRopeGroup.position.y = -Math.sin(bellState.ropePull * Math.PI * 3.0) * 0.34 * bellState.ropePull;
    } else {
      bellRopeGroup.position.y = 0;
    }
    ropeGlowMat.opacity = 0.18 + 0.10 * Math.sin(elapsed * 3.2) + bellGlow * 0.45;

    if (hourHandPivot && minHandPivot) {
      const tremor = bellState.activeTimer > 0 ? Math.sin(elapsed * 26) * 0.018 : Math.sin(elapsed * 2.2) * 0.006;
      hourHandPivot.rotation.z += (bellState.targetHourZ - hourHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.6)) + tremor * 0.15;
      minHandPivot.rotation.z += (bellState.targetMinZ - minHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.1));
    }

    // 钟室大铜钟微风轻晃 + 压暗钟室内背光杜绝尖顶拱窗死白光块
    if (greatBellPivot) {
      const swingAmp = 0.025 * (0.4 + wind) + bellGlow * 0.54;
      const swingFreq = bellGlow > 0.02 ? 3.8 : 1.15;
      greatBellPivot.rotation.z = Math.sin(elapsed * swingFreq) * swingAmp;
    }
    if (belfryInnerGlowMat) {
      belfryInnerGlowMat.opacity = Math.min(0.16, 0.08 + night * 0.04 + bellGlow * 0.06);
      belfryInnerGlowMat.color.setHex(bellGlow > 0.1 ? 0x6eaee6 : 0xc27a2c);
    }

    // 表盘自发光严格控制在 0.46–0.66（十三响峰值 <= 0.86），绝不吞没 XII 罗马数字与黄铜指针！
    clockFaceMat.emissiveIntensity = Math.min(0.86, 0.44 + night * 0.18 + flash * 0.10 + bellGlow * 0.18);
    clockHaloMat.opacity = Math.min(0.16, 0.07 + night * 0.03 + fog * 0.03 + bellGlow * 0.06);
    const haloSz = 3.1 + bellGlow * 1.8 + fog * 0.6;
    clockHalo.scale.set(haloSz, haloSz, 1);
    belltowerLight.intensity = Math.min(2.1, 1.15 + night * 0.42 + flash * 0.25 + bellGlow * 0.45);

    if (mainStarRing) {
      mainStarRing.rotation.z += clampDt * (0.25 + bellGlow * 2.6);
      const rSc = 1.0 + bellGlow * 0.15;
      mainStarRing.scale.set(rSc, rSc, 1);
    }
    clockRimStarMat.opacity = 0.14 + night * 0.10 + bellGlow * 0.56;
    thirteenShaft.setState(0x7dd3fc, bellGlow * 0.42, elapsed);

    if (bellState.shockProgress > 0) {
      bellState.shockProgress += clampDt * 0.62;
      if (bellState.shockProgress >= 1.0) {
        bellState.shockProgress = 0;
        shockRingMat.uniforms.uOpacity.value = 0;
        shockRing.scale.setScalar(1);
      } else {
        const p = bellState.shockProgress;
        shockRing.scale.setScalar(1.6 + p * 18.0);
        shockRingMat.uniforms.uOpacity.value = (1.0 - p) * 0.85;
      }
    }

    starShardInst.visible = bellGlow > 0.02;
    if (starShardInst.visible) {
      starShardMat.opacity = bellGlow * 0.9;
      for (let i = 0; i < starShardCount; i++) {
        const s = starShards[i];
        s.x += s.vx * clampDt;
        s.y += s.vy * clampDt;
        s.z += s.vz * clampDt;
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(elapsed * 2 + s.spin, elapsed * 3 + s.spin, 0);
        dummy.scale.setScalar(0.65 + 0.45 * Math.sin(elapsed * 6 + i));
        dummy.updateMatrix();
        starShardInst.setMatrixAt(i, dummy.matrix);
      }
      starShardInst.instanceMatrix.needsUpdate = true;
    }

    // 7. 暗巷墙洞松动砖石、火漆蜡屑与密信微光动画（微交互 #3）
    if (letterState.openTimer > 0) {
      letterState.openTimer = Math.max(0, letterState.openTimer - clampDt);
    }
    const openAmt = Math.min(1, letterState.openTimer / 1.4);
    looseBrick.position.x = 0.32 + openAmt * 0.26;
    looseBrick.position.z = 0.16 + openAmt * 0.12;
    holeGlowMat.opacity = 0.10 + 0.05 * Math.sin(elapsed * 2.5) + openAmt * 0.68;
    letterGhost.position.y = 1.24 + openAmt * 0.42 + Math.sin(elapsed * 3.0) * 0.04;
    letterGhost.rotation.y = Math.sin(elapsed * 2.4) * 0.28;
    letterGhostMat.opacity = openAmt * 0.86;

    for (let i = 0; i < waxShards.length; i++) {
      const w = waxShards[i];
      if (w.life > 0) {
        w.life -= clampDt;
        w.vy -= 3.2 * clampDt;
        w.mesh.position.x += w.vx * clampDt;
        w.mesh.position.y = Math.max(0.05, w.mesh.position.y + w.vy * clampDt);
        w.mesh.position.z += w.vz * clampDt;
        w.mesh.rotation.x += clampDt * 5.0;
        w.mesh.rotation.y += clampDt * 3.8;
        if (w.life <= 0) w.mesh.visible = false;
      }
    }

    // 8. 统一微风斜落极细渐变雨丝 + 排水管交互水幕 + 精雕黑猫灵动呼吸与卷尾摇曳
    if (pipeState.shakeTimer > 0) {
      pipeState.shakeTimer = Math.max(0, pipeState.shakeTimer - clampDt);
      pipeLadderGroup.position.x = 15.2 + Math.sin(elapsed * 48) * 0.04 * pipeState.shakeTimer;
    } else {
      pipeLadderGroup.position.x = 15.2;
    }
    if (pipeState.burstTimer > 0) {
      pipeState.burstTimer = Math.max(0, pipeState.burstTimer - clampDt);
    }

    const baseRainVisible = rain > 0.06 || pipeState.burstTimer > 0;
    dropInst.visible = baseRainVisible;
    if (baseRainVisible) {
      // 统一微风倾角 14°–16.5°（左下斜落，与 near.js 及全局微风向完全统一！）
      const slantRad = (13.8 + Math.min(1, wind) * 2.8) * (Math.PI / 180);
      const tanSlant = Math.tan(slantRad);
      dropMat.uniforms.uOpacity.value = Math.min(0.32, 0.14 + rain * 0.14 + (pipeState.burstTimer > 0 ? 0.10 : 0));
      const posArr = rainStreakGeo.attributes.position.array;
      for (let i = 0; i < dropCount; i++) {
        const d = dropData[i];
        const showThis = d.isBurstDrop ? (pipeState.burstTimer > 0) : (rain > 0.06);
        const idx = i * 6;
        if (!showThis) {
          posArr[idx] = 0; posArr[idx + 1] = -20; posArr[idx + 2] = 0;
          posArr[idx + 3] = 0; posArr[idx + 4] = -20; posArr[idx + 5] = 0;
        } else {
          const speedBoost = d.isBurstDrop ? 1.35 : (0.85 + rain * 0.45);
          const dy = d.vy * speedBoost * clampDt;
          d.y -= dy;
          d.x -= dy * tanSlant;
          if (d.y < 0.05) {
            d.y = d.maxY;
            d.x = d.isBurstDrop
              ? (14.4 + ((i - 52) / 36) * 2.2)
              : (-16.5 + (i / 52) * 33.0 + (Math.random() - 0.5) * 1.4);
          }
          const dxLen = d.len * tanSlant;
          posArr[idx] = d.x + dxLen;
          posArr[idx + 1] = d.y + d.len;
          posArr[idx + 2] = d.z;
          posArr[idx + 3] = d.x;
          posArr[idx + 4] = d.y;
          posArr[idx + 5] = d.z;
        }
      }
      rainStreakGeo.attributes.position.needsUpdate = true;
    }

    // 排水管落地水花环仅在交互触发期间短暂绽放（平时完全透明，杜绝干砖漂浮圆环！）
    for (let i = 0; i < splashRings.length; i++) {
      const sr = splashRings[i];
      if (pipeState.burstTimer > 0) {
        const cyc = (elapsed * 2.2 + sr.phase) % 1.0;
        sr.mesh.scale.setScalar(0.35 + cyc * 1.8);
        sr.mat.opacity = (1.0 - cyc) * 0.46;
      } else {
        sr.mat.opacity = 0;
      }
    }

    // 精雕黑猫呼吸、歪头与卷尾轻摆（敲响排水管或钟鸣时警觉加速）
    const catAlert = (pipeState.burstTimer > 0 || bellState.activeTimer > 0) ? 2.2 : 1.0;
    catBody.scale.y = 1.0 + Math.sin(elapsed * 2.2) * 0.028;
    catTailPivot.rotation.z = Math.sin(elapsed * 2.0 * catAlert) * (0.18 + (catAlert - 1) * 0.12);
    catHead.rotation.y = Math.sin(elapsed * 0.65) * 0.18;
    catHead.rotation.z = Math.sin(elapsed * 0.45) * 0.05;

    for (let i = 0; i < updateCallbacks.length; i++) {
      updateCallbacks[i](clampDt, elapsed, env);
    }
  }

  function dispose() {
    for (let i = 0; i < pendingTimers.length; i++) {
      clearTimeout(pendingTimers[i]);
    }
    pendingTimers.length = 0;
    if (typeof scrollWagon?.dispose === 'function') scrollWagon.dispose();
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["capital_belltower"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["capital_belltower"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/capital_belltower/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 远景增强层
 *
 * 规范铁律：
 *   - 零 import / export ... from 语句；经 enhanceFar(THREE, ctx, built) 注入全部依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/capital_belltower_far.webp
 *     （充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼遮挡关系，抬高弧幕中心 y=18.8、
 *      放宽至 116×48 同心弧幕，令远方哥特大钟楼、雾中山顶教堂群与雨夜雷云在屋脊上方与拱洞深处完整展露）
 *   - 精确特征可逆掩隐 scenes/capital_belltower.js 中 z <= -20 的 8 处低模暗蓝方块+锥体占位天际线，
 *     dispose() 原样恢复可见性
 *   - 叠加 2 层深蓝灰雨夜翻涌低云带（闪电瞬态点亮云缘）、低对比哥特尖顶与屋脊雾岚带、
 *     远处阁楼暖琥珀/微冰蓝闪烁灯窗星点（GLSL Shader Points）
 *   - 零新增 PointLight、每帧 update 零 GC 分配、无 document 环境安全降级、全量 tracker.dispose()
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（ARC_CENTER_Z = zPos + radius）的同心圆柱弧面，
 * 确保任意视角与水平横移下多层远景永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制无缝水平循环的雨夜翻涌低云带贴图
 * R/B 编码深蓝灰厚重云腹，G/亮部编码受闪电或月光勾勒的云脊银蓝亮缘
 */
function createStormCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 10;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 68;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 6 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 44,
        rx: 48 + rng() * 88,
        ry: 18 + rng() * 30,
        alpha: 0.20 + rng() * 0.28,
        rim: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 厚重暗蓝灰雨云主体
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(28, 46, 82, ${(p.alpha * 1.15).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(20, 34, 64, ${(p.alpha * 0.68).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(16, 28, 54, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云顶冷银蓝亮脊（闪电来袭时被 shader 重点提亮）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(176, 212, 255, ${(p.alpha * p.rim * 0.82).toFixed(3)})`);
      gRim.addColorStop(0.52, `rgba(98, 138, 198, ${(p.alpha * p.rim * 0.38).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(98, 138, 198, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制低对比哥特尖顶与屋脊雨夜雾岚层贴图（柔和过渡中景老宅与远景大钟楼弧幕）
 */
function createGothicMistSkylineTex(THREE, tracker, {
  seed = 733,
  silhouetteHex = '#233558',
  mistHex = '#6d8fc2',
  rimHex = '#a8c8f0',
  withSpires = true,
  mistOpacity = 0.72,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 柔和屋脊与隐约哥特尖塔低对比剪影（克制不透明度，不盖住手绘大钟楼与山顶教堂）
  if (withSpires) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    let x = 0;
    while (x <= w) {
      const segW = 24 + rng() * 44;
      const roofY = h * (0.58 + (rng() - 0.5) * 0.16);
      const peakX = x + segW * (0.35 + rng() * 0.30);
      const peakY = roofY - (16 + rng() * 28);
      ctx.lineTo(x, roofY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(Math.min(w, x + segW), roofY + 6);
      x += segW;
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, h * 0.30, 0, h);
    grad.addColorStop(0.0, silhouetteHex);
    grad.addColorStop(0.55, silhouetteHex);
    grad.addColorStop(0.88, mistHex);
    grad.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.globalAlpha = 0.44;
    ctx.fillStyle = grad;
    ctx.fill();

    // 稀疏远处哥特针塔轮廓（避开中央 0.45~0.55 与右钟楼 0.72~0.84 视线）
    const spireUs = [0.09, 0.17, 0.31, 0.40, 0.60, 0.66, 0.90, 0.95];
    ctx.fillStyle = silhouetteHex;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < spireUs.length; i++) {
      const sx = spireUs[i] * w;
      const base = h * 0.62;
      const sh = 42 + (i % 3) * 18;
      const sw = 7 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - sw, base + 18);
      ctx.lineTo(sx - sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx, base - sh);
      ctx.lineTo(sx + sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx + sw, base + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. 绵延翻卷的雨夜冷蓝银色雾岚团
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const cy = h * (0.34 + rng() * 0.46);
    const rx = 68 + rng() * 142;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.08, cx, cy, rx);
    g.addColorStop(0.0, i % 3 === 0 ? rimHex : mistHex);
    g.addColorStop(0.55, mistHex);
    g.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.20);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 四周柔和羽化遮罩（无生硬矩形边界）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.88, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建远处旧城阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
 * 精准分布于手绘弧幕中左远山教堂露台、中央拱洞深处屋脊与右远旧城尖塔阁楼
 */
function createDistantAtticWindowStars(THREE, tracker, rng) {
  const clusters = [
    // 左侧高地哥特大教堂与石拱高架灯窗（精准贴合弧幕山顶教堂与屋脊带，不漂浮于高空云层）
    { cx: -22.0, cy: 10.6, cz: -23.6, sx: 8.0, sy: 2.2, sz: 1.6, count: 20, warmBias: 0.90 },
    { cx: -10.5, cy: 11.4, cz: -24.4, sx: 7.2, sy: 2.2, sz: 1.4, count: 22, warmBias: 0.88 },
    // 中央远山阶梯阁楼与石拱高架灯火（透过旧钟楼前庭景窗清晰可读）
    { cx: 1.5, cy: 10.2, cz: -24.2, sx: 6.5, sy: 2.0, sz: 1.4, count: 16, warmBias: 0.86 },
    { cx: 13.5, cy: 10.8, cz: -24.0, sx: 6.8, sy: 2.2, sz: 1.4, count: 16, warmBias: 0.85 },
    // 右侧远城高阁零星灯火
    { cx: 24.5, cy: 11.2, cz: -23.2, sx: 7.2, sy: 2.4, sz: 1.6, count: 18, warmBias: 0.86 },
    // 透过中央过街拱洞（x: -3.6 ~ -0.4, y: 0 ~ 4.8）远眺的湿润屋檐阁楼微灯
    { cx: -2.0, cy: 2.35, cz: -21.2, sx: 2.2, sy: 1.0, sz: 1.6, count: 16, warmBias: 0.94 },
    // 东西街端雨巷纵深远处阁楼灯点
    { cx: -22.5, cy: 6.2, cz: -21.2, sx: 5.8, sy: 2.4, sz: 1.6, count: 12, warmBias: 0.90 },
    { cx: 23.5, cy: 6.4, cz: -21.0, sx: 6.0, sy: 2.4, sz: 1.6, count: 12, warmBias: 0.88 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmAmber = new THREE.Color(0xffb44c);
  const warmCandle = new THREE.Color(0xffd682);
  const paleTallow = new THREE.Color(0xffeec2);
  const coldArcane = new THREE.Color(0x88d2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick > cl.warmBias) {
        tmpCol.copy(coldArcane);
      } else if (pick < 0.42) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.78) {
        tmpCol.copy(warmCandle);
      } else {
        tmpCol.copy(paleTallow);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 4.6 + rng() * 8.2;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.9 + rng() * 2.3;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.92 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        // 细雨掠过阁楼窗火的微弱抖动与呼吸感
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 2.13) + aPhase * 1.9);
        vTwinkle = 0.56 + 0.28 * w1 + 0.16 * w2;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(10.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.40;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.5) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.5)) * 0.22;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 0.92);
        vec3 col = mix(vColor, vec3(0.98, 0.90, 0.74), core * 0.44);
        gl_FragColor = vec4(min(col * (0.84 + core * 0.14), vec3(0.95)), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 王都旧钟楼与雨夜暗巷 — 远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -20 处与手绘弧幕穿模/冲突的 8 处低模占位方块+尖锥天际线
   *    精确特征匹配（skylineMat 暗蓝 0x162033 + BoxGeometry(depth=4.2) / ConeGeometry(h=6.8, seg=5)），
   *    绝不触碰 z = -13.2..-15.6 的星辰祭灯火或任何中景老宅与旧钟楼，dispose() 原样恢复。
   * ========================================================================== */
  const maskedSkylineMeshes = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      if (obj.position.z > -20) continue;

      const matHex = (obj.material && obj.material.color && typeof obj.material.color.getHex === 'function')
        ? obj.material.color.getHex()
        : -1;
      if (matHex !== 0x162033) continue;

      const gType = obj.geometry.type;
      const gParams = obj.geometry.parameters || {};
      const isPlaceholderBox = gType === 'BoxGeometry' && Math.abs((gParams.depth || 0) - 4.2) < 0.05;
      const isPlaceholderSpire = gType === 'ConeGeometry' && Math.abs((gParams.height || 0) - 6.8) < 0.05;

      if (isPlaceholderBox || isPlaceholderSpire) {
        maskedSkylineMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景远景弧幕（assets/world3d/backdrops/capital_belltower_far.webp）
   *    充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼的立体仰角遮挡：
   *    - 弧幕基底定位 z = -26.5、同心弧半径 68（弧心 ARC_CENTER_Z = +41.5，弧缘永不侵入房屋或星辰祭灯火）
   *    - 抬高中心 y = 18.8、放宽至 width = 116 × height = 48（纵向覆盖 y = -5.2 ~ +42.8）：
   *        * 下部湿润屋脊与暖灯窗（v ≈ 0.11–0.21 → y = 0 ~ 4.8m）透过中央过街拱洞与巷隙清晰展露；
   *        * 中上部山顶哥特大教堂群、右侧巨型发光大钟楼金盘与悬挂铜钟（v ≈ 0.60–0.74 → y = 23.6 ~ 30.3m）
   *          极具压迫感地耸立于 13.3m 暗巷高墙与屋脊之上，在 far 广角仰拍机位中完整呈现，绝不被中景建筑挡死！
   * ========================================================================== */
  const ARC_CENTER_Z = 44.5;
  const BACKDROP_Z = -26.5;
  // 水平对位使 3D 旧钟楼 (x=5.5, z=-11.2) 背后完整展现远山哥特大教堂群、高架石拱与雨夜雷云，绝不与画幕右侧绘钟楼重影
  const BACKDROP_BASE_X = 13.5;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, 14.8, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/capital_belltower_far.webp',
    fallbackType: 'capital_belltower',
    width: 114,
    height: 42,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.58,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层深蓝灰雨夜翻涌低云带（同心弧幕 GLSL，闪电时瞬态照亮云缘）
   * ========================================================================== */
  const stormCloudTexA = createStormCloudBandTex(THREE, tracker, 613);
  const stormCloudTexB = createStormCloudBandTex(THREE, tracker, 947);

  function buildStormCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, parallaxFactor }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uCloudTint: { value: new THREE.Color(0x3a527a) },
        uRimTint: { value: new THREE.Color(0x7fa4dc) },
        uLightning: { value: 0.0 },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uCloudTint;
        uniform vec3 uRimTint;
        uniform float uLightning;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          // 亮部权重提取云脊与底缘，闪电瞬态照亮翻涌云缘
          float edgeLum = smoothstep(0.28, 0.78, texel.b);
          vec3 col = mix(texel.rgb * uCloudTint, uRimTint * (0.85 + uLightning * 1.45), edgeLum * (0.42 + uLightning * 0.58));
          col += vec3(0.72, 0.86, 1.0) * edgeLum * uLightning * 0.85;
          float alpha = texel.a * sideFade * vertFade * (uOpacity + uLightning * 0.18);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, parallaxFactor, offset: rng() };
  }

  const stormClouds = [];
  if (stormCloudTexA) {
    stormClouds.push(buildStormCloudBand({
      zPos: -24.2,
      yPos: 22.8,
      width: 110,
      height: 11.8,
      tex: stormCloudTexA,
      repeatX: 1.50,
      speed: 0.0072,
      baseOpacity: 0.40,
      parallaxFactor: 0.22,
    }));
  }
  if (stormCloudTexB) {
    stormClouds.push(buildStormCloudBand({
      zPos: -22.4,
      yPos: 19.2,
      width: 104,
      height: 9.4,
      tex: stormCloudTexB,
      repeatX: 1.85,
      speed: 0.0112,
      baseOpacity: 0.34,
      parallaxFactor: 0.16,
    }));
  }

  /* ==========================================================================
   * 4. 远景第三层冷青雨夜雾岚带（2 层同心弧幕，将 z=-10.8 旧钟楼与远山教堂清晰拉开景深）
   * ========================================================================== */
  const mistLayerConfigs = [
    {
      zPos: -20.2,
      yPos: 16.4,
      width: 98,
      height: 12.6,
      baseOpacity: 0.28,
      parallaxFactor: 0.14,
      dayHex: 0x8ea8cf,
      duskHex: 0x6f6e99,
      nightHex: 0x4270aa,
      texOpts: {
        seed: 733,
        silhouetteHex: '#1d3258',
        mistHex: '#6ea2d8',
        rimHex: '#bae0ff',
        withSpires: true,
        mistOpacity: 0.72,
      },
    },
    {
      zPos: -18.2,
      yPos: 5.6,
      width: 88,
      height: 11.4,
      baseOpacity: 0.22,
      parallaxFactor: 0.09,
      dayHex: 0xa4bce0,
      duskHex: 0x7b78a4,
      nightHex: 0x4b7cb8,
      texOpts: {
        seed: 881,
        silhouetteHex: '#243a62',
        mistHex: '#7cb2e4',
        rimHex: '#cbe6ff',
        withSpires: false,
        mistOpacity: 0.82,
      },
    },
  ];

  const mistLayers = [];
  for (let i = 0; i < mistLayerConfigs.length; i++) {
    const mc = mistLayerConfigs[i];
    const tex = createGothicMistSkylineTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.nightHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistLayers.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.15,
    });
  }

  /* ==========================================================================
   * 5. 远处阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
   * ========================================================================== */
  const atticWindowStars = createDistantAtticWindowStars(THREE, tracker, rng);
  group.add(atticWindowStars.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env) — 严守零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（每帧零 new）
  const cDayBackdrop = new THREE.Color(0xd2e0f5);
  const cDuskBackdrop = new THREE.Color(0xcfaec8);
  const cNightBackdrop = new THREE.Color(0x98b4e0);
  const cFogDay = new THREE.Color(0x9cb4d6);
  const cFogDusk = new THREE.Color(0x6d6992);
  const cFogNight = new THREE.Color(0x1b2d52);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0x7c92b6);
  const cCloudDusk = new THREE.Color(0x56547e);
  const cCloudNight = new THREE.Color(0x283e68);
  const cRimDay = new THREE.Color(0xcfe0f7);
  const cRimDusk = new THREE.Color(0xa69cc8);
  const cRimNight = new THREE.Color(0x6e98d6);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步相机横移，平滑驱动弧幕与云雾深度视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕昼夜/雨雾/闪电色彩与明度联动（雨夜保持通透蓝金层次，闪电骤亮远方尖塔）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.22;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.88);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.38, fog * 0.28 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持雨夜默认下画幕大钟楼金盘与蓝青屋脊饱满可读（不闷黑、不过曝）
      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.66;
      const nightLit = 0.56;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = Math.min(0.95, emit + lightning * 0.30);
    }

    // 2. 2 层翻涌雨云带滚动 + 闪电照亮云缘
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.88);

    tmpColB.copy(cRimDay);
    if (dusk > 0.01) tmpColB.lerp(cRimDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cRimNight, night * 0.88);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.75);

    for (let i = 0; i < stormClouds.length; i++) {
      const cb = stormClouds[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.55 + rain * 0.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uCloudTint.value.copy(tmpColA);
      cb.mat.uniforms.uRimTint.value.copy(tmpColB);
      cb.mat.uniforms.uLightning.value = lightning;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.85 + rain * 0.28 + fog * 0.26)
      );
      cb.mesh.position.x = smoothCamX * cb.parallaxFactor;
    }

    // 3. 哥特尖顶与屋脊雾岚带缓动呼吸
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      tmpColA.copy(ml.dayCol);
      if (dusk > 0.01) tmpColA.lerp(ml.duskCol, dusk * 0.85);
      if (night > 0.01) tmpColA.lerp(ml.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      ml.mat.color.copy(tmpColA);

      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.42 + ml.phase);
      ml.mat.opacity = Math.min(0.58, ml.baseOpacity * (0.82 + fog * 0.76 + rain * 0.24) * breathe);
      ml.mesh.position.x = smoothCamX * ml.parallaxFactor + Math.sin(elapsed * 0.16 + ml.phase) * 0.55;
      ml.mesh.position.y = ml.baseY + Math.cos(elapsed * 0.24 + ml.phase) * 0.10;
    }

    // 4. 远处阁楼暖黄灯窗星点微闪烁
    atticWindowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.18 + dusk * 0.58 + night * 0.84) * (1.0 - fog * 0.36) * (1.0 - rain * 0.12);
    atticWindowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.14, 0.94);
    atticWindowStars.points.position.x = smoothCamX * 0.16;
  }

  function dispose() {
    for (let i = 0; i < maskedSkylineMeshes.length; i++) {
      try {
        maskedSkylineMeshes[i].obj.visible = maskedSkylineMeshes[i].prevVisible;
      } catch (_) {}
    }
    maskedSkylineMeshes.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/capital_belltower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 前景框景、中景立面精修、暗镜湿洼与柔和气灯雾晕层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡步行区与主角/旧钟楼/书报亭视线、全量 tracker 释放铁律：
 *   1. 清剿低模绿球：精确特征可逆隐藏原场景残留扁平 Icosahedron 藤球，原位换装暗湿常春藤垂蔓，dispose() 完整还原；
 *   2. 东西街口哥特雨拱收边（严避主画面中央旧书报亭与旧钟楼，接入 ashlar_limestone PBR，杜绝黑拱切招牌）；
 *   3. 统一微风斜落细雨丝（THREE.LineSegments 渐变银蓝细丝，严格对齐主场景 14°–16.5° 左下斜落，零垂直粗白棒）；
 *   4. 中景立面精修：对齐最新建筑布局的 ashlar_limestone 扶壁石肋、滴水檐与深靛暗金旗帘（零前庭悬空构件）；
 *   5. 6 处暗调高光湿青石微凹积水反射斑（y = 0.012，模拟 roughness 0.08 深色湿洼镜面与羽化边缘，零牙膏椭圆/干砖橙环）；
 *   6. 6 盏瓦斯路灯超柔和指数衰减体积雾晕光瀑 Shader（彻底清除 ConeGeometry 硬边光锥）+ 5 处雨雾微尘。
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cloneTexLocal(THREE, tracker, srcTex, rx = 1, ry = 1, srgb = true) {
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

function makeSafeCanvasLocal(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 512x512 立体常春藤掌状叶簇 CanvasTexture（深湿墨绿+微润冷月叶缘+清晰叶脉，告别扁平锯齿色块）
 */
function createRichIvyClusterTex(THREE, tracker, variantSeed = 1) {
  const sz = 512;
  const c = makeSafeCanvasLocal(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);
  const rng = makeSeededRng(91003 + variantSeed * 7919);

  // 先绘内部微曲细蔓枝干连接各叶片
  ctx.lineCap = 'round';
  for (let s = 0; s < 4; s++) {
    const sx = 128 + s * 84 + (rng() - 0.5) * 32;
    ctx.strokeStyle = 'rgba(26, 38, 28, 0.88)';
    ctx.lineWidth = 4.5 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, 26 + rng() * 30);
    ctx.bezierCurveTo(
      sx + (rng() - 0.5) * 90, 175,
      sx + (rng() - 0.5) * 95, 330,
      sx + (rng() - 0.5) * 70, 476
    );
    ctx.stroke();
  }

  // 绘制经典 3~5 裂掌状常春藤叶片（外冷月润边 + 深湿叶面 + 淡青叶脉）
  function drawIvyLeaf(cx, cy, radius, angle, toneMix) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, radius * 0.42);
    ctx.bezierCurveTo(-radius * 0.48, radius * 0.48, -radius * 0.92, radius * 0.14, -radius * 0.78, -radius * 0.16);
    ctx.quadraticCurveTo(-radius * 0.42, -radius * 0.10, -radius * 0.46, -radius * 0.58);
    ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.44, 0, -radius * 1.04);
    ctx.quadraticCurveTo(radius * 0.18, -radius * 0.44, radius * 0.46, -radius * 0.58);
    ctx.quadraticCurveTo(radius * 0.42, -radius * 0.10, radius * 0.78, -radius * 0.16);
    ctx.bezierCurveTo(radius * 0.92, radius * 0.14, radius * 0.48, radius * 0.48, 0, radius * 0.42);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -radius, 0, radius * 0.55);
    if (toneMix < 0.35) {
      grad.addColorStop(0, '#36684f');
      grad.addColorStop(0.55, '#214533');
      grad.addColorStop(1, '#12281d');
    } else if (toneMix < 0.72) {
      grad.addColorStop(0, '#447a61');
      grad.addColorStop(0.50, '#27503b');
      grad.addColorStop(1, '#152e22');
    } else {
      grad.addColorStop(0, '#588c79');
      grad.addColorStop(0.45, '#2d5b45');
      grad.addColorStop(1, '#183427');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // 雨夜微润冷月叶缘轮廓
    ctx.strokeStyle = 'rgba(136, 186, 206, 0.34)';
    ctx.lineWidth = Math.max(1.2, radius * 0.045);
    ctx.stroke();

    // 淡青主脉与侧脉
    ctx.strokeStyle = 'rgba(128, 178, 152, 0.42)';
    ctx.lineWidth = Math.max(1.0, radius * 0.042);
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.36);
    ctx.lineTo(0, -radius * 0.82);
    ctx.moveTo(0, radius * 0.08);
    ctx.lineTo(-radius * 0.56, -radius * 0.14);
    ctx.moveTo(0, radius * 0.08);
    ctx.lineTo(radius * 0.56, -radius * 0.14);
    ctx.moveTo(0, -radius * 0.18);
    ctx.lineTo(-radius * 0.34, -radius * 0.48);
    ctx.moveTo(0, -radius * 0.18);
    ctx.lineTo(radius * 0.34, -radius * 0.48);
    ctx.stroke();

    ctx.restore();
  }

  // 分三层叠画 34 枚自然错落大小叶片，顶部丰茂、底部顺势收尖垂落
  for (let i = 0; i < 34; i++) {
    const tY = rng();
    const spreadX = (1.0 - tY * 0.44) * 188;
    const lx = 256 + (rng() - 0.5) * 2.0 * spreadX;
    const ly = 54 + tY * 408;
    const lr = (30 + rng() * 34) * (1.08 - tY * 0.34);
    const la = (rng() - 0.5) * 1.45 + (lx < 256 ? -0.22 : 0.22);
    drawIvyLeaf(lx, ly, lr, la, rng());
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建带 3D 曲折藤蔓主干 + 多层曲面立体叶簇的写实墙面垂藤（roughness >= 0.85，配合微润冷月边缘）
 */
function createSculptedWallIvyCluster(THREE, tracker, sharedAssets, {
  width = 1.30,
  height = 2.60,
  depth = 0.30,
  seed = 301,
  swayAmp = 0.032,
} = {}) {
  const rng = makeSeededRng(seed * 4871 + 17);
  const root = new THREE.Group();
  root.name = `sculpted_wall_ivy_${seed}`;

  const swayGroup = new THREE.Group();
  root.add(swayGroup);

  // 1. 3~5 条 3D 曲折木质攀援主蔓与侧须（CatmullRomCurve3 + TubeGeometry）
  const vineCount = width > 1.0 ? 4 : 3;
  for (let v = 0; v < vineCount; v++) {
    const fracX = vineCount === 1 ? 0 : ((v / (vineCount - 1)) - 0.5) * width * 0.82;
    const lenRatio = 0.68 + rng() * 0.34;
    const vHeight = height * lenRatio;
    const pts = [];
    const segs = 6;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const px = fracX + Math.sin(t * Math.PI * 2.1 + v * 1.7 + seed) * (0.09 + t * 0.07) + (rng() - 0.5) * 0.04;
      const py = height * 0.48 - t * vHeight;
      const pz = 0.005 + Math.sin(t * Math.PI) * depth * 0.42 + (rng() - 0.5) * 0.02;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, 0.015 + rng() * 0.008, 6, false));
    const tubeMesh = new THREE.Mesh(tubeGeo, sharedAssets.stemMat);
    swayGroup.add(tubeMesh);
  }

  // 2. 三层景深错落的 3D 弧形叶簇卡群（背影深层 + 中层主团 + 外缘微润层，立体饱满零锯齿）
  const cardCount = Math.max(14, Math.min(26, Math.round((width * height) * 6.8)));
  for (let i = 0; i < cardCount; i++) {
    const tY = Math.pow(rng(), 0.86); // 上檐密实、向下渐次自然悬垂
    const halfSpanX = width * 0.52 * (1.0 - tY * 0.34);
    const cx = (rng() - 0.5) * 2.0 * halfSpanX;
    const cy = height * 0.44 - tY * height * 0.90;
    const tier = i % 3; // 0: 贴墙深影, 1: 中层主体, 2: 外层微润受光
    const cz = 0.035 + tier * (depth * 0.34) + rng() * 0.05;

    const cardScale = (0.34 + rng() * 0.30) * (1.06 - tY * 0.30) * Math.min(1.15, Math.max(0.72, width * 0.82));
    const mat = tier === 0
      ? sharedAssets.leafMatDeep
      : (tier === 1 ? sharedAssets.leafMatMid : sharedAssets.leafMatRim);
    const card = new THREE.Mesh(sharedAssets.curvedLeafGeo, mat);
    card.position.set(cx, cy, cz);
    card.scale.set(cardScale * (0.90 + rng() * 0.25), cardScale * (0.95 + rng() * 0.35), cardScale);
    card.rotation.set(
      0.16 + rng() * 0.34,
      (rng() - 0.5) * 0.95,
      (rng() - 0.5) * 0.72
    );
    swayGroup.add(card);
  }

  const phase = (seed % 97) * 0.37;
  root.update = function updateIvy(elapsed, env) {
    const w = env && typeof env.windStrength === 'number' ? env.windStrength : 0.38;
    const amp = swayAmp * (0.55 + w * 0.85);
    swayGroup.rotation.z = Math.sin(elapsed * 1.45 + phase) * amp;
    swayGroup.rotation.x = Math.cos(elapsed * 1.12 + phase * 1.3) * amp * 0.45;
  };
  return root;
}

/**
 * 超柔和指数衰减煤气灯体积雾晕光瀑（屏幕对齐柔边 Billboard Shader，零 ConeGeometry 硬边轮廓！）
 */
function createSoftGasLampPlume(THREE, tracker, {
  width = 2.6,
  height = 3.0,
  color = 0xeb9b38,
  coreColor = 0xffd27e,
  opacity = 0.10,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: opacity },
      uMist: { value: 0.45 },
      uTime: { value: 0 },
      uSeed: { value: 0 },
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
        // 灯泡位于 vUv = (0.5, 0.80)，向下自然发散为雨雾柔晕，绝无硬直斜边！
        float dx = (vUv.x - 0.5) * 2.0;
        float dyBulb = (vUv.y - 0.80) * 2.2;

        // 1. 灯芯周围紧凑暖琥珀柔光核（严格控能防止叠加触发 Bloom 烧白）
        float coreHalo = exp(-(dx * dx * 6.2 + dyBulb * dyBulb * 7.0)) * 0.42;
        float midHalo = exp(-(dx * dx * 2.2 + dyBulb * dyBulb * 2.6)) * 0.28;

        // 2. 向下柔和散射的雨雾指数光瀑（宽度随高度缓慢羽化，边缘严格归零）
        float tDown = clamp((0.80 - vUv.y) / 0.80, 0.0, 1.0);
        float spread = mix(0.24, 0.56, pow(tDown, 0.72));
        float horizGauss = exp(-pow(dx / spread, 2.0) * 2.9);
        float vertExp = exp(-tDown * (2.60 - uMist * 0.50))
          * smoothstep(0.0, 0.24, vUv.y)
          * smoothstep(1.0, 0.84, vUv.y);
        float mistPlume = horizGauss * vertExp * (0.34 + uMist * 0.26);

        // 3. 四周绝对安全羽化（彻底杜绝任何矩形或三角轮廓线）
        float edgeSafety = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
          * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.88, vUv.y);

        float shimmer = 0.94 + 0.06 * sin(uTime * 3.4 + uSeed + vUv.y * 4.5);
        float energy = (coreHalo + midHalo + mistPlume) * edgeSafety * shimmer;
        float alpha = clamp(energy * uOpacity, 0.0, 0.16);
        if (alpha < 0.003) discard;

        vec3 col = mix(uColor, uCoreColor, clamp(coreHalo * 0.65, 0.0, 0.68));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, mat };
}

/**
 * 暗调高光湿青石微凹积水反射斑（y = 0.012，模拟 roughness 0.08 暗水面与羽化边缘，零牙膏白斑！）
 */
function createDarkGlossWetPatch(THREE, tracker, {
  radiusX = 1.5,
  radiusZ = 0.78,
  lampColor = 0xffbe5c,
  seed = 1.0,
  baseOpacity = 0.44,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2.2, radiusZ * 2.2, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0.52 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uLightning: { value: 0.0 },
      uSeed: { value: seed },
      uLampColor: { value: new THREE.Color(lampColor) },
      uOpacity: { value: baseOpacity },
      uStepCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uStepTime: { value: -20.0 },
      uPlayerPos: { value: new THREE.Vector2(-1.6, 0.9) },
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
      uniform float uRain;
      uniform float uNight;
      uniform float uDusk;
      uniform float uLightning;
      uniform float uSeed;
      uniform vec3 uLampColor;
      uniform float uOpacity;
      uniform vec2 uStepCenter;
      uniform float uStepTime;
      uniform vec2 uPlayerPos;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float ang = atan(p.y, p.x);
        // 有机低洼积水边界（柔边多谐波扰动，绝非几何椭圆或灰白贴片！）
        float rMod = 0.78
          + 0.11 * sin(ang * 2.0 + uSeed * 1.3)
          + 0.07 * cos(ang * 3.0 - uSeed * 2.1)
          + 0.04 * sin(ang * 5.0 + uSeed * 0.7);
        float d = length(p) / rMod;
        float outerMask = 1.0 - smoothstep(0.32, 0.98, d);
        if (outerMask <= 0.004) discard;
        float innerCore = 1.0 - smoothstep(0.18, 0.72, d);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.18 + 0.82 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.6);

        // 1. 深邃浸湿暗石镜底（模拟 roughness 0.08 真实积水吸光，绝不发乳白/青白！）
        vec3 darkMirror = mix(vec3(0.028, 0.042, 0.075), vec3(0.012, 0.022, 0.046), clamp(uNight, 0.0, 1.0));

        // 2. 克制冷蓝夜空掠射 + 纵向微扰暖灯丝倒影（仅限积水核心内）
        float waveX = sin(vWorldPos.z * 7.5 + uTime * 2.3 + uSeed) * 0.055 * (0.4 + uRain * 0.7);
        float colBand = exp(-pow((p.x + waveX) * 2.8, 2.0)) * exp(-p.y * p.y * 1.4);
        float shimmer = 0.74 + 0.26 * sin(vWorldPos.z * 14.0 - uTime * 3.2 + p.x * 5.0);
        float nightWeight = clamp(0.34 + uDusk * 0.62 + uNight * 0.88, 0.25, 1.15);

        vec3 skyGlint = vec3(0.055, 0.10, 0.19) * fresnel * innerCore * (0.65 + uLightning * 1.1);
        vec3 lampSheen = uLampColor * colBand * shimmer * innerCore * fresnel * nightWeight * 0.26;

        // 3. 严格避让主角双靴与默认出生位（-1.6, 0.9）且压低涟漪亮度 < 0.20，绝不出现高亮实心蓝白圈
        float playerDist = length(vWorldPos.xz - uPlayerPos);
        float spawnDist = length(vWorldPos.xz - vec2(-1.6, 0.9));
        float rippleClear = smoothstep(1.05, 1.85, min(playerDist, spawnDist));

        float ripple = 0.0;
        if (uRain > 0.08 && innerCore > 0.05 && rippleClear > 0.01) {
          vec2 cellUv = vWorldPos.xz * 1.75;
          vec2 cid = floor(cellUv);
          vec2 f = fract(cellUv) - 0.5;
          float h = hash21(cid + uSeed);
          if (h > 0.54) {
            float ph = fract(uTime * (0.90 + uRain * 0.45) + h * 6.283);
            float r = length(f);
            ripple = smoothstep(0.020, 0.0, abs(r - ph * 0.34)) * pow(1.0 - ph, 2.0) * uRain * innerCore * 0.10 * rippleClear;
          }
        }

        // 主角踏水微涟漪（仅在离开脚底后柔和外扩且严格压低透明度）
        float dtStep = uTime - uStepTime;
        if (dtStep >= 0.0 && dtStep < 1.6 && innerCore > 0.04) {
          float sDist = length(vUv - uStepCenter);
          float sRing = smoothstep(0.026, 0.0, abs(sDist - dtStep * 0.26)) * (1.0 - dtStep / 1.6);
          ripple += sRing * innerCore * 0.14 * rippleClear;
        }

        vec3 rippleTint = mix(vec3(0.32, 0.48, 0.68), uLampColor, 0.36) * clamp(ripple, 0.0, 0.15);
        vec3 col = darkMirror + skyGlint + lampSheen + rippleTint;
        float alpha = clamp(outerMask * uOpacity * (0.76 + uRain * 0.24), 0.0, 0.58);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, mat };
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_near_layer';

  const rng = makeSeededRng(20261206);
  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 2.35; // 4.95（仅用于东西远端街口收边，彻底避让主画面）

  // 接入真实 ashlar_limestone PBR 贴图与锻铁 PBR 贴图（严格克隆独立 repeat，绝不污染共享缓存）
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('ashlar') : null;
  const ashlarDiffuse = cloneTexLocal(THREE, tracker, worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('dark') : null, 1.4, 2.8, true);
  const ashlarNormal = cloneTexLocal(THREE, tracker, (ashlarPbr && ashlarPbr.normalMap) || (worldTex && worldTex.normals && worldTex.normals.ashlar), 1.4, 2.8, false);
  const ashlarRough = cloneTexLocal(THREE, tracker, (ashlarPbr && ashlarPbr.roughnessMap) || (worldTex && worldTex.roughness && worldTex.roughness.ashlar), 1.4, 2.8, false);
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex?.glowDisc?.() || null;

  const wetBluestoneParams = {
    color: 0x62728b,
    map: ashlarDiffuse,
    roughnessMap: ashlarRough,
    roughness: 0.48,
    metalness: 0.08,
  };
  if (ashlarNormal) {
    wetBluestoneParams.normalMap = ashlarNormal;
    wetBluestoneParams.normalScale = new THREE.Vector2(0.76, 0.76);
  } else if (bumpAshlar) {
    wetBluestoneParams.bumpMap = bumpAshlar;
    wetBluestoneParams.bumpScale = 0.030;
  }
  const wetBluestoneMat = tracker.mat(new THREE.MeshStandardMaterial(wetBluestoneParams));

  const darkTrimStoneParams = {
    color: 0x6b7c96,
    map: ashlarDiffuse,
    roughnessMap: ashlarRough,
    roughness: 0.44,
    metalness: 0.10,
  };
  if (ashlarNormal) {
    darkTrimStoneParams.normalMap = ashlarNormal;
    darkTrimStoneParams.normalScale = new THREE.Vector2(0.68, 0.68);
  } else if (bumpAshlar) {
    darkTrimStoneParams.bumpMap = bumpAshlar;
    darkTrimStoneParams.bumpScale = 0.024;
  }
  const darkTrimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(darkTrimStoneParams));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a212e,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.34,
    metalness: 0.86,
  }));

  const tarnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29e52,
    roughness: 0.32,
    metalness: 0.84,
  }));

  // 需随雨势动态调节雨水包浆粗糙度的石材列表
  const wetStoneEntries = [
    { mat: wetBluestoneMat, dryRough: 0.72, wetRough: 0.34 },
    { mat: darkTrimStoneMat, dryRough: 0.68, wetRough: 0.32 },
  ];

  const foliageAnimators = [];
  const bannerAnimators = [];
  const wetPatchEntries = [];
  const dustAnimators = [];
  const lampPlumeEntries = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景可能残留的低模 Icosahedron 绿球藤蔓，原位替换为精细暗湿常春藤垂蔓
   *       严格贴合现行建筑实体墙面（1/2 号宅、过街拱楼、守钟人低墙、x=5.5 旧钟楼、4/5 号宅），
   *       绝对不在旧钟楼前庭上空悬空漂浮！
   * ========================================================================== */
  const maskedLowPolyIvy = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'IcosahedronGeometry' &&
        obj.material &&
        obj.material.color &&
        typeof obj.material.color.getHex === 'function' &&
        obj.material.color.getHex() === 0x163829
      ) {
        maskedLowPolyIvy.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  // 共享立体墙面垂藤贴图、3D 弧形叶簇几何体与三层材质（roughness >= 0.85 + 微润冷月边缘）
  const ivyTexA = createRichIvyClusterTex(THREE, tracker, 1);
  const ivyTexB = createRichIvyClusterTex(THREE, tracker, 2);
  const curvedLeafGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 3, 3));
  {
    const pos = curvedLeafGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const lx = pos.getX(k);
      const ly = pos.getY(k);
      // 柔和拱起立体弧面，彻底摆脱平面贴片硬折感
      const bulge = (0.14 - (lx * lx * 0.24 + ly * ly * 0.16));
      pos.setZ(k, bulge);
    }
    curvedLeafGeo.computeVertexNormals();
  }
  const sharedIvyAssets = {
    curvedLeafGeo,
    stemMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x243326,
      roughness: 0.90,
      metalness: 0.02,
    })),
    leafMatDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b705b,
      map: ivyTexA,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.90,
      metalness: 0.02,
    })),
    leafMatMid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x628c74,
      map: ivyTexB || ivyTexA,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.87,
      metalness: 0.03,
      emissive: new THREE.Color(0x0b1922),
      emissiveIntensity: 0.12,
    })),
    leafMatRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7aa494,
      map: ivyTexA,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.04,
      emissive: new THREE.Color(0x122938),
      emissiveIntensity: 0.16,
    })),
  };

  // 9 处墙面垂藤按每栋老宅窗框与墙角精确净空逐一落于实心窗间墙墩/扶壁正面，零盖窗、零悬边、零浮空！
  const wallIvyConfigs = [
    // 1 号与 2 号老宅实心窗间墙墩（upperBody 前表面精确在 z = -3.84）
    { x: -15.75, y: 6.10, z: -3.84, w: 0.78, h: 2.60, d: 0.28, seed: 301 },
    { x: -8.88,  y: 6.15, z: -3.84, w: 0.84, h: 2.60, d: 0.28, seed: 302 },
    // 3 号跨街过街楼二楼左右外角窄实墙（archUpper 前表面 z = -3.52，收窄至 w=0.56 严避两侧尖拱窗与墙边）
    { x: -4.84,  y: 8.35, z: -3.52, w: 0.56, h: 2.08, d: 0.24, seed: 303 },
    { x: 0.84,   y: 8.35, z: -3.52, w: 0.56, h: 2.08, d: 0.24, seed: 304 },
    // 守钟人矮附墙（annexWall 前表面精确在 z = -3.40）
    { x: 3.36,   y: 2.38, z: -3.40, w: 0.68, h: 0.84, d: 0.22, seed: 305 },
    // 真实 3D 旧钟楼底层左右前扶壁（b1 中心 3.36/7.64、宽 0.68、前表面 z = -8.72，幅宽 0.60 严落扶壁面内）
    { x: 3.36,   y: 3.05, z: -8.72, w: 0.60, h: 2.35, d: 0.24, seed: 306 },
    { x: 7.64,   y: 3.05, z: -8.72, w: 0.60, h: 2.35, d: 0.24, seed: 307 },
    // 4 号宅中轴宽实墙墩（10.28~11.96，z=-3.94）与 5 号宅左中实墙墩（避排水管 15.55 与中窗 16.24，高于阳台，z=-3.74）
    { x: 11.12,  y: 6.05, z: -3.94, w: 0.96, h: 2.65, d: 0.28, seed: 308 },
    { x: 15.88,  y: 6.20, z: -3.74, w: 0.54, h: 2.50, d: 0.24, seed: 309 },
  ];
  for (let i = 0; i < wallIvyConfigs.length; i++) {
    const ic = wallIvyConfigs[i];
    const vine = createSculptedWallIvyCluster(THREE, tracker, sharedIvyAssets, {
      width: ic.w,
      height: ic.h,
      depth: ic.d,
      swayAmp: 0.032,
      seed: ic.seed,
    });
    vine.position.set(ic.x, ic.y, ic.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】东西远端街口哥特雨拱收边（仅置 x = ±19.2，彻底移除此前切割旧书报亭招牌的 x = ±6.85 前景黑拱！）
   *       且接入 ashlar_limestone PBR 石材与冷月蓝微润，永不发黑死板
   * ========================================================================== */
  function addOuterEntranceArchWing({ x, z, rotY, seedBase }) {
    const innerSign = x < 0 ? 1 : -1;
    const wing = new THREE.Group();
    wing.position.set(x, -0.08, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width: 2.0,
      height: 5.8,
      frameWidth: 0.34,
      depth: 0.44,
      springRatio: 0.60,
      color: 0x63748e,
      accentColor: 0xc29e52,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    if (arch.stoneMat) {
      if (ashlarDiffuse) arch.stoneMat.map = ashlarDiffuse;
      if (ashlarNormal) {
        arch.stoneMat.normalMap = ashlarNormal;
        arch.stoneMat.normalScale = new THREE.Vector2(0.72, 0.72);
      }
      if (ashlarRough) arch.stoneMat.roughnessMap = ashlarRough;
      arch.stoneMat.emissive = new THREE.Color(0x14223a);
      arch.stoneMat.emissiveIntensity = 0.22;
      arch.stoneMat.needsUpdate = true;
      wetStoneEntries.push({ mat: arch.stoneMat, dryRough: 0.70, wetRough: 0.32 });
    }
    wing.add(arch);

    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(3.05, 0.52, 0.84)),
      wetBluestoneMat
    );
    plinth.position.set(0, -0.16, 0);
    plinth.receiveShadow = true;
    wing.add(plinth);

    const eaveLen = 3.55;
    const eaveGroup = new THREE.Group();
    eaveGroup.position.set(innerSign * 0.34, 5.42, -0.16);
    eaveGroup.rotation.z = -innerSign * 0.08;
    const roofSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen, 0.10, 0.80)), forgedIronMat);
    roofSlab.rotation.x = 0.26;
    roofSlab.position.set(0, 0.14, 0.06);
    const troughBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen + 0.10, 0.06, 0.22)), forgedIronMat);
    troughBottom.position.set(0, -0.05, -0.32);
    const brassBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.032, 0.048)), tarnishedBrassMat);
    brassBead.position.set(0, 0.04, -0.42);
    eaveGroup.add(roofSlab, troughBottom, brassBead);
    wing.add(eaveGroup);

    const ivyShoulder = createSculptedWallIvyCluster(THREE, tracker, sharedIvyAssets, {
      width: 1.32,
      height: 2.15,
      depth: 0.34,
      swayAmp: 0.044,
      seed: seedBase + 1,
    });
    // 静态审计 P0 修复：前移 10cm 至局部 z = -0.22 严密紧贴拱肩石面（arch depth=0.44 -> 背面精确在 -0.22）
    ivyShoulder.position.set(innerSign * 1.0, 5.15, -0.22);
    wing.add(ivyShoulder);
    foliageAnimators.push(ivyShoulder);

    group.add(wing);
  }

  addOuterEntranceArchWing({ x: -19.2, z: fgEdgeZ, rotY: 0.46, seedBase: 130 });
  addOuterEntranceArchWing({ x: 19.2, z: fgEdgeZ, rotY: -0.46, seedBase: 140 });

  /* ==========================================================================
   * 【二】统一微风倾角（~14°–16.5°）极细半透明银蓝檐下雨丝（THREE.LineSegments 渐变 Shader）
   *       彻底删除原 144 根粗白垂直 CylinderGeometry 棒！与主场景及全局微风方向 100% 统一！
   * ========================================================================== */
  const rainCurtainCount = 96;
  const rainLinePos = new Float32Array(rainCurtainCount * 6);
  const rainLineGrad = new Float32Array(rainCurtainCount * 2);
  const rainThreads = [];

  for (let i = 0; i < rainCurtainCount; i++) {
    // 沿暗巷檐线与中远景均匀分布，绝不贴镜头前制造遮眼白棒
    const rx = -17.5 + (i / rainCurtainCount) * 35.0 + (rng() - 0.5) * 1.2;
    const rz = -3.1 + rng() * 5.6;
    const maxY = 5.4 + rng() * 4.2;
    rainThreads.push({
      x: rx,
      baseX: rx,
      y: rng() * maxY,
      z: rz,
      maxY,
      vy: 8.4 + rng() * 3.8,
      len: 0.56 + rng() * 0.42,
    });
    rainLineGrad[i * 2] = 0.0;     // 尾端柔化归零
    rainLineGrad[i * 2 + 1] = 1.0; // 下端轻盈微亮
  }

  const rainCurtainGeo = tracker.geo(new THREE.BufferGeometry());
  rainCurtainGeo.setAttribute('position', new THREE.BufferAttribute(rainLinePos, 3));
  rainCurtainGeo.setAttribute('aGrad', new THREE.BufferAttribute(rainLineGrad, 1));
  const rainThreadMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xc2dfff) },
      uOpacity: { value: 0.20 },
    },
    vertexShader: /* glsl */ `
      attribute float aGrad;
      varying float vGrad;
      void main() {
        vGrad = aGrad;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vGrad;
      void main() {
        float a = smoothstep(0.0, 0.85, vGrad) * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  }));
  const rainCurtainLines = new THREE.LineSegments(rainCurtainGeo, rainThreadMat);
  rainCurtainLines.frustumCulled = false;
  rainCurtainLines.renderOrder = 6;
  group.add(rainCurtainLines);

  /* ==========================================================================
   * 【三】中景实体墙面精修：1/2/4/5 号老宅均已自带石隅石与双阶扶壁，移除此前与东石门柱/魔药店招/西移书报亭
   *       形成穿模的冗余外挂石壁柱（彻底消除三体石柱与店招穿插），保留滴水檐与王都纹章挂旗！
   * ========================================================================== */
  const pilasterSpecs = [];
  const dripBandGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.14, 0.22));

  for (let i = 0; i < pilasterSpecs.length; i++) {
    const ps = pilasterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    const base = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.18, 3.2, ps.d + 0.16)),
      wetBluestoneMat
    );
    base.position.y = 1.6;
    base.receiveShadow = true;

    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w, ps.h - 3.2, ps.d)),
      darkTrimStoneMat
    );
    shaft.position.y = 3.2 + (ps.h - 3.2) * 0.5;
    shaft.castShadow = true;

    const belt = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.22, 0.22, ps.d + 0.22)),
      darkTrimStoneMat
    );
    belt.position.y = 3.25;

    pg.add(base, shaft, belt);
    group.add(pg);
  }

  // 沿实体老宅底层出挑锻铁斜檐滴水条（同步 4/5 号老宅修正宽度，严防悬空越界）
  [
    { x: -16.8, z: -3.68, len: 5.8, y: 3.42 },
    { x: 11.12, z: -3.78, len: 3.85, y: 3.42 },
    { x: 16.80, z: -3.58, len: 6.0, y: 3.45 },
  ].forEach((eave) => {
    const strip = new THREE.Mesh(dripBandGeo, forgedIronMat);
    strip.position.set(eave.x, eave.y, eave.z);
    strip.scale.set(eave.len, 1, 1);
    strip.rotation.x = 0.24;
    group.add(strip);
  });

  // 王都钟楼挂旗接 banner_royal_capital（全员净空校核：钟楼双旗下移至 y=5.36 彻底脱离 btBelt2 5.74~6.02 与表盘外圈；
  // 2 号宅挂旗归位左中实墙墩 -11.12 零越墙角；5 号宅挂旗居中二三层无窗腰带 5.50~6.38 零遮窗！）
  const bannerConfigs = [
    // 3 号过街楼拱洞两侧石墩（紧贴前实墙 z = -3.50，支架伸入墙内 7cm 零浮空）
    { x: -4.35, y: 4.52, z: -3.43, ry: 0, w: 0.90, h: 0.92, key: 'crest_royal_capital',  fringe: true },
    { x: 0.35,  y: 4.52, z: -3.43, ry: 0, w: 0.90, h: 0.92, key: 'crest_royal_capital',  fringe: true },
    // 真实 3D 旧钟楼中段正面实墙双旗（顶缘 5.36 距 btBelt2 底 5.74 净空 0.38m，底缘 4.20 高于 btBelt1 3.58）
    { x: 4.32,  y: 5.36, z: -9.25, ry: 0, w: 0.60, h: 1.16, key: 'banner_royal_capital', fringe: true },
    { x: 6.68,  y: 5.36, z: -9.25, ry: 0, w: 0.60, h: 1.16, key: 'banner_royal_capital', fringe: true },
    // 西段 2 号宅宽实墙墩（x=-11.12 零悬边零盖窗）与东段 5 号宅无窗腰带挂旗（y=6.38, h=0.88 -> 5.50~6.38 零遮窗）
    { x: -11.12, y: 6.25, z: -3.76, ry: 0, w: 0.78, h: 1.24, key: 'banner_royal_capital', fringe: true },
    { x: 18.96,  y: 6.38, z: -3.66, ry: 0, w: 0.84, h: 0.88, key: 'crest_royal_capital',  fringe: true },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bc.key,
          width: bc.w,
          height: bc.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.052,
          withRod: true,
          withFringe: bc.fringe,
          withBrackets: true,
          goldColor: 0xc6a75e,
          tint: 0xdce4f4,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bc.w,
          height: bc.h,
          primaryColor: '#18274c',
          accentColor: '#bfa054',
          emblem: 'crest',
          swallowtail: false,
          fringe: bc.fringe,
          withRod: true,
          anchor: 'top',
        });
    if (b.clothMat && b.artTex) {
      b.clothMat.emissiveMap = b.artTex;
      b.clothMat.emissive = new THREE.Color(0xffe4be);
      b.clothMat.emissiveIntensity = 0.10;
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.15 });
  }

  /* ==========================================================================
   * 【四】6 处暗调高光湿青石微凹积水反射斑（彻底告别乳白牙膏椭圆，严格齐平 y = 0.012）
   *       + 全员精确对齐新坐标的贴地接触阴影贴花
   * ========================================================================== */
  const wetPatchConfigs = [
    { x: -11.4, z: 0.95,  rx: 1.55, rz: 0.78, lampCol: 0xefa64a, baseOp: 0.42, seed: 1.3 },
    { x: -2.15, z: -0.58, rx: 1.48, rz: 0.72, lampCol: 0xeba44c, baseOp: 0.40, seed: 2.7 },
    { x: 2.45,  z: -0.25, rx: 1.52, rz: 0.76, lampCol: 0xefa64a, baseOp: 0.42, seed: 4.1 },
    { x: 6.20,  z: 0.35,  rx: 1.58, rz: 0.78, lampCol: 0x7cb8ea, baseOp: 0.40, seed: 5.5 },
    { x: -8.65, z: 1.55,  rx: 1.32, rz: 0.66, lampCol: 0xefa64a, baseOp: 0.38, seed: 6.9 },
    { x: 15.40, z: 0.25,  rx: 1.45, rz: 0.72, lampCol: 0xefa84e, baseOp: 0.40, seed: 8.3 },
  ];

  for (let i = 0; i < wetPatchConfigs.length; i++) {
    const wc = wetPatchConfigs[i];
    const patch = createDarkGlossWetPatch(THREE, tracker, {
      radiusX: wc.rx,
      radiusZ: wc.rz,
      lampColor: wc.lampCol,
      seed: wc.seed,
      baseOpacity: wc.baseOp,
    });
    patch.mesh.position.set(wc.x, 0.020, wc.z);
    group.add(patch.mesh);
    wetPatchEntries.push({
      patch,
      x: wc.x,
      z: wc.z,
      rx: wc.rx,
      rz: wc.rz,
      lastStepRipple: -10,
    });
  }

  // 全员深沉接触阴影贴花（精确对齐现行建筑、旧钟楼、6 盏路灯与黑猫青石墩坐标）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.009) {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x060a14,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北侧实体建筑墙根与旧钟楼台基接触阴影
  addShadow(-16.8, -3.55, 6.8, 1.45, 0.48, 'rect'); // 1 号老宅墙根
  addShadow(-10.0, -3.55, 7.0, 1.45, 0.46, 'rect'); // 2 号老宅墙根
  addShadow(-4.35, -3.32, 2.25, 1.55, 0.50, 'rect'); // 3 号过街楼左墩
  addShadow(0.35,  -3.32, 2.25, 1.55, 0.50, 'rect'); // 3 号过街楼右墩
  addShadow(2.60,  -3.52, 2.65, 1.15, 0.48, 'rect'); // 守钟人附墙根部
  addShadow(6.45,  -3.52, 5.65, 0.85, 0.42, 'rect'); // 前庭矮石墙与栏杆根部
  addShadow(5.50,  -10.9, 5.40, 5.20, 0.54, 'rect'); // 真实 3D 旧钟楼塔基
  addShadow(11.12, -3.68, 4.55, 1.40, 0.48, 'rect'); // 4 号老宅墙根
  addShadow(16.80, -3.55, 6.90, 1.45, 0.48, 'rect'); // 5 号老宅墙根

  // 街景固定物件接触阴影：方案 C 双轮书车(-14.15,-1.72)、贴墙瓦斯闸箱(-15.72,-3.56)、木长椅(-6.10,-2.50)与四只铁脚、邮筒、防撞柱、排水管
  addShadow(-14.15, -1.72, 3.25, 1.75, 0.50, 'rect'); // 方案 C 卷轴双轮书车
  addShadow(-15.72, -3.56, 0.72, 0.56, 0.46, 'rect'); // 贴墙铸铁黄铜瓦斯总闸箱
  addShadow(-6.10,  -2.50, 2.18, 0.96, 0.46, 'rect'); // 避雨木长椅整体底影
  // 木长椅四只锻铁脚精确贴地暗影，杜绝虚浮悬空感
  [[-6.94, -2.74], [-5.26, -2.74], [-6.94, -2.26], [-5.26, -2.26]].forEach(([bx, bz]) => {
    addShadow(bx, bz, 0.34, 0.34, 0.56, 'oval', 0.011);
  });
  addShadow(2.18,   -3.25, 0.62, 0.62, 0.46, 'oval', 0.180); // 维多利亚暗红铸铁邮筒（贴合北路缘顶面 y=0.172）
  addShadow(-3.78,  -3.18, 0.62, 0.62, 0.44, 'oval'); // 过街拱洞左防撞柱
  addShadow(-0.22,  -3.18, 0.62, 0.62, 0.44, 'oval'); // 过街拱洞右防撞柱
  addShadow(15.46,  -3.38, 1.05, 0.90, 0.44, 'oval'); // 东侧排水铜管底弯

  // 6 盏现行铁艺瓦斯路灯底座接触阴影（与 scenes/capital_belltower.js 100% 同步）
  [
    [-18.2, -2.56], [-11.05, -2.54], [-7.80, -2.54],
    [3.78, -2.48],  [10.60, -2.56],  [15.80, -2.54],
  ].forEach(([lx, lz]) => addShadow(lx, lz, 1.04, 1.04, 0.48, 'oval'));

  // 东西两端街口门墩、侧翼前景矮石围栏（黑猫石阶与布垫接触影已由主场景贴合内置，此处不再叠加浮空阴影）
  addShadow(-19.8, -2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(-19.8, 2.9,  1.48, 1.48, 0.48, 'rect');
  addShadow(19.7,  -2.6, 1.38, 1.38, 0.48, 'rect');
  addShadow(19.7,  2.6,  1.38, 1.38, 0.48, 'rect');
  [-16.8, -12.6, 12.6, 16.8].forEach((fx) => addShadow(fx, 3.68, 3.65, 0.88, 0.46, 'rect'));

  /* ==========================================================================
   * 【五】6 盏瓦斯路灯唯一柔和单层雾晕光瀑（可逆隐藏原场景内置光晕 Sprite，严防多层叠加烧白！）
   * ========================================================================== */
  const maskedGasLampHalos = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (obj && obj.isSprite && obj.userData && obj.userData.isGasLampInnerHalo) {
        maskedGasLampHalos.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  const gasLampLightSites = [
    { x: -18.2,  z: -2.56, h: 3.48 },
    { x: -11.05, z: -2.54, h: 3.62 },
    { x: -7.80,  z: -2.54, h: 3.68 },
    { x: 3.78,   z: -2.48, h: 3.62 },
    { x: 10.60,  z: -2.56, h: 3.66 },
    { x: 15.80,  z: -2.54, h: 3.62 },
  ];
  for (let i = 0; i < gasLampLightSites.length; i++) {
    const ls = gasLampLightSites[i];
    const plume = createSoftGasLampPlume(THREE, tracker, {
      width: 2.6,
      height: 3.0,
      color: 0xea9a36,
      coreColor: 0xffd27e,
      opacity: 0.10,
    });
    plume.mat.uniforms.uSeed.value = i * 1.47;
    // 灯芯对应 vUv.y = 0.80 -> 平面中心低于灯芯 height * 0.30 = 0.90m
    plume.mesh.position.set(ls.x, ls.h - 0.78, ls.z + 0.14);
    group.add(plume.mesh);
    lampPlumeEntries.push({ mat: plume.mat, phase: i * 1.42 });
  }

  // 5 处冷银雨雾 + 暖琥珀气灯光尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    {
      x: -12.4, y: 2.55, z: -1.15, rz: -0.10,
      opts: { count: 56, width: 7.2, height: 4.6, depth: 3.8, colors: [0xffcc70, 0xffe8b0, 0x93c5fd, 0xcbe8ff], size: 17, opacity: 0.56, speed: 0.24, seed: 701 },
    },
    {
      x: -3.2, y: 2.75, z: -0.85, rz: -0.08,
      opts: { count: 68, width: 8.4, height: 5.0, depth: 4.2, colors: [0xcbe8ff, 0x93c5fd, 0xffcc74, 0xffd68a], size: 18, opacity: 0.56, speed: 0.26, seed: 702 },
    },
    {
      x: 3.6, y: 2.65, z: -1.05, rz: -0.06,
      opts: { count: 58, width: 7.4, height: 4.8, depth: 3.8, colors: [0xffcc70, 0xffe4a8, 0xbae6fd, 0x93c5fd], size: 17, opacity: 0.54, speed: 0.24, seed: 703 },
    },
    {
      x: 5.5, y: 4.85, z: -7.45, rz: 0.08,
      opts: { count: 72, width: 7.4, height: 6.2, depth: 4.2, colors: [0x93c5fd, 0xcbe8ff, 0x7dd3fc, 0xffe5a8], size: 19, opacity: 0.60, speed: 0.28, seed: 704 },
    },
    {
      x: 15.8, y: 2.75, z: -0.95, rz: 0.08,
      opts: { count: 52, width: 6.6, height: 4.8, depth: 3.6, colors: [0xcbe8ff, 0x93c5fd, 0xffca6e], size: 17, opacity: 0.54, speed: 0.26, seed: 705 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【六】动态更新循环 update(dt, elapsed, env) — 零 GC 分配
   * ========================================================================== */
  const cRainNormal = new THREE.Color(0xc2dfff);
  const cRainFlash = new THREE.Color(0xf0f9ff);
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.38;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 湿青石与外口哥特石拱 PBR 雨水包浆粗糙度联动
    const wetMix = Math.min(1, 0.38 + rain * 0.62);
    for (let i = 0; i < wetStoneEntries.length; i++) {
      const ws = wetStoneEntries[i];
      ws.mat.roughness = THREE.MathUtils.lerp(ws.dryRough, ws.wetRough, wetMix);
    }

    // 2. 6 盏瓦斯路灯唯一柔和单层雾晕光瀑呼吸（严格控能 <= 0.12 防止叠加触发 Bloom 烧白）
    const nightBoost = Math.min(1.18, 0.28 + dusk * 0.50 + night * 0.78 + fog * 0.20);
    for (let i = 0; i < lampPlumeEntries.length; i++) {
      const lp = lampPlumeEntries[i];
      const pulse = 0.92 + 0.08 * Math.sin(elapsed * 2.9 + lp.phase);
      lp.mat.uniforms.uTime.value = elapsed;
      lp.mat.uniforms.uMist.value = Math.min(1.0, 0.32 + fog * 0.65 + rain * 0.20);
      lp.mat.uniforms.uOpacity.value = Math.min(0.12, (0.06 + fog * 0.036 + rain * 0.014) * nightBoost * pulse);
    }

    // 3. 统一微风斜落（14°–16.5°）极细银蓝雨丝更新
    const rainVisible = rain > 0.04;
    rainCurtainLines.visible = rainVisible;
    if (rainVisible) {
      const slantRad = (13.8 + Math.min(1, wind) * 2.8) * (Math.PI / 180);
      const tanSlant = Math.tan(slantRad);
      rainThreadMat.uniforms.uOpacity.value = Math.min(0.28, 0.12 + rain * 0.14 + lightning * 0.08);
      rainThreadMat.uniforms.uColor.value.copy(cRainNormal);
      if (lightning > 0.01) rainThreadMat.uniforms.uColor.value.lerp(cRainFlash, lightning * 0.70);

      const speedMult = 0.85 + rain * 0.45;
      const posArr = rainCurtainGeo.attributes.position.array;
      for (let i = 0; i < rainCurtainCount; i++) {
        const rt = rainThreads[i];
        const dy = rt.vy * speedMult * safeDt;
        rt.y -= dy;
        rt.x -= dy * tanSlant;
        if (rt.y < 0.06) {
          rt.y = rt.maxY;
          rt.x = rt.baseX + ((i * 73) % 19 - 9) * 0.14;
        }
        const dxLen = rt.len * tanSlant;
        const idx = i * 6;
        posArr[idx] = rt.x + dxLen;
        posArr[idx + 1] = rt.y + rt.len;
        posArr[idx + 2] = rt.z;
        posArr[idx + 3] = rt.x;
        posArr[idx + 4] = rt.y;
        posArr[idx + 5] = rt.z;
      }
      rainCurtainGeo.attributes.position.needsUpdate = true;
    }

    // 4. 暗湿常春藤垂蔓与旧城区沉重旗帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const heavyBannerStrength = 0.34 + wind * 1.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, heavyBannerStrength);
    }

    // 5. 6 处暗调高光湿青石微凹积水反射斑与主角踏水涟漪联动（同步 uPlayerPos 严格避让双靴脚下）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const curPx = px !== null ? px : -1.6;
    const curPz = pz !== null ? pz : 0.9;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < wetPatchEntries.length; i++) {
      const wp = wetPatchEntries[i];
      const u = wp.patch.mat.uniforms;
      u.uTime.value = elapsed;
      u.uRain.value = Math.max(0.20, rain);
      u.uNight.value = night;
      u.uDusk.value = dusk;
      u.uLightning.value = lightning;
      if (u.uPlayerPos) u.uPlayerPos.value.set(curPx, curPz);

      if (playerMoved && (elapsed - wp.lastStepRipple) > 0.42) {
        const lx = (px - wp.x) / (wp.rx * 2.2);
        const lz = (pz - wp.z) / (wp.rz * 2.2);
        if (lx * lx + lz * lz < 0.16) {
          u.uStepCenter.value.set(0.5 + lx, 0.5 - lz);
          u.uStepTime.value = elapsed;
          wp.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 冷银雨雾与暖琥珀气灯光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyIvy.length; i++) {
      try {
        maskedLowPolyIvy[i].obj.visible = maskedLowPolyIvy[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyIvy.length = 0;
    for (let i = 0; i < maskedGasLampHalos.length; i++) {
      try {
        maskedGasLampHalos[i].obj.visible = maskedGasLampHalos[i].prevVisible;
      } catch (_) {}
    }
    maskedGasLampHalos.length = 0;
    wetStoneEntries.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    wetPatchEntries.length = 0;
    dustAnimators.length = 0;
    lampPlumeEntries.length = 0;
    rainThreads.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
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

function enhanceProps(THREE, ctx, built) {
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
