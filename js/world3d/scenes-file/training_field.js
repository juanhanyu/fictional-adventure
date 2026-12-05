(function(global){
'use strict';
/**
 * training_field.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 场景：圣阿斯拉 · 结界演武训练场 (Ultra-Detailed HD-2D 3D Scene)
 *
 * 5 阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 * 创意亮点：
 *   1. 三击冰上切磋·动态霜阵展开（GLSL 六芒星霜阵铺展 + 3 座霜晶冰靶破土 + 银蓝冰棱斩与 3D 冰屑爆破）
 *   2. 风系移动靶魔导校准（黄铜齿轮拉杆 + 3 阶段 3D 魔导风轨穿梭 + 气流拖影与锁定准星）
 */

const SCENE_META = {
  id: 'training_field',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.2, dist: 15.6, fov: 37, lookY: 2.3, minX: -12, maxX: 12 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['三击冰上切磋·动态霜阵展开', '风系移动靶魔导校准'],
};

/* ============================================================================
 * 内部辅助：确定性伪随机 & 高精度专属 Canvas 纹理绘制工厂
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

function registerCanvasTex(THREE, tracker, canvas, {
  repeat = false,
  rx = 1,
  ry = 1,
  srgb = true,
} = {}) {
  const tex = new THREE.CanvasTexture(canvas);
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
  return tracker.tex(tex);
}

/** 细白演武沙地纹理（沙粒肌理、浅步辙与细微剑气划痕） */
function createArenaSandTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(202607);

  ctx.fillStyle = '#dfe5ee';
  ctx.fillRect(0, 0, sz, sz);

  // 微弱起伏沙波底纹
  for (let y = 0; y < sz; y += 6) {
    const lum = 224 + Math.sin(y * 0.08) * 7;
    ctx.fillStyle = `rgba(${lum}, ${lum + 4}, ${lum + 10}, 0.28)`;
    ctx.fillRect(0, y, sz, 4);
  }

  // 细砂颗粒点缀
  for (let i = 0; i < 4200; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const bright = rng() > 0.45;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 255, ${0.14 + rng() * 0.2})`
      : `rgba(148, 163, 184, ${0.12 + rng() * 0.16})`;
    ctx.fillRect(x, y, 1.5 + rng() * 2.2, 1.5 + rng() * 2.2);
  }

  // 演武留下的微弧剑痕与冰靴划迹
  ctx.strokeStyle = 'rgba(130, 152, 182, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    ctx.beginPath();
    ctx.arc(sx, sy, 28 + rng() * 64, rng() * Math.PI, rng() * Math.PI + 1.1);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 5, ry: 2.4 });
}

/** 霜雪石土外围地面纹理 */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(88421);

  ctx.fillStyle = '#c8d5e5';
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    if (rng() > 0.35) {
      g.addColorStop(0, 'rgba(244, 249, 255, 0.48)');
      g.addColorStop(1, 'rgba(244, 249, 255, 0)');
    } else {
      g.addColorStop(0, 'rgba(145, 164, 186, 0.34)');
      g.addColorStop(1, 'rgba(145, 164, 186, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 9, ry: 6 });
}

/** 皇家蓝白圣阿斯拉校旗纹理 */
function createAcademyBannerTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // 深邃皇家蓝渐变底色
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#132a63');
  bg.addColorStop(0.55, '#1d4ed8');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 银白双竖饰带
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(24, 0, 14, h);
  ctx.fillRect(w - 38, 0, 14, h);

  // 金色内框线
  ctx.strokeStyle = '#f5d07a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // 中央雪花星辰院徽
  const cx = w * 0.5;
  const cy = h * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
    ctx.stroke();
    // 分叉晶羽
    const mx = Math.cos(a) * 40;
    const my = Math.sin(a) * 40;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + Math.cos(a + 0.55) * 18, my + Math.sin(a + 0.55) * 18);
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + Math.cos(a - 0.55) * 18, my + Math.sin(a - 0.55) * 18);
    ctx.stroke();
    ctx.lineWidth = 6;
  }
  // 中心金蓝宝石星核
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // 下方金色横标与文字
  ctx.fillStyle = '#f5d07a';
  ctx.fillRect(46, h * 0.68, w - 92, 4);
  ctx.fillRect(58, h * 0.78, w - 116, 3);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('ST. ASRA', cx, h * 0.735);

  return registerCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 观礼看台蓝白遮阳帐幔条纹纹理 */
function createCanopyStripeTexture(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  const stripes = 8;
  const sw = sz / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1e40af' : '#eef5ff';
    ctx.fillRect(i * sw, 0, sw, sz);
  }
  // 底部金色流苏饰边
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, sz - 22, sz, 10);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, sz - 12, sz, 12);

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 3, ry: 1 });
}

/** 风系移动标靶同心环纹纹理 */
function createWindTargetTexture(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, sz, sz);
  const rings = [
    [122, '#0f172a'],
    [114, '#e0f2fe'],
    [94, '#0284c7'],
    [74, '#ecfeff'],
    [54, '#06b6d4'],
    [34, '#fef9c3'],
    [18, '#f59e0b'],
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 风纹十字刻度与风翼线条
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
    ctx.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 霜晶石柱悬浮魔导符文环纹理 */
function createRuneBandTexture(THREE, tracker) {
  const w = 512;
  const h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 8); ctx.lineTo(w, 8);
  ctx.moveTo(0, h - 8); ctx.lineTo(w, h - 8);
  ctx.stroke();

  // 抽象几何魔导符文字符列
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3.2;
  for (let x = 16; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x + 10, 32);
    ctx.lineTo(x, 48);
    ctx.lineTo(x - 10, 32);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 6, 32);
    ctx.lineTo(x + 6, 32);
    ctx.stroke();
  }
  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 2, ry: 1 });
}

/** 动态翻页「艾诺比试记录板」Canvas 绘制器 */
const RECORD_PAGES = [
  {
    header: '圣阿斯拉 · 冰系演武优胜榜',
    sub: '霜剑首席 · 艾诺学姐 42 连胜纪要',
    lines: [
      '01. 艾诺 · 冻华三叠斩    [完胜 · 0失误]',
      '02. 艾诺 · 零度镜界演武  [38秒终结]',
      '03. 艾诺 · 逆风六靶瞬封  [校准 S+]',
      '备注：切磋讲究收放自如，切忌贪功。',
    ],
    badge: '首席印鉴 · 冰晶徽记',
    toast: '【比试记录板 · 第1页】上面工整记录着艾诺学姐 42 连胜的演武战绩，木板边角还留着一道清冽的寒冰剑气划痕。',
  },
  {
    header: '新星演武评鉴 · 希尔维亚',
    sub: '三击碎冰切磋 · 特别批注页',
    lines: [
      '演武者：希尔维亚（维斯特利亚）',
      '凝霜速度：0.9 秒全域展开六芒星阵',
      '精准度评定：三击连破霜晶靶 [S+]',
      '艾诺批注：很优雅的冰控，已得精髓。',
    ],
    badge: '优等评鉴 · 霜花银印',
    toast: '【比试记录板 · 第2页】艾诺学姐用冰蓝墨水写着评语：“凝霜瞬发、三棱破靶、精准度 S+——很优雅的冰系掌控。”',
  },
  {
    header: '魔导风轨 · 移靶校准纪录',
    sub: '三阶疾风螺旋演练 · 最高校靶榜',
    lines: [
      '一阶 [静止巡检]：5/5 靶心全中',
      '二阶 [风轨穿梭]：平均锁定 0.62s',
      '三阶 [疾风螺旋]：首席保持 4.8s 清靶',
      '提示：扳动东侧黄铜拉杆可切换风轨！',
    ],
    badge: '风系魔导署 · 校准封章',
    toast: '【比试记录板 · 第3页】详录着右侧风系移动靶场的三阶校准纪录——据说三阶疾风螺旋模式连高年级生都会手忙脚乱。',
  },
];

function drawRecordBoardPage(canvas, pageIdx) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const data = RECORD_PAGES[pageIdx % RECORD_PAGES.length];

  // 复古羊皮纸底色
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f7efd8');
  g.addColorStop(1, '#e4d3ae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 皇家蓝双边框
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#b48a3c';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // 标题栏
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(36, 38, w - 72, 54);
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(data.header, w * 0.5, 65);

  // 副标题
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillText(data.sub, w * 0.5, 114);

  // 分隔线
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 134);
  ctx.lineTo(w - 48, 134);
  ctx.stroke();

  // 正文战报条目
  ctx.textAlign = 'left';
  ctx.font = '18px "Microsoft YaHei", sans-serif';
  data.lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 3 ? '#0369a1' : '#1e293b';
    ctx.fillText(line, 52, 168 + idx * 38);
  });

  // 底部页码与霜晶火漆印章
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(w - 94, h - 64, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
  ctx.fillText(`${data.badge}  ·  第 ${pageIdx + 1}/${RECORD_PAGES.length} 页`, 52, h - 58);

  // 标志性清冽冰痕斜划伤（贯穿右上角）
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w - 130, 22);
  ctx.lineTo(w - 22, 128);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w - 126, 25);
  ctx.lineTo(w - 25, 125);
  ctx.stroke();
}

/* ============================================================================
 * 专属 GLSL 着色器工厂（结界霜阵 / 迎风校旗 / 星辉光柱）
 * ============================================================================ */

/** GLSL 皇家蓝结界圆阵 & 动态六芒星霜阵着色器 */
function createFrostArenaShaderMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFrostProgress: { value: 0 },
      uFrostBurst: { value: 0 },
      uNight: { value: 0 },
      uDusk: { value: 0 },
      uRain: { value: 0 },
      uLightning: { value: 0 },
      uPlayerUv: { value: new THREE.Vector2(0.5, 0.5) },
      uResonance: { value: 0 },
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
      uniform float uFrostProgress;
      uniform float uFrostBurst;
      uniform float uNight;
      uniform float uDusk;
      uniform float uRain;
      uniform float uLightning;
      uniform vec2 uPlayerUv;
      uniform float uResonance;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float sdSegment(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h);
      }

      // 等边三角形线框距离场（用于合成精确六芒星霜阵）
      float triOutline(vec2 p, float rad, float rot) {
        float c = cos(rot), s = sin(rot);
        p = mat2(c, -s, s, c) * p;
        vec2 v0 = vec2(0.0, rad);
        vec2 v1 = vec2(rad * 0.8660254, -rad * 0.5);
        vec2 v2 = vec2(-rad * 0.8660254, -rad * 0.5);
        float d = min(sdSegment(p, v0, v1), min(sdSegment(p, v1, v2), sdSegment(p, v2, v0)));
        return d;
      }

      void main() {
        // 映射到标准圆形坐标 [-1, 1]（适配宽 22 x 深 9.4 的椭圆或圆形结界，令结界保持正圆比例）
        vec2 centered = (vUv - 0.5) * vec2(2.35, 1.0) * 2.0;
        float r = length(centered);
        float ang = atan(centered.y, centered.x);

        // 1. 常驻皇家蓝演武结界圆环与刻度线
        float outerRing = smoothstep(0.028, 0.005, abs(r - 0.92));
        float midRing = smoothstep(0.022, 0.004, abs(r - 0.76));
        float innerRing = smoothstep(0.018, 0.004, abs(r - 0.44));
        float tickWave = pow(max(0.0, cos(ang * 24.0 + uTime * 0.18)), 10.0);
        float tickBand = tickWave * smoothstep(0.75, 0.78, r) * smoothstep(0.92, 0.89, r);

        float runeWave = pow(max(0.0, sin(ang * 12.0 - uTime * 0.35)), 6.0);
        float runeRing = runeWave * smoothstep(0.45, 0.49, r) * smoothstep(0.73, 0.69, r) * 0.55;

        float baseGlyph = clamp(outerRing + midRing * 0.85 + innerRing * 0.9 + tickBand * 0.85 + runeRing, 0.0, 1.0);
        float pulse = 0.72 + 0.28 * sin(uTime * 1.9 - r * 5.0);
        float envBoost = 1.0 + uNight * 0.85 + uDusk * 0.35 + uResonance * 1.25 + uLightning * 1.1;

        vec3 royalBlue = mix(vec3(0.18, 0.46, 0.96), vec3(0.45, 0.82, 1.0), 0.35 + 0.35 * pulse);
        vec3 color = royalBlue * baseGlyph * (0.78 * envBoost);
        float alpha = baseGlyph * (0.44 + uNight * 0.26 + uResonance * 0.28);

        // 2. 创意亮点①：动态六芒星寒冰霜阵铺展（uFrostProgress 0 -> 1）
        if (uFrostProgress > 0.005) {
          float maxRad = 2.38;
          float front = uFrostProgress * maxRad;
          // 边缘带冰晶分叉锯齿
          float crystalNoise = sin(ang * 12.0 + r * 8.0) * 0.06 + cos(ang * 6.0 - uTime * 1.4) * 0.04;
          float frostMask = smoothstep(front + 0.12, front - 0.08, r + crystalNoise);
          float edgeGlow = smoothstep(0.14, 0.0, abs(r + crystalNoise - front)) * smoothstep(0.02, 0.15, uFrostProgress);

          // 透亮冰面底泽 + 六角晶格反光
          float hexPat = abs(sin(centered.x * 9.0 + centered.y * 5.2)) * abs(cos(centered.x * 4.5 - centered.y * 8.5));
          float sheen = pow(max(0.0, sin(centered.x * 2.2 - centered.y * 1.8 + uTime * 0.7)), 4.0);
          float wetRef = 0.32 + uRain * 0.42 + uNight * 0.22 + uLightning * 0.65;
          vec3 iceSurface = mix(vec3(0.48, 0.80, 0.98), vec3(0.90, 0.98, 1.0), 0.35 + hexPat * 0.45 + sheen * wetRef);

          // 双等边三角形旋转合成六芒星霜阵
          float rotA = uTime * 0.14;
          float dTri1 = triOutline(centered, 0.86, rotA);
          float dTri2 = triOutline(centered, 0.86, rotA + 1.0471975);
          float hexagram = smoothstep(0.028, 0.005, min(dTri1, dTri2));

          // 6 条辐射雪花冰棱轴
          float spokes = smoothstep(0.018, 0.003, abs(sin((ang - rotA) * 3.0)) * r) * smoothstep(1.65, 0.12, r);
          float outerHexRing = smoothstep(0.026, 0.004, abs(r - 1.38));

          // 全破华彩绽放雪花光波
          float burstWave = 0.0;
          if (uFrostBurst > 0.01) {
            float br = (1.0 - uFrostBurst) * 2.3;
            burstWave = smoothstep(0.22, 0.0, abs(r - br)) * uFrostBurst * (0.7 + 0.3 * cos(ang * 12.0));
          }

          vec3 frostCol = iceSurface * 0.58
            + vec3(0.75, 0.95, 1.0) * (hexagram * 1.15 + spokes * 0.55 + outerHexRing * 0.8)
            + vec3(0.88, 0.99, 1.0) * (edgeGlow * 1.35 + burstWave * 1.6);

          float frostAlpha = frostMask * (0.34 + hexPat * 0.16 + uRain * 0.14)
            + frostMask * clamp(hexagram * 0.65 + spokes * 0.3 + outerHexRing * 0.45, 0.0, 0.72)
            + edgeGlow * 0.75
            + burstWave * 0.85;

          // 砂场边缘柔和羽化，确保不硬切石砌界沿
          float rectFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                         * smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          color = mix(color, frostCol, clamp(frostMask * 0.82 + edgeGlow, 0.0, 1.0));
          alpha = max(alpha, frostAlpha * rectFade);
        }

        // 3. 玩家足下魔纹 / 冰面动态涟漪感应
        vec2 pDiff = (vUv - uPlayerUv) * vec2(2.35, 1.0);
        float pDist = length(pDiff);
        float footRipple = smoothstep(0.032, 0.004, abs(pDist - (0.08 + fract(uTime * 0.65) * 0.16)))
                         * (1.0 - fract(uTime * 0.65))
                         * smoothstep(0.28, 0.04, pDist);
        float footAura = exp(-pDist * pDist * 45.0) * (0.28 + uFrostProgress * 0.45);
        color += vec3(0.68, 0.93, 1.0) * (footRipple * 0.9 + footAura);
        alpha = clamp(alpha + footRipple * 0.42 + footAura * 0.32, 0.0, 0.94);

        // 雨天结界湿面微光
        if (uRain > 0.05) {
          float sparkle = pow(max(0.0, sin(vWorldPos.x * 7.5 + uTime * 2.8) * cos(vWorldPos.z * 7.5 - uTime * 2.1)), 8.0);
          color += vec3(0.75, 0.88, 1.0) * sparkle * uRain * 0.35;
        }

        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  }));
}

/** GLSL 迎风波浪飘动校旗着色器 */
function createWavingFlagMaterial(THREE, tracker, flagTex) {
  return tracker.mat(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: flagTex },
      uTime: { value: 0 },
      uWind: { value: 0.45 },
      uPhase: { value: 0 },
      uTint: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      uniform float uPhase;
      varying vec2 vUv;
      varying float vFold;
      void main() {
        vUv = uv;
        vec3 p = position;
        // 顶部固定于横杆（uv.y = 1），越往下飘幅越大；同时横向也带轻微斜风折皱
        float hang = 1.0 - uv.y;
        float amp = (0.11 + uWind * 0.28) * hang * hang;
        float freq = 3.2 + uWind * 3.8;
        float w1 = sin(hang * 5.8 - uTime * freq + uPhase + uv.x * 2.2);
        float w2 = cos(hang * 9.2 - uTime * (freq * 1.45) + uPhase * 1.7) * 0.35;
        p.z += (w1 + w2) * amp;
        p.x += sin(hang * 3.2 - uTime * (freq * 0.7) + uPhase) * amp * 0.42 + uWind * 0.32 * hang * hang;
        vFold = (w1 + w2) * hang;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      varying vec2 vUv;
      varying float vFold;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // 丝绸布料随波峰波谷明暗变化
        float shade = 0.84 + vFold * 0.24;
        vec3 col = tex.rgb * uTint * shade;
        gl_FragColor = vec4(col, tex.a);
      }
    `,
  }));
}

