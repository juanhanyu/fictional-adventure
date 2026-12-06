/**
 * js/world3d/layers/town/props.js
 * 利维莫尔镇 · 哥特滨水主街（Step B 试点 · 细致物品景与故事微交互层）
 *
 * 严格遵循零 import 契约，经 ctx.H / ctx.worldTex / THREE 叠加以下英雄级街道细节：
 *   1. 4 盏车床雕花铸铁街灯（H.createCarvedLanternPost，暖琥珀烛芯微光随时间呼吸闪烁）
 *   2. 街角露天点心茶摊小景（圆木茶桌 + H.createTeaServiceSet 雪瓷三层茶具 + H.createDetailedBookstack 手写菜单旧书堆 + 垂瓣花箱）
 *   3. 广场告示画廊木架（H.createOrnateFramePainting 利维莫尔港湾油画 + 威斯特利亚雪晶徽记告示板）
 *   4. 双处低矮布艺花摊与垂瓣花箱（H.createLayeredFoliageCluster flowerbed + vine）
 *   5. 街面自然散落微细节（H.createGroundScatterCluster：落瓣、湿鹅卵石边、风吹羊皮纸页、桥畔与长椅秋叶）+ 滨水微光萤点
 *   6. R6–R10 利维莫尔招牌定制道具组（LatheGeometry/ExtrudeGeometry）：
 *      - 南岸运河观景黄铜望远镜立柱（三脚雕花座 + 阶梯黄铜镜筒 + 镀膜物镜）
 *      - 街角茶摊旁水晶点心钟罩边几（焦糖布丁 + 栗子蒙布朗）与锻铁手提花篮
 *      - 东段白石桥头雕花木质路标牌（东境海崖 · 公爵府花园 · 北境官道）
 *   7. 3 处原著微服出行口吻 [E] 微交互（不与 town.js 既有 5 处交互/4 处出口/NPC 冲突，间距 >= 2.2m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 街角茶摊手写木牌菜单 CanvasTexture（由 tracker.tex 管理释放） */
function createTeaMenuBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深蓝灰板岩黑板底 + 暖木内嵌线
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#1c2840');
  bg.addColorStop(1, '#141c2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);

  // 淡金角线与雪瓷细边
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 212, 340);

  // 顶部小茶壶粉笔简笔画
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(128, 62, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(144, 60);
  ctx.quadraticCurveTo(158, 52, 162, 46);
  ctx.moveTo(112, 54);
  ctx.quadraticCurveTo(98, 62, 112, 70);
  ctx.stroke();

  // 手写粉笔标题与今日菜单
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('街角茶歇摊', 128, 108);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('— TODAY\'S TEA & PASTRY —', 128, 134);

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, 154);
  ctx.lineTo(216, 154);
  ctx.stroke();

  const items = [
    ['栗子蒙布朗', '3 铜币'],
    ['焦糖布丁', '3 铜币'],
    ['佛手柑热红茶', '2 铜币'],
    ['冰蓝薄荷星糖', '4 铜币'],
  ];
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", serif';
  items.forEach(([name, price], i) => {
    const y = 186 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(name, 34, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(price, 222, y);
  });

  // 底部俏皮手写注记
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.beginPath();
  ctx.moveTo(40, 322);
  ctx.lineTo(216, 322);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('※ 焦糖布丁每日限购十份', 128, 344);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 广场告示画廊右侧：威斯特利亚冰晶家徽与利维莫尔镇港务市集告示板 CanvasTexture */
function createTownBulletinTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 羊皮纸雪瓷暖底板
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f5efe2');
  bg.addColorStop(1, '#e6dac4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部皇家蓝威斯特利亚纹章旗头
  const hdr = ctx.createLinearGradient(0, 0, 384, 156);
  hdr.addColorStop(0, '#123e9e');
  hdr.addColorStop(0.55, '#1658eb');
  hdr.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 148);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 340, 132);

  // 威斯特利亚八芒冰晶纹章
  const cx = 192;
  const cy = 76;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 40 : 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('威斯特利亚领 · 利维莫尔镇', 192, 134);

  // 港务与市集手写告示区
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('港务潮汐与秋市告示', 192, 194);

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 214);
  ctx.lineTo(338, 214);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '16px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '• 东港满潮：午后三时，商船照常泊岸',
    '• 钟楼广场整点报时，运河游船夜间缓行',
    '• 商业街秋市开张，点心铺新出焦糖布丁',
    '• 往北境官道马车正午于北拱门发车',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 38, 246 + idx * 30);
  });

  // 右下角斜贴一张皱巴巴的《寻猫启事》小纸条（第4.1章微服出行彩蛋）
  ctx.save();
  ctx.translate(216, 412);
  ctx.rotate(-0.07);
  ctx.fillStyle = '#fffdf7';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
  ctx.shadowBlur = 8;
  ctx.fillRect(-132, -56, 264, 112);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#c8b694';
  ctx.lineWidth = 2;
  ctx.strokeRect(-132, -56, 264, 112);

  // 红色火漆图钉
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.fill();

  // 简易橘猫小头素描
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(-84, 8, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-100, -4);
  ctx.lineTo(-96, -24);
  ctx.lineTo(-82, -10);
  ctx.moveTo(-68, -4);
  ctx.lineTo(-72, -24);
  ctx.lineTo(-86, -10);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-91, 6, 2.5, 0, Math.PI * 2);
  ctx.arc(-77, 6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'bold 17px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('寻猫启事（已寻回）', -54, -14);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('橘猫，尾尖发白，悬赏一铜币', -54, 12);
  ctx.fillStyle = '#1658eb';
  ctx.font = '13px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('注：余下二十只请至护卫处领回', -54, 34);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 东段白石桥头雕花木质路标指路牌 CanvasTexture（高分 640×200 放大清晰字体，黄昏下高对比可读） */
function createSignpostPlaqueTex(THREE, tracker, {
  title = '东境海崖',
  subtitle = 'EAST SEA CLIFF',
  arrow = '→',
  arrowLeft = false,
  accentHex = '#e5c16b',
} = {}) {
  const c = makeSafeCanvas(640, 200);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深胡桃木温润渐变木板底色 + 细腻木纹
  const bg = ctx.createLinearGradient(0, 0, 640, 200);
  bg.addColorStop(0, '#362115');
  bg.addColorStop(0.5, '#472d1d');
  bg.addColorStop(1, '#2f1c11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 200);

  ctx.strokeStyle = 'rgba(255, 232, 200, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 18; y < 186; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(200, y + 4, 420, y - 4, 640, y);
    ctx.stroke();
  }

  // 双重鎏金描边与角钉
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 616, 176);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.50)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 596, 156);

  [[34, 34], [606, 34], [34, 166], [606, 166]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 放大高对比清晰主标题 + 方向箭头 + 英文副标（带深色柔影强化可读性）
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 12, 20, 0.65)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 62px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  const mainLine = arrowLeft ? `${arrow} ${title}` : `${title} ${arrow}`;
  ctx.fillText(mainLine, 320, 82, 540);

  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`✦  ${subtitle}  ✦`, 320, 146, 540);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 皇家蓝丝绒提花露天茶座遮雨伞篷径向贴图（深皇家蓝天鹅绒 + 织锦暗纹 + 香槟金滚边，零现代条纹！） */
function createCafeUmbrellaTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝丝绒渐变底布
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102e7a');
  bg.addColorStop(0.55, '#1945a8');
  bg.addColorStop(0.88, '#133586');
  bg.addColorStop(1.0, '#0d2563');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 8 瓣精致伞骨金线滚边与菱格提花暗纹
  const panels = 8;
  const pw = w / panels;
  for (let i = 0; i < panels; i++) {
    const cx = (i + 0.5) * pw;
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(i * pw, 0);
    ctx.lineTo(i * pw, h - 26);
    ctx.stroke();

    // 提花星菱纹饰
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.16)';
    for (let gy = 54; gy < h - 42; gy += 56) {
      ctx.beginPath();
      ctx.moveTo(cx, gy - 14);
      ctx.lineTo(cx + 12, gy);
      ctx.lineTo(cx, gy + 14);
      ctx.lineTo(cx - 12, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 伞檐香槟金双绣花边与深皇家蓝垂檐
  ctx.fillStyle = '#e5c16b';
  ctx.fillRect(0, h - 28, w, 7);
  ctx.fillStyle = '#102d73';
  ctx.fillRect(0, h - 21, w, 5);
  ctx.fillStyle = '#d4aa4c';
  ctx.fillRect(0, h - 16, w, 3);
  ctx.fillStyle = '#0e2869';
  ctx.fillRect(0, h - 13, w, 13);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 滨水桥畔与花摊间微光萤点（单 Draw Call GLSL Points，零 PointLight 零 GC） */
function createWatersideFireflies(THREE, tracker) {
  const anchors = [
    // 茶摊花箱与点心钟罩周边
    { cx: 3.35, cy: 1.05, cz: -2.15, sx: 1.8, sy: 0.75, sz: 0.85, count: 6, warm: 0.72 },
    // 南岸观景黄铜望远镜与长椅周边
    { cx: 4.85, cy: 1.15, cz: 2.45,  sx: 1.9, sy: 0.80, sz: 0.85, count: 6, warm: 0.65 },
    // 西花摊与画廊水岸边
    { cx: -5.45, cy: 1.05, cz: 2.15, sx: 2.2, sy: 0.78, sz: 0.90, count: 5, warm: 0.55 },
    // 东段白石桥路标牌与花车水岸边
    { cx: 9.65, cy: 1.18, cz: -2.10, sx: 2.4, sy: 0.85, sz: 0.95, count: 6, warm: 0.60 },
    { cx: 11.45, cy: 1.08, cz: 2.25, sx: 2.2, sy: 0.78, sz: 0.85, count: 5, warm: 0.58 },
  ];

  let total = 0;
  for (let i = 0; i < anchors.length; i++) total += anchors[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const drifts = new Float32Array(total * 3);

  let seed = 88421;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cWarm = new THREE.Color(0xffe498);
  const cIce = new THREE.Color(0x9be2ff);
  const cTmp = new THREE.Color();

  let idx = 0;
  for (let a = 0; a < anchors.length; a++) {
    const an = anchors[a];
    for (let k = 0; k < an.count; k++) {
      positions[idx * 3] = an.cx + (rng() - 0.5) * 2.0 * an.sx;
      positions[idx * 3 + 1] = Math.max(0.35, an.cy + (rng() - 0.5) * 2.0 * an.sy);
      positions[idx * 3 + 2] = an.cz + (rng() - 0.5) * 2.0 * an.sz;

      drifts[idx * 3] = 0.14 + rng() * 0.24;
      drifts[idx * 3 + 1] = 0.12 + rng() * 0.18;
      drifts[idx * 3 + 2] = 0.10 + rng() * 0.18;

      cTmp.copy(rng() < an.warm ? cWarm : cIce);
      colors[idx * 3] = cTmp.r;
      colors[idx * 3 + 1] = cTmp.g;
      colors[idx * 3 + 2] = cTmp.b;

      sizes[idx] = 10.0 + rng() * 9.5;
      phases[idx] = rng() * Math.PI * 2;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.65 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aDrift;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.85 + aPhase) * aDrift.x;
        p.y += sin(uTime * 1.15 + aPhase * 1.7) * aDrift.y;
        p.z += cos(uTime * 0.72 + aPhase * 1.3) * aDrift.z;
        vPulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 2.3), 1.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / max(1.5, -mv.z)), 2.0, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 7.5);
        float halo = pow(1.0 - d, 2.2) * 0.55;
        float alpha = clamp((core + halo) * vPulse * uOpacity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  return { points, material: mat };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'town_layer_props';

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

  // 共用精制材质（结合 worldTex 程序化 PBR 凹凸与粗糙度贴图）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  const walnutOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a3020,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5335,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble() : null;
  const carvedMarbleTex = carvedMarbleRaw && carvedMarbleRaw.isTexture ? carvedMarbleRaw : (carvedMarbleRaw && carvedMarbleRaw.map) || null;

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    map: carvedMarbleTex,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.70,
    clearcoatRoughness: 0.16,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.44,
    metalness: 0.14,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a4576,
    roughness: 0.54,
    metalness: 0.16,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f2735,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2be68,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const cushionBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const rainWetMats = [walnutOakMat, honeyOakMat, slateEaveMat];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】4 盏车床雕花铸铁街灯（H.createCarvedLanternPost）
   * 仅作视觉雕花与暖琥珀烛芯微光（withLight: false 守住 town.js PointLight<=7 预算），
   * 辅以低开销湿砖暖金地面反光碟片与接触阴影，精准避开既有 9 盏路灯与 5 座石灯笼。
   * ========================================================================== */

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const carvedLanternSpecs = [
    { x: 7.45,   z: 2.78, style: 'standing', height: 3.15, ry: 0.0, tag: 'tea' },
    { x: -10.25, z: 2.78, style: 'standing', height: 3.15, ry: 0.0, tag: 'gallery' },
    { x: 14.40,  z: 2.78, style: 'standing', height: 3.30, ry: 0.0, tag: 'east' },
    { x: -12.95, z: 2.78, style: 'standing', height: 3.30, ry: 0.0, tag: 'west' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.38, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xf2c068,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false,
      withShadow: true, // 内部自动放置 createContactShadowDecal 贴地去悬浮
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    // 开启灯芯 toneMapped 防 Bloom 过曝烧白，保留暗铜窗格清晰轮廓
    post.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.isMeshBasicMaterial) {
        ch.material.toneMapped = true;
        ch.material.color.setHex(0xfff1c4);
      }
    });
    group.add(post);

    // 地面湿石砖暖琥珀倒影池（随烛芯微光与雨势呼吸，零额外光源开销）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf7a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.45, tag: spec.tag });
  });

  /* ==========================================================================
   * 【二】街角露天点心茶摊小景（广场东北缘 x: +2.35 ~ +4.20, z: -2.68 ~ -1.75）
   * 位于主通道北侧边沿，正对中央广场；与 road 出口(0,-2.0)相距 >3.2m，零冲突。
   * ========================================================================== */

  const teaCornerGroup = new THREE.Group();
  teaCornerGroup.name = 'town_tea_corner';
  group.add(teaCornerGroup);

  // 1. 车床旋削实木小圆桌（整体前移 +0.46m 至 x=3.44, z=-1.20，配合遮阳伞与后方右拱门白石柱及右侧路灯均留出清晰净空！）
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(3.44, 0, -1.20);
  const tableProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.065, 0.24),
    new THREE.Vector2(0.088, 0.42),
    new THREE.Vector2(0.056, 0.62),
    new THREE.Vector2(0.14, 0.72),
    new THREE.Vector2(0.002, 0.74),
  ];
  const tablePedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(tableProfile, 16)), walnutOakMat);
  tablePedestal.castShadow = true;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.52, 0.055, 24)), honeyOakMat);
  tableTop.position.y = 0.755;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.545, 0.012, 8, 28)), brassMat);
  tableBrassRim.rotation.x = Math.PI * 0.5;
  tableBrassRim.position.y = 0.768;
  // 底座三岔雕花铸铁脚撑
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.045, 0.06)), forgedIronMat);
    foot.position.set(Math.cos(a) * 0.17, 0.024, Math.sin(a) * 0.17);
    foot.rotation.y = -a;
    teaTableGroup.add(foot);
  }
  teaTableGroup.add(
    tablePedestal,
    tableTop,
    tableBrassRim,
    H.createContactShadowDecal(tracker, { w: 1.52, d: 1.52, opacity: 0.44 })
  );
  teaCornerGroup.add(teaTableGroup);

  // 2. 雪瓷茶具与三层点心架（三杯配置呼应三姐妹微服出行！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.96,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(3.44, 0.785, -1.20);
  teaService.rotation.y = 0.24;
  teaCornerGroup.add(teaService);

  // 2B. 优雅皇家蓝白条纹遮雨伞篷（稳重铸铁伞座 + 车床胡桃木伞杆 + 八面拱弧伞盖 + 波浪花边垂檐；整体向广场前侧 +Z 平移 +0.48m 至 x=3.50, z=-1.30，后缘彻底远离主建筑右拱门白石柱 >= 0.60m！）
  const teaUmbrellaGroup = new THREE.Group();
  teaUmbrellaGroup.name = 'town_tea_cafe_umbrella';
  teaUmbrellaGroup.position.set(3.50, 0, -1.30);

  const uBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.045),
    new THREE.Vector2(0.17, 0.085),
    new THREE.Vector2(0.075, 0.125),
    new THREE.Vector2(0.055, 0.26),
    new THREE.Vector2(0.002, 0.28),
  ];
  const uBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(uBaseProfile, 16)), forgedIronMat);
  uBase.castShadow = true;
  uBase.receiveShadow = true;
  const uPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 2.38, 12)), walnutOakMat);
  uPole.position.y = 1.24;
  uPole.castShadow = true;
  const uMidCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.10, 12)), brassMat);
  uMidCollar.position.y = 1.38;

  const teaUmbrellaPivot = new THREE.Group();
  teaUmbrellaPivot.position.set(0, 2.34, 0);
  teaUmbrellaPivot.rotation.x = 0.06; // 微微向广场倾展，优雅迎景挡雨

  const umbrellaTex = createCafeUmbrellaTex(THREE, tracker);
  const umbrellaCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: umbrellaTex,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  // 8 面拱弧伞顶（LatheGeometry 细腻微拱轮廓，自然垂落）
  const canopyProfile = [
    new THREE.Vector2(0.005, 0.27),
    new THREE.Vector2(0.24, 0.23),
    new THREE.Vector2(0.54, 0.15),
    new THREE.Vector2(0.81, 0.04),
    new THREE.Vector2(1.02, -0.13),
    new THREE.Vector2(1.04, -0.25), // 垂直波浪遮雨垂檐
  ];
  const uCanopyGeo = tracker.geo(new THREE.LatheGeometry(canopyProfile, 16));
  const uCanopy = new THREE.Mesh(uCanopyGeo, umbrellaCanopyMat);
  uCanopy.castShadow = true;
  uCanopy.receiveShadow = true;

  // 伞顶黄铜小尖饰 + 8 根内撑木伞骨
  const uFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.26),
    new THREE.Vector2(0.06, 0.27),
    new THREE.Vector2(0.026, 0.33),
    new THREE.Vector2(0.042, 0.38),
    new THREE.Vector2(0.002, 0.45),
  ], 10)), brassMat);
  const uRunner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 10)), brassMat);
  uRunner.position.y = -0.18;
  teaUmbrellaPivot.add(uCanopy, uFinial, uRunner);

  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.16, 0),
      new THREE.Vector3(Math.cos(a) * 0.52, 0.11, Math.sin(a) * 0.52),
      new THREE.Vector3(Math.cos(a) * 0.99, -0.12, Math.sin(a) * 0.99),
    ]);
    teaUmbrellaPivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 8, 0.009, 5, false)), honeyOakMat));
  }

  teaUmbrellaGroup.add(
    uBase,
    uPole,
    uMidCollar,
    teaUmbrellaPivot,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40 })
  );
  teaCornerGroup.add(teaUmbrellaGroup);

  // 3. 圆桌两侧两把锻铁曲木靠背椅（各带独立接触阴影）
  function buildBistroChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.44, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, forgedIronMat);
      leg.position.set(lx, 0.22, lz);
      cg.add(leg);
    });
    const seatBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.23, 0.04, 16)), walnutOakMat);
    seatBase.position.y = 0.45;
    seatBase.castShadow = true;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.032, 16)), cushionBlueMat);
    cushion.position.y = 0.482;
    const backRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.016, 8, 18)), forgedIronMat);
    backRing.position.set(0, 0.74, -0.21);
    const backInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.01, 6, 14)), brassMat);
    backInner.position.set(0, 0.74, -0.21);
    [-0.17, 0.17].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.34, 6)), forgedIronMat);
      post.position.set(sx, 0.60, -0.21);
      cg.add(post);
    });
    cg.add(
      seatBase,
      cushion,
      backRing,
      backInner,
      H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.38 })
    );
    return cg;
  }
  teaCornerGroup.add(buildBistroChair(2.74, -1.08, 0.92));
  teaCornerGroup.add(buildBistroChair(4.14, -1.10, -0.90));

  // 4. 复古手写菜单/精装旧书堆（随茶桌前移后稳坐外侧边台 x=2.42, z=-2.24，距左侧铁艺椅靠背净空 >= 0.60m，零靠背铁环穿书！）
  const bookCrateGroup = new THREE.Group();
  bookCrateGroup.name = 'town_tea_book_crate';
  bookCrateGroup.position.set(2.42, 0, -2.24);
  bookCrateGroup.rotation.y = 0.10;
  const crateBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.44, 0.44)), walnutOakMat);
  crateBody.position.y = 0.22;
  crateBody.castShadow = true;
  crateBody.receiveShadow = true;
  const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.04, 0.48)), honeyOakMat);
  crateTop.position.y = 0.45;
  const crateTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.03, 0.46)), brassMat);
  crateTrim.position.y = 0.10;
  bookCrateGroup.add(
    crateBody,
    crateTop,
    crateTrim,
    H.createContactShadowDecal(tracker, { w: 0.90, d: 0.64, opacity: 0.42, shape: 'rect' })
  );
  teaCornerGroup.add(bookCrateGroup);

  const menuBookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 14,
    withShadow: true,
  });
  menuBookstack.name = 'town_tea_menu_bookstack';
  menuBookstack.position.set(2.30, 0.472, -2.23);
  menuBookstack.rotation.y = 0.14;
  teaCornerGroup.add(menuBookstack);

  // 5. 街角人字手写黑板菜单木架（同步配合前移至 x=4.98, z=-1.46，与右椅、点心钟罩边几及右侧双头路灯 5.62 均保持充裕净空！）
  const menuBoardGroup = new THREE.Group();
  menuBoardGroup.position.set(4.98, 0, -1.46);
  menuBoardGroup.rotation.y = -0.32;
  const menuTex = createTeaMenuBoardTex(THREE, tracker);
  const menuFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: menuTex,
    roughness: 0.62,
    metalness: 0.05,
  }));
  // 前倾木框面板 + 后撑脚
  const frontLeaf = new THREE.Group();
  frontLeaf.position.set(0, 0.86, 0);
  frontLeaf.rotation.x = -0.20;
  const frameBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.82, 0.042)), walnutOakMat);
  frameBox.position.y = -0.32;
  frameBox.castShadow = true;
  const menuPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.72)), menuFaceMat);
  menuPlane.position.set(0, -0.32, 0.023);
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.92, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.44, 0);
    frontLeaf.add(leg);
  });
  frontLeaf.add(frameBox, menuPlane);

  const backLeaf = new THREE.Group();
  backLeaf.position.set(0, 0.86, 0);
  backLeaf.rotation.x = 0.22;
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.92, 0.04)), walnutOakMat);
    leg.position.set(lx, -0.44, 0);
    backLeaf.add(leg);
  });
  const backBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.035, 0.03)), walnutOakMat);
  backBrace.position.set(0, -0.58, 0);
  backLeaf.add(backBrace);

  menuBoardGroup.add(
    frontLeaf,
    backLeaf,
    H.createContactShadowDecal(tracker, { w: 0.74, d: 0.66, opacity: 0.40, shape: 'rect' })
  );
  teaCornerGroup.add(menuBoardGroup);

  // 6. 茶桌后侧长条雕花花箱（微东移至 x=3.54 与左侧精装书堆台面留出清晰呼吸缝）
  const teaPlanterGroup = new THREE.Group();
  teaPlanterGroup.position.set(3.54, 0, -2.58);
  const tpBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.34, 0.36)), walnutOakMat);
  tpBox.position.y = 0.17;
  tpBox.castShadow = true;
  const tpRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.05, 0.42)), porcelainMat);
  tpRim.position.y = 0.35;
  const tpSoil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.98, 0.05, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d2118, roughness: 0.95 }))
  );
  tpSoil.position.y = 0.33;
  teaPlanterGroup.add(
    tpBox,
    tpRim,
    tpSoil,
    H.createContactShadowDecal(tracker, { w: 1.28, d: 0.58, opacity: 0.40, shape: 'rect' })
  );

  const teaFlowerbed = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'frostBloom',
        width: 1.04,
        height: 0.38,
        depth: 0.40,
        layers: 8,
        blossomCount: 16,
        blossomColors: [0x60a5fa, 0x93c5fd, 0xe0f2fe, 0xfef3c7],
        seed: 31,
        swayAmp: 0.032,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 1.04,
        height: 0.38,
        depth: 0.40,
        layers: 7,
        seed: 31,
        swayAmp: 0.032,
        withShadow: false,
      });
  teaFlowerbed.position.set(0, 0.34, 0);
  teaPlanterGroup.add(teaFlowerbed);
  foliageItems.push(teaFlowerbed);
  teaCornerGroup.add(teaPlanterGroup);

  // 7. 【R6–R10 新增】街角茶摊旁水晶点心钟罩边几（配合花箱微东移至 x=4.44, z=-2.36，与花箱、右椅、菜单架及路灯均留足净空）
  const clocheStandGroup = new THREE.Group();
  clocheStandGroup.name = 'town_tea_pastry_cloche';
  clocheStandGroup.position.set(4.44, 0, -2.36);

  const standPedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.17, 0.045),
    new THREE.Vector2(0.085, 0.11),
    new THREE.Vector2(0.046, 0.24),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.042, 0.49),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.002, 0.58),
  ];
  const standPed = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(standPedProfile, 16)), walnutOakMat);
  standPed.castShadow = true;
  const standTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.26, 0.036, 20)), honeyOakMat);
  standTop.position.y = 0.585;
  standTop.receiveShadow = true;
  const platterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.011, 8, 24)), brassMat);
  platterRim.rotation.x = Math.PI * 0.5;
  platterRim.position.y = 0.612;
  const platterPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.21, 0.018, 20)), porcelainMat);
  platterPlate.position.y = 0.612;

  // 钟罩内焦糖布丁（左前）
  const puddingProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.056, 0.088),
    new THREE.Vector2(0.048, 0.104),
    new THREE.Vector2(0.002, 0.106),
  ];
  const puddingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
    roughness: 0.28,
    metalness: 0.04,
  }));
  const caramelGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7c2d12,
    roughness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));
  const puddingBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(puddingProfile, 14)), puddingMat);
  puddingBody.position.set(-0.075, 0.622, 0.042);
  const puddingCaramel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.022, 14)), caramelGlazeMat);
  puddingCaramel.position.set(-0.075, 0.720, 0.042);
  const creamDollop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), porcelainMat);
  creamDollop.position.set(-0.075, 0.742, 0.042);
  const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22 }));
  const berryTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 8)), berryMat);
  berryTop.position.set(-0.072, 0.760, 0.044);

  // 钟罩内栗子蒙布朗塔（右后 + 右前小颗）
  const montBlancProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.072, 0.032),
    new THREE.Vector2(0.060, 0.075),
    new THREE.Vector2(0.042, 0.118),
    new THREE.Vector2(0.020, 0.148),
    new THREE.Vector2(0.002, 0.156),
  ];
  const chestnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa16207,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
    roughness: 0.56,
  }));
  const montBlancMain = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(montBlancProfile, 14)), chestnutMat);
  montBlancMain.position.set(0.068, 0.622, -0.028);
  const chestnutGlaze = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), caramelGlazeMat);
  chestnutGlaze.position.set(0.068, 0.784, -0.028);
  const montBlancMini = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(montBlancProfile, 12)), chestnutMat);
  montBlancMini.scale.setScalar(0.72);
  montBlancMini.position.set(0.056, 0.622, 0.088);

  // LatheGeometry 半透水晶玻璃点心钟罩 + 水晶圆钮
  const clocheProfile = [
    new THREE.Vector2(0.224, 0.0),
    new THREE.Vector2(0.224, 0.16),
    new THREE.Vector2(0.214, 0.23),
    new THREE.Vector2(0.180, 0.295),
    new THREE.Vector2(0.118, 0.342),
    new THREE.Vector2(0.042, 0.362),
    new THREE.Vector2(0.018, 0.372),
    new THREE.Vector2(0.034, 0.398),
    new THREE.Vector2(0.028, 0.422),
    new THREE.Vector2(0.002, 0.430),
  ];
  const clocheGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const clocheDome = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(clocheProfile, 24)), clocheGlassMat);
  clocheDome.position.y = 0.620;

  // 钟罩内暖金柔光微晕碟片（无 PointLight，随茶摊交互微亮）
  const clocheHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd78c,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clocheHalo = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.22, 18)), clocheHaloMat);
  clocheHalo.rotation.x = -Math.PI * 0.5;
  clocheHalo.position.y = 0.624;

  clocheStandGroup.add(
    standPed,
    standTop,
    platterRim,
    platterPlate,
    puddingBody,
    puddingCaramel,
    creamDollop,
    berryTop,
    montBlancMain,
    chestnutGlaze,
    montBlancMini,
    clocheDome,
    clocheHalo,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40 })
  );
  teaCornerGroup.add(clocheStandGroup);

  // 8. 【R6–R10 新增】街角茶摊左侧锻铁手提花篮（同步随茶桌组前移至 1.92, -1.16 远离左椅与后侧书堆台面，升级 3D 立体花冠）
  const flowerBasketGroup = new THREE.Group();
  flowerBasketGroup.name = 'town_tea_flower_basket';
  flowerBasketGroup.position.set(1.92, 0, -1.16);
  flowerBasketGroup.rotation.y = 0.38;

  const basketProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.185, 0.11),
    new THREE.Vector2(0.228, 0.24),
    new THREE.Vector2(0.245, 0.28),
    new THREE.Vector2(0.218, 0.285),
    new THREE.Vector2(0.188, 0.16),
  ];
  const basketMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basketProfile, 16)), honeyOakMat);
  basketMesh.castShadow = true;
  const basketIronRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.236, 0.013, 8, 22)), forgedIronMat);
  basketIronRim.rotation.x = Math.PI * 0.5;
  basketIronRim.position.y = 0.278;
  const basketIronBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.194, 0.009, 6, 20)), brassMat);
  basketIronBand.rotation.x = Math.PI * 0.5;
  basketIronBand.position.y = 0.135;
  const basketHandle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.242, 0.014, 8, 22, Math.PI)),
    forgedIronMat
  );
  basketHandle.position.y = 0.275;
  const basketRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.045, 0.045)), royalBlueMat);
  basketRibbon.position.set(0, 0.515, 0);

  const basketBouquetA = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'frostBloom',
        width: 0.48,
        height: 0.32,
        depth: 0.46,
        layers: 6,
        blossomCount: 12,
        blossomColors: [0x60a5fa, 0x93c5fd, 0xf43f5e, 0xfef3c7],
        seed: 83,
        swayAmp: 0.036,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.48,
        height: 0.32,
        depth: 0.46,
        layers: 5,
        seed: 83,
        swayAmp: 0.036,
        withShadow: false,
      });
  basketBouquetA.position.set(0, 0.24, 0);

  flowerBasketGroup.add(
    basketMesh,
    basketIronRim,
    basketIronBand,
    basketHandle,
    basketRibbon,
    basketBouquetA,
    H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38 })
  );
  foliageItems.push(basketBouquetA);
  teaCornerGroup.add(flowerBasketGroup);

  /* ==========================================================================
   * 【三】广场告示画廊木架（广场西北缘 x: -3.36, z: -2.06，向右平移 0.44m 并微收挑檐，
   * 与桥头白色柱灯(-5.48,-2.55)外轮廓及挑檐之间留足 >= 0.35m 清晰空气间隙，且远离北门主墩！）
   * ========================================================================== */

  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'town_plaza_gallery';
  galleryGroup.position.set(-3.36, 0, -1.80);
  galleryGroup.rotation.y = 0.10;
  group.add(galleryGroup);

  // 底层接触阴影（覆盖整个木架底座与前排花槽）
  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.58, d: 1.24, opacity: 0.46, shape: 'rect' })
  );

  // 左右雕花橡木立柱 + 阶梯雪瓷石柱础 + 精雕弧形木檐托（ExtrudeGeometry S 卷木牛腿托 + 锻铁角花撑）
  const corbelBracketShape = new THREE.Shape();
  corbelBracketShape.moveTo(0.0, 0.0);
  corbelBracketShape.lineTo(0.42, 0.0);
  corbelBracketShape.quadraticCurveTo(0.40, -0.10, 0.28, -0.14);
  corbelBracketShape.bezierCurveTo(0.20, -0.18, 0.18, -0.34, 0.12, -0.44);
  corbelBracketShape.quadraticCurveTo(0.07, -0.50, 0.0, -0.50);
  corbelBracketShape.closePath();
  const corbelBracketGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelBracketShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  corbelBracketGeo.translate(0, 0, -0.0425);
  const corbelScrollStudGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));

  [-1.08, 1.08].forEach((px) => {
    const plinthBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.12, 0.40)), porcelainMat);
    plinthBot.position.set(px, 0.06, 0);
    plinthBot.receiveShadow = true;
    const plinthTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.16, 0.30)), porcelainMat);
    plinthTop.position.set(px, 0.20, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.24, 0.14)), walnutOakMat);
    post.position.set(px, 1.32, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.06, 0.20)), brassMat);
    collar.position.set(px, 2.38, 0);
    // 前后成对精雕 S 卷木檐托（稳稳托起双坡小雨檐）
    const cFront = new THREE.Mesh(corbelBracketGeo, walnutOakMat);
    cFront.position.set(px, 2.40, 0.05);
    cFront.rotation.y = -Math.PI * 0.5;
    cFront.castShadow = true;
    const cBack = new THREE.Mesh(corbelBracketGeo, walnutOakMat);
    cBack.position.set(px, 2.40, -0.05);
    cBack.rotation.y = Math.PI * 0.5;
    // 檐托侧面鎏金铆钉花扣
    const stud = new THREE.Mesh(corbelScrollStudGeo, brassMat);
    stud.position.set(px, 2.24, 0.24);
    // 内侧弧形锻铁角撑连接横梁
    const dirIn = px < 0 ? 1 : -1;
    const ironBrace = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 6, 12, Math.PI * 0.5)),
      forgedIronMat
    );
    ironBrace.position.set(px + dirIn * 0.22, 2.04, 0);
    ironBrace.rotation.z = px < 0 ? Math.PI * 0.5 : 0;
    galleryGroup.add(plinthBot, plinthTop, post, collar, cFront, cBack, stud, ironBrace);
  });

  // 中间厚实木背板 + 装饰护框
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.38, 0.09)), walnutOakMat);
  boardBack.position.set(0, 1.48, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.08, 0.22)), honeyOakMat);
  boardLedge.position.set(0, 0.77, 0.05);
  const boardTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.12, 0.24)), walnutOakMat);
  boardTopBeam.position.set(0, 2.26, 0);
  galleryGroup.add(boardBack, boardLedge, boardTopBeam);

  // 避雨哥特双坡小檐 + 精雕前檐波浪封檐板 + 淡金屋脊顶饰（微收挑檐宽至 2.48m，杜绝与桥头灯擦碰）
  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.08, 0.54)), slateEaveMat);
  eaveFront.position.set(0, 2.50, 0.20);
  eaveFront.rotation.x = 0.46;
  eaveFront.castShadow = true;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.08, 0.50)), slateEaveMat);
  eaveBack.position.set(0, 2.50, -0.18);
  eaveBack.rotation.x = -0.46;
  const eaveFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.09, 0.045)), honeyOakMat);
  eaveFascia.position.set(0, 2.34, 0.45);
  const eaveGoldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.024, 0.052)), brassMat);
  eaveGoldStrip.position.set(0, 2.34, 0.46);
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.07, 0.09)), brassMat);
  eaveRidge.position.set(0, 2.64, 0.01);
  const ridgeFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), brassMat);
  ridgeFinial.position.set(0, 2.78, 0.01);
  galleryGroup.add(eaveFront, eaveBack, eaveFascia, eaveGoldStrip, eaveRidge, ridgeFinial);

  // 左/主展区：显式接入高清 GPT 资产 worldTex.artTexture('painting_gallery_seascape') + 适度自发光 emissiveMap 保证黄昏下灯塔海港清晰通透！
  const harborPainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.98,
    frameWidth: 0.088,
    subject: 'seascape',
    seed: 5,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  const seascapeArtTex = worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_seascape')
    : null;
  let seascapeCanvasMat = null;
  const galleryWashMats = [];
  harborPainting.traverse((child) => {
    if (!child || !child.isMesh || !child.material) return;
    if (seascapeArtTex && child.geometry && child.geometry.type === 'PlaneGeometry' && !child.material.transparent) {
      child.material.map = seascapeArtTex;
      child.material.emissiveMap = seascapeArtTex;
      child.material.emissive = new THREE.Color(0xfff5e0);
      child.material.emissiveIntensity = 0.46;
      if (seascapeArtTex.userData && seascapeArtTex.userData.normalMap) {
        child.material.normalMap = seascapeArtTex.userData.normalMap;
        child.material.normalScale = new THREE.Vector2(0.32, 0.32);
      }
      child.material.roughness = 0.40;
      child.material.needsUpdate = true;
      seascapeCanvasMat = child.material;
    } else if (child.material.transparent && child.material.blending === THREE.AdditiveBlending) {
      child.material.opacity = 0.12;
      galleryWashMats.push(child.material);
    }
  });
  if (harborPainting.lampMat) {
    harborPainting.lampMat.color.setHex(0xfbe8c4);
    harborPainting.lampMat.emissive.setHex(0xf0bc62);
    harborPainting.lampMat.emissiveIntensity = 0.92;
  }
  harborPainting.position.set(-0.37, 1.48, 0.06);
  galleryGroup.add(harborPainting);

  // 右侧展区：威斯特利亚冰晶家徽与利维莫尔镇港务市集告示板（含柔和微光便于黄昏阅读）
  const bulletinTex = createTownBulletinTex(THREE, tracker);
  const bulletinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 1.02, 0.045)), brassMat);
  bulletinFrame.position.set(0.60, 1.48, 0.065);
  const bulletinPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.67, 0.95)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: bulletinTex,
      emissiveMap: bulletinTex,
      emissive: new THREE.Color(0xfff6e4),
      emissiveIntensity: 0.22,
      roughness: 0.68,
      metalness: 0.04,
    }))
  );
  bulletinPlane.position.set(0.60, 1.48, 0.091);
  galleryGroup.add(bulletinFrame, bulletinPlane);

  // 画廊木架底前矮花槽（3D 立体玫瑰花冠 + 体积叶簇 H.createFloweringShrub，彻底替换 X 形锯齿花丛！）
  const galPlanter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.30, 0.36)), walnutOakMat);
  galPlanter.position.set(0, 0.15, 0.23);
  const galPlanterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.045, 0.42)), porcelainMat);
  galPlanterRim.position.set(0, 0.31, 0.23);
  const galFlowers = typeof H.createFloweringShrub === 'function'
    ? H.createFloweringShrub(tracker, {
        style: 'rose',
        width: 1.42,
        height: 0.42,
        depth: 0.44,
        layers: 8,
        blossomCount: 18,
        blossomColors: [0xf43f5e, 0xfb7185, 0xfef3c7, 0xfff1f2],
        seed: 42,
        swayAmp: 0.036,
        withShadow: false,
      })
    : H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'rose',
        width: 1.42,
        height: 0.42,
        depth: 0.44,
        layers: 7,
        seed: 42,
        swayAmp: 0.036,
        withShadow: false,
      });
  galFlowers.position.set(0, 0.30, 0.24);
  const galPlanterShadow = H.createContactShadowDecal(tracker, { w: 1.80, d: 0.62, opacity: 0.34, shape: 'rect' });
  galPlanterShadow.position.set(0, 0.009, 0.24);
  galleryGroup.add(
    galPlanter,
    galPlanterRim,
    galFlowers,
    galPlanterShadow
  );
  foliageItems.push(galFlowers);

  /* ==========================================================================
   * 【四】王都街区 3A 中世纪店铺 ABC 区域混搭升级（彻底消灭现代条纹棚，全员 y = 0 精准接地！）
   *   - 方案 B（广场西南角）：雪瓷提花丝绒皇家华盖花艺亭 H.createRoyalVelvetPavilion @ (-6.85, 0, 2.28)
   *   - 方案 A（东段滨水区）：半木石板瓦烘焙坊铺 H.createMedievalTimberKiosk @ (10.55, 0, 2.22)
   *   - 方案 C（西段商街区）：12 辐木轮麻布篷书卷匠人推车 H.createArtisanWagonStall @ (-14.58, 0, 2.22)
   * ========================================================================== */
  function make3DFlowerMound(style, width, height, depth, seed, blossomColors, blossomCount = 16) {
    if (typeof H.createFloweringShrub === 'function') {
      return H.createFloweringShrub(tracker, {
        style,
        width,
        height,
        depth,
        layers: 7,
        blossomCount,
        blossomColors,
        seed,
        swayAmp: 0.036,
        withShadow: false,
      });
    }
    return H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width,
      height,
      depth,
      layers: 6,
      seed,
      swayAmp: 0.036,
      withShadow: false,
    });
  }

  // 方案 B：王都雪瓷提花丝绒皇家华盖花艺亭（严格 y = 0 接地，西距花桶 >= 0.50m，东距路灯 >= 0.65m，南距护栏 >= 0.34m）
  const westFlowerPavilion = H.createRoyalVelvetPavilion(tracker, {
    width: 2.50,
    depth: 1.44,
    height: 2.82,
    canopyColor: 0x1642a8,
    trimColor: 0xe4c77b,
    waresType: 'florist',
    signTextureKey: 'sign_florist',
    bannerTextureKey: 'banner_royal_capital',
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  westFlowerPavilion.name = 'town_west_royal_florist_pavilion';
  westFlowerPavilion.position.set(-6.85, 0, 2.02);
  westFlowerPavilion.rotation.y = Math.PI - 0.12;
  group.add(westFlowerPavilion);

  // 方案 A：东段滨水半木石板瓦烘焙坊铺（严格 y = 0 接地，withOven: false，西距灯柱 >= 1.7m，东距路灯 >= 1.5m，南距护栏 >= 0.34m）
  const eastBakeryKiosk = H.createMedievalTimberKiosk(tracker, {
    width: 2.50,
    depth: 1.46,
    height: 2.85,
    withOven: false,
    waresType: 'bakery',
    signTextureKey: 'sign_bakery',
    roofTint: 0x3b4858,
    woodTint: 0x5c3a22,
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  eastBakeryKiosk.name = 'town_east_medieval_bakery_kiosk';
  eastBakeryKiosk.position.set(10.55, 0, 1.96);
  eastBakeryKiosk.rotation.y = Math.PI + 0.12;
  group.add(eastBakeryKiosk);

  // 方案 C：西段商街 12 辐木轮麻布篷书卷匠人手推车（严格 y = 0 接地，远离贝阿特丽丝 NPC、两侧路灯与护栏）
  const westScrollWagon = H.createArtisanWagonStall(tracker, {
    width: 2.30,
    depth: 1.38,
    tarpColor: 0xeae0cc,
    accentColor: 0x26488a,
    waresType: 'scrolls',
    signTextureKey: 'sign_scroll_shop',
    scale: 0.74,
    withLight: false,
    withShadow: true,
  });
  westScrollWagon.name = 'town_west_scroll_artisan_wagon';
  westScrollWagon.position.set(-14.48, 0, 2.04);
  westScrollWagon.rotation.y = Math.PI - 0.06;
  group.add(westScrollWagon);

  // 两座推车旁各添一只釉面雪瓷花桶（同步右花桶左让至 12.60, 2.24 紧邻水果推车并远离木路牌）
  function buildPorcelainFlowerUrn(x, z, style, seed) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const urnProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.21, 0.18),
      new THREE.Vector2(0.19, 0.34),
      new THREE.Vector2(0.23, 0.42),
      new THREE.Vector2(0.20, 0.43),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 16)), porcelainMat);
    urn.castShadow = true;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.011, 6, 18)), royalBlueMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.24;
    const bloom = make3DFlowerMound(
      style, 0.52, 0.40, 0.52, seed,
      style === 'frostBloom' ? [0x60a5fa, 0x93c5fd, 0xe0f2fe] : [0xf43f5e, 0xfbbf24, 0xfef3c7],
      12
    );
    bloom.position.y = 0.38;
    ug.add(
      urn,
      band,
      bloom,
      H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.38 })
    );
    foliageItems.push(bloom);
    return ug;
  }
  group.add(buildPorcelainFlowerUrn(-8.75, 2.28, 'frostBloom', 71));
  group.add(buildPorcelainFlowerUrn(12.50, 2.18, 'rose', 79));

  /* ==========================================================================
   * 【四B】利维莫尔招牌定制精细道具（LatheGeometry / ExtrudeGeometry）：
   *   1. 运河开阔观景位黄铜天文望远镜立柱 @ (3.75, 0, 2.46)（北移留足 >=0.55m 南岸石砖呼吸缝，面朝开阔运河与东侧白石桥/雪山！）
   *   2. 东段白石桥头雕花木质路标牌 @ (14.35, 0, -2.28)（R6 与东花车/桥头宫灯/喷泉严格四段拆开，右尖端 <= 1875px 零裁边！）
   * ========================================================================== */

  // 1. 运河观景黄铜望远镜立柱（向广场内侧回缩 0.48m 至 z = 1.98，彻底脱离前景铁艺护栏 3.42 与白石压顶 3.32！）
  const spyglassGroup = new THREE.Group();
  spyglassGroup.name = 'town_canal_spyglass_prop';
  spyglassGroup.position.set(3.75, 0, 1.98);
  group.add(spyglassGroup);

  // 厚重铸铁阶梯加重观景底座（彻底取代轻飘白色圆片，稳重扎实零悬浮！）
  const spyBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.41, 0.075),
    new THREE.Vector2(0.35, 0.115),
    new THREE.Vector2(0.33, 0.165),
    new THREE.Vector2(0.26, 0.205),
    new THREE.Vector2(0.002, 0.215),
  ];
  const spyCastBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spyBaseProfile, 8)), forgedIronMat);
  spyCastBase.rotation.y = Math.PI / 8;
  spyCastBase.castShadow = true;
  spyCastBase.receiveShadow = true;
  const spyBaseBrassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.345, 0.014, 8, 20)), brassMat);
  spyBaseBrassRing.rotation.x = Math.PI * 0.5;
  spyBaseBrassRing.position.y = 0.135;
  // 4 枚厚重黄铜地脚螺栓锚固底座
  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.036, 6));
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bolt = new THREE.Mesh(boltGeo, brassMat);
    bolt.position.set(Math.cos(ba) * 0.365, 0.09, Math.sin(ba) * 0.365);
    spyglassGroup.add(bolt);
  }
  spyglassGroup.add(
    spyCastBase,
    spyBaseBrassRing,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 1.12, opacity: 0.48 })
  );

  // 三只加厚 ExtrudeGeometry 雕花卷曲铸铁支脚（牢固铆接于铸铁加重底座之上）
  const footShape = new THREE.Shape();
  footShape.moveTo(0.0, 0.0);
  footShape.lineTo(0.31, 0.0);
  footShape.quadraticCurveTo(0.27, 0.095, 0.16, 0.15);
  footShape.quadraticCurveTo(0.095, 0.21, 0.068, 0.34);
  footShape.lineTo(0.0, 0.34);
  footShape.closePath();
  const footGeo = tracker.geo(new THREE.ExtrudeGeometry(footShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  footGeo.translate(0, 0, -0.028);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(footGeo, forgedIronMat);
    leg.position.y = 0.165;
    leg.rotation.y = (i / 3) * Math.PI * 2 + 0.52;
    leg.castShadow = true;
    spyglassGroup.add(leg);
  }

  // LatheGeometry 车床旋削三段式加重铸铁黄铜立柱
  const spyColumnProfile = [
    new THREE.Vector2(0.002, 0.18),
    new THREE.Vector2(0.135, 0.18),
    new THREE.Vector2(0.118, 0.28),
    new THREE.Vector2(0.078, 0.42),
    new THREE.Vector2(0.094, 0.54),
    new THREE.Vector2(0.062, 0.62),
    new THREE.Vector2(0.054, 0.96),
    new THREE.Vector2(0.082, 1.04),
    new THREE.Vector2(0.064, 1.12),
    new THREE.Vector2(0.088, 1.16),
    new THREE.Vector2(0.002, 1.17),
  ];
  const spyColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spyColumnProfile, 16)), forgedIronMat);
  spyColumn.castShadow = true;
  const spyCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.015, 8, 20)), brassMat);
  spyCollar.rotation.x = Math.PI * 0.5;
  spyCollar.position.y = 0.54;
  const spyTopCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 8, 20)), brassMat);
  spyTopCollar.rotation.x = Math.PI * 0.5;
  spyTopCollar.position.y = 1.15;
  spyglassGroup.add(spyColumn, spyCollar, spyTopCollar);

  // 可水平旋转的万向托叉（ExtrudeGeometry）+ 指向开阔东岸运河、白石桥与雪山风车
  const spyglassYawPivot = new THREE.Group();
  spyglassYawPivot.position.set(0, 1.18, 0);
  spyglassYawPivot.rotation.y = -0.52; // 默认朝向开阔东运河、白石桥与雪山方向
  spyglassGroup.add(spyglassYawPivot);

  const yokeShape = new THREE.Shape();
  yokeShape.moveTo(-0.085, 0.0);
  yokeShape.lineTo(0.085, 0.0);
  yokeShape.lineTo(0.095, 0.24);
  yokeShape.lineTo(0.058, 0.24);
  yokeShape.lineTo(0.052, 0.055);
  yokeShape.lineTo(-0.052, 0.055);
  yokeShape.lineTo(-0.058, 0.24);
  yokeShape.lineTo(-0.095, 0.24);
  yokeShape.closePath();
  const yokeGeo = tracker.geo(new THREE.ExtrudeGeometry(yokeShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  yokeGeo.translate(0, 0, -0.021);
  const yokeMesh = new THREE.Mesh(yokeGeo, brassMat);
  spyglassYawPivot.add(yokeMesh);

  // 投币小盒（贴柱身上部，呼应台词「投半枚铜币」）
  const coinSlotBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.14, 0.08)), brassMat);
  coinSlotBox.position.set(0.075, -0.18, 0.02);
  spyglassYawPivot.add(coinSlotBox);

  const spyglassPitchPivot = new THREE.Group();
  spyglassPitchPivot.position.set(0, 0.20, 0);
  spyglassPitchPivot.rotation.x = 0.18; // 微仰角望向远方教堂尖顶与风车
  spyglassYawPivot.add(spyglassPitchPivot);

  // LatheGeometry 阶梯式复古黄铜望远镜筒（绕 Y 轴车削后转至 -Z 为物镜前端）
  const tubeProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.030, -0.44),
    new THREE.Vector2(0.036, -0.40),
    new THREE.Vector2(0.036, -0.26),
    new THREE.Vector2(0.052, -0.24),
    new THREE.Vector2(0.058, -0.04),
    new THREE.Vector2(0.068, 0.02),
    new THREE.Vector2(0.076, 0.34),
    new THREE.Vector2(0.088, 0.38),
    new THREE.Vector2(0.090, 0.50),
    new THREE.Vector2(0.078, 0.50),
    new THREE.Vector2(0.074, 0.44),
  ];
  const tubeGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 20));
  tubeGeo.rotateX(-Math.PI * 0.5);
  const tubeMesh = new THREE.Mesh(tubeGeo, brassMat);
  tubeMesh.castShadow = true;

  // 镜筒黑色雕花箍环与手握皮套环
  const gripSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.061, 0.059, 0.18, 16)), walnutOakMat);
  gripSleeve.rotation.x = Math.PI * 0.5;
  gripSleeve.position.z = 0.14;

  // 侧方小型寻星镜与俯仰手轮
  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.28, 10)), brassMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.068, 0.072, -0.06);
  const sideKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.024, 12)), brassMat);
  sideKnob.rotation.z = Math.PI * 0.5;
  sideKnob.position.set(0.105, 0, 0);

  // 冰蓝镀膜物镜玻璃 + 交互时星辉微晕
  const lensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.04,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  }));
  const objLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.075, 18)), lensMat);
  objLens.position.set(0, 0, -0.455);
  objLens.rotation.y = Math.PI;
  const eyeLens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.026, 14)), lensMat);
  eyeLens.position.set(0, 0, 0.442);

  const spyLensGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const spyLensGlint = new THREE.Sprite(spyLensGlintMat);
  spyLensGlint.position.set(0, 0, -0.52);
  spyLensGlint.scale.set(0.46, 0.46, 1);

  spyglassPitchPivot.add(tubeMesh, gripSleeve, finderTube, sideKnob, objLens, eyeLens, spyLensGlint);

  // 2. 东段广场右侧空位雕花木质路标牌 @ (15.40, 0, -2.02)（移至喷泉亭右侧开阔空位不挡喷泉柱，放大箭牌清晰易读！）
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'town_east_bridge_signpost';
  signpostGroup.position.set(15.40, 0, -2.02);
  group.add(signpostGroup);

  const spPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.24, 8)), porcelainMat);
  spPlinth.position.y = 0.12;
  spPlinth.receiveShadow = true;

  const spPoleProfile = [
    new THREE.Vector2(0.002, 0.22),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.072, 0.42),
    new THREE.Vector2(0.068, 2.26),
    new THREE.Vector2(0.095, 2.34),
    new THREE.Vector2(0.062, 2.42),
    new THREE.Vector2(0.084, 2.48),
    new THREE.Vector2(0.002, 2.54),
  ];
  const spPole = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(spPoleProfile, 12)), walnutOakMat);
  spPole.castShadow = true;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  spFinial.position.y = 2.64;
  const spRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.014, 6, 16)), forgedIronMat);
  spRing.rotation.x = Math.PI * 0.5;
  spRing.position.y = 0.36;

  // 定制放大 ExtrudeGeometry 燕尾箭头指路牌构建器（1.22× 放大清晰双面贴字 + 微自发光黄昏可读）
  function buildArrowPlaque({ y, ry, dirRight, title, subtitle, arrow }) {
    const pg = new THREE.Group();
    pg.position.set(0, y, 0);
    pg.rotation.y = ry;

    const w = 1.24;
    const h = 0.42;
    const tip = 0.22;
    const signShape = new THREE.Shape();
    if (dirRight) {
      signShape.moveTo(-0.18, -h * 0.5);
      signShape.lineTo(w - tip, -h * 0.5);
      signShape.lineTo(w, 0);
      signShape.lineTo(w - tip, h * 0.5);
      signShape.lineTo(-0.18, h * 0.5);
      signShape.lineTo(-0.08, 0);
      signShape.closePath();
    } else {
      signShape.moveTo(0.18, -h * 0.5);
      signShape.lineTo(-(w - tip), -h * 0.5);
      signShape.lineTo(-w, 0);
      signShape.lineTo(-(w - tip), h * 0.5);
      signShape.lineTo(0.18, h * 0.5);
      signShape.lineTo(0.08, 0);
      signShape.closePath();
    }

    const boardGeo = tracker.geo(new THREE.ExtrudeGeometry(signShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }));
    boardGeo.translate(0, 0, -0.026);
    const board = new THREE.Mesh(boardGeo, walnutOakMat);
    board.castShadow = true;

    const tex = createSignpostPlaqueTex(THREE, tracker, {
      title,
      subtitle,
      arrow,
      arrowLeft: !dirRight,
    });
    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.16,
      color: tex ? 0xffffff : 0x5c3c24,
      roughness: 0.56,
      metalness: 0.05,
    }));
    const cx = dirRight ? (w - tip - 0.16) * 0.5 : -(w - tip - 0.16) * 0.5;
    const labelGeo = tracker.geo(new THREE.PlaneGeometry(0.98, 0.34));
    const faceFront = new THREE.Mesh(labelGeo, faceMat);
    faceFront.position.set(cx, 0, 0.036);
    const faceBack = new THREE.Mesh(labelGeo, faceMat);
    faceBack.position.set(cx, 0, -0.036);
    faceBack.rotation.y = Math.PI;

    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.44, 0.088)), forgedIronMat);
    pg.add(board, faceFront, faceBack, strap);
    return pg;
  }

  signpostGroup.add(
    spPlinth,
    spPole,
    spFinial,
    spRing,
    buildArrowPlaque({ y: 2.12, ry: 0.22, dirRight: true,  title: '东境海崖', subtitle: 'EAST SEA CLIFF', arrow: '→' }),
    buildArrowPlaque({ y: 1.62, ry: 0.06, dirRight: false, title: '公爵府花园', subtitle: 'DUCAL GARDEN',  arrow: '←' }),
    buildArrowPlaque({ y: 1.12, ry: 0.20, dirRight: true,  title: '北境官道', subtitle: 'NORTHERN ROAD', arrow: '↗' }),
    H.createContactShadowDecal(tracker, { w: 0.94, d: 0.94, opacity: 0.44 })
  );

  // 路标石础底座西侧 3D 立体玫瑰花簇
  const spBaseFoliage = make3DFlowerMound('rose', 0.58, 0.34, 0.54, 95, [0xf43f5e, 0xfb7185, 0xfef3c7], 10);
  spBaseFoliage.position.set(-0.24, 0.04, 0.16);
  signpostGroup.add(spBaseFoliage);
  foliageItems.push(spBaseFoliage);

  /* ==========================================================================
   * 【五】街面自然散落微细节（H.createGroundScatterCluster）+ 滨水微光萤点
   * 落瓣、湿鹅卵石边、风吹羊皮纸页、桥畔与长椅细碎秋叶，打破规则地面平面感。
   * ========================================================================== */

  const scatterSpecs = [
    // 落瓣：散落在茶摊与两座花摊周围
    { x: 3.35, z: -1.66, opts: { type: 'petals', count: 24, width: 3.4, depth: 1.6, scale: 1.02, seed: 101 } },
    { x: -6.75, z: 1.92, opts: { type: 'petals', count: 22, radius: 1.9, scale: 1.0, seed: 102 } },
    { x: 11.10, z: 1.80, opts: { type: 'petals', count: 18, radius: 1.9, scale: 0.96, seed: 103 } },
    // 湿鹅卵石边：沿南北路缘石缝隙自然过渡
    { x: -7.6, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 201 } },
    { x: 7.8, z: -2.72, opts: { type: 'pebbles', count: 26, width: 11.5, depth: 0.50, scale: 0.80, color: 0x6f7e94, seed: 202 } },
    { x: 0.6, z: 3.04, opts: { type: 'pebbles', count: 32, width: 21.0, depth: 0.44, scale: 0.76, color: 0x6a788f, seed: 203 } },
    // 风吹羊皮纸页：画廊石阶干燥边飘落蓝封告示页（避开近景积水洼）+ 茶摊旁飘落红封手写菜单页
    { x: -2.28, z: -1.84, opts: { type: 'papers', count: 6, radius: 0.88, scale: 0.90, color: 0x1658eb, y: 0.026, seed: 301 } },
    { x: 2.66, z: -1.40, opts: { type: 'papers', count: 5, radius: 1.12, scale: 0.84, color: 0x9b1c2c, y: 0.022, seed: 302 } },
    // 卷边秋叶：长椅、桥畔路标与南侧护栏边自然过渡
    { x: 0.4, z: 2.34, opts: { type: 'leaves', count: 18, width: 8.2, depth: 1.05, scale: 0.88, seed: 401 } },
    { x: 15.40, z: -1.85, opts: { type: 'leaves', count: 16, radius: 1.45, scale: 0.82, seed: 405 } },
    { x: -8.55, z: 2.48, opts: { type: 'leaves', count: 16, width: 3.2, depth: 0.95, scale: 0.84, seed: 409 } },
    { x: -17.4, z: 2.25, opts: { type: 'leaves', count: 14, radius: 1.65, scale: 0.85, seed: 413 } },
    { x: 14.3, z: 2.28, opts: { type: 'leaves', count: 15, radius: 1.75, scale: 0.85, seed: 417 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  // 滨水微光萤点（零 PointLight，黄昏与夜晚自然亮起）
  const watersideFireflies = createWatersideFireflies(THREE, tracker);
  group.add(watersideFireflies.points);

  /* ==========================================================================
   * 【六】新增 3 处原著微服出行口吻 [E] 微交互（坐标严格避开既有 5 交互 + 4 出口 + NPC，间距 >= 3.1m）
   *   1. town_tea_corner_menu  @ (3.35, -1.42)  r=1.65
   *   2. town_harbor_gallery   @ (-3.80, -1.38) r=1.65
   *   3. town_canal_spyglass   @ (3.75, 2.15)   r=1.65（南岸开阔运河观景黄铜望远镜）
   * ========================================================================== */

  const fxState = {
    teaBurstTimer: 0,
    teaBurstTotal: 4.2,
    teaDialogIdx: 0,

    galleryBurstTimer: 0,
    galleryBurstTotal: 4.0,
    galleryDialogIdx: 0,

    spyglassTimer: 0,
    spyglassTotal: 4.4,
    spyglassDialogIdx: 0,
    spyglassTargetYaw: -0.52,
    spyglassTargetPitch: 0.16,
  };

  const teaCornerLines = [
    '木牌上用粉笔写着「栗子点心三个铜币，热红茶附赠曲奇」。……三个铜币到底算便宜还是贵来着？算了，总之比贝阿特丽丝上次拍出去的那枚金币便宜得多。',
    '雪瓷壶嘴还冒着细细的白气。茶摊老板大概察觉到了远处便装护卫的气场，硬是把三层点心架摆得比公爵府下午茶还齐整。……这算哪门子的微服。',
    '压在旧书堆上的手写菜单背面，有人用铅笔添了一行小字：「今日焦糖布丁限购十份」。大概是怕再遇见一口气喊三十个的客人吧。',
    '端起冰蓝描金的瓷杯抿了一口，佛手柑香气混着运河的凉风。不用应付贵族茶会的客套话，只坐在街角慢悠悠喝茶，其实挺舒服的。',
  ];

  const harborGalleryLines = [
    '画框里画的是黄昏时的利维莫尔东岸海港，帆影线条很干净。旁边挂着威斯特利亚的冰晶徽记，底下的潮汐表已经被行人翻得卷了边。',
    '告示栏最角落贴着一张皱巴巴的纸：「走失橘猫，尾尖发白，悬赏一铜币」。下面有人用炭笔补了一句：「已寻回，另有二十只橘猫与一只黄狗暂未认领」。',
    '商行新贴的秋市布告写着「深海蓝宝石首饰特惠」。……总觉得那家店摆在橱窗里的，多半还是普通的青金石。',
    '细雨打湿了画廊木檐，画框上方的黄铜小灯照得海面暖融融的。逛完这条街，顺路往东边海崖走走好像也不错。',
  ];

  const spyglassLines = [
    '往铜管里投了半枚铜币，旋动焦距环——对岸礼拜堂的玫瑰窗与高坡上的旧风车一下拉近到眼前。连教堂屋脊上晒太阳的那只白鸽都看得一清二楚。',
    '把镜筒往西边稍微偏了偏，正好能望见公爵府花园高墙外露出的两株蓝枫梢头。……嗯，这个角度看不到大门前的执事，可以放心再多逛半小时。',
    '调高仰角望向远处的雪山隘口，薄雾里隐约能看见北境官道的石桥和几辆慢悠悠的商队马车。偶尔站在镇子水岸边这样发呆，也挺像在度假的。',
    '镜筒边缘被人摸得发亮，大概平时总有海港的水手和贪玩的孩子抢着往里瞧。目镜上还沾着一点点糖霜——该不会是刚才贝阿特丽丝偷偷垫脚看过吧。',
  ];

  const spyglassAngles = [
    { yaw: -0.52, pitch: 0.16 }, // 望向开阔东运河、白石拱桥与远山风车
    { yaw: 0.24,  pitch: 0.24 }, // 望向礼拜堂玫瑰窗与高坡风车
    { yaw: -0.18, pitch: 0.28 }, // 调高仰角望向远方雪山隘口与官道
    { yaw: 0.68,  pitch: 0.14 }, // 偏西望向公爵府花园蓝枫梢头
  ];

  // 全部地面微交互提示圈默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16；望远镜标记圆心严禁压入底座！
  function addPropInteractMarker(x, z, color, radius = 0.56) {
    const m = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    m.group.position.set(x, 0, z);
    m.group.visible = false;
    const ringMat = m.ring && m.ring.material;
    if (ringMat && ringMat.uniforms && ringMat.uniforms.uOpacity) {
      ringMat.uniforms.uOpacity.value = 0;
    }
    if (m.gem) m.gem.visible = false;
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMat, x, z });
  }
  addPropInteractMarker(3.44, -0.64, 0x7dd3fc, 0.56);
  addPropInteractMarker(-3.36, -0.96, 0xe5c16b, 0.56);
  addPropInteractMarker(3.75, 0.92, 0x93c5fd, 0.50);

  const interactables = [
    {
      id: 'town_tea_corner_menu',
      label: '翻看街角茶摊手写菜单与雪瓷点心架',
      prompt: '按 [E] 翻看茶摊手写菜单 · 闻一闻刚沏好的红茶',
      x: 3.44,
      z: -0.64,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: 3.44, y: 1.6, z: -1.20 });

        const msg = teaCornerLines[fxState.teaDialogIdx % teaCornerLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_harbor_gallery',
      label: '驻足查看广场告示画廊与港湾油画',
      prompt: '按 [E] 查看广场告示画廊 · 港湾油画与领地告示',
      x: -3.36,
      z: -0.96,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.galleryBurstTimer = fxState.galleryBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.6, x: -3.36, y: 2.1, z: -1.80 });

        const msg = harborGalleryLines[fxState.galleryDialogIdx % harborGalleryLines.length];
        fxState.galleryDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'town_canal_spyglass',
      label: '透过南岸黄铜观景望远镜眺望开阔运河与远山',
      prompt: '按 [E] 扶起黄铜观景镜 · 眺望开阔运河、白石桥与远方雪山',
      x: 3.75,
      z: 1.12,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const idx = fxState.spyglassDialogIdx % spyglassLines.length;
        const pose = spyglassAngles[idx % spyglassAngles.length];
        fxState.spyglassTimer = fxState.spyglassTotal;
        fxState.spyglassTargetYaw = pose.yaw;
        fxState.spyglassTargetPitch = pose.pitch;
        playSfx('chime');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: 3.75, y: 1.5, z: 1.98 });

        const msg = spyglassLines[idx];
        fxState.spyglassDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【七】每帧动态更新与资源清理（热循环零 GC 分配）
   * ========================================================================== */

  const medievalStalls = [westFlowerPavilion, eastBakeryKiosk, westScrollWagon];
  const baseRoughness = [0.72, 0.70, 0.54];
  const flutterEnvBuf = { windStrength: 0.55 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength || 0.3;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }
    let galleryBoost = 0;
    if (fxState.galleryBurstTimer > 0) {
      fxState.galleryBurstTimer = Math.max(0, fxState.galleryBurstTimer - safeDt);
      galleryBoost = Math.sin((1 - fxState.galleryBurstTimer / fxState.galleryBurstTotal) * Math.PI);
    }
    let spyBoost = 0;
    if (fxState.spyglassTimer > 0) {
      fxState.spyglassTimer = Math.max(0, fxState.spyglassTimer - safeDt);
      spyBoost = Math.sin((1 - fxState.spyglassTimer / fxState.spyglassTotal) * Math.PI);
    }

    // 3. 雨天露天木面/檐面轻微湿润高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.45, rain);
    }

    // 4. 4 盏车床雕花铸铁街灯烛芯呼吸闪烁 + 地面暖琥珀反光池 + 钟罩内微光
    const nightWarm = 0.28 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'tea' ? teaBoost : cl.tag === 'gallery' ? galleryBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.6 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.58,
        (0.10 + nightWarm * 0.16 + rain * 0.12 + tagBoost * 0.20) * breath
      );
    }
    clocheHaloMat.opacity = Math.min(0.46, (0.12 + nightWarm * 0.12 + teaBoost * 0.22) * (0.92 + 0.08 * Math.sin(elapsed * 3.2)));

    // 4B. 运河观景黄铜望远镜柔和转向与物镜星芒
    const lerpK = 1 - Math.exp(-safeDt * 3.6);
    const idleSweep = Math.sin(elapsed * 0.35) * 0.04;
    spyglassYawPivot.rotation.y += ((fxState.spyglassTargetYaw + idleSweep) - spyglassYawPivot.rotation.y) * lerpK;
    spyglassPitchPivot.rotation.x += (fxState.spyglassTargetPitch - spyglassPitchPivot.rotation.x) * lerpK;
    lensMat.emissiveIntensity = THREE.MathUtils.clamp(0.32 + nightWarm * 0.28 + spyBoost * 0.52, 0.28, 1.15);
    spyLensGlintMat.opacity = Math.min(0.55, (0.12 + dusk * 0.14 + night * 0.18 + spyBoost * 0.30) * (0.86 + 0.14 * Math.sin(elapsed * 4.0)));
    const glintSc = 0.42 + spyBoost * 0.32;
    spyLensGlint.scale.set(glintSc, glintSc, 1);

    // 5. 茶具热气（单调递增时钟防倒流）、遮雨伞微风轻摆、旧书铜书签微动、港湾海景油画自发光与公告牌顶灯严控 <= 1.22 防烧白
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    teaUmbrellaPivot.rotation.z = Math.sin(elapsed * (1.1 + wind * 1.4)) * (0.012 + wind * 0.022);
    menuBookstack.update(elapsed);
    harborPainting.update(elapsed, safeEnv);
    if (seascapeCanvasMat) {
      seascapeCanvasMat.emissiveIntensity = THREE.MathUtils.clamp(
        0.34 + dusk * 0.16 + night * 0.24 + galleryBoost * 0.22,
        0.30,
        0.74
      );
    }
    if (harborPainting.lampMat) {
      harborPainting.lampMat.emissiveIntensity = THREE.MathUtils.clamp(
        0.72 + dusk * 0.22 + night * 0.24 + galleryBoost * 0.18,
        0.68,
        1.22
      );
    }
    for (let wi = 0; wi < galleryWashMats.length; wi++) {
      galleryWashMats[wi].opacity = THREE.MathUtils.clamp(0.08 + dusk * 0.04 + night * 0.04 + galleryBoost * 0.04, 0.06, 0.16);
    }

    // 6. 垂瓣花箱、花摊布艺垂帘、街面散落微细节（零 GC 复用 flutterEnvBuf）与滨水微光萤点
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    for (let i = 0; i < medievalStalls.length; i++) {
      const st = medievalStalls[i];
      if (st && typeof st.update === 'function') st.update(elapsed, safeEnv);
    }
    const useFlutter = teaBoost > 0.05 || galleryBoost > 0.05 || spyBoost > 0.05;
    if (useFlutter) {
      flutterEnvBuf.windStrength = Math.max(wind, 0.55);
    }
    const scatterEnv = useFlutter ? flutterEnvBuf : safeEnv;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, scatterEnv);
    }

    watersideFireflies.material.uniforms.uTime.value = elapsed;
    const fireflyVis = (0.12 + dusk * 0.58 + night * 0.82) * (1.0 - rain * 0.68) + spyBoost * 0.25;
    watersideFireflies.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(fireflyVis, 0.04, 0.92);

    // 7. 微交互地面提示符：默认隐藏（visible=false, uOpacity=0），仅玩家贴近 < 1.35m 时柔和微现 <= 0.16
    const hasPlayerPos = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    const px = hasPlayerPos ? safeEnv.playerX : 9999;
    const pz = hasPlayerPos ? safeEnv.playerZ : 9999;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = hasPlayerPos ? Math.hypot(px - im.x, pz - im.z) : 9999;
      if (dist < 1.35) {
        const t = THREE.MathUtils.clamp((1.35 - dist) / 0.85, 0, 1);
        const targetOp = t * t * 0.16;
        if (targetOp > 0.004) {
          im.marker.group.visible = true;
          im.marker.update(elapsed);
          if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
            im.ringMat.uniforms.uOpacity.value = Math.min(0.16, targetOp);
          }
        } else {
          im.marker.group.visible = false;
          if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
            im.ringMat.uniforms.uOpacity.value = 0;
          }
        }
      } else {
        im.marker.group.visible = false;
        if (im.ringMat && im.ringMat.uniforms && im.ringMat.uniforms.uOpacity) {
          im.ringMat.uniforms.uOpacity.value = 0;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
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
