/**
 * scenes/secret.js
 * 场景 3：公爵府 · 地下秘道与暗河（Vesteria Manor — Subterranean Passage & Underground River）
 * 5 阶段只增不减打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * 零外部依赖浏览器 ES Module（THREE 与 ctx 由 world-engine 注入）
 */

export const SCENE_META = {
  id: 'secret',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.5, dist: 13.6, fov: 39, lookY: 2.25, minX: -13.0, maxX: 13.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔晶火把连锁引燃·极光蓝廊', '暗河投石·回声水纹雷达'],
};

// 确定性伪随机生成器，确保钟乳石/苔藓/晶簇布局每次一致
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 绘制六瓣维斯特利亚雪花盾徽（复用于石碑与河底青铜徽章）
function drawVesteriaSnowflake(ctx, cx, cy, r, color, lineWidth = 4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    const x2 = cx + Math.cos(a) * r;
    const y2 = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // 雪花分叉晶枝
    const midX = cx + Math.cos(a) * r * 0.62;
    const midY = cy + Math.sin(a) * r * 0.62;
    for (const s of [-1, 1]) {
      const ba = a + s * 0.58;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(ba) * r * 0.28, midY + Math.sin(ba) * r * 0.28);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 程序化生成：初代公爵逃生密文石碑（1024x1536 高清冷灰凿石浮雕 + 同步凹凸法线图 + 微发光冰蓝嵌金铭文）
function createSteleTextures(THREE, tracker, helpers = null) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null, emissiveMap: null, width: 1024, height: 1536 };
  }
  const w = 1024, h = 1536;
  const cMap = document.createElement('canvas');
  cMap.width = w; cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = w; cBump.height = h;
  const bctx = cBump.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = w; cEm.height = h;
  const ectx = cEm.getContext('2d');
  if (!ctx || !bctx || !ectx) return { map: null, bumpMap: null, emissiveMap: null, width: w, height: h };

  // 1. 冷灰浅蓝凿刻花岗岩肌理（拒绝死黑平板，保持清晰雕刻石材明度与微冷霜沁）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#687c96');
  bg.addColorStop(0.32, '#556882');
  bg.addColorStop(0.72, '#44556d');
  bg.addColorStop(1.0, '#36465c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const rng = mulberry32(30917);
  // 多尺度凿石粗粝斑点、云母微晶与石面水平风化脉理
  for (let i = 0; i < 4800; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const rw = 2 + rng() * 10;
    const rh = 1.5 + rng() * 6;
    const bright = rng() > 0.48;
    ctx.fillStyle = bright ? 'rgba(218,232,248,0.065)' : 'rgba(18,28,44,0.095)';
    ctx.fillRect(px, py, rw, rh);
    bctx.fillStyle = bright ? 'rgba(165,165,165,0.22)' : 'rgba(85,85,85,0.22)';
    bctx.fillRect(px, py, rw, rh);
  }
  // 细微石材天然冰霜裂纹
  for (let k = 0; k < 18; k++) {
    let cx = rng() * w;
    let cy = rng() * h;
    ctx.strokeStyle = 'rgba(20,30,46,0.16)';
    ctx.lineWidth = 1.2 + rng() * 1.4;
    bctx.strokeStyle = 'rgba(42,42,42,0.5)';
    bctx.lineWidth = 2.0;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (rng() - 0.5) * 76;
      cy += (rng() - 0.25) * 64;
      ctx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    ctx.stroke();
    bctx.stroke();
  }

  // 四周微暗浅浮雕内凹阴影晕（营造石龛深度感）
  const edgeShade = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.26, w * 0.5, h * 0.5, w * 0.78);
  edgeShade.addColorStop(0, 'rgba(215,232,250,0.06)');
  edgeShade.addColorStop(0.75, 'rgba(30,44,64,0.04)');
  edgeShade.addColorStop(1, 'rgba(14,22,36,0.28)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, w, h);

  // 辅助函数：在漫反射层同时绘制「左上石棱微亮 + 右下凿槽深影 + 主刻线」，并在 bump/emissive 同步雕刻
  const chiselStroke = (drawFn, {
    color = '#d9bf82',
    emColor = '#66c7f4',
    lw = 4,
    bumpDepth = '#282828',
    emLw = null,
    glow = true,
  } = {}) => {
    // 1) 右下凹槽阴影
    ctx.save();
    ctx.translate(2.5, 3.0);
    ctx.strokeStyle = 'rgba(14,22,36,0.68)';
    ctx.lineWidth = lw + 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.stroke();
    ctx.restore();
    // 2) 左上石刻棱边高光
    ctx.save();
    ctx.translate(-1.6, -1.6);
    ctx.strokeStyle = 'rgba(222,238,255,0.34)';
    ctx.lineWidth = lw * 0.75;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.stroke();
    ctx.restore();
    // 3) 主嵌金/石刻线条
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.stroke();
    ctx.restore();
    // 4) 凹凸法线凹槽
    bctx.save();
    bctx.strokeStyle = bumpDepth;
    bctx.lineWidth = lw + 2.5;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    drawFn(bctx);
    bctx.stroke();
    bctx.restore();
    // 5) 微发光冰蓝/香槟金嵌线
    if (glow) {
      ectx.save();
      ectx.strokeStyle = emColor;
      ectx.lineWidth = emLw || Math.max(2, lw * 0.65);
      ectx.lineCap = 'round';
      ectx.lineJoin = 'round';
      drawFn(ectx);
      ectx.stroke();
      ectx.restore();
    }
  };

  // 2. 古典哥特双线尖拱雕饰边框与四角卷草纹花结
  chiselStroke((g) => {
    g.beginPath();
    g.rect(42, 44, w - 84, h - 88);
  }, { color: '#cfb26e', emColor: '#3a9fd8', lw: 7 });

  chiselStroke((g) => {
    g.beginPath();
    g.moveTo(68, h - 68);
    g.lineTo(68, 290);
    g.quadraticCurveTo(68, 128, w * 0.5, 74);
    g.quadraticCurveTo(w - 68, 128, w - 68, 290);
    g.lineTo(w - 68, h - 68);
    g.closePath();
  }, { color: '#dfc586', emColor: '#5bc4f5', lw: 5 });

  // 拱额内圈哥特三叶草花边线
  chiselStroke((g) => {
    g.beginPath();
    g.moveTo(96, 305);
    g.quadraticCurveTo(100, 162, w * 0.5, 108);
    g.quadraticCurveTo(w - 100, 162, w - 96, 305);
  }, { color: '#9eb6d4', emColor: '#38bdf8', lw: 3 });

  // 拱肩左右古典卷草玫瑰花饰
  for (const side of [-1, 1]) {
    const cx = w * 0.5 + side * 356;
    const cy = 122;
    chiselStroke((g) => {
      g.beginPath();
      g.arc(cx, cy, 34, 0, Math.PI * 2);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
        g.lineTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      }
    }, { color: '#c8ab6a', emColor: '#50b5e8', lw: 2.8 });
  }

  // 3. 顶部：双交叉古剑护卫的繁复维斯特利亚初代十二棱冰晶盾徽 + 荣誉绶带
  const shCx = w * 0.5;
  const shCy = 278;
  // 交叉古剑（背后浮雕）
  for (const s of [-1, 1]) {
    chiselStroke((g) => {
      g.save();
      g.translate(shCx, shCy);
      g.rotate(s * 0.66);
      g.beginPath();
      g.moveTo(0, -148);
      g.lineTo(0, 146);
      g.moveTo(-34, 86);
      g.lineTo(34, 86);
      g.restore();
    }, { color: '#b7cde4', emColor: '#3ca8e0', lw: 5.2 });
  }
  // 哥特尖底大盾轮廓
  chiselStroke((g) => {
    g.beginPath();
    g.moveTo(shCx, 152);
    g.lineTo(shCx + 104, 192);
    g.lineTo(shCx + 88, 326);
    g.quadraticCurveTo(shCx + 58, 386, shCx, 412);
    g.quadraticCurveTo(shCx - 58, 386, shCx - 88, 326);
    g.lineTo(shCx - 104, 192);
    g.closePath();
  }, { color: '#e4c882', emColor: '#f3d188', lw: 6.5 });
  // 盾内精细六瓣雪花与副晶芒
  const drawOrnateCrest = (g, colMain, colSub, lw) => {
    drawVesteriaSnowflake(g, shCx, shCy, 66, colMain, lw);
    g.save();
    g.strokeStyle = colSub;
    g.lineWidth = lw * 0.65;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath();
      g.moveTo(shCx + Math.cos(a) * 16, shCy + Math.sin(a) * 16);
      g.lineTo(shCx + Math.cos(a) * 44, shCy + Math.sin(a) * 44);
      g.stroke();
    }
    g.restore();
  };
  drawOrnateCrest(bctx, '#242424', '#383838', 7);
  drawOrnateCrest(ctx, '#e2effc', '#d8bc78', 5.2);
  drawOrnateCrest(ectx, '#99e2ff', '#f3d188', 4.0);

  // 分隔浮雕花饰横梁
  const drawDivider = (y) => {
    chiselStroke((g) => {
      g.beginPath();
      g.moveTo(116, y);
      g.lineTo(w * 0.5 - 46, y);
      g.moveTo(w * 0.5 + 46, y);
      g.lineTo(w - 116, y);
      // 中央菱花结
      g.moveTo(w * 0.5, y - 16);
      g.lineTo(w * 0.5 + 26, y);
      g.lineTo(w * 0.5, y + 16);
      g.lineTo(w * 0.5 - 26, y);
      g.closePath();
    }, { color: '#cfb26e', emColor: '#56bdf2', lw: 3.6 });
  };
  drawDivider(448);

  // 4. 中段（y: 470..940）：古典铜版石刻风「地下暗河水脉与冰穹星盘图腾」（彻底废除方框+蓝S线+三黄点！）
  const mapCx = w * 0.5;
  const mapCy = 708;
  // 双层古典石刻星盘圆环与 24 方位刻线
  chiselStroke((g) => {
    g.beginPath();
    g.arc(mapCx, mapCy, 204, 0, Math.PI * 2);
  }, { color: '#cfb26e', emColor: '#5bc4f5', lw: 4.5 });
  chiselStroke((g) => {
    g.beginPath();
    g.arc(mapCx, mapCy, 182, 0, Math.PI * 2);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 174 : 182;
      g.moveTo(mapCx + Math.cos(a) * r0, mapCy + Math.sin(a) * r0);
      g.lineTo(mapCx + Math.cos(a) * 204, mapCy + Math.sin(a) * 204);
    }
  }, { color: '#a5bdd8', emColor: '#3aa8e0', lw: 2.6 });

  // 星盘内微缩哥特石拱桥 + 冰穹洞窟等高线石刻图腾
  chiselStroke((g) => {
    g.beginPath();
    // 顶部洞穹拱线（3 层递进哥特拱廊剪影）
    for (let k = 0; k < 3; k++) {
      const span = 152 - k * 24;
      const base = mapCy + 16;
      const peak = mapCy - 148 + k * 28;
      g.moveTo(mapCx - span, base);
      g.quadraticCurveTo(mapCx - span * 0.72, peak + 22, mapCx, peak);
      g.quadraticCurveTo(mapCx + span * 0.72, peak + 22, mapCx + span, base);
    }
    // 拱桥石券与桥面栏杆石刻轮廓
    g.moveTo(mapCx - 168, mapCy + 20);
    g.lineTo(mapCx + 168, mapCy + 20);
    g.moveTo(mapCx - 160, mapCy + 34);
    g.lineTo(mapCx + 160, mapCy + 34);
    g.moveTo(mapCx - 98, mapCy + 84);
    g.quadraticCurveTo(mapCx, mapCy + 2, mapCx + 98, mapCy + 84);
  }, { color: '#d8e6f6', emColor: '#6ad2ff', lw: 3.4 });

  // 桥下古典暗河水波刻纹与冰晶星脉（柔和对称水文流线）
  chiselStroke((g) => {
    g.beginPath();
    for (let row = 0; row < 5; row++) {
      const wy = mapCy + 64 + row * 24;
      const hw = Math.sqrt(Math.max(0, 174 * 174 - (wy - mapCy) * (wy - mapCy))) - 10;
      if (hw < 24) continue;
      for (let sx = -hw; sx <= hw; sx += 8) {
        const px = mapCx + sx;
        const py = wy + Math.sin(sx * 0.085 + row * 1.4) * 5.2;
        if (sx === -hw) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    }
  }, { color: '#8ad8f8', emColor: '#5ad0ff', lw: 3.0 });

  // 星盘左右双侧古典秘道符文饰牌（酒窖暗门符印 ← → 北境雪径星印）
  for (const side of [-1, 1]) {
    const rx = mapCx + side * 316;
    const ry = mapCy;
    chiselStroke((g) => {
      g.beginPath();
      g.moveTo(rx, ry - 94);
      g.lineTo(rx + 46, ry - 48);
      g.lineTo(rx + 46, ry + 48);
      g.lineTo(rx, ry + 94);
      g.lineTo(rx - 46, ry + 48);
      g.lineTo(rx - 46, ry - 48);
      g.closePath();
      // 内部八芒星导航印
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        const len = p % 2 === 0 ? 34 : 18;
        g.moveTo(rx, ry);
        g.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len);
      }
      // 水平连接星轨细线
      g.moveTo(mapCx + side * 208, ry);
      g.lineTo(rx - side * 52, ry);
    }, { color: '#d9be7c', emColor: '#7dd3fc', lw: 3.0 });
  }
  // 中央罗盘八芒徽心
  chiselStroke((g) => {
    g.beginPath();
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const r1 = p % 2 === 0 ? 44 : 22;
      g.moveTo(mapCx, mapCy - 52);
      g.lineTo(mapCx + Math.cos(a) * r1, mapCy - 52 + Math.sin(a) * r1);
    }
  }, { color: '#eed28e', emColor: '#fce09b', lw: 3.2 });

  drawDivider(966);

  // 5. 下段：深凿提瓦特/渊下宫风纯矢量古碑花体铭文（漫反射阴影+石棱+主色 / 凹凸深槽 / 冰蓝香槟金微发光同步渲染，零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const steleLines = [
      { y: 1034, size: 32, maxW: 720, accent: true, seed: 3011, density: 0.72, flourish: true },
      { y: 1110, size: 36, maxW: 760, accent: false, seed: 3079, density: 0.80, flourish: false },
      { y: 1178, size: 36, maxW: 760, accent: false, seed: 3163, density: 0.78, flourish: false },
      { y: 1246, size: 36, maxW: 760, accent: false, seed: 3251, density: 0.82, flourish: false },
      { y: 1326, size: 40, maxW: 780, accent: true, seed: 3347, density: 0.76, flourish: true },
      { y: 1404, size: 42, maxW: 660, accent: true, seed: 3433, density: 0.66, flourish: true },
    ];
    for (let i = 0; i < steleLines.length; i++) {
      const ln = steleLines[i];
      const weightMain = Math.max(3.0, ln.size * 0.115);
      // 凹槽底影
      helpers.drawFantasyScript(ctx, w * 0.5 + 2.8, ln.y + 3.2, ln.maxW, {
        size: ln.size,
        color: 'rgba(12, 20, 34, 0.80)',
        accentColor: 'rgba(12, 20, 34, 0.80)',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: weightMain + 1.2,
        withFlourish: ln.flourish,
      });
      // 左上石棱微光
      helpers.drawFantasyScript(ctx, w * 0.5 - 1.6, ln.y - 1.6, ln.maxW, {
        size: ln.size,
        color: 'rgba(220, 238, 255, 0.30)',
        accentColor: 'rgba(220, 238, 255, 0.30)',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: weightMain,
        withFlourish: ln.flourish,
      });
      // 主刻色
      helpers.drawFantasyScript(ctx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: ln.accent ? '#efd592' : '#dbeaf9',
        accentColor: ln.accent ? '#f7e1a0' : '#a8dbfc',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: weightMain,
        withFlourish: ln.flourish,
      });
      // 同步凹凸凹槽
      helpers.drawFantasyScript(bctx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: '#242424',
        accentColor: '#242424',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: weightMain + 1.4,
        withFlourish: ln.flourish,
      });
      // 微发光冰蓝/香槟金嵌纹
      helpers.drawFantasyScript(ectx, w * 0.5, ln.y, ln.maxW, {
        size: ln.size,
        color: ln.accent ? '#f5d98e' : '#7dd3fc',
        accentColor: ln.accent ? '#fce6a8' : '#bae6fd',
        align: 'center',
        seed: ln.seed,
        density: ln.density,
        weight: Math.max(2.6, ln.size * 0.095),
        withFlourish: ln.flourish,
        glowColor: ln.accent ? '#f5d98e' : '#7dd3fc',
      });
    }
  } else {
    chiselStroke((g) => {
      g.beginPath();
      g.moveTo(154, 1068);
      g.quadraticCurveTo(w * 0.5, 992, w - 154, 1068);
    }, { color: '#efd592', emColor: '#f5d98e', lw: 3.4 });
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  bumpMap.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(bumpMap);
  tracker.tex(emissiveMap);
  return { map, bumpMap, emissiveMap, width: w, height: h };
}

// 程序化生成：沉没河底的巨大维斯特利亚古家族青铜浮雕徽章
function createCrestTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, emissiveMap: null };
  }
  const sz = 512, cx = 256, cy = 256;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = sz; cEm.height = sz;
  const ectx = cEm.getContext('2d');
  if (!ctx || !ectx) return { map: null, emissiveMap: null };

  // 青铜浮雕底盘与绿锈沉水包浆
  const rad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
  rad.addColorStop(0, '#a6874a');
  rad.addColorStop(0.55, '#685534');
  rad.addColorStop(0.82, '#35494a');
  rad.addColorStop(1, '#1d2935');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, sz, sz);

  // 同心青铜铭文环与星轨刻度
  const drawRings = (g, colA, colB) => {
    g.strokeStyle = colA;
    g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, 188, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = colB;
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 146, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 188 : 198;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 226, cy + Math.sin(a) * 226);
      g.stroke();
    }
    // 交叉古剑剪影
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx, cy);
      g.rotate(s * 0.62);
      g.strokeStyle = colA;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -132);
      g.lineTo(0, 128);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-26, 72);
      g.lineTo(26, 72);
      g.stroke();
      g.restore();
    }
    // 中心六瓣维斯特利亚雪花
    drawVesteriaSnowflake(g, cx, cy, 108, colB, 6);
  };

  drawRings(ctx, '#d9b86c', '#e2d2a0');
  drawRings(ectx, '#38bdf8', '#a5f3fc');

  const map = new THREE.CanvasTexture(cMap);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  tracker.tex(map);
  tracker.tex(emissiveMap);
  return { map, emissiveMap };
}

// 程序化生成：防水油布卷帆布织纹与折叠褶皱贴图 + 卷芯螺旋断面贴图（headless Node 安全）
function createTarpCanvasTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { sideMap: null, sideBump: null, endMap: null };
  }
  const w = 256, h = 256;
  const cSide = document.createElement('canvas');
  cSide.width = w; cSide.height = h;
  const ctx = cSide.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = w; cBump.height = h;
  const bctx = cBump.getContext('2d');
  const cEnd = document.createElement('canvas');
  cEnd.width = 128; cEnd.height = 128;
  const ectx = cEnd.getContext('2d');
  if (!ctx || !bctx || !ectx) return { sideMap: null, sideBump: null, endMap: null };

  // 潮湿深灰蓝油浸帆布基底
  ctx.fillStyle = '#29384c';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // 经纬粗帆布织纹
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(180,206,232,0.06)' : 'rgba(8,14,24,0.10)';
    ctx.fillRect(0, y, w, 2);
    bctx.fillStyle = y % 8 === 0 ? '#929292' : '#6c6c6c';
    bctx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(180,206,232,0.045)' : 'rgba(8,14,24,0.08)';
    ctx.fillRect(x, 0, 2, h);
  }

  // 沿油布卷身斜向压褶与绳捆勒痕
  const foldYs = [28, 74, 126, 178, 224];
  foldYs.forEach((fy, idx) => {
    const grad = ctx.createLinearGradient(0, fy - 14, 0, fy + 14);
    grad.addColorStop(0, 'rgba(12,18,28,0)');
    grad.addColorStop(0.42, 'rgba(8,13,22,0.44)');
    grad.addColorStop(0.58, 'rgba(148,176,208,0.16)');
    grad.addColorStop(1, 'rgba(12,18,28,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, fy - 14, w, 28);

    const bgrad = bctx.createLinearGradient(0, fy - 12, 0, fy + 12);
    bgrad.addColorStop(0, 'rgba(128,128,128,0)');
    bgrad.addColorStop(0.45, 'rgba(36,36,36,0.9)');
    bgrad.addColorStop(0.65, 'rgba(220,220,220,0.85)');
    bgrad.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bgrad;
    bctx.fillRect(0, fy - 12, w, 24);
    if (idx % 2 === 0) {
      ctx.strokeStyle = 'rgba(196,214,232,0.09)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, fy + 3);
      ctx.bezierCurveTo(w * 0.35, fy - 5, w * 0.7, fy + 7, w, fy + 2);
      ctx.stroke();
    }
  });

  // 三道麻绳束带处的深色压凹阴影
  [44, 128, 212].forEach((rx) => {
    const g = ctx.createLinearGradient(rx - 10, 0, rx + 10, 0);
    g.addColorStop(0, 'rgba(5,9,18,0)');
    g.addColorStop(0.5, 'rgba(5,9,18,0.52)');
    g.addColorStop(1, 'rgba(5,9,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - 10, 0, 20, h);
  });

  // 卷芯螺旋叠层端面
  ectx.fillStyle = '#1f2b3b';
  ectx.fillRect(0, 0, 128, 128);
  ectx.strokeStyle = '#0d1522';
  ectx.lineWidth = 4;
  ectx.beginPath();
  for (let a = 0; a < Math.PI * 8.5; a += 0.12) {
    const r = 4 + a * 2.05;
    const ex = 64 + Math.cos(a) * r;
    const ey = 64 + Math.sin(a) * r;
    if (a === 0) ectx.moveTo(ex, ey);
    else ectx.lineTo(ex, ey);
  }
  ectx.stroke();
  ectx.strokeStyle = 'rgba(165,192,220,0.22)';
  ectx.lineWidth = 1.8;
  ectx.beginPath();
  for (let a = 0.25; a < Math.PI * 8.5; a += 0.14) {
    const r = 6 + a * 2.05;
    const ex = 64 + Math.cos(a) * r;
    const ey = 64 + Math.sin(a) * r;
    if (a <= 0.3) ectx.moveTo(ex, ey);
    else ectx.lineTo(ex, ey);
  }
  ectx.stroke();

  const sideMap = new THREE.CanvasTexture(cSide);
  const sideBump = new THREE.CanvasTexture(cBump);
  const endMap = new THREE.CanvasTexture(cEnd);
  if ('SRGBColorSpace' in THREE) {
    sideMap.colorSpace = THREE.SRGBColorSpace;
    endMap.colorSpace = THREE.SRGBColorSpace;
  }
  sideMap.wrapS = THREE.RepeatWrapping;
  sideMap.wrapT = THREE.RepeatWrapping;
  sideBump.wrapS = THREE.RepeatWrapping;
  sideBump.wrapT = THREE.RepeatWrapping;
  tracker.tex(sideMap);
  tracker.tex(sideBump);
  tracker.tex(endMap);
  return { sideMap, sideBump, endMap };
}

// 雕刻有机渐变钟乳石 / 石笋车床几何（自带扩口钙华根裙，杜绝平切圆锥底悬空）
function createSculptedStalactiteGeo(THREE, tracker) {
  const profile = [
    new THREE.Vector2(0.002, 0.0),   // 尖端
    new THREE.Vector2(0.026, 0.16),
    new THREE.Vector2(0.058, 0.38),
    new THREE.Vector2(0.095, 0.66),
    new THREE.Vector2(0.118, 0.90),  // 微微瘤结起伏
    new THREE.Vector2(0.155, 1.12),
    new THREE.Vector2(0.215, 1.32),
    new THREE.Vector2(0.310, 1.48),  // 自然扩口融入洞顶/地岩根裙
    new THREE.Vector2(0.345, 1.56),
    new THREE.Vector2(0.002, 1.58),
  ];
  // 将坐标系设为根部 y = 0，尖端朝下 y = -1.56（或翻转作石笋）
  const geo = new THREE.LatheGeometry(profile, 9);
  geo.translate(0, -1.52, 0);
  // 轻微有机径向不对称扰动，摆脱机械旋转体观感
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const flute = 1.0 + 0.14 * Math.sin(ang * 3.0 + vy * 2.4) + 0.08 * Math.cos(ang * 5.0 - vy * 3.1);
    pos.setX(i, vx * flute);
    pos.setZ(i, vz * flute);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

// 程序化生成：高分辨率 512x512 暗青灰哥特石材漫反射 + 同步凹凸高度图（清晰石块砌缝、棱边风化与哑光凿石肌理，headless Node 安全）
function createGothicAshlarPbrTextures(THREE, tracker, { seed = 9187, repeatX = 2, repeatY = 2 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null };
  }
  const sz = 512;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const ctx = cMap.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = sz; cBump.height = sz;
  const bctx = cBump.getContext('2d');
  if (!ctx || !bctx) return { map: null, bumpMap: null };

  const rng = mulberry32(seed);

  // 1. 深灰蓝砂浆砌缝基底
  ctx.fillStyle = '#1b2638';
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#242424';
  bctx.fillRect(0, 0, sz, sz);

  // 2. 8 层错缝哥特大石块（Ashlar masonry）+ 每块独立冷灰青色调、凿痕颗粒与上左风化棱光/下右阴角阴影
  const rows = 8;
  const rowH = sz / rows;
  const mortar = 5;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const cols = r % 2 === 0 ? 4 : 4;
    const offset = r % 2 === 0 ? 0 : (sz / cols) * 0.5;
    const colW = sz / cols;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const bw = colW;
      const x1 = bx + mortar * 0.5;
      const y1 = y0 + mortar * 0.5;
      const w1 = bw - mortar;
      const h1 = rowH - mortar;

      // 单石冷青灰基色（暗青灰哥特石材，避免单调平板）
      const shade = 0.84 + rng() * 0.30;
      const rr = Math.round(58 * shade + (rng() - 0.5) * 8);
      const gg = Math.round(74 * shade + (rng() - 0.5) * 9);
      const bb = Math.round(98 * shade + (rng() - 0.5) * 11);

      const gStone = ctx.createLinearGradient(x1, y1, x1 + w1 * 0.25, y1 + h1);
      gStone.addColorStop(0.0, `rgb(${Math.min(255, rr + 14)}, ${Math.min(255, gg + 16)}, ${Math.min(255, bb + 18)})`);
      gStone.addColorStop(0.5, `rgb(${rr}, ${gg}, ${bb})`);
      gStone.addColorStop(1.0, `rgb(${Math.max(0, rr - 14)}, ${Math.max(0, gg - 16)}, ${Math.max(0, bb - 18)})`);
      ctx.fillStyle = gStone;
      ctx.fillRect(x1, y1, w1, h1);

      // 石块凹凸体（高起石面 + 柔和倒角边缘）
      const bVal = Math.round(166 + rng() * 38);
      bctx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bctx.fillRect(x1 + 2, y1 + 2, w1 - 4, h1 - 4);
      bctx.strokeStyle = 'rgb(112, 112, 112)';
      bctx.lineWidth = 3;
      bctx.strokeRect(x1 + 1.5, y1 + 1.5, w1 - 3, h1 - 3);

      // 左上风化微亮石棱 & 右下砌缝咬影
      ctx.strokeStyle = 'rgba(182, 206, 232, 0.20)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1 + 1, y1 + h1 - 1);
      ctx.lineTo(x1 + 1, y1 + 1);
      ctx.lineTo(x1 + w1 - 1, y1 + 1);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(10, 16, 28, 0.45)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x1 + w1 - 1, y1 + 1);
      ctx.lineTo(x1 + w1 - 1, y1 + h1 - 1);
      ctx.lineTo(x1 + 1, y1 + h1 - 1);
      ctx.stroke();
    }
  }

  // 3. 多尺度凿石粗粝斑点、风化剥蚀点与冷灰湿斑
  for (let i = 0; i < 4200; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rw = 1.5 + rng() * 6.5;
    const rh = 1.2 + rng() * 4.2;
    const bright = rng() > 0.50;
    ctx.fillStyle = bright ? 'rgba(185, 208, 234, 0.07)' : 'rgba(12, 18, 30, 0.11)';
    ctx.fillRect(px, py, rw, rh);
    bctx.fillStyle = bright ? 'rgba(220, 220, 220, 0.20)' : 'rgba(55, 55, 55, 0.24)';
    bctx.fillRect(px, py, rw, rh);
  }

  // 4. 细腻天然石材风化裂纹
  for (let k = 0; k < 22; k++) {
    let cx = rng() * sz;
    let cy = rng() * sz;
    ctx.strokeStyle = 'rgba(14, 22, 36, 0.26)';
    ctx.lineWidth = 1.0 + rng() * 1.1;
    bctx.strokeStyle = 'rgba(38, 38, 38, 0.62)';
    bctx.lineWidth = 1.6;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rng() - 0.5) * 38;
      cy += (rng() - 0.3) * 32;
      ctx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    ctx.stroke();
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    t.needsUpdate = true;
    tracker.tex(t);
  });
  return { map, bumpMap };
}

