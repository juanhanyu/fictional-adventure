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
 * 专属纹理 1：旧钟楼暗金哥特十三刻度钟盘（在 XII 与 I 之间刻入隐秘 XIII 霜蓝秘刻）
 */
function createThirteenClockTexture(THREE, tracker) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 象牙旧金渐变盘面
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  bg.addColorStop(0, '#fff9e6');
  bg.addColorStop(0.58, '#e8d8b2');
  bg.addColorStop(0.86, '#b79658');
  bg.addColorStop(1, '#3c3024');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // 岁月雨渍与做旧暗晕
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996;
    const rad = 60 + (i % 7) * 26;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30,41,59,0.06)' : 'rgba(120,86,36,0.08)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 14 + (i % 5) * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外圈黑铁哥特环与分钟刻度
  ctx.strokeStyle = '#182235';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#2b3a55';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 214, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI * 0.5;
    const isHour = i % 5 === 0;
    ctx.strokeStyle = isHour ? '#0f172a' : 'rgba(30,41,59,0.55)';
    ctx.lineWidth = isHour ? 4.5 : 2;
    const r0 = isHour ? 202 : 210;
    const r1 = 224;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 十二罗马数字
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#141c2c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.fillText(romans[i], cx + Math.cos(a) * 174, cy + Math.sin(a) * 174);
  }

  // 隐秘的「XIII」第十三刻度（位于 XII 与 I 正中间，呈冷冰蓝银蚀刻）
  const a13 = (0.5 / 12) * Math.PI * 2 - Math.PI * 0.5;
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('XIII', cx + Math.cos(a13) * 144, cy + Math.sin(a13) * 144);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(a13) * 194, cy + Math.sin(a13) * 194);
  ctx.lineTo(cx + Math.cos(a13) * 226, cy + Math.sin(a13) * 226);
  ctx.stroke();
  ctx.restore();

  // 中央哥特星盘玫瑰花纹
  ctx.strokeStyle = '#8b6928';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(139,105,40,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
    ctx.stroke();
  }

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 2：雨洼镜面暗语符文贴图（用于核心大水洼 GLSL 与空中全息水光投影）
 */
function createPuddleCipherTexture(THREE, tracker) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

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

  // 中央古王都密探暗语铭文
  ctx.fillStyle = '#f0f9ff';
  ctx.font = 'bold 32px "Microsoft YaHei", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('子夜钟十三', cx, cy - 26);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 26px "Microsoft YaHei", "SimSun", serif';
  ctx.fillText('霜印启封 · XIII', cx, cy + 20);

  ctx.fillStyle = 'rgba(224,242,254,0.88)';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('VESTERIA · ARCHIVE VII', cx, cy + 64);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}


/**
 * 专属纹理 4：泛黄《王都晚报》排版贴图
 */
function createNewspaperTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ddd0b2';
  ctx.fillRect(0, 0, sz, sz);

  // 泛黄潮湿边缘
  const rg = ctx.createRadialGradient(128, 128, 40, 128, 128, 165);
  rg.addColorStop(0, 'rgba(255,250,235,0.2)');
  rg.addColorStop(1, 'rgba(92,74,48,0.45)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, sz, sz);

  ctx.fillStyle = '#231f1b';
  ctx.fillRect(14, 16, sz - 28, 6);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('王都夜报', sz * 0.5, 48);
  ctx.fillRect(14, 58, sz - 28, 3);

  // 模拟多栏文章线条与旧版画框
  ctx.fillStyle = '#3d3730';
  ctx.fillRect(18, 72, 102, 74);
  ctx.fillStyle = '#70685d';
  ctx.fillRect(24, 78, 90, 62);

  ctx.fillStyle = '#2d2822';
  for (let row = 0; row < 12; row++) {
    const y = 74 + row * 13;
    if (row < 6) {
      ctx.fillRect(130, y, 108, 4);
    } else {
      ctx.fillRect(18, y, 102, 4);
      ctx.fillRect(130, y, 108, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}


/**
 * 专属纹理 6：维多利亚温暖内景拱窗贴图（柔和烛灯纵深 + 垂幔书架剪影 + 细雨铅条花格）
 */
function createWarmInteriorWindowTexture(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 温暖琥珀室内灯火景深渐变
  const rg = ctx.createRadialGradient(w * 0.5, h * 0.56, 18, w * 0.5, h * 0.52, h * 0.62);
  rg.addColorStop(0.0, '#fff4cf');
  rg.addColorStop(0.38, '#f6bf67');
  rg.addColorStop(0.75, '#a85f24');
  rg.addColorStop(1.0, '#2a1a16');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // 室内深色书架横格与柔和丝绒窗帘两侧剪影
  ctx.fillStyle = 'rgba(42, 24, 18, 0.36)';
  for (let sy = 96; sy < 340; sy += 62) {
    ctx.fillRect(26, sy, w - 52, 8);
  }
  ctx.fillStyle = 'rgba(32, 18, 16, 0.48)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(64, 0); ctx.quadraticCurveTo(38, h * 0.52, 54, h); ctx.lineTo(0, h); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w - 64, 0); ctx.quadraticCurveTo(w - 38, h * 0.52, w - 54, h); ctx.lineTo(w, h); ctx.closePath();
  ctx.fill();

  // 哥特斜菱形铅条窗格（细腻通透）
  ctx.strokeStyle = 'rgba(20, 26, 38, 0.62)';
  ctx.lineWidth = 3;
  for (let k = -h; k < w + h; k += 44) {
    ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h * 0.55, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k - h * 0.55, h); ctx.stroke();
  }

  // 湿润玻璃雨痕高光
  ctx.strokeStyle = 'rgba(255, 245, 224, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const rx = 18 + ((i * 41) % (w - 36));
    const ry = 20 + ((i * 73) % (h - 90));
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 36 + (i % 3) * 14); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 7：温暖旧书报亭/旧书店橱窗贴图（精装皮脊书架 + 暖金台灯 + 报纸陈列 + 湿润木框玻璃）
 */
function createBookshopWindowTexture(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 温暖琥珀室内灯火基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 22, w * 0.5, h * 0.5, w * 0.58);
  bg.addColorStop(0.0, '#fff3cd');
  bg.addColorStop(0.35, '#f2b862');
  bg.addColorStop(0.72, '#8b4c1f');
  bg.addColorStop(1.0, '#231612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 三层橡木旧书架与参差彩色皮面精装书脊
  const spineColors = ['#6e2226', '#1e3a5f', '#274d3b', '#7c4a1e', '#4c2c4f', '#5c3c24', '#8b6930'];
  const shelves = [74, 146, 214];
  for (let s = 0; s < shelves.length; s++) {
    const sy = shelves[s];
    // 书架木隔板与下方阴影
    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(14, sy, w - 28, 10);
    ctx.fillStyle = 'rgba(18, 10, 6, 0.35)';
    ctx.fillRect(14, sy + 10, w - 28, 8);

    // 排列错落旧书脊
    let bx = 24;
    let idx = s * 19;
    while (bx < w - 34) {
      idx++;
      const bw = 9 + (idx * 7) % 11;
      const bh = 36 + (idx * 13) % 24;
      // 避开中央铜台灯暖光窗口留白
      if (s === 1 && bx > 205 && bx < 296) {
        bx += 20;
        continue;
      }
      ctx.fillStyle = spineColors[idx % spineColors.length];
      ctx.fillRect(bx, sy - bh, bw - 1, bh);
      // 烫金书脊横纹
      ctx.fillStyle = 'rgba(246, 212, 126, 0.65)';
      ctx.fillRect(bx + 1, sy - bh + 7, bw - 3, 2);
      ctx.fillRect(bx + 1, sy - 10, bw - 3, 2);
      bx += bw + 1;
    }
  }

  // 中央悬垂黄铜阅读灯罩与暖金光瀑
  const lampGlow = ctx.createRadialGradient(w * 0.5, 118, 6, w * 0.5, 134, 110);
  lampGlow.addColorStop(0.0, 'rgba(255, 250, 224, 0.92)');
  lampGlow.addColorStop(0.35, 'rgba(255, 210, 122, 0.45)');
  lampGlow.addColorStop(1.0, 'rgba(255, 180, 72, 0.0)');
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

  // 玻璃边缘雨夜水雾柔光与细斜雨痕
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
 * 专属纹理 8：厚重双开拱木门贴图（实木竖板接缝 + 做旧纹理 + 合页与门环接触阴影）
 */
function createArchOakDoorTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 深核桃老橡木底色渐变（底部略潮暗）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#5a3d2b');
  bg.addColorStop(0.62, '#473022');
  bg.addColorStop(1, '#2b1c14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 6 块厚重竖向实木门板 + 木纹纤维 + 接缝阴影
  const plankCount = 6;
  const pw = w / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = i * pw;
    const tone = (i % 2 === 0 ? 10 : -8);
    ctx.fillStyle = `rgba(${100 + tone}, ${68 + tone}, ${46 + tone}, 0.16)`;
    ctx.fillRect(px + 2, 0, pw - 4, h);
    // 木纹细丝
    ctx.strokeStyle = 'rgba(24, 14, 9, 0.24)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      const gx = px + 6 + g * 6.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 3, h * 0.35, gx - 3, h * 0.7, gx + 1, h);
      ctx.stroke();
    }
    // 门板暗缝
    ctx.fillStyle = 'rgba(12, 8, 6, 0.68)';
    ctx.fillRect(px, 0, 3, h);
    ctx.fillStyle = 'rgba(145, 108, 78, 0.18)';
    ctx.fillRect(px + 3, 0, 1.5, h);
  }

  // 中央双开门深缝
  ctx.fillStyle = 'rgba(8, 5, 4, 0.88)';
  ctx.fillRect(w * 0.5 - 3, 0, 6, h);

  // 合页长条与门环底部的真实漫反射接触投影（烘焙微暗晕）
  [h * 0.26, h * 0.54, h * 0.78].forEach((hy) => {
    const sg = ctx.createLinearGradient(0, hy, 0, hy + 20);
    sg.addColorStop(0, 'rgba(8, 5, 4, 0.56)');
    sg.addColorStop(1, 'rgba(8, 5, 4, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(10, hy, w - 20, 20);
  });
  [w * 0.38, w * 0.62].forEach((kx) => {
    const kg = ctx.createRadialGradient(kx, h * 0.57, 4, kx, h * 0.59, 28);
    kg.addColorStop(0, 'rgba(6, 4, 3, 0.68)');
    kg.addColorStop(1, 'rgba(6, 4, 3, 0)');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(kx, h * 0.58, 28, 0, Math.PI * 2); ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/**
 * 专属纹理 9：哥特大拱门与石柱精琢切石（Ashlar Cut-Stone）PBR 贴图
 */
function createCutStoneArchTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#465266';
  ctx.fillRect(0, 0, sz, sz);

  const rows = 8;
  const rowH = sz / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = sz / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      const hash = Math.sin((r * 17.3 + col * 31.7)) * 0.5 + 0.5;
      const l = 74 + Math.floor(hash * 22);
      const b = 96 + Math.floor(hash * 24);
      ctx.fillStyle = `rgb(${l - 8}, ${l + 2}, ${b})`;
      ctx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
      // 块石顶部冷青微高光与底部暗斜角
      ctx.fillStyle = 'rgba(182, 206, 236, 0.14)';
      ctx.fillRect(bx + 3, by + 3, colW - 6, 4);
      ctx.fillStyle = 'rgba(14, 20, 32, 0.34)';
      ctx.fillRect(bx + 3, by + rowH - 7, colW - 6, 4);
      // 雨水垂渍
      if (hash > 0.58) {
        ctx.fillStyle = 'rgba(18, 26, 40, 0.18)';
        ctx.fillRect(bx + 12 + hash * 40, by + 3, 5, rowH - 6);
      }
    }
    // 水平灰缝
    ctx.fillStyle = 'rgba(16, 22, 34, 0.72)';
    ctx.fillRect(0, r * rowH, sz, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: true, rx: 1.5, ry: 2.2, srgb: true }));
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
        // 路面两侧雨槽与主路中央微凹处更容易积水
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
        vec3 darkPoolBase = mix(vec3(0.032, 0.048, 0.085), vec3(0.018, 0.030, 0.062), clamp(uNight, 0.0, 1.0));
        // 极克制的深蓝天光掠射（仅在湿洼内部，绝不发灰白发紫）
        vec3 skyMirror = vec3(0.08, 0.14, 0.28) * fresnel * puddleMask * (0.48 + uLightning * 0.9);

        // 4. 仅在真实光源投影下方叠加柔和暖金/幽蓝竖条微扰倒影
        float nightWeight = clamp(0.32 + uDusk * 0.65 + uNight * 0.92, 0.25, 1.25);
        float shimmerWave = 0.66 + 0.34 * sin(wp.y * 11.5 - uTime * 3.0 + nz * 14.0);
        float microGlint = pow(0.5 + 0.5 * cos(wp.y * 19.0 + uTime * 3.8 + nx * 16.0), 3.0) * 0.45;
        vec3 reflAccum = vec3(0.0);

        for (int i = 0; i < 8; i++) {
          float str = uLampPos[i].y;
          if (str > 0.01) {
            float dx = (wp.x - uLampPos[i].x) + nx * 0.65;
            // 倒影沿镜头视线向南拉长（自灯脚 wp.y >= lampZ 向前景延伸）
            float dz = wp.y - uLampPos[i].z;
            float forwardGate = smoothstep(-0.8, 0.6, dz) * exp(-max(0.0, dz) * 0.26);
            float colNarrow = exp(-dx * dx * 1.45);
            float colSoft = exp(-dx * dx * 0.26) * 0.28;
            float reflFactor = (colNarrow + colSoft) * forwardGate * (shimmerWave + microGlint);
            reflAccum += uLampCol[i] * reflFactor * str;
          }
        }
        // 湿洼内部倒影最清晰，干湿石面仅保留极轻漫反光
        vec3 lampRefl = reflAccum * nightWeight * uLampBoost * (0.08 + 0.72 * puddleMask) * fresnel * 0.54;

        // 5. 雨滴涟漪严格限定于湿洼内部（干砖处 rippleGate == 0.000！）
        float rippleGate = smoothstep(0.62, 0.88, puddleMask);
        float rippleEnergy = 0.0;
        if (uRain > 0.05 && rippleGate > 0.005) {
          vec2 cellUv = wp * 1.65;
          vec2 cid = floor(cellUv);
          vec2 f = fract(cellUv) - 0.5;
          float h = hash21(cid);
          // 仅约 55% 网格同时起涟漪，避免呆板阵列感
          if (h > 0.42) {
            float ph = fract(uTime * (0.95 + uRain * 0.45) + h * 6.283);
            float r = length(f);
            float ring = smoothstep(0.026, 0.0, abs(r - ph * 0.36)) * pow(1.0 - ph, 1.7);
            rippleEnergy = ring * uRain * rippleGate * 0.26;
          }
        }
        vec3 rippleCol = mix(vec3(0.45, 0.64, 0.90), vec3(0.95, 0.80, 0.54), clamp(length(lampRefl) * 1.8, 0.0, 0.65)) * rippleEnergy;

        // 合成：压暗湿洼 + 柔和镜面倒影 + 极轻内部涟漪
        vec3 litOverlay = skyMirror + lampRefl + rippleCol;
        float litPeak = max(litOverlay.r, max(litOverlay.g, litOverlay.b));
        float poolAlpha = puddleMask * (0.48 + uRain * 0.14);
        float finalAlpha = clamp(max(poolAlpha, litPeak * 0.92) * edgeFade, 0.0, 0.78);
        if (finalAlpha < 0.004) discard;

        float blendLit = clamp(litPeak / (litPeak + 0.22), 0.0, 1.0);
        vec3 finalCol = mix(darkPoolBase, litOverlay / max(finalAlpha, 0.22), blendLit);
        finalCol = min(finalCol, vec3(1.45));
        gl_FragColor = vec4(finalCol, finalAlpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.012, -2.0);
  mesh.renderOrder = 1;
  mesh.userData = mesh.userData || {};
  // 显式声明本场景自有物理湿面覆层，彻底禁用 world-engine 自动挂载的杂色圆环覆层！
  mesh.userData.isWetGroundOverlay = true;
  mesh.userData.isWetGroundSheenOverlay = true;
  return { mesh, mat };
}

/* ============================================================================
 * 自定义 GLSL Shader 2：核心暗语镜面雨洼（平时与深蓝青石水洼浑然一体，[E] 唤醒冰蓝星图）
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
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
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
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float ang = atan(p.y, p.x);
        float edgeMod = 0.84
          + 0.08 * sin(ang * 3.0 + uSeed * 1.7)
          + 0.05 * cos(ang * 5.0 - uSeed * 2.3)
          + 0.025 * sin(ang * 7.0 + uSeed);
        float dist = length(p) / edgeMod;
        // 极柔和自然羽化边缘（彻底告别生硬椭圆贴片边！）
        float mask = 1.0 - smoothstep(0.46, 0.98, dist);
        if (mask <= 0.004) discard;

        vec2 waveOff = vec2(
          sin(vUv.y * 26.0 + uTime * 2.4 + uSeed) * 0.006,
          cos(vUv.x * 22.0 - uTime * 2.0) * 0.006
        ) * (0.45 + uRain * 0.8);

        // 压暗物理深水镜面底色（与周围湿青石无缝融为一体）
        vec3 deepWater = mix(vec3(0.04, 0.07, 0.13), vec3(0.016, 0.028, 0.058), uNight);
        vec3 col = deepWater;

        // 对应正上方瓦斯路灯的柔和暖金竖向波光倒影
        float lx = abs(p.x + sin(p.y * 10.0 + uTime * 2.8 + uSeed) * 0.07);
        float lampColumn = exp(-lx * lx * 8.0) * exp(-p.y * p.y * 1.8);
        float lampShimmer = 0.72 + 0.28 * sin(p.y * 28.0 - uTime * 3.6 + p.x * 6.0);
        col += vec3(0.96, 0.72, 0.36) * lampColumn * lampShimmer * (0.34 * uLampBoost);

        // 闪电瞬态倒映
        col += vec3(0.55, 0.74, 0.96) * uLightning * 0.48 * mask;

        // 仅在水洼核心内部显现的微弱细雨涟漪（绝不溢出边缘！）
        float innerPool = 1.0 - smoothstep(0.35, 0.72, dist);
        float rainAmt = clamp(uRain, 0.0, 1.0);
        if (rainAmt > 0.05 && innerPool > 0.01) {
          vec2 gridUv = vUv * (4.6 + uSeed * 0.3);
          vec2 cell = floor(gridUv);
          vec2 f = fract(gridUv) - 0.5;
          float h = hash21(cell + uSeed);
          if (h > 0.38) {
            float phase = fract(uTime * (0.85 + rainAmt * 0.55) + h * 6.283);
            float r = length(f);
            float ring = smoothstep(0.024, 0.0, abs(r - phase * 0.38)) * pow(1.0 - phase, 1.8);
            col += vec3(0.55, 0.74, 0.95) * ring * rainAmt * innerPool * 0.24;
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
          col += vec3(0.55, 0.90, 1.0) * (w1 * 1.1 + w2 * 0.8);
        }

        // [E] 暗语铭文镜面浮现层
        if (uHasCipher > 0.5 && uCipherReveal > 0.01) {
          vec2 cuv = clamp(vUv + waveOff * 1.35, 0.0, 1.0);
          vec4 cSample = texture2D(uCipherTex, cuv);
          float glowBreath = 0.86 + 0.14 * sin(uTime * 5.2);
          vec3 cipherCol = mix(vec3(0.35, 0.84, 1.0), vec3(0.95, 0.98, 1.0), cSample.r);
          col += cipherCol * cSample.a * uCipherReveal * 1.45 * glowBreath;
        }

        float alpha = mask * (0.58 + uRain * 0.14 + uCipherReveal * 0.28);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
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
 * 自定义 GLSL Shader 4：主角希尔维亚双靴贴地 Contact AO 阴影 + 湿面水波倒影
 * ============================================================================ */

function createPlayerGroundingRig(THREE, tracker) {
  const rig = new THREE.Group();
  rig.name = 'sylvia_grounding_rig';

  // 1. 贴地深沉柔和 Contact AO 接触阴影（紧贴双靴，杜绝悬浮感）
  const aoGeo = tracker.geo(new THREE.PlaneGeometry(1.42, 0.72));
  aoGeo.rotateX(-Math.PI * 0.5);
  const aoMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uOpacity: { value: 0.74 },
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
        // 双靴略微左右分布的双核接触暗影 + 外部柔和半影
        float dL = length((p - vec2(-0.22, 0.04)) * vec2(1.75, 1.9));
        float dR = length((p - vec2( 0.22, 0.04)) * vec2(1.75, 1.9));
        float bootAO = max(exp(-dL * dL * 2.6), exp(-dR * dR * 2.6));
        float broad = exp(-dot(p, p) * 2.4) * 0.62;
        float edge = 1.0 - smoothstep(0.68, 1.0, length(p));
        float alpha = clamp((bootAO * 0.86 + broad * 0.52) * edge * uOpacity, 0.0, 0.86);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(0.015, 0.025, 0.055, alpha);
      }
    `,
  }));
  const aoMesh = new THREE.Mesh(aoGeo, aoMat);
  aoMesh.position.set(0, 0.028, 0.02);
  aoMesh.renderOrder = 4;
  rig.add(aoMesh);

  // 2. 湿青石地面微扰低透明度水波剪影倒影（银发 + 皇家蓝裙摆柔光水波倒影）
  const reflGeo = tracker.geo(new THREE.PlaneGeometry(1.12, 1.72));
  reflGeo.rotateX(-Math.PI * 0.5);
  const reflMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.26 },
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
        // vUv.y = 1 贴近靴底，vUv.y = 0 向前延伸至头顶倒影
        float t = 1.0 - vUv.y;
        float rippleX = sin(t * 26.0 - uTime * 3.4) * 0.042 * (0.3 + t);
        float x = (vUv.x - 0.5) * 2.0 + rippleX;

        // 阶梯剪影轮廓：双靴 -> 展开的皇家蓝裙摆 -> 收腰 -> 银白长发头影
        float bootMask = exp(-pow((abs(x) - 0.20) * 5.2, 2.0)) * smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.16, 0.26, t));
        float skirtW = mix(0.46, 0.22, clamp((t - 0.16) / 0.42, 0.0, 1.0));
        float skirtMask = (1.0 - smoothstep(skirtW * 0.55, skirtW, abs(x))) * smoothstep(0.12, 0.24, t) * (1.0 - smoothstep(0.54, 0.66, t));
        float hairMask = exp(-pow(x * 2.9, 2.0)) * smoothstep(0.52, 0.68, t) * (1.0 - smoothstep(0.84, 0.98, t));

        float sil = clamp(bootMask * 0.72 + skirtMask * 0.95 + hairMask * 0.85, 0.0, 1.0);
        // 水平波纹切片感 + 距离衰减
        float scan = 0.72 + 0.28 * sin(t * 48.0 - uTime * 4.2);
        float fade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.45, 0.98, t));

        vec3 bootCol = vec3(0.08, 0.11, 0.18);
        vec3 dressCol = vec3(0.24, 0.46, 0.86);
        vec3 hairCol = vec3(0.76, 0.88, 1.0);
        vec3 col = mix(bootCol, dressCol, clamp(skirtMask, 0.0, 1.0));
        col = mix(col, hairCol, clamp(hairMask * 0.88, 0.0, 1.0));

        float alpha = sil * scan * fade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.34));
      }
    `,
  }));
  const reflMesh = new THREE.Mesh(reflGeo, reflMat);
  reflMesh.position.set(0, 0.025, 0.78);
  reflMesh.renderOrder = 3;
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

  // 湿润青石板路面：接入完整 wet_cobble PBR 通道，压低 normalStrength 至 0.42、粗糙度下限 0.46，由专属水洼层承担局部镜面高光
  const groundMatParams = {
    map: cobbleMap,
    roughnessMap: cobbleRoughMap,
    color: 0x45546b,
    roughness: 0.56,
    metalness: 0.05,
  };
  if (cobbleNormalMap) {
    groundMatParams.normalMap = cobbleNormalMap;
    groundMatParams.normalScale = new THREE.Vector2(0.42, 0.42);
  } else {
    attachPbr(THREE, tracker, worldTex, groundMatParams, 'cobble', 12.0, 4.2, { normalStrength: 0.42, useRoughness: false });
  }
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(groundMatParams));
  wetStoneMaterials.push({ mat: groundMat, dryRough: 0.72, wetRough: 0.46 });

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
  const cipherTex = createPuddleCipherTexture(THREE, tracker);
  const newspaperTex = createNewspaperTexture(THREE, tracker);
  const warmInteriorWinTex = createWarmInteriorWindowTexture(THREE, tracker);
  const bookshopWinTex = createBookshopWindowTexture(THREE, tracker);
  const archOakDoorTex = createArchOakDoorTexture(THREE, tracker);
  const cutStoneArchTex = createCutStoneArchTexture(THREE, tracker);

  // GPT 手绘商铺牌与皇家徽章统一柔光配材器（雨夜街灯映照下 <= 0.16 绝不过曝）
  const alleyShopSignEntries = [];
  function configureAlleyHeraldryMat(plaque, baseEmissive = 0.12) {
    const mat = plaque?.plateMesh?.material || null;
    if (!mat) return null;
    if (mat.color) mat.color.setHex(0xeaf0f8);
    mat.roughness = 0.54;
    mat.metalness = 0.08;
    const tex = plaque.artTex || mat.map || null;
    if (tex) {
      mat.emissiveMap = tex;
      mat.emissive = new THREE.Color(0xffe4b8);
      mat.emissiveIntensity = Math.min(0.16, baseEmissive);
    }
    return mat;
  }

  const stoneFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexA,
    color: 0x6d7788,
    roughness: 0.78,
    metalness: 0.06,
  }, 'ashlar', 2.4, 3.6, { normalStrength: 0.82 })));
  wetStoneMaterials.push({ mat: stoneFacadeMat, dryRough: 0.82, wetRough: 0.48 });

  const cutStoneArchMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cutStoneArchTex,
    color: 0x76859d,
    roughness: 0.64,
    metalness: 0.08,
  }, 'ashlar', 1.6, 2.4, { normalStrength: 0.78 })));
  wetStoneMaterials.push({ mat: cutStoneArchMat, dryRough: 0.70, wetRough: 0.38 });

  const belltowerStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexB,
    color: 0x6f7f98,
    roughness: 0.68,
    metalness: 0.08,
  }, 'ashlar', 2.0, 4.2, { normalStrength: 0.88 })));
  wetStoneMaterials.push({ mat: belltowerStoneMat, dryRough: 0.74, wetRough: 0.42 });

  const timberFacadeParams = {
    map: timberDarkTex,
    color: 0x8e939b,
    roughness: 0.80,
    metalness: 0.05,
  };
  if (timberNormalMap) {
    timberFacadeParams.normalMap = timberNormalMap;
    timberFacadeParams.normalScale = new THREE.Vector2(0.72, 0.72);
    if (timberRoughMap) timberFacadeParams.roughnessMap = timberRoughMap;
  } else {
    attachPbr(THREE, tracker, worldTex, timberFacadeParams, 'plaster', 2.2, 2.4, { normalStrength: 0.62 });
  }
  const timberFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(timberFacadeParams));

  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4f5c72,
    roughness: 0.68,
    metalness: 0.09,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.68 })));
  wetStoneMaterials.push({ mat: trimStoneMat, dryRough: 0.72, wetRough: 0.38 });

  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x64728a,
    roughness: 0.62,
    metalness: 0.10,
  }, 'ashlar', 1.5, 1.5, { normalStrength: 0.76 })));
  wetStoneMaterials.push({ mat: quoinStoneMat, dryRough: 0.68, wetRough: 0.36 });

  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: slateTex,
    color: 0x4c5d78,
    roughness: 0.54,
    metalness: 0.16,
  }, 'ashlar', 6.0, 4.0, { normalStrength: 0.68 })));
  wetStoneMaterials.push({ mat: slateRoofMat, dryRough: 0.64, wetRough: 0.28 });

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1a202c,
    roughness: 0.42,
    metalness: 0.82,
  }, 'ashlar', 2.5, 2.5, { normalStrength: 0.42 })));
  wetStoneMaterials.push({ mat: darkIronMat, dryRough: 0.46, wetRough: 0.22 });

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
    roughness: 0.76,
  }, 'walnut', 1.6, 1.6, { normalStrength: 0.72 })));

  const oakDoorMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: archOakDoorTex,
    color: 0x9b7960,
    roughness: 0.68,
    metalness: 0.06,
  }, 'walnut', 1.2, 1.8, { normalStrength: 0.74 })));

  const recessDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x090e18,
    roughness: 0.94,
    metalness: 0.04,
  }));

  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmInteriorWinTex,
    emissiveMap: warmInteriorWinTex,
    emissive: new THREE.Color(0xffc36d),
    emissiveIntensity: 1.05,
    roughness: 0.22,
  }));

  const coldWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(false),
    emissiveMap: worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x68aef8),
    emissiveIntensity: 0.56,
    roughness: 0.20,
  }));

  const darkGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x10192b,
    roughness: 0.16,
    metalness: 0.30,
  }));

  /* ==========================================================================
   * 阶段一（精制）：湿滑青石板主暗巷 + 钟楼前庭石地 + 物理级湿洼倒影层 + 冷蓝月光轮廓背光 + 雾层
   * ========================================================================== */

  // 冷蓝月光轮廓斜照光（DirectionalLight，零阴影开销、不占 PointLight 预算，同时勾勒正面切石浮雕与哥特尖顶银蓝边缘！）
  const moonRimLight = new THREE.DirectionalLight(0x84bcff, 0.78);
  moonRimLight.position.set(-14, 22, 12);
  moonRimLight.castShadow = false;
  group.add(moonRimLight);

  // 1. 主暗巷地面与钟楼前庭延展基底（向北延展至 z = -15.2，支撑钟楼前庭石地）
  const mainRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 22.0)), groundMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.position.set(0, 0, -4.4);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // 2. 南北两侧湿滑条石路缘石与排水沟沿
  const curbGeo = tracker.geo(new THREE.BoxGeometry(46, 0.16, 0.62));
  const curbNorth = new THREE.Mesh(curbGeo, trimStoneMat);
  curbNorth.position.set(0, 0.08, -3.25);
  curbNorth.receiveShadow = true;
  const curbSouth = new THREE.Mesh(curbGeo, trimStoneMat);
  curbSouth.position.set(0, 0.08, 3.22);
  curbSouth.receiveShadow = true;
  group.add(curbNorth, curbSouth);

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
    { x: -13.2, z: -2.60, color: 0xffbe5c, strength: 1.05 }, // 书报亭西路灯
    { x: -10.8, z: -2.85, color: 0xffb347, strength: 0.85 }, // 温暖旧书店橱窗
    { x: -7.8,  z: -2.55, color: 0xffc264, strength: 1.15 }, // 核心暗语水洼上方路灯
    { x: -2.0,  z: -2.60, color: 0xf4a8c8, strength: 0.72 }, // 中央拱门六角花丝吊灯
    { x: 1.85,  z: -2.55, color: 0xffbe5c, strength: 1.05 }, // 邮筒与暗痕旁路灯
    { x: 5.5,   z: -5.20, color: 0x7cb8ff, strength: 0.82 }, // 旧钟楼蓝金辉光前庭漫射
    { x: 10.6,  z: -2.60, color: 0xffbe5c, strength: 1.00 }, // 钟楼前庭东侧路灯
    { x: 15.8,  z: -2.55, color: 0xffbe5c, strength: 0.92 }, // 东段排水管路灯
  ]);
  group.add(wetGroundOverlay.mesh);

  // 5. 核心镜面暗语大水洼（x = -7.8, z = 0.35，与上方路灯对齐，平时自然融于暗水洼，[E] 唤醒星图）
  const puddles = [];
  const heroPuddle = createMirrorPuddle(THREE, tracker, {
    radiusX: 2.35,
    radiusZ: 1.25,
    cipherTex,
    seed: 2.7,
    isHero: true,
  });
  heroPuddle.mesh.position.set(-7.8, 0.015, 0.35);
  group.add(heroPuddle.mesh);
  puddles.push(heroPuddle);

  // 6. 主角希尔维亚动态接地 Contact AO 阴影 + 湿青石微扰水波倒影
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
      // 标准哥特三叶/四叶石窗棂（中央石竖棂 + 双尖拱子窗券 + 顶部四叶石雕花窗玫瑰）
      const subSpring = sH * 0.86;
      const subApex = sH + (aH - sH) * 0.34;
      const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, subApex, depth * 0.56)), mat);
      mullion.position.set(0, subApex * 0.5, depth * 0.54);
      const trans = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ihw * 1.94, 0.058, depth * 0.52)), mat);
      trans.position.set(0, sH * 0.52, depth * 0.54);
      fg.add(mullion, trans);

      // 左右双尖拱子窗券（Sub-lancet pointed arches）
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
        // 子窗三叶尖瓣小尖饰（Trefoil cusp）
        const cusp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(subW * 0.36, 0.018, 5, 10, Math.PI)), mat);
        cusp.position.set(cx, subSpring + (subApex - subSpring) * 0.38, depth * 0.54);
        fg.add(cusp);
      });

      // 上方标准哥特四叶石雕玫瑰（Quatrefoil Oculus）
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

    return fg;
  }

  /** 哥特构件②：深凹尖拱窗（深邃石框凹龛 + 温暖内景退进玻璃 + 哥特三叶/四叶石窗棂 + 滴水石台） */
  function buildGothicPointedWindow({ width = 1.0, height = 1.72, glassMat = darkGlassMat, hasIronRail = false }) {
    const wg = new THREE.Group();
    const outerW = width + 0.34;
    const springH = height * 0.62;
    const apexH = height;

    // 1. 深凹暗影退台（留出 0.14m 窗龛进深，凸显石棂立体剪影）与尖拱形状内景玻璃
    const archGlassShape = new THREE.Shape();
    const ghw = width * 0.49;
    archGlassShape.moveTo(-ghw, 0);
    archGlassShape.lineTo(ghw, 0);
    archGlassShape.lineTo(ghw, springH);
    archGlassShape.quadraticCurveTo(ghw * 0.94, apexH - 0.08, 0, apexH);
    archGlassShape.quadraticCurveTo(-ghw * 0.94, apexH - 0.08, -ghw, springH);
    archGlassShape.closePath();

    // 归一化 UV 以精准贴合温暖室内景深贴图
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

    // 2. 外凸深凹尖拱石框 + 滴水眉线 + 标准哥特三叶/四叶石窗棂
    const stoneArch = buildPointedGothicArchFrame({
      outerW,
      outerH: height + 0.16,
      innerW: width,
      springH,
      apexH,
      depth: 0.28,
      mat: trimStoneMat,
      withHood: true,
      withTracery: true,
    });
    wg.add(stoneArch);

    // 3. 出挑滴水窗台 + 双雕花托架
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

  /** 哥特构件③：深凹两层套叠尖拱石门（厚重实木竖板双开拱木门 + 矛尖铁艺长合页 + 门环与接触阴影 + 石阶） */
  function buildGothicPointedDoor({ width = 1.48, height = 2.65 }) {
    const dg = new THREE.Group();
    // 外层尖拱石框（深 0.38m）+ 内层退进尖拱石框（真实深凹哥特门龛阴影）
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

    // 深色门龛内沿阴影条（强化双开门退进厚重感）
    const dhw = (width - 0.10) * 0.5;
    const doorShape = new THREE.Shape();
    doorShape.moveTo(-dhw, 0);
    doorShape.lineTo(dhw, 0);
    doorShape.lineTo(dhw, height * 0.60);
    doorShape.quadraticCurveTo(dhw * 0.94, height - 0.18, 0, height - 0.10);
    doorShape.quadraticCurveTo(-dhw * 0.94, height - 0.18, -dhw, height * 0.60);
    doorShape.closePath();

    const doorGeo = tracker.geo(new THREE.ExtrudeGeometry(doorShape, { depth: 0.10, bevelEnabled: false }));
    // 重映射正面 UV 以精准展现 6 块厚重老橡木竖板与烘焙合页/门环阴影
    const dPos = doorGeo.attributes.position;
    const dUv = doorGeo.attributes.uv;
    for (let i = 0; i < dPos.count; i++) {
      dUv.setXY(i, (dPos.getX(i) + dhw) / (dhw * 2), dPos.getY(i) / Math.max(0.01, height));
    }
    dUv.needsUpdate = true;
    const doorMesh = new THREE.Mesh(doorGeo, oakDoorMat);
    doorMesh.position.z = 0.02;
    dg.add(doorMesh);

    // 立体双开门中央木质压缝柱（Astragal Molding）+ 暗影沟槽
    const seamDark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, height * 0.88, 0.018)), recessDarkMat);
    seamDark.position.set(0, height * 0.44, 0.122);
    const astragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, height * 0.87, 0.042)), darkWoodMat);
    astragal.position.set(0, height * 0.44, 0.132);
    dg.add(seamDark, astragal);

    // 三对矛尖锻铁长折页合页（带阴影衬条、卷草端头与 3D 铆钉头）
    const hingeShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x070504,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }));
    const studGeo = tracker.geo(new THREE.SphereGeometry(0.014, 6, 6));
    const strapLen = dhw * 0.78;
    [height * 0.22, height * 0.48, height * 0.72].forEach((hy) => {
      [-1, 1].forEach((side) => {
        const sx = side * (dhw - strapLen * 0.5 - 0.02);
        // 合页下方微妙接触投影
        const sh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(strapLen + 0.04, 0.085)), hingeShadowMat);
        sh.position.set(sx, hy - 0.022, 0.124);
        // 锻铁合页本体
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapLen, 0.052, 0.026)), darkIronMat);
        strap.position.set(sx, hy, 0.134);
        // 矛尖端头
        const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.095, 4)), darkIronMat);
        spearTip.rotation.z = side * Math.PI * 0.5;
        spearTip.position.set(sx - side * (strapLen * 0.5 + 0.03), hy, 0.136);
        // 3 枚铁艺铆钉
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

    // 双层微湿磨旧石阶
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.68, 0.20, 0.72)), trimStoneMat);
    step1.position.set(0, 0.10, 0.34);
    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.36, 0.18, 0.42)), quoinStoneMat);
    step2.position.set(0, 0.28, 0.22);
    dg.add(step1, step2);

    return dg;
  }

  /** 哥特构件④：精雕哥特排水石兽（蹲伏飞翼石兽 + 出挑雨槽吻部 + 承托石牛腿，零方木棍！） */
  function buildGargoyleSpout(scale = 1.0, mat = quoinStoneMat) {
    const gg = new THREE.Group();
    // 墙面托石牛腿
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.38, 0.44)), trimStoneMat);
    corbel.position.set(0, -0.14, 0.16);
    // 蹲伏石兽身躯（锥形流线石躯）
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.18, 0.74, 8)), mat);
    body.rotation.x = Math.PI * 0.46;
    body.position.set(0, 0.04, 0.42);
    // 雕花石兽头颅 + 尖耳角 + 排水槽吻管
    const head = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.14, 0)), mat);
    head.scale.set(0.95, 0.85, 1.25);
    head.position.set(0, 0.12, 0.82);
    const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.08, 0.34, 6)), mat);
    spout.rotation.x = Math.PI * 0.56;
    spout.position.set(0, 0.05, 0.98);
    // 双展蝙蝠石翼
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
    // 外立阶梯墩柱 + 小尖顶配重塔（Pinnacle）
    const outerPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, pierH, 0.62)), mat);
    outerPier.position.set(span, pierH * 0.5, 0);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.18, 0.72)), quoinStoneMat);
    pierCap.position.set(span, pierH + 0.08, 0);
    const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.25, 4)), quoinStoneMat);
    pinnacle.rotation.y = Math.PI * 0.25;
    pinnacle.position.set(span, pierH + 0.78, 0);
    fg.add(outerPier, pierCap, pinnacle);

    // 悬空弧形石飞券肋（Flyer Arch）
    const pts = [
      new THREE.Vector3(span - 0.12, baseY, 0),
      new THREE.Vector3(span * 0.52, (baseY + topY) * 0.5 + 0.62, 0),
      new THREE.Vector3(0.0, topY, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const flyer = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.16, 6, false)), quoinStoneMat);
    flyer.castShadow = true;
    // 飞券上方斜坡挡雨盖石
    const slopeLen = Math.hypot(span, topY - baseY);
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.16, 0.34)), mat);
    coping.position.set(span * 0.5, (baseY + topY) * 0.5 + 0.42, 0);
    coping.rotation.z = -Math.atan2(topY - baseY, span);
    fg.add(flyer, coping);
    return fg;
  }

  /**
   * 构建一栋带深凹尖拱门窗、石隅石、飞扶壁、雕花檐口与排水石兽的哥特雨夜老宅
   */
  function buildVictorianHouse({
    x, z, w, h, d,
    useHalfTimber = false,
    floors = 3,
    cols = 3,
    warmMask = [],
    hasBalcony = false,
    hasChimney = true,
  }) {
    const hg = new THREE.Group();
    hg.position.set(x, 0, z);
    const frontZ = d * 0.5;

    // 底层石基 + 上层墙体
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

    // 底层阶梯石质勒脚、楼层线脚与三层哥特出挑雕花檐口
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.32, 0.62, d + 0.28)), trimStoneMat);
    plinth.position.y = 0.31;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.4, 0.12, d + 0.36)), quoinStoneMat);
    plinthCap.position.y = 0.66;
    hg.add(plinth, plinthCap);

    // 两侧建筑转角【交替粗琢石隅石（Stone Quoins）】沿墙面直达檐口
    const quoinRows = Math.max(8, Math.floor((h - 0.9) / 0.66));
    [-1, 1].forEach((side) => {
      for (let q = 0; q < quoinRows; q++) {
        const qw = q % 2 === 0 ? 0.46 : 0.28;
        const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.5, 0.32)), quoinStoneMat);
        quoin.position.set(side * (w * 0.5 - qw * 0.32), 1.0 + q * 0.66, frontZ - 0.04);
        hg.add(quoin);
      }
    });

    for (let fl = 1; fl <= floors; fl++) {
      const ly = baseH + (fl - 1) * (upperH / Math.max(1, floors - 1));
      if (ly < h - 0.4) {
        const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.24, 0.2, d + 0.22)), trimStoneMat);
        band.position.y = ly;
        hg.add(band);
      }
    }

    // 三层哥特出挑檐口 + 连拱托架檐带 + 锯齿矮女墙
    const corniceLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.38, 0.18, d + 0.34)), trimStoneMat);
    corniceLow.position.y = h - 0.14;
    const corniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.62, 0.3, d + 0.56)), quoinStoneMat);
    corniceTop.position.y = h + 0.12;
    const parapet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.42, 0.46, 0.24)), trimStoneMat);
    parapet.position.set(0, h + 0.46, frontZ + 0.12);
    hg.add(corniceLow, corniceTop, parapet);

    // 檐口下雕花托架与小尖拱连拱（Corbel Table）
    const corbelCount = Math.max(6, Math.floor(w * 1.3));
    for (let i = 0; i < corbelCount; i++) {
      const cx = -w * 0.46 + (i / (corbelCount - 1)) * (w * 0.92);
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.32, 0.28)), quoinStoneMat);
      corbel.position.set(cx, h - 0.24, frontZ + 0.14);
      hg.add(corbel);
      if (i < corbelCount - 1) {
        const nx = -w * 0.46 + ((i + 1) / (corbelCount - 1)) * (w * 0.92);
        const arc = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry((nx - cx) * 0.46, 0.045, 6, 10, Math.PI)),
          trimStoneMat
        );
        arc.position.set((cx + nx) * 0.5, h - 0.22, frontZ + 0.16);
        hg.add(arc);
      }
    }

    // 檐口左右转角【精雕哥特排水石兽】
    [-1, 1].forEach((side) => {
      const garg = buildGargoyleSpout(0.86, quoinStoneMat);
      garg.position.set(side * (w * 0.46), h + 0.08, frontZ + 0.16);
      garg.rotation.y = side * 0.36;
      hg.add(garg);
    });

    // 建筑前壁两侧阶梯石扶壁 + 上层侧向【哥特飞扶壁】（严格贴墙 z <= frontZ+0.32 不占暗巷主通道！）
    [-1, 1].forEach((side) => {
      const bLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, baseH + 0.4, 0.46)), trimStoneMat);
      bLower.position.set(side * (w * 0.48), (baseH + 0.4) * 0.5, frontZ + 0.14);
      const bSlope = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.55, 4)), quoinStoneMat);
      bSlope.rotation.y = Math.PI * 0.25;
      bSlope.position.set(side * (w * 0.48), baseH + 0.65, frontZ + 0.14);
      hg.add(bLower, bSlope);

      // 高楼外翼飞扶壁（面向建筑正面高空斜拉，增强哥特天际线剪影！）
      const flyerPivot = new THREE.Group();
      flyerPivot.position.set(side * (w * 0.48), 0, frontZ - 0.2);
      flyerPivot.rotation.y = side > 0 ? 0 : Math.PI;
      const fb = buildFlyingButtress({
        span: 0.92,
        baseY: baseH + 2.2,
        topY: h - 1.2,
        pierH: baseH + 2.8,
        mat: trimStoneMat,
      });
      flyerPivot.add(fb);
      hg.add(flyerPivot);
    });

    // 陡峭哥特石板坡屋顶 + 三角山墙老虎窗 + 烟囱
    const roofH = 2.85;
    const roofGeo = tracker.geo(new THREE.ConeGeometry(Math.hypot(w, d) * 0.55, roofH, 4));
    const roof = new THREE.Mesh(roofGeo, slateRoofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(w / Math.hypot(w, d) * 1.48, 1, d / Math.hypot(w, d) * 1.48);
    roof.position.y = h + 0.24 + roofH * 0.5;
    hg.add(roof);

    // 哥特尖顶老虎窗（Dormer + 尖拱小窗 + 石山花）
    const dormer = new THREE.Group();
    dormer.position.set(0, h + 0.52, d * 0.35);
    const dormBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.32, 1.0)), trimStoneMat);
    dormBox.position.y = 0.66;
    const dormCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.92, 0.95, 4)), slateRoofMat);
    dormCap.rotation.y = Math.PI * 0.25;
    dormCap.position.y = 1.75;
    const dormFin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.45, 5)), darkIronMat);
    dormFin.position.y = 2.42;
    const dormWin = buildGothicPointedWindow({ width: 0.68, height: 0.96, glassMat: coldWinMat, hasIronRail: false });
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

    // 各楼层【深凹哥特尖拱窗】 + 铁艺花栏
    let winIdx = 0;
    for (let fl = 1; fl < floors; fl++) {
      const wy = baseH + (fl - 0.5) * (upperH / (floors - 1)) - 0.82;
      for (let c = 0; c < cols; c++) {
        const wx = -w * 0.33 + (cols > 1 ? (c / (cols - 1)) * (w * 0.66) : 0);
        const mode = warmMask[winIdx % Math.max(1, warmMask.length)] || 'dark';
        winIdx++;
        const wMat = mode === 'warm' ? warmWinMat : mode === 'cold' ? coldWinMat : darkGlassMat;

        const gWin = buildGothicPointedWindow({
          width: 0.92,
          height: 1.62,
          glassMat: wMat,
          hasIronRail: fl === 1,
        });
        gWin.position.set(wx, wy, frontZ - 0.04);
        hg.add(gWin);
      }
    }

    // 凸出铁艺二层小阳台（带雕花石牛腿托架）
    if (hasBalcony) {
      const balY = baseH + 0.12;
      const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.18, 0.88)), quoinStoneMat);
      slab.position.set(0, balY, frontZ + 0.42);
      hg.add(slab);
      [-1.05, 0, 1.05].forEach((bx) => {
        const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.36, 0.52)), trimStoneMat);
        br.position.set(bx, balY - 0.24, frontZ + 0.26);
        hg.add(br);
      });
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.6, 0.06, 0.06)), darkIronMat);
      railTop.position.set(0, balY + 0.88, frontZ + 0.82);
      hg.add(railTop);
      for (let i = -5; i <= 5; i++) {
        const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 5)), darkIronMat);
        post.position.set(i * 0.24, balY + 0.46, frontZ + 0.82);
        hg.add(post);
      }
    }

    // 底层【深凹套叠尖拱哥特石门 + 包铁老橡木双开门】
    const gDoor = buildGothicPointedDoor({ width: 1.38, height: 2.55 });
    gDoor.position.set(0, 0.0, frontZ - 0.04);
    hg.add(gDoor);

    group.add(hg);
    return hg;
  }

  // 1 号老宅（西端，紧邻 market 入口）
  buildVictorianHouse({
    x: -16.8, z: -6.2, w: 6.4, h: 9.6, d: 4.8,
    useHalfTimber: true, floors: 3, cols: 3,
    warmMask: ['dark', 'warm', 'dark', 'cold', 'dark', 'warm'],
    hasBalcony: false, hasChimney: true,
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

  // 2 号老宅（旧书报亭背靠的灰石联排宅）
  buildVictorianHouse({
    x: -10.0, z: -6.3, w: 6.8, h: 10.2, d: 5.0,
    useHalfTimber: false, floors: 3, cols: 3,
    warmMask: ['warm', 'dark', 'warm', 'cold', 'warm', 'dark'],
    hasBalcony: true, hasChimney: true,
  });

  // 3 号老宅：跨街哥特尖拱过街楼（精琢切石大拱门 + 15 枚放射状拱石 + 拱心石 + 纵深湿石拱洞 + 六角锻铁花丝吊灯）
  const archHouse = new THREE.Group();
  archHouse.position.set(-2.0, 0, -6.2);

  // 左右精琢切石 PBR 巨墩 + 阶梯底座 + 柱头线脚（右缘 x_world = +1.2，为右侧旧钟楼留出宽阔呼吸天空景窗）
  const leftPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 5.1, 5.4)), cutStoneArchMat);
  leftPier.position.set(-2.35, 2.55, 0);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  const rightPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 5.1, 5.4)), cutStoneArchMat);
  rightPier.position.set(2.35, 2.55, 0);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;

  [-2.35, 2.35].forEach((px) => {
    const pPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.56, 5.65)), trimStoneMat);
    pPlinth.position.set(px, 0.28, 0);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.26, 5.62)), quoinStoneMat);
    pCap.position.set(px, 3.16, 0);
    archHouse.add(pPlinth, pCap);
  });

  // 拱楼二层主体（精琢切石拱肩 + 上层半木石立面，檐口高 10.4m 与整体天际线和谐统一）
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

  // 跨楼转角交替石隅石 + 屋檐排水石兽
  [-1, 1].forEach((side) => {
    for (let q = 0; q < 13; q++) {
      const qw = q % 2 === 0 ? 0.42 : 0.26;
      const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.52, 0.34)), quoinStoneMat);
      quoin.position.set(side * (3.20 - qw * 0.3), 0.72 + q * 0.74, 2.66);
      archHouse.add(quoin);
    }
    const garg = buildGargoyleSpout(0.86, quoinStoneMat);
    garg.position.set(side * 3.06, 10.38, 2.84);
    garg.rotation.y = side * 0.34;
    archHouse.add(garg);
  });

  // 正面深凹切石哥特大拱券（外拱顶严格收于 y = 5.18，绝不触碰上方 y = 6.08 的招牌！）
  const frontPointedPortal = buildPointedGothicArchFrame({
    outerW: 4.10, outerH: 4.82, innerW: 3.16, springH: 3.12, apexH: 4.56,
    depth: 0.46, mat: cutStoneArchMat, withHood: false, withTracery: false,
  });
  frontPointedPortal.position.set(0, 0.0, 2.46);
  archHouse.add(frontPointedPortal);

  // 14 枚立体放射状楔形拱石（Radial Voussoirs）+ 顶冠雕花阶梯拱心石（Keystone）
  const archSpanX = 1.66;
  const archSpringY = 3.12;
  const archCrownY = 4.80;
  for (let side = -1; side <= 1; side += 2) {
    for (let v = 0; v < 7; v++) {
      const t = (v + 0.5) / 7.5;
      // 二次贝塞尔曲线追踪哥特尖拱轮廓
      const omt = 1 - t;
      const px = side * (omt * omt * archSpanX + 2 * omt * t * (archSpanX * 0.92));
      const py = omt * omt * archSpringY + 2 * omt * t * (archCrownY - 0.14) + t * t * archCrownY;
      // 切线方向计算楔形拱石放射倾角
      const dx = side * (-2 * omt * archSpanX + 2 * (1 - 2 * t) * (archSpanX * 0.92));
      const dy = -2 * omt * archSpringY + 2 * (1 - 2 * t) * (archCrownY - 0.14) + 2 * t * archCrownY;
      const normalAng = Math.atan2(dy, dx) + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const vStone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.28, 0.44, 0.56)),
        v % 2 === 0 ? quoinStoneMat : cutStoneArchMat
      );
      vStone.position.set(px, py, 2.74);
      vStone.rotation.z = normalAng - Math.PI * 0.5;
      archHouse.add(vStone);
    }
  }
  // 中心凸雕阶梯哥特拱心石（最高点 y = 5.26，与 y = 6.08 招牌间留出 0.50m 优雅呼吸空间！）
  const keystoneMain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.20, 0.62, 4)), quoinStoneMat);
  keystoneMain.rotation.y = Math.PI * 0.25;
  keystoneMain.scale.set(1.1, 1.0, 1.15);
  keystoneMain.position.set(0, 4.92, 2.82);
  const keystoneCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassMat);
  keystoneCrest.position.set(0, 4.94, 3.06);
  archHouse.add(keystoneMain, keystoneCrest);

  // 【真实纵深拱洞暗巷】（从 z_local = +2.6 延伸至 -10.4 / z_world = -16.6，彻底告别直切梯形灰蓝滑梯板！）
  const tunnelDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cutStoneArchTex,
    color: 0x263248,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 2.4, 2.0, { normalStrength: 0.65 })));

  // 拱洞两侧封闭纵深湿石暗墙（延伸至 z_local = -10.2）
  [-1.72, 1.72].forEach((wx) => {
    const tWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.75, 13.0)), tunnelDarkStoneMat);
    tWall.position.set(wx, 2.38, -3.7);
    archHouse.add(tWall);
  });
  // 拱洞深邃穹顶暗板（阻断上方穿帮光）
  const tunnelCeiling = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.35, 13.0)), recessDarkMat);
  tunnelCeiling.position.set(0, 4.88, -3.7);
  archHouse.add(tunnelCeiling);

  // 4 道递减哥特石拱肋（沿纵深递增间隔排布，强化真实纵深建筑感）
  [1.4, -1.5, -4.5, -7.6].forEach((rz, idx) => {
    const ribMat = idx === 0 ? trimStoneMat : tunnelDarkStoneMat;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.60, 0.21, 10, 24, Math.PI)), ribMat);
    rib.position.set(0, 3.12, rz);
    archHouse.add(rib);
    // 左右拱肋下方垂直石壁柱
    [-1.56, 1.56].forEach((px) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.15, 0.28)), ribMat);
      col.position.set(px, 1.57, rz);
      archHouse.add(col);
    });
  });

  // 拱洞深处左右石壁暖琥珀微型壁灯点（营造纵深层次与通往星辰祭的温暖牵引）
  const tunnelSconceHalos = [];
  [-1.8, -5.2, -8.2].forEach((sz, idx) => {
    [-1.46, 1.46].forEach((sx, sideIdx) => {
      const sCore = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.055, 8, 6)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd58a }))
      );
      sCore.position.set(sx, 2.42 - idx * 0.08, sz);
      const sHaloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.(),
        color: idx === 2 ? 0xf6a6c8 : 0xffbe62,
        transparent: true,
        opacity: 0.44 - idx * 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sHalo = new THREE.Sprite(sHaloMat);
      sHalo.position.set(sx * 0.94, 2.42 - idx * 0.08, sz);
      const sc = 1.15 - idx * 0.14;
      sHalo.scale.set(sc, sc, 1);
      archHouse.add(sCore, sHalo);
      tunnelSconceHalos.push({ mat: sHaloMat, base: 0.42 - idx * 0.06, phase: idx * 1.4 + sideIdx });
    });
  });

  // 纵深渐暗湿润青石板拱洞路面（自拱门延伸至 z_world = -16.6，末端柔化融入冷蓝雾幕，绝无硬直切梯形边！）
  const tunnelFloorGeo = tracker.geo(new THREE.PlaneGeometry(3.46, 13.0, 1, 1));
  tunnelFloorGeo.rotateX(-Math.PI * 0.5);
  const tunnelFloorMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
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
        // vUv.y = 0 为近拱门口，vUv.y = 1 为最深出口处（z_world = -16.6）
        float depthT = vUv.y;
        vec2 tileUv = vec2(vUv.x * 2.2, vUv.y * 6.5);
        vec3 stone = texture2D(uMap, tileUv).rgb * vec3(0.32, 0.39, 0.52);
        // 渐进式压暗 + 远处壁灯与广场灯火柔和地面微反光
        float shade = mix(0.95, 0.24, smoothstep(0.0, 0.85, depthT));
        float cx = abs(vUv.x - 0.5) * 2.0;
        float warmRefl = exp(-cx * cx * 3.8) * smoothstep(0.12, 0.78, depthT) * (0.78 + 0.22 * sin(vUv.y * 28.0 - uTime * 2.4));
        vec3 col = stone * shade + vec3(0.58, 0.38, 0.32) * warmRefl * 0.36;
        // 末端平滑融入蓝灰雾色并完全羽化透明，彻底消除直切梯形边
        col = mix(col, uFogCol, smoothstep(0.55, 0.96, depthT));
        float endFade = 1.0 - smoothstep(0.76, 1.0, depthT);
        gl_FragColor = vec4(col, endFade);
      }
    `,
  }));
  const tunnelFloor = new THREE.Mesh(tunnelFloorGeo, tunnelFloorMat);
  tunnelFloor.position.set(0, 0.015, -3.9);
  archHouse.add(tunnelFloor);

  // 拱洞出口柔和蓝灰大气雾幕（自然衔接远景 capital_belltower_far.webp 湿润屋脊与星辰祭灯火）
  const tunnelExitMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x28436e) },
      uWarmCol: { value: new THREE.Color(0xdc9bb8) },
      uOpacity: { value: 0.62 },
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
        // 下方稍浓托住地面过渡，中上部通透显露远景星辰祭灯火与屋脊
        float groundVeil = smoothstep(0.72, 0.0, vUv.y);
        float centerWarm = exp(-pow((vUv.x - 0.5) * 2.4, 2.0)) * exp(-pow((vUv.y - 0.42) * 2.8, 2.0));
        vec3 col = mix(uColor, uWarmCol, centerWarm * 0.34);
        float alpha = clamp((groundVeil * 0.78 + 0.14) * uOpacity, 0.0, 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const tunnelExitMist = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.6, 4.9)), tunnelExitMistMat);
  tunnelExitMist.position.set(0, 2.4, -9.8);
  archHouse.add(tunnelExitMist);

  // 【六角锻铁花丝吊灯】（彻底升级告别“酸奶杯吊灯”：铁链环 + 宝塔尖顶 + 六棱花丝铁骨 + 暖琥珀玫瑰磨砂玻璃 + 灯芯火焰 + 垂坠）
  const archLanternPivot = new THREE.Group();
  archLanternPivot.position.set(0, 4.42, 1.62);
  // 顶部铁艺吊环与分段铁链
  const alTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.014, 6, 12)), darkIronMat);
  alTopRing.position.y = -0.05;
  archLanternPivot.add(alTopRing);
  for (let lk = 0; lk < 6; lk++) {
    const link = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 5, 10)), darkIronMat);
    link.position.y = -0.13 - lk * 0.095;
    link.rotation.y = (lk % 2) * Math.PI * 0.5;
    archLanternPivot.add(link);
  }
  const lanternBodyY = -0.96;
  // 六角宝塔防雨冠帽 + 黄铜尖顶 + 6 道屋脊铁肋
  const alCrownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
  alCrownFinial.position.y = lanternBodyY + 0.36;
  const alHoodUpper = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.14, 6)), darkIronMat);
  alHoodUpper.position.y = lanternBodyY + 0.26;
  const alHoodLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.25, 0.10, 6)), darkIronMat);
  alHoodLower.position.y = lanternBodyY + 0.16;
  const alBrassRimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.012, 6, 6)), brassMat);
  alBrassRimTop.rotation.x = Math.PI * 0.5;
  alBrassRimTop.position.y = lanternBodyY + 0.11;
  // 六棱收腰暖玫金磨砂灯罩 + 内部明亮点燃灯芯
  const alGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe8d6,
    emissive: new THREE.Color(0xf698b8),
    emissiveIntensity: 1.55,
    transparent: true,
    opacity: 0.84,
    roughness: 0.20,
    metalness: 0.06,
  }));
  const alGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.125, 0.34, 6)), alGlassMat);
  alGlass.position.y = lanternBodyY - 0.06;
  const alFlame = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff5d6 }))
  );
  alFlame.scale.set(0.8, 1.45, 0.8);
  alFlame.position.y = lanternBodyY - 0.06;
  // 6 根精细锻铁棱骨 + 顶部小卷草花丝托环
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4)), darkIronMat);
    rib.position.set(Math.cos(a) * 0.155, lanternBodyY - 0.06, Math.sin(a) * 0.155);
    rib.rotation.z = Math.cos(a) * 0.13;
    rib.rotation.x = -Math.sin(a) * 0.13;
    archLanternPivot.add(rib);
  }
  // 中腰锻铁花丝箍环 + 底部六棱碗托 + 垂坠尖饰
  const alMidBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.009, 5, 6)), darkIronMat);
  alMidBand.rotation.x = Math.PI * 0.5;
  alMidBand.position.y = lanternBodyY - 0.05;
  const alBottomCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.145, 0.12, 6)), darkIronMat);
  alBottomCup.rotation.x = Math.PI;
  alBottomCup.position.y = lanternBodyY - 0.28;
  const alDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), brassMat);
  alDrop.scale.set(0.75, 1.5, 0.75);
  alDrop.position.y = lanternBodyY - 0.38;

  const alHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xf6a8c6,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const alHalo = new THREE.Sprite(alHaloMat);
  alHalo.position.y = lanternBodyY - 0.06;
  alHalo.scale.set(1.85, 1.85, 1);
  archLanternPivot.add(
    alCrownFinial, alHoodUpper, alHoodLower, alBrassRimTop,
    alGlass, alFlame, alMidBand, alBottomCup, alDrop, alHalo
  );
  archHouse.add(archLanternPivot);

  // 跨楼二层标准哥特四叶石棂拱窗（位于 y = 7.05，与下方 y = 6.08 指示牌优雅错层零碰撞！）
  for (let col = -1; col <= 1; col++) {
    const pMat = col === 0 ? warmWinMat : (col === 1 ? coldWinMat : warmWinMat);
    const aWin = buildGothicPointedWindow({
      width: 0.96,
      height: 1.72,
      glassMat: pMat,
      hasIronRail: true,
    });
    aWin.position.set(col * 1.90, 7.05, 2.66);
    archHouse.add(aWin);
  }

  // 过街楼拱心石上方【王都皇家圣钟纹章浮雕牌】（crest_royal_capital 1:1 零拉伸，精准坐落于 y=5.26 拱心石与 y=6.39 腰线之间）
  const signFrameGroup = new THREE.Group();
  signFrameGroup.name = 'belltower_arch_royal_crest';
  signFrameGroup.position.set(0, 5.86, 2.84);
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const archCrestPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'crest_royal_capital',
      width: 0.96,
      height: 0.96,
      depth: 0.08,
      frameStyle: 'gold',
      mounting: 'wall',
      labelPlate: false,
    });
    const crestMat = configureAlleyHeraldryMat(archCrestPlaque, 0.12);
    signFrameGroup.add(archCrestPlaque);
    alleyShopSignEntries.push({ mat: crestMat, baseEmissive: 0.12 });
  }
  archHouse.add(signFrameGroup);

  // 拱洞入口两侧黑铁维多利亚系马防撞柱
  [-1.78, 1.78].forEach((bx) => {
    const bolShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.13, 0.92, 10)), darkIronMat);
    bolShaft.position.set(bx, 0.46, 3.02);
    const bolCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
    bolCap.position.set(bx, 0.96, 3.02);
    archHouse.add(bolShaft, bolCap);
  });
  group.add(archHouse);

  // 【旧钟楼前庭石墙与锻铁围栏】（x = +1.4 ~ +9.2，低矮通透彻底打开右侧黄金纵深景窗，让 z=-10.8 雄伟旧钟楼完整入画！）
  const forecourtGroup = new THREE.Group();
  // 1. 西段守钟人附墙（x = 1.45..3.75, h = 2.85m，稳固承托邮筒与松动砖洞密信机关）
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

  // 2. 中东段前庭哥特矮石墙 + 锻铁矛尖栏杆（x = 3.75..9.15, 石墙高仅 0.88m + 透空铁栏高 1.68m，绝不遮挡后方旧钟楼！）
  const dwarfWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.45, 0.86, 0.44)), cutStoneArchMat);
  dwarfWall.position.set(6.45, 0.43, -3.72);
  dwarfWall.receiveShadow = true;
  const dwarfCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.58, 0.12, 0.56)), quoinStoneMat);
  dwarfCoping.position.set(6.45, 0.90, -3.72);
  const railTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.35, 0.055, 0.055)), darkIronMat);
  railTopBar.position.set(6.45, 1.72, -3.72);
  const railMidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.35, 0.04, 0.04)), darkIronMat);
  railMidBar.position.set(6.45, 1.18, -3.72);
  forecourtGroup.add(dwarfWall, dwarfCoping, railTopBar, railMidBar);

  for (let i = 0; i < 20; i++) {
    const sx = 3.92 + i * 0.265;
    const picket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 5)), darkIronMat);
    picket.position.set(sx, 1.34, -3.72);
    const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 4)), darkIronMat);
    spear.position.set(sx, 1.80, -3.72);
    forecourtGroup.add(picket, spear);
  }
  // 前庭三座雕花哥特石门柱（带四棱锥石帽）
  [3.78, 5.75, 9.10].forEach((px, idx) => {
    const pH = idx === 2 ? 2.85 : 1.92;
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, pH, 0.58)), quoinStoneMat);
    pier.position.set(px, pH * 0.5, -3.70);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.42, 0.44, 4)), trimStoneMat);
    pCap.rotation.y = Math.PI * 0.25;
    pCap.position.set(px, pH + 0.22, -3.70);
    forecourtGroup.add(pier, pCap);
  });

  // 3. 前庭东柱暗铃拉索机构（微交互 #1 `belltower_thirteen` 的实体拉环 + 斜向连往钟楼钟室的铁索）
  const bellRopeGroup = new THREE.Group();
  bellRopeGroup.position.set(9.10, 0, -3.32);
  const ropeGuide = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.026, 6, 14)), darkIronMat);
  ropeGuide.position.set(0, 2.55, 0.02);
  const ropeVert = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 6)), darkIronMat);
  ropeVert.position.set(0, 1.94, 0.02);
  const ropeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.030, 8, 18)), brassMat);
  ropeRing.position.set(0, 1.24, 0.02);
  // 细长锻铁拉索自石柱滑轮斜向延伸至后方旧钟楼 (5.5, 9.0, -11.2)
  const cableStart = new THREE.Vector3(0, 2.58, 0.02);
  const cableEnd = new THREE.Vector3(5.5 - 9.10, 9.0, -11.2 - (-3.32));
  const cableMid = cableStart.clone().lerp(cableEnd, 0.5);
  cableMid.y -= 0.45;
  const cableCurve = new THREE.CatmullRomCurve3([cableStart, cableMid, cableEnd]);
  const ropeCable = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cableCurve, 14, 0.018, 5, false)), darkIronMat);
  const ropeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ropeGlow = new THREE.Sprite(ropeGlowMat);
  ropeGlow.position.set(0, 1.24, 0.06);
  ropeGlow.scale.set(0.95, 0.95, 1);
  bellRopeGroup.add(ropeGuide, ropeVert, ropeRing, ropeCable, ropeGlow);
  forecourtGroup.add(bellRopeGroup);
  group.add(forecourtGroup);

  // 4 号老宅（移至钟楼前庭东侧 x: 11.4，夹护旧钟楼右翼天际线！）
  buildVictorianHouse({
    x: 11.4, z: -6.2, w: 4.6, h: 9.6, d: 4.6,
    useHalfTimber: false, floors: 3, cols: 2,
    warmMask: ['warm', 'cold', 'dark', 'warm'],
    hasBalcony: false, hasChimney: true,
  });

  // 5 号老宅（东侧高宅，附着 Z 字形铸铁消防爬梯与生锈排水铜管）
  buildVictorianHouse({
    x: 16.8, z: -6.2, w: 6.8, h: 10.4, d: 5.0,
    useHalfTimber: true, floors: 3, cols: 3,
    warmMask: ['cold', 'dark', 'warm', 'warm', 'dark', 'cold'],
    hasBalcony: true, hasChimney: true,
  });

  // 东端学院广场方向的铁艺石柱门墩（导向 academy_gate）
  const eastGateGroup = new THREE.Group();
  eastGateGroup.position.set(19.7, 0, 0);
  [-2.6, 2.6].forEach((pz) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 4.1, 0.86)), trimStoneMat);
    col.position.set(0, 2.05, pz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.24, 1.06)), trimStoneMat);
    cap.position.set(0, 4.18, pz);
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 1.4, roughness: 0.15,
    })));
    orb.position.set(0, 4.62, pz);
    eastGateGroup.add(col, cap, orb);
  });
  group.add(eastGateGroup);

  /* ==========================================================================
   * 阶段二（再精细化）：旧书报亭 + 暗巷旧信箱/墙洞 + 铸铁消防爬梯与排水管
   * ========================================================================== */

  // --- A. 西段温暖旧书店 / 旧书报亭（x: -10.8, z: -3.15，完整敞亮零黑拱遮挡！）---
  const newsstand = new THREE.Group();
  newsstand.position.set(-10.8, 0, -3.15);

  const greenIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a3e34,
    roughness: 0.48,
    metalness: 0.42,
  }));
  wetStoneMaterials.push({ mat: greenIronMat, dryRough: 0.54, wetRough: 0.26 });

  const boothOakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: woodDarkTex,
    color: 0x523624,
    roughness: 0.68,
    metalness: 0.06,
  }, 'walnut', 1.4, 1.4, { normalStrength: 0.65 })));

  // 镶板护墙台基 + 立体木框柱身（真进深橱窗结构）
  const boothBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.52, 1.02, 1.56)), greenIronMat);
  boothBase.position.y = 0.51;
  boothBase.castShadow = true;
  boothBase.receiveShadow = true;
  const boothCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.64, 0.08, 1.68)), boothOakMat);
  boothCounter.position.set(0, 1.05, 0.06);
  const boothBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.46, 2.88, 0.16)), greenIronMat);
  boothBack.position.set(0, 1.44, -0.72);
  const boothSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.86, 1.52)), greenIronMat);
  boothSideL.position.set(-1.68, 1.43, 0);
  const boothSideR = boothSideL.clone();
  boothSideR.position.x = 1.68;
  // 底座镶金线脚框线
  [-0.95, 0, 0.95].forEach((px) => {
    const panelFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.62, 0.04)), boothOakMat);
    panelFrame.position.set(px, 0.52, 0.78);
    newsstand.add(panelFrame);
  });

  // 斜伸防雨墨绿铁皮波纹雨檐 + 鎏金雕边 + 锻铁托架
  const awning = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 0.12, 2.28)), greenIronMat);
  awning.position.set(0, 2.94, 0.18);
  awning.rotation.x = 0.22;
  const awningTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.14, 0.07)), brassMat);
  awningTrim.position.set(0, 2.68, 1.28);
  [-1.62, 1.62].forEach((bx) => {
    const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.44, 0.06)), darkIronMat);
    br.position.set(bx, 2.58, 0.72);
    br.rotation.x = 0.64;
    newsstand.add(br);
  });

  // 温暖旧书店退进式橱窗（精装书架 + 暖金台灯贴图 + 3D 橡木窗棂 + 黄铜陈列护栏！）
  const boothGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bookshopWinTex,
    emissiveMap: bookshopWinTex,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.08,
    roughness: 0.20,
    metalness: 0.08,
  }));
  const boothWindow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.08, 1.54)), boothGlowMat);
  boothWindow.position.set(0, 1.84, -0.46);

  // 立体 3D 橡木橱窗框与四格窗棂 + 前置黄铜护书栏杆
  const winTopFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.22, 0.09, 0.16)), boothOakMat);
  winTopFrame.position.set(0, 2.62, -0.38);
  const winMidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.14, 0.055, 0.12)), boothOakMat);
  winMidBar.position.set(0, 1.86, -0.40);
  newsstand.add(winTopFrame, winMidBar);
  [-1.54, -0.77, 0, 0.77, 1.54].forEach((mx) => {
    const mul = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 1.58, 0.12)), boothOakMat);
    mul.position.set(mx, 1.84, -0.40);
    newsstand.add(mul);
  });
  const brassSillRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 3.24, 8)), brassMat);
  brassSillRail.rotation.z = Math.PI * 0.5;
  brassSillRail.position.set(0, 1.24, 0.76);
  newsstand.add(brassSillRail);
  [-1.52, 0, 1.52].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 6)), brassMat);
    post.position.set(px, 1.15, 0.76);
    newsstand.add(post);
  });

  // 书报亭 / 旧书店檐顶 GPT 精绘卷轴书屋招牌（sign_scroll_shop，1.6:1 精准比例 + 锻铁托架，绝无拉伸过曝）
  const newsSignMount = new THREE.Group();
  newsSignMount.name = 'belltower_sign_scroll_shop';
  newsSignMount.position.set(0, 3.52, 0.44);
  [-0.92, 0.92].forEach((sx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.76, 0.055)), darkIronMat);
    strut.position.set(sx, -0.22, -0.04);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.016, 6, 12, Math.PI * 0.75)), brassMat);
    scroll.position.set(sx * 1.12, -0.14, 0.0);
    scroll.rotation.z = sx < 0 ? 0.35 : -0.35;
    newsSignMount.add(strut, scroll);
  });
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const scrollShopPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'sign_scroll_shop',
      width: 1.66,
      height: 1.08,
      depth: 0.07,
      frameStyle: 'gold',
      mounting: 'wall',
      labelPlate: false,
    });
    const scrollMat = configureAlleyHeraldryMat(scrollShopPlaque, 0.14);
    newsSignMount.add(scrollShopPlaque);
    alleyShopSignEntries.push({ mat: scrollMat, baseEmissive: 0.14 });
  }
  newsstand.add(boothBase, boothCounter, boothBack, boothSideL, boothSideR, awning, awningTrim, boothWindow, newsSignMount);

  // 书报亭橱窗台面：三叠泛黄《王都晚报》与立体硬壳精装旧书堆
  const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: newspaperTex,
    roughness: 0.84,
  }));
  [-1.08, -0.18, 0.84].forEach((px, idx) => {
    const stackH = 0.14 + idx * 0.04;
    const stack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, stackH, 0.42)), paperMat);
    stack.position.set(px, 1.09 + stackH * 0.5, 0.36);
    stack.rotation.y = (idx - 1) * 0.10;
    newsstand.add(stack);
  });
  // 台面左侧立式皮面旧书列
  const bookCols = [0x6e2226, 0x1e3a5f, 0x274d3b, 0x7c4a1e];
  for (let b = 0; b < 4; b++) {
    const bk = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.06, 0.26 + (b % 2) * 0.05, 0.20)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: bookCols[b], roughness: 0.72 }))
    );
    bk.position.set(0.32 + b * 0.072, 1.22, 0.28);
    newsstand.add(bk);
  }

  // 躲雨木长凳（干爽整洁，已彻底清理原穿地半透明灰白雨伞与杂乱灰白地纸）
  const shelterBench = H.createWoodenBench(tracker, { scale: 0.92 });
  shelterBench.position.set(-7.9, 0, -2.55);
  group.add(shelterBench);

  // 书报亭西侧壁：黄铜瓦斯街灯总闸箱（微交互 #4 的 3D 机关组件）
  const valveBox = new THREE.Group();
  valveBox.position.set(-1.82, 1.38, 0.35);
  const vBoxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.68, 0.32)), darkIronMat);
  const vWheelGroup = new THREE.Group();
  vWheelGroup.position.set(-0.26, 0.05, 0);
  const vRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.028, 8, 20)), brassMat);
  vRim.rotation.y = Math.PI * 0.5;
  const vSpoke1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6)), brassMat);
  const vSpoke2 = vSpoke1.clone();
  vSpoke2.rotation.x = Math.PI * 0.5;
  vWheelGroup.add(vRim, vSpoke1, vSpoke2);

  const vLeverPivot = new THREE.Group();
  vLeverPivot.position.set(0, -0.1, 0.18);
  const vLeverArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.34, 0.05)), brassMat);
  vLeverArm.position.y = 0.15;
  const vLeverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b1b, roughness: 0.36,
  })));
  vLeverKnob.position.y = 0.32;
  vLeverPivot.add(vLeverArm, vLeverKnob);

  const vStatusMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 2.0,
    roughness: 0.2,
  }));
  const vStatusBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.05, 8, 8)), vStatusMat);
  vStatusBulb.position.set(0, 0.26, 0.17);
  valveBox.add(vBoxBody, vWheelGroup, vLeverPivot, vStatusBulb);
  newsstand.add(valveBox);
  group.add(newsstand);

  // 沿街相邻商铺锻铁悬吊 GPT 店招（西端 1 号宅烘焙坊 sign_bakery + 东端 4 号宅魔药铺 sign_apothecary，严格避让 y=3.42 雨檐与门窗）
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const streetSignSpecs = [
      { name: 'belltower_sign_bakery',     key: 'sign_bakery',     frame: 'wood', x: -14.35, y: 2.42, z: -3.50, wallX: -15.19, wallZ: -3.72, phase: 0.6 },
      { name: 'belltower_sign_apothecary', key: 'sign_apothecary', frame: 'iron', x:  13.05, y: 2.42, z: -3.54, wallX:  12.21, wallZ: -3.78, phase: 2.2 },
    ];
    streetSignSpecs.forEach((ss) => {
      const sg = new THREE.Group();
      sg.name = ss.name;
      const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.62, 0.08)), darkIronMat);
      wallPlate.position.set(ss.wallX, ss.y + 0.72, ss.wallZ);
      const wallBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.28, 8)), darkIronMat);
      wallBrace.rotation.x = Math.PI * 0.5;
      wallBrace.position.set(ss.wallX, ss.y + 0.63, (ss.wallZ + ss.z) * 0.5);
      sg.add(wallPlate, wallBrace);

      const plaque = H.createHeraldicPlaqueMesh(tracker, {
        textureKey: ss.key,
        width: 1.24,
        height: 0.82,
        depth: 0.058,
        frameStyle: ss.frame,
        mounting: 'hanging',
        labelPlate: false,
      });
      plaque.position.set(ss.x, ss.y, ss.z);
      const pMat = configureAlleyHeraldryMat(plaque, 0.13);
      sg.add(plaque);
      group.add(sg);
      alleyShopSignEntries.push({ plaque, mat: pMat, baseEmissive: 0.13, phase: ss.phase });
    });

    updateCallbacks.push((_dt, elapsed, env) => {
      const n = env?.nightFactor || 0;
      const d = env?.duskFactor || 0;
      const lum = Math.min(1, 0.45 + n * 0.45 + d * 0.25) * (0.72 + lampState.currentMult * 0.28);
      for (let i = 0; i < alleyShopSignEntries.length; i++) {
        const entry = alleyShopSignEntries[i];
        if (entry.plaque && typeof entry.plaque.update === 'function') {
          entry.plaque.update(elapsed + (entry.phase || 0), env);
        }
        if (entry.mat) {
          entry.mat.emissiveIntensity = Math.min(0.16, entry.baseEmissive * lum);
        }
      }
    });
  }

  // --- B. 重构维多利亚铸铁立柱邮筒 & 松动砖石墙洞（微交互 #3，x: 2.8, z: -3.52）---
  const mailCorner = new THREE.Group();
  mailCorner.position.set(2.8, 0, -3.52);

  // 精雕 24 段车床旋削维多利亚深红铸铁立柱邮筒（踏步基座 + 槽纹腰箍 + 弧形防雨穹顶 + 投信口雨檐 + 皇家铜铭牌）
  const postboxMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x7c1c24,
    roughness: 0.34,
    metalness: 0.48,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.30 })));
  wetStoneMaterials.push({ mat: postboxMat, dryRough: 0.42, wetRough: 0.20 });

  const postboxGroup = new THREE.Group();
  postboxGroup.position.set(-0.62, 0, 0.26);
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
    new THREE.Vector2(0.252, 0.38),
    new THREE.Vector2(0.242, 0.42),
    new THREE.Vector2(0.238, 1.36),
    new THREE.Vector2(0.268, 1.40),
    new THREE.Vector2(0.288, 1.44),
    new THREE.Vector2(0.288, 1.48),
    new THREE.Vector2(0.258, 1.54),
    new THREE.Vector2(0.195, 1.64),
    new THREE.Vector2(0.105, 1.71),
    new THREE.Vector2(0.042, 1.74),
    new THREE.Vector2(0.050, 1.77),
    new THREE.Vector2(0.002, 1.81),
  ];
  const pbBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pbBodyProfile, 24)), postboxMat);
  pbBody.castShadow = true;
  pbBody.receiveShadow = true;

  // 投信口防雨唇檐 + 深凹黑铁信槽 + 鎏金皇家星徽与取信时刻牌
  const pbSlotHood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.055, 0.10)), darkIronMat);
  pbSlotHood.position.set(0, 1.29, 0.24);
  pbSlotHood.rotation.x = 0.22;
  const pbSlot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.036, 0.04)), recessDarkMat);
  pbSlot.position.set(0, 1.24, 0.245);
  const pbCrest = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 12)), brassMat);
  pbCrest.rotation.x = Math.PI * 0.5;
  pbCrest.position.set(0, 1.04, 0.242);
  const pbNoticePlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.16, 0.22, 0.018)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.55 }))
  );
  pbNoticePlate.position.set(0, 0.78, 0.24);
  const pbPlateRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.185, 0.245, 0.012)), darkIronMat);
  pbPlateRim.position.set(0, 0.78, 0.236);
  const pbCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.248, 0.014, 8, 24)), brassMat);
  pbCollar.rotation.x = Math.PI * 0.5;
  pbCollar.position.y = 1.38;
  postboxGroup.add(pbBase, pbBody, pbSlotHood, pbSlot, pbCrest, pbPlateRim, pbNoticePlate, pbCollar);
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
    map: worldTex.glowDisc(),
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

  // --- C. 东侧 5 号老宅外墙：铸铁消防爬梯 & 生锈铜质排水管（微交互 #5，x: 15.2）---
  const pipeLadderGroup = new THREE.Group();
  pipeLadderGroup.position.set(15.2, 0, -3.65);

  // 生锈铜质排水主管道、屋檐雨水斗、墙箍与底部弯头（精确对齐 h=10.4m 檐口）
  const drainPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 9.8, 12)), rustCopperMat);
  drainPipe.position.set(0, 5.15, 0.08);
  const rainHopper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.12, 0.42, 8)), rustCopperMat);
  rainHopper.position.set(0, 10.12, 0.12);
  const bottomSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 10)), rustCopperMat);
  bottomSpout.rotation.x = 0.72;
  bottomSpout.position.set(0, 0.34, 0.26);
  pipeLadderGroup.add(drainPipe, rainHopper, bottomSpout);

  for (let y = 1.4; y <= 9.2; y += 2.0) {
    const clamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.025, 6, 14)), darkIronMat);
    clamp.rotation.x = Math.PI * 0.5;
    clamp.position.set(0, y, 0.08);
    pipeLadderGroup.add(clamp);
  }

  // Z 字形铸铁消防爬梯（两段直梯 + 铁艺休憩平台）
  const ladderX = 1.25;
  [-0.28, 0.28].forEach((ox) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 8.2, 6)), darkIronMat);
    rail.position.set(ladderX + ox, 5.5, 0.22);
    pipeLadderGroup.add(rail);
  });
  for (let r = 0; r < 19; r++) {
    const rung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 5)), darkIronMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(ladderX, 1.7 + r * 0.42, 0.22);
    pipeLadderGroup.add(rung);
  }
  const firePlatform = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.09, 0.95)), darkIronMat);
  firePlatform.position.set(ladderX + 0.4, 5.0, 0.46);
  const fireGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.04, 0.04)), darkIronMat);
  fireGuard.position.set(ladderX + 0.4, 5.9, 0.92);
  pipeLadderGroup.add(firePlatform, fireGuard);
  for (let p = -3; p <= 3; p++) {
    const gPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 5)), darkIronMat);
    gPost.position.set(ladderX + 0.4 + p * 0.32, 5.45, 0.92);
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
    theme: 'frost',
    shaft: false,
    frameColor: 0x5d6a82,
  });
  btGothicWin.group.position.set(0, 4.64, 1.88);
  belltower.add(btGothicWin.group);

  // 3. 四面立体发光金针钟盘段（y: 5.88 ~ 8.40，钟心 y = 7.15、盘径 R = 1.24m，Hero 镜头黄金三分一眼夺目！）
  const btClockDrum = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 2.52, 3.86)), belltowerStoneMat);
  btClockDrum.position.y = 7.15;
  btClockDrum.castShadow = true;
  belltower.add(btClockDrum);

  // 钟盘层四角交替石隅石 + 钟室底檐
  [[-1.92, 1.92], [1.92, 1.92], [-1.92, -1.92], [1.92, -1.92]].forEach(([qx, qz]) => {
    for (let q = 0; q < 4; q++) {
      const sz = q % 2 === 0 ? 0.38 : 0.26;
      const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sz, 0.44, sz)), quoinStoneMat);
      quoin.position.set(qx, 6.26 + q * 0.56, qz);
      belltower.add(quoin);
    }
  });
  const btBelfrySill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.30, 4.36)), quoinStoneMat);
  btBelfrySill.position.y = 8.42;
  belltower.add(btBelfrySill);

  const clockFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thirteenClockTex,
    emissiveMap: thirteenClockTex,
    emissive: new THREE.Color(0xffe296),
    emissiveIntensity: 1.15,
    roughness: 0.22,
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
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  let hourHandPivot = null;
  let minHandPivot = null;
  let mainStarRing = null;

  /** 构造立体鎏金镂空雕花钟表指针 */
  function createFiligreeGoldHand(length, width, isMinute) {
    const hg = new THREE.Group();
    const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.85, length * 0.24, 4)), brassMat);
    tail.rotation.z = Math.PI;
    tail.position.y = -length * 0.14;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, length * 0.84, 0.044)), brassMat);
    shaft.position.y = length * 0.4;
    const filigreeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 1.15, 0.022, 6, 12)), brassMat);
    filigreeRing.position.y = length * (isMinute ? 0.62 : 0.54);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.95, length * 0.28, 4)), brassMat);
    tip.position.y = length * 0.92;
    hg.add(tail, shaft, filigreeRing, tip);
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

  // 钟室内部暖金轮廓背光晕（清晰勾勒大铜钟与四面哥特尖拱剪影！）
  const belfryInnerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xffd082,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const belfryInnerGlow = new THREE.Sprite(belfryInnerGlowMat);
  belfryInnerGlow.position.set(0, belfryFloorY + 1.18, -0.35);
  belfryInnerGlow.scale.set(3.8, 3.4, 1);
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

  // 钟盘星辉光晕 Sprite + PointLight #6（钟楼蓝金核心辉光）
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xffd690,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 7.15, 2.48);
  clockHalo.scale.set(4.2, 4.2, 1);
  belltower.add(clockHalo);

  // PointLight #6：旧钟楼钟盘与前庭主辉光灯
  const belltowerLight = new THREE.PointLight(0xa6ceff, 2.2, 26, 1.35);
  belltowerLight.position.set(0, 8.0, 3.8);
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

  // 5. 【八角石板瓦尖顶冠冕】（y: 11.16 ~ 13.85，100% 完整落于 1920×1080 画面顶缘与右上 HUD 安全区内！）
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

  // 四面尖顶气窗（Spire Lucarnes）
  [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5].forEach((rotY) => {
    const luc = new THREE.Group();
    luc.position.y = spireBaseY + 0.40;
    luc.rotation.y = rotY;
    const lBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.70, 0.62)), trimStoneMat);
    lBox.position.set(0, 0.35, 1.24);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 0.56, 4)), slateRoofMat);
    lCap.rotation.y = Math.PI * 0.25;
    lCap.position.set(0, 0.96, 1.24);
    const lSlit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.44)), warmWinMat);
    lSlit.position.set(0, 0.35, 1.56);
    luc.add(lBox, lCap, lSlit);
    belltower.add(luc);
  });

  // 顶冠铸铁鎏金哥特十字与星月风向标（顶点 y = 13.85 -> 1920×1080 画面 py=61 完美避开顶栏 HUD！）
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
    map: worldTex.glowDisc(),
    color: 0x76a8dc,
    transparent: true,
    opacity: 0.16,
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
   * 阶段三（高质量化）：6 盏暖黄铁艺瓦斯路灯（仅 5 盏含 PointLight）+ 灯芯柔光 + 3 档调光
   *   横向严格避让右侧告示亭 (x=7.25) >= 2.2m 与旧钟楼视觉中轴，不插告示栏、不切旧书店！
   * ========================================================================== */

  const gasLampConfigs = [
    { x: -18.2, z: -2.60, withLight: false, height: 4.05 },
    { x: -13.2, z: -2.60, withLight: true,  height: 4.25 }, // PointLight #1（旧书店西侧）
    { x: -7.8,  z: -2.55, withLight: true,  height: 4.30 }, // PointLight #2（核心暗语水洼正上方）
    { x: 1.85,  z: -2.55, withLight: true,  height: 4.25 }, // PointLight #3（拱楼东墩与邮筒旁）
    { x: 10.6,  z: -2.60, withLight: true,  height: 4.30 }, // PointLight #4（钟楼前庭东侧，距告示亭 >= 2.25m）
    { x: 15.8,  z: -2.55, withLight: true,  height: 4.25 }, // PointLight #5（东侧排水管旁）
  ];

  const gasLamps = [];
  gasLampConfigs.forEach((cfg) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: cfg.height,
      doubleHead: false,
      color: 0xffc46b,
      withLight: cfg.withLight,
    });
    lamp.group.position.set(cfg.x, 0, cfg.z);

    // 克制小范围暖金灯芯柔光 Sprite（绝非洗白画面的巨型白雾圆饼！）
    const outerFogHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffbe5c,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerFogHalo = new THREE.Sprite(outerFogHaloMat);
    outerFogHalo.position.set(0, cfg.height + 0.14, 0.08);
    outerFogHalo.scale.set(2.05, 2.05, 1);
    lamp.group.add(outerFogHalo);

    let innerPointLight = null;
    const innerGlassMats = [];
    const innerHaloMats = [];
    lamp.group.traverse((child) => {
      if (child.isPointLight) innerPointLight = child;
      else if (child.isMesh && child.material && child.material.emissiveIntensity > 0.5) {
        innerGlassMats.push(child.material);
      } else if (child.isSprite && child !== outerFogHalo && child.material) {
        innerHaloMats.push(child.material);
      }
    });

    group.add(lamp.group);
    gasLamps.push({
      handle: lamp,
      outerFogHalo,
      outerFogHaloMat,
      innerPointLight,
      innerGlassMats,
      innerHaloMats,
    });
  });

  // 墙面 4 盏【紧贴砖墙安装的锻铁卷草墙架壁灯】（零悬空！精确锁死每栋老宅实际前墙 Z 坐标！）
  const wallLanternHalos = [];
  const wallLanternIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1a212e,
    roughness: 0.36,
    metalness: 0.86,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.55 })));
  wetStoneMaterials.push({ mat: wallLanternIronMat, dryRough: 0.42, wetRough: 0.18 });

  const wallLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffb854),
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.08,
  }, 'marble', 2.0, 2.0, { normalStrength: 0.38 })));

  // 锻铁卷草墙架曲线（上鹅颈弯臂 + 下 S 形卷草斜撑 + 螺旋铁花）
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

  // 严格贴合对应老宅前墙表面（backStone 深嵌墙体 0.08m，绝不悬空！）
  [
    { x: -14.4, y: 3.12, z: -3.80 }, // 1 号老宅东段墙面（frontZ = -3.80）
    { x: -7.0,  y: 3.12, z: -3.80 }, // 2 号老宅东段墙面（frontZ = -3.80）
    { x: 0.95,  y: 3.12, z: -3.50 }, // 3 号拱楼东石墩（frontZ = -3.50）
    { x: 13.4,  y: 3.12, z: -3.70 }, // 5 号老宅西段墙面（frontZ = -3.70）
  ].forEach(({ x: wx, y: wy, z: wz }) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    // 嵌入式雕花石墙座 + 铆钉锻铁护盾底板（向 -Z 嵌入实体石墙 0.08m，任意视角 0 悬浮缝！）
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

    // 六棱锥形复古哥特玻璃灯笼 + 6 根铅框铁骨 + 宝塔防雨帽 + 鎏金尖顶
    const cage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.10, 0.36, 6)), wallLanternGlassMat);
    cage.position.set(0, -0.18, 0.48);
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.20, 6)), wallLanternIronMat);
    hood.position.set(0, 0.08, 0.48);
    const hoodFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.034, 0.13, 6)), brassMat);
    hoodFinial.position.set(0, 0.23, 0.48);
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.105, 0.11, 6)), wallLanternIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.set(0, -0.41, 0.48);
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 4)), wallLanternIronMat);
      rib.position.set(Math.cos(a) * 0.14, -0.18, 0.48 + Math.sin(a) * 0.14);
      wg.add(rib);
    }

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: 0xffb854,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hSp = new THREE.Sprite(hMat);
    hSp.position.set(0, -0.18, 0.52);
    hSp.scale.set(1.65, 1.65, 1);
    wg.add(backStone, backPlate, arm, scrollBrace, scrollCurl, cage, hood, hoodFinial, bottomCap, hSp);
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

  // 透过中段石拱洞可见的远方星辰祭广场温暖灯火（落在拱洞纵深出口后方，与雾幕自然融合）
  const distantFestivalLights = [];
  const festColors = [0xf472b6, 0xfbbf24, 0xc084fc, 0xfda4af, 0xfde047];
  for (let i = 0; i < 7; i++) {
    const fMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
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

  // 【精雕黑猫安全构图小景】（坐于南路缘干爽青石墩座 x = 3.65, z = 2.92，严避步行区与画面右缘腰斩！3/4 朝向主角展现完整双耳、翠瞳、红项圈铜铃、前爪与卷尾）
  const catPerch = new THREE.Group();
  catPerch.position.set(3.65, 0, 2.92);
  // 干爽青石雕花踏步墩座（承托躲雨黑猫）
  const perchStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.22, 0.62)), cutStoneArchMat);
  perchStone.position.y = 0.11;
  perchStone.castShadow = true;
  perchStone.receiveShadow = true;
  const perchCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.05, 0.68)), quoinStoneMat);
  perchCap.position.y = 0.23;
  catPerch.add(perchStone, perchCap);
  group.add(catPerch);

  const catGroup = new THREE.Group();
  catGroup.position.set(3.65, 0.255, 2.92);
  catGroup.rotation.y = -0.58; // 优雅 3/4 朝向前左方向望向希尔维亚与镜头，五官与双耳清晰可读

  // 带微妙蓝夜皮毛高光的玄黑猫毛材质（绝不糊成一团死黑！）
  const catMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222938,
    roughness: 0.48,
    metalness: 0.14,
  }));
  const catInnerEarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3644,
    roughness: 0.72,
  }));
  const catEyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }));
  const catPupilMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x05100c }));

  // 1. 优雅坐姿臀腹与挺拔胸背（LatheGeometry 柔和猫咪躯干流线）
  const catTorsoProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.01),
    new THREE.Vector2(0.172, 0.11),
    new THREE.Vector2(0.158, 0.23),
    new THREE.Vector2(0.122, 0.34),
    new THREE.Vector2(0.088, 0.42),
    new THREE.Vector2(0.058, 0.46),
  ];
  const catBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(catTorsoProfile, 16)), catMat);
  catBody.scale.set(0.92, 1.0, 1.14);
  catBody.castShadow = true;

  // 收拢的左右后腿股部曲线
  [-0.105, 0.105].forEach((hx) => {
    const haunch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 12, 10)), catMat);
    haunch.scale.set(0.76, 1.05, 1.25);
    haunch.position.set(hx, 0.115, -0.04);
    catGroup.add(haunch);
  });

  // 笔直并拢的一对优雅前肢与圆润小爪
  [-0.056, 0.056].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.026, 0.31, 10)), catMat);
    leg.position.set(lx, 0.165, 0.125);
    leg.rotation.x = 0.08;
    const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), catMat);
    paw.scale.set(0.95, 0.56, 1.38);
    paw.position.set(lx, 0.022, 0.158);
    catGroup.add(leg, paw);
  });

  // 纤细脖颈 + 复古暗红颈圈与小铜铃
  const catNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.076, 0.12, 12)), catMat);
  catNeck.position.set(0, 0.455, 0.045);
  catNeck.rotation.x = 0.18;
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 16)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7f1d22, roughness: 0.5 })));
  collar.rotation.x = Math.PI * 0.5 + 0.18;
  collar.position.set(0, 0.435, 0.048);
  const collarBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), brassMat);
  collarBell.position.set(0, 0.412, 0.118);

  // 精雕猫咪头颅组（饱满颊部 + 精致小吻鼻 + 尖耳与暖灰耳廓 + 幽绿竖瞳猫眼）
  const catHead = new THREE.Group();
  catHead.position.set(0, 0.545, 0.075);
  const skull = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 14, 12)), catMat);
  skull.scale.set(1.04, 0.94, 1.02);
  const muzzle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 10, 8)), catMat);
  muzzle.scale.set(1.08, 0.78, 1.05);
  muzzle.position.set(0, -0.028, 0.098);
  const nose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 6, 6)), catInnerEarMat);
  nose.position.set(0, -0.012, 0.146);
  catHead.add(skull, muzzle, nose);

  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.125, 6)), catMat);
    earOuter.scale.set(0.88, 1.0, 0.58);
    earOuter.position.set(side * 0.068, 0.118, -0.008);
    earOuter.rotation.set(0.12, side * 0.20, side * -0.22);
    const earInner = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.085, 5)), catInnerEarMat);
    earInner.scale.set(0.85, 1.0, 0.42);
    earInner.position.set(side * 0.068, 0.112, 0.010);
    earInner.rotation.set(0.12, side * 0.20, side * -0.22);

    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), catEyeMat);
    eye.scale.set(1.18, 0.88, 0.58);
    eye.position.set(side * 0.048, 0.012, 0.104);
    const pupil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.006, 0.026, 0.008)), catPupilMat);
    pupil.position.set(side * 0.048, 0.012, 0.118);
    catHead.add(earOuter, earInner, eye, pupil);
  });

  // 优雅 S 形弧卷长尾（CatmullRomCurve3 + TubeGeometry，灵动轻摇）
  const catTailPivot = new THREE.Group();
  catTailPivot.position.set(0, 0.08, -0.145);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.08, 0.05, -0.16),
    new THREE.Vector3(0.18, 0.18, -0.20),
    new THREE.Vector3(0.22, 0.34, -0.10),
    new THREE.Vector3(0.18, 0.44, -0.02),
  ]);
  const catTail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 18, 0.024, 8, false)), catMat);
  catTailPivot.add(catTail);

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
    }));
    const sMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.10, 0.18, 20)), sMat);
    sMesh.rotation.x = -Math.PI * 0.5;
    sMesh.position.set(14.8 + (i % 3) * 0.45, 0.028, -2.75 + Math.floor(i / 3) * 0.35);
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
    market: { x: -18.8, z: 0.4, spawnX: -16.5, spawnZ: 0.4, color: 0xfbbf24 },
    star_festival_plaza: { x: -2.0, z: -2.0, spawnX: -2.0, spawnZ: -0.4, color: 0x7cb8f0 },
    academy_gate: { x: 18.8, z: 0.5, spawnX: 16.5, spawnZ: 0.5, color: 0x38bdf8 },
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

  // 状态变量：交互 #4 瓦斯街灯 3 档照明控制
  const lampModes = [
    { name: '暖金雾夜', mult: 1.0, haloScale: 1.0, bulbColor: 0xfbbf24, leverAngle: 0.0, desc: '黄铜气阀稳在柔和刻度，雨巷重归朦胧温暖的电影夜色。' },
    { name: '高亮探照', mult: 1.65, haloScale: 1.38, bulbColor: 0xfef08a, leverAngle: -0.58, desc: '瓦斯阀门全开！六盏铁艺路灯轰然炽亮，潮湿青石板泛起耀眼金波。' },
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

  // 注册 5 个微交互热点及其干净地面星环提示符（隐藏浮空灰菱形碎片）
  const interactableDefs = [
    {
      id: 'belltower_thirteen',
      label: '旧钟楼深夜十三响',
      prompt: '按 [E] 拉动旧钟楼暗铃铁索 · 敲响深夜十三响',
      x: 9.6,
      z: -1.4,
      radius: 2.35,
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
      radius: 2.25,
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
      x: 2.8,
      z: -1.7,
      radius: 2.15,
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
      x: -13.2,
      z: -1.3,
      radius: 2.15,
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
          intensity: 3.5 + m.mult * 2.2,
          x: -13.2,
          y: 3.6,
          z: -2.4,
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
      radius: 2.15,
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

  // 清除地面标记上方的悬空菱形片，并提取底环材质以便按主角距离渐显（杜绝干青石板上漂浮刺眼橙环！）
  function prepareDiegeticMarker(marker) {
    let ringMesh = null;
    if (!marker || !marker.group || !Array.isArray(marker.group.children)) return null;
    for (let i = 0; i < marker.group.children.length; i++) {
      const ch = marker.group.children[i];
      if (!ch) continue;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.isMesh && ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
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
      opacity: 0.20,
    });
    const ringMesh = prepareDiegeticMarker(marker);
    if (ringMesh) {
      ringMesh.material.uniforms.uOpacity.value = 0.0;
      ringMesh.visible = false;
    }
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
    moonRimLight.intensity = 0.28 + night * 0.68 + dusk * 0.22 + flash * 1.1;

    // 1b. 主角希尔维亚双靴 Contact AO 阴影与湿面水波倒影实时同步
    if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerGroundRig.rig.position.set(env.playerX, 0, env.playerZ);
    }
    playerGroundRig.reflMat.uniforms.uTime.value = elapsed;
    playerGroundRig.reflMat.uniforms.uOpacity.value = 0.20 + Math.min(1, rain) * 0.10;
    playerGroundRig.aoMat.uniforms.uOpacity.value = 0.68 + night * 0.08;

    // 1c. 三层冷青雾景深（Layer 1 / Layer 2）缓动呼吸与拱洞纵深路面更新
    depthMistLayer1.mat.uniforms.uTime.value = elapsed;
    depthMistLayer1.mat.uniforms.uOpacity.value = 0.08 + fog * 0.14 + rain * 0.04;
    depthMistLayer2.mat.uniforms.uTime.value = elapsed;
    depthMistLayer2.mat.uniforms.uOpacity.value = 0.14 + fog * 0.18 + rain * 0.05;
    tunnelFloorMat.uniforms.uTime.value = elapsed;
    tunnelExitMistMat.uniforms.uOpacity.value = 0.54 + fog * 0.22;

    // 2. 地面传送符与微交互提示符律动更新（非传送门交互环按主角距离近距淡入，远离时归零杜绝干砖橙环！）
    const curPx = typeof env.playerX === 'number' ? env.playerX : -1.6;
    const curPz = typeof env.playerZ === 'number' ? env.playerZ : 0.9;
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      fm.marker.update(elapsed);
      if (fm.ringMesh && fm.ringMesh.material && fm.ringMesh.material.uniforms && fm.ringMesh.material.uniforms.uOpacity) {
        const dist = Math.hypot(curPx - fm.x, curPz - fm.z);
        if (fm.isPortal) {
          const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.8) / 3.2, 0.0, 1.0);
          const op = 0.08 + prox * 0.20;
          fm.ringMesh.material.uniforms.uOpacity.value = op;
          fm.ringMesh.visible = true;
        } else {
          const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.4) / 2.2, 0.0, 1.0);
          const op = prox * 0.22;
          fm.ringMesh.material.uniforms.uOpacity.value = op;
          fm.ringMesh.visible = op > 0.008;
        }
      }
    }

    // 3. 瓦斯路灯 3 档调光丝滑插值 + 小范围暖金灯芯柔光 + 墙面灯笼与拱洞六角花丝吊灯摇曳
    const targetLamp = lampModes[lampState.modeIdx];
    lampState.currentMult += (targetLamp.mult - lampState.currentMult) * (1 - Math.exp(-clampDt * 4.5));

    if (lampState.wheelSpin > 0.01) {
      vWheelGroup.rotation.x += lampState.wheelSpin * clampDt * 2.4;
      lampState.wheelSpin = Math.max(0, lampState.wheelSpin - clampDt * 4.5);
    }
    vLeverPivot.rotation.z += (targetLamp.leverAngle - vLeverPivot.rotation.z) * (1 - Math.exp(-clampDt * 8.0));

    const envLightLevel = 0.26 + dusk * 0.72 + night * 1.05 + fog * 0.35;
    for (let i = 0; i < gasLamps.length; i++) {
      const gl = gasLamps[i];
      gl.handle.update(elapsed, env);
      const flk = 0.94 + 0.06 * Math.sin(elapsed * 7.6 + i * 2.1);
      const effMult = lampState.currentMult * flk;
      if (gl.innerPointLight) {
        gl.innerPointLight.intensity = envLightLevel * 2.75 * effMult;
      }
      for (let g = 0; g < gl.innerGlassMats.length; g++) {
        gl.innerGlassMats[g].emissiveIntensity = envLightLevel * 1.95 * effMult;
      }
      for (let h = 0; h < gl.innerHaloMats.length; h++) {
        gl.innerHaloMats[h].opacity = Math.min(0.72, envLightLevel * 0.44 * effMult);
      }
      const fogScale = (1.85 + fog * 0.75) * targetLamp.haloScale;
      gl.outerFogHalo.scale.set(fogScale, fogScale, 1);
      gl.outerFogHaloMat.opacity = Math.min(0.56, (0.20 + fog * 0.22) * envLightLevel * effMult);
    }

    for (let i = 0; i < wallLanternHalos.length; i++) {
      wallLanternHalos[i].opacity = Math.min(0.60, (0.22 + fog * 0.18) * envLightLevel * lampState.currentMult);
    }
    for (let i = 0; i < tunnelSconceHalos.length; i++) {
      const ts = tunnelSconceHalos[i];
      ts.mat.opacity = ts.base * (0.88 + 0.12 * Math.sin(elapsed * 4.2 + ts.phase));
    }

    // 拱顶六角锻铁花丝吊灯随夜风轻摆
    archLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.0)) * (0.035 + wind * 0.06);
    alHaloMat.opacity = 0.34 + 0.14 * Math.sin(elapsed * 3.1) + fog * 0.14;

    // 窗户与温暖旧书店橱窗夜间暖灯联动
    warmWinMat.emissiveIntensity = 0.42 + night * 0.78 + dusk * 0.58 + flash * 0.35;
    coldWinMat.emissiveIntensity = 0.24 + night * 0.52 + flash * 1.0;
    boothGlowMat.emissiveIntensity = (0.58 + night * 0.68 + dusk * 0.46) * (0.70 + lampState.currentMult * 0.30);

    // 4. 远方星辰祭浮空星火轻缓漂浮
    for (let i = 0; i < distantFestivalLights.length; i++) {
      const fl = distantFestivalLights[i];
      fl.sp.position.y = fl.baseY + Math.sin(elapsed * 1.4 + fl.phase) * 0.22;
      fl.fMat.opacity = (0.34 + night * 0.34 + dusk * 0.22) * (0.78 + 0.22 * Math.sin(elapsed * 2.8 + fl.phase));
    }

    // 5. 物理级湿青石水洼反射层 & 创意亮点②（雨洼镜面暗语探测）演出
    const wu = wetGroundOverlay.mat.uniforms;
    wu.uTime.value = elapsed;
    wu.uRain.value = Math.max(0.22, rain);
    wu.uLampBoost.value = lampState.currentMult;
    wu.uNight.value = night;
    wu.uDusk.value = dusk;
    wu.uLightning.value = flash;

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
      puddleCipherLight.intensity = cr * 4.4;
    } else {
      puddleCipherLight.intensity = 0;
    }

    // 6. 旧钟楼彩窗、高空雾带 & 创意亮点①（旧钟楼深夜十三响）演出
    btGothicWin.update(elapsed, env);
    towerMistMat.opacity = 0.10 + fog * 0.20 + night * 0.08;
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
    ropeGlowMat.opacity = 0.24 + 0.14 * Math.sin(elapsed * 3.2) + bellGlow * 0.55;

    if (hourHandPivot && minHandPivot) {
      const tremor = bellState.activeTimer > 0 ? Math.sin(elapsed * 26) * 0.018 : Math.sin(elapsed * 2.2) * 0.006;
      hourHandPivot.rotation.z += (bellState.targetHourZ - hourHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.6)) + tremor * 0.15;
      minHandPivot.rotation.z += (bellState.targetMinZ - minHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.1));
    }

    // 钟室大铜钟微风轻晃 + 深夜十三响剧烈摆荡与钟室内暖光剪影涌动！
    if (greatBellPivot) {
      const swingAmp = 0.025 * (0.4 + wind) + bellGlow * 0.54;
      const swingFreq = bellGlow > 0.02 ? 3.8 : 1.15;
      greatBellPivot.rotation.z = Math.sin(elapsed * swingFreq) * swingAmp;
    }
    if (belfryInnerGlowMat) {
      belfryInnerGlowMat.opacity = 0.38 + night * 0.24 + bellGlow * 0.36;
      belfryInnerGlowMat.color.setHex(bellGlow > 0.1 ? 0x93c5fd : 0xffd082);
    }

    clockFaceMat.emissiveIntensity = 0.88 + night * 0.48 + flash * 1.2 + bellGlow * 1.45;
    clockHaloMat.opacity = 0.24 + night * 0.16 + fog * 0.12 + bellGlow * 0.48;
    const haloSz = 4.0 + bellGlow * 3.6 + fog * 1.2;
    clockHalo.scale.set(haloSz, haloSz, 1);
    belltowerLight.intensity = 2.0 + night * 1.4 + flash * 2.8 + bellGlow * 5.2;

    if (mainStarRing) {
      mainStarRing.rotation.z += clampDt * (0.25 + bellGlow * 2.6);
      const rSc = 1.0 + bellGlow * 0.15;
      mainStarRing.scale.set(rSc, rSc, 1);
    }
    clockRimStarMat.opacity = 0.20 + night * 0.16 + bellGlow * 0.72;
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
