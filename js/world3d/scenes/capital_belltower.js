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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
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