// R4 P0-2：高对比度 512x512 哥特条石码头砌筑漫反射 + 深度凹凸 + Sobel 切线法线 PBR 贴图套件（headless Node 安全）
function createHighContrastPierAshlarPbr(THREE, tracker, { seed = 9413 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null, normalMap: null };
  }
  const sz = 512;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const ctx = cMap.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = sz; cBump.height = sz;
  const bctx = cBump.getContext('2d');
  const cNorm = document.createElement('canvas');
  cNorm.width = sz; cNorm.height = sz;
  const nctx = cNorm.getContext('2d');
  if (!ctx || !bctx || !nctx) return { map: null, bumpMap: null, normalMap: null };

  const rng = mulberry32(seed);

  // 1. 深凿深蓝灰砂浆缝底色（强明暗对比，彻底打破平滑盒面）
  ctx.fillStyle = '#0e1624';
  ctx.fillRect(0, 0, sz, sz);
  bctx.fillStyle = '#141414';
  bctx.fillRect(0, 0, sz, sz);

  // 2. 6 层厚重错缝哥特码头大条石（每块显著明暗差 + 上左凿棱高光 + 下右深影咬缝）
  const rows = 6;
  const rowH = sz / rows;
  const mortar = 7;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const cols = r % 2 === 0 ? 3 : 4;
    const colW = sz / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.45;
    for (let c = -1; c <= cols; c++) {
      const x1 = c * colW + offset + mortar * 0.5;
      const y1 = y0 + mortar * 0.5;
      const w1 = colW - mortar;
      const h1 = rowH - mortar;

      // 单石强对比冷青灰石色（彻底去除平淡褐灰裸块感）
      const shade = 0.72 + rng() * 0.48;
      const rr = Math.round(56 * shade + (rng() - 0.5) * 10);
      const gg = Math.round(72 * shade + (rng() - 0.5) * 11);
      const bb = Math.round(96 * shade + (rng() - 0.5) * 13);

      const gStone = ctx.createLinearGradient(x1, y1, x1 + w1 * 0.32, y1 + h1);
      gStone.addColorStop(0.0, `rgb(${Math.min(255, rr + 22)}, ${Math.min(255, gg + 24)}, ${Math.min(255, bb + 26)})`);
      gStone.addColorStop(0.45, `rgb(${rr}, ${gg}, ${bb})`);
      gStone.addColorStop(1.0, `rgb(${Math.max(0, rr - 20)}, ${Math.max(0, gg - 22)}, ${Math.max(0, bb - 24)})`);
      ctx.fillStyle = gStone;
      ctx.fillRect(x1, y1, w1, h1);

      // 凹凸图：陡峭倒角石面与深凹砂浆槽
      const bVal = Math.round(168 + rng() * 54);
      bctx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bctx.fillRect(x1 + 4, y1 + 4, Math.max(2, w1 - 8), Math.max(2, h1 - 8));
      bctx.strokeStyle = 'rgb(92, 92, 92)';
      bctx.lineWidth = 4;
      bctx.strokeRect(x1 + 2, y1 + 2, Math.max(2, w1 - 4), Math.max(2, h1 - 4));

      // 左上明晰石棱受光边 + 右下深影倒角边
      ctx.strokeStyle = 'rgba(202, 224, 248, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1 + 1.5, y1 + h1 - 1.5);
      ctx.lineTo(x1 + 1.5, y1 + 1.5);
      ctx.lineTo(x1 + w1 - 1.5, y1 + 1.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(6, 12, 22, 0.66)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(x1 + w1 - 1.5, y1 + 1.5);
      ctx.lineTo(x1 + w1 - 1.5, y1 + h1 - 1.5);
      ctx.lineTo(x1 + 1.5, y1 + h1 - 1.5);
      ctx.stroke();

      // 单石内部手工平凿刻痕线
      const chiselCnt = 4 + Math.floor(rng() * 4);
      for (let ch = 0; ch < chiselCnt; ch++) {
        const cx = x1 + 8 + rng() * Math.max(4, w1 - 16);
        const cy = y1 + 8 + rng() * Math.max(4, h1 - 16);
        const cl = 8 + rng() * 20;
        ctx.strokeStyle = ch % 2 === 0 ? 'rgba(12, 20, 34, 0.24)' : 'rgba(196, 218, 242, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + cl, cy + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    }
  }

  // 3. 粗粝凿石颗粒与风化蚀坑
  for (let i = 0; i < 4600; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rw = 1.5 + rng() * 6.5;
    const rh = 1.2 + rng() * 4.5;
    const hi = rng() > 0.5;
    ctx.fillStyle = hi ? 'rgba(202, 222, 246, 0.085)' : 'rgba(10, 16, 28, 0.15)';
    ctx.fillRect(px, py, rw, rh);
    bctx.fillStyle = hi ? 'rgba(232, 232, 232, 0.24)' : 'rgba(40, 40, 40, 0.28)';
    bctx.fillRect(px, py, rw, rh);
  }

  // 4. 从高度图实时 Sobel 推导高精度切线空间法线贴图（确保远近距离均有扎实石块立体受光）
  let normalMap = null;
  try {
    const srcImg = bctx.getImageData(0, 0, sz, sz);
    const dstImg = nctx.createImageData(sz, sz);
    const s = srcImg.data;
    const d = dstImg.data;
    const sampleH = (x, y) => s[(((y + sz) % sz) * sz + ((x + sz) % sz)) * 4] / 255;
    const strength = 3.2;
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const tl = sampleH(x - 1, y - 1);
        const tc = sampleH(x, y - 1);
        const tr = sampleH(x + 1, y - 1);
        const ml = sampleH(x - 1, y);
        const mr = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1);
        const bc = sampleH(x, y + 1);
        const br = sampleH(x + 1, y + 1);
        const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        let nx = -gx * strength;
        let ny = -gy * strength;
        let nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen; ny *= invLen; nz *= invLen;
        const idx = (y * sz + x) * 4;
        d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        d[idx + 3] = 255;
      }
    }
    nctx.putImageData(dstImg, 0, 0);
    normalMap = new THREE.CanvasTexture(cNorm);
  } catch (_) {
    normalMap = null;
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, bumpMap, normalMap].forEach((t) => {
    if (!t) return;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    tracker.tex(t);
  });
  return { map, bumpMap, normalMap };
}

// 地下秘道微潮青石板三通道 512x512 PBR 套件（单砖 ±9% 明暗冷暖微差 + 深陷砖缝 AO/Sobel 法线 + 微潮高光层次粗糙度，headless Node 安全）
function createDampFlagstonePbrTextures(THREE, tracker, { seed = 9719 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 512;
  const invSz = 1 / sz;
  const cMap = document.createElement('canvas');
  cMap.width = sz; cMap.height = sz;
  const mCtx = cMap.getContext('2d');
  const cRough = document.createElement('canvas');
  cRough.width = sz; cRough.height = sz;
  const rCtx = cRough.getContext('2d');
  const cNorm = document.createElement('canvas');
  cNorm.width = sz; cNorm.height = sz;
  const nCtx = cNorm.getContext('2d');
  if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const rng = mulberry32(seed);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (px, py, s) => {
    const stride = px + 1;
    const tbl = new Float32Array(stride * (py + 1));
    for (let y = 0; y < py; y++) {
      for (let x = 0; x < px; x++) tbl[y * stride + x] = hash2i(x, y, s);
      tbl[y * stride + px] = tbl[y * stride];
    }
    for (let x = 0; x <= px; x++) tbl[py * stride + x] = tbl[x];
    return (u, v) => {
      const fx = u * px;
      const fy = v * py;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const ix = ((x0 % px) + px) % px;
      const iy = ((y0 % py) + py) % py;
      const i0 = iy * stride + ix;
      const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
      const b = tbl[i0 + stride] + (tbl[i0 + stride + 1] - tbl[i0 + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const dampMacroN = makePeriodicNoise(4, 4, seed + 13);
  const stoneMacroN = makePeriodicNoise(8, 8, seed + 29);
  const grainN = makePeriodicNoise(28, 28, seed + 47);
  const fineN = makePeriodicNoise(64, 64, seed + 71);
  const pitN = makePeriodicNoise(48, 48, seed + 97);
  const edgeWarpN = makePeriodicNoise(32, 32, seed + 131);
  const mossN = makePeriodicNoise(16, 16, seed + 173);

  // 6 层无缝错缝哥特大青石板布局（每行 3 或 4 块整数周期，接缝完美对齐零拼接线）
  const rows = 6;
  const rowCols = [3, 4, 3, 4, 3, 4];
  const rowOff = [0.0, 0.42, 0.24, 0.68, 0.51, 0.14];
  const rowBaseIdx = new Int32Array(rows);
  let totalBlocks = 0;
  for (let r = 0; r < rows; r++) {
    rowBaseIdx[r] = totalBlocks;
    totalBlocks += rowCols[r];
  }
  const blkTone = new Float32Array(totalBlocks);
  const blkCool = new Float32Array(totalBlocks);
  const blkHeight = new Float32Array(totalBlocks);
  const blkWear = new Float32Array(totalBlocks);
  const blkDampBias = new Float32Array(totalBlocks);
  for (let i = 0; i < totalBlocks; i++) {
    blkTone[i] = 1.0 + (rng() - 0.5) * 0.19;      // ±9.5% 单石明暗微差
    blkCool[i] = (rng() - 0.5) * 16.0;            // 冷青蓝岩 / 微暖灰石冷暖微差
    blkHeight[i] = (rng() - 0.5) * 0.085;         // 单石微高差
    blkWear[i] = 0.35 + rng() * 0.65;             // 踩踏磨润程度
    blkDampBias[i] = (rng() - 0.5) * 0.18;        // 单石吸水微潮差异
  }

  const mImg = mCtx.createImageData(sz, sz);
  const rImg = rCtx.createImageData(sz, sz);
  const nImg = nCtx.createImageData(sz, sz);
  const mDst = mImg.data;
  const rDst = rImg.data;
  const nDst = nImg.data;
  const height = new Float32Array(sz * sz);

  // 归一化世界砖缝尺寸（行高 1/6，列宽 1/3..1/4，统一按整张贴图 UV 尺度算真实等宽砖缝！）
  const groutUvHalf = 0.0048; // ~5px 全缝宽
  const bevelUvW = 0.0088;    // ~4.5px 斜角倒边

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowBase = y * sz;
    const rf = v * rows;
    const rIdx = Math.floor(rf) % rows;
    const lv = rf - Math.floor(rf);
    const cols = rowCols[rIdx];
    const offU = rowOff[rIdx];

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const uShift = (u + offU) % 1.0;
      const cf = uShift * cols;
      const cIdx = Math.floor(cf) % cols;
      const lu = cf - Math.floor(cf);
      const bid = rowBaseIdx[rIdx] + cIdx;

      const dMacro = dampMacroN(u, v);
      const sMacro = stoneMacroN(u, v);
      const grain = grainN(u, v);
      const fine = fineN(u, v);
      const pit = pitN(u, v);
      const moss = mossN(u, v);
      const speck = hash2i(x, y, seed + 211);

      // 手工打凿古青石板有机微不规则边界（统一转至 [0..1] 贴图 UV 尺度，保证横竖缝等宽！）
      const edgeJit = (edgeWarpN(u, v) - 0.5) * 0.0028 + (fine - 0.5) * 0.0014;
      const distTop = lv / rows + edgeJit;
      const distBot = (1.0 - lv) / rows - edgeJit;
      const distLeft = lu / cols + edgeJit;
      const distRight = (1.0 - lu) / cols - edgeJit;
      const edgeDist = Math.min(Math.min(distTop, distBot), Math.min(distLeft, distRight));

      const stoneMask = smoothstep(groutUvHalf - 0.0014, groutUvHalf + 0.0018, edgeDist);
      const bevelRamp = smoothstep(groutUvHalf, groutUvHalf + bevelUvW, edgeDist);
      const creviceAO = smoothstep(groutUvHalf * 0.5, groutUvHalf + bevelUvW * 2.5, edgeDist);

      // 表面风化微坑、矿物深点与暗河水汽潮斑
      const pitDepth = pit < 0.25 ? Math.pow((0.25 - pit) / 0.25, 1.75) : 0.0;
      const darkFleck = speck < 0.055 ? (0.055 - speck) / 0.055 : 0.0;
      const micaSpark = speck > 0.96 ? (speck - 0.96) / 0.04 : 0.0;
      // 微潮水迹场（低频斑块 + 单石吸水差异，避开粗坑与砖缝）
      const dampField = smoothstep(0.46, 0.78, dMacro + blkDampBias[bid] + (sMacro - 0.5) * 0.16);
      const creviceMoss = (1.0 - creviceAO) * smoothstep(0.56, 0.84, moss) * 0.72;

      // 1) 真实几何高度场（深陷砖缝 0.10、陡峭倒角、单石微高差、凿面颗粒与微蚀坑）
      const chiselMicro =
        (sMacro - 0.5) * 0.065 +
        (grain - 0.5) * 0.052 +
        (fine - 0.5) * 0.036 +
        (speck - 0.5) * 0.022 -
        pitDepth * 0.17;
      const stoneH = 0.66 + blkHeight[bid] + bevelRamp * 0.16 + chiselMicro;
      const groutH = 0.10 + (grain - 0.5) * 0.045 + (speck - 0.5) * 0.035;
      height[rowBase + x] = clamp01(lerp(groutH, stoneH, stoneMask));

      // 2) 漫反射（暗青灰哥特青石板 + 单石 ±9.5% 明暗冷暖差 + 潮湿暗化层次 + 深陷砖缝 AO + 零星幽冷潮苔）
      const tone = blkTone[bid];
      const cool = blkCool[bid];
      const gradInSlab = ((lu - 0.5) * 0.6 + (lv - 0.5) * 0.8) * 14.0;
      const surfVar = (sMacro - 0.5) * 18 + (grain - 0.5) * 15 + (fine - 0.5) * 10;

      let sr = (72 - cool * 0.42) * tone + gradInSlab * 0.75 + surfVar * 0.88 - pitDepth * 24 - darkFleck * 22 + micaSpark * 14;
      let sg = (88 + cool * 0.14) * tone + gradInSlab * 0.88 + surfVar * 0.94 - pitDepth * 26 - darkFleck * 24 + micaSpark * 16;
      let sb = (112 + cool * 0.56) * tone + gradInSlab * 1.0 + surfVar - pitDepth * 28 - darkFleck * 24 + micaSpark * 18;

      // 暗河水汽微潮暗化（真实湿石物理变深约 12%–16%，增强层次感）
      const dampDarken = 1.0 - dampField * 0.16;
      sr *= dampDarken;
      sg *= dampDarken * 1.01;
      sb *= dampDarken * 1.03;

      // 左上风化受光石棱 & 右下砖缝咬影 + 周边深度 AO
      const topLeftRim = (1.0 - smoothstep(groutUvHalf, groutUvHalf + bevelUvW * 1.15, Math.min(distTop, distLeft))) * stoneMask;
      const botRightRim = (1.0 - smoothstep(groutUvHalf, groutUvHalf + bevelUvW * 1.15, Math.min(distBot, distRight))) * stoneMask;
      const edgeLight = topLeftRim * 15.0 - botRightRim * 17.0;
      const aoMul = 0.72 + creviceAO * 0.28;
      sr = (sr + edgeLight) * aoMul;
      sg = (sg + edgeLight * 1.04) * aoMul;
      sb = (sb + edgeLight * 1.12) * aoMul;

      // 深陷青黑砖缝泥浆 AO（比砖面暗约 45%–52%，带潮泥粗粒）
      const groutGrit = (grain - 0.5) * 14 + (speck - 0.5) * 10;
      const mr = 28 + groutGrit * 0.75;
      const mg = 38 + groutGrit * 0.85;
      const mb = 52 + groutGrit;

      let r = lerp(mr, sr, stoneMask);
      let g = lerp(mg, sg, stoneMask);
      let b = lerp(mb, sb, stoneMask);

      // 砖缝角落克制幽冷暗河潮苔
      if (creviceMoss > 0.01) {
        r = lerp(r, 34 + grain * 14, creviceMoss * 0.65);
        g = lerp(g, 66 + grain * 18, creviceMoss * 0.65);
        b = lerp(b, 58 + grain * 14, creviceMoss * 0.65);
      }

      // 3) 哑光颗粒凿石粗糙度贴图（严格锁定石面 0.68–0.88 零塑料反光，砖缝深哑光 0.92–0.98、暗河微潮区仍保持哑光石质感）
      const centerWear = smoothstep(groutUvHalf + 0.004, groutUvHalf + 0.028, edgeDist) * blkWear[bid];
      let stoneRough =
        0.805 -
        centerWear * 0.055 -
        dampField * 0.065 +
        (1.0 - sMacro) * 0.065 +
        (grain - 0.5) * 0.105 +
        (fine - 0.5) * 0.060 +
        (speck - 0.5) * 0.042 +
        pitDepth * 0.14 +
        darkFleck * 0.06 -
        micaSpark * 0.04 +
        (1.0 - creviceAO) * 0.095;
      stoneRough = Math.max(0.68, Math.min(0.88, stoneRough));
      const groutRough = Math.max(0.92, Math.min(0.98, 0.955 + (speck - 0.5) * 0.036 + (1.0 - grain) * 0.02));
      let finalRough = lerp(groutRough, stoneRough, stoneMask);
      finalRough = lerp(finalRough, 0.95, creviceMoss * 0.85);
      const rb = (clamp01(finalRough) * 255 + 0.5) | 0;

      const p = (rowBase + x) << 2;
      mDst[p] = clamp255(r) | 0;
      mDst[p + 1] = clamp255(g) | 0;
      mDst[p + 2] = clamp255(b) | 0;
      mDst[p + 3] = 255;

      rDst[p] = rb;
      rDst[p + 1] = rb;
      rDst[p + 2] = rb;
      rDst[p + 3] = 255;
    }
  }

  // 4) 周期无缝 3×3 Sobel 切线空间法线贴图（独立高度场驱动，深凹砖缝与石棱极富立体纵深）
  const nStrength = 3.6;
  for (let y = 0; y < sz; y++) {
    const ym = (y - 1 + sz) & (sz - 1);
    const yp = (y + 1) & (sz - 1);
    const rowM = ym * sz;
    const rowC = y * sz;
    const rowP = yp * sz;
    for (let x = 0; x < sz; x++) {
      const xm = (x - 1 + sz) & (sz - 1);
      const xp = (x + 1) & (sz - 1);
      const gx =
        (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) -
        (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
      const gy =
        (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) -
        (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
      let nx = -gx * nStrength;
      let ny = -gy * nStrength;
      let nz = 1.0;
      const invL = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invL; ny *= invL; nz *= invL;
      const p = (rowC + x) << 2;
      nDst[p] = clamp255((nx * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 1] = clamp255((ny * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 2] = clamp255((nz * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 3] = 255;
    }
  }

  mCtx.putImageData(mImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(cMap);
  const normalMap = new THREE.CanvasTexture(cNorm);
  const roughnessMap = new THREE.CanvasTexture(cRough);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  if ('NoColorSpace' in THREE) {
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;
  }
  [map, normalMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    tracker.tex(t);
  });
  return { map, normalMap, roughnessMap };
}

// R4 P1-3：程序化雪瓷冷灰蓝哥特凹槽石柱漫反射 + 竖向石纹凹凸贴图（含柱头柱础暗角 AO，彻底摆脱纯白 PVC 管观感）
function createPorcelainFlutedColumnTextures(THREE, tracker, { flutes = 14, seed = 6311 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null };
  }
  const w = 512;
  const h = 512;
  const cMap = document.createElement('canvas');
  cMap.width = w; cMap.height = h;
  const ctx = cMap.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = w; cBump.height = h;
  const bctx = cBump.getContext('2d');
  if (!ctx || !bctx) return { map: null, bumpMap: null };

  const rng = mulberry32(seed);

  // 1. 柔和雪瓷灰蓝雕刻石材基底 + 顶部柱头/底部柱础自然环境暗角 AO
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.00, '#6a7f9a'); // 柱头衔接暗角 AO
  vGrad.addColorStop(0.11, '#a9bdd4');
  vGrad.addColorStop(0.48, '#c2d3e6'); // 柔和雪瓷冷灰蓝主体（绝非死白塑料）
  vGrad.addColorStop(0.87, '#a2b6ce');
  vGrad.addColorStop(1.00, '#5f7490'); // 柱础衔接暗角 AO
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);

  // 2. 14 道清晰哥特竖向凹槽明暗与同步深度凹凸（在柱顶柱底 7% 处优雅圆润收槽）
  const fluteW = w / flutes;
  const yTop = h * 0.07;
  const yBot = h * 0.93;
  const chH = yBot - yTop;
  for (let i = 0; i < flutes; i++) {
    const x0 = i * fluteW;
    // 凹槽漫反射内影（左深右微受光，塑造雕塑级立体凹槽）
    const fg = ctx.createLinearGradient(x0, 0, x0 + fluteW, 0);
    fg.addColorStop(0.00, 'rgba(228, 240, 255, 0.26)');
    fg.addColorStop(0.10, 'rgba(20, 34, 54, 0.34)');
    fg.addColorStop(0.46, 'rgba(32, 48, 72, 0.22)');
    fg.addColorStop(0.84, 'rgba(182, 206, 232, 0.16)');
    fg.addColorStop(0.92, 'rgba(232, 244, 255, 0.28)');
    fg.addColorStop(1.00, 'rgba(228, 240, 255, 0.24)');
    ctx.fillStyle = fg;
    ctx.fillRect(x0, yTop, fluteW, chH);

    // 凹槽凹凸高度（棱脊高亮 #ececec，槽心深凹 #2a2a2a）
    const bg = bctx.createLinearGradient(x0, 0, x0 + fluteW, 0);
    bg.addColorStop(0.00, '#ececec');
    bg.addColorStop(0.12, '#626262');
    bg.addColorStop(0.50, '#262626');
    bg.addColorStop(0.88, '#626262');
    bg.addColorStop(1.00, '#ececec');
    bctx.fillStyle = bg;
    bctx.fillRect(x0, yTop, fluteW, chH);
  }

  // 3. 3 道古典柱身水平石鼓接缝（Drum Joints）+ 细腻寒霜石脉与微孔肌理
  [0.29, 0.54, 0.78].forEach((fy) => {
    const jy = fy * h;
    ctx.fillStyle = 'rgba(22, 34, 54, 0.28)';
    ctx.fillRect(0, jy, w, 2.5);
    ctx.fillStyle = 'rgba(220, 236, 252, 0.18)';
    ctx.fillRect(0, jy + 2.5, w, 1.5);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, jy, w, 3);
  });

  for (let k = 0; k < 2800; k++) {
    const px = rng() * w;
    const py = rng() * h;
    const rw = 1.2 + rng() * 3.8;
    const rh = 2.0 + rng() * 8.0;
    const hi = rng() > 0.52;
    ctx.fillStyle = hi ? 'rgba(226, 238, 252, 0.06)' : 'rgba(26, 40, 62, 0.08)';
    ctx.fillRect(px, py, rw, rh);
    bctx.fillStyle = hi ? 'rgba(180, 180, 180, 0.16)' : 'rgba(70, 70, 70, 0.18)';
    bctx.fillRect(px, py, rw, rh);
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    tracker.tex(t);
  });
  return { map, bumpMap };
}

// R4 P1-3：真实 3D 雕刻 14 道竖向哥特凹槽柱身几何（带顶部与底部平滑圆润收槽领口）
function createFlutedGothicColumnGeo(THREE, tracker, {
  rTop = 0.112,
  rBot = 0.126,
  height = 2.72,
  flutes = 14,
  fluteDepth = 0.135,
} = {}) {
  const radSegs = flutes * 4;
  const hSegs = 12;
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, radSegs, hSegs, false);
  const pos = geo.attributes.position;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < 1e-4) continue;
    // 顶部/底部 7% 平滑收槽至圆柱领口
    const uY = (vy + halfH) / height;
    const endTaper = Math.min(
      Math.max(0, (uY - 0.04) / 0.08),
      Math.max(0, (0.96 - uY) / 0.08),
      1.0
    );
    const smoothTaper = endTaper * endTaper * (3 - 2 * endTaper);
    const ang = Math.atan2(vz, vx);
    // 半圆凹槽截面（凹槽宽阔深邃，槽间保留清晰锐利石棱 Arris）
    const wave = 0.5 - 0.5 * Math.cos(ang * flutes);
    const scoop = Math.pow(wave, 0.72);
    const scaleR = 1.0 - fluteDepth * scoop * smoothTaper;
    pos.setX(i, vx * scaleR);
    pos.setZ(i, vz * scaleR);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

// 程序化生成：角色双靴贴地柔和接触阴影（Contact AO）高斯柔焦径向羽化贴图（headless Node 安全）
function createBootAoTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.02, sz * 0.5, sz * 0.5, sz * 0.49);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.48, 'rgba(255,255,255,0.32)');
  g.addColorStop(0.74, 'rgba(255,255,255,0.09)');
  g.addColorStop(0.90, 'rgba(255,255,255,0.018)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

// 3A 清澈地下暗河水面引擎（深邃冰蓝/青翠水底透色 + 双层丝滑柔和法线波纹 + 桥体与灯火微弱倒影 + 水晶/桩基接触波纹）
function createSubterraneanRiverWater(THREE, tracker, worldTex, opts = {}) {
  const width = opts.width || 9.4;
  const depth = opts.depth || 19.6;
  const fadeFarStart = Array.isArray(opts.fadeZ) && Number.isFinite(opts.fadeZ[2]) ? opts.fadeZ[2] : -6.2;
  const fadeFarEnd = Array.isArray(opts.fadeZ) && Number.isFinite(opts.fadeZ[3]) ? opts.fadeZ[3] : -11.4;
  const MAX_LANTERNS = 12;
  const MAX_OBSTACLES = 16;
  const MAX_RIPPLES = 6;

  let wMaps = null;
  if (worldTex && typeof worldTex.waterMaps === 'function') {
    try { wMaps = worldTex.waterMaps(); } catch (_) { wMaps = null; }
  }
  if (!wMaps || !wMaps.normalA || !wMaps.normalB || !wMaps.causticFoam) {
    const mkDT = (rgba) => {
      const dt = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
      dt.wrapS = THREE.RepeatWrapping;
      dt.wrapT = THREE.RepeatWrapping;
      dt.needsUpdate = true;
      return tracker.tex(dt);
    };
    const fn = mkDT([128, 128, 255, 255]);
    wMaps = { normalA: fn, normalB: fn, causticFoam: mkDT([96, 96, 120, 148]) };
  }

  const lanternPosArr = Array.from({ length: MAX_LANTERNS }, () => new THREE.Vector4(0, 0, 0, 0));
  const lanternColArr = Array.from({ length: MAX_LANTERNS }, () => new THREE.Color(0x67e8f9));
  const obstacleArr = Array.from({ length: MAX_OBSTACLES }, () => new THREE.Vector4(0, 0, 0, 0));
  const rippleArr = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99.0, 0.0));

  const fogUniforms = THREE.UniformsUtils && THREE.UniformsLib && THREE.UniformsLib.fog
    ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog)
    : {
        fogDensity: { value: 0.00025 },
        fogNear: { value: 1 },
        fogFar: { value: 2000 },
        fogColor: { value: new THREE.Color(0x162442) },
      };

  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 64, 48));
  geo.rotateX(-Math.PI * 0.5);

  const uniforms = Object.assign(fogUniforms, {
    uTime: { value: 0 },
    uSize: { value: new THREE.Vector2(width, depth) },
    uFadeFar: { value: new THREE.Vector2(fadeFarStart, fadeFarEnd) },
    tNormalA: { value: wMaps.normalA },
    tNormalB: { value: wMaps.normalB },
    tCausticFoam: { value: wMaps.causticFoam },
    uDeepColor: { value: new THREE.Color(0x07264a) },
    uMidColor: { value: new THREE.Color(0x0e4f78) },
    uShallowColor: { value: new THREE.Color(0x197b96) },
    uBedColor: { value: new THREE.Color(0x1c3d58) },
    uCavernReflTop: { value: new THREE.Color(0x284e7e) },
    uCavernReflLow: { value: new THREE.Color(0x132b4f) },
    uAurora: { value: 0.0 },
    uWind: { value: 0.24 },
    uLanternCount: { value: 0 },
    uLanternPos: { value: lanternPosArr },
    uLanternCol: { value: lanternColArr },
    uObstacleCount: { value: 0 },
    uObstacles: { value: obstacleArr },
    uRipples: { value: rippleArr },
  });

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uWind;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vSwell;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec4 wp0 = modelMatrix * vec4(p, 1.0);
        // 极柔和低幅微澜起伏（告别锯齿瓦楞塑料感）
        float shoreDamp = smoothstep(0.0, 0.12, min(uv.x, 1.0 - uv.x));
        float swell = (sin(wp0.x * 0.85 + wp0.z * 0.62 - uTime * 0.95) * 0.008
                    + cos(wp0.x * -0.58 + wp0.z * 0.92 - uTime * 0.72) * 0.006) * shoreDamp * (0.85 + uWind * 0.35);
        p.y += swell;
        vSwell = swell;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform vec2 uSize;
      uniform vec2 uFadeFar;
      uniform sampler2D tNormalA;
      uniform sampler2D tNormalB;
      uniform sampler2D tCausticFoam;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uShallowColor;
      uniform vec3 uBedColor;
      uniform vec3 uCavernReflTop;
      uniform vec3 uCavernReflLow;
      uniform float uAurora;
      uniform float uWind;
      uniform int uLanternCount;
      uniform vec4 uLanternPos[12];
      uniform vec3 uLanternCol[12];
      uniform int uObstacleCount;
      uniform vec4 uObstacles[16];
      uniform vec4 uRipples[6];
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vSwell;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vNoise(vec2 p) {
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
        float t = uTime;
        vec2 wXZ = vWorldPos.xz;

        // 远端平滑羽化衔接 far.js 远景延展暗河
        float farFade = smoothstep(uFadeFar.y, uFadeFar.x, vWorldPos.z);
        if (farFade < 0.003) discard;

        // 左右驳岸距离与浅深水深曲线
        float bankDist = min(vUv.x, 1.0 - vUv.x) * uSize.x;
        float shoreT = clamp(bankDist / 2.25, 0.0, 1.0);
        float bedNoise = 0.88 + 0.24 * vNoise(wXZ * 0.42);
        float waterDepth = pow(shoreT, 0.72) * 2.15 * bedNoise;

        // 1. 双层丝滑柔和斜向流体法线（互质 37° 旋转，消除平行瓦楞横条与塑料高光！）
        vec2 flow = vec2(0.07, 0.34) * (0.85 + uWind * 0.35);
        mat2 rotA = mat2(0.9455, -0.3256, 0.3256, 0.9455);
        mat2 rotB = mat2(0.7986, 0.6018, -0.6018, 0.7986);
        vec2 uvA = (rotA * wXZ) * 0.19 - flow * (t * 0.14);
        vec2 uvB = (rotB * wXZ) * 0.31 - flow * (t * 0.19) + vec2(0.37, -0.23);
        vec3 nA = texture2D(tNormalA, uvA).xyz * 2.0 - 1.0;
        vec3 nB = texture2D(tNormalB, uvB).xyz * 2.0 - 1.0;

        float camDist = length(cameraPosition - vWorldPos);
        float distAA = 1.0 / (1.0 + camDist * 0.055);
        vec2 slope = (nA.xy * 0.56 + nB.xy * 0.44) * 0.23 * distAA;

        // 2. 障碍物（木舟、桥墩、木栈桥桩基、岸边蓝晶簇）柔和接触波纹与贴水暗影
        float obsAO = 1.0;
        float obsWaterline = 0.0;
        float obsRippleGlint = 0.0;
        for (int i = 0; i < 16; i++) {
          if (i >= uObstacleCount) break;
          vec4 ob = uObstacles[i];
          vec2 dv = wXZ - ob.xy;
          float d = length(dv);
          float dEdge = d - max(0.10, ob.z);
          vec2 dir = dv / max(d, 1e-4);
          // 柔和入水暗影（杜绝硬黑圈）
          float aoM = 1.0 - smoothstep(-0.08, 0.34, dEdge);
          obsAO *= (1.0 - aoM * mix(0.24, 0.36, step(0.5, ob.w)));
          // 极细柔的水线接触泡沫/亮线
          float jit = (vNoise(wXZ * 6.5 + vec2(t * 0.25, -t * 0.20)) - 0.5) * 0.035;
          float collar = exp(-max(0.0, dEdge + jit) * 16.0) * smoothstep(-0.04, 0.03, dEdge);
          obsWaterline = max(obsWaterline, collar * 0.36);
          // 细腻柔和同心接触波纹（仅扰动法线与极轻水光）
          if (dEdge > -0.02 && dEdge < 1.15) {
            float envR = exp(-max(0.0, dEdge) * 2.3) * smoothstep(-0.02, 0.08, dEdge) * (1.0 - smoothstep(0.82, 1.15, dEdge));
            float ph = dEdge * 12.5 - t * 2.2;
            slope += dir * cos(ph) * envR * 0.14;
            obsRippleGlint = max(obsRippleGlint, pow(max(0.0, sin(ph)), 4.0) * envR * 0.16);
          }
        }

        // 3. 交互/钟乳滴水涟漪（triggerWave / triggerRipple）
        float ripGlow = 0.0;
        for (int i = 0; i < 6; i++) {
          vec4 rp = uRipples[i];
          float age = t - rp.z;
          if (age > 0.0 && age < 3.4 && rp.w > 0.001) {
            vec2 dv = wXZ - rp.xy;
            float d = length(dv);
            vec2 dir = dv / max(d, 1e-4);
            float rad = age * 1.45;
            float fade = (1.0 - age / 3.4);
            fade = fade * fade * rp.w;
            float ring1 = exp(-pow((d - rad) * 4.5, 2.0));
            float ring2 = exp(-pow((d - rad * 0.65) * 5.6, 2.0)) * 0.55;
            slope += dir * cos((d - rad) * 12.0) * (ring1 + ring2) * fade * 0.18;
            ripGlow += (ring1 * 0.58 + ring2 * 0.34) * fade;
          }
        }

        vec3 N = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = clamp(0.03 + 0.97 * pow(1.0 - ndotv, 4.2), 0.03, 0.56);

        // 4. 清澈深邃冰蓝 + 青翠水底透色与水下柔焦散
        vec2 bedXZ = wXZ + N.xz * clamp(waterDepth * 0.24, 0.04, 0.32);
        vec2 st = vec2(bedXZ.x * 1.15, bedXZ.y * 1.55);
        float bedStone = 0.78 + 0.22 * vNoise(st * 1.8) + 0.10 * vNoise(bedXZ * 4.5);
        float mineralVein = pow(clamp(1.0 - abs(vNoise(bedXZ * 0.72 + vec2(2.1, -1.7)) * 2.0 - 1.0), 0.0, 1.0), 3.6);
        vec3 bedCol = uBedColor * bedStone + vec3(0.05, 0.28, 0.36) * mineralVein * 0.85;

        // 柔和双频水下焦散（清透冰青翡翠微光）
        vec2 cUv1 = bedXZ * 0.32 - flow * (t * 0.15) + N.xz * 0.16;
        vec2 cUv2 = (rotB * bedXZ) * 0.26 + flow * (t * 0.11) - N.xz * 0.12;
        float ca1 = texture2D(tCausticFoam, cUv1).r;
        float ca2 = texture2D(tCausticFoam, cUv2).g;
        float caustic = pow(clamp(ca1 * ca2 * 1.85 + max(ca1, ca2) * 0.32, 0.0, 1.0), 1.55);
        float causticMask = exp(-waterDepth * 0.42) * smoothstep(0.04, 0.28, waterDepth);

        // Beer-Lambert 清透冰青 → 深邃皇家冰蓝渐变
        vec3 depthTint = mix(uShallowColor, uMidColor, smoothstep(0.0, 0.62, shoreT));
        depthTint = mix(depthTint, uDeepColor, smoothstep(0.45, 1.0, shoreT));
        vec3 trans = exp(-vec3(1.02, 0.44, 0.26) * (waterDepth / max(0.38, ndotv)));
        vec3 bedLit = bedCol * 0.72 + vec3(0.24, 0.78, 0.92) * caustic * causticMask * (0.48 + uAurora * 0.35);
        vec3 waterBody = bedLit * trans + depthTint * (1.0 - trans) * 0.92;
        // 岸边冰蓝水下柔和内散射光晕（增添清透灵动感）
        waterBody += vec3(0.06, 0.30, 0.42) * (1.0 - shoreT) * 0.45;
        waterBody *= obsAO;

        // 5. 桥体倒影与桥下拱荫（石拱桥中心 x=0.3, z=0.2, 长 9.2, 宽 3.5 -> z in [-1.55, 1.95]）
        float inBridgeX = smoothstep(-4.65, -4.05, wXZ.x) * smoothstep(5.25, 4.65, wXZ.x);
        float bridgeShadeZ = smoothstep(-2.45, -1.25, wXZ.y) * smoothstep(2.85, 1.65, wXZ.y);
        float bridgeUnderShadow = inBridgeX * bridgeShadeZ;
        // 桥北侧轻斜投下的拱身暗蓝倒影轮廓（随波纹轻微摇曳）
        float archDistX = abs(wXZ.x - 0.3 + N.x * 0.35);
        float bridgeReflBand = inBridgeX * smoothstep(-4.4, -2.6, wXZ.y) * smoothstep(-1.1, -2.0, wXZ.y)
                             * (0.55 + 0.45 * smoothstep(1.2, 3.6, archDistX));
        waterBody *= mix(1.0, 0.56, bridgeUnderShadow);
        vec3 bridgeReflTint = vec3(0.08, 0.14, 0.24);

        // 6. 洞穹幽蓝冷辉环境倒影 + 丝滑液面反射
        vec3 R = reflect(-V, N);
        float rUp = clamp(R.y, 0.0, 1.0);
        vec3 envRefl = mix(uCavernReflLow, uCavernReflTop, pow(rUp, 0.65));
        envRefl = mix(envRefl, bridgeReflTint, clamp(bridgeReflBand * 0.72 + bridgeUnderShadow * 0.55, 0.0, 0.82));
        vec3 col = mix(waterBody, envRefl, fresnel * 0.62);

        // 7. 桥畔灯火、魔晶簇与栈桥小灯的柔和波纹撕裂倒影柱
        vec2 viewH = cameraPosition.xz - wXZ;
        float vhL = length(viewH);
        vec2 vFwd = vhL > 1e-4 ? (viewH / vhL) : vec2(0.0, 1.0);
        vec2 vPerp = vec2(-vFwd.y, vFwd.x);
        vec3 lanternSum = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          if (i >= uLanternCount) break;
          vec4 lp = uLanternPos[i];
          if (lp.w <= 0.002) continue;
          vec2 toL = lp.xz - wXZ;
          float distXZ = length(toL);
          float along = dot(-toL, vFwd);
          float tearX = dot(N.xz, vPerp) * (0.95 + distXZ * 0.14);
          float crossOff = abs(dot(toL, vPerp) + tearX);
          float wCore = 0.26 + distXZ * 0.042;
          float wHalo = 0.72 + distXZ * 0.085;
          float gx = exp(-(crossOff * crossOff) / max(wCore * wCore, 0.03));
          float hx = exp(-(crossOff * crossOff) / max(wHalo * wHalo, 0.12));
          float bandAlong = smoothstep(-2.4, 0.6, along) * exp(-max(0.0, along) * 0.15);
          float att = 1.0 / (1.0 + distXZ * distXZ * 0.018);
          float silkyWave = 0.68 + 0.32 * sin(distXZ * 4.2 - t * 1.9 + N.z * 3.0);
          float energy = (gx * 0.52 + hx * 0.24) * bandAlong * att * silkyWave * lp.w;
          lanternSum += uLanternCol[i] * energy;
        }
        // 柔和肩压缩防止过曝烧白
        float lMax = max(lanternSum.r, max(lanternSum.g, lanternSum.b));
        if (lMax > 0.72) {
          lanternSum *= (0.72 + 0.34 * (1.0 - exp(-(lMax - 0.72) * 1.4))) / lMax;
        }
        col += lanternSum * smoothstep(0.0, 0.18, bankDist);

        // 8. 岸边与障碍物极细柔水线亮边 + 涟漪微光
        float shoreLine = exp(-bankDist * 7.5) * smoothstep(0.0, 0.05, bankDist) * 0.24;
        col += vec3(0.42, 0.78, 0.94) * (shoreLine + obsWaterline * 0.52 + obsRippleGlint + ripGlow * 0.55);

        float shoreAlpha = smoothstep(0.0, 0.12, bankDist);
        float alpha = clamp(mix(0.76, 0.95, shoreT) + fresnel * 0.10, 0.0, 0.96) * shoreAlpha * farFade;
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'secret_3a_underground_river';
  mesh.renderOrder = 2;

  let lastTime = 0;
  let rippleCursor = 0;
  const tmpWorldPt = new THREE.Vector3();

  function setLanterns(list = []) {
    let count = 0;
    for (let i = 0; i < list.length && count < MAX_LANTERNS; i++) {
      const it = list[i];
      if (!it) continue;
      lanternPosArr[count].set(it.x || 0, it.y || 1, it.z || 0, Math.max(0, it.intensity || 0));
      lanternColArr[count].set(it.color !== undefined ? it.color : 0x67e8f9);
      count++;
    }
    uniforms.uLanternCount.value = count;
  }

  function setObstacles(list = []) {
    let count = 0;
    for (let i = 0; i < list.length && count < MAX_OBSTACLES; i++) {
      const it = list[i];
      if (!it) continue;
      obstacleArr[count].set(it.x || 0, it.z || 0, Math.max(0.08, it.r || 0.4), it.kind || 0);
      count++;
    }
    uniforms.uObstacleCount.value = count;
  }

  function triggerWave(wx, wz, wOpts = {}) {
    const str = wOpts && Number.isFinite(wOpts.strength) ? Math.max(0.05, Math.min(2.0, wOpts.strength)) : 1.0;
    rippleArr[rippleCursor].set(Number(wx) || 0, Number(wz) || 0, lastTime, str);
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
  }

  function triggerRipple(u = 0.5, v = 0.5) {
    mesh.updateMatrixWorld();
    tmpWorldPt.set((u - 0.5) * width, 0, (0.5 - v) * depth).applyMatrix4(mesh.matrixWorld);
    triggerWave(tmpWorldPt.x, tmpWorldPt.z, { strength: 1.0 });
  }

  if (Array.isArray(opts.lanterns)) setLanterns(opts.lanterns);
  if (Array.isArray(opts.obstacles)) setObstacles(opts.obstacles);

  function update(elapsed = 0, env = null) {
    const t = Number.isFinite(elapsed) ? elapsed : 0;
    lastTime = t;
    uniforms.uTime.value = t;
    if (env && typeof env.windStrength === 'number') {
      uniforms.uWind.value = Math.max(0, Math.min(1.2, env.windStrength));
    }
    if (env && typeof env.auroraBoost === 'number') {
      uniforms.uAurora.value = Math.max(0, Math.min(1.5, env.auroraBoost));
    }
  }

  return { mesh, material: mat, uniforms, setLanterns, setObstacles, triggerWave, triggerRipple, update };
}

