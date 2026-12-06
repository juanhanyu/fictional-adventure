/**
 * js/world3d/layers/ice_canyon/props.js
 * 赫兰防线 · 冰封峡谷（ice_canyon）— 英雄级营地/铃兰干花道具与羁绊微交互层
 *
 * 严格规范：
 *   - 零 import 语句；统一通过 enhanceProps(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight；绝不将共享 worldTex 贴图放进 tracker.tex()
 *   - R5 两组英雄级核心细致物品景（每件配接触阴影）：
 *       1) 赫兰前线篝火铁壶营地（围石火塘 + 多层柔和 GLSL 舌焰 + 三脚吊架 LatheGeometry 熏黑铁壶 + 滚烫姜茶杯 + H.createCarvedLanternPost 无光源营灯 + H.createDetailedBookstack 巡逻日志 + 垂冰风铃）
 *       2) 北极铃兰干花与前线纪念木箱小景（覆霜军木箱 + LatheGeometry 玻璃瓶北极铃兰干花簇 + H.createOrnateFramePainting 迷你素描框 + 定制赫兰雪谷堪舆图 + H.createTeaServiceSet 行军茶具）
 *   - R6 次级微细节与极寒生机（6 处岩缝冰霜北极铃兰花丛 H.createLayeredFoliageCluster + 8 组碎冰/散石/巡逻纸页/干花瓣 H.createGroundScatterCluster）
 *   - R7 火星余烬、单调时钟铁壶/茶具白气、狂风垂冰风铃摆动（update 热循环零每帧 GC）
 *   - R8 2 处原著赫兰前线与艾诺羁绊 [E] 微交互（避开艾诺 NPC、既有 4 交互与 3 出口）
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
 * 定制 CanvasTexture：赫兰冰封峡谷堪舆图与北极铃兰干花标本手记（由 tracker.tex 管理释放）
 */
