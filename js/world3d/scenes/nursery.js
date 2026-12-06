/**
 * nursery.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景 #1：公爵府 · 育婴室
 * 区域：维斯特利亚公爵府 · 生活西翼（雪瓷柔白 + 奶油香槟金 + 柔粉云蓝）
 *
 * 5 阶段打磨：精制 · 再精细化 · 高质量化 · 创意化 · 检查
 */

export const SCENE_META = {
  id: 'nursery',
  walkBounds: { minX: -14, maxX: 14, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.5, dist: 13.6, fov: 36, lookY: 2.0, minX: -8.5, maxX: 8.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '黄铜星月音乐盒3D星轨旋转与音符光粒',
    '魔力初感·半空漂浮七彩水珠折射光斑',
  ],
};

/* ============================================================================
 * 程序化精细 Canvas 纹理生成器（全部由 tracker.tex 托管，零外部依赖）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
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

/** 1. 中央超大星云金月圆形绒毯纹理（全画布预填暖金底色，彻底消灭透明像素黑圈） */
function createNebulaRugTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  // 第一步：全画布铺满柔和暖金底色，杜绝任意边缘或柱侧采到透明黑像素
  ctx.fillStyle = '#dec9a8';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和珠光云蓝与奶油暖金星云径向底色（严控明度防死白溢出，RGB 柔和通透）
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 256);
  bg.addColorStop(0, '#d4e4f7');
  bg.addColorStop(0.38, '#c5dbf2');
  bg.addColorStop(0.68, '#dcd4ea');
  bg.addColorStop(0.86, '#e8dcc9');
  bg.addColorStop(0.95, '#e2ceb0');
  bg.addColorStop(1, '#dec9a8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 星云柔雾光晕斑块
  const clouds = [
    [195, 190, 95, 'rgba(147,197,253,0.32)'],
    [325, 220, 88, 'rgba(249,168,212,0.24)'],
    [250, 315, 100, 'rgba(196,181,253,0.26)'],
    [265, 170, 74, 'rgba(253,230,138,0.24)'],
  ];
  for (const [x, y, r, col] of clouds) {
    const cg = ctx.createRadialGradient(x, y, 4, x, y, r);
    cg.addColorStop(0, col);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外沿细腻法式蕾丝荷叶滚边与双层金线绣纹
  ctx.strokeStyle = '#faf1df';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const lx = cx + Math.cos(a) * 241;
    const ly = cy + Math.sin(a) * 241;
    ctx.strokeStyle = 'rgba(250,242,224,0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx, ly, 6.2, a - 1.2, a + 1.2);
    ctx.stroke();
  }

  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f5e4bc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 215, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const x = cx + Math.cos(a) * 223.5;
    const y = cy + Math.sin(a) * 223.5;
    ctx.fillStyle = i % 2 === 0 ? '#e6c373' : '#fffaf0';
    ctx.beginPath();
    ctx.arc(x, y, i % 2 === 0 ? 3.8 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 星轨椭圆虚线与中央弯月
  ctx.save();
  ctx.strokeStyle = 'rgba(216,177,92,0.72)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 152, 118, 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 146, 108, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 中央香槟金弯月
  ctx.save();
  ctx.fillStyle = '#e5be63';
  ctx.beginPath();
  ctx.arc(cx - 10, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5effd';
  ctx.beginPath();
  ctx.arc(cx + 12, cy - 10, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 散落烫金四角星与圆点星尘
  const drawStar4 = (sx, sy, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx + r * 0.22, sy - r * 0.22, sx + r, sy);
    ctx.quadraticCurveTo(sx + r * 0.22, sy + r * 0.22, sx, sy + r);
    ctx.quadraticCurveTo(sx - r * 0.22, sy + r * 0.22, sx - r, sy);
    ctx.quadraticCurveTo(sx - r * 0.22, sy - r * 0.22, sx, sy - r);
    ctx.closePath();
    ctx.fill();
  };
  const stars = [
    [cx + 42, cy - 28, 18, '#e8c264'],
    [cx - 95, cy - 68, 14, '#e5bc5f'],
    [cx + 112, cy + 56, 15, '#dfb354'],
    [cx - 88, cy + 92, 12, '#eef2f9'],
    [cx + 84, cy - 104, 11, '#eef2f9'],
    [cx - 20, cy + 132, 13, '#e8c264'],
  ];
  for (const [sx, sy, r, col] of stars) drawStar4(sx, sy, r, col);

  return registerCanvasTex(THREE, tracker, c);
}

/** 1b. 中央圆毯柔密细穗蕾丝环贴图（替代刚性白块流苏） */
function createRugFringeTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 内缘暖金针织滚绳底圈
  ctx.strokeStyle = 'rgba(229,205,158,0.92)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  // 280 根细密丝滑奶油金短穗（带柔美微起伏与羽化尖端）
  for (let i = 0; i < 280; i++) {
    const a = (i / 280) * Math.PI * 2;
    const len = 20 + ((i * 17) % 7);
    const r0 = 223;
    const r1 = r0 + len;
    const x0 = cx + Math.cos(a) * r0;
    const y0 = cy + Math.sin(a) * r0;
    const x1 = cx + Math.cos(a + ((i % 3) - 1) * 0.004) * r1;
    const y1 = cy + Math.sin(a + ((i % 3) - 1) * 0.004) * r1;
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, i % 4 === 0 ? 'rgba(232,202,138,0.88)' : 'rgba(247,236,214,0.86)');
    grad.addColorStop(0.7, 'rgba(245,232,206,0.68)');
    grad.addColorStop(1, 'rgba(245,232,206,0.0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c);
}

/** 1c. 摇篮半透轻盈法式蕾丝帐顶暗纹贴图 */
function createCanopyLaceTexture(THREE, tracker) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fdfbf7';
  ctx.fillRect(0, 0, 256, 256);

  // 细密薄纱网格与淡金刺绣蕾丝花边
  ctx.strokeStyle = 'rgba(222,208,184,0.34)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226,196,126,0.52)';
  ctx.lineWidth = 2.2;
  for (let y = 32; y < 256; y += 56) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 32) {
      ctx.arc(x + 16, y, 16, Math.PI, 0, false);
    }
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 2 });
}

/** 1d. 手工蜜色藤编纹理（供玩具篮使用） */
function createWickerTexture(THREE, tracker) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b98d5c';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 16;
  const colW = 32;
  for (let r = 0; r < 16; r++) {
    const y = r * rowH;
    const offset = (r % 2) * (colW * 0.5);
    for (let x = -colW; x < 256 + colW; x += colW) {
      const gx = x + offset;
      const g = ctx.createLinearGradient(gx, y, gx + colW, y + rowH);
      g.addColorStop(0.0, '#9d7244');
      g.addColorStop(0.35, '#deb886');
      g.addColorStop(0.65, '#cfa470');
      g.addColorStop(1.0, '#8f653b');
      ctx.fillStyle = g;
      ctx.fillRect(gx + 1.5, y + 1.5, colW - 3, rowH - 3);
      ctx.strokeStyle = 'rgba(84,54,28,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx + 1.5, y + 1.5, colW - 3, rowH - 3);
    }
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 2 });
}

/** 2. 索菲亚夫人的育儿手札摊开书页纹理（提瓦特/枫丹风纯矢量异世界花体，零 fillText） */
function createJournalPageTexture(THREE, tracker, H) {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fcf6e8';
  ctx.fillRect(0, 0, 512, 320);

  // 中缝折痕阴影
  const fold = ctx.createLinearGradient(236, 0, 276, 0);
  fold.addColorStop(0, 'rgba(130,100,60,0)');
  fold.addColorStop(0.5, 'rgba(110,80,45,0.28)');
  fold.addColorStop(1, 'rgba(130,100,60,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(236, 0, 40, 320);

  // 烫金内边框
  ctx.strokeStyle = '#d8b464';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 224, 288);
  ctx.strokeRect(272, 16, 224, 288);

  // 左页：枫丹风格纯矢量异世界花体文书块 + 星纹首框 + 火漆印
  if (typeof H?.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 28, 30, 200, 260, {
      size: 11,
      lineHeight: 22,
      lines: 8,
      color: '#6f5236',
      titleColor: '#4c3420',
      accentColor: '#d8b464',
      seed: 912,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      crestBg: '#1d4ed8',
      withWaxSeal: true,
      sealColor: '#b91c2e',
    });
  } else {
    ctx.strokeStyle = 'rgba(120,90,62,0.38)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 84 + i * 22;
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(222 - (i % 3) * 18, y);
      ctx.stroke();
    }
  }

  // 右页淡彩插画：弯月、小水珠与三颗星
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(384, 134, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(373, 123, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(384, 134, 52, 0.2, Math.PI * 1.65);
  ctx.stroke();

  if (typeof H?.drawFantasyScript === 'function') {
    for (let i = 0; i < 4; i++) {
      H.drawFantasyScript(ctx, 294, 212 + i * 20, 178, {
        size: 10.5,
        color: '#7c5d3f',
        accentColor: '#d9b566',
        align: 'left',
        seed: 951 + i * 31,
        density: i === 3 ? 0.62 : 0.84,
      });
    }
  } else {
    ctx.fillStyle = '#7c5d3f';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(298, 206 + i * 18, 172 - (i % 2) * 28, 3);
    }
  }
  return registerCanvasTex(THREE, tracker, c);
}

/** 4. 家族温馨星月蔷薇挂画纹理 */
function createFamilyCrestPaintingTexture(THREE, tracker) {
  const c = makeCanvas(384, 480);
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#dbeafe');
  bg.addColorStop(0.55, '#eff6ff');
  bg.addColorStop(1, '#fce7f3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 480);

  // 柔和花环背景
  ctx.strokeStyle = '#d8b462';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(192, 240, 146, 186, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 新月摇篮剪影
  ctx.fillStyle = '#f3d281';
  ctx.beginPath();
  ctx.arc(192, 232, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eaf2fe';
  ctx.beginPath();
  ctx.arc(218, 214, 62, 0, Math.PI * 2);
  ctx.fill();

  // 三颗守护星（贝蒂 · 爱丽丝 · 希尔维亚）
  const starPts = [
    [138, 134, 16, '#fbbf24'],
    [248, 128, 14, '#f472b6'],
    [194, 336, 19, '#60a5fa'],
  ];
  for (const [x, y, r, col] of starPts) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.35, y - r * 0.35);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.35, y + r * 0.35);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.35, y + r * 0.35);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.35, y - r * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  // 底部花枝
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(192, 248, 118, Math.PI * 0.25, Math.PI * 0.75);
  ctx.stroke();

  return registerCanvasTex(THREE, tracker, c);
}

/** 5. 彩色无字童趣图案积木贴图（星芒/新月/雪花/花朵/王冠/心形纯矢量图腾，零字母零 fillText） */
function createToyBlockTexture(THREE, tracker, motifKey, bgHex, borderHex) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);

  const code = String(motifKey || '0').charCodeAt(0) % 6;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (code === 0) {
    // 八芒星
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? 32 : 12;
      if (i === 0) ctx.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      else ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (code === 1) {
    // 弯月
    ctx.beginPath();
    ctx.arc(64, 64, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.arc(76, 56, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (code === 2) {
    // 六瓣雪晶
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(64, 64, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (code === 3) {
    // 五瓣小花
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI * 0.5;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 16, 64 + Math.sin(a) * 16, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = borderHex;
    ctx.beginPath();
    ctx.arc(64, 64, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (code === 4) {
    // 爱心
    ctx.beginPath();
    ctx.moveTo(64, 90);
    ctx.bezierCurveTo(32, 70, 30, 42, 48, 40);
    ctx.bezierCurveTo(58, 39, 64, 48, 64, 52);
    ctx.bezierCurveTo(64, 48, 70, 39, 80, 40);
    ctx.bezierCurveTo(98, 42, 96, 70, 64, 90);
    ctx.closePath();
    ctx.fill();
  } else {
    // 小皇冠
    ctx.beginPath();
    ctx.moveTo(34, 84);
    ctx.lineTo(38, 46);
    ctx.lineTo(52, 62);
    ctx.lineTo(64, 40);
    ctx.lineTo(76, 62);
    ctx.lineTo(90, 46);
    ctx.lineTo(94, 84);
    ctx.closePath();
    ctx.fill();
  }
  return registerCanvasTex(THREE, tracker, c);
}

/** 6. 清晰暖金琥珀色八分音符实心剪影贴图（零惨白大光晕，NormalBlending 下精致可读） */
function createNoteSpriteTexture(THREE, tracker) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  // 清晰优雅的暖金琥珀实心音符剪影 + 细暗金勾边
  ctx.fillStyle = '#d49a2a';
  ctx.strokeStyle = '#926114';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';

  // 音符椭圆形符头
  ctx.beginPath();
  ctx.ellipse(48, 88, 17, 12.5, -0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 纤细符干与优雅弯符尾
  ctx.beginPath();
  ctx.moveTo(61, 84);
  ctx.lineTo(61, 24);
  ctx.lineTo(69, 24);
  ctx.quadraticCurveTo(100, 32, 96, 62);
  ctx.quadraticCurveTo(85, 46, 69, 45);
  ctx.lineTo(69, 86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 符头内部微弱暖金高光点
  ctx.fillStyle = '#f8dc8a';
  ctx.beginPath();
  ctx.ellipse(44, 84, 5.5, 3.2, -0.34, 0, Math.PI * 2);
  ctx.fill();

  return registerCanvasTex(THREE, tracker, c);
}

/** 7. 柔和爱心星点贴图（用于大白兔开心粒子与风铃星尘） */
function createHeartStarTexture(THREE, tracker) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 58);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(253,210,230,0.62)');
  g.addColorStop(1, 'rgba(253,210,230,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#fff5fa';
  ctx.beginPath();
  ctx.moveTo(64, 22);
  ctx.quadraticCurveTo(72, 56, 106, 64);
  ctx.quadraticCurveTo(72, 72, 64, 106);
  ctx.quadraticCurveTo(56, 72, 22, 64);
  ctx.quadraticCurveTo(56, 56, 64, 22);
  ctx.closePath();
  ctx.fill();
  return registerCanvasTex(THREE, tracker, c);
}

/** 8. 细腻柔软毛绒颗粒纹理（供大白兔玩偶呈现真实长毛绒布艺触感） */
function createPlushFleeceTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#faf4ea';
  ctx.fillRect(0, 0, sz, sz);
  let s = 48271;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const r = 1.2 + rnd() * 2.8;
    const light = rnd() > 0.45;
    ctx.fillStyle = light ? 'rgba(255,252,245,0.22)' : 'rgba(220,206,188,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 4, ry: 4 });
}

/** 9. 10x 洛可可贵族摇篮 · 512×512 菱格拉扣真丝软包套件（含纯 JS Sobel 法线贴图与粗糙度贴图） */
function createDiamondTuftedSilkSuite(THREE, tracker) {
  const nSz = 256;
  const hGrid = new Float32Array(nSz * nSz);
  const nxCells = 4;
  const nyCells = 4;

  for (let py = 0; py < nSz; py++) {
    const v = py / nSz;
    for (let px = 0; px < nSz; px++) {
      const u = px / nSz;
      const a = u * nxCells + v * nyCells;
      const b = u * nxCells - v * nyCells;
      const fa = a - Math.floor(a) - 0.5;
      const fb = b - Math.floor(b) - 0.5;
      const dome = Math.max(0, Math.cos(fa * Math.PI) * Math.cos(fb * Math.PI));
      const da = 0.5 - Math.abs(fa);
      const db = 0.5 - Math.abs(fb);
      const r2 = da * da + db * db;
      const dimple = Math.exp(-r2 * 44.0) * 0.56;
      const edgeDist = Math.min(da, db);
      const crease = Math.exp(-edgeDist * edgeDist * 190.0) * 0.16;
      const pleatAng = Math.atan2(db, da);
      const pleats = Math.sin(pleatAng * 8.0) * Math.exp(-r2 * 20.0) * 0.032;
      const h = Math.max(0, Math.min(1, 0.24 + 0.72 * Math.pow(dome, 0.78) - dimple - crease + pleats));
      hGrid[py * nSz + px] = h;
    }
  }

  // Sobel 3x3 法线图 + 丝绸褶皱粗糙度图（零 DOM 依赖 DataTexture，浏览器与 headless 100% 稳定）
  const normBytes = new Uint8Array(nSz * nSz * 4);
  const roughBytes = new Uint8Array(nSz * nSz * 4);
  const strength = 3.2;
  const sampleH = (x, y) => hGrid[((y + nSz) % nSz) * nSz + ((x + nSz) % nSz)];

  for (let y = 0; y < nSz; y++) {
    for (let x = 0; x < nSz; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const cVal = sampleH(x, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * r + br - tl - 2 * l - bl) * strength;
      const dy = (bl + 2 * b + br - tl - 2 * t - tr) * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, nz);
      const idx = (y * nSz + x) * 4;
      normBytes[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normBytes[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normBytes[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normBytes[idx + 3] = 255;

      const rough = Math.round((0.84 - cVal * 0.40) * 255);
      roughBytes[idx] = rough;
      roughBytes[idx + 1] = rough;
      roughBytes[idx + 2] = rough;
      roughBytes[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normBytes, nSz, nSz, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.needsUpdate = true;
  tracker.tex(normalMap);

  const roughnessMap = new THREE.DataTexture(roughBytes, nSz, nSz, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.needsUpdate = true;
  tracker.tex(roughnessMap);

  // 512×512 珠光奶油香槟真丝拉扣漫反射贴图
  let map = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const sz = 512;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    if (ctx) {
      const bg = ctx.createLinearGradient(0, 0, sz, sz);
      bg.addColorStop(0.0, '#fdf9f2');
      bg.addColorStop(0.5, '#fbf4ec');
      bg.addColorStop(1.0, '#f7efe6');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, sz, sz);

      // 细腻丝绸纬线微光泽
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      for (let y = 0; y < sz; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(sz, y);
        ctx.stroke();
      }

      // 绘制饱满菱格鼓包高光与斜向缝线折痕
      const cellW = sz / nxCells;
      const cellH = sz / nyCells;
      for (let iy = -1; iy <= nyCells + 1; iy++) {
        for (let ix = -1; ix <= nxCells + 1; ix++) {
          for (const half of [0, 0.5]) {
            const cx = (ix + half) * cellW;
            const cy = (iy + half) * cellH;
            const radG = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, cellW * 0.54);
            radG.addColorStop(0.0, 'rgba(255,254,250,0.72)');
            radG.addColorStop(0.58, 'rgba(246,236,225,0.22)');
            radG.addColorStop(0.86, 'rgba(212,192,172,0.28)');
            radG.addColorStop(1.0, 'rgba(182,158,136,0.0)');
            ctx.fillStyle = radG;
            ctx.beginPath();
            ctx.moveTo(cx, cy - cellH * 0.5);
            ctx.lineTo(cx + cellW * 0.5, cy);
            ctx.lineTo(cx, cy + cellH * 0.5);
            ctx.lineTo(cx - cellW * 0.5, cy);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 柔和斜向绗缝暗沟 + 极细香槟金暗线
      for (let k = -nyCells - 1; k <= nxCells + nyCells + 1; k++) {
        ctx.strokeStyle = 'rgba(176,154,132,0.34)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(k * cellW, 0);
        ctx.lineTo((k - nyCells) * cellW, sz);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(k * cellW, 0);
        ctx.lineTo((k + nyCells) * cellW, sz);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(232,202,138,0.26)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(k * cellW, 0);
        ctx.lineTo((k - nyCells) * cellW, sz);
        ctx.stroke();
      }

      // 拉扣凹窝放射褶与微珠光扣底
      for (let iy = 0; iy <= nyCells; iy++) {
        for (let ix = 0; ix <= nxCells; ix++) {
          for (const half of [0, 0.5]) {
            const tx = (ix + half) * cellW;
            const ty = (iy + half) * cellH;
            const pit = ctx.createRadialGradient(tx, ty, 1, tx, ty, 16);
            pit.addColorStop(0.0, 'rgba(138,114,90,0.52)');
            pit.addColorStop(0.45, 'rgba(174,150,126,0.24)');
            pit.addColorStop(1.0, 'rgba(174,150,126,0.0)');
            ctx.fillStyle = pit;
            ctx.beginPath();
            ctx.arc(tx, ty, 16, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#efd28d';
            ctx.beginPath();
            ctx.arc(tx, ty, 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff9ea';
            ctx.beginPath();
            ctx.arc(tx - 1.3, ty - 1.3, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      map = registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 });
    }
  }

  return { map, normalMap, roughnessMap };
}

/** 10. 威尼斯镂空花边刺绣丝绸床裙套件（含 alphaMap 真实扇贝孔眼镂空 + bumpMap 绣花微浮雕） */
function createVenetianLaceValanceSuite(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, alphaMap: null, bumpMap: null };
  }
  const w = 512;
  const h = 256;
  const cMap = makeCanvas(w, h);
  const cAlpha = makeCanvas(w, h);
  const cBump = makeCanvas(w, h);
  const gM = cMap.getContext('2d');
  const gA = cAlpha.getContext('2d');
  const gB = cBump.getContext('2d');
  if (!gM || !gA || !gB) {
    return { map: null, alphaMap: null, bumpMap: null };
  }

  // 1) 上段真丝布面（y: 0..192）
  const silkGrad = gM.createLinearGradient(0, 0, 0, h);
  silkGrad.addColorStop(0.0, '#f5eee2');
  silkGrad.addColorStop(0.18, '#fefbf5');
  silkGrad.addColorStop(0.70, '#fdf8ee');
  silkGrad.addColorStop(1.0, '#fbf3e4');
  gM.fillStyle = silkGrad;
  gM.fillRect(0, 0, w, h);

  gA.fillStyle = '#000000';
  gA.fillRect(0, 0, w, h);
  gA.fillStyle = '#ffffff';
  gA.fillRect(0, 0, w, 198);

  gB.fillStyle = '#7c7c7c';
  gB.fillRect(0, 0, w, h);

  // 竖向极细丝绸暗褶与光泽条纹
  for (let x = 0; x < w; x += 8) {
    const shade = (Math.sin(x * 0.24) * 0.5 + 0.5);
    gM.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(212,196,174,0.14)';
    gM.fillRect(x, 0, 4, 210);
    gB.fillStyle = shade > 0.5 ? '#8e8e8e' : '#6c6c6c';
    gB.fillRect(x, 0, 4, 210);
  }

  // 香槟金与浅冰蓝绣花卷草细带（y = 148..172）
  gM.fillStyle = 'rgba(229,198,128,0.48)';
  gM.fillRect(0, 148, w, 3);
  gM.fillRect(0, 174, w, 3);
  gM.fillStyle = 'rgba(182,212,248,0.34)';
  gM.fillRect(0, 152, w, 20);
  gB.fillStyle = '#b4b4b4';
  gB.fillRect(0, 148, w, 3);
  gB.fillRect(0, 174, w, 3);

  const scallops = 8;
  const sw = w / scallops;
  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    // 绣花藤蔓小星莲
    gM.strokeStyle = '#d9b562';
    gM.lineWidth = 2.0;
    gM.beginPath();
    gM.arc(cx, 162, 11, Math.PI * 1.1, Math.PI * 1.9);
    gM.stroke();
    gM.fillStyle = '#f2d896';
    gM.beginPath();
    gM.arc(cx, 162, 3.6, 0, Math.PI * 2);
    gM.fill();
    gB.fillStyle = '#e0e0e0';
    gB.beginPath();
    gB.arc(cx, 162, 4.5, 0, Math.PI * 2);
    gB.fill();

    // 2) 下摆威尼斯扇贝蕾丝拱形（真实透明底轮廓）
    gA.fillStyle = '#ffffff';
    gA.beginPath();
    gA.arc(cx, 198, sw * 0.50, 0, Math.PI, false);
    gA.closePath();
    gA.fill();

    // 扇贝圆弧精致针脚描边与小珠边（picot）
    gM.strokeStyle = '#efe3c6';
    gM.lineWidth = 5.5;
    gM.beginPath();
    gM.arc(cx, 198, sw * 0.47, 0.06, Math.PI - 0.06, false);
    gM.stroke();
    gM.strokeStyle = '#dec07a';
    gM.lineWidth = 1.8;
    gM.beginPath();
    gM.arc(cx, 198, sw * 0.42, 0.12, Math.PI - 0.12, false);
    gM.stroke();

    gB.strokeStyle = '#ececec';
    gB.lineWidth = 5;
    gB.beginPath();
    gB.arc(cx, 198, sw * 0.47, 0.06, Math.PI - 0.06, false);
    gB.stroke();

    // 镂空孔眼刺绣（broderie anglaise）：中央水滴孔眼 + 两侧圆孔眼
    const eyelets = [
      [cx, 208, 6.2, 8.8],
      [cx - 15, 201, 4.0, 4.4],
      [cx + 15, 201, 4.0, 4.4],
      [cx, 187, 3.2, 3.2],
    ];
    for (const [ex, ey, rx, ry] of eyelets) {
      gA.fillStyle = '#000000';
      gA.beginPath();
      gA.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      gA.fill();

      gM.strokeStyle = '#fffdf8';
      gM.lineWidth = 2.6;
      gM.beginPath();
      gM.ellipse(ex, ey, rx + 1.4, ry + 1.4, 0, 0, Math.PI * 2);
      gM.stroke();

      gB.strokeStyle = '#f5f5f5';
      gB.lineWidth = 2.8;
      gB.beginPath();
      gB.ellipse(ex, ey, rx + 1.5, ry + 1.5, 0, 0, Math.PI * 2);
      gB.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  tracker.tex(map);

  const alphaMap = new THREE.CanvasTexture(cAlpha);
  alphaMap.wrapS = THREE.RepeatWrapping;
  alphaMap.wrapT = THREE.ClampToEdgeWrapping;
  alphaMap.needsUpdate = true;
  tracker.tex(alphaMap);

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;
  tracker.tex(bumpMap);

  return { map, alphaMap, bumpMap };
}

/** 11. 维斯特利亚公爵府霜莲星纹刺绣真丝绗缝锦被贴图套件（map + bumpMap） */
function createVesteriaQuiltDuvetSuite(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null };
  }
  const sz = 512;
  const cMap = makeCanvas(sz, sz);
  const cBump = makeCanvas(sz, sz);
  const gM = cMap.getContext('2d');
  const gB = cBump.getContext('2d');
  if (!gM || !gB) return { map: null, bumpMap: null };

  // 柔和柔粉象牙白真丝渐变底面 + 冰蓝绸缎宽滚边
  gM.fillStyle = '#c9dff7';
  gM.fillRect(0, 0, sz, sz);
  const innerGrad = gM.createRadialGradient(sz * 0.5, sz * 0.5, 24, sz * 0.5, sz * 0.5, sz * 0.46);
  innerGrad.addColorStop(0.0, '#fff9f5');
  innerGrad.addColorStop(0.55, '#fae8ee');
  innerGrad.addColorStop(1.0, '#f4dce6');
  gM.fillStyle = innerGrad;
  gM.fillRect(36, 36, sz - 72, sz - 72);

  gB.fillStyle = '#8a8a8a';
  gB.fillRect(0, 0, sz, sz);

  // 细密菱格绗缝压线（马特拉塞 matelassé 效果）
  gM.save();
  gM.beginPath();
  gM.rect(40, 40, sz - 80, sz - 80);
  gM.clip();
  gB.save();
  gB.beginPath();
  gB.rect(40, 40, sz - 80, sz - 80);
  gB.clip();

  const step = 36;
  gM.strokeStyle = 'rgba(204,174,178,0.44)';
  gM.lineWidth = 1.6;
  gB.strokeStyle = '#383838';
  gB.lineWidth = 3.2;
  for (let k = -sz; k < sz * 2; k += step) {
    gM.beginPath();
    gM.moveTo(k, 0);
    gM.lineTo(k + sz, sz);
    gM.moveTo(k, 0);
    gM.lineTo(k - sz, sz);
    gM.stroke();

    gB.beginPath();
    gB.moveTo(k, 0);
    gB.lineTo(k + sz, sz);
    gB.moveTo(k, 0);
    gB.lineTo(k - sz, sz);
    gB.stroke();
  }
  gM.restore();
  gB.restore();

  // 双层香槟金丝缎刺绣框边
  gM.strokeStyle = '#dfb966';
  gM.lineWidth = 6;
  gM.strokeRect(36, 36, sz - 72, sz - 72);
  gM.strokeStyle = '#f5e1a8';
  gM.lineWidth = 2.4;
  gM.strokeRect(48, 48, sz - 96, sz - 96);
  gB.strokeStyle = '#e0e0e0';
  gB.lineWidth = 6;
  gB.strokeRect(36, 36, sz - 72, sz - 72);

  // 中央维斯特利亚霜莲与公爵八芒星刺绣徽章
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  gM.strokeStyle = '#d9b25f';
  gM.lineWidth = 3.2;
  gM.beginPath();
  gM.ellipse(cx, cy, 118, 92, 0, 0, Math.PI * 2);
  gM.stroke();
  gB.strokeStyle = '#e8e8e8';
  gB.lineWidth = 4;
  gB.beginPath();
  gB.ellipse(cx, cy, 118, 92, 0, 0, Math.PI * 2);
  gB.stroke();

  // 桂冠叶饰绕椭圆徽圈
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const lx = cx + Math.cos(a) * 118;
    const ly = cy + Math.sin(a) * 92;
    gM.save();
    gM.translate(lx, ly);
    gM.rotate(a + Math.PI * 0.5);
    gM.fillStyle = i % 2 === 0 ? '#e3c06c' : '#9cc5f2';
    gM.beginPath();
    gM.ellipse(0, 0, 4.5, 9.5, 0, 0, Math.PI * 2);
    gM.fill();
    gM.restore();
  }

  // 六瓣银蓝霜莲刺绣
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2 - Math.PI * 0.5;
    gM.save();
    gM.translate(cx, cy);
    gM.rotate(a);
    const pg = gM.createLinearGradient(0, -10, 0, -64);
    pg.addColorStop(0.0, '#7eb4ef');
    pg.addColorStop(0.55, '#d2e8fc');
    pg.addColorStop(1.0, '#ffffff');
    gM.fillStyle = pg;
    gM.beginPath();
    gM.moveTo(0, -8);
    gM.bezierCurveTo(18, -22, 16, -50, 0, -64);
    gM.bezierCurveTo(-16, -50, -18, -22, 0, -8);
    gM.closePath();
    gM.fill();
    gM.strokeStyle = '#d9b35e';
    gM.lineWidth = 1.8;
    gM.stroke();
    gM.restore();

    gB.save();
    gB.translate(cx, cy);
    gB.rotate(a);
    gB.fillStyle = '#efefef';
    gB.beginPath();
    gB.ellipse(0, -34, 10, 24, 0, 0, Math.PI * 2);
    gB.fill();
    gB.restore();
  }

  // 八芒香槟金公爵星芯
  gM.fillStyle = '#ecc973';
  gM.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 22 : 8.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) gM.moveTo(x, y);
    else gM.lineTo(x, y);
  }
  gM.closePath();
  gM.fill();
  gM.fillStyle = '#fffef8';
  gM.beginPath();
  gM.arc(cx, cy, 5.5, 0, Math.PI * 2);
  gM.fill();

  // 四角散落小绣星
  const cornerStars = [[94, 94], [418, 94], [94, 418], [418, 418]];
  for (const [sx, sy] of cornerStars) {
    gM.fillStyle = '#e5c16c';
    gM.beginPath();
    gM.moveTo(sx, sy - 14);
    gM.quadraticCurveTo(sx + 3, sy - 3, sx + 14, sy);
    gM.quadraticCurveTo(sx + 3, sy + 3, sx, sy + 14);
    gM.quadraticCurveTo(sx - 3, sy + 3, sx - 14, sy);
    gM.quadraticCurveTo(sx - 3, sy - 3, sx, sy - 14);
    gM.closePath();
    gM.fill();
  }

  const map = registerCanvasTex(THREE, tracker, cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;
  tracker.tex(bumpMap);
  return { map, bumpMap };
}

/** 12. 华盖轻透星点欧根纱与威尼斯扇贝蕾丝边贴图（RGBA 透明通道） */
function createOrganzaStarTulleTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 轻盈透明象牙白欧根纱基底
  ctx.clearRect(0, 0, sz, sz);
  ctx.fillStyle = 'rgba(253,251,247,0.34)';
  ctx.fillRect(0, 0, sz, sz);

  // 极细薄纱网眼经纬线
  ctx.strokeStyle = 'rgba(255,253,248,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < sz; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, sz);
    ctx.moveTo(0, i);
    ctx.lineTo(sz, i);
    ctx.stroke();
  }

  // 散落珠光星点与细碎金星亮片
  let seed = 9137;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 110; i++) {
    const x = 14 + rnd() * (sz - 64);
    const y = 18 + rnd() * (sz - 96);
    if (i % 4 === 0) {
      const r = 3.5 + rnd() * 3.2;
      ctx.fillStyle = 'rgba(246,222,160,0.82)';
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.25, y - r * 0.25, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.25, y + r * 0.25, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.25, y + r * 0.25, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.25, y - r * 0.25, x, y - r);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,252,244,0.72)';
      ctx.beginPath();
      ctx.arc(x, y, 1.3 + rnd() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 底部双层扇贝蕾丝滚边（y: 438..506）
  ctx.strokeStyle = 'rgba(240,214,148,0.84)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 444);
  ctx.lineTo(sz, 444);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,253,248,0.68)';
  ctx.strokeStyle = 'rgba(255,253,248,0.92)';
  ctx.lineWidth = 2.6;
  for (let x = 0; x < sz; x += 32) {
    ctx.beginPath();
    ctx.arc(x + 16, 460, 15, 0, Math.PI, false);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(238,208,136,0.85)';
    ctx.beginPath();
    ctx.arc(x + 16, 466, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,253,248,0.68)';
  }

  // 前开帘缘纵向精致蕾丝花边（x: 454..510，对应 u -> 1 开帘边缘）
  ctx.strokeStyle = 'rgba(240,214,148,0.84)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(462, 0);
  ctx.lineTo(462, sz);
  ctx.stroke();
  for (let y = 0; y < sz; y += 28) {
    ctx.fillStyle = 'rgba(255,253,248,0.72)';
    ctx.strokeStyle = 'rgba(255,253,248,0.94)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(478, y + 14, 13, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(238,208,136,0.82)';
    ctx.beginPath();
    ctx.arc(482, y + 14, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c);
}

/* ============================================================================
 * 主场景构建器
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const animatedMarkers = [];
  const wallLights = [];

  // 安全读取 GPT 博物馆油画贴图（共享缓存绝不 clone/不入 tracker.tex，兼容异步加载升级）
  function resolveArtTex(key) {
    try {
      const res = worldTex?.artTexture?.(key);
      if (!res) return null;
      return res.isTexture ? res : (res.map || null);
    } catch (_) {
      return null;
    }
  }

  // 安全读取纯净整石 carvedMarble PBR 通道（兼容函数与属性注册，绝不回退 ashlar 砖缝）
  function resolveCarvedMarbleSuite() {
    let raw = null;
    try {
      if (typeof worldTex?.carvedMarble === 'function') raw = worldTex.carvedMarble();
    } catch (_) {
      raw = null;
    }
    const marblePbr = (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null) || {};
    const libMarble = texLib?.marble || null;
    return {
      map: raw?.isTexture ? raw : (raw?.map || libMarble?.map || null),
      normalMap: raw?.normalMap || raw?.userData?.normalMap || worldTex?.normals?.carvedMarble || marblePbr.normalMap || worldTex?.normals?.marble || libMarble?.normalMap || null,
      roughnessMap: raw?.roughnessMap || raw?.userData?.roughnessMap || worldTex?.roughness?.carvedMarble || marblePbr.roughnessMap || worldTex?.roughness?.marble || libMarble?.roughnessMap || null,
    };
  }
  const carvedMarbleSuite = resolveCarvedMarbleSuite();

  // 安全 PBR 法线/粗糙度挂载工具（兼容缺失字段，克隆贴图绝不污染全局缓存）
  function applyPbrMaps(mat, tex, kind = 'plaster', { rx = 1, ry = 1, normalScale = 0.42, useRoughness = true } = {}) {
    const baseN = tex?.userData?.normalMap || worldTex?.normals?.[kind] || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
    if (baseN) {
      if (rx !== 1 || ry !== 1) {
        const nc = baseN.clone();
        nc.wrapS = THREE.RepeatWrapping;
        nc.wrapT = THREE.RepeatWrapping;
        nc.repeat.set(rx, ry);
        nc.needsUpdate = true;
        tracker.tex(nc);
        mat.normalMap = nc;
      } else {
        mat.normalMap = baseN;
      }
      if (mat.normalScale && typeof mat.normalScale.set === 'function') {
        mat.normalScale.set(normalScale, normalScale);
      }
    }
    if (useRoughness) {
      const baseR = tex?.userData?.roughnessMap || worldTex?.roughness?.[kind] || null;
      if (baseR) {
        if (rx !== 1 || ry !== 1) {
          const rc = baseR.clone();
          rc.wrapS = THREE.RepeatWrapping;
          rc.wrapT = THREE.RepeatWrapping;
          rc.repeat.set(rx, ry);
          rc.needsUpdate = true;
          tracker.tex(rc);
          mat.roughnessMap = rc;
        } else {
          mat.roughnessMap = baseR;
        }
      }
    }
    return mat;
  }

  // 安全车花旋转体辅助（保证最小半径 >= 0.003，绝无 NaN 法线）
  function makeLatheGeo(pairs, segs = 18) {
    const pts = pairs.map(([r, y]) => new THREE.Vector2(Math.max(0.003, r), y));
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(8, segs)));
  }

  // 凡尔赛真 3D 倒角镂空护墙框（外框减去内孔 ExtrudeGeometry）
  function makeBeveledFrameGeo(w, h, border = 0.08, depth = 0.036, bevel = 0.014) {
    const hw = Math.max(0.12, w * 0.5);
    const hh = Math.max(0.12, h * 0.5);
    const b = Math.min(border, hw * 0.45, hh * 0.45);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-hw + b, -hh + b);
    hole.lineTo(hw - b, -hh + b);
    hole.lineTo(hw - b, hh - b);
    hole.lineTo(-hw + b, hh - b);
    hole.closePath();
    shape.holes.push(hole);
    return tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
  }

  // 巴洛克椭圆形多阶倒角镀金框
  function makeOvalFrameGeo(rx, ry, border = 0.11, depth = 0.055, bevel = 0.022) {
    const outer = new THREE.Shape();
    outer.absellipse(0, 0, Math.max(0.15, rx), Math.max(0.15, ry), 0, Math.PI * 2, false, 0);
    const inner = new THREE.Path();
    inner.absellipse(0, 0, Math.max(0.08, rx - border), Math.max(0.08, ry - border), 0, Math.PI * 2, true, 0);
    outer.holes.push(inner);
    return tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 32,
    }));
  }

  // 柔和丝绸非均匀自然垂褶帷幔几何（打破机械正弦瓦楞管感，腰部平滑收拢贴合丝带 + 落地自然散摆）
  function makePleatedCurtainGeo(w, h, { pleats = 5, foldDepth = 0.044, side = 1, tieBackY = 0.56, pinch = 0.36 } = {}) {
    const geo = new THREE.PlaneGeometry(Math.max(0.2, w), Math.max(0.2, h), 38, 30);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / w + 0.5; // 0..1
      const downT = 0.5 - y / h; // 0 顶部 -> 1 底部
      const edgeFade = Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
      // 非均匀布褶相位微扭，使每一道垂褶宽窄与深浅自然错落，彻底告别 PVC 规则瓦楞管
      const uWarp = u + 0.042 * Math.sin(u * Math.PI * 2.0 + side * 0.4) + 0.018 * Math.cos(u * Math.PI * 3.0);
      const waist = pinch > 0 ? Math.exp(-Math.pow((downT - tieBackY) / 0.145, 2)) : 0;
      const cinchDamp = 1.0 - waist * 0.46;
      const wave1 = Math.sin(uWarp * pleats * Math.PI * 2) * foldDepth * (0.34 + 0.66 * downT) * (0.62 + 0.38 * edgeFade);
      const wave2 = Math.sin(uWarp * (pleats - 1.35) * Math.PI * 2 + 1.15) * (foldDepth * 0.30 * (0.3 + 0.7 * downT));
      const wave3 = Math.cos(uWarp * (pleats + 1.65) * Math.PI * 2 - 0.55) * (foldDepth * 0.14 * downT);
      let z = (wave1 + wave2 + wave3) * cinchDamp + Math.sin(downT * Math.PI) * 0.022;
      if (pinch > 0) {
        const outerEdge = side * (w * 0.34);
        x = x + (outerEdge - x) * waist * pinch;
        const flare = Math.max(0, (downT - tieBackY) / Math.max(0.1, 1 - tieBackY));
        x *= 1.0 + flare * 0.10;
        z += waist * 0.036;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 真实多层花瓣立体雕塑花束与车花瓷瓶（彻底消灭球体/十二面体假花）
  const leafBladeShape = new THREE.Shape();
  leafBladeShape.moveTo(0, 0);
  leafBladeShape.quadraticCurveTo(0.052, 0.045, 0.036, 0.115);
  leafBladeShape.quadraticCurveTo(0.012, 0.158, 0, 0.185);
  leafBladeShape.quadraticCurveTo(-0.012, 0.158, -0.036, 0.115);
  leafBladeShape.quadraticCurveTo(-0.052, 0.045, 0, 0);
  const sculptedLeafGeo = tracker.geo(new THREE.ShapeGeometry(leafBladeShape, 6));

  const rosePetalShape = new THREE.Shape();
  rosePetalShape.moveTo(0, 0);
  rosePetalShape.bezierCurveTo(0.045, 0.015, 0.052, 0.068, 0.022, 0.088);
  rosePetalShape.quadraticCurveTo(0, 0.096, -0.022, 0.088);
  rosePetalShape.bezierCurveTo(-0.052, 0.068, -0.045, 0.015, 0, 0);
  const sculptedPetalGeo = tracker.geo(new THREE.ShapeGeometry(rosePetalShape, 6));

  function buildSculptedBouquet({ vaseMat, rimMat, leafMat, bloomMats, style = 'hydrangea', vaseScale = 1.0 }) {
    const bg = new THREE.Group();
    // 车花古典束腰双耳瓷花瓶
    const vaseGeo = makeLatheGeo([
      [0.095 * vaseScale, 0.0],
      [0.115 * vaseScale, 0.022 * vaseScale],
      [0.078 * vaseScale, 0.058 * vaseScale],
      [0.155 * vaseScale, 0.145 * vaseScale],
      [0.168 * vaseScale, 0.215 * vaseScale],
      [0.112 * vaseScale, 0.285 * vaseScale],
      [0.092 * vaseScale, 0.335 * vaseScale],
      [0.128 * vaseScale, 0.375 * vaseScale],
      [0.114 * vaseScale, 0.382 * vaseScale],
    ], 18);
    const vaseMesh = new THREE.Mesh(vaseGeo, vaseMat);
    vaseMesh.castShadow = true;
    bg.add(vaseMesh);

    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122 * vaseScale, 0.012 * vaseScale, 8, 20)), rimMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.372 * vaseScale;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108 * vaseScale, 0.012 * vaseScale, 8, 20)), rimMat);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.018 * vaseScale;
    bg.add(rim, footRing);

    const neckY = 0.35 * vaseScale;
    // 环形展开真实叶瓣
    for (let li = 0; li < 9; li++) {
      const a = (li / 9) * Math.PI * 2 + 0.2;
      const leaf = new THREE.Mesh(sculptedLeafGeo, leafMat);
      leaf.scale.setScalar((0.95 + (li % 3) * 0.18) * vaseScale);
      leaf.position.set(Math.cos(a) * 0.07 * vaseScale, neckY + 0.02 * vaseScale, Math.sin(a) * 0.07 * vaseScale);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI * 0.5;
      leaf.rotation.x = 0.85 + (li % 2) * 0.26;
      bg.add(leaf);
    }

    const stemCount = style === 'hydrangea' ? 6 : 7;
    for (let si = 0; si < stemCount; si++) {
      const a = (si / stemCount) * Math.PI * 2 + (si % 2) * 0.25;
      const spread = (si === 0 ? 0.02 : 0.13 + (si % 2) * 0.05) * vaseScale;
      const topY = neckY + (si === 0 ? 0.28 : 0.19 + (si % 3) * 0.045) * vaseScale;
      const endX = Math.cos(a) * spread;
      const endZ = Math.sin(a) * spread;
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(endX * 0.2, neckY - 0.05 * vaseScale, endZ * 0.2),
        new THREE.Vector3(endX * 0.65, (neckY + topY) * 0.52, endZ * 0.65),
        new THREE.Vector3(endX, topY, endZ)
      );
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.008 * vaseScale, 5, false)), leafMat);
      bg.add(stem);

      const bHead = new THREE.Group();
      bHead.position.set(endX, topY, endZ);
      bHead.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
      const pMat = bloomMats[si % bloomMats.length];

      if (style === 'hydrangea') {
        // 绣球多瓣十字小花簇（5 朵 4 瓣独立花萼微花组成自然绣球簇）
        for (let fi = 0; fi < 5; fi++) {
          const fa = (fi / 5) * Math.PI * 2;
          const fr = fi === 0 ? 0 : 0.048 * vaseScale;
          const fx = Math.cos(fa) * fr;
          const fy = fi === 0 ? 0.024 * vaseScale : 0.005 * vaseScale;
          const fz = Math.sin(fa) * fr;
          for (let p = 0; p < 4; p++) {
            const pa = (p / 4) * Math.PI * 2 + fi * 0.4;
            const pet = new THREE.Mesh(sculptedPetalGeo, pMat);
            pet.scale.setScalar(0.56 * vaseScale);
            pet.position.set(fx, fy, fz);
            pet.rotation.order = 'YXZ';
            pet.rotation.y = pa;
            pet.rotation.x = 1.08;
            bHead.add(pet);
          }
        }
      } else {
        // 多层卷瓣古典玫瑰（内圈 4 瓣 + 外圈 6 瓣错落绽放）
        for (let ring = 0; ring < 2; ring++) {
          const cnt = ring === 0 ? 4 : 6;
          for (let p = 0; p < cnt; p++) {
            const pa = (p / cnt) * Math.PI * 2 + ring * 0.52;
            const pet = new THREE.Mesh(sculptedPetalGeo, pMat);
            pet.scale.setScalar((ring === 0 ? 0.55 : 0.82) * vaseScale);
            pet.position.set(Math.cos(pa) * (ring === 0 ? 0.008 : 0.018) * vaseScale, ring * 0.004 * vaseScale, Math.sin(pa) * (ring === 0 ? 0.008 : 0.018) * vaseScale);
            pet.rotation.order = 'YXZ';
            pet.rotation.y = -pa + Math.PI * 0.5;
            pet.rotation.x = ring === 0 ? 0.42 : 0.92;
            bHead.add(pet);
          }
        }
      }
      bg.add(bHead);
    }
    return bg;
  }

  // 通用材质调色板（维斯特利亚公爵府 · 生活西翼统一视觉语言 + 安全 PBR 法线/粗糙度）
  const matPorcelain = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    roughness: 0.62,
    metalness: 0.05,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.28 });
  const matCream = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8f1e5,
    roughness: 0.72,
    metalness: 0.04,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.34 });
  const matMarbleSlab = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f8fc,
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    roughness: 0.40,
    metalness: 0.07,
  })), carvedMarbleSuite.map, 'marble', { rx: 2, ry: 2, normalScale: 0.30 });
  const matCarvedMarble = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    roughness: 0.46,
    metalness: 0.06,
  })), carvedMarbleSuite.map, 'marble', { rx: 1, ry: 1, normalScale: 0.28 });
  const matGold = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.34,
    metalness: 0.84,
  })), null, 'iron', { normalScale: 0.24 });
  const matSoftGold = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf3dca2,
    roughness: 0.42,
    metalness: 0.72,
  })), null, 'iron', { normalScale: 0.22 });
  const matPaleOak = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcc5a4,
    roughness: 0.76,
    metalness: 0.05,
  })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.48 });
  const matCloudBlue = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9d6f6,
    roughness: 0.82,
    metalness: 0.04,
    side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 2, ry: 2, normalScale: 0.42 });
  const matBlushPink = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6d5e0,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 2, ry: 2, normalScale: 0.42 });
  const matVelvetBlue = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x99bce8,
    roughness: 0.88,
    metalness: 0.03,
    side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 2, ry: 2, normalScale: 0.52 });
  const matBrass = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd7ab4c,
    roughness: 0.32,
    metalness: 0.88,
  })), null, 'iron', { normalScale: 0.26 });

  // ==========================================================================
  // 阶段 1（精制）：封闭完整建筑空间、地板、星云圆毯、锦缎墙体、藻井天花板
  // ==========================================================================

  // 1.1 自绘 512×512 丝缎抛光淡橡木宽板拼花地板三通道 PBR（温润板面 0.38–0.56 错落光泽，木孔/倒角 0.58–0.74，深 V 木缝 0.90–0.96 哑光，零塑料反光）
  function makeNurseryPaleParquetSuite(rx = 8.4, ry = 3.4) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 512;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas'); cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas'); cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas'); cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }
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
    const makePeriodicN = (px, py, s) => {
      const st = px + 1;
      const tbl = new Float32Array(st * (py + 1));
      for (let y = 0; y < py; y++) {
        for (let x = 0; x < px; x++) tbl[y * st + x] = hash2i(x, y, s);
        tbl[y * st + px] = tbl[y * st];
      }
      for (let x = 0; x <= px; x++) tbl[py * st + x] = tbl[x];
      return (u, v) => {
        const fx = u * px, fy = v * py;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const ix = ((x0 % px) + px) % px, iy = ((y0 % py) + py) % py;
        const i0 = iy * st + ix;
        const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
        const b = tbl[i0 + st] + (tbl[i0 + st + 1] - tbl[i0 + st]) * sx;
        return a + (b - a) * sy;
      };
    };
    const fiberN = makePeriodicN(8, 48, 72103);
    const poreN = makePeriodicN(16, 96, 72137);
    const waxN = makePeriodicN(8, 8, 72169);
    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data, rDst = rImg.data, nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    const rows = 8;
    const cols = 2;
    const grooveCross = 0.034;
    const bevelCross = 0.078;
    const grooveEnd = 0.0082;
    const bevelEnd = 0.019;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const fy = v * rows;
      const ryIdx = Math.floor(fy) % rows;
      const ly = fy - Math.floor(fy);
      const rowShift = ((ryIdx * 0.415) % 1.0);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const fx = ((u + rowShift) % 1.0) * cols;
        const cxIdx = Math.floor(fx) % cols;
        const lx = fx - Math.floor(fx);

        const h1 = hash2i(cxIdx, ryIdx, 72211);
        const h2 = hash2i(cxIdx, ryIdx, 72229);
        const h3 = hash2i(cxIdx, ryIdx, 72253);
        const h4 = hash2i(cxIdx, ryIdx, 72277);
        const plankTone = 1.0 + (h1 - 0.5) * 0.145;
        const plankWarm = (h2 - 0.5) * 12.0;
        const plankGloss = (h3 - 0.5) * 0.088;
        const plankH = (h4 - 0.5) * 0.032;

        const dCross = Math.min(ly, 1.0 - ly);
        const dEnd = Math.min(lx, 1.0 - lx);
        const maskCross = smoothstep(grooveCross * 0.5, grooveCross * 1.15, dCross);
        const maskEnd = smoothstep(grooveEnd * 0.5, grooveEnd * 1.15, dEnd);
        const plankMask = maskCross * maskEnd;
        const bevelRamp = Math.min(
          smoothstep(grooveCross, grooveCross + bevelCross, dCross),
          smoothstep(grooveEnd, grooveEnd + bevelEnd, dEnd)
        );
        const seamAO = Math.min(
          smoothstep(grooveCross * 0.35, grooveCross + bevelCross * 2.1, dCross),
          smoothstep(grooveEnd * 0.35, grooveEnd + bevelEnd * 2.1, dEnd)
        );

        const lu = (lx + h1 * 0.73) % 1.0;
        const lv = (ly + h2 * 0.59) % 1.0;
        const fNoise = fiberN(lu, lv);
        const pNoise = poreN(lu, lv);
        const wMod = waxN(u, v);
        const speck = hash2i(x, y, 72307);

        const cathedral = Math.sin(lv * 9.8 + Math.sin(lu * Math.PI * 2.0 + h3 * 6.28) * 1.35 + (fNoise - 0.5) * 2.9);
        const ringBand = smoothstep(-0.34, 0.72, cathedral);
        const darkPore = pNoise < 0.16 ? (0.16 - pNoise) / 0.16 : 0.0;
        const fineStreak = (fNoise - 0.5) * 1.0;

        const grainH = (ringBand - 0.5) * 0.044 + fineStreak * 0.024 - darkPore * 0.058 + (speck - 0.5) * 0.010;
        const boardH = 0.72 + plankH + bevelRamp * 0.13 + grainH;
        const grooveH = 0.14 + (speck - 0.5) * 0.02;
        height[rowBase + x] = clamp01(lerp(grooveH, boardH, plankMask));

        // 温润晨阳浅橡木色阶（浅奶油白橡 + 柔蜂蜜木纹 + 浅核桃木缝 AO）
        const grainCol = (ringBand - 0.5) * 15 + fineStreak * 9 - darkPore * 19;
        let wr = (218 + plankWarm * 0.52) * plankTone + grainCol * 0.95;
        let wg = (194 + plankWarm * 0.28) * plankTone + grainCol * 0.82;
        let wb = (158 - plankWarm * 0.32) * plankTone + grainCol * 0.64;
        const hiRim = (1.0 - smoothstep(grooveCross, grooveCross + bevelCross * 1.1, ly)) * plankMask;
        const loRim = (1.0 - smoothstep(grooveCross, grooveCross + bevelCross * 1.1, 1.0 - ly)) * plankMask;
        const rimDelta = hiRim * 8.5 - loRim * 10.5;
        const aoMul = 0.80 + seamAO * 0.20;
        wr = (wr + rimDelta) * aoMul;
        wg = (wg + rimDelta * 0.88) * aoMul;
        wb = (wb + rimDelta * 0.72) * aoMul;

        const r = lerp(96, wr, plankMask);
        const g = lerp(78, wg, plankMask);
        const b = lerp(58, wb, plankMask);

        // 温润哑光浅橡木板面 0.60–0.78，导管/倒角 0.72–0.86，深 V 木缝 0.90–0.96
        let woodFaceRough =
          0.660 +
          plankGloss +
          (1.0 - ringBand) * 0.062 +
          (wMod - 0.5) * 0.052 +
          (speck - 0.5) * 0.020;
        woodFaceRough = Math.max(0.60, Math.min(0.78, woodFaceRough));
        const woodRough = Math.min(0.86, woodFaceRough + darkPore * 0.14 + (1.0 - seamAO) * 0.14);
        const grooveRough = Math.max(0.90, Math.min(0.96, 0.935 + (speck - 0.5) * 0.032));
        const rb = (clamp01(lerp(grooveRough, woodRough, plankMask)) * 255 + 0.5) | 0;

        const p = (rowBase + x) << 2;
        mDst[p] = clamp255(r) | 0; mDst[p + 1] = clamp255(g) | 0; mDst[p + 2] = clamp255(b) | 0; mDst[p + 3] = 255;
        rDst[p] = rb; rDst[p + 1] = rb; rDst[p + 2] = rb; rDst[p + 3] = 255;
      }
    }

    const nStrength = 2.85;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) & (sz - 1), yp = (y + 1) & (sz - 1);
      const rowM = ym * sz, rowC = y * sz, rowP = yp * sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) & (sz - 1), xp = (x + 1) & (sz - 1);
        const gx = (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
        const gy = (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
        let nx = -gx * nStrength, ny = -gy * nStrength, nz = 1.0;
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
    const wrapP = (canvas, isColor) => {
      const t = tracker.tex(new THREE.CanvasTexture(canvas));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return { map: wrapP(cMap, true), normalMap: wrapP(cNorm, false), roughnessMap: wrapP(cRough, false) };
  }

  const nurseryParquetSuite = makeNurseryPaleParquetSuite(8.4, 3.4);
  const floorTex = nurseryParquetSuite.map || (() => {
    const t = worldTex.woodPlanks('pale').map.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10.0, 4.0);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();

  const floorMat = nurseryParquetSuite.normalMap
    ? tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      normalMap: nurseryParquetSuite.normalMap,
      normalScale: new THREE.Vector2(0.80, 0.80),
      roughnessMap: nurseryParquetSuite.roughnessMap,
      roughness: 1.0,
      metalness: 0.015,
      envMapIntensity: 0.28,
    }))
    : applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf2e6,
      map: floorTex,
      roughness: 1.0,
      metalness: 0.015,
      envMapIntensity: 0.28,
    })), floorTex, 'walnut', { rx: 10.0, ry: 4.0, normalScale: 0.78 });
  if (!nurseryParquetSuite.normalMap) {
    if (floorMat.normalMap) floorMat.normalMap.anisotropy = 8;
    if (floorMat.roughnessMap) floorMat.roughnessMap.anisotropy = 8;
    floorMat.customProgramCacheKey = () => 'nursery_satin_oak_floor_v3';
    floorMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          #ifdef USE_MAP
            float plankMacro = sin(vMapUv.x * 1.29 + sin(vMapUv.y * 2.07) * 1.35) * 0.5
              + cos(vMapUv.y * 1.83 - vMapUv.x * 0.69) * 0.5;
            float plankLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            float seamAO = mix(0.86, 1.0, smoothstep(0.015, 0.068, plankLuma));
            vec3 toneShift = vec3(1.0 + plankMacro * 0.068, 1.0 + plankMacro * 0.054, 1.0 + plankMacro * 0.034);
            diffuseColor.rgb *= toneShift * seamAO;
          #endif`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = roughness;
          #ifdef USE_ROUGHNESSMAP
            vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
            float waxWave = sin(vRoughnessMapUv.x * 1.67 + cos(vRoughnessMapUv.y * 2.33) * 1.25) * 0.034;
            float satinWoodR = clamp(0.66 + (texelRoughness.g - 0.50) * 0.30 + waxWave, 0.60, 0.78);
            roughnessFactor = clamp(roughness * satinWoodR, 0.60, 0.78);
          #else
            roughnessFactor = clamp(roughness * 0.68, 0.60, 0.78);
          #endif`
        );
    };
  }
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 12.6)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  group.add(floor);

  // 1.2 中央超大柔软星云圆形地毯（顶面星云纹理 + 侧面独立暖金绒布 + 柔密细穗环与包边金丝滚绳）
  const rugTex = createNebulaRugTexture(THREE, tracker);
  const rugMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.94,
    metalness: 0.02,
  })), rugTex, 'tapestry', { rx: 4, ry: 4, normalScale: 0.42 });
  const rugSideMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d2b0,
    roughness: 0.92,
    metalness: 0.03,
  }));
  const rugDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(4.25, 4.30, 0.036, 64)),
    [rugSideMat, rugMat, rugSideMat]
  );
  rugDisc.position.set(0.6, 0.018, -0.75);
  rugDisc.receiveShadow = true;
  group.add(rugDisc);

  // 柔密蕾丝短穗圆环贴图 + 毯顶金丝包边滚绳（彻底告别刚性白块牙齿与黑橡胶边）
  const rugFringeTex = createRugFringeTexture(THREE, tracker);
  const rugFringeRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.22, 4.48, 72)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: rugFringeTex,
      transparent: true,
      roughness: 0.92,
      metalness: 0.02,
      depthWrite: false,
    }))
  );
  rugFringeRing.rotation.x = -Math.PI * 0.5;
  rugFringeRing.position.set(0.6, 0.011, -0.75);
  const rugInnerCord = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(4.245, 0.014, 8, 72)),
    matSoftGold
  );
  rugInnerCord.rotation.x = Math.PI * 0.5;
  rugInnerCord.position.set(0.6, 0.034, -0.75);
  group.add(rugFringeRing, rugInnerCord);

  // 两侧功能区辅毯（左：粉金椭圆绒毯；右：奶油菱格游戏垫）
  const leftRug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.15, 2.2, 0.026, 32)), matBlushPink);
  leftRug.scale.set(1.25, 1, 0.88);
  leftRug.position.set(-6.9, 0.013, -2.55);
  leftRug.receiveShadow = true;
  group.add(leftRug);

  const rightMatPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.032, 3.1)), matCream);
  rightMatPad.position.set(8.2, 0.016, -2.35);
  rightMatPad.receiveShadow = true;
  const rightMatTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.64, 0.02, 3.24)), matCloudBlue);
  rightMatTrim.position.set(8.2, 0.01, -2.35);
  group.add(rightMatPad, rightMatTrim);

  // 1.3 淡云蓝雪瓷锦缎壁纸墙体（精准为 x=-5.4 与 x=+5.4 两扇大拱窗留出真实窗洞）
  const damaskBase = worldTex.damaskWallpaper('#edf3fb', '#cfdcf0');
  const makeWallMat = (rx, ry) => {
    const t = damaskBase.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    tracker.tex(t);
    return applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      map: t,
      roughness: 0.82,
      metalness: 0.03,
    })), t, 'tapestry', { rx, ry, normalScale: 0.36 });
  };

  const wallH = 7.4;
  const wallZ = -5.2;
  // 后墙三段实墙 + 窗上过梁 + 窗下壁段（窗台精准落在护墙板描金腰线 y=1.56 处）
  const backSegs = [
    { x: -11.1, w: 7.6, y: wallH * 0.5, h: wallH, rx: 3.2, ry: 2.8 },
    { x: 0, w: 7.2, y: wallH * 0.5, h: wallH, rx: 3.0, ry: 2.8 },
    { x: 11.1, w: 7.6, y: wallH * 0.5, h: wallH, rx: 3.2, ry: 2.8 },
    // 左窗上下
    { x: -5.4, w: 3.6, y: 0.78, h: 1.56, rx: 1.5, ry: 0.6 },
    { x: -5.4, w: 3.6, y: 6.96, h: 0.88, rx: 1.5, ry: 0.35 },
    // 右窗上下
    { x: 5.4, w: 3.6, y: 0.78, h: 1.56, rx: 1.5, ry: 0.6 },
    { x: 5.4, w: 3.6, y: 6.96, h: 0.88, rx: 1.5, ry: 0.35 },
  ];
  for (const s of backSegs) {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(s.w, s.h, 0.36)), makeWallMat(s.rx, s.ry));
    m.position.set(s.x, s.y, wallZ);
    m.receiveShadow = true;
    group.add(m);
  }

  // 拱窗上方左右两肩真实弧形挖空封板（ShapeGeometry，彻底消除圆拱外角方洞漏光）
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-1.82, 0);
  spandrelShape.lineTo(-1.82, 1.92);
  spandrelShape.lineTo(1.82, 1.92);
  spandrelShape.lineTo(1.82, 0);
  spandrelShape.absarc(0, 0, 1.82, 0, Math.PI, false);
  spandrelShape.closePath();
  const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, { depth: 0.36, bevelEnabled: false }));
  spandrelGeo.translate(0, 0, -0.18);
  const spandrelMat = makeWallMat(1.5, 0.8);
  for (const wx of [-5.4, 5.4]) {
    const spMesh = new THREE.Mesh(spandrelGeo, spandrelMat);
    spMesh.position.set(wx, 4.62, wallZ);
    group.add(spMesh);
  }

  // 左右侧墙（完全封闭，深度覆盖 z = -5.4 到 z = 6.8）
  const sideWallMat = makeWallMat(4.8, 2.8);
  const leftWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, wallH, 12.6)), sideWallMat);
  leftWall.position.set(-14.85, wallH * 0.5, 0.9);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, wallH, 12.6)), sideWallMat);
  rightWall.position.set(14.85, wallH * 0.5, 0.9);
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  // 1.4 凡尔赛精雕立体护墙板（三阶踢脚线 + 真 3D 倒角凹框 + 立体腰线轨 + 上墙高框镶板 + 多层齿饰檐口冠线 + 凹槽壁柱）
  const addWainscotStrip = (x, z, len, rotY) => {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 1.54, 0.08)), matPorcelain);
    panel.position.y = 0.77;
    panel.receiveShadow = true;
    // 三阶精雕踢脚线（底板 + 台阶线脚 + 顶圆角收边）
    const base1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.16)), matCream);
    base1.position.y = 0.08;
    const base2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.07, 0.13)), matPorcelain);
    base2.position.y = 0.195;
    const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.025, 0.145)), matSoftGold);
    baseBead.position.y = 0.24;
    // 立体双阶腰线轨（Chair Rail）+ 暗影托条 + 描金压线
    const railUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.05, 0.14)), matCream);
    railUnder.position.y = 1.48;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.095, 0.19)), matPorcelain);
    rail.position.y = 1.565;
    const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.032, 0.205)), matGold);
    goldTrim.position.y = 1.525;
    g.add(panel, base1, base2, baseBead, railUnder, rail, goldTrim);

    // 真 3D 镂空倒角护墙板凹框 + 镀金细内框 + 四角石膏花饰
    const segCount = Math.max(2, Math.round(len / 1.55));
    const sw = len / segCount;
    const fw = Math.max(0.42, sw * 0.78);
    const frameGeo = makeBeveledFrameGeo(fw, 0.94, 0.085, 0.036, 0.014);
    const innerGoldGeo = makeBeveledFrameGeo(fw - 0.18, 0.76, 0.026, 0.018, 0.006);
    const bossGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
    bossGeo.rotateX(Math.PI * 0.5);
    for (let i = 0; i < segCount; i++) {
      const fx = -len * 0.5 + (i + 0.5) * sw;
      const fr = new THREE.Mesh(frameGeo, matCream);
      fr.position.set(fx, 0.85, 0.042);
      const ig = new THREE.Mesh(innerGoldGeo, matSoftGold);
      ig.position.set(fx, 0.85, 0.056);
      g.add(fr, ig);
      for (const [cx, cy] of [[-fw * 0.42, 0.44], [fw * 0.42, 0.44], [-fw * 0.42, 1.26], [fw * 0.42, 1.26]]) {
        const b = new THREE.Mesh(bossGeo, matGold);
        b.position.set(fx + cx, cy, 0.082);
        g.add(b);
      }
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    group.add(g);
  };

  // 上墙凡尔赛立体护墙板大凹框（Boiserie 镶板凸线 + 镀金内框 + 顶冠徽花）
  const addUpperBoiserieBay = (x, z, w, h, centerY, rotY = 0) => {
    if (w < 0.75 || h < 0.9) return;
    const bg = new THREE.Group();
    const outerGeo = makeBeveledFrameGeo(w, h, 0.11, 0.045, 0.018);
    const innerGeo = makeBeveledFrameGeo(Math.max(0.32, w - 0.28), Math.max(0.36, h - 0.28), 0.032, 0.024, 0.008);
    const outerMesh = new THREE.Mesh(outerGeo, matPorcelain);
    const innerMesh = new THREE.Mesh(innerGeo, matGold);
    innerMesh.position.z = 0.018;
    // 顶部巴洛克菱花徽饰与底端对称饰件
    const crestGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
    const topCrest = new THREE.Mesh(crestGeo, matGold);
    topCrest.scale.set(1.45, 0.72, 0.35);
    topCrest.position.set(0, h * 0.5 - 0.04, 0.068);
    const botCrest = new THREE.Mesh(crestGeo, matSoftGold);
    botCrest.scale.set(1.1, 0.55, 0.3);
    botCrest.position.set(0, -h * 0.5 + 0.04, 0.062);
    bg.add(outerMesh, innerMesh, topCrest, botCrest);
    bg.position.set(x, centerY, z);
    bg.rotation.y = rotY;
    if (Math.abs(rotY) < 0.1 && Math.abs(z - (-5.0)) < 0.2) {
      bg.userData.nurseryUpperBoiserieBack = true;
    }
    group.add(bg);
  };

  // 后墙连续护墙板 + 东西侧墙分段护墙板（精准避开 z=0.4 处的西门与东门，杜绝穿插）
  addWainscotStrip(0, -4.98, 29.4, 0);
  addWainscotStrip(-14.6, -3.14, 4.12, Math.PI * 0.5);
  addWainscotStrip(-14.6, 4.44, 5.12, Math.PI * 0.5);
  addWainscotStrip(14.6, -3.14, 4.12, -Math.PI * 0.5);
  addWainscotStrip(14.6, 4.44, 5.12, -Math.PI * 0.5);

  // 后墙与东西侧墙实墙段加装凡尔赛立体护墙凹框（精准避开双拱窗与双门洞）
  addUpperBoiserieBay(-12.2, -5.0, 2.7, 4.45, 4.25, 0);
  addUpperBoiserieBay(-9.25, -5.0, 2.45, 4.45, 4.25, 0);
  addUpperBoiserieBay(0.0, -5.0, 5.3, 4.45, 4.25, 0);
  addUpperBoiserieBay(9.25, -5.0, 2.45, 4.45, 4.25, 0);
  addUpperBoiserieBay(12.2, -5.0, 2.7, 4.45, 4.25, 0);
  addUpperBoiserieBay(-14.61, -3.14, 3.1, 4.45, 4.25, Math.PI * 0.5);
  addUpperBoiserieBay(-14.61, 4.44, 3.8, 4.45, 4.25, Math.PI * 0.5);
  addUpperBoiserieBay(14.61, -3.14, 3.1, 4.45, 4.25, -Math.PI * 0.5);
  addUpperBoiserieBay(14.61, 4.44, 3.8, 4.45, 4.25, -Math.PI * 0.5);

  // 多层古典齿饰檐口冠线（三面环绕：上挑冠线 + 镀金线 + 3D 齿饰块列 + 下托线脚）
  const addCrown = (x, z, len, rotY) => {
    const cg = new THREE.Group();
    const cTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.2, 0.42)), matPorcelain);
    cTop.position.y = 7.42;
    const cGold1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.055, 0.44)), matGold);
    cGold1.position.y = 7.29;
    const cFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.28)), matCream);
    cFrieze.position.y = 7.18;
    const cBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.08, 0.22)), matPorcelain);
    cBottom.position.y = 7.06;
    const cGold2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.032, 0.24)), matSoftGold);
    cGold2.position.y = 7.01;
    cg.add(cTop, cGold1, cFrieze, cBottom, cGold2);

    // 连续柔润香槟金阴角线脚（替代离散小方齿饰，杜绝顶边半裁“白拉链”）
    const coveTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.052, 0.26)), matSoftGold);
    coveTrim.position.set(0, 7.20, 0.04);
    cg.add(coveTrim);

    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    group.add(cg);
  };
  addCrown(0, -4.98, 29.6, 0);
  addCrown(-14.6, 0.9, 12.4, Math.PI * 0.5);
  addCrown(14.6, 0.9, 12.4, -Math.PI * 0.5);

  // 后墙与侧墙凡尔赛凹槽雕花壁柱（多阶收分柱础 + 竖向凹槽柱身 + 镀金双环颈线 + 下沉完整入画柱头与外展浮雕卷耳）
  const pilasterXs = [-14.2, -7.55, -3.25, 3.25, 7.55, 14.2];
  const pilShaftGeo = tracker.geo(new THREE.BoxGeometry(0.46, 5.92, 0.24));
  const fluteStripGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 5.62, 8));
  const plinthBaseGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.14, 0.40));
  const plinthMidGeo = tracker.geo(new THREE.BoxGeometry(0.60, 0.12, 0.35));
  const plinthGoldGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.32));
  const plinthTopGeo = tracker.geo(new THREE.BoxGeometry(0.51, 0.095, 0.28));
  const neckSubGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.034, 0.28));
  const neckRingGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.056, 0.31));
  const capLowerGeo = tracker.geo(new THREE.BoxGeometry(0.52, 0.12, 0.30));
  const capBellGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.17, 0.34));
  const capEchinusGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.048, 0.37));
  const capAbacusLowerGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.075, 0.40));
  const capAbacusGoldGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.048, 0.42));
  const capCrownLinkGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.20, 0.30));
  const voluteGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.022, 10, 18));
  const voluteCoreGeo = tracker.geo(new THREE.SphereGeometry(0.046, 12, 10));
  const voluteBridgeGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 8));
  for (const px of pilasterXs) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, -4.96);
    // 多阶收分柱础（去硬方砖感）
    const plinthBase = new THREE.Mesh(plinthBaseGeo, matCarvedMarble);
    plinthBase.position.set(0, 0.07, 0.05);
    const plinthMid = new THREE.Mesh(plinthMidGeo, matCarvedMarble);
    plinthMid.position.set(0, 0.20, 0.04);
    const plinthGold = new THREE.Mesh(plinthGoldGeo, matGold);
    plinthGold.position.set(0, 0.282, 0.035);
    const plinthTop = new THREE.Mesh(plinthTopGeo, matCarvedMarble);
    plinthTop.position.set(0, 0.352, 0.025);
    const shaft = new THREE.Mesh(pilShaftGeo, matCarvedMarble);
    shaft.position.set(0, 3.36, 0);
    pg.add(plinthBase, plinthMid, plinthGold, plinthTop, shaft);
    // 4 道竖向古典棱槽浮雕筋
    for (const fx of [-0.15, -0.05, 0.05, 0.15]) {
      const flute = new THREE.Mesh(fluteStripGeo, matCarvedMarble);
      flute.position.set(fx, 3.36, 0.125);
      pg.add(flute);
    }
    // 柱头微降完整入画（neckRing y=6.32 / capBell y=6.52 / volute y=6.56, z=0.225 清晰浮雕外展）
    const neckSub = new THREE.Mesh(neckSubGeo, matSoftGold);
    neckSub.position.set(0, 6.28, 0.025);
    const neckRing = new THREE.Mesh(neckRingGeo, matGold);
    neckRing.position.set(0, 6.32, 0.035);
    const capLower = new THREE.Mesh(capLowerGeo, matCarvedMarble);
    capLower.position.set(0, 6.41, 0.03);
    const capBell = new THREE.Mesh(capBellGeo, matCarvedMarble);
    capBell.position.set(0, 6.52, 0.04);
    const capEchinus = new THREE.Mesh(capEchinusGeo, matSoftGold);
    capEchinus.position.set(0, 6.625, 0.05);
    const abacusLower = new THREE.Mesh(capAbacusLowerGeo, matCarvedMarble);
    abacusLower.position.set(0, 6.688, 0.055);
    const abacusGold = new THREE.Mesh(capAbacusGoldGeo, matGold);
    abacusGold.position.set(0, 6.75, 0.06);
    const crownLink = new THREE.Mesh(capCrownLinkGeo, matCarvedMarble);
    crownLink.position.set(0, 6.89, 0.03);
    // 清晰外展双侧浮雕卷耳（z=0.225 完整前出 capBell 前面 z=0.21，绝不被柱头吞没）
    const voluteBridge = new THREE.Mesh(voluteBridgeGeo, matSoftGold);
    voluteBridge.rotation.z = Math.PI * 0.5;
    voluteBridge.position.set(0, 6.61, 0.22);
    const vL = new THREE.Mesh(voluteGeo, matGold);
    vL.position.set(-0.27, 6.56, 0.225);
    const vCoreL = new THREE.Mesh(voluteCoreGeo, matSoftGold);
    vCoreL.scale.set(1.0, 1.0, 0.68);
    vCoreL.position.set(-0.27, 6.56, 0.232);
    const vR = new THREE.Mesh(voluteGeo, matGold);
    vR.position.set(0.27, 6.56, 0.225);
    const vCoreR = new THREE.Mesh(voluteCoreGeo, matSoftGold);
    vCoreR.scale.set(1.0, 1.0, 0.68);
    vCoreR.position.set(0.27, 6.56, 0.232);
    pg.add(
      neckSub, neckRing, capLower, capBell, capEchinus, abacusLower, abacusGold, crownLink,
      voluteBridge, vL, vCoreL, vR, vCoreR
    );
    group.add(pg);
  }

  // 1.5 立体石膏雕花藻井天花板（深凹阶梯藻井格 + 镀金饰线 + 井内石膏雕花盘 + 巴洛克浮雕中央花冠）
  const ceilMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f9fd,
    roughness: 0.78,
    metalness: 0.04,
  })), null, 'plaster', { rx: 6, ry: 3, normalScale: 0.36 });
  const ceilMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.2, 13.4)), ceilMat);
  ceilMesh.rotation.x = Math.PI * 0.5;
  ceilMesh.position.set(0, 7.64, 0.8);
  group.add(ceilMesh);

  // 横向阶梯藻井主梁与镀金嵌线
  const ribUpperGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.18, 12.6));
  const ribGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.24, 12.6));
  const ribGoldGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.045, 12.6));
  for (const rx of [-10.8, -5.4, 0, 5.4, 10.8]) {
    const ribUp = new THREE.Mesh(ribUpperGeo, matCream);
    ribUp.position.set(rx, 7.56, 0.8);
    const rib = new THREE.Mesh(ribGeo, matPorcelain);
    rib.position.set(rx, 7.44, 0.8);
    const rg = new THREE.Mesh(ribGoldGeo, matGold);
    rg.position.set(rx, 7.31, 0.8);
    group.add(ribUp, rib, rg);
  }
  const longRibUpperGeo = tracker.geo(new THREE.BoxGeometry(29.8, 0.16, 0.42));
  const longRibGeo = tracker.geo(new THREE.BoxGeometry(29.8, 0.22, 0.26));
  const longGoldGeo = tracker.geo(new THREE.BoxGeometry(29.8, 0.04, 0.09));
  for (const rz of [-3.4, 0.6, 4.4]) {
    const lru = new THREE.Mesh(longRibUpperGeo, matCream);
    lru.position.set(0, 7.57, rz);
    const lr = new THREE.Mesh(longRibGeo, matPorcelain);
    lr.position.set(0, 7.46, rz);
    const lg = new THREE.Mesh(longGoldGeo, matSoftGold);
    lg.position.set(0, 7.34, rz);
    group.add(lru, lr, lg);
  }

  // 每个藻井格内的立体石膏顶线脚凹框与小金徽饰
  const cofferFrameGeo = makeBeveledFrameGeo(4.35, 3.15, 0.16, 0.06, 0.022);
  cofferFrameGeo.rotateX(Math.PI * 0.5);
  const cofferGoldGeo = makeBeveledFrameGeo(3.85, 2.65, 0.04, 0.03, 0.01);
  cofferGoldGeo.rotateX(Math.PI * 0.5);
  const cofferMedallionGeo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.34, 0.06, 16));
  for (const cx of [-12.6, -8.1, -2.7, 2.7, 8.1, 12.6]) {
    for (const cz of [-1.4, 2.5]) {
      const cf = new THREE.Mesh(cofferFrameGeo, matCream);
      cf.position.set(cx, 7.62, cz);
      const cg = new THREE.Mesh(cofferGoldGeo, matSoftGold);
      cg.position.set(cx, 7.59, cz);
      const med = new THREE.Mesh(cofferMedallionGeo, matPorcelain);
      med.position.set(cx, 7.6, cz);
      group.add(cf, cg, med);
    }
  }

  // 中央天花板多阶巴洛克石膏浮雕蔷薇藻井花冠 + 抬高错轴主枝形吊灯（完整解放后墙 C 位《三姐妹油画》）
  const rosetteGroup = new THREE.Group();
  rosetteGroup.position.set(0, 7.58, -0.35);
  const rosetteLathe = new THREE.Mesh(makeLatheGeo([
    [1.42, 0.05], [1.34, 0.0], [1.12, -0.05], [0.85, -0.08], [0.45, -0.11], [0.18, -0.14], [0.02, -0.14],
  ], 28), matPorcelain);
  const rosetteRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.24, 0.055, 10, 32)), matGold);
  rosetteRim.rotation.x = Math.PI * 0.5;
  rosetteRim.position.y = -0.03;
  const rosetteInnerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.035, 8, 28)), matSoftGold);
  rosetteInnerRim.rotation.x = Math.PI * 0.5;
  rosetteInnerRim.position.y = -0.09;
  rosetteGroup.add(rosetteLathe, rosetteRim, rosetteInnerRim);
  const acanthusGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.42, 5));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lf = new THREE.Mesh(acanthusGeo, i % 2 === 0 ? matCream : matGold);
    lf.scale.set(1.0, 1.0, 0.28);
    lf.position.set(Math.cos(a) * 0.96, -0.06, Math.sin(a) * 0.96);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = Math.PI * 0.5;
    rosetteGroup.add(lf);
  }
  group.add(rosetteGroup);

  // 主吊灯与侧吊灯底端低模八面体坠统一升级为车削多面水晶滴坠（LatheGeometry 12 棱水滴切面 + 镀金托冠）
  const chandelierDropGeo = makeLatheGeo([
    [0.003, -0.34],
    [0.032, -0.29],
    [0.072, -0.22],
    [0.096, -0.155],
    [0.088, -0.095],
    [0.056, -0.045],
    [0.026, -0.014],
    [0.016, 0.0],
  ], 12);
  const chandelierDropCapGeo = makeLatheGeo([
    [0.034, -0.026],
    [0.044, -0.008],
    [0.030, 0.016],
    [0.018, 0.038],
    [0.003, 0.046],
  ], 12);
  const chandelierDropRingGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 8, 16));
  const upgradeChandelierFinial = (ch, scale = 1.0) => {
    const tmpM = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < ch.group.children.length; i++) {
      const child = ch.group.children[i];
      if (child && child.isInstancedMesh && child.material === ch.crystalMat && child.count > 0) {
        const lastIdx = child.count - 1;
        child.getMatrixAt(lastIdx, tmpM);
        tmpPos.setFromMatrixPosition(tmpM);
        if (tmpPos.y < -0.55) {
          child.setMatrixAt(lastIdx, zeroM);
          child.instanceMatrix.needsUpdate = true;
        }
      }
    }
    const finialGroup = new THREE.Group();
    finialGroup.position.set(0, -0.625, 0);
    finialGroup.scale.setScalar(scale);
    const linkRing = new THREE.Mesh(chandelierDropRingGeo, matGold);
    linkRing.position.y = 0.044;
    const dropCap = new THREE.Mesh(chandelierDropCapGeo, matGold);
    dropCap.position.y = 0.005;
    const dropCrystal = new THREE.Mesh(chandelierDropGeo, ch.crystalMat);
    dropCrystal.renderOrder = 3;
    finialGroup.add(linkRing, dropCap, dropCrystal);
    ch.group.add(finialGroup);
  };

  // 主吊灯抬高至 y = 6.52、半径微缩至 0.90，彻底让出后墙《三姐妹》大椭圆油画顶冠净空
  const mainChandelier = H.createChandelier(tracker, { radius: 0.90, candles: 8, withLight: true });
  upgradeChandelierFinial(mainChandelier, 1.0);
  mainChandelier.group.position.set(0, 6.52, -0.35);
  group.add(mainChandelier.group);

  const sideChandeliers = [-8.6, 8.6].map((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.72, candles: 5, withLight: false });
    upgradeChandelierFinial(ch, 0.84);
    ch.group.position.set(cx, 6.32, -0.6);
    group.add(ch.group);
    return ch;
  });

  // ==========================================================================
  // 1.6 双扇暖阳大拱窗 + 窗外维斯特利亚花园雪松晨光景箱 + 体积晨光束
  // ==========================================================================

  // 窗外景箱实时昼夜动态天幕 Shader
  const extSkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTopCol: { value: new THREE.Color(0x6aa8ec) },
      uMidCol: { value: new THREE.Color(0xcde6fb) },
      uHorCol: { value: new THREE.Color(0xfff1dc) },
      uNight: { value: 0.0 },
      uFlash: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopCol;
      uniform vec3 uMidCol;
      uniform vec3 uHorCol;
      uniform float uNight;
      uniform float uFlash;
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 col = mix(uHorCol, uMidCol, smoothstep(0.05, 0.52, vUv.y));
        col = mix(col, uTopCol, smoothstep(0.45, 0.96, vUv.y));
        // 柔和飘移云带
        float cloud = sin(vUv.x * 9.0 + uTime * 0.16) * cos(vUv.y * 12.0 - uTime * 0.08);
        col += vec3(0.95, 0.92, 0.88) * smoothstep(0.42, 0.88, cloud) * (1.0 - uNight * 0.72) * 0.14;
        // 夜晚繁星与月晕
        if (uNight > 0.08) {
          vec2 cell = floor(vUv * vec2(44.0, 26.0));
          float h = hash(cell);
          if (h > 0.955 && vUv.y > 0.35) {
            vec2 f = fract(vUv * vec2(44.0, 26.0)) - 0.5;
            float d = length(f);
            float tw = 0.65 + 0.35 * sin(uTime * 3.0 + h * 90.0);
            col += vec3(0.92, 0.96, 1.0) * smoothstep(0.18, 0.02, d) * tw * uNight;
          }
          float moonD = length((vUv - vec2(0.74, 0.72)) * vec2(1.6, 1.0));
          col += vec3(0.88, 0.94, 1.0) * exp(-moonD * moonD * 22.0) * uNight * 0.55;
        }
        col += vec3(0.78, 0.88, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));

  const extBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 12)), extSkyMat);
  extBack.position.set(0, 4.6, -11.4);
  group.add(extBack);

  // 窗外花园草坡（前沿 z = -5.8 严格退居室内后墙 z = -5.0 外侧 0.8m，彻底杜绝穿墙草条！）、白石低栏与摇曳雪松
  const extMeadowMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7ea486, roughness: 0.92 }));
  const extMeadow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 6.0)), extMeadowMat);
  extMeadow.rotation.x = -Math.PI * 0.5;
  extMeadow.position.set(0, 0.58, -8.8);
  group.add(extMeadow);

  const extFence = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32, 0.65, 0.22)), matPorcelain);
  extFence.position.set(0, 1.0, -7.2);
  group.add(extFence);

  const extTrees = [];
  const treeSpecs = [
    [-10.4, -9.0, 'snowPine', 0.82, 7],
    [-7.1, -8.4, 'snowPine', 0.85, 1],
    [-4.3, -9.2, 'cherry', 0.72, 2],
    [-1.4, -9.5, 'snowPine', 0.78, 3],
    [3.8, -9.1, 'cherry', 0.74, 4],
    [6.6, -8.5, 'snowPine', 0.86, 5],
    [8.4, -9.6, 'birch', 0.7, 6],
    [10.8, -8.8, 'snowPine', 0.8, 8],
  ];
  for (const [tx, tz, style, sc, seed] of treeSpecs) {
    const tr = H.createStylizedTree(tracker, { style, scale: sc, seed });
    tr.group.position.set(tx, 0.55, tz);
    tr.group.userData.nurseryExtTree = true;
    group.add(tr.group);
    extTrees.push(tr);
  }

  // 双扇大拱窗框、窗棂、飘纱帘幔、窗台盆花与体积光柱
  const shafts = [];
  const curtainSheers = [];
  const windowGlassMats = [];

  const sheerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfdfeff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const drapeMat = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeaf1fb,
    roughness: 0.80,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xf8fbff),
    side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 2, ry: 3, normalScale: 0.16 });
  const leafColShared = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c9a6d, roughness: 0.74, side: THREE.DoubleSide }));
  const rodFinialGeo = makeLatheGeo([
    [0.015, 0.0], [0.072, 0.04], [0.058, 0.095], [0.088, 0.145], [0.032, 0.205], [0.004, 0.25],
  ], 12);
  const tasselGeo = makeLatheGeo([
    [0.014, 0.0], [0.052, 0.04], [0.036, 0.11], [0.024, 0.17], [0.048, 0.23], [0.064, 0.32], [0.008, 0.34],
  ], 12);

  for (const wx of [-5.4, 5.4]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.74, -5.06);

    // 清透低自发光窗玻璃（让窗外粉樱、雪松与蓝天远景柔和透出，严控过曝）
    const wGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      emissive: 0xffe8bd,
      emissiveIntensity: 0.04,
      roughness: 0.06,
      metalness: 0.04,
      transparent: true,
      opacity: 0.10,
      depthWrite: false,
    }));
    windowGlassMats.push(wGlassMat);
    const paneShape = new THREE.Shape();
    paneShape.moveTo(-1.76, -2.18);
    paneShape.lineTo(1.76, -2.18);
    paneShape.lineTo(1.76, 0.88);
    paneShape.absarc(0, 0.88, 1.76, 0, Math.PI, false);
    paneShape.closePath();
    const pane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(paneShape, 24)), wGlassMat);
    pane.position.z = -0.22;
    wg.add(pane);

    // 深凹古典石膏窗套（Reveal Depth 0.62m + 双阶门柱线脚 + 收敛优雅窗台 + 半圆拱券与卷草拱心石）
    const revealGeo = tracker.geo(new THREE.BoxGeometry(0.16, 3.22, 0.62));
    const revL = new THREE.Mesh(revealGeo, matCarvedMarble);
    revL.position.set(-1.76, -0.62, -0.02);
    const revR = new THREE.Mesh(revealGeo, matCarvedMarble);
    revR.position.set(1.76, -0.62, -0.02);
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, 3.24, 0.22));
    const jL = new THREE.Mesh(jambGeo, matCarvedMarble);
    jL.position.set(-1.9, -0.62, 0.16);
    const jR = new THREE.Mesh(jambGeo, matCarvedMarble);
    jR.position.set(1.9, -0.62, 0.16);
    const jambGoldGeo = tracker.geo(new THREE.BoxGeometry(0.045, 3.16, 0.26));
    const jgL = new THREE.Mesh(jambGoldGeo, matSoftGold);
    jgL.position.set(-1.75, -0.62, 0.16);
    const jgR = new THREE.Mesh(jambGoldGeo, matSoftGold);
    jgR.position.set(1.75, -0.62, 0.16);

    // 窗台前沿精准收于局部 z = +0.31（世界 z = -4.75），完整退让外侧落地帷幔（z = +0.50）绝不穿插
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.04, 0.22, 0.54)), matMarbleSlab);
    sill.position.set(0, -2.14, 0.04);
    sill.receiveShadow = true;
    const sillApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.86, 0.14, 0.34)), matCarvedMarble);
    sillApron.position.set(0, -2.3, 0.10);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.00, 0.042, 0.56)), matGold);
    sillGold.position.set(0, -2.01, 0.04);
    // 窗台下方一对巴洛克托臂卷涡牛腿
    for (const cx of [-1.52, 1.52]) {
      const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.34, 0.28)), matCarvedMarble);
      corbel.position.set(cx, -2.4, 0.14);
      const cScroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.23, 12)), matGold);
      cScroll.rotation.z = Math.PI * 0.5;
      cScroll.position.set(cx, -2.46, 0.24);
      wg.add(corbel, cScroll);
    }

    // 拱顶深凹实心拱套 + 外拱环 + 镀金内拱线 + 巴洛克拱心石
    const archSoffitShape = new THREE.Shape();
    archSoffitShape.absarc(0, 0, 1.84, 0, Math.PI, false);
    archSoffitShape.lineTo(-1.74, 0);
    archSoffitShape.absarc(0, 0, 1.74, Math.PI, 0, true);
    archSoffitShape.closePath();
    const archRevealGeo = tracker.geo(new THREE.ExtrudeGeometry(archSoffitShape, {
      depth: 0.58, bevelEnabled: false, curveSegments: 28,
    }));
    archRevealGeo.translate(0, 0, -0.29);
    const archReveal = new THREE.Mesh(archRevealGeo, matCarvedMarble);
    archReveal.position.set(0, 0.88, -0.02);
    const archTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.79, 0.075, 12, 32, Math.PI)), matCarvedMarble);
    archTop.position.set(0, 0.88, 0.18);
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.68, 0.048, 8, 32, Math.PI)), matGold);
    archTrim.position.set(0, 0.88, 0.22);
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.44, 0.32)), matCarvedMarble);
    keystone.position.set(0, 2.74, 0.18);
    const keyCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), matGold);
    keyCrest.scale.set(0.95, 1.35, 0.45);
    keyCrest.position.set(0, 2.76, 0.35);
    wg.add(revL, revR, jL, jR, jgL, jgR, sill, sillApron, sillGold, archReveal, archTop, archTrim, keystone, keyCrest);

    // 真 3D 立体窗扇边框与细格窗棂条（主中梃 + 左右次竖棂 + 三层横棂 + 拱扇太阳放射棂 + 黄铜执手）
    const vMull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 4.82, 0.16)), matPorcelain);
    vMull.position.set(0, 0.22, -0.14);
    const vMullGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 4.78, 0.19)), matSoftGold);
    vMullGold.position.set(0, 0.22, -0.14);
    wg.add(vMull, vMullGold);
    for (const subX of [-0.86, 0.86]) {
      const subV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 3.08, 0.12)), matPorcelain);
      subV.position.set(subX, -0.62, -0.15);
      wg.add(subV);
    }
    for (const hy of [-1.42, -0.66, 0.12, 0.88]) {
      const hbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.54, hy === 0.88 ? 0.11 : 0.055, hy === 0.88 ? 0.16 : 0.12)), matPorcelain);
      hbar.position.set(0, hy, -0.14);
      wg.add(hbar);
    }
    // 拱顶内环与 5 道放射扇形窗棂
    const fanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.032, 8, 24, Math.PI)), matPorcelain);
    fanRing.position.set(0, 0.88, -0.14);
    wg.add(fanRing);
    for (let si = 1; si <= 5; si++) {
      const ang = (si / 6) * Math.PI;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.044, 0.11)), matPorcelain);
      spoke.position.set(Math.cos(ang) * 0.87, 0.88 + Math.sin(ang) * 0.87, -0.14);
      spoke.rotation.z = ang;
      wg.add(spoke);
    }
    // 窗扇黄铜插销执手
    const latch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8)), matBrass);
    latch.position.set(0.08, -0.52, -0.05);
    wg.add(latch);

    // 凡尔赛雕花镀金窗帘盒冠楣（收窄至 3.44m）+ 3.32m 窗帘杆与车花杆尾（端点收于世界 |x| >= 3.57，彻底远离壁柱零扎柱）
    const pelmetBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.44, 0.22, 0.42)), matPorcelain);
    pelmetBox.position.set(0, 2.52, 0.36);
    const pelmetGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.50, 0.056, 0.46)), matGold);
    pelmetGold.position.set(0, 2.63, 0.37);
    const pelmetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.40, 0.038, 0.44)), matGold);
    pelmetBot.position.set(0, 2.39, 0.37);
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, 3.32, 12)), matGold);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, 2.34, 0.50);
    wg.add(pelmetBox, pelmetGold, pelmetBot, rod);
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(rodFinialGeo, matGold);
      fin.scale.setScalar(0.68);
      fin.rotation.z = -sx * Math.PI * 0.5;
      fin.position.set(sx * 1.66, 2.34, 0.50);
      wg.add(fin);
    }

    // 顶部三弧形柔褶丝绸波浪垂幔（对齐 3.32m 杆宽与 3.44m 窗帘盒，零外溢）
    const swagWidth = 1.12;
    const swagHeight = 0.42;
    const swagGeo = new THREE.PlaneGeometry(swagWidth, swagHeight, 20, 8);
    {
      const sp = swagGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const u = vx / (swagWidth * 0.5); // -1..1
        const downT = 0.5 - vy / swagHeight; // 0 顶 -> 1 底
        const archDrop = (1.0 - u * u) * 0.24 * downT;
        const pleatsSwag = Math.sin(u * Math.PI * 3.5) * 0.022 * downT + Math.sin(downT * Math.PI * 3.0) * 0.018 * (1.0 - u * u * 0.6);
        sp.setXYZ(i, vx, vy - archDrop, pleatsSwag + (1.0 - u * u) * 0.045 * downT);
      }
      sp.needsUpdate = true;
      swagGeo.computeVertexNormals();
    }
    tracker.geo(swagGeo);
    for (let vi = -1; vi <= 1; vi++) {
      const swagMesh = new THREE.Mesh(swagGeo, drapeMat);
      swagMesh.position.set(vi * 1.10, 2.15, 0.53);
      const hemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(vi * 1.10 - 0.56, 1.94, 0.535),
        new THREE.Vector3(vi * 1.10, 1.70, 0.59),
        new THREE.Vector3(vi * 1.10 + 0.56, 1.94, 0.535)
      );
      const swagGold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hemCurve, 16, 0.011, 6, false)), matSoftGold);
      wg.add(swagMesh, swagGold);
    }

    for (const side of [-1, 1]) {
      // 双侧窗帘精准收于 3.44m 窗帘盒内沿（局部 side * 1.38），内侧距壁灯（±2.92）与壁柱（±3.25）均保留充裕净空！
      const isInnerCurtain = (wx < 0 && side === 1) || (wx > 0 && side === -1);
      const curtainW = isInnerCurtain ? 0.66 : 0.68;
      const curtainX = side * 1.38;
      const drapeGeo = makePleatedCurtainGeo(curtainW, 6.06, { pleats: 5, foldDepth: 0.042, side, tieBackY: 0.56, pinch: 0.36 });
      const drapeMesh = new THREE.Mesh(drapeGeo, drapeMat);
      drapeMesh.position.set(curtainX, -0.69, 0.50);
      drapeMesh.castShadow = true;

      // 纤细贴腰柔缎丝带系结（环径收紧至 curtainW * 0.165 并精准对齐收腰布心 z = 0.556，彻底杜绝金环悬空探出布外）
      const waistY = -0.69 + (0.5 - 0.56) * 6.06; // -1.054
      const waistCenterX = curtainX + side * (curtainW * 0.122);
      const waistZ = 0.556;
      const ribbonBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(curtainW * 0.165, 0.0095, 8, 22)), matSoftGold);
      ribbonBand.rotation.x = Math.PI * 0.5;
      ribbonBand.scale.set(1.04, 0.36, 1.0);
      ribbonBand.position.set(waistCenterX, waistY, waistZ);

      const bowGroupCurt = new THREE.Group();
      bowGroupCurt.position.set(waistCenterX - side * 0.02, waistY, waistZ + 0.040);
      const cKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), matGold);
      cKnot.scale.set(1.15, 0.85, 0.65);
      bowGroupCurt.add(cKnot);
      for (const bs of [-1, 1]) {
        const bLoopCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(bs * 0.046, 0.026, 0.006),
          new THREE.Vector3(bs * 0.068, -0.004, 0.003),
          new THREE.Vector3(bs * 0.040, -0.024, 0.006),
          new THREE.Vector3(0, -0.004, 0),
        ]);
        const bLoop = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bLoopCurve, 12, 0.0075, 6, false)), matSoftGold);
        const bTailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bs * 0.008, -0.006, 0.003),
          new THREE.Vector3(bs * 0.026, -0.09, 0.010),
          new THREE.Vector3(bs * 0.042, -0.18, 0.003),
        ]);
        const bTail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bTailCurve, 10, 0.0062, 6, false)), matSoftGold);
        bowGroupCurt.add(bLoop, bTail);
      }
      wg.add(drapeMesh, ribbonBand, bowGroupCurt);

      // 窗内轻盈白蕾丝飘纱（底部收于世界 y = 1.84，稳稳高于窗台顶面 y = 1.71，绝不捅穿窗台！）
      const sheerGeo = makePleatedCurtainGeo(0.74, 4.14, { pleats: 4, foldDepth: 0.032, side, tieBackY: 0.55, pinch: 0.0 });
      const sheer = new THREE.Mesh(sheerGeo, sheerMat);
      sheer.position.set(side * 1.24, 0.17, 0.20);
      wg.add(sheer);
      curtainSheers.push({ mesh: sheer, side, phase: wx * 0.7 + side });
    }

    // 窗台车花雪瓷花瓶 + 真实多瓣雕塑绣球花束（稳落于窗台表面）
    const sillBouquet = buildSculptedBouquet({
      vaseMat: matCream,
      rimMat: matGold,
      leafMat: leafColShared,
      bloomMats: wx < 0 ? [matBlushPink, matPorcelain, matSoftGold] : [matCloudBlue, matPorcelain, matVelvetBlue],
      style: 'hydrangea',
      vaseScale: 1.0,
    });
    sillBouquet.position.set(wx < 0 ? 1.15 : -1.15, -2.02, 0.10);
    wg.add(sillBouquet);

    // 柔和克制的丁达尔暖阳斜光束（柔化边缘与条纹强度，柔和透出窗外蓝天粉樱，彻底告别硬边白曝）
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.12,
      botR: 2.55,
      height: 10.8,
      color: 0xfff0cc,
      opacity: 0.085,
      readabilityBoost: 0.68,
      streakIntensity: 0.56,
    });
    shaft.mesh.position.set(wx < 0 ? 0.85 : -0.65, -1.35, 3.35);
    shaft.mesh.rotation.set(0.56, 0, wx < 0 ? -0.18 : 0.14);
    shaft.mesh.userData = shaft.mesh.userData || {};
    shaft.mesh.userData.isVolumetricShaft = true;
    wg.add(shaft.mesh);
    shafts.push(shaft);

    group.add(wg);
  }

  // ==========================================================================
  // 1.7 严格对齐出口的 3D 雕花门扉与拱框（parlor / hallway，无门牌雪瓷立面）
  // ==========================================================================
  // 西侧出口（x = -14.58, z = 0.4）：奶油金暖廊圆拱门（通往起居室）
  const buildWestPortalDoor = () => {
    const dg = new THREE.Group();
    dg.position.set(-14.56, 0, 0.4);
    dg.rotation.y = Math.PI * 0.5;

    // 拱门柱与圆拱冠（纯净 carvedMarble 柱框线脚）
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.32, 3.65, 0.34));
    const jL = new THREE.Mesh(jambGeo, matCarvedMarble);
    jL.position.set(-1.32, 1.82, 0.05);
    const jR = new THREE.Mesh(jambGeo, matCarvedMarble);
    jR.position.set(1.32, 1.82, 0.05);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.18, 10, 24, Math.PI)), matCarvedMarble);
    arch.position.set(0, 3.62, 0.06);
    const archGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.045, 8, 24, Math.PI)), matGold);
    archGold.position.set(0, 3.62, 0.14);
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), matGold);
    crest.position.set(0, 4.96, 0.14);

    // 门缝琥珀暖光背板（隐约映出起居室壁炉茶香）
    const warmGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd792 }));
    const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.36, 4.75)), warmGlowMat);
    backGlow.position.set(0, 2.38, -0.06);

    // 奶油白镶金双开木门（略微虚掩透光）
    const leafGeo = tracker.geo(new THREE.BoxGeometry(1.14, 3.62, 0.1));
    const insetGeo = tracker.geo(new THREE.BoxGeometry(0.76, 1.32, 0.04));
    const handleGeo = tracker.geo(new THREE.TorusGeometry(0.08, 0.022, 8, 14));
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side * 1.18, 1.82, 0.04);
      leaf.rotation.y = side * 0.14;
      const body = new THREE.Mesh(leafGeo, matCream);
      body.position.x = -side * 0.56;
      const topIn = new THREE.Mesh(insetGeo, matSoftGold);
      topIn.position.set(-side * 0.56, 0.86, 0.05);
      const botIn = new THREE.Mesh(insetGeo, matSoftGold);
      botIn.position.set(-side * 0.56, -0.78, 0.05);
      const handle = new THREE.Mesh(handleGeo, matBrass);
      handle.position.set(-side * 0.16, -0.08, 0.09);
      leaf.add(body, topIn, botIn, handle);
      dg.add(leaf);
    }

    dg.add(jL, jR, arch, archGold, crest, backGlow);
    group.add(dg);
  };
  buildWestPortalDoor();

  // 东侧出口（x = +14.58, z = 0.4）：雪瓷镀金双开贵族门（通往公爵府长廊）
  const buildEastPortalDoor = () => {
    const dg = new THREE.Group();
    dg.position.set(14.56, 0, 0.4);
    dg.rotation.y = -Math.PI * 0.5;

    // 雪瓷大理石罗马立柱框 + 三角镀金贵族门楣（纯净 carvedMarble）
    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.18, 4.1, 12));
    const cL = new THREE.Mesh(colGeo, matCarvedMarble);
    cL.position.set(-1.38, 2.05, 0.12);
    const cR = new THREE.Mesh(colGeo, matCarvedMarble);
    cR.position.set(1.38, 2.05, 0.12);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.36, 0.28, 0.42)), matCarvedMarble);
    lintel.position.set(0, 4.18, 0.12);
    // 左右对称的古典欧式三角门楣（ExtrudeGeometry）+ 鎏金内三角家纹徽章
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.68, 0);
    pedShape.lineTo(1.68, 0);
    pedShape.lineTo(0, 0.78);
    pedShape.closePath();
    const pedGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 2,
    }));
    pedGeo.translate(0, 0, -0.15);
    const pediment = new THREE.Mesh(pedGeo, matCarvedMarble);
    pediment.position.set(0, 4.32, 0.12);

    const innerTriShape = new THREE.Shape();
    innerTriShape.moveTo(-1.12, 0);
    innerTriShape.lineTo(1.12, 0);
    innerTriShape.lineTo(0, 0.48);
    innerTriShape.closePath();
    const innerTri = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(innerTriShape)), matGold);
    innerTri.position.set(0, 4.4, 0.31);
    const crestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), matCloudBlue);
    crestGem.position.set(0, 4.58, 0.34);

    const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.06, 0.46)), matGold);
    trim.position.set(0, 4.05, 0.13);

    // 门缝长廊清蓝金光
    const coolGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbde0ff }));
    const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.42, 4.0)), coolGlowMat);
    backGlow.position.set(0, 2.0, -0.06);

    // 双开雪瓷镀金门扇
    const leafGeo = tracker.geo(new THREE.BoxGeometry(1.18, 3.96, 0.11));
    const trimPanelGeo = tracker.geo(new THREE.BoxGeometry(0.82, 1.48, 0.04));
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side * 1.2, 1.98, 0.04);
      leaf.rotation.y = side * 0.1;
      const body = new THREE.Mesh(leafGeo, matPorcelain);
      body.position.x = -side * 0.58;
      const pTop = new THREE.Mesh(trimPanelGeo, matCloudBlue);
      pTop.position.set(-side * 0.58, 0.94, 0.055);
      const pBot = new THREE.Mesh(trimPanelGeo, matCloudBlue);
      pBot.position.set(-side * 0.58, -0.84, 0.055);
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), matGold);
      knob.position.set(-side * 0.16, -0.05, 0.1);
      leaf.add(body, pTop, pBot, knob);
      dg.add(leaf);
    }

    dg.add(cL, cR, lintel, pediment, innerTri, crestGem, trim, backGlow);
    group.add(dg);
  };
  buildEastPortalDoor();

  // ==========================================================================
  // 阶段 2（精制+再精细化）：五大核心主景家具与高密度次级装饰
  // ==========================================================================

  // 2.1 10x 博物馆级洛可可 / 路易十六公爵府皇室摇篮（微调比例 0.88× 契合 1.65m 主角人体工学，完整保留 753 部件、交互点与贴毯底高 0.036m）
  const cradleRoot = new THREE.Group();
  cradleRoot.name = 'nursery_royal_rococo_cradle';
  cradleRoot.position.set(-2.38, 0.0043, -2.95);
  cradleRoot.scale.setScalar(0.88);
  group.add(cradleRoot);

  // 摇篮专属贵族材质套件（雪瓷象牙釉 + 凡尔赛亮香槟鎏金，绝无暗橄榄金；冰晶坠严禁 transmission）
  const cribIvoryPorcelain = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfbf7ef,
    roughness: 0.30,
    metalness: 0.03,
    clearcoat: 0.44,
    clearcoatRoughness: 0.22,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.14, useRoughness: false });

  const cribAntiqueIvory = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1e8d8,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.30,
    clearcoatRoughness: 0.28,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.16, useRoughness: false });

  const cribChampagneGilt = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2d488,
    emissive: new THREE.Color(0x4a3410),
    emissiveIntensity: 0.15,
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.36,
    clearcoatRoughness: 0.18,
  }));

  const cribBurnishedGold = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcb45c,
    emissive: new THREE.Color(0x3a260a),
    emissiveIntensity: 0.12,
    roughness: 0.30,
    metalness: 0.68,
    clearcoat: 0.24,
    clearcoatRoughness: 0.24,
  }));

  const cribSilverFrost = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f0fd,
    emissive: new THREE.Color(0x284166),
    emissiveIntensity: 0.14,
    roughness: 0.20,
    metalness: 0.64,
    clearcoat: 0.42,
    clearcoatRoughness: 0.16,
  }));

  const cribSapphireEnamel = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2659c4,
    emissive: new THREE.Color(0x102861),
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.78,
    clearcoatRoughness: 0.10,
  }));

  const cribSatinBlush = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8e4d4,
    roughness: 0.46,
    metalness: 0.06,
    sheen: 0.90,
    sheenRoughness: 0.50,
    sheenColor: new THREE.Color(0xfff9f0),
  }));

  const cribSilkBlue = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2dbf8,
    roughness: 0.56,
    metalness: 0.04,
    sheen: 0.88,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xf2f8ff),
  }));

  const cribPearlMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffaf0,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 0.82,
    clearcoatRoughness: 0.10,
  }));

  // 清澈冰晶吊坠材质（高光折射感玻璃，严格零 transmission）
  const cribCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf2ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.24,
    roughness: 0.06,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  }));

  // 摇篮程序化高精贴图套件（菱格拉扣真丝 + 威尼斯镂空花边床裙 + 霜莲刺绣锦被 + 星点欧根纱）
  const tuftedSilkSuite = createDiamondTuftedSilkSuite(THREE, tracker);
  const cribTuftedSilkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffcf8,
    ...(tuftedSilkSuite.map ? { map: tuftedSilkSuite.map } : {}),
    ...(tuftedSilkSuite.normalMap ? { normalMap: tuftedSilkSuite.normalMap, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    ...(tuftedSilkSuite.roughnessMap ? { roughnessMap: tuftedSilkSuite.roughnessMap } : {}),
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.84,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xfffaf4),
  }));

  const venetianLaceSuite = createVenetianLaceValanceSuite(THREE, tracker);
  const duvetSuite = createVesteriaQuiltDuvetSuite(THREE, tracker);
  const organzaTulleTex = createOrganzaStarTulleTexture(THREE, tracker);
  const cribPlushFleeceTex = createPlushFleeceTexture(THREE, tracker);

  // --------------------------------------------------------------------------
  // 摇篮复用精雕零件辅助（花卉玫瑰花饰、3D 绸缎蝴蝶结与流苏、茛苕卷叶、霜莲星徽）
  // --------------------------------------------------------------------------
  const rosetteFlowerGeo = (() => {
    const s = new THREE.Shape();
    const petals = 8;
    const steps = petals * 10;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = 0.024 + 0.0085 * Math.pow(Math.abs(Math.cos(a * petals * 0.5)), 0.72);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.0032,
      bevelSize: 0.0024,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.0035);
    return tracker.geo(g);
  })();
  const rosetteCoreGeo = tracker.geo(new THREE.SphereGeometry(0.011, 10, 8));

  function buildGildedRosette(scale = 1.0, useBurnished = false) {
    const rg = new THREE.Group();
    const flower = new THREE.Mesh(rosetteFlowerGeo, useBurnished ? cribBurnishedGold : cribChampagneGilt);
    const core = new THREE.Mesh(rosetteCoreGeo, cribPearlMat);
    core.scale.set(1.0, 1.0, 0.65);
    core.position.z = 0.009;
    rg.add(flower, core);
    if (scale !== 1.0) rg.scale.setScalar(scale);
    return rg;
  }

  const acanthusLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.026, 0.012, 0.044, 0.044, 0.028, 0.072);
    s.bezierCurveTo(0.036, 0.090, 0.018, 0.114, 0, 0.128);
    s.bezierCurveTo(-0.018, 0.114, -0.036, 0.090, -0.028, 0.072);
    s.bezierCurveTo(-0.044, 0.044, -0.026, 0.012, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.009, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    g.translate(0, 0, -0.0045);
    return tracker.geo(g);
  })();

  const lilyPetalGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.016, 0.014, 0.018, 0.046, 0, 0.068);
    s.bezierCurveTo(-0.018, 0.046, -0.016, 0.014, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.002, bevelSegments: 2 });
    g.translate(0, 0, -0.003);
    return tracker.geo(g);
  })();

  function buildSilkBow(mat, { scale = 1.0, withTassels = false, tailLen = 0.18 } = {}) {
    const bg = new THREE.Group();
    const knot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 12, 10)), mat);
    knot.scale.set(1.25, 0.92, 0.78);
    bg.add(knot);
    for (const side of [-1, 1]) {
      const loopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.002, 0.002),
        new THREE.Vector3(side * 0.052, 0.038, 0.016),
        new THREE.Vector3(side * 0.088, 0.006, 0.010),
        new THREE.Vector3(side * 0.050, -0.026, 0.014),
        new THREE.Vector3(0, -0.004, 0.002),
      ]);
      const loopMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(loopCurve, 18, 0.0115, 8, false)), mat);
      loopMesh.scale.set(1.0, 1.0, 0.62);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.010, -0.006, 0.004),
        new THREE.Vector3(side * 0.032, -tailLen * 0.34, 0.016),
        new THREE.Vector3(side * 0.048, -tailLen * 0.72, 0.008),
        new THREE.Vector3(side * 0.040, -tailLen, 0.004),
      ]);
      const tailMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 14, 0.0085, 7, false)), mat);
      tailMesh.scale.set(1.0, 1.0, 0.55);
      bg.add(loopMesh, tailMesh);

      if (withTassels) {
        const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 10, 8)), cribChampagneGilt);
        cap.position.set(side * 0.040, -tailLen - 0.008, 0.004);
        const skirt = new THREE.Mesh(makeLatheGeo([
          [0.009, 0.0], [0.014, -0.024], [0.021, -0.068], [0.018, -0.086], [0.003, -0.088],
        ], 12), mat);
        skirt.position.set(side * 0.040, -tailLen - 0.012, 0.004);
        const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.012, 0.0032, 6, 14)), cribBurnishedGold);
        band.rotation.x = Math.PI * 0.5;
        band.position.set(side * 0.040, -tailLen - 0.022, 0.004);
        bg.add(cap, skirt, band);
      }
    }
    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  // --------------------------------------------------------------------------
  // 2.1A 皇室公爵华盖支柱底座、凹槽鹅颈鎏金臂、镂空公爵皇冠华盖与真垂褶欧根纱双分帘
  // --------------------------------------------------------------------------
  const finialLatheGeo = makeLatheGeo([
    [0.004, 0.0], [0.042, 0.015], [0.060, 0.055], [0.052, 0.105], [0.024, 0.145],
    [0.036, 0.180], [0.022, 0.215], [0.010, 0.258], [0.003, 0.285],
  ], 18);

  const standBaseX = -0.78;
  const standBaseZ = -0.76;

  // 雕花云纹大理石与鎏金玫瑰基座（稳立于摇篮左后 (-0.78, 0.036, -0.76)）
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(standBaseX, 0.036, standBaseZ);
  const marblePlinthBase = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.305, 0.0], [0.305, 0.028], [0.288, 0.048], [0.252, 0.068],
    [0.242, 0.095], [0.185, 0.128], [0.125, 0.165], [0.088, 0.225], [0.064, 0.305], [0.046, 0.385],
  ], 28), matCarvedMarble);
  marblePlinthBase.castShadow = true;
  marblePlinthBase.receiveShadow = true;
  plinthGroup.add(marblePlinthBase);

  const plinthGoldRim1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.282, 0.014, 10, 32)), cribChampagneGilt);
  plinthGoldRim1.rotation.x = Math.PI * 0.5;
  plinthGoldRim1.position.y = 0.048;
  const plinthGoldRim2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.200, 0.012, 8, 28)), cribBurnishedGold);
  plinthGoldRim2.rotation.x = Math.PI * 0.5;
  plinthGoldRim2.position.y = 0.120;
  const plinthCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.013, 8, 22)), cribChampagneGilt);
  plinthCollar.rotation.x = Math.PI * 0.5;
  plinthCollar.position.y = 0.300;
  plinthGroup.add(plinthGoldRim1, plinthGoldRim2, plinthCollar);

  // 基座周圈 8 枚鎏金玫瑰花饰 + 柱座 6 片茛苕叶花萼
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = buildGildedRosette(0.68, i % 2 === 1);
    r.position.set(Math.cos(a) * 0.242, 0.088, Math.sin(a) * 0.242);
    r.rotation.y = -a + Math.PI * 0.5;
    r.rotation.x = -0.35;
    plinthGroup.add(r);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lf = new THREE.Mesh(acanthusLeafGeo, cribChampagneGilt);
    lf.scale.set(0.65, 1.05, 0.65);
    lf.position.set(Math.cos(a) * 0.074, 0.19, Math.sin(a) * 0.074);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = -0.22;
    plinthGroup.add(lf);
  }
  cradleRoot.add(plinthGroup);

  // 优雅 S 形凹槽鎏金鹅颈悬臂 + 中段车花雪瓷花瓶结 + 双重镂空卷草肩撑
  const gooseneckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(standBaseX, 0.38, standBaseZ),
    new THREE.Vector3(standBaseX - 0.05, 1.38, standBaseZ - 0.04),
    new THREE.Vector3(standBaseX - 0.09, 2.38, standBaseZ + 0.04),
    new THREE.Vector3(standBaseX + 0.14, 3.08, standBaseZ * 0.52),
    new THREE.Vector3(-0.34, 3.34, -0.18),
    new THREE.Vector3(-0.08, 3.26, -0.04),
    new THREE.Vector3(0.0, 3.16, 0.0),
  ]);
  const gooseneckStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gooseneckCurve, 44, 0.030, 14, false)), cribChampagneGilt);
  gooseneckStem.castShadow = true;

  // 沿鹅颈臂身的精致螺旋金线细筋
  const neckCollarTs = [0.18, 0.32, 0.58, 0.78, 0.92];
  const gooseneckRingGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 8, 16));
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpTan = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  for (const nt of neckCollarTs) {
    const pt = gooseneckCurve.getPointAt(nt);
    gooseneckCurve.getTangentAt(nt, tmpTan).normalize();
    const ring = new THREE.Mesh(gooseneckRingGeo, cribBurnishedGold);
    ring.position.copy(pt);
    tmpQ.setFromUnitVectors(tmpUp, tmpTan);
    ring.quaternion.copy(tmpQ);
    ring.rotateX(Math.PI * 0.5);
    cradleRoot.add(ring);
  }

  // 双层镂空 C 形卷草鹅颈撑饰
  const scrollBraceCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(standBaseX - 0.08, 2.08, standBaseZ + 0.02),
    new THREE.Vector3(standBaseX + 0.18, 2.48, standBaseZ * 0.64),
    new THREE.Vector3(-0.46, 2.88, -0.28),
    new THREE.Vector3(-0.24, 3.20, -0.13),
  ]);
  const scrollBraceCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(standBaseX - 0.06, 2.34, standBaseZ + 0.04),
    new THREE.Vector3(standBaseX + 0.04, 2.66, standBaseZ * 0.74),
    new THREE.Vector3(-0.52, 2.74, -0.34),
    new THREE.Vector3(-0.42, 2.88, -0.26),
  ]);
  const scrollBrace1 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollBraceCurve1, 24, 0.015, 8, false)), cribChampagneGilt);
  const scrollBrace2 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollBraceCurve2, 18, 0.010, 7, false)), cribBurnishedGold);

  // 立柱中段车花雪瓷束腰瓶饰 + 描金环
  const midPorcelainUrn = new THREE.Mesh(makeLatheGeo([
    [0.032, 0.0], [0.056, 0.04], [0.068, 0.10], [0.062, 0.16], [0.042, 0.21], [0.050, 0.25], [0.032, 0.28],
  ], 18), cribIvoryPorcelain);
  midPorcelainUrn.position.set(standBaseX - 0.05, 1.22, standBaseZ - 0.04);
  const urnGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.007, 8, 22)), cribChampagneGilt);
  urnGoldBand.rotation.x = Math.PI * 0.5;
  urnGoldBand.position.set(standBaseX - 0.05, 1.33, standBaseZ - 0.04);
  cradleRoot.add(gooseneckStem, scrollBrace1, scrollBrace2, midPorcelainUrn, urnGoldBand);

  // 立柱中上部香槟粉缎带结
  {
    const ribbonAnchor = gooseneckCurve.getPointAt(0.45);
    const poleRibbonG = buildSilkBow(cribSatinBlush, { scale: 1.05, withTassels: true, tailLen: 0.28 });
    poleRibbonG.position.copy(ribbonAnchor);
    poleRibbonG.position.z += 0.036;
    poleRibbonG.rotation.y = 0.28;
    const wrapBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 10, 22)), cribSatinBlush);
    wrapBand.rotation.x = Math.PI * 0.5;
    wrapBand.position.set(0, 0, -0.036);
    poleRibbonG.add(wrapBand);
    cradleRoot.add(poleRibbonG);
  }

  // 镂空公爵皇冠华盖顶冠（crownRx = 0.56, crownRz = 0.43, crownY = 3.12）
  const crownRx = 0.56;
  const crownRz = 0.43;
  const crownY = 3.12;
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, crownY, 0);
  cradleRoot.add(crownGroup);

  // 双层台阶描金冠圈 + 蓝绒珠饰冠带 + 16 颗小金珠
  const crownRingUpper = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(crownRx, 0.022, 12, 44)), cribChampagneGilt);
  crownRingUpper.rotation.x = Math.PI * 0.5;
  crownRingUpper.scale.set(1.0, crownRz / crownRx, 1.0);
  crownRingUpper.position.y = 0.042;

  const crownRingLower = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(crownRx * 1.02, 0.020, 12, 44)), cribChampagneGilt);
  crownRingLower.rotation.x = Math.PI * 0.5;
  crownRingLower.scale.set(1.0, crownRz / crownRx, 1.0);
  crownRingLower.position.y = -0.034;

  const crownFrieze = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(crownRx * 0.99, crownRx * 1.01, 0.072, 44, 1, true)),
    cribSapphireEnamel
  );
  crownFrieze.scale.set(1.0, 1.0, crownRz / crownRx);
  crownFrieze.position.y = 0.004;
  crownGroup.add(crownRingUpper, crownRingLower, crownFrieze);

  const crownBeadGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bead = new THREE.Mesh(crownBeadGeo, i % 2 === 0 ? cribPearlMat : cribChampagneGilt);
    bead.position.set(Math.cos(a) * crownRx * 1.01, 0.004, Math.sin(a) * crownRz * 1.01);
    crownGroup.add(bead);
  }

  // 12 枚公爵霜莲/鸢尾花镂空皇冠尖齿（ExtrudeGeometry 3 瓣花冠）
  const coronetCrestGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.042, 0);
    s.quadraticCurveTo(-0.048, 0.042, -0.032, 0.068);
    s.quadraticCurveTo(-0.018, 0.046, -0.012, 0.040);
    s.quadraticCurveTo(-0.018, 0.088, 0, 0.118);
    s.quadraticCurveTo(0.018, 0.088, 0.012, 0.040);
    s.quadraticCurveTo(0.018, 0.046, 0.032, 0.068);
    s.quadraticCurveTo(0.048, 0.042, 0.042, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    g.translate(0, 0, -0.006);
    return tracker.geo(g);
  })();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const crest = new THREE.Mesh(coronetCrestGeo, i % 2 === 0 ? cribChampagneGilt : cribBurnishedGold);
    crest.position.set(Math.cos(a) * crownRx * 0.99, 0.048, Math.sin(a) * crownRz * 0.99);
    crest.rotation.y = -a + Math.PI * 0.5;
    crest.rotation.x = -0.10;
    const pearl = new THREE.Mesh(crownBeadGeo, cribPearlMat);
    pearl.scale.setScalar(0.85);
    pearl.position.set(0, 0.122, 0);
    crest.add(pearl);
    crownGroup.add(crest);
  }

  // 8 道优雅 S-弧花丝皇冠金肋 + 肋背小珍珠 + 顶冠星芒宝球
  const ribBeadGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 7, 6));
  for (let ai = 0; ai < 8; ai++) {
    const a = (ai / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ribCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(ca * crownRx * 0.98, 0.04, sa * crownRz * 0.98),
      new THREE.Vector3(ca * crownRx * 0.94, 0.28, sa * crownRz * 0.94),
      new THREE.Vector3(ca * crownRx * 0.34, 0.44, sa * crownRz * 0.34),
      new THREE.Vector3(0, 0.42, 0)
    );
    const ribMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(ribCurve, 18, ai % 2 === 0 ? 0.013 : 0.0095, 8, false)),
      ai % 2 === 0 ? cribChampagneGilt : cribBurnishedGold
    );
    crownGroup.add(ribMesh);
    for (const bt of [0.26, 0.52, 0.76]) {
      const bp = ribCurve.getPointAt(bt);
      const b = new THREE.Mesh(ribBeadGeo, cribPearlMat);
      b.position.copy(bp);
      b.position.y += 0.011;
      crownGroup.add(b);
    }
  }
  const crownOrb = new THREE.Mesh(finialLatheGeo, cribChampagneGilt);
  crownOrb.position.set(0, 0.40, 0);
  crownGroup.add(crownOrb);

  // 冠内柔软褶皱丝绒穹顶内衬（带径向柔褶）+ 中央镀金太阳花吊环
  const soffitGeo = new THREE.SphereGeometry(crownRx * 0.96, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.44);
  const sofPos = soffitGeo.attributes.position;
  for (let i = 0; i < sofPos.count; i++) {
    const x = sofPos.getX(i);
    const y = sofPos.getY(i);
    const z = sofPos.getZ(i);
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const gather = Math.sin(ang * 16) * 0.010 * (r / crownRx);
    sofPos.setXYZ(i, x, y * 0.52 + gather, z * (crownRz / crownRx));
  }
  soffitGeo.computeVertexNormals();
  const crownSoffitMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfef8ee,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.82,
    sheenColor: new THREE.Color(0xfffaf2),
    side: THREE.DoubleSide,
  }));
  const crownSoffit = new THREE.Mesh(tracker.geo(soffitGeo), crownSoffitMat);
  crownSoffit.position.y = 0.02;
  const soffitRosette = buildGildedRosette(1.85, false);
  soffitRosette.rotation.x = Math.PI * 0.5;
  soffitRosette.position.y = 0.01;
  crownGroup.add(crownSoffit, soffitRosette);

  // 冠檐精致镂空威尼斯蕾丝短裙边（零僵硬塑料片）
  const crownValanceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffcf6,
    ...(venetianLaceSuite.map ? { map: venetianLaceSuite.map } : {}),
    ...(venetianLaceSuite.alphaMap ? { alphaMap: venetianLaceSuite.alphaMap, alphaTest: 0.42 } : {}),
    ...(venetianLaceSuite.bumpMap ? { bumpMap: venetianLaceSuite.bumpMap, bumpScale: 0.006 } : {}),
    roughness: 0.76,
    sheen: 0.78,
    side: THREE.DoubleSide,
  }));
  const crownValanceGeo = new THREE.CylinderGeometry(crownRx * 1.01, crownRx * 1.06, 0.145, 56, 4, true);
  const cvPos = crownValanceGeo.attributes.position;
  for (let i = 0; i < cvPos.count; i++) {
    const x = cvPos.getX(i);
    const y = cvPos.getY(i);
    const z = cvPos.getZ(i);
    const ang = Math.atan2(z, x);
    const downT = 0.5 - y / 0.145;
    const pleat = Math.sin(ang * 24) * 0.008 * (0.25 + 0.75 * downT);
    const rScale = 1.0 + pleat;
    cvPos.setXYZ(i, x * rScale, y, z * (crownRz / crownRx) * rScale);
  }
  crownValanceGeo.computeVertexNormals();
  const cvUv = crownValanceGeo.attributes.uv;
  for (let i = 0; i < cvUv.count; i++) cvUv.setX(i, cvUv.getX(i) * 3.0);
  const canopyValance = new THREE.Mesh(tracker.geo(crownValanceGeo), crownValanceMat);
  canopyValance.position.y = -0.105;
  crownGroup.add(canopyValance);

  // 真实轻透星点欧根纱垂褶帘幔 GLSL Shader（采样程序化星点蕾丝图 + 柔润菲涅耳丝光边缘）
  const fallbackOrganzaTex = organzaTulleTex || (() => {
    const t = new THREE.DataTexture(new Uint8Array([255, 252, 246, 86]), 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const laceVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSway: { value: 0.14 },
      uTint: { value: new THREE.Color(0xfffdf8) },
      uTex: { value: fallbackOrganzaTex },
      uHasTex: { value: organzaTulleTex ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSway;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        float hang = pow(1.0 - uv.y, 1.35);
        float wave = sin(uv.y * 5.2 - uTime * 1.65 + p.x * 2.8) * 0.042 * hang * (0.42 + uSway * 1.45);
        p.z += wave;
        p.x += cos(uv.y * 3.6 + uTime * 1.35) * 0.015 * hang * min(1.30, 0.40 + uSway * 0.95);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      uniform sampler2D uTex;
      uniform float uHasTex;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec4 texSample = texture2D(uTex, vUv);
        vec3 n = normalize(vNormalV);
        if (!gl_FrontFacing) n = -n;
        vec3 vDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(n, vDir)), 1.9);
        float topSmooth = smoothstep(1.0, 0.93, vUv.y) * 0.14 + 0.86;
        float botFade = smoothstep(0.0, 0.045, vUv.y);
        float baseAlpha = uHasTex > 0.5 ? texSample.a : (0.24 + 0.16 * smoothstep(0.14, 0.05, vUv.y));
        float pleatSheen = fresnel * 0.24;
        float alpha = clamp((baseAlpha * 0.88 + pleatSheen) * topSmooth * botFade, 0.0, 0.64);
        vec3 baseCol = uHasTex > 0.5 ? mix(uTint, texSample.rgb, 0.82) : uTint;
        vec3 rimCol = mix(baseCol, vec3(1.0, 0.985, 0.945), fresnel * 0.45);
        gl_FragColor = vec4(rimCol, alpha);
      }
    `,
  }));

  // 高分段双分帘欧根纱幔（44×34 柔密细褶，腰部由香槟金丝带流苏束回两侧，绝非僵硬圆锥！）
  const canopyTopY = crownY - 0.04;
  const canopyBotY = 0.48;
  const canopyWaistT = 0.55; // 对应 y ≈ 1.67
  const canopyGatherAbsX = 0.87;
  const canopyGatherZ = -0.58;

  function buildGatheredCanopyPanelGeo(side) {
    const segU = 44;
    const segV = 34;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iv = 0; iv <= segV; iv++) {
      const vNorm = iv / segV; // 0 底 -> 1 顶
      const downT = 1.0 - vNorm; // 0 顶 -> 1 底
      const y = canopyTopY + (canopyBotY - canopyTopY) * downT;

      const flare = Math.pow(Math.sin(Math.min(1, downT * 1.12) * Math.PI * 0.5), 0.76);
      const waist = Math.exp(-Math.pow((downT - canopyWaistT) / 0.16, 2));
      const belowTie = Math.max(0, (downT - canopyWaistT) / (1.0 - canopyWaistT));
      const rx = crownRx * 0.94 + flare * 0.36 + belowTie * 0.08;
      const rz = crownRz * 0.92 + flare * 0.34 + belowTie * 0.06;
      const supExp = 1.0 - 0.26 * flare;

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU; // 0 后中缝 -> 1 前开帘缘
        const backAng = -Math.PI * 0.5;
        const frontLimit = side < 0
          ? -Math.PI + 0.16 + waist * 0.30
          : -0.16 - waist * 0.30;
        const ang = backAng + (frontLimit - backAng) * u;

        // 14 道细腻欧根纱丝绸垂褶（u = 0 严格为 0 保证后中缝 100% 连续零撕裂）
        const pleatAmp = 0.019 * (0.22 + 0.78 * downT) * (1.0 - waist * 0.52);
        const pleat = Math.sin(u * 7.0 * Math.PI * 2.0) * pleatAmp
          + Math.sin(u * 4.0 * Math.PI * 2.0) * pleatAmp * 0.38
          + Math.sin(u * 13.0 * Math.PI * 2.0) * pleatAmp * 0.16;

        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        let px = Math.sign(ca) * Math.pow(Math.abs(ca), supExp) * (rx + pleat);
        let pz = Math.sign(sa) * Math.pow(Math.abs(sa), supExp) * (rz + pleat * 0.85);

        const gatherX = side * canopyGatherAbsX;
        const gatherZ = canopyGatherZ;
        const gatherPull = waist * Math.pow(u, 1.55) * 0.92;
        px += (gatherX - px) * gatherPull;
        pz += (gatherZ - pz) * gatherPull;

        positions.push(px, y, pz);
        uvs.push(u, vNorm);
      }
    }

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  for (const side of [-1, 1]) {
    const veilMesh = new THREE.Mesh(buildGatheredCanopyPanelGeo(side), laceVeilMat);
    cradleRoot.add(veilMesh);

    // 左右束帘香槟金丝缎束带、蝴蝶结与双垂坠真丝流苏（位于 z = -0.58，与摇摆床身零冲突）
    const tieY = canopyTopY + (canopyBotY - canopyTopY) * canopyWaistT;
    const tieGroup = new THREE.Group();
    tieGroup.position.set(side * canopyGatherAbsX, tieY, canopyGatherZ);
    const cordLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.011, 8, 22)), cribChampagneGilt);
    cordLoop.rotation.x = Math.PI * 0.5;
    cordLoop.scale.set(1.15, 0.82, 1.0);
    const tieBow = buildSilkBow(cribSatinBlush, { scale: 0.78, withTassels: true, tailLen: 0.22 });
    tieBow.position.set(side * 0.03, 0, 0.056);
    tieBow.rotation.y = side * 0.35;
    tieGroup.add(cordLoop, tieBow);
    cradleRoot.add(tieGroup);
  }

  // --------------------------------------------------------------------------
  // 2.1B 可物理摇摆的 10x 洛可可贵族摇篮床身（cradlePivot 贴合地毯精准摇摆）
  // --------------------------------------------------------------------------
  const cradlePivot = new THREE.Group();
  cradlePivot.position.set(0, 0.04, 0);
  cradleRoot.add(cradlePivot);

  // ① 精雕洛可可天鹅颈 S 卷草摇摆弧轨底座（ExtrudeGeometry 倒角象牙雕花弧轨 + 鎏金镶条 + 卷涡花饰 + 竖琴车花撑架）
  const rockerEvalBot = (t) => 0.008 + 0.295 * t * t + 0.042 * Math.pow(Math.abs(t), 4);
  const rockerEvalTop = (t) => rockerEvalBot(t) + 0.076 - 0.024 * t * t;
  const rockerGeo = (() => {
    const sh = new THREE.Shape();
    const steps = 36;
    const xMax = 0.89;
    // 下缘弧线：从左端 (-0.89) 经精准接地最低点 (0, 0.008) 扫至右端 (+0.89)
    for (let i = 0; i <= steps; i++) {
      const t = -1 + (2 * i) / steps;
      const x = xMax * t;
      const y = rockerEvalBot(t);
      if (i === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    }
    // 右端上卷天鹅颈圆头
    const rBotY = rockerEvalBot(1);
    const rTopY = rockerEvalTop(1);
    sh.bezierCurveTo(xMax + 0.068, rBotY + 0.025, xMax + 0.062, rTopY + 0.072, xMax - 0.015, rTopY + 0.068);
    sh.bezierCurveTo(xMax - 0.058, rTopY + 0.064, xMax - 0.048, rTopY + 0.016, xMax - 0.022, rTopY);
    // 上缘弧线：由右返回左
    for (let i = steps - 1; i >= 1; i--) {
      const t = -1 + (2 * i) / steps;
      sh.lineTo(xMax * t, rockerEvalTop(t));
    }
    // 左端上卷天鹅颈圆头（严格镜像）
    const lBotY = rockerEvalBot(-1);
    const lTopY = rockerEvalTop(-1);
    sh.bezierCurveTo(-xMax + 0.048, lTopY + 0.016, -xMax + 0.058, lTopY + 0.064, -xMax + 0.015, lTopY + 0.068);
    sh.bezierCurveTo(-xMax - 0.062, lTopY + 0.072, -xMax - 0.068, lBotY + 0.025, -xMax, lBotY);
    sh.closePath();

    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 18,
    });
    g.translate(0, 0, -0.032);
    return tracker.geo(g);
  })();

  // 摇轨侧壁鎏金卷草装饰线
  const rockerMidPts = [];
  for (let i = 0; i <= 28; i++) {
    const t = -0.96 + (1.92 * i) / 28;
    rockerMidPts.push(new THREE.Vector3(0.89 * t, (rockerEvalBot(t) + rockerEvalTop(t)) * 0.5, 0));
  }
  const rockerGiltStripGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rockerMidPts), 36, 0.0085, 7, false));

  // 天鹅颈卷端螺旋鎏金卷涡
  const voluteSpiralPts = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    const ang = -Math.PI * 0.4 + u * Math.PI * 1.95;
    const rad = 0.044 * (1.0 - u * 0.66);
    voluteSpiralPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0));
  }
  const voluteSpiralGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(voluteSpiralPts), 20, 0.0075, 7, false));

  // 竖琴形 S 弯车花底架支腿 + 茛苕雕花托角 + 古铜玫瑰枢轴花扣
  const crossStretcherGeo = makeLatheGeo([
    [0.022, 0.0], [0.026, 0.05], [0.016, 0.11], [0.028, 0.24], [0.020, 0.36],
    [0.036, 0.46], [0.042, 0.52], [0.036, 0.58], [0.020, 0.68], [0.028, 0.80],
    [0.016, 0.93], [0.026, 0.99], [0.022, 1.04],
  ], 16);

  for (const rz of [-0.52, 0.52]) {
    const outZ = rz > 0 ? 1 : -1;
    const rocker = new THREE.Mesh(rockerGeo, cribIvoryPorcelain);
    rocker.position.set(0, 0, rz);
    rocker.castShadow = true;
    cradlePivot.add(rocker);

    // 内外双侧鎏金装饰线
    for (const faceZ of [-0.040, 0.040]) {
      const strip = new THREE.Mesh(rockerGiltStripGeo, cribChampagneGilt);
      strip.position.set(0, 0, rz + faceZ);
      cradlePivot.add(strip);
    }

    // 摇轨两端天鹅颈螺旋鎏金卷涡与玫瑰圆扣
    for (const endDir of [-1, 1]) {
      const tipX = endDir * 0.875;
      const tipY = rockerEvalTop(1) + 0.022;
      for (const faceZ of [-0.041, 0.041]) {
        const vol = new THREE.Mesh(voluteSpiralGeo, cribChampagneGilt);
        vol.position.set(tipX, tipY, rz + faceZ);
        if (endDir < 0) vol.scale.x = -1;
        cradlePivot.add(vol);
      }
      const endRos = buildGildedRosette(0.76, true);
      endRos.position.set(tipX, tipY, rz + outZ * 0.042);
      if (outZ < 0) endRos.rotation.y = Math.PI;
      cradlePivot.add(endRos);
    }

    // 中央摇轨底心装饰玫瑰徽
    const midRos = buildGildedRosette(0.86, false);
    midRos.position.set(0, (rockerEvalBot(0) + rockerEvalTop(0)) * 0.5, rz + outZ * 0.042);
    if (outZ < 0) midRos.rotation.y = Math.PI;
    cradlePivot.add(midRos);

    // 两侧 S 形洛可可竖琴腿柱 + 鎏金卷草角托 + 上下古铜花卉枢轴圆扣
    for (const sx of [-1, 1]) {
      const baseT = 0.62;
      const footX = sx * 0.89 * baseT;
      const footY = rockerEvalTop(baseT) - 0.008;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(footX, footY, rz),
        new THREE.Vector3(sx * 0.48, 0.36, rz),
        new THREE.Vector3(sx * 0.54, 0.56, rz),
        new THREE.Vector3(sx * 0.61, 0.76, rz),
      ]);
      const legMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 22, 0.030, 10, false)), cribIvoryPorcelain);
      legMesh.castShadow = true;
      const legGiltTrim = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 22, 0.010, 7, false)), cribChampagneGilt);
      legGiltTrim.position.z = outZ * 0.026;
      cradlePivot.add(legMesh, legGiltTrim);

      // 柱脚鎏金茛苕花丝托卷（连接摇轨弧面）
      const braceBotCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.38, rockerEvalTop(0.43), rz),
        new THREE.Vector3(sx * 0.45, 0.25, rz),
        new THREE.Vector3(sx * 0.50, 0.36, rz),
      ]);
      const braceBot = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceBotCurve, 14, 0.012, 7, false)), cribBurnishedGold);

      // 柱顶鎏金卷草托角（承托床箱雕花裙栏）
      const braceTopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.53, 0.56, rz),
        new THREE.Vector3(sx * 0.43, 0.66, rz),
        new THREE.Vector3(sx * 0.34, 0.74, rz),
      ]);
      const braceTop = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceTopCurve, 14, 0.013, 7, false)), cribChampagneGilt);
      cradlePivot.add(braceBot, braceTop);

      // 上下古铜玫瑰花扣
      const jBot = buildGildedRosette(0.88, true);
      jBot.position.set(footX, footY + 0.015, rz + outZ * 0.036);
      if (outZ < 0) jBot.rotation.y = Math.PI;
      const jTop = buildGildedRosette(0.80, false);
      jTop.position.set(sx * 0.60, 0.73, rz + outZ * 0.036);
      if (outZ < 0) jTop.rotation.y = Math.PI;
      cradlePivot.add(jBot, jTop);
    }
  }

  // 双根古典车花横向连接撑（z: -0.52 -> +0.52）+ 纵脊雕花弯撑 + 中央迷你鎏金宝瓶饰
  for (const sx of [-0.50, 0.50]) {
    const cs = new THREE.Mesh(crossStretcherGeo, cribAntiqueIvory);
    cs.rotation.x = Math.PI * 0.5;
    cs.position.set(sx, 0.30, -0.52);
    const csRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.043, 0.008, 8, 18)), cribChampagneGilt);
    csRing.position.set(sx, 0.30, 0);
    cradlePivot.add(cs, csRing);
  }
  const spineCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.50, 0.30, 0),
    new THREE.Vector3(0, 0.39, 0),
    new THREE.Vector3(0.50, 0.30, 0)
  );
  const spineMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spineCurve, 22, 0.020, 10, false)), cribIvoryPorcelain);
  const spineUrn = new THREE.Mesh(finialLatheGeo, cribChampagneGilt);
  spineUrn.scale.setScalar(0.55);
  spineUrn.position.set(0, 0.35, 0);
  cradlePivot.add(spineMesh, spineUrn);

  // ② 多阶雕花床箱下栏（Apron）+ 中央雕花下垂徽饰 + 14 枚玫瑰浮雕徽章
  const apronCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.14, 1.06)), cribIvoryPorcelain);
  apronCore.position.y = 0.80;
  apronCore.castShadow = true;
  const apronSillUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.032, 1.12)), cribAntiqueIvory);
  apronSillUpper.position.y = 0.875;
  const apronGiltChannel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.022, 1.10)), cribChampagneGilt);
  apronGiltChannel.position.y = 0.842;
  const apronLowerMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.81, 0.028, 1.11)), cribAntiqueIvory);
  apronLowerMolding.position.y = 0.742;
  const apronBottomBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.83, 0.015, 1.13)), cribChampagneGilt);
  apronBottomBead.position.y = 0.728;
  cradlePivot.add(apronCore, apronSillUpper, apronGiltChannel, apronLowerMolding, apronBottomBead);

  // 前后下栏雕花玫瑰徽饰（每侧 5 枚 + 中央垂坠花饰）
  for (const sz of [-1, 1]) {
    const faceZ = sz * 0.552;
    for (const rx of [-0.66, -0.33, 0.0, 0.33, 0.66]) {
      const ros = buildGildedRosette(rx === 0 ? 1.12 : 0.78, rx !== 0 && Math.abs(rx) > 0.5);
      ros.position.set(rx, 0.795, faceZ);
      if (sz < 0) ros.rotation.y = Math.PI;
      cradlePivot.add(ros);
    }
    // 中央下栏描金小卷草花冠
    for (const dir of [-1, 1]) {
      const cArc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(dir * 0.04, 0.79, faceZ + sz * 0.008),
        new THREE.Vector3(dir * 0.14, 0.745, faceZ + sz * 0.012),
        new THREE.Vector3(dir * 0.24, 0.785, faceZ + sz * 0.008)
      );
      cradlePivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cArc, 12, 0.008, 6, false)), cribChampagneGilt));
    }
  }

  // ③ 高分段真丝百褶与威尼斯镂空花边床裙（64×12 细密柔褶 + 真实扇贝孔眼镂空 + 四角绸缎蝴蝶结）
  function buildPleatedValanceGeo(width, height, { pleats = 22, segU = 64, segV = 12, foldDepth = 0.011, repeatU = 2.0 } = {}) {
    const geo = new THREE.PlaneGeometry(width, height, segU, segV);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = Math.max(0, Math.min(1, x / width + 0.5));
      const downT = Math.max(0, Math.min(1, 0.5 - y / height)); // 0 顶 -> 1 底（严格钳位零负数 NaN）
      const edgeFade = Math.sin(Math.PI * u);
      const uWarp = u + 0.012 * Math.sin(u * Math.PI * 4.0);
      const finePleat = Math.sin(uWarp * pleats * Math.PI * 2.0) * foldDepth * (0.28 + 0.72 * downT);
      const softWave = Math.sin(u * 5.0 * Math.PI * 2.0 + 0.8) * (foldDepth * 0.34 * downT) * edgeFade;
      const flare = Math.pow(downT, 1.35) * 0.022;
      pos.setZ(i, finePleat + softWave + flare);
      uv.setX(i, u * repeatU);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const valanceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffcf6,
    ...(venetianLaceSuite.map ? { map: venetianLaceSuite.map } : {}),
    ...(venetianLaceSuite.alphaMap ? { alphaMap: venetianLaceSuite.alphaMap, alphaTest: 0.42 } : {}),
    ...(venetianLaceSuite.bumpMap ? { bumpMap: venetianLaceSuite.bumpMap, bumpScale: 0.008 } : {}),
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.86,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xfffaf0),
    side: THREE.DoubleSide,
  }));

  const valanceLongGeo = buildPleatedValanceGeo(1.80, 0.275, { pleats: 24, segU: 64, segV: 12, foldDepth: 0.011, repeatU: 3.0 });
  const valanceShortGeo = buildPleatedValanceGeo(1.09, 0.275, { pleats: 14, segU: 40, segV: 12, foldDepth: 0.011, repeatU: 2.0 });
  for (const sz of [-1, 1]) {
    const sk = new THREE.Mesh(valanceLongGeo, valanceMat);
    sk.position.set(0, 0.605, sz * 0.555);
    if (sz < 0) sk.rotation.y = Math.PI;
    cradlePivot.add(sk);
  }
  for (const sx of [-1, 1]) {
    const sk = new THREE.Mesh(valanceShortGeo, valanceMat);
    sk.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sk.position.set(sx * 0.905, 0.605, 0);
    cradlePivot.add(sk);
  }

  // 床裙四角香槟粉绸缎蝴蝶结
  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const cBow = buildSilkBow(cribSatinBlush, { scale: 0.62, withTassels: false, tailLen: 0.14 });
      cBow.position.set(cx * 0.912, 0.735, cz * 0.562);
      cBow.rotation.y = Math.atan2(cx, cz);
      cradlePivot.add(cBow);
    }
  }

  // ④ 皇室丰盈床品（绗缝圆角滚边床垫 + 翻折冰丝床单 + 蕾丝荷叶云朵枕 + 金流苏圆滚枕 + 维斯特利亚霜莲刺绣锦被 + 手工雪狐毛绒玩偶）
  // 4.1 柔圆绗缝真丝床垫 + 连续香槟金滚边绳
  const mattressGeo = new THREE.BoxGeometry(1.66, 0.19, 0.96, 24, 6, 16);
  const mPos = mattressGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    const nx = x / 0.83;
    const nz = z / 0.48;
    const ny = y / 0.095;
    const edgeRound = Math.max(0, 1 - Math.pow(nx, 6) * 0.25) * Math.max(0, 1 - Math.pow(nz, 6) * 0.25);
    const crown = ny > 0 ? Math.max(0, 1 - nx * nx * 0.35) * Math.max(0, 1 - nz * nz * 0.35) * 0.022 : 0;
    const dimple = ny > 0.6 ? Math.sin(x * 16) * Math.sin(z * 16) * 0.004 : 0;
    mPos.setXYZ(i, x * (0.97 + 0.03 * edgeRound), y * (0.86 + 0.14 * edgeRound) + crown + dimple, z * (0.97 + 0.03 * edgeRound));
  }
  mattressGeo.computeVertexNormals();
  const mattressMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfefaf2,
    roughness: 0.80,
    sheen: 0.76,
    sheenColor: new THREE.Color(0xffffff),
  }));
  const mattress = new THREE.Mesh(tracker.geo(mattressGeo), mattressMat);
  mattress.position.y = 0.955;
  cradlePivot.add(mattress);

  // 床垫上沿连续香槟金丝缎滚边
  const pipingPts = [];
  const pHw = 0.815;
  const pHd = 0.465;
  const pR = 0.06;
  const corners = [
    [pHw - pR, pHd - pR, 0, Math.PI * 0.5],
    [-pHw + pR, pHd - pR, Math.PI * 0.5, Math.PI],
    [-pHw + pR, -pHd + pR, Math.PI, Math.PI * 1.5],
    [pHw - pR, -pHd + pR, Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [cx, cz, a0, a1] of corners) {
    for (let k = 0; k <= 5; k++) {
      const a = a0 + (a1 - a0) * (k / 5);
      pipingPts.push(new THREE.Vector3(cx + Math.cos(a) * pR, 1.045, cz + Math.sin(a) * pR));
    }
  }
  const mattressPiping = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipingPts, true), 64, 0.0095, 7, true)),
    cribChampagneGilt
  );
  cradlePivot.add(mattressPiping);

  // 4.2 洁白精绣细亚麻翻折床单（柔和自然褶皱覆于床头段）
  const sheetGeo = new THREE.PlaneGeometry(0.68, 0.92, 18, 22);
  sheetGeo.rotateX(-Math.PI * 0.5);
  const shPos = sheetGeo.attributes.position;
  for (let i = 0; i < shPos.count; i++) {
    const x = shPos.getX(i);
    const z = shPos.getZ(i);
    const wave = Math.sin(z * 11 + x * 4) * 0.006 + Math.cos(x * 9) * 0.004;
    const edgeDrop = -Math.pow(Math.abs(z) / 0.46, 4) * 0.028;
    shPos.setY(i, wave + edgeDrop);
  }
  sheetGeo.computeVertexNormals();
  const sheetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.84,
    sheen: 0.72,
    sheenColor: new THREE.Color(0xf6faff),
    side: THREE.DoubleSide,
  }));
  const linenSheet = new THREE.Mesh(tracker.geo(sheetGeo), sheetMat);
  linenSheet.position.set(-0.46, 1.062, 0);
  cradlePivot.add(linenSheet);

  // 4.3 维斯特利亚霜莲星纹刺绣绗缝真丝锦被（高分段柔鼓有机折痕，零方砖感！）
  const duvetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    ...(duvetSuite.map ? { map: duvetSuite.map } : { color: 0xf7dce4 }),
    ...(duvetSuite.bumpMap ? { bumpMap: duvetSuite.bumpMap, bumpScale: 0.012 } : {}),
    roughness: 0.80,
    metalness: 0.02,
    sheen: 0.88,
    sheenRoughness: 0.64,
    sheenColor: new THREE.Color(0xfff6f9),
    side: THREE.DoubleSide,
  }));
  const duvetGeo = new THREE.BoxGeometry(1.14, 0.14, 0.91, 32, 6, 26);
  const dPos = duvetGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    const nx = x / 0.57;
    const nz = z / 0.455;
    const puff = Math.max(0, 1 - nx * nx * 0.54) * Math.max(0, 1 - nz * nz * 0.58);
    if (y > 0) {
      const quiltDimple = Math.sin(x * 18 + z * 18) * Math.sin(x * 18 - z * 18) * 0.0055;
      const organicCrease = Math.sin(x * 5.2 - z * 3.8 + 0.6) * 0.012 * puff
        + Math.cos(z * 6.4 + x * 2.5) * 0.007 * puff;
      dPos.setY(i, y * (0.42 + 0.92 * puff) + puff * 0.085 + quiltDimple + organicCrease);
    } else {
      dPos.setY(i, y * 0.55);
    }
  }
  duvetGeo.computeVertexNormals();
  const blanket = new THREE.Mesh(tracker.geo(duvetGeo), duvetMat);
  blanket.position.set(0.24, 1.075, 0);
  blanket.castShadow = true;
  cradlePivot.add(blanket);

  // 蓬松柔折冰蓝丝缎被头翻卷 + 编织香槟金滚边绳
  const cuffGeo = new THREE.CapsuleGeometry(0.088, 0.74, 12, 22);
  cuffGeo.rotateX(Math.PI * 0.5);
  const cfPos = cuffGeo.attributes.position;
  for (let i = 0; i < cfPos.count; i++) {
    const x = cfPos.getX(i);
    const y = cfPos.getY(i);
    const z = cfPos.getZ(i);
    const wrinkle = Math.sin(z * 14.0 + x * 8.0) * 0.007;
    cfPos.setXYZ(i, x * 1.28, y * 0.70 + wrinkle, z);
  }
  cuffGeo.computeVertexNormals();
  const blanketFold = new THREE.Mesh(tracker.geo(cuffGeo), cribSilkBlue);
  blanketFold.position.set(-0.28, 1.105, 0);
  const foldTrim = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.013, 0.78, 8, 14)), cribChampagneGilt);
  foldTrim.rotation.x = Math.PI * 0.5;
  foldTrim.position.set(-0.20, 1.142, 0);
  cradlePivot.add(blanketFold, foldTrim);

  // 4.4 蓬松威尼斯蕾丝荷叶边云朵小枕 + 靠床头冰蓝圆滚丝枕（双端金丝流苏）
  const pillowGeo = new THREE.SphereGeometry(0.24, 28, 18);
  const pPos = pillowGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const z = pPos.getZ(i);
    const r = Math.hypot(x, z);
    const dimple = y > 0 ? Math.exp(-r * r * 38) * 0.036 : 0;
    const cornerPinch = 1.0 + 0.12 * Math.abs(Math.sin(Math.atan2(z, x) * 2.0));
    pPos.setXYZ(i, x * 0.76 * cornerPinch, y * 0.42 - dimple, z * 1.26 * cornerPinch);
  }
  pillowGeo.computeVertexNormals();
  const softQuiltPink = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7d6e1,
    roughness: 0.90,
    sheen: 0.85,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xfff4f8),
    side: THREE.DoubleSide,
  }));
  const softQuiltBlue = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbdd8f7,
    roughness: 0.86,
    sheen: 0.82,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xf2f8ff),
  }));
  const softPillowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffdf9,
    roughness: 0.86,
    sheen: 0.90,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffffff),
  }));
  const pillowGroup = new THREE.Group();
  pillowGroup.position.set(-0.56, 1.115, 0.04);
  pillowGroup.rotation.z = -0.17;
  const pillowMesh = new THREE.Mesh(tracker.geo(pillowGeo), softPillowMat);
  pillowGroup.add(pillowMesh);

  // 枕边波浪蕾丝荷叶裙环
  const frillGeo = new THREE.RingGeometry(0.18, 0.275, 48, 3);
  frillGeo.rotateX(-Math.PI * 0.5);
  const fPos = frillGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const outK = Math.max(0, (r - 0.18) / 0.095);
    const ripple = Math.sin(ang * 24) * 0.015 * outK;
    fPos.setXYZ(i, x * 0.82, ripple - outK * 0.012, z * 1.32);
  }
  frillGeo.computeVertexNormals();
  const pillowFrill = new THREE.Mesh(tracker.geo(frillGeo), valanceMat);
  pillowFrill.position.y = -0.008;
  pillowGroup.add(pillowFrill);
  cradlePivot.add(pillowGroup);

  // 靠床头冰蓝真丝圆滚枕（双端金丝绳结与小金流苏）
  const bolsterGroup = new THREE.Group();
  bolsterGroup.position.set(-0.74, 1.155, 0);
  const bolsterBodyGeo = makeLatheGeo([
    [0.004, -0.34], [0.068, -0.32], [0.088, -0.27], [0.092, -0.16],
    [0.092, 0.16], [0.088, 0.27], [0.068, 0.32], [0.004, 0.34],
  ], 22);
  bolsterBodyGeo.rotateX(Math.PI * 0.5);
  const bolsterMesh = new THREE.Mesh(bolsterBodyGeo, cribSilkBlue);
  bolsterGroup.add(bolsterMesh);
  for (const ez of [-1, 1]) {
    const endCord = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.008, 8, 18)), cribChampagneGilt);
    endCord.position.z = ez * 0.312;
    const endBtn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), cribChampagneGilt);
    endBtn.position.z = ez * 0.342;
    const tassel = new THREE.Mesh(makeLatheGeo([
      [0.007, 0.0], [0.014, -0.025], [0.020, -0.068], [0.004, -0.074],
    ], 10), cribSatinBlush);
    tassel.position.set(0, -0.012, ez * 0.352);
    tassel.rotation.x = ez * 0.22;
    bolsterGroup.add(endCord, endBtn, tassel);
  }
  cradlePivot.add(bolsterGroup);

  // 4.5 手工天鹅绒北境小白狐安抚玩偶（乖巧蜷窝于锦被与云朵枕之间，隔着车花立栏清晰可爱！）
  {
    const foxGroup = new THREE.Group();
    foxGroup.position.set(-0.34, 1.165, -0.22);
    foxGroup.rotation.y = 0.58;

    const foxVelvetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfffcf8,
      map: cribPlushFleeceTex,
      roughness: 0.92,
      metalness: 0.01,
      sheen: 0.94,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xffffff),
    }));
    const foxInnerEarMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7cfd9,
      roughness: 0.88,
      sheen: 0.75,
    }));
    const foxEyeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x161a24,
      roughness: 0.12,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }));

    // 软鼓圆润小白狐身体 + 前搭小爪
    const fBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 18, 14)), foxVelvetMat);
    fBody.scale.set(1.22, 0.82, 0.96);
    fBody.position.set(0, 0.048, 0);
    foxGroup.add(fBody);

    for (const pz of [-0.042, 0.042]) {
      const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), foxVelvetMat);
      paw.scale.set(1.35, 0.72, 0.85);
      paw.position.set(0.082, 0.018, pz);
      foxGroup.add(paw);
    }

    // 圆萌小狐狸头 + 温柔小吻部 + 粉嫩脸颊 + 亮黑纽扣眼（带微白高光点）+ 尖尖毛绒大耳
    const fHead = new THREE.Group();
    fHead.position.set(0.072, 0.128, 0.01);
    fHead.rotation.set(0.06, -0.18, -0.10);

    const skull = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 18, 14)), foxVelvetMat);
    skull.scale.set(1.06, 0.94, 1.08);
    const snout = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 10)), foxVelvetMat);
    snout.scale.set(1.25, 0.78, 0.90);
    snout.position.set(0.056, -0.016, 0);
    const nose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), foxInnerEarMat);
    nose.position.set(0.095, -0.010, 0);
    fHead.add(skull, snout, nose);

    const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.011, 10, 8));
    const glintGeo = tracker.geo(new THREE.SphereGeometry(0.0038, 6, 6));
    const cheekGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, foxEyeMat);
      eye.position.set(0.056, 0.012, side * 0.034);
      const glint = new THREE.Mesh(glintGeo, cribPearlMat);
      glint.position.set(0.065, 0.016, side * 0.037);
      const cheek = new THREE.Mesh(cheekGeo, foxInnerEarMat);
      cheek.scale.set(0.65, 0.55, 1.0);
      cheek.position.set(0.048, -0.010, side * 0.052);
      fHead.add(eye, glint, cheek);

      // 灵动雪狐大尖耳 + 淡粉内耳
      const earG = new THREE.Group();
      earG.position.set(-0.005, 0.056, side * 0.044);
      earG.rotation.set(side * 0.24, 0, -0.14);
      const earOuter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.072, 10)), foxVelvetMat);
      earOuter.scale.set(0.75, 1.0, 1.0);
      earOuter.position.y = 0.032;
      const earInner = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.017, 0.048, 8)), foxInnerEarMat);
      earInner.scale.set(0.55, 1.0, 0.85);
      earInner.position.set(0.009, 0.028, 0);
      earG.add(earOuter, earInner);
      fHead.add(earG);
    }
    foxGroup.add(fHead);

    // 淡蓝丝缎领结 + 迷你小金铃
    const fCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.009, 8, 18)), cribSilkBlue);
    fCollar.rotation.x = Math.PI * 0.5;
    fCollar.position.set(0.052, 0.086, 0.005);
    const fBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 10, 8)), cribChampagneGilt);
    fBell.position.set(0.098, 0.076, 0.005);
    foxGroup.add(fCollar, fBell);

    // 蓬松卷绕冰蓝尾尖大狐尾
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.082, 0.036, -0.010),
      new THREE.Vector3(-0.135, 0.052, 0.052),
      new THREE.Vector3(-0.068, 0.046, 0.118),
      new THREE.Vector3(0.028, 0.036, 0.112),
    ]);
    const tailMain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 18, 0.036, 10, false)), foxVelvetMat);
    const tailTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 10)), cribSilkBlue);
    tailTip.scale.set(1.25, 0.90, 0.92);
    tailTip.position.set(0.038, 0.036, 0.108);
    foxGroup.add(tailMain, tailTip);

    cradlePivot.add(foxGroup);
  }

  // ⑤ 精雕洛可可双弧葱形（Ogee/Cyma）床头板与床尾板（零平板！双面菱格拉扣真丝 + 3D 珍珠扣 + 鎏金霜莲花冠 + 四角凹槽立柱）
  function buildOgeePathPoints(hw, baseY, sideH, peakH, inset = 0) {
    const w = Math.max(0.08, hw - inset);
    const b = baseY + inset;
    const sh = Math.max(b + 0.12, sideH - inset * 0.65);
    const pk = Math.max(sh + 0.12, peakH - inset * 1.12);
    const sp = new THREE.Shape();
    sp.moveTo(-w, b);
    sp.lineTo(w, b);
    sp.lineTo(w, sh);
    sp.bezierCurveTo(
      w * 0.96, sh + (pk - sh) * 0.42,
      w * 0.56, sh + (pk - sh) * 0.24,
      w * 0.38, sh + (pk - sh) * 0.66
    );
    sp.bezierCurveTo(
      w * 0.24, sh + (pk - sh) * 0.96,
      w * 0.11, pk,
      0, pk
    );
    sp.bezierCurveTo(
      -w * 0.11, pk,
      -w * 0.24, sh + (pk - sh) * 0.96,
      -w * 0.38, sh + (pk - sh) * 0.66
    );
    sp.bezierCurveTo(
      -w * 0.56, sh + (pk - sh) * 0.24,
      -w * 0.96, sh + (pk - sh) * 0.42,
      -w, sh
    );
    sp.closePath();
    return { shape: sp, w, b, sh, pk };
  }

  function makeOgeeRingGeo(hw, baseY, sideH, peakH, insetOuter, insetInner, depth, bevel = 0.015) {
    const outer = buildOgeePathPoints(hw, baseY, sideH, peakH, insetOuter).shape;
    const innerPts = buildOgeePathPoints(hw, baseY, sideH, peakH, insetInner).shape.getPoints(32);
    if (!THREE.ShapeUtils.isClockWise(innerPts)) innerPts.reverse();
    const hole = new THREE.Path(innerPts);
    outer.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(outer, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.92,
      bevelSegments: 3,
      curveSegments: 24,
    });
    g.translate(0, 0, -depth * 0.5);
    g.rotateY(Math.PI * 0.5);
    return tracker.geo(g);
  }

  function makeOgeeTuftedPanelGeo(hw, baseY, sideH, peakH, inset) {
    const info = buildOgeePathPoints(hw, baseY, sideH, peakH, inset);
    const g = new THREE.ExtrudeGeometry(info.shape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 24,
    });
    g.translate(0, 0, -0.028);
    // 将 XY 坐标精准归一化至 [0,1]×[0,1] UV，确保双面菱格拉扣真丝无拉伸对齐！
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const minX = -info.w;
    const spanX = Math.max(0.1, info.w * 2);
    const minY = info.b;
    const spanY = Math.max(0.1, info.pk - info.b);
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / spanX, (pos.getY(i) - minY) / spanY);
    }
    uv.needsUpdate = true;
    g.rotateY(Math.PI * 0.5);
    return { geo: tracker.geo(g), info };
  }

  // 评估葱形拱顶高度（用于沿曲线排布珍珠珠串与过滤拉扣坐标）
  function evalOgeeUpperY(absZ, w, sh, pk) {
    const u = Math.min(1, Math.abs(absZ) / Math.max(0.01, w));
    if (u <= 0.38) {
      const k = u / 0.38;
      return pk - (pk - sh) * 0.34 * k * k;
    }
    const k = Math.max(0, Math.min(1, (u - 0.38) / 0.62));
    return sh + (pk - sh) * 0.66 * Math.pow(Math.max(0, 1 - k), 1.45);
  }

  // 精雕鎏金维斯特利亚霜莲公爵徽章顶冠（安装于床头板与床尾板弧顶）
  function buildDucalCrestingMedallion(scale = 1.0) {
    const cg = new THREE.Group();
    // 椭圆鎏金月桂珠框 + 皇室蓝冰釉宝石底芯
    const bezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 10, 26)), cribChampagneGilt);
    bezel.scale.set(0.84, 1.12, 0.65);
    const cab = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.080, 16, 12)), cribSapphireEnamel);
    cab.scale.set(0.82, 1.08, 0.28);
    cg.add(bezel, cab);

    // 双面六瓣银霜雪莲 + 中央香槟金公爵星（床头板内侧与床尾板外侧均正对镜头闪耀！）
    for (const faceZ of [-1, 1]) {
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(lilyPetalGeo, p % 2 === 0 ? cribSilverFrost : cribChampagneGilt);
        pet.rotation.z = a;
        pet.scale.set(0.84, 0.92, 0.85);
        pet.position.z = faceZ * 0.022;
        cg.add(pet);
      }
      const starCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), cribChampagneGilt);
      starCore.scale.set(1.0, 1.0, 0.55);
      starCore.position.z = faceZ * 0.028;
      cg.add(starCore);
    }

    // 两侧对称精雕茛苕 C 卷草、反卷 S 涡与舒展叶瓣
    for (const s of [-1, 1]) {
      const outerC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.072, 0.055, 0.008),
        new THREE.Vector3(s * 0.165, 0.082, 0.014),
        new THREE.Vector3(s * 0.258, 0.012, 0.010),
        new THREE.Vector3(s * 0.228, -0.056, 0.012),
        new THREE.Vector3(s * 0.175, -0.025, 0.014),
      ]);
      const innerC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.075, -0.048, 0.006),
        new THREE.Vector3(s * 0.145, -0.082, 0.010),
        new THREE.Vector3(s * 0.205, -0.068, 0.008),
      ]);
      const sc1 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerC, 20, 0.016, 8, false)), cribChampagneGilt);
      const sc2 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerC, 14, 0.011, 7, false)), cribBurnishedGold);
      const lf1 = new THREE.Mesh(acanthusLeafGeo, cribChampagneGilt);
      lf1.scale.set(0.86, 0.92, 0.72);
      lf1.position.set(s * 0.095, 0.015, 0.012);
      lf1.rotation.z = -s * 1.18;
      const lf2 = new THREE.Mesh(acanthusLeafGeo, cribBurnishedGold);
      lf2.scale.set(0.68, 0.75, 0.65);
      lf2.position.set(s * 0.165, 0.032, 0.014);
      lf2.rotation.z = -s * 1.65;
      const tipPearl = new THREE.Mesh(crownBeadGeo, cribPearlMat);
      tipPearl.position.set(s * 0.175, -0.025, 0.018);
      cg.add(sc1, sc2, lf1, lf2, tipPearl);
    }

    // 顶峰冠羽三瓣叶
    for (const pi of [-1, 0, 1]) {
      const topLf = new THREE.Mesh(lilyPetalGeo, pi === 0 ? cribChampagneGilt : cribBurnishedGold);
      topLf.scale.set(pi === 0 ? 0.95 : 0.72, pi === 0 ? 1.15 : 0.85, 0.80);
      topLf.position.set(pi * 0.022, 0.092, 0.006);
      topLf.rotation.z = -pi * 0.36;
      cg.add(topLf);
    }
    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  const tuftBtnGeo = tracker.geo(new THREE.SphereGeometry(0.013, 10, 8));
  const endboardSpecs = [
    { hx: -0.88, sideH: 0.74, peakH: 1.24, isHead: true },   // 左侧华丽高挑床头板
    { hx: 0.88, sideH: 0.64, peakH: 1.08, isHead: false },   // 右侧优雅微低床尾板
  ];

  for (const eb of endboardSpecs) {
    const ebGroup = new THREE.Group();
    ebGroup.position.set(eb.hx, 0.78, 0);
    const outDir = eb.hx < 0 ? -1 : 1;

    // 1) 外层倒角雪瓷葱形拱雕花框架
    const outerFrameMesh = new THREE.Mesh(
      makeOgeeRingGeo(0.515, 0.0, eb.sideH, eb.peakH, 0.0, 0.095, 0.072, 0.016),
      cribIvoryPorcelain
    );
    outerFrameMesh.castShadow = true;
    // 2) 次阶古象牙内收线脚
    const innerStepMesh = new THREE.Mesh(
      makeOgeeRingGeo(0.515, 0.0, eb.sideH, eb.peakH, 0.076, 0.112, 0.082, 0.009),
      cribAntiqueIvory
    );
    // 3) 香槟鎏金内嵌细珠边（内外双面清晰闪耀！）
    const giltFilletMesh = new THREE.Mesh(
      makeOgeeRingGeo(0.515, 0.0, eb.sideH, eb.peakH, 0.096, 0.120, 0.092, 0.006),
      cribChampagneGilt
    );
    // 4) 内凹双面菱格拉扣真丝软包板（512×512 map + Sobel normalMap + roughnessMap）
    const tuftedBuilt = makeOgeeTuftedPanelGeo(0.515, 0.0, eb.sideH, eb.peakH, 0.114);
    const tuftedMesh = new THREE.Mesh(tuftedBuilt.geo, cribTuftedSilkMat);
    ebGroup.add(outerFrameMesh, innerStepMesh, giltFilletMesh, tuftedMesh);

    // 5) 双面实体 3D 珍珠金拉扣纽扣（严格落在真丝菱格交点且安全收敛于软包内域）
    const tInfo = tuftedBuilt.info;
    const tSpanZ = tInfo.w * 2;
    const tSpanY = tInfo.pk - tInfo.b;
    for (let ry = 0; ry <= 4; ry++) {
      for (let rz = 0; rz <= 4; rz++) {
        for (const half of [0, 0.5]) {
          const u = (rz + half) / 4;
          const v = (ry + half) / 4;
          if (u <= 0.10 || u >= 0.90 || v <= 0.10 || v >= 0.92) continue;
          const bz = -tInfo.w + u * tSpanZ;
          const by = tInfo.b + v * tSpanY;
          const roofY = evalOgeeUpperY(bz, tInfo.w, tInfo.sh, tInfo.pk);
          if (by > roofY - 0.055) continue;
          for (const faceX of [-0.040, 0.040]) {
            const btn = new THREE.Mesh(tuftBtnGeo, cribChampagneGilt);
            btn.scale.set(0.52, 1.0, 1.0);
            btn.position.set(faceX, by, bz);
            ebGroup.add(btn);
          }
        }
      }
    }

    // 6) 双面拱顶香槟金珠串描边
    for (let bi = -7; bi <= 7; bi++) {
      const bz = (bi / 7) * 0.44;
      const by = evalOgeeUpperY(bz, 0.515, eb.sideH, eb.peakH) - 0.042;
      for (const faceX of [-0.046, 0.046]) {
        const bead = new THREE.Mesh(crownBeadGeo, cribChampagneGilt);
        bead.scale.setScalar(0.76);
        bead.position.set(faceX, by, bz);
        ebGroup.add(bead);
      }
    }

    // 7) 拱顶精雕鎏金维斯特利亚霜莲公爵花冠（严格居中立于顶峰，双面观赏优雅立体，绝不遮挡下方菱格拉扣真丝！）
    const topCrest = buildDucalCrestingMedallion(eb.isHead ? 1.12 : 0.96);
    topCrest.rotation.y = Math.PI * 0.5;
    topCrest.position.set(0, eb.peakH + 0.036, 0);
    ebGroup.add(topCrest);

    // 外侧下缘雕花框梁装饰小玫瑰花扣（装于象牙底框之上，完整展现整幅菱格拉扣真丝软包）
    for (const rz of [-0.26, 0.0, 0.26]) {
      const lowRos = buildGildedRosette(rz === 0 ? 0.86 : 0.62, rz !== 0);
      lowRos.position.set(outDir * 0.052, 0.048, rz);
      lowRos.rotation.y = outDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      ebGroup.add(lowRos);
    }

    cradlePivot.add(ebGroup);
  }

  // ⑥ 4 根古典凹槽车花角柱（LatheGeometry + 8 道竖向细棱槽 + 鎏金颈环 + 茛苕雕花宝瓶顶饰）
  const cornerUrnFinialGeo = makeLatheGeo([
    [0.022, 0.000], [0.036, 0.016], [0.024, 0.036], [0.044, 0.072],
    [0.048, 0.108], [0.034, 0.148], [0.018, 0.172], [0.026, 0.192], [0.004, 0.228],
  ], 18);

  function buildFlutedCornerPost(postH) {
    const pg = new THREE.Group();
    const shaftY0 = 0.175;
    const shaftY1 = postH - 0.125;
    const shaftPts = [
      [0.048, 0.000], [0.050, 0.075], [0.040, 0.105], [0.045, 0.135],
      [0.041, 0.165], [0.041, shaftY0], [0.040, (shaftY0 + shaftY1) * 0.5], [0.039, shaftY1],
      [0.044, postH - 0.08], [0.035, postH - 0.05], [0.046, postH - 0.02], [0.044, postH],
    ].map(([r, y]) => new THREE.Vector2(Math.max(0.003, r), y));
    const shaftGeo = new THREE.LatheGeometry(shaftPts, 32);
    // 在柱身段直接雕刻 10 道路易十六古典凹槽（真顶点凹槽，零外贴细棒且单次 DrawCall！）
    const sPos = shaftGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vy = sPos.getY(i);
      const vz = sPos.getZ(i);
      if (vy >= shaftY0 - 0.002 && vy <= shaftY1 + 0.002) {
        const ang = Math.atan2(vz, vx);
        const endMask = Math.sin(Math.max(0, Math.min(1, (vy - shaftY0) / Math.max(0.05, shaftY1 - shaftY0))) * Math.PI);
        const fluteCut = 1.0 - 0.115 * Math.pow(Math.abs(Math.sin(ang * 5.0)), 1.5) * Math.min(1, endMask * 3.0);
        sPos.setX(i, vx * fluteCut);
        sPos.setZ(i, vz * fluteCut);
      }
    }
    sPos.needsUpdate = true;
    shaftGeo.computeVertexNormals();
    const shaft = new THREE.Mesh(tracker.geo(shaftGeo), cribIvoryPorcelain);
    shaft.castShadow = true;
    pg.add(shaft);

    // 柱础、腰环、柱颈三重鎏金环
    for (const [ry, rad] of [[0.095, 0.046], [0.158, 0.042], [postH - 0.075, 0.043], [postH - 0.012, 0.046]]) {
      const r = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad, 0.0075, 8, 20)), cribChampagneGilt);
      r.rotation.x = Math.PI * 0.5;
      r.position.y = ry;
      pg.add(r);
    }

    // 顶冠鎏金茛苕花萼与车花宝瓶松果顶饰
    const urn = new THREE.Mesh(cornerUrnFinialGeo, cribChampagneGilt);
    urn.position.y = postH;
    pg.add(urn);
    for (let li = 0; li < 6; li++) {
      const a = (li / 6) * Math.PI * 2;
      const cal = new THREE.Mesh(acanthusLeafGeo, cribBurnishedGold);
      cal.scale.set(0.45, 0.62, 0.45);
      cal.position.set(Math.cos(a) * 0.036, postH + 0.015, Math.sin(a) * 0.036);
      cal.rotation.order = 'YXZ';
      cal.rotation.y = -a + Math.PI * 0.5;
      cal.rotation.x = -0.20;
      pg.add(cal);
    }
    return pg;
  }

  for (const cx of [-0.88, 0.88]) {
    const postH = cx < 0 ? 1.00 : 0.90;
    for (const cz of [-0.53, 0.53]) {
      const post = buildFlutedCornerPost(postH);
      post.position.set(cx, 0.72, cz);
      cradlePivot.add(post);
    }
  }

  // ⑦ 经典车花花瓶式立柱栏杆（9 根/侧，每根配 3 道古金细环）+ 雕花模压顶扶手栏
  const balusterGeo = makeLatheGeo([
    [0.024, 0.000], [0.025, 0.030], [0.017, 0.044],
    [0.028, 0.062], [0.028, 0.074], [0.013, 0.104],
    [0.019, 0.145], [0.031, 0.215], [0.033, 0.258],
    [0.026, 0.315], [0.016, 0.382], [0.012, 0.435],
    [0.024, 0.460], [0.024, 0.472], [0.014, 0.494],
    [0.021, 0.530], [0.025, 0.558], [0.022, 0.582],
  ], 18);
  const balRingLowGeo = tracker.geo(new THREE.TorusGeometry(0.0285, 0.0046, 8, 16));
  balRingLowGeo.rotateX(Math.PI * 0.5);
  const balRingMidGeo = tracker.geo(new THREE.TorusGeometry(0.0332, 0.0034, 7, 16));
  balRingMidGeo.rotateX(Math.PI * 0.5);
  const balRingHighGeo = tracker.geo(new THREE.TorusGeometry(0.0245, 0.0044, 8, 16));
  balRingHighGeo.rotateX(Math.PI * 0.5);

  // 模压异形截面顶扶手栏（ExtrudeGeometry 柔弧檐帽 + 凹槽下唇，绝非方木条！）
  const capRailGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.036, -0.028);
    s.lineTo(0.036, -0.028);
    s.quadraticCurveTo(0.044, -0.016, 0.038, -0.004);
    s.lineTo(0.046, 0.010);
    s.bezierCurveTo(0.046, 0.034, 0.022, 0.044, 0, 0.045);
    s.bezierCurveTo(-0.022, 0.044, -0.046, 0.034, -0.046, 0.010);
    s.lineTo(-0.038, -0.004);
    s.quadraticCurveTo(-0.044, -0.016, -0.036, -0.028);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.74,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -0.87);
    g.rotateY(Math.PI * 0.5);
    return tracker.geo(g);
  })();
  const capGiltInlayGeo = tracker.geo(new THREE.CylinderGeometry(0.0068, 0.0068, 1.72, 8));
  capGiltInlayGeo.rotateZ(Math.PI * 0.5);

  for (const sz of [-0.53, 0.53]) {
    const outZ = sz > 0 ? 1 : -1;
    const topRail = new THREE.Mesh(capRailGeo, cribIvoryPorcelain);
    topRail.position.set(0, 1.482, sz);
    topRail.castShadow = true;
    const inlayOuter = new THREE.Mesh(capGiltInlayGeo, cribChampagneGilt);
    inlayOuter.position.set(0, 1.494, sz + outZ * 0.046);
    const inlayInner = new THREE.Mesh(capGiltInlayGeo, cribChampagneGilt);
    inlayInner.position.set(0, 1.494, sz - outZ * 0.046);
    const railClasp = buildGildedRosette(0.76, false);
    railClasp.position.set(0, 1.492, sz + outZ * 0.049);
    if (outZ < 0) railClasp.rotation.y = Math.PI;
    cradlePivot.add(topRail, inlayOuter, inlayInner, railClasp);

    for (let k = -4; k <= 4; k++) {
      const bx = k * 0.18;
      const bar = new THREE.Mesh(balusterGeo, cribIvoryPorcelain);
      bar.position.set(bx, 0.875, sz);
      bar.castShadow = true;
      const rLow = new THREE.Mesh(balRingLowGeo, cribChampagneGilt);
      rLow.position.set(bx, 0.875 + 0.068, sz);
      const rMid = new THREE.Mesh(balRingMidGeo, cribBurnishedGold);
      rMid.position.set(bx, 0.875 + 0.258, sz);
      const rHigh = new THREE.Mesh(balRingHighGeo, cribChampagneGilt);
      rHigh.position.set(bx, 0.875 + 0.466, sz);
      cradlePivot.add(bar, rLow, rMid, rHigh);
    }
  }

  // --------------------------------------------------------------------------
  // 2.1C 精雕星月八音盒花丝吊铃（mobileGroup：双环浑仪花丝架 + 倒角3D星月 + 飞天白瓷天鹅 + 冰晶水滴 + 星形铃铛）
  // --------------------------------------------------------------------------
  const mobileGroup = new THREE.Group();
  mobileGroup.position.set(0, crownY - 0.04, 0);
  cradleRoot.add(mobileGroup);

  // 顶部珠链 + 迷你瓷釉八音盒鼓室与小发条钥匙
  const mobileTopChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.42, 6)), cribChampagneGilt);
  mobileTopChain.position.y = -0.21;
  mobileGroup.add(mobileTopChain);
  for (let bi = 0; bi < 6; bi++) {
    const mb = new THREE.Mesh(ribBeadGeo, bi % 2 === 0 ? cribPearlMat : cribChampagneGilt);
    mb.position.y = -0.05 - bi * 0.055;
    mobileGroup.add(mb);
  }
  const musicDrum = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.046, 0.010], [0.064, 0.036], [0.068, 0.066], [0.056, 0.094], [0.022, 0.112], [0.004, 0.118],
  ], 18), cribIvoryPorcelain);
  musicDrum.position.y = -0.34;
  const drumRing1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.007, 8, 22)), cribChampagneGilt);
  drumRing1.rotation.x = Math.PI * 0.5;
  drumRing1.position.y = -0.285;
  const drumRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.006, 8, 22)), cribBurnishedGold);
  drumRing2.rotation.x = Math.PI * 0.5;
  drumRing2.position.y = -0.245;
  mobileGroup.add(musicDrum, drumRing1, drumRing2);

  // 古金花丝双环浑仪十字架（外环 r=0.42 + 内环 r=0.23 + 4 道 S 弧花丝辐条与珠饰端头）
  const armOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.011, 10, 42)), cribChampagneGilt);
  armOuterRing.rotation.x = Math.PI * 0.5;
  armOuterRing.position.y = -0.44;
  const armInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.008, 8, 32)), cribBurnishedGold);
  armInnerRing.rotation.x = Math.PI * 0.5;
  armInnerRing.position.y = -0.44;
  mobileGroup.add(armOuterRing, armInnerRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const spokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.04, -0.36, sa * 0.04),
      new THREE.Vector3(ca * 0.18, -0.40, sa * 0.18),
      new THREE.Vector3(ca * 0.34, -0.46, sa * 0.34),
      new THREE.Vector3(ca * 0.45, -0.44, sa * 0.45),
    ]);
    mobileGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spokeCurve, 16, 0.0075, 7, false)), cribChampagneGilt));
    const tipOrb = new THREE.Mesh(crownBeadGeo, cribPearlMat);
    tipOrb.position.set(ca * 0.455, -0.44, sa * 0.455);
    mobileGroup.add(tipOrb);
  }

  // 辅助：金珠细链
  function buildBeadedChain(len, beadCount = 5) {
    const cg = new THREE.Group();
    const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0032, len, 5)), cribChampagneGilt);
    wire.position.y = -len * 0.5;
    cg.add(wire);
    for (let bi = 1; bi <= beadCount; bi++) {
      const b = new THREE.Mesh(ribBeadGeo, bi % 2 === 0 ? cribPearlMat : cribChampagneGilt);
      b.scale.setScalar(0.72);
      b.position.y = -(bi / (beadCount + 1)) * len;
      cg.add(b);
    }
    return cg;
  }

  // 辅助：倒角 3D 星徽（6 芒）与 8 棱切面冰晶水滴（ZERO transmission）与古典喇叭形星铃
  const miniStarGeo = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? 0.052 : 0.021;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 });
    g.translate(0, 0, -0.006);
    return tracker.geo(g);
  })();

  const crystalDropGeo = makeLatheGeo([
    [0.003, 0.082], [0.018, 0.056], [0.034, 0.022], [0.038, -0.014],
    [0.028, -0.048], [0.012, -0.072], [0.003, -0.084],
  ], 8);

  const starBellGeo = makeLatheGeo([
    [0.006, 0.044], [0.018, 0.038], [0.022, 0.014], [0.030, -0.018],
    [0.045, -0.040], [0.048, -0.046], [0.038, -0.046], [0.024, -0.018],
  ], 16);

  // 中央精雕倒角 3D 新月（精确双圆交点真弦月几何，尖角利落零扭结 + 表面浮雕小星 + 月弯冰晶水滴）
  const crescentMoonGeo = (() => {
    const s = new THREE.Shape();
    const R1 = 0.145;
    const R2 = 0.122;
    const d = 0.056;
    const xInt = (R1 * R1 - R2 * R2 + d * d) / (2 * d);
    const yInt = Math.sqrt(Math.max(1e-6, R1 * R1 - xInt * xInt));
    const a0 = Math.atan2(yInt, xInt);
    const b0 = Math.atan2(yInt, xInt - d);
    const aStart = a0;
    const aEnd = Math.PI * 2 - a0;
    const nOut = 32;
    for (let i = 0; i <= nOut; i++) {
      const a = aStart + (aEnd - aStart) * (i / nOut);
      const x = Math.cos(a) * R1;
      const y = Math.sin(a) * R1;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    // 内弧从 -b0 经 π 顺时针平滑扫回 +b0（严格衔接两尖端零阶梯）
    const iStart = Math.PI * 2 - b0;
    const iEnd = b0;
    const nIn = 26;
    for (let i = 1; i < nIn; i++) {
      const a = iStart + (iEnd - iStart) * (i / nIn);
      s.lineTo(d + Math.cos(a) * R2, Math.sin(a) * R2);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 24,
    });
    g.translate(0, 0, -0.012);
    return tracker.geo(g);
  })();

  const moonChain = buildBeadedChain(0.22, 3);
  moonChain.position.y = -0.44;
  const moonHolder = new THREE.Group();
  moonHolder.position.set(0, -0.74, 0);
  const moonMesh = new THREE.Mesh(crescentMoonGeo, cribChampagneGilt);
  moonMesh.rotation.z = 0.22;
  moonHolder.add(moonMesh);

  // 月面浮雕微型星饰 + 月弯垂挂小冰晶水滴
  for (const [mx, my, sc] of [[-0.088, 0.042, 0.34], [-0.102, -0.024, 0.28], [-0.064, -0.082, 0.30]]) {
    for (const fz of [-0.020, 0.020]) {
      const ms = new THREE.Mesh(miniStarGeo, cribSilverFrost);
      ms.scale.setScalar(sc);
      ms.position.set(mx, my, fz);
      moonHolder.add(ms);
    }
  }
  const moonDropChain = buildBeadedChain(0.11, 2);
  moonDropChain.position.set(0.028, 0.06, 0);
  const moonDrop = new THREE.Mesh(crystalDropGeo, cribCrystalMat);
  moonDrop.scale.setScalar(0.68);
  moonDrop.position.set(0.028, -0.08, 0);
  moonHolder.add(moonDropChain, moonDrop);
  mobileGroup.add(moonChain, moonHolder);

  // 辅助：精致瓷白展翅小天鹅挂饰
  const swanWingGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.032, 0.018, 0.082, 0.048, 0.115, 0.064);
    s.bezierCurveTo(0.095, 0.026, 0.072, 0.002, 0.045, -0.016);
    s.bezierCurveTo(0.024, -0.022, 0.008, -0.012, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2 });
    g.translate(0, 0, -0.0035);
    return tracker.geo(g);
  })();

  function buildPorcelainSwanCharm() {
    const sg = new THREE.Group();
    const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 14, 12)), cribPearlMat);
    body.scale.set(1.48, 0.86, 0.92);
    const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.056, 8)), cribPearlMat);
    tail.rotation.z = 1.18;
    tail.position.set(-0.066, 0.016, 0);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.008, 0),
      new THREE.Vector3(0.072, 0.038, 0),
      new THREE.Vector3(0.066, 0.074, 0),
      new THREE.Vector3(0.082, 0.084, 0),
    ]);
    const neck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 14, 0.011, 8, false)), cribPearlMat);
    const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)), cribPearlMat);
    head.position.set(0.086, 0.082, 0);
    const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.006, 0.020, 6)), cribChampagneGilt);
    beak.rotation.z = -Math.PI * 0.56;
    beak.position.set(0.104, 0.079, 0);
    sg.add(body, tail, neck, head, beak);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(swanWingGeo, cribPearlMat);
      wing.position.set(0.008, 0.012, side * 0.022);
      wing.rotation.y = side * -1.18;
      wing.rotation.x = side * 0.34;
      sg.add(wing);
    }
    const bellyDrop = new THREE.Mesh(crystalDropGeo, cribCrystalMat);
    bellyDrop.scale.setScalar(0.46);
    bellyDrop.position.set(0, -0.068, 0);
    sg.add(bellyDrop);
    return sg;
  }

  // 外环 4 组精工垂饰（2 只飞天白瓷天鹅 + 2 组六芒金星/冰晶水滴/古典星铃）+ 内环 4 组微星冰滴
  const mobileCharms = [];
  const mobileCharmMeta = [];
  const outerDropLens = [0.34, 0.42, 0.36, 0.44];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ox = Math.cos(a) * 0.415;
    const oz = Math.sin(a) * 0.415;
    const cLen = outerDropLens[i];

    const chain = buildBeadedChain(cLen, 5);
    chain.position.set(ox, -0.44, oz);
    mobileGroup.add(chain);

    const charmCluster = new THREE.Group();
    const baseY = -0.44 - cLen - 0.05;
    charmCluster.position.set(ox, baseY, oz);

    if (i % 2 === 0) {
      const swan = buildPorcelainSwanCharm();
      swan.rotation.y = a + Math.PI * 0.5;
      charmCluster.add(swan);
    } else {
      const starM = new THREE.Mesh(miniStarGeo, cribChampagneGilt);
      starM.position.y = 0.02;
      const dropM = new THREE.Mesh(crystalDropGeo, cribCrystalMat);
      dropM.scale.setScalar(0.88);
      dropM.position.y = -0.105;
      const bellM = new THREE.Mesh(starBellGeo, cribChampagneGilt);
      bellM.position.y = -0.225;
      const clapper = new THREE.Mesh(ribBeadGeo, cribPearlMat);
      clapper.position.y = -0.268;
      charmCluster.add(starM, dropM, bellM, clapper);
    }
    mobileGroup.add(charmCluster);
    mobileCharms.push(charmCluster);
    mobileCharmMeta.push({ mesh: charmCluster, baseY, isSwan: i % 2 === 0, phase: i * 1.57, spinRate: 0.95 + i * 0.22 });
  }

  // 内环 4 组错落星芒与微冰晶滴（丰富层次）
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ix = Math.cos(a) * 0.225;
    const iz = Math.sin(a) * 0.225;
    const iLen = 0.20 + (i % 2) * 0.07;
    const chain = buildBeadedChain(iLen, 3);
    chain.position.set(ix, -0.44, iz);
    mobileGroup.add(chain);

    const innerCharm = new THREE.Group();
    const baseY = -0.44 - iLen - 0.04;
    innerCharm.position.set(ix, baseY, iz);
    const ms = new THREE.Mesh(miniStarGeo, i % 2 === 0 ? cribSilverFrost : cribChampagneGilt);
    ms.scale.setScalar(0.62);
    const md = new THREE.Mesh(crystalDropGeo, cribCrystalMat);
    md.scale.setScalar(0.52);
    md.position.y = -0.078;
    innerCharm.add(ms, md);
    mobileGroup.add(innerCharm);
    mobileCharms.push(innerCharm);
    mobileCharmMeta.push({ mesh: innerCharm, baseY, isSwan: false, phase: 0.8 + i * 1.45, spinRate: -1.25 - i * 0.18 });
  }
  mobileCharmMeta.push({ mesh: moonHolder, baseY: -0.74, isSwan: false, phase: 0.4, spinRate: 0.42 });

  // 摇篮柔和奶白守护补光（严格保留唯一既有 PointLight，绝不新增）
  const cradleLight = new THREE.PointLight(0xfff1d6, 0.80, 7.8, 1.8);
  cradleLight.position.set(-2.38, 2.55, -2.45);
  group.add(cradleLight);

  // --------------------------------------------------------------------------
  // 后墙正中 C 位：精雕月桂花冠+丝缎蝴蝶结巴洛克椭圆油画（按年龄实时切换肖像！）
  // --------------------------------------------------------------------------
  function unwrapTexObj(res) {
    if (!res) return null;
    return res.isTexture ? res : (res.map || null);
  }
  const fallbackCrestTex = createFamilyCrestPaintingTexture(THREE, tracker);
  function resolveNurseryOvalPortraitTex(ageVal) {
    try {
      if (typeof worldTex?.agePortraitTexture === 'function') {
        const ageTex = unwrapTexObj(worldTex.agePortraitTexture(ageVal, 'nursery'));
        if (ageTex) return ageTex;
      }
    } catch (_) {
      // 安全降级
    }
    const lullabyTex = resolveArtTex('painting_nursery_lullaby');
    if (lullabyTex) return lullabyTex;
    const sistersTex = resolveArtTex('painting_sisters_trio');
    if (sistersTex) return sistersTex;
    return fallbackCrestTex;
  }
  function getPortraitAgeBucket(ageVal) {
    const a = (typeof ageVal === 'number' && Number.isFinite(ageVal)) ? ageVal : 1;
    if (a < 3) return 0;
    if (a < 11) return 1;
    return 2;
  }

  const initialPortraitAge = typeof ctx?.age === 'number'
    ? ctx.age
    : (typeof ctx?.env?.age === 'number' ? ctx.env.age : 1);
  const familyArtTex = resolveNurseryOvalPortraitTex(initialPortraitAge);
  const paintingTex = familyArtTex || fallbackCrestTex;
  let lastPortraitAgeRaw = initialPortraitAge;
  let lastPortraitAgeBucket = getPortraitAgeBucket(initialPortraitAge);

  const paintGroup = new THREE.Group();
  paintGroup.position.set(0.0, 4.18, -4.97);
  const paintOuterFrame = new THREE.Mesh(makeOvalFrameGeo(0.96, 1.18, 0.14, 0.068, 0.028), cribChampagneGilt);
  const paintMidRim = new THREE.Mesh(makeOvalFrameGeo(0.87, 1.09, 0.036, 0.076, 0.012), cribBurnishedGold);
  paintMidRim.position.z = 0.014;
  const paintInnerLiner = new THREE.Mesh(makeOvalFrameGeo(0.83, 1.05, 0.045, 0.036, 0.012), matCream);
  paintInnerLiner.position.z = 0.026;
  const paintCanvasMat = applyPbrMaps(
    tracker.mat(new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.46, metalness: 0.04 })),
    paintingTex,
    'tapestry',
    { normalScale: 0.10, useRoughness: false }
  );
  const paintCanvas = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.81, 40)), paintCanvasMat);
  paintCanvas.scale.set(0.99, 1.25, 1);
  paintCanvas.position.z = 0.028;

  // 椭圆外框 36 对立体雕刻鎏金月桂花环（双排交错月桂叶 + 微珠果实绕椭圆一周）
  const laurelLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.024, 0.016, 0.026, 0.056, 0, 0.082);
    s.bezierCurveTo(-0.026, 0.056, -0.024, 0.016, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.009, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    g.translate(0, 0, -0.0045);
    return tracker.geo(g);
  })();
  const laurelBerryGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  const laurelCount = 36;
  for (let i = 0; i < laurelCount; i++) {
    const a = (i / laurelCount) * Math.PI * 2;
    const rx = 0.905;
    const ry = 1.125;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    const tx = -Math.sin(a) * rx;
    const ty = Math.cos(a) * ry;
    const tangAng = Math.atan2(ty, tx) - Math.PI * 0.5;
    for (const sgn of [-1, 1]) {
      const lf = new THREE.Mesh(laurelLeafGeo, sgn > 0 ? cribChampagneGilt : cribBurnishedGold);
      lf.position.set(lx, ly, 0.072);
      lf.rotation.z = tangAng + sgn * 0.42;
      lf.rotation.x = 0.12;
      paintGroup.add(lf);
    }
    if (i % 3 === 0) {
      const berry = new THREE.Mesh(laurelBerryGeo, cribPearlMat);
      berry.position.set(lx, ly, 0.084);
      paintGroup.add(berry);
    }
  }

  // 顶底光滑车削巴洛克贝壳花冠浮雕 + 顶部路易十六精雕鎏金丝缎大蝴蝶结顶饰 + 严格 x -> -x 镜像 S 形双卷草
  const shellPetalGeo = makeLatheGeo([
    [0.003, 0.0],
    [0.022, 0.035],
    [0.034, 0.092],
    [0.028, 0.145],
    [0.014, 0.175],
    [0.003, 0.192],
  ], 14);
  const shellCabochonGeo = makeLatheGeo([
    [0.003, 0.0],
    [0.068, 0.012],
    [0.076, 0.030],
    [0.058, 0.052],
    [0.028, 0.064],
    [0.003, 0.068],
  ], 18);
  const scrollBeadGeo = tracker.geo(new THREE.SphereGeometry(0.018, 10, 8));

  const pCrestGroup = new THREE.Group();
  pCrestGroup.position.set(0, 1.20, 0.082);
  const topCab = new THREE.Mesh(shellCabochonGeo, cribChampagneGilt);
  topCab.rotation.x = Math.PI * 0.5;
  topCab.scale.set(1.18, 0.92, 0.72);
  pCrestGroup.add(topCab);
  for (let pi = -3; pi <= 3; pi++) {
    const a = pi * 0.30;
    const lenScale = 1.04 - Math.abs(pi) * 0.13;
    const petal = new THREE.Mesh(shellPetalGeo, pi % 2 === 0 ? cribChampagneGilt : cribBurnishedGold);
    petal.rotation.z = -a;
    petal.scale.set(0.86, lenScale, 0.42);
    petal.position.set(Math.sin(a) * 0.028, 0.012 + Math.cos(a) * 0.015, 0.008);
    pCrestGroup.add(petal);
  }

  // 精雕鎏金路易十六蝴蝶结顶冠（宽润双耳结 + 飘逸雕金垂带拥抱椭圆上肩）
  const topBowGroup = new THREE.Group();
  topBowGroup.position.set(0, 0.145, 0.012);
  const paintBowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 14, 12)), cribChampagneGilt);
  paintBowKnot.scale.set(1.22, 0.92, 0.65);
  topBowGroup.add(paintBowKnot);
  for (const sx of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.005, 0.005),
      new THREE.Vector3(sx * 0.135, 0.105, 0.022),
      new THREE.Vector3(sx * 0.245, 0.028, 0.016),
      new THREE.Vector3(sx * 0.140, -0.052, 0.020),
      new THREE.Vector3(0, -0.012, 0.005),
    ]);
    const earMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 22, 0.028, 10, false)), cribChampagneGilt);
    earMesh.scale.set(1.0, 1.0, 0.56);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.036, -0.024, 0.010),
      new THREE.Vector3(sx * 0.185, -0.088, 0.018),
      new THREE.Vector3(sx * 0.345, -0.195, 0.014),
      new THREE.Vector3(sx * 0.455, -0.320, 0.008),
    ]);
    const tailMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 18, 0.018, 8, false)), cribBurnishedGold);
    tailMesh.scale.set(1.0, 1.0, 0.52);
    topBowGroup.add(earMesh, tailMesh);
  }
  pCrestGroup.add(topBowGroup);

  const pBotGroup = new THREE.Group();
  pBotGroup.position.set(0, -1.19, 0.076);
  const botCab = new THREE.Mesh(shellCabochonGeo, cribBurnishedGold);
  botCab.rotation.x = Math.PI * 0.5;
  botCab.scale.set(0.92, 0.74, 0.62);
  pBotGroup.add(botCab);
  for (let pi = -2; pi <= 2; pi++) {
    const a = pi * 0.34;
    const lenScale = 0.76 - Math.abs(pi) * 0.11;
    const petal = new THREE.Mesh(shellPetalGeo, pi === 0 ? cribChampagneGilt : cribBurnishedGold);
    petal.rotation.z = Math.PI + a;
    petal.scale.set(0.76, lenScale, 0.38);
    petal.position.set(Math.sin(a) * 0.022, -0.010 - Math.cos(a) * 0.012, 0.006);
    pBotGroup.add(petal);
  }

  // 严格 x -> -x 镜像 S 形双卷草（主外卷 S 弧 + 内副反卷 C 弧 + 底部对称细卷草）
  const topMainScrollPts = [
    [0.055, 1.245, 0.086],
    [0.165, 1.268, 0.090],
    [0.275, 1.215, 0.084],
    [0.372, 1.132, 0.078],
    [0.442, 1.072, 0.074],
    [0.402, 1.132, 0.080],
    [0.348, 1.112, 0.082],
  ];
  const topInnerScrollPts = [
    [0.135, 1.205, 0.084],
    [0.218, 1.158, 0.082],
    [0.285, 1.178, 0.086],
    [0.258, 1.216, 0.088],
  ];
  const botScrollPts = [
    [0.045, -1.215, 0.078],
    [0.145, -1.228, 0.080],
    [0.242, -1.178, 0.076],
    [0.305, -1.118, 0.072],
    [0.268, -1.148, 0.076],
  ];
  for (const sx of [-1, 1]) {
    const mainCurve = new THREE.CatmullRomCurve3(topMainScrollPts.map(([x, y, z]) => new THREE.Vector3(sx * x, y, z)));
    const innerCurve = new THREE.CatmullRomCurve3(topInnerScrollPts.map(([x, y, z]) => new THREE.Vector3(sx * x, y, z)));
    const botCurve = new THREE.CatmullRomCurve3(botScrollPts.map(([x, y, z]) => new THREE.Vector3(sx * x, y, z)));
    const mainScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 22, 0.022, 8, false)), cribChampagneGilt);
    const innerScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurve, 14, 0.015, 7, false)), cribBurnishedGold);
    const botScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(botCurve, 16, 0.016, 7, false)), cribBurnishedGold);
    const tipBead = new THREE.Mesh(scrollBeadGeo, cribChampagneGilt);
    tipBead.position.set(sx * 0.348, 1.112, 0.082);
    paintGroup.add(mainScroll, innerScroll, botScroll, tipBead);
  }
  paintGroup.add(paintOuterFrame, paintMidRim, paintInnerLiner, paintCanvas, pCrestGroup, pBotGroup);
  group.add(paintGroup);

  // 左右翼护墙画廊：对称巴洛克鎏金方框博物馆油画（安全绑定 painting_gallery_stilllife / painting_chapel_sacred_1）
  const nurseryGallerySpecs = [
    { x: -9.25, y: 4.35, z: -4.97, artKey: 'painting_gallery_stilllife', fallbackSeed: 2 },
    { x: 9.25, y: 4.35, z: -4.97, artKey: 'painting_chapel_sacred_1', fallbackSeed: 4 },
  ];
  const galleryOuterGeo = makeBeveledFrameGeo(1.56, 1.92, 0.12, 0.06, 0.024);
  const galleryLinerGeo = makeBeveledFrameGeo(1.34, 1.70, 0.045, 0.032, 0.01);
  const galleryCanvasGeo = tracker.geo(new THREE.PlaneGeometry(1.28, 1.64));
  for (const gs of nurseryGallerySpecs) {
    const gg = new THREE.Group();
    gg.position.set(gs.x, gs.y, gs.z);
    const gTex = resolveArtTex(gs.artKey)
      || (typeof worldTex?.portraitCanvas === 'function' ? worldTex.portraitCanvas(gs.fallbackSeed) : null)
      || paintingTex;
    const gOuter = new THREE.Mesh(galleryOuterGeo, matGold);
    const gLiner = new THREE.Mesh(galleryLinerGeo, matCream);
    gLiner.position.z = 0.02;
    const gCanvas = new THREE.Mesh(
      galleryCanvasGeo,
      applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.46, metalness: 0.04 })), gTex, 'tapestry', { normalScale: 0.12, useRoughness: false })
    );
    gCanvas.position.z = 0.028;
    const gCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), matGold);
    gCrest.scale.set(1.5, 0.85, 0.38);
    gCrest.position.set(0, 1.02, 0.07);
    gg.add(gOuter, gLiner, gCanvas, gCrest);
    group.add(gg);
  }

  // （已彻底移除廉价幼儿园三角纸彩旗与现代画框灯管，完整释放后墙贵族典雅留白）

  // 摇篮旁手工藤编小玩具篮（精准左移至 -4.05, 0.036, -2.45 脱离摇篮弧脚互插 10.8cm，全摆幅零碰撞！）
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-4.05, 0.036, -2.45);
  const wickerTex = createWickerTexture(THREE, tracker);
  const basketMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6caa2,
    map: wickerTex,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  })), wickerTex, 'tapestry', { rx: 2, ry: 2, normalScale: 0.46 });
  const basketBody = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.0], [0.27, 0.0], [0.30, 0.05], [0.35, 0.24], [0.38, 0.39], [0.35, 0.40], [0.32, 0.22], [0.24, 0.04],
  ], 24), basketMat);
  basketBody.castShadow = true;
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.368, 0.034, 10, 28)), basketMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.395;
  const linerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.028, 8, 28)), softPillowMat);
  linerCollar.rotation.x = Math.PI * 0.5;
  linerCollar.position.y = 0.39;
  basketGroup.add(basketBody, basketRim, linerCollar);

  // 两侧编织弧形提手
  for (const side of [-1, 1]) {
    const hCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.35, 0.38, -0.10),
      new THREE.Vector3(side * 0.45, 0.47, 0.0),
      new THREE.Vector3(side * 0.35, 0.38, 0.10)
    );
    basketGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 12, 0.022, 8, false)), basketMat));
  }

  // 篮内折叠柔软粉云蓝小绒毯（自然搭在篮沿一侧）
  const rolledBlanket1 = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.11, 0.24, 8, 14)), softQuiltPink);
  rolledBlanket1.rotation.set(0.35, 0.4, 1.15);
  rolledBlanket1.position.set(0.08, 0.34, 0.05);
  const rolledBlanket2 = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.095, 0.20, 8, 14)), softQuiltBlue);
  rolledBlanket2.rotation.set(-0.25, -0.5, 1.32);
  rolledBlanket2.position.set(0.14, 0.40, -0.06);
  const blanketTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.012, 6, 16)), matSoftGold);
  blanketTrim.position.set(0.14, 0.40, -0.06);
  blanketTrim.rotation.set(0.6, 0.3, 0.4);
  basketGroup.add(rolledBlanket1, rolledBlanket2, blanketTrim);

  // 篮中探头的小毛绒玩偶（柔软奶白小熊/小羊 + 垂耳 + 淡金蝴蝶结）与银质小摇铃
  const miniPlushMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfbf4e8,
    roughness: 0.95,
    sheen: 0.92,
    sheenRoughness: 0.8,
  }));
  const miniDoll = new THREE.Group();
  miniDoll.position.set(-0.12, 0.42, -0.02);
  miniDoll.rotation.set(0.12, 0.42, 0.18);
  const dHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.105, 14, 12)), miniPlushMat);
  dHead.scale.set(1.06, 0.96, 0.95);
  const dSnout = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 8)), softPillowMat);
  dSnout.position.set(0, -0.02, 0.085);
  const dNose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b4c42, roughness: 0.6 })));
  dNose.position.set(0, -0.01, 0.122);
  for (const sx of [-1, 1]) {
    const dEar = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.026, 0.065, 5, 8)), miniPlushMat);
    dEar.position.set(sx * 0.095, 0.04, -0.01);
    dEar.rotation.z = sx * 0.48;
    const dEye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1f222c, roughness: 0.15 })));
    dEye.position.set(sx * 0.042, 0.025, 0.092);
    miniDoll.add(dEar, dEye);
  }
  const dBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.012, 6, 12)), matCloudBlue);
  dBow.scale.set(1.4, 0.6, 0.6);
  dBow.position.set(0, -0.095, 0.06);
  miniDoll.add(dHead, dSnout, dNose, dBow);

  // 精致银质小摇铃斜靠篮口
  const rattleG = new THREE.Group();
  rattleG.position.set(-0.04, 0.42, 0.16);
  rattleG.rotation.set(0.45, 0.2, -0.65);
  const rStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 8)), matPorcelain);
  const rBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 10)), matGold);
  rBell.position.y = 0.10;
  const rRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.009, 6, 14)), matSoftGold);
  rRing.position.y = -0.10;
  rattleG.add(rStick, rBell, rRing);

  basketGroup.add(miniDoll, rattleG);
  group.add(basketGroup);

  // ==========================================================================
  // 2.2 黄铜星月音乐盒圆几（x: 0.9, z: -2.6）【创意亮点① 3D 核心模型】
  // ==========================================================================
  const musicTableGroup = new THREE.Group();
  musicTableGroup.position.set(0.9, 0, -2.6);
  group.add(musicTableGroup);

  // 凡尔赛三足车花弧腿雕花圆几 + 大理石台面 + 蕾丝圆桌布（校准桌面高 0.785m 契合 1.65m 角色比例）
  const mTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.70], [0.52, 0.70], [0.57, 0.725], [0.62, 0.755], [0.60, 0.785], [0.01, 0.785],
  ], 32), matMarbleSlab);
  mTop.castShadow = true;
  const mGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.615, 0.020, 8, 36)), matGold);
  mGoldRim.rotation.x = Math.PI * 0.5;
  mGoldRim.position.y = 0.755;
  const mDoily = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.48, 0.012, 32)), matCream);
  mDoily.position.y = 0.792;
  const mPed = new THREE.Mesh(makeLatheGeo([
    [0.135, 0.13], [0.16, 0.20], [0.092, 0.29], [0.14, 0.41], [0.12, 0.51], [0.070, 0.61], [0.11, 0.68], [0.155, 0.71],
  ], 20), matPorcelain);
  const mPedRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.017, 8, 22)), matGold);
  mPedRing.rotation.x = Math.PI * 0.5;
  mPedRing.position.y = 0.41;
  musicTableGroup.add(mTop, mGoldRim, mDoily, mPed, mPedRing);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(a) * 0.11, 0.26, Math.cos(a) * 0.11),
      new THREE.Vector3(Math.sin(a) * 0.25, 0.20, Math.cos(a) * 0.25),
      new THREE.Vector3(Math.sin(a) * 0.35, 0.068, Math.cos(a) * 0.35),
      new THREE.Vector3(Math.sin(a) * 0.42, 0.032, Math.cos(a) * 0.42),
    ]);
    const leg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.040, 8, false)), matPorcelain);
    const claw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 10, 10)), matGold);
    claw.scale.set(1.0, 0.65, 1.0);
    claw.position.set(Math.sin(a) * 0.42, 0.028, Math.cos(a) * 0.42);
    musicTableGroup.add(leg, claw);
  }

  // 黄铜星月音乐盒本体（重铸 28 段巴洛克雕花车削胡桃木琴匣 + 鎏金四狮爪足 + 雕花铜围栏，彻底告别 8 棱粗木桶！）
  const musicBoxRoot = new THREE.Group();
  musicBoxRoot.position.set(0, 0.80, 0);
  musicTableGroup.add(musicBoxRoot);

  const mbWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b432a, roughness: 0.38, metalness: 0.14 }));
  const mbBase = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.018], [0.325, 0.018], [0.335, 0.036], [0.305, 0.056], [0.285, 0.088],
    [0.292, 0.142], [0.318, 0.168], [0.305, 0.184], [0.255, 0.184], [0.004, 0.178],
  ], 28), mbWoodMat);
  const mbFootGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  for (let fi = 0; fi < 4; fi++) {
    const fa = (fi / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(mbFootGeo, matGold);
    foot.scale.set(1.15, 0.68, 1.15);
    foot.position.set(Math.cos(fa) * 0.295, 0.018, Math.sin(fa) * 0.295);
    musicBoxRoot.add(foot);
  }
  const mbLowGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.328, 0.012, 8, 32)), matGold);
  mbLowGoldRing.rotation.x = Math.PI * 0.5;
  mbLowGoldRing.position.y = 0.036;
  const mbBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.312, 0.018, 8, 32)), matBrass);
  mbBrassRing.rotation.x = Math.PI * 0.5;
  mbBrassRing.position.y = 0.176;
  // 琴匣周身 8 枚鎏金竖肋雕饰与正面锁孔铭牌
  const mbRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.010, 0.11, 8));
  for (let ri = 0; ri < 8; ri++) {
    const ra = (ri / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(mbRibGeo, matGold);
    rib.position.set(Math.cos(ra) * 0.292, 0.105, Math.sin(ra) * 0.292);
    musicBoxRoot.add(rib);
  }
  const mbEscutcheon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.048, 0.014)), matGold);
  mbEscutcheon.position.set(0, 0.105, 0.294);
  musicBoxRoot.add(mbBase, mbLowGoldRing, mbBrassRing, mbEscutcheon);

  // 音乐盒发条金匙（运转时自转）
  const windKeyGroup = new THREE.Group();
  windKeyGroup.position.set(0.34, 0.09, 0);
  const wkStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8)), matBrass);
  wkStem.rotation.z = Math.PI * 0.5;
  const wkLoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), matBrass);
  wkLoop1.position.set(0.08, 0.036, 0);
  const wkLoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12)), matBrass);
  wkLoop2.position.set(0.08, -0.036, 0);
  windKeyGroup.add(wkStem, wkLoop1, wkLoop2);
  musicBoxRoot.add(windKeyGroup);

  // 音乐盒内部魔导发光核
  const mbCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  }));
  const mbCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20)), mbCoreMat);
  mbCore.position.y = 0.185;
  musicBoxRoot.add(mbCore);

  // 音乐盒顶层 3D 星月微型天体仪（古铜亮金 #D6B468 × 冷钴蓝钢 #4876BC 双金属高光，室内光下通透锐亮绝不发黑！）
  const matOrreryBrass = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6b468,
    roughness: 0.25,
    metalness: 0.78,
    envMapIntensity: 1.48,
    emissive: 0x3b2a0e,
    emissiveIntensity: 0.14,
  }));
  const matOrreryBluedSteel = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4876bc,
    roughness: 0.22,
    metalness: 0.74,
    envMapIntensity: 1.55,
    emissive: 0x163872,
    emissiveIntensity: 0.20,
  }));

  const orreryCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.074, 0.044, 16)), matOrreryBrass);
  orreryCollar.position.y = 0.20;
  const orrerySteelBushing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.0085, 8, 22)), matOrreryBluedSteel);
  orrerySteelBushing.rotation.x = Math.PI * 0.5;
  orrerySteelBushing.position.y = 0.214;
  const orreryStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.030, 0.34, 12)), matOrreryBluedSteel);
  orreryStem.position.y = 0.34;
  // 琴盒顶面外沿烤蓝钢分度盘 + 12 枚黄铜精密时刻锯齿
  const dialSteelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.268, 0.008, 8, 36)), matOrreryBluedSteel);
  dialSteelRing.rotation.x = Math.PI * 0.5;
  dialSteelRing.position.y = 0.186;
  const oMat4 = new THREE.Matrix4();
  const oQuat = new THREE.Quaternion();
  const oPos = new THREE.Vector3();
  const oScale = new THREE.Vector3(1, 1, 1);
  const oAxisY = new THREE.Vector3(0, 1, 0);
  const dialNotchGeo = tracker.geo(new THREE.BoxGeometry(0.020, 0.009, 0.009));
  const dialNotchInst = new THREE.InstancedMesh(dialNotchGeo, matOrreryBrass, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCard = (i % 3) === 0;
    oPos.set(Math.cos(a) * 0.268, 0.192, Math.sin(a) * 0.268);
    oQuat.setFromAxisAngle(oAxisY, -a);
    oScale.set(isCard ? 1.32 : 0.85, isCard ? 1.25 : 0.9, isCard ? 1.2 : 0.85);
    oMat4.compose(oPos, oQuat, oScale);
    dialNotchInst.setMatrixAt(i, oMat4);
  }
  dialNotchInst.instanceMatrix.needsUpdate = true;
  musicBoxRoot.add(orreryCollar, orrerySteelBushing, orreryStem, dialSteelRing, dialNotchInst);

  // 同轴双色钟表发条传动齿轮组：16 齿黄铜大轮 (#C2A054) + 12 齿烤蓝钢锥小轮 (#232D3F)
  const orreryDriveGear = new THREE.Group();
  orreryDriveGear.position.y = 0.238;
  const driveWeb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.100, 0.011, 24)), matOrreryBrass);
  const driveSteelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.0055, 6, 24)), matOrreryBluedSteel);
  driveSteelRim.rotation.x = Math.PI * 0.5;
  driveSteelRim.position.y = 0.006;
  const driveToothGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.011, 0.011));
  const driveTeethInst = new THREE.InstancedMesh(driveToothGeo, matOrreryBrass, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    oPos.set(Math.cos(a) * 0.106, 0, Math.sin(a) * 0.106);
    oQuat.setFromAxisAngle(oAxisY, -a);
    oScale.set(1, 1, 1);
    oMat4.compose(oPos, oQuat, oScale);
    driveTeethInst.setMatrixAt(i, oMat4);
  }
  driveTeethInst.instanceMatrix.needsUpdate = true;
  orreryDriveGear.add(driveWeb, driveSteelRim, driveTeethInst);

  const orreryBluedPinion = new THREE.Group();
  orreryBluedPinion.position.y = 0.286;
  const pinionWeb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.060, 0.012, 18)), matOrreryBluedSteel);
  const pinionBrassCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.034, 0.018, 14)), matOrreryBrass);
  const pinionToothGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.011, 0.0095));
  const pinionTeethInst = new THREE.InstancedMesh(pinionToothGeo, matOrreryBluedSteel, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    oPos.set(Math.cos(a) * 0.063, 0, Math.sin(a) * 0.063);
    oQuat.setFromAxisAngle(oAxisY, -a);
    oScale.set(1, 1, 1);
    oMat4.compose(oPos, oQuat, oScale);
    pinionTeethInst.setMatrixAt(i, oMat4);
  }
  pinionTeethInst.instanceMatrix.needsUpdate = true;
  orreryBluedPinion.add(pinionWeb, pinionBrassCollar, pinionTeethInst);
  musicBoxRoot.add(orreryDriveGear, orreryBluedPinion);

  const orreryRoot = new THREE.Group();
  orreryRoot.position.set(0, 0.48, 0);
  musicBoxRoot.add(orreryRoot);

  const sunCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 14, 14)), mbCoreMat);
  const orreryHubRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0085, 8, 22)), matOrreryBrass);
  orreryHubRing.rotation.x = Math.PI * 0.5;
  const orreryHubSteelClamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.0052, 6, 20)), matOrreryBluedSteel);
  orreryRoot.add(sunCore, orreryHubRing, orreryHubSteelClamp);

  // 通用双色天体仪星轨刻度齿助手
  const orbitTickGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.0075, 0.0068));
  function createOrbitNotchInst(radius, count, mat, majorMod = 4) {
    const inst = new THREE.InstancedMesh(orbitTickGeo, mat, count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const isMajor = (i % majorMod) === 0;
      oPos.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      oQuat.setFromAxisAngle(oAxisY, -a);
      oScale.set(isMajor ? 1.32 : 0.78, isMajor ? 1.2 : 0.85, isMajor ? 1.15 : 0.85);
      oMat4.compose(oPos, oQuat, oScale);
      inst.setMatrixAt(i, oMat4);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }

  // 内星轨 1：拉丝黄铜主轨 (#C2A054) + 内衬烤蓝钢细圈 (#232D3F) + 16 枚烤蓝钢分度刻齿
  const orbitRing1 = new THREE.Group();
  const r1Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.0115, 8, 30)), matOrreryBrass);
  r1Mesh.rotation.x = Math.PI * 0.5;
  const r1Liner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.170, 0.0046, 6, 28)), matOrreryBluedSteel);
  r1Liner.rotation.x = Math.PI * 0.5;
  const r1Notches = createOrbitNotchInst(0.191, 16, matOrreryBluedSteel, 4);
  const r1Spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.36, 6)), matOrreryBluedSteel);
  r1Spoke.rotation.z = Math.PI * 0.5;
  const planet1 = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.034, 10, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.7, roughness: 0.2 }))
  );
  planet1.position.set(0.18, 0, 0);
  const planet1Bezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.0045, 6, 16)), matOrreryBrass);
  planet1Bezel.rotation.x = Math.PI * 0.42;
  planet1Bezel.position.set(0.18, 0, 0);
  const r1CounterWt = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), matOrreryBluedSteel);
  r1CounterWt.position.set(-0.18, 0, 0);
  orbitRing1.add(r1Mesh, r1Liner, r1Notches, r1Spoke, planet1, planet1Bezel, r1CounterWt);
  orbitRing1.rotation.z = 0.28;

  // 中星轨 2：烤蓝精钢主轨 (#232D3F) + 外偏黄铜黄道细环 (#C2A054) + 24 枚黄铜精切刻齿
  const orbitRing2 = new THREE.Group();
  const r2Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.011, 8, 34)), matOrreryBluedSteel);
  r2Mesh.rotation.x = Math.PI * 0.5;
  const r2Trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.280, 0.0045, 6, 32)), matOrreryBrass);
  r2Trim.rotation.x = Math.PI * 0.5;
  const r2Notches = createOrbitNotchInst(0.286, 24, matOrreryBrass, 6);
  const r2Spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0048, 0.0048, 0.54, 6)), matOrreryBrass);
  r2Spoke.rotation.z = Math.PI * 0.5;
  const miniMoon = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.013, 8, 16, Math.PI * 1.35)), matOrreryBrass);
  miniMoon.position.set(-0.27, 0.02, 0);
  const miniMoonCradle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.016, 10)), matOrreryBluedSteel);
  miniMoonCradle.position.set(-0.27, 0.0, 0);
  const miniStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.035, 0)), mbCoreMat);
  miniStar.position.set(0.27, 0.01, 0);
  orbitRing2.add(r2Mesh, r2Trim, r2Notches, r2Spoke, miniMoon, miniMoonCradle, miniStar);
  orbitRing2.rotation.z = -0.35;

  // 外星轨 3：拉丝黄铜主轨 (#C2A054) + 内嵌烤蓝钢游标环 (#232D3F) + 24 枚烤蓝钢校准刻齿
  const orbitRing3 = new THREE.Group();
  const r3Mesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.0105, 8, 36)), matOrreryBrass);
  r3Mesh.rotation.x = Math.PI * 0.5;
  const r3Vernier = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.340, 0.0045, 6, 34)), matOrreryBluedSteel);
  r3Vernier.rotation.x = Math.PI * 0.5;
  const r3Notches = createOrbitNotchInst(0.361, 24, matOrreryBluedSteel, 6);
  const r3Spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.70, 6)), matOrreryBluedSteel);
  r3Spoke.rotation.x = Math.PI * 0.5;
  const pearlStar = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), matBlushPink);
  pearlStar.position.set(0, 0, 0.35);
  const pearlStarCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0042, 6, 14)), matOrreryBrass);
  pearlStarCollar.rotation.y = Math.PI * 0.5;
  pearlStarCollar.position.set(0, 0, 0.35);
  orbitRing3.add(r3Mesh, r3Vernier, r3Notches, r3Spoke, pearlStar, pearlStarCollar);
  orbitRing3.rotation.x = 0.42;

  orreryRoot.add(orbitRing1, orbitRing2, orbitRing3);

  const musicBoxLight = new THREE.PointLight(0xffd275, 0.65, 7.5, 1.8);
  musicBoxLight.position.set(0.9, 1.55, -2.4);
  group.add(musicBoxLight);

  // ==========================================================================
  // 2.3 魔力初感实验悬浮区（x: 3.6, z: -1.8）【创意亮点② 七彩水珠与焦散光斑】
  // ==========================================================================
  const magicZone = new THREE.Group();
  magicZone.position.set(3.6, 0, -1.8);
  group.add(magicZone);

  // 柔软饱满簇绒天鹅绒圆坐垫（半径缩至 0.50m、加深 12 瓣辐射簇绒褶、金扣精准显露于酒窝顶面，零上肩金属箍！）
  const poufVelvetMat = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8fb8ea,
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.90,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xdcebff),
  })), null, 'tapestry', { rx: 3, ry: 2, normalScale: 0.28 });

  const poufRadius = 0.50;
  const poufGeo = new THREE.SphereGeometry(poufRadius, 48, 28);
  const poufPos = poufGeo.attributes.position;
  for (let i = 0; i < poufPos.count; i++) {
    const x = poufPos.getX(i);
    const y = poufPos.getY(i);
    const z = poufPos.getZ(i);
    const r = Math.hypot(x, z);
    const rn = Math.min(1, r / poufRadius);
    const ang = Math.atan2(z, x);
    // 12 瓣饱满辐射簇绒褶 + 深拉扣中心酒窝 + 底部平稳贴毯
    const lobe = Math.pow(Math.abs(Math.sin(ang * 6)), 0.72);
    const upperMask = Math.max(0, Math.min(1, (y + 0.12) / 0.30));
    const tuftY = (lobe - 0.35) * 0.044 * Math.sin(rn * Math.PI * 0.88) * upperMask;
    const centerDimple = y > 0 ? Math.exp(-rn * rn * 14.0) * 0.072 : 0;
    const flatY = y < 0 ? Math.max(-0.145, y * 0.36) : y * 0.48;
    const ny = flatY + 0.145 + tuftY - centerDimple;
    const radialScale = 1.0 + (lobe - 0.30) * 0.038 * rn * (0.4 + 0.6 * upperMask);
    poufPos.setXYZ(i, x * radialScale, Math.max(0.0, ny), z * radialScale);
  }
  poufGeo.computeVertexNormals();
  const cushion = new THREE.Mesh(tracker.geo(poufGeo), poufVelvetMat);
  cushion.position.y = 0.036;
  cushion.castShadow = true;
  cushion.receiveShadow = true;

  const cushionPipingBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.011, 8, 36)), matGold);
  cushionPipingBot.rotation.x = Math.PI * 0.5;
  cushionPipingBot.position.y = 0.064;
  // 中心拉扣金扣精准置于酒窝表面（中心表面 y = 0.036 + 0.313 = 0.349，金扣显露于 0.366）
  const cushionButton = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 14, 10)), matGold);
  cushionButton.scale.set(1.0, 0.52, 1.0);
  cushionButton.position.y = 0.366;

  // 青瓷试水碗（外移至 (0.84, 0.036, -0.56) 距 0.50m 坐垫留出 27cm 净空且稳落星云圆毯内）
  const bowl = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.0], [0.13, 0.0], [0.15, 0.022], [0.22, 0.085], [0.235, 0.135], [0.215, 0.14], [0.195, 0.08], [0.11, 0.02],
  ], 22), matPorcelain);
  bowl.position.set(0.84, 0.036, -0.56);
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.008, 6, 24)), matGold);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.set(0.84, 0.174, -0.56);
  const bowlWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.20, 20)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9bdcff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.76,
    }))
  );
  bowlWater.rotation.x = -Math.PI * 0.5;
  bowlWater.position.set(0.84, 0.145, -0.56);
  magicZone.add(cushion, cushionPipingBot, cushionButton, bowl, bowlRim, bowlWater);

  // 地面自定义 GLSL 柔和七彩色散焦散贴花（严控 uPower <= 0.22，零死白溢出！）
  const causticMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.16 },
      uPrism: { value: 0.55 },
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
      uniform float uPower;
      uniform float uPrism;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float ripple = sin(r * 16.0 - uTime * 3.0 + sin(a * 6.0 + uTime * 1.3) * 1.15);
        float net = smoothstep(0.28, 0.94, ripple) * smoothstep(1.0, 0.18, r);
        float ring = exp(-pow((r - 0.64) * 7.8, 2.0)) * (0.62 + 0.38 * sin(a * 8.0 - uTime * 2.3));
        // 柔和七彩棱镜色散光谱（低饱和柔彩，绝不叠加爆白）
        vec3 cyan = vec3(0.38, 0.76, 0.96);
        vec3 rainbow = 0.52 + 0.36 * cos(a * 2.0 + r * 4.5 - uTime * 1.6 + vec3(0.0, 2.094, 4.188));
        vec3 col = mix(cyan, rainbow, clamp(uPrism, 0.0, 1.0)) * 0.72;
        float alpha = (net * 0.42 + ring * 0.56) * uPower * smoothstep(1.0, 0.74, r);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
      }
    `,
  }));
  const causticDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.3, 3.3)), causticMat);
  causticDisc.rotation.x = -Math.PI * 0.5;
  causticDisc.position.y = 0.045;
  magicZone.add(causticDisc);

  // 半空悬浮晶莹透明 Fresnel 冰晶虹彩水滴集群（彻底告别软渲染发灰耗时的 transmission，零二次场景重绘！）
  const dropletCluster = new THREE.Group();
  dropletCluster.position.set(0, 1.45, 0);
  magicZone.add(dropletCluster);

  // 优雅饱满水滴廓形（柔和水珠底腹 + 纤美水滴尖顶）
  const mainTearGeo = makeLatheGeo([
    [0.004, -0.21], [0.088, -0.198], [0.165, -0.140], [0.192, -0.055],
    [0.172, 0.038], [0.122, 0.125], [0.064, 0.210], [0.022, 0.278], [0.004, 0.312],
  ], 24);
  const smallTearGeo = makeLatheGeo([
    [0.003, -0.095], [0.044, -0.088], [0.075, -0.056], [0.084, -0.015],
    [0.070, 0.032], [0.044, 0.076], [0.018, 0.118], [0.003, 0.142],
  ], 18);
  const prismTearGeo = makeLatheGeo([
    [0.003, -0.085], [0.040, -0.075], [0.068, -0.038], [0.072, 0.005],
    [0.048, 0.058], [0.018, 0.108], [0.003, 0.132],
  ], 12);
  const dropGlintMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  }));
  const dropGlintGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));

  // 自定义 Fresnel 冰晶虹彩水珠 ShaderMaterial（中心通透淡冰蓝 + Fresnel 亮青/粉紫/淡金虹边 + 双锐利星芒高光）
  const fresnelDropMats = [];
  function createIridescentWaterDropMat(accentHex, phase = 0, coreOpacity = 0.20) {
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uPrism: { value: 0.55 },
        uGlow: { value: 0.50 },
        uCoreAlpha: { value: coreOpacity },
        uAccent: { value: new THREE.Color(accentHex) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;
        varying float vLocalY;
        void main() {
          vLocalY = position.y;
          vec3 p = position;
          float ripple = sin(uTime * 2.8 + uPhase + position.y * 14.0) * 0.0032;
          p.xz *= 1.0 + ripple;
          vec4 worldPos = modelMatrix * vec4(p, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uPrism;
        uniform float uGlow;
        uniform float uCoreAlpha;
        uniform vec3 uAccent;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;
        varying float vLocalY;
        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(vViewDir);
          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.25);
          float thinRim = pow(1.0 - ndotv, 4.2);

          // 中心极清透冰蓝水芯 + 底部内折射聚光暖青辉
          vec3 iceCore = vec3(0.76, 0.94, 1.0);
          float internalFocus = smoothstep(0.06, -0.18, vLocalY) * (0.45 + 0.55 * ndotv);
          vec3 coreCol = mix(iceCore, vec3(0.54, 0.92, 1.0), internalFocus * 0.65);

          // 边缘七彩薄膜干涉虹边（亮冰青 / 樱粉紫 / 香槟淡金随视角流动）
          float hueShift = (1.0 - ndotv) * 4.2 + N.x * 1.8 + N.y * 1.4 + uTime * 0.75 + uPhase;
          vec3 irid = 0.66 + 0.34 * cos(hueShift + vec3(0.0, 2.094, 4.188));
          vec3 rimHue = mix(uAccent, irid, clamp(0.45 + uPrism * 0.55, 0.0, 1.0));

          // 双星芒高光（模拟左拱窗晨光与吊灯折射锐利亮点）
          vec3 L1 = normalize(vec3(-0.46, 0.72, 0.52));
          vec3 L2 = normalize(vec3(0.38, 0.80, 0.46));
          vec3 H1 = normalize(L1 + V);
          vec3 H2 = normalize(L2 + V);
          float spec1 = pow(max(dot(N, H1), 0.0), 68.0);
          float spec2 = pow(max(dot(N, H2), 0.0), 42.0) * 0.65;
          float spec = spec1 + spec2;

          vec3 col = mix(coreCol, rimHue, clamp(fresnel * 0.92, 0.0, 1.0));
          col += vec3(0.86, 0.97, 1.0) * thinRim * (0.48 + uGlow * 0.35);
          col += vec3(1.0, 0.99, 0.95) * spec * 1.35;

          float alpha = clamp(uCoreAlpha + fresnel * 0.64 + internalFocus * 0.14 + spec * 0.78, 0.0, 0.94);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    fresnelDropMats.push(mat);
    return mat;
  }

  // 柔和丝带光环轨道 ShaderMaterial（替代锯齿 1cm 细圆管，平滑高斯羽化虹彩微光）
  function createMagicRibbonMat(colorA, colorB) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.36 },
        uColA: { value: new THREE.Color(colorA) },
        uColB: { value: new THREE.Color(colorB) },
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
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          // 环形丝带位于 r ∈ [0.82, 1.0]，平滑高斯衰减零锯齿
          float band = exp(-pow((r - 0.91) / 0.048, 2.0));
          float core = exp(-pow((r - 0.91) / 0.015, 2.0));
          float ang = atan(p.y, p.x);
          float flow = 0.58 + 0.42 * sin(ang * 3.0 - uTime * 2.1);
          float shimmer = 0.5 + 0.5 * cos(ang * 2.0 + uTime * 1.3);
          vec3 col = mix(uColA, uColB, shimmer) * (0.85 + core * 0.45);
          float alpha = (band * 0.62 + core * 0.52) * flow * uOpacity;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
        }
      `,
    }));
  }

  const mainDropMat = createIridescentWaterDropMat(0x67e8f9, 0.0, 0.22);
  const mainDrop = new THREE.Mesh(mainTearGeo, mainDropMat);
  const mainGlint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 10)), dropGlintMat);
  mainGlint.scale.set(0.62, 1.35, 0.62);
  mainGlint.position.set(-0.072, 0.045, 0.115);
  mainDrop.add(mainGlint);

  const mainDropHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mainDropHalo = new THREE.Sprite(mainDropHaloMat);
  mainDropHalo.scale.set(1.12, 1.12, 1);
  dropletCluster.add(mainDrop, mainDropHalo);

  // 内环 6 颗晶莹水滴 + 外环 8 颗棱面虹彩晶滴 + 双层柔光丝带轨道
  const innerDropRing = new THREE.Group();
  const outerDropRing = new THREE.Group();
  const rainbowHexes = [0x93c5fd, 0x67e8f9, 0xa5b4fc, 0xf9a8d4, 0xfde68a, 0x6ee7b7, 0x7dd3fc, 0xc4b5fd];

  const innerDrops = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dm = createIridescentWaterDropMat(rainbowHexes[i], i * 0.95, 0.18);
    const d = new THREE.Mesh(smallTearGeo, dm);
    d.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.56);
    const gl = new THREE.Mesh(dropGlintGeo, dropGlintMat);
    gl.scale.setScalar(0.85);
    gl.position.set(-0.026, 0.020, 0.045);
    d.add(gl);
    innerDropRing.add(d);
    innerDrops.push(d);
  }
  const innerArcMat = createMagicRibbonMat(0x7dd3fc, 0xe0f2fe);
  const innerArc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.26, 1.26)), innerArcMat);
  innerArc.rotation.x = -Math.PI * 0.5;
  innerDropRing.add(innerArc);

  const outerDrops = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dm = createIridescentWaterDropMat(rainbowHexes[i % rainbowHexes.length], i * 0.78 + 1.4, 0.19);
    const d = new THREE.Mesh(prismTearGeo, dm);
    d.position.set(Math.cos(a) * 0.94, Math.cos(a * 3) * 0.14, Math.sin(a) * 0.94);
    const gl = new THREE.Mesh(dropGlintGeo, dropGlintMat);
    gl.scale.setScalar(0.75);
    gl.position.set(-0.022, 0.016, 0.040);
    d.add(gl);
    outerDropRing.add(d);
    outerDrops.push(d);
  }
  const outerArcMat = createMagicRibbonMat(0x93c5fd, 0xf5c2e7);
  const outerArc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.10, 2.10)), outerArcMat);
  outerArc.rotation.x = -Math.PI * 0.5;
  outerDropRing.add(outerArc);

  innerDropRing.rotation.z = 0.22;
  outerDropRing.rotation.z = -0.3;
  dropletCluster.add(innerDropRing, outerDropRing);

  const magicDropLight = new THREE.PointLight(0x7dd3fc, 0.34, 7.6, 1.8);
  magicDropLight.position.set(3.6, 2.05, -1.5);
  group.add(magicDropLight);

  // ==========================================================================
  // 2.4 窗边索菲亚夫人的育儿手札角（微调内收至 x: -6.45, z: -2.75，扶手椅完整避开左前景蓝帘腰斩！）
  // ==========================================================================
  const sophiaCorner = new THREE.Group();
  sophiaCorner.position.set(-6.45, 0, -2.75);
  group.add(sophiaCorner);

  // 奶油色弧背哺乳摇椅（世界坐标 -7.19, 0.026, -2.51：重构实心倒角曲木弧脚稳坐粉绒毯顶 y=0.026 零埋地，并与茶几拉开净空！）
  const chairPivot = new THREE.Group();
  chairPivot.position.set(-0.74, 0.026, 0.24);
  chairPivot.rotation.y = 0.48;
  chairPivot.scale.setScalar(0.90);
  sophiaCorner.add(chairPivot);

  // 精雕实心倒角橡木摇椅弧脚（ExtrudeGeometry 曲木刀弧，底部最低点精确落于局部 y = 0.000 稳贴粉绒毯！）
  const rockerBladeShape = new THREE.Shape();
  rockerBladeShape.moveTo(-0.62, 0.205);
  rockerBladeShape.quadraticCurveTo(0, -0.188, 0.62, 0.205);
  rockerBladeShape.quadraticCurveTo(0.65, 0.235, 0.61, 0.268);
  rockerBladeShape.quadraticCurveTo(0.0, -0.105, -0.61, 0.268);
  rockerBladeShape.quadraticCurveTo(-0.65, 0.235, -0.62, 0.205);
  rockerBladeShape.closePath();
  const skidGeo = tracker.geo(new THREE.ExtrudeGeometry(rockerBladeShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 28,
  }));
  skidGeo.translate(0, 0, -0.022);
  skidGeo.rotateY(Math.PI * 0.5);
  const chairLegLathe = makeLatheGeo([
    [0.028, 0.0], [0.036, 0.08], [0.022, 0.18], [0.038, 0.30], [0.026, 0.42], [0.034, 0.48],
  ], 12);
  const armPostLathe = makeLatheGeo([
    [0.026, 0.0], [0.036, 0.09], [0.02, 0.18], [0.035, 0.27], [0.028, 0.36],
  ], 12);
  // 底部双弧形倒角曲木滑轨 + 车花腿与横档 + 法式曲木卷涡扶手
  const chairStretcherGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 8));
  chairStretcherGeo.rotateZ(Math.PI * 0.5);
  for (const sz of [-0.32, 0.32]) {
    const st = new THREE.Mesh(chairStretcherGeo, matPaleOak);
    st.position.set(0, 0.25, sz);
    chairPivot.add(st);
  }
  const scrollVoluteGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.022, 8, 16, Math.PI * 1.45));
  const armPadGeo = tracker.geo(new THREE.CapsuleGeometry(0.036, 0.28, 6, 10));
  armPadGeo.rotateX(Math.PI * 0.5);
  const skidTipGeo = tracker.geo(new THREE.SphereGeometry(0.024, 10, 8));
  const legFerruleGeo = tracker.geo(new THREE.TorusGeometry(0.031, 0.008, 6, 14));
  legFerruleGeo.rotateX(Math.PI * 0.5);

  for (const rx of [-0.43, 0.43]) {
    const sk = new THREE.Mesh(skidGeo, matPaleOak);
    sk.position.set(rx, 0.0, 0);
    sk.castShadow = true;
    chairPivot.add(sk);
    for (const ez of [-0.61, 0.61]) {
      const tip = new THREE.Mesh(skidTipGeo, matGold);
      tip.position.set(rx, 0.236, ez);
      chairPivot.add(tip);
    }
    const legF = new THREE.Mesh(chairLegLathe, matPaleOak);
    legF.position.set(rx, 0.08, 0.34);
    const ferF = new THREE.Mesh(legFerruleGeo, matGold);
    ferF.position.set(rx, 0.11, 0.34);
    const legB = new THREE.Mesh(chairLegLathe, matPaleOak);
    legB.position.set(rx, 0.08, -0.34);
    const ferB = new THREE.Mesh(legFerruleGeo, matGold);
    ferB.position.set(rx, 0.11, -0.34);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx, 1.00, -0.34),
      new THREE.Vector3(rx * 1.05, 0.94, -0.04),
      new THREE.Vector3(rx * 1.04, 0.91, 0.26),
      new THREE.Vector3(rx, 0.86, 0.39),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.034, 10, false)), matPaleOak);
    const armScroll = new THREE.Mesh(scrollVoluteGeo, matPaleOak);
    armScroll.rotation.y = Math.PI * 0.5;
    armScroll.position.set(rx, 0.82, 0.40);
    const armPad = new THREE.Mesh(armPadGeo, softPillowMat);
    armPad.scale.set(1.18, 0.62, 1.0);
    armPad.position.set(rx * 1.04, 0.945, 0.08);
    const armPost = new THREE.Mesh(armPostLathe, matPaleOak);
    armPost.position.set(rx, 0.52, 0.32);
    chairPivot.add(legF, ferF, legB, ferB, arm, armScroll, armPad, armPost);
  }

  // 法式柔弧翼背木框（ExtrudeGeometry 优雅巴洛克花弧轮廓 + 鎏金雕边）
  const chairFrameShape = new THREE.Shape();
  chairFrameShape.moveTo(-0.42, 0.0);
  chairFrameShape.quadraticCurveTo(-0.47, 0.46, -0.45, 0.84);
  chairFrameShape.quadraticCurveTo(-0.44, 1.14, -0.22, 1.24);
  chairFrameShape.quadraticCurveTo(0.0, 1.32, 0.22, 1.24);
  chairFrameShape.quadraticCurveTo(0.44, 1.14, 0.45, 0.84);
  chairFrameShape.quadraticCurveTo(0.47, 0.46, 0.42, 0.0);
  chairFrameShape.closePath();
  const chairFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(chairFrameShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  chairFrameGeo.translate(0, 0, -0.035);
  const wingBackFrame = new THREE.Mesh(chairFrameGeo, matPaleOak);
  wingBackFrame.position.set(0, 0.58, -0.40);
  wingBackFrame.rotation.x = -0.15;
  wingBackFrame.castShadow = true;

  // 翼背两侧柔弧护翼耳（ExtrudeGeometry S 弧翼耳，包裹靠背两侧向下汇入扶手）
  const wingCheekShape = new THREE.Shape();
  wingCheekShape.moveTo(0.0, 0.0);
  wingCheekShape.lineTo(0.24, 0.02);
  wingCheekShape.quadraticCurveTo(0.28, 0.30, 0.22, 0.54);
  wingCheekShape.quadraticCurveTo(0.14, 0.76, 0.0, 0.80);
  wingCheekShape.closePath();
  const wingCheekGeo = tracker.geo(new THREE.ExtrudeGeometry(wingCheekShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 16,
  }));
  wingCheekGeo.translate(0, 0, -0.034);
  wingCheekGeo.rotateY(-Math.PI * 0.5);
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(wingCheekGeo, softPillowMat);
    wing.position.set(sx * 0.43, 0.94, -0.42);
    wing.rotation.set(-0.15, sx * -0.18, 0);
    chairPivot.add(wing);
  }

  // 顶点雕塑饱满拉扣软包坐垫（圆润瀑布前缘 + 微微拱顶 + 4 处法式拉扣凹陷）
  const seatGeo = new THREE.BoxGeometry(0.84, 0.17, 0.76, 18, 6, 16);
  {
    const sp = seatGeo.attributes.position;
    const seatDimples = [[-0.19, -0.12], [0.19, -0.12], [-0.19, 0.14], [0.19, 0.14]];
    for (let i = 0; i < sp.count; i++) {
      const vx = sp.getX(i);
      const vy = sp.getY(i);
      const vz = sp.getZ(i);
      const nx = vx / 0.42;
      const nz = vz / 0.38;
      const dome = Math.max(0, 1.0 - nx * nx * 0.55) * Math.max(0, 1.0 - nz * nz * 0.55);
      let dimp = 0;
      if (vy > 0) {
        for (let di = 0; di < seatDimples.length; di++) {
          const d2 = Math.pow(vx - seatDimples[di][0], 2) + Math.pow(vz - seatDimples[di][1], 2);
          dimp += Math.exp(-d2 * 95.0) * 0.022;
        }
      }
      // 圆润边缘与瀑布式柔弧前沿
      const edgeSoft = 1.0 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 3.2) * 0.26;
      const ny = vy * edgeSoft + (vy > 0 ? dome * 0.048 - dimp : -dome * 0.012);
      const frontRound = nz > 0.65 ? (nz - 0.65) * 0.04 * (1.0 - Math.abs(vy / 0.085)) : 0;
      sp.setXYZ(i, vx * (1.0 + (1.0 - Math.abs(vy / 0.085)) * 0.03), ny, vz + frontRound);
    }
    sp.needsUpdate = true;
    seatGeo.computeVertexNormals();
  }
  const seat = new THREE.Mesh(tracker.geo(seatGeo), softPillowMat);
  seat.position.set(0, 0.61, 0.02);
  seat.castShadow = true;

  // 坐垫下方雕花木裙框与鎏金滚线
  const seatApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.085, 0.72)), matPaleOak);
  seatApron.position.set(0, 0.50, 0.0);
  const seatGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.855, 0.020, 0.735)), matSoftGold);
  seatGoldTrim.position.set(0, 0.535, 0.0);

  // 顶点雕塑饱满菱格拉扣翼背软靠垫（严丝合缝嵌于法式拱框内，带 5 颗拉扣钮）
  const backPadGeo = new THREE.BoxGeometry(0.76, 1.12, 0.14, 16, 20, 5);
  const backTuftPts = [[-0.17, 0.22], [0.17, 0.22], [0.0, 0.02], [-0.17, -0.20], [0.17, -0.20]];
  {
    const bp = backPadGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      let vx = bp.getX(i);
      let vy = bp.getY(i);
      let vz = bp.getZ(i);
      const ny = (vy + 0.56) / 1.12; // 0 底 -> 1 顶
      // 顶部按拱弧柔顺收窄，严密贴合翼背花弧框
      const archTaper = ny > 0.65 ? Math.sqrt(Math.max(0.08, 1.0 - Math.pow((ny - 0.65) / 0.38, 2))) : 1.0;
      vx *= 0.94 * archTaper + 0.06;
      const nx = vx / 0.38;
      const belly = Math.max(0, 1.0 - nx * nx * 0.65) * Math.sin(Math.min(1, Math.max(0, ny)) * Math.PI);
      let dimp = 0;
      if (vz > 0) {
        for (let di = 0; di < backTuftPts.length; di++) {
          const d2 = Math.pow(vx - backTuftPts[di][0], 2) + Math.pow(vy - backTuftPts[di][1], 2);
          dimp += Math.exp(-d2 * 85.0) * 0.028;
        }
      }
      vz = vz * (0.65 + 0.45 * belly) + (vz > 0 ? belly * 0.048 - dimp : 0);
      bp.setXYZ(i, vx, vy, vz);
    }
    bp.needsUpdate = true;
    backPadGeo.computeVertexNormals();
  }
  const backRest = new THREE.Mesh(tracker.geo(backPadGeo), softPillowMat);
  backRest.position.set(0, 1.22, -0.34);
  backRest.rotation.x = -0.15;

  const chairTuftBtnGeo = tracker.geo(new THREE.SphereGeometry(0.017, 8, 6));
  const backButtonGroup = new THREE.Group();
  backButtonGroup.position.set(0, 1.22, -0.34);
  backButtonGroup.rotation.x = -0.15;
  for (let di = 0; di < backTuftPts.length; di++) {
    const btn = new THREE.Mesh(chairTuftBtnGeo, matSoftGold);
    btn.scale.set(1.0, 1.0, 0.48);
    btn.position.set(backTuftPts[di][0], backTuftPts[di][1], 0.072);
    backButtonGroup.add(btn);
  }
  // 靠背顶冠巴洛克鎏金花徽
  const chairCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), matGold);
  chairCrest.scale.set(1.55, 0.72, 0.36);
  chairCrest.position.set(0, 1.88, -0.50);
  chairCrest.rotation.x = -0.15;

  // 顶点捏角方抱枕（饱满鼓腹 + 四边柔和压缝 + 可爱微翘捏角）
  const throwPillowGeo = new THREE.BoxGeometry(0.38, 0.34, 0.14, 14, 14, 6);
  {
    const pp = throwPillowGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      let vx = pp.getX(i);
      let vy = pp.getY(i);
      let vz = pp.getZ(i);
      const nx = vx / 0.19;
      const ny = vy / 0.17;
      const r2 = nx * nx + ny * ny;
      // 中心饱满鼓胀，四边柔和捏薄成缝线，四角微微外翘
      const puff = Math.max(0.06, 1.0 - Math.min(1.0, r2 * 0.54));
      const cornerFlare = Math.pow(Math.abs(nx * ny), 1.6) * 0.032;
      const edgePinch = 1.0 - Math.pow(Math.max(Math.abs(nx), Math.abs(ny)), 2.2) * 0.72;
      vx += Math.sign(vx) * cornerFlare;
      vy += Math.sign(vy) * cornerFlare;
      vz = vz * Math.max(0.14, edgePinch) + Math.sign(vz) * puff * 0.044;
      pp.setXYZ(i, vx, vy, vz);
    }
    pp.needsUpdate = true;
    throwPillowGeo.computeVertexNormals();
  }
  const chairPillow = new THREE.Mesh(tracker.geo(throwPillowGeo), softQuiltBlue);
  chairPillow.position.set(0.09, 0.87, -0.16);
  chairPillow.rotation.set(-0.26, -0.14, -0.08);

  // 柔软弧褶搭肩披毯（自然跨搭于左扶手并垂落外侧，带柔和波褶，彻底告别粉香肠胶囊！）
  const shawlGeo = new THREE.PlaneGeometry(0.56, 0.88, 16, 22);
  {
    const shp = shawlGeo.attributes.position;
    for (let i = 0; i < shp.count; i++) {
      const ux = shp.getX(i); // 沿扶手前后方向 (-0.28..0.28)
      const vy = shp.getY(i); // 沿毯子垂向 (-0.44..0.44)
      const t = 0.5 - vy / 0.88; // 0 内侧 -> 0.36 跨过扶手顶 -> 1 外侧下垂
      let sx, sy, sz;
      const pleat = Math.sin(ux * 22.0 + t * 4.0) * 0.014;
      if (t < 0.34) {
        // 扶手内侧轻垂
        const k = (0.34 - t) / 0.34;
        sx = -0.37 + k * 0.06 + pleat * k * 0.4;
        sy = 0.985 - k * 0.24;
      } else if (t < 0.52) {
        // 圆弧跨过左扶手软垫顶部
        const a = ((t - 0.34) / 0.18) * Math.PI;
        sx = -0.44 + Math.cos(a) * 0.07;
        sy = 0.985 + Math.sin(a) * 0.038;
      } else {
        // 扶手外侧自然柔和下垂与微摆
        const k = (t - 0.52) / 0.48;
        sx = -0.51 - k * 0.045 + pleat * k;
        sy = 0.985 - k * 0.48;
      }
      sz = 0.06 + ux * (1.0 + t * 0.14) + Math.cos(ux * 16.0) * 0.010;
      shp.setXYZ(i, sx, sy, sz);
    }
    shp.needsUpdate = true;
    shawlGeo.computeVertexNormals();
  }
  const drapeShawl = new THREE.Mesh(tracker.geo(shawlGeo), softQuiltPink);
  chairPivot.add(wingBackFrame, seat, seatApron, seatGoldTrim, backRest, backButtonGroup, chairCrest, chairPillow, drapeShawl);

  // 车花弧腿雕花圆茶几 + 大理石台面 + 烫金育儿手札 + 鹅毛笔 + 精雕瓷茶具 + 柔暖百褶小台灯（右移至 (0.88, 0.026, -0.10) 并 0.89× 校准桌高 0.78m，与摇椅留足宽敞净距！）
  const teaTable = new THREE.Group();
  teaTable.position.set(0.88, 0.026, -0.10);
  teaTable.scale.setScalar(0.89);
  sophiaCorner.add(teaTable);

  const ttTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.79], [0.58, 0.79], [0.64, 0.82], [0.68, 0.855], [0.66, 0.88], [0.01, 0.88],
  ], 28), matMarbleSlab);
  ttTop.castShadow = true;
  const ttPed = new THREE.Mesh(makeLatheGeo([
    [0.24, 0.08], [0.18, 0.16], [0.11, 0.28], [0.17, 0.44], [0.145, 0.58], [0.085, 0.71], [0.18, 0.80],
  ], 18), matPorcelain);
  const ttFoot = new THREE.Mesh(makeLatheGeo([
    [0.44, 0.0], [0.42, 0.045], [0.34, 0.085], [0.22, 0.11], [0.02, 0.11],
  ], 20), matCream);
  const ttGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.675, 0.020, 8, 32)), matGold);
  ttGold.rotation.x = Math.PI * 0.5;
  ttGold.position.y = 0.855;
  const ttBaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.018, 8, 24)), matGold);
  ttBaseRing.rotation.x = Math.PI * 0.5;
  ttBaseRing.position.y = 0.05;
  teaTable.add(ttTop, ttPed, ttFoot, ttGold, ttBaseRing);

  // 摊开的烫金育儿手札
  const journalGroup = new THREE.Group();
  journalGroup.position.set(-0.1, 0.9, 0.14);
  journalGroup.rotation.y = 0.25;
  teaTable.add(journalGroup);

  const jCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c3f4c, roughness: 0.58, metalness: 0.15 }));
  const jCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.026, 0.42)), jCoverMat);
  const jPageTex = createJournalPageTexture(THREE, tracker, H);
  const jPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: jPageTex,
    emissive: 0xffe4ad,
    emissiveIntensity: 0.12,
    roughness: 0.72,
  }));
  const jPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.03, 0.38)), jPageMat);
  jPages.position.y = 0.02;
  // 动态翻转书页活叶（以书脊为枢轴）
  const turningLeafPivot = new THREE.Group();
  turningLeafPivot.position.set(0, 0.04, 0);
  const turningLeaf = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.27, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef8eb, emissive: 0xffdf99, emissiveIntensity: 0.15, side: THREE.DoubleSide }))
  );
  turningLeaf.rotation.x = -Math.PI * 0.5;
  turningLeaf.position.x = 0.135;
  turningLeafPivot.add(turningLeaf);
  journalGroup.add(jCover, jPages, turningLeafPivot);

  // 墨水瓶与雪白鹅毛笔
  const inkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.22, metalness: 0.3 }));
  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 0.09, 10)), inkMat);
  inkBottle.position.set(0.32, 0.93, 0.22);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.34, 6)), matPorcelain);
  quill.position.set(0.35, 1.07, 0.2);
  quill.rotation.z = -0.38;
  teaTable.add(inkBottle, quill);

  // 精雕车花温奶白瓷壶（天鹅颈壶嘴 + 卷耳壶柄 + 描金腰线）+ 雕边银托盘 + 骨瓷茶杯与杯碟
  const fineChinaMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdfeff, roughness: 0.12, metalness: 0.04, clearcoat: 0.92,
  }));
  const tray = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.0], [0.22, 0.0], [0.265, 0.018], [0.275, 0.028], [0.255, 0.032], [0.21, 0.012], [0.01, 0.012],
  ], 24), matSoftGold);
  tray.position.set(0.26, 0.882, -0.22);

  const milkPot = new THREE.Group();
  milkPot.position.set(0.2, 0.896, -0.24);
  const potBody = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.072, 0.0], [0.064, 0.018], [0.122, 0.072], [0.132, 0.132],
    [0.105, 0.192], [0.068, 0.225], [0.078, 0.242], [0.066, 0.248],
  ], 20), fineChinaMat);
  const potLidDome = new THREE.Mesh(makeLatheGeo([
    [0.066, 0.242], [0.056, 0.268], [0.028, 0.285], [0.004, 0.29],
  ], 16), fineChinaMat);
  const potLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 10)), matGold);
  potLid.position.y = 0.305;
  const potWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.131, 0.007, 8, 24)), matGold);
  potWaist.rotation.x = Math.PI * 0.5;
  potWaist.position.y = 0.132;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.10, 0.075, 0), new THREE.Vector3(0.158, 0.105, 0),
    new THREE.Vector3(0.175, 0.185, 0), new THREE.Vector3(0.205, 0.228, 0),
  ]);
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 14, 0.015, 8, false)), fineChinaMat);
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.215, 0), new THREE.Vector3(-0.16, 0.225, 0),
    new THREE.Vector3(-0.182, 0.145, 0), new THREE.Vector3(-0.142, 0.075, 0), new THREE.Vector3(-0.095, 0.065, 0),
  ]);
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 16, 0.012, 8, false)), matGold);
  milkPot.add(potBody, potLidDome, potLid, potWaist, potSpout, potHandle);

  const cupGrp = new THREE.Group();
  cupGrp.position.set(0.38, 0.896, -0.15);
  const saucer = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.045, 0.0], [0.088, 0.016], [0.092, 0.022], [0.04, 0.008], [0.004, 0.008],
  ], 18), fineChinaMat);
  const cup = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.008], [0.036, 0.008], [0.042, 0.025], [0.056, 0.065], [0.062, 0.092], [0.055, 0.092],
  ], 18), fineChinaMat);
  const cupGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.005, 6, 18)), matGold);
  cupGold.rotation.x = Math.PI * 0.5;
  cupGold.position.y = 0.091;
  const cupEar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 12)), matGold);
  cupEar.position.set(0.062, 0.056, 0);
  cupGrp.add(saucer, cup, cupGold, cupEar);
  teaTable.add(tray, milkPot, cupGrp);

  // 车花铜座百褶丝绸柔暖小台灯（36 段立体放射百褶 + 上下鎏金滚圈，控爆防烧白）
  const lampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3df,
    emissive: 0xffcf82,
    emissiveIntensity: 0.42,
    roughness: 0.58,
    side: THREE.DoubleSide,
  }));
  const lampBase = new THREE.Mesh(makeLatheGeo([
    [0.115, 0.0], [0.105, 0.035], [0.055, 0.075], [0.095, 0.145], [0.072, 0.215], [0.038, 0.265], [0.046, 0.30],
  ], 18), matGold);
  lampBase.position.set(-0.36, 0.88, -0.34);
  const sophiaShadeGeo = new THREE.CylinderGeometry(0.11, 0.22, 0.24, 36, 4, true);
  {
    const shp = sophiaShadeGeo.attributes.position;
    for (let i = 0; i < shp.count; i++) {
      const px = shp.getX(i), py = shp.getY(i), pz = shp.getZ(i);
      const r = Math.hypot(px, pz);
      if (r > 1e-4) {
        const downT = Math.max(0, Math.min(1, 0.5 - py / 0.24));
        const pleat = Math.sin(Math.atan2(pz, px) * 18) * (0.004 + 0.006 * downT);
        const nr = r + pleat;
        shp.setXYZ(i, (px / r) * nr, py, (pz / r) * nr);
      }
    }
    shp.needsUpdate = true;
    sophiaShadeGeo.computeVertexNormals();
  }
  const lampShade = new THREE.Mesh(tracker.geo(sophiaShadeGeo), lampShadeMat);
  lampShade.position.set(-0.36, 1.24, -0.34);
  const lampShadeTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.008, 6, 28)), matGold);
  lampShadeTopRim.rotation.x = Math.PI * 0.5;
  lampShadeTopRim.position.set(-0.36, 1.36, -0.34);
  const lampShadeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.222, 0.01, 6, 32)), matGold);
  lampShadeRim.rotation.x = Math.PI * 0.5;
  lampShadeRim.position.set(-0.36, 1.12, -0.34);
  const lampFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), matGold);
  lampFinial.position.set(-0.36, 1.385, -0.34);
  teaTable.add(lampBase, lampShade, lampShadeTopRim, lampShadeRim, lampFinial);

  const sophiaLampLight = new THREE.PointLight(0xffcb7d, 0.95, 7.8, 1.8);
  sophiaLampLight.position.set(-5.85, 1.32, -3.12);
  group.add(sophiaLampLight);

  // ==========================================================================
  // 2.5 右侧儿童探索角：精工微绒毛大白兔 + 彩色字母积木矮桌 + 绘本童话矮柜
  // ==========================================================================

  // ① 手工微绒毛大白兔玩偶（校准比例 0.56× -> 坐高含长耳 ~1.07m，告别 1.91m 超人巨兔失调！）
  const rabbitGroup = new THREE.Group();
  rabbitGroup.name = 'nursery_plush_bunny';
  rabbitGroup.position.set(7.05, 0.032, -2.25);
  rabbitGroup.rotation.y = -0.36;
  rabbitGroup.scale.setScalar(0.56);
  group.add(rabbitGroup);

  const plushFleeceTex = createPlushFleeceTexture(THREE, tracker);
  const plushMat = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdf9f2,
    map: plushFleeceTex,
    roughness: 0.96,
    metalness: 0.0,
    sheen: 0.94,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0xfff6eb),
  })), null, 'tapestry', { rx: 4, ry: 4, normalScale: 0.30 });
  const plushBellyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7eee0,
    map: plushFleeceTex,
    roughness: 0.96,
    metalness: 0.0,
    sheen: 0.90,
    sheenRoughness: 0.82,
  }));
  const earInnerMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf5bccd,
    map: plushFleeceTex,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.85,
    sheenRoughness: 0.78,
    side: THREE.FrontSide,
  }));
  const stitchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c423b, roughness: 0.75 }));
  const eyeMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x1c1e2a, roughness: 0.08, metalness: 0.12, clearcoat: 1.0 }));
  const eyeGlintMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const ribbonMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7cb5f2,
    roughness: 0.62,
    metalness: 0.04,
    sheen: 0.78,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xdbeafe),
    side: THREE.DoubleSide,
  }));

  // 连续平滑梨形坐姿毛绒身体（一体化车削，零雪人圆球拼接感！）
  const rBody = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.28, 0.0], [0.37, 0.07], [0.41, 0.20], [0.39, 0.36],
    [0.34, 0.52], [0.27, 0.67], [0.20, 0.78], [0.16, 0.83], [0.004, 0.85],
  ], 28), plushMat);
  rBody.scale.set(1.0, 1.0, 0.92);
  rBody.castShadow = true;
  const rBelly = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.25, 16, 14)), plushBellyMat);
  rBelly.scale.set(0.95, 1.18, 0.42);
  rBelly.position.set(0, 0.36, 0.28);

  // 蓬松多层棉花短兔尾
  const rTail = new THREE.Group();
  rTail.position.set(0, 0.20, -0.36);
  const tailCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 14, 12)), plushMat);
  rTail.add(tailCore);
  for (let ti = 0; ti < 5; ti++) {
    const a = (ti / 5) * Math.PI * 2;
    const puff = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 10, 8)), plushMat);
    puff.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.055, -0.045);
    rTail.add(puff);
  }

  // 圆润婴儿肥颊绒头 + 绣线微笑与粉鼻 + 亮眸高光点
  const rHeadGroup = new THREE.Group();
  rHeadGroup.position.set(0, 1.04, 0.04);
  const rHead = new THREE.Mesh(makeLatheGeo([
    [0.004, -0.26], [0.18, -0.25], [0.29, -0.17], [0.335, -0.05],
    [0.32, 0.08], [0.26, 0.20], [0.15, 0.28], [0.004, 0.305],
  ], 26), plushMat);
  rHead.scale.set(1.05, 1.0, 0.96);
  const rMuzzle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.125, 14, 12)), plushBellyMat);
  rMuzzle.scale.set(1.22, 0.78, 0.65);
  rMuzzle.position.set(0, -0.065, 0.255);
  const rNose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 10)), earInnerMat);
  rNose.scale.set(1.25, 0.82, 0.75);
  rNose.position.set(0, -0.025, 0.328);

  // 精致可可色绣线微笑（左右柔和弧线 + 居中鼻下绣针）
  const smileL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.052, 0.325),
    new THREE.Vector3(-0.024, -0.095, 0.322),
    new THREE.Vector3(-0.062, -0.084, 0.310),
  ]);
  const smileR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.052, 0.325),
    new THREE.Vector3(0.024, -0.095, 0.322),
    new THREE.Vector3(0.062, -0.084, 0.310),
  ]);
  const noseStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 6)), stitchMat);
  noseStem.position.set(0, -0.042, 0.326);
  rHeadGroup.add(
    rHead,
    rMuzzle,
    rNose,
    noseStem,
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(smileL, 10, 0.007, 6, false)), stitchMat),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(smileR, 10, 0.007, 6, false)), stitchMat)
  );

  const armLatheGeo = makeLatheGeo([
    [0.004, 0.0], [0.082, 0.02], [0.105, 0.10], [0.098, 0.24], [0.085, 0.36], [0.004, 0.40],
  ], 14);
  const footLatheGeo = makeLatheGeo([
    [0.004, 0.0], [0.125, 0.02], [0.145, 0.12], [0.132, 0.28], [0.095, 0.38], [0.004, 0.42],
  ], 14);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 12)), eyeMat);
    eye.position.set(sx * 0.135, 0.048, 0.278);
    const glint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), eyeGlintMat);
    glint.position.set(sx * 0.126, 0.062, 0.308);
    const blush = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 10, 8)), earInnerMat);
    blush.scale.set(1.25, 0.58, 0.25);
    blush.position.set(sx * 0.205, -0.035, 0.255);

    const arm = new THREE.Mesh(armLatheGeo, plushMat);
    arm.position.set(sx * 0.27, 0.66, 0.10);
    arm.rotation.set(0.45, 0, sx * 2.55);
    arm.castShadow = true;

    const foot = new THREE.Mesh(footLatheGeo, plushMat);
    foot.rotation.x = Math.PI * 0.5;
    foot.scale.set(0.95, 1.0, 0.72);
    foot.position.set(sx * 0.22, 0.11, 0.16);
    const pawPad = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), earInnerMat);
    pawPad.scale.set(1.0, 0.82, 0.25);
    pawPad.position.set(sx * 0.22, 0.105, 0.565);
    for (let tb = -1; tb <= 1; tb++) {
      const toe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), earInnerMat);
      toe.scale.set(1.0, 1.1, 0.4);
      toe.position.set(sx * 0.22 + tb * 0.042, 0.178 - Math.abs(tb) * 0.015, 0.555);
      rabbitGroup.add(toe);
    }
    rHeadGroup.add(eye, glint, blush);
    rabbitGroup.add(arm, foot, pawPad);
  }

  // 一对柔软水滴廓形长兔耳（严格解析构造内耳前贴曲面，与外耳前表面恒保 >= 0.014m 安全间距并随廓形内缩，100% 消灭 Z-fighting 撕裂！）
  const rabbitEars = [];
  const earProfile = [
    [0.004, 0.0], [0.056, 0.04], [0.088, 0.18], [0.095, 0.36], [0.072, 0.50], [0.032, 0.58], [0.004, 0.61],
  ];
  const earOuterZScale = 0.44;
  const earOuterGeo = makeLatheGeo(earProfile, 18);

  // 分段线性插值获取外耳任意高度 y 的准确半径，用于精确贴合构造内耳粉绒面
  function sampleEarRadius(y) {
    if (y <= earProfile[0][1]) return earProfile[0][0];
    for (let k = 0; k < earProfile.length - 1; k++) {
      const [r0, y0] = earProfile[k];
      const [r1, y1] = earProfile[k + 1];
      if (y <= y1) {
        const t = (y - y0) / Math.max(1e-5, y1 - y0);
        return r0 + (r1 - r0) * t;
      }
    }
    return earProfile[earProfile.length - 1][0];
  }

  // 前表面独立微弧粉绒内耳面（宽度严格 <= 外耳 58%，Z 恒超外耳前表面 +0.015m，绝不穿背也绝不闪烁！）
  const earInnerPatchGeo = new THREE.PlaneGeometry(1, 1, 12, 18);
  {
    const ep = earInnerPatchGeo.attributes.position;
    const yMin = 0.085;
    const yMax = 0.505;
    for (let i = 0; i < ep.count; i++) {
      const u = ep.getX(i) * 2.0; // -1..1
      const v = ep.getY(i) + 0.5; // 0..1
      const y = yMin + v * (yMax - yMin);
      const outerR = sampleEarRadius(y);
      // 柔和椭圆形端部收尖
      const endEnv = Math.sin(Math.pow(v, 0.85) * Math.PI);
      const innerHalfW = Math.min(outerR * 0.58, Math.max(0.004, outerR * 0.62 * endEnv));
      const x = u * innerHalfW;
      const ratioX = Math.min(0.95, Math.abs(x) / Math.max(0.005, outerR));
      // 外耳在该 (x, y) 处的前表面精确 Z 坐标
      const zOuterFront = Math.sqrt(Math.max(0, 1.0 - ratioX * ratioX)) * outerR * earOuterZScale;
      // 恒定安全前偏 >= 0.014m（中央微拱柔和立体感）
      const zClearance = 0.014 + (1.0 - u * u) * 0.005 * endEnv;
      ep.setXYZ(i, x, y, zOuterFront + zClearance);
    }
    ep.needsUpdate = true;
    earInnerPatchGeo.computeVertexNormals();
  }
  tracker.geo(earInnerPatchGeo);

  for (const sx of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.135, 0.26, -0.02);
    earPivot.rotation.z = -sx * 0.16;
    const earOuter = new THREE.Mesh(earOuterGeo, plushMat);
    earOuter.scale.set(1.0, 1.0, earOuterZScale);
    const earInner = new THREE.Mesh(earInnerPatchGeo, earInnerMat);
    earPivot.add(earOuter, earInner);
    rHeadGroup.add(earPivot);
    rabbitEars.push({ pivot: earPivot, side: sx, baseZ: -sx * 0.16 });
  }

  // 颈间折叠布艺丝绸蝴蝶结（柔弧系带 + 立体环翼 + 自然垂落飘带，彻底告别双圆锥！）
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.78, 0.20);
  const collarBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.026, 8, 24)), ribbonMat);
  collarBand.rotation.x = Math.PI * 0.5;
  collarBand.scale.set(1.05, 0.96, 1.0);
  collarBand.position.set(0, 0.01, -0.20);
  const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 12, 10)), ribbonMat);
  bowKnot.scale.set(1.15, 0.92, 0.85);
  bowKnot.position.set(0, 0, 0.03);
  bowGroup.add(collarBand, bowKnot);
  for (const sx of [-1, 1]) {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.03),
      new THREE.Vector3(sx * 0.10, 0.055, 0.045),
      new THREE.Vector3(sx * 0.165, 0.015, 0.015),
      new THREE.Vector3(sx * 0.125, -0.048, 0.03),
      new THREE.Vector3(0, -0.008, 0.03),
    ]);
    const loopMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(loopCurve, 18, 0.028, 8, false)), ribbonMat);
    loopMesh.scale.set(1.0, 1.15, 0.55);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.018, -0.02, 0.035),
      new THREE.Vector3(sx * 0.068, -0.11, 0.075),
      new THREE.Vector3(sx * 0.105, -0.21, 0.095),
    ]);
    const tailMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 12, 0.022, 6, false)), ribbonMat);
    tailMesh.scale.set(1.0, 1.0, 0.35);
    bowGroup.add(loopMesh, tailMesh);
  }
  rabbitGroup.add(rBody, rBelly, rTail, rHeadGroup, bowGroup);

  // ② 木质彩色积木矮桌 + 精巧字母积木塔（倒角圆润桌沿 + 雕花裙板 + 0.14m 真实幼童积木尺度）
  const playTableGroup = new THREE.Group();
  playTableGroup.name = 'nursery_play_table';
  playTableGroup.position.set(8.80, 0.032, -2.45);
  group.add(playTableGroup);

  const ptShape = new THREE.Shape();
  ptShape.moveTo(-0.76, -0.48);
  ptShape.lineTo(0.76, -0.48);
  ptShape.quadraticCurveTo(0.84, -0.48, 0.84, -0.40);
  ptShape.lineTo(0.84, 0.40);
  ptShape.quadraticCurveTo(0.84, 0.48, 0.76, 0.48);
  ptShape.lineTo(-0.76, 0.48);
  ptShape.quadraticCurveTo(-0.84, 0.48, -0.84, 0.40);
  ptShape.lineTo(-0.84, -0.40);
  ptShape.quadraticCurveTo(-0.84, -0.48, -0.76, -0.48);
  const ptTopGeo = tracker.geo(new THREE.ExtrudeGeometry(ptShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 10,
  }));
  ptTopGeo.rotateX(Math.PI * 0.5);
  ptTopGeo.translate(0, 0.024, 0);
  const ptTop = new THREE.Mesh(ptTopGeo, matPaleOak);
  ptTop.position.y = 0.53;
  ptTop.castShadow = true;
  ptTop.receiveShadow = true;
  const ptApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.075, 0.86)), matCream);
  ptApron.position.y = 0.46;
  const ptGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.020, 0.89)), matGold);
  ptGoldTrim.position.y = 0.422;
  playTableGroup.add(ptTop, ptApron, ptGoldTrim);
  const ptLegGeo = makeLatheGeo([
    [0.028, 0.0], [0.042, 0.055], [0.026, 0.13], [0.042, 0.27], [0.034, 0.40], [0.048, 0.49],
  ], 14);
  const ptSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.030, 0.052, 12));
  for (const [lx, lz] of [[-0.68, -0.37], [0.68, -0.37], [-0.68, 0.37], [0.68, 0.37]]) {
    const leg = new THREE.Mesh(ptLegGeo, matPaleOak);
    leg.position.set(lx, 0.0, lz);
    const sabot = new THREE.Mesh(ptSabotGeo, matGold);
    sabot.position.set(lx, 0.026, lz);
    playTableGroup.add(leg, sabot);
  }

  // 彩色字母积木塔（边长缩半至 0.11m 真实婴童积木尺度，彻底告别 22cm 空心砖！）
  const blockTowerGroup = new THREE.Group();
  blockTowerGroup.position.set(0, 0.57, 0);
  playTableGroup.add(blockTowerGroup);

  const blockDefs = [
    ['S', '#f4a2b8', '#ffffff', -0.135, 0.055, -0.024, 0.06],
    ['Y', '#93c5fd', '#ffffff', 0.0, 0.055, 0.012, -0.05],
    ['L', '#fde68a', '#ffffff', 0.135, 0.055, -0.018, 0.08],
    ['V', '#a7f3d0', '#ffffff', -0.068, 0.165, 0.0, -0.04],
    ['I', '#ddd6fe', '#ffffff', 0.068, 0.165, 0.008, 0.05],
    ['A', '#fbcfe8', '#ffffff', 0.0, 0.275, 0.0, 0.02],
    // 桌边散落积木
    ['★', '#fcd34d', '#ffffff', -0.44, 0.055, 0.20, 0.45],
    ['☾', '#7dd3fc', '#ffffff', 0.42, 0.055, 0.18, -0.35],
  ];
  const blockGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  const towerBlocks = [];
  for (const [ch, bg, bd, bx, by, bz, ry] of blockDefs) {
    const bTex = createToyBlockTexture(THREE, tracker, ch, bg, bd);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.58 }));
    const b = new THREE.Mesh(blockGeo, bMat);
    b.position.set(bx, by, bz);
    b.rotation.y = ry;
    b.castShadow = true;
    blockTowerGroup.add(b);
    towerBlocks.push({ mesh: b, baseY: by, baseRy: ry });
  }
  const roofBlock = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.092, 0.12, 4)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.52 }))
  );
  roofBlock.position.set(0, 0.39, 0);
  roofBlock.rotation.y = Math.PI * 0.25;
  blockTowerGroup.add(roofBlock);
  towerBlocks.push({ mesh: roofBlock, baseY: 0.39, baseRy: Math.PI * 0.25 });

  // ③ 绘本童话真 3D 开放式雕花矮柜与精装插画书列（校准高度 top=1.58m 契合育婴室幼童与少女可达高度，彻底取代扁平贴纸大箱！）
  const shelfGroup = new THREE.Group();
  shelfGroup.name = 'nursery_storybook_shelf';
  shelfGroup.position.set(10.6, 0, -4.45);
  group.add(shelfGroup);

  const bunFootGeo = makeLatheGeo([
    [0.036, 0.0], [0.084, 0.035], [0.095, 0.075], [0.068, 0.115], [0.080, 0.14],
  ], 14);
  for (const [fx, fz] of [[-1.38, 0.26], [1.38, 0.26], [-1.38, -0.26], [1.38, -0.26]]) {
    const f = new THREE.Mesh(bunFootGeo, matGold);
    f.position.set(fx, 0, fz);
    shelfGroup.add(f);
  }
  // 真 3D 开放式三层书架箱体（背板 + 侧板 + 凹槽壁柱 + 3 层橡木搁板 + 倒角大理石顶面）
  const cabBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.04, 1.38, 0.08)), matCream);
  cabBack.position.set(0, 0.83, -0.30);
  const cabBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.10, 0.74)), matPorcelain);
  cabBase.position.set(0, 0.18, 0);
  const cabSideGeo = tracker.geo(new THREE.BoxGeometry(0.12, 1.38, 0.72));
  const cabDividerGeo = tracker.geo(new THREE.BoxGeometry(0.07, 1.34, 0.64));
  for (const sx of [-1.48, 1.48]) {
    const sideP = new THREE.Mesh(cabSideGeo, matPorcelain);
    sideP.position.set(sx, 0.83, 0);
    sideP.castShadow = true;
    const pilFlute = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 1.32, 10)), matCream);
    pilFlute.position.set(sx, 0.83, 0.36);
    const pilCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.055, 0.10)), matGold);
    pilCap.position.set(sx, 1.48, 0.35);
    shelfGroup.add(sideP, pilFlute, pilCap);
  }
  for (const dx of [-0.50, 0.50]) {
    const divP = new THREE.Mesh(cabDividerGeo, matPorcelain);
    divP.position.set(dx, 0.83, -0.01);
    const divBead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.30, 8)), matSoftGold);
    divBead.position.set(dx, 0.83, 0.315);
    shelfGroup.add(divP, divBead);
  }
  const shelfTierYs = [0.23, 0.65, 1.07];
  const shelfBoardGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.048, 0.66));
  const shelfTrimGeo = tracker.geo(new THREE.BoxGeometry(2.96, 0.018, 0.022));
  for (const ty of shelfTierYs) {
    const board = new THREE.Mesh(shelfBoardGeo, matPaleOak);
    board.position.set(0, ty, -0.01);
    board.receiveShadow = true;
    const bTrim = new THREE.Mesh(shelfTrimGeo, matGold);
    bTrim.position.set(0, ty, 0.325);
    shelfGroup.add(board, bTrim);
  }
  const cabCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.22, 0.075, 0.80)), matCream);
  cabCrown.position.y = 1.50;
  const cabGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.24, 0.032, 0.82)), matGold);
  cabGold.position.y = 1.455;
  const cabTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.08, 0.86)), matMarbleSlab);
  cabTop.position.y = 1.56;
  cabTop.receiveShadow = true;
  shelfGroup.add(cabBack, cabBase, cabCrown, cabGold, cabTop);

  // 真 3D 精装彩色绘本阵列（InstancedMesh 填充 3 层 × 3 格，高低错落、偶有微斜依偎，零扁平贴纸！）
  const sbPalette = [0x60a5fa, 0xf4a2b8, 0x93c5fd, 0xfde68a, 0xa7f3d0, 0xc4b5fd, 0x3b82f6, 0xf5c2d1];
  const sbGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const sbMat = tracker.mat(new THREE.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06 }));
  const sbTransforms = [];
  const sbColors = [];
  const bayCenters = [-0.99, 0.0, 0.99];
  let sbSeed = 17;
  const sbRand = () => { sbSeed = (sbSeed * 1664525 + 1013904223) >>> 0; return sbSeed / 4294967296; };
  for (let ti = 0; ti < shelfTierYs.length; ti++) {
    const baseY = shelfTierYs[ti] + 0.025;
    for (let bi = 0; bi < bayCenters.length; bi++) {
      // 底层中格放两只童趣木积木与玩具鼓代替书排，增加生活气息
      if (ti === 0 && bi === 1) continue;
      let cursorX = bayCenters[bi] - 0.40;
      const endX = bayCenters[bi] + 0.36;
      while (cursorX < endX) {
        const bw = 0.044 + sbRand() * 0.032;
        const bh = 0.24 + sbRand() * 0.11;
        const bd = 0.26 + sbRand() * 0.07;
        const tilt = (cursorX + bw > endX - 0.06 && sbRand() > 0.45) ? -0.22 : (sbRand() - 0.5) * 0.04;
        sbTransforms.push({ x: cursorX + bw * 0.5, y: baseY + bh * 0.5, z: 0.06 + (sbRand() - 0.5) * 0.05, w: bw, h: bh, d: bd, rz: tilt });
        sbColors.push(sbPalette[Math.floor(sbRand() * sbPalette.length)]);
        cursorX += bw + 0.008;
      }
    }
  }
  const sbInst = new THREE.InstancedMesh(sbGeo, sbMat, sbTransforms.length);
  const sbDummy = new THREE.Object3D();
  const sbColTmp = new THREE.Color();
  for (let i = 0; i < sbTransforms.length; i++) {
    const it = sbTransforms[i];
    sbDummy.position.set(it.x, it.y, it.z);
    sbDummy.rotation.set(0, 0, it.rz);
    sbDummy.scale.set(it.w, it.h, it.d);
    sbDummy.updateMatrix();
    sbInst.setMatrixAt(i, sbDummy.matrix);
    sbColTmp.setHex(sbColors[i]);
    sbInst.setColorAt(i, sbColTmp);
  }
  sbInst.instanceMatrix.needsUpdate = true;
  if (sbInst.instanceColor) sbInst.instanceColor.needsUpdate = true;
  shelfGroup.add(sbInst);

  // 底层中格童话小鼓与堆叠彩积木
  const toyDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 18)), matCloudBlue);
  toyDrum.position.set(-0.14, 0.325, 0.08);
  const toyDrumRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.012, 6, 18)), matGold);
  toyDrumRim.rotation.x = Math.PI * 0.5;
  toyDrumRim.position.set(-0.14, 0.395, 0.08);
  const cubbyBlock1 = new THREE.Mesh(blockGeo, matBlushPink);
  cubbyBlock1.position.set(0.16, 0.325, 0.08);
  cubbyBlock1.rotation.y = 0.25;
  const cubbyBlock2 = new THREE.Mesh(blockGeo, matSoftGold);
  cubbyBlock2.position.set(0.17, 0.465, 0.07);
  cubbyBlock2.rotation.y = -0.18;
  shelfGroup.add(toyDrum, toyDrumRim, cubbyBlock1, cubbyBlock2);

  // 矮柜顶部摆件（精准稳坐于新顶面 y = 1.60m）：车花云蓝瓷玫瑰花束 + 三柱精雕镀金沙漏 + 黄铜架精装童话书 + 多部件立体卷毛小羊
  const shelfTopY = 1.60;
  const shelfBouquet = buildSculptedBouquet({
    vaseMat: matCloudBlue,
    rimMat: matGold,
    leafMat: leafColShared,
    bloomMats: [matPorcelain, matBlushPink, matSoftGold],
    style: 'rose',
    vaseScale: 1.05,
  });
  shelfBouquet.position.set(-1.12, shelfTopY, 0.0);
  const hourGroup = new THREE.Group();
  hourGroup.position.set(-0.36, shelfTopY, 0.06);
  const hourTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.13, 14)), matSoftGold);
  hourTop.rotation.x = Math.PI;
  hourTop.position.y = 0.205;
  const hourBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.13, 14)), matSoftGold);
  hourBot.position.y = 0.085;
  const hourCapT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.020, 16)), matBrass);
  hourCapT.position.y = 0.275;
  const hourCapB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.020, 16)), matBrass);
  hourCapB.position.y = 0.010;
  const hStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6));
  for (let hi = 0; hi < 3; hi++) {
    const ha = (hi / 3) * Math.PI * 2;
    const st = new THREE.Mesh(hStrutGeo, matGold);
    st.position.set(Math.cos(ha) * 0.076, 0.142, Math.sin(ha) * 0.076);
    hourGroup.add(st);
  }
  hourGroup.add(hourTop, hourBot, hourCapT, hourCapB);

  const standBookGroup = new THREE.Group();
  standBookGroup.position.set(0.38, shelfTopY, -0.02);
  const standBook = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.055)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.48 }))
  );
  standBook.position.set(0, 0.19, 0);
  standBook.rotation.x = -0.16;
  const standBookGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.28, 0.062)), matGold);
  standBookGold.position.set(0, 0.19, 0.002);
  standBookGold.rotation.x = -0.16;
  const standEaselFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.022, 0.14)), matBrass);
  standEaselFoot.position.set(0, 0.011, 0.02);
  standBookGroup.add(standBook, standBookGold, standEaselFoot);

  // 多部件立体蓬松陶瓷小羊摆件（4 条腿 + 蓬松卷毛团 + 雕花羊头垂耳 + 金铃项圈，彻底告别双球拼凑！）
  const sheepGroup = new THREE.Group();
  sheepGroup.position.set(1.06, shelfTopY, 0.06);
  sheepGroup.rotation.y = -0.35;
  const sheepLegGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.015, 0.11, 8));
  for (const [slx, slz] of [[-0.065, 0.045], [0.065, 0.045], [-0.065, -0.045], [0.065, -0.045]]) {
    const sl = new THREE.Mesh(sheepLegGeo, matPaleOak);
    sl.position.set(slx, 0.055, slz);
    sheepGroup.add(sl);
  }
  const sheepCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 14, 12)), matCream);
  sheepCore.scale.set(1.25, 0.92, 0.88);
  sheepCore.position.set(0, 0.155, 0);
  sheepGroup.add(sheepCore);
  for (let pi = 0; pi < 6; pi++) {
    const pa = (pi / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 10, 8)), matPorcelain);
    puff.position.set(Math.cos(pa) * 0.085, 0.165 + (pi % 2) * 0.025, Math.sin(pa) * 0.062);
    sheepGroup.add(puff);
  }
  const sheepHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 12, 10)), matPaleOak);
  sheepHead.scale.set(1.15, 0.92, 0.88);
  sheepHead.position.set(-0.155, 0.215, 0.02);
  const sheepTopTuft = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)), matPorcelain);
  sheepTopTuft.position.set(-0.145, 0.268, 0.02);
  for (const ez of [-0.055, 0.055]) {
    const sEar = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.015, 0.042, 4, 6)), matPaleOak);
    sEar.position.set(-0.14, 0.22, 0.02 + ez);
    sEar.rotation.x = ez > 0 ? 0.65 : -0.65;
    sheepGroup.add(sEar);
  }
  const sheepBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 8, 8)), matGold);
  sheepBell.position.set(-0.11, 0.155, 0.04);
  sheepGroup.add(sheepHead, sheepTopTuft, sheepBell);

  shelfGroup.add(shelfBouquet, hourGroup, standBookGroup, sheepGroup);

  // ⑤ 左侧精雕凡尔赛梳妆五斗柜 + 多层巴洛克镀金椭圆梳妆镜（校准柜高 top=1.06m 契合 1.65m 主角人体工学，彻底告别 1.78m 巨人柜与镜框齐顶！）
  const chestGroup = new THREE.Group();
  chestGroup.name = 'nursery_dressing_chest';
  chestGroup.position.set(-10.8, 0, -4.45);
  for (const [fx, fz] of [[-1.12, 0.28], [1.12, 0.28], [-1.12, -0.28], [1.12, -0.28]]) {
    const f = new THREE.Mesh(bunFootGeo, matGold);
    f.position.set(fx, 0, fz);
    chestGroup.add(f);
  }
  const chestBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.86, 0.76)), matPorcelain);
  chestBody.position.y = 0.56;
  chestBody.castShadow = true;
  const chestTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.08, 0.86)), matMarbleSlab);
  chestTop.position.y = 1.02;
  chestTop.receiveShadow = true;
  const chestTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.032, 0.82)), matGold);
  chestTrim.position.y = 0.968;
  // 柜体四角凹槽雪瓷立柱与鎏金环箍
  for (const [px, pz] of [[-1.20, 0.36], [1.20, 0.36]]) {
    const cp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 0.84, 12)), matCream);
    cp.position.set(px, 0.56, pz);
    const cr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 14)), matGold);
    cr.rotation.x = Math.PI * 0.5;
    cr.position.set(px, 0.94, pz);
    chestGroup.add(cp, cr);
  }
  chestGroup.add(chestBody, chestTop, chestTrim);

  const drawerFrameGeo = makeBeveledFrameGeo(2.06, 0.22, 0.036, 0.022, 0.008);
  const pullRingGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI));
  const chestEscGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.040, 0.014));
  for (let dr = 0; dr < 3; dr++) {
    const dy = 0.29 + dr * 0.265;
    const face = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.10, 0.23, 0.042)), matCream);
    face.position.set(0, dy, 0.38);
    const dFrame = new THREE.Mesh(drawerFrameGeo, matGold);
    dFrame.position.set(0, dy, 0.395);
    for (const kx of [-0.54, 0.54]) {
      const esc = new THREE.Mesh(chestEscGeo, matGold);
      esc.position.set(kx, dy, 0.415);
      const knob = new THREE.Mesh(pullRingGeo, matBrass);
      knob.rotation.z = Math.PI;
      knob.rotation.x = 0.35;
      knob.position.set(kx, dy - 0.006, 0.428);
      chestGroup.add(esc, knob);
    }
    chestGroup.add(face, dFrame);
  }
  const chestTopY = 1.06;
  // 顶点雕塑柔软叠放婴儿小棉被（圆润枕鼓 + 折边卷角，彻底告别两块硬纸砖！）
  const makeSoftFoldedCloth = (w, h, d, mat) => {
    const geo = new THREE.BoxGeometry(w, h, d, 12, 4, 10);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const nx = vx / (w * 0.5), nz = vz / (d * 0.5);
      const crown = Math.max(0, 1.0 - nx * nx * 0.65) * Math.max(0, 1.0 - nz * nz * 0.65);
      const taper = 1.0 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 2.8) * 0.34;
      p.setXYZ(i, vx, vy * taper + (vy > 0 ? crown * 0.018 : -crown * 0.004), vz);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return new THREE.Mesh(tracker.geo(geo), mat);
  };
  const foldTowel1 = makeSoftFoldedCloth(0.68, 0.11, 0.48, matBlushPink);
  foldTowel1.position.set(-0.78, chestTopY + 0.055, 0.02);
  const foldTowel2 = makeSoftFoldedCloth(0.60, 0.095, 0.42, matCloudBlue);
  foldTowel2.position.set(-0.76, chestTopY + 0.15, 0.04);
  foldTowel2.rotation.y = 0.06;
  // 梳妆台车花香水瓶（移至 local x=-0.16 与 props.js 首饰盒 x=+0.76 保持 0.72m 充裕净空，彻底消灭穿模！）
  const vanityFlacon = new THREE.Mesh(makeLatheGeo([
    [0.046, 0.0], [0.064, 0.036], [0.054, 0.095], [0.020, 0.125], [0.030, 0.150], [0.006, 0.175],
  ], 16), fineChinaMat);
  vanityFlacon.position.set(-0.16, chestTopY, 0.16);
  // 洛可可双立柱雕花台面镜架（底板稳落于新台面 y=1.06，镜心 y=1.84 平齐 1.65m 主角视线！）
  const mirrorStandBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.055, 0.22)), matPorcelain);
  mirrorStandBase.position.set(0.24, chestTopY + 0.028, -0.24);
  const mirrorStandGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.020, 0.19)), matGold);
  mirrorStandGold.position.set(0.24, chestTopY + 0.064, -0.24);
  const mirrorCenterSupport = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.056, 0.14, 12)), matGold);
  mirrorCenterSupport.position.set(0.24, chestTopY + 0.12, -0.24);
  const mirrorPostGeo = makeLatheGeo([
    [0.052, 0.0], [0.048, 0.035], [0.032, 0.09], [0.040, 0.22], [0.026, 0.48],
    [0.038, 0.72], [0.030, 0.80], [0.044, 0.86], [0.020, 0.92],
  ], 14);
  const mirrorPostFinialGeo = tracker.geo(new THREE.SphereGeometry(0.038, 12, 10));
  const mirrorPivotPinGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 10));
  mirrorPivotPinGeo.rotateZ(Math.PI * 0.5);
  const mirrorPivotKnobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  for (const side of [-1, 1]) {
    const px = 0.24 + side * 0.64;
    const post = new THREE.Mesh(mirrorPostGeo, matPorcelain);
    post.position.set(px, chestTopY + 0.055, -0.24);
    const finial = new THREE.Mesh(mirrorPostFinialGeo, matGold);
    finial.position.set(px, chestTopY + 1.00, -0.24);
    const pin = new THREE.Mesh(mirrorPivotPinGeo, matGold);
    pin.position.set(0.24 + side * 0.61, chestTopY + 0.78, -0.24);
    const knob = new THREE.Mesh(mirrorPivotKnobGeo, matGold);
    knob.position.set(px + side * 0.04, chestTopY + 0.78, -0.24);
    chestGroup.add(post, finial, pin, knob);
  }
  // 多层巴洛克镀金雕花梳妆镜 + 雕塑贝壳卷草冠顶（替代裸八面体！）
  const mirrorMidY = chestTopY + 0.78;
  const mirrorFrame = new THREE.Mesh(makeOvalFrameGeo(0.60, 0.72, 0.095, 0.048, 0.020), matGold);
  mirrorFrame.position.set(0.24, mirrorMidY, -0.24);
  const mirrorInnerBead = new THREE.Mesh(makeOvalFrameGeo(0.52, 0.64, 0.032, 0.024, 0.008), matPorcelain);
  mirrorInnerBead.position.set(0.24, mirrorMidY, -0.218);
  const mCrestShape = new THREE.Shape();
  mCrestShape.moveTo(0, -0.05);
  mCrestShape.bezierCurveTo(0.11, -0.04, 0.19, 0.02, 0.15, 0.09);
  mCrestShape.bezierCurveTo(0.09, 0.13, 0.04, 0.18, 0, 0.21);
  mCrestShape.bezierCurveTo(-0.04, 0.18, -0.09, 0.13, -0.15, 0.09);
  mCrestShape.bezierCurveTo(-0.19, 0.02, -0.11, -0.04, 0, -0.05);
  mCrestShape.closePath();
  const mirrorCrest = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(mCrestShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 2 })),
    matGold
  );
  mirrorCrest.position.set(0.24, mirrorMidY + 0.73, -0.256);
  const mirrorGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.51, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6f1ff, roughness: 0.08, metalness: 0.82 }))
  );
  mirrorGlass.scale.set(1.0, 1.22, 1.0);
  mirrorGlass.position.set(0.24, mirrorMidY, -0.226);
  chestGroup.add(
    foldTowel1, foldTowel2, vanityFlacon,
    mirrorStandBase, mirrorStandGold, mirrorCenterSupport,
    mirrorFrame, mirrorInnerBead, mirrorCrest, mirrorGlass
  );
  group.add(chestGroup);

  // ⑥ 4 盏巴洛克卷臂鎏金水晶壁灯（退贴后墙实面 z=-5.02，背板严密入墙零浮空！）
  const sconceXs = [-11.8, -2.92, 2.92, 11.8];
  const sconceBackGeo = makeLatheGeo([
    [0.01, -0.18], [0.085, -0.14], [0.125, -0.04], [0.135, 0.04], [0.09, 0.14], [0.01, 0.19],
  ], 14);
  const sconceShadeGeo = makeLatheGeo([
    [0.04, 0.0], [0.055, 0.04], [0.095, 0.11], [0.135, 0.21], [0.145, 0.24],
  ], 14);
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.02),
    new THREE.Vector3(0, -0.12, 0.14),
    new THREE.Vector3(0, -0.06, 0.26),
    new THREE.Vector3(0, 0.04, 0.28),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 14, 0.018, 8, false));
  for (const sx of sconceXs) {
    const sg = new THREE.Group();
    sg.position.set(sx, 3.92, -4.995);
    const plate = new THREE.Mesh(sconceBackGeo, matGold);
    plate.scale.set(1.0, 1.0, 0.28);
    const arm = new THREE.Mesh(sconceArmGeo, matGold);
    const bobeche = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.042, 0.032, 12)), matGold);
    bobeche.position.set(0, 0.04, 0.28);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff9e2,
      emissive: 0xffcf77,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      side: THREE.DoubleSide,
    }));
    const bulb = new THREE.Mesh(sconceShadeGeo, bulbMat);
    bulb.position.set(0, 0.05, 0.28);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.16, 0.30);
    halo.scale.set(1.15, 1.15, 1);
    sg.add(plate, arm, bobeche, bulb, halo);
    group.add(sg);
    wallLights.push({ bulbMat, haloMat, phase: sx * 0.6 });
  }

  // ==========================================================================
  // 阶段 3（高质量化）：4 套实时高频粒子系统
  // ==========================================================================

  // 3.1 暖阳窗光纤细浮尘粒子（仅 36 粒，严格收束在两扇拱窗光柱内，绝不遍屋白点！）
  const dustCount = 36;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    const winX = i % 2 === 0 ? -5.1 : 5.1;
    const bx = winX + (Math.random() - 0.5) * 2.4;
    const by = 1.2 + Math.random() * 3.6;
    const bz = -4.2 + Math.random() * 2.8;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustSeeds.push({ bx, by, bz, sp: 0.32 + Math.random() * 0.55, ph: Math.random() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff1c9,
    size: 0.065,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.2 音乐盒螺旋暖金琥珀音符粒子群（16 枚，NormalBlending + 实心琥珀金剪影，告别惨白棉球！）
  const noteTex = createNoteSpriteTexture(THREE, tracker);
  const noteCount = 16;
  const noteSprites = [];
  for (let i = 0; i < noteCount; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: noteTex,
      color: i % 3 === 2 ? 0xffe4a8 : 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(0.11 + (i % 4) * 0.016);
    group.add(sp);
    noteSprites.push({
      sp,
      mat: sm,
      phase: (i / noteCount) * Math.PI * 2,
      life: i / noteCount,
      radius: 0.24 + (i % 4) * 0.09,
      speed: 0.22 + (i % 4) * 0.038,
    });
  }

  // 3.3 魔力水珠纤细虹彩水雾晶屑粒子群（36 粒）
  const mistCount = 36;
  const mistPos = new Float32Array(mistCount * 3);
  const mistCols = new Float32Array(mistCount * 3);
  const mistSeeds = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < mistCount; i++) {
    const ang = (i / mistCount) * Math.PI * 2;
    const rad = 0.26 + Math.random() * 0.92;
    const h = 0.25 + Math.random() * 1.9;
    mistPos[i * 3] = Math.cos(ang) * rad;
    mistPos[i * 3 + 1] = h;
    mistPos[i * 3 + 2] = Math.sin(ang) * rad;
    tmpColor.setHex(rainbowHexes[i % rainbowHexes.length]);
    mistCols[i * 3] = tmpColor.r;
    mistCols[i * 3 + 1] = tmpColor.g;
    mistCols[i * 3 + 2] = tmpColor.b;
    mistSeeds.push({ ang, rad, h, sp: 0.6 + Math.random() * 1.1, ph: Math.random() * Math.PI * 2 });
  }
  const mistGeo = tracker.geo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('color', new THREE.BufferAttribute(mistCols, 3));
  const mistMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.11,
    vertexColors: true,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const magicMistPoints = new THREE.Points(mistGeo, mistMat);
  magicZone.add(magicMistPoints);

  // 3.4 温奶瓷壶袅袅升腾的柔和奶香蒸汽精灵（12 枚）
  const steamSprites = [];
  for (let i = 0; i < 12; i++) {
    const stm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xfff8ee,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(stm);
    sp.scale.setScalar(0.18 + (i % 3) * 0.05);
    teaTable.add(sp);
    steamSprites.push({
      sp,
      mat: stm,
      life: i / 12,
      ox: i % 2 === 0 ? 0.2 : 0.38,
      oz: i % 2 === 0 ? -0.24 : -0.15,
      phase: i * 1.1,
    });
  }

  // 3.5 交互爆发星尘/爱心粒子池（44 枚，供摇篮风铃、手札与大白兔共享爆发）
  const heartTex = createHeartStarTexture(THREE, tracker);
  const burstPool = [];
  for (let i = 0; i < 44; i++) {
    const bm = tracker.mat(new THREE.SpriteMaterial({
      map: heartTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(bm);
    sp.visible = false;
    group.add(sp);
    burstPool.push({ sp, mat: bm, vx: 0, vy: 0, vz: 0, age: 10, maxAge: 1, baseScale: 0.26 });
  }

  let burstCursor = 0;
  function spawnBurst(x, y, z, count, colors, { speed = 1.4, upward = 1.6, scale = 0.28, life = 1.5 } = {}) {
    for (let i = 0; i < count; i++) {
      const p = burstPool[burstCursor % burstPool.length];
      burstCursor++;
      const a = Math.random() * Math.PI * 2;
      const rSpd = (0.35 + Math.random() * 0.85) * speed;
      p.sp.position.set(x + (Math.random() - 0.5) * 0.45, y + (Math.random() - 0.5) * 0.25, z + (Math.random() - 0.5) * 0.45);
      p.vx = Math.cos(a) * rSpd;
      p.vy = upward * (0.55 + Math.random() * 0.75);
      p.vz = Math.sin(a) * rSpd;
      p.age = 0;
      p.maxAge = life * (0.75 + Math.random() * 0.5);
      p.baseScale = scale * (0.75 + Math.random() * 0.6);
      p.mat.color.setHex(colors[i % colors.length]);
      p.mat.opacity = 1;
      p.sp.visible = true;
    }
  }

  // ==========================================================================
  // 阶段 4（创意化）：出口传送门 + 5 个深度 3D 状态驱动微交互 + 彩蛋 NPC
  // ==========================================================================

  // 4.1 严格按基准注册出口
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      parlor: { x: -12.8, z: 0.4, spawnX: -10.8, spawnZ: 0.6, radius: 1.9, color: 0xfde68a },
      hallway: { x: 12.8, z: 0.4, spawnX: 10.8, spawnZ: 0.6, radius: 1.9, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [0.0, 0.85];
  animatedMarkers.push(...portalMarkers);

  // 4.2 五大微交互状态变量
  const state = {
    musicPlaying: true,
    musicEnergy: 0.85,
    waterStage: 1, // 0: 微澜, 1: 晶珠成形, 2: 七彩折射星环
    waterSmooth: 1.0,
    cradleAngle: 0,
    cradleVel: 0.08,
    mobileSpinVel: 0.45,
    chairAngle: 0,
    chairVel: 0,
    journalPageIdx: 0,
    pageTurnProg: 1.0,
    journalGlow: 0,
    rabbitHopTime: 99,
    blockShake: 0,
  };

  const journalEntries = [
    '《索菲亚夫人的育儿手札 · 其一》：「今晨窗纱透进蜜金晨光，怀里的希尔维亚不哭不闹，只睁着那双像极了冬日晴空的澄蓝眼睛，好奇地打量床顶的星月风铃。」',
    '《索菲亚夫人的育儿手札 · 其二》：「贝蒂踮着脚把最喜欢的干花书签悄悄放在摇篮边，又紧紧抱着大白兔小声许愿——愿刚降生的小妹妹永远不必背负沉重，平安长大。」',
    '《索菲亚夫人的育儿手札 · 其三》：「午后喂完温奶时，茶碗上竟然浮起了几颗亮晶晶的小水珠。小希尔维亚咯咯笑着伸出指尖去碰，那抹虹光映得整个育婴室像梦一样。」',
    '《索菲亚夫人的育儿手札 · 其四》：「公爵大人总说北境风雪漫长，但我只盼这间有暖阳、八音盒与柔软纱帐的小屋，能成为三个女儿一生回望时最温暖的港湾。」',
  ];

  // 为 5 个微交互放置金色交互光环
  const interDefs = [
    {
      id: 'music_box',
      label: '旋转黄铜星月音乐盒',
      prompt: '按 [E] 拨动黄铜星月音乐盒',
      x: 0.9,
      z: -1.2,
      radius: 1.95,
      onInteract(api) {
        state.musicPlaying = !state.musicPlaying;
        api.playSfx(state.musicPlaying ? 'chime' : 'wood');
        if (state.musicPlaying) {
          api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: 0.9, y: 2.0, z: -2.4 });
          spawnBurst(0.9, 1.5, -2.6, 14, [0xfde68a, 0xfff5c0, 0xbae6fd], { speed: 1.2, upward: 2.1, scale: 0.28, life: 1.7 });
          api.notify('拧紧黄铜发条，三层星月天体仪悠然旋起，澄澈的摇篮曲随金色音符光粒螺旋飘散。', 3800);
        } else {
          api.notify('轻轻按停黄铜发条，星月轨道缓缓定格，育婴室重归暖阳静谧。', 3000);
        }
      },
    },
    {
      id: 'water_drop_magic',
      label: '魔力初感·漂浮小水珠实验',
      prompt: '按 [E] 凝聚半空漂浮小水珠',
      x: 3.6,
      z: -0.5,
      radius: 2.05,
      onInteract(api) {
        state.waterStage = (state.waterStage + 1) % 3;
        if (state.waterStage === 1) {
          api.playSfx('water');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 3.6, y: 1.8, z: -1.8 });
          spawnBurst(3.6, 1.5, -1.8, 16, [0x93c5fd, 0xbae6fd, 0xe0f2fe], { speed: 1.3, upward: 1.5, scale: 0.25, life: 1.4 });
          api.notify('【凝聚阶段 II · 晶珠成形】水系魔力轻盈汇聚，六颗剔透小水珠悬空公转，地面泛起澄蓝波光！', 3800);
        } else if (state.waterStage === 2) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 6.2, x: 3.6, y: 2.1, z: -1.8 });
          spawnBurst(3.6, 1.65, -1.8, 22, rainbowHexes, { speed: 1.7, upward: 1.9, scale: 0.32, life: 1.8 });
          api.notify('【凝聚阶段 III · 七彩折射星环】双层棱镜水珠全数绽放！窗光穿透晶珠，在星云地毯上投出绚烂旋转的七彩虹光焦散！', 4400);
        } else {
          api.playSfx('water');
          spawnBurst(3.6, 1.45, -1.8, 12, [0xbae6fd, 0xffffff], { speed: 1.0, upward: 1.1, scale: 0.22, life: 1.2 });
          api.notify('【凝聚阶段 I · 静谧微澜】散去多余魔力，只留一滴澄净水珠在半空温柔呼吸。', 3200);
        }
      },
    },
    {
      id: 'cradle_chime',
      label: '轻摇蕾丝纱帐摇篮与星月风铃',
      prompt: '按 [E] 轻摇纱帐摇篮与星月风铃',
      x: -2.38,
      z: -1.3,
      radius: 2.05,
      onInteract(api) {
        const dir = state.cradleAngle >= 0 ? -1 : 1;
        state.cradleVel += dir * 0.62;
        state.mobileSpinVel = Math.min(5.2, state.mobileSpinVel + 2.8);
        api.playSfx('bell');
        api.playSfx('wind');
        api.triggerAtmospherePulse({ color: 0xfff1d0, intensity: 3.6, x: -2.38, y: 2.5, z: -2.75 });
        spawnBurst(-2.38, 2.45, -2.95, 16, [0xfef08a, 0xe0f2fe, 0xfbcfe8, 0xffffff], { speed: 1.1, upward: -0.35, scale: 0.26, life: 1.7 });
        api.notify('轻轻推动雪瓷摇篮，蕾丝纱帐如云浪轻拂，顶悬星月风铃叮当回旋，抖落一蓬细碎银金星尘。', 3800);
      },
    },
    {
      id: 'sophia_journal',
      label: '翻阅索菲亚夫人的育儿手札',
      prompt: '按 [E] 翻阅索菲亚夫人的育儿手札',
      x: -6.35,
      z: -1.15,
      radius: 2.05,
      onInteract(api) {
        const msg = journalEntries[state.journalPageIdx % journalEntries.length];
        state.journalPageIdx++;
        state.pageTurnProg = 0;
        state.journalGlow = 1.0;
        state.chairVel += 0.42;
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xffd79e, intensity: 3.8, x: -5.57, y: 1.55, z: -2.7 });
        spawnBurst(-5.57, 1.18, -2.85, 12, [0xfde68a, 0xfff5db, 0xfbcfe8], { speed: 0.9, upward: 1.4, scale: 0.22, life: 1.4 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'plush_rabbit',
      label: '轻拍毛绒大白兔与彩色积木',
      prompt: '按 [E] 轻拍毛绒大白兔与积木塔',
      x: 7.4,
      z: -0.9,
      radius: 2.05,
      onInteract(api) {
        state.rabbitHopTime = 0;
        state.blockShake = 1.0;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfbcfe8, intensity: 3.8, x: 7.4, y: 1.7, z: -2.2 });
        spawnBurst(7.05, 0.95, -2.25, 16, [0xf9a8d4, 0xfde68a, 0xffffff, 0x93c5fd], { speed: 1.2, upward: 1.8, scale: 0.26, life: 1.6 });
        api.notify('软绵绵的大白兔开心地晃起长耳朵蹦了蹦，旁边的彩色字母积木塔也跟着叮咚轻颤起来！', 3800);
      },
    },
  ];

  // 室内 5 处交互地标：远距彻底隐藏、玩家靠近柔显，永久隐藏悬浮八面体菱晶（出口传送门保留常显引导）
  const proximityInteractMarkers = [];
  const interactables = interDefs.map((def) => {
    const mk = H.createFloorMarker(tracker, { color: 0xfde68a, radius: 0.62, isPortal: false, opacity: 0 });
    mk.group.position.set(def.x, 0.018, def.z);
    let ringMesh = null;
    let ringUniformOpacity = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh || !child.geometry) return;
      if (child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        ringUniformOpacity = child.material.uniforms.uOpacity;
        ringUniformOpacity.value = 0;
        child.visible = false;
      }
    });
    group.add(mk.group);
    proximityInteractMarkers.push({ mk, x: def.x, z: def.z, ringMesh, ringUniformOpacity });
    return def;
  });

  // 温馨彩蛋 NPC：幼年贝阿特丽丝在右侧探索角陪伴（不遮挡出口与交互点）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '幼年贝阿特丽丝',
      x: 9.6,
      z: 0.85,
      facing: -1,
      height: 1.98,
      greeting: '哼哼，小希尔维亚今天也在盯着半空中亮晶晶的小水珠发呆吗？姐姐刚给你温好了蜂蜜牛奶，放心交给我这个大姐照顾，慢慢玩吧！',
    },
  ];

  // ==========================================================================
  // 实时主循环 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================

  const skyDawnTop = new THREE.Color(0x5b9ce6);
  const skyDawnMid = new THREE.Color(0xc8e4fc);
  const skyDawnHor = new THREE.Color(0xfff1dc);
  const skyDuskTop = new THREE.Color(0x3a3269);
  const skyDuskMid = new THREE.Color(0xc96b75);
  const skyDuskHor = new THREE.Color(0xffbe7d);
  const skyNightTop = new THREE.Color(0x09132c);
  const skyNightMid = new THREE.Color(0x162952);
  const skyNightHor = new THREE.Color(0x28406f);
  const workTop = new THREE.Color();
  const workMid = new THREE.Color();
  const workHor = new THREE.Color();

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt, 0.08);
    const sun = env.sunFactor ?? 1;
    const dusk = env.duskFactor ?? 0;
    const night = env.nightFactor ?? 0;
    const flash = env.lightningFlash ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;

    // 1. 传送门地面光环旋转 + 室内交互地标远距隐藏、靠近柔显
    for (const m of animatedMarkers) m.update(elapsed);
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    for (let i = 0; i < proximityInteractMarkers.length; i++) {
      const pm = proximityInteractMarkers[i];
      let targetOp = 0;
      if (hasPlayer) {
        const dist = Math.hypot(env.playerX - pm.x, env.playerZ - pm.z);
        if (dist < 1.80) {
          const t = Math.max(0, Math.min(1, (1.80 - dist) / 0.65));
          targetOp = t * t * (3 - 2 * t) * 0.24;
        }
      }
      if (targetOp > 0.004) {
        pm.mk.update(elapsed + i * 0.6);
        if (pm.ringMesh) pm.ringMesh.visible = true;
        if (pm.ringUniformOpacity) pm.ringUniformOpacity.value = targetOp;
      } else {
        if (pm.ringMesh) pm.ringMesh.visible = false;
        if (pm.ringUniformOpacity) pm.ringUniformOpacity.value = 0;
      }
    }

    // 2. 窗外花园天幕、摇曳雪松与室内体积晨光束昼夜天气联动
    workTop.copy(skyDawnTop).lerp(skyDuskTop, dusk * 0.85).lerp(skyNightTop, night * 0.92);
    workMid.copy(skyDawnMid).lerp(skyDuskMid, dusk * 0.85).lerp(skyNightMid, night * 0.92);
    workHor.copy(skyDawnHor).lerp(skyDuskHor, dusk * 0.85).lerp(skyNightHor, night * 0.92);
    if (fog > 0.05) {
      const fogTint = night > 0.5 ? 0x3b4d70 : 0xdde7f3;
      workMid.lerp(tmpColor.setHex(fogTint), fog * 0.45);
      workHor.lerp(tmpColor.setHex(fogTint), fog * 0.55);
    }
    extSkyMat.uniforms.uTopCol.value.copy(workTop);
    extSkyMat.uniforms.uMidCol.value.copy(workMid);
    extSkyMat.uniforms.uHorCol.value.copy(workHor);
    extSkyMat.uniforms.uNight.value = night;
    extSkyMat.uniforms.uFlash.value = flash;
    extSkyMat.uniforms.uTime.value = elapsed;

    for (const tr of extTrees) tr.update(elapsed, env);

    const shaftColor = dusk > 0.42 ? 0xffbe82 : night > 0.5 ? 0x89c4ff : 0xfff1cc;
    const shaftOp = Math.max(0.03, (0.045 + sun * 0.045 + dusk * 0.055 + night * 0.025 + flash * 0.12) * (1 - fog * 0.35));
    for (const sh of shafts) sh.setState(shaftColor, shaftOp, elapsed);

    for (const gm of windowGlassMats) {
      gm.emissive.setHex(dusk > 0.42 ? 0xffb370 : night > 0.5 ? 0x7cb9ff : 0xffeec9);
      gm.emissiveIntensity = 0.03 + sun * 0.04 + dusk * 0.06 + flash * 0.5;
    }

    // 窗纱随风柔和飘拂（稳保高于窗台顶面零穿插）
    for (const cs of curtainSheers) {
      cs.mesh.rotation.y = Math.sin(elapsed * (1.2 + wind * 1.8) + cs.phase) * (0.03 + wind * 0.08) * cs.side;
      cs.mesh.position.z = 0.20 + Math.sin(elapsed * 1.6 + cs.phase) * (0.012 + wind * 0.025);
    }

    // 3. 吊灯、壁灯与床头台灯昼夜暖光联动
    const lampBoost = 0.72 + dusk * 0.45 + night * 0.72 + fog * 0.2;
    mainChandelier.setBoost(lampBoost);
    mainChandelier.update(elapsed);
    for (const sc of sideChandeliers) {
      sc.setBoost(lampBoost * 0.9);
      sc.update(elapsed);
    }
    for (const wl of wallLights) {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.4 + wl.phase);
      wl.bulbMat.emissiveIntensity = (0.72 + dusk * 0.52 + night * 0.72) * fl;
      wl.haloMat.opacity = Math.min(0.68, (0.24 + dusk * 0.22 + night * 0.32) * fl);
    }
    lampShadeMat.emissiveIntensity = 0.36 + dusk * 0.32 + night * 0.48 + state.journalGlow * 0.32;
    sophiaLampLight.intensity = 0.78 + dusk * 0.56 + night * 0.82 + state.journalGlow * 0.55;

    // 4. 摇篮阻尼谐振摇晃 + 欧根纱垂褶波动 + 精细星月天鹅吊铃旋转微浮 + 椭圆油画按年龄实时换画
    const cradleAccel = -6.2 * state.cradleAngle - 1.35 * state.cradleVel + Math.sin(elapsed * 1.1) * 0.04;
    state.cradleVel += cradleAccel * clampDt;
    state.cradleAngle += state.cradleVel * clampDt;
    cradlePivot.rotation.z = state.cradleAngle;

    state.mobileSpinVel += (0.35 + wind * 0.45 - state.mobileSpinVel) * (1 - Math.exp(-clampDt * 0.9));
    mobileGroup.rotation.y += state.mobileSpinVel * clampDt;
    mobileGroup.rotation.z = Math.sin(elapsed * 2.2) * (0.025 + Math.abs(state.cradleAngle) * 0.5);
    for (let i = 0; i < mobileCharmMeta.length; i++) {
      const cm = mobileCharmMeta[i];
      cm.mesh.rotation.y = elapsed * cm.spinRate;
      cm.mesh.position.y = cm.baseY + Math.sin(elapsed * 2.05 + cm.phase) * 0.014;
      if (cm.isSwan) {
        cm.mesh.rotation.z = Math.sin(elapsed * 1.8 + cm.phase) * 0.085;
      }
    }
    laceVeilMat.uniforms.uTime.value = elapsed;
    laceVeilMat.uniforms.uSway.value = 0.14 + wind * 0.38 + Math.abs(state.cradleVel) * 1.4;
    cradleLight.intensity = 0.72 + night * 0.42 + Math.abs(state.cradleVel) * 0.5;

    // 4b. 后墙椭圆油画按年龄阶段（跨 3 岁 / 11 岁）实时切换一致肖像（零每帧分配）
    const curAge = (env && typeof env.age === 'number' && Number.isFinite(env.age))
      ? env.age
      : lastPortraitAgeRaw;
    const curBucket = getPortraitAgeBucket(curAge);
    const ageStepChanged = curBucket !== lastPortraitAgeBucket || Math.floor(curAge) !== Math.floor(lastPortraitAgeRaw);
    if (ageStepChanged || paintCanvasMat.map === fallbackCrestTex) {
      lastPortraitAgeRaw = curAge;
      lastPortraitAgeBucket = curBucket;
      const nextPortraitTex = resolveNurseryOvalPortraitTex(curAge);
      if (nextPortraitTex && nextPortraitTex !== paintCanvasMat.map) {
        paintCanvasMat.map = nextPortraitTex;
        paintCanvasMat.needsUpdate = true;
      }
    }

    // 5. 【创意亮点①】黄铜星月音乐盒 3D 星轨运转 + 螺旋升腾金色音符粒子
    const targetMusic = state.musicPlaying ? 1.0 : 0.0;
    state.musicEnergy += (targetMusic - state.musicEnergy) * (1 - Math.exp(-clampDt * 2.8));
    if (state.musicEnergy > 0.005) {
      orreryDriveGear.rotation.y += clampDt * 0.85 * state.musicEnergy;
      orreryBluedPinion.rotation.y -= clampDt * 1.35 * state.musicEnergy;
      orbitRing1.rotation.y += clampDt * 1.45 * state.musicEnergy;
      orbitRing2.rotation.y -= clampDt * 0.92 * state.musicEnergy;
      orbitRing3.rotation.y += clampDt * 0.58 * state.musicEnergy;
      orreryRoot.position.y = 0.48 + Math.sin(elapsed * 2.4) * 0.025 * state.musicEnergy;
      windKeyGroup.rotation.x -= clampDt * 1.8 * state.musicEnergy;
    }
    mbCoreMat.emissiveIntensity = 0.28 + state.musicEnergy * (1.05 + 0.20 * Math.sin(elapsed * 4.2));
    musicBoxLight.intensity = 0.22 + state.musicEnergy * (0.64 + 0.12 * Math.sin(elapsed * 4.2));

    for (const ns of noteSprites) {
      ns.life = (ns.life + clampDt * ns.speed * (0.25 + state.musicEnergy * 1.10)) % 1.0;
      const h = ns.life * 2.15;
      const a = ns.phase + ns.life * Math.PI * 3.0;
      const rad = ns.radius * (0.65 + ns.life * 0.85);
      ns.sp.position.set(0.9 + Math.cos(a) * rad, 1.20 + h, -2.6 + Math.sin(a) * rad);
      const fade = Math.sin(ns.life * Math.PI);
      ns.mat.opacity = fade * state.musicEnergy * 0.78;
    }

    // 6. 【创意亮点②】魔力初感·Fresnel 冰晶虹彩水滴集群、柔光丝带轨道与克制色散焦散
    state.waterSmooth += (state.waterStage - state.waterSmooth) * (1 - Math.exp(-clampDt * 3.4));
    const ws = state.waterSmooth; // 0 .. 2
    const stage1K = THREE.MathUtils.clamp(ws, 0, 1);
    const stage2K = THREE.MathUtils.clamp(ws - 1, 0, 1);

    dropletCluster.position.y = 1.28 + ws * 0.24 + Math.sin(elapsed * 2.1) * 0.09;
    const dropScale = 0.76 + stage1K * 0.24 + stage2K * 0.22;
    mainDrop.scale.setScalar(dropScale * (1 + 0.035 * Math.sin(elapsed * 4.0)));
    mainDrop.rotation.y = elapsed * 0.9;

    const dropPrismLevel = 0.35 + stage1K * 0.30 + stage2K * 0.35;
    const dropGlowLevel = 0.35 + ws * 0.28;
    for (let i = 0; i < fresnelDropMats.length; i++) {
      const u = fresnelDropMats[i].uniforms;
      u.uTime.value = elapsed;
      u.uPrism.value = dropPrismLevel;
      u.uGlow.value = dropGlowLevel;
    }
    mainDropHaloMat.opacity = 0.14 + ws * 0.10;
    mainDropHalo.scale.setScalar(0.92 + ws * 0.34);

    innerDropRing.scale.setScalar(Math.max(0.01, stage1K));
    innerDropRing.visible = stage1K > 0.04;
    innerDropRing.rotation.y = elapsed * (0.95 + stage2K * 0.65);
    innerArcMat.uniforms.uTime.value = elapsed;
    innerArcMat.uniforms.uOpacity.value = stage1K * 0.42;

    outerDropRing.scale.setScalar(Math.max(0.01, stage2K));
    outerDropRing.visible = stage2K > 0.04;
    outerDropRing.rotation.y = -elapsed * 0.78;
    outerDropRing.rotation.x = Math.sin(elapsed * 0.85) * 0.25;
    outerArcMat.uniforms.uTime.value = elapsed;
    outerArcMat.uniforms.uOpacity.value = stage2K * 0.44;

    causticMat.uniforms.uTime.value = elapsed;
    causticMat.uniforms.uPower.value = 0.10 + stage1K * 0.08 + stage2K * 0.04; // 严格 <= 0.22
    causticMat.uniforms.uPrism.value = 0.38 + stage1K * 0.28 + stage2K * 0.34;
    magicDropLight.intensity = 0.22 + stage1K * 0.14 + stage2K * 0.09; // 严格 <= 0.45
    magicDropLight.color.setHSL(0.56 + stage2K * 0.12 * Math.sin(elapsed * 1.4), 0.78, 0.70);

    // 魔力水雾晶屑粒子公转上升
    const mArr = mistGeo.attributes.position.array;
    const mSpd = 0.45 + ws * 0.85;
    for (let i = 0; i < mistCount; i++) {
      const s = mistSeeds[i];
      const a = s.ang + elapsed * s.sp * mSpd * 0.55;
      const r = s.rad * (0.52 + ws * 0.36);
      const y = ((s.h + elapsed * 0.32 * mSpd) % 2.4) + 0.18;
      mArr[i * 3] = Math.cos(a) * r;
      mArr[i * 3 + 1] = y;
      mArr[i * 3 + 2] = Math.sin(a) * r;
    }
    mistGeo.attributes.position.needsUpdate = true;
    mistMat.opacity = 0.14 + ws * 0.18;

    // 7. 索菲亚夫人育儿手札翻页与哺乳摇椅轻晃
    const chairAccel = -4.5 * state.chairAngle - 1.2 * state.chairVel + Math.sin(elapsed * 0.9) * 0.03;
    state.chairVel += chairAccel * clampDt;
    state.chairAngle += state.chairVel * clampDt;
    chairPivot.rotation.x = state.chairAngle;

    if (state.pageTurnProg < 1.0) {
      state.pageTurnProg = Math.min(1.0, state.pageTurnProg + clampDt * 1.85);
      const ease = state.pageTurnProg < 0.5
        ? 2 * state.pageTurnProg * state.pageTurnProg
        : 1 - Math.pow(-2 * state.pageTurnProg + 2, 2) / 2;
      turningLeafPivot.rotation.z = ease * Math.PI;
    } else {
      turningLeafPivot.rotation.z = 0.04 + Math.sin(elapsed * 1.8) * 0.025;
    }
    state.journalGlow = Math.max(0, state.journalGlow - clampDt * 0.85);
    jPageMat.emissiveIntensity = 0.12 + state.journalGlow * 0.65;

    // 8. 毛绒大白兔开心弹跳、长耳摇晃与积木塔童趣微颤
    if (state.rabbitHopTime < 1.2) {
      state.rabbitHopTime += clampDt;
      const t = state.rabbitHopTime;
      const hop = Math.abs(Math.sin(t * Math.PI * 2.5)) * Math.exp(-t * 2.0) * 0.42;
      rabbitGroup.position.y = 0.032 + hop;
      rHeadGroup.rotation.z = Math.sin(t * 14) * Math.exp(-t * 1.8) * 0.2;
      for (const e of rabbitEars) {
        e.pivot.rotation.z = e.baseZ + Math.sin(t * 18 + e.side) * Math.exp(-t * 1.6) * 0.34;
      }
    } else {
      rabbitGroup.position.y = 0.032;
      rHeadGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.035;
      for (const e of rabbitEars) {
        e.pivot.rotation.z = e.baseZ + Math.sin(elapsed * 1.8 + e.side) * 0.04;
      }
    }
    if (state.blockShake > 0.01) {
      state.blockShake = Math.max(0, state.blockShake - clampDt * 1.35);
      for (let i = 0; i < towerBlocks.length; i++) {
        const tb = towerBlocks[i];
        tb.mesh.position.y = tb.baseY + Math.abs(Math.sin(elapsed * 22 + i * 0.9)) * state.blockShake * 0.045;
        tb.mesh.rotation.y = tb.baseRy + Math.sin(elapsed * 19 + i) * state.blockShake * 0.12;
      }
    }
    // 9. 窗光纤细尘埃粒子浮沉与色温联动（严格保持轻盈克制）
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ds = dustSeeds[i];
      dArr[i * 3] = ds.bx + Math.sin(elapsed * ds.sp + ds.ph) * 0.24;
      dArr[i * 3 + 1] = ds.by + Math.cos(elapsed * ds.sp * 0.8 + ds.ph) * 0.20;
      dArr[i * 3 + 2] = ds.bz + Math.sin(elapsed * ds.sp * 0.6 - ds.ph) * 0.18;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.color.setHex(dusk > 0.42 ? 0xffcfa0 : night > 0.5 ? 0xb8dcff : 0xfff5d6);
    dustMat.opacity = 0.14 + sun * 0.12 + dusk * 0.08;

    // 10. 温奶白瓷壶暖雾蒸汽袅袅升腾
    for (const st of steamSprites) {
      st.life = (st.life + clampDt * 0.34) % 1.0;
      const y = 1.16 + st.life * 0.72;
      const driftX = Math.sin(elapsed * 1.6 + st.phase) * 0.05 * st.life;
      const driftZ = Math.cos(elapsed * 1.3 + st.phase) * 0.04 * st.life;
      st.sp.position.set(st.ox + driftX, y, st.oz + driftZ);
      st.sp.scale.setScalar(0.16 + st.life * 0.24);
      st.mat.opacity = Math.sin(st.life * Math.PI) * 0.28;
    }

    // 11. 交互爆发粒子池更新
    for (const p of burstPool) {
      if (!p.sp.visible) continue;
      p.age += clampDt;
      if (p.age >= p.maxAge) {
        p.sp.visible = false;
        continue;
      }
      const k = p.age / p.maxAge;
      p.sp.position.x += p.vx * clampDt;
      p.sp.position.y += p.vy * clampDt;
      p.sp.position.z += p.vz * clampDt;
      p.vy -= 0.75 * clampDt;
      p.vx *= 0.985;
      p.vz *= 0.985;
      p.mat.opacity = Math.sin(k * Math.PI);
      p.sp.scale.setScalar(p.baseScale * (0.7 + k * 0.6));
    }
  }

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
