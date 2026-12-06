/**
 * star_festival_plaza.js
 * 《转生千金～到了异世界就要悠闲地生活》Ultra-Detailed HD-2D 3D 场景模块
 * 场景：王都 · 星辰祭夜市广场（第九章《星辰祭》与《三位天才与失控飞舟》终极狂欢夜景）
 *
 * 五阶段只增不减打磨：
 *   1. 精制       — 皇家蓝白星盘广场、前景框景护栏、西夜市/中喷泉/东飞舟高台、远景王都天际线、4 个权威出口
 *   2. 再精细化   — 156 盏纵横交错 InstancedMesh 花灯串、5 张自绘高精 CanvasTexture、蜜糖屋/占星帐/日晷/浮空飞舟精雕构件
 *   3. 高质量化   — 雨天 PBR 石板镜面湿度响应、昼夜/风力/闪电全天候联动、自定义 GLSL 星河喷泉与飞舟魔核光场、3D 物理弹道烟花池
 *   4. 创意化     — 5 个高质感微交互 + 2 项核心创意亮点（祈愿天灯放飞、星辰祭烟花与魔导飞舟试启动）+ 艾诺 & 贝阿特丽丝彩蛋
 *   5. 检查       — 严格 7 盏 PointLight 预算、零共享纹理污染、纯时间轴事件队列无残留定时器、tracker 彻底释放
 */

export const SCENE_META = {
  id: 'star_festival_plaza',
  walkBounds: { minX: -23.5, maxX: 23.5, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.6, fov: 38, lookY: 2.6, minX: -17.5, maxX: 17.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['星辰祭祈愿天灯放飞', '星辰祭烟花与魔导飞舟试启动'],
};

/* ============================================================================
 * 确定性伪随机数与专属高精 CanvasTexture 绘制工坊（全部注册到 tracker）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 安全克隆共享纹理（零 NaN、可选链防空） */
function cloneTexSafe(THREE, tracker, baseTex, rx = 1, ry = 1, isSrgb = null) {
  if (!baseTex || typeof baseTex.clone !== 'function') return null;
  const t = baseTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  const safeRx = Number.isFinite(rx) && rx > 0 ? rx : 1;
  const safeRy = Number.isFinite(ry) && ry > 0 ? ry : 1;
  t.repeat.set(safeRx, safeRy);
  if (isSrgb === true && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
  else if (isSrgb === false && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return tracker.tex(t);
}

/** 安全挂装 PBR 法线/凹凸/粗糙度贴图（全可选链） */
function attachPbr(THREE, tracker, worldTex, params, kind = 'marble', rx = 1, ry = 1, {
  normalStrength = 0.72,
  bumpScale = 0.04,
  useRoughness = true,
} = {}) {
  const pbr = worldTex?.pbrMaps?.(kind);
  const nSrc = pbr?.normalMap ?? worldTex?.normals?.[kind];
  const bSrc = pbr?.bumpMap ?? worldTex?.bumps?.[kind];
  const rSrc = useRoughness ? (pbr?.roughnessMap ?? worldTex?.roughness?.[kind]) : null;
  const nMap = cloneTexSafe(THREE, tracker, nSrc, rx, ry, false);
  const bMap = nMap ? null : cloneTexSafe(THREE, tracker, bSrc, rx, ry, false);
  const rMap = cloneTexSafe(THREE, tracker, rSrc, rx, ry, false);
  const ns = Number.isFinite(normalStrength) ? normalStrength : 0.72;
  if (nMap) {
    params.normalMap = nMap;
    params.normalScale = new THREE.Vector2(ns, ns);
  } else if (bMap) {
    params.bumpMap = bMap;
    params.bumpScale = Number.isFinite(bumpScale) ? bumpScale : 0.04;
  }
  if (rMap && !params.roughnessMap) params.roughnessMap = rMap;
  return params;
}

/** 专属贴图 7：蓝金星纹铜饰浮雕贴图（用于中央星祭喷泉与舞台基座铜饰线带） */
function createStarBronzeReliefTexture(THREE, tracker) {
  const w = 512, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  // 皇家深蓝珐琅底釉
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#102963');
  bg.addColorStop(0.5, '#1658eb');
  bg.addColorStop(1, '#0e2252');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 上下鎏金铜雕线脚边带
  g.fillStyle = '#e6be63';
  g.fillRect(0, 0, w, 12);
  g.fillRect(0, h - 12, w, 12);
  g.fillStyle = '#fef08a';
  g.fillRect(0, 14, w, 3);
  g.fillRect(0, h - 17, w, 3);

  // 连续 4 组八芒星纹与新月卷草铜饰
  for (let i = 0; i < 4; i++) {
    const cx = 64 + i * 128;
    const cy = h * 0.5;
    g.strokeStyle = '#f0ca72';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, 34, 0, Math.PI * 2);
    g.stroke();

    // 鎏金八芒星徽
    g.fillStyle = '#f5d27d';
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = k % 2 === 0 ? 30 : 11;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();

    g.fillStyle = '#bae6fd';
    g.beginPath();
    g.arc(cx, cy, 6.5, 0, Math.PI * 2);
    g.fill();

    // 两侧菱形星钉连接线
    g.strokeStyle = 'rgba(245, 210, 125, 0.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 38, cy);
    g.lineTo(cx + 90, cy);
    g.stroke();
  }
  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 4, ry: 1 });
}

/** 专属贴图 1：皇家蓝白十二星座镀金星盘广场地砖（512×512） */
function createZodiacMosaicTexture(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  // 外圈透明以便优雅嵌入广场石板
  g.clearRect(0, 0, sz, sz);

  // 外缘皇家深蓝大理石底盘
  const bg = g.createRadialGradient(cx, cy, 24, cx, cy, 246);
  bg.addColorStop(0, '#eef4ff');
  bg.addColorStop(0.28, '#dbeafe');
  bg.addColorStop(0.32, '#1e3a8a');
  bg.addColorStop(0.76, '#172554');
  bg.addColorStop(0.92, '#e2e8f0');
  bg.addColorStop(1, '#94a3b8');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, 246, 0, Math.PI * 2);
  g.fill();

  // 十二宫放射镀金分隔与交替星蓝/雪瓷扇区
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    g.fillStyle = i % 2 === 0 ? 'rgba(59,130,246,0.22)' : 'rgba(241,245,249,0.14)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 224, a0, a1);
    g.closePath();
    g.fill();

    // 镀金分隔线
    g.strokeStyle = '#e8c468';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a0) * 86, cy + Math.sin(a0) * 86);
    g.lineTo(cx + Math.cos(a0) * 238, cy + Math.sin(a0) * 238);
    g.stroke();

    // 星座微星徽
    const am = (a0 + a1) * 0.5;
    const sx = cx + Math.cos(am) * 184;
    const sy = cy + Math.sin(am) * 184;
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.arc(sx, sy, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(253,224,71,0.75)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(sx - 11, sy); g.lineTo(sx + 11, sy);
    g.moveTo(sx, sy - 11); g.lineTo(sx, sy + 11);
    g.stroke();
  }

  // 多重同心镀金铜环与刻度齿
  [242, 224, 148, 86].forEach((r, idx) => {
    g.strokeStyle = idx % 2 === 0 ? '#f0c975' : '#cbd5e1';
    g.lineWidth = idx === 0 ? 7 : 4;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });

  // 中心八角星辰罗盘
  g.fillStyle = '#f5d27d';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 82 : 28;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 3;
  g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}


/** 专属贴图 3：紫蓝星空占星尖顶帐篷丝绒星纹帷幔（512×512） */
function createAstroTentTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const rng = makeRng(202609);

  // 靛蓝到紫罗兰丝绒条纹
  const stripes = 8;
  const sw = sz / stripes;
  for (let i = 0; i < stripes; i++) {
    const gr = g.createLinearGradient(0, 0, 0, sz);
    if (i % 2 === 0) {
      gr.addColorStop(0, '#1e1b4b');
      gr.addColorStop(0.55, '#312e81');
      gr.addColorStop(1, '#1e1b4b');
    } else {
      gr.addColorStop(0, '#2e1065');
      gr.addColorStop(0.55, '#4c1d95');
      gr.addColorStop(1, '#26124d');
    }
    g.fillStyle = gr;
    g.fillRect(i * sw, 0, sw + 1, sz);
    // 鎏金竖滚边
    g.fillStyle = 'rgba(245, 208, 114, 0.72)';
    g.fillRect(i * sw, 0, 3, sz);
  }

  // 星河散点与金色星座折线
  for (let i = 0; i < 140; i++) {
    const x = rng() * sz;
    const y = 36 + rng() * (sz - 120);
    const r = 1.2 + rng() * 2.4;
    g.fillStyle = rng() > 0.35 ? 'rgba(254,240,138,0.88)' : 'rgba(186,230,253,0.85)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < stripes; i++) {
    const cx = i * sw + sw * 0.5;
    const cy = sz * 0.56;
    // 新月纹章
    g.fillStyle = '#facc15';
    g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = i % 2 === 0 ? '#312e81' : '#4c1d95';
    g.beginPath(); g.arc(cx + 6, cy - 3, 13, 0, Math.PI * 2); g.fill();
    // 上方小北极星
    g.strokeStyle = '#fde68a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - 10, cy - 48); g.lineTo(cx + 10, cy - 48);
    g.moveTo(cx, cy - 58); g.lineTo(cx, cy - 38);
    g.stroke();
  }

  // 底部华丽鎏金波浪流苏穗带
  g.fillStyle = '#eab308';
  g.fillRect(0, sz - 42, sz, 10);
  g.fillStyle = '#fef08a';
  for (let x = 8; x < sz; x += 16) {
    g.fillRect(x, sz - 32, 4, 28);
  }

  return finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 });
}


/** 专属贴图 5：浮空魔导飞舟雪瓷深蓝镶金船体漆饰（512×256） */
function createAirshipHullTexture(THREE, tracker) {
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  // 上层雪瓷白漆面 + 下层皇家深蓝龙骨漆面
  g.fillStyle = '#f1f5f9';
  g.fillRect(0, 0, w, h * 0.48);
  const lowGrad = g.createLinearGradient(0, h * 0.48, 0, h);
  lowGrad.addColorStop(0, '#1d4ed8');
  lowGrad.addColorStop(0.55, '#1e3a8a');
  lowGrad.addColorStop(1, '#0f172a');
  g.fillStyle = lowGrad;
  g.fillRect(0, h * 0.48, w, h * 0.52);

  // 鎏金雕花腰线带
  g.fillStyle = '#e5bc63';
  g.fillRect(0, h * 0.44, w, 14);
  g.fillStyle = '#fef08a';
  g.fillRect(0, h * 0.44 + 4, w, 4);
  g.fillStyle = '#d4a64a';
  g.fillRect(0, 10, w, 8);

  // 一排发光蓝晶舷窗与黄铜窗圈
  for (let i = 0; i < 7; i++) {
    const px = 56 + i * 66;
    const py = h * 0.25;
    g.fillStyle = '#b48a3a';
    g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.fill();
    const wg = g.createRadialGradient(px, py, 2, px, py, 12);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.55, '#7dd3fc');
    wg.addColorStop(1, '#0284c7');
    g.fillStyle = wg;
    g.beginPath(); g.arc(px, py, 12, 0, Math.PI * 2); g.fill();
  }

  // 船腹星翼魔导纹章线
  g.strokeStyle = 'rgba(125,211,252,0.75)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(40, h * 0.72);
  g.quadraticCurveTo(w * 0.5, h * 0.62, w - 40, h * 0.72);
  g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 6：烟花星芒柔光粒子（64×64） */
function createSparkSpriteTexture(THREE, tracker) {
  const sz = 64, cx = 32, cy = 32;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(cx, cy, 1, cx, cy, 30);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(255,255,255,0.92)');
  rad.addColorStop(0.62, 'rgba(255,255,255,0.28)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, sz, sz);
  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 8：精细竹骨星纹花灯丝绸贴图 + 暖烛芯自发光贴图（256×256） */
function createFestivalLanternTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, emissiveMap: null };
  }
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  // 上下暗端立体渐变 + 中腹明亮暖纸质感
  const vGrad = g.createLinearGradient(0, 0, 0, sz);
  vGrad.addColorStop(0.0, '#4a2b18');
  vGrad.addColorStop(0.14, '#b88a56');
  vGrad.addColorStop(0.35, '#fff4da');
  vGrad.addColorStop(0.56, '#fffdf5');
  vGrad.addColorStop(0.82, '#d4a36a');
  vGrad.addColorStop(1.0, '#4a2b18');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, sz, sz);

  // 12 根细腻竹骨竖棱与暗金描边
  const ribs = 12;
  for (let i = 0; i < ribs; i++) {
    const rx = (i / ribs) * sz;
    g.fillStyle = 'rgba(72, 38, 16, 0.42)';
    g.fillRect(rx, 0, 2.2, sz);
    g.fillStyle = 'rgba(255, 245, 210, 0.25)';
    g.fillRect(rx + 2.2, 0, 1.4, sz);
  }

  // 水平细竹箍与中腰鎏金星辰花纹带
  [36, 92, 164, 220].forEach((hy) => {
    g.fillStyle = 'rgba(92, 52, 22, 0.30)';
    g.fillRect(0, hy, sz, 2);
  });
  g.strokeStyle = 'rgba(232, 184, 72, 0.65)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, 96); g.lineTo(sz, 96);
  g.moveTo(0, 160); g.lineTo(sz, 160);
  g.stroke();

  // 腰间精致八芒小星纹（丝绸描金）
  for (let i = 0; i < 6; i++) {
    const sx = (i + 0.5) * (sz / 6);
    const sy = 128;
    g.fillStyle = 'rgba(255, 226, 130, 0.82)';
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rad = k % 2 === 0 ? 11 : 3.8;
      const px = sx + Math.cos(a) * rad;
      const py = sy + Math.sin(a) * rad;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }

  // 暖烛芯径向自发光贴图（中部通透明亮、竹骨遮光、上下端渐暗）
  const ce = document.createElement('canvas');
  ce.width = sz; ce.height = sz;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#080503';
  ge.fillRect(0, 0, sz, sz);
  const emGrad = ge.createLinearGradient(0, 0, 0, sz);
  emGrad.addColorStop(0.0, '#000000');
  emGrad.addColorStop(0.18, '#3b240e');
  emGrad.addColorStop(0.45, '#ffdf9e');
  emGrad.addColorStop(0.58, '#fff7dc');
  emGrad.addColorStop(0.80, '#6e4219');
  emGrad.addColorStop(1.0, '#000000');
  ge.fillStyle = emGrad;
  ge.fillRect(0, 0, sz, sz);
  for (let i = 0; i < ribs; i++) {
    ge.fillStyle = 'rgba(18, 10, 4, 0.72)';
    ge.fillRect((i / ribs) * sz, 0, 3.0, sz);
  }

  return {
    map: finalizeCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 }),
    emissiveMap: finalizeCanvasTex(THREE, tracker, ce, { repeat: true, rx: 1, ry: 1 }),
  };
}

/** 专属贴图 9：蓝金星月塔罗牌高精牌面（256×384，3 张独立星象大阿卡纳） */
function createTarotCardTexture(THREE, tracker, variant = 0) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 256, h = 384;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  // 深皇家蓝/靛紫丝绒牌底
  const palettes = [
    ['#0c1a47', '#1658eb', '#091233'],
    ['#1e1145', '#4338ca', '#110a2b'],
    ['#0b2244', '#1d4ed8', '#081730'],
  ];
  const pal = palettes[variant % palettes.length];
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(0.5, pal[1]);
  bg.addColorStop(1, pal[2]);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 鎏金外框、内切角线框与四角星饰
  g.strokeStyle = '#f0cc74';
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#fef3c7';
  g.lineWidth = 2;
  g.strokeRect(22, 22, w - 44, h - 44);
  g.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  g.lineWidth = 1.5;
  g.strokeRect(30, 30, w - 60, h - 60);

  // 顶部拱券弧线与罗马数字标题
  const numerals = ['XVII', 'XVIII', 'XIX'];
  g.fillStyle = '#fef08a';
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(numerals[variant % 3], w * 0.5, 56);

  // 细碎星尘点缀
  const cardRng = makeRng(8840 + variant * 137);
  for (let i = 0; i < 36; i++) {
    const sx = 38 + cardRng() * (w - 76);
    const sy = 76 + cardRng() * (h - 152);
    const sr = 1.2 + cardRng() * 2.2;
    g.fillStyle = cardRng() > 0.4 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(186, 230, 253, 0.82)';
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }

  // 中央主题星象徽纹
  const cx = w * 0.5, cy = h * 0.50;
  g.strokeStyle = '#f0cc74';
  g.lineWidth = 2.8;
  g.beginPath(); g.arc(cx, cy, 68, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  g.lineWidth = 1.6;
  g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.stroke();

  if (variant % 3 === 0) {
    // XVII 星辰：八芒北极金星 + 冰蓝星芯
    g.fillStyle = '#fde68a';
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI * 0.5;
      const rad = k % 2 === 0 ? 52 : 16;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#e0f2fe';
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
  } else if (variant % 3 === 1) {
    // XVIII 新月：鎏金弯月 + 双伴星
    g.fillStyle = '#fde68a';
    g.beginPath(); g.arc(cx - 4, cy, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = pal[1];
    g.beginPath(); g.arc(cx + 14, cy - 8, 36, 0, Math.PI * 2); g.fill();
    [[cx + 22, cy - 12, 11], [cx + 28, cy + 20, 7]].forEach(([sx, sy, sr]) => {
      g.fillStyle = '#e0f2fe';
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const r = k % 2 === 0 ? sr : sr * 0.35;
        const px = sx + Math.cos(a) * r, py = sy + Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    });
  } else {
    // XIX 翼辉星轮：双翼星环与太阳光芒
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.strokeStyle = '#f5d07a';
      g.lineWidth = k % 2 === 0 ? 3 : 1.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      g.lineTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50);
      g.stroke();
    }
    g.fillStyle = '#fef08a';
    g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1e3a8a';
    g.lineWidth = 2.5;
    g.stroke();
  }

  // 底部牌名铭带
  g.fillStyle = 'rgba(15, 23, 42, 0.72)';
  g.fillRect(42, h - 78, w - 84, 34);
  g.strokeStyle = '#e6be63';
  g.lineWidth = 1.6;
  g.strokeRect(42, h - 78, w - 84, 34);
  const titles = ['THE STAR', 'THE MOON', 'THE SUN'];
  g.fillStyle = '#fef9c3';
  g.font = 'bold 17px Georgia, serif';
  g.fillText(titles[variant % 3], w * 0.5, h - 61);

  return finalizeCanvasTex(THREE, tracker, c);
}

/** 专属贴图 10：雪瓷蓝金星纹丝绸桌布（512×256，用于祈愿天灯制作桌） */
function createLanternDeskClothTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  // 象牙雪瓷丝绸织底
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f5f0e2');
  bg.addColorStop(0.5, '#fbf8ef');
  bg.addColorStop(1, '#efe7d4');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 精致暗纹菱格提花
  g.strokeStyle = 'rgba(212, 175, 92, 0.16)';
  g.lineWidth = 1.2;
  for (let x = -h; x < w + h; x += 28) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke();
    g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke();
  }

  // 四周皇家深蓝丝带饰边 + 双线金丝刺绣
  g.strokeStyle = '#1658eb';
  g.lineWidth = 18;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = '#e6be63';
  g.lineWidth = 3.5;
  g.strokeRect(26, 26, w - 52, h - 52);
  g.strokeStyle = '#fef08a';
  g.lineWidth = 1.6;
  g.strokeRect(6, 6, w - 12, h - 12);

  // 边缘刺绣金色小星点与中央星纹团花
  for (let i = 0; i < 12; i++) {
    const sx = 46 + i * ((w - 92) / 11);
    [14, h - 14].forEach((sy) => {
      g.fillStyle = '#fde68a';
      g.beginPath(); g.arc(sx, sy, 3.2, 0, Math.PI * 2); g.fill();
    });
  }
  const cx = w * 0.5, cy = h * 0.5;
  g.strokeStyle = 'rgba(22, 88, 235, 0.28)';
  g.lineWidth = 2.4;
  g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(212, 168, 72, 0.45)';
  g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.stroke();

  return finalizeCanvasTex(THREE, tracker, c);
}