/** GLSL 霜晶石柱星辉上升光柱着色器 */
function createPillarBeamMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.14 },
      uColor: { value: new THREE.Color(0x60a5fa) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = -mv.xyz;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        float fres = pow(abs(dot(normalize(vNorm), normalize(vView))), 1.5);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float stream = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 5.2 + vUv.x * 12.566);
        float a = fres * vFade * stream * uIntensity;
        gl_FragColor = vec4(uColor * (1.0 + stream * 0.35), a);
      }
    `,
  }));
}

/* ============================================================================
 * 场景主构建入口
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // --------------------------------------------------------------------------
  // 安全 PBR 法线/粗糙度通道解析器 & 共享高精度材质
  // --------------------------------------------------------------------------
  function cloneRepeatTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex) return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }
  function resolveNormalTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }
  function resolveRoughTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  function createBeveledBoxGeo(w, h, d, bevel = 0.045) {
    const b = Math.min(bevel, Math.min(w, h, d) * 0.28);
    const iw = Math.max(0.04, w - b * 2);
    const ih = Math.max(0.04, h - b * 2);
    const id = Math.max(0.04, d - b * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-iw * 0.5, -ih * 0.5);
    sh.lineTo(iw * 0.5, -ih * 0.5);
    sh.lineTo(iw * 0.5, ih * 0.5);
    sh.lineTo(-iw * 0.5, ih * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: id,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.center();
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createStoneBalusterGeo() {
    // 古典瓶式石栏杆立柱（LatheGeometry，高度 0.78m）
    const pts = [
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.085, 0.08),
      new THREE.Vector2(0.055, 0.14),
      new THREE.Vector2(0.095, 0.28),
      new THREE.Vector2(0.082, 0.42),
      new THREE.Vector2(0.048, 0.54),
      new THREE.Vector2(0.068, 0.64),
      new THREE.Vector2(0.088, 0.72),
      new THREE.Vector2(0.088, 0.78),
    ];
    const g = new THREE.LatheGeometry(pts, 10);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createStoneFinialGeo(scale = 1.0) {
    const pts = [
      new THREE.Vector2(0.18 * scale, 0.0),
      new THREE.Vector2(0.19 * scale, 0.05 * scale),
      new THREE.Vector2(0.11 * scale, 0.13 * scale),
      new THREE.Vector2(0.18 * scale, 0.25 * scale),
      new THREE.Vector2(0.16 * scale, 0.36 * scale),
      new THREE.Vector2(0.09 * scale, 0.46 * scale),
      new THREE.Vector2(0.015 * scale, 0.54 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createGothicPointedArchGeo(span, springH, apexH, frameW, depth) {
    // 倒角哥特尖拱石框（ExtrudeGeometry，原点于地面中央）
    const ih = Math.max(0.4, span * 0.5);
    const oh = ih + frameW;
    const outerApex = Math.max(springH + 0.55, apexH);
    const innerApex = Math.max(springH + 0.32, outerApex - frameW * 1.15);
    const oRise = outerApex - springH;
    const iRise = innerApex - springH;

    const sh = new THREE.Shape();
    sh.moveTo(-oh, 0);
    sh.lineTo(-oh, springH);
    sh.quadraticCurveTo(-oh, springH + oRise * 0.62, 0, outerApex);
    sh.quadraticCurveTo(oh, springH + oRise * 0.62, oh, springH);
    sh.lineTo(oh, 0);
    sh.lineTo(ih, 0);
    sh.lineTo(ih, springH);
    sh.quadraticCurveTo(ih, springH + iRise * 0.62, 0, innerApex);
    sh.quadraticCurveTo(-ih, springH + iRise * 0.62, -ih, springH);
    sh.lineTo(-ih, 0);
    sh.closePath();

    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.12, depth - 0.08),
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -(depth - 0.08) * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createCurvedGothicSpireGeo(baseR, height, radialSegs = 8) {
    // 优雅八棱微内收哥特石板尖顶（取代死板四棱圆锥！）
    const pts = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const flare = t < 0.14 ? (1.08 - t * 0.6) : 1.0;
      const r = Math.max(0.02, baseR * Math.pow(1 - t, 1.18) * flare);
      pts.push(new THREE.Vector2(r, t * height));
    }
    const g = new THREE.LatheGeometry(pts, radialSegs);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createAlpineMountainRange(width, depth, maxH, seed, rockHex, snowHex) {
    // 多频 FBM 平滑阿尔卑斯雪岭远山（彻底消灭低模圆锥远山！）
    const segX = 88;
    const segZ = 14;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const rockCol = new THREE.Color(rockHex);
    const snowCol = new THREE.Color(snowHex);
    const ridgeCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = (x / (width * 0.5)); // -1..1
      const nz = (z + depth * 0.5) / depth; // 0(rear)..1(front)
      // 前后柔和落脚（避免边缘硬切）
      const envZ = Math.sin(Math.max(0, Math.min(1, nz)) * Math.PI);
      const envX = 1.0 - Math.pow(Math.max(0, Math.abs(nx) - 0.72) / 0.28, 2.0) * 0.7;
      // 多重自然山脊起伏 + 冰川鞍部
      const w1 = Math.sin(x * 0.055 + seed) * 0.42 + 0.58;
      const w2 = Math.cos(x * 0.115 - seed * 1.3 + z * 0.09) * 0.28 + 0.34;
      const w3 = Math.sin(x * 0.23 + z * 0.18 + seed * 2.1) * 0.12;
      const ridge = Math.pow(Math.max(0.05, w1 * 0.62 + w2 * 0.38 + w3), 1.25);
      // 中央钟塔身后略微舒展形成雪山垭口，衬托哥特钟塔剪影
      const saddle = 1.0 - 0.22 * Math.exp(-Math.pow((x + 4.0) * 0.07, 2));
      const h = Math.max(0, maxH * ridge * Math.pow(Math.max(0, envZ), 0.75) * Math.max(0.15, envX) * saddle);
      pos.setY(i, h);

      const snowMask = THREE.MathUtils.smoothstep(h / Math.max(1, maxH), 0.36, 0.74);
      ridgeCol.copy(rockCol).lerp(snowCol, snowMask);
      colors[i * 3] = ridgeCol.r;
      colors[i * 3 + 1] = ridgeCol.g;
      colors[i * 3 + 2] = ridgeCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const sandTex = createArenaSandTexture(THREE, tracker);
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const bannerTex = createAcademyBannerTexture(THREE, tracker);
  const canopyTex = createCanopyStripeTexture(THREE, tracker);
  const targetTex = createWindTargetTexture(THREE, tracker);
  const runeBandTex = createRuneBandTexture(THREE, tracker);
  const cobblePack = worldTex.wetCobble();
  const stonePorcelainTex = worldTex.stoneWall('porcelain');
  const stoneDarkTex = worldTex.stoneWall('dark');
  const woodWarmPack = worldTex.woodPlanks('warm');
  const woodDarkPack = worldTex.woodPlanks('dark');
  const woodWarmTex = woodWarmPack?.map || null;
  const woodDarkTex = woodDarkPack?.map || null;
  const slateTex = worldTex.slateRoof('#2c3a52');

  const ashlarNorm = resolveNormalTex(stonePorcelainTex, 'ashlar', 2, 2);
  const ashlarRough = resolveRoughTex(stonePorcelainTex, 'ashlar', 2, 2);
  const darkStoneNorm = resolveNormalTex(stoneDarkTex, 'ashlar', 2, 2);
  const darkStoneRough = resolveRoughTex(stoneDarkTex, 'ashlar', 2, 2);
  const marbleNorm = resolveNormalTex(null, 'marble', 2, 2);
  const marbleRough = resolveRoughTex(null, 'marble', 2, 2);
  const cobbleNorm = resolveNormalTex(cobblePack?.map, 'cobble', 3, 2);
  const ironNorm = resolveNormalTex(null, 'iron', 2, 2);
  const ironRough = resolveRoughTex(null, 'iron', 2, 2);
  const oakNorm = resolveNormalTex(woodWarmTex, 'walnut', 2, 1);
  const oakRough = resolveRoughTex(woodWarmTex, 'walnut', 2, 1);
  const slateNorm = resolveNormalTex(slateTex, 'ashlar', 3, 2);

  const matPorcelainStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe1eaf6,
    map: stonePorcelainTex,
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.68,
    metalness: 0.06,
  }));
  const matCarvedMarble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f6fd,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.46,
    metalness: 0.08,
  }));
  const matCurbStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    map: stoneDarkTex,
    ...(darkStoneNorm ? { normalMap: darkStoneNorm, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    ...(darkStoneRough ? { roughnessMap: darkStoneRough } : {}),
    roughness: 0.72,
    metalness: 0.1,
  }));
  const matCobble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    map: cobblePack?.map || null,
    roughnessMap: cobblePack?.roughnessMap || resolveRoughTex(null, 'cobble', 3, 2),
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.74,
    metalness: 0.08,
  }));
  const matSnowCap = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
    roughness: 0.58,
    metalness: 0.04,
  }));
  const matBrass = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.28,
    metalness: 0.86,
  }));
  const matIron = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222938,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.42,
    metalness: 0.84,
  }));
  const matOak = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5335,
    map: woodWarmTex,
    ...(oakNorm ? { normalMap: oakNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(oakRough ? { roughnessMap: oakRough } : {}),
    roughness: 0.76,
  }));
  const matDarkWood = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3120,
    map: woodDarkTex,
    ...(oakNorm ? { normalMap: oakNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    roughness: 0.8,
  }));
  const matSlate = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d68,
    map: slateTex,
    ...(slateNorm ? { normalMap: slateNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    roughness: 0.62,
    metalness: 0.15,
  }));

  // ==========================================================================
  // 阶段 1【精制】：地貌基底、演武白砂场、青灰石砌界沿、4 条连通引道与出口建筑
  // ==========================================================================
  // 1.1 广袤雪景学院基底
  const outerGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(86, 62)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      map: snowGroundTex,
      roughness: 0.84,
      metalness: 0.04,
    }))
  );
  outerGround.rotation.x = -Math.PI * 0.5;
  outerGround.position.set(0, -0.06, -6);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 1.2 中央细白演武沙场（宽 28 x 深 10.6）
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    map: sandTex,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const sandField = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.0, 0.08, 10.6)), sandMat);
  sandField.position.set(0, -0.02, -0.4);
  sandField.receiveShadow = true;
  group.add(sandField);

  // 1.3 古典倒角青灰石砌界沿（留出四向进出口豁口，配石雕收口与球饰墩头）
  const addCurb = (x, z, w, d, h = 0.26) => {
    const m = new THREE.Mesh(createBeveledBoxGeo(w, h, d, 0.038), matCurbStone);
    m.position.set(x, h * 0.5 - 0.02, z);
    m.receiveShadow = true;
    m.castShadow = true;
    const cap = new THREE.Mesh(createBeveledBoxGeo(w + 0.08, 0.08, d + 0.08, 0.024), matCarvedMarble);
    cap.position.set(x, h + 0.01, z);
    cap.receiveShadow = true;
    group.add(m, cap);
  };
  // 后缘界沿（中央留演武晶碑通道）
  addCurb(-8.6, -5.85, 11.2, 0.52, 0.30);
  addCurb(8.6, -5.85, 11.2, 0.52, 0.30);
  // 前缘界沿
  addCurb(0, 5.05, 28.4, 0.52, 0.28);
  // 左右侧界沿（留出通向宿舍、食堂、纪念林的入口通道）
  addCurb(-14.2, -4.1, 0.52, 3.6, 0.28);
  addCurb(-14.2, 3.85, 0.52, 2.5, 0.28);
  addCurb(14.2, -3.5, 0.52, 4.7, 0.28);
  addCurb(14.2, 3.3, 0.52, 3.6, 0.28);

  // 界沿雕刻石墩 + 古典石雕顶冠（消灭棱锥帽！）
  const stoneFinialGeo = createStoneFinialGeo(1.0);
  const cornerPierBaseGeo = createBeveledBoxGeo(0.84, 0.22, 0.84, 0.035);
  const cornerPierShaftGeo = createBeveledBoxGeo(0.70, 0.72, 0.70, 0.038);
  const cornerPierCapGeo = createBeveledBoxGeo(0.86, 0.14, 0.86, 0.03);
  const cornerPosts = [
    [-14.2, -5.85], [14.2, -5.85], [-14.2, 5.05], [14.2, 5.05],
    [-3.0, -5.85], [3.0, -5.85],
  ];
  cornerPosts.forEach(([px, pz]) => {
    const pBase = new THREE.Mesh(cornerPierBaseGeo, matCurbStone);
    pBase.position.set(px, 0.11, pz);
    const post = new THREE.Mesh(cornerPierShaftGeo, matPorcelainStone);
    post.position.set(px, 0.54, pz);
    post.castShadow = true;
    const pCap = new THREE.Mesh(cornerPierCapGeo, matCarvedMarble);
    pCap.position.set(px, 0.96, pz);
    const finial = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
    finial.position.set(px, 1.02, pz);
    group.add(pBase, post, pCap, finial);
  });

  // 1.4 连通四个出口的青石引道
  const addCobblePath = (x, z, w, d) => {
    const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.06, d)), matCobble);
    p.position.set(x, -0.02, z);
    p.receiveShadow = true;
    group.add(p);
  };
  addCobblePath(-16.8, -1.4, 5.8, 2.2); // 宿舍回廊道
  addCobblePath(-16.8, 1.5, 5.8, 2.2);  // 食堂东门道
  addCobblePath(16.8, 0.2, 6.2, 2.6);   // 纪念林林荫石道
  addCobblePath(0.0, -4.4, 5.4, 3.2);   // 演武晶碑正道

  // 1.5 GLSL 地面巨大「皇家蓝魔法结界圆阵 & 动态六芒星霜阵」
  const frostArenaMat = createFrostArenaShaderMaterial(THREE, tracker);
  const frostArenaPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(25.2, 9.8, 1, 1)), frostArenaMat);
  frostArenaPlane.rotation.x = -Math.PI * 0.5;
  frostArenaPlane.position.set(0, 0.032, -0.35);
  group.add(frostArenaPlane);

  // 1.6 出口哥特建筑化地标（倒角尖拱门楼：左后宿舍石拱廊 / 左前食堂东门 / 右侧纪念林石拱阶梯）
  function buildArchwayGate(x, z, rotY, {
    width = 2.6,
    height = 3.8,
    accentColor = 0x60a5fa,
    roof = false,
    signText = '',
  } = {}) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // 倒角哥特尖拱主门框 + 簇柱基座
    const archGeo = createGothicPointedArchGeo(width, height - 0.55, height + width * 0.42, 0.52, 0.78);
    const archMesh = new THREE.Mesh(archGeo, matPorcelainStone);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);

    [-1, 1].forEach((side) => {
      const px = side * (width * 0.5 + 0.26);
      const pl = new THREE.Mesh(createBeveledBoxGeo(0.76, 0.36, 0.96, 0.04), matCurbStone);
      pl.position.set(px, 0.18, 0);
      const cap = new THREE.Mesh(createBeveledBoxGeo(0.74, 0.18, 0.92, 0.03), matCarvedMarble);
      cap.position.set(px, height - 0.52, 0);
      const pin = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
      pin.position.set(px, height + width * 0.42 + 0.14, 0);
      pin.scale.setScalar(0.82);
      g.add(pl, cap, pin);
    });

    const lintel = new THREE.Mesh(createBeveledBoxGeo(width + 1.35, 0.32, 0.96, 0.045), matCurbStone);
    lintel.position.set(0, height + width * 0.42 + 0.04, 0);
    g.add(lintel);

    if (roof) {
      const rMesh = new THREE.Mesh(createCurvedGothicSpireGeo(width * 0.68, 1.38, 8), matSlate);
      rMesh.position.set(0, height + width * 0.42 + 0.18, 0);
      g.add(rMesh);
    }

    // 拱心魔晶徽石与门廊提灯光晕
    const gemMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 1.8,
      roughness: 0.15,
    }));
    const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), gemMat);
    keystone.position.set(0, height + width * 0.45, 0.46);
    g.add(keystone);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: accentColor,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, height + width * 0.45, 0.52);
    halo.scale.set(2.0, 2.0, 1);
    g.add(halo);

    if (signText) {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 64;
      const sctx = sc.getContext('2d');
      sctx.fillStyle = '#24304a';
      sctx.fillRect(0, 0, 256, 64);
      sctx.strokeStyle = '#e5c16b';
      sctx.lineWidth = 4;
      sctx.strokeRect(5, 5, 246, 54);
      sctx.fillStyle = '#f8fafc';
      sctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText(signText, 128, 33);
      const sTex = registerCanvasTex(THREE, tracker, sc, { repeat: false });
      const sign = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(1.75, 0.44)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.55 }))
      );
      sign.position.set(0, height + 0.12, 0.42);
      g.add(sign);
    }

    group.add(g);
    return { group: g, gemMat, haloMat };
  }

  const gateHalos = [
    buildArchwayGate(-18.4, -1.4, Math.PI * 0.5, {
      width: 2.3, height: 3.7, accentColor: 0x93c5fd, roof: false, signText: '东区宿舍回廊',
    }),
    buildArchwayGate(-18.4, 1.5, Math.PI * 0.5, {
      width: 2.3, height: 3.4, accentColor: 0xfbbf24, roof: true, signText: '学院食堂东门',
    }),
    buildArchwayGate(18.5, 0.2, -Math.PI * 0.5, {
      width: 2.7, height: 3.9, accentColor: 0x6ee7b7, roof: false, signText: '毕业生纪念林道',
    }),
  ];

  // 右侧通往纪念林的三级青石踏阶
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.14 * (i + 1), 2.8)), matPorcelainStone);
    step.position.set(17.9 + i * 0.72, 0.07 * (i + 1) - 0.02, 0.2);
    step.receiveShadow = true;
    group.add(step);
  }

  // 1.7 八方魔导结界雕花石方尖碑（倒角八角基座 + 收分槽纹方尖碑身 + 三层浮雕环箍 + 晶体顶冠）
  const pillarCoords = [
    { x: -12.0, z: -3.6, h: 5.5, phase: 0.0 },
    { x: -5.5, z: -5.4, h: 6.2, phase: 0.8 },
    { x: 5.5, z: -5.4, h: 6.2, phase: 1.6 },
    { x: 12.0, z: -3.6, h: 5.5, phase: 2.4 },
    { x: -10.2, z: -7.2, h: 6.7, phase: 3.2 },
    { x: 10.2, z: -7.2, h: 6.7, phase: 4.0 },
    // 前侧外翼一对（位于步行界沿之外，完整闭合八方魔导结界阵列且零挡中央视线）
    { x: -13.6, z: 4.75, h: 4.6, phase: 4.8 },
    { x: 13.6, z: 4.75, h: 4.6, phase: 5.6 },
  ];

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: runeBandTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obeliskRuneLineMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 复用的雕花方尖碑基座与浮雕件几何体
  const obBase1Geo = createBeveledBoxGeo(1.78, 0.34, 1.78, 0.055);
  const obBase2Geo = createBeveledBoxGeo(1.42, 0.44, 1.42, 0.05);
  const obBase3Geo = createBeveledBoxGeo(1.12, 0.28, 1.12, 0.04);
  const obButtressGeo = createBeveledBoxGeo(0.24, 0.62, 0.38, 0.032);
  const obCollarBossGeo = createBeveledBoxGeo(0.14, 0.14, 0.10, 0.02);
  const obCrownCapGeo = createBeveledBoxGeo(1.26, 0.18, 1.26, 0.04);
  const obPyramidionGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.42, 0.56, 4));
  obPyramidionGeo.rotateY(Math.PI * 0.25);

  const frostPillars = [];
  pillarCoords.forEach((pc) => {
    const pg = new THREE.Group();
    pg.position.set(pc.x, 0, pc.z);

    // 1) 三阶倒角方尖碑石坛基座 + 四隅斜撑雕花扶壁
    const base1 = new THREE.Mesh(obBase1Geo, matCurbStone);
    base1.position.y = 0.17;
    base1.castShadow = true;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(obBase2Geo, matPorcelainStone);
    base2.position.y = 0.56;
    base2.castShadow = true;
    const base3 = new THREE.Mesh(obBase3Geo, matCarvedMarble);
    base3.position.y = 0.92;
    pg.add(base1, base2, base3);

    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const but = new THREE.Mesh(obButtressGeo, matCurbStone);
      but.position.set(Math.cos(a) * 0.72, 0.52, Math.sin(a) * 0.72);
      but.rotation.y = -a + Math.PI * 0.5;
      pg.add(but);
    }

    // 2) 收分切角雕花石方尖碑身（四面扁平切角八棱收分体 + 四面发光魔导铭槽）
    const shaftH = pc.h - 1.55;
    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.54, shaftH, 8)),
      matPorcelainStone
    );
    shaft.rotation.y = Math.PI / 8;
    shaft.position.y = 1.04 + shaftH * 0.5;
    shaft.castShadow = true;
    pg.add(shaft);

    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const rMid = 0.415;
      const flute = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.11, shaftH * 0.86, 0.06)),
        matCurbStone
      );
      flute.position.set(Math.cos(a) * rMid, 1.04 + shaftH * 0.5, Math.sin(a) * rMid);
      flute.rotation.y = -a + Math.PI * 0.5;
      const runeStrip = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.036, shaftH * 0.76, 0.025)),
        obeliskRuneLineMat
      );
      runeStrip.position.set(Math.cos(a) * (rMid + 0.035), 1.04 + shaftH * 0.5, Math.sin(a) * (rMid + 0.035));
      runeStrip.rotation.y = -a + Math.PI * 0.5;
      pg.add(flute, runeStrip);
    }

    // 3) 三道雕花浮雕环箍（下 / 中 / 上三段黄铜双线箍 + 石雕浮雕凸饰铆钉）
    const collarT = [0.16, 0.50, 0.84];
    collarT.forEach((ct) => {
      const cy = 1.04 + shaftH * ct;
      const rad = THREE.MathUtils.lerp(0.54, 0.32, ct);
      const band = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(rad + 0.075, rad + 0.085, 0.24, 8)),
        matCarvedMarble
      );
      band.rotation.y = Math.PI / 8;
      band.position.y = cy;
      const trimUp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad + 0.065, 0.032, 6, 20)), matBrass);
      trimUp.rotation.x = Math.PI * 0.5;
      trimUp.position.y = cy + 0.13;
      const trimLo = trimUp.clone();
      trimLo.position.y = cy - 0.13;
      pg.add(band, trimUp, trimLo);

      for (let b = 0; b < 8; b++) {
        const ba = (b / 8) * Math.PI * 2;
        const boss = new THREE.Mesh(obCollarBossGeo, matBrass);
        boss.position.set(Math.cos(ba) * (rad + 0.08), cy, Math.sin(ba) * (rad + 0.08));
        boss.rotation.y = -ba + Math.PI * 0.5;
        pg.add(boss);
      }
    });

    // 4) 雕花托盘柱头 + 四爪黄铜托冠 + 切面石金字塔帽 + 悬浮多面晶体顶冠！
    const capFlare = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.64, 0.34, 0.36, 8)), matCarvedMarble);
    capFlare.rotation.y = Math.PI / 8;
    capFlare.position.y = pc.h - 0.34;
    const capAbacus = new THREE.Mesh(obCrownCapGeo, matCurbStone);
    capAbacus.position.y = pc.h - 0.08;
    const pyrCap = new THREE.Mesh(obPyramidionGeo, matCarvedMarble);
    pyrCap.position.y = pc.h + 0.28;
    pg.add(capFlare, capAbacus, pyrCap);

    // 四枚弧形黄铜承晶爪
    for (let pr = 0; pr < 4; pr++) {
      const pa = (pr / 4) * Math.PI * 2 + Math.PI * 0.25;
      const prong = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.72, 0.08)), matBrass);
      prong.position.set(Math.cos(pa) * 0.42, pc.h + 0.42, Math.sin(pa) * 0.42);
      prong.rotation.y = -pa;
      prong.rotation.z = -0.22;
      pg.add(prong);
    }

    const crystal = H.createCrystalCluster(tracker, { scale: 0.94, color: 0x93e5ff, emissive: 0x0284c7 });
    crystal.group.position.y = pc.h + 0.46;
    pg.add(crystal.group);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = pc.h + 1.32;
    halo.scale.set(3.2, 3.2, 1);
    pg.add(halo);

    // 悬浮双层冰蓝发光符文环
    const ringOuter = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.95, 0.95, 0.34, 24, 1, true)),
      runeRingMat
    );
    ringOuter.position.y = pc.h * 0.64;
    const ringInner = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.82, 0.032, 8, 28)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 }))
    );
    ringInner.rotation.x = Math.PI * 0.5;
    ringInner.position.y = pc.h * 0.64;
    pg.add(ringOuter, ringInner);

    // GLSL 星辉上升光柱（共鸣或三击全破时直冲云霄）
    const beamMat = createPillarBeamMaterial(THREE, tracker);
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.64, 11.5, 16, 1, true)), beamMat);
    beam.position.y = pc.h + 6.4;
    pg.add(beam);

    group.add(pg);
    frostPillars.push({
      group: pg,
      ringOuter,
      ringInner,
      crystalMat: crystal.mat,
      haloMat,
      beamMat,
      beam,
      baseY: pc.h * 0.64,
      phase: pc.phase,
    });
  });

  // 1.8 中央后方标志性地标「演武晶碑」（位于 x: 0, z: -5.2，前方接 dream_duel_arena 传送门）
  const monolithGroup = new THREE.Group();
  monolithGroup.position.set(0, 0, -5.2);
  group.add(monolithGroup);

  // 三层八角雪白石阶基座 + 蓝光符文嵌边
  for (let i = 0; i < 3; i++) {
    const rad = 2.65 - i * 0.48;
    const step = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad - 0.08, rad, 0.28, 8)), matPorcelainStone);
    step.position.y = 0.14 + i * 0.28;
    step.receiveShadow = true;
    step.castShadow = true;
    monolithGroup.add(step);

    const trim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rad - 0.05, 0.028, 6, 32)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }))
    );
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.28 + i * 0.28;
    monolithGroup.add(trim);
  }

  // 晶碑两侧护碑剑盾石墩
  [-2.2, 2.2].forEach((sx) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.15, 0.68)), matCurbStone);
    plinth.position.set(sx, 0.58, 0.8);
    const orb = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.24, 0)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.4,
        roughness: 0.12,
      }))
    );
    orb.position.set(sx, 1.46, 0.8);
    monolithGroup.add(plinth, orb);
  });

  // 巨大悬浮多面霜晶碑体 + 4 枚卫星副晶
  const monolithFloat = new THREE.Group();
  monolithFloat.position.y = 3.15;
  monolithGroup.add(monolithFloat);

  const monolithCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9be7ff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.78,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
  }));
  const monolithCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.9,
  }));

  const mainObelisk = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(1.18, 0)), monolithCrystalMat);
  mainObelisk.scale.set(0.76, 2.15, 0.76);
  const innerCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), monolithCoreMat);
  innerCore.scale.set(0.65, 2.1, 0.65);
  monolithFloat.add(mainObelisk, innerCore);

  const subShards = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const shard = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), monolithCrystalMat);
    shard.scale.set(0.65, 2.1, 0.65);
    shard.position.set(Math.cos(a) * 1.38, Math.sin(i * 1.5) * 0.45, Math.sin(a) * 1.38);
    monolithFloat.add(shard);
    subShards.push(shard);
  }

  // 旋转双层黄铜魔导金环
  const monoRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.78, 0.055, 10, 40)), matBrass);
  const monoRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.042, 10, 36)), matBrass);
  monoRingOuter.rotation.set(0.45, 0.2, 0);
  monoRingInner.rotation.set(-0.62, 0.4, 0.3);
  monolithFloat.add(monoRingOuter, monoRingInner);

  // 晶碑顶部柔和体积光柱 + 实时核心点光源（光源 1/6）
  const monolithShaft = H.createVolumetricShaft(tracker, {
    topR: 0.9,
    botR: 2.45,
    height: 15.5,
    color: 0x7dd3fc,
    opacity: 0.22,
  });
  monolithShaft.mesh.position.set(0, 7.6, 0);
  monolithGroup.add(monolithShaft.mesh);

  const monolithLight = new THREE.PointLight(0x60a5fa, 3.2, 18, 1.6);
  monolithLight.position.set(0, 3.4, 0.8);
  monolithGroup.add(monolithLight);

  // ==========================================================================
  // 阶段 2【再精细化】：观礼看台、迎风校旗、风系移动靶与风轨、炼金人偶、记录板与远前景
  // ==========================================================================

  // 2.1 多层弧形古典石砌观礼看台（左右双翼环抱演武场，配瓶式雕花石栏杆、石阶过道与蓝白遮阳帐幔）
  const balusterGeo = createStoneBalusterGeo();
  const balusterMatrices = [];
  const balusterDummy = new THREE.Object3D();
  const pushBalusterWorld = (parentGroup, lx, ly, lz) => {
    parentGroup.updateMatrixWorld(true);
    balusterDummy.position.set(lx, ly, lz);
    balusterDummy.rotation.set(0, 0, 0);
    balusterDummy.scale.setScalar(1.0);
    balusterDummy.updateMatrix();
    const wm = new THREE.Matrix4().multiplyMatrices(parentGroup.matrixWorld, balusterDummy.matrix);
    balusterMatrices.push(wm);
  };

  const canopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: canopyTex,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));

  function buildClassicalGrandstandBay(cx, cz, rotY, bayW = 4.6) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;
    group.add(g);

    // 4 层古典倒角石砌阶梯座席（石砌台基 + 挑出倒角石沿 + 橡木座席条板）
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const h = 0.68 + i * 0.56;
      const d = 0.96;
      const tier = new THREE.Mesh(createBeveledBoxGeo(bayW, h, d, 0.032), matPorcelainStone);
      tier.position.set(0, h * 0.5, -i * 0.94);
      tier.castShadow = true;
      tier.receiveShadow = true;
      const nosing = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.08, 0.08, 0.16, 0.02), matCarvedMarble);
      nosing.position.set(0, h + 0.02, -i * 0.94 + d * 0.5);
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayW - 0.34, 0.085, 0.44)), matOak);
      seat.position.set(0, h + 0.06, -i * 0.94 + 0.12);
      g.add(tier, nosing, seat);
    }

    // 前排古典雕花石栏杆（底槛 + 瓶式石柱阵列 + 倒角顶扶手 + 侧方柱墩石饰）
    const frontZ = 0.52;
    const baseY = 0.68;
    const railBase = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.06, 0.12, 0.24, 0.025), matCarvedMarble);
    railBase.position.set(0, baseY + 0.06, frontZ);
    const railHand = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.12, 0.14, 0.28, 0.03), matCarvedMarble);
    railHand.position.set(0, baseY + 0.92, frontZ);
    g.add(railBase, railHand);

    const balCount = 9;
    for (let k = 0; k < balCount; k++) {
      const bx = -bayW * 0.43 + (k / (balCount - 1)) * (bayW * 0.86);
      pushBalusterWorld(g, bx, baseY + 0.10, frontZ);
    }

    // 两侧雕花石护壁与柱墩
    [-bayW * 0.5, bayW * 0.5].forEach((sx) => {
      const newel = new THREE.Mesh(createBeveledBoxGeo(0.42, 1.72, 0.42, 0.035), matCurbStone);
      newel.position.set(sx, 0.86, frontZ);
      const nCap = new THREE.Mesh(createBeveledBoxGeo(0.50, 0.12, 0.50, 0.025), matCarvedMarble);
      nCap.position.set(sx, 1.76, frontZ);
      const nFin = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
      nFin.position.set(sx, 1.82, frontZ);
      nFin.scale.setScalar(0.65);
      const cheek = new THREE.Mesh(createBeveledBoxGeo(0.32, 2.75, 3.85, 0.035), matCurbStone);
      cheek.position.set(sx, 1.38, -1.42);
      g.add(newel, nCap, nFin, cheek);
    });

    // 蓝白皇家遮阳顶篷柱与倾斜帷幔
    [[-bayW * 0.44, 0.36, 4.4], [bayW * 0.44, 0.36, 4.4], [-bayW * 0.44, -3.15, 5.25], [bayW * 0.44, -3.15, 5.25]].forEach(([px, pz, ph]) => {
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.095, ph, 8)), matIron);
      pole.position.set(px, ph * 0.5, pz);
      const finial = new THREE.Mesh(stoneFinialGeo, matBrass);
      finial.position.set(px, ph, pz);
      finial.scale.setScalar(0.52);
      g.add(pole, finial);
    });
    const canopy = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bayW + 0.32, 4.35)), canopyMat);
    canopy.position.set(0, 4.82, -1.38);
    canopy.rotation.x = -Math.PI * 0.5 + 0.24;
    canopy.castShadow = true;
    const snowTrim = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.34, 0.11, 0.22, 0.025), matSnowCap);
    snowTrim.position.set(0, 4.34, 0.68);
    g.add(canopy, snowTrim);
  }

  // 沿演武场北弧优雅排布左 2 跨、右 2 跨弧形古典石砌看台（中央留出宏阔演武晶碑仪式广场！）
  const grandstandBays = [
    { x: -13.6, z: -7.5, rotY: 0.38, w: 4.9 },
    { x: -8.6, z: -9.1, rotY: 0.16, w: 4.9 },
    { x: 8.6, z: -9.1, rotY: -0.16, w: 4.9 },
    { x: 13.6, z: -7.5, rotY: -0.38, w: 4.9 },
  ];
  grandstandBays.forEach((b) => buildClassicalGrandstandBay(b.x, b.z, b.rotY, b.w));

  // 2.2 环绕外圈的多根高大迎风皇家蓝白圣阿斯拉校旗（GLSL 顶点波浪动画 + 石座黄铜矛尖旗杆）
  const flagCoords = [
    { x: -16.2, z: -6.4, phase: 0.0, scale: 1.0 },
    { x: -4.2, z: -8.9, phase: 1.4, scale: 1.04 },
    { x: 4.2, z: -8.9, phase: 2.8, scale: 1.04 },
    { x: 16.2, z: -6.4, phase: 4.2, scale: 1.0 },
    // 哥特拱廊翼端高旗杆（点亮整座演武环廊天际线）
    { x: -11.4, z: -13.1, phase: 0.9, scale: 0.92 },
    { x: 0.0, z: -14.8, phase: 2.1, scale: 1.08 },
    { x: 11.4, z: -13.1, phase: 3.6, scale: 0.92 },
  ];
  const flagMaterials = [];
  const flagSpearGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.08, 0.24),
    new THREE.Vector2(0.035, 0.42),
    new THREE.Vector2(0.006, 0.56),
  ], 10));
  flagCoords.forEach((fc) => {
    const fg = new THREE.Group();
    fg.position.set(fc.x, 0, fc.z);
    const s = fc.scale || 1.0;

    const plinth = new THREE.Mesh(createBeveledBoxGeo(0.72, 0.68, 0.72, 0.045), matCurbStone);
    plinth.position.y = 0.34;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.04, 8, 16)), matBrass);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.70;
    const poleH = 9.0 * s;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.105, poleH, 8)), matIron);
    pole.position.y = poleH * 0.5;
    const spear = new THREE.Mesh(flagSpearGeo, matBrass);
    spear.position.y = poleH;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.58 * s, 8)), matBrass);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, poleH - 0.65, 0.12);
    fg.add(plinth, collar, pole, spear, crossBar);

    const fMat = createWavingFlagMaterial(THREE, tracker, bannerTex);
    fMat.uniforms.uPhase.value = fc.phase;
    const flagMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.44 * s, 3.18 * s, 10, 22)), fMat);
    flagMesh.position.set(0, poleH - 2.26 * s, 0.14);
    fg.add(flagMesh);

    group.add(fg);
    flagMaterials.push(fMat);
  });

  // 2.3 右侧 3D 魔导风轨 + 5 枚可移动发光风系靶标 + 风尾拖影 + 锁定准星
  const windRangeGroup = new THREE.Group();
  group.add(windRangeGroup);

  // 风轨轨迹数学函数（3D 优雅双弧波浪轨，支持 3 种模式）
  function sampleWindTrack(u, mode, elapsed) {
    // u ∈ [0, 1] 沿场地右侧从 x=5.2 到 x=13.6
    const x = 5.2 + u * 8.4;
    const arcZ = -1.95 - Math.sin(u * Math.PI) * 1.15;
    if (mode === 0) {
      return {
        x,
        y: 2.05 + Math.sin(u * Math.PI) * 0.38 + Math.sin(elapsed * 1.8 + u * 6.0) * 0.06,
        z: arcZ,
      };
    }
    if (mode === 1) {
      return {
        x,
        y: 2.05 + Math.sin(u * Math.PI * 2.0 + elapsed * 1.4) * 0.55,
        z: arcZ + Math.cos(u * Math.PI * 2.0) * 0.32,
      };
    }
    // 模式 2：疾风螺旋演练（立体三维螺旋高速穿梭）
    const spin = u * Math.PI * 4.0 + elapsed * 4.2;
    return {
      x,
      y: 2.2 + Math.sin(spin) * 0.78,
      z: arcZ + Math.cos(spin) * 0.62,
    };
  }

  // 构建弧形双轨黄铜魔导风轨支架
  const railPoints = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    railPoints.push(new THREE.Vector3(5.2 + u * 8.4, 2.05 + Math.sin(u * Math.PI) * 0.38, -1.95 - Math.sin(u * Math.PI) * 1.15));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const railTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(railCurve, 36, 0.045, 8, false)),
    matBrass
  );
  windRangeGroup.add(railTube);

  const railGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const railGlowTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(railCurve, 36, 0.085, 8, false)),
    railGlowMat
  );
  windRangeGroup.add(railGlowTube);

  // 4 根青铜魔导轨道支柱
  [0.0, 0.33, 0.67, 1.0].forEach((u) => {
    const pt = railCurve.getPoint(u);
    const pBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.32, 0.36, 8)), matCurbStone);
    pBase.position.set(pt.x, 0.18, pt.z);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.085, pt.y, 8)), matIron);
    post.position.set(pt.x, pt.y * 0.5, pt.z);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.032, 8, 16)), matBrass);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(pt.x, pt.y, pt.z);
    windRangeGroup.add(pBase, post, collar);
  });

  // 5 枚可移动发光风系标靶 + 青绿风尾拖影 + 靶心锁定准星
  const targetFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: targetTex,
    emissiveMap: targetTex,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.12,
    transparent: true,
  }));
  const reticleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windTrailMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const targetBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.45,
    metalness: 0.6,
  }));
  const targetWingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const windTargets = [];
  for (let i = 0; i < 5; i++) {
    const tg = new THREE.Group();

    // 靶盘金属外环 + 双面环纹靶面
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.055, 8, 24)), matBrass);
    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.54, 24)), targetFaceMat);
    disc.position.z = 0.02;
    const backDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.54, 24)), targetBackMat);
    backDisc.rotation.y = Math.PI;
    backDisc.position.z = -0.02;

    // 左右透明青蓝风翼饰件
    const wingGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.56, 3));
    const wingL = new THREE.Mesh(wingGeo, targetWingMat);
    wingL.rotation.z = Math.PI * 0.55;
    wingL.position.set(-0.76, 0.08, 0);
    const wingR = new THREE.Mesh(wingGeo, targetWingMat);
    wingR.rotation.z = -Math.PI * 0.55;
    wingR.position.set(0.76, 0.08, 0);

    // 靶心锁定准星环（穿梭与螺旋模式点亮旋转）
    const reticle = new THREE.Group();
    reticle.position.z = 0.14;
    const retRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.28, 0.34, 20)), reticleMat);
    const retCross1 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.82, 0.03)), reticleMat);
    const retCross2 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.03, 0.82)), reticleMat);
    reticle.add(retRing, retCross1, retCross2);

    tg.add(rim, disc, backDisc, wingL, wingR, reticle);
    windRangeGroup.add(tg);

    // 6 节青绿风尾拖影粒子球（复用水晶向量池，零每帧 GC 分配）
    const trailNodes = [];
    const trailHistory = [];
    for (let k = 0; k < 6; k++) {
      const sz = 0.22 * (1 - k * 0.14);
      const node = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(sz, 8, 8)), windTrailMat);
      node.visible = false;
      windRangeGroup.add(node);
      trailNodes.push(node);
      trailHistory.push(new THREE.Vector3(5.2 + (i / 4) * 8.4, 2.05, -2.2));
    }

    windTargets.push({
      group: tg,
      reticle,
      wingL,
      wingR,
      baseU: i / 4,
      u: i / 4,
      dir: i % 2 === 0 ? 1 : -1,
      trailNodes,
      trailHistory,
    });
  }

  // 右侧靶场黄铜魔导风向标（风轮转速联动靶场校准模式与实时风力）
  const weathervaneGroup = new THREE.Group();
  weathervaneGroup.position.set(13.9, 0, -0.6);
  const vanePole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.075, 3.6, 8)), matIron);
  vanePole.position.y = 1.8;
  const vaneBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.3, 0.38, 8)), matCurbStone);
  vaneBase.position.y = 0.19;
  const vaneRotor = new THREE.Group();
  vaneRotor.position.set(0, 3.62, 0);
  const vaneHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), matBrass);
  vaneRotor.add(vaneHub);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.035, 0.035)), matBrass);
    arm.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    arm.rotation.y = -a;
    const cup = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI)), targetWingMat);
    cup.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
    cup.rotation.y = -a;
    vaneRotor.add(arm, cup);
  }
  weathervaneGroup.add(vaneBase, vanePole, vaneRotor);
  windRangeGroup.add(weathervaneGroup);

  // 右侧靶场魔导风轨专属点光源（光源 2/6）
  const windRangeLight = new THREE.PointLight(0x34d399, 1.4, 12, 1.8);
  windRangeLight.position.set(9.4, 2.5, -1.6);
  windRangeGroup.add(windRangeLight);

  // 2.4 黄铜魔导校准拉杆台（交互点②地标，位于 x: 9.2, z: 0.4）
  const calibratorGroup = new THREE.Group();
  calibratorGroup.position.set(9.2, 0, 0.4);
  group.add(calibratorGroup);

  const calPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.02, 0.72)), matCurbStone);
  calPedestal.position.y = 0.51;
  calPedestal.castShadow = true;
  const calPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.12, 0.82)), matBrass);
  calPlate.position.y = 1.06;
  calibratorGroup.add(calPedestal, calPlate);

  // 3 枚咬合黄铜齿轮
  const calGears = [];
  const gearSpecs = [
    [-0.28, 1.08, 0.39, 0.18, 1],
    [0.02, 1.02, 0.41, 0.14, -1.3],
    [0.27, 1.12, 0.39, 0.16, 1.1],
  ];
  gearSpecs.forEach(([gx, gy, gz, gr, ratio]) => {
    const gg = new THREE.Group();
    gg.position.set(gx, gy, gz);
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(gr, 0.032, 6, 12)), matBrass);
    const spoke1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gr * 2.2, 0.035, 0.03)), matBrass);
    const spoke2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, gr * 2.2, 0.03)), matBrass);
    gg.add(ring, spoke1, spoke2);
    calibratorGroup.add(gg);
    calGears.push({ group: gg, ratio });
  });

  // 3 颗模式指示魔晶（青 / 蓝 / 金）
  const modeLampMats = [0x38bdf8, 0x34d399, 0xfbbf24].map((hex, idx) => {
    const lm = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(hex),
      emissiveIntensity: idx === 0 ? 2.2 : 0.25,
      roughness: 0.15,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), lm);
    bulb.position.set(-0.26 + idx * 0.26, 1.18, 0.22);
    calibratorGroup.add(bulb);
    return lm;
  });

  // 可扳动倾转的黄铜魔导拉杆
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.12, -0.05);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.045, 0.88, 8)), matBrass);
  leverRod.position.y = 0.44;
  const leverGrip = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.1,
      roughness: 0.16,
    }))
  );
  leverGrip.position.y = 0.92;
  leverPivot.add(leverRod, leverGrip);
  leverPivot.rotation.x = -0.52;
  calibratorGroup.add(leverPivot);

  // 2.5 3 座装有木盾/铠甲护肩的旋转炼金训练木人偶
  const trainingDummies = [];
  const dummyCoords = [
    { x: 6.4, z: -4.1, phase: 0.2 },
    { x: 9.8, z: -4.3, phase: 1.7 },
    { x: 13.1, z: -3.9, phase: 3.1 },
  ];
  dummyCoords.forEach((dc) => {
    const dg = new THREE.Group();
    dg.position.set(dc.x, 0, dc.z);

    // 十字木桩底座
    const foot1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.14, 0.22)), matDarkWood);
    foot1.position.y = 0.07;
    const foot2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.14, 1.15)), matDarkWood);
    foot2.position.y = 0.07;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 8)), matDarkWood);
    pole.position.y = 0.58;
    dg.add(foot1, foot2, pole);

    // 可旋转上半身
    const upper = new THREE.Group();
    upper.position.y = 1.1;
    dg.add(upper);

    const torso = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.22, 0.92, 10)), matOak);
    torso.position.y = 0.42;
    torso.castShadow = true;
    const belt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 10)), matIron);
    belt.position.y = 0.2;
    const armBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 1.56, 8)), matDarkWood);
    armBar.rotation.z = Math.PI * 0.5;
    armBar.position.y = 0.68;

    // 铠甲护肩与头盔
    const pauldronL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), matIron);
    pauldronL.position.set(-0.34, 0.72, 0);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.34;
    const head = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.19, 0.36, 10)), matIron);
    head.position.y = 1.06;
    const visor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.06, 0.22)), matBrass);
    visor.position.set(0, 1.08, 0.09);

    // 左侧木盾 + 右侧训练木剑
    const shield = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.38, 0.32, 0.09, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.2 }))
    );
    shield.rotation.x = Math.PI * 0.5;
    shield.position.set(-0.78, 0.65, 0.12);
    const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), matBrass);
    shieldBoss.position.set(-0.78, 0.65, 0.18);

    const sword = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.96, 0.03)), matOak);
    sword.position.set(0.8, 0.96, 0.08);
    sword.rotation.z = -0.22;

    upper.add(torso, belt, armBar, pauldronL, pauldronR, head, visor, shield, shieldBoss, sword);
    group.add(dg);
    trainingDummies.push({ upper, x: dc.x, z: dc.z, phase: dc.phase, spinBoost: 0 });
  });

  // 2.6 左侧兵器架（冰练木剑 + 实习魔导法杖）与观战长椅
  function buildWeaponRack(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.65, 0.48)), matDarkWood);
    frameL.position.set(-1.1, 0.82, 0);
    const frameR = frameL.clone();
    frameR.position.x = 1.1;
    const railLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.1, 0.42)), matDarkWood);
    railLow.position.y = 0.22;
    const railHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.1, 0.16)), matDarkWood);
    railHigh.position.y = 1.32;
    g.add(frameL, frameR, railLow, railHigh);

    // 5 柄冰练木剑
    for (let i = 0; i < 5; i++) {
      const sx = -0.88 + i * 0.28;
      const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.25, 0.024)), matOak);
      blade.position.set(sx, 0.92, 0.06);
      blade.rotation.x = -0.08;
      const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.04, 0.05)), matBrass);
      guard.position.set(sx, 1.38, 0.03);
      g.add(blade, guard);
    }

    // 3 柄顶嵌蓝晶的训练法杖
    const staffGemMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.12,
    }));
    for (let i = 0; i < 3; i++) {
      const sx = 0.46 + i * 0.24;
      const staff = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 1.85, 6)), matDarkWood);
      staff.position.set(sx, 1.05, -0.05);
      staff.rotation.x = 0.07;
      const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), staffGemMat);
      gem.position.set(sx, 2.02, 0.02);
      g.add(staff, gem);
    }
    group.add(g);
  }
  buildWeaponRack(-12.2, -1.6, 0.35);

  // 兵器架旁：冰系魔法控温训练用「冰水试炼木桶」（内含微光澄蓝水面与漂浮冰片）
  const iceTubGroup = new THREE.Group();
  iceTubGroup.position.set(-13.35, 0, -0.35);
  const tubBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.46, 0.78, 12)), matOak);
  tubBody.position.y = 0.39;
  tubBody.castShadow = true;
  const tubHoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.025, 6, 20)), matIron);
  tubHoop1.rotation.x = Math.PI * 0.5;
  tubHoop1.position.y = 0.62;
  const tubHoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49, 0.025, 6, 20)), matIron);
  tubHoop2.rotation.x = Math.PI * 0.5;
  tubHoop2.position.y = 0.24;
  const tubWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.5, 16)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
    }))
  );
  tubWater.rotation.x = -Math.PI * 0.5;
  tubWater.position.y = 0.74;
  const iceFloat1 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), matSnowCap);
  iceFloat1.scale.set(1.2, 0.4, 0.9);
  iceFloat1.position.set(-0.14, 0.76, 0.1);
  const iceFloat2 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), matSnowCap);
  iceFloat2.scale.set(1.0, 0.4, 1.1);
  iceFloat2.position.set(0.18, 0.76, -0.12);
  iceTubGroup.add(tubBody, tubHoop1, tubHoop2, tubWater, iceFloat1, iceFloat2);
  group.add(iceTubGroup);

  // 看台前木质观战长椅
  const benchL = H.createWoodenBench(tracker, { scale: 1.08 });
  benchL.position.set(-10.8, 0, -4.6);
  benchL.rotation.y = 0.14;
  group.add(benchL);

  const benchR = H.createWoodenBench(tracker, { scale: 1.08 });
  benchR.position.set(3.4, 0, -4.6);
  benchR.rotation.y = -0.12;
  group.add(benchR);

  // 2.7 「艾诺比试记录板」（交互点③地标，x: -8.8, z: -1.6，动态翻页 Canvas）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-8.8, 0, -2.45);
  boardGroup.rotation.y = 0.22;
  group.add(boardGroup);

  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 512;
  boardCanvas.height = 384;
  drawRecordBoardPage(boardCanvas, 0);
  const boardTex = registerCanvasTex(THREE, tracker, boardCanvas, { repeat: false });

  // 木亭支架与覆雪小檐
  [-1.08, 1.08].forEach((px) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.55, 0.14)), matDarkWood);
    leg.position.set(px, 1.28, 0);
    leg.castShadow = true;
    boardGroup.add(leg);
  });
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 1.56, 0.12)), matDarkWood);
  boardBack.position.set(0, 1.58, 0);
  boardBack.castShadow = true;
  const boardFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.96, 1.44)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.56,
      emissive: new THREE.Color(0xfff5d6),
      emissiveIntensity: 0.08,
    }))
  );
  boardFace.position.set(0, 1.58, 0.072);
  const boardRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.14, 0.85)), matSlate);
  boardRoof.position.set(0, 2.56, 0.06);
  boardRoof.rotation.x = 0.16;
  const boardSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.08, 0.78)), matSnowCap);
  boardSnow.position.set(0, 2.65, 0.06);
  boardSnow.rotation.x = 0.16;
  boardGroup.add(boardBack, boardFace, boardRoof, boardSnow);

  // 记录板旁暖光小提灯 + 点光源（光源 3/6）
  const boardLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffc864,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  }));
  const boardLamp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.08, 0.24, 6)), boardLampMat);
  boardLamp.position.set(1.24, 2.18, 0.22);
  const boardLampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const boardLampHalo = new THREE.Sprite(boardLampHaloMat);
  boardLampHalo.position.set(1.24, 2.18, 0.24);
  boardLampHalo.scale.set(1.55, 1.55, 1);
  const boardLight = new THREE.PointLight(0xffcf78, 1.5, 8.5, 1.8);
  boardLight.position.set(0.7, 2.1, 0.9);
  boardGroup.add(boardLamp, boardLampHalo, boardLight);

  // 2.8 环弧哥特拱廊柱列（带簇柱、石栏杆女儿墙与尖拱彩窗）+ 圣阿斯拉哥特钟塔 + 多层阿尔卑斯远山
  const backdropGroup = new THREE.Group();
  group.add(backdropGroup);

  const frostGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.stainedGlass('frost'),
    emissiveMap: worldTex.stainedGlass('frost'),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.55,
    roughness: 0.2,
  }));

  // 2.8A 环抱式哥特拱廊柱列（12 跨弧形拱廊，每跨由哥特簇柱、倒角尖拱、四叶玫瑰窗花、石栏杆女儿墙构成）
  const arcadeBays = 12;
  const arcadeSpanRad = Math.PI * 0.62;
  const arcCenterZ = 6.2;
  const arcRadiusX = 25.4;
  const arcRadiusZ = 21.4;
  const arcadePierPts = [];
  for (let i = 0; i <= arcadeBays; i++) {
    const frac = i / arcadeBays;
    const ang = -Math.PI * 0.5 + (frac - 0.5) * arcadeSpanRad;
    arcadePierPts.push({
      x: Math.cos(ang) * arcRadiusX,
      z: arcCenterZ + Math.sin(ang) * arcRadiusZ,
      ang,
    });
  }

  // 共享哥特簇柱（核心八角石柱 + 4 根附壁细柱 + 柱础 + 腰箍 + 柱头 + 顶帽小尖塔）
  const clusterCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 4.9, 8));
  const clusterShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.095, 4.8, 8));
  const clusterPlinthGeo = createBeveledBoxGeo(1.06, 0.52, 1.06, 0.045);
  const clusterBandGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.048, 6, 16));
  const clusterCapGeo = tracker.geo(new THREE.CylinderGeometry(0.54, 0.30, 0.42, 8));
  const clusterAbacusGeo = createBeveledBoxGeo(1.12, 0.20, 1.12, 0.035);
  const pinnacleGeo = createCurvedGothicSpireGeo(0.24, 1.25, 8);
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.045, 6, 16));

  arcadePierPts.forEach((pt, idx) => {
    const pg = new THREE.Group();
    pg.position.set(pt.x, 0, pt.z);
    pg.rotation.y = -(pt.ang + Math.PI * 0.5);

    const pl = new THREE.Mesh(clusterPlinthGeo, matCurbStone);
    pl.position.y = 0.26;
    const core = new THREE.Mesh(clusterCoreGeo, matPorcelainStone);
    core.position.y = 2.95;
    core.castShadow = true;
    const bandMid = new THREE.Mesh(clusterBandGeo, matCarvedMarble);
    bandMid.rotation.x = Math.PI * 0.5;
    bandMid.position.y = 2.85;
    const cap = new THREE.Mesh(clusterCapGeo, matCarvedMarble);
    cap.position.y = 5.42;
    const ab = new THREE.Mesh(clusterAbacusGeo, matCarvedMarble);
    ab.position.y = 5.72;
    pg.add(pl, core, bandMid, cap, ab);

    // 4 根哥特附壁簇柱（engaged colonnettes）
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2;
      const col = new THREE.Mesh(clusterShaftGeo, matCarvedMarble);
      col.position.set(Math.cos(sa) * 0.31, 2.92, Math.sin(sa) * 0.31);
      pg.add(col);
    }

    // 柱顶哥特雕花小尖塔（隔跨加高配黄铜小旗杆，拉出壮丽天际线韵律）
    const pinBase = new THREE.Mesh(createBeveledBoxGeo(0.54, 1.15, 0.54, 0.035), matPorcelainStone);
    pinBase.position.y = 6.38;
    const pinSpire = new THREE.Mesh(pinnacleGeo, matCarvedMarble);
    pinSpire.position.y = 6.96;
    pg.add(pinBase, pinSpire);

    if (idx % 3 === 0) {
      const miniPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.045, 2.2, 6)), matIron);
      miniPole.position.y = 8.95;
      const miniSpear = new THREE.Mesh(flagSpearGeo, matBrass);
      miniSpear.position.y = 10.05;
      miniSpear.scale.setScalar(0.62);
      pg.add(miniPole, miniSpear);
    }
    backdropGroup.add(pg);
  });

  // 连接相邻两根簇柱之间的倒角哥特尖拱、彩窗、背墙与上层石栏杆女儿墙
  for (let i = 0; i < arcadeBays; i++) {
    const pA = arcadePierPts[i];
    const pB = arcadePierPts[i + 1];
    const mx = (pA.x + pB.x) * 0.5;
    const mz = (pA.z + pB.z) * 0.5;
    const span = Math.hypot(pB.x - pA.x, pB.z - pA.z);
    const yaw = -Math.atan2(pB.z - pA.z, pB.x - pA.x);

    const bayG = new THREE.Group();
    bayG.position.set(mx, 0, mz);
    bayG.rotation.y = yaw;
    backdropGroup.add(bayG);

    // 底层厚重石砌墙裙 + 倒角哥特尖拱石框
    const dado = new THREE.Mesh(createBeveledBoxGeo(span, 1.15, 0.72, 0.04), matCurbStone);
    dado.position.set(0, 0.58, -0.18);
    const backWallSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span + 0.1, 4.95, 0.42)), matPorcelainStone);
    backWallSeg.position.set(0, 3.25, -0.42);
    const archGeo = createGothicPointedArchGeo(Math.max(1.8, span - 0.82), 3.75, 5.45, 0.42, 0.68);
    const archMesh = new THREE.Mesh(archGeo, matPorcelainStone);
    archMesh.position.set(0, 0.15, 0.08);
    bayG.add(dado, backWallSeg, archMesh);

    // 拱心冰晶彩绘玻璃柳叶窗 + 拱肩雕花圆窗饰环
    const archWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(Math.max(1.2, span * 0.44), 3.05)), frostGlassMat);
    archWin.position.set(0, 2.85, -0.18);
    const oculus = new THREE.Mesh(spandrelRingGeo, matCarvedMarble);
    oculus.position.set(0, 4.78, 0.34);
    bayG.add(archWin, oculus);

    // 拱廊顶部挑出雕花檐口 + 上层古典石栏杆女儿墙 + 覆雪压顶
    const cornice = new THREE.Mesh(createBeveledBoxGeo(span + 0.24, 0.26, 1.08, 0.04), matCarvedMarble);
    cornice.position.set(0, 5.86, 0.0);
    const parapetBase = new THREE.Mesh(createBeveledBoxGeo(span - 0.4, 0.12, 0.28, 0.02), matCarvedMarble);
    parapetBase.position.set(0, 6.06, 0.32);
    const parapetHand = new THREE.Mesh(createBeveledBoxGeo(span - 0.25, 0.14, 0.34, 0.028), matCarvedMarble);
    parapetHand.position.set(0, 6.92, 0.32);
    const snowEdge = new THREE.Mesh(createBeveledBoxGeo(span + 0.18, 0.10, 0.96, 0.02), matSnowCap);
    snowEdge.position.set(0, 6.02, -0.05);
    bayG.add(cornice, parapetBase, parapetHand, snowEdge);

    // 上层石栏杆瓶式石柱（合批入全局 balusterInstancedMesh）
    const uCount = 6;
    for (let u = 0; u < uCount; u++) {
      const ux = -(span - 1.1) * 0.45 + (u / (uCount - 1)) * ((span - 1.1) * 0.90);
      pushBalusterWorld(bayG, ux, 6.10, 0.32);
    }
  }

  // 合批渲染全部古典石砌看台与哥特拱廊的瓶式石栏杆（单个 InstancedMesh，零额外 DrawCall！）
  if (balusterMatrices.length > 0) {
    const balusterInst = new THREE.InstancedMesh(balusterGeo, matCarvedMarble, balusterMatrices.length);
    for (let i = 0; i < balusterMatrices.length; i++) {
      balusterInst.setMatrixAt(i, balusterMatrices[i]);
    }
    balusterInst.instanceMatrix.needsUpdate = true;
    balusterInst.castShadow = true;
    balusterInst.receiveShadow = true;
    group.add(balusterInst);
  }

  // 2.8B 远景巍峨圣阿斯拉哥特钟塔（八棱弧线尖顶 + 四角雕花尖塔 + 发光钟盘与走动指针）
  const clockTower = new THREE.Group();
  clockTower.position.set(-6.4, 0, -25.5);
  backdropGroup.add(clockTower);

  const towerBody = new THREE.Mesh(createBeveledBoxGeo(5.3, 18.5, 5.3, 0.08), matPorcelainStone);
  towerBody.position.y = 9.25;
  const towerCornice = new THREE.Mesh(createBeveledBoxGeo(6.0, 0.55, 6.0, 0.06), matCarvedMarble);
  towerCornice.position.y = 18.4;
  const towerUpper = new THREE.Mesh(createBeveledBoxGeo(4.3, 5.8, 4.3, 0.06), matPorcelainStone);
  towerUpper.position.y = 21.3;
  const towerBelfryCap = new THREE.Mesh(createBeveledBoxGeo(5.0, 0.48, 5.0, 0.05), matCarvedMarble);
  towerBelfryCap.position.y = 24.3;
  const towerSpire = new THREE.Mesh(createCurvedGothicSpireGeo(2.85, 10.6, 8), matSlate);
  towerSpire.position.y = 24.45;
  const towerFinial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8)), matBrass);
  towerFinial.position.y = 35.8;
  clockTower.add(towerBody, towerCornice, towerUpper, towerBelfryCap, towerSpire, towerFinial);

  // 钟塔四隅哥特角塔尖顶
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([tx, tz]) => {
    const turret = new THREE.Mesh(createBeveledBoxGeo(0.76, 2.4, 0.76, 0.04), matCarvedMarble);
    turret.position.set(tx, 25.4, tz);
    const tSpire = new THREE.Mesh(createCurvedGothicSpireGeo(0.46, 2.1, 8), matSlate);
    tSpire.position.set(tx, 26.55, tz);
    clockTower.add(turret, tSpire);
  });

  const clockMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.clockFace(),
    emissiveMap: worldTex.clockFace(),
    emissive: new THREE.Color(0xffe7b8),
    emissiveIntensity: 0.65,
    roughness: 0.28,
  }));
  const clockDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.65, 32)), clockMat);
  clockDial.position.set(0, 15.6, 2.70);
  const clockRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.68, 0.14, 10, 32)), matBrass);
  clockRim.position.set(0, 15.6, 2.72);
  const handHour = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.92, 0.06)), matIron);
  handHour.geometry.translate(0, 0.36, 0);
  handHour.position.set(0, 15.6, 2.78);
  const handMin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.32, 0.06)), matIron);
  handMin.geometry.translate(0, 0.56, 0);
  handMin.position.set(0, 15.6, 2.82);
  clockTower.add(clockDial, clockRim, handHour, handMin);

  // 远景右侧教学殿堂辅塔（带檐口与优雅八棱哥特顶，彻底消灭简陋四棱锥）
  const eastTower = new THREE.Group();
  eastTower.position.set(13.5, 0, -24.5);
  const eBody = new THREE.Mesh(createBeveledBoxGeo(6.8, 13.0, 5.0, 0.08), matPorcelainStone);
  eBody.position.y = 6.5;
  const eCornice = new THREE.Mesh(createBeveledBoxGeo(7.35, 0.46, 5.55, 0.05), matCarvedMarble);
  eCornice.position.y = 13.05;
  const eRoof = new THREE.Mesh(createCurvedGothicSpireGeo(4.2, 6.8, 8), matSlate);
  eRoof.position.y = 13.2;
  const eLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.65, 1.6, 8)), matCarvedMarble);
  eLantern.position.y = 19.8;
  eastTower.add(eBody, eCornice, eRoof, eLantern);
  backdropGroup.add(eastTower);

  // 2.8C 远景双层平滑阿尔卑斯雪岭远山（高精 FBM 冰川山脊与雪线过渡，零圆锥低模山！）
  const nearAlpineMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const farAlpineMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const nearAlpine = new THREE.Mesh(
    createAlpineMountainRange(136, 22, 16.5, 1.35, 0x5c7394, 0xdbeafe),
    nearAlpineMat
  );
  nearAlpine.position.set(0, -0.4, -39.0);
  const farAlpine = new THREE.Mesh(
    createAlpineMountainRange(176, 30, 29.0, 4.15, 0x7490b8, 0xf1f7ff),
    farAlpineMat
  );
  farAlpine.position.set(0, -0.5, -54.0);
  backdropGroup.add(nearAlpine, farAlpine);

  // 2.9 环绕雪松、白桦与纪念林过渡红蓝枫林（H.createStylizedTree）
  const trees = [];
  const treeSpecs = [
    { style: 'snowPine', x: -20.5, z: -11.5, scale: 1.35, seed: 11 },
    { style: 'birch', x: -16.8, z: -12.6, scale: 1.15, seed: 17 },
    { style: 'snowPine', x: -12.2, z: -16.8, scale: 1.45, seed: 23 },
    { style: 'snowPine', x: 0.4, z: -17.8, scale: 1.38, seed: 31 },
    { style: 'birch', x: 6.2, z: -16.4, scale: 1.22, seed: 37 },
    { style: 'snowPine', x: 18.8, z: -11.8, scale: 1.4, seed: 43 },
    { style: 'birch', x: 20.6, z: -6.2, scale: 1.18, seed: 51 },
    { style: 'mapleRed', x: 22.0, z: -2.6, scale: 1.25, seed: 59 },
    { style: 'mapleBlue', x: 21.2, z: 3.4, scale: 1.15, seed: 67 },
    { style: 'snowPine', x: -21.8, z: 4.5, scale: 1.2, seed: 73 },
  ];
  treeSpecs.forEach((ts) => {
    const t = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    t.group.position.set(ts.x, 0, ts.z);
    group.add(t.group);
    trees.push(t);
  });

  // 2.10 欧式铁艺风灯、石灯笼与前景微景深点缀（绝不挡视线）
  const lamps = [];
  const lampSpecs = [
    { x: -14.8, z: 4.6, doubleHead: true, withLight: true, color: 0xffcf7d },  // 光源 4/6
    { x: 14.8, z: 4.6, doubleHead: true, withLight: true, color: 0xffcf7d },   // 光源 5/6
    { x: -15.6, z: -4.2, doubleHead: false, withLight: false, color: 0x93c5fd },
    { x: 15.6, z: -4.2, doubleHead: false, withLight: false, color: 0x93c5fd },
  ];
  lampSpecs.forEach((ls) => {
    const l = H.createWroughtIronLamp(tracker, {
      height: 4.1,
      doubleHead: ls.doubleHead,
      color: ls.color,
      withLight: ls.withLight,
    });
    l.group.position.set(ls.x, 0, ls.z);
    group.add(l.group);
    lamps.push(l);
  });

  const stoneLanterns = [];
  const lanternCoords = [
    [-3.6, -5.8, 0x93c5fd], [3.6, -5.8, 0x93c5fd],
    [16.8, -1.6, 0xffd27d], [16.8, 2.0, 0xffd27d],
  ];
  lanternCoords.forEach(([lx, lz, lcol]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.55, color: lcol, withLight: false });
    sl.group.position.set(lx, 0, lz);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 前景角落微景深（低矮雪覆石护墩 + 冰晶雪簇，营造浓郁 HD-2D 层次感）
  const fgBollards = [-11.5, -7.2, 7.2, 11.5];
  fgBollards.forEach((bx, idx) => {
    const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.28, 0.72, 8)), matCurbStone);
    bollard.position.set(bx, 0.34, 5.25);
    const snowHat = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 8, 6)), matSnowCap);
    snowHat.scale.set(1.05, 0.52, 1.05);
    snowHat.position.set(bx, 0.72, 5.25);
    group.add(bollard, snowHat);
    if (idx === 0 || idx === 3) {
      const miniIce = H.createCrystalCluster(tracker, { scale: 0.42, color: 0xbae6fd, emissive: 0x0284c7 });
      miniIce.group.position.set(bx + (idx === 0 ? -0.62 : 0.62), 0, 5.35);
      group.add(miniIce.group);
    }
  });

  // ==========================================================================
  // 阶段 3【高质量化】：飘浮冰晶星尘粒子 & 霜阵动态脉冲点光源
  // ==========================================================================
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  const dustRng = makeRng(71239);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (dustRng() - 0.5) * 34;
    dustPos[i * 3 + 1] = 0.4 + dustRng() * 7.5;
    dustPos[i * 3 + 2] = -9.0 + dustRng() * 14.5;
    dustSeed[i] = dustRng() * Math.PI * 2;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 中央动态霜阵演出点光源（光源 6/6，平时休眠微弱，冰上切磋时骤然亮起）
  const arenaFxLight = new THREE.PointLight(0x7dd3fc, 0.4, 16, 1.6);
  arenaFxLight.position.set(0, 2.2, -0.5);
  group.add(arenaFxLight);

  // ==========================================================================
  // 阶段 4【创意化】：三击冰上切磋组件 + 冰棱斩光束 + 3D 冰屑粒子爆炸系统 + 4 大微交互
  // ==========================================================================

  // 4.1 3 座可破土升起并被击碎的切面「霜晶冰靶」
  const iceTargetCoords = [
    { x: -3.5, z: -1.5, name: '左翼霜晶靶' },
    { x: 0.0, z: -0.35, name: '中枢霜晶靶' },
    { x: 3.5, z: -1.5, name: '右翼霜晶靶' },
  ];
  const iceTargetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbef2ff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const iceRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const iceGlowSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const iceTargets = iceTargetCoords.map((tc, idx) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, -2.2, tc.z);
    tg.visible = false;

    const baseIce = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 0.42, 6)), iceTargetMat);
    baseIce.position.y = 0.21;
    const bodyPrism = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.56, 1.75, 6)), iceTargetMat);
    bodyPrism.position.y = 1.08;
    const crownGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceTargetMat);
    crownGem.scale.set(0.9, 1.35, 0.9);
    crownGem.position.y = 2.05;
    const haloRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.46, 0.56, 20)), iceRingMat);
    haloRing.position.set(0, 1.35, 0.42);
    const glowSp = new THREE.Sprite(iceGlowSpriteMat);
    glowSp.position.y = 1.4;
    glowSp.scale.set(2.2, 2.2, 1);

    tg.add(baseIce, bodyPrism, crownGem, haloRing, glowSp);
    group.add(tg);
    return {
      group: tg,
      crownGem,
      haloRing,
      x: tc.x,
      z: tc.z,
      name: tc.name,
      idx,
      alive: false,
      rise: 0,
    };
  });

  // 4.2 银蓝冰棱斩光束 + 命中扩张冲击环
  const lanceMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceLanceMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.16, 1.0, 8)), lanceMat);
  iceLanceMesh.visible = false;
  group.add(iceLanceMesh);

  const shockRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shockRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 1.0, 28)), shockRingMat);
  shockRingMesh.rotation.x = -Math.PI * 0.5;
  shockRingMesh.visible = false;
  group.add(shockRingMesh);

  // 4.3 高效 InstancedMesh 3D 冰屑爆炸粒子池（126 枚多面体冰屑，支持连续三击叠加爆发！）
  const SHARD_MAX = 126;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_MAX);
  shardInst.frustumCulled = false;
  const shardDummy = new THREE.Object3D();
  const shardColor = new THREE.Color();
  const shards = [];
  for (let i = 0; i < SHARD_MAX; i++) {
    shards.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      scale: 0,
      life: 0,
      maxLife: 1.4,
    });
    shardDummy.position.set(0, -10, 0);
    shardDummy.scale.setScalar(0.001);
    shardDummy.updateMatrix();
    shardInst.setMatrixAt(i, shardDummy.matrix);
    shardColor.setHex(i % 3 === 0 ? 0xe0f7ff : i % 3 === 1 ? 0x7dd3fc : 0xbae6fd);
    shardInst.setColorAt(i, shardColor);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  group.add(shardInst);

  let shardCursor = 0;
  function spawnIceExplosion(ox, oy, oz, count = 42) {
    for (let i = 0; i < count; i++) {
      const s = shards[shardCursor];
      shardCursor = (shardCursor + 1) % SHARD_MAX;
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      s.active = true;
      s.x = ox + (Math.random() - 0.5) * 0.45;
      s.y = oy + (Math.random() - 0.5) * 0.75;
      s.z = oz + (Math.random() - 0.5) * 0.45;
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.4 + Math.random() * 4.8;
      s.vz = Math.sin(ang) * spd;
      s.rx = Math.random() * Math.PI;
      s.ry = Math.random() * Math.PI;
      s.rz = Math.random() * Math.PI;
      s.vrx = (Math.random() - 0.5) * 11;
      s.vry = (Math.random() - 0.5) * 11;
      s.vrz = (Math.random() - 0.5) * 11;
      s.scale = 0.65 + Math.random() * 1.15;
      s.life = 0;
      s.maxLife = 1.15 + Math.random() * 0.65;
    }
  }

  // ==========================================================================
  // 交互演出状态机变量（零 setTimeout，100% 帧驱动安全可靠）
  // ==========================================================================
  let sparringStage = 0; // 0:未激活 1:三靶已升(0破) 2:(1破) 3:(2破) 4:三击全破展示态
  let frostTargetVal = 0.0;
  let frostCurrent = 0.0;
  let frostBurst = 0.0;
  let fxLightBoost = 0.0;
  let lanceAnim = { active: false, t: 0, start: new THREE.Vector3(), end: new THREE.Vector3() };
  let shockAnim = { active: false, t: 0, x: 0, z: 0 };
  let delayedChime = { pending: false, timer: 0, playFn: null };

  let windMode = 0; // 0:静止巡检 1:风轨穿梭巡航 2:疾风螺旋演练
  let leverAngleTarget = -0.52;
  let leverAngleCurrent = -0.52;
  let trailSampleAcc = 0.0;

  let recordPageIdx = 0;
  let boardLampBoost = 0.0;

  let resonanceTimer = 0.0;

  // --------------------------------------------------------------------------
  // 连通出口（严格调用 H.buildPortalsFromMeta，精准防重叠位置覆盖）
  // --------------------------------------------------------------------------
  const portalOverrides = {
    dorm: { x: -17.0, z: -1.4, spawnX: -14.8, spawnZ: -1.2, radius: 1.85, color: 0x93c5fd },
    cafeteria: { x: -17.0, z: 1.5, spawnX: -14.8, spawnZ: 1.4, radius: 1.85, color: 0xfcd34d },
    dream_duel_arena: { x: 0.0, z: -2.2, spawnX: 0.0, spawnZ: -0.6, radius: 1.75, color: 0x38bdf8 },
    memorial: { x: 17.0, z: 0.2, spawnX: 14.8, spawnZ: 0.2, radius: 2.0, color: 0x6ee7b7 },
  };
  const portalPack = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  // 优化默认出生点：落于砂场前中偏左，入眼即览晶碑、霜阵、艾诺学姐与风系靶场
  portalPack.spawns.default = [-3.2, 1.65];

  // --------------------------------------------------------------------------
  // 4 个微交互热点 & 对应 H.createFloorMarker 地面导引光环
  // --------------------------------------------------------------------------
  const interMarkers = [];
  function addInterMarker(x, z, color, radius = 0.72) {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
    return mk;
  }

  addInterMarker(-1.8, 0.9, 0x38bdf8, 0.82);  // ① 三击冰上切磋
  addInterMarker(9.2, 0.4, 0x34d399, 0.74);   // ② 风系移靶校准
  addInterMarker(-8.8, -1.6, 0xfbbf24, 0.68); // ③ 艾诺比试记录板
  addInterMarker(2.2, -1.8, 0x818cf8, 0.68);  // ④ 演武晶碑·梦境共鸣

  const interactables = [
    {
      id: 'frost_sparring',
      label: '三击冰上切磋·动态霜阵展开',
      prompt: '按 [E] 激活六芒星霜阵 / 施展三击碎冰切磋',
      x: -1.8,
      z: 0.9,
      radius: 2.0,
      onInteract(api) {
        if (sparringStage === 0 || sparringStage === 4) {
          // 启动或重新凝结霜阵 + 升起三座霜晶冰靶
          sparringStage = 1;
          frostTargetVal = 1.0;
          frostBurst = 0.35;
          fxLightBoost = 2.6;
          iceTargets.forEach((t) => {
            t.alive = true;
            t.rise = 0.0;
            t.group.visible = true;
            t.group.position.y = -2.2;
          });
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 2.6, x: 0, y: 1.8, z: -0.6 });
          api.notify('✦ 霜阵展开！六芒星寒冰结界瞬息铺满砂场，三座霜晶冰靶破冰升起——再次按 [E] 施展冰棱三连击！', 4200);
          return;
        }

        // 第 1 / 2 / 3 击：依次发射银蓝冰棱斩击碎对应冰靶
        const hitIdx = sparringStage - 1;
        const target = iceTargets[hitIdx];
        if (target && target.alive) {
          target.alive = false;
          target.group.visible = false;

          // 发射银蓝冰棱斩光束
          const px = api.playerPos ? api.playerPos.x : -1.8;
          const pz = api.playerPos ? api.playerPos.z : 0.9;
          lanceAnim.active = true;
          lanceAnim.t = 0;
          lanceAnim.start.set(px, 1.38, pz);
          lanceAnim.end.set(target.x, 1.35, target.z);

          shockAnim.active = true;
          shockAnim.t = 0;
          shockAnim.x = target.x;
          shockAnim.z = target.z;

          spawnIceExplosion(target.x, 1.42, target.z, 42);
          fxLightBoost = 3.2;
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 2.8, x: target.x, y: 1.5, z: target.z });

          if (sparringStage === 1) {
            sparringStage = 2;
            api.notify('【第一击 · 破左靶】银蓝冰棱精准贯穿左翼霜晶靶，碎冰飞溅！（1/3）', 3200);
          } else if (sparringStage === 2) {
            sparringStage = 3;
            api.notify('【第二击 · 裂中枢】寒芒折光疾斩中枢冰靶，霜纹激荡全场！（2/3）', 3200);
          } else {
            sparringStage = 4;
            frostBurst = 1.0;
            resonanceTimer = Math.max(resonanceTimer, 3.6);
            delayedChime.pending = true;
            delayedChime.timer = 0.24;
            delayedChime.playFn = api.playSfx;
            api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: 0, y: 2.6, z: -1.0 });
            api.notify('✦ 三击全破！寒冰霜阵绽放华丽雪花辉光，艾诺学姐微微颔首：「精准而优雅，希尔维亚。」（再按 [E] 可重凝冰靶）', 4800);
          }
        }
      },
    },
    {
      id: 'wind_target_calibrator',
      label: '风系移动靶魔导校准',
      prompt: '按 [E] 扳动黄铜魔导拉杆·切换风系标靶模式',
      x: 9.2,
      z: 0.4,
      radius: 1.95,
      onInteract(api) {
        windMode = (windMode + 1) % 3;
        leverAngleTarget = windMode === 0 ? -0.52 : windMode === 1 ? 0.0 : 0.56;
        modeLampMats.forEach((m, idx) => {
          m.emissiveIntensity = idx === windMode ? 2.6 : 0.22;
        });
        trainingDummies.forEach((d) => { d.spinBoost = windMode === 2 ? 6.5 : windMode === 1 ? 3.2 : 1.0; });

        if (windMode === 0) {
          api.playSfx('wood');
          api.notify('【风轨校准 · 静止巡检】黄铜齿轮缓停，五枚风系标靶回归基准悬停位，便于校核准星。', 3600);
        } else if (windMode === 1) {
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x34d399, intensity: 2.1, x: 9.4, y: 2.0, z: -2.0 });
          api.notify('【风轨校准 · 风轨穿梭巡航】魔导气流灌注轨道！五枚标靶拖出青绿风尾高速穿梭，靶心准星已点亮！', 4000);
        } else {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x2dd4bf, intensity: 2.8, x: 9.4, y: 2.2, z: -2.2 });
          api.notify('【风轨校准 · 疾风螺旋演练】三阶高速螺旋轨迹开启！风刃呼啸，炼金训练人偶亦随狂风旋身戒备！', 4200);
        }
      },
    },
    {
      id: 'aino_record_board',
      label: '艾诺比试记录板',
      prompt: '按 [E] 翻阅艾诺比试记录板战报',
      x: -8.8,
      z: -1.6,
      radius: 1.65,
      onInteract(api) {
        recordPageIdx = (recordPageIdx + 1) % RECORD_PAGES.length;
        drawRecordBoardPage(boardCanvas, recordPageIdx);
        boardTex.needsUpdate = true;
        boardLampBoost = 2.4;
        api.playSfx('paper');
        api.notify(RECORD_PAGES[recordPageIdx].toast, 4400);
      },
    },
    {
      id: 'monolith_resonance',
      label: '演武晶碑·梦境共鸣',
      prompt: '按 [E] 触碰演武晶碑·激发梦境演武共鸣',
      x: 2.2,
      z: -1.8,
      radius: 1.65,
      onInteract(api) {
        resonanceTimer = 6.2;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 3.4, x: 0, y: 3.6, z: -5.2 });
        api.notify('✦ 梦境共鸣激活！六座霜晶石柱符文环疾转并喷涌冰蓝星辉光柱——步入中央晶碑前即可前往「梦境虚拟决斗场」！', 4600);
      },
    },
  ];

  // --------------------------------------------------------------------------
  // 权威 NPC 彩蛋：艾诺学姐
  // --------------------------------------------------------------------------
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺学姐',
      x: -6.8,
      z: -1.3,
      facing: 1,
      height: 2.4,
      greeting: '希尔维亚，冰系魔力的精准度比蛮力重要得多——来试试三击震碎冰靶吧。',
    },
  ];

  // 临时向量（避免每帧分配对象）
  const _dirVec = new THREE.Vector3();
  const _midVec = new THREE.Vector3();
  const _upVec = new THREE.Vector3(0, 1, 0);
  const _flagTint = new THREE.Color();

  // ==========================================================================
  // 实时帧更新循环（全天候昼夜/五种天气 + 玩家感应 + 创意交互演出）
  // ==========================================================================
  function update(dt, elapsed, env) {
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const sun = env.sunFactor || 0;
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.35;
    const flash = env.lightningFlash || 0;
    const px = env.playerX !== undefined ? env.playerX : 0;
    const pz = env.playerZ !== undefined ? env.playerZ : 0;

    // 1. 延迟和弦音效安全触发（用于三击全破）
    if (delayedChime.pending) {
      delayedChime.timer -= dt;
      if (delayedChime.timer <= 0) {
        delayedChime.pending = false;
        if (typeof delayedChime.playFn === 'function') delayedChime.playFn('chime');
      }
    }

    // 2. 结界霜阵 GLSL 更新 & 玩家足下坐标映射
    frostCurrent += (frostTargetVal - frostCurrent) * Math.min(1, dt * 2.15);
    frostBurst = Math.max(0, frostBurst - dt * 0.55);
    resonanceTimer = Math.max(0, resonanceTimer - dt);
    const resNorm = Math.min(1, resonanceTimer / 3.0);

    frostArenaMat.uniforms.uTime.value = elapsed;
    frostArenaMat.uniforms.uFrostProgress.value = frostCurrent;
    frostArenaMat.uniforms.uFrostBurst.value = frostBurst;
    frostArenaMat.uniforms.uNight.value = night;
    frostArenaMat.uniforms.uDusk.value = dusk;
    frostArenaMat.uniforms.uRain.value = rain;
    frostArenaMat.uniforms.uLightning.value = flash;
    frostArenaMat.uniforms.uResonance.value = resNorm;
    // 将玩家世界坐标映射到霜阵 UV (宽 25.2, 深 9.8, 中心 (0, -0.35))
    frostArenaMat.uniforms.uPlayerUv.value.set(
      THREE.MathUtils.clamp((px / 25.2) + 0.5, -0.2, 1.2),
      THREE.MathUtils.clamp((-(pz + 0.35) / 9.8) + 0.5, -0.2, 1.2)
    );

    // 雨雪天气自动提升砂地与青石板湿面光泽
    sandMat.roughness = THREE.MathUtils.lerp(0.86, 0.32, Math.max(rain * 0.85, frostCurrent * 0.72));
    matCobble.roughness = THREE.MathUtils.lerp(0.74, 0.24, rain);

    // 3. 三击冰靶升起动画 + 冰棱斩光束 + 3D 冰屑粒子物理更新
    for (const t of iceTargets) {
      if (t.alive) {
        t.rise = Math.min(1, t.rise + dt * 2.6);
        const ease = 1 - Math.pow(1 - t.rise, 3);
        t.group.position.y = -2.2 + ease * 2.22;
        t.crownGem.rotation.y = elapsed * 1.9 + t.idx;
        t.haloRing.rotation.z = -elapsed * 2.2 + t.idx;
      }
    }

    if (lanceAnim.active) {
      lanceAnim.t += dt * 4.8;
      if (lanceAnim.t >= 1) {
        lanceAnim.active = false;
        iceLanceMesh.visible = false;
      } else {
        iceLanceMesh.visible = true;
        _dirVec.subVectors(lanceAnim.end, lanceAnim.start);
        const len = Math.max(0.1, _dirVec.length());
        _midVec.addVectors(lanceAnim.start, lanceAnim.end).multiplyScalar(0.5);
        iceLanceMesh.position.copy(_midVec);
        iceLanceMesh.scale.set(1.2 - lanceAnim.t * 0.7, len, 1.2 - lanceAnim.t * 0.7);
        iceLanceMesh.quaternion.setFromUnitVectors(_upVec, _dirVec.normalize());
        lanceMat.opacity = (1 - lanceAnim.t) * 0.95;
      }
    }

    if (shockAnim.active) {
      shockAnim.t += dt * 2.8;
      if (shockAnim.t >= 1) {
        shockAnim.active = false;
        shockRingMesh.visible = false;
      } else {
        shockRingMesh.visible = true;
        shockRingMesh.position.set(shockAnim.x, 0.08, shockAnim.z);
        const sc = 0.4 + shockAnim.t * 3.4;
        shockRingMesh.scale.set(sc, sc, 1);
        shockRingMat.opacity = (1 - shockAnim.t) * 0.85;
      }
    }

    let anyShardDirty = false;
    for (let i = 0; i < SHARD_MAX; i++) {
      const s = shards[i];
      if (!s.active) continue;
      anyShardDirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        shardDummy.position.set(0, -10, 0);
        shardDummy.scale.setScalar(0.001);
        shardDummy.updateMatrix();
        shardInst.setMatrixAt(i, shardDummy.matrix);
        continue;
      }
      s.vy -= 11.8 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      // 落至冰面轻弹
      if (s.y < 0.09) {
        s.y = 0.09;
        s.vy = Math.abs(s.vy) * 0.42;
        s.vx *= 0.76;
        s.vz *= 0.76;
      }
      s.rx += s.vrx * dt;
      s.ry += s.vry * dt;
      s.rz += s.vrz * dt;
      const fade = 1 - Math.pow(s.life / s.maxLife, 1.8);
      shardDummy.position.set(s.x, s.y, s.z);
      shardDummy.rotation.set(s.rx, s.ry, s.rz);
      shardDummy.scale.setScalar(Math.max(0.01, s.scale * fade));
      shardDummy.updateMatrix();
      shardInst.setMatrixAt(i, shardDummy.matrix);
    }
    if (anyShardDirty) shardInst.instanceMatrix.needsUpdate = true;

    fxLightBoost = Math.max(0, fxLightBoost - dt * 1.9);
    arenaFxLight.intensity = 0.25 + frostCurrent * (1.25 + night * 0.8) + fxLightBoost + frostBurst * 2.5;

    // 4. 八方雕花魔导结界方尖碑 + 悬浮符文环 + GLSL 星辉光柱
    const pillarSpeed = 1.0 + resNorm * 4.8 + frostBurst * 3.5;
    obeliskRuneLineMat.opacity = Math.min(1.0, 0.42 + night * 0.34 + resNorm * 0.48 + frostBurst * 0.38);
    for (const p of frostPillars) {
      p.ringOuter.rotation.y += dt * 0.75 * pillarSpeed;
      p.ringInner.rotation.z -= dt * 1.25 * pillarSpeed;
      const hover = Math.sin(elapsed * 2.1 + p.phase) * 0.14;
      p.ringOuter.position.y = p.baseY + hover;
      p.ringInner.position.y = p.baseY - hover * 0.6;
      p.crystalMat.emissiveIntensity = 0.52 + night * 0.55 + resNorm * 1.35 + frostBurst * 1.1;
      p.haloMat.opacity = Math.min(0.95, 0.42 + night * 0.34 + resNorm * 0.42 + flash * 0.2);
      p.beamMat.uniforms.uTime.value = elapsed;
      p.beamMat.uniforms.uIntensity.value = 0.08 + night * 0.09 + resNorm * 0.56 + frostBurst * 0.42;
      p.beam.scale.set(1 + resNorm * 0.35, 0.7 + resNorm * 0.55, 1 + resNorm * 0.35);
    }

    // 5. 中央「演武晶碑」旋转悬浮与星辉体积光柱
    const monoSpeed = 1.0 + resNorm * 3.8;
    monolithFloat.position.y = 3.18 + Math.sin(elapsed * 1.65) * 0.16 + resNorm * 0.38;
    mainObelisk.rotation.y += dt * 0.42 * monoSpeed;
    monoRingOuter.rotation.z += dt * 0.55 * monoSpeed;
    monoRingOuter.rotation.y += dt * 0.32 * monoSpeed;
    monoRingInner.rotation.x -= dt * 0.78 * monoSpeed;
    monoRingInner.rotation.y -= dt * 0.46 * monoSpeed;
    subShards.forEach((sh, i) => {
      const a = elapsed * (0.65 * monoSpeed) + (i / 4) * Math.PI * 2;
      sh.position.set(Math.cos(a) * 1.42, Math.sin(elapsed * 2.2 + i) * 0.36, Math.sin(a) * 1.42);
      sh.rotation.y = -a;
    });
    monolithCrystalMat.emissiveIntensity = 0.72 + night * 0.62 + resNorm * 1.4 + flash * 0.9;
    monolithLight.intensity = 2.4 + night * 1.6 + resNorm * 2.8 + Math.sin(elapsed * 3.0) * 0.25;
    monolithShaft.setState(
      dusk > 0.45 ? 0x93c5fd : 0x7dd3fc,
      0.16 + night * 0.14 + resNorm * 0.28 + flash * 0.15,
      elapsed
    );

    // 6. 创意亮点②：风系移动靶 + 3D 魔导风轨 + 齿轮拉杆 + 炼金木人偶
    leverAngleCurrent += (leverAngleTarget - leverAngleCurrent) * Math.min(1, dt * 8.5);
    leverPivot.rotation.x = leverAngleCurrent;
    const gearSpd = windMode === 0 ? 0.25 : windMode === 1 ? 2.4 : 6.2;
    for (const g of calGears) g.group.rotation.z += dt * gearSpd * g.ratio;

    const targetRetOpacity = windMode === 0 ? 0.0 : windMode === 1 ? 0.68 : 0.95;
    reticleMat.opacity += (targetRetOpacity - reticleMat.opacity) * Math.min(1, dt * 6.0);
    railGlowMat.opacity = (windMode === 0 ? 0.24 : windMode === 1 ? 0.56 : 0.85) + night * 0.2;
    windRangeLight.intensity = (windMode === 0 ? 0.9 : windMode === 1 ? 2.0 : 3.2) + night * 0.8;

    const speedU = windMode === 0 ? 0.0 : windMode === 1 ? 0.34 : 0.68;
    trailSampleAcc += dt;
    const shouldSampleTrail = trailSampleAcc >= 0.028;
    if (shouldSampleTrail) trailSampleAcc = 0;
    vaneRotor.rotation.y += dt * (1.2 + wind * 3.8 + windMode * 3.2);
    iceFloat1.rotation.y = elapsed * 0.4;
    iceFloat2.rotation.y = -elapsed * 0.55;

    for (const wt of windTargets) {
      if (windMode === 0) {
        wt.u += (wt.baseU - wt.u) * Math.min(1, dt * 3.8);
      } else {
        wt.u += wt.dir * speedU * dt;
        if (wt.u > 0.98) { wt.u = 0.98; wt.dir = -1; }
        if (wt.u < 0.02) { wt.u = 0.02; wt.dir = 1; }
      }
      const pos = sampleWindTrack(wt.u, windMode, elapsed);
      wt.group.position.set(pos.x, pos.y, pos.z);
      wt.group.rotation.y = Math.sin(elapsed * (windMode === 2 ? 4.2 : 1.4) + wt.baseU * 5) * 0.22;
      wt.reticle.rotation.z += dt * (windMode === 2 ? 5.2 : 2.1);
      const wingFlap = Math.sin(elapsed * (4.0 + windMode * 5.0) + wt.baseU * 8) * (0.12 + windMode * 0.14);
      wt.wingL.rotation.x = wingFlap;
      wt.wingR.rotation.x = -wingFlap;

      // 定频更新 6 节风尾拖影（复用 Vector3，零 GC 且全帧率长度一致）
      if (shouldSampleTrail) {
        const reused = wt.trailHistory.pop();
        reused.set(pos.x, pos.y, pos.z);
        wt.trailHistory.unshift(reused);
      }
      for (let k = 0; k < wt.trailNodes.length; k++) {
        const tn = wt.trailNodes[k];
        tn.visible = windMode > 0;
        if (tn.visible) tn.position.copy(wt.trailHistory[k]);
      }
    }

    // 炼金木人偶受风速、靶场模式与玩家接近反应
    for (const d of trainingDummies) {
      d.spinBoost = Math.max(0, d.spinBoost - dt * 1.4);
      const nearDist = Math.hypot(px - d.x, pz - d.z);
      const nearReact = nearDist < 4.0 ? (1 - nearDist / 4.0) * 2.2 : 0;
      const sway = Math.sin(elapsed * (2.2 + wind * 2.6) + d.phase) * (0.14 + wind * 0.24 + windMode * 0.16);
      d.upper.rotation.y = sway + Math.sin(elapsed * 7.5 + d.phase) * (d.spinBoost * 0.16 + nearReact * 0.22);
      d.upper.rotation.z = Math.cos(elapsed * 3.1 + d.phase) * (0.04 + windMode * 0.04);
    }

    // 7. 迎风校旗 GLSL 着色器更新（随风力与昼夜色温自然变化）
    if (dusk > 0.45) _flagTint.setHex(0xffd2a8);
    else if (night > 0.45) _flagTint.setHex(0x9ab8e8);
    else _flagTint.setHex(0xffffff);
    for (const fm of flagMaterials) {
      fm.uniforms.uTime.value = elapsed;
      fm.uniforms.uWind.value = wind + windMode * 0.22;
      fm.uniforms.uTint.value.copy(_flagTint);
    }

    // 8. 艾诺比试记录板提灯脉冲 + 远景钟塔指针与彩窗昼夜亮度
    boardLampBoost = Math.max(0, boardLampBoost - dt * 1.15);
    const bLvl = 0.55 + dusk * 0.65 + night * 0.95 + boardLampBoost;
    boardLampMat.emissiveIntensity = bLvl * 1.9;
    boardLampHaloMat.opacity = Math.min(0.95, bLvl * 0.48);
    boardLight.intensity = bLvl * 1.65;

    clockMat.emissiveIntensity = 0.32 + dusk * 0.65 + night * 1.05 + flash * 0.9;
    frostGlassMat.emissiveIntensity = 0.35 + sun * 0.35 + dusk * 0.55 + night * 0.85 + flash * 1.2;
    handMin.rotation.z = -elapsed * 0.08 - 0.6;
    handHour.rotation.z = -elapsed * 0.008 - 2.1;
    nearAlpineMat.color.copy(_flagTint);
    farAlpineMat.color.copy(_flagTint);

    // 9. 出口拱门徽晶、路灯、石灯笼、树木、地面引导光环、飘浮冰晶更新
    for (const gh of gateHalos) {
      const glv = 0.75 + night * 0.75 + dusk * 0.35 + Math.sin(elapsed * 2.4) * 0.15;
      gh.gemMat.emissiveIntensity = glv * 1.6;
      gh.haloMat.opacity = Math.min(0.9, glv * 0.48);
    }
    for (const l of lamps) l.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const t of trees) t.update(elapsed, env);
    for (const m of portalPack.markers) m.update(elapsed);
    for (const m of interMarkers) m.update(elapsed);

    const posAttr = dustGeo.attributes.position;
    const windDrift = 0.35 + wind * 1.35 + windMode * 0.35;
    for (let i = 0; i < dustCount; i++) {
      let x = posAttr.getX(i) + windDrift * dt * 0.65;
      let y = posAttr.getY(i) + Math.sin(elapsed * 1.2 + dustSeed[i]) * dt * 0.28 + resNorm * dt * 0.8;
      if (x > 18) x = -18;
      if (y > 8.4) y = 0.4;
      posAttr.setXYZ(i, x, y, posAttr.getZ(i));
    }
    posAttr.needsUpdate = true;
    dustMat.opacity = Math.min(0.95, 0.38 + night * 0.32 + frostCurrent * 0.24 + resNorm * 0.25);
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs,
    update,
    dispose() {
      delayedChime.pending = false;
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["training_field"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["training_field"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/training_field/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零模块导入语句、零新增点光源、全 Canvas 兜底与全 tracker 回收）：
 *   1. 雪峰结界全景环幕（H.createPaintedBackdropPlane · 96×36 弧形环幕）
 *      挂载 assets/world3d/backdrops/training_field_far.webp（fallbackType: 'alpine'），
 *      结合 1080p 英雄视角（height 5.2 / dist 15.6 / fov 37 / lookY 2.3）与远景仰拍精确校准
 *      position.y = 10.6 / z = -54 / curveRadius = 62，使雪峰群岭与魔导天幕在后墙上方壮阔露头；
 *      同时遍历 built.group 可逆隐藏确有穿帮的远山低模锥体占位（dispose 100% 复原 prevVisible）。
 *   2. 高空双层结界魔导穹顶星环（冰青 #93c5fd × 淡金 #e5c16b）：
 *      - 主演武结界穹顶星环：缓倾 0.14 rad，360° 完整闪耀于 1080p 英雄视角上空，
 *        配程序化符文星盘环带、12 枚冰晶菱星、8 枚淡金星钻、4 道极细穹顶结界经弧与星芒微粒。
 *      - 高空雪峰苍穹星冠双环：呼应远景雪峰与学院主钟塔尖顶，贯通极细冰青天穹光丝。
 *   3. 飘逸冰青/淡金远景光雾飘带 + 双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化结界星盘符文环带贴图（冰青 + 淡金六角结界印，Node 无 DOM 安全降级返回 null） */
function createBarrierRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层纤细冰青/香槟金结界轨道线
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 24); ctx.lineTo(w, 24);
  ctx.moveTo(0, h - 24); ctx.lineTo(w, h - 24);
  ctx.stroke();

  // 72 等分魔导星盘细刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 16 : mid ? 10 : 5;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.88)'
      : 'rgba(147, 197, 253, 0.64)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 12 组圣阿斯拉演武结界六角菱星徽记
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.90)'
      : 'rgba(186, 230, 253, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
      const rx = cx + Math.cos(a) * 20;
      const ry = cy + Math.sin(a) * 20;
      if (k === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();

    // 内层冰晶星芒十字
    ctx.strokeStyle = isGold
      ? 'rgba(254, 249, 195, 0.96)'
      : 'rgba(238, 246, 255, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 两侧魔力节点圆环
    const leftX = i * segW + 18;
    const rightX = (i + 1) * segW - 18;
    ctx.fillStyle = isGold
      ? 'rgba(229, 193, 107, 0.78)'
      : 'rgba(147, 197, 253, 0.80)';
    for (const gx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和远景水平光雾飘带贴图（四边羽化无硬边） */
function createMistRibbonTexture(THREE, tracker, warm = false) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const blobs = [
    [0.20, 0.54, 0.22, 0.34, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.56],
    [0.62, 0.50, 0.26, 0.38, 0.48],
    [0.80, 0.55, 0.20, 0.32, 0.35],
  ];
  const coreRgb = warm ? '254, 243, 206' : '238, 246, 255';
  const midRgb = warm ? '229, 193, 107' : '147, 197, 253';

  for (const [bx, by, rx, ry, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(${coreRgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${midRgb}, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${midRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建双层逆向旋转结界魔导穹顶星环组件（冰青外环 + 香槟淡金内环 + 可选穹顶结界经弧 + 轨迹光点）
 */
function buildBarrierDomeRingAssembly(THREE, tracker, {
  outerRadius = 15.0,
  innerRadius = 11.8,
  innerOffsetY = 0.88,
  outerTube = 0.072,
  innerTube = 0.056,
  outerStarCount = 12,
  innerGemCount = 8,
  sparkCount = 36,
  withRuneBand = true,
  withDomeRibs = false,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.064,
  innerSpeed = -0.092,
} = {}) {
  const root = new THREE.Group();
  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青结界主环与伴生细环 ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.56, false);

  const cyanFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.40, false);

  const cyanRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    cyanMainMat
  );
  cyanRingMain.rotation.x = Math.PI * 0.5;
  cyanRingMain.renderOrder = 1;

  const cyanRingOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.64, outerTube * 0.42, 8, 96)),
    cyanFineMat
  );
  cyanRingOut.rotation.x = Math.PI * 0.5;
  cyanRingOut.renderOrder = 1;

  const cyanRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.56, outerTube * 0.36, 8, 84)),
    cyanFineMat
  );
  cyanRingIn.rotation.x = Math.PI * 0.5;
  cyanRingIn.renderOrder = 1;

  outerPivot.add(cyanRingMain, cyanRingOut, cyanRingIn);

  // 可选：精致星盘符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.44, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.38, outerRadius - 1.38, 0.88, 72, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.44;
    bandMesh.renderOrder = 1;
    outerPivot.add(bandMesh);
  }

  // 可选：结界穹顶 4 道纤细弧形光肋（勾勒演武结界半穹顶轮廓，极低不透明度保持天际通透）
  if (withDomeRibs) {
    const ribMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.16, false);
    const ribGeo = tracker.geo(new THREE.TorusGeometry(outerRadius * 0.99, outerTube * 0.38, 6, 48, Math.PI));
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.rotation.y = (r / 4) * Math.PI;
      rib.scale.set(1, 0.38, 1);
      rib.renderOrder = 0;
      outerPivot.add(rib);
    }
  }

  // 外环菱星冰晶节点
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.25, 0));
  const starWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.86, false);

  const starCyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.50,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.50, false) : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerStarCount / 4)) === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isCardinal ? starWhiteMat : cyanMainMat);
    const scaleBase = isCardinal ? 1.25 : 0.80;
    star.scale.set(0.72 * scaleBase, 1.82 * scaleBase, 0.72 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = 1;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.79, scaleBase });

    if (starCyanHaloMat) {
      const sp = new THREE.Sprite(starCyanHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isCardinal ? 2.75 : 1.70;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = 1;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金魔导星环（逆向缓转） ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.52, true);

  const goldFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const goldRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 84)),
    goldMainMat
  );
  goldRingMain.rotation.x = Math.PI * 0.5;
  goldRingMain.renderOrder = 1;

  const goldRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.52, innerTube * 0.42, 8, 72)),
    goldFineMat
  );
  goldRingIn.rotation.x = Math.PI * 0.5;
  goldRingIn.renderOrder = 1;
  innerPivot.add(goldRingMain, goldRingIn);

  // 6 段淡金外弧刻度段
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.50, innerTube * 0.44, 8, 18, Math.PI * 0.21));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldFineMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    arc.renderOrder = 1;
    innerPivot.add(arc);
  }

  // 内环淡金星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.46, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;

    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.84, 1.52, 0.84);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = 1;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(1.85, 1.85, 1);
      sp.renderOrder = 1;
      innerPivot.add(sp);
    }
  }

  // 双轨悬浮星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0x93c5fd);
  const cWhite = new THREE.Color(0xeef6ff);
  const cGold = new THREE.Color(0xe5c16b);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.24
      : outerRadius + ((i % 7) - 3) * 0.22;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.31 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 1.9) * 0.32;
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
    size: 0.70,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.76, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.renderOrder = 1;
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const sunF = env.sunFactor ?? 1;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.22) * 0.022;

    const dayScale = 0.68 + sunF * 0.06 + duskF * 0.24 + nightF * 0.56;
    const fogAtten = Math.max(0.45, 1.0 - fog * 0.36);
    const pulse = 0.90 + 0.10 * Math.sin(elapsed * 1.48);
    const lum = Math.min(1.40, dayScale * fogAtten * pulse + flash * 0.55);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const goldBoost = entry.isGold ? (1.0 + duskF * 0.20 + nightF * 0.12) : 1.0;
      entry.mat.opacity = Math.min(0.95, entry.baseOp * lum * goldBoost);
    }

    for (let i = 0; i < outerStars.length; i++) {
      const s = outerStars[i];
      const tw = 0.88 + 0.18 * Math.sin(elapsed * 2.15 + s.phase);
      s.mesh.rotation.y = elapsed * 0.88 + s.phase;
      s.mesh.scale.set(0.72 * s.scaleBase * tw, 1.82 * s.scaleBase * tw, 0.72 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/**
 * 可逆扫描并隐藏 built.group 中确属远山低模锥体占位的网格（世界坐标 z <= -32 的 ConeGeometry），
 * 完整保留 3D 哥特大钟塔（z = -25.5）、辅塔（z = -24.5）、石墩覆雪帽、拱门檐顶与交互标的。
 */
function hidePlaceholderFarCones(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  const tmpWorldPos = new THREE.Vector3();
  if (typeof built.group.updateMatrixWorld === 'function') {
    built.group.updateMatrixWorld(true);
  }
  built.group.traverse((obj) => {
    if (
      obj &&
      obj.isMesh &&
      obj.geometry &&
      obj.geometry.type === 'ConeGeometry'
    ) {
      obj.getWorldPosition(tmpWorldPos);
      if (tmpWorldPos.z <= -32) {
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  });
  return hidden;
}

/* ============================================================================
 * 远景精修主入口：enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_far_layer';

  // 1. 可逆扫描远山低模占位（dispose() 100% 复原 prevVisible）
  const hiddenCones = hidePlaceholderFarCones(THREE, built);

  // 2. 挂载雪峰结界全景弧形环幕（96×36，curveRadius 62）
  //    精准对齐 1080p 英雄视角（top y ≈ 14.9m, 后墙投影 y ≈ 2.0m）与远景仰拍（中轴 y ≈ 10.6m），
  //    使雪峰、冰晶山脊与结界远景在后墙与建筑缝隙间壮阔露头
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/training_field_far.webp',
    fallbackType: 'alpine',
    width: 96,
    height: 36,
    curveRadius: 62,
    fog: false,
    edgeFade: true,
    opacity: 0.98,
    tint: 0xf2f8ff,
    emissiveIntensity: 0.44,
    parallax: 0.24,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(0, 10.6, -54.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 远景雪原过渡裙带（柔和衔接 outerGround 后沿 z=-37 与环幕 z=-54，杜绝地平线缝隙）
  const horizonSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdce8f7,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: true,
  }));
  const horizonSnowSkirt = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(92, 20)),
    horizonSnowMat
  );
  horizonSnowSkirt.rotation.x = -Math.PI * 0.5;
  horizonSnowSkirt.position.set(0, -0.07, -45.5);
  horizonSnowSkirt.renderOrder = -8;
  group.add(horizonSnowSkirt);

  // 3. 飘逸冰青 / 淡金远景光雾飘带与天穹圣晶辉光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const cyanMistTex = createMistRibbonTexture(THREE, tracker, false);
  const goldMistTex = createMistRibbonTexture(THREE, tracker, true);
  const mistRibbons = [];

  const ribbonSpecs = [
    { x: -24, y: 4.8, z: -45.5, w: 34, h: 6.4, baseOp: 0.16, warm: false, phase: 0.4 },
    { x: 0,   y: 5.6, z: -46.8, w: 44, h: 7.4, baseOp: 0.17, warm: false, phase: 1.8 },
    { x: 25,  y: 5.0, z: -45.2, w: 34, h: 6.4, baseOp: 0.15, warm: false, phase: 3.2 },
    { x: -14, y: 9.8, z: -48.0, w: 36, h: 6.6, baseOp: 0.12, warm: true,  phase: 4.4 },
    { x: 16,  y: 10.4, z: -47.6, w: 36, h: 6.6, baseOp: 0.12, warm: true,  phase: 5.6 },
    { x: 0,   y: 13.8, z: -49.2, w: 46, h: 7.2, baseOp: 0.10, warm: false, phase: 2.5 },
  ];

  for (let i = 0; i < ribbonSpecs.length; i++) {
    const sp = ribbonSpecs[i];
    const tex = sp.warm ? goldMistTex : cyanMistTex;
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      ...(tex ? { map: tex } : {}),
      color: sp.warm ? 0xfef3c7 : 0xeef6ff,
      transparent: true,
      opacity: tex ? sp.baseOp : sp.baseOp * 0.38,
      blending: sp.warm ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
    mesh.position.set(sp.x, sp.y, sp.z);
    mesh.renderOrder = -4;
    group.add(mesh);
    mistRibbons.push({ mesh, mat, spec: sp, hasTex: !!tex });
  }

  // 天穹柔和冰青圣晶光晕
  let zenithAura = null;
  let zenithAuraMat = null;
  if (glowTex) {
    zenithAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithAura = new THREE.Sprite(zenithAuraMat);
    zenithAura.position.set(0, 17.5, -48.5);
    zenithAura.scale.set(42, 22, 1);
    zenithAura.renderOrder = -4;
    group.add(zenithAura);
  }

  // 4. 高空双层结界魔导穹顶星环
  const runeBandTex = createBarrierRuneBandTexture(THREE, tracker);

  // 4.1 主演武结界穹顶星环（微前倾 0.14 rad，360° 优雅现身于 1080p 英雄视角高空与远景中枢）
  const primaryDomeRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 15.0,
    innerRadius: 11.8,
    innerOffsetY: 0.85,
    outerTube: 0.074,
    innerTube: 0.056,
    outerStarCount: 12,
    innerGemCount: 8,
    sparkCount: isSoftware ? 20 : 36,
    withRuneBand: true,
    withDomeRibs: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.064,
    innerSpeed: -0.094,
  });
  primaryDomeRings.group.position.set(0, 10.6, -36.0);
  primaryDomeRings.group.rotation.x = 0.14;
  group.add(primaryDomeRings.group);

  // 4.2 高空雪峰星冠副环（广角远景聚焦雪峰苍穹结界顶冠）
  const crownRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 11.2,
    innerRadius: 8.4,
    innerOffsetY: 0.90,
    outerTube: 0.062,
    innerTube: 0.048,
    outerStarCount: 8,
    innerGemCount: 6,
    sparkCount: isSoftware ? 14 : 24,
    withRuneBand: false,
    withDomeRibs: false,
    glowTex,
    outerSpeed: -0.052,
    innerSpeed: 0.084,
  });
  crownRings.group.position.set(0, 21.6, -42.5);
  group.add(crownRings.group);

  // 贯通上下结界星环的极细冰青天穹光丝
  const spireFilamentMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireFilament = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.22, 14.5, 10, 1, true)),
    spireFilamentMat
  );
  spireFilament.position.set(0, 18.8, -41.5);
  spireFilament.renderOrder = 1;
  group.add(spireFilament);

  // 5. 高空双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const farMotesMain = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 124,
    width: 48,
    height: 15,
    depth: 14,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 26,
    opacity: 0.72,
    speed: 0.24,
    seed: 317,
  });
  farMotesMain.position.set(0, 10.2, -28.0);
  if (farMotesMain.points) {
    farMotesMain.points.renderOrder = 2;
  }
  group.add(farMotesMain);

  const farMotesUpper = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 36,
    height: 14,
    depth: 10,
    colors: [0xeef6ff, 0x93c5fd, 0xe5c16b, 0xbae6fd],
    size: 28,
    opacity: 0.66,
    speed: 0.20,
    seed: 509,
  });
  farMotesUpper.position.set(0, 19.2, -40.5);
  if (farMotesUpper.points) {
    farMotesUpper.points.renderOrder = 2;
  }
  group.add(farMotesUpper);

  // ==========================================================================
  // 预分配临时色值对象，确保 update() 全程零 GC 分配
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xeef6ff);
  const mistDuskCol = new THREE.Color(0xffd7b0);
  const mistNightCol = new THREE.Color(0x5d86d6);
  const goldDayCol = new THREE.Color(0xfef3c7);
  const goldDuskCol = new THREE.Color(0xfde68a);
  const goldNightCol = new THREE.Color(0x93c5fd);
  const auraDayCol = new THREE.Color(0x93c5fd);
  const auraDuskCol = new THREE.Color(0xfde68a);
  const auraNightCol = new THREE.Color(0x60a5fa);
  const snowDayCol = new THREE.Color(0xdce8f7);
  const snowDuskCol = new THREE.Color(0xcfbcd0);
  const snowNightCol = new THREE.Color(0x476294);
  const tmpCol = new THREE.Color();
  const tmpGoldCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.24;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景雪峰环幕视差、昼夜调色与雾气柔融
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.60);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.72);
        backdrop.material.color.lerp(tmpCol, Math.min(0.42, fog * 0.42));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity += flash * 0.46;
      }
    }

    // 远景雪原过渡裙带同步昼夜色温
    tmpCol.copy(snowDayCol);
    if (duskF > 0.01) tmpCol.lerp(snowDuskCol, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(snowNightCol, nightF * 0.78);
    horizonSnowMat.color.copy(tmpCol);

    // 2. 飘逸冰青 / 淡金光雾飘带漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.62);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.68);

    tmpGoldCol.copy(goldDayCol);
    if (duskF > 0.01) tmpGoldCol.lerp(goldDuskCol, duskF * 0.55);
    if (nightF > 0.01) tmpGoldCol.lerp(goldNightCol, nightF * 0.58);

    const windBoost = 0.78 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * 0.14 * windBoost + sp.phase) * 4.4;
      r.mesh.position.x = sp.x + drift + camX * 0.16;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.22 + sp.phase) * 0.32;
      r.mat.color.copy(sp.warm ? tmpGoldCol : tmpCol);
      const texScale = r.hasTex ? 1.0 : 0.38;
      const mistTarget = sp.baseOp * texScale * (0.86 + fog * 1.45 + duskF * 0.24 + nightF * 0.16);
      r.mat.opacity = Math.min(0.36, mistTarget + flash * 0.12);
    }

    if (zenithAura && zenithAuraMat) {
      tmpCol.copy(auraDayCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.65);
      if (nightF > 0.01) tmpCol.lerp(auraNightCol, nightF * 0.55);
      zenithAuraMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(safeElapsed * 0.92);
      zenithAuraMat.opacity = Math.min(0.42, (0.15 + duskF * 0.08 + nightF * 0.13 + flash * 0.22) * breath);
      zenithAura.position.x = camX * 0.18;
    }

    // 3. 高空双层结界魔导穹顶星环旋流与呼吸
    primaryDomeRings.group.position.y = 10.6 + Math.sin(safeElapsed * 0.52) * 0.20;
    primaryDomeRings.group.rotation.x = 0.14 + Math.cos(safeElapsed * 0.20) * 0.018;
    crownRings.group.position.y = 21.6 + Math.cos(safeElapsed * 0.46) * 0.26;
    primaryDomeRings.update(safeElapsed, env);
    crownRings.update(safeElapsed, env);

    spireFilamentMat.opacity = Math.min(
      0.40,
      (0.11 + duskF * 0.06 + nightF * 0.15 + flash * 0.20)
        * (0.86 + 0.14 * Math.sin(safeElapsed * 1.85))
        * Math.max(0.42, 1.0 - fog * 0.38)
    );

    // 4. 高空体积雪晶与淡金魔力尘
    farMotesMain.update(safeDt, safeElapsed, env);
    farMotesUpper.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenCones.length; i++) {
      try {
        if (hiddenCones[i].obj) hiddenCones[i].obj.visible = hiddenCones[i].prevVisible;
      } catch (_) {}
    }
    hiddenCones.length = 0;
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
 * js/world3d/layers/training_field/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 近景框景、中景立面解积木化与水镜/接触阴影层（Near Layer）
 *
 * 设计铁律：
 *   1. 绝对零模块导入语句、绝对零新增点光源、零每帧 GC 对象分配
 *   2. 严守雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#93c5fd) · 香槟金 (#e5c16b) 统一学院色系
 *   3. 前景框景严格布置于 z > walkBounds.maxZ + 0.55（实布 z = 5.35..6.05，左右外沿 |x| >= 5.75m），
 *      绝不遮挡中央行走通道与 hero / near / props / far 四机位视野，绝不干扰基底霜阵与风系移动靶
 *   4. 全场 PBR ashlar/marble 凹凸质感解积木化 + 3 处融雪反光冰水镜滩（含主角踏水涟漪）+ 全场接触阴影扎根
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 3.0,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，前景框景严格布于前界沿之外（5.35..6.05m）

  // --------------------------------------------------------------------------
  // PBR 石材与学院统一材质（worldTex.pbrMaps('ashlar' | 'marble') 凹凸/粗糙度增强）
  // --------------------------------------------------------------------------
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('ashlar')) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const stoneWallTex = worldTex && typeof worldTex.stoneWall === 'function' ? safeTex(() => worldTex.stoneWall('porcelain')) : null;

  const sharedMats = {
    marblePorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(stoneWallTex ? { map: stoneWallTex } : {}),
      ...(marblePbr && marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.022 } : {}),
      ...(marblePbr && marblePbr.normalMap ? { normalMap: marblePbr.normalMap } : {}),
      ...(marblePbr && marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.42,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ddec,
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.032 } : {}),
      ...(ashlarPbr && ashlarPbr.normalMap ? { normalMap: ashlarPbr.normalMap } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.64,
      metalness: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    iceAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1e60d5),
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.14,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641c),
      emissiveIntensity: 0.06,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.84,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.64,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
    pineBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a2d26,
      roughness: 0.90,
      metalness: 0.03,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // R2：电影级前景框景（z >= 5.35 > walkBounds.maxZ + 0.55，留空中央通道与四机位）
  //     左右对称雕花结界石柱檐角 + 猎猎蓝金战旗 + 覆雪矮松柏/寒霜花簇
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'training_field_foreground_frame';
  group.add(fgGroup);

  const fgZArch = Math.max(fgMinZ + 2.30, 5.85);
  const snowRidgeGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  // 2.1 左右对称前景雕花结界石柱檐角（内柱边 |x| ≈ 5.75m，轻吻 1080p 英雄视角极外缘，零侵入中轴与 near/props）
  const fgArchSpecs = [
    { side: -1, x: -8.92, z: fgZArch, ry: 0.22 },
    { side: 1,  x: 8.92,  z: fgZArch, ry: -0.22 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: 5.6,
      height: 8.9,
      frameWidth: 0.44,
      depth: 0.58,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    fgArch.position.set(spec.x, -0.04, spec.z);
    fgArch.rotation.y = spec.ry;

    // 内侧石柱檐枕覆雪、皇家蓝饰条与香槟金垂饰
    const innerPierX = -spec.side * (5.6 * 0.5 + 0.44 * 0.5);
    const snowPillow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    snowPillow.scale.set(0.45, 0.14, 0.40);
    snowPillow.position.set(innerPierX, 5.56, 0.04);

    const shoulderSnow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    shoulderSnow.scale.set(0.54, 0.14, 0.34);
    shoulderSnow.position.set(innerPierX * 0.84, 7.18, 0.02);
    shoulderSnow.rotation.z = spec.side * 0.40;

    const blueCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.16, 0.64)), sharedMats.royalBlue);
    blueCollar.position.set(innerPierX, 5.36, 0);

    const goldDrop = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
    goldDrop.scale.set(0.75, 1.45, 0.75);
    goldDrop.position.set(innerPierX, 5.14, 0.34);

    fgArch.add(snowPillow, shoulderSnow, blueCollar, goldDrop);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 2.2 前景左右底部覆雪矮松柏与冰霜花簇（压稳底角纵深，严格外扩避开中轴与四机位）
  const fgBushSpecs = [
    { x: -6.45, z: Math.max(fgMinZ + 2.05, 5.60), style: 'snowPine',   variant: 'bush', w: 2.55, h: 1.75, d: 1.75, layers: 8, seed: 701 },
    { x: -8.65, z: Math.max(fgMinZ + 1.85, 5.40), style: 'snowPine',   variant: 'bush', w: 2.95, h: 2.15, d: 1.95, layers: 8, seed: 709 },
    { x: -5.85, z: Math.max(fgMinZ + 2.55, 6.10), style: 'frostBloom', variant: 'bush', w: 1.65, h: 1.05, d: 1.30, layers: 6, seed: 719, color: 0xeef6ff },
    { x: -13.6, z: Math.max(fgMinZ + 1.95, 5.50), style: 'snowPine',   variant: 'bush', w: 2.85, h: 2.05, d: 1.95, layers: 7, seed: 727 },
    { x: 6.45,  z: Math.max(fgMinZ + 2.05, 5.60), style: 'snowPine',   variant: 'bush', w: 2.55, h: 1.75, d: 1.75, layers: 8, seed: 809 },
    { x: 8.65,  z: Math.max(fgMinZ + 1.85, 5.40), style: 'snowPine',   variant: 'bush', w: 2.95, h: 2.15, d: 1.95, layers: 8, seed: 821 },
    { x: 5.85,  z: Math.max(fgMinZ + 2.55, 6.10), style: 'frostBloom', variant: 'bush', w: 1.65, h: 1.05, d: 1.30, layers: 6, seed: 827, color: 0xeef6ff },
    { x: 13.6,  z: Math.max(fgMinZ + 1.95, 5.50), style: 'snowPine',   variant: 'bush', w: 2.85, h: 2.05, d: 1.95, layers: 7, seed: 839 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: b.variant,
      style: b.style,
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: b.layers,
      seed: b.seed,
      color: b.color ?? 0xffffff,
      swayAmp: 0.036,
      withShadow: true,
    });
    cluster.position.set(b.x, -0.05, b.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 2.3 前景上沿左右覆雪松枝与冰霜垂枝（全系冷调雪松 + 冰青霜花，杜绝杂色，且高悬 y >= 6.45m 不挡人物与天际）
  function addPineBough(points, radiusStart) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const boughGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, radiusStart, 7, false));
    const boughMesh = new THREE.Mesh(boughGeo, sharedMats.pineBark);
    fgGroup.add(boughMesh);

    for (let i = 1; i < points.length; i++) {
      const [px, py, pz] = points[i];
      const frostBit = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      frostBit.scale.set(0.24, 0.065, 0.14);
      frostBit.position.set(px, py + radiusStart + 0.03, pz);
      fgGroup.add(frostBit);
    }
  }

  const fgZHigh = Math.max(fgMinZ + 2.15, 5.70);
  addPineBough([
    [-8.4, 6.2, fgZHigh - 0.12],
    [-6.9, 7.1, fgZHigh + 0.04],
    [-5.6, 7.55, fgZHigh + 0.16],
  ], 0.072);
  addPineBough([
    [8.4, 6.3, fgZHigh - 0.12],
    [6.95, 7.18, fgZHigh + 0.04],
    [5.65, 7.62, fgZHigh + 0.16],
  ], 0.072);

  const fgCanopySpecs = [
    { x: -6.25, y: 7.45, z: fgZHigh,       style: 'snowPine',   variant: 'canopy', w: 3.15, h: 1.85, d: 1.65, layers: 8, seed: 907, sway: 0.046 },
    { x: -5.45, y: 7.42, z: fgZHigh + 0.18, style: 'frostBloom', variant: 'canopy', w: 1.95, h: 1.25, d: 1.15, layers: 6, seed: 919, color: 0xeef6ff, sway: 0.052 },
    { x: -6.55, y: 7.05, z: fgZHigh - 0.12, style: 'frostBloom', variant: 'vine',   w: 1.30, h: 1.75, d: 0.42, layers: 4, seed: 929, color: 0xeef6ff, sway: 0.056 },
    { x: 6.25,  y: 7.52, z: fgZHigh,       style: 'snowPine',   variant: 'canopy', w: 3.15, h: 1.85, d: 1.65, layers: 8, seed: 941, sway: 0.046 },
    { x: 5.45,  y: 7.50, z: fgZHigh + 0.18, style: 'frostBloom', variant: 'canopy', w: 1.95, h: 1.25, d: 1.15, layers: 6, seed: 953, color: 0xeef6ff, sway: 0.052 },
    { x: 6.55,  y: 7.12, z: fgZHigh - 0.12, style: 'frostBloom', variant: 'vine',   w: 1.30, h: 1.75, d: 0.42, layers: 4, seed: 967, color: 0xeef6ff, sway: 0.056 },
  ];
  for (let i = 0; i < fgCanopySpecs.length; i++) {
    const c = fgCanopySpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: c.variant,
      style: c.style,
      width: c.w,
      height: c.h,
      depth: c.d,
      layers: c.layers,
      seed: c.seed,
      color: c.color ?? 0xffffff,
      swayAmp: c.sway,
      withShadow: false,
    });
    cluster.position.set(c.x, c.y, c.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // 2.4 猎猎蓝金演武战旗（前景石柱内侧 + 中景后侧围墙错位对称悬旗，绝不重叠基底 4 面 GLSL 校旗）
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.54));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 6));

  const bannerSpecs = [
    // 前景对称蓝金演武战旗（牢固锚接于前景石柱内面）
    { x: -5.92, y: 5.58, z: fgZArch - 0.42, ry: 0.22,  width: 0.78, height: 2.35, emblem: 'crystal', phase: 0.4, bracketZ: -0.25 },
    { x: 5.92,  y: 5.58, z: fgZArch - 0.42, ry: -0.22, width: 0.78, height: 2.35, emblem: 'crystal', phase: 2.1, bracketZ: -0.25 },
    // 中景看台与后壁对称圣阿斯拉演武仪旗
    { x: -12.0, y: 4.15, z: -13.95, ry: 0.04,  width: 0.76, height: 2.20, emblem: 'crest',   phase: 1.2, bracketZ: -0.28 },
    { x: -4.0,  y: 4.15, z: -13.95, ry: 0.04,  width: 0.76, height: 2.20, emblem: 'crystal', phase: 3.4, bracketZ: -0.28 },
    { x: 4.0,   y: 4.15, z: -13.95, ry: -0.04, width: 0.76, height: 2.20, emblem: 'crystal', phase: 0.9, bracketZ: -0.28 },
    { x: 12.0,  y: 4.15, z: -13.95, ry: -0.04, width: 0.76, height: 2.20, emblem: 'crest',   phase: 2.8, bracketZ: -0.28 },
  ];

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const mount = new THREE.Group();
    mount.position.set(bs.x, bs.y, bs.z);
    mount.rotation.y = bs.ry;

    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, bs.bracketZ);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.14, bs.bracketZ * 0.92);
    brace.rotation.x = 0.72;
    mount.add(arm, brace);

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.width,
      height: bs.height,
      primaryColor: '#1658eb',
      accentColor: '#e5c16b',
      emblem: bs.emblem,
      pleats: 3,
      foldDepth: 0.072,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    mount.add(banner);
    group.add(mount);
    drapedBanners.push({ banner, phase: bs.phase });
  }

  // ==========================================================================
  // R3：中景阶梯看台、6 座霜晶结界界柱、后拱廊壁、三向出口与石坪边界解积木化
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'training_field_midground_architecture';
  group.add(midGroup);

  // 3.1 6 座霜晶演武界柱精修（PBR 大理石阶梯柱础环 + 四面皇家蓝/淡金凹槽嵌线 + 雕花柱头托檐）
  const pillarCoords = [
    { x: -12.0, z: -3.6, h: 5.5 },
    { x: -5.5,  z: -5.4, h: 6.1 },
    { x: 5.5,   z: -5.4, h: 6.1 },
    { x: 12.0,  z: -3.6, h: 5.5 },
    { x: -9.4,  z: -7.6, h: 6.7 },
    { x: 9.4,   z: -7.6, h: 6.7 },
  ];

  // LatheGeometry 倒角八棱雪瓷柱础环（复用单一几何体降 draw-call 负担）
  const plinthProfile = [
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(1.16, 0.0),
    new THREE.Vector2(1.14, 0.10),
    new THREE.Vector2(1.04, 0.16),
    new THREE.Vector2(1.00, 0.34),
    new THREE.Vector2(0.88, 0.44),
    new THREE.Vector2(0.82, 0.48),
  ];
  const plinthCollarGeo = tracker.geo(new THREE.LatheGeometry(plinthProfile, 8));
  const inlayRibGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.54, 0.06));
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.36, 0.24));
  const capitalRimGeo = tracker.geo(new THREE.BoxGeometry(1.66, 0.11, 1.66));
  const blueBandGeo = tracker.geo(new THREE.BoxGeometry(1.58, 0.07, 1.58));
  const goldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.58, 0.032, 8, 24));

  for (let i = 0; i < pillarCoords.length; i++) {
    const pc = pillarCoords[i];
    const pg = new THREE.Group();
    const baseY = pc.z < -5.7 ? -0.04 : 0.02;
    pg.position.set(pc.x, baseY, pc.z);

    // 倒角大理石雕花柱础
    const collar = new THREE.Mesh(plinthCollarGeo, sharedMats.marblePorcelain);
    collar.rotation.y = Math.PI / 8;
    collar.receiveShadow = true;
    collar.castShadow = true;
    pg.add(collar);

    // 四向皇家蓝凹槽饰板 + 香槟金铆饰
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const rib = new THREE.Mesh(inlayRibGeo, sharedMats.royalBlue);
      rib.position.set(Math.cos(a) * 0.80, 0.62, Math.sin(a) * 0.80);
      rib.rotation.y = -a + Math.PI * 0.5;
      pg.add(rib);

      // 柱头四向雕花牛腿托檐
      const corbel = new THREE.Mesh(corbelGeo, sharedMats.ashlarTrim);
      corbel.position.set(Math.cos(a) * 0.66, pc.h - 0.14 - baseY, Math.sin(a) * 0.66);
      corbel.rotation.y = -a + Math.PI * 0.5;
      pg.add(corbel);
    }

    // 柱腰金环与柱头雪瓷叠檐压顶
    const midGold = new THREE.Mesh(goldCollarGeo, sharedMats.goldTrim);
    midGold.rotation.x = Math.PI * 0.5;
    midGold.position.y = 1.24 - baseY;

    const blueBand = new THREE.Mesh(blueBandGeo, sharedMats.royalBlue);
    blueBand.position.y = pc.h - 0.02 - baseY;

    const capRim = new THREE.Mesh(capitalRimGeo, sharedMats.marblePorcelain);
    capRim.position.y = pc.h + 0.12 - baseY;
    capRim.receiveShadow = true;

    pg.add(midGold, blueBand, capRim);
    midGroup.add(pg);
  }

  // 3.2 左右石砌阶梯观礼看台解积木化（斜角雪瓷护壁叠柱、皇家蓝盾纹腰线、石阶端柱鎏金顶饰）
  const grandstandSpecs = [
    { x: -10.8, z: -8.8, ry: 0.16 },
    { x: 10.8,  z: -8.8, ry: -0.16 },
  ];
  const gsCornerPilGeo = tracker.geo(new THREE.BoxGeometry(0.56, 2.75, 0.56));
  const gsCornerCapGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.16, 0.72));
  const gsFasciaGeo = tracker.geo(new THREE.BoxGeometry(8.56, 0.14, 0.10));
  const gsBlueStripGeo = tracker.geo(new THREE.BoxGeometry(8.46, 0.09, 0.08));
  const gsMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));

  for (let i = 0; i < grandstandSpecs.length; i++) {
    const gs = grandstandSpecs[i];
    const gg = new THREE.Group();
    gg.position.set(gs.x, -0.04, gs.z);
    gg.rotation.y = gs.ry;

    // 两侧阶梯护壁两端增设倒角雪瓷壁柱与鎏金柱顶
    const sideXs = [-4.38, 4.38];
    const sideZs = [0.56, -3.35];
    for (let xi = 0; xi < sideXs.length; xi++) {
      for (let zi = 0; zi < sideZs.length; zi++) {
        const pil = new THREE.Mesh(gsCornerPilGeo, sharedMats.marblePorcelain);
        pil.position.set(sideXs[xi], 1.38, sideZs[zi]);
        pil.castShadow = true;
        pil.receiveShadow = true;
        const cap = new THREE.Mesh(gsCornerCapGeo, sharedMats.ashlarTrim);
        cap.position.set(sideXs[xi], 2.82, sideZs[zi]);
        const orb = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
        orb.position.set(sideXs[xi], 3.04, sideZs[zi]);
        gg.add(pil, cap, orb);
      }
    }

    // 前排石阶立面凹槽石饰带 + 皇家蓝嵌条 + 5 枚淡金菱徽
    const fascia = new THREE.Mesh(gsFasciaGeo, sharedMats.marblePorcelain);
    fascia.position.set(0, 0.56, 0.50);
    const blueStrip = new THREE.Mesh(gsBlueStripGeo, sharedMats.royalBlue);
    blueStrip.position.set(0, 0.34, 0.50);
    gg.add(fascia, blueStrip);

    for (let m = -2; m <= 2; m++) {
      const med = new THREE.Mesh(gsMedallionGeo, sharedMats.goldTrim);
      med.scale.set(0.95, 0.95, 0.36);
      med.position.set(m * 1.65, 0.34, 0.55);
      gg.add(med);
    }

    midGroup.add(gg);
  }

  // 3.3 演武白砂场石坪边界解积木化（PBR 斜角压顶石 + 凹槽蓝金嵌线 + 6 座角墩倒角顶冠）
  function addBeveledCurbRun(x, z, w, d) {
    const run = new THREE.Group();
    run.position.set(x, 0.25, z);
    const coping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.075, d + 0.12)),
      sharedMats.marblePorcelain
    );
    coping.receiveShadow = true;
    coping.castShadow = true;

    const groove = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(w + 0.02, 0.035, d + 0.04)),
      sharedMats.royalBlue
    );
    groove.position.y = -0.055;
    run.add(coping, groove);
    midGroup.add(run);
  }
  // 后界沿左右两段（让出中央晶碑大道 x ∈ [-3.0, 3.0]）
  addBeveledCurbRun(-8.6, -5.85, 11.1, 0.48);
  addBeveledCurbRun(8.6,  -5.85, 11.1, 0.48);
  // 前界沿与左右界沿
  addBeveledCurbRun(0,     5.05, 28.2, 0.48);
  addBeveledCurbRun(-14.2, -4.1, 0.48, 3.5);
  addBeveledCurbRun(-14.2, 3.85, 0.48, 2.4);
  addBeveledCurbRun(14.2,  -3.5, 0.48, 4.6);
  addBeveledCurbRun(14.2,  3.3,  0.48, 3.5);

  // 6 座角墩增补雪瓷叠沿与香槟金边圈
  const cornerPostCoords = [
    [-14.2, -5.85], [14.2, -5.85], [-14.2, 5.05], [14.2, 5.05],
    [-3.0, -5.85],  [3.0, -5.85],
  ];
  const postMoldingGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.10, 0.88));
  const postGoldGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.045, 0.78));
  for (let i = 0; i < cornerPostCoords.length; i++) {
    const [px, pz] = cornerPostCoords[i];
    const mold = new THREE.Mesh(postMoldingGeo, sharedMats.marblePorcelain);
    mold.position.set(px, 0.82, pz);
    const gBand = new THREE.Mesh(postGoldGeo, sharedMats.goldTrim);
    gBand.position.set(px, 0.72, pz);
    midGroup.add(mold, gBand);
  }

  // 3.4 三向出口建筑哥特石券精修（紧贴既有宿舍/食堂/纪念林石门外圈，完全不挡出口通道）
  const exitArchSpecs = [
    { x: -18.02, y: -0.02, z: -1.4, ry: Math.PI * 0.5,  w: 2.38, h: 4.55 },
    { x: -18.02, y: -0.02, z: 1.5,  ry: Math.PI * 0.5,  w: 2.38, h: 4.25 },
    { x: 18.08,  y: -0.02, z: 0.2,  ry: -Math.PI * 0.5, w: 2.78, h: 4.82 },
  ];
  for (let i = 0; i < exitArchSpecs.length; i++) {
    const ea = exitArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: ea.w,
      height: ea.h,
      frameWidth: 0.28,
      depth: 0.36,
      springRatio: 0.66,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(ea.x, ea.y, ea.z);
    arch.rotation.y = ea.ry;
    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 3.5 后方围墙 6 跨斜角哥特窗券石框（透出既有冰霜彩窗光影，彻底消除平直方墙感）
  const backWallArchXs = [-14.0, -10.0, -6.0, 6.0, 10.0, 14.0];
  for (let i = 0; i < backWallArchXs.length; i++) {
    const wallArch = H.createExtrudedGothicArch(tracker, {
      width: 2.45,
      height: 3.35,
      frameWidth: 0.26,
      depth: 0.34,
      springRatio: 0.58,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    wallArch.position.set(backWallArchXs[i], 0.42, -14.28);
    midGroup.add(wallArch);
    gothicArches.push(wallArch);
  }

  // ==========================================================================
  // R4：地坪雪融反光冰水镜滩（3 处安全外缘位 + 主角踏水涟漪）与全场接触阴影扎根
  // ==========================================================================
  // 4.1 3 处雪融冰水镜滩（布于演武场外缘安全行走区，避开中央六芒星霜阵与全部交互符印）
  const puddleSpecs = [
    { x: -12.45, z: 2.35, rx: 1.36, rz: 0.84, ry: 0.22,  color: 0x9ec8f4, opacity: 0.72, seed: 401 },
    { x: -7.40,  z: 2.50, rx: 1.30, rz: 0.80, ry: -0.18, color: 0x93c5fd, opacity: 0.74, seed: 503 },
    { x: 12.25,  z: 1.85, rx: 1.40, rz: 0.86, ry: 0.28,  color: 0x99c6f2, opacity: 0.72, seed: 607 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.036,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 4.2 全场石柱、晶碑、看台转角、风轨靶架、木人偶、长椅与路灯接触阴影（精准匹配砂场 y=0.026 / 石道 y=0.016 / 外雪地 y=-0.044）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 6 座霜晶结界石柱基座
    { x: -12.0, z: -3.6, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -5.5,  z: -5.4, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: 5.5,   z: -5.4, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: 12.0,  z: -3.6, w: 2.75, d: 2.75, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -9.4,  z: -7.6, w: 2.85, d: 2.85, op: 0.44, y: -0.044, shape: 'oval' },
    { x: 9.4,   z: -7.6, w: 2.85, d: 2.85, op: 0.44, y: -0.044, shape: 'oval' },
    // 中央演武晶碑三层石基与护碑双墩
    { x: 0.0,   z: -5.2, w: 6.10, d: 6.10, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -2.2,  z: -4.4, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'rect' },
    { x: 2.2,   z: -4.4, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'rect' },
    // 左右观礼阶梯看台前缘与侧壁转角压地阴影
    { x: -10.8, z: -8.35, w: 9.40, d: 1.50, op: 0.42, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: 10.8,  z: -8.35, w: 9.40, d: 1.50, op: 0.42, y: -0.044, shape: 'rect', ry: -0.16 },
    { x: -15.1, z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: -6.5,  z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: 0.16 },
    { x: 6.5,   z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: -0.16 },
    { x: 15.1,  z: -9.85, w: 1.40, d: 4.50, op: 0.36, y: -0.044, shape: 'rect', ry: -0.16 },
    // 东侧魔导风轨 4 根立柱 + 风向标 + 黄铜校准拉杆台
    { x: 5.20,  z: -1.95, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 7.97,  z: -2.94, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 10.83, z: -2.94, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.60, z: -1.95, w: 0.96, d: 0.96, op: 0.40, y: 0.026, shape: 'oval' },
    { x: 13.90, z: -0.60, w: 0.92, d: 0.92, op: 0.38, y: 0.026, shape: 'oval' },
    { x: 9.20,  z: 0.40,  w: 1.56, d: 1.32, op: 0.44, y: 0.026, shape: 'rect' },
    // 3 座炼金训练木人偶底座
    { x: 6.4,   z: -4.1,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 9.8,   z: -4.3,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    { x: 13.1,  z: -3.9,  w: 1.62, d: 1.62, op: 0.42, y: 0.026, shape: 'oval' },
    // 西侧原有兵器架、冰水桶、艾诺记录板与 2 张原有观战长椅
    { x: -12.2,  z: -1.6,  w: 2.75, d: 1.05, op: 0.42, y: 0.026, shape: 'rect', ry: 0.35 },
    { x: -13.35, z: -0.35, w: 1.48, d: 1.48, op: 0.44, y: 0.026, shape: 'oval' },
    { x: -8.8,   z: -2.45, w: 2.75, d: 1.15, op: 0.44, y: 0.026, shape: 'rect', ry: 0.22 },
    { x: -10.8,  z: -4.6,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: 0.14 },
    { x: 3.4,    z: -4.6,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: -0.12 },
    // 4 根高大校旗石座、4 盏路灯与 4 座石灯笼
    { x: -15.4, z: -7.8, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -3.8,  z: -8.6, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 3.8,   z: -8.6, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: 15.4,  z: -7.8, w: 1.25, d: 1.25, op: 0.40, y: -0.044, shape: 'oval' },
    { x: -14.8, z: 4.6,  w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 14.8,  z: 4.6,  w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -15.6, z: -4.2, w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 15.6,  z: -4.2, w: 1.35, d: 1.35, op: 0.38, y: -0.044, shape: 'oval' },
    { x: -3.6,  z: -5.8, w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 3.6,   z: -5.8, w: 1.15, d: 1.15, op: 0.38, y: -0.044, shape: 'oval' },
    { x: 16.8,  z: -1.6, w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    { x: 16.8,  z: 2.0,  w: 1.15, d: 1.15, op: 0.38, y: 0.016,  shape: 'oval' },
    // 6 座界沿角墩、4 座前景雪护墩与 3 处出口门柱
    { x: -14.2, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -14.2, z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 14.2,  z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -3.0,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: 3.0,   z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: -0.044, shape: 'rect' },
    { x: -11.5, z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: -7.2,  z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 7.2,   z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: 11.5,  z: 5.25,  w: 1.05, d: 1.05, op: 0.36, y: -0.044, shape: 'oval' },
    { x: -18.4, z: -2.55, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: -0.25, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 0.35,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 2.65,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: -1.15, w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: 1.55,  w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
  ];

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
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // R7：每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 前景雪松与冰霜枝簇随风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(safeElapsed, env);
    }

    // 2. 哥特拱券石框昼夜/闪电响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 皇家蓝金演武战旗随风错相摆动
    const bannerStrength = 0.44 + wind * 1.55;
    for (let i = 0; i < drapedBanners.length; i++) {
      const item = drapedBanners[i];
      item.banner.sway(safeElapsed + item.phase, bannerStrength);
    }

    // 4. 融雪反光冰水镜滩 + 主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeElapsed, env);
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.32) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeElapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影昼夜响应与覆雪/冰晶饰面微光
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = 0.05 + flash * 0.44;
    sharedMats.iceAccent.emissiveIntensity = 0.22 + nightF * 0.42 + flash * 0.65;
  }

  function dispose() {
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
 * js/world3d/layers/training_field/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 结界演武训练场 — 英雄级细致物品景、次级微细节与原著感微交互层（Props Layer）
 *
 * 严格遵循零模块导入、零新增点光源、全 Canvas 兜底、零每帧 GC 与全器物配接触阴影铁律：
 *   1. 精雕演武武器架（定制 LatheGeometry / ExtrudeGeometry 骑士练习长剑、冰晶仪典矛、实木魔杖与黄铜护手槽架）
 *   2. 符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（与基底中心 (0, -0.35) 大阵同心协调）
 *   3. 碎冰击痕与斜插寒霜冰簇（含程序化霜裂剑痕贴图、斜插晶棱与交互冰波响应）
 *   4. 备战实木铸铁长椅 + 伴生雕花小茶几 + 精装《魔导演武守则》书堆（H.createDetailedBookstack）+ 温热备战茶组（H.createTeaServiceSet）
 *   5. 4 盏对称银蓝结界魔晶灯柱（H.createCarvedLanternPost，严格 withLight: false，晶核呼吸微颤）
 *   6. 4 座石砌寒霜花坛（H.createLayeredFoliageCluster flowerbed）、散落残雪/演武石砾/书笺（H.createGroundScatterCluster）与体积雪晶光尘
 *   7. 3 处严格位于 walkBounds 内且与所有既有出口/交互点间距 >= 2.4m 的原著感 [E] 微交互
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

/** 程序化绘制：冰上切磋弯弧碎冰击痕贴图（白砂浅裂 + 冰晶霜花边缘，无 DOM 自动降级 null） */
function createFrostScarTexture(THREE, tracker) {
  const sz = 512;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 外圈柔白寒霜晕染
  const aura = ctx.createRadialGradient(cx, cy, 24, cx, cy, 232);
  aura.addColorStop(0.0, 'rgba(186, 230, 253, 0.56)');
  aura.addColorStop(0.42, 'rgba(147, 197, 253, 0.28)');
  aura.addColorStop(0.78, 'rgba(238, 246, 255, 0.10)');
  aura.addColorStop(1.0, 'rgba(238, 246, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, sz, sz);

  // 主弯弧剑气霜裂沟壑
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244, 250, 255, 0.96)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.70, -Math.PI * 0.18);
  ctx.stroke();

  // 放射状细微冰晶裂纹分支
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.76)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const ang = -Math.PI * 0.70 + t * (Math.PI * 0.52);
    const sx = cx - 26 + Math.cos(ang) * 152;
    const sy = cy + 54 + Math.sin(ang) * 152;
    const dir = (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.22);
    const len = 26 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang + dir) * len, sy + Math.sin(ang + dir) * len);
    ctx.stroke();
  }
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 1. 英雄道具①：精雕圣阿斯拉演武武器架
 *    定制 ExtrudeGeometry 骑士练习长剑 + LatheGeometry 冰晶仪典矛 & 实木魔杖 + 黄铜护手槽架
 */
function buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.95,
    d: 1.28,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  });
  root.add(shadow);

  // 左右阶梯雪瓷石脚与锻铁卷花 A 字立架
  const trestleFootGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.76));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.72, 0.11));
  const topCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  [-1.12, 1.12].forEach((sx) => {
    const foot = new THREE.Mesh(trestleFootGeo, mats.porcelainStone);
    foot.position.set(sx, 0.07, 0);
    foot.receiveShadow = true;
    foot.castShadow = true;

    const frontLeg = new THREE.Mesh(postGeo, mats.walnut);
    frontLeg.position.set(sx, 0.96, 0.14);
    frontLeg.rotation.x = -0.11;
    frontLeg.castShadow = true;

    const backLeg = new THREE.Mesh(postGeo, mats.walnut);
    backLeg.position.set(sx, 0.96, -0.14);
    backLeg.rotation.x = 0.11;
    backLeg.castShadow = true;

    // 侧方铸铁卷花支撑弧
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, -0.32),
      new THREE.Vector3(sx, 0.44, -0.18),
      new THREE.Vector3(sx, 0.44, 0.18),
      new THREE.Vector3(sx, 0.18, 0.32),
    ]);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)), mats.iron);

    const finial = new THREE.Mesh(topCapGeo, mats.gold);
    finial.scale.set(0.82, 1.45, 0.82);
    finial.position.set(sx, 1.92, 0);

    root.add(foot, frontLeg, backLeg, scroll, finial);
  });

  // 上中下胡桃木横梁 + 皇家蓝纹饰牌 + 黄铜护手槽架
  const lowTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.10, 0.48)), mats.walnut);
  lowTray.position.set(0, 0.24, 0);
  lowTray.receiveShadow = true;

  const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.09, 0.16)), mats.walnut);
  midBar.position.set(0, 1.24, 0.04);

  const topCrestBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.12, 0.18)), mats.walnut);
  topCrestBar.position.set(0, 1.78, 0);

  // 黄铜护手卡槽条（带等距 U 形黄铜卡扣）
  const brassRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.045, 0.08)), mats.gold);
  brassRail.position.set(0, 1.26, 0.12);
  root.add(lowTray, midBar, topCrestBar, brassRail);

  const notchGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.08, 0.11));
  for (let n = 0; n < 8; n++) {
    const nx = -0.96 + n * 0.274;
    const notch = new THREE.Mesh(notchGeo, mats.gold);
    notch.position.set(nx, 1.28, 0.14);
    root.add(notch);
  }

  // 顶额皇家蓝与淡金学院菱形盾徽
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), mats.royalBlue);
  crestShield.scale.set(1.15, 1.32, 0.26);
  crestShield.position.set(0, 1.82, 0.10);
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), mats.gold);
  crestStar.scale.set(0.95, 1.15, 0.32);
  crestStar.position.set(0, 1.82, 0.14);
  root.add(crestShield, crestStar);

  // --- 3 柄定制 ExtrudeGeometry + LatheGeometry 圣阿斯拉骑士练习长剑 ---
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.028, 0);
  bladeShape.lineTo(0.028, 0);
  bladeShape.lineTo(0.022, 0.88);
  bladeShape.lineTo(0.0, 1.02);
  bladeShape.lineTo(-0.022, 0.88);
  bladeShape.closePath();

  const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  bladeGeo.center();

  const gripProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.018, 0.045),
    new THREE.Vector2(0.020, 0.14),
    new THREE.Vector2(0.022, 0.24),
    new THREE.Vector2(0.018, 0.27),
  ];
  const gripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 12));
  const guardGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.032, 0.042));
  const guardTipGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));

  const swordRigs = [];
  for (let i = 0; i < 3; i++) {
    const sg = new THREE.Group();
    const blade = new THREE.Mesh(bladeGeo, mats.steelBlade);
    blade.position.y = 0.56;
    blade.castShadow = true;

    const guard = new THREE.Mesh(guardGeo, mats.gold);
    guard.position.y = 1.07;
    const tipL = new THREE.Mesh(guardTipGeo, mats.gold);
    tipL.position.set(-0.125, 1.07, 0);
    const tipR = new THREE.Mesh(guardTipGeo, mats.gold);
    tipR.position.set(0.125, 1.07, 0);

    const grip = new THREE.Mesh(gripGeo, mats.leather);
    grip.position.y = 1.08;

    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
    pommel.position.y = 1.38;

    sg.add(blade, guard, tipL, tipR, grip, pommel);
    const sx = -0.82 + i * 0.275;
    sg.position.set(sx, 0.29, 0.10);
    sg.rotation.x = -0.07;
    root.add(sg);
    swordRigs.push({ group: sg, baseY: 0.29 });
  }

  // --- 2 柄 LatheGeometry + 晶体矛头 冰晶仪典矛 ---
  const spearShaftProfile = [
    new THREE.Vector2(0.016, 0.0),
    new THREE.Vector2(0.024, 0.16),
    new THREE.Vector2(0.020, 1.15),
    new THREE.Vector2(0.025, 1.54),
    new THREE.Vector2(0.034, 1.62),
    new THREE.Vector2(0.016, 1.68),
  ];
  const spearShaftGeo = tracker.geo(new THREE.LatheGeometry(spearShaftProfile, 10));
  const spearHeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const spearFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.028, 0.028));

  const iceCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  const spearRigs = [];
  for (let i = 0; i < 2; i++) {
    const spg = new THREE.Group();
    const shaft = new THREE.Mesh(spearShaftGeo, mats.porcelainStone);
    shaft.castShadow = true;
    const collar = new THREE.Mesh(spearFlangeGeo, mats.gold);
    collar.position.y = 1.64;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.18, 8)), mats.royalBlue);
    tassel.position.set(0, 1.50, 0.03);
    const head = new THREE.Mesh(spearHeadGeo, iceCrystalMat);
    head.scale.set(0.68, 2.55, 0.48);
    head.position.y = 1.88;

    spg.add(shaft, collar, tassel, head);
    const sx = 0.04 + i * 0.29;
    spg.position.set(sx, 0.28, -0.02);
    spg.rotation.x = 0.05;
    root.add(spg);
    spearRigs.push({ group: spg, baseY: 0.28 });
  }

  // --- 2 柄定制实木镶银演武魔杖 ---
  const wandProfile = [
    new THREE.Vector2(0.014, 0.0),
    new THREE.Vector2(0.024, 0.22),
    new THREE.Vector2(0.018, 0.78),
    new THREE.Vector2(0.015, 1.38),
    new THREE.Vector2(0.028, 1.48),
    new THREE.Vector2(0.016, 1.54),
  ];
  const wandGeo = tracker.geo(new THREE.LatheGeometry(wandProfile, 10));
  const wandGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const wandRingGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.011, 6, 18));

  const wandGems = [];
  for (let i = 0; i < 2; i++) {
    const wg = new THREE.Group();
    const body = new THREE.Mesh(wandGeo, mats.oak);
    body.castShadow = true;
    const ring = new THREE.Mesh(wandRingGeo, mats.gold);
    ring.position.y = 1.62;
    const gem = new THREE.Mesh(wandGemGeo, iceCrystalMat);
    gem.position.y = 1.62;
    wg.add(body, ring, gem);
    wg.position.set(0.64 + i * 0.26, 0.28, 0.04);
    wg.rotation.x = -0.05;
    root.add(wg);
    wandGems.push(gem);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const rackHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let rackHalo = null;
  if (rackHaloMat) {
    rackHalo = new THREE.Sprite(rackHaloMat);
    rackHalo.position.set(0.18, 1.95, 0.08);
    rackHalo.scale.set(1.8, 1.1, 1);
    root.add(rackHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const lift = Math.sin(inspectPulse * Math.PI);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      // 领衔练习剑与冰晶仪典矛响应交互微颤轻升
      swordRigs[1].group.position.y = swordRigs[1].baseY + lift * 0.14;
      spearRigs[0].group.position.y = spearRigs[0].baseY + lift * 0.11;

      for (let i = 0; i < wandGems.length; i++) {
        wandGems[i].rotation.y = elapsed * (1.2 + lift * 3.0) + i;
      }

      iceCrystalMat.emissiveIntensity = 0.58 + nightF * 0.48 + lift * 1.45 + flash * 0.90;
      if (rackHaloMat && rackHalo) {
        rackHaloMat.opacity = Math.min(0.75, 0.14 + nightF * 0.22 + lift * 0.48);
        const sc = 1.65 + lift * 0.72;
        rackHalo.scale.set(sc, sc * 0.62, 1);
      }
    },
  };
}

/**
 * 2. 英雄道具②：符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光
 *    同心环绕基底 GLSL 结界圆阵（中心 (0, -0.35)，长半轴 rx=5.18 / 短半轴 rz=4.72），零 z-fighting
 */
function buildOuterRuneStoneRing(THREE, tracker, mats) {
  const root = new THREE.Group();
  root.position.set(0, 0.02, -0.35);

  const rx = 5.18;
  const rz = 4.72;
  const segCount = 16;

  const kerbGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.024, 0.34));
  const keystoneGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.028, 0.44));
  const goldInlayGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 0.24));

  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2;
    const aMid = ((i + 0.5) / segCount) * Math.PI * 2;

    // 雕石嵌纹弧段（低矮贴砂 y=0.012，行走顺滑且精准包覆基底圆阵外环）
    const sx = Math.cos(aMid) * rx;
    const sz = Math.sin(aMid) * rz;
    const tx = -Math.sin(aMid) * rx;
    const tz = Math.cos(aMid) * rz;
    const tangentYaw = Math.atan2(-tz, tx);

    const kerb = new THREE.Mesh(kerbGeo, mats.porcelainStone);
    kerb.position.set(sx, 0.012, sz);
    kerb.rotation.y = tangentYaw;
    kerb.receiveShadow = true;
    root.add(kerb);

    // 16 枚菱形淡金/冰青嵌纹界石
    const kx = Math.cos(a0) * rx;
    const kz = Math.sin(a0) * rz;
    const kYaw = Math.atan2(-(Math.cos(a0) * rz), -Math.sin(a0) * rx);

    const keystone = new THREE.Mesh(keystoneGeo, mats.ashlarStone);
    keystone.position.set(kx, 0.014, kz);
    keystone.rotation.y = kYaw;
    keystone.receiveShadow = true;

    const inlay = new THREE.Mesh(goldInlayGeo, i % 2 === 0 ? mats.gold : mats.royalBlue);
    inlay.position.set(kx, 0.029, kz);
    inlay.rotation.y = kYaw + Math.PI * 0.25;

    root.add(keystone, inlay);
  }

  // 椭圆流光着色器细带（冰青 × 淡金顺逆交替脉冲微颤，零每帧 GC）
  const segRing = 96;
  const innerR = 0.965;
  const outerR = 1.035;
  const verts = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segRing; i++) {
    const u = i / segRing;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    verts.push(c * rx * innerR, 0.028, s * rz * innerR);
    uvs.push(u, 0);
    verts.push(c * rx * outerR, 0.028, s * rz * outerR);
    uvs.push(u, 1);
    if (i < segRing) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const flowGeo = tracker.geo(new THREE.BufferGeometry());
  flowGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  flowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  flowGeo.setIndex(indices);

  const flowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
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
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float radial = 1.0 - abs(vUv.y - 0.5) * 2.0;
        radial = pow(max(0.0, radial), 1.8);
        float w1 = 0.5 + 0.5 * sin(vUv.x * 50.265 - uTime * 2.2);
        float w2 = 0.5 + 0.5 * sin(vUv.x * 100.53 + uTime * 3.1);
        float ticks = pow(max(0.0, cos(vUv.x * 100.53)), 8.0);
        vec3 cyan = vec3(0.576, 0.773, 0.992);
        vec3 gold = vec3(0.898, 0.757, 0.420);
        vec3 col = mix(cyan, gold, 0.25 + 0.45 * w2);
        float a = radial * (0.20 + 0.36 * w1 + 0.24 * ticks) * uBoost;
        gl_FragColor = vec4(col, min(0.86, a));
      }
    `,
  }));
  const flowMesh = new THREE.Mesh(flowGeo, flowMat);
  flowMesh.renderOrder = 2;
  root.add(flowMesh);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      flowMat.uniforms.uTime.value = elapsed;
      flowMat.uniforms.uBoost.value = 0.72 + duskF * 0.28 + nightF * 0.58 + flash * 0.75;
    },
  };
}