export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = mulberry32(90731);

  // =========================================================================
  // 共享与克隆材质准备（安全可选链读取湿石 PBR 法线/粗糙度，严禁共享纹理入 tracker.tex）
  // =========================================================================
  const cloneTexRepeat = (srcTex, rx, ry) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };

  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const cobblePbr = safePbr('cobble');
  const ashlarPbr = safePbr('ashlar');
  const ironPbr = safePbr('iron');
  const walnutPbr = safePbr('walnut');

  const wetCobbleSrc = worldTex?.wetCobble?.() || {};
  const darkStoneSrc = worldTex?.stoneWall?.('dark') || null;
  const darkWoodSrc = worldTex?.woodPlanks?.('dark') || {};
  const stoneNormalSrc = cobblePbr?.normalMap || texLib?.courtyardStone?.normalMap || null;
  const ashlarNormalSrc = ashlarPbr?.normalMap || stoneNormalSrc;

  // 地下秘道潮湿青石板 PBR 套件（单砖明暗冷暖差 + 深陷砖缝 AO/Sobel 法线 + 微潮粗糙度高光层次）
  const dampFlagstoneBase = createDampFlagstonePbrTextures(THREE, tracker, { seed: 9719 });
  const floorWalkMap = cloneTexRepeat(dampFlagstoneBase.map || wetCobbleSrc.map, 6.2, 2.2);
  const floorWalkRough = cloneTexRepeat(dampFlagstoneBase.roughnessMap || wetCobbleSrc.roughnessMap || cobblePbr?.roughnessMap, 6.2, 2.2);
  const floorWalkNorm = cloneTexRepeat(dampFlagstoneBase.normalMap || stoneNormalSrc, 6.2, 2.2);
  const bridgeDeckMap = cloneTexRepeat(dampFlagstoneBase.map || wetCobbleSrc.map, 3.4, 1.3);
  const bridgeDeckRough = cloneTexRepeat(dampFlagstoneBase.roughnessMap || wetCobbleSrc.roughnessMap || cobblePbr?.roughnessMap, 3.4, 1.3);
  const bridgeDeckNorm = cloneTexRepeat(dampFlagstoneBase.normalMap || stoneNormalSrc, 3.4, 1.3);

  const wallRockMap = cloneTexRepeat(darkStoneSrc, 10, 3);
  const wallRockNorm = cloneTexRepeat(ashlarNormalSrc, 10, 3);
  const wallRockRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 10, 3);

  const archStoneMap = cloneTexRepeat(darkStoneSrc, 2.5, 4.5);
  const archStoneNorm = cloneTexRepeat(ashlarNormalSrc, 2.5, 4.5);
  const archStoneRough = cloneTexRepeat(ashlarPbr?.roughnessMap, 2.5, 4.5);

  // R3/R4 P0-2：高分辨率暗青灰哥特石材漫反射 + 凹凸 + Sobel 法线 PBR 贴图套件（清晰错缝大条石，高粗糙度哑光石面，根除平滑裸方块）
  const gothicAshlarBase = createGothicAshlarPbrTextures(THREE, tracker, { seed: 9187, repeatX: 1, repeatY: 1 });
  const pierAshlarBase = createHighContrastPierAshlarPbr(THREE, tracker, { seed: 9413 });
  const pillarStoneMap = cloneTexRepeat(gothicAshlarBase.map || darkStoneSrc, 1.4, 3.2);
  const pillarStoneBump = cloneTexRepeat(gothicAshlarBase.bumpMap, 1.4, 3.2);
  const quayStoneMap = cloneTexRepeat(pierAshlarBase.map || gothicAshlarBase.map || darkStoneSrc, 2.2, 2.2);
  const quayStoneBump = cloneTexRepeat(pierAshlarBase.bumpMap || gothicAshlarBase.bumpMap, 2.2, 2.2);
  const quayStoneNorm = cloneTexRepeat(pierAshlarBase.normalMap || archStoneNorm, 2.2, 2.2);
  const bridgeStoneMap = cloneTexRepeat(pierAshlarBase.map || gothicAshlarBase.map || darkStoneSrc, 2.2, 2.2);
  const bridgeStoneBump = cloneTexRepeat(pierAshlarBase.bumpMap || gothicAshlarBase.bumpMap, 2.2, 2.2);
  const wallGothicMap = cloneTexRepeat(gothicAshlarBase.map || darkStoneSrc, 7.5, 3.0);
  const wallGothicBump = cloneTexRepeat(gothicAshlarBase.bumpMap, 7.5, 3.0);

  // R4 P0-2：按真实世界米制比例生成码头条石 PBR 材质（杜绝 BoxGeometry 22m 长边 UV 拉伸成平滑灰块！）
  const RIVER_WATER_Y = -1.16;
  const wetShoreBase = {
    waterY: RIVER_WATER_Y,
    below: 0.38,
    above: 0.62,
    darken: 0.48,
    wetRoughness: 0.30,
    mossColor: 0x18484c,
    mossStrength: 0.26,
    noiseAmp: 0.10,
    noiseFreq: 0.78,
  };
  const makePierAshlarMat = (rx, ry, {
    color = 0x8fa3bc,
    roughness = 0.87,
    bumpScale = 0.082,
    normalScale = 1.12,
    wetTag = null,
  } = {}) => {
    const mMap = cloneTexRepeat(pierAshlarBase.map || gothicAshlarBase.map || darkStoneSrc, rx, ry);
    const mBump = cloneTexRepeat(pierAshlarBase.bumpMap || gothicAshlarBase.bumpMap, rx, ry);
    const mNorm = cloneTexRepeat(pierAshlarBase.normalMap || archStoneNorm, rx, ry);
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      color,
      ...(mMap ? { map: mMap } : {}),
      ...(mBump ? { bumpMap: mBump, bumpScale } : {}),
      ...(mNorm ? { normalMap: mNorm, normalScale: new THREE.Vector2(normalScale, normalScale) } : {}),
      emissive: new THREE.Color(0x091527),
      emissiveIntensity: 0.12,
      roughness,
      metalness: 0.02,
      envMapIntensity: 0.44,
    }));
    if (wetTag && typeof H.applyWetShoreShader === 'function') {
      H.applyWetShoreShader(mat, { ...wetShoreBase, cacheTag: wetTag });
    }
    return mat;
  };
  // BoxGeometry 6 面顺序：[+X, -X, +Y, -Y, +Z, -Z]，分别匹配 1:1 世界尺寸 UV 重复比
  const makeWorldScaledQuayBoxMats = (dimX, dimY, dimZ, opts = {}) => {
    const uPerM = opts.uPerM || 0.56;
    const vPerM = opts.vPerM || 0.56;
    const matSide = makePierAshlarMat(Math.max(0.5, dimZ * uPerM), Math.max(0.45, dimY * vPerM), {
      ...opts,
      wetTag: opts.wetTag ? `${opts.wetTag}_side` : null,
    });
    const matTop = makePierAshlarMat(Math.max(0.5, dimX * uPerM), Math.max(0.5, dimZ * uPerM), {
      ...opts,
      color: opts.topColor || opts.color || 0x99adc6,
      roughness: opts.topRoughness || 0.86,
      wetTag: opts.wetTag ? `${opts.wetTag}_top` : null,
    });
    const matEnd = makePierAshlarMat(Math.max(0.5, dimX * uPerM), Math.max(0.45, dimY * vPerM), {
      ...opts,
      wetTag: opts.wetTag ? `${opts.wetTag}_end` : null,
    });
    return [matSide, matSide, matTop, matTop, matEnd, matEnd];
  };

  const woodChestMap = cloneTexRepeat(darkWoodSrc.map, 1.5, 1.2);
  const woodNorm = cloneTexRepeat(walnutPbr?.normalMap, 1.5, 1.2);

  // 秘道凿石青石板地面：roughnessMap 直驱哑光颗粒石面粗糙度分层（石面 0.68–0.88、深陷砖缝 0.92–0.98），彻底零塑料反光
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: dampFlagstoneBase.map ? 0xc8daf0 : 0x3b4e6b,
    map: floorWalkMap,
    ...(floorWalkNorm ? { normalMap: floorWalkNorm, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    ...(floorWalkRough ? { roughnessMap: floorWalkRough } : {}),
    roughness: floorWalkRough ? 1.0 : 0.80,
    metalness: 0.02,
    envMapIntensity: 0.42,
  }));
  const rockWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e92ad,
    map: wallGothicMap || wallRockMap,
    ...(wallGothicBump ? { bumpMap: wallGothicBump, bumpScale: 0.036 } : {}),
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    emissive: new THREE.Color(0x0a1526),
    emissiveIntensity: 0.14,
    roughness: 0.86,
    metalness: 0.06,
  }));
  const darkRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627590,
    map: quayStoneMap || wallRockMap,
    ...(quayStoneBump ? { bumpMap: quayStoneBump, bumpScale: 0.038 } : {}),
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    emissive: new THREE.Color(0x071120),
    emissiveIntensity: 0.12,
    roughness: 0.88,
    metalness: 0.05,
  }));
  const vaultRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c283e,
    ...(wallRockNorm ? { normalMap: wallRockNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.86,
    metalness: 0.05,
    side: THREE.BackSide,
  }));
  const archStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x899db8,
    map: pillarStoneMap || archStoneMap,
    ...(pillarStoneBump ? { bumpMap: pillarStoneBump, bumpScale: 0.038 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    emissive: new THREE.Color(0x0b1729),
    emissiveIntensity: 0.14,
    roughness: 0.84,
    metalness: 0.06,
  }));
  const voussoirAltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x768ba6,
    map: pillarStoneMap || archStoneMap,
    ...(pillarStoneBump ? { bumpMap: pillarStoneBump, bumpScale: 0.036 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.54, 0.54) } : {}),
    emissive: new THREE.Color(0x091425),
    emissiveIntensity: 0.13,
    roughness: 0.85,
    metalness: 0.06,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x95a9c4,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.034 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    emissive: new THREE.Color(0x0c192e),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.44,
  }));
  // 近水线暗青灰粗面哥特石材（高对比度错缝大条石 + Sobel 法线 + 物理水线潮湿暗带）
  const wetQuayStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x869cb7,
    map: quayStoneMap || archStoneMap,
    ...(quayStoneBump ? { bumpMap: quayStoneBump, bumpScale: 0.072 } : {}),
    ...(quayStoneNorm ? { normalMap: quayStoneNorm, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    emissive: new THREE.Color(0x081324),
    emissiveIntensity: 0.11,
    roughness: 0.87,
    metalness: 0.05,
  }));
  // 暗河水线物理潮湿暗化、毛细湿润水膜与幽冷湿苔着色器（仅作用于 y ≈ -1.16 水线带，零影响高处步道/柱头）
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(wetQuayStoneMat, { ...wetShoreBase, cacheTag: 'secret_quay' });
    H.applyWetShoreShader(trimStoneMat, { ...wetShoreBase, darken: 0.48, mossStrength: 0.18, cacheTag: 'secret_trim' });
    H.applyWetShoreShader(darkRockMat, { ...wetShoreBase, darken: 0.50, wetRoughness: 0.30, mossStrength: 0.20, cacheTag: 'secret_rock' });
  }
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3444,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    ...(ironPbr?.roughnessMap ? { roughnessMap: ironPbr.roughnessMap } : {}),
    roughness: 0.42,
    metalness: 0.82,
  }));
  const rustedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3c34,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.62,
    metalness: 0.70,
  }));
  const bronzeGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfc178,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.30,
    metalness: 0.84,
  }));
  const darkOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x573e2c,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    roughness: 0.68,
    metalness: 0.06,
  }));
  const wetRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a7352,
    roughness: 0.84,
    metalness: 0.04,
  }));

  // 地下暗窟统一 night + fog 冷银幽蓝分层补光（告别纯黑死剪影，严控零新增 PointLight）
  const caveAmbient = new THREE.HemisphereLight(0x7aa8e4, 0x263c5e, 1.06);
  group.add(caveAmbient);
  const caveFrontRim = new THREE.DirectionalLight(0x8ec5f5, 0.68);
  caveFrontRim.position.set(4.5, 7.2, 11.5);
  group.add(caveFrontRim);
  const caveWaterBounce = new THREE.DirectionalLight(0x3ca6d8, 0.36);
  caveWaterBounce.position.set(0.5, -2.2, 4.5);
  group.add(caveWaterBounce);
  const riverUnderGlow = new THREE.PointLight(0x28b5e8, 2.2, 20, 1.5);
  riverUnderGlow.position.set(0.3, 1.1, -1.6);
  group.add(riverUnderGlow);

  // =========================================================================
  // PASS 1 · 精制：三层景深哥特拱肋岩洞、地下暗河、石拱小桥与双出口实体
  // =========================================================================

  // 1.1 左右潮湿反光石板步道（在暗河区间 x: -4.4..+5.0 断开）
  const leftWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 1.4, 6.2)), floorMat);
  leftWalk.position.set(-13.1, -0.7, 0.25);
  leftWalk.receiveShadow = true;
  const rightWalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.8, 1.4, 6.2)), floorMat);
  rightWalk.position.set(13.4, -0.7, 0.25);
  rightWalk.receiveShadow = true;
  group.add(leftWalk, rightWalk);

  // 步道前后石砌路缘石与排水暗槽
  const curbGeoL = tracker.geo(new THREE.BoxGeometry(17.2, 0.14, 0.26));
  const curbGeoR = tracker.geo(new THREE.BoxGeometry(16.6, 0.14, 0.26));
  [-2.55, 2.95].forEach((cz) => {
    const cL = new THREE.Mesh(curbGeoL, trimStoneMat);
    cL.position.set(-13.1, 0.05, cz);
    const cR = new THREE.Mesh(curbGeoR, trimStoneMat);
    cR.position.set(13.4, 0.05, cz);
    group.add(cL, cR);
  });

  // 1.2 地下暗河河槽、驳岸护壁、沉没古家族青铜徽章与水体
  const riverBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(12.2, 22.0)), darkRockMat);
  riverBed.rotation.x = -Math.PI * 0.5;
  riverBed.position.set(0.3, -2.26, -1.8);
  group.add(riverBed);

  // R4 P0-2：暗河东西两侧石砌垂直驳岸墙（1:1 世界米制高对比度哥特条石漫反射 + Sobel 法线 + 深度凹凸 + 水线潮湿暗带，彻底告别平滑裸盒面！）
  const bankBoxMats = makeWorldScaledQuayBoxMats(1.1, 2.5, 22.0, {
    color: 0x8ea3bd,
    topColor: 0x9ab0ca,
    roughness: 0.87,
    bumpScale: 0.086,
    normalScale: 1.18,
    wetTag: 'secret_bank_main',
  });
  const bankCapNorthMats = makeWorldScaledQuayBoxMats(1.28, 0.22, 11.25, {
    color: 0x99aec7,
    topColor: 0xa4b8d1,
    roughness: 0.86,
    bumpScale: 0.076,
    normalScale: 1.08,
    wetTag: 'secret_bank_capn',
  });
  const bankCapSouthMats = makeWorldScaledQuayBoxMats(1.28, 0.22, 7.25, {
    color: 0x99aec7,
    topColor: 0xa4b8d1,
    roughness: 0.86,
    bumpScale: 0.076,
    normalScale: 1.08,
    wetTag: 'secret_bank_caps',
  });
  const skirtBoxMats = makeWorldScaledQuayBoxMats(1.24, 0.52, 21.8, {
    color: 0x6f85a0,
    topColor: 0x7b91ac,
    roughness: 0.88,
    bumpScale: 0.090,
    normalScale: 1.22,
    wetTag: 'secret_bank_skirt',
  });
  const bankGeo = tracker.geo(new THREE.BoxGeometry(1.1, 2.5, 22.0));
  const bankL = new THREE.Mesh(bankGeo, bankBoxMats);
  bankL.name = 'secret_west_stone_pier_bank';
  bankL.position.set(-4.85, -1.05, -1.8);
  bankL.receiveShadow = true;
  const bankR = new THREE.Mesh(bankGeo, bankBoxMats);
  bankR.name = 'secret_east_stone_pier_bank';
  bankR.position.set(5.45, -1.05, -1.8);
  bankR.receiveShadow = true;
  // 驳岸顶部厚重倒角石砌压顶帽石（在桥头通道 z ∈ [-1.65, +2.05] 精准留口，零绊脚横梗）
  const bankCapNorthGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 11.25));
  const bankCapSouthGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.22, 7.25));
  const bankCapLN = new THREE.Mesh(bankCapNorthGeo, bankCapNorthMats);
  bankCapLN.position.set(-4.82, 0.08, -7.275);
  const bankCapRN = new THREE.Mesh(bankCapNorthGeo, bankCapNorthMats);
  bankCapRN.name = 'secret_east_stone_pier_cap';
  bankCapRN.position.set(5.42, 0.08, -7.275);
  const bankCapLS = new THREE.Mesh(bankCapSouthGeo, bankCapSouthMats);
  bankCapLS.position.set(-4.82, 0.08, 5.675);
  const bankCapRS = new THREE.Mesh(bankCapSouthGeo, bankCapSouthMats);
  bankCapRS.position.set(5.42, 0.08, 5.675);
  // 近水线潮湿暗石砌块带（强化水线潮湿暗带与立体阶落）
  const waterlineSkirtGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.52, 21.8));
  const skirtL = new THREE.Mesh(waterlineSkirtGeo, skirtBoxMats);
  skirtL.position.set(-4.78, -1.02, -1.8);
  const skirtR = new THREE.Mesh(waterlineSkirtGeo, skirtBoxMats);
  skirtR.name = 'secret_east_stone_pier_skirt';
  skirtR.position.set(5.38, -1.02, -1.8);
  // R4 P0-1 精修：西桥头北侧一体无缝石砌基台（x ∈ [-5.66, -4.68], z ∈ [-2.42, -1.44], 顶面完整平齐 y = 0.200 消除与 bankCapLN 1cm 阶差，
  // 完整承托右侧浑天仪灯台 (-5.18, 0.20, -1.94) 圆底盘与 4 颗金脚钉，四周留足倒角石边净距）
  const westPadMats = makeWorldScaledQuayBoxMats(0.98, 0.20, 0.98, {
    color: 0x8ea3bd,
    topColor: 0x9ab0ca,
    roughness: 0.86,
    bumpScale: 0.072,
    normalScale: 1.02,
  });
  const westPedestalLandingPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.20, 0.98)), westPadMats);
  westPedestalLandingPad.name = 'secret_west_pedestal_brick_terrace';
  westPedestalLandingPad.position.set(-5.17, 0.10, -1.93);
  westPedestalLandingPad.receiveShadow = true;
  const westPadTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.04, 1.02)), trimStoneMat);
  westPadTrim.position.set(-5.17, 0.02, -1.93);
  group.add(bankL, bankR, bankCapLN, bankCapRN, bankCapLS, bankCapRS, skirtL, skirtR, westPedestalLandingPad, westPadTrim);

  // 精模地下木石栈桥码头（替代裸方块台阶：清晰木板拼缝 + 入水石/木复合桩基 + 铁箍斜撑 + 系缆柱与盘卷绳索）
  const jettyPlankMatA = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c422f,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.72,
    metalness: 0.05,
  }));
  const jettyPlankMatB = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3525,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.76,
    metalness: 0.05,
  }));
  const jettyPileMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    roughness: 0.78,
    metalness: 0.06,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(jettyPileMat, {
      waterY: RIVER_WATER_Y,
      below: 0.36,
      above: 0.50,
      darken: 0.42,
      wetRoughness: 0.28,
      mossColor: 0x1b4c42,
      mossStrength: 0.28,
      noiseAmp: 0.08,
      noiseFreq: 0.9,
      cacheTag: 'secret_jetty_pile',
    });
  }
  const jettyLanternGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xf6b95c),
    emissiveIntensity: 0.95,
    roughness: 0.18,
  }));

  const jettyObstacleCoords = [];
  const buildSubterraneanJetty = (baseX, baseZ, dirX, { length = 2.05, width = 2.65, deckY = -0.62, withLantern = true, lanternPileIdx = 1 } = {}) => {
    const jg = new THREE.Group();
    jg.name = dirX > 0 ? 'secret_west_jetty_dock' : 'secret_east_jetty_dock';
    jg.position.set(baseX, 0, baseZ);

    // 1) 贴岸 4 级精雕石砌过渡踏步 + 下方直抵河床实心石砌阶梯基墩（彻底杜绝低机位阶梯底部浮空）+ 锻铁侧扶手
    const stairRun = 0.78;
    const stairFootingBotY = -2.40;
    for (let s = 0; s < 4; s++) {
      const t = (s + 1) / 4;
      const sx = dirX * (0.14 + s * 0.19);
      const sy = -t * Math.abs(deckY) + 0.04;
      const stepTopY = sy + 0.07;
      const stepSupportH = Math.max(0.24, stepTopY - stairFootingBotY);
      const stepSupport = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.22, stepSupportH, width * 0.70)),
        wetQuayStoneMat
      );
      stepSupport.position.set(sx, (stepTopY + stairFootingBotY) * 0.5, 0);
      stepSupport.receiveShadow = true;
      const stepCap = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.26, 0.12, width * 0.76)),
        s >= 2 ? wetQuayStoneMat : trimStoneMat
      );
      stepCap.position.set(sx, sy + 0.01, 0);
      stepCap.receiveShadow = true;
      jg.add(stepSupport, stepCap);
    }
    for (const side of [-1, 1]) {
      const rz = side * (width * 0.36 + 0.08);
      const railPostA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.78, 8)), wroughtIronMat);
      railPostA.position.set(dirX * 0.08, 0.36, rz);
      const railPostB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.78, 8)), wroughtIronMat);
      railPostB.position.set(dirX * 0.76, deckY + 0.38, rz);
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dirX * 0.08, 0.74, rz),
        new THREE.Vector3(dirX * 0.42, deckY * 0.48 + 0.74, rz),
        new THREE.Vector3(dirX * 0.76, deckY + 0.74, rz),
      ]);
      const railBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(railCurve, 10, 0.020, 6, false)), wroughtIronMat);
      jg.add(railPostA, railPostB, railBar);
    }

    // 2) 入水粗木/石复合桩基（6 根深入河床 y = -2.42，带底部包石基座、水线铁箍与 X 型水下木斜撑）
    const deckStartX = dirX * (stairRun - 0.12);
    const deckEndX = dirX * (stairRun + length);
    const pileXs = [
      dirX * (stairRun + 0.18),
      dirX * (stairRun + length * 0.54),
      dirX * (stairRun + length - 0.14),
    ];
    const pileZs = [-width * 0.46, width * 0.46];
    const bollardTops = [];
    pileXs.forEach((px, pi) => {
      pileZs.forEach((pz, zi) => {
        const isFrontBollard = pi === pileXs.length - 1;
        const isLanternPile = withLantern && pi === lanternPileIdx && zi === 1;
        const pileTopY = isFrontBollard ? deckY + 0.62 : (isLanternPile ? deckY + 0.62 : deckY + 0.14);
        const pileBotY = -2.42;
        const pileH = pileTopY - pileBotY;
        const pile = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.095, 0.122, pileH, 10)),
          jettyPileMat
        );
        pile.position.set(px, (pileTopY + pileBotY) * 0.5, pz);
        // 河床包石桩基护墩（入水厚重锚定直抵河床下方，绝不浮空）
        const stoneFoot = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.19, 0.26, 0.78, 8)),
          darkRockMat
        );
        stoneFoot.position.set(px, -2.04, pz);
        // 水线锻铁加固箍环
        const ironBandA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.106, 0.016, 6, 14)), wroughtIronMat);
        ironBandA.rotation.x = Math.PI * 0.5;
        ironBandA.position.set(px, deckY - 0.14, pz);
        jg.add(pile, stoneFoot, ironBandA);

        if (isFrontBollard || isLanternPile) {
          // 系缆/灯桩顶部锻铁帽 + 古铜铆环 + 4 圈立体麻绳
          const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.108, 0.108, 0.055, 10)), wroughtIronMat);
          cap.position.set(px, pileTopY + 0.02, pz);
          const capPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), bronzeGoldMat);
          capPin.position.set(px, pileTopY + 0.055, pz);
          jg.add(cap, capPin);
          for (let r = 0; r < 4; r++) {
            const ropeTurn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.116, 0.018, 6, 16)), wetRopeMat);
            ropeTurn.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.04 : -0.04);
            ropeTurn.position.set(px, deckY + 0.22 + r * 0.042, pz);
            jg.add(ropeTurn);
          }
          if (isFrontBollard) {
            bollardTops.push(new THREE.Vector3(baseX + px, deckY + 0.34, baseZ + pz));
          }
          // 登记入水木桩到水面障碍物列表以产生柔和接触波纹
          jettyObstacleCoords.push({ x: baseX + px, z: baseZ + pz, r: 0.24, kind: 0 });
        }
        // 记录中段北桩供水线微澜
        if (pi === 1 && zi === 0) {
          jettyObstacleCoords.push({ x: baseX + px, z: baseZ + pz, r: 0.22, kind: 0 });
        }
      });

      // 横向承重木托梁 + 水线 X 型斜撑木梁
      const crossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.16, width + 0.12)), jettyPileMat);
      crossBeam.position.set(px, deckY - 0.14, 0);
      jg.add(crossBeam);
      if (pi === pileXs.length - 1) {
        for (const s of [-1, 1]) {
          const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.09, width * 1.02)), jettyPileMat);
          brace.position.set(px, deckY - 0.62, 0);
          brace.rotation.x = s * 0.34;
          jg.add(brace);
        }
      }
    });

    // 3) 三道纵向主承重木梁（Stringers）+ 外缘防撞护木
    const deckMidX = (deckStartX + deckEndX) * 0.5;
    const deckLen = Math.abs(deckEndX - deckStartX);
    [-width * 0.40, 0, width * 0.40].forEach((sz) => {
      const stringer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(deckLen, 0.14, 0.13)), jettyPileMat);
      stringer.position.set(deckMidX, deckY - 0.06, sz);
      jg.add(stringer);
    });
    const fender = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.15, width + 0.14)), jettyPlankMatB);
    fender.position.set(deckEndX + dirX * 0.04, deckY - 0.02, 0);
    jg.add(fender);

    // 4) 12 块清晰拼缝深橡木甲板木板（逐块留出 2.6cm 真实缝隙 + 微妙高度与明暗变化 + 铁铆钉）
    const plankCount = 12;
    const stepX = deckLen / plankCount;
    const plankW = stepX - 0.026;
    const nailGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 6));
    for (let k = 0; k < plankCount; k++) {
      const u = (k + 0.5) / plankCount;
      const px = deckStartX + dirX * u * deckLen;
      const jitterY = ((k * 37) % 5 - 2) * 0.004;
      const jitterZ = ((k * 19) % 5 - 2) * 0.012;
      const pMesh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(plankW, 0.062, width + ((k % 3) - 1) * 0.04)),
        k % 2 === 0 ? jettyPlankMatA : jettyPlankMatB
      );
      pMesh.position.set(px, deckY + 0.032 + jitterY, jitterZ);
      pMesh.rotation.z = (((k * 23) % 7) - 3) * 0.004;
      pMesh.receiveShadow = true;
      jg.add(pMesh);
      if (k % 2 === 0) {
        for (const nz of [-width * 0.40, width * 0.40]) {
          const nail = new THREE.Mesh(nailGeo, wroughtIronMat);
          nail.position.set(px, deckY + 0.066 + jitterY, nz);
          jg.add(nail);
        }
      }
    }

    // 5) 栈桥甲板一角盘卷湿麻缆 + 两系缆桩间自然垂挂粗麻安全索 + 桩头防风暖琥珀小提灯（P1-2 平移至中段南桩远离水面大冰晶簇！）
    const coilX = deckEndX - dirX * 0.44;
    const coilZ = width * 0.24;
    for (let c = 0; c < 3; c++) {
      const coil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14 + c * 0.036, 0.019, 7, 18)), wetRopeMat);
      coil.rotation.x = Math.PI * 0.5;
      coil.position.set(coilX, deckY + 0.08 + c * 0.016, coilZ);
      jg.add(coil);
    }
    const swagCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(pileXs[2], deckY + 0.44, pileZs[0]),
      new THREE.Vector3(pileXs[2] + dirX * 0.08, deckY + 0.20, 0),
      new THREE.Vector3(pileXs[2], deckY + 0.44, pileZs[1])
    );
    jg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swagCurve, 16, 0.018, 6, false)), wetRopeMat));

    if (withLantern) {
      const lx = pileXs[Math.min(pileXs.length - 1, Math.max(0, lanternPileIdx))];
      const lz = pileZs[1];
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.68, 6)), wroughtIronMat);
      post.position.set(lx, deckY + 0.94, lz);
      const hookArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.024, 0.024)), wroughtIronMat);
      hookArm.position.set(lx + dirX * 0.10, deckY + 1.24, lz);
      const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.095, 0.09, 6)), bronzeGoldMat);
      lCap.position.set(lx + dirX * 0.20, deckY + 1.18, lz);
      const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.056, 0.15, 6)), jettyLanternGlowMat);
      lGlass.position.set(lx + dirX * 0.20, deckY + 1.07, lz);
      const lBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.055, 0.04, 6)), wroughtIronMat);
      lBot.position.set(lx + dirX * 0.20, deckY + 0.98, lz);
      jg.add(post, hookArm, lCap, lGlass, lBot);
    }

    group.add(jg);
    return { group: jg, bollardTops };
  };

  // 西岸桥北地下木石栈桥主码头（黑色码头灯柱平移 0.74m 至中段南桩 (-2.53, -2.91)，彻底避开水面大冰晶簇！）+ 东岸桥南辅助停泊栈桥
  const westJetty = buildSubterraneanJetty(-4.35, -3.92, 1, { length: 1.92, width: 2.20, deckY: -0.60, withLantern: true, lanternPileIdx: 1 });
  buildSubterraneanJetty(4.92, 4.10, -1, { length: 1.75, width: 2.10, deckY: -0.62, withLantern: false });

  // R4 P0-2：东西两岸临水石码头 3A 精雕石砌收口 + 东岸 hero Q4 可见主石码头护舷木桩/横梁/麻绳铁环/铸铁系缆桩体系
  const quayDetailGroup = new THREE.Group();
  quayDetailGroup.name = 'secret_quay_masonry_fender_details';

  // 立体倒角压顶块石几何（ExtrudeGeometry 真实 45° 倒角棱边，彻底打破直角平板感）
  const copingShape = new THREE.Shape();
  copingShape.moveTo(-0.30, 0.0);
  copingShape.lineTo(0.30, 0.0);
  copingShape.lineTo(0.26, 0.14);
  copingShape.lineTo(-0.26, 0.14);
  copingShape.closePath();
  const copingBlockGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 0.90,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  copingBlockGeo.translate(0, -0.07, -0.45);
  const copingMatA = makePierAshlarMat(0.65, 0.55, { color: 0xa2b6cf, roughness: 0.85, bumpScale: 0.075, normalScale: 1.05 });
  const copingMatB = makePierAshlarMat(0.65, 0.55, { color: 0x899fb9, roughness: 0.88, bumpScale: 0.080, normalScale: 1.08 });

  const copingCoords = [];
  // 西岸桥南（z ∈ [2.25, 8.85]）与桥北（仅保留 z <= -5.2，彻底移除 z=-2.12 处切穿右侧浑天仪灯柱底盘的孤立高块！）
  for (let cz = 2.45; cz <= 8.65; cz += 1.04) copingCoords.push([-4.54, cz, 1]);
  for (let cz = -12.4; cz <= -5.2; cz += 1.04) copingCoords.push([-4.54, cz, 1]);
  // 东岸桥北（完整覆盖 hero Q4 可见全段 z ∈ [-12.5, -2.1]！）与桥南（z ∈ [2.45, 8.65]）
  for (let cz = -12.45; cz <= -2.1; cz += 1.04) copingCoords.push([5.10, cz, -1]);
  for (let cz = 2.45; cz <= 8.65; cz += 1.04) {
    if (cz > 2.95 && cz < 5.25) continue; // 避开 eastJetty 入口石阶
    copingCoords.push([5.10, cz, -1]);
  }
  copingCoords.forEach(([cx, cz, dir], idx) => {
    const cb = new THREE.Mesh(copingBlockGeo, idx % 2 === 0 ? copingMatA : copingMatB);
    const jY = ((idx * 17) % 5 - 2) * 0.007;
    const jX = ((idx * 13) % 3 - 1) * 0.014;
    cb.position.set(cx + jX, 0.205 + jY, cz);
    cb.receiveShadow = true;
    quayDetailGroup.add(cb);
  });

  // 东岸码头北端转角厚重倒角压顶石冠 + 3 道临水立面哥特石砌扶垛与转角角石（hero Q4 右半区清晰可见立体石构）
  const eastProwCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.38, 0.22, 0.62)),
    makeWorldScaledQuayBoxMats(1.38, 0.22, 0.62, { color: 0xa2b6cf, roughness: 0.85, bumpScale: 0.075, normalScale: 1.05 })
  );
  eastProwCap.position.set(5.40, 0.16, -12.74);
  quayDetailGroup.add(eastProwCap);

  const pierButtressMat = makeWorldScaledQuayBoxMats(0.36, 2.38, 0.56, {
    color: 0x7d92ad,
    roughness: 0.88,
    bumpScale: 0.086,
    normalScale: 1.18,
    wetTag: 'secret_east_buttress',
  });
  [-12.25, -9.45, -6.65].forEach((bz) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 2.38, 0.56)), pierButtressMat);
    buttress.position.set(4.84, -1.04, bz);
    const bCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.14, 0.64)), copingMatA);
    bCap.position.set(4.84, 0.18, bz);
    quayDetailGroup.add(buttress, bCap);
  });

  // 铸铁系缆桩（Cast-Iron Bollard）精模构建器（螺栓底座 + 缩腰柱身 + T 型防脱桩帽 + 青铜颈环 + 缠绕湿麻缆）
  const castIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202a38,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    roughness: 0.46,
    metalness: 0.78,
  }));
  const bollardShaftProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.15, 0.09),
    new THREE.Vector2(0.115, 0.20),
    new THREE.Vector2(0.105, 0.36),
    new THREE.Vector2(0.145, 0.44),
    new THREE.Vector2(0.165, 0.50),
    new THREE.Vector2(0.125, 0.55),
    new THREE.Vector2(0.002, 0.57),
  ];
  const castBollardGeo = tracker.geo(new THREE.LatheGeometry(bollardShaftProfile, 14));
  const bollardPlateGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.055, 0.44));
  const bollardHornGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.44, 8));
  bollardHornGeo.rotateX(Math.PI * 0.5);

  const addCastIronBollard = (bx, by, bz) => {
    const bg = new THREE.Group();
    bg.name = 'secret_cast_iron_bollard';
    bg.position.set(bx, by, bz);
    const plate = new THREE.Mesh(bollardPlateGeo, castIronMat);
    plate.position.y = 0.028;
    const shaft = new THREE.Mesh(castBollardGeo, castIronMat);
    shaft.position.y = 0.05;
    const horn = new THREE.Mesh(bollardHornGeo, castIronMat);
    horn.position.y = 0.48;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.116, 0.016, 6, 16)), bronzeGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.36;
    bg.add(plate, shaft, horn, collar);
    // 4 颗底座固定螺栓 + 3 圈盘绕麻缆
    [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([dx, dz]) => {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.032, 6)), bronzeGoldMat);
      bolt.position.set(dx, 0.062, dz);
      bg.add(bolt);
    });
    for (let r = 0; r < 3; r++) {
      const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.021, 7, 18)), wetRopeMat);
      rope.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.05 : -0.05);
      rope.position.y = 0.18 + r * 0.044;
      bg.add(rope);
    }
    quayDetailGroup.add(bg);
    return bg;
  };

  // 2) R4 P0-2：东岸 hero Q4 右半区精确可见主石码头（x=4.76..6.06, z ∈ [-12.55, -5.85]）完整护舷木桩 + 双道横向防撞木梁 + 麻绳铁环 + 2 座铸铁系缆桩！
  const eastHeroPileCoords = [
    [4.54, -12.35, 0.82],
    [4.54, -11.10, 0.66],
    [4.54, -9.85,  0.80],
    [4.54, -8.60,  0.66],
    [4.54, -7.35,  0.78],
    [4.54, -6.10,  0.64],
  ];
  const eastPierOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x473121,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    roughness: 0.78,
    metalness: 0.05,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(eastPierOakMat, {
      waterY: RIVER_WATER_Y,
      below: 0.38,
      above: 0.56,
      darken: 0.44,
      wetRoughness: 0.30,
      mossColor: 0x1a4842,
      mossStrength: 0.28,
      noiseAmp: 0.08,
      noiseFreq: 0.9,
      cacheTag: 'secret_east_pier_oak',
    });
  }
  eastHeroPileCoords.forEach(([px, pz, topY], pi) => {
    const botY = -2.44;
    const pile = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.135, 0.165, topY - botY, 12)),
      eastPierOakMat
    );
    pile.name = `secret_east_pier_fender_pile_${pi}`;
    pile.position.set(px, (topY + botY) * 0.5, pz);
    const ironCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.146, 0.148, 0.065, 12)), castIronMat);
    ironCap.position.set(px, topY + 0.028, pz);
    const capStud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 6)), bronzeGoldMat);
    capStud.position.set(px, topY + 0.068, pz);
    const footStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.32, 0.80, 8)), darkRockMat);
    footStone.position.set(px, -2.06, pz);
    quayDetailGroup.add(pile, ironCap, capStud, footStone);
    // 锻铁加固箍环（顶部/水线上/水线带三道）+ 粗麻绳绕圈
    [topY - 0.18, -0.02, -0.60].forEach((by) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.020, 7, 16)), castIronMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(px, by, pz);
      quayDetailGroup.add(band);
    });
    for (let rt = 0; rt < 4; rt++) {
      const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.156, 0.022, 7, 18)), wetRopeMat);
      rope.rotation.x = Math.PI * 0.5 + (rt % 2 === 0 ? 0.04 : -0.04);
      rope.position.set(px, topY - 0.38 + rt * 0.048, pz);
      quayDetailGroup.add(rope);
    }
    // 桩间自然悬垂粗麻防撞缆绳
    if (pi < eastHeroPileCoords.length - 1) {
      const next = eastHeroPileCoords[pi + 1];
      const sagCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(px - 0.04, topY - 0.30, pz),
        new THREE.Vector3(px - 0.12, Math.min(topY, next[2]) - 0.62, (pz + next[1]) * 0.5),
        new THREE.Vector3(next[0] - 0.04, next[2] - 0.30, next[1])
      );
      const sagRope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sagCurve, 14, 0.026, 6, false)), wetRopeMat);
      quayDetailGroup.add(sagRope);
    }
  });
  // 北端转角护桩（锚定码头尖端，彻底消除箱体尖角感）
  {
    const cx = 5.28, cz = -12.96, topY = 0.76, botY = -2.44;
    const cornerPile = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.175, topY - botY, 12)), eastPierOakMat);
    cornerPile.position.set(cx, (topY + botY) * 0.5, cz);
    const cornerCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.156, 0.156, 0.065, 12)), castIronMat);
    cornerCap.position.set(cx, topY + 0.028, cz);
    const cornerBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.18, 0.18)), eastPierOakMat);
    cornerBrace.position.set(4.92, -0.04, -12.70);
    cornerBrace.rotation.y = 0.64;
    quayDetailGroup.add(cornerPile, cornerCap, cornerBrace);
  }
  // 双道厚重深橡木横向防撞护木梁（Rubbing Strakes）+ 铁抱箍螺栓横贯 6 根护舷木桩
  [-0.02, -0.60].forEach((ry) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.19, 6.65)), eastPierOakMat);
    beam.name = 'secret_east_pier_fender_beam';
    beam.position.set(4.70, ry, -9.225);
    quayDetailGroup.add(beam);
  });
  // 东岸主石码头顶部 2 座铸铁系缆桩（hero Q4 清晰可辨！）
  addCastIronBollard(5.12, 0.21, -10.75);
  addCastIronBollard(5.12, 0.21, -8.05);

  // 3) 西岸桥南 & 东岸近桥段亲水石码头护舷与石砌亲水踏步
  const addQuayFenderAndSteps = (edgeX, zStart, zEnd, dirX, { withSteps = true } = {}) => {
    const span = zEnd - zStart;
    const midZ = (zStart + zEnd) * 0.5;
    const pileCount = Math.max(4, Math.round(span / 1.05) + 1);
    const pList = [];
    for (let i = 0; i < pileCount; i++) {
      const f = pileCount > 1 ? i / (pileCount - 1) : 0.5;
      const pz = zStart + f * span;
      const px = edgeX + dirX * 0.20;
      const topY = i % 2 === 0 ? 0.56 : 0.38;
      const botY = -2.42;
      pList.push([px, pz, topY]);
      const pile = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.115, 0.142, topY - botY, 10)),
        eastPierOakMat
      );
      pile.position.set(px, (topY + botY) * 0.5, pz);
      const ironCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.055, 10)), castIronMat);
      ironCap.position.set(px, topY + 0.025, pz);
      const bandTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.126, 0.017, 6, 14)), castIronMat);
      bandTop.rotation.x = Math.PI * 0.5;
      bandTop.position.set(px, -0.14, pz);
      const bandMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.017, 6, 14)), castIronMat);
      bandMid.rotation.x = Math.PI * 0.5;
      bandMid.position.set(px, -0.74, pz);
      const footStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.28, 0.76, 8)), darkRockMat);
      footStone.position.set(px, -2.06, pz);
      quayDetailGroup.add(pile, ironCap, bandTop, bandMid, footStone);
      for (let rt = 0; rt < 3; rt++) {
        const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.019, 6, 16)), wetRopeMat);
        rope.rotation.x = Math.PI * 0.5;
        rope.position.set(px, topY - 0.24 + rt * 0.042, pz);
        quayDetailGroup.add(rope);
      }
    }
    for (let i = 0; i < pList.length - 1; i++) {
      const a = pList[i], b = pList[i + 1];
      const sc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a[0], a[2] - 0.22, a[1]),
        new THREE.Vector3(a[0] + dirX * 0.08, Math.min(a[2], b[2]) - 0.48, (a[1] + b[1]) * 0.5),
        new THREE.Vector3(b[0], b[2] - 0.22, b[1])
      );
      quayDetailGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 12, 0.022, 6, false)), wetRopeMat));
    }

    // 双道水平防撞护木横梁（Rubbing Strakes）紧贴石驳岸外缘
    [-0.14, -0.74].forEach((ry) => {
      const waler = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.16, span + 0.28)), eastPierOakMat);
      waler.position.set(edgeX + dirX * 0.08, ry, midZ);
      quayDetailGroup.add(waler);
    });

    // 阶梯式亲水石砌切块踏步（沿岸向水面逐级下探，实心直抵河床，消除光滑斜台方块）
    if (withSteps) {
      for (let st = 0; st < 3; st++) {
        const sTop = -0.12 - st * 0.26;
        const sBot = -2.40;
        const sW = 0.28;
        const sZLen = Math.min(1.85, span * 0.54) - st * 0.10;
        const stepX = edgeX + dirX * (0.14 + st * 0.25);
        const stepBody = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(sW, sTop - sBot, sZLen)),
          st % 2 === 0 ? wetQuayStoneMat : darkRockMat
        );
        stepBody.position.set(stepX, (sTop + sBot) * 0.5, midZ);
        stepBody.receiveShadow = true;
        const stepEdge = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(sW + 0.04, 0.09, sZLen + 0.04)),
          copingMatA
        );
        stepEdge.position.set(stepX, sTop + 0.02, midZ);
        quayDetailGroup.add(stepBody, stepEdge);
      }
    }
  };
  // 西岸桥南显眼码头平台（延伸至 z=6.25 并配 2 座铸铁系缆桩）+ 东岸近桥段亲水石码头
  addQuayFenderAndSteps(-4.26, 2.30, 6.25, 1, { withSteps: true });
  addQuayFenderAndSteps(4.86, -5.65, -2.25, -1, { withSteps: true });
  addCastIronBollard(-4.58, 0.21, 2.95);
  addCastIronBollard(-4.58, 0.21, 5.05);
  group.add(quayDetailGroup);

  // 船坞锻铁系缆铁环（厚铁盾座 + 铜铆钉 + 垂挂大铁环；精雕系缆石桩统一由 props.js Lathe 打造）
  const ringPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 0.08, 8));
  const ringBoltGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 5));
  const ringLoopGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.036, 8, 18));
  const ringEyeGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 8));

  const addMooringRing = (x, y, z, facingDirX) => {
    const mg = new THREE.Group();
    mg.position.set(x, y, z);
    mg.rotation.y = facingDirX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const plate = new THREE.Mesh(ringPlateGeo, wroughtIronMat);
    plate.rotation.x = Math.PI * 0.5;
    const eye = new THREE.Mesh(ringEyeGeo, rustedIronMat);
    eye.rotation.x = Math.PI * 0.5;
    eye.position.z = 0.08;
    const loop = new THREE.Mesh(ringLoopGeo, wroughtIronMat);
    loop.position.set(0, -0.17, 0.14);
    loop.rotation.x = 0.18;
    mg.add(plate, eye, loop);
    for (let rv = 0; rv < 4; rv++) {
      const ra = (rv / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
      bolt.position.set(Math.cos(ra) * 0.16, Math.sin(ra) * 0.16, 0.045);
      mg.add(bolt);
    }
    group.add(mg);
    return new THREE.Vector3(x + facingDirX * 0.16, y - 0.22, z);
  };

  const mooringAnchorW1 = addMooringRing(-4.26, -0.32, -2.05, 1);
  const mooringAnchorW2 = addMooringRing(-4.26, -0.36, -5.25, 1);
  addMooringRing(-4.26, -0.34, 2.65, 1);
  addMooringRing(-4.26, -0.34, 4.65, 1);
  addMooringRing(4.86, -0.32, -2.25, -1);
  addMooringRing(4.86, -0.36, -5.45, -1);
  addMooringRing(4.86, -0.34, 2.25, -1);
  // R4 P0-2：东岸 hero Q4 主石码头临水侧壁 3 枚厚重锻铁系缆大铁环
  addMooringRing(4.86, -0.28, -6.72, -1);
  addMooringRing(4.86, -0.28, -9.22, -1);
  addMooringRing(4.86, -0.28, -11.72, -1);

  // 地下暗河逃生木舟（真正中空搭板船壳 + 弧形舷缘 + 6 道内肋木骨 + 坐板与收拢船桨，靠泊于西岸木栈桥北侧水面且与北前系缆桩净空 >= 0.52m 零穿桩）
  const dockSkiff = new THREE.Group();
  dockSkiff.position.set(-1.62, -1.13, -7.12);
  dockSkiff.rotation.y = 0.12;

  const skiffHullMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3322,
    map: woodChestMap,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const skiffTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x66462e,
    ...(woodNorm ? { normalMap: woodNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.56,
    metalness: 0.06,
  }));

  // 按船身纵剖线计算各截面（z ∈ [-1.36, +1.56]）半宽、龙骨底高与舷缘高度
  const skiffHalfBeam = (u) => {
    // u = 0 船尾方艉, u = 1 尖船首
    const bowTaper = Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.36) / 0.64), 1.85)), 0.72);
    const sternTaper = 0.72 + 0.28 * Math.sin(Math.min(1, u / 0.42) * Math.PI * 0.5);
    return 0.66 * bowTaper * sternTaper;
  };
  const skiffSheerY = (u) => 0.38 + 0.14 * Math.pow(u - 0.45, 2) * 2.2 + (u > 0.7 ? (u - 0.7) * 0.26 : 0);
  const skiffKeelY = (u) => -0.02 + 0.14 * Math.pow(Math.max(0, u - 0.72) / 0.28, 2);

  // 1) 中空曲面木船壳（15 站 × 7 截面控制点：龙骨 → 舭弯 → 左/右外张舷侧，顶口完全敞空）
  const stations = 14;
  const profileFracs = [
    [-1.0, 1.0],  // 左舷顶
    [-0.86, 0.52], // 左舷中
    [-0.62, 0.14], // 左舭弯
    [0.0, 0.0],    // 船底龙骨
    [0.62, 0.14],  // 右舭弯
    [0.86, 0.52],  // 右舷中
    [1.0, 1.0],    // 右舷顶
  ];
  const hPos = [];
  const hUv = [];
  const hIdx = [];
  const pCols = profileFracs.length;
  for (let si = 0; si <= stations; si++) {
    const u = si / stations;
    const z = -1.36 + u * 2.92;
    const hb = skiffHalfBeam(u);
    const yTop = skiffSheerY(u);
    const yBot = skiffKeelY(u);
    for (let pi = 0; pi < pCols; pi++) {
      const [fx, fy] = profileFracs[pi];
      hPos.push(fx * hb, yBot + fy * (yTop - yBot), z);
      hUv.push(u * 2.4, pi / (pCols - 1));
    }
  }
  for (let si = 0; si < stations; si++) {
    for (let pi = 0; pi < pCols - 1; pi++) {
      const a = si * pCols + pi;
      const b = a + 1;
      const c = (si + 1) * pCols + pi;
      const d = c + 1;
      hIdx.push(a, c, b, b, c, d);
    }
  }
  const hollowHullGeo = new THREE.BufferGeometry();
  hollowHullGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(hPos), 3));
  hollowHullGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(hUv), 2));
  hollowHullGeo.setIndex(hIdx);
  hollowHullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(tracker.geo(hollowHullGeo), skiffHullMat);
  dockSkiff.add(hullMesh);

  // 2) 船尾封口方艉板（Transom）+ 船首小三角甲板（Breasthook）
  const sternW = skiffHalfBeam(0);
  const sternTopY = skiffSheerY(0);
  const transomShape = new THREE.Shape();
  transomShape.moveTo(-sternW, sternTopY);
  transomShape.lineTo(-sternW * 0.62, 0.06);
  transomShape.lineTo(0, -0.02);
  transomShape.lineTo(sternW * 0.62, 0.06);
  transomShape.lineTo(sternW, sternTopY);
  transomShape.closePath();
  const transomGeo = tracker.geo(new THREE.ExtrudeGeometry(transomShape, { depth: 0.055, bevelEnabled: false }));
  transomGeo.translate(0, 0, -1.39);
  dockSkiff.add(new THREE.Mesh(transomGeo, skiffHullMat));

  // 3) 左右双道曲面木舷缘扶边（Curved Gunwales）
  for (const side of [-1, 1]) {
    const gunPts = [];
    for (let si = 0; si <= 12; si++) {
      const u = si / 12;
      gunPts.push(new THREE.Vector3(side * skiffHalfBeam(u), skiffSheerY(u), -1.36 + u * 2.92));
    }
    const gunCurve = new THREE.CatmullRomCurve3(gunPts);
    const gunwale = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gunCurve, 24, 0.036, 7, false)), skiffTrimMat);
    dockSkiff.add(gunwale);
  }

  // 4) 6 道弯弧橡木船肋骨架（Interior Ribs）+ 船底镂空防滑木格栅条（Floorboards）
  [0.14, 0.28, 0.42, 0.56, 0.70, 0.83].forEach((u) => {
    const z = -1.36 + u * 2.92;
    const hb = skiffHalfBeam(u) * 0.94;
    const yTop = skiffSheerY(u) - 0.03;
    const yBot = skiffKeelY(u) + 0.03;
    const ribPts = [
      new THREE.Vector3(-hb, yTop, z),
      new THREE.Vector3(-hb * 0.84, yBot + (yTop - yBot) * 0.48, z),
      new THREE.Vector3(-hb * 0.58, yBot + 0.06, z),
      new THREE.Vector3(0, yBot, z),
      new THREE.Vector3(hb * 0.58, yBot + 0.06, z),
      new THREE.Vector3(hb * 0.84, yBot + (yTop - yBot) * 0.48, z),
      new THREE.Vector3(hb, yTop, z),
    ];
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const ribMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 14, 0.022, 6, false)), skiffTrimMat);
    dockSkiff.add(ribMesh);
  });
  for (let fi = -2; fi <= 2; fi++) {
    const fLen = 1.92 - Math.abs(fi) * 0.24;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.028, fLen)), darkOakMat);
    plank.position.set(fi * 0.14, 0.08, -0.14);
    dockSkiff.add(plank);
  }

  // 5) 船内两道横贯坐板（Thwarts）与铁角码 + 船首系缆铁环 + 平放舱内的木桨
  [
    { u: 0.28, z: -0.54 },
    { u: 0.58, z: 0.34 },
  ].forEach(({ u, z }) => {
    const spanW = skiffHalfBeam(u) * 1.84;
    const thY = skiffSheerY(u) - 0.10;
    const thwart = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.052, 0.26)), skiffTrimMat);
    thwart.position.set(0, thY, z);
    dockSkiff.add(thwart);
    for (const s of [-1, 1]) {
      const knee = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.09, 0.08)), wroughtIronMat);
      knee.position.set(s * (spanW * 0.5 - 0.02), thY - 0.03, z);
      dockSkiff.add(knee);
    }
  });
  // 船首三角甲板（Breasthook）+ 船首锻铁系缆环 + 舱内精雕渐变倒角木桨（告别直板 BoxGeometry 桨叶！）
  const bowDeckShape = new THREE.Shape();
  bowDeckShape.moveTo(-skiffHalfBeam(0.80), 0.976);
  bowDeckShape.lineTo(skiffHalfBeam(0.80), 0.976);
  bowDeckShape.quadraticCurveTo(skiffHalfBeam(0.92), 1.32, 0, 1.54);
  bowDeckShape.quadraticCurveTo(-skiffHalfBeam(0.92), 1.32, -skiffHalfBeam(0.80), 0.976);
  bowDeckShape.closePath();
  const bowDeckGeo = tracker.geo(new THREE.ExtrudeGeometry(bowDeckShape, { depth: 0.036, bevelEnabled: false }));
  bowDeckGeo.rotateX(Math.PI * 0.5);
  const bowDeck = new THREE.Mesh(bowDeckGeo, skiffTrimMat);
  bowDeck.position.y = 0.455;
  const bowIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.018, 6, 14)), wroughtIronMat);
  bowIron.position.set(0, 0.45, 1.56);

  const skiffOarGrp = new THREE.Group();
  skiffOarGrp.position.set(0.20, 0.355, -0.06);
  skiffOarGrp.rotation.y = -0.08;
  const oarShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.024, 1.88, 10)), skiffTrimMat);
  oarShaft.rotation.x = Math.PI * 0.5;
  const oarGripWrap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 10)), wroughtIronMat);
  oarGripWrap.rotation.x = Math.PI * 0.5;
  oarGripWrap.position.z = 0.68;
  const skiffBladeShape = new THREE.Shape();
  skiffBladeShape.moveTo(-0.024, 0.0);
  skiffBladeShape.lineTo(0.024, 0.0);
  skiffBladeShape.quadraticCurveTo(0.082, 0.16, 0.076, 0.42);
  skiffBladeShape.quadraticCurveTo(0.068, 0.52, 0.0, 0.54);
  skiffBladeShape.quadraticCurveTo(-0.068, 0.52, -0.076, 0.42);
  skiffBladeShape.quadraticCurveTo(-0.082, 0.16, -0.024, 0.0);
  skiffBladeShape.closePath();
  const skiffBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(skiffBladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  skiffBladeGeo.rotateX(-Math.PI * 0.5);
  skiffBladeGeo.translate(0, -0.009, 0);
  const oarBlade = new THREE.Mesh(skiffBladeGeo, skiffTrimMat);
  oarBlade.position.z = -0.58;
  const oarTipCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.024, 0.036)), bronzeGoldMat);
  oarTipCap.position.z = -1.10;
  skiffOarGrp.add(oarShaft, oarGripWrap, oarBlade, oarTipCap);
  dockSkiff.add(bowDeck, bowIron, skiffOarGrp);
  group.add(dockSkiff);

  // 连接西岸木栈桥前端系缆桩 (-1.79,-0.26,-4.93) 与逃生木舟船首 (-1.43,-0.69,-5.57) 的自然垂坠粗麻系缆绳（零穿桩紧泊）
  const skiffBowWorld = new THREE.Vector3(-1.43, -0.69, -5.57);
  const jettyAnchor = (westJetty && westJetty.bollardTops && westJetty.bollardTops[0]) ? westJetty.bollardTops[0] : mooringAnchorW2;
  const tetherMid = jettyAnchor.clone().lerp(skiffBowWorld, 0.5);
  tetherMid.y -= 0.18;
  const tetherCurve = new THREE.QuadraticBezierCurve3(jettyAnchor, tetherMid, skiffBowWorld);
  const tetherRope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tetherCurve, 18, 0.028, 6, false)), wetRopeMat);
  const looseEnd = new THREE.Vector3(-4.1, -1.18, -2.35);
  const looseMid = mooringAnchorW1.clone().lerp(looseEnd, 0.5);
  looseMid.x += 0.25;
  looseMid.y -= 0.22;
  const looseChain = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(mooringAnchorW1, looseMid, looseEnd), 12, 0.025, 6, false)),
    rustedIronMat
  );
  group.add(tetherRope, looseChain);

  // 暗河水体（升级 3A 清澈冰蓝/青翠地下暗河水面：深邃冰蓝透底 + 双层丝滑柔和法线波纹 + 桥体/灯火微弱倒影 + 木桩/晶簇水线接触波纹）
  const riverLanternSpecs = [
    // 0-3: 俯瞰暗河与走廊的 4 盏冷蓝魔导壁炬（同步避柱位 ±9.0 与桥畔 ±3.5）
    { x: -3.5,  y: 3.05, z: -2.35, color: 0x5cc8fa, intensity: 0.44 },
    { x:  3.5,  y: 3.05, z: -2.35, color: 0x5cc8fa, intensity: 0.44 },
    { x: -9.0,  y: 2.62, z: -2.22, color: 0x7dd3fc, intensity: 0.28 },
    { x:  9.0,  y: 2.62, z: -2.22, color: 0x7dd3fc, intensity: 0.28 },
    // 4-9: 暗河东西驳岸与洞深自发光幽蓝魔晶簇水面倒影（同步避让护舷木桩与石阶后的净空坐标）
    { x: -3.88, y: -0.35, z: -7.85, color: 0x7dd3fc, intensity: 0.52 },
    { x:  3.42, y: -0.30, z: -7.40, color: 0x67e8f9, intensity: 0.50 },
    { x: -3.95, y: -0.18, z: -6.15, color: 0x4cc9f8, intensity: 0.46 },
    { x:  3.12, y: -0.18, z: -4.75, color: 0x4cc9f8, intensity: 0.46 },
    { x:  1.85, y: -0.25, z: -9.55, color: 0x67e8f9, intensity: 0.54 },
    { x: -2.75, y: -0.18, z:  4.35, color: 0x67e8f9, intensity: 0.40 },
    // 10: 西岸地下木石栈桥中段灯桩暖琥珀应急小风灯微弱倒影
    { x: -2.33, y:  0.48, z: -2.91, color: 0xf7c574, intensity: 0.48 },
    // 11: 河底维斯特利亚古青铜徽章水下辉光
    { x:  0.30, y: -0.58, z: -2.20, color: 0x48c9f8, intensity: 0.30 },
  ];
  const riverObstacleSpecs = [
    // 逃生木舟 dockSkiff 沿龙骨水线（kind: 1，精准同步木舟停泊坐标 (-1.62, -7.12)）
    { x: -1.72, z: -7.96, r: 0.52, kind: 1 },
    { x: -1.62, z: -7.12, r: 0.58, kind: 1 },
    { x: -1.51, z: -6.23, r: 0.42, kind: 1 },
    // 石拱桥东西双侧入水桥墩石脚（kind: 0）
    { x: -3.72, z: -0.72, r: 0.72, kind: 0 },
    { x: -3.72, z:  1.12, r: 0.72, kind: 0 },
    { x:  4.32, z: -0.72, r: 0.72, kind: 0 },
    { x:  4.32, z:  1.12, r: 0.72, kind: 0 },
    // 东西两座地下木栈桥入水桩基 + 东岸主石码头护舷木桩水线接触波纹
    ...jettyObstacleCoords.slice(0, 3),
    { x:  4.54, z: -11.10, r: 0.30, kind: 0 },
    { x:  4.54, z:  -8.60, r: 0.30, kind: 0 },
    { x:  4.54, z:  -6.10, r: 0.30, kind: 0 },
    // 近岸/洞深水线魔晶簇柔和接触波纹（同步避让护舷木桩与石阶后净空坐标）
    { x: -2.75, z:  4.35, r: 0.48, kind: 0 },
    { x: -3.88, z: -7.85, r: 0.54, kind: 0 },
    { x:  1.85, z: -9.55, r: 0.76, kind: 0 },
  ].slice(0, 16);
  const water = createSubterraneanRiverWater(THREE, tracker, worldTex, {
    width: 9.4,
    depth: 19.6,
    fadeZ: [null, null, -6.2, -11.4],
    lanterns: riverLanternSpecs,
    obstacles: riverObstacleSpecs,
  });
  water.mesh.position.set(0.3, RIVER_WATER_Y, -1.8);
  group.add(water.mesh);

  // 沉没于河底的巨大维斯特利亚古家族青铜浮雕徽章（精准对齐投石落点）
  const crestTex = createCrestTextures(THREE, tracker);
  const sunkenCrestGroup = new THREE.Group();
  sunkenCrestGroup.position.set(0.3, -2.14, -2.2);
  const crestBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.55, 2.72, 0.18, 36)),
    darkRockMat
  );
  const crestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex.map,
    emissiveMap: crestTex.emissiveMap,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.72,
  }));
  const crestDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.38, 2.38, 0.14, 36)), crestMat);
  crestDisc.position.y = 0.08;
  const crestOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.42, 0.11, 10, 36)), bronzeGoldMat);
  crestOuterRim.rotation.x = Math.PI * 0.5;
  crestOuterRim.position.y = 0.14;
  sunkenCrestGroup.add(crestBaseRing, crestDisc, crestOuterRim);
  group.add(sunkenCrestGroup);

  // 通用连续一体倒角石拱券构建器（实心 ExtrudeGeometry 拱肋 + 立体锁心石 + 起拱挑托，零 0.92 断开积木块）
  const unitStoneGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const buildVoussoirArch = ({
    parent = group,
    x = 0,
    y = 0,
    z = 0,
    radius = 1.8,
    scaleY = 1.0,
    rotY = 0,
    blockRadial = 0.44,
    blockDepth = 0.78,
    matA = archStoneMat,
    keystoneMat = trimStoneMat,
  }) => {
    const ag = new THREE.Group();
    ag.position.set(x, y, z);
    ag.rotation.y = rotY;

    const rInner = Math.max(0.4, radius - blockRadial * 0.45);
    const rOuter = radius + blockRadial * 0.55;
    const segs = 26;
    const archBand = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const px = Math.cos(a) * rOuter;
      const py = Math.sin(a) * rOuter * scaleY;
      if (i === 0) archBand.moveTo(px, py);
      else archBand.lineTo(px, py);
    }
    for (let i = segs; i >= 0; i--) {
      const a = (i / segs) * Math.PI;
      archBand.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner * scaleY);
    }
    archBand.closePath();

    const bandGeo = tracker.geo(new THREE.ExtrudeGeometry(archBand, {
      depth: blockDepth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.045, blockDepth * 0.08),
      bevelSize: Math.min(0.04, blockRadial * 0.1),
      bevelSegments: 2,
    }));
    bandGeo.translate(0, 0, -blockDepth * 0.5);
    const bandMesh = new THREE.Mesh(bandGeo, matA);
    ag.add(bandMesh);

    // 居中一体雕石锁心石（Keystone）
    const keystone = new THREE.Mesh(unitStoneGeo, keystoneMat);
    keystone.position.set(0, radius * scaleY + blockRadial * 0.06, 0);
    keystone.scale.set(blockRadial * 0.88, blockRadial * 1.24, blockDepth * 1.14);
    ag.add(keystone);

    // 两侧厚重起拱挑石托（Impost blocks）
    [-radius, radius].forEach((ix) => {
      const imp = new THREE.Mesh(unitStoneGeo, keystoneMat);
      imp.position.set(ix, -0.06, 0);
      imp.scale.set(blockRadial * 1.25, 0.24, blockDepth * 1.16);
      ag.add(imp);
    });
    parent.add(ag);
    return ag;
  };

  // 1.3 潮湿冷青石哥特拱桥（单一主体 H.createArchedBridge + 现场重涂湿青石与古青铜饰边，彻底清除穿模黑砖/铁杆/双墩）
  const bridgeLen = 9.2;
  const bridgeWid = 3.5;
  const bridgeArchH = 0.24;
  const bridgeY = -0.18;
  const bridge = H.createArchedBridge(tracker, {
    length: bridgeLen,
    width: bridgeWid,
    archHeight: bridgeArchH,
    style: 'stone',
  });
  bridge.position.set(0.3, bridgeY, 0.2);

  // R3 P0-2b：全面升级石桥护栏方墩、桥腹、栏柱为高分辨率暗青灰哥特石材 PBR（roughness 0.84~0.88, metalness <= 0.06，清除塑料反光）
  const bridgeBalusterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x899db8,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.036 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    emissive: new THREE.Color(0x0a1526),
    emissiveIntensity: 0.10,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const halfBridgeL = bridgeLen * 0.5;
  const railZOff = bridgeWid * 0.5 - 0.14;
  bridge.children.forEach((ch, idx) => {
    if (!ch || !ch.material) return;
    if (ch.isInstancedMesh) {
      ch.material = bridgeBalusterMat;
      return;
    }
    if (idx === 0) {
      // 桥面哑光颗粒暗青灰凿石板（与秘道步道统一三通道 PBR：石面 0.68–0.88 + 深砖缝 0.92–0.98，零塑料反光）
      ch.material.color.setHex(bridgeDeckMap ? 0xc4d6ec : 0x6c7f99);
      if (bridgeDeckMap) ch.material.map = bridgeDeckMap;
      if (bridgeDeckNorm) {
        ch.material.normalMap = bridgeDeckNorm;
        if (ch.material.normalScale && typeof ch.material.normalScale.set === 'function') {
          ch.material.normalScale.set(0.95, 0.95);
        } else {
          ch.material.normalScale = new THREE.Vector2(0.95, 0.95);
        }
      }
      if (bridgeDeckRough) {
        ch.material.roughnessMap = bridgeDeckRough;
        ch.material.roughness = 1.0;
      } else {
        ch.material.roughnessMap = null;
        ch.material.roughness = 0.82;
      }
      ch.material.metalness = 0.02;
      ch.material.envMapIntensity = 0.42;
    } else if (idx === 1) {
      // 桥腹与侧壁高细节暗青灰哥特石砌
      ch.material.color.setHex(0x7c90ab);
      if (bridgeStoneMap) ch.material.map = bridgeStoneMap;
      if (bridgeStoneBump) { ch.material.bumpMap = bridgeStoneBump; ch.material.bumpScale = 0.058; }
      ch.material.roughnessMap = null;
      ch.material.roughness = 0.88;
      ch.material.metalness = 0.05;
    } else {
      // 栏板、楔形拱石与四角石桥方墩：赋予高清暗青灰哥特石砖贴图 + 高粗糙哑光石面
      ch.material.color.setHex(0x889cb7);
      if (bridgeStoneMap) ch.material.map = bridgeStoneMap;
      if (bridgeStoneBump) { ch.material.bumpMap = bridgeStoneBump; ch.material.bumpScale = 0.056; }
      ch.material.roughnessMap = null;
      ch.material.roughness = 0.86;
      ch.material.metalness = 0.05;
      // 外科手术移除合并在 trimMesh 中原 4 颗光滑塑料球顶点（局部中心 (±4.52, 1.40, ±1.61), y > 1.265），替换为精雕带金箍冰霜石雕宝珠！
      if (ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position) {
        const bPos = ch.geometry.attributes.position;
        const pierXAbs = halfBridgeL - 0.08;
        const pierZAbs = railZOff;
        for (let vi = 0; vi < bPos.count; vi++) {
          const vx = bPos.getX(vi);
          const vy = bPos.getY(vi);
          const vz = bPos.getZ(vi);
          if (vy > 1.265) {
            const dx = Math.abs(Math.abs(vx) - pierXAbs);
            const dz = Math.abs(Math.abs(vz) - pierZAbs);
            if (dx < 0.19 && dz < 0.19) {
              bPos.setXYZ(vi, Math.sign(vx) * pierXAbs, 1.12, Math.sign(vz) * pierZAbs);
            }
          }
        }
        bPos.needsUpdate = true;
        ch.geometry.computeVertexNormals();
      }
    }
    ch.material.needsUpdate = true;
  });
  group.add(bridge);

  // 桥基水下延伸石脚（与桥腹侧壁无缝衔接直抵河床，高细节暗青灰石砖 + 哑光粗糙度消除塑料感）+ 桥端平顺石门槛
  const bridgeFootingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x70849f,
    map: quayStoneMap || bridgeStoneMap || archStoneMap,
    ...(quayStoneBump ? { bumpMap: quayStoneBump, bumpScale: 0.040 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    roughness: 0.86,
    metalness: 0.06,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(bridgeFootingMat, {
      waterY: RIVER_WATER_Y,
      below: 0.36,
      above: 0.58,
      darken: 0.42,
      wetRoughness: 0.34,
      mossColor: 0x1a484c,
      mossStrength: 0.24,
      noiseAmp: 0.10,
      noiseFreq: 0.78,
      cacheTag: 'secret_bridge_foot',
    });
  }
  [[-3.88, -4.36], [4.48, 4.96]].forEach(([fx, tx]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 1.44, bridgeWid + 0.02)), bridgeFootingMat);
    foot.position.set(fx, -1.48, 0.2);
    const thresh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.12, bridgeWid - 0.08)), trimStoneMat);
    thresh.position.set(tx, -0.055, 0.2);
    group.add(foot, thresh);
  });

  // R3 P0-2b：桥栏古青铜饰条 + 四角石桥方墩角石雕饰 + 精雕带金箍冰霜石雕宝珠（彻底根除反光塑料蓝圆球！）
  const carvedFrostOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c9cb8,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.032 } : {}),
    emissive: new THREE.Color(0x164c6b),
    emissiveIntensity: 0.22,
    roughness: 0.80,
    metalness: 0.06,
    flatShading: true,
  }));
  const brushedGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9bc76,
    ...(ironPbr?.normalMap ? { normalMap: ironPbr.normalMap, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    roughness: 0.44,
    metalness: 0.76,
  }));
  const frostFinialGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ad8f8,
    emissive: new THREE.Color(0x229bd8),
    emissiveIntensity: 0.46,
    roughness: 0.30,
    metalness: 0.08,
  }));

  const orbSaddleGeo = tracker.geo(new THREE.CylinderGeometry(0.155, 0.195, 0.11, 8));
  const orbCoreGeo = tracker.geo(new THREE.IcosahedronGeometry(0.156, 1));
  const orbEqBandGeo = tracker.geo(new THREE.TorusGeometry(0.160, 0.015, 8, 22));
  const orbMeridianGeo = tracker.geo(new THREE.TorusGeometry(0.161, 0.012, 7, 20));
  const orbTopCapGeo = tracker.geo(new THREE.ConeGeometry(0.062, 0.085, 8));
  const orbTopGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const quoinCornerGeo = tracker.geo(new THREE.BoxGeometry(0.13, 0.22, 0.13));

  for (const side of [-1, 1]) {
    const rz = 0.2 + side * railZOff;
    const railPts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const rx = 0.3 + (t - 0.5) * (bridgeLen - 0.56);
      const ry = bridgeY + Math.sin(t * Math.PI) * bridgeArchH + 1.045;
      railPts.push(new THREE.Vector3(rx, ry, rz));
    }
    const bronzeRailTrim = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.022, 6, false)),
      brushedGoldMat
    );
    group.add(bronzeRailTrim);

    // 四角石桥方墩立体角石雕饰 + 顶部雕刻带金箍冰霜石雕宝珠
    for (const sx of [-1, 1]) {
      const nx = 0.3 + sx * (halfBridgeL - 0.08);
      const pierDecor = new THREE.Group();
      pierDecor.name = 'secret_bridge_pier_carved_finial';
      pierDecor.position.set(nx, bridgeY, rz);

      // 方墩四角交错立体石砌角石（Quoins）打破单调直方体
      for (let q = 0; q < 3; q++) {
        const qy = 0.20 + q * 0.34;
        for (const cx of [-0.18, 0.18]) {
          for (const cz of [-0.18, 0.18]) {
            const quoin = new THREE.Mesh(quoinCornerGeo, q % 2 === 0 ? wetQuayStoneMat : trimStoneMat);
            quoin.position.set(cx, qy, cz);
            pierDecor.add(quoin);
          }
        }
      }

      // 八棱精雕石座 + 香槟金莲瓣托环
      const saddle = new THREE.Mesh(orbSaddleGeo, trimStoneMat);
      saddle.position.y = 1.23;
      const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.020, 8, 18)), brushedGoldMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.y = 1.275;

      // 多棱雕刻磨砂冰霜石雕宝珠 + 赤道雕花金箍 + 十字交叉经线金箍 + 顶冠冰晶饰珠
      const carvedOrb = new THREE.Mesh(orbCoreGeo, carvedFrostOrbMat);
      carvedOrb.position.y = 1.43;
      const eqBand = new THREE.Mesh(orbEqBandGeo, brushedGoldMat);
      eqBand.rotation.x = Math.PI * 0.5;
      eqBand.position.y = 1.43;
      const merA = new THREE.Mesh(orbMeridianGeo, brushedGoldMat);
      merA.position.y = 1.43;
      const merB = new THREE.Mesh(orbMeridianGeo, brushedGoldMat);
      merB.rotation.y = Math.PI * 0.5;
      merB.position.y = 1.43;
      const topCap = new THREE.Mesh(orbTopCapGeo, brushedGoldMat);
      topCap.position.y = 1.60;
      const topGem = new THREE.Mesh(orbTopGemGeo, frostFinialGemMat);
      topGem.scale.set(0.9, 1.3, 0.9);
      topGem.position.y = 1.665;

      pierDecor.add(saddle, neckRing, carvedOrb, eqBand, merA, merB, topCap, topGem);
      group.add(pierDecor);
    }

    // 南北双侧桥拱锁心石青铜菱徽扣
    const keyBadge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), brushedGoldMat);
    keyBadge.scale.set(0.95, 1.35, 0.42);
    keyBadge.position.set(0.3, bridgeY + 0.26, 0.2 + side * (bridgeWid * 0.5 + 0.12));
    group.add(keyBadge);
  }

  // 1.4 绵延 42 米的哥特拱肋岩洞后壁、穹顶与远景暗河水洞
  const backWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(18.0, 8.8, 1.2)), rockWallMat);
  backWallL.position.set(-13.6, 3.8, -3.7);
  const backWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.6, 8.8, 1.2)), rockWallMat);
  backWallR.position.set(13.9, 3.8, -3.7);
  // 后壁近地湿润渗水石勒脚（1:1 世界米制高对比暗青灰条石砌筑，告别拉伸灰紫光滑长条）
  const wallPlinthMatsL = makeWorldScaledQuayBoxMats(17.8, 0.72, 1.48, {
    color: 0x6f839d,
    topColor: 0x7a8fa9,
    roughness: 0.88,
    bumpScale: 0.072,
    normalScale: 1.0,
  });
  const wallPlinthMatsR = makeWorldScaledQuayBoxMats(17.4, 0.72, 1.48, {
    color: 0x6f839d,
    topColor: 0x7a8fa9,
    roughness: 0.88,
    bumpScale: 0.072,
    normalScale: 1.0,
  });
  const wallPlinthL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.8, 0.72, 1.48)), wallPlinthMatsL);
  wallPlinthL.position.set(-13.6, 0.36, -3.6);
  const wallPlinthR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 0.72, 1.48)), wallPlinthMatsR);
  wallPlinthR.position.set(13.9, 0.36, -3.6);
  group.add(backWallL, backWallR, wallPlinthL, wallPlinthR);

  // 暗河后景深邃水洞侧壁与远景端岩壁（构成宏大纵深第三层）
  const cavernWallL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallL.position.set(-5.05, 3.6, -7.8);
  const cavernWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.2, 9.2, 9.2)), darkRockMat);
  cavernWallR.position.set(5.65, 3.6, -7.8);
  const cavernBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(12.2, 9.2, 1.2)), darkRockMat);
  cavernBack.position.set(0.3, 3.6, -12.1);
  group.add(cavernWallL, cavernWallR, cavernBack);

  // （暗河洞口统一由 near.js 单体连续倒角哥特石拱 riverMouthArch 框景，零 z=-4.2/-7.4/-10.4 积木叠拱穿模）

  // 地下弧形穹顶天花（保留原几何由 far.js 可逆替换高挑两翼拱顶与中央冰穹）
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(7.2, 7.2, 44.5, 22, 1, true, 0, Math.PI));
  vaultGeo.rotateZ(Math.PI * 0.5);
  vaultGeo.rotateX(-Math.PI * 0.5);
  const vaultRoof = new THREE.Mesh(vaultGeo, vaultRockMat);
  vaultRoof.position.set(0, 2.35, 0.3);
  vaultRoof.scale.set(1, 0.82, 0.78);
  group.add(vaultRoof);

  // 两翼高拱顶纵向石脊肋（仅置于东西两翼 x ∈ [-20.5, -5.0] 与 [+5.0, +20.5]，中央暗河上空 100% 留空！）
  const wingRidgeGeo = tracker.geo(new THREE.BoxGeometry(15.5, 0.34, 0.44));
  const wingRidgeL = new THREE.Mesh(wingRidgeGeo, archStoneMat);
  wingRidgeL.position.set(-12.75, 8.82, 0.35);
  const wingRidgeR = new THREE.Mesh(wingRidgeGeo, archStoneMat);
  wingRidgeR.position.set(12.75, 8.82, 0.35);
  group.add(wingRidgeL, wingRidgeR);

  // 8 座实心后壁哥特束柱扶壁墩（彻底移除 x=0.0 铡刀中拱！所有起拱石肋严格从后壁柱头向上贴合两翼穹顶且 z <= 1.85）
  const archXPositions = [-18.0, -13.5, -9.0, -4.5, 4.5, 9.0, 13.5, 18.0];
  const pilasterGeo = tracker.geo(new THREE.BoxGeometry(0.84, 5.55, 0.92));
  const pilShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 5.4, 8));
  const plinthGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.48, 1.22));

  // 预建单道由后壁柱头 (y=5.45, z=-3.02) 贴合两翼高拱顶升起至 (y=8.82, z=+1.75) 的连续实心石肋
  const wingVaultRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.45, -3.02),
    new THREE.Vector3(0, 7.15, -2.55),
    new THREE.Vector3(0, 8.38, -1.35),
    new THREE.Vector3(0, 8.88, 0.35),
    new THREE.Vector3(0, 8.78, 1.75),
  ]);
  const wingVaultRibGeo = tracker.geo(new THREE.TubeGeometry(wingVaultRibCurve, 22, 0.22, 8, false));

  archXPositions.forEach((ax, idx) => {
    // 贴合后壁扶壁柱头并顺高拱顶延伸的实心哥特肋拱（仅两翼外侧 6 根与河口柱侧起拱，绝不前垂至镜头前）
    const ribMesh = new THREE.Mesh(wingVaultRibGeo, archStoneMat);
    ribMesh.position.set(ax, 0, 0);
    group.add(ribMesh);

    // 仅在东西两翼实心后墙区间添加贴顶高拱斜撑肋（彻底跳过中央暗河跨度 [-4.5, +4.5]！）
    if (idx < archXPositions.length - 1) {
      const nextAx = archXPositions[idx + 1];
      const crossesRiver = ax < 0 && nextAx > 0;
      if (!crossesRiver) {
        const midX = (ax + nextAx) * 0.5;
        [-0.56, 0.56].forEach((rz) => {
          const diagRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.16, 0.18)), voussoirAltMat);
          diagRib.position.set(midX, 8.28, -1.85);
          diagRib.rotation.set(0.36, rz, 0);
          group.add(diagRib);
        });
      }
    }

    // 后壁哥特束柱扶壁墩（阶梯湿石柱础 + 主墩身 + 双侧半圆附柱 + 多层柱头托座）
    const pil = new THREE.Mesh(pilasterGeo, archStoneMat);
    pil.position.set(ax, 2.78, -3.1);
    const pl = new THREE.Mesh(plinthGeo, wetQuayStoneMat);
    pl.position.set(ax, 0.24, -3.02);
    const plMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.0, 0.22, 1.06)), trimStoneMat);
    plMid.position.set(ax, 0.58, -3.04);
    const shaftL = new THREE.Mesh(pilShaftGeo, trimStoneMat);
    shaftL.position.set(ax - 0.44, 2.86, -2.74);
    const shaftR = new THREE.Mesh(pilShaftGeo, trimStoneMat);
    shaftR.position.set(ax + 0.44, 2.86, -2.74);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.36, 1.18)), trimStoneMat);
    cap.position.set(ax, 5.45, -3.02);
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.32, 0.96)), wetQuayStoneMat);
    corbel.position.set(ax, 5.14, -2.96);
    group.add(pil, pl, plMid, shaftL, shaftR, cap, corbel);
  });

  // 1.5 左侧出口实体（cellar · x = -16.8）：旋转移开的暗砖石阶入口、齿轮链条暗扣与立体石拱券
  const cellarExitGroup = new THREE.Group();
  cellarExitGroup.position.set(-18.6, 0, 0.2);
  // 门洞石拱框 + 密集楔形拱石
  const leftFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.7, 4.6, 0.75)), archStoneMat);
  leftFrameL.position.set(0.2, 2.3, -1.65);
  const leftFrameR = leftFrameL.clone();
  leftFrameR.position.z = 1.65;
  buildVoussoirArch({
    parent: cellarExitGroup,
    x: 0.2,
    y: 4.35,
    z: 0,
    radius: 1.72,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 13,
    blockRadial: 0.44,
    blockDepth: 0.78,
  });
  const leftBackHollow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.5, 5.8, 4.6)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b0f19 }))
  );
  leftBackHollow.position.set(-2.35, 2.7, 0);
  cellarExitGroup.add(leftFrameL, leftFrameR, leftBackHollow);

  // 向酒窖延伸的 8 级凿石阶梯 + 顶部暖黄透光微晕
  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.26, 2.65)), trimStoneMat);
    step.position.set(-0.2 - i * 0.26, 0.14 + i * 0.24, 0);
    cellarExitGroup.add(step);
  }
  const cellarGlow = new THREE.PointLight(0xf6c478, 1.35, 9, 1.7);
  cellarGlow.position.set(-1.3, 3.2, 0);
  cellarExitGroup.add(cellarGlow);

  // 旋转半移开的厚重暗砖石门扉（斜开 34°）
  const pivotStoneDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 4.1, 2.2)), rockWallMat);
  pivotStoneDoor.position.set(0.55, 2.05, -1.35);
  pivotStoneDoor.rotation.y = 0.58;
  // 门扉背面锻铁箍带
  for (const hy of [0.9, 2.05, 3.2]) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.12, 2.24)), wroughtIronMat);
    band.position.set(0.55, hy, -1.35);
    band.rotation.y = 0.58;
    cellarExitGroup.add(band);
  }
  cellarExitGroup.add(pivotStoneDoor);

  // 齿轮链条暗扣机关（大小咬合齿轮 + 垂挂铁链环）
  const gearMain = new THREE.Group();
  gearMain.position.set(0.58, 3.55, 1.48);
  const gearWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 16)), wroughtIronMat);
  gearWheel.rotation.z = Math.PI * 0.5;
  gearMain.add(gearWheel);
  for (let t = 0; t < 10; t++) {
    const a = (t / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.14, 0.16)), wroughtIronMat);
    tooth.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
    tooth.rotation.x = a;
    gearMain.add(tooth);
  }
  const gearSub = new THREE.Group();
  gearSub.position.set(0.58, 2.75, 1.52);
  const gearSubWheel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14)), bronzeGoldMat);
  gearSubWheel.rotation.z = Math.PI * 0.5;
  const gearSubHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.10, 0.20, 10)), wroughtIronMat);
  gearSubHub.rotation.z = Math.PI * 0.5;
  gearSub.add(gearSubWheel, gearSubHub);
  for (let st = 0; st < 8; st++) {
    const sa = (st / 8) * Math.PI * 2;
    const sTooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.09, 0.11)), bronzeGoldMat);
    sTooth.position.set(0, Math.cos(sa) * 0.31, Math.sin(sa) * 0.31);
    sTooth.rotation.x = sa;
    gearSub.add(sTooth);
  }
  const gearBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 1.05, 0.14)), wroughtIronMat);
  gearBracket.position.set(0.45, 3.15, 1.50);
  cellarExitGroup.add(gearMain, gearSub, gearBracket);

  // 垂落粗铁链（9 环）
  for (let c = 0; c < 9; c++) {
    const link = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.028, 6, 12)), wroughtIronMat);
    link.position.set(0.58, 2.4 - c * 0.19, 1.74);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    cellarExitGroup.add(link);
  }
  group.add(cellarExitGroup);

  // 1.6 右侧出口实体（manor_escape_night · x = 16.8）：锈蚀哥特铁栅逃生门 + 蓝白风雪丁达尔体积光柱
  const escapeGateGroup = new THREE.Group();
  escapeGateGroup.position.set(18.6, 0, 0.2);

  // 哥特厚重石门框 + 立体楔形石拱券（Voussoirs）
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 4.9, 0.76)), archStoneMat);
  rFrameL.position.set(-0.2, 2.45, -1.85);
  const rFrameR = rFrameL.clone();
  rFrameR.position.z = 1.85;
  escapeGateGroup.add(rFrameL, rFrameR);
  buildVoussoirArch({
    parent: escapeGateGroup,
    x: -0.2,
    y: 4.65,
    z: 0,
    radius: 1.9,
    scaleY: 1.0,
    rotY: Math.PI * 0.5,
    count: 15,
    blockRadial: 0.46,
    blockDepth: 0.82,
  });

  // 门外冷冽雪夜背景透光面（退置门外 3D 雪松之后，衬托剪影层次）
  const snowNightBackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbce6ff,
    transparent: true,
    opacity: 0.72,
  }));
  const snowBackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.8, 7.4)), snowNightBackMat);
  snowBackPlane.rotation.y = -Math.PI * 0.5;
  snowBackPlane.position.set(2.85, 3.25, 0);
  escapeGateGroup.add(snowBackPlane);

  // 门外透过铁栅可见的 2 棵 3D 体积感夜雪松（H.createStylizedTree · snowPine，彻底废除旧版扁平插片树）
  const outerSnowPines = [];
  [
    { x: 1.58, z: -1.05, scale: 0.56, seed: 31, rotY: 0.45 },
    { x: 1.42, z: 0.92, scale: 0.48, seed: 73, rotY: -0.62 },
  ].forEach(({ x: px, z: pz, scale: sc, seed, rotY }) => {
    const pine = H.createStylizedTree(tracker, {
      style: 'snowPine',
      scale: sc,
      seed,
    });
    pine.group.position.set(px, 0, pz);
    pine.group.rotation.y = rotY;
    escapeGateGroup.add(pine.group);
    outerSnowPines.push(pine);
  });

  // 锈蚀哥特铁栅双扇逃生门（精修哥特涡卷铁花、锻铁合页铰链铆钉与门环锁盒，右扇微启透出逃生缝隙）
  const buildIronGateLeaf = (isOpen) => {
    const leaf = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const bz = -0.76 + i * 0.38;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 4.5, 8)), rustedIronMat);
      bar.position.set(0, 2.25, bz);
      const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.064, 0.28, 6)), rustedIronMat);
      spear.position.set(0, 4.62, bz);
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.012, 6, 12)), bronzeGoldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 4.46, bz);
      leaf.add(bar, spear, collar);
    }
    [0.55, 2.15, 3.85].forEach((hy) => {
      const cross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 1.66)), rustedIronMat);
      cross.position.set(0, hy, 0);
      leaf.add(cross);
    });
    // 哥特锻铁花心圆环 + 上下对称 S 卷铁花 + 锻铁合页与拉手门环
    const ringOrn = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.032, 6, 16)), rustedIronMat);
    ringOrn.rotation.y = Math.PI * 0.5;
    ringOrn.position.set(0, 3.0, 0);
    const ringBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), bronzeGoldMat);
    ringBoss.position.set(0, 3.0, 0);
    leaf.add(ringOrn, ringBoss);
    [-0.46, 0.46].forEach((sz) => {
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 6, 14, Math.PI * 1.35)), rustedIronMat);
      scroll.rotation.set(0, Math.PI * 0.5, sz < 0 ? 0.3 : -2.6);
      scroll.position.set(0, 3.0, sz);
      leaf.add(scroll);
    });
    // 门框铰链铁片与内侧锁盒门环
    const hingeSide = isOpen ? 0.80 : -0.80;
    const lockSide = -hingeSide * 0.88;
    [0.85, 3.55].forEach((hy) => {
      const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.16, 0.24)), wroughtIronMat);
      hinge.position.set(0, hy, hingeSide);
      leaf.add(hinge);
    });
    const lockBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.28, 0.18)), wroughtIronMat);
    lockBox.position.set(0, 1.56, lockSide);
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.016, 6, 14)), bronzeGoldMat);
    pullRing.rotation.y = Math.PI * 0.5;
    pullRing.position.set(-0.07, 1.44, lockSide);
    leaf.add(lockBox, pullRing);
    if (isOpen) leaf.rotation.y = -0.44;
    return leaf;
  };
  const gateLeafA = buildIronGateLeaf(false);
  gateLeafA.position.set(-0.15, 0, -0.88);
  const gateLeafB = buildIronGateLeaf(true);
  gateLeafB.position.set(-0.35, 0, 0.92);
  escapeGateGroup.add(gateLeafA, gateLeafB);

  // 栅缝外斜射进暗道的凛冽蓝白风雪丁达尔体积光柱（双束叠加更有层次）
  const snowShaftMain = H.createVolumetricShaft(tracker, {
    topR: 0.72,
    botR: 2.85,
    height: 11.5,
    color: 0xcbeeff,
    opacity: 0.29,
  });
  snowShaftMain.mesh.position.set(-3.1, 2.5, 0.05);
  snowShaftMain.mesh.rotation.set(0.06, 0, -0.88);
  escapeGateGroup.add(snowShaftMain.mesh);

  const snowShaftSub = H.createVolumetricShaft(tracker, {
    topR: 0.45,
    botR: 1.9,
    height: 9.2,
    color: 0x93c5fd,
    opacity: 0.21,
  });
  snowShaftSub.mesh.position.set(-2.3, 1.85, 0.58);
  snowShaftSub.mesh.rotation.set(-0.12, 0, -0.78);
  escapeGateGroup.add(snowShaftSub.mesh);

  const gateSnowLight = new THREE.PointLight(0xbae6fd, 3.8, 16, 1.45);
  gateSnowLight.position.set(-0.6, 3.1, 0.15);
  escapeGateGroup.add(gateSnowLight);
  group.add(escapeGateGroup);

  // 1.7 通过 H.buildPortalsFromMeta 构建权威双出口与精准返回出生点
  const portalOverrides = {
    cellar: { x: -16.8, z: 0.2, spawnX: -14.6, spawnZ: 0.5, color: 0x93c5fd, radius: 2.2 },
    manor_escape_night: { x: 16.8, z: 0.2, spawnX: 14.6, spawnZ: 0.5, color: 0xbae6fd, radius: 2.2 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // 默认出生点落在西岸平坦石板地坪（y=0），避免落于中央拱桥拱顶陷入桥面 16cm
  spawns.default = [-6.8, 0.4];

  // =========================================================================
  // PASS 2 · 再精细化：钟乳石群、荧光苔藓、幽蓝魔晶簇、6座魔导壁炬、石碑与补给箱
  // =========================================================================

  // 2.1 InstancedMesh：有机车床雕刻滴水钟乳石与石笋（100% 锚定真实拱顶与外角，绝不悬空、绝不刺穿中央桥梁视野）
  const stalGeo = createSculptedStalactiteGeo(THREE, tracker);
  const stalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2c3b54,
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.7, 0.7) } : {}),
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
  }));
  const wetTipMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));

  // 真实两翼高拱顶天花曲面（与 far.js vaultWingL/R: y0=6.35, z0=0.35, rz=5.304, ry=2.584 精确对齐）
  const getWingVaultCeilingY = (z) => {
    const nz = Math.min(0.96, Math.abs(z - 0.35) / 5.304);
    return 6.35 + 2.584 * Math.sqrt(Math.max(0.05, 1 - nz * nz));
  };
  // 真实河口哥特主拱内缘曲线（与 near.js riverMouthArch: cx=0.3, y=-0.25, w=10.4, h=11.2, fw=0.56 对齐）
  const getMouthArchInnerY = (x) => {
    const frac = Math.min(0.96, Math.abs(x - 0.3) / 5.2);
    const u = Math.sqrt(Math.max(0, 1 - frac));
    const ySpring = 6.694;
    const yCtrl = ySpring + 3.612 * 0.62;
    const yApex = 10.306;
    const om = 1 - u;
    return om * om * ySpring + 2 * om * u * yCtrl + u * u * yApex;
  };

  const stalCount = 46;
  const stalInst = new THREE.InstancedMesh(stalGeo, stalMat, stalCount);
  const dummy = new THREE.Object3D();
  const dripTips = [];
  for (let i = 0; i < stalCount; i++) {
    const isStalagmite = i >= 36;
    const sideSign = i % 2 === 0 ? -1 : 1;
    const scR = 0.52 + rng() * 0.72;
    const scH = 0.55 + rng() * 0.85;
    if (isStalagmite) {
      // 严禁任何前景南侧 (z > 0) 孤立竖立黑圆锥刺！石笋仅贴靠极远后壁墙脚 |x| ∈ [14.2, 17.8], z ∈ [-3.06, -2.86]
      const sx = sideSign * (14.2 + rng() * 3.6);
      const sz = -3.06 + rng() * 0.20;
      const smallH = 0.36 + rng() * 0.34;
      dummy.position.set(sx, -0.08, sz);
      dummy.rotation.set(Math.PI + (rng() - 0.5) * 0.06, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
      dummy.scale.set(scR * 0.72, smallH, scR * 0.72);
      dummy.updateMatrix();
      stalInst.setMatrixAt(i, dummy.matrix);
      continue;
    } else {
      // 仅紧贴左右两翼真实石拱天花（|x| ∈ [6.0, 18.2], z ∈ [-3.0, +1.5]），彻底告别中跨高穹下 4m 悬空！
      const sx = sideSign * (6.0 + rng() * 12.2);
      const sz = -3.0 + rng() * 4.5;
      const ceilY = getWingVaultCeilingY(sz);
      dummy.position.set(sx, ceilY + 0.16, sz);
      dummy.rotation.set((rng() - 0.5) * 0.06, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
      if (dripTips.length < 22 && Math.abs(sx) < 16.5) {
        dripTips.push({ x: sx, y: ceilY + 0.16 - 1.52 * scH, z: sz, isOverRiver: false });
      }
    }
    dummy.scale.set(scR, scH, scR);
    dummy.updateMatrix();
    stalInst.setMatrixAt(i, dummy.matrix);
  }
  stalInst.instanceMatrix.needsUpdate = true;
  group.add(stalInst);

  // 高精多节段钙华滴水钟乳（全部严格嵌入真实两翼拱顶或河口主拱内缘，零中跨浮空）
  const tipBeadGeo = tracker.geo(new THREE.SphereGeometry(0.052, 7, 6));
  const featuredDripCoords = [
    // 两翼真实拱顶滴水钟乳
    { x: -15.8, z: -2.45, sc: 0.92, mode: 'wing' },
    { x: -11.4, z: -2.15, sc: 1.02, mode: 'wing' },
    { x: -6.9,  z: -1.85, sc: 0.98, mode: 'wing' },
    { x: 6.9,   z: -1.95, sc: 0.96, mode: 'wing' },
    { x: 11.4,  z: -2.35, sc: 0.98, mode: 'wing' },
    { x: 15.6,  z: -2.05, sc: 0.90, mode: 'wing' },
    // 紧贴河口主拱内缘 (z = -3.85) 的 4 处暗河滴水主钟乳
    { x: -3.2,  z: -3.85, sc: 1.05, mode: 'arch' },
    { x: -1.5,  z: -3.85, sc: 1.08, mode: 'arch' },
    { x: 1.9,   z: -3.85, sc: 1.06, mode: 'arch' },
    { x: 3.6,   z: -3.85, sc: 1.02, mode: 'arch' },
  ];
  featuredDripCoords.forEach(({ x: dx, z: dz, sc, mode }) => {
    const anchorY = mode === 'arch' ? (getMouthArchInnerY(dx) + 0.16) : (getWingVaultCeilingY(dz) + 0.18);
    const fg = new THREE.Group();
    fg.position.set(dx, anchorY, dz);
    const body = new THREE.Mesh(stalGeo, stalMat);
    body.scale.set(0.86 * sc, 1.08 * sc, 0.86 * sc);
    const bead = new THREE.Mesh(tipBeadGeo, wetTipMat);
    bead.position.y = -1.66 * sc;
    bead.scale.set(0.85, 1.45, 0.85);
    fg.add(body, bead);
    group.add(fg);
    dripTips.push({ x: dx, y: anchorY - 1.66 * sc, z: dz, isOverRiver: mode === 'arch' });
  });

  // 暗河 4 处主拱钟乳滴水落点已全面升级为物理水面引擎原生 water.triggerWave(...) 实时法线涟漪（彻底废除硬 RingGeometry 圆环）

  // 2.2 InstancedMesh：桥栏、驳岸水线与后壁砖缝青苔（保留供 near.js 可逆替换，严格避开 4 扇观河窗洞）
  const isInWindowOpening = (wx, wy) => {
    if (wy < 1.2) return false;
    return (
      (wx > -17.3 && wx < -14.2) ||
      (wx > -8.3 && wx < -5.2) ||
      (wx > 5.2 && wx < 8.3) ||
      (wx > 14.2 && wx < 17.3)
    );
  };
  const mossGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22996e,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.52,
    roughness: 0.36,
    metalness: 0.12,
  }));
  const mossCount = 210;
  const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, mossCount);
  const mCol = new THREE.Color();
  for (let i = 0; i < mossCount; i++) {
    let mx, my, mz;
    let isSeamMoss = false;
    if (i < 42) {
      const t = (i % 21) / 20;
      mx = -3.8 + t * 8.2 + (rng() - 0.5) * 0.22;
      const archY = Math.sin(t * Math.PI) * bridgeArchH + bridgeY;
      my = archY + 0.12 + rng() * 0.45;
      mz = (i < 21 ? -1.48 : 1.88) + (rng() - 0.5) * 0.14;
    } else if (i < 102) {
      const west = i < 72;
      mx = west ? (-4.32 + (rng() - 0.5) * 0.26) : (4.92 + (rng() - 0.5) * 0.26);
      my = -1.08 + rng() * 1.15;
      mz = -7.2 + rng() * 11.8;
    } else {
      isSeamMoss = true;
      const onLeft = i % 2 === 0;
      mx = onLeft ? (-17.8 + rng() * 12.6) : (5.8 + rng() * 12.2);
      const seamRow = Math.floor(rng() * 5);
      my = seamRow === 0 ? (0.04 + rng() * 0.14) : (0.55 + seamRow * 0.92 + (rng() - 0.5) * 0.18);
      if (isInWindowOpening(mx, my)) my = 0.22 + rng() * 0.72;
      mz = seamRow === 0 ? (-2.55 + (rng() - 0.5) * 0.3) : (-3.04 + (rng() - 0.5) * 0.12);
    }
    dummy.position.set(mx, my, mz);
    dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    const ms = isSeamMoss ? (0.48 + rng() * 0.95) : (0.62 + rng() * 1.18);
    dummy.scale.set(ms * (isSeamMoss ? 1.85 : 1.3), ms * 0.56, ms * 0.85);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
    if (isSeamMoss) {
      mCol.setHex(rng() > 0.35 ? 0x1e6f4c : 0x2dd4bf);
    } else {
      mCol.setHex(rng() > 0.48 ? 0x38bdf8 : 0x16a34a);
    }
    mossInst.setColorAt(i, mCol);
  }
  mossInst.instanceMatrix.needsUpdate = true;
  if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
  group.add(mossInst);

  // 后壁竖向渗水湿亮痕（严格落于实心石墙跨段或窗台下方，绝不悬空穿过 4 扇哥特窗洞！）
  const seepageMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x14263d,
    roughness: 0.08,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.50,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  [
    { x: -19.1, h: 3.6, w: 0.46 },
    { x: -12.35, h: 3.8, w: 0.52 },
    { x: 11.75, h: 3.5, w: 0.48 },
    { x: 19.1, h: 3.4, w: 0.44 },
    // 观河透窗窗台下方实心石勒脚渗水痕（严控高度 y <= 1.15 < yBot）
    { x: -6.75, h: 0.98, w: 0.56 },
    { x: 6.75, h: 0.98, w: 0.56 },
  ].forEach(({ x: sx, h: streakH, w: streakW }) => {
    const streak = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(streakW, streakH)), seepageMat);
    streak.position.set(sx, streakH * 0.5 + 0.12, -3.11);
    group.add(streak);
  });

  // 2.3 岩壁与驳岸水线镶嵌的清透冰蓝魔晶簇（全面清零与石碑、扶壁柱、符文壁灯、护舷木桩及石阶的全部穿模！）
  const crystalSpecs = [
    [-16.85, -0.04, -2.88, 0.70, 0x38bdf8, 0x0284c7, 0.10, 0.14],
    [-15.10, -0.04, -2.88, 0.66, 0x62ccf8, 0x0284c7, 0.08, -0.10],
    [-7.35,  -0.04, -2.88, 0.68, 0x38bdf8, 0x0369a1, 0.12, 0.14],
    // 暗河西岸与东岸开阔水线岩礁魔晶簇（100% 避离 westJetty、eastHeroFenders x=4.54、近桥石阶 x∈[4.02,4.86] 与西岸南石阶！）
    [-3.95, -1.18, -6.15, 0.88, 0x5cd2f9, 0x0284c7, 0.16, -0.26],
    [-3.88, -1.16, -7.85, 0.98, 0x67d8fb, 0x0284c7, 0.18, -0.32],
    [3.42,  -1.16, -7.40, 1.02, 0x5cd2f9, 0x0369a1, 0.20, 0.34],
    [3.12,  -1.18, -4.75, 0.86, 0x5cd2f9, 0x0284c7, 0.18, 0.28],
    [3.05,  -1.16, -3.15, 0.78, 0x38bdf8, 0x0284c7, 0.14, 0.28],
    [7.20,  -0.04, -2.88, 0.68, 0x62ccf8, 0x0284c7, 0.08, -0.14],
    [11.85,  3.72, -3.06, 0.64, 0x5cd2f9, 0x0284c7, 0.70, -0.16],
    [14.72, -0.04, -2.88, 0.66, 0x38bdf8, 0x0369a1, 0.10, 0.12],
    [16.35, -0.04, -2.88, 0.68, 0x86d9fc, 0x0284c7, 0.08, -0.16],
    // 前景南侧水线与远墙外缘晶簇（完全避让西岸南码头石阶与东岸 eastJetty！）
    [-13.8, -0.06, 3.45,  0.76, 0x38bdf8, 0x0284c7, -0.14, 0.10],
    [-2.75, -1.18, 4.35,  0.86, 0x5cd2f9, 0x0369a1, -0.14, -0.22],
    [3.92,  -1.18, 6.35,  0.86, 0x38bdf8, 0x0284c7, -0.14, 0.22],
    [13.6,  -0.06, 3.45,  0.76, 0x62ccf8, 0x0284c7, -0.12, -0.14],
    // 河中洞深大晶簇
    [1.85,  -1.14, -9.55, 1.28, 0x5cd2f9, 0x0284c7, 0.10, 0.0],
  ];
  const crystals = [];
  crystalSpecs.forEach(([cx, cy, cz, sc, col, em, rx, rz], idx) => {
    const cr = H.createCrystalCluster(tracker, { scale: sc, color: col, emissive: em });
    cr.group.position.set(cx, cy, cz);
    cr.group.rotation.set(rx, idx * 0.9, rz);

    // 外科手术清除白色撕裂穿帮片：移除内部 AdditiveBlending 亮白内芯与大白圆光斑，外晶改实体高光泽清漆材质防透明自相交！
    for (let ci = cr.group.children.length - 1; ci >= 0; ci--) {
      const ch = cr.group.children[ci];
      if (!ch) continue;
      if (ch.isSprite) {
        cr.group.remove(ch);
        continue;
      }
      if (ch.isMesh && ch.material && ch.material.blending === THREE.AdditiveBlending) {
        cr.group.remove(ch);
      }
    }
    if (cr.mat) {
      cr.mat.transparent = false;
      cr.mat.opacity = 1.0;
      cr.mat.depthWrite = true;
      cr.mat.roughness = 0.16;
      cr.mat.metalness = 0.16;
      cr.mat.clearcoat = 0.92;
      cr.mat.clearcoatRoughness = 0.10;
      cr.mat.emissiveIntensity = 0.42;
      cr.mat.needsUpdate = true;
    }

    group.add(cr.group);
    crystals.push({ mat: cr.mat, phase: idx * 0.73 });
  });

  // 2.4 6 座冷蓝魔导壁炬（沿柱位对称安装：x = ±13.5, ±9.0 紧贴扶壁柱前脸 z=-2.44 且压低至避开上方垂旗与柱面藤蔓；桥畔 ±3.5 入水立柱）
  const torchXs = [-13.5, -9.0, -3.5, 3.5, 9.0, 13.5];
  const torches = [];
  const glowDiscShared = worldTex.glowDisc();
  // 一体连续冷青石八棱灯柱专用材质（哑光哥特凿石质感，彻底消除塑料反光与双色硬截断）
  const bridgeTorchPillarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c90aa,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.032 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    roughness: 0.84,
    metalness: 0.06,
  }));

  torchXs.forEach((tx, idx) => {
    const tg = new THREE.Group();
    const isBridgeSide = Math.abs(tx) < 4.0;
    const tz = isBridgeSide ? -2.35 : -2.44;
    const tyOff = isBridgeSide ? 0 : -0.44;
    tg.position.set(tx, tyOff, tz);
    tg.userData.flameBaseY = 2.86 + tyOff;

    if (isBridgeSide) {
      // 暗河段立柱灯座：实心入水石基直插河床 (y = -2.32) + 一体连续八棱雕石柱身 + 香槟金雕花束环（零悬空零硬截断）
      const underwaterPier = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.40, 2.38, 8)), darkRockMat);
      underwaterPier.position.set(0, -1.16, 0);
      const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.35, 0.38, 8)), bridgeTorchPillarMat);
      basePlinth.position.set(0, 0.16, 0);
      const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.028, 8, 18)), bronzeGoldMat);
      baseRing.rotation.x = Math.PI * 0.5;
      baseRing.position.set(0, 0.35, 0);
      const pillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 2.15, 8)), bridgeTorchPillarMat);
      pillar.position.set(0, 1.42, 0);
      const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.218, 0.024, 8, 16)), bronzeGoldMat);
      midCollar.rotation.x = Math.PI * 0.5;
      midCollar.position.set(0, 1.38, 0);
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.042, 8, 16)), bronzeGoldMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 2.46, 0);
      tg.add(underwaterPier, basePlinth, baseRing, pillar, midCollar, collar);
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2;
        const cScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 12, Math.PI * 1.25)), wroughtIronMat);
        cScroll.position.set(Math.cos(ca) * 0.24, 2.40, Math.sin(ca) * 0.24);
        cScroll.rotation.y = -ca;
        tg.add(cScroll);
      }
    } else {
      // 哥特锻铁壁挂火把架：尖顶盾形铆钉背板 + S形锻铁卷草悬臂 + 斜撑 + 底部锥饰
      const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.88, 0.1)), wroughtIronMat);
      plate.position.set(0, 2.52, -0.18);
      const plateTopTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.34, 4)), wroughtIronMat);
      plateTopTip.rotation.y = Math.PI * 0.25;
      plateTopTip.position.set(0, 3.12, -0.18);
      const plateBotTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.28, 4)), wroughtIronMat);
      plateBotTip.rotation.set(Math.PI, Math.PI * 0.25, 0);
      plateBotTip.position.set(0, 1.94, -0.18);
      const emblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), bronzeGoldMat);
      emblem.position.set(0, 2.74, -0.11);
      // 4 颗背板锻铁铆钉
      [[-0.15, 2.86], [0.15, 2.86], [-0.15, 2.18], [0.15, 2.18]].forEach(([rx, ry]) => {
        const rv = new THREE.Mesh(ringBoltGeo, bronzeGoldMat);
        rv.position.set(rx, ry, -0.12);
        tg.add(rv);
      });
      // S 形弧线悬臂主杆 + 下方涡卷斜撑 + 底部垂坠锥尖
      const bracketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.12, -0.14),
        new THREE.Vector3(0, 2.28, 0.04),
        new THREE.Vector3(0, 2.48, 0.16),
        new THREE.Vector3(0, 2.54, 0.22),
      ]);
      const armCurve = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bracketCurve, 14, 0.036, 6, false)), wroughtIronMat);
      const brace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.56, 6)), wroughtIronMat);
      brace.rotation.x = Math.PI * 0.34;
      brace.position.set(0, 2.34, 0.04);
      const vineScrollA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 6, 14, Math.PI * 1.45)), wroughtIronMat);
      vineScrollA.rotation.y = Math.PI * 0.5;
      vineScrollA.position.set(0, 2.24, -0.01);
      const vineScrollB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI * 1.35)), wroughtIronMat);
      vineScrollB.rotation.set(0, Math.PI * 0.5, Math.PI);
      vineScrollB.position.set(0, 2.42, 0.12);
      const pendant = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.22, 6)), wroughtIronMat);
      pendant.rotation.x = Math.PI;
      pendant.position.set(0, 2.42, 0.22);
      tg.add(plate, plateTopTip, plateBotTip, emblem, armCurve, brace, vineScrollA, vineScrollB, pendant);
    }

    // 冰蓝晶碗 + 铜金双箍 + 6 爪立体锻铁护笼（Wrought-Iron Flame Cage）
    const bowlMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const bowlZ = isBridgeSide ? 0 : 0.22;
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.12, 0.24, 6)), bowlMat);
    bowl.position.set(0, 2.66, bowlZ);
    const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.028, 6, 12)), bronzeGoldMat);
    bowlRim.rotation.x = Math.PI * 0.5;
    bowlRim.position.set(0, 2.77, bowlZ);
    const cageUpperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.3, 0.022, 6, 14)), wroughtIronMat);
    cageUpperRing.rotation.x = Math.PI * 0.5;
    cageUpperRing.position.set(0, 2.94, bowlZ);
    tg.add(bowl, bowlRim, cageUpperRing);
    for (let cg = 0; cg < 6; cg++) {
      const ca = (cg / 6) * Math.PI * 2;
      const ribBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 5)), wroughtIronMat);
      ribBar.position.set(Math.cos(ca) * 0.25, 2.76, bowlZ + Math.sin(ca) * 0.25);
      ribBar.rotation.set(Math.sin(ca) * 0.28, 0, -Math.cos(ca) * 0.28);
      tg.add(ribBar);
    }

    // 三层冷青魔导火焰锥（外蓝、中青、内白）
    const fz = isBridgeSide ? 0 : 0.22;
    const outerMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0284c7, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const midMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x67e8f9, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe0f7ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const flameOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.92, 8)), outerMat);
    flameOuter.position.set(0, 3.16, fz);
    const flameMid = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.72, 7)), midMat);
    flameMid.position.set(0, 3.08, fz);
    const flameCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.44, 6)), coreMat);
    flameCore.position.set(0, 2.96, fz);

    // 火焰克制柔光光晕 Sprite（严格控制 scale <= 1.0，柔和冷辉不过曝）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscShared,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 3.08, fz);
    halo.scale.set(0.76, 0.76, 1);

    // 仅 3 盏核心壁炬挂真实 PointLight（idx=1,3,4，联合河灯与双门总计 PointLight <= 6）；全部 6 盏经 userData.torchLevel 与 near.js 精准联动
    tg.userData.isSecretTorch = true;
    tg.userData.torchLevel = 0.14;
    const hasKeyLight = idx === 1 || idx === 3 || idx === 4;
    let light = null;
    if (hasKeyLight) {
      light = new THREE.PointLight(0x38bdf8, 0.45, 17.5, 1.5);
      light.position.set(0, 3.15, fz + 0.45);
      tg.add(flameOuter, flameMid, flameCore, halo, light);
    } else {
      tg.add(flameOuter, flameMid, flameCore, halo);
    }
    group.add(tg);

    torches.push({
      idx,
      group: tg,
      x: tx,
      y: 2.88 + tyOff,
      z: tz + fz,
      lit: false,
      level: 0.14,
      targetLevel: 0.14,
      amp: 0.14,
      burst: 0,
      bowlMat,
      flameOuter,
      flameMid,
      flameCore,
      halo,
      haloMat,
      light,
    });
  });

  // 2.5 初代公爵逃生密文碑壁（R4 P1-1/P1-2/P1-3：墙跨居中避开右柱横梁 + 暗青灰砌石双级底座 + 14道3D哥特凹槽雪瓷石柱 + 对称提亮雪瓷尖塔冠）
  const steleTex = createSteleTextures(THREE, tracker, H);
  const steleGroup = new THREE.Group();
  steleGroup.name = 'secret_founder_gothic_stele';
  // 精准居中于 x=-13.5 与 x=-9.0 两根主扶壁柱跨内，使右小尖塔 (x=-9.90) 距右柱横箍 (x=-9.52) 留足 >= 0.21m 净空，彻底消除右顶横穿黑梁！
  steleGroup.position.set(-11.08, 0, -2.92);

  // 冷灰雕石 PBR 材质（高对比度哥特石材漫反射+凹凸+法线，哑光石面拒绝塑料感）
  const carvedSteleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea3be,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.042 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    emissive: new THREE.Color(0x0d1b30),
    emissiveIntensity: 0.14,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const carvedSteleDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x647892,
    map: bridgeStoneMap || archStoneMap,
    ...(bridgeStoneBump ? { bumpMap: bridgeStoneBump, bumpScale: 0.046 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    emissive: new THREE.Color(0x091424),
    emissiveIntensity: 0.11,
    roughness: 0.88,
    metalness: 0.05,
  }));
  // R4 P1-3 精修：雪瓷冷灰蓝 14 道凹槽哥特石柱材质（柔和收敛自发光融入暗窟石影，配中段鎏金束环）
  const flutedColTex = createPorcelainFlutedColumnTextures(THREE, tracker, { flutes: 14, seed: 6311 });
  const porcelainFlutedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd9ea,
    ...(flutedColTex.map ? { map: flutedColTex.map } : {}),
    ...(flutedColTex.bumpMap ? { bumpMap: flutedColTex.bumpMap, bumpScale: 0.048 } : {}),
    emissive: new THREE.Color(0x132640),
    emissiveIntensity: 0.07,
    roughness: 0.82,
    metalness: 0.05,
  }));

  // 1) R4 P1-2：规整暗青灰条石双级基座（严格收齐于柱脚正下 z ∈ [-3.30, -2.50]，彻底清除左白柱脚下孤立突出的灰紫光滑矩形薄片！）
  const steleSubBaseMats = makeWorldScaledQuayBoxMats(2.86, 0.22, 0.84, {
    color: 0x5d718b,
    topColor: 0x677c96,
    roughness: 0.88,
    bumpScale: 0.068,
    normalScale: 0.96,
  });
  const steleMidBaseMats = makeWorldScaledQuayBoxMats(2.64, 0.26, 0.72, {
    color: 0x6b809a,
    topColor: 0x768ba6,
    roughness: 0.87,
    bumpScale: 0.064,
    normalScale: 0.92,
  });
  const steleSubBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.22, 0.84)), steleSubBaseMats);
  steleSubBase.position.set(0, 0.11, 0.02);
  steleSubBase.receiveShadow = true;
  const steleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.26, 0.72)), steleMidBaseMats);
  steleBase.position.set(0, 0.35, 0.04);
  steleBase.receiveShadow = true;
  const baseGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.045, 0.66)), brushedGoldMat);
  baseGoldTrim.position.set(0, 0.495, 0.05);

  // 2) 哥特尖拱外石框 + 立体凹龛碑身（ExtrudeGeometry 带圆角倒角）
  const steleOuterShape = new THREE.Shape();
  steleOuterShape.moveTo(-1.26, 0.48);
  steleOuterShape.lineTo(1.26, 0.48);
  steleOuterShape.lineTo(1.26, 3.36);
  steleOuterShape.quadraticCurveTo(1.24, 4.18, 0.0, 4.68);
  steleOuterShape.quadraticCurveTo(-1.24, 4.18, -1.26, 3.36);
  steleOuterShape.closePath();

  const steleBackGeo = tracker.geo(new THREE.ExtrudeGeometry(steleOuterShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  // 严格把背板前表面（含 0.04 bevel）收在 z = +0.11，确保碑面 z = +0.145 清晰前置零 Z-fighting 且深凹于哥特石框内！
  steleBackGeo.translate(0, 0, -0.27);
  const steleBody = new THREE.Mesh(steleBackGeo, carvedSteleDarkMat);

  // 外围凸起哥特石框（中空挖洞形成真实 15cm 碑龛纵深！）
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-1.26, 0.48);
  frameShape.lineTo(1.26, 0.48);
  frameShape.lineTo(1.26, 3.36);
  frameShape.quadraticCurveTo(1.24, 4.18, 0.0, 4.68);
  frameShape.quadraticCurveTo(-1.24, 4.18, -1.26, 3.36);
  frameShape.closePath();
  const nicheHole = new THREE.Path();
  nicheHole.moveTo(-1.02, 0.66);
  nicheHole.lineTo(1.02, 0.66);
  nicheHole.lineTo(1.02, 3.32);
  nicheHole.quadraticCurveTo(1.00, 3.92, 0.0, 4.30);
  nicheHole.quadraticCurveTo(-1.00, 3.92, -1.02, 3.32);
  nicheHole.closePath();
  frameShape.holes.push(nicheHole);
  const steleFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  steleFrameGeo.translate(0, 0, 0.12);
  const steleGothicFrame = new THREE.Mesh(steleFrameGeo, carvedSteleStoneMat);

  // 3) R4 P1-1 & P1-3 精修：对称雪瓷冷灰石材柱头/小尖塔基座（柔和收敛自发光）+ 14 道 3D 哥特凹槽柱身 + 中腰鎏金束环
  const steleFinialStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d3e6,
    ...(flutedColTex.bumpMap ? { bumpMap: flutedColTex.bumpMap, bumpScale: 0.018 } : {}),
    ...(archStoneNorm ? { normalMap: archStoneNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    emissive: new THREE.Color(0x182f4f),
    emissiveIntensity: 0.09,
    roughness: 0.80,
    metalness: 0.05,
  }));
  const steleApexGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x22a6e0),
    emissiveIntensity: 0.44,
    roughness: 0.26,
    metalness: 0.08,
  }));
  const flutedColGeo = createFlutedGothicColumnGeo(THREE, tracker, {
    rTop: 0.112,
    rBot: 0.126,
    height: 2.66,
    flutes: 14,
    fluteDepth: 0.135,
  });
  const colPlinthMat = makePierAshlarMat(0.45, 0.35, {
    color: 0x7388a3,
    roughness: 0.86,
    bumpScale: 0.055,
    normalScale: 0.85,
  });

  [-1.18, 1.18].forEach((px) => {
    // 雕刻方形柱础 + 双道古典阿提卡柱脚环脚（带柱础暗角层次，自然接地）
    const colBaseBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.12, 0.30)), colPlinthMat);
    colBaseBlock.position.set(px, 0.56, 0.22);
    const colBaseTorusLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.136, 0.024, 8, 18)), steleFinialStoneMat);
    colBaseTorusLow.rotation.x = Math.PI * 0.5;
    colBaseTorusLow.position.set(px, 0.635, 0.22);
    const colBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.016, 8, 18)), brushedGoldMat);
    colBaseRing.rotation.x = Math.PI * 0.5;
    colBaseRing.position.set(px, 0.675, 0.22);
    // 14 道 3D 雕刻哥特凹槽雪瓷石柱身（y: 0.68..3.34）+ 中腰鎏金装饰束环
    const colShaft = new THREE.Mesh(flutedColGeo, porcelainFlutedMat);
    colShaft.name = px < 0 ? 'secret_stele_fluted_col_L' : 'secret_stele_fluted_col_R';
    colShaft.position.set(px, 2.01, 0.22);
    const colMidBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.123, 0.013, 8, 18)), brushedGoldMat);
    colMidBelt.rotation.x = Math.PI * 0.5;
    colMidBelt.position.set(px, 2.01, 0.22);
    steleGroup.add(colMidBelt);
    // 提亮雪瓷冷灰雕刻柱头 + 方形冠板 + 对称八棱雪瓷小尖塔（与深色石壁清晰分离，绝不“浮空亮珠”！）
    const colRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.126, 0.020, 8, 18)), brushedGoldMat);
    colRing.rotation.x = Math.PI * 0.5;
    colRing.position.set(px, 3.33, 0.22);
    const colCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.168, 0.116, 0.20, 8)), steleFinialStoneMat);
    colCap.position.set(px, 3.44, 0.22);
    const colAbacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.065, 0.32)), steleFinialStoneMat);
    colAbacus.position.set(px, 3.56, 0.22);
    const pinBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.136, 0.016, 8, 16)), brushedGoldMat);
    pinBaseRing.rotation.x = Math.PI * 0.5;
    pinBaseRing.position.set(px, 3.60, 0.22);
    const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.132, 0.46, 8)), steleFinialStoneMat);
    pinnacle.name = px < 0 ? 'secret_stele_pinnacle_L' : 'secret_stele_pinnacle_R';
    pinnacle.position.set(px, 3.83, 0.22);
    // 稳固嵌于明亮雪瓷小尖塔顶的香槟金托环 + 克制冰晶青顶珠（严格对称稳固衔接！）
    const pinSeat = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.012, 7, 14)), brushedGoldMat);
    pinSeat.rotation.x = Math.PI * 0.5;
    pinSeat.position.set(px, 4.045, 0.22);
    const pinFinial = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.044, 0)), steleApexGemMat);
    pinFinial.scale.set(0.92, 1.20, 0.92);
    pinFinial.position.set(px, 4.075, 0.22);
    steleGroup.add(
      colBaseBlock, colBaseTorusLow, colBaseRing, colShaft,
      colRing, colCap, colAbacus, pinBaseRing, pinnacle, pinSeat, pinFinial
    );
  });

  // 彻底替换原浮空低模菱形块 crestCrown：严丝合缝嵌入拱顶石槽 (y = 4.54..4.78) 的哥特雕刻石质尖顶 + 香槟金托座 + 冰晶青微光宝石
  const crestCrown = new THREE.Group();
  crestCrown.name = 'secret_stele_gothic_carved_finial';
  crestCrown.position.set(0, 4.54, 0.14);

  // 1) 嵌入拱顶石槽的宽厚哥特石质承座（向下咬合尖拱外框 y=4.68 达 14cm，绝不浮空！）
  const saddleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.24, 0.34)), carvedSteleStoneMat);
  saddleBase.position.y = 0.10;
  const saddleStep = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.205, 0.12, 8)), carvedSteleStoneMat);
  saddleStep.position.y = 0.25;
  // 2) 雪瓷白/冷青灰 12 边雕刻哥特石质尖顶（LatheGeometry 古典十字花蕾尖塔造型）
  const spireProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.130, 0.06),
    new THREE.Vector2(0.095, 0.12),
    new THREE.Vector2(0.118, 0.20),
    new THREE.Vector2(0.088, 0.30),
    new THREE.Vector2(0.052, 0.42),
    new THREE.Vector2(0.022, 0.52),
    new THREE.Vector2(0.002, 0.58),
  ];
  const carvedSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spireProfile, 12)), steleFinialStoneMat);
  carvedSpire.position.y = 0.29;
  // 3) 哑光香槟金双层托环 + 正前镶嵌菱形托座 + 冰晶青微光宝石
  const goldCollarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.018, 8, 20)), brushedGoldMat);
  goldCollarLow.rotation.x = Math.PI * 0.5;
  goldCollarLow.position.y = 0.31;
  const goldCollarMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.106, 0.015, 8, 18)), brushedGoldMat);
  goldCollarMid.rotation.x = Math.PI * 0.5;
  goldCollarMid.position.y = 0.48;
  const gemBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.014, 8, 18)), brushedGoldMat);
  gemBezel.position.set(0, 0.42, 0.11);
  const apexIceGem = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.066, 0)), steleApexGemMat);
  apexIceGem.scale.set(0.92, 1.22, 0.72);
  apexIceGem.position.set(0, 0.42, 0.115);
  crestCrown.add(saddleBase, saddleStep, carvedSpire, goldCollarLow, goldCollarMid, gemBezel, apexIceGem);

  // 4) 高清 1024x1536 古典石刻暗河图腾碑面（精准裁合哥特尖拱凹龛形状 + 重映射 [0..1] UV，零穿帮零 Z-fighting！）
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    ...(steleTex.bumpMap ? { bumpMap: steleTex.bumpMap, bumpScale: 0.028 } : {}),
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x9ce0ff),
    emissiveIntensity: 0.44,
    roughness: 0.58,
    metalness: 0.14,
  }));
  const faceShape = new THREE.Shape();
  faceShape.moveTo(-1.05, 0.65);
  faceShape.lineTo(1.05, 0.65);
  faceShape.lineTo(1.05, 3.33);
  faceShape.quadraticCurveTo(1.03, 3.94, 0.0, 4.32);
  faceShape.quadraticCurveTo(-1.03, 3.94, -1.05, 3.33);
  faceShape.closePath();
  const steleFaceGeo = tracker.geo(new THREE.ShapeGeometry(faceShape, 20));
  const sfPos = steleFaceGeo.attributes.position;
  const sfUv = steleFaceGeo.attributes.uv;
  for (let i = 0; i < sfPos.count; i++) {
    sfUv.setXY(i, (sfPos.getX(i) + 1.05) / 2.10, (sfPos.getY(i) - 0.65) / 3.67);
  }
  sfUv.needsUpdate = true;
  const steleFace = new THREE.Mesh(steleFaceGeo, steleFaceMat);
  steleFace.name = 'secret_founder_stele_face';
  steleFace.position.set(0, 0, 0.145);
  steleFace.userData.texWidth = steleTex.width || 1024;
  steleFace.userData.texHeight = steleTex.height || 1536;

  // 石碑拓印时的蓝金寒冰流光扫描 GLSL 贴层
  const steleScanMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: -1.0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (uProgress < 0.0 || uProgress > 1.3) discard;
        float band = exp(-pow((1.0 - vUv.y - uProgress) * 9.0, 2.0));
        float frost = 0.65 + 0.35 * sin(vUv.x * 32.0 + uTime * 7.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        vec3 col = mix(vec3(0.45, 0.84, 1.0), vec3(1.0, 0.88, 0.55), band);
        float alpha = band * frost * edge * (1.0 - smoothstep(0.95, 1.3, uProgress)) * 0.78;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const steleScanOverlay = new THREE.Mesh(steleFaceGeo, steleScanMat);
  steleScanOverlay.position.set(0, 0, 0.158);

  steleGroup.add(steleSubBase, steleBase, baseGoldTrim, steleBody, steleGothicFrame, crestCrown, steleFace, steleScanOverlay);
  group.add(steleGroup);

  // 2.6 应急逃生行囊箱区（东移至 x: 10.58, z: -2.24，左侧清晰避离 9.0 扶壁柱、右侧与界碑拉开 >= 0.16m 净距！重铸 3A 拱顶拼板包铁补给箱）
  const supplyGroup = new THREE.Group();
  supplyGroup.name = 'secret_emergency_supply_group';
  supplyGroup.position.set(10.58, 0, -2.24);

  // 4 只倒角厚木箱脚 + 拼板浮雕橡木箱体 + 8 处锻铁包角铆钉 + 双侧锻铁提环 + 锁牌搭扣
  const chestW = 1.36;
  const chestH = 0.60;
  const chestD = 0.76;
  const chestFootGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.055, 0.14));
  [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]].forEach(([fx, fz]) => {
    const cf = new THREE.Mesh(chestFootGeo, darkOakMat);
    cf.position.set(fx, 0.0275, fz);
    supplyGroup.add(cf);
  });
  const chestBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(chestW, chestH, chestD)), darkOakMat);
  chestBox.position.set(0, 0.05 + chestH * 0.5, 0);
  chestBox.receiveShadow = true;
  // 四面水平拼板浮雕木条 + 四角竖向加厚边框立柱
  const cSlatFBGeo = tracker.geo(new THREE.BoxGeometry(chestW - 0.12, 0.155, 0.024));
  const cSlatLRGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.155, chestD - 0.12));
  [0.16, 0.35, 0.54].forEach((sy, sIdx) => {
    const sMat = sIdx === 1 ? skiffTrimMat : darkOakMat;
    [-chestD * 0.5 - 0.008, chestD * 0.5 + 0.008].forEach((sz) => {
      const sl = new THREE.Mesh(cSlatFBGeo, sMat);
      sl.position.set(0, sy, sz);
      supplyGroup.add(sl);
    });
    [-chestW * 0.5 - 0.008, chestW * 0.5 + 0.008].forEach((sx) => {
      const sl = new THREE.Mesh(cSlatLRGeo, sMat);
      sl.position.set(sx, sy, 0);
      supplyGroup.add(sl);
    });
  });
  // 三道锻铁青铜竖箍 + 四角包铁角码与 16 枚古铜铆钉 + 两侧铁提环
  const cRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 5));
  for (const bx of [-0.64, 0, 0.64]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, chestH + 0.02, chestD + 0.045)), wroughtIronMat);
    strap.position.set(bx, 0.35, 0);
    supplyGroup.add(strap);
    [0.16, 0.52].forEach((ry) => {
      const rv = new THREE.Mesh(cRivetGeo, bronzeGoldMat);
      rv.position.set(bx, ry, chestD * 0.5 + 0.028);
      supplyGroup.add(rv);
    });
  }
  [0.09, 0.61].forEach((cy) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const brX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.065, 0.020)), bronzeGoldMat);
      brX.position.set(sx * (chestW * 0.5 - 0.05), cy, sz * (chestD * 0.5 + 0.022));
      const brZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.065, 0.14)), bronzeGoldMat);
      brZ.position.set(sx * (chestW * 0.5 + 0.022), cy, sz * (chestD * 0.5 - 0.05));
      supplyGroup.add(brX, brZ);
    });
  });
  [-1, 1].forEach((sx) => {
    const hPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.07, 0.16)), wroughtIronMat);
    hPlate.position.set(sx * (chestW * 0.5 + 0.024), 0.38, 0);
    const hRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.012, 6, 14)), bronzeGoldMat);
    hRing.rotation.y = Math.PI * 0.5;
    hRing.position.set(sx * (chestW * 0.5 + 0.036), 0.32, 0);
    supplyGroup.add(hPlate, hRing);
  });
  // 正面雕花古铜护锁牌 + 折页搭扣与锁环
  const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.22, 0.036)), wroughtIronMat);
  lockPlate.position.set(0, 0.54, chestD * 0.5 + 0.025);
  const lockHasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.16, 0.034)), bronzeGoldMat);
  lockHasp.position.set(0, 0.58, chestD * 0.5 + 0.044);
  const lockRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 12)), bronzeGoldMat);
  lockRing.position.set(0, 0.49, chestD * 0.5 + 0.052);
  supplyGroup.add(lockPlate, lockHasp, lockRing);

  // 可平滑掀开的拱形弧顶箱盖（ExtrudeGeometry 拱腹造型 + 3 道弧形铜铁加强筋，铰链支点位于后上沿，100% 保留掀盖动画）
  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.65, -chestD * 0.5);
  const lidArchShape = new THREE.Shape();
  const halfD = chestD * 0.52;
  lidArchShape.moveTo(-halfD, 0);
  lidArchShape.lineTo(halfD, 0);
  lidArchShape.lineTo(halfD, 0.065);
  lidArchShape.quadraticCurveTo(halfD * 0.72, 0.24, 0, 0.26);
  lidArchShape.quadraticCurveTo(-halfD * 0.72, 0.24, -halfD, 0.065);
  lidArchShape.closePath();
  const lidGeo = tracker.geo(new THREE.ExtrudeGeometry(lidArchShape, {
    depth: chestW + 0.04,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  lidGeo.rotateY(Math.PI * 0.5);
  lidGeo.translate(-(chestW + 0.04) * 0.5, 0, chestD * 0.5);
  const lidBody = new THREE.Mesh(lidGeo, darkOakMat);
  chestLidPivot.add(lidBody);

  const lidRibGeo = tracker.geo(new THREE.ExtrudeGeometry(lidArchShape, {
    depth: 0.065,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  lidRibGeo.rotateY(Math.PI * 0.5);
  lidRibGeo.translate(-0.0325, 0, chestD * 0.5);
  [-0.64, 0, 0.64].forEach((rx) => {
    const rib = new THREE.Mesh(lidRibGeo, rx === 0 ? bronzeGoldMat : wroughtIronMat);
    rib.position.x = rx;
    rib.scale.set(1.0, 1.06, 1.045);
    chestLidPivot.add(rib);
  });

  // 箱内精致陈列物（柔软波浪褶皱折叠羊毛披风 + 束口银币袋 + 封蜡密信 + 悬浮冰晶核）
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.88 }));
  const cloakGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.11, 0.48, 12, 2, 10));
  const clkP = cloakGeo.attributes.position;
  for (let vi = 0; vi < clkP.count; vi++) {
    const vx = clkP.getX(vi);
    const vy = clkP.getY(vi);
    const vz = clkP.getZ(vi);
    const fold = Math.sin(vx * 16.0 + vz * 8.0) * 0.014 + Math.cos(vz * 18.0) * 0.009;
    clkP.setY(vi, vy + fold);
  }
  clkP.needsUpdate = true;
  cloakGeo.computeVertexNormals();
  const woolCloak = new THREE.Mesh(cloakGeo, velvetMat);
  woolCloak.position.set(-0.30, 0.61, 0.02);
  const cloakClasp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 14)), bronzeGoldMat);
  cloakClasp.rotation.x = Math.PI * 0.5;
  cloakClasp.position.set(-0.18, 0.68, 0.06);

  const pouchGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.01),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.11, 0.16),
    new THREE.Vector2(0.058, 0.21),
    new THREE.Vector2(0.082, 0.255),
    new THREE.Vector2(0.002, 0.23),
  ], 14));
  const coinPouch = new THREE.Mesh(pouchGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb4863c, roughness: 0.66 })));
  coinPouch.position.set(0.35, 0.54, 0.10);
  const letterScroll = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.040, 0.040, 0.38, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4e8c8, roughness: 0.75 }))
  );
  letterScroll.rotation.z = Math.PI * 0.5;
  letterScroll.rotation.y = 0.28;
  letterScroll.position.set(0.16, 0.66, -0.13);
  const waxSeal = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 }))
  );
  waxSeal.position.set(0.16, 0.70, -0.13);
  const spareCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.1, roughness: 0.15,
  }));
  const spareCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), spareCoreMat);
  spareCore.position.set(0.04, 0.70, 0.14);
  const chestGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chestGlowSprite = new THREE.Sprite(chestGlowMat);
  chestGlowSprite.position.set(0, 0.92, 0.06);
  chestGlowSprite.scale.set(1.20, 0.90, 1);
  chestGlowSprite.visible = false;
  supplyGroup.add(chestBox, chestLidPivot, woolCloak, cloakClasp, coinPouch, letterScroll, waxSeal, spareCore, chestGlowSprite);

  // 箱旁叙事微道具（紧凑收拢于 [9.80, 11.68] 墙跨净空内，彻底避离 9.0 扶壁柱与右侧界碑！）
  const tarpTex = createTarpCanvasTextures(THREE, tracker);
  const tarpSideMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36475e,
    map: tarpTex.sideMap,
    bumpMap: tarpTex.sideBump,
    bumpScale: 0.022,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const tarpEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a384a,
    map: tarpTex.endMap,
    roughness: 0.88,
    metalness: 0.03,
  }));
  const tarpRollGroup = new THREE.Group();
  tarpRollGroup.position.set(-0.30, 0.145, 0.56);
  tarpRollGroup.rotation.y = -0.16;
  const tarpRollGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.142, 0.82, 14, 6));
  const tPos = tarpRollGeo.attributes.position;
  for (let vi = 0; vi < tPos.count; vi++) {
    const vx = tPos.getX(vi);
    const vy = tPos.getY(vi);
    const vz = tPos.getZ(vi);
    const r = Math.hypot(vx, vz);
    if (r > 0.02) {
      const cinch = 1.0
        - 0.08 * Math.exp(-Math.pow((vy + 0.26) / 0.055, 2))
        - 0.08 * Math.exp(-Math.pow(vy / 0.055, 2))
        - 0.08 * Math.exp(-Math.pow((vy - 0.26) / 0.055, 2))
        + 0.025 * Math.sin(Math.atan2(vz, vx) * 5.0 + vy * 6.0);
      tPos.setX(vi, vx * cinch);
      tPos.setZ(vi, vz * cinch);
    }
  }
  tPos.needsUpdate = true;
  tarpRollGeo.computeVertexNormals();
  const tarpRoll = new THREE.Mesh(tarpRollGeo, [tarpSideMat, tarpEndMat, tarpEndMat]);
  tarpRoll.rotation.z = Math.PI * 0.5;
  tarpRollGroup.add(tarpRoll);
  [-0.26, 0.0, 0.26].forEach((tx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.134, 0.016, 7, 18)), wetRopeMat);
    tie.rotation.y = Math.PI * 0.5;
    tie.position.set(tx, 0, 0);
    const knot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.023, 7, 6)), wetRopeMat);
    knot.scale.set(1.25, 0.85, 1.15);
    knot.position.set(tx, 0.136, 0.022);
    tarpRollGroup.add(tie, knot);
  });

  // 倚墙备用法杖（世界 x = 9.80 > 9.59，清晰避让 9.0 扶壁柱，升级青铜晶托！）
  const staffPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 1.88, 10)), darkOakMat);
  staffPole.position.set(-0.78, 0.92, -0.34);
  staffPole.rotation.set(-0.14, 0, -0.09);
  const staffFerrule = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.012, 6, 12)), bronzeGoldMat);
  staffFerrule.rotation.x = Math.PI * 0.5;
  staffFerrule.position.set(0, 0.90, 0);
  const staffGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), spareCoreMat);
  staffGem.position.set(0, 0.96, 0);
  staffPole.add(staffFerrule, staffGem);

  // 卷边干粮铁罐（双罐带顶盖沿与铜箍）+ 六角防风铜油灯（收紧右界 <= 11.55 与右侧界碑拉开 >= 0.16m！）
  const buildRationTin = (rx, rz) => {
    const tg = new THREE.Group();
    tg.position.set(rx, 0, rz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.108, 0.19, 12)), rustedIronMat);
    body.position.y = 0.095;
    const lid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.114, 0.114, 0.026, 12)), wroughtIronMat);
    lid.position.y = 0.195;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.008, 6, 14)), bronzeGoldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.088;
    tg.add(body, lid, rim);
    return tg;
  };
  const rationTinA = buildRationTin(0.80, 0.24);
  const rationTinB = buildRationTin(0.84, -0.02);
  const oldLanternGrp = new THREE.Group();
  oldLanternGrp.position.set(0.80, 0, -0.26);
  const oldLanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.115, 0.09, 6)), bronzeGoldMat);
  oldLanternBase.position.y = 0.045;
  const oldLanternGlass = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.072, 0.078, 0.16, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.65 }))
  );
  oldLanternGlass.position.y = 0.17;
  const oldLanternRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.115, 0.095, 6)), wroughtIronMat);
  oldLanternRoof.position.y = 0.295;
  const oldLanternBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.009, 6, 12, Math.PI)), bronzeGoldMat);
  oldLanternBail.position.y = 0.34;
  oldLanternGrp.add(oldLanternBase, oldLanternGlass, oldLanternRoof, oldLanternBail);

  supplyGroup.add(tarpRollGroup, staffPole, rationTinA, rationTinB, oldLanternGrp);
  group.add(supplyGroup);

  // 2.7 紧贴西驳岸立面的精雕青铜水位标尺（严控顶高 y = -0.04 避离 bankCapLN 底面，配 8 道刻度与双铁卡箍！）
  const gaugeGroup = new THREE.Group();
  gaugeGroup.name = 'secret_bronze_water_gauge';
  gaugeGroup.position.set(-4.24, -0.92, -2.18);
  const gaugePost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.74, 0.11)), bronzeGoldMat);
  gaugeGroup.add(gaugePost);
  for (let gi = 0; gi < 8; gi++) {
    const tick = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.092, 0.018, gi % 2 === 0 ? 0.095 : 0.062)),
      gi % 2 === 0 ? brushedGoldMat : wroughtIronMat
    );
    tick.position.set(0.012, -0.68 + gi * 0.20, 0);
    gaugeGroup.add(tick);
  }
  [-0.56, 0.56].forEach((cy) => {
    const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.065, 0.16)), wroughtIronMat);
    clamp.position.set(-0.04, cy, 0);
    gaugeGroup.add(clamp);
  });
  group.add(gaugeGroup);

  // R3 P1-3：希尔维亚双靴正下方柔和贴地接触阴影 AO（高斯径向羽化、降低不透明度、精准对齐双靴脚底，消除俯视角偏心黑椭圆与轻飘浮空感）
  const bootAoTex = createBootAoTexture(THREE, tracker);
  const sylviaBootShadowGroup = new THREE.Group();
  sylviaBootShadowGroup.name = 'sylvia_boots_contact_shadow';
  sylviaBootShadowGroup.position.set(spawns.default[0], 0, spawns.default[1]);
  const bootShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x091124,
    ...(bootAoTex ? { alphaMap: bootAoTex } : {}),
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const bootSoftUnderMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0b152b,
    ...(bootAoTex ? { alphaMap: bootAoTex } : {}),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const bootOvalGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.16));
  bootOvalGeo.rotateX(-Math.PI * 0.5);
  const leftBootShadow = new THREE.Mesh(bootOvalGeo, bootShadowMat);
  leftBootShadow.name = 'sylvia_boot_shadow_left';
  leftBootShadow.position.set(-0.11, 0.009, 0.005);
  leftBootShadow.renderOrder = 4;
  const rightBootShadow = new THREE.Mesh(bootOvalGeo, bootShadowMat);
  rightBootShadow.name = 'sylvia_boot_shadow_right';
  rightBootShadow.position.set(0.11, 0.009, 0.005);
  rightBootShadow.renderOrder = 4;
  const bootsBlendGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.26));
  bootsBlendGeo.rotateX(-Math.PI * 0.5);
  const bootsBlendShadow = new THREE.Mesh(bootsBlendGeo, bootSoftUnderMat);
  bootsBlendShadow.name = 'sylvia_boots_shadow_soft';
  bootsBlendShadow.position.set(0, 0.008, 0.005);
  bootsBlendShadow.renderOrder = 3;
  sylviaBootShadowGroup.add(bootsBlendShadow, leftBootShadow, rightBootShadow);
  group.add(sylviaBootShadowGroup);

  // 前景边缘低调暗岩柱景框剪影（保留供 near.js 可逆替换）
  [-15.8, 15.8].forEach((fx) => {
    const fgRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(1.15, 0)), darkRockMat);
    fgRock.position.set(fx, 0.55, 4.4);
    fgRock.scale.set(0.85, 1.6, 0.75);
    group.add(fgRock);
  });

  // =========================================================================
  // PASS 3 · 高质量化：2 个定制 GLSL Shader + 4 套实时粒子系统
  // =========================================================================

  // 3.1 GLSL Shader 1：极光蓝廊穹顶光幕 & 暗河倒影极光（双层联动）
  const auroraUniforms = {
    uTime: { value: 0 },
    uActivation: { value: 0.0 },
    uWaveFront: { value: -24.0 },
  };
  const auroraVaultMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: auroraUniforms,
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
      uniform float uActivation;
      uniform float uWaveFront;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float waveRibbon(vec2 p, float t) {
        float w1 = sin(p.x * 5.2 + t * 0.95 + sin(p.y * 4.0 - t * 0.6));
        float w2 = cos(p.x * 11.4 - t * 1.35 + p.y * 6.5);
        float w3 = sin((p.x + p.y * 0.8) * 18.0 + t * 2.1) * 0.35;
        return smoothstep(-0.25, 0.95, (w1 * 0.55 + w2 * 0.35 + w3) * 0.5 + 0.5);
      }

      void main() {
        if (uActivation < 0.005) discard;
        float veil = waveRibbon(vUv, uTime);
        float curtain = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float endFade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 42.0 - uTime * 2.4 + vUv.y * 16.0);
        float spread = smoothstep(uWaveFront + 4.0, uWaveFront - 4.0, abs(vWorldPos.x + 6.0));
        vec3 colCyan = vec3(0.22, 0.84, 1.0);
        vec3 colIndigo = vec3(0.32, 0.42, 0.98);
        vec3 colMint = vec3(0.58, 0.96, 0.92);
        vec3 col = mix(colIndigo, colCyan, veil);
        col = mix(col, colMint, smoothstep(0.62, 0.96, veil) * shimmer);
        float alpha = veil * curtain * endFade * (0.35 + 0.65 * spread) * uActivation * 0.46;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 穹顶流光极光幕（弧形贴合拱顶内壁）
  const auroraVaultGeo = tracker.geo(new THREE.CylinderGeometry(5.6, 5.6, 38.0, 24, 1, true, 0.25, Math.PI - 0.5));
  auroraVaultGeo.rotateZ(Math.PI * 0.5);
  auroraVaultGeo.rotateX(-Math.PI * 0.5);
  const auroraVaultMesh = new THREE.Mesh(auroraVaultGeo, auroraVaultMat);
  auroraVaultMesh.position.set(0, 2.55, -0.2);
  auroraVaultMesh.scale.set(1, 0.72, 0.68);
  group.add(auroraVaultMesh);

  // 暗河水面上方极光蓝廊倒影光层
  const auroraReflectMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.2, 18.8)), auroraVaultMat);
  auroraReflectMesh.rotation.x = -Math.PI * 0.5;
  auroraReflectMesh.position.set(0.3, -1.13, -1.8);
  group.add(auroraReflectMesh);

  // 3.2 GLSL Shader 2：暗河多圈声呐回声水纹雷达 & 河底青铜徽章全息浮影
  const sonarMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPingTime: { value: -20.0 },
      uCenter: { value: new THREE.Vector2(0.5, 0.52) },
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
      uniform float uPingTime;
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        float age = uTime - uPingTime;
        if (age < 0.0 || age > 7.5) discard;

        // 修正长宽比让雷达圆环为正圆
        vec2 delta = vUv - uCenter;
        delta.y *= 1.82;
        float dist = length(delta);
        float angle = atan(delta.y, delta.x);

        // 4 道间隔发射的多圈声呐回波
        float rings = 0.0;
        for (int i = 0; i < 4; i++) {
          float delay = float(i) * 0.42;
          float a = age - delay;
          if (a > 0.0 && a < 4.2) {
            float rad = a * 0.19;
            float width = 0.014 + a * 0.004;
            float ring = smoothstep(width, 0.0, abs(dist - rad));
            float tick = 0.72 + 0.28 * sin(angle * 24.0 + float(i) * 1.5);
            rings += ring * tick * (1.0 - a / 4.2);
          }
        }

        // 旋转声呐探测扫描扇区
        float sweepAngle = mod(age * 2.2, 6.283185) - 3.141592;
        float dAng = mod(angle - sweepAngle + 6.283185, 6.283185);
        float sector = smoothstep(0.85, 0.0, dAng) * smoothstep(0.55, 0.04, dist) * (1.0 - smoothstep(4.5, 7.5, age));

        // 中心落水符文十字脉冲
        float corePulse = exp(-dist * 18.0) * smoothstep(3.5, 0.0, age);
        float fadeOut = 1.0 - smoothstep(5.2, 7.5, age);

        vec3 col = mix(vec3(0.15, 0.72, 1.0), vec3(0.76, 0.98, 1.0), clamp(rings, 0.0, 1.0));
        float alpha = (rings * 0.95 + sector * 0.34 + corePulse * 0.7) * fadeOut;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(0.95, alpha));
      }
    `,
  }));
  const sonarPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.4, 19.2)), sonarMat);
  sonarPlane.rotation.x = -Math.PI * 0.5;
  sonarPlane.position.set(0.3, -1.11, -1.8);
  group.add(sonarPlane);

  // 水下青铜徽章升起的幽蓝全息浮影（GLSL 扫描线全息柱 + 悬浮旋转徽章圆盘）
  const holoUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0.0 },
    uMap: { value: crestTex.emissiveMap },
  };
  const holoDiscMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: holoUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        vec3 tex = texture2D(uMap, vUv).rgb;
        float scan = 0.75 + 0.25 * sin(vUv.y * 88.0 - uTime * 7.5);
        float rad = length(vUv - 0.5);
        float rim = smoothstep(0.49, 0.44, rad) * smoothstep(0.35, 0.46, rad);
        vec3 col = mix(vec3(0.24, 0.8, 1.0), vec3(0.85, 0.97, 1.0), tex.b) * (tex.r + tex.g + tex.b + rim * 1.4);
        float alpha = (max(tex.b, rim * 0.85) * scan) * uStrength;
        gl_FragColor = vec4(col, min(0.92, alpha));
      }
    `,
  }));
  const holoBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: holoUniforms.uTime, uStrength: holoUniforms.uStrength },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        float vFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float stripes = 0.55 + 0.45 * sin(vUv.x * 37.699 + uTime * 1.8);
        float scan = 0.78 + 0.22 * sin(vUv.y * 56.0 - uTime * 5.2);
        gl_FragColor = vec4(vec3(0.35, 0.86, 1.0), vFade * stripes * scan * uStrength * 0.34);
      }
    `,
  }));

  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.3, -1.05, -2.2);
  const holoBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.75, 2.25, 3.6, 28, 1, true)), holoBeamMat);
  holoBeam.position.y = 1.65;
  const holoCrestDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.05, 36)), holoDiscMat);
  holoCrestDisc.position.y = 1.45;
  const holoCrestFlat = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.25, 36)), holoDiscMat);
  holoCrestFlat.rotation.x = -Math.PI * 0.5;
  holoCrestFlat.position.y = 0.05;
  holoGroup.add(holoBeam, holoCrestDisc, holoCrestFlat);
  group.add(holoGroup);

  // 投石抛物线飞行魔晶石本体 + 入水溅射水花粒子
  const stoneOrbGroup = new THREE.Group();
  stoneOrbGroup.visible = false;
  const stoneOrbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.35, roughness: 0.12,
  }));
  const stoneOrbMesh = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11, 0)), stoneOrbMat);
  const stoneHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscShared, color: 0x67e8f9, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  stoneHalo.scale.set(0.78, 0.78, 1);
  stoneOrbGroup.add(stoneOrbMesh, stoneHalo);
  group.add(stoneOrbGroup);

  // 3.3 实时粒子系统集合（洞顶滴水 + 壁炬火星/水花 + 东侧风雪斜吹 + 魔晶微尘）
  const snowSpriteShared = worldTex.leafSprite('snow');

  // (A) 洞顶钟乳石滴水粒子（28 颗加速垂落水珠；4 处河口主拱钟乳水珠入水瞬间原生触发 water.triggerWave 动态水波）
  const dripCount = dripTips.length || 1;
  const dripPos = new Float32Array(dripCount * 3);
  let riverDripOrder = 0;
  const dripState = dripTips.map((tip) => {
    const isOverRiver = Boolean(tip.isOverRiver);
    let initY = tip.y;
    let initVy = 0;
    let initWait = rng() * 3.8;
    if (isOverRiver) {
      // 错落初始下落相位，保证进入暗河首秒即呈现真实滴水击面涟漪，同时避免 4 滴同帧叠撞
      if (riverDripOrder === 0) {
        initY = -0.15;
        initVy = 8.2;
        initWait = 0;
      } else if (riverDripOrder === 1) {
        initY = 3.4;
        initVy = 5.2;
        initWait = 0;
      } else if (riverDripOrder === 2) {
        initWait = 0.45;
      } else {
        initWait = 1.35;
      }
      riverDripOrder++;
    }
    return {
      x: tip.x,
      topY: tip.y,
      floorY: isOverRiver ? RIVER_WATER_Y : 0.02,
      z: tip.z,
      y: initY,
      vy: initVy,
      wait: initWait,
      isOverRiver,
    };
  });
  const dripGeo = tracker.geo(new THREE.BufferGeometry());
  dripGeo.setAttribute('position', new THREE.BufferAttribute(dripPos, 3));
  const dripPoints = new THREE.Points(dripGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.075,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(dripPoints);

  // (B) 瞬态爆发粒子池（壁炬轰燃冰蓝火星 + 投石入水水花共 72 颗）
  const burstCount = 72;
  const burstPos = new Float32Array(burstCount * 3);
  const burstPool = Array.from({ length: burstCount }, () => ({
    active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1,
  }));
  const spawnBurst = (ox, oy, oz, count, speedUp, spread) => {
    let spawned = 0;
    for (let i = 0; i < burstCount && spawned < count; i++) {
      const p = burstPool[i];
      if (!p.active) {
        p.active = true;
        p.x = ox + (Math.random() - 0.5) * 0.22;
        p.y = oy;
        p.z = oz + (Math.random() - 0.5) * 0.22;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * spread;
        p.vx = Math.cos(a) * r;
        p.vy = speedUp * (0.55 + Math.random() * 0.75);
        p.vz = Math.sin(a) * r;
        p.life = 0;
        p.maxLife = 0.65 + Math.random() * 0.65;
        spawned++;
      }
    }
  };
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstPoints = new THREE.Points(burstGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0x99f6ff,
    size: 0.14,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(burstPoints);

  // (C) 右侧铁栅逃生门飘入暗道的细腻冰寒雪屑（76 颗轻盈飘落）
  const snowCount = 76;
  const snowPos = new Float32Array(snowCount * 3);
  const snowData = Array.from({ length: snowCount }, () => {
    const x = 11.2 + rng() * 7.6;
    const y = 0.15 + rng() * 4.8;
    const z = -1.9 + rng() * 4.1;
    return { x, y, z, vx: -(1.25 + rng() * 1.45), vy: -(0.55 + rng() * 0.75), phase: rng() * 6.28 };
  });
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, tracker.mat(new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.11,
    map: snowSpriteShared,
    transparent: true,
    opacity: 0.70,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  group.add(snowPoints);

  // (D) 秘道细密悬浮魔晶微尘（78 颗细腻光尘，缩小尺寸保持洁净画面）
  const moteCount = 78;
  const motePos = new Float32Array(moteCount * 3);
  const moteData = Array.from({ length: moteCount }, () => ({
    x: -17.5 + rng() * 35.0,
    y: 0.35 + rng() * 5.2,
    z: -3.1 + rng() * 5.6,
    spd: 0.18 + rng() * 0.35,
    ph: rng() * 6.28,
  }));
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.068,
    map: glowDiscShared,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const motePoints = new THREE.Points(moteGeo, moteMat);
  group.add(motePoints);

  // =========================================================================
  // PASS 4 · 创意化：4 大高完成度微交互状态机（零 setTimeout，全由 update 精准驱动）
  // =========================================================================
  const scheduledEvents = []; // { at: elapsedTime, fn }
  let currentElapsed = 0;
  const scheduleAction = (delaySec, fn) => {
    scheduledEvents.push({ at: currentElapsed + delaySec, fn });
  };

  // 状态机变量
  let torchState = 'dormant'; // 'dormant' | 'igniting' | 'lit'
  let auroraTarget = 0.0;
  let auroraWaveTarget = -24.0;
  let stoneThrow = null; // { startTime, duration, api }
  let sonarCount = 0;
  let holoTargetStrength = 0.0;
  let holoExpireAt = -1;
  let chestOpen = false;
  let chestAngle = 0;
  let chestClueIdx = 0;
  let stelePulse = 0;
  let steleScanProgress = -1;
  let steleIdx = 0;

  // 全部传送门与微交互 FloorMarker 默认态 100% 隐藏（完整保留 portals / spawns / interactables 与 [E] 交互功能）
  const proximityMarkers = [];
  const registerHiddenMarker = (mk) => {
    const ring = mk.group.children[0] || null;
    const gem = mk.group.children[1] || null;
    mk.group.visible = false;
    if (gem) gem.visible = false;
    if (ring) {
      ring.visible = false;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value = 0;
      }
    }
    proximityMarkers.push({ mk, ring, gem });
  };

  for (let i = 0; i < markers.length; i++) {
    registerHiddenMarker(markers[i]);
  }

  const addInteractMarker = (x, z, color, y = 0) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false, opacity: 0.0 });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    registerHiddenMarker(mk);
  };
  addInteractMarker(-6.4, -0.6, 0x38bdf8, 0);
  addInteractMarker(0.4, 0.9, 0x67e8f9, 0.16);
  addInteractMarker(10.68, -1.1, 0xd9b86c, 0);
  addInteractMarker(-10.4, -1.3, 0x93c5fd, 0);

  const torchInteractable = {
    id: 'crystal_torch_chain',
    label: '魔晶火把连锁引燃 · 极光蓝廊',
    prompt: '按 [E] 注入魔力 · 连锁引燃冷蓝魔导壁炬',
    x: -6.4,
    z: -0.6,
    radius: 2.5,
    onInteract(api) {
      if (torchState === 'igniting') {
        api.notify('魔力正沿壁炬锁链奔涌，整条秘道即将被尽数照亮……', 2200);
        return;
      }
      if (torchState === 'lit') {
        // 再次按 [E] 令火把沉眠熄暗以便前后对比赏景
        torchState = 'dormant';
        auroraTarget = 0.0;
        auroraWaveTarget = -24.0;
        torches.forEach((t) => { t.lit = false; t.targetLevel = 0.14; });
        torchInteractable.prompt = '按 [E] 注入魔力 · 重燃极光蓝廊壁炬';
        api.playSfx('wind');
        api.notify('希尔维亚轻敛指尖寒息，六盏魔导壁炬齐齐沉眠，极光隐入玄黑穹顶。再次触碰可令其重燃。', 4200);
        return;
      }

      // 启动多米诺骨牌式连锁引燃（从靠近玩家的壁炬向左右深处每隔 0.28s 接力轰燃）
      torchState = 'igniting';
      torchInteractable.prompt = '按 [E] 魔力连锁轰燃中……';
      const order = [1, 2, 0, 3, 4, 5]; // -8.5 → -3.5 → -13.5 → 3.5 → 8.5 → 13.5
      api.playSfx('magic');
      api.notify('希尔维亚将冰蓝魔力注入首个壁炬晶碗——冷青魔火顺着暗藏导魔脉络轰然接力！', 3400);

      order.forEach((tIdx, step) => {
        scheduleAction(step * 0.28, () => {
          const t = torches[tIdx];
          t.lit = true;
          t.targetLevel = 1.25;
          t.burst = 1.35;
          auroraWaveTarget = Math.max(auroraWaveTarget, Math.abs(t.x + 6.0) + 2.5);
          spawnBurst(t.x, t.y + 0.18, t.z, 12, 3.1, 1.4);
          api.playSfx(step % 2 === 0 ? 'fire' : 'magic');
          api.triggerAtmospherePulse({
            color: step % 2 === 0 ? 0x38bdf8 : 0x67e8f9,
            intensity: 3.4 + step * 0.45,
            x: t.x,
            y: 3.6,
            z: -1.6,
          });
        });
      });

      // 全部 6 盏引燃完毕瞬间：极光蓝廊盛大展开！
      scheduleAction(order.length * 0.28 + 0.12, () => {
        torchState = 'lit';
        auroraTarget = 1.0;
        auroraWaveTarget = 32.0;
        torchInteractable.prompt = '按 [E] 令魔晶火把沉眠 · 对比暗窟光影';
        api.playSfx('magic');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 6.4, x: 0, y: 5.2, z: -1.0 });
        api.notify('六盏冷蓝壁炬尽数燃透！穹顶与暗河间绽放出流动的「极光蓝廊」，幽闭秘道恍若星海雪境。', 5200);
      });
    },
  };

  const riverSonarInteractable = {
    id: 'river_echo_sonar',
    label: '暗河投石 · 回声水纹雷达',
    prompt: '按 [E] 拾起发光魔晶石投入暗河 · 探测河底回声',
    x: 0.4,
    z: 0.9,
    radius: 2.5,
    onInteract(api) {
      if (stoneThrow) {
        api.notify('魔晶石正划破幽暗坠向暗河……', 1600);
        return;
      }
      sonarCount++;
      stoneThrow = { startTime: currentElapsed, duration: 0.62, api };
      stoneOrbGroup.visible = true;
      api.playSfx('paper');
    },
  };

  const supplyClues = [
    '箱内最上层压着父亲亲笔封蜡密信：「若雪夜变故来临，切勿回头，携两妹沿暗河出栅，直赴澄岚驿站。」',
    '翻开叠得一丝不苟的深蓝羊毛披风，底层整齐码着三袋无记名银币与高纯度备用冰晶核——父亲早在数年前便为她们留好了后路。',
    '备用法杖晶体旁附有一枚维斯特利亚旧印铜牌，背面刻着王都旧友商行的暗记。希尔维亚轻轻颔首，将线索收入心底。',
  ];
  const supplyInteractable = {
    id: 'emergency_supply_chest',
    label: '应急补给箱 · 开启获取逃生线索',
    prompt: '按 [E] 掀开包铜补给箱 · 查验公爵预留后手',
    x: 10.68,
    z: -1.1,
    radius: 2.3,
    onInteract(api) {
      if (!chestOpen) {
        chestOpen = true;
        supplyInteractable.prompt = '按 [E] 翻阅箱内其余逃生线索（再按可合上）';
        api.playSfx('wood');
        scheduleAction(0.24, () => api.playSfx('paper'));
      } else if (chestClueIdx >= supplyClues.length) {
        chestOpen = false;
        chestClueIdx = 0;
        supplyInteractable.prompt = '按 [E] 掀开包铜补给箱 · 查验公爵预留后手';
        api.playSfx('wood');
        api.notify('希尔维亚细致地将箱内干粮、披风与银币归位合盖，只待必要之夜再启封。', 3600);
        return;
      } else {
        api.playSfx('paper');
      }
      const msg = supplyClues[chestClueIdx % supplyClues.length];
      chestClueIdx++;
      if (chestClueIdx >= supplyClues.length) {
        supplyInteractable.prompt = '按 [E] 合上应急补给箱盖';
      }
      api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.2, x: 10.68, y: 1.5, z: -2.0 });
      api.notify(`【公爵的后手 ${chestClueIdx}/${supplyClues.length}】${msg}`, 5400);
    },
  };

  const steleReadings = [
    '寒冰微光拂过碑面，古银符文泛起蓝金流光——初代公爵训诫：「居安思危，冰棱藏锋；莫令维斯特利亚之血断于长夜。」',
    '碑中暗河水脉图次第亮起，标注着从酒窖第三排暗砖出发、跨过青铜徽章暗河、直通北境雪夜后径的整条秘道走向。',
    '流光汇集至石碑最末两行深镌铭文，希尔维亚轻声低诵那句庄严誓词——「雪尽之时，维斯特利亚必将归来。」',
  ];
  const steleInteractable = {
    id: 'founder_inscription_stele',
    label: '石壁密文 · 拓印初代公爵铭文',
    prompt: '按 [E] 以寒冰微光拂过石碑 · 拓印初代公爵铭文',
    x: -10.4,
    z: -1.3,
    radius: 2.3,
    onInteract(api) {
      stelePulse = 1.0;
      steleScanProgress = 0.0;
      const msg = steleReadings[steleIdx % steleReadings.length];
      steleIdx++;
      spawnBurst(-11.08, 2.0, -2.65, 10, 1.4, 0.85);
      api.playSfx('chime');
      api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -11.08, y: 2.4, z: -2.1 });
      api.notify(msg, 5200);
    },
  };

  const interactables = [
    torchInteractable,
    riverSonarInteractable,
    supplyInteractable,
    steleInteractable,
  ];

  // =========================================================================
  // 实时更新循环：光影联动、极光蓝廊、声呐投石、4 套粒子与全标记动画
  // =========================================================================
  const sonarLore = [
    '清脆的水滴回响在穹顶层层荡开！声呐波扫过河底，将沉没的维斯特利亚古青铜徽章唤醒——三百年前初代公爵正是借此暗河修筑逃生水道。',
    '幽蓝全息浮影自青铜徽章升起，水下石槽直通西林引水渠。希尔维亚凝望微光，静静记下了暗河的流向与潮汐刻度。',
    '回声水纹再次掠过冰冷河谷，沉睡百年的雪花盾徽在水中熠熠生辉，仿佛在默默守护着公爵府最后的退路。',
  ];

  // 预分配复用环境对象，彻底消除每帧 { ...env } 临时对象 GC
  const EMPTY_ENV = Object.freeze({});
  const caveWaterEnv = { sunFactor: 0.16, duskFactor: 0.0, nightFactor: 0.86, rainIntensity: 0, windStrength: 0.22, auroraBoost: 0.0 };

  function update(dt, elapsed, env) {
    currentElapsed = elapsed;
    const e = env || EMPTY_ENV;
    const clampDt = Math.min(dt, 0.08);
    const lerpFast = 1 - Math.exp(-clampDt * 5.2);
    const lerpSlow = 1 - Math.exp(-clampDt * 2.2);

    // 1. 推进定时事件队列（无 setTimeout，切换场景自动安全中止）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledEvents[i].at) {
        const ev = scheduledEvents.splice(i, 1)[0];
        ev.fn();
      }
    }

    // 2. 强制保持全部传送门与微交互 FloorMarker 隐形（零裸露地面青蓝圆环），并实时更新希尔维亚双靴贴地接触阴影
    const pX = typeof e.playerX === 'number' ? e.playerX : spawns.default[0];
    const pZ = typeof e.playerZ === 'number' ? e.playerZ : spawns.default[1];
    let groundY = 0;
    if (pX > -4.3 && pX < 4.9) {
      const bt = THREE.MathUtils.clamp((pX - (0.3 - bridgeLen * 0.5)) / bridgeLen, 0, 1);
      groundY = Math.max(0, bridgeY + Math.sin(bt * Math.PI) * bridgeArchH + 0.18);
    }
    sylviaBootShadowGroup.position.set(pX, groundY, pZ);

    for (let i = 0; i < proximityMarkers.length; i++) {
      const pm = proximityMarkers[i];
      pm.mk.group.visible = false;
      if (pm.gem) pm.gem.visible = false;
      if (pm.ring) {
        pm.ring.visible = false;
        if (pm.ring.material && pm.ring.material.uniforms && pm.ring.material.uniforms.uOpacity) {
          pm.ring.material.uniforms.uOpacity.value = 0;
        }
      }
    }

    // 3. 更新 3A 清澈地下暗河水面与声呐/极光/全息 Shader uniforms
    caveWaterEnv.rainIntensity = e.rainIntensity || 0;
    caveWaterEnv.windStrength = Math.min(0.52, 0.18 + (e.windStrength !== undefined ? e.windStrength : 0.25) * 0.34);
    caveWaterEnv.auroraBoost = auroraUniforms.uActivation.value;
    water.update(elapsed, caveWaterEnv);
    for (let i = 0; i < outerSnowPines.length; i++) {
      outerSnowPines[i].update(elapsed, e);
    }
    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uActivation.value += (auroraTarget - auroraUniforms.uActivation.value) * lerpSlow;
    auroraUniforms.uWaveFront.value += (auroraWaveTarget - auroraUniforms.uWaveFront.value) * lerpSlow;
    sonarMat.uniforms.uTime.value = elapsed;
    holoUniforms.uTime.value = elapsed;

    // 4. 投石抛物线动画与入水触发回声雷达 + 水下青铜徽章全息投影
    if (stoneThrow) {
      const p = (elapsed - stoneThrow.startTime) / stoneThrow.duration;
      if (p < 1.0) {
        const sx = 0.4 + (0.3 - 0.4) * p;
        const sz = 0.62 + (-2.2 - 0.62) * p;
        const sy = 1.45 * (1 - p) + RIVER_WATER_Y * p + Math.sin(p * Math.PI) * 1.48;
        stoneOrbGroup.position.set(sx, sy, sz);
        stoneOrbMesh.rotation.set(elapsed * 8, elapsed * 6, 0);
      } else {
        const api = stoneThrow.api;
        stoneThrow = null;
        stoneOrbGroup.visible = false;
        // 精准同步物理水面动态冲击波与自定义 GLSL 多圈声呐雷达
        if (typeof water.triggerWave === 'function') {
          water.triggerWave(0.3, -2.2, { strength: 1.35 });
        } else {
          water.triggerRipple(0.5, 0.52);
        }
        sonarMat.uniforms.uPingTime.value = elapsed;
        spawnBurst(0.3, -1.08, -2.2, 16, 2.75, 1.35);
        api.playSfx('water');
        scheduleAction(0.18, () => api.playSfx('crystal'));
        api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 5.4, x: 0.3, y: 0.9, z: -1.8 });
        holoTargetStrength = 1.0;
        holoExpireAt = elapsed + 7.2;
        const text = sonarLore[(sonarCount - 1) % sonarLore.length];
        api.notify(text, 5400);
      }
    }

    // 河底古徽章自发光与全息浮影平滑淡入淡出
    if (holoExpireAt > 0 && elapsed > holoExpireAt) {
      holoTargetStrength = 0.0;
      holoExpireAt = -1;
    }
    holoUniforms.uStrength.value += (holoTargetStrength - holoUniforms.uStrength.value) * lerpSlow;
    const hStr = holoUniforms.uStrength.value;
    crestMat.emissiveIntensity = 0.22 + hStr * 1.15 + auroraUniforms.uActivation.value * 0.35;
    holoCrestDisc.rotation.z = elapsed * 0.35;
    holoCrestFlat.rotation.z = -elapsed * 0.28;
    holoCrestDisc.position.y = 1.42 + Math.sin(elapsed * 2.1) * 0.14;

    // 5. 6 座冷蓝魔导壁炬火焰跳动、晶碗发光与 3 盏核心分区 PointLight 更新
    const auroraGlow = auroraUniforms.uActivation.value;
    for (let i = 0; i < torches.length; i++) {
      const t = torches[i];
      t.level += (t.targetLevel - t.level) * lerpFast;
      t.burst = Math.max(0, t.burst - clampDt * 2.4);
      const flk = 0.9 + 0.12 * Math.sin(elapsed * 11.5 + i * 2.3) + 0.06 * Math.cos(elapsed * 18.2 + i);
      const amp = (t.level + t.burst) * flk;
      t.amp = amp;
      t.group.userData.torchLevel = amp;
      t.flameOuter.scale.set(0.45 + amp * 0.65, 0.28 + amp * 0.95, 0.45 + amp * 0.65);
      t.flameMid.scale.set(0.42 + amp * 0.58, 0.26 + amp * 0.9, 0.42 + amp * 0.58);
      t.flameCore.scale.set(0.4 + amp * 0.52, 0.24 + amp * 0.85, 0.4 + amp * 0.52);
      t.flameOuter.rotation.y = elapsed * 1.6 + i;
      t.halo.scale.setScalar(Math.min(1.0, 0.56 + amp * 0.26));
      t.haloMat.opacity = Math.min(0.36, 0.12 + amp * 0.16);
      t.bowlMat.emissiveIntensity = Math.min(1.35, 0.35 + amp * 0.72);
    }
    // 3 盏分区核心 PointLight 综合相邻壁炬能量（含西段石碑拓印脉冲）
    if (torches[1] && torches[1].light) {
      const westAmp = Math.max(torches[1].amp, torches[0].amp * 0.72, torches[2].amp * 0.65);
      torches[1].light.intensity = 0.30 + westAmp * 3.05 + stelePulse * 0.85;
    }
    if (torches[3] && torches[3].light) {
      const midAmp = Math.max(torches[3].amp, torches[2].amp * 0.78);
      torches[3].light.intensity = 0.28 + midAmp * 3.05;
    }
    if (torches[4] && torches[4].light) {
      const eastAmp = Math.max(torches[4].amp, torches[5].amp * 0.78);
      torches[4].light.intensity = 0.30 + eastAmp * 3.05;
    }

    // 零 GC 动态同步壁炬、岸壁魔晶与河底古徽章在新版水面上的 3D 倒影光柱强度
    const wLanterns = water.uniforms && water.uniforms.uLanternPos && water.uniforms.uLanternPos.value;
    if (wLanterns && wLanterns.length >= 12) {
      wLanterns[0].w = Math.min(1.08, 0.22 + torches[2].amp * 0.62);
      wLanterns[1].w = Math.min(1.08, 0.22 + torches[3].amp * 0.62);
      wLanterns[2].w = Math.min(0.76, 0.14 + torches[1].amp * 0.44);
      wLanterns[3].w = Math.min(0.76, 0.14 + torches[4].amp * 0.44);
      const crystalPulseMul = 1.0 + auroraGlow * 0.36;
      for (let li = 4; li <= 10; li++) {
        wLanterns[li].w = riverLanternSpecs[li].intensity * (0.90 + 0.10 * Math.sin(elapsed * 1.9 + li * 0.73)) * crystalPulseMul;
      }
      wLanterns[11].w = Math.min(0.95, 0.20 + hStr * 0.58 + auroraGlow * 0.22);
    }

    // 6. 岩壁魔晶簇与荧光苔藓共振呼吸（极光激活时共振增强）
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      c.mat.emissiveIntensity = Math.min(1.15, 0.38 + 0.14 * Math.sin(elapsed * 1.9 + c.phase) + auroraGlow * 0.44);
    }
    mossMat.emissiveIntensity = 0.62 + 0.25 * Math.sin(elapsed * 2.4) + hStr * 0.55;
    riverUnderGlow.intensity = 2.0 + auroraGlow * 2.4 + hStr * 2.2 + Math.sin(elapsed * 1.7) * 0.3;

    // 7. 补给箱平滑掀盖动画与箱内晶核悬浮自转（零 PointLight，采用暖金柔和光晕精灵）
    const targetLidAngle = chestOpen ? -(Math.PI * 75) / 180 : 0;
    chestAngle += (targetLidAngle - chestAngle) * lerpFast;
    chestLidPivot.rotation.x = chestAngle;
    chestGlowMat.opacity = Math.min(0.42, Math.abs(chestAngle) * 0.34);
    chestGlowSprite.visible = chestGlowMat.opacity > 0.005;
    spareCore.rotation.y = elapsed * 1.8;
    spareCore.position.y = 0.70 + (chestOpen ? 0.08 + Math.sin(elapsed * 3.2) * 0.04 : 0);

    // 8. 初代公爵石壁密文蓝金流光脉冲与酒窖齿轮细微机械张力
    stelePulse = Math.max(0, stelePulse - clampDt * 0.24);
    if (steleScanProgress >= 0 && steleScanProgress <= 1.35) {
      steleScanProgress += clampDt * 0.58;
    } else {
      steleScanProgress = -1;
    }
    steleScanMat.uniforms.uProgress.value = steleScanProgress;
    steleScanMat.uniforms.uTime.value = elapsed;
    const steleWave = stelePulse > 0.01 ? (0.55 + 0.45 * Math.sin(elapsed * 8.5)) : 0;
    steleFaceMat.emissiveIntensity = Math.min(1.35, 0.44 + stelePulse * (0.72 + steleWave * 0.22) + auroraGlow * 0.20);
    gearMain.rotation.x = Math.sin(elapsed * 0.45) * 0.04;
    gearSub.rotation.x = -Math.sin(elapsed * 0.45) * 0.07;

    // 停泊逃生木舟随水轻轻摇曳
    dockSkiff.position.y = -1.13 + Math.sin(elapsed * 1.35) * 0.032;
    dockSkiff.rotation.z = Math.sin(elapsed * 1.1 + 0.6) * 0.040;
    dockSkiff.rotation.x = Math.cos(elapsed * 0.95) * 0.022;

    // 9. 右侧铁栅门外蓝白风雪体积光柱随天气/昼夜/雷电动态呼吸
    const fogBoost = 0.24 + (e.fogDensity || 0.35) * 0.14 + (e.lightningFlash || 0) * 0.25;
    const shaftCol = (e.duskFactor || 0) > 0.45 ? 0xdbeafe : 0xcbeeff;
    snowShaftMain.setState(shaftCol, fogBoost, elapsed);
    snowShaftSub.setState(0x93c5fd, fogBoost * 0.76, elapsed * 1.2);
    gateSnowLight.intensity = 3.4 + (e.windStrength || 0.3) * 1.2 + (e.lightningFlash || 0) * 3.5;

    // 10. 实时粒子更新：(A) 洞顶钟乳石滴水（河口 4 处主拱钟乳水珠击中水面瞬间原生激发 water.triggerWave 涟漪）
    const dArr = dripGeo.attributes.position.array;
    for (let i = 0; i < dripState.length; i++) {
      const d = dripState[i];
      if (d.wait > 0) {
        d.wait -= clampDt;
        d.y = d.topY;
        d.vy = 0;
      } else {
        d.vy += 8.6 * clampDt;
        d.y -= d.vy * clampDt;
        if (d.y <= d.floorY) {
          if (d.isOverRiver && typeof water.triggerWave === 'function') {
            water.triggerWave(d.x, d.z, { strength: 0.50 + auroraGlow * 0.15 });
          }
          d.y = d.topY;
          d.vy = 0;
          d.wait = d.isOverRiver ? (1.55 + (i % 4) * 0.55) : (1.4 + (i % 5) * 0.65);
        }
      }
      dArr[i * 3] = d.x;
      dArr[i * 3 + 1] = d.y;
      dArr[i * 3 + 2] = d.z;
    }
    dripGeo.attributes.position.needsUpdate = true;

    // (B) 瞬态壁炬火星 & 入水水花
    const bArr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      const p = burstPool[i];
      if (p.active) {
        p.life += clampDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.y = -50;
        } else {
          p.vy -= 4.2 * clampDt;
          p.x += p.vx * clampDt;
          p.y += p.vy * clampDt;
          p.z += p.vz * clampDt;
        }
      }
      bArr[i * 3] = p.x;
      bArr[i * 3 + 1] = p.y;
      bArr[i * 3 + 2] = p.z;
    }
    burstGeo.attributes.position.needsUpdate = true;

    // (C) 右侧铁栅门斜飘入暗道的风雪雪屑
    const windMult = 0.85 + (e.windStrength || 0.3) * 1.35;
    const sArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const s = snowData[i];
      s.x += s.vx * windMult * clampDt;
      s.y += (s.vy + Math.sin(elapsed * 2.6 + s.phase) * 0.22) * clampDt;
      s.z += Math.cos(elapsed * 2.1 + s.phase) * 0.28 * clampDt;
      if (s.x < 10.6 || s.y < 0.05) {
        s.x = 18.2 + (i % 7) * 0.12;
        s.y = 0.9 + ((i * 37) % 39) * 0.1;
        s.z = -1.6 + ((i * 53) % 34) * 0.1;
      }
      sArr[i * 3] = s.x;
      sArr[i * 3 + 1] = s.y;
      sArr[i * 3 + 2] = s.z;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // (D) 秘道细密悬浮魔晶微尘
    const mArr = moteGeo.attributes.position.array;
    const moteBoost = 1.0 + auroraGlow * 1.25;
    moteMat.opacity = Math.min(0.52, 0.30 + auroraGlow * 0.22);
    for (let i = 0; i < moteCount; i++) {
      const m = moteData[i];
      const my = m.y + Math.sin(elapsed * m.spd * moteBoost + m.ph) * 0.45;
      const mx = m.x + Math.cos(elapsed * m.spd * 0.7 + m.ph) * 0.35;
      mArr[i * 3] = mx;
      mArr[i * 3 + 1] = my;
      mArr[i * 3 + 2] = m.z;
    }
    moteGeo.attributes.position.needsUpdate = true;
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
    npcs: [],
    update,
    dispose,
  };
}