/* ============================================================================
 * 场景构建主入口
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(99173);

  // 纯帧内调度事件队列（彻底杜绝野生 setTimeout 跨场景残留！）
  const scheduledEvents = [];
  let sceneElapsed = 0;
  function scheduleIn(delaySec, fn) {
    scheduledEvents.push({ at: sceneElapsed + delaySec, fn });
  }

  // PBR 动态材质收集器（供雨天湿润反光与昼夜响应实时更新）
  const wetSurfaces = [];
  const dynamicMarkers = [];
  const lamps = [];
  const flags = [];
  const trees = [];

  /* --------------------------------------------------------------------------
   * 纹理克隆（独立 repeat + 安全可选链 PBR 法线/粗糙度，不污染共享 worldTex 缓存）与专属贴图生成
   * -------------------------------------------------------------------------- */
  const cobbleSrc = worldTex?.wetCobble?.() || {};
  const cobbleMap = cloneTexSafe(THREE, tracker, cobbleSrc?.map, 16, 6, true);
  const cobbleRough = cloneTexSafe(THREE, tracker, cobbleSrc?.roughnessMap, 16, 6, false);
  const carpetTex = cloneTexSafe(THREE, tracker, worldTex?.royalCarpet?.('#881337', '#f0c975'), 5.5, 1.15, true);
  const porcelainStoneTex = cloneTexSafe(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 3, 1.5, true);
  const darkStoneTex = cloneTexSafe(THREE, tracker, worldTex?.stoneWall?.('dark'), 4, 2, true);
  const halfTimberTex = cloneTexSafe(THREE, tracker, worldTex?.halfTimberWall?.('#e7dfd0', '#38271f'), 2, 2, true);
  const slateTex = cloneTexSafe(THREE, tracker, worldTex?.slateRoof?.('#1d305c'), 3, 2, true);
  const warmWoodTex = cloneTexSafe(THREE, tracker, worldTex?.woodPlanks?.('warm')?.map, 2, 1, true);

  const zodiacTex = createZodiacMosaicTexture(THREE, tracker);
  const astroTentTex = createAstroTentTexture(THREE, tracker);
  const airshipHullTex = createAirshipHullTexture(THREE, tracker);
  const sparkTex = createSparkSpriteTexture(THREE, tracker);
  const starBronzeTex = createStarBronzeReliefTexture(THREE, tracker);

  const archHeraldicBanners = [];
  const hangingSignEntries = [];
  function configureFestivalSignMat(plaque, baseEmissive = 0.14) {
    const mat = plaque?.plateMesh?.material;
    if (!mat) return null;
    if (mat.color) mat.color.setHex(0xf4f5f8);
    mat.roughness = 0.54;
    mat.metalness = 0.08;
    const tex = plaque.artTex || mat.map || null;
    if (tex) {
      mat.emissiveMap = tex;
      mat.emissive = new THREE.Color(0xffe5b8);
      mat.emissiveIntensity = Math.min(0.18, baseEmissive);
    }
    return mat;
  }

  // 复用共享基础材质（全量安全 PBR 法线增强）
  const whiteMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6eef9,
    map: porcelainStoneTex,
    roughness: 0.52,
    metalness: 0.08,
  }, 'marble', 3, 1.5, { normalStrength: 0.55 })));
  wetSurfaces.push({ mat: whiteMarbleMat, dryRough: 0.52, wetRough: 0.18, dryMetal: 0.08, wetMetal: 0.24 });

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xf1f6fd,
    roughness: 0.44,
    metalness: 0.08,
  }, 'marble', 2, 2, { normalStrength: 0.45 })));
  wetSurfaces.push({ mat: carvedMarbleMat, dryRough: 0.44, wetRough: 0.16, dryMetal: 0.08, wetMetal: 0.24 });

  const starBronzeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: starBronzeTex,
    roughness: 0.34,
    metalness: 0.68,
    emissive: new THREE.Color(0x1658eb),
    emissiveIntensity: 0.14,
  }, 'ashlar', 4, 1, { normalStrength: 0.58, useRoughness: false })));

  const royalBlueEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.42,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xe6be63,
    roughness: 0.28,
    metalness: 0.86,
  }, 'marble', 2, 2, { normalStrength: 0.22, useRoughness: false })));
  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1d2536,
    roughness: 0.4,
    metalness: 0.84,
  }, 'ashlar', 2, 2, { normalStrength: 0.48 })));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8f5b38,
    map: warmWoodTex,
    roughness: 0.72,
    metalness: 0.05,
  }, 'walnut', 2, 1, { normalStrength: 0.72 })));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4b2e1e,
    roughness: 0.78,
  }, 'walnut', 2, 2, { normalStrength: 0.75 })));
  const navyVelvetMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1e2e62,
    roughness: 0.84,
    metalness: 0.06,
  }, 'tapestry', 2, 2, { normalStrength: 0.42 })));
  const crimsonFabricMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9f1239,
    roughness: 0.8,
  }, 'tapestry', 2, 2, { normalStrength: 0.42 })));
  const recessShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.94,
    metalness: 0.04,
  }));

  /* ==========================================================================
   * 阶段 1：精制 — 皇家蓝白星盘广场、礼宾红毯、东西门坊、大理石宝瓶栏杆与哥特商楼天际线
   * ========================================================================== */

  // 1.1 广场主地面（含全套 cobble PBR 法线与雨天反光响应）
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xcbd8ec,
    map: cobbleMap,
    roughnessMap: cobbleRough,
    roughness: 0.68,
    metalness: 0.12,
  }, 'cobble', 16, 6, { normalStrength: 0.95, useRoughness: false })));
  wetSurfaces.push({ mat: groundMat, dryRough: 0.68, wetRough: 0.16, dryMetal: 0.12, wetMetal: 0.36 });

  const ground = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(66, 28)), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -2.5);
  ground.receiveShadow = true;
  group.add(ground);

  // 1.2 中央巨型十二星座镀金星盘广场嵌饰
  const zodiacMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: zodiacTex,
    transparent: true,
    roughness: 0.42,
    metalness: 0.25,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.16,
  }));
  wetSurfaces.push({ mat: zodiacMat, dryRough: 0.42, wetRough: 0.12, dryMetal: 0.25, wetMetal: 0.42 });
  const zodiacDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(5.6, 48)), zodiacMat);
  zodiacDisc.rotation.x = -Math.PI * 0.5;
  zodiacDisc.position.set(0.4, 0.018, -1.6);
  zodiacDisc.receiveShadow = true;
  group.add(zodiacDisc);

  // 星盘外缘镀金铜环立体嵌条
  const zodiacBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(5.55, 0.075, 10, 64)), brassMat);
  zodiacBrassRim.rotation.x = Math.PI * 0.5;
  zodiacBrassRim.position.set(0.4, 0.03, -1.6);
  group.add(zodiacBrassRim);

  // 1.3 东西通衢白石镶边（在中央星盘 x ∈ [-5.6, +6.4] 完整断开，360° 保护皇家蓝星盘与镀金铜环！）
  const westCurbGeo = tracker.geo(new THREE.BoxGeometry(20.4, 0.08, 0.32));
  const eastCurbGeo = tracker.geo(new THREE.BoxGeometry(19.6, 0.08, 0.32));
  const curbEndCapGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.20, 0.11, 14));
  [-2.95, 3.25].forEach((cz) => {
    const curbW = new THREE.Mesh(westCurbGeo, whiteMarbleMat);
    curbW.position.set(-15.8, 0.04, cz);
    curbW.receiveShadow = true;
    const curbE = new THREE.Mesh(eastCurbGeo, whiteMarbleMat);
    curbE.position.set(16.2, 0.04, cz);
    curbE.receiveShadow = true;
    const capW = new THREE.Mesh(curbEndCapGeo, carvedMarbleMat);
    capW.position.set(-5.6, 0.055, cz);
    const capE = new THREE.Mesh(curbEndCapGeo, carvedMarbleMat);
    capE.position.set(6.4, 0.055, cz);
    group.add(curbW, curbE, capW, capE);
  });

  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const carpetMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(12.2, 2.35)), carpetMat);
  carpetMesh.rotation.x = -Math.PI * 0.5;
  carpetMesh.position.set(17.8, 0.022, -1.3);
  carpetMesh.receiveShadow = true;
  group.add(carpetMesh);

  // 红毯两侧镀金礼柱与垂坠绯红绒绳
  const stanchionGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.92, 8));
  const stanchionBallGeo = tracker.geo(new THREE.SphereGeometry(0.075, 8, 8));
  for (let i = 0; i < 4; i++) {
    const sx = 14.2 + i * 2.55;
    [-2.48, -0.12].forEach((sz) => {
      const post = new THREE.Mesh(stanchionGeo, brassMat);
      post.position.set(sx, 0.46, sz);
      const ball = new THREE.Mesh(stanchionBallGeo, brassMat);
      ball.position.set(sx, 0.96, sz);
      group.add(post, ball);
    });
  }

  // 1.4 东西双侧节庆哥特石拱门坊（隅石墩柱 + 立体石拱券 + 拱心石 + GPT 织锦纹章挂旗）
  function buildFestivalArch(xPos, bannerSpec, accentColor, phaseOffset) {
    const arch = new THREE.Group();
    arch.position.set(xPos, 0, 0.1);
    const pillarGeo = tracker.geo(new THREE.BoxGeometry(0.92, 6.2, 1.0));
    const capGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.36, 1.32));
    const baseGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.62, 1.36));
    [-2.8, 2.8].forEach((pz) => {
      const p = new THREE.Mesh(pillarGeo, whiteMarbleMat);
      p.position.set(0, 3.1, pz);
      p.castShadow = true;
      const b = new THREE.Mesh(baseGeo, carvedMarbleMat);
      b.position.set(0, 0.31, pz);
      const bGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.09, 1.4)), brassMat);
      bGold.position.set(0, 0.66, pz);
      // 柱身交替石隅石
      for (let q = 0; q < 7; q++) {
        const qu = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(q % 2 === 0 ? 1.04 : 0.98, 0.42, 1.12)), carvedMarbleMat);
        qu.position.set(0, 1.15 + q * 0.72, pz);
        arch.add(qu);
      }
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(0, 6.3, pz);
      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), tracker.mat(new THREE.MeshBasicMaterial({ color: accentColor })));
      finial.position.set(0, 6.82, pz);
      // 高耸锻铁花灯承缆柱顶（实锚东西两翼头顶花灯缆绳，绝无悬空断线）
      const mastStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 1.32, 8)), darkIronMat);
      mastStem.position.set(0, 7.28, pz);
      const mastOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10, 10, 8)), brassMat);
      mastOrb.position.set(0, 7.92, pz);
      arch.add(p, b, bGold, cap, finial, mastStem, mastOrb);
    });
    // 门坊顶梁、立体石拱券、鎏金拱心石与 GPT 织锦纹章主挂旗（精确匹配原图纵横比、零拉伸）
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.56, 6.7)), whiteMarbleMat);
    beam.position.set(0, 6.02, 0);
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.2, 7.1)), brassMat);
    topBar.position.set(0, 6.4, 0);
    const archCurve = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.38, 0.22, 8, 24, Math.PI)), carvedMarbleMat);
    archCurve.rotation.y = Math.PI * 0.5;
    archCurve.position.set(0, 3.55, 0);
    const archKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.58, 0.46)), brassMat);
    archKey.position.set(0, 5.95, 0);
    arch.add(beam, topBar, archCurve, archKey);

    if (typeof H.createHeraldicBannerMesh === 'function') {
      const archBanner = H.createHeraldicBannerMesh(tracker, {
        textureKey: bannerSpec.key,
        width: bannerSpec.w,
        height: bannerSpec.h,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.05,
        withRod: true,
        withFringe: true,
        withBrackets: true,
        goldColor: 0xe6be63,
        anchor: 'top',
      });
      if (archBanner.clothMat && archBanner.artTex) {
        archBanner.clothMat.emissiveMap = archBanner.artTex;
        archBanner.clothMat.emissive = new THREE.Color(0xffe7c2);
        archBanner.clothMat.emissiveIntensity = 0.14;
      }
      archBanner.rotation.y = xPos < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      archBanner.position.set(xPos < 0 ? 0.44 : -0.44, 6.02, 0);
      arch.add(archBanner);
      archHeraldicBanners.push({ banner: archBanner, phase: phaseOffset });
    }
    group.add(arch);
  }
  // 西拱坊：王都皇家纹章主旗 (1:1 零拉伸) | 东拱坊：圣阿斯拉星穹主旗 (2:3 零拉伸)
  buildFestivalArch(-22.8, { key: 'crest_royal_capital', w: 1.32, h: 1.34 }, 0xfbbf24, 0.4);
  buildFestivalArch(22.8, { key: 'banner_asra_grand', w: 0.96, h: 1.44 }, 0x38bdf8, 2.1);

  // 1.5 【大理石宝瓶栏杆】（LatheGeometry 古典车制大理石宝瓶柱 + 多阶扶手线脚 + 蓝金星徽方墩）
  const vaseBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.092, 0.07),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.048, 0.17),
    new THREE.Vector2(0.104, 0.30),
    new THREE.Vector2(0.112, 0.38),
    new THREE.Vector2(0.086, 0.48),
    new THREE.Vector2(0.046, 0.56),
    new THREE.Vector2(0.074, 0.63),
    new THREE.Vector2(0.084, 0.68),
  ], 14));

  function buildMarbleVaseBalustrade(parent, { x0, x1, yBase = 0, z = 3.85, step = 0.52 }) {
    const len = Math.max(0.6, x1 - x0);
    const midX = (x0 + x1) * 0.5;
    // 多阶底座线脚 + 顶扶手线脚
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.34)), whiteMarbleMat);
    basePlinth.position.set(midX, yBase + 0.08, z);
    const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.28)), carvedMarbleMat);
    baseBead.position.set(midX, yBase + 0.18, z);
    const railUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.24)), carvedMarbleMat);
    railUnder.position.set(midX, yBase + 0.86, z);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.08, 0.11, 0.34)), carvedMarbleMat);
    railTop.position.set(midX, yBase + 0.94, z);
    parent.add(basePlinth, baseBead, railUnder, railTop);

    // InstancedMesh 批量排布光滑车制大理石宝瓶柱
    const cnt = Math.max(2, Math.floor((len - 0.5) / step));
    const inst = new THREE.InstancedMesh(vaseBalusterGeo, carvedMarbleMat, cnt);
    const bDummy = new THREE.Object3D();
    for (let i = 0; i < cnt; i++) {
      const bx = (x0 + 0.32) + (cnt > 1 ? (i / (cnt - 1)) * (len - 0.64) : (len - 0.64) * 0.5);
      bDummy.position.set(bx, yBase + 0.19, z);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.setScalar(1);
      bDummy.updateMatrix();
      inst.setMatrixAt(i, bDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);

    // 两端雕花大理石望柱（带蓝金星徽与鎏金宝珠顶）
    [x0, x1].forEach((px) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.04, 0.42)), whiteMarbleMat);
      pier.position.set(px, yBase + 0.52, z);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.12, 0.5)), carvedMarbleMat);
      pCap.position.set(px, yBase + 1.08, z);
      const pMedallion = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), brassMat);
      pMedallion.scale.set(0.9, 0.9, 0.35);
      pMedallion.position.set(px, yBase + 0.56, z + 0.22);
      const pFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12, 10, 8)), brassMat);
      pFinial.position.set(px, yBase + 1.24, z);
      parent.add(pier, pCap, pMedallion, pFinial);
    });
  }

  const fgSections = [[-21.5, -13.5], [14.0, 21.8]];
  fgSections.forEach(([x0, x1]) => {
    buildMarbleVaseBalustrade(group, { x0, x1, yBase: 0, z: 3.85, step: 0.48 });
  });

  // 前景雪瓷大理石雕花槽（白石台座 + 皇家蓝金镶板 + 雕花石压顶，彻底告别漆黑铁箱）
  const flowerBoxPositions = [-17.5, -11.2, -2.5, 4.8, 11.4, 18.2];
  const flowerMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.5,
  }));
  const flowerMatGold = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.5,
  }));
  const bushLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x164e3f, roughness: 0.82 }));
  const troughPlinthGeo = tracker.geo(new THREE.BoxGeometry(1.66, 0.10, 0.72));
  const troughBodyGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.36, 0.62));
  const troughCopingGeo = tracker.geo(new THREE.BoxGeometry(1.68, 0.085, 0.74));
  const troughTrimGeo = tracker.geo(new THREE.BoxGeometry(1.62, 0.032, 0.68));
  const troughRecessGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 0.03));
  const troughGoldFrameGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.27, 0.02));
  const soilBedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a1f1a, roughness: 0.94 }));
  const troughSoilGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.04, 0.50));
  flowerBoxPositions.forEach((fx, idx) => {
    const fg = new THREE.Group();
    fg.name = `fg_marble_planter_${idx}`;
    fg.userData.isFgPlanter = true;
    fg.position.set(fx, 0, idx % 2 === 0 ? 4.05 : 4.25);

    const plinth = new THREE.Mesh(troughPlinthGeo, carvedMarbleMat);
    plinth.position.y = 0.05;
    plinth.receiveShadow = true;
    const box = new THREE.Mesh(troughBodyGeo, whiteMarbleMat);
    box.position.y = 0.28;
    box.castShadow = true;
    box.receiveShadow = true;
    const coping = new THREE.Mesh(troughCopingGeo, carvedMarbleMat);
    coping.position.y = 0.49;
    coping.castShadow = true;
    const trim = new THREE.Mesh(troughTrimGeo, brassMat);
    trim.position.y = 0.445;
    const soil = new THREE.Mesh(troughSoilGeo, soilBedMat);
    soil.position.y = 0.525;

    // 前后双面皇家蓝金线脚凹饰板
    [-1, 1].forEach((sz) => {
      const gf = new THREE.Mesh(troughGoldFrameGeo, brassMat);
      gf.position.set(0, 0.28, sz * 0.312);
      const bp = new THREE.Mesh(troughRecessGeo, royalBlueEnamelMat);
      bp.position.set(0, 0.28, sz * 0.318);
      fg.add(gf, bp);
    });

    // 基础兜底花丛（启用 near 增强层时自动可逆替换为多层手绘花丛与垂藤）
    const foliage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.32, 0.46)), bushLeafMat);
    foliage.position.y = 0.58;
    fg.add(plinth, box, coping, trim, soil, foliage);
    for (let k = 0; k < 5; k++) {
      const fl = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)),
        (k + idx) % 2 === 0 ? flowerMatBlue : flowerMatGold
      );
      fl.position.set(-0.5 + k * 0.25, 0.78 + (k % 2) * 0.08, (k % 2 - 0.5) * 0.16);
      fg.add(fl);
    }
    group.add(fg);
  });

  // 广场边缘观赏树（红枫与冰蓝枫各外移 ~1.2m 避让糖摊与路灯，全员落座八角雪瓷大理石树池！）
  const treePlanterBaseGeo = tracker.geo(new THREE.CylinderGeometry(1.06, 1.18, 0.14, 8));
  const treePlanterWallGeo = tracker.geo(new THREE.CylinderGeometry(0.98, 1.04, 0.32, 8));
  const treePlanterCopingGeo = tracker.geo(new THREE.TorusGeometry(0.98, 0.072, 8, 8));
  const treePlanterGoldGeo = tracker.geo(new THREE.TorusGeometry(1.03, 0.022, 6, 8));
  const treePlanterSoilGeo = tracker.geo(new THREE.CircleGeometry(0.92, 8));
  [
    { x: -20.4, z: -6.8, style: 'mapleBlue', scale: 1.08, seed: 11 },
    { x: -6.8,  z: -7.8, style: 'mapleRed',  scale: 0.96, seed: 23 },
    { x: 7.6,   z: -7.6, style: 'mapleBlue', scale: 1.05, seed: 37 },
    { x: 20.6,  z: -6.8, style: 'cherry',    scale: 1.02, seed: 51 },
  ].forEach((td) => {
    const planter = new THREE.Group();
    planter.position.set(td.x, 0, td.z);
    const pBase = new THREE.Mesh(treePlanterBaseGeo, carvedMarbleMat);
    pBase.position.y = 0.07;
    pBase.receiveShadow = true;
    const pWall = new THREE.Mesh(treePlanterWallGeo, whiteMarbleMat);
    pWall.position.y = 0.28;
    pWall.castShadow = true;
    pWall.receiveShadow = true;
    const pCoping = new THREE.Mesh(treePlanterCopingGeo, carvedMarbleMat);
    pCoping.rotation.x = Math.PI * 0.5;
    pCoping.rotation.z = Math.PI / 8;
    pCoping.position.y = 0.45;
    const pGold = new THREE.Mesh(treePlanterGoldGeo, brassMat);
    pGold.rotation.x = Math.PI * 0.5;
    pGold.rotation.z = Math.PI / 8;
    pGold.position.y = 0.36;
    const pSoil = new THREE.Mesh(treePlanterSoilGeo, soilBedMat);
    pSoil.rotation.x = -Math.PI * 0.5;
    pSoil.rotation.z = Math.PI / 8;
    pSoil.position.y = 0.41;
    planter.add(pBase, pWall, pCoping, pGold, pSoil);
    group.add(planter);

    const tr = H.createStylizedTree(tracker, { style: td.style, scale: td.scale, seed: td.seed });
    tr.group.position.set(td.x, 0.26, td.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 1.6 广场北缘王都古石露台大理石宝瓶栏杆 + 石雕盲拱浮雕 + 四周精雕哥特商楼/礼堂立面
  const darkStoneWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x9aa8bf,
    map: darkStoneTex,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 4, 2, { normalStrength: 0.85 })));
  wetSurfaces.push({ mat: darkStoneWallMat, dryRough: 0.72, wetRough: 0.24, dryMetal: 0.08, wetMetal: 0.22 });
  const northRetainingWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.45, 0.72)), darkStoneWallMat);
  northRetainingWall.position.set(0, 0.725, -9.5);
  northRetainingWall.receiveShadow = true;
  const northWallPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.24, 0.92)), carvedMarbleMat);
  northWallPlinth.position.set(0, 0.12, -9.48);
  const northWallCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.4, 0.18, 0.96)), carvedMarbleMat);
  northWallCoping.position.set(0, 1.54, -9.5);
  group.add(northRetainingWall, northWallPlinth, northWallCoping);

  // 北缘挡土墙正面精雕石质盲拱浮雕带（壁柱 + 凹龛 + 石拱券 + 鎏金拱心石）
  const arcadePilGeo = tracker.geo(new THREE.BoxGeometry(0.24, 1.24, 0.16));
  const arcadeNicheGeo = tracker.geo(new THREE.BoxGeometry(1.76, 0.88, 0.06));
  const arcadeArchGeo = tracker.geo(new THREE.TorusGeometry(0.86, 0.085, 6, 16, Math.PI));
  const arcadeKeyGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.22, 0.14));
  for (let bx = -24.7; bx <= 24.8; bx += 2.6) {
    const pil = new THREE.Mesh(arcadePilGeo, carvedMarbleMat);
    pil.position.set(bx, 0.84, -9.12);
    group.add(pil);
    if (bx + 2.6 <= 24.9) {
      const midX = bx + 1.3;
      const niche = new THREE.Mesh(arcadeNicheGeo, recessShadowMat);
      niche.position.set(midX, 0.70, -9.13);
      const arch = new THREE.Mesh(arcadeArchGeo, carvedMarbleMat);
      arch.position.set(midX, 0.48, -9.11);
      const key = new THREE.Mesh(arcadeKeyGeo, brassMat);
      key.position.set(midX, 1.34, -9.09);
      group.add(niche, arch, key);
    }
  }

  // 北露台石墙上方全线加装大理石宝瓶栏杆（每 8m 一段）
  for (let wx = -24; wx < 24; wx += 8) {
    buildMarbleVaseBalustrade(group, { x0: wx, x1: wx + 8, yBase: 1.6, z: -9.5, step: 0.56 });
  }

  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true),
    emissiveMap: worldTex?.windowPanes?.(true),
    emissive: new THREE.Color(0xffca68),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  const coolWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(false),
    emissiveMap: worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  }));
  const cottageWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xb8c4d9,
    map: halfTimberTex,
    roughness: 0.84,
  }, 'plaster', 2, 2, { normalStrength: 0.62 })));
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3b4d78,
    map: slateTex,
    roughness: 0.68,
    metalness: 0.16,
  }, 'ashlar', 5, 3, { normalStrength: 0.72 })));

  // 中远景王都哥特商楼与礼堂立面群（隅石 + 三角/阶梯哥特山花 + 深凹窗套 + 屋顶老虎窗，z: -11.5 ~ -13.4）
  const houseSpecs = [
    { x: -24.5, w: 6.2, h: 7.4, z: -11.5, cool: false, hall: false },
    { x: -17.5, w: 5.8, h: 7.2, z: -12.4, cool: false, hall: true },
    { x: -11.2, w: 5.6, h: 8.2, z: -12.8, cool: true, hall: false },
    { x: -4.8,  w: 6.0, h: 8.0, z: -13.2, cool: false, hall: true },
    { x: 5.8,   w: 5.8, h: 7.9, z: -13.0, cool: true, hall: true },
    { x: 12.2,  w: 6.2, h: 8.0, z: -13.4, cool: false, hall: false },
    { x: 18.8,  w: 6.0, h: 8.4, z: -12.2, cool: true, hall: true },
    { x: 25.0,  w: 6.4, h: 7.5, z: -11.5, cool: false, hall: false },
  ];
  houseSpecs.forEach((hs) => {
    const hg = new THREE.Group();
    hg.position.set(hs.x, 0, hs.z);
    const depth = 3.8;
    const frontZ = depth * 0.5;

    // 底层石基 + 主体墙身 + 楼层腰线 + 出挑檐口
    const bodyMat = hs.hall ? whiteMarbleMat : cottageWallMat;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w, hs.h, depth)), bodyMat);
    body.position.y = hs.h * 0.5;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.28, 1.35, depth + 0.26)), darkStoneWallMat);
    plinth.position.y = 0.675;
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.22, 0.22, depth + 0.22)), carvedMarbleMat);
    belt.position.y = hs.h * 0.5;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.5, 0.34, depth + 0.46)), carvedMarbleMat);
    cornice.position.y = hs.h + 0.08;
    hg.add(body, plinth, belt, cornice);

    // 两侧建筑转角【交替大理石隅石（Corner Quoins）】
    const qCnt = Math.max(6, Math.floor((hs.h - 1.4) / 0.72));
    [-1, 1].forEach((side) => {
      for (let q = 0; q < qCnt; q++) {
        const qw = q % 2 === 0 ? 0.42 : 0.26;
        const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.48, 0.28)), carvedMarbleMat);
        quoin.position.set(side * (hs.w * 0.5 - qw * 0.28), 1.65 + q * 0.72, frontZ - 0.02);
        hg.add(quoin);
      }
    });

    // 陡峭双坡石板瓦屋顶 + 实体面街【哥特三角山花（Pediment Gable）】+ 鎏金星徽浮雕
    const roofRise = 3.1;
    const roofPitch = Math.atan2(roofRise, depth * 0.56);
    const slopeLen = Math.hypot(depth * 0.58, roofRise) + 0.25;
    [-1, 1].forEach((s) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.56, 0.16, slopeLen)), roofMat);
      slope.position.set(0, hs.h + 0.18 + roofRise * 0.5, s * depth * 0.28);
      slope.rotation.x = s * roofPitch;
      hg.add(slope);
    });
    const ridgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(hs.w + 0.6, 0.18, 0.2)), brassMat);
    ridgeGold.position.set(0, hs.h + 0.2 + roofRise, 0);
    hg.add(ridgeGold);

    // 面街中央【精雕哥特三角山花（阶梯石/木檐线脚 + 深凹鼓墙 + 辐射花窗棂玫瑰圆窗）】
    const pedW = hs.w * 0.58;
    const pedH = 2.25;
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-pedW * 0.5, 0);
    pedShape.lineTo(pedW * 0.5, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 1.55, bevelEnabled: false })),
      hs.hall ? whiteMarbleMat : cottageWallMat
    );
    pedMesh.position.set(0, hs.h + 0.18, frontZ - 1.52);

    // 山花底部水平石檐线脚 + 齿饰块（Dentil Molding）
    const pedBaseCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedW + 0.42, 0.18, 0.42)), carvedMarbleMat);
    pedBaseCornice.position.set(0, hs.h + 0.22, frontZ + 0.12);
    const pedTrimBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedW + 0.24, 0.06, 0.34)), hs.hall ? brassMat : darkWoodMat);
    pedTrimBand.position.set(0, hs.h + 0.34, frontZ + 0.10);
    hg.add(pedBaseCornice, pedTrimBand);
    for (let d = -3; d <= 3; d++) {
      const dentil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, 0.14)), carvedMarbleMat);
      dentil.position.set(d * (pedW * 0.13), hs.h + 0.10, frontZ + 0.22);
      hg.add(dentil);
    }

    // 双层出挑斜檐线脚 + 石板瓦山花屋面 + 两侧装饰立柱/木撑
    const pedPitch = Math.atan2(pedH, pedW * 0.5);
    const pedLen = Math.hypot(pedW * 0.58, pedH + 0.26);
    const pedTrimMat = hs.hall ? carvedMarbleMat : darkWoodMat;
    [-1, 1].forEach((side) => {
      const rakeSlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen + 0.14, 0.16, 1.72)), roofMat);
      rakeSlate.position.set(side * pedW * 0.26, hs.h + 0.32 + pedH * 0.5, frontZ - 0.66);
      rakeSlate.rotation.z = side * -pedPitch;
      const rakeMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen, 0.20, 0.34)), pedTrimMat);
      rakeMolding.position.set(side * pedW * 0.27, hs.h + 0.22 + pedH * 0.5, frontZ + 0.12);
      rakeMolding.rotation.z = side * -pedPitch;
      const rakeInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pedLen * 0.86, 0.08, 0.22)), brassMat);
      rakeInner.position.set(side * pedW * 0.24, hs.h + 0.16 + pedH * 0.45, frontZ + 0.10);
      rakeInner.rotation.z = side * -pedPitch;
      const sidePil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.82, 0.16)), pedTrimMat);
      sidePil.position.set(side * (pedW * 0.34), hs.h + 0.68, frontZ + 0.06);
      hg.add(rakeSlate, rakeMolding, rakeInner, sidePil);
    });

    // 深凹玫瑰窗框 + 8 辐石/铜放射花窗棂（Mullioned Rose Tracery）
    const pedRoseRecess = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 18)), recessShadowMat);
    pedRoseRecess.rotation.x = Math.PI * 0.5;
    pedRoseRecess.position.set(0, hs.h + 0.98, frontZ + 0.05);
    const pedRoseStone = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.075, 8, 20)), carvedMarbleMat);
    pedRoseStone.position.set(0, hs.h + 0.98, frontZ + 0.12);
    const pedRose = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.042, 8, 20)), brassMat);
    pedRose.position.set(0, hs.h + 0.98, frontZ + 0.15);
    const pedRoseHub = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 6, 14)), brassMat);
    pedRoseHub.position.set(0, hs.h + 0.98, frontZ + 0.16);
    const pedRoseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.35, 18)), hs.cool ? coolWinMat : warmWinMat);
    pedRoseGlass.position.set(0, hs.h + 0.98, frontZ + 0.11);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.036, 0.04)), brassMat);
      spoke.position.set(0, hs.h + 0.98, frontZ + 0.145);
      spoke.rotation.z = (sp / 4) * Math.PI;
      hg.add(spoke);
    }
    const pedFin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.075, 0.62, 8)), brassMat);
    pedFin.position.set(0, hs.h + pedH + 0.56, frontZ + 0.12);
    const pedFinOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 10, 8)), brassMat);
    pedFinOrb.position.set(0, hs.h + pedH + 0.88, frontZ + 0.12);
    hg.add(pedMesh, pedRoseRecess, pedRoseStone, pedRose, pedRoseHub, pedRoseGlass, pedFin, pedFinOrb);

    // 屋顶两侧【双坡人字石板瓦哥特老虎窗（Gabled Tiled Dormers，彻底替换塑料锥帽！）】
    const dGableShape = new THREE.Shape();
    dGableShape.moveTo(-0.50, 0);
    dGableShape.lineTo(0.50, 0);
    dGableShape.lineTo(0, 0.54);
    dGableShape.closePath();
    const dGableGeo = tracker.geo(new THREE.ExtrudeGeometry(dGableShape, { depth: 1.06, bevelEnabled: false }));
    [-hs.w * 0.32, hs.w * 0.32].forEach((dx) => {
      const dm = new THREE.Group();
      dm.position.set(dx, hs.h + 0.55, frontZ * 0.62);
      const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.02, 1.04)), carvedMarbleMat);
      dBody.position.y = 0.51;
      const dGable = new THREE.Mesh(dGableGeo, carvedMarbleMat);
      dGable.position.set(0, 1.02, -0.52);
      // 人字双坡石板瓦屋面 + 屋脊 + 出挑木封檐板
      const dPitch = Math.atan2(0.56, 0.54);
      [-1, 1].forEach((ds) => {
        const dSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.10, 1.24)), roofMat);
        dSlope.position.set(ds * 0.32, 1.32, 0.04);
        dSlope.rotation.z = ds * -dPitch;
        const dBarge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.075, 0.09)), darkWoodMat);
        dBarge.position.set(ds * 0.32, 1.26, 0.62);
        dBarge.rotation.z = ds * -dPitch;
        dm.add(dSlope, dBarge);
      });
      const dRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.09, 1.28)), brassMat);
      dRidge.position.set(0, 1.62, 0.04);
      const dFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), brassMat);
      dFinial.position.set(0, 1.72, 0.60);
      // 凹窗 + 窗台 + 十字窗棂
      const dRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.72, 0.12)), recessShadowMat);
      dRec.position.set(0, 0.54, 0.48);
      const dGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.50, 0.62)), hs.cool ? coolWinMat : warmWinMat);
      dGlass.position.set(0, 0.54, 0.55);
      const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.64, 0.05)), carvedMarbleMat);
      dMullV.position.set(0, 0.54, 0.565);
      const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.04, 0.05)), carvedMarbleMat);
      dMullH.position.set(0, 0.60, 0.565);
      const dSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.09, 0.22)), carvedMarbleMat);
      dSill.position.set(0, 0.16, 0.54);
      dm.add(dBody, dGable, dRidge, dFinial, dRec, dGlass, dMullV, dMullH, dSill);
      hg.add(dm);
    });

    // 各层【深凹哥特石窗套（Recessed Molded Window Surrounds + 尖山花窗楣 + 十字窗棂）】
    const cols = 3, rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const wx = (k - 1) * (hs.w * 0.29);
        const wy = 2.35 + r * 2.45;
        const wRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 1.48, 0.2)), recessShadowMat);
        wRec.position.set(wx, wy, frontZ + 0.02);
        const wMesh = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(0.9, 1.32)),
          (hs.cool && (r + k) % 2 === 0) ? coolWinMat : warmWinMat
        );
        wMesh.position.set(wx, wy, frontZ + 0.13);
        const wJambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.54, 0.24)), carvedMarbleMat);
        wJambL.position.set(wx - 0.52, wy, frontZ + 0.08);
        const wJambR = wJambL.clone();
        wJambR.position.x = wx + 0.52;
        const wSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.15, 0.34)), carvedMarbleMat);
        wSill.position.set(wx, wy - 0.78, frontZ + 0.14);
        const wLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.17, 0.3)), carvedMarbleMat);
        wLintel.position.set(wx, wy + 0.8, frontZ + 0.12);
        const wMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.34, 0.06)), carvedMarbleMat);
        wMullion.position.set(wx, wy, frontZ + 0.16);
        const wTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.055, 0.06)), carvedMarbleMat);
        wTransom.position.set(wx, wy + 0.15, frontZ + 0.16);
        hg.add(wRec, wMesh, wJambL, wJambR, wSill, wLintel, wMullion, wTransom);
      }
    }
    group.add(hg);
  });

  // 极远景圣阿斯拉双尖塔、王都旧钟楼与皇宫天际线剪影（z: -28 ~ -36）
  const silhouetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162241,
    roughness: 0.9,
    metalness: 0.08,
  }));
  const spireLightMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  const cyanSpireLightMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));

  const skylineSpecs = [
    { x: -24, w: 4.2, h: 19, z: -31, spire: 6.5, cyan: false }, // 王都旧钟楼远影
    { x: -14, w: 8.5, h: 11, z: -33, spire: 0, cyan: false },
    { x: -2.5, w: 11.0, h: 13.5, z: -34, dome: 5.5, cyan: true }, // 王都星穹皇宫穹顶
    { x: 11.5, w: 4.0, h: 21, z: -30, spire: 7.5, cyan: true }, // 圣阿斯拉西塔
    { x: 17.5, w: 4.0, h: 22.5, z: -30, spire: 8.0, cyan: true }, // 圣阿斯拉东塔
    { x: 25.5, w: 8.0, h: 12, z: -32, spire: 4.0, cyan: false },
  ];
  skylineSpecs.forEach((sk) => {
    const sg = new THREE.Group();
    sg.position.set(sk.x, 0, sk.z);
    const tower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sk.w, sk.h, 4.2)), silhouetteMat);
    tower.position.y = sk.h * 0.5;
    sg.add(tower);
    if (sk.spire) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(sk.w * 0.62, sk.spire, 4)), silhouetteMat);
      sp.rotation.y = Math.PI * 0.25;
      sp.position.y = sk.h + sk.spire * 0.5;
      const tip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 8, 8)), sk.cyan ? cyanSpireLightMat : spireLightMat);
      tip.position.y = sk.h + sk.spire + 0.25;
      sg.add(sp, tip);
    }
    if (sk.dome) {
      const dm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(sk.dome, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), silhouetteMat);
      dm.position.y = sk.h;
      const crown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.55, 0)), cyanSpireLightMat);
      crown.position.y = sk.h + sk.dome + 0.6;
      sg.add(dm, crown);
    }
    // 远影点状灯火
    for (let r = 0; r < 3; r++) {
      const dot = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(0.8, 1.5)),
        sk.cyan ? cyanSpireLightMat : spireLightMat
      );
      dot.position.set((r - 1) * (sk.w * 0.24), sk.h * 0.68, 2.15);
      sg.add(dot);
    }
    group.add(sg);
  });

  /* ==========================================================================
   * 阶段 2：再精细化 — 百盏纵横花灯串 + 夜市甜摊 + 占星帐篷 + 天灯桌 + 日晷喷泉 + 浮空飞舟
   * ========================================================================== */

  // 2.1 雕花铁艺灯柱与节日彩杆（严格清空前景中央英雄视锥 x ∈ [-6.2, +7.8], z > 2.2，withLight: false，严格控制 PointLight <= 7）
  const lampCoords = [
    [-20.6, -3.3], [-12.8, -3.4], [-5.2, -5.6], [5.6, -7.6], [19.4, -3.3],
    [-19.2, 3.45], [-12.2, 3.45], [9.8, 3.45], [15.4, 3.45], [20.2, 3.45],
  ];
  lampCoords.forEach(([lx, lz], idx) => {
    const lp = H.createWroughtIronLamp(tracker, {
      height: lz < 0 ? 5.1 : 4.5,
      doubleHead: idx % 2 === 0,
      color: idx % 3 === 0 ? 0x93c5fd : 0xffcf78,
      withLight: false,
    });
    // 柔化叠加灯晕避免画面泛白过曝
    lp.group.traverse((node) => {
      if (node && node.isSprite && node.material && node.material.blending === THREE.AdditiveBlending) {
        node.scale.multiplyScalar(0.64);
        node.material.opacity *= 0.62;
      }
    });
    lp.group.position.set(lx, 0, lz);
    group.add(lp.group);
    lamps.push(lp);
  });

  // 2.2 头顶分翼精雕星辰祭花灯串（84 盏 LatheGeometry 竹骨丝绸花灯，y = 7.9..8.7，全端点实锚屋檐/铁拱/石坊，中央天际完全留白！）
  const festLanternTex = createFestivalLanternTextures(THREE, tracker);
  const cableSpecs = [
    // 西翼三缆（全锚于西石坊高桅、西铁艺拱架与北排屋实檐，x <= -6.8）
    { p0: [-22.8, 7.90, -2.80], p1: [-17.2, 8.35, 2.20],   sag: 0.44, count: 13 },
    { p0: [-17.2, 8.65, 0.00],  p1: [-11.2, 8.35, -10.90], sag: 0.50, count: 15 },
    { p0: [-17.2, 8.25, -2.40], p1: [-6.80, 8.15, -11.30], sag: 0.52, count: 14 },
    // 东翼三缆（全锚于北排屋实檐、东铁艺拱架与东石坊高桅，x >= +7.6）
    { p0: [7.60,  8.05, -11.10], p1: [17.0, 8.25, -2.40],  sag: 0.52, count: 14 },
    { p0: [12.2,  8.15, -11.50], p1: [17.0, 8.65, 0.00],   sag: 0.50, count: 15 },
    { p0: [17.0,  8.35, 2.20],   p1: [22.8, 7.90, -2.80],  sag: 0.44, count: 13 },
  ];

  const lanternPalette = [
    new THREE.Color(0xffcf5c), // 暖金
    new THREE.Color(0x60a5fa), // 星蓝
    new THREE.Color(0xc084fc), // 淡紫
    new THREE.Color(0xfb7185), // 珊瑚红
    new THREE.Color(0xfde68a), // 香槟金
  ];
  const stringLanterns = [];
  const cableMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));

  cableSpecs.forEach((cs, ci) => {
    const v0 = new THREE.Vector3(...cs.p0);
    const v1 = new THREE.Vector3(...cs.p1);
    const mid = v0.clone().lerp(v1, 0.5);
    mid.y -= cs.sag;
    const curve = new THREE.QuadraticBezierCurve3(v0, mid, v1);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 24, 0.02, 5, false)), cableMat);
    group.add(tube);

    for (let i = 1; i <= cs.count; i++) {
      const t = i / (cs.count + 1);
      const pt = curve.getPoint(t);
      const baseCol = lanternPalette[(i + ci * 2) % lanternPalette.length];
      stringLanterns.push({
        ax: pt.x,
        ay: pt.y,
        az: pt.z,
        drop: 0.22 + (i % 3) * 0.10,
        phase: ci * 1.37 + i * 0.55,
        scale: 0.76 + (i % 4) * 0.065,
        baseCol,
      });
    }
  });

  const lanternCount = stringLanterns.length; // 84 盏（精简 ~46%，尺度缩小 ~32%）
  const festLanternProfile = [
    new THREE.Vector2(0.055, -0.175),
    new THREE.Vector2(0.092, -0.145),
    new THREE.Vector2(0.128, -0.075),
    new THREE.Vector2(0.136, 0.0),
    new THREE.Vector2(0.128, 0.078),
    new THREE.Vector2(0.090, 0.145),
    new THREE.Vector2(0.055, 0.175),
  ];
  const lanternBodyGeo = tracker.geo(new THREE.LatheGeometry(festLanternProfile, 16));
  const lanternBodyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: festLanternTex.map,
    emissive: new THREE.Color(0xffc96b),
    emissiveMap: festLanternTex.emissiveMap,
    emissiveIntensity: 0.95,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const lanternBodyInst = new THREE.InstancedMesh(lanternBodyGeo, lanternBodyMat, lanternCount);
  group.add(lanternBodyInst);

  // 车制喇叭口黄铜上下灯领 + 细长垂穗
  const lanternCapProfile = [
    new THREE.Vector2(0.052, -0.024),
    new THREE.Vector2(0.078, -0.012),
    new THREE.Vector2(0.088, 0.008),
    new THREE.Vector2(0.064, 0.026),
    new THREE.Vector2(0.022, 0.032),
  ];
  const lanternCapGeo = tracker.geo(new THREE.LatheGeometry(lanternCapProfile, 12));
  const lanternCapInst = new THREE.InstancedMesh(lanternCapGeo, brassMat, lanternCount * 2);
  group.add(lanternCapInst);

  const lanternTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.022, 0.14, 7));
  const lanternTasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6be63,
    roughness: 0.65,
    metalness: 0.25,
  }));
  const lanternTasselInst = new THREE.InstancedMesh(lanternTasselGeo, lanternTasselMat, lanternCount);
  group.add(lanternTasselInst);

  // 仅在东西两翼花灯带添加 6 枚轻柔散射光晕（严格避开中央星穹天幕与大圣堂尖塔）
  const canopyGlowMats = [];
  const canopyGlowSpots = [
    { x: -19.0, y: 7.9, z: -1.6, c: 0xffcf70 },
    { x: -13.2, y: 8.1, z: -5.2, c: 0x60a5fa },
    { x: -8.6,  y: 8.0, z: -7.0, c: 0xc084fc },
    { x: 9.2,   y: 8.0, z: -7.0, c: 0x60a5fa },
    { x: 13.8,  y: 8.1, z: -5.2, c: 0xffcf70 },
    { x: 19.2,  y: 7.9, z: -1.6, c: 0xc084fc },
  ];
  for (let i = 0; i < canopyGlowSpots.length; i++) {
    const cg = canopyGlowSpots[i];
    const gm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: cg.c,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(gm);
    sp.position.set(cg.x, cg.y, cg.z);
    sp.scale.set(4.2, 2.5, 1);
    group.add(sp);
    canopyGlowMats.push(gm);
  }

  // 2.2b 【远翼精细铁艺拱架 + 雕花玻璃星笼灯】（移除中景穿模的 -7.2 / +6.8 双黑铁架，仅保留东西远翼 -17.2 / +17.0 优雅承缆拱架）
  const ironGantryX = [-17.2, 17.0];
  const gantryStarLanterns = [];
  const starCageGlassWarmMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffbe52),
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.85,
  }));
  const starCageGlassIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f6ff,
    emissive: new THREE.Color(0x60c5ff),
    emissiveIntensity: 1.18,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.85,
  }));
  const starCageBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.015, -0.22),
    new THREE.Vector2(0.085, -0.18),
    new THREE.Vector2(0.165, -0.07),
    new THREE.Vector2(0.185, 0.05),
    new THREE.Vector2(0.142, 0.16),
    new THREE.Vector2(0.075, 0.21),
    new THREE.Vector2(0.015, 0.23),
  ], 12));
  const starCageCrownGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.145, 0.07),
    new THREE.Vector2(0.075, 0.14),
    new THREE.Vector2(0.025, 0.21),
    new THREE.Vector2(0.005, 0.24),
  ], 12));
  const starCageFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.14),
    new THREE.Vector2(0.032, -0.06),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.115, 0.025),
  ], 10));
  const starCageRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6));

  function buildIronFestivalArch(xPos, idx) {
    const ag = new THREE.Group();
    ag.position.set(xPos, 0, 0);
    const zN = -3.48;
    const zS = 3.55;
    const postH = 5.60;

    // 南北双侧雕花大理石墩座 + 双管锻铁立柱 + 铁艺卷草花心
    [zN, zS].forEach((pz) => {
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.62, 0.46)), carvedMarbleMat);
      base.position.set(0, 0.31, pz);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.1, 0.52)), brassMat);
      collar.position.set(0, 0.65, pz);
      [-0.1, 0.1].forEach((oz) => {
        const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, postH, 8)), darkIronMat);
        col.position.set(0, 0.65 + postH * 0.5, pz + oz);
        ag.add(col);
      });
      for (let r = 0; r < 6; r++) {
        const scrollRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.016, 6, 12)), darkIronMat);
        scrollRing.rotation.y = Math.PI * 0.5;
        scrollRing.position.set(0, 1.35 + r * 0.82, pz);
        ag.add(scrollRing);
      }
      ag.add(base, collar);
    });

    // 跨街双弦锻铁弧拱（外弦 + 内弦 + 11 枚卷草铁环格栅，拱顶 y = 8.65 实锚花灯主缆）
    const outerPts = [];
    const innerPts = [];
    const spanZ = zS - zN;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const z = zN + t * spanZ;
      const arcH = Math.sin(t * Math.PI);
      outerPts.push(new THREE.Vector3(0, postH + 0.60 + arcH * 2.45, z));
      innerPts.push(new THREE.Vector3(0, postH + 0.24 + arcH * 2.22, z));
    }
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerChord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 24, 0.045, 6, false)), darkIronMat);
    const innerChord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurve, 24, 0.036, 6, false)), darkIronMat);
    ag.add(outerChord, innerChord);

    for (let s = 1; s <= 11; s++) {
      const t = s / 12;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const mid = pOut.clone().lerp(pIn, 0.5);
      const rad = Math.max(0.08, pOut.distanceTo(pIn) * 0.44);
      const filigree = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, 0.015, 6, 12)), brassMat);
      filigree.rotation.y = Math.PI * 0.5;
      filigree.position.copy(mid);
      ag.add(filigree);
    }

    // 拱顶中央精雕双环鎏金星徽冠饰 + 3 盏车制暖玻璃星笼灯（彻底淘汰裸八面体）
    const apex = outerCurve.getPoint(0.5);
    const crestOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.026, 8, 24)), brassMat);
    crestOuter.rotation.y = Math.PI * 0.5;
    crestOuter.position.set(0, apex.y + 0.36, apex.z);
    const crestInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.018, 8, 20)), brassMat);
    crestInner.rotation.y = Math.PI * 0.5;
    crestInner.position.set(0, apex.y + 0.36, apex.z);
    for (let rs = 0; rs < 4; rs++) {
      const ray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.64, 0.042)), brassMat);
      ray.position.set(0, apex.y + 0.36, apex.z);
      ray.rotation.x = (rs / 4) * Math.PI;
      ag.add(ray);
    }
    ag.add(crestOuter, crestInner);

    [0.24, 0.5, 0.76].forEach((ft, fi) => {
      const anchor = innerCurve.getPoint(ft);
      const slPivot = new THREE.Group();
      slPivot.position.set(0, anchor.y, anchor.z);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6)), darkIronMat);
      chain.position.y = -0.22;

      const isWarm = (idx + fi) % 2 === 0;
      const bell = new THREE.Mesh(starCageBellGeo, isWarm ? starCageGlassWarmMat : starCageGlassIceMat);
      bell.position.y = -0.64;
      const crown = new THREE.Mesh(starCageCrownGeo, brassMat);
      crown.position.y = -0.44;
      const baseFin = new THREE.Mesh(starCageFinialGeo, brassMat);
      baseFin.position.y = -0.86;
      const waistBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.014, 8, 18)), brassMat);
      waistBand.rotation.x = Math.PI * 0.5;
      waistBand.position.y = -0.61;
      for (let rb = 0; rb < 4; rb++) {
        const ra = (rb / 4) * Math.PI * 2 + Math.PI * 0.25;
        const rib = new THREE.Mesh(starCageRibGeo, brassMat);
        rib.position.set(Math.cos(ra) * 0.165, -0.64, Math.sin(ra) * 0.165);
        slPivot.add(rib);
      }

      const slHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.(),
        color: isWarm ? 0xffd570 : 0x7dd3fc,
        transparent: true,
        opacity: 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      slHalo.position.y = -0.64;
      slHalo.scale.set(1.25, 1.25, 1);
      slPivot.add(chain, bell, crown, baseFin, waistBand, slHalo);
      ag.add(slPivot);
      gantryStarLanterns.push({ pivot: slPivot, phase: idx * 1.4 + fi * 0.9 });
    });

    group.add(ag);
  }
  ironGantryX.forEach((gx, idx) => buildIronFestivalArch(gx, idx));

  // 东西翼彩旗串（严格分翼锚定在石坊、铁艺拱架与排屋实檐，中央天球仪上空零彩旗切割！）
  const buntingSpans = [
    { p0: [-22.8, 5.85, -2.80], p1: [-17.2, 5.85, -3.48], sag: 0.56 },
    { p0: [-22.8, 5.85, 2.80],  p1: [-17.2, 5.85, 3.55],  sag: 0.56 },
    { p0: [-17.2, 6.25, -3.48], p1: [-11.2, 7.65, -10.90], sag: 0.62 },
    { p0: [12.2,  7.65, -11.50], p1: [17.0, 6.25, -3.48], sag: 0.62 },
    { p0: [17.0,  5.85, -3.48], p1: [22.8,  5.85, -2.80], sag: 0.56 },
    { p0: [17.0,  5.85, 3.55],  p1: [22.8,  5.85, 2.80],  sag: 0.56 },
  ];
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.18, 0);
  pennantShape.lineTo(0.18, 0);
  pennantShape.lineTo(0, -0.44);
  pennantShape.closePath();
  const pennantGeo = tracker.geo(new THREE.ShapeGeometry(pennantShape));
  const pennantPalette = [
    new THREE.Color(0x1658eb),
    new THREE.Color(0xf8fafc),
    new THREE.Color(0xf5d07a),
    new THREE.Color(0xe11d48),
    new THREE.Color(0x38bdf8),
  ];
  const pennantData = [];
  buntingSpans.forEach((bs, bi) => {
    const p0 = new THREE.Vector3(...bs.p0);
    const p1 = new THREE.Vector3(...bs.p1);
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= bs.sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const rope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 16, 0.014, 4, false)), darkIronMat);
    group.add(rope);
    const spanLen = p0.distanceTo(p1);
    const yaw = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    const cnt = Math.max(6, Math.floor(spanLen / 0.68));
    for (let k = 1; k <= cnt; k++) {
      const pt = curve.getPoint(k / (cnt + 1));
      pennantData.push({
        x: pt.x, y: pt.y, z: pt.z,
        ry: yaw,
        phase: bi * 1.1 + k * 0.45,
        col: pennantPalette[(k + bi) % pennantPalette.length],
      });
    }
  });
  const pennantInst = new THREE.InstancedMesh(
    pennantGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide })),
    pennantData.length
  );
  const pInitDummy = new THREE.Object3D();
  for (let i = 0; i < pennantData.length; i++) {
    const pd = pennantData[i];
    pInitDummy.position.set(pd.x, pd.y, pd.z);
    pInitDummy.rotation.set(0, pd.ry, 0);
    pInitDummy.updateMatrix();
    pennantInst.setMatrixAt(i, pInitDummy.matrix);
    pennantInst.setColorAt(i, pd.col);
  }
  pennantInst.instanceMatrix.needsUpdate = true;
  if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
  group.add(pennantInst);

  // 2.3 【西段 x: -15.8, z: -3.5】《星夜蜜糖屋》蜂蜜苹果糖与烤栗子小吃摊
  const sweetStall = new THREE.Group();
  sweetStall.position.set(-15.8, 0, -3.5);
  group.add(sweetStall);

  // 木棚立柱与雕花柜台
  const stallPostGeo = tracker.geo(new THREE.BoxGeometry(0.16, 3.25, 0.16));
  [[-2.25, -1.1], [2.25, -1.1], [-2.25, 1.1], [2.25, 1.1]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(stallPostGeo, darkWoodMat);
    p.position.set(px, 1.625, pz);
    p.castShadow = true;
    sweetStall.add(p);
  });
  const counterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 1.05, 1.35)), warmWoodMat);
  counterBase.position.set(0, 0.525, 0.42);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.78, 0.12, 1.56)), darkWoodMat);
  counterTop.position.set(0, 1.08, 0.44);
  const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.48, 2.5, 0.14)), darkWoodMat);
  backPanel.position.set(0, 1.25, -1.08);
  sweetStall.add(counterBase, counterTop, backPanel);

  // 红金条纹斜顶棚与垂边扇形流苏
  const awningStripeCount = 9;
  const stripeW = 4.95 / awningStripeCount;
  for (let i = 0; i < awningStripeCount; i++) {
    const sm = i % 2 === 0 ? crimsonFabricMat : tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stripeW + 0.01, 0.08, 2.95)), sm);
    slat.position.set(-2.475 + (i + 0.5) * stripeW, 3.34, 0.15);
    slat.rotation.x = 0.24;
    const flap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stripeW * 0.92, 0.32, 0.05)), sm);
    flap.position.set(-2.475 + (i + 0.5) * stripeW, 2.86, 1.56);
    sweetStall.add(slat, flap);
  }

  // 《星夜蜜糖烤饼屋》深铁与黄铜锻铁吊架 + GPT 精绘手绘商铺招牌（sign_pie_stall，1.6:1 精准比例，夜间柔光 <= 0.18 零过曝！）
  let sweetSignMat = null;
  const sweetGantry = new THREE.Group();
  sweetGantry.name = 'star_plaza_sign_pie_stall';
  sweetGantry.position.set(0, 0, 1.08);
  [-1.26, 1.26].forEach((gx) => {
    const stanchion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.46, 8)), darkIronMat);
    stanchion.position.set(gx, 3.92, 0);
    const gCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 14)), brassMat);
    gCollar.rotation.x = Math.PI * 0.5;
    gCollar.position.set(gx, 4.58, 0);
    const gFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), brassMat);
    gFinial.position.set(gx, 4.70, 0);
    sweetGantry.add(stanchion, gCollar, gFinial);
  });
  const sweetCrossbar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 2.74, 10)), darkIronMat);
  sweetCrossbar.rotation.z = Math.PI * 0.5;
  sweetCrossbar.position.set(0, 4.58, 0);
  const sweetTopScrollL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 14, Math.PI)), brassMat);
  sweetTopScrollL.position.set(-0.96, 4.58, 0);
  const sweetTopScrollR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 14, Math.PI)), brassMat);
  sweetTopScrollR.position.set(0.96, 4.58, 0);
  sweetGantry.add(sweetCrossbar, sweetTopScrollL, sweetTopScrollR);

  const sweetSignPivot = new THREE.Group();
  sweetSignPivot.position.set(0, 4.56, 0);
  [-0.64, 0.64].forEach((cx) => {
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.19, 6)), darkIronMat);
    chain.position.set(cx, -0.095, 0);
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 12)), brassMat);
    ring.position.set(cx, -0.19, 0);
    sweetSignPivot.add(chain, ring);
  });
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const pieSignPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'sign_pie_stall',
      width: 1.76,
      height: 1.14,
      depth: 0.065,
      frameStyle: 'iron',
      mounting: 'wall',
      labelPlate: false,
    });
    pieSignPlaque.position.set(0, -0.76, 0);
    const brassTrimBezel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 1.18, 0.022)), brassMat);
    brassTrimBezel.position.set(0, -0.76, -0.025);
    sweetSignPivot.add(brassTrimBezel, pieSignPlaque);
    sweetSignMat = configureFestivalSignMat(pieSignPlaque, 0.13);
    hangingSignEntries.push({ pivot: sweetSignPivot, mat: sweetSignMat, phase: 0.4, isSweet: true });
  }
  sweetGantry.add(sweetSignPivot);
  sweetStall.add(sweetGantry);

  // 晶莹红亮 3D 蜂蜜苹果糖展示架（15 根带 clearcoat 高光糖衣！）
  const appleCandyGroup = new THREE.Group();
  appleCandyGroup.position.set(-1.15, 1.14, 0.65);
  sweetStall.add(appleCandyGroup);

  const standBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.22, 0.55)), darkWoodMat);
  standBlock.position.y = 0.11;
  appleCandyGroup.add(standBlock);

  const candyAppleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.35,
    roughness: 0.07,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const stickMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 }));
  const appleGeo = tracker.geo(new THREE.SphereGeometry(0.088, 10, 8));
  const stickGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5));
  const candyApples = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const ac = new THREE.Group();
      const bx = -0.52 + col * 0.26;
      const by = 0.2 + row * 0.08;
      const bz = -0.14 + row * 0.14;
      ac.position.set(bx, by, bz);
      const st = new THREE.Mesh(stickGeo, stickMat);
      st.position.y = 0.16;
      const ap = new THREE.Mesh(appleGeo, candyAppleMat);
      ap.position.y = 0.35;
      ap.scale.set(1.0, 0.94, 1.0);
      ac.add(st, ap);
      appleCandyGroup.add(ac);
      candyApples.push({ grp: ac, baseY: by, phase: col * 0.6 + row });
    }
  }

  // 右侧冒热气的铜锅烤栗子炉与街边木桶道具
  const stoveBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.52, 12)), darkIronMat);
  stoveBody.position.set(1.15, 1.4, 0.52);
  const copperWok = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), brassMat);
  copperWok.position.set(1.15, 1.72, 0.52);
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.38, 12)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff6b2b })));
  emberBed.rotation.x = -Math.PI * 0.5;
  emberBed.position.set(1.15, 1.66, 0.52);
  sweetStall.add(stoveBody, copperWok, emberBed);

  // 烤栗子上升热气 Sprite 群
  const steamSprites = [];
  for (let i = 0; i < 6; i++) {
    const stm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe4c4,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(stm);
    sp.position.set(1.15 + (i % 3 - 1) * 0.12, 1.85 + i * 0.24, 0.52);
    sp.scale.set(0.65, 0.65, 1);
    sweetStall.add(sp);
    steamSprites.push({ sp, mat: stm, phase: i * 1.1 });
  }

  // 摊前两侧垂挂暖黄油纸灯笼 + 街边木桶果筐
  const stallLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd570 }));
  [-2.05, 2.05].forEach((lx) => {
    const lan = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 10, 8)), stallLanternMat);
    lan.scale.set(1, 1.32, 1);
    lan.position.set(lx, 2.48, 1.38);
    sweetStall.add(lan);
  });
  const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10)), warmWoodMat);
  barrel.position.set(-2.65, 0.39, 0.85);
  const barrelHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.025, 6, 16)), darkIronMat);
  barrelHoop.rotation.x = Math.PI * 0.5;
  barrelHoop.position.set(-2.65, 0.56, 0.85);
  sweetStall.add(barrel, barrelHoop);

  // 小吃摊甜蜜粉金交互爆发粒子池（18 颗）
  const sweetSparks = [];
  const sweetSparkMat = tracker.mat(new THREE.SpriteMaterial({
    map: sparkTex,
    color: 0xffa6c9,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(sweetSparkMat.clone());
    tracker.mat(sp.material);
    sp.visible = false;
    group.add(sp);
    sweetSparks.push({ sp, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }

  // [PointLight #1] 西侧小吃摊暖橘主光
  const sweetLight = new THREE.PointLight(0xffaa4c, 3.2, 14, 1.65);
  sweetLight.position.set(-15.8, 2.85, -2.55);
  group.add(sweetLight);

  // 2.4 【西中 x: -9.5, z: -3.8】紫蓝星空占星帐篷与悬浮鎏金塔罗牌
  const astroGroup = new THREE.Group();
  astroGroup.position.set(-9.5, 0, -3.8);
  group.add(astroGroup);

  const tentMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: astroTentTex,
    roughness: 0.78,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  // 八棱锥高耸尖顶帷帐
  const tentRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.75, 3.2, 8, 1, true)), tentMat);
  tentRoof.position.y = 3.85;
  tentRoof.castShadow = true;
  const tentWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.7, 2.35, 8, 1, true, Math.PI * 0.25, Math.PI * 1.5)), tentMat);
  tentWall.position.y = 1.175;
  astroGroup.add(tentRoof, tentWall);

  // 帐顶鎏金新月尖饰与两侧束起门帘立柱
  const crescentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.05, 8, 20, Math.PI * 1.45)), brassMat);
  crescentRing.position.set(0, 5.75, 0);
  crescentRing.rotation.z = 0.5;
  const tentPoleTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.65, 8)), brassMat);
  tentPoleTop.position.y = 5.4;
  astroGroup.add(crescentRing, tentPoleTop);

  // 帐前鎏金门帘横杆 + 两侧垂坠天鹅绒束帘 + 细金丝串珠帘（杜绝悬空散珠！）
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 3.15, 8)), brassMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, 2.38, 2.28);
  astroGroup.add(curtainRod);
  [-1, 1].forEach((side) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 8)), brassMat);
    finial.position.set(side * 1.60, 2.38, 2.28);
    const swagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.48, 2.36, 2.26),
      new THREE.Vector3(side * 1.38, 1.56, 2.24),
      new THREE.Vector3(side * 1.62, 1.05, 2.18),
      new THREE.Vector3(side * 1.72, 0.12, 2.08),
    ]);
    const swag = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.14, 8, false)), navyVelvetMat);
    const tieRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.022, 6, 16)), brassMat);
    tieRing.rotation.x = Math.PI * 0.42;
    tieRing.position.set(side * 1.58, 1.12, 2.20);
    astroGroup.add(finial, swag, tieRing);
  });

  const beadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65,
  }));
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
  for (let i = 0; i < 9; i++) {
    const bx = -1.35 + i * 0.34;
    const dropCnt = 2 + Math.abs(i - 4);
    const cordLen = dropCnt * 0.19 + 0.10;
    const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, cordLen, 5)), brassMat);
    cord.position.set(bx, 2.38 - cordLen * 0.5, 2.28);
    astroGroup.add(cord);
    for (let k = 0; k < dropCnt; k++) {
      const bd = new THREE.Mesh(beadGeo, beadMat);
      bd.position.set(bx, 2.24 - k * 0.19, 2.28);
      astroGroup.add(bd);
    }
  }

  // 占星圆桌 + 深紫天鹅绒桌布 + 发光水晶占卜球 + 三张悬浮鎏金塔罗牌
  const astroTable = new THREE.Group();
  astroTable.position.set(0, 0, 1.55);
  astroGroup.add(astroTable);

  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b1d70, roughness: 0.85 }));
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.84, 0.96, 0.94, 16)), velvetMat);
  tableCloth.position.y = 0.47;
  const clothGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.85, 0.025, 6, 24)), brassMat);
  clothGoldTrim.rotation.x = Math.PI * 0.5;
  clothGoldTrim.position.y = 0.94;
  const crystalPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.18, 12)), brassMat);
  crystalPedestal.position.y = 1.03;
  astroTable.add(tableCloth, clothGoldTrim, crystalPedestal);

  const crystalBallMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x6366f1,
    emissiveIntensity: 0.95,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const crystalBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 20, 16)), crystalBallMat);
  crystalBall.position.y = 1.34;
  astroTable.add(crystalBall);

  const crystalHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crystalHalo = new THREE.Sprite(crystalHaloMat);
  crystalHalo.position.y = 1.34;
  crystalHalo.scale.set(1.65, 1.65, 1);
  astroTable.add(crystalHalo);

  // 占星命运扩散光环（抽牌瞬间向外扩散）
  const tarotRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tarotRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 32)), tarotRingMat);
  tarotRing.rotation.x = -Math.PI * 0.5;
  tarotRing.position.y = 1.38;
  astroTable.add(tarotRing);

  // 三张悬浮微颤的高精蓝金星月塔罗牌（独立自绘星象大阿卡纳牌面 + 鎏金雕框，零素青方块！）
  const tarotCards = [];
  const cardFaceGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.36));
  const cardCoreGeo = tracker.geo(new THREE.BoxGeometry(0.255, 0.375, 0.012));
  for (let i = 0; i < 3; i++) {
    const cardTex = createTarotCardTexture(THREE, tracker, i);
    const cm = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cardTex,
      emissiveMap: cardTex,
      emissive: new THREE.Color(0xffe9b0),
      emissiveIntensity: 0.32,
      roughness: 0.32,
      metalness: 0.22,
    }));
    const card = new THREE.Group();
    const core = new THREE.Mesh(cardCoreGeo, brassMat);
    const front = new THREE.Mesh(cardFaceGeo, cm);
    front.position.z = 0.0072;
    const back = new THREE.Mesh(cardFaceGeo, cm);
    back.rotation.y = Math.PI;
    back.position.z = -0.0072;
    card.add(core, front, back);
    astroTable.add(card);
    tarotCards.push({ mesh: card, mat: cm, idx: i });
  }

  // 黄铜桌侧星盘小道具
  const miniAstrolabe = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.018, 6, 18)), brassMat);
  miniAstrolabe.position.set(0.54, 1.12, 0.16);
  miniAstrolabe.rotation.set(0.4, 0.5, 0);
  astroTable.add(miniAstrolabe);

  // 占星帐篷西侧独立锻铁黄铜悬吊卷轴店招（sign_scroll_shop，1.6:1 精准比例，零穿模且与蜜糖屋彻底区分）
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const astroSignPost = new THREE.Group();
    astroSignPost.name = 'star_plaza_sign_scroll_shop';
    astroSignPost.position.set(-2.92, 0, 1.62);
    astroSignPost.rotation.y = 0.16;
    const spPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.20, 0.22, 8)), carvedMarbleMat);
    spPlinth.position.y = 0.11;
    const spPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 3.05, 8)), darkIronMat);
    spPole.position.y = 1.62;
    const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), brassMat);
    spFinial.position.y = 3.22;
    const spCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 6, 12)), brassMat);
    spCollar.rotation.x = Math.PI * 0.5;
    spCollar.position.y = 2.98;
    astroSignPost.add(spPlinth, spPole, spFinial, spCollar);

    const scrollPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'sign_scroll_shop',
      width: 1.18,
      height: 0.78,
      depth: 0.055,
      frameStyle: 'iron',
      mounting: 'hanging',
      labelPlate: false,
    });
    // mounting: 'hanging' 左侧卷草托臂锚点在 x = -hw - 0.22 = -0.81，精准焊固于立柱 x = 0！
    scrollPlaque.position.set(0.81, 2.38, 0);
    const scrollSignMat = configureFestivalSignMat(scrollPlaque, 0.14);
    astroSignPost.add(scrollPlaque);
    astroGroup.add(astroSignPost);
    hangingSignEntries.push({ plaque: scrollPlaque, mat: scrollSignMat, phase: 1.9 });
  }

  // [PointLight #2] 占星帐篷秘紫星光
  const astroLight = new THREE.PointLight(0x9b8cff, 2.8, 12, 1.65);
  astroLight.position.set(-9.5, 2.75, -2.35);
  group.add(astroLight);

  // 2.5 【偏西中 x: -4.2, z: -2.4】祈愿天灯制作桌（刺绣丝绸垂边桌布 + 叠放宣纸灯坯/竹箍 + 雕凹墨砚瓷笔山毛笔 + 车制竹骨示范花灯）
  const lanternDeskGroup = new THREE.Group();
  lanternDeskGroup.position.set(-4.2, 0, -2.4);
  group.add(lanternDeskGroup);

  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 0.1, 1.1)), warmWoodMat);
  deskTop.position.y = 0.88;
  deskTop.castShadow = true;
  const deskApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.12, 0.92)), darkWoodMat);
  deskApron.position.y = 0.78;
  lanternDeskGroup.add(deskTop, deskApron);

  // 刺绣雪瓷蓝金丝绸桌布（桌面 + 四周垂坠织布裙摆与淡金流苏滚边）
  const deskClothTex = createLanternDeskClothTexture(THREE, tracker);
  const deskClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deskClothTex,
    roughness: 0.76,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const deskRunner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.04, 1.14)), deskClothMat);
  deskRunner.rotation.x = -Math.PI * 0.5;
  deskRunner.position.y = 0.935;
  lanternDeskGroup.add(deskRunner);

  // 前后垂挂桌布裙摆（带柔和自然斜倾 + 金丝滚边）
  [-1, 1].forEach((sz) => {
    const flap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.04, 0.36)), deskClothMat);
    flap.position.set(0, 0.755, sz * 0.585);
    flap.rotation.x = sz * -0.08;
    const hem = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.022, 0.014)), brassMat);
    hem.position.set(0, 0.578, sz * 0.60);
    lanternDeskGroup.add(flap, hem);
  });
  [-1, 1].forEach((sx) => {
    const sideFlap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.14, 0.30)), deskClothMat);
    sideFlap.rotation.y = sx * Math.PI * 0.5;
    sideFlap.position.set(sx * 1.03, 0.785, 0);
    lanternDeskGroup.add(sideFlap);
  });
  [[-1.08, -0.44], [1.08, -0.44], [-1.08, 0.44], [1.08, 0.44]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.86, 10)), darkWoodMat);
    leg.position.set(lx, 0.43, lz);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.06, 10)), brassMat);
    foot.position.set(lx, 0.03, lz);
    lanternDeskGroup.add(leg, foot);
  });

  // 左侧：平叠宣纸祈愿灯坯 + 皇家蓝丝带束结 + 精致竹箍环（彻底淘汰倾倒卫生纸卷！）
  const ricePaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.86 }));
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc89a54, roughness: 0.58, metalness: 0.06 }));
  for (let s = 0; s < 4; s++) {
    const sheet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.016, 0.28)), ricePaperMat);
    sheet.position.set(-0.78 + s * 0.008, 0.945 + s * 0.018, 0.12 - s * 0.006);
    sheet.rotation.y = 0.08 - s * 0.06;
    lanternDeskGroup.add(sheet);
  }
  const stackRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.078, 0.295)), royalBlueEnamelMat);
  stackRibbon.position.set(-0.77, 0.975, 0.11);
  stackRibbon.rotation.y = 0.02;
  lanternDeskGroup.add(stackRibbon);

  // 精细竹箍圈（3 枚错落叠放的轻盈圆竹骨 + 十字细撑丝）
  const hoopGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.010, 8, 24));
  const reedGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.27, 5));
  [
    { x: -0.46, y: 0.946, z: -0.22, rx: Math.PI * 0.5, rz: 0.0 },
    { x: -0.44, y: 0.968, z: -0.20, rx: Math.PI * 0.5, rz: 0.15 },
    { x: -0.62, y: 1.015, z: -0.28, rx: Math.PI * 0.34, rz: -0.24 },
  ].forEach((hp) => {
    const hg = new THREE.Group();
    hg.position.set(hp.x, hp.y, hp.z);
    hg.rotation.set(hp.rx, 0, hp.rz);
    const hoop = new THREE.Mesh(hoopGeo, bambooMat);
    const reedA = new THREE.Mesh(reedGeo, bambooMat);
    const reedB = new THREE.Mesh(reedGeo, bambooMat);
    reedB.rotation.z = Math.PI * 0.5;
    hg.add(hoop, reedA, reedB);
    lanternDeskGroup.add(hg);
  });

  // 右后方：折叠金箔祈愿签碟 + 小木浆糊罐
  const goldLeafDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.025, 16)), carvedMarbleMat);
  goldLeafDish.position.set(0.82, 0.948, -0.18);
  const pastePot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.12, 14)), warmWoodMat);
  pastePot.position.set(0.76, 0.995, 0.06);
  const pasteRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.008, 6, 16)), brassMat);
  pasteRim.rotation.x = Math.PI * 0.5;
  pasteRim.position.set(0.76, 1.055, 0.06);
  lanternDeskGroup.add(goldLeafDish, pastePot, pasteRim);

  // 雕凹石砚台（深凹亮釉墨池 + 雕花砚边 + 墨锭）+ 雪瓷三峰笔山 + 精致狼毫毛笔
  const slateInkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.62, metalness: 0.15 }));
  const glossyInkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x05080f, roughness: 0.05, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04,
  }));
  const inkstoneGroup = new THREE.Group();
  inkstoneGroup.position.set(0.42, 0.935, 0.24);
  inkstoneGroup.rotation.y = -0.14;
  const inkSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.026, 0.30)), slateInkMat);
  inkSlab.position.y = 0.013;
  // 四周雕起砚缘（形成真实下凹墨堂与墨池）
  const rimN = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.022, 0.032)), slateInkMat);
  rimN.position.set(0, 0.034, -0.134);
  const rimS = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.022, 0.032)), slateInkMat);
  rimS.position.set(0, 0.034, 0.134);
  const rimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.022, 0.24)), slateInkMat);
  rimL.position.set(-0.096, 0.034, 0);
  const rimR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.022, 0.24)), slateInkMat);
  rimR.position.set(0.096, 0.034, 0);
  const inkWell = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.155, 0.11)), glossyInkMat);
  inkWell.rotation.x = -Math.PI * 0.5;
  inkWell.position.set(0, 0.029, -0.055);
  const inkStick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.018, 0.11)), slateInkMat);
  inkStick.position.set(-0.06, 0.044, 0.055);
  inkStick.rotation.y = 0.25;
  inkstoneGroup.add(inkSlab, rimN, rimS, rimL, rimR, inkWell, inkStick);

  // 雪瓷三峰小笔山
  const brushRest = new THREE.Group();
  brushRest.position.set(0.64, 0.935, 0.28);
  brushRest.rotation.y = 0.32;
  const restBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.014, 0.034)), carvedMarbleMat);
  restBase.position.y = 0.007;
  [[-0.045, 0.028], [0, 0.046], [0.045, 0.028]].forEach(([px, ph]) => {
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, ph, 10)), carvedMarbleMat);
    peak.position.set(px, 0.012 + ph * 0.5, 0);
    brushRest.add(peak);
  });
  brushRest.add(restBase);

  // 精致竹管狼毫毛笔（竹管 + 象牙笔斗 + 浸墨尖毫）
  const brushGroup = new THREE.Group();
  brushGroup.position.set(0.62, 0.975, 0.28);
  brushGroup.rotation.set(0.06, 0.35, Math.PI * 0.48);
  const brushShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0085, 0.011, 0.30, 8)), bambooMat);
  const brushFerrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0115, 0.0105, 0.028, 8)), carvedMarbleMat);
  brushFerrule.position.y = -0.16;
  const brushTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.0105, 0.052, 8)), slateInkMat);
  brushTip.rotation.x = Math.PI;
  brushTip.position.y = -0.198;
  brushGroup.add(brushShaft, brushFerrule, brushTip);
  lanternDeskGroup.add(inkstoneGroup, brushRest, brushGroup);

  // 桌面上方悬停预热的精雕竹骨示范花灯（LatheGeometry + 丝绸烛芯贴图 + 黄铜箍 + 垂穗）
  const demoLantern = new THREE.Group();
  demoLantern.position.set(0, 1.38, 0);
  const demoPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    map: festLanternTex.map,
    emissive: new THREE.Color(0xffb444),
    emissiveMap: festLanternTex.emissiveMap,
    emissiveIntensity: 1.45,
    roughness: 0.44,
  }));
  const demoProfile = [
    new THREE.Vector2(0.105, -0.24),
    new THREE.Vector2(0.168, -0.18),
    new THREE.Vector2(0.228, -0.05),
    new THREE.Vector2(0.232, 0.08),
    new THREE.Vector2(0.192, 0.19),
    new THREE.Vector2(0.118, 0.25),
  ];
  const demoShell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(demoProfile, 16)), demoPaperMat);
  const demoRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 8, 20)), brassMat);
  demoRim.rotation.x = Math.PI * 0.5;
  demoRim.position.y = -0.238;
  const demoTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.012, 8, 20)), brassMat);
  demoTopRim.rotation.x = Math.PI * 0.5;
  demoTopRim.position.y = 0.248;
  const demoFlame = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }))
  );
  demoFlame.position.y = -0.15;
  const demoTassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.024, 0.14, 7)), lanternTasselMat);
  demoTassel.position.y = -0.32;
  const demoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc04d,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const demoGlow = new THREE.Sprite(demoGlowMat);
  demoGlow.scale.set(1.35, 1.35, 1);
  demoLantern.add(demoShell, demoRim, demoTopRim, demoFlame, demoTassel, demoGlow);
  lanternDeskGroup.add(demoLantern);

  // [PointLight #3] 天灯祈愿桌暖金主光
  const deskLight = new THREE.PointLight(0xffcb66, 2.9, 12, 1.65);
  deskLight.position.set(-4.2, 2.55, -1.6);
  group.add(deskLight);

  // 2.6 【中段 x: 0.4, z: -4.2】宏伟星辰祭魔导日晷喷泉（32段圆润精雕空心水池 + 深蓝马赛克池底 + 发光GLSL星河池水 + 优雅抛物水柱 + 雕花黄铜摇篮托举天球仪）
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0.4, 0, -4.2);
  group.add(fountainGroup);

  // 32 段圆润阶梯雪瓷基座 + LatheGeometry 空心斜切内沿水池池壁（彻底暴露 GLSL 璀璨星河池水！）
  const stepTier0 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.32, 4.52, 0.16, 32)), whiteMarbleMat);
  stepTier0.position.y = 0.08;
  stepTier0.receiveShadow = true;
  const stepBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.88, 4.12, 0.24, 32)), carvedMarbleMat);
  stepBase.position.y = 0.26;
  stepBase.receiveShadow = true;
  const stepGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.86, 0.036, 10, 48)), brassMat);
  stepGoldFillet.rotation.x = Math.PI * 0.5;
  stepGoldFillet.position.y = 0.39;

  // 空心环形喷泉石壁（外立面 → 斜切挑檐 → 圆润池冠 → 斜切内沿 → 内池壁直落至池底 y = 0.72）
  const basinProfile = [
    new THREE.Vector2(3.62, 0.38),
    new THREE.Vector2(3.59, 0.47),
    new THREE.Vector2(3.54, 0.52),
    new THREE.Vector2(3.52, 0.94),
    new THREE.Vector2(3.62, 1.01),
    new THREE.Vector2(3.60, 1.13),
    new THREE.Vector2(3.46, 1.19),
    new THREE.Vector2(3.26, 1.19),
    new THREE.Vector2(3.15, 1.12),
    new THREE.Vector2(3.11, 1.02),
    new THREE.Vector2(3.05, 0.71),
  ];
  const basinWall = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinProfile, 32)), whiteMarbleMat);
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;

  // 喷泉下凹深蓝马赛克内池底（y = 0.72）
  const innerBasinFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b1f4f,
    emissive: new THREE.Color(0x102f7a),
    emissiveIntensity: 0.28,
    roughness: 0.32,
    metalness: 0.22,
  }));
  const innerBasinFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.12, 32)), innerBasinFloorMat);
  innerBasinFloor.rotation.x = -Math.PI * 0.5;
  innerBasinFloor.position.y = 0.72;

  // 喷泉外壁环绕【32段蓝金星纹铜饰浮雕带】+ 顶部鎏金压条环
  const basinBronzeFrieze = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(3.555, 3.575, 0.34, 32, 1, true)),
    starBronzeMat
  );
  basinBronzeFrieze.position.y = 0.72;
  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(3.36, 0.042, 10, 48)), brassMat);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 1.20;
  fountainGroup.add(stepTier0, stepBase, stepGoldFillet, basinWall, innerBasinFloor, basinBronzeFrieze, rimGold);

  // 8 根雕花大理石角柱 + 8 枚齐平贴附外壁（r = 3.63，零半埋穿模！）的立体蓝金星纹铜饰徽章
  for (let i = 0; i < 8; i++) {
    const ca = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cornerPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.78, 0.26)), carvedMarbleMat);
    cornerPil.position.set(Math.cos(ca) * 3.58, 0.76, Math.sin(ca) * 3.58);
    cornerPil.rotation.y = -ca;
    const pilFin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 10, 8)), brassMat);
    pilFin.position.set(Math.cos(ca) * 3.58, 1.24, Math.sin(ca) * 3.58);
    fountainGroup.add(cornerPil, pilFin);

    const fa = (i / 8) * Math.PI * 2;
    const plaque = new THREE.Group();
    plaque.position.set(Math.cos(fa) * 3.63, 0.72, Math.sin(fa) * 3.63);
    plaque.rotation.y = Math.atan2(Math.cos(fa), Math.sin(fa));
    const discEnamel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 16)), royalBlueEnamelMat);
    discEnamel.rotation.x = Math.PI * 0.5;
    const starBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), brassMat);
    starBoss.scale.set(1.0, 1.0, 0.36);
    starBoss.position.z = 0.04;
    const bronzeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 8, 20)), brassMat);
    bronzeRim.position.z = 0.03;
    plaque.add(discEnamel, starBoss, bronzeRim);
    fountainGroup.add(plaque);
  }

  // 自定义 GLSL 璀璨星河蓝池水（置于空心池内 y = 1.03，通透明亮、带星光焦散与雨滴涟漪 + 谐振光波）
  const fountainWaterMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0 },
      uResonance: { value: 0 },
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
      uniform float uResonance;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        vec3 deep = vec3(0.06, 0.22, 0.58);
        vec3 mid = vec3(0.18, 0.58, 0.98);
        vec3 cyan = vec3(0.58, 0.90, 1.0);
        vec3 gold = vec3(0.99, 0.88, 0.52);
        float ripples = sin(r * 28.0 - uTime * 3.8) * 0.5 + 0.5;
        float spiral = sin(a * 8.0 + r * 11.0 - uTime * 2.1) * 0.5 + 0.5;
        vec3 col = mix(deep, mid, 0.40 + ripples * 0.30 + (1.0 - r) * 0.35);
        col += cyan * pow(spiral * ripples, 2.4) * 0.62;
        // 池水细碎星芒与沿池壁柔和折光亮边
        vec2 starCell = fract(vUv * 18.0) - 0.5;
        float starPt = smoothstep(0.16, 0.02, length(starCell)) * (0.5 + 0.5 * sin(uTime * 4.5 + floor(vUv.x * 18.0) * 2.3 + floor(vUv.y * 18.0) * 3.7));
        col += mix(cyan, gold, 0.45) * starPt * 0.52;
        col += cyan * smoothstep(0.84, 0.99, r) * 0.30;
        // 谐振时向外扩散的星河金蓝光波
        float wave = exp(-pow((r - fract(uTime * 0.85)) * 7.5, 2.0)) * uResonance;
        col += mix(cyan, gold, 0.55) * (wave * 1.25 + uResonance * 0.28);
        // 雨滴微涟漪
        if (uRain > 0.05) {
          vec2 g = fract(vUv * 9.0) - 0.5;
          float rr = length(g);
          float drop = smoothstep(0.04, 0.0, abs(rr - fract(uTime * 1.6 + floor(vUv.x * 9.0) * 0.37) * 0.42));
          col += vec3(0.82, 0.95, 1.0) * drop * uRain * 0.45;
        }
        gl_FragColor = vec4(col, 0.90);
      }
    `,
  }));
  const fountainWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(3.11, 48)), fountainWaterMat);
  fountainWater.rotation.x = -Math.PI * 0.5;
  fountainWater.position.y = 1.03;
  fountainGroup.add(fountainWater);

  // 8 道优雅晶莹的抛物线水柱弧线（上承水盘流泻入池 + 外缘 8 道回喷水弧）
  const waterArcMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(0x5ec6ff),
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperJetCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.16, 2.86, sa * 1.16),
      new THREE.Vector3(ca * 1.98, 2.62, sa * 1.98),
      new THREE.Vector3(ca * 2.46, 1.03, sa * 2.46)
    );
    const upperJet = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperJetCurve, 14, 0.022, 6, false)), waterArcMat);
    const rimJetCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 2.94, 1.12, sa * 2.94),
      new THREE.Vector3(ca * 2.28, 2.02, sa * 2.28),
      new THREE.Vector3(ca * 1.62, 1.03, sa * 1.62)
    );
    const rimJet = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rimJetCurve, 12, 0.018, 6, false)), waterArcMat);
    fountainGroup.add(upperJet, rimJet);
  }

  // 中央 28–32 段圆润线脚雕花石柱 + 蓝金星纹铜环 + 上层承水盘 + 雕花黄铜天球仪托架摇篮
  const pedBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.16, 0.48, 28)), carvedMarbleMat);
  pedBase.position.y = 0.94;
  const centerPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.82, 1.65, 28)), whiteMarbleMat);
  centerPedestal.position.y = 1.78;
  const pedBronzeBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.71, 0.77, 0.36, 28, 1, true)), starBronzeMat);
  pedBronzeBand.position.y = 1.72;
  const bowlProfile = [
    new THREE.Vector2(0.48, 2.46),
    new THREE.Vector2(0.74, 2.58),
    new THREE.Vector2(1.16, 2.74),
    new THREE.Vector2(1.24, 2.86),
    new THREE.Vector2(1.14, 2.90),
    new THREE.Vector2(1.06, 2.82),
    new THREE.Vector2(0.36, 2.76),
  ];
  const bowlUpper = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 32)), carvedMarbleMat);
  const bowlUpperWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.08, 28)), fountainWaterMat);
  bowlUpperWater.rotation.x = -Math.PI * 0.5;
  bowlUpperWater.position.y = 2.84;
  const bowlGoldLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.044, 10, 36)), brassMat);
  bowlGoldLip.rotation.x = Math.PI * 0.5;
  bowlGoldLip.position.y = 2.88;

  // 雕花黄铜天球仪托架摇篮（稳固承托 y = 4.55 的三层天球仪，绝无悬空与穿模）
  const cradleStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.34, 20)), brassMat);
  cradleStem.position.y = 2.96;
  const cradleCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.036, 8, 24)), brassMat);
  cradleCollar.rotation.x = Math.PI * 0.5;
  cradleCollar.position.y = 3.08;
  fountainGroup.add(pedBase, centerPedestal, pedBronzeBand, bowlUpper, bowlUpperWater, bowlGoldLip, cradleStem, cradleCollar);
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.16, 2.94, sa * 0.16),
      new THREE.Vector3(ca * 0.58, 3.04, sa * 0.58),
      new THREE.Vector3(ca * 0.96, 3.34, sa * 0.96),
      new THREE.Vector3(ca * 1.18, 3.68, sa * 1.18),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.032, 8, false)), brassMat);
    fountainGroup.add(armMesh);
  }

  // 抬高天球仪至 y = 4.55 并缩短斜轴指针至 2.72（下端 y = 3.31 稳高出上水盘 y = 2.90，永不刺穿石盘！）
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 4.55;
  fountainGroup.add(armillaryGroup);

  const armRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.072, 12, 48)), brassMat);
  const armRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.062, 12, 40)), brassMat);
  armRingMid.rotation.x = Math.PI * 0.38;
  const armRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.92, 0.052, 10, 36)), brassMat);
  armRingInner.rotation.y = Math.PI * 0.42;

  const gnomonPivot = new THREE.Group();
  gnomonPivot.rotation.z = 0.42;
  const gnomonRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 2.72, 12)), brassMat);
  const gnomonArrow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.082, 0.24, 8)), brassMat);
  gnomonArrow.position.y = 1.44;
  const gnomonOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 10, 10)), brassMat);
  gnomonOrb.position.y = -1.36;
  gnomonPivot.add(gnomonRod, gnomonArrow, gnomonOrb);
  armillaryGroup.add(armRingOuter, armRingMid, armRingInner, gnomonPivot);

  // 在外环点缀 12 颗微亮星座钉
  const studMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(studGeo, studMat);
    st.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
    armRingOuter.add(st);
  }

  // 天球仪核心：多面体璀璨水晶晶簇 + 精巧星芒金环（彻底升级自单一八面体）
  const sundialCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 1.4,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    flatShading: true,
  }));
  const sundialCore = new THREE.Group();
  const coreHeart = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.30, 0)), sundialCoreMat);
  coreHeart.scale.set(0.95, 1.38, 0.95);
  sundialCore.add(coreHeart);
  const shardGeo = tracker.geo(new THREE.CylinderGeometry(0.0, 0.11, 0.44, 6));
  const shardSpecs = [
    { pos: [0.16, 0.12, 0.10], rot: [0.35, 0.2, -0.58], s: 0.92 },
    { pos: [-0.17, 0.08, 0.09], rot: [0.28, -0.3, 0.62], s: 0.86 },
    { pos: [0.05, 0.10, -0.18], rot: [-0.62, 0.1, -0.18], s: 0.88 },
    { pos: [-0.10, -0.16, -0.10], rot: [2.55, 0.4, 0.35], s: 0.78 },
    { pos: [0.12, -0.15, 0.12], rot: [-2.45, -0.2, -0.45], s: 0.76 },
  ];
  shardSpecs.forEach((sh) => {
    const m = new THREE.Mesh(shardGeo, sundialCoreMat);
    m.position.set(...sh.pos);
    m.rotation.set(...sh.rot);
    m.scale.setScalar(sh.s);
    sundialCore.add(m);
  });
  const coreStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.018, 8, 36)), brassMat);
  coreStarRing.rotation.set(0.45, 0.25, 0);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), studMat);
    pip.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
    coreStarRing.add(pip);
  }
  sundialCore.add(coreStarRing);
  armillaryGroup.add(sundialCore);

  const sundialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sundialHalo = new THREE.Sprite(sundialHaloMat);
  sundialHalo.scale.set(3.2, 3.2, 1);
  armillaryGroup.add(sundialHalo);

  // 喷泉 64 颗抛物线水珠粒子（16 股 × 4 颗，Points 零开销）
  const jetCount = 64;
  const jetPos = new Float32Array(jetCount * 3);
  const jetGeo = tracker.geo(new THREE.BufferGeometry());
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  const jetMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkTex,
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const jetPoints = new THREE.Points(jetGeo, jetMat);
  fountainGroup.add(jetPoints);

  // [PointLight #4] 中央魔导日晷喷泉苍蓝主光
  const fountainLight = new THREE.PointLight(0x60a5fa, 3.6, 16, 1.55);
  fountainLight.position.set(0.4, 3.85, -3.2);
  group.add(fountainLight);

  // 2.7 【东段 x: 13.5, z: -4.6】多阶石线脚星祭登舟礼台 + 蓝金星纹铜饰 + 精巧华丽「浮空魔导飞舟」
  const dockGroup = new THREE.Group();
  dockGroup.position.set(13.5, 0, -4.6);
  group.add(dockGroup);

  // 多阶白石线脚登舟礼台 + 蓝金星纹铜饰腰带 + 两侧大理石宝瓶护栏
  const tier0 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.3, 0.16, 5.9)), carvedMarbleMat);
  tier0.position.y = 0.08;
  tier0.receiveShadow = true;
  const tier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.8, 0.46, 5.4)), whiteMarbleMat);
  tier1.position.y = 0.39;
  tier1.receiveShadow = true;
  const tier1Cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.02, 0.1, 5.62)), carvedMarbleMat);
  tier1Cornice.position.y = 0.65;
  const tier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.6, 0.48, 4.4)), whiteMarbleMat);
  tier2.position.y = 0.88;
  tier2.receiveShadow = true;
  const stageBronzeApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.68, 0.3, 4.48)), starBronzeMat);
  stageBronzeApron.position.y = 0.88;
  dockGroup.add(tier0, tier1, tier1Cornice, tier2, stageBronzeApron);

  // 舞台前缘两翼大理石宝瓶护栏（留空中央登舟礼阶）
  buildMarbleVaseBalustrade(dockGroup, { x0: -4.7, x1: -1.9, yBase: 1.1, z: 2.12, step: 0.46 });
  buildMarbleVaseBalustrade(dockGroup, { x0: 1.9, x1: 4.7, yBase: 1.1, z: 2.12, step: 0.46 });

  // 平台正前方三阶礼梯与两侧雕花石阶颊墙
  for (let s = 0; s < 3; s++) {
    const stp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4 - s * 0.2, 0.24, 0.52)), carvedMarbleMat);
    stp.position.set(0, 0.12 + s * 0.26, 2.95 - s * 0.42);
    dockGroup.add(stp);
  }
  const deckGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.76, 0.09, 4.56)), brassMat);
  deckGoldTrim.position.y = 1.12;
  dockGroup.add(deckGoldTrim);

  // 6 根黄铜系泊柱 + 红蓝魔导航标灯
  const beaconMats = [];
  [[-4.4, 1.9], [4.4, 1.9], [-4.4, -1.9], [4.4, -1.9], [-2.0, 1.9], [2.0, 1.9]].forEach(([bx, bz], idx) => {
    const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.15, 0.88, 10)), brassMat);
    bollard.position.set(bx, 1.54, bz);
    const bm = tracker.mat(new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x38bdf8 : 0xf43f5e }));
    const lampTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 8, 8)), bm);
    lampTop.position.set(bx, 2.04, bz);
    dockGroup.add(bollard, lampTop);
    beaconMats.push(bm);
  });

  // 高台前方黄铜魔导试启动控制台（玩家 [E] 交互实体！）
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-0.7, 0, 3.35);
  dockGroup.add(consoleGroup);
  const conBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.12, 0.62)), darkIronMat);
  conBase.position.y = 0.56;
  const conPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.14, 0.58)), brassMat);
  conPanel.position.set(0, 1.15, 0.04);
  conPanel.rotation.x = 0.34;
  const conGaugeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const conGauge = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.16, 16)), conGaugeMat);
  conGauge.position.set(-0.2, 1.24, 0.08);
  conGauge.rotation.x = -Math.PI * 0.5 + 0.34;
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.24, 1.18, 0.06);
  const leverArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6)), brassMat);
  leverArm.position.y = 0.2;
  const leverKnobMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const leverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), leverKnobMat);
  leverKnob.position.y = 0.42;
  leverPivot.add(leverArm, leverKnob);
  leverPivot.rotation.x = -0.35;
  consoleGroup.add(conBase, conPanel, conGauge, leverPivot);

  // ----- 精巧华丽「浮空魔导飞舟」（总长 ~10.8m，悬停于高台之上） -----
  const airshipGroup = new THREE.Group();
  airshipGroup.position.set(13.5, 2.95, -4.6);
  group.add(airshipGroup);

  const hullMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: airshipHullTex,
    roughness: 0.34,
    metalness: 0.24,
  }));
  wetSurfaces.push({ mat: hullMat, dryRough: 0.34, wetRough: 0.14, dryMetal: 0.24, wetMetal: 0.38 });

  // 流线型主船体：24 段平滑曲面龙骨前艏/后艉 + 船舯 + 鎏金舷侧护条 + 优雅弧形船首龙骨
  const hullMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.5, 1.48, 2.34)), hullMat);
  hullMid.castShadow = true;
  airshipGroup.add(hullMid);

  const bowProfile = [
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.18, 0.56),
    new THREE.Vector2(1.04, 1.18),
    new THREE.Vector2(0.80, 1.78),
    new THREE.Vector2(0.48, 2.34),
    new THREE.Vector2(0.18, 2.74),
    new THREE.Vector2(0.02, 2.94),
  ];
  const hullBow = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowProfile, 24)), hullMat);
  hullBow.rotation.z = Math.PI * 0.5;
  hullBow.scale.set(0.62, 1.0, 0.96);
  hullBow.position.set(-2.72, 0.02, 0);
  hullBow.castShadow = true;
  airshipGroup.add(hullBow);

  const sternProfile = [
    new THREE.Vector2(1.20, 0.0),
    new THREE.Vector2(1.14, 0.54),
    new THREE.Vector2(0.98, 1.12),
    new THREE.Vector2(0.74, 1.68),
    new THREE.Vector2(0.48, 2.12),
    new THREE.Vector2(0.26, 2.34),
    new THREE.Vector2(0.02, 2.40),
  ];
  const hullStern = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(sternProfile, 24)), hullMat);
  hullStern.rotation.z = -Math.PI * 0.5;
  hullStern.scale.set(0.62, 1.0, 0.95);
  hullStern.position.set(2.72, 0.04, 0);
  hullStern.castShadow = true;
  airshipGroup.add(hullStern);

  // 左右舷鎏金流线护条（沿船艏至船艉一气呵成）+ 底部弧形鎏金龙骨与上翘船首斜桅
  [-1, 1].forEach((side) => {
    const upperStrakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.45, 0.14, side * 0.14),
      new THREE.Vector3(-3.80, 0.52, side * 1.02),
      new THREE.Vector3(-2.40, 0.62, side * 1.18),
      new THREE.Vector3(2.40, 0.62, side * 1.18),
      new THREE.Vector3(3.85, 0.52, side * 0.96),
      new THREE.Vector3(4.92, 0.16, side * 0.22),
    ]);
    const lowerStrakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.25, -0.04, side * 0.12),
      new THREE.Vector3(-3.65, -0.10, side * 1.04),
      new THREE.Vector3(-2.40, -0.06, side * 1.19),
      new THREE.Vector3(2.40, -0.06, side * 1.19),
      new THREE.Vector3(3.75, -0.08, side * 0.98),
      new THREE.Vector3(4.85, -0.02, side * 0.24),
    ]);
    airshipGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperStrakeCurve, 28, 0.045, 8, false)), brassMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerStrakeCurve, 28, 0.036, 8, false)), brassMat)
    );
  });

  const keelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.35, 0.68, 0),
    new THREE.Vector3(-5.30, 0.08, 0),
    new THREE.Vector3(-3.60, -0.78, 0),
    new THREE.Vector3(0.0, -0.84, 0),
    new THREE.Vector3(3.60, -0.76, 0),
    new THREE.Vector3(4.95, -0.10, 0),
  ]);
  const keel = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(keelCurve, 28, 0.105, 8, false)), brassMat);
  const bowsprit = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.11, 1.88, 12)), brassMat);
  bowsprit.rotation.z = Math.PI * 0.5 + 0.24;
  bowsprit.position.set(-5.88, 0.54, 0);
  airshipGroup.add(keel, bowsprit);

  // 船首精雕流羽星翼船首像（ExtrudeGeometry 掠翼飞羽轮廓 + 鎏金前缘羽脊饰条 + 冰蓝航行灯）
  const figureheadMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.18,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));
  const starWingShape = new THREE.Shape();
  starWingShape.moveTo(0.0, 0.0);
  starWingShape.bezierCurveTo(0.32, 0.22, 0.92, 0.44, 1.52, 0.48); // 上掠前缘
  starWingShape.bezierCurveTo(1.28, 0.26, 1.06, 0.20, 0.88, 0.18); // 第一片主羽
  starWingShape.bezierCurveTo(1.06, 0.10, 1.18, 0.08, 1.24, 0.06);
  starWingShape.bezierCurveTo(1.02, -0.02, 0.80, -0.04, 0.66, -0.04); // 第二片羽
  starWingShape.bezierCurveTo(0.82, -0.11, 0.92, -0.14, 0.96, -0.15);
  starWingShape.bezierCurveTo(0.72, -0.22, 0.48, -0.22, 0.36, -0.20); // 第三片羽
  starWingShape.bezierCurveTo(0.46, -0.27, 0.54, -0.30, 0.56, -0.31);
  starWingShape.bezierCurveTo(0.30, -0.34, 0.10, -0.24, 0.0, -0.12);
  starWingShape.closePath();
  const starWingGeo = tracker.geo(new THREE.ExtrudeGeometry(starWingShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  const wingTrimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.02),
    new THREE.Vector3(0.45, 0.24, 0.02),
    new THREE.Vector3(0.98, 0.42, 0.02),
    new THREE.Vector3(1.52, 0.48, 0.02),
  ]);
  const wingTrimGeo = tracker.geo(new THREE.TubeGeometry(wingTrimCurve, 16, 0.024, 8, false));
  const wingSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.04, 0.022),
    new THREE.Vector3(0.54, 0.04, 0.022),
    new THREE.Vector3(1.16, 0.07, 0.022),
  ]);
  const wingSpineGeo = tracker.geo(new THREE.TubeGeometry(wingSpineCurve, 12, 0.015, 6, false));

  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(-5.32, 0.28, side * 0.22);
    wg.rotation.y = side * -0.44;
    wg.rotation.z = 0.06;
    wg.rotation.x = side * 0.18;
    const wingMesh = new THREE.Mesh(starWingGeo, figureheadMat);
    const wingTrim = new THREE.Mesh(wingTrimGeo, brassMat);
    const wingSpine = new THREE.Mesh(wingSpineGeo, brassMat);
    wg.add(wingMesh, wingTrim, wingSpine);
    airshipGroup.add(wg);
  });
  const bowCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.026, 8, 20)), brassMat);
  bowCrest.rotation.y = Math.PI * 0.5;
  bowCrest.position.set(-5.42, 0.28, 0);
  const bowLamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 12)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc })));
  bowLamp.position.set(-6.76, 0.76, 0);
  airshipGroup.add(bowCrest, bowLamp);

  // 船顶甲板、雕花护栏与木质驾驶舱 + 多辐舵轮
  const deckFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 0.12, 2.25)), warmWoodMat);
  deckFloor.position.set(0.1, 0.76, 0);
  airshipGroup.add(deckFloor);

  [-1.08, 1.08].forEach((rz) => {
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 0.07, 0.07)), brassMat);
    topRail.position.set(0.1, 1.24, rz);
    airshipGroup.add(topRail);
    for (let i = 0; i < 8; i++) {
      const rp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 6)), brassMat);
      rp.position.set(-2.9 + i * 0.86, 1.0, rz);
      airshipGroup.add(rp);
    }
  });

  // 驾驶舱与发光琉璃窗 + 舵轮
  const cabinBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 1.18, 1.65)), navyVelvetMat);
  cabinBody.position.set(1.35, 1.38, 0);
  const cabinRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.95, 1.05, 2.55, 12, 1, false, 0, Math.PI)), brassMat);
  cabinRoof.rotation.z = Math.PI * 0.5;
  cabinRoof.position.set(1.35, 1.96, 0);
  const cabinWin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.44, 1.48)), warmWinMat);
  cabinWin.position.set(1.35, 1.52, 0);
  airshipGroup.add(cabinBody, cabinRoof, cabinWin);

  // 船甲板多辐木质舵轮
  const helmGroup = new THREE.Group();
  helmGroup.position.set(-0.35, 1.28, 0);
  const helmRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.035, 8, 20)), warmWoodMat);
  helmRim.rotation.y = Math.PI * 0.5;
  helmGroup.add(helmRim);
  for (let i = 0; i < 6; i++) {
    const spk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 5)), brassMat);
    spk.rotation.x = (i / 6) * Math.PI;
    helmGroup.add(spk);
  }
  airshipGroup.add(helmGroup);

  // 船艉飘扬的圣阿斯拉冰蓝星辰三角旌旗
  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 2.4, 8)), brassMat);
  mast.position.set(3.2, 1.95, 0);
  const pennantMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.5,
  }));
  const pennant = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.65, 0.65, 6, 1)), pennantMat);
  pennant.position.set(4.02, 2.72, 0);
  airshipGroup.add(mast, pennant);
  flags.push(pennant);

  // 3 组可高速旋转的黄铜多叶螺旋桨（左右舷吊臂 + 船艉主推进器）
  const propellers = [];
  const propSpecs = [
    { x: -0.6, y: 0.12, z: 1.88, scale: 1.0, axis: 'x' },
    { x: -0.6, y: 0.12, z: -1.88, scale: 1.0, axis: 'x' },
    { x: 5.25, y: 0.22, z: 0, scale: 1.15, axis: 'x' },
  ];
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.05, 0.92, 0.17));
  propSpecs.forEach((ps) => {
    // 吊臂与引擎外壳
    if (ps.z !== 0) {
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.22, Math.abs(ps.z))), brassMat);
      strut.position.set(ps.x, ps.y, ps.z * 0.5);
      airshipGroup.add(strut);
    }
    const pod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.96, 10)), brassMat);
    pod.rotation.z = Math.PI * 0.5;
    pod.position.set(ps.x, ps.y, ps.z);
    airshipGroup.add(pod);

    const rotor = new THREE.Group();
    rotor.position.set(ps.z === 0 ? ps.x + 0.54 : ps.x - 0.52, ps.y, ps.z);
    const hub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.12 * ps.scale, 8, 8)), brassMat);
    rotor.add(hub);
    for (let b = 0; b < 4; b++) {
      const bl = new THREE.Mesh(bladeGeo, brassMat);
      bl.rotation.x = (b / 4) * Math.PI * 2;
      bl.scale.setScalar(ps.scale);
      rotor.add(bl);
    }
    airshipGroup.add(rotor);
    propellers.push(rotor);
  });

  // 两对优雅半透明发光魔导星翼帆
  const wingSailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    roughness: 0.15,
  }));
  const wingSails = [];
  [-1, 1].forEach((side) => {
    const wg = new THREE.Group();
    wg.position.set(0.35, 0.65, side * 1.16);
    const spar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.05, 2.8, 6)), brassMat);
    spar.rotation.x = side * Math.PI * 0.38;
    spar.position.set(0, 0.42, side * 1.1);
    const sail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.75, 1.45)), wingSailMat);
    sail.position.set(0.35, 0.45, side * 1.25);
    sail.rotation.x = side * 0.92;
    wg.add(spar, sail);
    airshipGroup.add(wg);
    wingSails.push({ grp: wg, side });
  });

  // 船腹硕大冰蓝浮空魔导晶核 + 两圈高速自转魔纹光环 + GLSL 浮空能量光锥
  const coreMount = new THREE.Group();
  coreMount.position.set(0, -1.25, 0);
  airshipGroup.add(coreMount);

  const airshipCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.9,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
  }));
  const airshipCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 0)), airshipCoreMat);
  airshipCore.scale.set(1.15, 1.35, 1.15);
  coreMount.add(airshipCore);

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.15, 0.045, 8, 36)), runeRingMat);
  coreRingA.rotation.x = Math.PI * 0.5;
  const coreRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.52, 0.035, 8, 40)), runeRingMat);
  coreRingB.rotation.x = Math.PI * 0.5;
  coreRingB.position.y = -0.25;
  coreMount.add(coreRingA, coreRingB);

  const coreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(3.8, 3.8, 1);
  coreMount.add(coreHalo);

  // 向下投射的浮空魔导能量光锥（H.createVolumetricShaft 自定义 GLSL 着色器）
  const levitationCone = H.createVolumetricShaft(tracker, {
    topR: 0.52,
    botR: 2.35,
    height: 3.4,
    color: 0x38bdf8,
    opacity: 0.34,
  });
  levitationCone.mesh.position.set(0, -1.65, 0);
  coreMount.add(levitationCone.mesh);

  // [PointLight #5] 浮空魔导飞舟蓝晶魔核主光
  const airshipLight = new THREE.PointLight(0x38bdf8, 4.2, 18, 1.5);
  airshipLight.position.set(13.5, 2.3, -3.6);
  group.add(airshipLight);

  // [PointLight #6] 东侧学院礼宾红毯与星门暖金灯
  const eastArchLight = new THREE.PointLight(0xffc978, 3.0, 14, 1.6);
  eastArchLight.position.set(20.4, 3.9, -0.5);
  group.add(eastArchLight);

  /* ==========================================================================
   * 阶段 3：高质量化 — 背景 28 盏远空天灯 + 玩家放飞祈愿天灯池 + 3D 物理弹道烟花系统
   * ========================================================================== */

  // 3.1 夜空持续缓慢升起的 28 盏远空背景祈愿天灯（InstancedMesh + Points 柔光 = 2 DrawCall）
  const bgLanternCount = 28;
  const bgLanternGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 0.52, 7));
  const bgLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffc05c }));
  const bgLanternInst = new THREE.InstancedMesh(bgLanternGeo, bgLanternMat, bgLanternCount);
  group.add(bgLanternInst);

  const bgGlowPos = new Float32Array(bgLanternCount * 3);
  const bgGlowGeo = tracker.geo(new THREE.BufferGeometry());
  bgGlowGeo.setAttribute('position', new THREE.BufferAttribute(bgGlowPos, 3));
  const bgGlowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffb347,
    size: 2.8,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bgGlowPoints = new THREE.Points(bgGlowGeo, bgGlowMat);
  group.add(bgGlowPoints);

  const bgLanterns = [];
  for (let i = 0; i < bgLanternCount; i++) {
    bgLanterns.push({
      x: -26 + rng() * 52,
      y: 3.5 + rng() * 24,
      z: -15 - rng() * 22,
      vy: 0.36 + rng() * 0.34,
      drift: (rng() - 0.5) * 0.25,
      phase: rng() * Math.PI * 2,
      scale: 0.72 + rng() * 0.65,
    });
  }

  // 3.2 【创意亮点① 视觉实体】玩家亲手点燃放飞的 3D 祈愿天灯池（最多 12 盏同屏齐飞！）
  const WISH_POOL_SIZE = 12;
  const wishLanternPool = [];
  const wishShellGeo = tracker.geo(new THREE.CylinderGeometry(0.25, 0.16, 0.54, 8));
  const wishRimGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.015, 6, 16));
  const wishFlameGeo = tracker.geo(new THREE.SphereGeometry(0.065, 6, 6));
  const wishFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));

  for (let i = 0; i < WISH_POOL_SIZE; i++) {
    const wg = new THREE.Group();
    wg.visible = false;
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.96,
    }));
    const shell = new THREE.Mesh(wishShellGeo, pMat);
    const rim = new THREE.Mesh(wishRimGeo, brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.26;
    const flame = new THREE.Mesh(wishFlameGeo, wishFlameMat);
    flame.position.y = -0.18;
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb74d,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(hMat);
    halo.scale.set(2.1, 2.1, 1);

    // 4 颗尾随金色火星微粒
    const trail = [];
    for (let t = 0; t < 4; t++) {
      const tm = tracker.mat(new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const ts = new THREE.Sprite(tm);
      ts.scale.set(0.22 - t * 0.03, 0.22 - t * 0.03, 1);
      wg.add(ts);
      trail.push({ sp: ts, mat: tm, off: t * 0.9 });
    }
    wg.add(shell, rim, flame, halo);
    group.add(wg);
    wishLanternPool.push({
      group: wg,
      shellMat: pMat,
      haloMat: hMat,
      trail,
      active: false,
      age: 0,
      maxAge: 22,
      baseX: -4.2,
      baseZ: -1.6,
      spiralR: 0.45,
      phase: 0,
      vy: 1.05,
    });
  }
  let wishCursor = 0;

  function launchWishLantern(startX, startZ) {
    const slot = wishLanternPool[wishCursor % WISH_POOL_SIZE];
    wishCursor++;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 20 + Math.random() * 5;
    slot.baseX = startX + (Math.random() - 0.5) * 0.45;
    slot.baseZ = startZ - 0.45;
    slot.spiralR = 0.35 + Math.random() * 0.55;
    slot.phase = Math.random() * Math.PI * 2;
    slot.vy = 0.92 + Math.random() * 0.32;
    const tintList = [0xffcf5c, 0xffb347, 0xffe082, 0xff9e7d];
    const tint = tintList[wishCursor % tintList.length];
    slot.shellMat.color.setHex(tint);
    slot.haloMat.color.setHex(tint);
    slot.group.position.set(slot.baseX, 1.38, slot.baseZ);
    slot.group.scale.setScalar(0.25);
    slot.group.visible = true;
  }

  // 3.3 真实物理弹道 3D 星辰祭节庆烟花粒子系统（6 枚并发 × 72 颗星火 = 432 粒子单 DrawCall）
  const MAX_FIREWORKS = 6;
  const SPARKS_PER_FW = 72;
  const TOTAL_FW_PTS = MAX_FIREWORKS * (SPARKS_PER_FW + 1); // +1 为升空火箭头
  const fwPositions = new Float32Array(TOTAL_FW_PTS * 3);
  const fwColors = new Float32Array(TOTAL_FW_PTS * 3);
  for (let i = 0; i < TOTAL_FW_PTS; i++) fwPositions[i * 3 + 1] = -999;

  const fwGeo = tracker.geo(new THREE.BufferGeometry());
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
  fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
  const fwMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkTex,
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fwPoints = new THREE.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  group.add(fwPoints);

  // [PointLight #7] 高空烟花动态闪光点光源（平时为 0，爆裂瞬间照亮整座星辰祭广场！）
  const fireworkFlashLight = new THREE.PointLight(0x7dd3fc, 0, 42, 1.35);
  fireworkFlashLight.position.set(0, 12, -10);
  group.add(fireworkFlashLight);

  const fwPalettes = [
    [new THREE.Color(0x38bdf8), new THREE.Color(0xfde047)], // 冰蓝 + 香槟金
    [new THREE.Color(0xa78bfa), new THREE.Color(0xf8fafc)], // 星河紫 + 银白
    [new THREE.Color(0xfb7185), new THREE.Color(0xfbbf24)], // 珊瑚玫 + 暖金
    [new THREE.Color(0x60a5fa), new THREE.Color(0x7dd3fc)], // 皇家蓝 + 冰青
    [new THREE.Color(0xf59e0b), new THREE.Color(0xfef08a)], // 流金锦簇
  ];

  const fireworks = [];
  for (let i = 0; i < MAX_FIREWORKS; i++) {
    const sparks = [];
    for (let k = 0; k < SPARKS_PER_FW; k++) {
      sparks.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, col: new THREE.Color() });
    }
    fireworks.push({
      state: 'idle', // 'idle' | 'rising' | 'burst'
      rx: 0, ry: 0, rz: -20,
      vy: 0, targetY: 14,
      age: 0, duration: 2.2,
      paletteIdx: 0,
      pattern: 'peony',
      withSfx: false,
      sparks,
    });
  }
  let fwCursor = 0;

  function launchFirework({ x = 0, z = -20, targetY = 13.5, paletteIdx = -1, pattern = 'peony', withSfx = false } = {}) {
    const fw = fireworks[fwCursor % MAX_FIREWORKS];
    fwCursor++;
    fw.state = 'rising';
    fw.rx = x;
    fw.ry = 2.8;
    fw.rz = z;
    fw.targetY = targetY;
    fw.vy = (targetY - 2.8) / 0.72;
    fw.age = 0;
    fw.duration = pattern === 'willow' ? 2.65 : 2.15;
    fw.paletteIdx = paletteIdx >= 0 ? (paletteIdx % fwPalettes.length) : (fwCursor % fwPalettes.length);
    fw.pattern = pattern;
    fw.withSfx = withSfx;
  }

  function explodeFirework(fw) {
    fw.state = 'burst';
    fw.age = 0;
    const [cA, cB] = fwPalettes[fw.paletteIdx];
    const tiltX = (Math.random() - 0.5) * 0.7;
    const tiltZ = (Math.random() - 0.5) * 0.7;

    for (let k = 0; k < SPARKS_PER_FW; k++) {
      const sp = fw.sparks[k];
      sp.x = fw.rx;
      sp.y = fw.ry;
      sp.z = fw.rz;
      if (fw.pattern === 'ring' && k < 44) {
        const a = (k / 44) * Math.PI * 2;
        const speed = 6.8 + Math.random() * 0.8;
        const lx = Math.cos(a) * speed;
        const ly = Math.sin(a) * speed * Math.cos(tiltX);
        const lz = Math.sin(a) * speed * Math.sin(tiltX);
        sp.vx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
        sp.vy = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
        sp.vz = lz;
        sp.col.copy(cA);
      } else {
        // 黄金螺旋球面分布，绽放极为饱满均匀
        const phi = Math.acos(1 - (2 * (k + 0.5)) / SPARKS_PER_FW);
        const theta = Math.PI * (1 + Math.sqrt(5)) * k;
        const baseSpd = fw.pattern === 'willow' ? 4.4 : 6.4;
        const speed = baseSpd * (0.65 + (k % 3) * 0.22) * (0.9 + Math.random() * 0.2);
        sp.vx = Math.sin(phi) * Math.cos(theta) * speed;
        sp.vy = Math.cos(phi) * speed;
        sp.vz = Math.sin(phi) * Math.sin(theta) * speed;
        sp.col.copy(k % 3 === 0 ? cB : cA);
      }
    }

    // 联动高空动态闪光点光源照亮广场
    fireworkFlashLight.color.copy(cA);
    fireworkFlashLight.position.set(fw.rx, fw.ry - 2.5, fw.rz + 8.0);
    fireworkFlashLight.intensity = fw.withSfx ? 7.8 : 4.2;

    if (fw.withSfx) {
      playSfx('fire');
      scheduleIn(0.08, () => playSfx('chime'));
    }
  }

  /* ==========================================================================
   * 阶段 4：创意化 — 权威 4 出口 + 5 个高质感微交互 + 2 项核心创意亮点 + 艾诺/贝阿特丽丝 NPC
   * ========================================================================== */

  // 4.1 权威 4 个场景出口（严格使用 H.buildPortalsFromMeta）
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      market: { x: -22.2, z: 1.5, spawnX: -19.8, spawnZ: 1.3, color: 0xfbbf24 },
      capital_belltower: { x: -21.8, z: -1.3, spawnX: -19.4, spawnZ: -1.0, color: 0x818cf8 },
      academy_gate: { x: 22.2, z: 1.4, spawnX: 19.8, spawnZ: 1.2, color: 0x38bdf8 },
      auditorium: { x: 21.8, z: -1.3, spawnX: 19.4, spawnZ: -1.0, color: 0xf43f5e },
    },
    SCENE_META.walkBounds
  );
  portalMarkers.forEach((m) => dynamicMarkers.push(m));
  spawns.default = [0.4, 1.35];

  // 互动动画状态变量
  let wishCount = 0;
  let demoLanternFlash = 0;
  let sweetBounce = 0;
  let sweetSignBoost = 0;
  let tarotSpinTimer = 0;
  let tarotSelectedIdx = 1;
  let fountainResonance = 0;
  let lanternWaveTime = -10;
  let airshipLaunchTimer = 0;
  let airshipOverdrive = 0;
  let airshipWobble = 0;
  let nextAutoFwAt = 3.2;

  const wishPoems = [
    '你在金箔纸灯上轻落银毫：「愿姐姐们与家人都平安顺遂，日子像今晚一样暖融融。」天灯摇曳升入星海。',
    '暖橙灯火托起祈愿天灯缓缓旋升：「愿明天也能睡到自然醒，喝到不苦的热红茶与焦糖布丁。」',
    '微风拂过灯穗，祈愿天灯越过王都尖塔：「愿在圣阿斯拉度过的每个春夏秋冬，都有并肩同行的挚友。」',
    '笔尖墨香未散，天灯已汇入璀璨星河：「愿北境的风雪轻一点，所有珍视之人都平安归来。」',
  ];

  const tarotFortunes = [
    '【冰霜星冠 · 悠闲大吉】魔力澄澈如霜镜，今晚适合慢步夜市，连甜品摊老板都会多送一颗糖栗。',
    '【双星并耀 · 姊妹同心】远方维斯特利亚的思念与你同频，羁绊如同永不熄灭的星穹双灯。',
    '【浮空之翼 · 奇遇降临】小心东边那艘魔导飞舟——说不定下一秒就会掀起王都最响亮的烟花！',
    '【北极铃兰 · 静夜安澜】冷冽清香守护心神，即便风雪将至，你的脚步依旧从容优雅。',
    '【霜雪茶会 · 甜点满盈】近期口福爆棚！建议立刻去蜜糖屋买两串蜂蜜苹果糖带给姐姐们。',
  ];

  const candyReviews = [
    '咔嚓咬开晶莹酥脆的焦糖衣，清甜多汁的苹果蜜香在舌尖化开——「嗯！果然星辰祭和苹果糖是绝配！」',
    '暖烘烘的炭烤栗子香气缠着蜂蜜甜味：「真想多买两串，一串留给爱丽丝，一串带给贝阿特丽丝姐姐。」',
    '糖衣在花灯下泛着琥珀微光，希尔维亚满足地眯起冰蓝眼眸：「为了这口甜味，多逛两圈广场也值得。」',
  ];
  let candyIdx = 0;
  let tarotIdx = 0;

  // 为 5 个微交互布置专属主题色地面光符
  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.82, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    dynamicMarkers.push(mk);
  }

  addInteractMarker(-4.2, -0.6, 0xfbbf24);
  addInteractMarker(12.8, -0.8, 0x38bdf8);
  addInteractMarker(-9.5, -1.1, 0xa78bfa);
  addInteractMarker(-15.8, -1.1, 0xfb7185);
  addInteractMarker(0.4, -1.2, 0x60a5fa);

  const interactables = [
    // 【创意亮点①】星辰祭祈愿天灯放飞
    {
      id: 'release_wish_lantern',
      label: '点燃并放飞祈愿天灯',
      prompt: '按 [E] 提笔许愿 · 放飞星辰祭祈愿天灯',
      x: -4.2,
      z: -0.6,
      radius: 2.15,
      onInteract() {
        launchWishLantern(-4.2, -1.4);
        demoLanternFlash = 1.0;
        playSfx('fire');
        scheduleIn(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -4.2, y: 3.5, z: -1.3 });
        const line = wishPoems[wishCount % wishPoems.length];
        wishCount++;
        notify(`✦ 第 ${wishCount} 盏祈愿天灯升空：${line}`, 4600);
      },
    },
    // 【创意亮点②】星辰祭烟花与魔导飞舟试启动
    {
      id: 'airship_firework_launch',
      label: '试启动浮空魔导飞舟与节庆烟花',
      prompt: '按 [E] 激活魔导飞舟蓝晶魔核 · 齐放星辰祭烟花',
      x: 12.8,
      z: -0.8,
      radius: 2.35,
      onInteract() {
        const alreadyRunning = airshipLaunchTimer > 2.0;
        airshipLaunchTimer = 9.2;
        if (alreadyRunning) {
          airshipOverdrive++;
          airshipWobble = 1.0;
        } else {
          airshipOverdrive = 0;
        }
        playSfx('magic');
        scheduleIn(0.18, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 13.5, y: 4.5, z: -3.4 });

        // 梯次连发 5 朵漫天 3D 蓝金/星紫/玫瑰金节庆大烟花！
        const salvo = [
          { delay: 0.05, x: 13.2, z: -17.5, targetY: 14.2, paletteIdx: 0, pattern: 'peony' },
          { delay: 0.58, x: 2.2, z: -19.5, targetY: 15.6, paletteIdx: 1, pattern: 'ring' },
          { delay: 1.15, x: -9.8, z: -18.5, targetY: 14.8, paletteIdx: 2, pattern: 'willow' },
          { delay: 1.78, x: 8.6, z: -21.0, targetY: 16.4, paletteIdx: 3, pattern: 'peony' },
          { delay: 2.42, x: -1.6, z: -20.5, targetY: 16.8, paletteIdx: 4, pattern: 'ring' },
        ];
        salvo.forEach((s) => {
          scheduleIn(s.delay, () => {
            launchFirework({
              x: s.x, z: s.z, targetY: s.targetY,
              paletteIdx: s.paletteIdx, pattern: s.pattern, withSfx: true,
            });
            triggerAtmospherePulse({ color: s.paletteIdx % 2 === 0 ? 0xfbbf24 : 0x7dd3fc, intensity: 5.8, x: s.x * 0.4, y: 8.5, z: -6 });
          });
        });

        if (airshipOverdrive >= 1) {
          notify('✦ 魔核出力飙升！浮空飞舟俏皮地斜翼一晃——台下艾诺扶额大喊：「喂喂！说好只是试启动，别真的把这玩意开去撞礼堂屋顶啊！」五朵大烟花轰然映彻夜空！', 5200);
        } else {
          notify('✦ 黄铜螺旋桨轰鸣旋起残影，船腹冰蓝晶核迸发耀眼光柱！华丽飞舟稳稳腾空悬停，五朵星辰祭蓝金礼花紧随其后齐放天穹！', 4800);
        }
      },
    },
    // 微交互 3：占星帐篷抽取星辰命运牌
    {
      id: 'draw_star_tarot',
      label: '触碰水晶球抽取星辰命运牌',
      prompt: '按 [E] 轻触占星水晶球 · 抽取星辰命运牌',
      x: -9.5,
      z: -1.1,
      radius: 2.15,
      onInteract() {
        tarotSpinTimer = 3.4;
        tarotSelectedIdx = tarotIdx % 3;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -9.5, y: 2.6, z: -2.2 });
        const fortune = tarotFortunes[tarotIdx % tarotFortunes.length];
        tarotIdx++;
        notify(`✦ 鎏金星牌腾空旋舞，水晶球映出今日星谕：${fortune}`, 4800);
      },
    },
    // 微交互 4：品尝星辰祭限定蜂蜜苹果糖
    {
      id: 'taste_apple_candy',
      label: '品尝星辰祭限定蜂蜜苹果糖',
      prompt: '按 [E] 买一串晶莹的星辰祭蜂蜜苹果糖',
      x: -15.8,
      z: -1.1,
      radius: 2.15,
      onInteract() {
        sweetBounce = 1.0;
        sweetSignBoost = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfb7185, intensity: 5.0, x: -15.8, y: 2.5, z: -2.4 });
        // 迸发 18 颗甜蜜粉金星芒粒子
        for (let i = 0; i < sweetSparks.length; i++) {
          const sk = sweetSparks[i];
          const a = (i / sweetSparks.length) * Math.PI * 2 + Math.random() * 0.4;
          sk.sp.position.set(-15.8 + (Math.random() - 0.5) * 1.4, 1.45, -2.55);
          sk.vx = Math.cos(a) * (0.6 + Math.random() * 1.0);
          sk.vy = 1.4 + Math.random() * 1.6;
          sk.vz = Math.sin(a) * 0.65 + 0.35;
          sk.life = 0;
          sk.maxLife = 1.05 + Math.random() * 0.55;
          sk.sp.visible = true;
          sk.sp.scale.setScalar(0.32 + Math.random() * 0.24);
        }
        const msg = candyReviews[candyIdx % candyReviews.length];
        candyIdx++;
        notify(`✦ 星夜蜜糖屋：${msg}`, 4400);
      },
    },
    // 微交互 5：旋转魔导日晷喷泉·星河谐振
    {
      id: 'resonate_sundial_fountain',
      label: '拨动魔导日晷星环 · 星河谐振',
      prompt: '按 [E] 拨动巨型魔导日晷 · 触发全广场花灯星河谐振',
      x: 0.4,
      z: -1.2,
      radius: 2.3,
      onInteract() {
        fountainResonance = 1.0;
        lanternWaveTime = sceneElapsed;
        playSfx('organ');
        scheduleIn(0.14, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0x60a5fa, intensity: 6.6, x: 0.4, y: 4.3, z: -3.8 });
        notify('✦ 镀金天球仪三环齐鸣加速，星河池水骤然泛起璀璨蓝金涟漪，头顶百余盏星辰祭花灯随之掀起流光浪潮！', 4600);
      },
    },
  ];

  // 4.2 场景 NPC 彩蛋（艾诺守望浮空飞舟 + 贝阿特丽丝微笑同游夜市）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: 7.4,
      z: 0.6,
      height: 2.38,
      facing: 1,
      greeting: '喂，别把那艘飞舟的出力拧过头啊……算了，今晚是星辰祭，烟花放得越响越像样。',
    },
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -12.6,
      z: 0.95,
      height: 2.4,
      facing: 1,
      greeting: '希尔维亚，蜜糖屋的苹果糖闻起来好香呢。等会儿我们一起去那边放一盏祈愿天灯吧？',
    },
  ];

  /* ==========================================================================
   * 实时逐帧驱动 update(dt, elapsed, env)
   * ========================================================================== */
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const waveAccent = new THREE.Color(0x93c5fd);

  function update(dt, elapsed, env) {
    sceneElapsed = elapsed;
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.22;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const flash = env.lightningFlash || 0;
    const festGlow = 0.42 + dusk * 0.52 + night * 0.85;

    // 0. 推进纯帧内延时事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        fn();
      }
    }

    // 1. PBR 雨天石板与建筑湿度镜面反光响应
    for (let i = 0; i < wetSurfaces.length; i++) {
      const ws = wetSurfaces[i];
      ws.mat.roughness = ws.dryRough + (ws.wetRough - ws.dryRough) * rain;
      ws.mat.metalness = ws.dryMetal + (ws.wetMetal - ws.dryMetal) * rain;
    }
    zodiacMat.emissiveIntensity = 0.1 + festGlow * 0.28 + fountainResonance * 0.55;
    warmWinMat.emissiveIntensity = 0.5 + festGlow * 1.15 + flash * 0.8;
    coolWinMat.emissiveIntensity = 0.45 + festGlow * 1.05 + flash * 0.9;

    // 2. 更新地面交互/传送光符、铁艺路灯与风曳树木
    for (let i = 0; i < dynamicMarkers.length; i++) dynamicMarkers[i].update(elapsed);
    for (let i = 0; i < lamps.length; i++) lamps[i].update(elapsed, env);
    for (let i = 0; i < trees.length; i++) trees[i].update(elapsed, env);

    // 3. 更新头顶分翼 84 盏竹骨丝绸花灯串（风力摇曳 + 波浪呼吸 + 日晷谐振流光浪潮！）
    const waveAge = elapsed - lanternWaveTime;
    const waveActive = waveAge >= 0 && waveAge < 4.5;
    const waveRadius = waveAge * 12.5;
    const swayAmp = 0.055 + wind * 0.20;
    lanternBodyMat.emissiveIntensity = 0.72 + festGlow * 0.48 + fountainResonance * 0.35;

    for (let i = 0; i < lanternCount; i++) {
      const l = stringLanterns[i];
      const swing = Math.sin(elapsed * (1.8 + wind * 2.4) + l.phase) * swayAmp;
      const swayX = Math.sin(swing) * l.drop;
      const lx = l.ax + swayX;
      const ly = l.ay - l.drop;
      const lz = l.az + Math.cos(elapsed * 1.5 + l.phase) * swayAmp * 0.14;

      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, elapsed * 0.12 + l.phase, swing * 1.25);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternBodyInst.setMatrixAt(i, dummy.matrix);

      // 呼吸明灭 + 日晷谐振金蓝流光浪潮
      let bright = (0.62 + festGlow * 0.45) * (0.88 + 0.12 * Math.sin(elapsed * 2.4 + l.phase));
      tmpColor.copy(l.baseCol);
      if (waveActive) {
        const distFromCenter = Math.abs(l.ax - 0.4);
        const crest = Math.exp(-Math.pow((distFromCenter - waveRadius) * 0.34, 2));
        if (crest > 0.02) {
          tmpColor.lerp(waveAccent, crest * 0.55);
          bright += crest * 0.75;
        }
      }
      tmpColor.multiplyScalar(bright);
      lanternBodyInst.setColorAt(i, tmpColor);

      // 上下车制黄铜灯领 + 垂穗
      dummy.rotation.set(0, 0, swing * 1.25);
      dummy.position.set(lx, ly + 0.175 * l.scale, lz);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.rotation.set(Math.PI, 0, -swing * 1.25);
      dummy.position.set(lx, ly - 0.175 * l.scale, lz);
      dummy.updateMatrix();
      lanternCapInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      dummy.rotation.set(0, 0, swing * 1.45);
      dummy.position.set(lx, ly - 0.255 * l.scale, lz);
      dummy.updateMatrix();
      lanternTasselInst.setMatrixAt(i, dummy.matrix);
    }
    lanternBodyInst.instanceMatrix.needsUpdate = true;
    if (lanternBodyInst.instanceColor) lanternBodyInst.instanceColor.needsUpdate = true;
    lanternCapInst.instanceMatrix.needsUpdate = true;
    lanternTasselInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < canopyGlowMats.length; i++) {
      canopyGlowMats[i].opacity = (0.06 + festGlow * 0.09 + fountainResonance * 0.08) * (0.9 + 0.1 * Math.sin(elapsed * 1.9 + i));
    }

    // 4. 更新西侧小吃摊（烤栗热气、苹果糖弹跳、粉金甜蜜粒子、门坊织锦旗与锻铁悬吊店招）
    if (sweetBounce > 0.001) sweetBounce = Math.max(0, sweetBounce - dt * 1.4);
    if (sweetSignBoost > 0.001) sweetSignBoost = Math.max(0, sweetSignBoost - dt * 0.9);
    const archBannerStr = 0.45 + wind * 1.35;
    for (let i = 0; i < archHeraldicBanners.length; i++) {
      const ab = archHeraldicBanners[i];
      ab.banner.sway(elapsed + ab.phase, archBannerStr);
    }
    for (let i = 0; i < hangingSignEntries.length; i++) {
      const hs = hangingSignEntries[i];
      if (hs.pivot) {
        hs.pivot.rotation.x = Math.sin(elapsed * (1.45 + wind * 1.6) + hs.phase) * (0.018 + wind * 0.042);
      }
      if (hs.plaque && typeof hs.plaque.update === 'function') {
        hs.plaque.update(elapsed + hs.phase, env);
      }
      if (hs.mat) {
        const boost = hs.isSweet ? sweetSignBoost * 0.05 : 0;
        hs.mat.emissiveIntensity = Math.min(0.18, 0.07 + festGlow * 0.05 + boost);
      }
    }
    sweetLight.intensity = (1.6 + festGlow * 2.1 + sweetSignBoost * 1.6) * (0.94 + 0.06 * Math.sin(elapsed * 7.8));

    for (let i = 0; i < candyApples.length; i++) {
      const ca = candyApples[i];
      const hop = sweetBounce > 0 ? Math.abs(Math.sin(elapsed * 16 + ca.phase)) * 0.11 * sweetBounce : 0;
      ca.grp.position.y = ca.baseY + hop;
    }
    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      const cyc = (elapsed * 0.68 + st.phase) % 1.0;
      st.sp.position.y = 1.72 + cyc * 1.25;
      st.sp.position.x = 1.15 + Math.sin(elapsed * 2.1 + st.phase) * 0.14 + wind * cyc * 0.35;
      const sc = 0.45 + cyc * 0.72 + sweetBounce * 0.25;
      st.sp.scale.set(sc, sc, 1);
      st.mat.opacity = Math.sin(cyc * Math.PI) * (0.26 + sweetBounce * 0.18);
    }
    for (let i = 0; i < sweetSparks.length; i++) {
      const sk = sweetSparks[i];
      if (!sk.sp.visible) continue;
      sk.life += dt;
      if (sk.life >= sk.maxLife) {
        sk.sp.visible = false;
        continue;
      }
      sk.vy -= dt * 1.6;
      sk.sp.position.x += sk.vx * dt;
      sk.sp.position.y += sk.vy * dt;
      sk.sp.position.z += sk.vz * dt;
      sk.sp.material.opacity = (1 - sk.life / sk.maxLife) * 0.92;
    }

    // 5. 更新紫蓝星空占星帐篷（水晶球星辉 + 三张悬浮塔罗牌旋舞升腾）
    if (tarotSpinTimer > 0) tarotSpinTimer = Math.max(0, tarotSpinTimer - dt);
    const spinRatio = Math.min(1, tarotSpinTimer / 1.4);
    crystalBallMat.emissiveIntensity = 0.65 + festGlow * 0.6 + spinRatio * 1.5;
    crystalHaloMat.opacity = 0.38 + festGlow * 0.32 + spinRatio * 0.45;
    const hScale = 1.55 + Math.sin(elapsed * 2.8) * 0.12 + spinRatio * 0.9;
    crystalHalo.scale.set(hScale, hScale, 1);
    astroLight.intensity = 1.4 + festGlow * 1.85 + spinRatio * 2.2;
    miniAstrolabe.rotation.y = elapsed * 0.85;

    // 占星光环扩散
    if (tarotSpinTimer > 0.05) {
      const prog = 1 - (tarotSpinTimer / 3.4);
      const rs = 0.8 + prog * 2.8;
      tarotRing.scale.set(rs, rs, 1);
      tarotRingMat.opacity = Math.sin(prog * Math.PI) * 0.82;
    } else {
      tarotRingMat.opacity = 0;
    }

    for (let i = 0; i < tarotCards.length; i++) {
      const tc = tarotCards[i];
      const baseAngle = (i - 1) * 0.62;
      const orbitA = baseAngle + (spinRatio > 0.02 ? elapsed * (3.2 + spinRatio * 6.5) + i * 2.094 : Math.sin(elapsed * 0.9 + i) * 0.14);
      const orbitR = 0.46 + spinRatio * 0.24;
      const isChosen = spinRatio > 0.05 && i === tarotSelectedIdx;
      const cx = isChosen && tarotSpinTimer < 2.1 ? 0 : Math.sin(orbitA) * orbitR;
      const cz = isChosen && tarotSpinTimer < 2.1 ? 0.34 : Math.cos(orbitA) * orbitR * 0.55 + 0.16;
      const cy = 1.24 + Math.sin(elapsed * 2.6 + i * 1.7) * 0.06 + spinRatio * (isChosen ? 0.82 : 0.42);
      tc.mesh.position.set(cx, cy, cz);
      tc.mesh.rotation.y = spinRatio > 0.02 ? elapsed * 5.2 + i : Math.sin(elapsed * 1.3 + i) * 0.28;
      tc.mesh.rotation.z = Math.sin(elapsed * 2.0 + i) * 0.08;
      tc.mat.emissiveIntensity = 0.22 + festGlow * 0.24 + (isChosen ? spinRatio * 1.15 : spinRatio * 0.45);
    }

    // 6. 更新祈愿天灯桌示范灯 & 玩家亲手放飞的 12 盏祈愿天灯池
    if (demoLanternFlash > 0) demoLanternFlash = Math.max(0, demoLanternFlash - dt * 1.1);
    demoLantern.position.y = 1.38 + Math.sin(elapsed * 2.3) * 0.055 + demoLanternFlash * 0.14;
    demoLantern.rotation.y = elapsed * 0.55;
    demoPaperMat.emissiveIntensity = 1.05 + festGlow * 0.65 + demoLanternFlash * 1.35;
    demoGlowMat.opacity = 0.36 + festGlow * 0.22 + demoLanternFlash * 0.32;
    deskLight.intensity = 1.5 + festGlow * 1.8 + demoLanternFlash * 1.9;

    for (let i = 0; i < wishLanternPool.length; i++) {
      const wl = wishLanternPool[i];
      if (!wl.active) continue;
      wl.age += dt;
      if (wl.age >= wl.maxAge) {
        wl.active = false;
        wl.group.visible = false;
        continue;
      }
      const t = wl.age;
      const grow = Math.min(1, t * 2.4);
      const fade = t > wl.maxAge - 3.5 ? Math.max(0, (wl.maxAge - t) / 3.5) : 1.0;
      const windDrift = (wind - 0.15) * t * 0.55;
      const wx = wl.baseX + Math.sin(t * 0.72 + wl.phase) * wl.spiralR + windDrift;
      const wy = 1.38 + t * wl.vy + Math.sin(t * 1.9 + wl.phase) * 0.09;
      const wz = wl.baseZ - t * 0.52 + Math.cos(t * 0.65 + wl.phase) * (wl.spiralR * 0.45);
      wl.group.position.set(wx, wy, wz);
      wl.group.rotation.y = t * 0.42;
      wl.group.rotation.z = Math.sin(t * 1.6 + wl.phase) * (0.07 + wind * 0.08);
      wl.group.scale.setScalar(0.35 + grow * 0.75);
      wl.shellMat.opacity = fade * 0.96;
      wl.haloMat.opacity = fade * (0.68 + 0.18 * Math.sin(t * 6.0 + wl.phase));
      for (let k = 0; k < wl.trail.length; k++) {
        const tr = wl.trail[k];
        const cy = ((t * 1.5 + tr.off) % 1.0);
        tr.sp.position.set(
          Math.sin(t * 4.5 + tr.off * 3) * 0.12,
          -0.28 - cy * 0.85,
          Math.cos(t * 4.0 + tr.off * 2) * 0.12
        );
        tr.mat.opacity = (1 - cy) * fade * 0.78;
      }
    }

    // 7. 更新中央魔导日晷喷泉（三层天球仪旋转 + GLSL 星河波纹 + 16 股喷泉水柱）
    if (fountainResonance > 0) fountainResonance = Math.max(0, fountainResonance - dt * 0.34);
    const spinMul = 1.0 + fountainResonance * 6.5;
    armRingOuter.rotation.y += dt * 0.36 * spinMul;
    armRingMid.rotation.z -= dt * 0.54 * spinMul;
    armRingInner.rotation.x += dt * 0.76 * spinMul;
    sundialCore.rotation.y = elapsed * (1.2 + fountainResonance * 4.5);
    sundialCore.position.y = Math.sin(elapsed * 2.4) * 0.09;
    sundialCoreMat.emissiveIntensity = 1.0 + festGlow * 0.7 + fountainResonance * 2.2;
    sundialHaloMat.opacity = 0.48 + festGlow * 0.32 + fountainResonance * 0.42;
    const shs = 3.2 + fountainResonance * 2.2 + Math.sin(elapsed * 3.1) * 0.25;
    sundialHalo.scale.set(shs, shs, 1);
    fountainLight.intensity = 2.0 + festGlow * 2.2 + fountainResonance * 3.4;

    fountainWaterMat.uniforms.uTime.value = elapsed;
    fountainWaterMat.uniforms.uRain.value = rain;
    fountainWaterMat.uniforms.uResonance.value = fountainResonance;

    // 16 股喷泉水柱抛物线（8 股自上承水盘泻落星河池水 + 8 股自池沿优雅回喷）
    const jArr = jetGeo.attributes.position.array;
    const jetBoost = 1.0 + fountainResonance * 0.55;
    for (let j = 0; j < 16; j++) {
      const isUpper = j < 8;
      const ang = ((j % 8) / 8) * Math.PI * 2 + (isUpper ? 0 : Math.PI / 8);
      for (let p = 0; p < 4; p++) {
        const idx = (j * 4 + p) * 3;
        const t = ((elapsed * (0.95 + fountainResonance * 0.45) + p * 0.25 + (j % 3) * 0.11) % 1.0);
        const rad = isUpper ? (1.16 + t * 1.32) : (2.92 - t * 1.30);
        const y = isUpper
          ? (2.86 * (1 - t * t) + 1.04 * (t * t) + Math.sin(t * Math.PI) * 0.38 * jetBoost)
          : (1.10 + Math.sin(t * Math.PI) * 0.96 * jetBoost);
        jArr[idx] = Math.cos(ang) * rad;
        jArr[idx + 1] = y;
        jArr[idx + 2] = Math.sin(ang) * rad;
      }
    }
    jetGeo.attributes.position.needsUpdate = true;

    // 8. 更新东侧浮空魔导飞舟（悬停呼吸 + 试启动跃升/螺旋桨飙速/彩蛋摇摆/能量光锥）
    if (airshipLaunchTimer > 0) airshipLaunchTimer = Math.max(0, airshipLaunchTimer - dt);
    if (airshipWobble > 0) airshipWobble = Math.max(0, airshipWobble - dt * 0.75);

    // 平滑起降包络：起飞 1.2s、悬停展示 ~5.8s、缓降 2.2s
    let launchEnv = 0;
    if (airshipLaunchTimer > 0) {
      if (airshipLaunchTimer > 8.0) launchEnv = 1 - (airshipLaunchTimer - 8.0) / 1.2;
      else if (airshipLaunchTimer < 2.2) launchEnv = airshipLaunchTimer / 2.2;
      else launchEnv = 1.0;
    }
    const smoothLaunch = launchEnv * launchEnv * (3 - 2 * launchEnv);

    const idleBob = Math.sin(elapsed * 1.55) * 0.16;
    airshipGroup.position.y = 2.95 + idleBob + smoothLaunch * 2.25;
    airshipGroup.position.x = 13.5 + Math.sin(elapsed * 0.9) * (0.08 + smoothLaunch * 0.45);
    const wobbleRoll = airshipWobble > 0 ? Math.sin(elapsed * 11.5) * 0.14 * airshipWobble : 0;
    airshipGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.025 - smoothLaunch * 0.075 + wobbleRoll * 0.5;
    airshipGroup.rotation.x = Math.cos(elapsed * 1.3) * 0.02 + smoothLaunch * 0.045 + wobbleRoll;

    // 3 组黄铜螺旋桨转速响应
    const propOmega = 2.8 + smoothLaunch * 32.0 + airshipWobble * 12.0;
    for (let i = 0; i < propellers.length; i++) {
      propellers[i].rotation.x += dt * propOmega * (i === 1 ? -1 : 1);
    }

    // 魔导星翼帆舒展与船腹晶核/双光环/能量光锥
    for (let i = 0; i < wingSails.length; i++) {
      const ws = wingSails[i];
      ws.grp.rotation.x = ws.side * (Math.sin(elapsed * 2.4) * 0.04 + smoothLaunch * 0.28);
    }
    wingSailMat.emissiveIntensity = 0.5 + festGlow * 0.35 + smoothLaunch * 1.4;
    airshipCore.rotation.y += dt * (1.2 + smoothLaunch * 6.2);
    coreRingA.rotation.z += dt * (1.5 + smoothLaunch * 7.5);
    coreRingB.rotation.z -= dt * (1.1 + smoothLaunch * 6.0);
    airshipCoreMat.emissiveIntensity = 1.4 + festGlow * 0.65 + smoothLaunch * 2.4;
    coreHaloMat.opacity = 0.55 + festGlow * 0.25 + smoothLaunch * 0.35;
    const chs = 3.5 + smoothLaunch * 2.8 + Math.sin(elapsed * 5.0) * 0.25;
    coreHalo.scale.set(chs, chs, 1);
    levitationCone.setState(
      smoothLaunch > 0.4 ? 0x7dd3fc : 0x38bdf8,
      0.22 + festGlow * 0.12 + smoothLaunch * 0.36,
      elapsed * (1 + smoothLaunch * 2.5)
    );
    airshipLight.position.y = airshipGroup.position.y - 0.85;
    airshipLight.intensity = 2.4 + festGlow * 2.1 + smoothLaunch * 4.2;

    // 控制台拉杆与航标灯反馈
    leverPivot.rotation.x += ((-0.35 + smoothLaunch * 0.82) - leverPivot.rotation.x) * Math.min(1, dt * 8);
    const beaconBlink = 0.5 + 0.5 * Math.sin(elapsed * (3.2 + smoothLaunch * 10));
    conGaugeMat.color.setHex(smoothLaunch > 0.2 ? 0x7dd3fc : 0x38bdf8);
    for (let i = 0; i < beaconMats.length; i++) {
      beaconMats[i].color.setHex(i % 2 === 0 ? (beaconBlink > 0.4 ? 0x38bdf8 : 0x1e3a8a) : (beaconBlink <= 0.4 ? 0xf43f5e : 0x7f1d1d));
    }

    // 飞舟尾旗、铁艺拱架悬垂星灯与全广场彩旗串迎风轻曳
    for (let i = 0; i < flags.length; i++) {
      flags[i].rotation.y = Math.sin(elapsed * (4.2 + wind * 5.5) + i) * (0.14 + wind * 0.18 + smoothLaunch * 0.22);
    }
    for (let i = 0; i < gantryStarLanterns.length; i++) {
      const gs = gantryStarLanterns[i];
      gs.pivot.rotation.z = Math.sin(elapsed * (1.7 + wind * 2.2) + gs.phase) * (0.04 + wind * 0.1);
    }
    for (let i = 0; i < pennantData.length; i++) {
      const pd = pennantData[i];
      dummy.position.set(pd.x, pd.y, pd.z);
      dummy.rotation.set(Math.sin(elapsed * (2.6 + wind * 3.8) + pd.phase) * (0.14 + wind * 0.26), pd.ry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pennantInst.setMatrixAt(i, dummy.matrix);
    }
    pennantInst.instanceMatrix.needsUpdate = true;
    eastArchLight.intensity = 1.6 + festGlow * 1.9;

    // 9. 更新远空 28 盏持续升起的背景祈愿天灯
    const bgArr = bgGlowGeo.attributes.position.array;
    for (let i = 0; i < bgLanternCount; i++) {
      const b = bgLanterns[i];
      b.y += b.vy * dt;
      b.x += (b.drift + (wind - 0.2) * 0.55) * dt;
      if (b.y > 29.0) {
        b.y = 3.2;
        b.x = -26 + ((i * 7.31 + elapsed * 3.1) % 52);
      }
      if (b.x > 29) b.x = -29;
      if (b.x < -29) b.x = 29;
      const sway = Math.sin(elapsed * 1.3 + b.phase) * 0.22;
      const bx = b.x + sway;
      dummy.position.set(bx, b.y, b.z);
      dummy.rotation.set(0, elapsed * 0.3 + b.phase, sway * 0.35);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      bgLanternInst.setMatrixAt(i, dummy.matrix);

      bgArr[i * 3] = bx;
      bgArr[i * 3 + 1] = b.y;
      bgArr[i * 3 + 2] = b.z;
    }
    bgLanternInst.instanceMatrix.needsUpdate = true;
    bgGlowGeo.attributes.position.needsUpdate = true;
    bgGlowMat.opacity = 0.25 + festGlow * 0.42;

    // 10. 更新 3D 物理弹道星辰祭烟花粒子池与自动远空背景燃放
    if (elapsed >= nextAutoFwAt) {
      nextAutoFwAt = elapsed + 5.2 + Math.random() * 2.8;
      const patterns = ['peony', 'willow', 'ring'];
      launchFirework({
        x: -16 + Math.random() * 32,
        z: -19 - Math.random() * 8,
        targetY: 13.5 + Math.random() * 4.0,
        pattern: patterns[Math.floor(Math.random() * patterns.length)],
        withSfx: false,
      });
    }

    if (fireworkFlashLight.intensity > 0.02) {
      fireworkFlashLight.intensity *= Math.exp(-dt * 4.2);
    } else {
      fireworkFlashLight.intensity = 0;
    }

    const pArr = fwGeo.attributes.position.array;
    const cArr = fwGeo.attributes.color.array;
    for (let f = 0; f < MAX_FIREWORKS; f++) {
      const fw = fireworks[f];
      const baseIdx = f * (SPARKS_PER_FW + 1);
      if (fw.state === 'idle') {
        pArr[baseIdx * 3 + 1] = -999;
        continue;
      }
      if (fw.state === 'rising') {
        fw.ry += fw.vy * dt;
        fw.rx += (wind - 0.2) * 1.4 * dt;
        pArr[baseIdx * 3] = fw.rx;
        pArr[baseIdx * 3 + 1] = fw.ry;
        pArr[baseIdx * 3 + 2] = fw.rz;
        cArr[baseIdx * 3] = 1.0;
        cArr[baseIdx * 3 + 1] = 0.92;
        cArr[baseIdx * 3 + 2] = 0.65;
        // 隐藏未爆裂粒子
        for (let k = 0; k < SPARKS_PER_FW; k++) {
          pArr[(baseIdx + 1 + k) * 3 + 1] = -999;
        }
        if (fw.ry >= fw.targetY) {
          explodeFirework(fw);
        }
      } else if (fw.state === 'burst') {
        fw.age += dt;
        pArr[baseIdx * 3 + 1] = -999;
        const progress = fw.age / fw.duration;
        if (progress >= 1.0) {
          fw.state = 'idle';
          for (let k = 0; k < SPARKS_PER_FW; k++) {
            pArr[(baseIdx + 1 + k) * 3 + 1] = -999;
          }
          continue;
        }
        const drag = Math.exp(-dt * (fw.pattern === 'willow' ? 1.55 : 1.15));
        const grav = fw.pattern === 'willow' ? 4.2 : 3.2;
        const fade = Math.pow(1.0 - progress, 1.45);
        for (let k = 0; k < SPARKS_PER_FW; k++) {
          const sp = fw.sparks[k];
          sp.vx *= drag;
          sp.vy = sp.vy * drag - grav * dt;
          sp.vz *= drag;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;

          const pi = (baseIdx + 1 + k) * 3;
          const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 24 + k * 1.9);
          pArr[pi] = sp.x;
          pArr[pi + 1] = sp.y;
          pArr[pi + 2] = sp.z;
          cArr[pi] = sp.col.r * fade * twinkle;
          cArr[pi + 1] = sp.col.g * fade * twinkle;
          cArr[pi + 2] = sp.col.b * fade * twinkle;
        }
      }
    }
    fwGeo.attributes.position.needsUpdate = true;
    fwGeo.attributes.color.needsUpdate = true;
  }

  function dispose() {
    scheduledEvents.length = 0;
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