/**
 * 3. 英雄道具③：碎冰击痕与斜插寒霜冰簇（支持交互霜波激发）
 */
function buildFrostScarCluster(THREE, tracker, H, worldTex, mats, { scale = 1.0, interactive = true } = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.15 * scale,
    d: 1.85 * scale,
    opacity: 0.34,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  // 弯弧碎冰击痕贴花（带无 DOM 纯色降级）
  const scarTex = createFrostScarTexture(THREE, tracker);
  const scarMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(scarTex ? { map: scarTex } : {}),
    color: 0xcbe8ff,
    transparent: true,
    opacity: scarTex ? 0.88 : 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const scarMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35 * scale, 2.15 * scale)), scarMat);
  scarMesh.rotation.x = -Math.PI * 0.5;
  scarMesh.position.y = 0.018;
  scarMesh.renderOrder = 2;
  root.add(scarMesh);

  // 斜插多面寒霜冰晶簇（5 枚主副斜插晶刃 + 环绕碎冰碴）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.58,
    roughness: 0.07,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
  }));

  const shardSpecs = [
    { x: 0.05,  z: -0.04, r: 0.14, h: 0.78, rx: 0.34,  rz: -0.28 },
    { x: -0.26, z: 0.14,  r: 0.11, h: 0.58, rx: 0.42,  rz: 0.24 },
    { x: 0.32,  z: 0.10,  r: 0.10, h: 0.52, rx: -0.26, rz: -0.44 },
    { x: -0.10, z: -0.28, r: 0.09, h: 0.46, rx: -0.40, rz: 0.16 },
    { x: 0.22,  z: -0.22, r: 0.08, h: 0.38, rx: 0.22,  rz: -0.52 },
  ];
  const crystalMeshes = [];
  for (let i = 0; i < shardSpecs.length; i++) {
    const sp = shardSpecs[i];
    const geo = tracker.geo(new THREE.CylinderGeometry(0.015 * scale, sp.r * scale, sp.h * scale, 6));
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.position.set(sp.x * scale, sp.h * scale * 0.36, sp.z * scale);
    mesh.rotation.set(sp.rx, i * 0.85, sp.rz);
    mesh.castShadow = true;
    root.add(mesh);
    crystalMeshes.push(mesh);
  }

  // 散落地面多面碎冰碴
  const chipGeo = tracker.geo(new THREE.OctahedronGeometry(0.065 * scale, 0));
  const chipCoords = [
    [-0.56, 0.26, 0.9], [-0.42, -0.34, 1.1], [0.58, 0.28, 0.85],
    [0.48, -0.36, 1.0], [0.06, 0.52, 0.95], [-0.18, 0.44, 0.75],
    [0.72, -0.06, 0.7],
  ];
  for (let i = 0; i < chipCoords.length; i++) {
    const [cx, cz, sc] = chipCoords[i];
    const chip = new THREE.Mesh(chipGeo, crystalMat);
    chip.scale.set(sc * 1.2, sc * 0.46, sc * 0.95);
    chip.position.set(cx * scale, 0.03 * scale, cz * scale);
    chip.rotation.y = i * 1.1;
    root.add(chip);
  }

  // 霜气柔光 Halo 与交互扩张冰环
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let mistSprite = null;
  if (mistMat) {
    mistSprite = new THREE.Sprite(mistMat);
    mistSprite.position.set(0, 0.34 * scale, 0);
    mistSprite.scale.set(1.65 * scale, 1.10 * scale, 1);
    root.add(mistSprite);
  }

  let ringMesh = null;
  let ringMat = null;
  if (interactive) {
    ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    ringMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 28)), ringMat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = 0.04;
    ringMesh.visible = false;
    root.add(ringMesh);
  }

  let pulseT = 0;

  return {
    group: root,
    triggerInspect() {
      pulseT = 1.0;
    },
    update(dt, elapsed, env) {
      pulseT = Math.max(0, pulseT - dt * 0.72);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const shimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.4);

      crystalMat.emissiveIntensity = (0.48 + nightF * 0.52) * shimmer + pulseT * 1.55 + flash * 0.85;
      if (mistMat && mistSprite) {
        mistMat.opacity = Math.min(0.80, (0.22 + nightF * 0.24) * shimmer + pulseT * 0.45);
        const sc = (1.55 + pulseT * 0.75) * scale;
        mistSprite.scale.set(sc, sc * 0.68, 1);
      }
      if (ringMesh && ringMat) {
        if (pulseT > 0.01) {
          ringMesh.visible = true;
          const prog = 1.0 - pulseT;
          const rSc = 0.55 + prog * 2.45;
          ringMesh.scale.set(rSc, rSc, 1);
          ringMat.opacity = pulseT * 0.78;
        } else {
          ringMesh.visible = false;
        }
      }
    },
  };
}