function createHulanSurveyMapTex(THREE, tracker, H) {
  const w = 384;
  const h = 288;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 旧羊皮纸微霜暖底
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f3ebd8');
  bg.addColorStop(0.6, '#e8dcc2');
  bg.addColorStop(1, '#dce3ec');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 外框与北境方位经纬线
  ctx.strokeStyle = '#334e73';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 淡蓝峡谷等高线与冰隙裂谷示意图
  ctx.strokeStyle = 'rgba(56, 130, 196, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const y0 = 64 + i * 32;
    ctx.beginPath();
    ctx.moveTo(28, y0);
    ctx.bezierCurveTo(105, y0 - 16, 160, y0 + 22, 238, y0 - 8);
    ctx.bezierCurveTo(285, y0 - 20, 325, y0 + 12, 354, y0 - 4);
    ctx.stroke();
  }

  // 中央峡谷冰隙与悬链桥手绘标记
  ctx.fillStyle = 'rgba(125, 211, 252, 0.36)';
  ctx.beginPath();
  ctx.moveTo(156, 54);
  ctx.lineTo(188, 54);
  ctx.lineTo(176, 238);
  ctx.lineTo(148, 238);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#5c3d24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(144, 148);
  ctx.lineTo(192, 148);
  ctx.stroke();

  // 双烽火台朱红圆标 + 风崖指向箭
  const markBeacon = (bx, by) => {
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.stroke();
  };
  markBeacon(108, 134);
  markBeacon(224, 134);

  // 右下角淡蓝墨水手绘北极铃兰速写
  ctx.save();
  ctx.translate(302, 206);
  ctx.strokeStyle = '#1e5aa8';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-18, 42);
  ctx.quadraticCurveTo(-8, 6, 14, -22);
  ctx.stroke();
  // 三朵垂挂小铃兰花萼
  const bells = [[-4, 10], [4, -4], [13, -18]];
  for (let i = 0; i < bells.length; i++) {
    const [bx, by] = bells[i];
    ctx.fillStyle = '#f0f9ff';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx + 7, by + 8, 6.2, Math.PI, 0);
    ctx.lineTo(bx + 14, by + 15);
    ctx.lineTo(bx, by + 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // 银绿细叶
  ctx.strokeStyle = '#4d7c72';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-16, 40);
  ctx.quadraticCurveTo(-36, 12, -24, -10);
  ctx.stroke();
  ctx.restore();

  // 提瓦特/枫丹风纯矢量异世界花体堪舆图标题与标本手记（零汉字/英文字母）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 28, 38, 224, {
      size: 15, color: '#1e3a5f', accentColor: '#b48a3e', align: 'left', seed: 8101, density: 0.80,
    });
    H.drawFantasyScript(ctx, 28, 250, 178, {
      size: 11, color: '#475569', accentColor: '#1e3a5f', align: 'left', seed: 8102, density: 0.78,
    });
    H.drawFantasyScript(ctx, 252, 252, 118, {
      size: 11, color: '#1658eb', accentColor: '#4d7c72', align: 'left', seed: 8103, density: 0.76,
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * P0-4：柔和多层篝火丝绸舌焰 ShaderMaterial（NormalBlending 琥珀橙→暖金清晰火舌，绝不叠加烧白！）
 */
function createCampfireFlameMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
      uWind: { value: 0.6 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        float sway = sin(uTime * 7.8 + h * 6.5) * (0.052 + uBoost * 0.055) * h;
        float bend = -uWind * 0.060 * h * h;
        p.x += sway + bend;
        p.z += cos(uTime * 6.4 + h * 5.2) * 0.042 * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float y = vUv.y;
        float cx = abs(vUv.x - 0.5) * 2.0;
        float wave = 0.5 + 0.5 * sin(vUv.x * 15.0 + uTime * 6.2 - y * 11.0)
                   * cos(y * 9.5 - uTime * 8.4);
        float flick = 0.5 + 0.5 * sin(vUv.x * 9.0 - y * 15.0 + uTime * 9.2);
        float profile = mix(0.84, 0.09, pow(y, 0.72));
        float shape = smoothstep(profile, profile * 0.18, cx + (wave - 0.5) * 0.34);
        float vMask = smoothstep(0.0, 0.13, y) * smoothstep(1.0, 0.24, y);
        // 琥珀深红 → 炽橙 → 暖金清晰火舌渐变，彻底杜绝纯白过曝中心
        vec3 outerC = vec3(0.76, 0.16, 0.02);
        vec3 midC   = vec3(0.95, 0.44, 0.06);
        vec3 coreC  = vec3(1.00, 0.76, 0.24);
        vec3 col = mix(outerC, midC, smoothstep(0.14, 0.54, shape));
        col = mix(col, coreC, smoothstep(0.58, 0.96, shape * (1.0 - y * 0.48) * (0.80 + 0.20 * flick)));
        float alpha = clamp(shape * vMask * (0.76 + uBoost * 0.12), 0.0, 0.88);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * (0.86 + uBoost * 0.12), alpha);
      }
    `,
  }));
}

/**
 * P0-3：柔边不规则焦黑融雪灰烬圆垫纹理（替代篝火围石正下方刺眼的纯蓝灰矩形方块垫板！）
 */
function createMeltAshPadTex(THREE, tracker, seed = 905) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 1. 不规则多叶融雪湿冻土焦黑外圈
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const dist = sz * (0.04 + rng() * 0.13);
    const rx = sz * (0.22 + rng() * 0.14);
    const ry = rx * (0.68 + rng() * 0.30);
    const ox = cx + Math.cos(a) * dist;
    const oy = cy + Math.sin(a) * dist;
    const g = ctx.createRadialGradient(ox, oy, rx * 0.08, ox, oy, rx);
    g.addColorStop(0.0, 'rgba(20, 16, 15, 0.78)');
    g.addColorStop(0.52, 'rgba(34, 28, 26, 0.52)');
    g.addColorStop(0.82, 'rgba(54, 52, 56, 0.20)');
    g.addColorStop(1.0, 'rgba(54, 52, 56, 0.0)');
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(a);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. 中心深焦黑灰烬床与零星白灰炭末
  const coreG = ctx.createRadialGradient(cx, cy, 8, cx, cy, sz * 0.30);
  coreG.addColorStop(0.0, 'rgba(14, 10, 9, 0.96)');
  coreG.addColorStop(0.55, 'rgba(28, 22, 20, 0.88)');
  coreG.addColorStop(1.0, 'rgba(28, 22, 20, 0.0)');
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.30, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.pow(rng(), 0.75) * sz * 0.34;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    const s = 1.5 + rng() * 3.8;
    const pick = rng();
    ctx.fillStyle = pick > 0.65
      ? `rgba(116, 110, 106, ${(0.18 + rng() * 0.24).toFixed(2)})`
      : (pick > 0.14
        ? `rgba(12, 9, 8, ${(0.35 + rng() * 0.42).toFixed(2)})`
        : 'rgba(186, 68, 24, 0.24)');
    ctx.fillRect(px, py, s, s * (0.7 + rng() * 0.6));
  }

  // 3. 柔和有机边界衰减（零矩形硬边）
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, sz * 0.18, cx, cy, sz * 0.48);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.65, 'rgba(255,255,255,0.85)');
  mask.addColorStop(0.90, 'rgba(255,255,255,0.28)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * P0-3：纵向粗糙原木树皮漫反射与凹凸纹理（彻底告别纯色乐高木柴圆柱！）
 */
function createRoughBarkTextures(THREE, tracker, seed = 621) {
  const w = 256;
  const h = 256;
  const diffC = makeSafeCanvas(w, h);
  const bumpC = makeSafeCanvas(w, h);
  if (!diffC || !bumpC) return { map: null, bumpMap: null };
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  if (!dCtx || !bCtx) return { map: null, bumpMap: null };
  const rng = makeSeededRng(seed);

  dCtx.fillStyle = '#473121';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, w, h);

  // 纵向深裂树皮脊沟（沿 V 轴延展）
  for (let i = 0; i < 64; i++) {
    const x = rng() * w;
    const lw = 2.0 + rng() * 5.5;
    const isRidge = rng() > 0.44;
    dCtx.strokeStyle = isRidge
      ? `rgba(108, 78, 54, ${(0.35 + rng() * 0.35).toFixed(2)})`
      : `rgba(22, 13, 8, ${(0.52 + rng() * 0.36).toFixed(2)})`;
    dCtx.lineWidth = lw;
    dCtx.beginPath();
    dCtx.moveTo(x, 0);
    dCtx.bezierCurveTo(x + (rng() - 0.5) * 14, h * 0.33, x + (rng() - 0.5) * 14, h * 0.68, x + (rng() - 0.5) * 8, h);
    dCtx.stroke();

    bCtx.strokeStyle = isRidge ? 'rgba(226,226,226,0.68)' : 'rgba(20,20,20,0.78)';
    bCtx.lineWidth = lw * 1.05;
    bCtx.stroke();
  }

  // 细碎树皮横纹鳞片与点状寒霜
  for (let i = 0; i < 240; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const pw = 3 + rng() * 8;
    const ph = 1.5 + rng() * 3.5;
    dCtx.fillStyle = rng() > 0.86
      ? 'rgba(220, 238, 252, 0.24)'
      : (rng() > 0.5 ? 'rgba(92, 66, 46, 0.32)' : 'rgba(18, 10, 6, 0.40)');
    dCtx.fillRect(px, py, pw, ph);
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(200,200,200,0.34)' : 'rgba(42,42,42,0.40)';
    bCtx.fillRect(px, py, pw, ph);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bumpMap };
}

/**
 * P0-3：原木年轮切面纹理（同心深浅年轮 + 放射劈裂木纹 + 粗糙外皮圈）
 */
function createLogEndGrainTex(THREE, tracker, seed = 733) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 外圈深褐粗糙树皮环
  ctx.fillStyle = '#362216';
  ctx.fillRect(0, 0, sz, sz);

  // 浅暖木心边材径向渐变
  const g = ctx.createRadialGradient(cx - 4, cy + 3, 4, cx, cy, sz * 0.44);
  g.addColorStop(0.0, '#9a6e47');
  g.addColorStop(0.38, '#bf9263');
  g.addColorStop(0.84, '#d3ad7e');
  g.addColorStop(0.95, '#593b25');
  g.addColorStop(1.0, '#362216');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // 11 圈自然微畸变同心年轮
  for (let rIdx = 1; rIdx <= 11; rIdx++) {
    const baseR = (rIdx / 12) * sz * 0.42;
    ctx.strokeStyle = rIdx % 2 === 0 ? 'rgba(92, 58, 32, 0.54)' : 'rgba(128, 86, 52, 0.36)';
    ctx.lineWidth = 1.2 + (rIdx % 3) * 0.55;
    ctx.beginPath();
    for (let s = 0; s <= 40; s++) {
      const a = (s / 40) * Math.PI * 2;
      const rad = baseR * (1.0 + 0.045 * Math.sin(a * 3.0 + rIdx) + 0.025 * Math.cos(a * 5.0 - seed));
      const x = cx - 3 + Math.cos(a) * rad;
      const y = cy + 2 + Math.sin(a) * rad;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 5 道自然干裂放射纹
  ctx.strokeStyle = 'rgba(42, 24, 14, 0.72)';
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + rng() * 0.55;
    const len = sz * (0.16 + rng() * 0.24);
    ctx.lineWidth = 1.6 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy + 2);
    ctx.lineTo(cx - 2 + Math.cos(a) * len, cy + 2 + Math.sin(a) * len);
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * P0-3：柔边起伏厚雪帽几何体（供 props.js 纪念木箱顶雪使用，淘汰硬方块白片！）
 */
function createPropSoftSnowCapGeo(THREE, tracker, w, d, thickness, seed) {
  const geo = tracker.geo(new THREE.BoxGeometry(w, thickness, d, 8, 3, 8));
  const pos = geo.attributes.position;
  const hw = Math.max(0.04, w * 0.5);
  const hd = Math.max(0.04, d * 0.5);
  const hh = Math.max(0.012, thickness * 0.5);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    const ny = (y + hh) / (2 * hh);
    const r = Math.min(1.0, Math.sqrt(nx * nx * 0.75 + nz * nz * 0.75));
    const pillow = Math.cos(r * Math.PI * 0.5);
    const wave = 0.5 + 0.5 * Math.sin(nx * 3.1 + seed) * Math.cos(nz * 2.8 - seed);
    if (ny > 0.25) {
      const dome = Math.pow(Math.max(0, pillow), 0.75);
      y = -hh + ny * thickness * (0.25 + 0.75 * dome) + (wave - 0.5) * thickness * 0.28 * dome;
    } else {
      y = -hh - Math.max(0, r - 0.65) * 0.08 * (0.5 + 0.5 * Math.sin(nx * 4.5 + seed));
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P1-5：柔边融雪粉雪漂移贴片纹理（无缝过渡融入冻雪路面，彻底消除突兀半球雪疙瘩！）
 */
function createSoftSnowDriftTex(THREE, tracker, seed = 812) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);
  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 多团交叠柔和风蚀雪晕
  for (let i = 0; i < 14; i++) {
    const ox = cx + (rng() - 0.5) * sz * 0.36;
    const oy = cy + (rng() - 0.5) * sz * 0.32;
    const rx = sz * (0.14 + rng() * 0.22);
    const ry = rx * (0.48 + rng() * 0.32);
    const g = ctx.createRadialGradient(ox, oy, rx * 0.05, ox, oy, rx);
    g.addColorStop(0.0, 'rgba(238, 248, 255, 0.38)');
    g.addColorStop(0.55, 'rgba(218, 238, 252, 0.16)');
    g.addColorStop(1.0, 'rgba(218, 238, 252, 0.0)');
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate((rng() - 0.5) * 0.6);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边衰减
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, sz * 0.10, cx, cy, sz * 0.48);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.60, 'rgba(255,255,255,0.65)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 冰封峡谷细致物品景与故事微交互层入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, meta, sceneMeta }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_canyon_props_layer';

  const rng = makeSeededRng(20261212);

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零 setTimeout 泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 安全取用共享 PBR 贴图（严禁直接放入 tracker.tex()！）
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const emberSpriteTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('ember') : glowDiscTex;

  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 共用精制材质（全部交由 tracker.mat 管理）
  const pineCrateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b523e,
    map: warmWoodMap,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const darkTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x453224,
    map: darkWoodMap,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const frostSnowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f8ff,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.34,
  }));

  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x90a8c2,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.82,
    metalness: 0.06,
    flatShading: true,
  }));

  const sootIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e242e,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.84,
  }));

  const tinCupMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8e6,
    roughness: 0.30,
    metalness: 0.78,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb96a,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const hulanClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a3e88,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.62,
  }));

  const lilyPetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2fbff,
    emissive: new THREE.Color(0x9be4ff),
    emissiveIntensity: 0.28,
    roughness: 0.24,
    clearcoat: 0.65,
    side: THREE.DoubleSide,
  }));

  const silverStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x70998f,
    roughness: 0.74,
    metalness: 0.05,
  }));

  const gingerTeaMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb45309,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.25,
    roughness: 0.12,
    clearcoat: 0.9,
  }));

  const icicleChimeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcff4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));

  // 动态对象集合
  const carvedLanterns = [];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const steamWisps = [];
  const chimeDangles = [];
  const chimePivots = [];

  /* ==========================================================================
   * 【一】R5 英雄焦点 1：赫兰前线篝火铁壶营地（西岸铁桥西侧背风平地 x = -4.10, z = -1.68）
   *       在 hero / near / props 三机位均有绝佳构图曝光，距所有既有交互与出口 > 2.75m
   * ========================================================================== */

  const campGroup = new THREE.Group();
  campGroup.name = 'ice_canyon_campfire_kettle_camp';
  // 微调至 (-3.72, 0, -0.78)：与独立弯头黑路灯 (-4.55, -2.08) 底座净距 >= 0.50m 且悬臂不压三脚架，骨架清澈无遮挡！
  campGroup.position.set(-3.72, 0, -0.78);
  group.add(campGroup);

  // 1. P0-3：围石火塘与柔边不规则焦黑融雪灰烬圆垫（彻底删除蓝灰矩形裸方块垫板，0 PointLight）
  const meltAshTex = createMeltAshPadTex(THREE, tracker, 905);
  const meltAshGeo = tracker.geo(new THREE.PlaneGeometry(1.94, 1.88));
  meltAshGeo.rotateX(-Math.PI * 0.5);
  const meltAshMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: meltAshTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const meltAshPad = new THREE.Mesh(meltAshGeo, meltAshMat);
  meltAshPad.name = 'campfire_melt_snow_ash_pad';
  meltAshPad.position.y = 0.015;
  meltAshPad.renderOrder = 2;
  meltAshPad.userData.isMeltAshPad = true;
  campGroup.add(meltAshPad);

  // 低矮有机起伏中心焦灰炭床（取代生硬圆柱盘）
  const ashMoundGeo = tracker.geo(new THREE.SphereGeometry(0.46, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  ashMoundGeo.scale(1.06, 0.16, 0.98);
  const ashBed = new THREE.Mesh(
    ashMoundGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1c1716, roughness: 0.97 }))
  );
  ashBed.position.y = 0.012;
  campGroup.add(ashBed);

  // P0-4：棱角炽热余烬炭块簇（严控 emissiveIntensity <= 0.86 防过曝烧白！）
  const coalBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x260c05,
    emissive: new THREE.Color(0xd9480f),
    emissiveIntensity: 0.66,
    roughness: 0.80,
    flatShading: true,
  }));
  const emberChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.082, 0));
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (i % 3) * 0.35;
    const rad = i < 3 ? i * 0.048 : (0.11 + (i % 4) * 0.052);
    const ch = new THREE.Mesh(emberChunkGeo, coalBedMat);
    ch.position.set(Math.cos(a) * rad, 0.07 + (i < 4 ? 0.036 : 0.015), Math.sin(a) * rad);
    ch.scale.set(0.9 + (i % 3) * 0.24, 0.46 + (i % 2) * 0.20, 0.85 + ((i + 1) % 3) * 0.18);
    ch.rotation.set(i * 0.7, a, i * 0.5);
    campGroup.add(ch);
  }

  // 10 块错落冻岩围石（紧凑围圆 r = 0.51..0.55m，外缘严格 <= 0.70m，为三脚架与劈柴垛留足安全净空！）
  const hearthRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.145, 0));
  const hearthStoneOuterR = 0.70;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.18;
    const rad = 0.51 + (i % 2) * 0.04;
    const rk = new THREE.Mesh(hearthRockGeo, frostStoneMat);
    rk.name = `campfire_hearth_stone_${i}`;
    rk.position.set(Math.cos(a) * rad, 0.10, Math.sin(a) * rad);
    rk.scale.set(1.06, 0.68 + (i % 3) * 0.12, 0.90);
    rk.rotation.set((rng() - 0.5) * 0.38, a, (rng() - 0.5) * 0.32);
    rk.userData.isHearthStone = true;
    rk.userData.radialDist = rad;
    campGroup.add(rk);
  }

  // P0-3：火塘内 4 根焦黑哑光木柴（收束长度至 0.46m 严守围石内侧 <= 0.42m，零穿石！）
  const roughBarkTex = createRoughBarkTextures(THREE, tracker, 621);
  const logEndGrainTex = createLogEndGrainTex(THREE, tracker, 733);
  const roughBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f523a,
    map: roughBarkTex.map,
    bumpMap: roughBarkTex.bumpMap,
    bumpScale: 0.036,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const logEndGrainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a578,
    map: logEndGrainTex,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const charredLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e1512,
    map: roughBarkTex.map || darkWoodMap,
    bumpMap: roughBarkTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.95,
    metalness: 0.02,
  }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.052, 0.46, 9));
  const emberTipGeo = tracker.geo(new THREE.DodecahedronGeometry(0.048, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.42;
    const logHolder = new THREE.Group();
    logHolder.position.set(Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16);
    logHolder.rotation.y = -a + Math.PI * 0.5;

    const lg = new THREE.Mesh(logGeo, [charredLogMat, logEndGrainMat, charredLogMat]);
    lg.rotation.x = 1.18;
    lg.castShadow = true;
    const tip = new THREE.Mesh(emberTipGeo, coalBedMat);
    tip.position.set(0, -0.03, -0.20);
    tip.scale.set(1.0, 0.78, 1.08);
    logHolder.add(lg, tip);
    campGroup.add(logHolder);
  }

  // P0-4：柔和跳动多层 NormalBlending 琥珀橙→暖金篝火火焰（清晰火舌，绝不烧成白坨！）
  const campFlameMat = createCampfireFlameMat(THREE, tracker);
  const campFlameGroup = new THREE.Group();
  campFlameGroup.position.set(0, 0.11, 0);
  const flamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.68, 0.78, 6, 10));
  flamePlaneGeo.translate(0, 0.39, 0);
  for (let k = 0; k < 3; k++) {
    const fp = new THREE.Mesh(flamePlaneGeo, campFlameMat);
    fp.rotation.y = (k / 3) * Math.PI;
    campFlameGroup.add(fp);
  }
  campGroup.add(campFlameGroup);

  // 克制暖琥珀地面反光晕池 + 低强度柔光精灵（零 PointLight，严防过曝烧白！）
  const firePoolGeo = tracker.geo(new THREE.CircleGeometry(2.05, 28));
  firePoolGeo.rotateX(-Math.PI * 0.5);
  const firePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xd96e20,
    transparent: true,
    opacity: 0.17,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const firePool = new THREE.Mesh(firePoolGeo, firePoolMat);
  firePool.position.set(0, 0.016, 0);
  campGroup.add(firePool);

  const fireHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xd96418,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireHalo = new THREE.Sprite(fireHaloMat);
  fireHalo.position.set(0, 0.46, 0);
  fireHalo.scale.set(1.55, 1.45, 1);
  campGroup.add(fireHalo);

  // 2. P1：精准外扩锻铁三脚吊架（3 条腿 120° 正对称倒三角布局，足端 r = 0.84m 严踩围石外侧平地，骨架线条清澈无斜插遮挡！）
  const tripodFootRadius = 0.84;
  const tripodTopY = 1.38;
  const tripodTopPt = new THREE.Vector3();
  const tripodFootPt = new THREE.Vector3();
  const tripodDir = new THREE.Vector3();
  const tripodUp = new THREE.Vector3(0, 1, 0);
  const tripodFootPadGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, 0.036, 8));
  const tripodAngles = [
    -Math.PI * 0.5,       // 腿 0 (-90°): (0.00, -0.84) 正北后中空地
    Math.PI / 6,          // 腿 1 (+30°): (+0.73, +0.42) 东南前侧空地
    (Math.PI * 5) / 6,    // 腿 2 (+150°): (-0.73, +0.42) 西南前侧空地
  ];
  for (let i = 0; i < 3; i++) {
    const a = tripodAngles[i];
    tripodTopPt.set(Math.cos(a) * 0.052, tripodTopY, Math.sin(a) * 0.052);
    tripodFootPt.set(Math.cos(a) * tripodFootRadius, 0.0, Math.sin(a) * tripodFootRadius);
    const legLen = tripodTopPt.distanceTo(tripodFootPt);
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.023, legLen, 8));
    const leg = new THREE.Mesh(legGeo, sootIronMat);
    leg.name = `campfire_tripod_leg_${i}`;
    leg.position.copy(tripodTopPt).add(tripodFootPt).multiplyScalar(0.5);
    tripodDir.subVectors(tripodTopPt, tripodFootPt).normalize();
    leg.quaternion.setFromUnitVectors(tripodUp, tripodDir);
    leg.castShadow = true;
    leg.userData.isTripodLeg = true;
    leg.userData.footX = tripodFootPt.x;
    leg.userData.footZ = tripodFootPt.z;
    leg.userData.footRadius = tripodFootRadius;
    leg.userData.hearthStoneOuterR = hearthStoneOuterR;
    campGroup.add(leg);

    // 脚端锻铁接地锚掌（稳扎围石外侧平地）
    const footPad = new THREE.Mesh(tripodFootPadGeo, sootIronMat);
    footPad.position.set(tripodFootPt.x, 0.018, tripodFootPt.z);
    campGroup.add(footPad);
  }
  const tripodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 6, 14)), sootIronMat);
  tripodCollar.rotation.x = Math.PI * 0.5;
  tripodCollar.position.y = tripodTopY - 0.04;
  campGroup.add(tripodCollar);

  // 悬链与可微摆的熏黑铸铁壶枢纽
  const kettlePivot = new THREE.Group();
  kettlePivot.position.set(0, tripodTopY - 0.05, 0);
  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.40, 6)), sootIronMat);
  chainRod.position.y = -0.20;
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 12)), sootIronMat);
  hookRing.position.y = -0.40;
  kettlePivot.add(chainRod, hookRing);

  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(0, -0.74, 0);
  // 精细 LatheGeometry 熏黑军用铁壶身
  const kettleProfile = [
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.115, 0.00),
    new THREE.Vector2(0.155, 0.045),
    new THREE.Vector2(0.168, 0.110),
    new THREE.Vector2(0.142, 0.185),
    new THREE.Vector2(0.094, 0.222),
    new THREE.Vector2(0.102, 0.236),
    new THREE.Vector2(0.088, 0.242),
    new THREE.Vector2(0.068, 0.262),
    new THREE.Vector2(0.022, 0.274),
    new THREE.Vector2(0.002, 0.278),
  ];
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 20)), sootIronMat);
  kettleBody.castShadow = true;
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 8)), brassMat);
  kettleKnob.position.y = 0.292;
  const kettleBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.166, 0.006, 6, 22)), brassMat);
  kettleBand.rotation.x = Math.PI * 0.5;
  kettleBand.position.y = 0.115;
  // S 弯铁壶嘴
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.132, 0.095, 0),
    new THREE.Vector3(0.205, 0.125, 0),
    new THREE.Vector3(0.235, 0.195, 0),
    new THREE.Vector3(0.268, 0.228, 0),
  ]);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.018, 8, false)), sootIronMat);
  // 提梁拱把
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, 0.205, 0),
    new THREE.Vector3(-0.105, 0.345, 0),
    new THREE.Vector3(0.0,    0.375, 0),
    new THREE.Vector3(0.105,  0.345, 0),
    new THREE.Vector3(0.125,  0.205, 0),
  ]);
  const kettleBail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 14, 0.011, 6, false)), sootIronMat);
  kettleGroup.add(kettleBody, kettleKnob, kettleBand, kettleSpout, kettleBail);
  kettlePivot.add(kettleGroup);
  campGroup.add(kettlePivot);

  // 铁壶滚烫飘升白气（5 团单调时钟驱动 Sprite）
  for (let i = 0; i < 5; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xf4faff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(0.26, 0.84 + i * 0.10, 0);
    sp.scale.set(0.16, 0.20, 1);
    campGroup.add(sp);
    steamWisps.push({ sprite: sp, mat: sm, baseX: 0.26, baseY: 0.80, baseZ: 0.0, phase: i * 0.20, rangeY: 0.62, kind: 'kettle' });
  }

  // 28 颗上升篝火火星余烬（零每帧 GC）
  const campSparkCount = 28;
  const campSparkPos = new Float32Array(campSparkCount * 3);
  const campSparkMeta = [];
  for (let i = 0; i < campSparkCount; i++) {
    const it = {
      x: (rng() - 0.5) * 0.42,
      y: 0.22 + rng() * 1.65,
      z: (rng() - 0.5) * 0.42,
      vy: 0.55 + rng() * 0.95,
      vx: (rng() - 0.5) * 0.25,
      phase: rng() * Math.PI * 2,
    };
    campSparkMeta.push(it);
    campSparkPos[i * 3] = it.x;
    campSparkPos[i * 3 + 1] = it.y;
    campSparkPos[i * 3 + 2] = it.z;
  }
  const campSparkGeo = tracker.geo(new THREE.BufferGeometry());
  campSparkGeo.setAttribute('position', new THREE.BufferAttribute(campSparkPos, 3));
  const campSparkMat = tracker.mat(new THREE.PointsMaterial({
    map: emberSpriteTex,
    color: 0xffbe55,
    size: 0.16,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const campSparkPoints = new THREE.Points(campSparkGeo, campSparkMat);
  campGroup.add(campSparkPoints);

  // 3. 旁侧覆霜原木树桩矮桌（移至局部 +0.96, 0, +0.34 => 世界 (-2.92, -0.62)，彻底避让三脚架腿 1 与桥墩，挂载粗糙树皮与年轮桌面！）
  const stumpTable = new THREE.Group();
  stumpTable.position.set(0.96, 0, 0.34);
  stumpTable.add(H.createContactShadowDecal(tracker, { w: 1.02, d: 1.02, opacity: 0.42, shape: 'oval' }));

  const stumpMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.52, 14)),
    [roughBarkMat, logEndGrainMat, roughBarkMat]
  );
  stumpMesh.position.y = 0.26;
  stumpMesh.castShadow = true;
  stumpMesh.receiveShadow = true;
  const stumpTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.355, 0.36, 0.024, 14)), logEndGrainMat);
  stumpTop.position.y = 0.522;
  stumpTable.add(stumpMesh, stumpTop);

  // 2 只 LatheGeometry 滚烫姜茶锡铁杯 + 细缕白气
  const tinCupProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.046, 0.088),
    new THREE.Vector2(0.050, 0.095),
    new THREE.Vector2(0.042, 0.095),
    new THREE.Vector2(0.038, 0.012),
    new THREE.Vector2(0.002, 0.012),
  ];
  const tinCupGeo = tracker.geo(new THREE.LatheGeometry(tinCupProfile, 14));
  const cupHandleGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 12, Math.PI));
  const teaSurfGeo = tracker.geo(new THREE.CircleGeometry(0.040, 12));
  teaSurfGeo.rotateX(-Math.PI * 0.5);

  const cupSpots = [[-0.14, 0.12, 0.4], [-0.22, -0.04, -0.7]];
  for (let i = 0; i < cupSpots.length; i++) {
    const [cx, cz, cry] = cupSpots[i];
    const cg = new THREE.Group();
    cg.position.set(cx, 0.54, cz);
    cg.rotation.y = cry;
    const body = new THREE.Mesh(tinCupGeo, tinCupMat);
    const hdl = new THREE.Mesh(cupHandleGeo, tinCupMat);
    hdl.position.set(0.046, 0.050, 0);
    hdl.rotation.z = -Math.PI * 0.5;
    const tea = new THREE.Mesh(teaSurfGeo, gingerTeaMat);
    tea.position.y = 0.076;
    cg.add(body, hdl, tea);
    stumpTable.add(cg);

    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xf4faff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(0.96 + cx, 0.68, 0.34 + cz);
    sp.scale.set(0.08, 0.11, 1);
    campGroup.add(sp);
    steamWisps.push({ sprite: sp, mat: sm, baseX: 0.96 + cx, baseY: 0.65, baseZ: 0.34 + cz, phase: i * 0.48 + 0.15, rangeY: 0.28, kind: 'cup' });
  }

  // 前线巡逻日志与冰谷地形图摊开书堆（H.createDetailedBookstack）
  const patrolBookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.68,
    seed: 29,
    withShadow: false,
  });
  patrolBookstack.position.set(0.11, 0.542, -0.05);
  patrolBookstack.rotation.y = -0.32;
  stumpTable.add(patrolBookstack);
  campGroup.add(stumpTable);

  // 4. P0-3：写实劈柴垛（置于 (-1.18, 0, 0.56) 彻底脱离围石与三脚架腿 2 零穿模，配粗糙树皮凹凸与年轮切面！）
  const firewoodGroup = new THREE.Group();
  firewoodGroup.name = 'campfire_firewood_stack';
  firewoodGroup.position.set(-1.18, 0, 0.56);
  firewoodGroup.rotation.y = 0.18;
  firewoodGroup.userData.isFirewoodStack = true;
  firewoodGroup.add(H.createContactShadowDecal(tracker, { w: 0.76, d: 0.56, opacity: 0.36, shape: 'oval' }));

  // 构造略带天然手劈起伏棱面的原木柴几何（多材质：0=粗糙纵向树皮, 1/2=精细年轮断面）
  const stackLogGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 0.52, 10, 4));
  const slPos = stackLogGeo.attributes.position;
  for (let i = 0; i < slPos.count; i++) {
    const vx = slPos.getX(i);
    const vy = slPos.getY(i);
    const vz = slPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rMod = 1.0 + 0.085 * Math.sin(ang * 3.0 + vy * 7.0) + 0.05 * Math.cos(ang * 5.0);
    slPos.setXYZ(i, vx * rMod, vy, vz * rMod);
  }
  slPos.needsUpdate = true;
  stackLogGeo.computeVertexNormals();
  stackLogGeo.rotateZ(Math.PI * 0.5);

  const stackedLogs = [
    { lz: -0.10, ly: 0.052, rx: 0.0,  ry: 0.03,  sc: 1.02 },
    { lz:  0.03, ly: 0.054, rx: 0.8,  ry: -0.02, sc: 0.98 },
    { lz:  0.16, ly: 0.052, rx: 1.7,  ry: 0.04,  sc: 1.00 },
    { lz: -0.03, ly: 0.140, rx: 2.4,  ry: -0.05, sc: 0.94 },
    { lz:  0.10, ly: 0.138, rx: 0.5,  ry: 0.02,  sc: 0.92 },
  ];
  stackedLogs.forEach((slCfg, idx) => {
    const sl = new THREE.Mesh(stackLogGeo, [roughBarkMat, logEndGrainMat, logEndGrainMat]);
    sl.name = `campfire_split_log_${idx}`;
    sl.position.set((idx % 2 === 0 ? -0.01 : 0.015), slCfg.ly, slCfg.lz);
    sl.rotation.set(slCfg.rx, slCfg.ry, 0);
    sl.scale.set(1.0, slCfg.sc, slCfg.sc);
    sl.castShadow = true;
    sl.receiveShadow = true;
    sl.userData.isSplitFirewoodLog = true;
    firewoodGroup.add(sl);
  });
  campGroup.add(firewoodGroup);

  // 5. 前线防风铁艺雕花营灯 × 2（H.createCarvedLanternPost，严格 withLight: false 守预算！）
  const lanternPoolGeo = tracker.geo(new THREE.CircleGeometry(1.36, 24));
  lanternPoolGeo.rotateX(-Math.PI * 0.5);

  // P0/P1：中右弯头黑路灯向右前方微移 (+0.40, +0.22) 至 (-4.55, -2.08) 且灯高收至 2.45m（最高点 ~3.19m < 战旗底摆 3.44m），彻底脱离大竖旗 (-5.25, -3.65) 与三脚架骨架；
  // 站立黑路灯迁至 (-12.35, -1.55) 彻底脱离蓝星徽圆盾 (-14.05, -1.87) 与长矛武器架 (-11.26, -2.55)！
  const lanternSpecs = [
    { x: -4.55,  z: -2.08, style: 'curved',   height: 2.45, ry: -0.10, tag: 'camp', hasChime: true },
    { x: -12.35, z: -1.55, style: 'standing', height: 2.85, ry: 0.0,   tag: 'aino', hasChime: false },
  ];

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc66e,
      ironColor: 0x1c2535,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.96,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 地面暖琥珀反光光晕池（替代点光源，极低开销）
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc974,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(lanternPoolGeo, pMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.52 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.52 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    // P0-2：垂冰古铜风铃直接锚固于营灯真实弯臂（crook）之上——可见锻铁挂环 + 竖向吊杆 + 三股铜链吊索（彻底消除悬空小凳子！）
    if (spec.hasChime) {
      const h = Math.max(1.8, spec.height);
      // 精确复现 H.createCarvedLanternPost (style='curved') 的弯臂曲线，取弯臂中段 t = 0.48 实点挂载
      const crookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h - 0.12, 0),
        new THREE.Vector3(0.08, h + 0.34, 0),
        new THREE.Vector3(0.46, h + 0.48, 0),
        new THREE.Vector3(0.68, h + 0.18, 0),
      ]);
      const attachPt = crookCurve.getPoint(0.48);

      // 挂环直接箍紧弯臂铁管（固定于灯杆局部坐标系，绝不脱离！）
      const hangerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.011, 8, 16)), sootIronMat);
      hangerCollar.position.copy(attachPt);
      hangerCollar.rotation.y = Math.PI * 0.5;
      post.add(hangerCollar);

      const chimeRoot = new THREE.Group();
      chimeRoot.name = 'camp_lantern_anchored_wind_chime';
      chimeRoot.position.set(attachPt.x, attachPt.y - 0.025, attachPt.z);

      // 可见锻铁竖向吊杆 + 下端铜转环
      const suspRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6)), sootIronMat);
      suspRod.position.y = -0.12;
      const swivelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.020, 0.0055, 6, 12)), brassMat);
      swivelRing.position.y = -0.245;
      chimeRoot.add(suspRod, swivelRing);

      // 水平古铜风铃吊环（位于 y = -0.35）+ 3 根斜拉细铜吊链连接转环与风铃环
      const ringY = -0.35;
      const ringR = 0.086;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ringR, 0.011, 8, 18)), brassMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ringY;
      chimeRoot.add(ring);

      const chainTop = new THREE.Vector3(0, -0.25, 0);
      const chainEnd = new THREE.Vector3();
      const chainDir = new THREE.Vector3();
      const upVec = new THREE.Vector3(0, 1, 0);
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2 + 0.35;
        chainEnd.set(Math.cos(ca) * ringR, ringY, Math.sin(ca) * ringR);
        const len = chainTop.distanceTo(chainEnd);
        const linkCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, len, 5)), brassMat);
        linkCord.position.copy(chainTop).add(chainEnd).multiplyScalar(0.5);
        chainDir.subVectors(chainEnd, chainTop).normalize();
        linkCord.quaternion.setFromUnitVectors(upVec, chainDir);
        chimeRoot.add(linkCord);
      }

      // 5 枚纤细冰凌与古铜风铃管（每枚自带清晰细吊线与纤长晶锥）
      const dropWireGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.055, 5));
      dropWireGeo.translate(0, -0.0275, 0);
      const chimeIcicleGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.00),
        new THREE.Vector2(0.015, -0.02),
        new THREE.Vector2(0.012, -0.10),
        new THREE.Vector2(0.008, -0.19),
        new THREE.Vector2(0.002, -0.26),
      ], 8));
      const chimeTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.007, 0.21, 8));
      chimeTubeGeo.translate(0, -0.105, 0);

      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const dg = new THREE.Group();
        dg.position.set(Math.cos(a) * ringR, ringY - 0.006, Math.sin(a) * ringR);
        const wire = new THREE.Mesh(dropWireGeo, brassMat);
        const drop = new THREE.Mesh(k % 2 === 0 ? chimeIcicleGeo : chimeTubeGeo, k % 2 === 0 ? icicleChimeMat : brassMat);
        drop.position.y = -0.052;
        dg.add(wire, drop);
        chimeRoot.add(dg);
        chimeDangles.push({ group: dg, phase: k * 1.25 });
      }

      // 中央风帆细垂绳 + 菱形透光风晶坠
      const clapperGroup = new THREE.Group();
      clapperGroup.position.set(0, ringY, 0);
      const clapperCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.34, 5)), brassMat);
      clapperCord.position.y = -0.17;
      const sailGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), icicleChimeMat);
      sailGem.scale.set(0.75, 1.45, 0.35);
      sailGem.position.y = -0.35;
      clapperGroup.add(clapperCord, sailGem);
      chimeRoot.add(clapperGroup);
      chimeDangles.push({ group: clapperGroup, phase: 3.14 });

      post.add(chimeRoot);
      chimePivots.push({ group: chimeRoot, phase: idx * 1.1 });
    }

    const glassMats = [];
    post.traverse((obj) => {
      const m = obj && obj.isMesh ? obj.material : null;
      if (m && typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0.84 && !glassMats.includes(m)) {
        m.emissiveIntensity = 0.84;
        glassMats.push(m);
      }
    });
    carvedLanterns.push({ post, poolMat: pMat, glassMats, phase: idx * 1.6, tag: spec.tag });
  });

  /* ==========================================================================
   * 【二】R5 英雄焦点 2：北极铃兰干花与前线纪念木箱小景（东岸 x = 7.35, z = 1.65）
   *       覆霜军用木箱 + LatheGeometry 玻璃瓶北极铃兰干花簇 + 迷你素描框 + 堪舆图 + 行军茶具
   * ========================================================================== */

  /** 复用的北极铃兰干花玻璃瓶构建器（LatheGeometry 瓶 + 弧茎 + 冰白垂铃花朵 + 银绿枯叶） */
  function buildPolarLilyVase(scale = 1.0, stemCount = 5) {
    const vg = new THREE.Group();
    if (scale !== 1.0) vg.scale.setScalar(scale);

    // 细颈圆腹透明冰蓝玻璃瓶
    const vaseProfile = [
      new THREE.Vector2(0.002, 0.00),
      new THREE.Vector2(0.056, 0.00),
      new THREE.Vector2(0.072, 0.045),
      new THREE.Vector2(0.068, 0.112),
      new THREE.Vector2(0.032, 0.168),
      new THREE.Vector2(0.028, 0.218),
      new THREE.Vector2(0.036, 0.232),
      new THREE.Vector2(0.026, 0.234),
    ];
    const vase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 18)), glassBottleMat);
    vase.castShadow = true;
    vg.add(vase);

    // 瓶口麻绳与淡银小环结
    const twine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.033, 0.006, 6, 16)), brassMat);
    twine.rotation.x = Math.PI * 0.5;
    twine.position.y = 0.205;
    vg.add(twine);

    // 垂铃花冠几何（LatheGeometry 小钟形花萼）
    const bellProfile = [
      new THREE.Vector2(0.002, 0.030),
      new THREE.Vector2(0.012, 0.024),
      new THREE.Vector2(0.019, 0.010),
      new THREE.Vector2(0.024, 0.000),
      new THREE.Vector2(0.019, 0.002),
    ];
    const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 10));
    const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.0055, 6, 6));

    // 多枝弧弯花茎 + 垂挂冰白北极铃兰花朵
    for (let s = 0; s < stemCount; s++) {
      const ang = (s / stemCount) * Math.PI * 2 + 0.35;
      const spread = 0.065 + (s % 2) * 0.032;
      const topH = 0.36 + (s % 3) * 0.042;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.008, 0.06, Math.sin(ang) * 0.008),
        new THREE.Vector3(Math.cos(ang) * 0.015, 0.23, Math.sin(ang) * 0.015),
        new THREE.Vector3(Math.cos(ang) * spread * 0.85, topH, Math.sin(ang) * spread * 0.85),
        new THREE.Vector3(Math.cos(ang) * spread * 1.42, topH - 0.045, Math.sin(ang) * spread * 1.42),
      ]);
      const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.0045, 5, false)), silverStemMat);
      vg.add(stemMesh);

      // 每枝垂挂 3 朵北极铃兰花铃
      const bellTs = [0.58, 0.78, 0.96];
      for (let b = 0; b < bellTs.length; b++) {
        const pt = stemCurve.getPoint(bellTs[b]);
        const bell = new THREE.Mesh(bellGeo, lilyPetalMat);
        bell.position.set(pt.x, pt.y - 0.024, pt.z);
        bell.rotation.set(0.18 * Math.sin(ang), ang, -0.18 * Math.cos(ang));
        const stamen = new THREE.Mesh(stamenGeo, brassMat);
        stamen.position.set(pt.x, pt.y - 0.026, pt.z);
        vg.add(bell, stamen);
      }
    }

    // 4 片银绿细长干枯叶片
    const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.048, 0.22, 2, 4));
    leafGeo.translate(0, 0.11, 0);
    const lPos = leafGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const ly = lPos.getY(i);
      const frac = ly / 0.22;
      lPos.setX(i, lPos.getX(i) * Math.sin(frac * Math.PI));
      lPos.setZ(i, frac * frac * 0.055);
    }
    lPos.needsUpdate = true;
    leafGeo.computeVertexNormals();
    for (let k = 0; k < 4; k++) {
      const la = (k / 4) * Math.PI * 2 + 0.7;
      const lf = new THREE.Mesh(leafGeo, silverStemMat);
      lf.position.set(0, 0.19, 0);
      lf.rotation.set(0.24, la, 0.16);
      vg.add(lf);
    }

    return vg;
  }

  const keepsakeGroup = new THREE.Group();
  keepsakeGroup.name = 'ice_canyon_polar_lily_keepsake_group';
  keepsakeGroup.position.set(7.35, 0, 1.65);
  keepsakeGroup.rotation.y = -0.22;
  group.add(keepsakeGroup);

  // 整组木箱底部接地接触阴影
  keepsakeGroup.add(H.createContactShadowDecal(tracker, { w: 2.15, d: 1.32, opacity: 0.46, shape: 'rect' }));

  // 1. 主覆霜军用纪念木箱（木框拼板档条 + 锻铁包角铰链 + 铜扣锁 + 薄霜盖边，告别素方盒箱面！）
  const mainCrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.56, 0.62)), pineCrateMat);
  mainCrate.position.set(0, 0.28, 0);
  mainCrate.castShadow = true;
  mainCrate.receiveShadow = true;
  const crateLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.05, 0.66)), darkTimberMat);
  crateLid.position.set(0, 0.58, 0);
  const crateBattenHGeo = tracker.geo(new THREE.BoxGeometry(0.99, 0.055, 0.65));
  for (const by of [0.06, 0.50]) {
    const bat = new THREE.Mesh(crateBattenHGeo, darkTimberMat);
    bat.position.set(0, by, 0);
    keepsakeGroup.add(bat);
  }
  const crateIronBandGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.58, 0.67));
  for (const ix of [-0.30, 0.30]) {
    const band = new THREE.Mesh(crateIronBandGeo, sootIronMat);
    band.position.set(ix, 0.29, 0);
    keepsakeGroup.add(band);
  }
  const crateFrostRim = new THREE.Mesh(createPropSoftSnowCapGeo(THREE, tracker, 0.92, 0.26, 0.052, 601), frostSnowMat);
  crateFrostRim.position.set(0, 0.618, -0.18);
  const crateClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.045)), brassMat);
  crateClasp.position.set(0, 0.52, 0.33);
  // 铁包角
  [[-0.48, -0.30], [0.48, -0.30], [-0.48, 0.30], [0.48, 0.30]].forEach(([bx, bz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.58, 0.065)), sootIronMat);
    corner.position.set(bx, 0.29, bz);
    keepsakeGroup.add(corner);
  });
  // 铺于箱面的赫兰深蓝粗呢衬布
  const boxCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.012, 0.44)), hulanClothMat);
  boxCloth.position.set(0.10, 0.610, 0.06);
  boxCloth.rotation.y = 0.08;
  keepsakeGroup.add(mainCrate, crateLid, crateFrostRim, crateClasp, boxCloth);

  // 侧靠矮军需木箱（带上下加固框与锻铁包角，承载精制行军茶具）
  const sideCrateGrp = new THREE.Group();
  sideCrateGrp.position.set(0.84, 0, 0.04);
  sideCrateGrp.rotation.y = 0.14;
  const sideCrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.38, 0.50)), darkTimberMat);
  sideCrate.position.y = 0.19;
  sideCrate.castShadow = true;
  sideCrate.receiveShadow = true;
  const sideLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.04, 0.54)), pineCrateMat);
  sideLid.position.y = 0.395;
  const sideBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.65, 0.045, 0.53)), sootIronMat);
  sideBand.position.y = 0.05;
  const sideClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.09, 0.036)), brassMat);
  sideClasp.position.set(0, 0.34, 0.26);
  sideCrateGrp.add(sideCrate, sideLid, sideBand, sideClasp);
  keepsakeGroup.add(sideCrateGrp);

  // 2. 玻璃瓶北极铃兰干花簇（位于主木箱中央偏右）+ 检视微光环
  const lilyVase = buildPolarLilyVase(1.12, 5);
  lilyVase.position.set(0.14, 0.616, 0.08);
  keepsakeGroup.add(lilyVase);

  const lilyHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const lilyHalo = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.11, 0.22, 22)), lilyHaloMat);
  lilyHalo.rotation.x = -Math.PI * 0.5;
  lilyHalo.position.set(0.14, 0.622, 0.08);
  keepsakeGroup.add(lilyHalo);

  // 3. 迷你前线素描框（H.createOrnateFramePainting）+ 定制赫兰雪谷堪舆图木夹板
  const sketchPainting = H.createOrnateFramePainting(tracker, {
    width: 0.56,
    height: 0.44,
    frameWidth: 0.046,
    subject: 'alpine',
    seed: 13,
    frameColor: 0xc9a85e,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  sketchPainting.position.set(-0.24, 0.83, -0.08);
  sketchPainting.rotation.set(-0.18, 0.24, 0);
  if (sketchPainting.lampMat) {
    sketchPainting.lampMat.emissiveIntensity = Math.min(0.84, sketchPainting.lampMat.emissiveIntensity);
  }
  const easelStand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.36, 0.032)), darkTimberMat);
  easelStand.position.set(-0.27, 0.77, -0.18);
  easelStand.rotation.set(0.32, 0.24, 0);
  keepsakeGroup.add(sketchPainting, easelStand);

  // 定制赫兰雪谷堪舆图木板（平斜靠于箱面左前角，含安全兜底）
  const surveyTex = createHulanSurveyMapTex(THREE, tracker, H);
  if (surveyTex) {
    const mapBoard = new THREE.Group();
    mapBoard.position.set(-0.22, 0.635, 0.16);
    mapBoard.rotation.set(-Math.PI * 0.44, 0.16, 0.06);
    const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.28, 0.016)), darkTimberMat);
    const mapFace = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.34, 0.24)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: surveyTex, roughness: 0.72 }))
    );
    mapFace.position.z = 0.010;
    mapBoard.add(boardBack, mapFace);
    keepsakeGroup.add(mapBoard);
  }

  // 4. 精制行军茶具（H.createTeaServiceSet 紧凑行军配色，置于侧矮箱顶面 y = 0.416）
  const marchTeaService = H.createTeaServiceSet(tracker, {
    scale: 0.64,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xe8f3fd,
    goldColor: 0xcab06e,
    accentBlue: 0x1d4ed8,
  });
  marchTeaService.position.set(0.84, 0.418, 0.04);
  marchTeaService.rotation.y = -0.35;
  keepsakeGroup.add(marchTeaService);

  // 东桥头南缘点睛呼应小景（迁至 x = 4.78, z = 1.82，彻底避开东侧南桥墩与花丛，让出过桥通道）
  const bridgeSideCrate = new THREE.Group();
  bridgeSideCrate.position.set(4.78, 0, 1.82);
  bridgeSideCrate.rotation.y = -0.32;
  bridgeSideCrate.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.76, opacity: 0.40, shape: 'rect' }));
  const miniCrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.36, 0.46)), pineCrateMat);
  miniCrate.position.y = 0.18;
  miniCrate.castShadow = true;
  miniCrate.receiveShadow = true;
  const miniLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.036, 0.50)), darkTimberMat);
  miniLid.position.y = 0.352;
  const miniRimBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.59, 0.042, 0.49)), sootIronMat);
  miniRimBot.position.y = 0.04;
  const miniClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.08, 0.032)), brassMat);
  miniClasp.position.set(0, 0.31, 0.24);
  const miniFrost = new THREE.Mesh(createPropSoftSnowCapGeo(THREE, tracker, 0.52, 0.22, 0.046, 602), frostSnowMat);
  miniFrost.position.set(0, 0.376, -0.10);
  const miniLily = buildPolarLilyVase(0.82, 3);
  miniLily.position.set(0.08, 0.370, 0.05);
  bridgeSideCrate.add(miniCrate, miniLid, miniRimBot, miniClasp, miniFrost, miniLily);
  group.add(bridgeSideCrate);

  /* ==========================================================================
   * 【三】R6 次级微细节与极寒生机：岩缝冰霜北极铃兰花丛 + 路面碎冰/散石/纸页/花瓣
   * ========================================================================== */

  // 1. 6 处背风岩缝顽强生长的冰霜北极铃兰花丛（全员零穿模，同步避开重排后的圆盾、黑路灯、三脚架、手帕巨砾、木箱与东石垒）
  const lilyBushSpecs = [
    { x: -15.45, z: -1.72, w: 0.88, h: 0.54, d: 0.62, seed: 11 }, // 西石垒西缘岩缝（彻底脱离西矮墙/蓝星徽圆盾与黑路灯）
    { x: -3.55,  z: -2.78, w: 0.84, h: 0.52, d: 0.60, seed: 23 }, // 篝火营地北侧背风岩缝（避开弯头黑路灯与三脚架）
    { x: -4.82,  z: 1.88,  w: 0.78, h: 0.48, d: 0.58, seed: 37 }, // 手帕标桩西南岩脚外缘（彻底脱离巨砾腹内）
    { x: 5.68,   z: 2.15,  w: 0.84, h: 0.52, d: 0.60, seed: 49 }, // 东桥头南缘雪缝（彻底脱离南桥墩与小木箱）
    { x: 9.05,   z: 1.95,  w: 0.98, h: 0.58, d: 0.66, seed: 61 }, // 北极铃兰纪念木箱东侧雪缝（彻底脱离主木箱）
    { x: 13.25,  z: -1.78, w: 0.86, h: 0.52, d: 0.60, seed: 73 }, // 东石垒掩体前缘岩缝（避开战角右柱与东圆盾）
  ];
  const miniBellGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.052, 6));

  for (let i = 0; i < lilyBushSpecs.length; i++) {
    const lb = lilyBushSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: lb.w,
      height: lb.h,
      depth: lb.d,
      layers: 6,
      seed: lb.seed,
      swayAmp: 0.048,
      withShadow: true,
    });
    cluster.position.set(lb.x, 0.0, lb.z);
    // 手工点缀 3 朵晶白垂铃花萼（铃口朝下、略微斜垂）增强极北铃兰辨识度
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(miniBellGeo, lilyPetalMat);
      b.position.set((k - 1) * 0.22, lb.h * 0.62 + (k % 2) * 0.08, (k % 2 - 0.5) * 0.16);
      b.rotation.set(0.18, k * 1.1, (k - 1) * 0.22);
      cluster.add(b);
    }
    group.add(cluster);
    foliageItems.push(cluster);
  }

  // 2. P1-5：峡谷路面自然散落微细节（碎冰渣、散石、巡逻纸页与干花瓣；生硬球形雪堆改柔边雪粉贴片无缝融入路面！）
  const scatterSpecs = [
    // 晶蓝碎冰渣沿南北道缘与桥头分布
    { x: -7.8,  z: -2.05, opts: { type: 'pebbles', count: 26, width: 10.5, depth: 0.72, scale: 0.82, color: 0xbde6ff, seed: 101 } },
    { x: 8.2,   z: -2.02, opts: { type: 'pebbles', count: 26, width: 10.2, depth: 0.72, scale: 0.82, color: 0xb4e0ff, seed: 102 } },
    // 霜灰冰谷碎石沿南侧路缘自然过渡
    { x: -9.5,  z: 2.35,  opts: { type: 'pebbles', count: 28, width: 12.5, depth: 0.56, scale: 0.78, color: 0x7f95b0, seed: 201 } },
    { x: 9.8,   z: 2.32,  opts: { type: 'pebbles', count: 28, width: 12.2, depth: 0.56, scale: 0.78, color: 0x7f95b0, seed: 202 } },
    // 被寒风吹落的赫兰前线巡逻纸页（篝火营地旁）
    { x: -3.55, z: -0.96, opts: { type: 'papers',  count: 5,  radius: 1.05, scale: 0.86, color: 0x1658eb, y: 0.022, seed: 401 } },
    // 零星风干北极铃兰冰白花瓣（纪念木箱与东桥头花丛周围）
    { x: 7.15,  z: 1.38,  opts: { type: 'petals',  count: 20, radius: 1.55, scale: 0.92, color: 0xe8f6ff, y: 0.022, seed: 501 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // P1-5：柔边贴地风蚀粉雪软晕（取代突兀高光球形雪疙瘩，无缝过渡融入营地与木箱接地雪面）
  const softSnowTexA = createSoftSnowDriftTex(THREE, tracker, 301);
  const softSnowTexB = createSoftSnowDriftTex(THREE, tracker, 302);
  [
    { x: -3.72, z: -1.15, w: 3.4, d: 2.6, tex: softSnowTexA, ry: 0.18 },
    { x: 7.4,   z: 1.88,  w: 3.2, d: 2.4, tex: softSnowTexB, ry: -0.24 },
  ].forEach((sd) => {
    if (!sd.tex) return;
    const sGeo = tracker.geo(new THREE.PlaneGeometry(sd.w, sd.d));
    sGeo.rotateX(-Math.PI * 0.5);
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: sd.tex,
      color: 0xf0f8ff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.position.set(sd.x, 0.013, sd.z);
    sMesh.rotation.y = sd.ry;
    sMesh.renderOrder = 1;
    group.add(sMesh);
  });

  /* ==========================================================================
   * 【四】R8 新增 2 处原著赫兰前线与艾诺羁绊 [E] 微交互
   *       严格位于 walkBounds 内，距既有 4 交互、3 出口与艾诺 NPC 均 > 2.75m，零冲突
   *         1) ice_canyon_camp_ginger_tea     @ (-4.05, -0.55) r = 1.62
   *         2) ice_canyon_polar_lily_keepsake @ ( 7.45,  0.85) r = 1.62
   * ========================================================================== */

  const fxState = {
    campBurstTimer: 0,
    campBurstTotal: 4.5,
    campDialogIdx: 0,

    lilyBurstTimer: 0,
    lilyBurstTotal: 4.2,
    lilyDialogIdx: 0,
  };

  const campGingerTeaLines = [
    '熏黑的铁壶悬在火塘正上方，壶嘴正突突冒着白气。倒进锡铁杯里的姜茶汤色微红，带着一点辛辣的暖意——喝下去半晌，被北风吹僵的指节才算慢慢有了知觉。',
    '木桩上摊着一册翻旧了的前线巡逻日志，夹页里压着半截写秃的炭笔。最新一页的字迹很利落：「北坡风口积雪加厚，东翼换岗时多备一壶热姜茶。」……倒是很像艾诺会写下的嘱咐。',
    '老兵霍克大概刚从这边烤完火去巡线，火塘边的劈柴码得整整齐齐。在赫兰前线待久了就会发现，比起华丽的庆功宴，风雪里这一小撮火苗和滚水才最实在。',
    '捧着铁杯站在背风处慢慢抿了一口，火星子被卷进半空很快又熄在雪里。只要把发色和眼睛藏在兜帽底下，安安静静喝完这杯茶再上路就好。',
  ];

  const polarLilyKeepsakeLines = [
    '覆霜的军用木箱角上立着一只细颈玻璃瓶，里头插着几枝风干保存的北极铃兰。细小的冰白花铃早就失了水分，花萼却还完好无损，连边缘那层极薄的护霜痕迹都收得很仔细。',
    '玻璃瓶下压着一页折好的雪谷堪舆图，右下角用淡蓝墨水添了一小枝铃兰速写。……当年在阿斯拉学院窗台上照看那盆花时，也没想过有一天会在赫兰最北的峡谷里再见到它。',
    '箱盖缝隙间不知何时钻出一小丛新生的冰霜铃兰，被冻风吹得微微发颤却没折断。想起艾诺离开前随风飘来的那句话——「后来抽第二片叶子了吗？」……真拿她没办法。',
    '指尖轻轻拂过瓶肩上结着的薄霜，顺手往玻璃瓶外侧覆了一缕极薄、微微往一侧收薄半寸的恒温冰膜。这样一来，就算今晚再起暴风雪，这几枝干花也不会被冻碎了。',
  ];

  function silencePropFloorMarker(mk) {
    if (!mk || !mk.group) return;
    mk.group.visible = false;
    mk.group.userData.isFloorMarker = true;
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
    mk.group.traverse((ch) => {
      ch.visible = false;
      if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.material.uniforms.uOpacity.value = 0;
      }
    });
  }

  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false, opacity: 0 });
    mk.group.position.set(x, 0, z);
    silencePropFloorMarker(mk);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropInteractMarker(-4.05, -0.55, 0xffa952);
  addPropInteractMarker(7.45,   0.85, 0xbae6fd);

  const interactables = [
    {
      id: 'ice_canyon_camp_ginger_tea',
      label: '端起篝火铁壶旁的滚烫姜茶',
      prompt: '按 [E] 靠近前线篝火 · 倒一杯滚烫的赫兰姜茶',
      x: -4.05,
      z: -0.55,
      radius: 1.62,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.campBurstTimer = fxState.campBurstTotal;
        if (typeof playSfx === 'function') playSfx('fire');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('chime');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xffa44d, intensity: 4.2, x: -3.72, y: 1.5, z: -0.78 });
        }
        const msg = campGingerTeaLines[fxState.campDialogIdx % campGingerTeaLines.length];
        fxState.campDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'ice_canyon_polar_lily_keepsake',
      label: '轻触木箱上压干的北极铃兰干花',
      prompt: '按 [E] 细看玻璃瓶里的北极铃兰干花与雪谷堪舆图',
      x: 7.45,
      z: 0.85,
      radius: 1.62,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.lilyBurstTimer = fxState.lilyBurstTotal;
        if (typeof playSfx === 'function') playSfx('crystal');
        scheduleEvent(0.26, () => {
          if (typeof playSfx === 'function') playSfx('paper');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: 7.35, y: 1.4, z: 1.65 });
        }
        const msg = polarLilyKeepsakeLines[fxState.lilyDialogIdx % polarLilyKeepsakeLines.length];
        fxState.lilyDialogIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【五】R7 实时动态主循环 update(dt, elapsed, env) — 严守零每帧 GC
   * ========================================================================== */

  let kettleSteamClock = 0;
  let marchTeaClock = 0;
  const flutterEnv = { windStrength: 0.85 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 双交互高亮衰减曲线
    let campBoost = 0;
    if (fxState.campBurstTimer > 0) {
      fxState.campBurstTimer = Math.max(0, fxState.campBurstTimer - safeDt);
      campBoost = Math.sin((1 - fxState.campBurstTimer / fxState.campBurstTotal) * Math.PI);
    }
    let lilyBoost = 0;
    if (fxState.lilyBurstTimer > 0) {
      fxState.lilyBurstTimer = Math.max(0, fxState.lilyBurstTimer - safeDt);
      lilyBoost = Math.sin((1 - fxState.lilyBurstTimer / fxState.lilyBurstTotal) * Math.PI);
    }

    // 3. P0-4：篝火柔和舌焰（严控 coalBedMat <= 0.86, fireHalo <= 0.22 防烧白）与悬吊熏黑铁壶微摆
    const fireFlicker = 0.92 + 0.08 * Math.sin(elapsed * 9.8) + 0.04 * Math.cos(elapsed * 16.4);
    campFlameMat.uniforms.uTime.value = elapsed;
    campFlameMat.uniforms.uBoost.value = campBoost;
    campFlameMat.uniforms.uWind.value = wind;
    campFlameGroup.scale.set(
      0.94 + campBoost * 0.20,
      (0.92 + campBoost * 0.36) * fireFlicker,
      0.94 + campBoost * 0.20
    );
    coalBedMat.emissiveIntensity = Math.min(0.86, (0.62 + campBoost * 0.20) * fireFlicker);
    firePoolMat.opacity = Math.min(0.28, (0.15 + dusk * 0.04 + night * 0.05 + campBoost * 0.06) * fireFlicker);
    fireHaloMat.opacity = Math.min(0.22, (0.12 + dusk * 0.03 + night * 0.04 + campBoost * 0.05) * fireFlicker);
    kettlePivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 0.9)) * (0.014 + wind * 0.018);

    // 4. 铁壶与姜茶杯单调时钟飘升白气（清透微雾，绝不糊白）
    kettleSteamClock += safeDt * (0.42 + campBoost * 0.55);
    for (let i = 0; i < steamWisps.length; i++) {
      const sw = steamWisps[i];
      const cycle = (kettleSteamClock + sw.phase) % 1.0;
      sw.sprite.position.x = sw.baseX + Math.sin(elapsed * 2.1 + sw.phase * 6.0) * 0.042 - wind * cycle * 0.14;
      sw.sprite.position.y = sw.baseY + cycle * sw.rangeY;
      sw.sprite.position.z = sw.baseZ + Math.cos(elapsed * 1.7 + sw.phase * 5.0) * 0.030;
      const scBase = sw.kind === 'kettle' ? 0.10 : 0.06;
      sw.sprite.scale.set(scBase + cycle * 0.12, scBase * 1.15 + cycle * 0.15, 1);
      sw.mat.opacity = Math.sin(cycle * Math.PI) * (sw.kind === 'kettle' ? 0.22 : 0.16) * (1.0 + campBoost * 0.25);
    }

    // 5. 28 颗篝火火星余烬上飘（复用 Float32Array 零分配）
    const spArr = campSparkGeo.attributes.position.array;
    const spMul = 1.0 + campBoost * 1.25;
    for (let i = 0; i < campSparkCount; i++) {
      const m = campSparkMeta[i];
      m.y += m.vy * spMul * safeDt;
      m.x += (m.vx - wind * 0.42 + Math.sin(elapsed * 3.4 + m.phase) * 0.24) * safeDt;
      m.z += Math.cos(elapsed * 2.6 + m.phase) * 0.16 * safeDt;
      if (m.y > 2.15 + campBoost * 0.85) {
        m.x = Math.sin(elapsed * 5.7 + i * 1.3) * 0.22;
        m.y = 0.20 + (i % 4) * 0.04;
        m.z = Math.cos(elapsed * 4.9 + i * 1.7) * 0.22;
      }
      spArr[i * 3] = m.x;
      spArr[i * 3 + 1] = m.y;
      spArr[i * 3 + 2] = m.z;
    }
    campSparkGeo.attributes.position.needsUpdate = true;
    campSparkMat.opacity = Math.min(0.96, 0.72 + campBoost * 0.26);

    // 6. 防风雕花营灯与垂冰风铃摆动
    const nightWarm = 0.42 + dusk * 0.56 + night * 0.92;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const boost = cl.tag === 'camp' ? campBoost : 0;
      cl.post.setForcedOn(true);
      cl.post.update(elapsed, safeEnv);
      if (cl.glassMats) {
        for (let gm = 0; gm < cl.glassMats.length; gm++) {
          cl.glassMats[gm].emissiveIntensity = Math.min(0.86, cl.glassMats[gm].emissiveIntensity * 0.65);
        }
      }
      const breath = 0.90 + 0.10 * Math.sin(elapsed * 5.2 + cl.phase);
      cl.poolMat.opacity = Math.min(0.36, (0.14 + nightWarm * 0.12 + boost * 0.12) * breath);
    }
    const chimeAmp = 0.07 + wind * 0.14;
    for (let i = 0; i < chimePivots.length; i++) {
      const cp = chimePivots[i];
      cp.group.rotation.z = Math.sin(elapsed * (2.2 + wind * 1.1) + cp.phase) * (0.045 + wind * 0.055);
      cp.group.rotation.x = Math.cos(elapsed * 1.8 + cp.phase) * 0.028;
    }
    for (let i = 0; i < chimeDangles.length; i++) {
      const cd = chimeDangles[i];
      cd.group.rotation.z = Math.sin(elapsed * (3.8 + wind * 2.2) + cd.phase) * chimeAmp;
      cd.group.rotation.x = Math.cos(elapsed * 2.9 + cd.phase) * chimeAmp * 0.55;
    }

    // 7. 巡逻日志书签、行军茶具热气、北极铃兰瓶微光环与素描画框顶灯
    patrolBookstack.update(elapsed);
    marchTeaClock += safeDt * (1.0 + lilyBoost * 0.75);
    marchTeaService.update(marchTeaClock);
    sketchPainting.update(elapsed, safeEnv);
    if (sketchPainting.lampMat) {
      sketchPainting.lampMat.emissiveIntensity = Math.min(
        0.86,
        sketchPainting.lampMat.emissiveIntensity * 0.72 + lilyBoost * 0.18
      );
    }
    lilyPetalMat.emissiveIntensity = 0.24 + lilyBoost * 0.56 + Math.sin(elapsed * 2.2) * 0.04;
    glassBottleMat.emissiveIntensity = 0.14 + lilyBoost * 0.42;
    lilyHaloMat.opacity = Math.min(0.52, 0.12 + lilyBoost * 0.38);
    lilyHalo.scale.setScalar(1.0 + lilyBoost * 0.55);
    lilyHalo.rotation.z = elapsed * 1.2;

    // 8. 岩缝北极铃兰花丛与地面散落物随极北寒风颤动（复用 flutterEnv 零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (campBoost > 0.05 || lilyBoost > 0.05) ? Math.max(wind, 0.95) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 9. P0-2：默认空闲态保持 2 处新增微交互地面提示符 100% 隐藏（visible = false, uOpacity = 0），100% 保留触发功能
    for (let i = 0; i < interactMarkers.length; i++) {
      if (interactMarkers[i].group && interactMarkers[i].group.visible) {
        silencePropFloorMarker(interactMarkers[i]);
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    steamWisps.length = 0;
    chimeDangles.length = 0;
    chimePivots.length = 0;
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