/**
 * 4. 英雄道具④：备战实木铸铁长椅 + 伴生雕花茶几 + 精装《魔导演武守则》书堆 + 温热备战茶组
 */
function buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // --- 4A. 备战实木铸铁长椅（位于局部 (0.78, 0, 0.05)）---
  const bench = new THREE.Group();
  bench.position.set(0.78, 0, 0.05);
  bench.rotation.y = Math.PI + 0.22;

  bench.add(H.createContactShadowDecal(tracker, {
    w: 2.30,
    d: 1.12,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  // 两侧铸铁卷花腿架与扶手
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.46, 0.065));
  [-0.86, 0.86].forEach((lx) => {
    const legF = new THREE.Mesh(legGeo, mats.iron);
    legF.position.set(lx, 0.23, 0.22);
    legF.castShadow = true;
    const legB = new THREE.Mesh(legGeo, mats.iron);
    legB.position.set(lx, 0.23, -0.22);
    legB.castShadow = true;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.45, 0.25),
      new THREE.Vector3(lx, 0.67, 0.24),
      new THREE.Vector3(lx, 0.68, -0.14),
      new THREE.Vector3(lx, 0.94, -0.26),
    ]);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.024, 7, false)), mats.iron);
    armScroll.castShadow = true;

    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.48)), mats.iron);
    stretcher.position.set(lx, 0.16, 0);

    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.gold);
    rivet.position.set(lx, 0.67, 0.24);

    bench.add(legF, legB, armScroll, stretcher, rivet);
  });

  // 温润实木座板（3 条）与微仰靠背木条（2 条）
  const seatSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.048, 0.145));
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(seatSlatGeo, mats.oak);
    slat.position.set(0, 0.47, -0.15 + s * 0.16);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  const backSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.125, 0.042));
  for (let b = 0; b < 2; b++) {
    const bSlat = new THREE.Mesh(backSlatGeo, mats.oak);
    bSlat.position.set(0, 0.72 + b * 0.17, -0.24 - b * 0.03);
    bSlat.rotation.x = -0.16;
    bSlat.castShadow = true;
    bench.add(bSlat);
  }

  // 椅端随意搭放的皇家蓝镶金边演武披风
  const cloakBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.42)), mats.royalBlue);
  cloakBody.position.set(0.56, 0.515, 0.02);
  cloakBody.rotation.y = -0.14;
  const cloakTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.018, 0.05)), mats.gold);
  cloakTrim.position.set(0.56, 0.525, 0.22);
  cloakTrim.rotation.y = -0.14;
  bench.add(cloakBody, cloakTrim);

  // 长椅座面上摆放的精装《魔导演武守则》书堆（H.createDetailedBookstack）
  const benchBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.88,
    seed: 42,
    withShadow: false,
  });
  benchBooks.position.set(-0.42, 0.495, -0.02);
  benchBooks.rotation.y = 0.34;
  bench.add(benchBooks);

  root.add(bench);

  // --- 4B. 伴生雕花实木雪瓷备战小茶几（局部 (-0.72, 0, -0.06)）+ H.createTeaServiceSet ---
  const table = new THREE.Group();
  table.position.set(-0.72, 0, -0.06);
  table.rotation.y = -0.18;

  table.add(H.createContactShadowDecal(tracker, {
    w: 1.44,
    d: 1.12,
    opacity: 0.42,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  // LatheGeometry 车旋实木桌腿（4 根）+ 下隔板 + 雪瓷大理石嵌面
  const tLegProfile = [
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.036, 0.06),
    new THREE.Vector2(0.024, 0.16),
    new THREE.Vector2(0.038, 0.36),
    new THREE.Vector2(0.026, 0.50),
    new THREE.Vector2(0.038, 0.58),
  ];
  const tLegGeo = tracker.geo(new THREE.LatheGeometry(tLegProfile, 10));
  [[-0.44, -0.28], [0.44, -0.28], [-0.44, 0.28], [0.44, 0.28]].forEach(([tx, tz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.walnut);
    leg.position.set(tx, 0, tz);
    leg.castShadow = true;
    table.add(leg);
  });

  const lowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.036, 0.58)), mats.walnut);
  lowShelf.position.y = 0.18;
  const topApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.065, 0.72)), mats.walnut);
  topApron.position.y = 0.58;
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.042, 0.78)), mats.porcelain);
  topSlab.position.y = 0.625;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  const topGoldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.135, 0.016, 0.795)), mats.gold);
  topGoldEdge.position.y = 0.618;
  table.add(lowShelf, topApron, topSlab, topGoldEdge);

  // 温热备战茶组（H.createTeaServiceSet：雪瓷茶壶、双茶杯与袅袅热雾）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaSet.position.set(-0.08, 0.646, 0.02);
  teaSet.rotation.y = 0.28;
  table.add(teaSet);

  // 桌面角落微光暖茶符石小杯垫 + 互动淡金辉光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const warmHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let warmHalo = null;
  if (warmHaloMat) {
    warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.set(-0.18, 0.88, 0.04);
    warmHalo.scale.set(0.95, 0.95, 1);
    table.add(warmHalo);
  }

  root.add(table);

  // 茶几旁地面额外叠放两册精装手札（配独立接地接触阴影）
  const floorBooks = new THREE.Group();
  floorBooks.position.set(-1.52, 0, 0.08);
  floorBooks.rotation.y = 0.42;
  floorBooks.add(H.createContactShadowDecal(tracker, {
    w: 0.78,
    d: 0.72,
    opacity: 0.36,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  }));
  const floorStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.94,
    seed: 77,
    withShadow: false,
  });
  floorBooks.add(floorStack);
  root.add(floorBooks);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.68);
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      teaSet.update(elapsed + inspectPulse * 1.4);
      benchBooks.update(elapsed);
      floorStack.update(elapsed);

      if (warmHaloMat && warmHalo) {
        const breath = 0.86 + 0.14 * Math.sin(elapsed * 2.1);
        warmHaloMat.opacity = Math.min(0.72, (0.14 + duskF * 0.14 + nightF * 0.24) * breath + inspectPulse * 0.42);
        const sc = 0.90 + inspectPulse * 0.55 + breath * 0.08;
        warmHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 5. 英雄道具⑤：银蓝结界魔晶灯柱（H.createCarvedLanternPost, withLight: false + 呼吸晶核 + 接触阴影）
 */
function buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.45, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  }));

  // 八角雪瓷石础 + 皇家蓝嵌带 + 香槟金腰环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8)), mats.porcelain);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.07, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.15;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.24;
  root.add(plinth, plinthBlue, plinthGold);

  // 严格 withLight: false（零新增点光源）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x93c5fd,
    ironColor: 0x263f6d,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 顶悬呼吸冰青晶核 + 旋转淡金星环 + 柔光 Sprite
  const crystalY = 0.24 + height + 1.08;
  const rig = new THREE.Group();
  rig.position.y = crystalY;

  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.90,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), coreMat);
  core.scale.set(0.84, 1.48, 0.84);
  const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.014, 8, 22)), mats.gold);
  orbitRing.rotation.x = Math.PI * 0.36;
  rig.add(core, orbitRing);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let halo = null;
  if (haloMat) {
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.50, 1.50, 1);
    rig.add(halo);
  }

  root.add(rig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const isDawn = env && env.timeOfDay === 'dawn' ? 1.0 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const autoBoost = Math.min(1.25, Math.max(nightF * 1.15, isDawn * 0.88, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + idx * 1.5);
      const tremor = 0.94 + 0.06 * Math.sin(elapsed * 6.2 + idx * 2.1);

      rig.position.y = crystalY + Math.sin(elapsed * 2.2 + idx * 1.1) * 0.06;
      core.rotation.y = elapsed * (0.95 + autoBoost * 0.55) + idx;
      orbitRing.rotation.z = -elapsed * 0.82 + idx;
      orbitRing.rotation.y = elapsed * 0.62;

      const level = (0.42 + breath * 0.24) + autoBoost * (0.92 + breath * 0.82);
      coreMat.emissiveIntensity = level * 1.32 * tremor + flash * 1.5;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.90, (0.24 + autoBoost * 0.42) * (0.72 + breath * 0.36) * tremor);
        const hSc = 1.26 + autoBoost * 0.50 + breath * (0.14 + autoBoost * 0.22);
        halo.scale.set(hSc, hSc, 1);
      }
    },
  };
}

/**
 * 6. 次级微细节：石砌寒霜花坛（雪瓷台座 + 矮雪松 + 冰蓝霜花簇 + 接触阴影）
 */
function buildFrostFlowerbed(THREE, tracker, H, mats, { width = 1.75, depth = 0.94, height = 0.42, seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: width + 0.52,
    d: depth + 0.52,
    opacity: 0.40,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.09, depth + 0.12)), mats.porcelainStone);
  foot.position.y = 0.045;
  foot.receiveShadow = true;

  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.09, depth)), mats.porcelain);
  body.position.y = 0.09 + (height - 0.09) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const blueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.03, 0.08, depth + 0.03)), mats.royalBlue);
  blueBand.position.y = height * 0.56;

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.08, depth + 0.14)), mats.porcelain);
  coping.position.y = height;
  coping.receiveShadow = true;

  const soil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.04, depth - 0.16)),
    mats.soil
  );
  soil.position.y = height + 0.015;
  root.add(foot, body, blueBand, coping, soil);

  // 四角淡金小铆饰与边沿积雪
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 8, 6)), mats.gold);
    stud.position.set(sx * (width * 0.5 + 0.03), height * 0.56, sz * (depth * 0.5 + 0.03));
    root.add(stud);
  });

  const bedY = height + 0.02;
  const pine = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: Math.min(1.12, width * 0.62),
    height: 0.94,
    depth: Math.min(0.78, depth * 0.78),
    layers: 7,
    seed: seed * 19 + 5,
    swayAmp: 0.036,
    withShadow: false,
  });
  pine.position.set(-width * 0.20, bedY, -depth * 0.04);

  const frostBloom = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: Math.min(1.18, width * 0.68),
    height: 0.62,
    depth: Math.min(0.74, depth * 0.76),
    layers: 7,
    seed: seed * 31 + 13,
    color: 0xeef6ff,
    swayAmp: 0.052,
    withShadow: false,
  });
  frostBloom.position.set(width * 0.16, bedY, depth * 0.05);
  root.add(pine, frostBloom);

  return {
    group: root,
    update(elapsed, env) {
      pine.update(elapsed, env);
      frostBloom.update(elapsed, env);
    },
  };
}

/* ============================================================================
 * 物品景增强层主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享材质库（严守雪瓷冰白 #eef6ff / 皇家蓝 #1658eb / 冰青 #93c5fd / 淡金 #e5c16b + 温木锻铁）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const stoneTex = worldTex && typeof worldTex.stoneWall === 'function' ? safeTex(() => worldTex.stoneWall('porcelain')) : null;
  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('ashlar')) : null;
  const woodWarm = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('warm')) : null;
  const woodDark = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe1ecf8,
      ...(stoneTex ? { map: stoneTex } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d0e2,
      ...(ashlarPbr && ashlarPbr.bumpMap ? { bumpMap: ashlarPbr.bumpMap, bumpScale: 0.028 } : {}),
      ...(ashlarPbr && ashlarPbr.roughnessMap ? { roughnessMap: ashlarPbr.roughnessMap } : {}),
      roughness: 0.68,
      metalness: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.07,
    })),
    steelBlade: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f8,
      roughness: 0.20,
      metalness: 0.90,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222c3e,
      roughness: 0.40,
      metalness: 0.84,
    })),
    oak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5436,
      ...(woodWarm && woodWarm.map ? { map: woodWarm.map } : {}),
      roughness: 0.72,
      metalness: 0.04,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      ...(woodDark && woodDark.map ? { map: woodDark.map } : {}),
      roughness: 0.74,
      metalness: 0.04,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    soil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b332f,
      roughness: 0.94,
    })),
  };

  // ==========================================================================
  // R5-1：精雕演武武器架（落位于 (-4.65, 0.02, -3.55)，位于艾诺与晶碑之间，视线与走道全通透）
  // ==========================================================================
  const weaponRack = buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats);
  weaponRack.group.position.set(-4.65, 0.02, -3.55);
  weaponRack.group.rotation.y = 0.22;
  group.add(weaponRack.group);

  // ==========================================================================
  // R5-2：符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（同心包覆基底圆阵）
  // ==========================================================================
  const outerRuneRing = buildOuterRuneStoneRing(THREE, tracker, mats);
  group.add(outerRuneRing.group);

  // ==========================================================================
  // R5-3：碎冰击痕与斜插寒霜冰簇（主交互冰痕 + 左翼精致小冰痕呼应）
  // ==========================================================================
  const primaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 1.0,
    interactive: true,
  });
  primaryFrostScar.group.position.set(2.85, 0.02, 1.35);
  primaryFrostScar.group.rotation.y = -0.35;
  group.add(primaryFrostScar.group);

  const secondaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 0.58,
    interactive: false,
  });
  secondaryFrostScar.group.position.set(-4.35, 0.02, 0.55);
  secondaryFrostScar.group.rotation.y = 0.92;
  group.add(secondaryFrostScar.group);

  // ==========================================================================
  // R5-4：备战实木铸铁长椅 + 伴生雕花茶几 + 《魔导演武守则》书堆 + 温热备战茶组
  // ==========================================================================
  const warmupNook = buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats);
  warmupNook.group.position.set(5.75, 0.02, 3.74);
  group.add(warmupNook.group);

  // ==========================================================================
  // R5-5：4 盏对称银蓝结界魔晶灯柱（withLight: false，零新增点光源，晨/夜呼吸微颤）
  // ==========================================================================
  const lanternSpecs = [
    { x: -8.55, z: 4.15,  height: 3.35 },
    { x: 8.55,  z: 4.15,  height: 3.35 },
    { x: -7.85, z: -5.25, height: 3.55 },
    { x: 7.85,  z: -5.25, height: 3.55 },
  ];
  const crystalLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0.02, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // R6：次级微细节（4 座石砌寒霜花坛 + 散落残雪/演武石砾/书笺 + 场地体积雪晶光尘）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -4.95, y: 0.02,  z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 19 },
    { x: 10.65, y: 0.02,  z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 37 },
    { x: -15.6, y: -0.06, z: -3.35, width: 1.90, depth: 0.96, height: 0.44, seed: 53 },
    { x: 15.6,  y: -0.06, z: -2.85, width: 1.90, depth: 0.96, height: 0.44, seed: 71 },
  ];
  const flowerbeds = flowerbedSpecs.map((spec) => {
    const fb = buildFrostFlowerbed(THREE, tracker, H, mats, spec);
    fb.group.position.set(spec.x, spec.y, spec.z);
    group.add(fb.group);
    return fb;
  });

  const scatters = [];
  // 场地边缘自然残雪堆
  const snowScatters = [
    { x: -11.4, y: 0.02, z: 4.25,  count: 12, radius: 1.45, scale: 0.78, seed: 103 },
    { x: 11.8,  y: 0.02, z: 4.15,  count: 12, radius: 1.45, scale: 0.78, seed: 113 },
    { x: -12.6, y: 0.02, z: -4.95, count: 10, radius: 1.35, scale: 0.76, seed: 127 },
    { x: 12.6,  y: 0.02, z: -4.95, count: 10, radius: 1.35, scale: 0.76, seed: 139 },
  ];
  for (let i = 0; i < snowScatters.length; i++) {
    const sp = snowScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      seed: sp.seed,
      color: 0xf2f8ff,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 演武场石砾与细碎砂石
  const pebbleScatters = [
    { x: -5.4, y: 0.026, z: -3.25, count: 14, radius: 1.55, scale: 0.82, seed: 211 },
    { x: 8.6,  y: 0.026, z: -3.65, count: 16, radius: 1.85, scale: 0.85, seed: 223 },
    { x: 2.8,  y: 0.026, z: 1.55,  count: 10, radius: 1.35, scale: 0.72, seed: 239 },
  ];
  for (let i = 0; i < pebbleScatters.length; i++) {
    const pp = pebbleScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'pebbles',
      count: pp.count,
      radius: pp.radius,
      scale: pp.scale,
      seed: pp.seed,
      color: 0x9aa8bc,
      y: pp.y,
    });
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 散落演武记录纸笺（紧邻艾诺记录板与备战茶几旁）
  const paperScatters = [
    { x: -8.35, y: 0.036, z: -2.05, count: 7, width: 1.85, depth: 1.05, scale: 0.92, color: 0x1658eb, seed: 307 },
    { x: 5.15,  y: 0.036, z: 3.10,  count: 7, width: 1.75, depth: 0.95, scale: 0.90, color: 0xe5c16b, seed: 317 },
  ];
  for (let i = 0; i < paperScatters.length; i++) {
    const pa = paperScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pa.count,
      width: pa.width,
      depth: pa.depth,
      scale: pa.scale,
      color: pa.color,
      seed: pa.seed,
      y: pa.y,
    });
    sc.position.set(pa.x, 0, pa.z);
    group.add(sc);
    scatters.push(sc);
  }

  // R7：场地近中景体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const arenaDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 46 : 96,
    width: 24,
    height: 5.4,
    depth: 8.6,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 18,
    opacity: 0.62,
    speed: 0.22,
    seed: 613,
  });
  arenaDustMotes.position.set(0, 2.75, 0.35);
  group.add(arenaDustMotes);

  // ==========================================================================
  // R8：3 处原著感 [E] 微交互（坐标严格在 walkBounds [-18,18]×[-2.8,3.0] 内，与全部既有出口/交互点间距 >= 2.4m）
  // ==========================================================================
  const weaponRackLore = [
    '架上三柄圣阿斯拉练习长剑皆去了锋口，胡桃木握柄已被历届晨训磨得温润发亮，配重恰贴合单手起势的回转重心。',
    '一旁的冰晶仪典矛矛尖嵌着低阶导魔冰髓——只需注入极微的魔力，便能在霜阵里勾勒出不伤同窗的清冷剑路。',
    '最右侧的实木演武杖留着细微的霜痕，杖尾刻着学院制式编号；看来晨课散场不久，连木纹间都还带着微凉的雪气。',
  ];

  const iceScarLore = [
    '白砂上斜掠着一道干净利落的弯弧霜裂，边缘凝出细密的六角霜晶——落刃处寒意凝而不散，周围半尺外的沙粒却几乎未被掀动。',
    '蹲下细看，几枚斜插的寒霜冰棱仍透着清澈的冰蓝微光；这是收束魔力至一线的标准“凝霜斩”痕迹，丝毫没有浪费多余魔力。',
    '指尖轻触冰棱，清冽的魔力余韵轻轻一颤，在砂面漾开一圈淡蓝霜纹——比起声势浩大的轰击，这样克制而精准的控制反倒更难修习。',
  ];

  const teaCodexLore = [
    '雕花小几上的雪瓷茶壶被一枚温热小符石托着，壶口正悠悠冒着细白茶雾——姜蜜红茶的暖香散进寒冬演武场，刚好驱散指尖的霜意。',
    '长椅上摊开着一册皮面精装的《魔导演武守则》，扉页旁用清秀字迹补注着：“连步踏阵时宁缓半拍，先稳气息，再续冰核。”',
    '两只烫金雪瓷茶杯已经温好，旁侧还搭着叠齐的蓝边演武披风；高强度切磋之后坐下喝一口热茶，才算得上悠闲而从容的学院日常。',
  ];

  let weaponIdx = 0;
  let scarIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'asra_training_weapon_rack',
      label: '演武武器架·圣阿斯拉训练剑',
      prompt: '按 [E] 检视 · 演武武器架与圣阿斯拉训练剑',
      x: -4.65,
      z: -2.45,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('crystal');
        weaponRack.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 2.8, x: -4.65, y: 1.6, z: -3.55 });
        msg(weaponRackLore[weaponIdx % weaponRackLore.length], 4600);
        weaponIdx++;
      },
    },
    {
      id: 'frost_sparring_ice_scar',
      label: '冰上切磋碎冰击痕',
      prompt: '按 [E] 细察 · 冰上切磋碎冰击痕',
      x: 2.85,
      z: 1.35,
      radius: 1.65,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('magic');
        primaryFrostScar.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 2.85, y: 0.7, z: 1.35 });
        msg(iceScarLore[scarIdx % iceScarLore.length], 4600);
        scarIdx++;
      },
    },
    {
      id: 'prep_bench_tea_codex',
      label: '备战长椅·温茶与演武手札',
      prompt: '按 [E] 驻足 · 备战长椅、温茶与演武手札',
      x: 5.35,
      z: 2.45,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('paper');
        warmupNook.triggerInspect();
        pulse({ color: 0xfde68a, intensity: 2.6, x: 5.05, y: 1.0, z: 3.68 });
        msg(teaCodexLore[teaIdx % teaCodexLore.length], 4600);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面导引光环（H.createFloorMarker，落于砂场表面之上 y=0.022）
  const markerColors = [0x93c5fd, 0xbae6fd, 0xe5c16b];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0.022, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;

    weaponRack.update(safeDt, safeElapsed, env);
    outerRuneRing.update(safeElapsed, env);
    primaryFrostScar.update(safeDt, safeElapsed, env);
    secondaryFrostScar.update(safeDt, safeElapsed, env);
    warmupNook.update(safeDt, safeElapsed, env);

    for (let i = 0; i < crystalLanterns.length; i++) {
      crystalLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < flowerbeds.length; i++) {
      flowerbeds[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
    arenaDustMotes.update(safeDt, safeElapsed, env);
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
