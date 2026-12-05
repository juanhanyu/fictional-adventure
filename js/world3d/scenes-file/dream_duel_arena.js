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
  walkBounds: { minX: -15.5, maxX: 15.5, minZ: -2.9, maxZ: 2.9 },
  camera: { height: 5.2, dist: 16.0, fov: 39, lookY: 2.6, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['宿敌幻影投影台', '慢镜缩圈·星霜极限共振'],
};

/* ============================================================================
 * 专属程序化 CanvasTexture 生成器（均通过 tracker.tex() 托管释放）
 * ============================================================================ */

/** 1. 星雪擂台同心魔法几何刻度与八芒霜星法阵（1024×1024） */
function createArenaRuneTexture(THREE, tracker) {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  // 同心主环与细刻度圆
  const rings = [
    { r: 478, w: 6, col: 'rgba(245, 208, 122, 0.92)' },
    { r: 462, w: 2.5, col: 'rgba(125, 211, 252, 0.85)' },
    { r: 420, w: 3.5, col: 'rgba(186, 230, 253, 0.78)' },
    { r: 365, w: 2, col: 'rgba(245, 208, 122, 0.65)' },
    { r: 295, w: 3.2, col: 'rgba(103, 232, 249, 0.82)' },
    { r: 222, w: 2, col: 'rgba(245, 208, 122, 0.65)' },
    { r: 148, w: 3, col: 'rgba(186, 230, 253, 0.88)' },
    { r: 84, w: 2.2, col: 'rgba(255, 248, 220, 0.85)' },
  ];
  rings.forEach(({ r, w, col }) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  });

  // 72 等分外圈星辰标尺刻度与 12 宫主标
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    const r0 = isMajor ? 422 : isMid ? 438 : 448;
    const r1 = 462;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.strokeStyle = isMajor ? 'rgba(245, 208, 122, 0.95)' : 'rgba(186, 230, 253, 0.58)';
    ctx.lineWidth = isMajor ? 4 : isMid ? 2.2 : 1.3;
    ctx.stroke();

    if (isMajor) {
      // 十二方位菱形星徽
      const rx = cx + Math.cos(a) * 392;
      const ry = cy + Math.sin(a) * 392;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-14, 0);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 208, 122, 0.85)';
      ctx.fill();
      ctx.restore();
    }
  }

  // 双层交错正八边形与十六放射星线（维斯特利亚冰霜几何）
  for (let pass = 0; pass < 2; pass++) {
    const rad = pass === 0 ? 364 : 292;
    const rot = pass === 0 ? 0 : Math.PI / 8;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = rot + (i / 8) * Math.PI * 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pass === 0 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(245, 208, 122, 0.62)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // 中心八芒雪星花纹
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 220 : 96;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // 内部细密符文短线弧段
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const rA = 258 + (i % 3) * 10;
    ctx.beginPath();
    ctx.arc(cx, cy, rA, a, a + 0.065);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.72)' : 'rgba(245, 208, 122, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 中轴演武对称基线
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
    ctx.lineTo(cx + Math.cos(a) * 462, cy + Math.sin(a) * 462);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tracker.tex(tex);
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

/** 3. 雪瓷大理石冰脉柱面纹理（512×512） */
function createFrostMarbleTexture(THREE, tracker) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0, '#eef6ff');
  bg.addColorStop(0.5, '#dce9f8');
  bg.addColorStop(1, '#cddff5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // 细腻冰青与银金大理石纹理脉络
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    let x = rnd() * s;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < s) {
      y += 22 + rnd() * 28;
      x += (rnd() - 0.5) * 46;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 5 === 0
      ? 'rgba(245, 208, 122, 0.24)'
      : 'rgba(100, 149, 215, 0.22)';
    ctx.lineWidth = 1.2 + rnd() * 2.4;
    ctx.stroke();
  }

  // 竖向哥特柱体浅凹槽阴影
  for (let x = 0; x < s; x += 32) {
    const fg = ctx.createLinearGradient(x, 0, x + 32, 0);
    fg.addColorStop(0, 'rgba(30, 58, 110, 0.14)');
    fg.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
    fg.addColorStop(0.75, 'rgba(255, 255, 255, 0.05)');
    fg.addColorStop(1, 'rgba(30, 58, 110, 0.14)');
    ctx.fillStyle = fg;
    ctx.fillRect(x, 0, 32, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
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

  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.fillText(numerals[i], cx + Math.cos(a) * 188, cy + Math.sin(a) * 188);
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
      uRivalStrength: { value: 0.18 },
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

      void main() {
        vec2 localXZ = vWorldPos.xz;
        float distR = length(localXZ);
        float normR = clamp(distR / uArenaRadius, 0.0, 1.0);
        vec2 centered = localXZ / uArenaRadius;

        // 昼夜基底色调（夜晚深海星蓝+冰瓷白、黄昏暮金靛蓝、清晨晴空冰瓷）
        vec3 nightCore = vec3(0.76, 0.88, 0.98);
        vec3 nightMid  = vec3(0.11, 0.22, 0.44);
        vec3 nightEdge = vec3(0.05, 0.11, 0.28);

        vec3 duskCore  = vec3(0.95, 0.84, 0.82);
        vec3 duskMid   = vec3(0.28, 0.20, 0.40);
        vec3 duskEdge  = vec3(0.16, 0.11, 0.26);

        vec3 dawnCore  = vec3(0.92, 0.97, 1.00);
        vec3 dawnMid   = vec3(0.38, 0.58, 0.84);
        vec3 dawnEdge  = vec3(0.22, 0.40, 0.68);

        vec3 cCore = nightCore * uNightFactor + duskCore * uDuskFactor + dawnCore * uSunFactor;
        vec3 cMid  = nightMid  * uNightFactor + duskMid  * uDuskFactor + dawnMid  * uSunFactor;
        vec3 cEdge = nightEdge * uNightFactor + duskEdge * uDuskFactor + dawnEdge * uSunFactor;
        float wSum = max(0.001, uNightFactor + uDuskFactor + uSunFactor);
        cCore /= wSum; cMid /= wSum; cEdge /= wSum;

        // 冰瓷镜面基底径向融合
        vec3 col = mix(cCore, cMid, smoothstep(0.05, 0.56, normR));
        col = mix(col, cEdge, smoothstep(0.50, 0.96, normR));

        // 精细霜花几何冰裂纹理（三轴正弦干涉）
        float f1 = sin(localXZ.x * 1.45 + localXZ.y * 0.82);
        float f2 = sin(-localXZ.x * 0.82 + localXZ.y * 1.45);
        float f3 = sin((localXZ.x - localXZ.y) * 1.12 + 0.7);
        float frostLines = smoothstep(0.94, 0.995, abs(f1 * f2 * f3) + 0.18 * sin(distR * 2.2 - uFlowTime * 0.4));
        col += vec3(0.65, 0.88, 1.0) * frostLines * 0.22;

        // 镜面银河星屑倒影（随流逝时间柔和闪烁）
        vec2 starGrid = localXZ * 1.35 + vec2(uFlowTime * 0.08, -uFlowTime * 0.05);
        vec2 cell = floor(starGrid);
        vec2 sub = fract(starGrid) - 0.5;
        float rnd = hash21(cell);
        float starMask = step(0.84, rnd);
        float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 31.4);
        float starDot = exp(-dot(sub, sub) * 46.0) * starMask * twinkle;
        vec3 starTint = mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.88, 0.62), fract(rnd * 13.7));
        col += starTint * starDot * (0.55 + 0.55 * uNightFactor + 0.35 * uDuskFactor);

        // 银河带状柔光倒影
        float milky = exp(-pow((centered.y * 1.35 - centered.x * 0.38 + sin(centered.x * 3.5 + uFlowTime * 0.14) * 0.14), 2.0) * 6.5);
        col += mix(vec3(0.28, 0.58, 0.92), vec3(0.95, 0.62, 0.55), uDuskFactor * 0.65) * milky * 0.24;

        // 双层反向慢旋魔法几何刻度法阵贴图
        vec2 uvOuter = rot2(centered, uFlowTime * 0.045) * 0.5 + 0.5;
        vec2 uvInner = rot2(centered, -uFlowTime * 0.09) * 0.62 + 0.5;
        vec4 runeOut = texture2D(uRuneMap, clamp(uvOuter, 0.0, 1.0));
        vec4 runeIn  = texture2D(uRuneMap, clamp(uvInner, 0.0, 1.0));
        float innerMask = 1.0 - smoothstep(0.42, 0.54, normR);
        float runeBoost = 0.72 + uResonance * 0.62 + 0.12 * sin(uTime * 2.4 - normR * 9.0);
        col += runeOut.rgb * runeOut.a * runeBoost * 0.75;
        col += runeIn.rgb * runeIn.a * innerMask * (0.52 + uResonance * 0.45);

        // 擂台中央宿敌全息法阵镜面倒影（中心在 0.0, -0.6）
        float dCenter = length(localXZ - vec2(0.0, -0.6));
        float centerRing = smoothstep(0.18, 0.0, abs(dCenter - 2.35)) + smoothstep(0.12, 0.0, abs(dCenter - 1.42));
        float centerGlow = exp(-dCenter * dCenter * 0.16);
        col += uRivalColor * (centerGlow * 0.48 + centerRing * 0.72) * uRivalStrength;

        // 实时响应玩家坐标的冰青星光足迹波纹（env.playerX, env.playerZ）
        float dPlayer = length(localXZ - uPlayerPos);
        float pAura = exp(-dPlayer * dPlayer * 1.05) * (0.36 + uPlayerSpeed * 0.42);
        float r1 = fract(uTime * 0.85);
        float r2 = fract(uTime * 0.85 + 0.5);
        float wave1 = smoothstep(0.16, 0.0, abs(dPlayer - (0.35 + r1 * 2.1))) * (1.0 - r1);
        float wave2 = smoothstep(0.14, 0.0, abs(dPlayer - (0.35 + r2 * 2.1))) * (1.0 - r2);
        float speedGain = 0.55 + uPlayerSpeed * 0.85;
        col += vec3(0.45, 0.92, 1.0) * (pAura + (wave1 + wave2) * 0.68 * speedGain);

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
          col += mix(uPulseColor, vec3(1.0, 0.93, 0.72), 0.35) * (ringA * 1.15 + ringB * 0.8) * fade * sparkle;
        }

        // 「慢镜缩圈·星霜极限共振」全场激荡能量环纹
        if (uResonance > 0.01) {
          float pulseW = sin(normR * 28.0 - uTime * 5.2) * 0.5 + 0.5;
          float sharpRing = pow(pulseW, 5.0) * smoothstep(0.15, 0.95, normR);
          vec3 resCol = mix(vec3(0.38, 0.92, 1.0), vec3(0.98, 0.84, 0.48), clamp(uResonance - 1.0, 0.0, 1.0));
          col += resCol * sharpRing * 0.52 * min(uResonance, 1.6);
        }

        // 雨天星雨落点涟漪
        if (uRain > 0.04) {
          vec2 rg = localXZ * 0.85;
          vec2 rc = floor(rg);
          vec2 rf = fract(rg) - 0.5;
          float rr = hash21(rc + 7.1);
          float ph = fract(uTime * 1.35 + rr * 5.0);
          float rRing = smoothstep(0.045, 0.0, abs(length(rf) - ph * 0.44)) * (1.0 - ph);
          col += vec3(0.75, 0.92, 1.0) * rRing * uRain * 0.55;
        }

        // 擂台边缘冰霜发光倒角与香槟金结界外圈
        float rimGlow = smoothstep(0.86, 0.985, normR);
        float rimGold = smoothstep(0.955, 0.995, normR);
        col += vec3(0.36, 0.86, 1.0) * rimGlow * (0.62 + uResonance * 0.45);
        col += vec3(0.96, 0.82, 0.48) * rimGold * 0.82;

        // 闪电镜面映射
        col += vec3(0.75, 0.90, 1.0) * uFlash * 0.58;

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

/** 3. 中央「记忆晶门」内部旋转星漩门幕着色器 */
function createMemoryPortalMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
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

      void main() {
        vec2 p = (vUv - 0.5) * vec2(2.0, 2.2);
        float r = length(p);
        float a = atan(p.y, p.x + 1e-5);

        float swirl1 = sin(a * 4.0 - log(r + 0.08) * 6.5 + uFlowTime * 1.45) * 0.5 + 0.5;
        float swirl2 = cos(a * 6.0 + r * 9.0 - uFlowTime * 1.1) * 0.5 + 0.5;
        float vortex = smoothstep(0.2, 0.95, swirl1 * 0.65 + swirl2 * 0.45);
        float core = exp(-r * r * 4.2);
        float rim = smoothstep(0.62, 0.94, r) * (1.0 - smoothstep(0.94, 1.05, r));

        vec3 iceCol = mix(vec3(0.22, 0.72, 1.0), vec3(0.75, 0.58, 0.98), uDuskFactor * 0.45);
        vec3 goldCol = vec3(0.98, 0.86, 0.55);
        vec3 col = mix(vec3(0.08, 0.22, 0.52), iceCol, vortex);
        col += goldCol * rim * 0.95;
        col += vec3(0.92, 0.98, 1.0) * core * (1.05 + uResonance * 0.45 + uFlash * 0.6);

        float alpha = clamp((vortex * 0.72 + core * 0.85 + rim * 0.75) * (1.0 - smoothstep(0.88, 1.04, r)), 0.0, 0.95);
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
    color: 0xd9ad58,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.88,
  };
  if (metalNormal) {
    brassMatCfg.normalMap = metalNormal;
    brassMatCfg.normalScale = new THREE.Vector2(0.7, 0.7);
  }
  if (metalRough) brassMatCfg.roughnessMap = metalRough;
  const brassBeamMat = tracker.mat(new THREE.MeshStandardMaterial(brassMatCfg));

  const bandMatCfg = {
    color: primaryHex,
    map: trackTex,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.68,
    roughness: 0.24,
    metalness: 0.82,
    side: THREE.DoubleSide,
  };
  if (metalNormal) {
    bandMatCfg.normalMap = metalNormal;
    bandMatCfg.normalScale = new THREE.Vector2(0.55, 0.55);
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
    color: 0xffffff,
    emissive: new THREE.Color(secondaryHex),
    emissiveIntensity: 1.55,
    roughness: 0.12,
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
    color: 0xf0c96f,
    emissive: 0x6b4e16,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.88,
  };
  if (metalNormal) {
    goldCfg.normalMap = metalNormal;
    goldCfg.normalScale = new THREE.Vector2(0.65, 0.65);
  }
  if (metalRough) goldCfg.roughnessMap = metalRough;
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial(goldCfg));

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.07,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));

  // 雕花八角阶梯浮空底座 + 皇家蓝腰带 + 下垂多面倒锥冰晶龙骨
  const plinthPts = [
    new THREE.Vector2(0.01, -1.75),
    new THREE.Vector2(0.68, -0.45),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(0.96, 0.28),
    new THREE.Vector2(0.84, 0.42),
    new THREE.Vector2(0.74, 0.56),
  ];
  const baseBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthPts, 8)), marbleMat);
  const baseBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.98, 1.01, 0.14, 8)), royalBlueMat);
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
    map: worldTex.glowDisc(),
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
  const pierBaseGeo = tracker.geo(new THREE.LatheGeometry(plinthPts, 8));
  const pierBluePlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.67, 0.72, 0.16, 8));
  const pierCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, shaftH, 12));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.155, shaftH, 10));
  const pierWaistGeo = tracker.geo(new THREE.TorusGeometry(0.52, 0.055, 8, 24));
  const capPts = [
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.54, 0.16),
    new THREE.Vector2(0.68, 0.34),
    new THREE.Vector2(0.76, 0.46),
    new THREE.Vector2(0.78, 0.58),
  ];
  const pierCapGeo = tracker.geo(new THREE.LatheGeometry(capPts, 8));
  const capGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.62, 0.048, 8, 24));
  const capAbacusGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.18, 1.16));
  const pinnacleShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.26, 1.35, 8));
  const pinnacleSpireGeo = tracker.geo(new THREE.ConeGeometry(0.22, 1.25, 8));
  const pinnacleGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));

  // 雕花宝瓶形栏柱共享几何体（LatheGeometry 经典宝瓶鼓腹轮廓）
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
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterPts, 10));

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
      const pinShaft = new THREE.Mesh(pinnacleShaftGeo, marbleMat);
      pinShaft.position.y = pinBaseY + 0.66;
      const pinSpire = new THREE.Mesh(pinnacleSpireGeo, marbleMat);
      pinSpire.position.y = pinBaseY + 1.92;
      const pinCollar = new THREE.Mesh(capGoldRingGeo, champagneMat);
      pinCollar.scale.setScalar(0.45);
      pinCollar.rotation.x = Math.PI * 0.5;
      pinCollar.position.y = pinBaseY + 1.32;
      const pinGem = new THREE.Mesh(pinnacleGemGeo, iceGlassMat);
      pinGem.position.y = pinBaseY + 2.74;
      pinGem.scale.set(0.75, 1.55, 0.75);
      colonnadeGems.push({ mesh: pinGem, baseY: pinBaseY + 2.74, phase: wIdx * 3.1 + i * 0.85 });

      pier.add(cap, capGold, abacus, pinShaft, pinSpire, pinCollar, pinGem);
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

  // 冲天属性光柱（高 16 单位，随切换颜色与强度舒展）
  const pillarMat = createAttributePillarMaterial(THREE, tracker);
  const pillarMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.15, 2.35, 16.5, 28, 1, true)),
    pillarMat
  );
  pillarMesh.position.y = 8.25;
  root.add(pillarMesh);

  // 地面双层旋转投影全息星环
  const baseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const baseRingOut = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.95, 2.25, 48)), baseRingMat);
  baseRingOut.rotation.x = -Math.PI * 0.5;
  baseRingOut.position.y = 0.04;
  const baseRingIn = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.18, 1.32, 36)), baseRingMat);
  baseRingIn.rotation.x = -Math.PI * 0.5;
  baseRingIn.position.y = 0.06;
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
  root.add(scanRing);

  // 待机态星霜核心（未唤醒宿敌前的唯美休眠形态）
  const standbyGroup = new THREE.Group();
  const standbyMat = createHologramMaterial(THREE, tracker, { primary: 0x67e8f9, accent: 0xf5d07a, opacity: 0.85 });
  const standbyCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.62, 0)), standbyMat);
  standbyCore.position.y = 1.75;
  standbyCore.scale.set(0.82, 1.45, 0.82);
  const standbyOrbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.032, 8, 36)), standbyMat);
  standbyOrbit.position.y = 1.75;
  standbyOrbit.rotation.set(0.6, 0.2, 0.4);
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
      map: worldTex.glowDisc(),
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
      const baseBeam = activeIndex >= 0 ? 0.52 : 0.2;
      pillarMat.uniforms.uIntensity.value = baseBeam + switchFlash * 0.65 + resonanceLevel * 0.14;

      baseRingOut.rotation.z = flowTime * 0.35;
      baseRingIn.rotation.z = -flowTime * 0.58;
      baseRingMat.opacity = (activeIndex >= 0 ? 0.68 : 0.42) + switchFlash * 0.3;

      // 扫描重塑光环升腾
      if (revealProg < 0.99) {
        scanRing.visible = true;
        scanRing.position.y = revealProg * 3.85;
        scanRingMat.opacity = Math.sin(revealProg * Math.PI) * 0.95;
        scanRing.scale.setScalar(1.0 + (1.0 - revealProg) * 0.35);
      } else {
        scanRing.visible = false;
      }

      if (activeIndex < 0) {
        standbyMat.uniforms.uTime.value = elapsed;
        standbyCore.rotation.y = flowTime * 0.65;
        standbyCore.position.y = 1.75 + Math.sin(elapsed * 2.1) * 0.16;
        standbyOrbit.rotation.z = -flowTime * 0.85;
        standbyOrbit.position.y = standbyCore.position.y;
        holoLight.intensity = 1.6 + Math.sin(elapsed * 2.4) * 0.35;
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

        holoLight.intensity = 2.8 + switchFlash * 3.8 + resonanceLevel * 0.8;
      }
    },
  };
}

/** 构建 6 道主电弧 + 6 道副分支的 3D 动态冰蓝雷电弧系统（共振与暴风雨触发） */
function buildDynamicLightningSystem(THREE, tracker) {
  const group = new THREE.Group();
  const mainSegs = 16;
  const branchSegs = 8;

  // 6 组环绕擂台的立体起止锚点（精准连结哥特柱廊外围切面星霜浮柱尖顶、记忆晶门与擂台星环）
  const spans = [
    { a: new THREE.Vector3(-17.8, 7.6, -6.2), b: new THREE.Vector3(-9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(-9.6, 8.2, -14.8), b: new THREE.Vector3(0.0, 10.2, -5.6) },
    { a: new THREE.Vector3(0.0, 10.2, -5.6),  b: new THREE.Vector3(9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(9.6, 8.2, -14.8),  b: new THREE.Vector3(17.8, 7.6, -6.2) },
    { a: new THREE.Vector3(-12.2, 0.4, 4.2),  b: new THREE.Vector3(-4.5, 7.2, -3.8) },
    { a: new THREE.Vector3(12.2, 0.4, 4.2),   b: new THREE.Vector3(4.5, 7.2, -3.8) },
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
  const champagneMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xf5d07a,
    emissive: 0x704f12,
    emissiveIntensity: 0.34,
    roughness: 0.24,
    metalness: 0.88,
  }, {
    normalMap: metalNorm,
    normalScale: 0.58,
    roughnessMap: metalRough,
  })));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xd9a952,
    emissive: 0x5c3e0d,
    emissiveIntensity: 0.24,
    roughness: 0.26,
    metalness: 0.90,
  }, {
    normalMap: metalNorm,
    normalScale: 0.68,
    roughnessMap: metalRough,
  })));
  const iceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xbbe8ff,
    emissive: 0x1d7ed8,
    emissiveIntensity: 0.58,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }, {
    normalMap: iceNorm,
    normalScale: 0.42,
  })));

  // ==========================================================================
  // 1. 浩瀚旋转银河星云云海（3 层自定义 GLSL 深空星海平面）
  // ==========================================================================
  const nebulaLayers = [
    { y: -7.5,  r: 86, seed: 1.1, spin: 0.042, op: 0.68 },
    { y: -13.5, r: 108, seed: 2.7, spin: -0.028, op: 0.55 },
    { y: 18.5,  r: 96, seed: 4.3, spin: 0.022, op: 0.32 },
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

  // 镶金魔法阵大理石立体嵌条（同心香槟金魔法圆环 + 十二宫皇家蓝大理石扇形铭片与放射金楔）
  [6.35, 11.45, 16.55].forEach((rInlay, idx) => {
    const goldInlayRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rInlay, idx === 2 ? 0.075 : 0.042, 8, 96)),
      champagneMat
    );
    goldInlayRing.rotation.x = Math.PI * 0.5;
    goldInlayRing.position.y = 0.014;
    group.add(goldInlayRing);
  });

  const zodiacSlabGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.026, 0.54));
  const zodiacSpokeGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.032, 2.35));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const zSlab = new THREE.Mesh(zodiacSlabGeo, royalBlueMarbleMat);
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
    marbleMat
  );
  step2Deck.position.y = -0.46;
  step2Deck.receiveShadow = true;
  const step2BlueFascia = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(STEP2_R + 0.12, STEP2_R + 0.14, 0.18, 64, 1, true)),
    royalBlueMarbleMat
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
    marbleMat
  );
  step3Deck.position.y = -1.01;
  const step3GoldRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(STEP3_R + 0.02, 0.085, 10, 96)),
    brassMat
  );
  step3GoldRing.rotation.x = Math.PI * 0.5;
  step3GoldRing.position.y = -0.70;
  group.add(step3Deck, step3GoldRing);

  // 外缘 24 枚冰青棱晶锚点（沿顶层阶沿环布）
  const edgeAnchorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.35,
    roughness: 0.14,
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

  // 12 道环绕台底的哥特飞扶壁石肋托架（结构上稳健托举上层柱廊石台）
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.68, 3.6, 2.8));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const corbel = new THREE.Mesh(corbelGeo, marbleMat);
    corbel.position.set(Math.cos(a) * 16.4, -2.55, Math.sin(a) * 16.4);
    corbel.rotation.y = -a + Math.PI * 0.5;
    corbel.rotation.x = 0.52;
    underGroup.add(corbel);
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
  // 3. 3 道巨型黄铜星象浑天仪环 + 左右两座悬浮副浑天仪（支持缩圈共振与时流变速）
  // ==========================================================================
  const orbitRingConfigs = [
    {
      radius: 25.4,
      tubeWidth: 0.84,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x67e8f9,
      trackTex: goldTrackTex,
      nodeCount: 18,
      tiltX: THREE.MathUtils.degToRad(24),
      tiltZ: THREE.MathUtils.degToRad(10),
      spinSpeed: 0.12,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 22.6,
      tubeWidth: 0.68,
      primaryHex: 0x67e8f9,
      secondaryHex: 0xf5d07a,
      trackTex: cyanTrackTex,
      nodeCount: 16,
      tiltX: THREE.MathUtils.degToRad(-20),
      tiltZ: THREE.MathUtils.degToRad(-14),
      spinSpeed: -0.17,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 20.2,
      tubeWidth: 0.58,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x93c5fd,
      trackTex: goldTrackTex,
      nodeCount: 14,
      tiltX: THREE.MathUtils.degToRad(48),
      tiltZ: THREE.MathUtils.degToRad(8),
      spinSpeed: 0.22,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
  ];
  const orbitalRings = orbitRingConfigs.map((cfg) => {
    const rObj = buildOrbitalRing(THREE, tracker, cfg);
    rObj.pivot.position.set(0, 3.2, -1.2);
    group.add(rObj.pivot);
    return rObj;
  });

  // 左右两翼悬浮黄铜星象副浑天仪（对称构图，呼应星穹圆形竞技场主题）
  const satelliteArmillaries = [
    { x: -20.6, y: 10.6, z: -12.6, scale: 1.08, dir: 1 },
    { x: 20.6,  y: 10.6, z: -12.6, scale: 1.08, dir: -1 },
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
  // 4b. 外圈凌空 8 根切面星霜浮柱 + 断柱间星光连弧（外拓至 R = 22.8，与哥特柱廊零穿模）
  // ==========================================================================
  const pillarAnglesDeg = [-166, -142, -116, -98, -82, -64, -38, -14];
  const pillars = pillarAnglesDeg.map((deg, idx) => {
    const rad = THREE.MathUtils.degToRad(deg);
    const dist = 22.8;
    const h = 5.4 + (idx % 3) * 1.05 + (idx === 3 || idx === 4 ? 1.45 : 0);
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

  // 切面星霜浮柱尖顶之间的 7 道拱形星光连弧
  const arcLineMats = [];
  for (let i = 0; i < pillars.length - 1; i++) {
    const pA = pillars[i];
    const pB = pillars[i + 1];
    const start = new THREE.Vector3(pA.group.position.x, pA.group.position.y + pA.crownBaseY, pA.group.position.z);
    const end = new THREE.Vector3(pB.group.position.x, pB.group.position.y + pB.crownBaseY, pB.group.position.z);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 1.95;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const pts = curve.getPoints(24);
    const geo = tracker.geo(new THREE.BufferGeometry().setFromPoints(pts));
    const mat = tracker.mat(new THREE.LineBasicMaterial({
      color: i % 2 === 0 ? 0x7dd3fc : 0xf5d07a,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const line = new THREE.Line(geo, mat);
    group.add(line);
    arcLineMats.push(mat);
  }

  // ==========================================================================
  // 5. 正后方宏伟「记忆晶门」（x: 0, z: -5.5，通向冰晶宫殿；哥特簇柱 + 蓝金尖拱精雕）
  // ==========================================================================
  const memoryGate = new THREE.Group();
  memoryGate.position.set(0, 0, -5.5);
  group.add(memoryGate);

  // 门前延伸至 z = -2.5 的两级雪白星光台阶 + 皇家蓝踢面与香槟金阶鼻
  const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.8, 0.24, 3.6)), marbleMat);
  step1.position.set(0, 0.12, 1.45);
  const step1Blue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.84, 0.14, 0.06)), royalBlueMarbleMat);
  step1Blue.position.set(0, 0.12, 3.24);
  const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.26, 2.2)), marbleMat);
  step2.position.set(0, 0.36, 0.65);
  const step2Trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.76, 0.055, 0.10)), champagneMat);
  step2Trim.position.set(0, 0.49, 1.76);
  const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.0, 0.06, 0.12)), champagneMat);
  stepTrim.position.set(0, 0.24, 3.24);
  memoryGate.add(step1, step1Blue, step2, step2Trim, stepTrim);

  // 双重尖拱冰晶巨框（左右哥特四附柱簇柱 + 雕花柱础柱头 + 皇家蓝金镶条 + 侧翼冰晶）
  const gateBasePts = [
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.28),
    new THREE.Vector2(0.62, 0.46),
    new THREE.Vector2(0.54, 0.68),
  ];
  const gateBaseGeo = tracker.geo(new THREE.LatheGeometry(gateBasePts, 8));
  const gateCapPts = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.64, 0.20),
    new THREE.Vector2(0.76, 0.38),
    new THREE.Vector2(0.78, 0.50),
  ];
  const gateCapGeo = tracker.geo(new THREE.LatheGeometry(gateCapPts, 8));
  [-2.35, 2.35].forEach((px) => {
    const colBase = new THREE.Mesh(gateBaseGeo, marbleMat);
    colBase.position.set(px, 0.48, 0);
    const colBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.70, 0.16, 8)), royalBlueMarbleMat);
    colBlueBand.position.set(px, 0.78, 0);
    const colShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.46, 5.85, 12)), marbleMat);
    colShaft.position.set(px, 4.02, 0);
    // 四周纤细半圆附柱组成圣殿哥特簇柱
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2;
      const subCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.16, 5.85, 10)), marbleMat);
      subCol.position.set(px + Math.cos(ca) * 0.38, 4.02, Math.sin(ca) * 0.38);
      memoryGate.add(subCol);
    }
    const midBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.055, 8, 24)), champagneMat);
    midBand.rotation.x = Math.PI * 0.5;
    midBand.position.set(px, 4.05, 0);
    const colCap = new THREE.Mesh(gateCapGeo, marbleMat);
    colCap.position.set(px, 6.82, 0);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.18, 1.06)), champagneMat);
    colGold.position.set(px, 7.30, 0);
    memoryGate.add(colBase, colBlueBand, colShaft, midBand, colCap, colGold);

    // 侧翼护卫冰晶集群
    const wingCrystal = H.createCrystalCluster(tracker, { scale: 1.25, color: 0x93c5fd, emissive: 0x0ea5e9 });
    wingCrystal.group.position.set(px * 1.42, 0.35, 0.25);
    wingCrystal.group.rotation.z = px < 0 ? 0.18 : -0.18;
    memoryGate.add(wingCrystal.group);
  });

  // 双重尖拱圆弧（精确三角函数解，左右从 ±2.35 柱顶严丝合缝交汇于 (0, 9.985) 尖顶 + 雕花锁石）
  const archR = 3.2;
  const archArc = Math.acos(THREE.MathUtils.clamp(0.85 / archR, -1, 1));
  const archOuterL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.32, 12, 32, archArc)), marbleMat);
  archOuterL.position.set(0.85, 6.9, 0);
  archOuterL.rotation.z = Math.PI - archArc;
  const archOuterR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.32, 12, 32, archArc)), marbleMat);
  archOuterR.position.set(-0.85, 6.9, 0);
  archOuterR.rotation.z = 0.0;
  // 皇家蓝外拱肋 + 内层尖拱冰晶光肋与香槟金拱框
  const blueArchL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR + 0.22, 0.09, 8, 28, archArc)), royalBlueMarbleMat);
  blueArchL.position.set(0.85, 6.9, 0.12);
  blueArchL.rotation.z = Math.PI - archArc;
  const blueArchR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR + 0.22, 0.09, 8, 28, archArc)), royalBlueMarbleMat);
  blueArchR.position.set(-0.85, 6.9, 0.12);
  blueArchR.rotation.z = 0.0;
  const innerR = 2.92;
  const innerArc = Math.acos(THREE.MathUtils.clamp(0.85 / innerR, -1, 1));
  const archIceL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.11, 10, 28, innerArc)), iceGlassMat);
  archIceL.position.set(0.85, 6.9, 0.18);
  archIceL.rotation.z = Math.PI - innerArc;
  const archIceR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.11, 10, 28, innerArc)), iceGlassMat);
  archIceR.position.set(-0.85, 6.9, 0.18);
  archIceR.rotation.z = 0.0;
  const archGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.38, 0.085, 10, 42, Math.PI)), champagneMat);
  archGold.position.set(0, 6.85, 0.24);
  const gateKeystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.24, 0.68, 6)), marbleMat);
  gateKeystone.position.set(0, 9.95, 0.06);
  memoryGate.add(archOuterL, archOuterR, blueArchL, blueArchR, archIceL, archIceR, archGold, gateKeystone);

  // 顶部宏伟「霜星王冠」
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 10.45, 0.1);
  memoryGate.add(crownGroup);
  const crownGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.65, 0)), iceGlassMat);
  crownGem.scale.set(0.85, 1.7, 0.85);
  crownGroup.add(crownGem);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, i % 2 === 0 ? 1.55 : 0.95, 4)), champagneMat);
    ray.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    crownGroup.add(ray);
  }

  // 记忆晶门内部旋转星漩门幕 Shader
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-2.05, 0.45);
  portalShape.lineTo(-2.05, 6.85);
  portalShape.quadraticCurveTo(-1.95, 9.25, 0, 9.85);
  portalShape.quadraticCurveTo(1.95, 9.25, 2.05, 6.85);
  portalShape.lineTo(2.05, 0.45);
  portalShape.closePath();
  const portalGeo = tracker.geo(new THREE.ShapeGeometry(portalShape, 24));
  // 归一化 ShapeGeometry 的 UV 至 [0, 1]
  const pPos = portalGeo.attributes.position;
  const pUv = portalGeo.attributes.uv;
  for (let i = 0; i < pPos.count; i++) {
    pUv.setXY(i, (pPos.getX(i) + 2.05) / 4.1, (pPos.getY(i) - 0.45) / 9.4);
  }
  pUv.needsUpdate = true;
  const memoryPortalMat = createMemoryPortalMaterial(THREE, tracker);
  const memoryPortalMesh = new THREE.Mesh(portalGeo, memoryPortalMat);
  memoryPortalMesh.position.z = -0.05;
  memoryGate.add(memoryPortalMesh);

  // 记忆晶门圣光点光源（总 5 盏中的第 3 盏）+ 体积光束
  const gateLight = new THREE.PointLight(0x67e8f9, 2.8, 16, 1.5);
  gateLight.position.set(0, 5.2, 1.4);
  memoryGate.add(gateLight);

  const gateShaft = H.createVolumetricShaft(tracker, {
    topR: 1.6,
    botR: 4.1,
    height: 16,
    color: 0xbae6fd,
    opacity: 0.2,
  });
  gateShaft.mesh.position.set(0, 6.5, 2.8);
  gateShaft.mesh.rotation.set(0.42, 0, 0);
  memoryGate.add(gateShaft.mesh);

  // ==========================================================================
  // 6. 其余 3 处连通出口专属地标建筑 + buildPortalsFromMeta 落位
  // ==========================================================================
  // 6a. 左后方「星光残柱门」-> training (x: -14.2, z: -1.45)
  const trainingGate = new THREE.Group();
  trainingGate.position.set(-14.2, 0, -1.45);
  trainingGate.rotation.y = Math.PI * 0.42;
  [-1.05, 1.05].forEach((ox, i) => {
    const pCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.3, 2.6 + i * 0.55, 8)), marbleMat);
    pCol.position.set(ox, 1.3 + i * 0.27, 0);
    trainingGate.add(pCol);
  });
  const trainingArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.06, 8, 28, Math.PI)), champagneMat);
  trainingArch.position.y = 2.65;
  const trainingHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xf5d07a, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  trainingHalo.position.y = 1.9;
  trainingHalo.scale.set(2.8, 3.2, 1);
  trainingGate.add(trainingArch, trainingHalo);
  group.add(trainingGate);

  // 6b. 左前方「梦境光镜」-> dorm (x: -14.2, z: 1.55)
  const dormMirror = new THREE.Group();
  dormMirror.position.set(-14.2, 0, 1.55);
  dormMirror.rotation.y = Math.PI * 0.32;
  const mirrorFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.02, 0.09, 10, 32)), champagneMat);
  mirrorFrame.scale.set(0.82, 1.38, 1);
  mirrorFrame.position.y = 1.65;
  const mirrorGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.95, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbfdbfe, transparent: true, opacity: 0.58, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    }))
  );
  mirrorGlass.scale.set(0.8, 1.35, 1);
  mirrorGlass.position.y = 1.65;
  const mirrorStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55, 0.72, 0.24, 12)), marbleMat);
  mirrorStand.position.y = 0.12;
  dormMirror.add(mirrorFrame, mirrorGlass, mirrorStand);
  group.add(dormMirror);

  // 6c. 最右侧「星辉裂隙」-> training_field (x: 14.2, z: 0.2)
  const riftGroup = new THREE.Group();
  riftGroup.position.set(14.2, 0, 0.2);
  riftGroup.rotation.y = -Math.PI * 0.45;
  const riftCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.85, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false,
    }))
  );
  riftCore.scale.set(0.42, 2.35, 0.25);
  riftCore.position.y = 2.05;
  riftGroup.add(riftCore);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.78, 4)), iceGlassMat);
    shard.position.set(Math.cos(a) * 1.15, 2.05 + Math.sin(a) * 1.55, (i % 2 - 0.5) * 0.25);
    shard.rotation.z = a;
    riftGroup.add(shard);
  }
  group.add(riftGroup);

  // 权威连通出口注册（4 个出口零重叠，间距均 >= 3.0）
  const portalOverrides = {
    training: { x: -14.2, z: -1.45, spawnX: -12.1, spawnZ: -1.15, radius: 1.95, color: 0xf5d07a },
    dorm: { x: -14.2, z: 1.55, spawnX: -12.0, spawnZ: 1.4, radius: 1.95, color: 0x93c5fd },
    ice_palace_mind: { x: 0.0, z: -2.5, spawnX: 0.0, spawnZ: -1.35, radius: 2.15, color: 0x67e8f9 },
    training_field: { x: 14.2, z: 0.2, spawnX: 12.1, spawnZ: 0.2, radius: 2.15, color: 0x7dd3fc },
  };
  const portalPack = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  portalPack.spawns.default = [0.0, 1.55];

  // ==========================================================================
  // 7. 核心微交互地标装置 & 创意交互核心系统
  // ==========================================================================
  const floorMarkers = [...portalPack.markers];
  const addInteractiveMarker = (x, z, color) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.88, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    floorMarkers.push(mk);
    return mk;
  };

  // --- 7a. 创意亮点①：宿敌幻影投影台 (法坛 x: -3.2, z: 0.9；幻影本体 x: 0, z: -0.6) ---
  const rivalHologram = buildRivalHologramSet(THREE, tracker, worldTex);
  group.add(rivalHologram.group);

  const projectorAltar = new THREE.Group();
  projectorAltar.position.set(-3.2, 0, 0.9);
  const altarBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.86, 0.34, 8)), marbleMat);
  altarBase.position.y = 0.17;
  const altarStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.38, 0.85, 8)), marbleMat);
  altarStem.position.y = 0.72;
  const altarTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.42, 0.16, 12)), champagneMat);
  altarTray.position.y = 1.18;
  const altarGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: 0.1,
  }));
  const altarGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.26, 0)), altarGemMat);
  altarGem.position.y = 1.66;
  const altarDial = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.028, 8, 28)), champagneMat);
  altarDial.rotation.x = Math.PI * 0.5;
  altarDial.position.y = 1.56;
  projectorAltar.add(altarBase, altarStem, altarTray, altarGem, altarDial);
  group.add(projectorAltar);
  addInteractiveMarker(-3.2, 0.9, 0x67e8f9);

  // 左侧柔光点光源（总 5 盏中的第 4 盏）
  const leftAltarLight = new THREE.PointLight(0x7dd3fc, 1.8, 12, 1.7);
  leftAltarLight.position.set(-3.2, 2.2, 1.1);
  group.add(leftAltarLight);

  // --- 7b. 创意亮点②：慢镜缩圈·星霜极限共振中枢晶柱 (x: 3.4, z: 0.9) ---
  const resonancePylon = new THREE.Group();
  resonancePylon.position.set(3.4, 0, 0.9);
  const pyBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.88, 0.38, 8)), marbleMat);
  pyBase.position.y = 0.19;
  const pyStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.34, 0.95, 6)), marbleMat);
  pyStand.position.y = 0.82;
  const pyCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e1, emissive: 0xf5d07a, emissiveIntensity: 1.6, roughness: 0.1,
  }));
  const pyCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.34, 0)), pyCoreMat);
  pyCore.position.y = 1.92;
  const pyGyroA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.036, 8, 32)), champagneMat);
  pyGyroA.position.y = 1.92;
  const pyGyroB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.028, 8, 28)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x67e8f9, emissive: 0x38bdf8, emissiveIntensity: 1.35, roughness: 0.15,
  })));
  pyGyroB.position.y = 1.92;
  resonancePylon.add(pyBase, pyStand, pyCore, pyGyroA, pyGyroB);
  group.add(resonancePylon);
  addInteractiveMarker(3.4, 0.9, 0xf5d07a);

  // 右侧共振中枢点光源（总 5 盏中的第 5 盏，也是最后一盏点光源）
  const resonanceLight = new THREE.PointLight(0xf5d07a, 2.0, 15, 1.5);
  resonanceLight.position.set(3.4, 2.4, 1.1);
  group.add(resonanceLight);

  // 6 道主 + 6 道副实时动态 3D 冰蓝雷电弧系统
  const lightningSystem = buildDynamicLightningSystem(THREE, tracker);
  group.add(lightningSystem.group);

  // --- 7c. 微交互③：星轨时流仪 (x: 9.2, z: -0.9) ---
  const chronoStand = new THREE.Group();
  chronoStand.position.set(9.2, 0, -0.9);
  const chBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.65, 0.82, 0.34, 12)), marbleMat);
  chBase.position.y = 0.17;
  const chCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, 1.12, 8)), champagneMat);
  chCol.position.y = 0.88;
  const chDial = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.72, 32)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chronoTex, emissiveMap: chronoTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.3, side: THREE.DoubleSide,
    }))
  );
  chDial.position.y = 1.72;
  chDial.rotation.x = -0.35;
  const chRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.055, 8, 32)), champagneMat);
  chRim.position.copy(chDial.position);
  chRim.rotation.copy(chDial.rotation);
  const chHand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.56, 0.03)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x67e8f9 })));
  chHand.position.set(0, 1.72, 0.05);
  chHand.rotation.x = -0.35;
  chronoStand.add(chBase, chCol, chDial, chRim, chHand);
  group.add(chronoStand);
  addInteractiveMarker(9.2, -0.9, 0x93c5fd);

  // --- 7d. 微交互④：星镜边界·凝望倒影观景栏 (x: -8.6, z: 1.6) ---
  const gazeEdge = new THREE.Group();
  gazeEdge.position.set(-8.6, 0, 1.6);
  const edgeRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.15, 0.075, 8, 24, Math.PI * 0.75)), marbleMat);
  edgeRail.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.12);
  edgeRail.position.y = 0.82;
  [-0.95, 0.95].forEach((ox) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.12, 0.86, 8)), marbleMat);
    post.position.set(ox, 0.43, 0.42);
    const cap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), iceGlassMat);
    cap.position.set(ox, 0.98, 0.42);
    gazeEdge.add(post, cap);
  });
  group.add(gazeEdge);
  addInteractiveMarker(-8.6, 1.6, 0xbae6fd);

  // --- 7e. 微交互⑤：记忆残响星碑 (x: -9.4, z: -1.1) ---
  const echoStele = new THREE.Group();
  echoStele.position.set(-9.4, 0, -1.1);
  echoStele.rotation.y = 0.35;
  const stBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.32, 0.62)), marbleMat);
  stBase.position.y = 0.16;
  const stSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 2.25, 0.24)), marbleMat);
  stSlab.position.y = 1.38;
  const stInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.65, 0.28)), iceGlassMat);
  stInlay.position.y = 1.42;
  echoStele.add(stBase, stSlab, stInlay);
  group.add(echoStele);
  addInteractiveMarker(-9.4, -1.1, 0xc4b5fd);

  // ==========================================================================
  // 8. 漫天璀璨冰屑（240 枚 InstancedMesh）+ 上升星尘光流（320 颗 Points）
  // ==========================================================================
  const SHARD_COUNT = 240;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
  const shardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.78,
    roughness: 0.14,
    metalness: 0.35,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardMeta = [];
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const shardPalette = [0xe0f2fe, 0x67e8f9, 0x93c5fd, 0xf5d07a, 0xffffff];

  let sRnd = 9421;
  const rand = () => { sRnd = (sRnd * 16807) % 2147483647; return (sRnd - 1) / 2147483646; };

  for (let i = 0; i < SHARD_COUNT; i++) {
    const r = 4.2 + rand() * 19.8;
    const angle = rand() * Math.PI * 2;
    const y = 0.6 + rand() * 11.5;
    const sc = 0.45 + rand() * 1.15;
    const speed = (0.08 + rand() * 0.22) * (rand() > 0.3 ? 1 : -1);
    const bobAmp = 0.25 + rand() * 0.65;
    const bobSpd = 0.8 + rand() * 1.6;
    const phase = rand() * Math.PI * 2;
    shardMeta.push({ r, angle, y, sc, speed, bobAmp, bobSpd, phase });

    tmpCol.setHex(shardPalette[i % shardPalette.length]);
    shardInst.setColorAt(i, tmpCol);

    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.set(sc * 0.65, sc * 1.45, sc * 0.65);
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
    map: worldTex.glowDisc(),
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
    map: worldTex.glowDisc(),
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
          api.triggerAtmospherePulse({ color: 0x67e8f9, intensity: 6.2, x: 0, y: 4.5, z: 0 });
          api.notify('⚡【星霜极限共振 · 启动】三道星轨光环向内紧缩燃烧，六道冰蓝雷电弧劈啪跃动！', 4600);
        } else if (resonanceStage === 2) {
          api.playSfx('thunder');
          scheduleDelayed(() => api.playSfx('magic'), 120);
          api.triggerAtmospherePulse({ color: 0xf5d07a, intensity: 7.4, x: 0, y: 5.0, z: 0 });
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
    const px = env.playerX || 0;
    const pz = env.playerZ || 0;

    // 1. 平滑计算玩家移速，驱动脚下星雪镜面实时足迹涟漪
    const moved = Math.hypot(px - prevPlayerX, pz - prevPlayerZ) / Math.max(dt, 0.008);
    prevPlayerX = px;
    prevPlayerZ = pz;
    smoothPlayerSpeed += (Math.min(1.0, moved * 0.16) - smoothPlayerSpeed) * (1 - Math.exp(-dt * 8.0));

    // 2. 共振状态与慢镜缩圈平滑过渡
    const targetRes = resonanceStage;
    resonanceBlend += (targetRes - resonanceBlend) * (1 - Math.exp(-dt * 4.2));
    const targetShrink = resonanceStage === 0 ? 1.0 : resonanceStage === 1 ? 0.72 : 0.58;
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

    // 6. 更新 3 道巨型黄铜星象浑天仪环 + 2 座侧翼悬浮副浑天仪 + 柱廊小尖塔冰晶微浮
    for (let i = 0; i < orbitalRings.length; i++) {
      const r = orbitalRings[i];
      r.pivot.scale.setScalar(ringShrinkScale);
      r.rotor.rotation.y = flowTime * r.spinSpeed;
      r.pivot.position.y = 3.2 - (1.0 - ringShrinkScale) * 1.4 + Math.sin(elapsed * 0.65 + i * 1.4) * 0.14;
      r.bandMat.emissiveIntensity = 0.68 + resonanceBlend * 0.78 + flash * 0.8;
      r.nodeMat.emissiveIntensity = 1.45 + resonanceBlend * 1.35 + flash * 1.1;
      r.dashMat.opacity = Math.min(1.0, 0.65 + resonanceBlend * 0.28);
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

    // 7. 更新 8 根悬浮断柱水晶碑 + 星光连弧（含玩家临近微亮与残响星碑波浪）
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
      p.crystalMat.emissiveIntensity = 0.78 + resonanceBlend * 0.72 + echoWave * 1.85 + prox + flash * 1.0;
      p.haloMat.opacity = Math.min(0.95, 0.48 + resonanceBlend * 0.24 + echoWave * 0.45);
    }
    for (let i = 0; i < arcLineMats.length; i++) {
      const echoWave = (echoAge >= 0 && echoAge < 4.5)
        ? Math.exp(-Math.pow(echoAge * 2.6 - (i + 0.5), 2.0) * 1.1)
        : 0.0;
      arcLineMats[i].opacity = Math.min(0.95, 0.24 + resonanceBlend * 0.35 + echoWave * 0.65 + flash * 0.4);
    }

    // 8. 更新中央「记忆晶门」星漩与体积光柱
    memoryPortalMat.uniforms.uTime.value = elapsed;
    memoryPortalMat.uniforms.uFlowTime.value = flowTime;
    memoryPortalMat.uniforms.uResonance.value = resonanceBlend;
    memoryPortalMat.uniforms.uDuskFactor.value = duskF;
    memoryPortalMat.uniforms.uFlash.value = flash;
    crownGroup.rotation.z = Math.sin(flowTime * 0.45) * 0.12;
    crownGem.rotation.y = flowTime * 0.9;
    gateLight.intensity = 2.5 + resonanceBlend * 1.1 + Math.sin(elapsed * 2.2) * 0.35 + flash * 1.6;
    const shaftCol = duskF > 0.45 ? 0xfbbf77 : resonanceStage === 2 ? 0xf5d07a : 0xbae6fd;
    gateShaft.setState(shaftCol, 0.16 + nightF * 0.08 + resonanceBlend * 0.09 + flash * 0.18, elapsed);

    // 9. 更新宿敌全息投影台与中央幻影
    rivalHologram.update(dt, elapsed, flowTime, resonanceBlend);
    altarGem.rotation.y = flowTime * 1.25;
    altarGem.position.y = 1.66 + Math.sin(elapsed * 2.8) * 0.08;
    altarDial.rotation.z = -flowTime * 0.8;

    // 10. 更新共振中枢晶柱与 6 道动态 3D 冰蓝雷电弧
    pyCore.rotation.y = flowTime * (1.2 + resonanceBlend * 1.8);
    pyCore.position.y = 1.92 + Math.sin(elapsed * (2.6 + resonanceBlend * 2.5)) * 0.1;
    pyGyroA.rotation.x = flowTime * (0.9 + resonanceBlend * 1.4);
    pyGyroA.rotation.y = flowTime * 0.7;
    pyGyroB.rotation.z = -flowTime * (1.3 + resonanceBlend * 1.8);
    pyGyroB.rotation.y = -flowTime * 0.9;
    pyCoreMat.emissiveIntensity = 1.4 + resonanceBlend * 1.6;
    resonanceLight.intensity = 1.8 + resonanceBlend * 2.8 + flash * 2.0;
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

    // 12. 更新 240 枚 InstancedMesh 旋转冰晶碎屑（严格响应时流仪速度与共振缩圈）
    const shardRadiusFactor = 0.82 + ringShrinkScale * 0.18;
    for (let i = 0; i < SHARD_COUNT; i++) {
      const m = shardMeta[i];
      const a = m.angle + flowTime * m.speed;
      const r = m.r * shardRadiusFactor;
      const y = m.y + Math.sin(flowTime * m.bobSpd + m.phase) * m.bobAmp;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(flowTime * 0.9 + m.phase, flowTime * 1.3 + m.phase, m.phase * 0.5);
      const pulseSc = m.sc * (1.0 + resonanceBlend * 0.18);
      dummy.scale.set(pulseSc * 0.62, pulseSc * 1.48, pulseSc * 0.62);
      dummy.updateMatrix();
      shardInst.setMatrixAt(i, dummy.matrix);
    }
    shardInst.instanceMatrix.needsUpdate = true;
    shardMat.emissiveIntensity = 0.72 + resonanceBlend * 0.65 + flash * 0.8;

    // 13. 更新 320 颗螺旋上升星尘光流
    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dustData[i];
      d.a += dt * d.va * flowSpeedCurrent;
      d.y += dt * d.vy * flowSpeedCurrent;
      if (d.y > 14.0) d.y = 0.2;
      if (d.y < 0.2) d.y = 13.8;
      const rr = d.r * shardRadiusFactor;
      dustPos[i * 3] = Math.cos(d.a) * rr;
      dustPos[i * 3 + 1] = d.y;
      dustPos[i * 3 + 2] = Math.sin(d.a) * rr;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = Math.min(0.95, 0.65 + nightF * 0.2 + resonanceBlend * 0.15);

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

    // 15. 更新前景微景深星镜碎片与所有地板引导标记
    for (let i = 0; i < fgShards.length; i++) {
      const f = fgShards[i];
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.2 + f.phase) * 0.22;
      f.mesh.rotation.y = flowTime * 0.45 + f.phase;
    }
    for (let i = 0; i < floorMarkers.length; i++) {
      floorMarkers[i].update(elapsed);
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
    emissiveIntensity: 0.72,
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

  // 2. 外域星雾流光飘带与天穹中央柔和圣晶星辉（零 PointLight）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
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
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithHalo = new THREE.Sprite(zenithHaloMat);
    zenithHalo.position.set(0, 21.5, -51.0);
    zenithHalo.scale.set(48, 26, 1);
    zenithHalo.renderOrder = -8;
    group.add(zenithHalo);
  }

  // 3. 远域浮空冰棱尖碑剪影（仅点缀左右深空，绝不遮挡记忆晶门）
  const monoliths = buildDistantIceMonoliths(THREE, tracker, glowTex);
  group.add(monoliths.group);

  // 4. 外穹双层星海棱晶星环（主穹双环 + 苍穹星冠高环）
  const runeBandTex = createStarfrostGlyphBandTexture(THREE, tracker);

  const primaryDomeRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 23.2,
    innerRadius: 17.8,
    innerOffsetY: 1.15,
    outerTube: 0.084,
    innerTube: 0.062,
    outerPrismCount: 16,
    innerGemCount: 10,
    sparkCount: isSoftware ? 24 : 48,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.052,
    innerSpeed: -0.078,
    tiltX: 0.28,
    tiltZ: 0.05,
  });
  primaryDomeRings.group.position.set(0, 18.8, -44.0);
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
    tiltX: 0.16,
    tiltZ: -0.06,
  });
  zenithCrownRings.group.position.set(0, 30.2, -49.2);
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

    // 1. 全景弧幕视差 + 梦境夜穹亮度校准（确保默认夜晚清晰壮阔露头、不发暗不脏灰）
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
      const baseEm = 0.68 + sunF * 0.14 + duskF * 0.10 + nightF * 0.12;
      backdrop.material.emissiveIntensity = Math.min(1.28, baseEm * (1.0 - fog * 0.16) + flash * 0.44);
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

    // 4. 外穹双层星海棱晶星环旋流进动
    primaryDomeRings.group.position.y = 18.8 + Math.sin(safeEl * 0.48) * 0.26;
    zenithCrownRings.group.position.y = 30.2 + Math.cos(safeEl * 0.42) * 0.30;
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
 * 秘境 · 梦境虚拟决斗场 — 近景框景与中景建筑精修层（Near Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 可逆替换粗糙占位：仅精准定位并可逆隐藏 built.group 中 8 枚低模单八面体前景浮晶
 *      （z >= 5.0, |x| >= 7.5, y >= 0.35, r < 16.5），不动宿敌投影台、记忆晶门、3 道星环、
 *      8 根断柱、星轨时流仪及全部出口/交互，原位替换为高精多面切面折光棱晶簇，dispose() 100% 还原。
 *   2. R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.55）：
 *      左右外沿悬浮折光冰晶哥特拱柱（H.createExtrudedGothicArch + 切面折光晶肋与微悬碎晶），
 *      精准贴合 1080p hero 外沿左右 10%，中央决斗台、宿敌投影台与四机位视野 100% 通透。
 *   3. R3 中景雪瓷棱镜竞技台解积木化：
 *      沿擂台后沿与两翼外缘布设精雕雪瓷折角矮护栏墩（LatheGeometry + worldTex.pbrMaps('marble')）、
 *      皇家蓝金镶条与尖拱晶柱翼屏，完整保留擂台中央八芒霜星法阵。
 *   4. R4 两翼星霜水镜倒影（H.createWetPuddleMirror，踏水动态涟漪，错开中央法阵核心）+
 *      全场断柱基座、边饰护墩、记忆晶门脚、出口地标与交互法坛遍铺 H.createContactShadowDecal。
 *   5. 色彩严守：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#e5c16b)。
 */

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

/** 构建高精切面折光棱晶簇（替代单八面体占位：六角双尖主棱晶 + 伴生斜晶 + 香槟金腰环 + 折光星芒） */
function buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
  scale = 1.0,
  phase = 0,
} = {}) {
  const root = new THREE.Group();

  // 主切面六角双尖冰晶 + 内部高亮冰核
  const mainBody = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrism);
  mainBody.scale.setScalar(scale);
  const innerCore = new THREE.Mesh(sharedGeos.hexSpire, mats.iceCore);
  innerCore.scale.set(scale * 0.44, scale * 0.72, scale * 0.44);
  root.add(mainBody, innerCore);

  // 两枚错落斜插伴生切面副晶
  const subA = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subA.scale.set(scale * 0.46, scale * 0.56, scale * 0.46);
  subA.position.set(0.24 * scale, -0.18 * scale, 0.10 * scale);
  subA.rotation.set(0.22, 0.6, -0.44);

  const subB = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subB.scale.set(scale * 0.38, scale * 0.48, scale * 0.38);
  subB.position.set(-0.22 * scale, -0.24 * scale, -0.12 * scale);
  subB.rotation.set(-0.26, -0.7, 0.38);
  root.add(subA, subB);

  // 香槟金斜向浮空细戒环（赋予贵族法器雕塑质感）
  const ring = new THREE.Mesh(sharedGeos.collarRing, mats.gold);
  ring.scale.setScalar(scale);
  ring.rotation.set(Math.PI * 0.38, 0.25, 0.32);
  root.add(ring);

  // 皇家蓝折光细腰饰
  const blueBand = new THREE.Mesh(sharedGeos.blueCollar, mats.royalBlue);
  blueBand.scale.setScalar(scale);
  blueBand.rotation.x = Math.PI * 0.5;
  blueBand.position.y = -0.12 * scale;
  root.add(blueBand);

  let glintMat = null;
  let glintSp = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glintSp = new THREE.Sprite(glintMat);
    glintSp.scale.set(1.35 * scale, 1.85 * scale, 1);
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

/** 构建精雕雪瓷折角矮护栏墩（LatheGeometry 阶梯八角柱础 + 皇家蓝镶带 + 香槟金冠饰 + 切面冰晶顶） */
function buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats) {
  const g = new THREE.Group();

  // 必配接地接触阴影
  g.add(H.createContactShadowDecal(tracker, {
    w: 1.55,
    d: 1.55,
    opacity: 0.44,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const body = new THREE.Mesh(sharedGeos.pierLathe, mats.porcelainMarble);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 皇家蓝镶嵌腰带与双道香槟金收口线
  const blueBelt = new THREE.Mesh(sharedGeos.pierBlueBelt, mats.royalBlue);
  blueBelt.position.y = 0.68;
  const goldLow = new THREE.Mesh(sharedGeos.pierGoldRing, mats.gold);
  goldLow.rotation.x = Math.PI * 0.5;
  goldLow.position.y = 0.28;
  const goldHigh = new THREE.Mesh(sharedGeos.pierGoldRingTop, mats.gold);
  goldHigh.rotation.x = Math.PI * 0.5;
  goldHigh.position.y = 1.10;
  g.add(blueBelt, goldLow, goldHigh);

  // 顶冠悬浮微型切面冰晶与金丝星托
  const capCrystal = new THREE.Mesh(sharedGeos.finialPrism, mats.icePrism);
  capCrystal.position.y = 1.46;
  const capHalo = new THREE.Mesh(sharedGeos.finialHalo, mats.gold);
  capHalo.rotation.x = Math.PI * 0.5;
  capHalo.position.y = 1.42;
  g.add(capCrystal, capHalo);

  return { group: g, capCrystal, capHalo };
}

/** 构建两墩之间低矮精雕雪瓷折角护栏段（高 <= 1.05m，绝不遮挡断柱与远景） */
function buildLowBalustradeSegment(THREE, tracker, mats, startPos, endPos) {
  const dx = endPos.x - startPos.x;
  const dz = endPos.z - startPos.z;
  const len = Math.hypot(dx, dz);
  const g = new THREE.Group();
  g.position.set((startPos.x + endPos.x) * 0.5, 0, (startPos.z + endPos.z) * 0.5);
  g.rotation.y = Math.atan2(-dz, dx);

  const usableLen = Math.max(0.6, len - 0.72);

  // 阶梯雪瓷石槛基底
  const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.20, 0.34)), mats.porcelainMarble);
  curb.position.y = 0.10;
  curb.receiveShadow = true;

  // 皇家蓝中腰嵌条与香槟金顶缘扶手
  const midBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.08, 0.24)), mats.royalBlue);
  midBlue.position.y = 0.24;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen, 0.11, 0.28)), mats.porcelainMarble);
  topRail.position.y = 0.90;
  topRail.castShadow = true;
  const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(usableLen + 0.04, 0.036, 0.31)), mats.gold);
  goldStrip.position.y = 0.965;
  g.add(curb, midBlue, topRail, goldStrip);

  // 精致镂空冰晶尖拱小立柱（解积木化，透出后方星海）
  const count = Math.max(3, Math.round(usableLen / 0.85));
  const postGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.046, 0.58, 6));
  const diamondGeo = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const bx = t * (usableLen - 0.45);
    const post = new THREE.Mesh(postGeo, mats.porcelainMarble);
    post.position.set(bx, 0.56, 0);
    const gem = new THREE.Mesh(diamondGeo, mats.icePrism);
    gem.scale.set(0.75, 1.35, 0.75);
    gem.position.set(bx, 0.56, 0.01);
    g.add(post, gem);
  }

  return g;
}

/* ============================================================================
 * 近景与中景精修主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15.5,
    maxX: 15.5,
    minZ: -2.9,
    maxZ: 2.9,
  };
  const fgMinZ = walkBounds.maxZ + 0.6; // 3.50m，所有前景框景严格置于此之前

  // 统一高洁色彩体系与 marble PBR 质感（无 DOM 优雅降级纯色材质）
  const marblePbr = safeMarblePbr(worldTex);
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.016,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.36,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.06,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.34,
      metalness: 0.22,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641b),
      emissiveIntensity: 0.14,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.84,
    })),
    icePrismSub: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.48,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    iceCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 共享复用几何体（低 draw-call 友好 + 精雕曲面轮廓）
  const sharedGeos = {
    hexSpire: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.78),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.004, 0.96),
    ], 6)),
    collarRing: tracker.geo(new THREE.TorusGeometry(0.42, 0.022, 8, 28)),
    blueCollar: tracker.geo(new THREE.TorusGeometry(0.31, 0.026, 6, 18)),
    pierLathe: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.50, 0.0),
      new THREE.Vector2(0.48, 0.14),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.32, 0.34),
      new THREE.Vector2(0.28, 0.92),
      new THREE.Vector2(0.36, 1.02),
      new THREE.Vector2(0.42, 1.12),
      new THREE.Vector2(0.34, 1.18),
      new THREE.Vector2(0.005, 1.20),
    ], 8)),
    pierBlueBelt: tracker.geo(new THREE.CylinderGeometry(0.305, 0.305, 0.14, 8)),
    pierGoldRing: tracker.geo(new THREE.TorusGeometry(0.39, 0.024, 8, 16)),
    pierGoldRingTop: tracker.geo(new THREE.TorusGeometry(0.41, 0.024, 8, 16)),
    finialPrism: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.003, -0.18),
      new THREE.Vector2(0.11, -0.02),
      new THREE.Vector2(0.08, 0.14),
      new THREE.Vector2(0.003, 0.28),
    ], 6)),
    finialHalo: tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 20)),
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

    const clusterScale = Math.max(0.48, Math.min(0.92, item.scaleY * 0.44));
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
  // 二、R2 电影级前景框景（严格 z > walkBounds.maxZ + 0.55，中心及四机位 100% 留白）
  //     左右外沿悬浮折光冰晶哥特拱柱 + 切面透明折光冰棱 + 微悬碎晶
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dream_duel_arena_foreground_frame';
  group.add(fgGroup);

  const gothicArches = [];
  const fgFloatingShards = [];
  const fgArchZ = Math.max(fgMinZ + 2.35, 5.85);
  const fgArchSpecs = [
    { side: -1, x: -9.25, z: fgArchZ, ry: 0.22 },
    { side: 1,  x: 9.25,  z: fgArchZ, ry: -0.22 },
  ];

  const ribGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.005, -0.95),
    new THREE.Vector2(0.18, -0.32),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.005, 1.18),
  ], 6));
  const microShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.8,
      frameWidth: 0.44,
      depth: 0.56,
      springRatio: 0.62,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, spec.z);
    arch.rotation.y = spec.ry;

    // 强化内侧拱柱折光冰晶雕塑细节（皇家蓝镶箍 + 透明切面折光冰棱 + 香槟金悬坠）
    const innerPierX = -spec.side * (5.4 * 0.5 + 0.44 * 0.5);

    const blueCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.40, 0.22, 8)), mats.royalBlue);
    blueCollar.position.set(innerPierX, 5.26, 0);
    const goldBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.032, 8, 20)), mats.gold);
    goldBelt.rotation.x = Math.PI * 0.5;
    goldBelt.position.set(innerPierX, 5.40, 0);

    // 沿拱肩舒展的透明切面折光冰棱
    const shoulderPrism = new THREE.Mesh(ribGeo, mats.icePrism);
    shoulderPrism.position.set(innerPierX * 0.90, 6.28, 0.24);
    shoulderPrism.rotation.z = spec.side * 0.36;

    const lowerPrism = new THREE.Mesh(ribGeo, mats.icePrismSub);
    lowerPrism.scale.set(0.68, 0.72, 0.68);
    lowerPrism.position.set(innerPierX + spec.side * 0.14, 3.65, 0.28);
    lowerPrism.rotation.z = -spec.side * 0.12;

    const pendantGem = new THREE.Mesh(sharedGeos.finialPrism, mats.gold);
    pendantGem.scale.set(1.15, 1.35, 1.15);
    pendantGem.position.set(innerPierX, 4.92, 0.34);

    // 环绕柱头的 3 枚微悬折光碎晶
    for (let s = 0; s < 3; s++) {
      const sh = new THREE.Mesh(microShardGeo, s === 0 ? mats.iceCore : mats.icePrism);
      const sx = innerPierX + (-spec.side) * (0.28 + s * 0.16);
      const sy = 5.65 + s * 0.68;
      const sz = 0.38 + (s % 2) * 0.16;
      sh.position.set(sx, sy, sz);
      sh.scale.set(0.68, 1.75, 0.68);
      arch.add(sh);
      fgFloatingShards.push({
        mesh: sh,
        baseY: sy,
        phase: i * 2.4 + s * 1.35,
      });
    }

    if (glowTex) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(innerPierX * 0.92, 6.18, 0.36);
      sp.scale.set(2.4, 2.8, 1);
      arch.add(sp);
    }

    arch.add(blueCollar, goldBelt, shoulderPrism, lowerPrism, pendantGem);
    fgGroup.add(arch);
    gothicArches.push(arch);
  }

  // ==========================================================================
  // 三、R3 中景雪瓷棱镜竞技台边饰解积木化（后沿与两翼低矮护栏墩 + 记忆晶门双侧翼尖拱屏）
  //     完整保留擂台中央八芒霜星法阵与全部 8 根悬浮断柱、4 处出口通道
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'dream_duel_arena_midground_architecture';
  group.add(midGroup);

  const animatedPiers = [];

  // 3.1 擂台后沿外缘 6 座雪瓷折角矮护栏墩（错开 8 根断柱角度 -166/-142/-116/-98/-82/-64/-38/-14）
  const rearPierAngles = [-154, -129, -107, -73, -51, -26];
  const rearRadius = 16.05;
  const rearPositions = [];

  for (let i = 0; i < rearPierAngles.length; i++) {
    const rad = THREE.MathUtils.degToRad(rearPierAngles[i]);
    const px = Math.cos(rad) * rearRadius;
    const pz = Math.sin(rad) * rearRadius;
    const pier = buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats);
    pier.group.position.set(px, 0, pz);
    pier.group.lookAt(0, 0, 0);
    midGroup.add(pier.group);
    animatedPiers.push({ pier, phase: i * 0.95 });
    rearPositions.push({ x: px, z: pz });
  }

  // 在左右两翼相邻护栏墩之间架设精雕低矮雪瓷镂空护栏（中央 -107° 至 -73° 跨度留空不遮记忆晶门）
  const railPairs = [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
  ];
  for (let i = 0; i < railPairs.length; i++) {
    const [a, b] = railPairs[i];
    const seg = buildLowBalustradeSegment(THREE, tracker, mats, rearPositions[a], rearPositions[b]);
    midGroup.add(seg);
  }

  // 3.2 前两翼外沿 4 座雪瓷护栏墩（严格位于可行走区外侧 z >= 3.65，稳固前景边沿收口）
  const frontPierSpecs = [
    { x: -12.35, z: 4.55 },
    { x: -14.75, z: 3.75 },
    { x: 12.35,  z: 4.55 },
    { x: 14.75,  z: 3.75 },
  ];
  for (let i = 0; i < frontPierSpecs.length; i++) {
    const fp = frontPierSpecs[i];
    const pier = buildPorcelainBalustradePier(THREE, tracker, H, sharedGeos, mats);
    pier.group.position.set(fp.x, 0, fp.z);
    pier.group.lookAt(0, 0, 0);
    midGroup.add(pier.group);
    animatedPiers.push({ pier, phase: 4.2 + i * 0.8 });
  }
  midGroup.add(buildLowBalustradeSegment(THREE, tracker, mats, frontPierSpecs[0], frontPierSpecs[1]));
  midGroup.add(buildLowBalustradeSegment(THREE, tracker, mats, frontPierSpecs[2], frontPierSpecs[3]));

  // 3.3 记忆晶门双侧翼精雕尖拱晶柱屏（x = ±5.45, z = -6.35，错开记忆晶门冰晶翼与法杖/铭镜台）
  const wingScreenSpecs = [
    { x: -5.45, z: -6.35, ry: 0.24 },
    { x: 5.45,  z: -6.35, ry: -0.24 },
  ];
  for (let i = 0; i < wingScreenSpecs.length; i++) {
    const ws = wingScreenSpecs[i];
    const screen = H.createExtrudedGothicArch(tracker, {
      width: 2.15,
      height: 4.15,
      frameWidth: 0.26,
      depth: 0.34,
      springRatio: 0.60,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: true,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    screen.position.set(ws.x, 0, ws.z);
    screen.rotation.y = ws.ry;

    // 尖拱顶部镶嵌小枚折光冰晶尖饰
    const topGem = new THREE.Mesh(sharedGeos.finialPrism, mats.icePrism);
    topGem.position.set(0, 4.38, 0);
    screen.add(topGem);

    midGroup.add(screen);
    gothicArches.push(screen);
  }

  // ==========================================================================
  // 四、R4 两翼星霜水镜倒影（H.createWetPuddleMirror，错开中央八芒霜星法阵核心）
  // ==========================================================================
  const puddleSpecs = [
    // ① 西前星霜水镜（玩家往返中轴与星镜观景栏时轻踏生涟漪）
    { x: -5.45,  z: 1.85, rx: 1.48, rz: 0.90, ry: -0.22, color: 0x8ac6f8, opacity: 0.56, seed: 301 },
    // ② 东前星霜水镜（玩家往返共振中枢与观战茶案时轻踏生涟漪）
    { x: 5.15,   z: 1.75, rx: 1.42, rz: 0.86, ry: 0.25,  color: 0x8ac6f8, opacity: 0.56, seed: 409 },
    // ③ 西中星霜水镜（承接西侧残响星碑与星光残柱门倒影）
    { x: -11.15, z: 0.35, rx: 1.36, rz: 0.84, ry: 0.18,  color: 0x84c2f6, opacity: 0.52, seed: 521 },
    // ④ 东中星霜水镜（承接星轨时流仪与星辉裂隙倒影）
    { x: 11.25,  z: 0.65, rx: 1.38, rz: 0.84, ry: -0.20, color: 0x84c2f6, opacity: 0.52, seed: 631 },
  ];
  const wetPuddles = [];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.014,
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

  // ==========================================================================
  // 五、R4 全场基底装置、8 根断柱投影脚、记忆晶门脚与出口地标接触阴影（彻底去悬浮）
  // ==========================================================================
  const shadowColor = 0x0b1630;
  const shadowSpecs = [
    // 记忆晶门台阶、双主柱与两侧冰晶翼（z = -5.5）
    { x: 0.0,   z: -4.05, w: 7.4,  d: 4.1,  op: 0.42, y: 0.009, shape: 'rect' },
    { x: -2.35, z: -5.50, w: 1.95, d: 1.95, op: 0.48, y: 0.011, shape: 'rect' },
    { x: 2.35,  z: -5.50, w: 1.95, d: 1.95, op: 0.48, y: 0.011, shape: 'rect' },
    { x: -3.34, z: -5.25, w: 1.85, d: 1.85, op: 0.38, y: 0.010, shape: 'oval' },
    { x: 3.34,  z: -5.25, w: 1.85, d: 1.85, op: 0.38, y: 0.010, shape: 'oval' },
    // 3 处侧翼出口地标脚（星光残柱门 / 梦境光镜 / 星辉裂隙）
    { x: -14.2, z: -1.45, w: 3.1,  d: 1.65, op: 0.42, y: 0.009, shape: 'rect', ry: Math.PI * 0.42 },
    { x: -14.2, z: 1.55,  w: 1.95, d: 1.95, op: 0.44, y: 0.009, shape: 'oval' },
    { x: 14.2,  z: 0.20,  w: 2.25, d: 1.85, op: 0.36, y: 0.009, shape: 'oval' },
    // 5 处基底核心微交互法坛/晶柱/时流仪/观景栏/星碑基座
    { x: -3.2,  z: 0.90,  w: 2.15, d: 2.15, op: 0.46, y: 0.010, shape: 'oval' },
    { x: 3.4,   z: 0.90,  w: 2.15, d: 2.15, op: 0.46, y: 0.010, shape: 'oval' },
    { x: 9.2,   z: -0.90, w: 2.05, d: 2.05, op: 0.45, y: 0.010, shape: 'oval' },
    { x: -8.6,  z: 1.60,  w: 2.45, d: 1.55, op: 0.40, y: 0.009, shape: 'oval' },
    { x: -9.4,  z: -1.10, w: 1.65, d: 1.35, op: 0.44, y: 0.010, shape: 'rect', ry: 0.35 },
  ];

  // 8 根悬浮断柱水晶碑下方柔和浮空投影接地阴影（r = 16.4）
  const basePillarAngles = [-166, -142, -116, -98, -82, -64, -38, -14];
  for (let i = 0; i < basePillarAngles.length; i++) {
    const rad = THREE.MathUtils.degToRad(basePillarAngles[i]);
    shadowSpecs.push({
      x: Math.cos(rad) * 16.4,
      z: Math.sin(rad) * 16.4,
      w: 2.45,
      d: 2.45,
      op: 0.34,
      y: 0.008,
      shape: 'oval',
    });
  }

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
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 六、每帧动态联动 update(dt, elapsed, env) 与 100% 可逆释放 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const duskF = env.duskFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 替换后的高精折光棱晶簇缓转、呼吸与折射闪耀
    const prismGlow = 0.56 + nightF * 0.28 + duskF * 0.14 + flash * 1.1;
    mats.icePrism.emissiveIntensity = prismGlow;
    mats.icePrismSub.emissiveIntensity = prismGlow * 0.78;
    mats.porcelainMarble.emissiveIntensity = 0.05 + nightF * 0.04 + flash * 0.22;

    for (let i = 0; i < replacedPrisms.length; i++) {
      const rp = replacedPrisms[i];
      rp.prism.group.position.y = rp.baseY + Math.sin(safeEl * 1.15 + rp.phase) * 0.18;
      rp.prism.group.rotation.y = safeEl * 0.38 * rp.spinDir + rp.phase;
      rp.prism.ring.rotation.z = -safeEl * 0.65 * rp.spinDir + rp.phase;
      if (rp.prism.glintMat && rp.prism.glintSp) {
        const tw = 0.78 + 0.22 * Math.sin(safeEl * 2.6 + rp.phase);
        rp.prism.glintMat.opacity = Math.min(0.72, (0.28 + nightF * 0.16 + flash * 0.25) * tw);
        const sc = rp.prism.baseScale * (1.28 + 0.14 * tw);
        rp.prism.glintSp.scale.set(sc, sc * 1.38, 1);
      }
    }

    // 2. 前景冰晶拱柱与翼屏更新 + 环绕微悬碎晶浮动
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeEl, env);
    }
    for (let i = 0; i < fgFloatingShards.length; i++) {
      const fs = fgFloatingShards[i];
      fs.mesh.position.y = fs.baseY + Math.sin(safeEl * 1.7 + fs.phase) * 0.10;
      fs.mesh.rotation.y = safeEl * 0.95 + fs.phase;
    }

    // 3. 中景护栏墩顶冠微型冰晶微旋
    for (let i = 0; i < animatedPiers.length; i++) {
      const ap = animatedPiers[i];
      ap.pier.capCrystal.rotation.y = safeEl * 0.75 + ap.phase;
      ap.pier.capCrystal.position.y = 1.46 + Math.sin(safeEl * 1.8 + ap.phase) * 0.035;
      ap.pier.capHalo.rotation.z = -safeEl * 0.55 + ap.phase;
    }

    // 4. 星霜水镜倒影与玩家踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(safeEl, env);
      if (playerMoved && safeEl - wp.lastStepTime > 0.30) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.90) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeEl;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影随昼夜亮度微调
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
 *         精雕 LatheGeometry 雪瓷立柱 + 香槟金双轨悬环 + 3 支原著多部件法杖模型
 *         （「极北圣晶杖」「晦轮杖」「冰晶演武杖」），缓慢自转与呼吸悬浮；
 *      ② 梦境决斗谱录鎏金铭镜台（x=+5.95, z=-3.75）：
 *         H.createOrnateFramePainting（withPointLight: false）嵌入程序化星霜切磋战绩与
 *         四位宿敌（贝阿特丽丝 / 爱丽丝 / 诺艾儿 / 艾诺）徽记剪影 CanvasTexture；
 *      ③ 星瓷观战茶案与魔导战术手札（x=+7.25, z=+2.58）：
 *         雕花雪瓷金边观战小案 + 伴生鼓凳 + H.createTeaServiceSet + H.createDetailedBookstack +
 *         寒晶镇纸与悬浮微光批注符纹；
 *      ④ 4 盏对称银蓝棱镜晶柱灯（H.createCarvedLanternPost, withLight: false）+ 悬浮多面棱晶顶。
 *   2. R6 次级微细节（全底配 H.createContactShadowDecal）：
 *      6 簇寒晶霜花盆簇（H.createLayeredFoliageCluster frostBloom）、地面微光冰晶屑与星霜片
 *      （H.createGroundScatterCluster + InstancedMesh 冰屑光片）、4 面皇家蓝金流苏短旗
 *      （H.createDrapedFabricBanner）。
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
 * 程序化高清画作贴图：梦境决斗星霜谱录（四位宿敌徽记剪影 + 星霜增幅刻度）
 */
function createDuelChronicleTexture(THREE, tracker) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深邃皇家蓝星海镜面基底
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#0a1638');
  bg.addColorStop(0.45, '#132c6b');
  bg.addColorStop(1.0, '#0c1c47');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 星海漫天微星点与星环光晕
  const glow = ctx.createRadialGradient(w * 0.5, 96, 10, w * 0.5, 96, 210);
  glow.addColorStop(0.0, 'rgba(125, 211, 252, 0.30)');
  glow.addColorStop(0.6, 'rgba(22, 88, 235, 0.14)');
  glow.addColorStop(1.0, 'rgba(10, 22, 56, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(14, 14, w - 28, h - 28);

  for (let i = 0; i < 48; i++) {
    const sx = 24 + ((i * 83) % (w - 48));
    const sy = 22 + ((i * 47) % (h - 44));
    ctx.fillStyle = i % 4 === 0 ? 'rgba(229, 193, 107, 0.80)' : 'rgba(238, 246, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.0 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 香槟金双线花框与四角冰棱角饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 顶部八芒霜星徽章与标题
  const cx = w * 0.5;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, 56, 24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, 56);
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 18 : 6.5;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('梦境虚拟决斗场 · 星霜切磋谱录', cx, 98);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.82)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('SYLVIA WESTERIA  ·  ASTRAL SPARRING CHRONICLE', cx, 118);

  // 四位宿敌独立徽记剪影铭牌（2×2 精致方格）
  const rivals = [
    { name: '贝阿特丽丝', tag: '绯金剑意 · 抢拍锋芒', accent: '#f59e0b', sub: '#fde68a', emblem: 'sword', x: 28, y: 136 },
    { name: '爱丽丝',     tag: '翠青疾风 · 绕翼灵步', accent: '#34d399', sub: '#a7f3d0', emblem: 'wing',  x: 262, y: 136 },
    { name: '诺艾儿',     tag: '圣银星羽 · 护壁共振', accent: '#dbeafe', sub: '#fef08a', emblem: 'halo',  x: 28, y: 232 },
    { name: '艾诺',       tag: '极寒霜理 · 六棱寒枪', accent: '#38bdf8', sub: '#bae6fd', emblem: 'lance', x: 262, y: 232 },
  ];

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    const cw = 222;
    const ch = 84;
    ctx.fillStyle = 'rgba(15, 31, 72, 0.84)';
    ctx.fillRect(rv.x, rv.y, cw, ch);
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rv.x, rv.y, cw, ch);

    // 左侧圆形徽记与人物剪影意象
    const mx = rv.x + 38;
    const my = rv.y + 42;
    ctx.fillStyle = 'rgba(22, 88, 235, 0.24)';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rv.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.stroke();

    // 优雅少女侧影 + 专属武器徽记
    ctx.fillStyle = rv.sub;
    ctx.beginPath();
    ctx.arc(mx - 4, my - 8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx - 12, my + 16);
    ctx.quadraticCurveTo(mx - 4, my - 2, mx + 4, my + 16);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rv.accent;
    ctx.lineWidth = 2.0;
    if (rv.emblem === 'sword') {
      ctx.beginPath();
      ctx.moveTo(mx + 12, my - 15); ctx.lineTo(mx + 4, my + 13);
      ctx.moveTo(mx + 3, my + 4); ctx.lineTo(mx + 13, my + 7);
      ctx.stroke();
    } else if (rv.emblem === 'wing') {
      ctx.beginPath();
      ctx.arc(mx + 6, my + 1, 12, -1.1, 1.3);
      ctx.moveTo(mx + 3, my - 10); ctx.lineTo(mx + 16, my - 2);
      ctx.stroke();
    } else if (rv.emblem === 'halo') {
      ctx.beginPath();
      ctx.arc(mx + 8, my - 4, 9, 0, Math.PI * 2);
      ctx.moveTo(mx + 8, my - 15); ctx.lineTo(mx + 8, my + 7);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx + 11, my - 16); ctx.lineTo(mx + 11, my + 15);
      ctx.moveTo(mx + 6, my - 8); ctx.lineTo(mx + 11, my - 16); ctx.lineTo(mx + 16, my - 8);
      ctx.stroke();
    }

    // 铭牌文字
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eef6ff';
    ctx.font = 'bold 15px "Microsoft YaHei", serif';
    ctx.fillText(rv.name, rv.x + 74, rv.y + 30);
    ctx.fillStyle = rv.sub;
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillText(rv.tag, rv.x + 74, rv.y + 52);

    // 切磋星标
    ctx.fillStyle = '#e5c16b';
    ctx.font = '11px Georgia, serif';
    ctx.fillText('✦ ✦ ✦  SYNC READY', rv.x + 74, rv.y + 70);
  }

  // 底部魔力增幅四阶标尺条
  ctx.fillStyle = 'rgba(22, 88, 235, 0.25)';
  ctx.fillRect(28, 328, w - 56, 30);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(28, 328, w - 56, 30);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillText('魔力增幅校准：0% 常规 · +20% 魔力盈溢 · +40% 极寒过载 · +60% 星霜极限', cx, 343);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建三支原著多部件法杖模型：
 *   'polar'   — 极北圣晶杖（雪银雕杖 + 双弯金银弧爪 + 悬浮圣晶棱核 + 迷你星环）
 *   'umbral'  — 晦轮杖（深邃蓝金转轴 + 双层日蚀轮环 + 暮金星核 + 放射金针）
 *   'sparring'— 冰晶演武杖（雪瓷皇家蓝演武杖 + 八面冰晶枪首 + 四瓣冰晶护萼）
 */
function buildCanonicalStaffModel(THREE, tracker, mats, kind) {
  const root = new THREE.Group();

  // 通用修长车削法杖主杆（LatheGeometry 渐变曲线 + 握柄浮雕）
  const shaftProfile = [
    new THREE.Vector2(0.004, -0.78),
    new THREE.Vector2(0.032, -0.70),
    new THREE.Vector2(0.019, -0.58),
    new THREE.Vector2(0.022, -0.10),
    new THREE.Vector2(0.028, 0.04),
    new THREE.Vector2(0.021, 0.16),
    new THREE.Vector2(0.024, 0.52),
    new THREE.Vector2(0.042, 0.62),
    new THREE.Vector2(0.026, 0.68),
  ];
  const shaftGeo = tracker.geo(new THREE.LatheGeometry(shaftProfile, 12));
  const shaftMat = kind === 'umbral' ? mats.midnightMetal : kind === 'sparring' ? mats.royalBlueLacquer : mats.silverPorcelain;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  root.add(shaft);

  // 握柄香槟金装饰箍环与底端冰晶配重锤
  [-0.58, -0.06, 0.14, 0.60].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 3 ? 0.044 : 0.027, 0.007, 6, 16)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  });
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), mats.iceCoreSoft);
  pommel.scale.set(0.82, 1.45, 0.82);
  pommel.position.y = -0.82;
  root.add(pommel);

  let coreMat = null;
  let accentRing = null;

  if (kind === 'polar') {
    // 极北圣晶杖：左右双弯弧月银金抱爪 + 中心切面极北圣晶 + 倾斜星环
    for (const side of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.64, 0),
        new THREE.Vector3(side * 0.14, 0.74, 0),
        new THREE.Vector3(side * 0.19, 0.96, 0),
        new THREE.Vector3(side * 0.09, 1.15, 0),
      ]);
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 16, 0.015, 8, false)), mats.gold);
      root.add(prong);

      const iceBlade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 5)), mats.icePrism);
      iceBlade.position.set(side * 0.18, 0.90, 0);
      iceBlade.rotation.z = -side * 0.26;
      root.add(iceBlade);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdaf4ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.15,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.003, -0.17),
      new THREE.Vector2(0.088, -0.02),
      new THREE.Vector2(0.072, 0.10),
      new THREE.Vector2(0.003, 0.22),
    ], 6)), coreMat);
    core.position.y = 0.93;
    root.add(core);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.010, 8, 28)), mats.gold);
    accentRing.position.y = 0.93;
    accentRing.rotation.set(0.55, 0.2, 0.35);
    root.add(accentRing);
  } else if (kind === 'umbral') {
    // 晦轮杖：双层香槟金晦轮外环 + 深蓝弦月内环 + 沉静暮金星核 + 6 道细金针
    const outerWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.018, 8, 32)), mats.gold);
    outerWheel.position.y = 0.90;
    const innerCrescent = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.135, 0.015, 8, 24, Math.PI * 1.45)),
      mats.royalBlueLacquer
    );
    innerCrescent.position.y = 0.90;
    innerCrescent.rotation.z = 0.45;
    root.add(outerWheel, innerCrescent);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.010, 0.14, 4)), mats.gold);
      spoke.position.set(Math.cos(a) * 0.24, 0.90 + Math.sin(a) * 0.24, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      root.add(spoke);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xe5c16b),
      emissiveIntensity: 1.05,
      roughness: 0.10,
      metalness: 0.24,
      clearcoat: 1.0,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), coreMat);
    core.position.y = 0.90;
    root.add(core);

    accentRing = outerWheel;
  } else {
    // 冰晶演武杖：四瓣雪瓷金边护萼 + 细长八面寒晶演武矛尖
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const petal = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.19, 4)), mats.gold);
      petal.position.set(Math.cos(a) * 0.068, 0.72, Math.sin(a) * 0.068);
      petal.rotation.z = -Math.cos(a) * 0.45;
      petal.rotation.x = Math.sin(a) * 0.45;
      root.add(petal);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.98,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    }));
    const spear = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.082, 0)), coreMat);
    spear.scale.set(0.75, 2.35, 0.75);
    spear.position.y = 0.92;
    root.add(spear);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.009, 6, 22)), mats.gold);
    accentRing.rotation.x = Math.PI * 0.5;
    accentRing.position.y = 0.76;
    root.add(accentRing);
  }

  return { group: root, coreMat, accentRing };
}

/**
 * R5 ①：悬浮法杖陈列柱群（3 座精雕雪瓷 Lathe 立柱 + 香槟金双轨悬环 + 3 支原著悬浮法杖）
 */
function buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const colProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.54, 0.12),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.22, 1.08),
    new THREE.Vector2(0.30, 1.20),
    new THREE.Vector2(0.42, 1.32),
    new THREE.Vector2(0.36, 1.38),
    new THREE.Vector2(0.005, 1.40),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  const blueCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.255, 0.255, 0.16, 12));
  const neckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.39, 0.022, 8, 24));
  const orbitOuterGeo = tracker.geo(new THREE.TorusGeometry(0.48, 0.016, 8, 32));
  const orbitInnerGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.012, 8, 28));

  const specs = [
    { kind: 'polar',    x: -5.85, z: -3.65, hScale: 1.08, ry: 0.12, haloCol: 0x7dd3fc },
    { kind: 'umbral',   x: -7.35, z: -4.15, hScale: 0.94, ry: 0.34, haloCol: 0xe5c16b },
    { kind: 'sparring', x: -4.45, z: -4.15, hScale: 0.94, ry: -0.14, haloCol: 0x93c5fd },
  ];

  const entries = specs.map((sp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0, sp.z);
    pg.rotation.y = sp.ry;

    // 必配接地接触阴影
    pg.add(H.createContactShadowDecal(tracker, {
      w: 1.54,
      d: 1.54,
      opacity: 0.46,
      y: 0.009,
      color: 0x0b1630,
      shape: 'oval',
    }));

    const col = new THREE.Mesh(colGeo, mats.porcelainMarble);
    col.scale.set(1, sp.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;

    const blueBelt = new THREE.Mesh(blueCollarGeo, mats.royalBlue);
    blueBelt.position.y = 0.78 * sp.hScale;
    const goldNeck = new THREE.Mesh(neckGoldGeo, mats.gold);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = 1.32 * sp.hScale;
    pg.add(col, blueBelt, goldNeck);

    // 悬浮法杖与双轨香槟金悬环容器
    const hoverBaseY = 1.40 * sp.hScale + 1.05;
    const hoverRig = new THREE.Group();
    hoverRig.position.y = hoverBaseY;

    const staff = buildCanonicalStaffModel(THREE, tracker, mats, sp.kind);
    staff.group.rotation.z = 0.14 * (idx === 1 ? 1 : idx === 2 ? -1 : 0.6);
    hoverRig.add(staff.group);

    const ringOuter = new THREE.Mesh(orbitOuterGeo, mats.gold);
    ringOuter.rotation.set(0.55, 0.25, 0.3);
    const ringInner = new THREE.Mesh(orbitInnerGeo, mats.icePrism);
    ringInner.rotation.set(-0.62, 0.4, -0.25);
    hoverRig.add(ringOuter, ringInner);

    let haloMat = null;
    let haloSp = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.haloCol,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      haloSp = new THREE.Sprite(haloMat);
      haloSp.position.y = 0.35;
      haloSp.scale.set(1.65, 2.25, 1);
      hoverRig.add(haloSp);
    }

    pg.add(hoverRig);
    root.add(pg);

    return {
      spec: sp,
      hoverRig,
      hoverBaseY,
      staff,
      ringOuter,
      ringInner,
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
        const spinGain = 1.0 + boost * 2.4;

        e.hoverRig.position.y = e.hoverBaseY + Math.sin(elapsed * 1.65 + e.phase) * 0.085 + boost * 0.22;
        e.staff.group.rotation.y = elapsed * 0.58 * spinGain + e.phase;
        if (e.staff.accentRing) {
          e.staff.accentRing.rotation.z = -elapsed * 0.95 * spinGain + e.phase;
        }
        e.ringOuter.rotation.z = elapsed * 0.62 * spinGain + e.phase;
        e.ringOuter.rotation.y = elapsed * 0.44;
        e.ringInner.rotation.x = -elapsed * 0.78 * spinGain;
        e.ringInner.rotation.z = elapsed * 0.52;

        if (e.staff.coreMat) {
          e.staff.coreMat.emissiveIntensity = 0.92 + nightF * 0.35 + boost * 1.15 + flash * 0.9;
        }
        if (e.haloMat && e.haloSp) {
          const breath = 0.86 + 0.14 * Math.sin(elapsed * 2.2 + e.phase);
          e.haloMat.opacity = Math.min(0.86, (0.34 + nightF * 0.14 + boost * 0.36) * breath);
          const hs = 1.60 + boost * 0.65;
          e.haloSp.scale.set(hs, hs * 1.38, 1);
        }
      }
    },
  };
}

/**
 * R5 ②：梦境决斗谱录鎏金铭镜台（H.createOrnateFramePainting, withPointLight: false + 接触阴影）
 */
function buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.75,
    d: 1.52,
    opacity: 0.46,
    y: 0.009,
    color: 0x0b1630,
    shape: 'rect',
  }));

  // 阶梯雪瓷底座与皇家蓝镶边
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.16, 0.98)), mats.porcelainMarble);
  plinthA.position.y = 0.08;
  plinthA.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.07, 0.84)), mats.royalBlue);
  plinthBlue.position.y = 0.195;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.12, 0.76)), mats.porcelainMarble);
  plinthB.position.y = 0.29;
  root.add(plinthA, plinthBlue, plinthB);

  // 左右雕花雪瓷柱与冰晶尖饰
  const pilGeo = tracker.geo(new THREE.CylinderGeometry(0.10, 0.13, 2.38, 8));
  const finGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  [-1.02, 1.02].forEach((px) => {
    const pil = new THREE.Mesh(pilGeo, mats.porcelainMarble);
    pil.position.set(px, 1.52, 0);
    pil.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.10, 0.24)), mats.gold);
    cap.position.set(px, 2.74, 0);
    const fin = new THREE.Mesh(finGeo, mats.icePrism);
    fin.scale.set(0.8, 1.65, 0.8);
    fin.position.set(px, 2.96, 0);
    root.add(pil, cap, fin);
  });

  // 背板与香槟金顶拱横梁
  const backPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 1.48, 0.10)), mats.midnightMetal);
  backPanel.position.set(0, 1.82, -0.02);
  const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.10, 0.22)), mats.porcelainMarble);
  topBeam.position.set(0, 2.72, 0);
  const goldArchTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.028, 8, 24, Math.PI)), mats.gold);
  goldArchTrim.position.set(0, 2.74, 0.04);
  root.add(backPanel, topBeam, goldArchTrim);

  // 核心资产：H.createOrnateFramePainting（严格 withPointLight: false！）
  const ornateMirror = H.createOrnateFramePainting(tracker, {
    width: 1.86,
    height: 1.38,
    frameWidth: 0.11,
    subject: 'starry',
    seed: 45,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  ornateMirror.position.set(0, 1.82, 0.045);

  const chronicleTex = createDuelChronicleTexture(THREE, tracker);
  let faceMat = null;
  if (chronicleTex) {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chronicleTex,
      emissiveMap: chronicleTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.32,
      roughness: 0.30,
      metalness: 0.12,
    }));
    const faceMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 1.06)), faceMat);
    faceMesh.position.z = 0.036;
    ornateMirror.add(faceMesh);
  }
  root.add(ornateMirror);

  // 前侧星瓷托台与悬浮冰晶录笔
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.08, 0.30)), mats.porcelainMarble);
  ledge.position.set(0, 1.02, 0.20);
  const ledgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.026, 0.32)), mats.gold);
  ledgeGold.position.set(0, 1.065, 0.20);
  const stylus = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.icePrism);
  stylus.scale.set(0.65, 2.0, 0.65);
  stylus.position.set(0.56, 1.24, 0.22);
  root.add(ledge, ledgeGold, stylus);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let auraMat = null;
  if (glowTex) {
    auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 1.92, 0.26);
    aura.scale.set(2.1, 1.55, 1);
    root.add(aura);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateMirror.update(elapsed, env);
      if (inspectPulse > 0) inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.28;
      if (faceMat) {
        faceMat.emissiveIntensity = 0.22 + nightBoost + inspectPulse * 0.62;
      }
      stylus.position.y = 1.24 + Math.sin(elapsed * 2.4) * 0.045 + inspectPulse * 0.12;
      stylus.rotation.y = elapsed * (1.1 + inspectPulse * 4.2);
      if (auraMat) {
        auraMat.opacity = Math.min(0.76, 0.18 + nightBoost * 0.28 + inspectPulse * 0.44);
      }
    },
  };
}

/**
 * R5 ③：星瓷观战茶案、伴生鼓凳、下午茶具（H.createTeaServiceSet）与魔导战术手札（H.createDetailedBookstack）
 */
function buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 桌底接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.08,
    d: 1.48,
    opacity: 0.46,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  // 雕花雪瓷柱脚 + 三爪香槟金弧足
  const legProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.07),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.095, 0.36),
    new THREE.Vector2(0.135, 0.44),
    new THREE.Vector2(0.088, 0.56),
    new THREE.Vector2(0.18, 0.68),
    new THREE.Vector2(0.005, 0.70),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(legProfile, 16)), mats.porcelainMarble);
  stem.castShadow = true;
  root.add(stem);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c * 0.10, 0.42, s * 0.10),
      new THREE.Vector3(c * 0.26, 0.22, s * 0.26),
      new THREE.Vector3(c * 0.40, 0.03, s * 0.40),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 12, 0.018, 6, false)), mats.gold);
    root.add(strut);
  }

  // 椭圆雪瓷桌面 + 皇家蓝与香槟金双层包边
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.72, 0.065, 28)), mats.porcelainMarble);
  tableTop.scale.set(1.18, 1.0, 0.82);
  tableTop.position.y = 0.725;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 8, 36)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.scale.set(1.18, 0.82, 1.0);
  rimGold.position.y = 0.745;

  const apronBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.68, 0.045, 24)), mats.royalBlue);
  apronBlue.scale.set(1.18, 1.0, 0.82);
  apronBlue.position.y = 0.685;
  root.add(tableTop, rimGold, apronBlue);

  const surfaceY = 0.758;

  // 桌左：贵族雪瓷下午茶具（H.createTeaServiceSet）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    cups: 2,
    includeStand: true,
    laceDoily: true,
    withSteam: true,
  });
  teaSet.position.set(-0.22, surfaceY, 0.02);
  teaSet.rotation.y = 0.18;
  root.add(teaSet);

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
  tacticsStack.position.set(0.32, surfaceY, -0.02);
  tacticsStack.rotation.y = -0.42;
  root.add(tacticsStack);

  // 寒晶镇纸与微光符印（交互响应主体）
  const weightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8eeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 0)), weightMat);
  paperweight.scale.set(0.95, 1.35, 0.95);
  paperweight.position.set(0.54, surfaceY + 0.085, 0.08);
  root.add(paperweight);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let noteGlintMat = null;
  let noteGlint = null;
  if (glowTex) {
    noteGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    noteGlint = new THREE.Sprite(noteGlintMat);
    noteGlint.position.set(0.50, surfaceY + 0.19, 0.08);
    noteGlint.scale.set(0.55, 0.55, 1);
    root.add(noteGlint);
  }

  // 旁侧雪瓷雕花观战鼓凳 + 皇家蓝绒垫 + 接触阴影
  const stool = new THREE.Group();
  stool.position.set(0.98, 0, 0.34);
  stool.add(H.createContactShadowDecal(tracker, {
    w: 0.78,
    d: 0.78,
    opacity: 0.42,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));
  const stoolProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.26, 0.20),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.20, 0.44),
    new THREE.Vector2(0.004, 0.45),
  ];
  const stoolBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stoolProfile, 14)), mats.porcelainMarble);
  const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.055, 16)), mats.royalBlue);
  cushion.position.y = 0.465;
  const stoolGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.012, 6, 20)), mats.gold);
  stoolGold.rotation.x = Math.PI * 0.5;
  stoolGold.position.y = 0.44;
  stool.add(stoolBody, cushion, stoolGold);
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
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.26;

      paperweight.position.y = surfaceY + 0.085 + lift * 0.14 + Math.sin(elapsed * 2.2) * 0.012;
      paperweight.rotation.y = elapsed * (0.95 + lift * 3.8);
      weightMat.emissiveIntensity = 0.58 + nightBoost + lift * 1.15;

      if (noteGlintMat && noteGlint) {
        noteGlintMat.opacity = Math.min(0.84, 0.22 + nightBoost * 0.32 + lift * 0.48);
        const sc = 0.52 + lift * 0.48 + 0.05 * Math.sin(elapsed * 3.0);
        noteGlint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * R5 ④：银蓝棱镜晶柱灯（H.createCarvedLanternPost, withLight: false + 顶悬折光冰晶 + 接触阴影）
 */
function buildPrismCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.15, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 8)), mats.porcelainMarble);
  plinth.position.y = 0.12;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.40, 0.07, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.16;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 8, 12)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.position.y = 0.24;
  root.add(plinth, plinthBlue, plinthGold);

  // 严禁新增 PointLight：withLight: false
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x243e72,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  const anchorY = 0.24 + height + 1.08;
  const rig = new THREE.Group();
  rig.position.y = anchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), crystalMat);
  crystal.scale.set(0.82, 1.56, 0.82);
  const orbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 24)), mats.gold);
  orbit.rotation.x = Math.PI * 0.36;
  rig.add(crystal, orbit);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let haloMat = null;
  let halo = null;
  if (glowTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.55, 1.55, 1);
    rig.add(halo);
  }
  root.add(rig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const nightF = (env && env.nightFactor !== undefined) ? env.nightFactor : 1;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.1 + idx * 1.4);

      rig.position.y = anchorY + Math.sin(elapsed * 2.1 + idx * 1.1) * 0.06;
      crystal.rotation.y = elapsed * 0.95 + idx;
      orbit.rotation.z = -elapsed * 0.82 + idx;
      orbit.rotation.y = elapsed * 0.56;
      crystalMat.emissiveIntensity = (0.72 + nightF * 0.55 + duskF * 0.25) * breath + flash * 1.2;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.86, (0.32 + nightF * 0.24 + duskF * 0.14) * breath);
        const hs = 1.45 + nightF * 0.28 + 0.10 * breath;
        halo.scale.set(hs, hs, 1);
      }
    },
  };
}

/**
 * R6：台边寒晶霜花盆簇（雪瓷八角矮盆 + H.createLayeredFoliageCluster frostBloom + 切面冰蕊 + 接触阴影）
 */
function buildFrostBloomPlanter(THREE, tracker, H, mats, { seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.45,
    d: 1.45,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const basin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.36, 0.26, 8)), mats.porcelainMarble);
  basin.position.y = 0.13;
  const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.022, 6, 16)), mats.gold);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.26;
  const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.40, 0.06, 8)), mats.royalBlue);
  band.position.y = 0.16;
  root.add(basin, rim, band);

  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 1.08,
    height: 0.68,
    depth: 1.02,
    layers: 7,
    seed: seed * 31 + 7,
    color: 0xeef8ff,
    swayAmp: 0.042,
    withShadow: false,
  });
  foliage.position.y = 0.24;
  root.add(foliage);

  // 3 枚从花丛中晶莹吐蕊的微光冰晶芽
  const budGeo = tracker.geo(new THREE.OctahedronGeometry(0.062, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const bud = new THREE.Mesh(budGeo, mats.icePrism);
    bud.scale.set(0.7, 1.75, 0.7);
    bud.position.set(Math.cos(a) * 0.18, 0.48 + (i % 2) * 0.08, Math.sin(a) * 0.18);
    bud.rotation.z = -Math.cos(a) * 0.22;
    root.add(bud);
  }

  return {
    group: root,
    update(elapsed, env) {
      foliage.update(elapsed, env);
    },
  };
}

/**
 * R6：皇家蓝金流苏短旗立杆（雪瓷柱础 + 银金立杆 + H.createDrapedFabricBanner + 接触阴影）
 */
function buildStandingRoyalBanner(THREE, tracker, H, mats, { phase = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.96,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.25, 0.16, 8)), mats.porcelainMarble);
  foot.position.y = 0.08;
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 2.55, 8)), mats.midnightMetal);
  pole.position.y = 1.38;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.gold);
  finial.scale.set(0.85, 1.5, 0.85);
  finial.position.y = 2.74;
  root.add(foot, pole, finial);

  const banner = H.createDrapedFabricBanner(tracker, {
    style: 'banner',
    width: 0.64,
    height: 1.52,
    primaryColor: '#1658eb',
    accentColor: '#e5c16b',
    emblem: 'crystal',
    pleats: 3,
    foldDepth: 0.055,
    swallowtail: true,
    fringe: true,
    withRod: true,
    anchor: 'top',
  });
  banner.position.set(0, 2.54, 0.055);
  root.add(banner);

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      banner.sway(elapsed + phase, 0.45 + wind * 1.35);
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

  // 严格统一色彩语言：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#e5c16b)
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.015,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    silverPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      roughness: 0.24,
      metalness: 0.52,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.20,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    royalBlueLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a4fd6,
      roughness: 0.26,
      metalness: 0.42,
    })),
    midnightMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2f59,
      roughness: 0.32,
      metalness: 0.76,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641b),
      emissiveIntensity: 0.12,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.70,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    iceCoreSoft: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.65,
      roughness: 0.14,
    })),
  };

  // ==========================================================================
  // 1. R5 ① 悬浮法杖陈列柱群（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）
  // ==========================================================================
  const staffTrio = buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats);
  group.add(staffTrio.group);

  // ==========================================================================
  // 2. R5 ② 梦境决斗谱录鎏金铭镜台（东后翼对称落位 x=+5.95, z=-3.75）
  // ==========================================================================
  const mirrorStand = buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats);
  mirrorStand.group.position.set(5.95, 0, -3.75);
  mirrorStand.group.rotation.y = -0.26;
  group.add(mirrorStand.group);

  // ==========================================================================
  // 3. R5 ③ 星瓷观战茶案与魔导战术手札（东前观战角 x=+7.25, z=+2.58）
  // ==========================================================================
  const teaTable = buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats);
  teaTable.group.position.set(7.25, 0, 2.58);
  teaTable.group.rotation.y = -0.34;
  group.add(teaTable.group);

  // ==========================================================================
  // 4. R5 ④ 4 盏银蓝棱镜晶柱灯（withLight: false，严格零新增 PointLight）
  // ==========================================================================
  const lanternSpecs = [
    { x: -11.4, z: -4.35, height: 3.15 },
    { x: 11.4,  z: -4.35, height: 3.15 },
    { x: -11.6, z: 3.75,  height: 2.95 },
    { x: 11.6,  z: 3.75,  height: 2.95 },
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
  // 5. R6 次级微细节：寒晶霜花盆簇、皇家蓝金流苏短旗、星霜地景散落与冰晶屑
  // ==========================================================================
  const planterCoords = [
    [-8.55, -4.55],
    [8.55,  -4.55],
    [-3.85, -4.75],
    [3.85,  -4.75],
    [-12.6, 3.35],
    [12.6,  3.35],
  ];
  const planters = planterCoords.map(([px, pz], idx) => {
    const pl = buildFrostBloomPlanter(THREE, tracker, H, mats, { seed: idx + 1 });
    pl.group.position.set(px, 0, pz);
    group.add(pl.group);
    return pl;
  });

  const bannerSpecs = [
    { x: -8.15, z: -4.25, ry: 0.32,  phase: 0.0 },
    { x: -3.85, z: -4.35, ry: 0.14,  phase: 1.5 },
    { x: 4.05,  z: -4.35, ry: -0.14, phase: 2.8 },
    { x: 7.85,  z: -4.25, ry: -0.32, phase: 4.1 },
  ];
  const royalBanners = bannerSpecs.map((bs) => {
    const b = buildStandingRoyalBanner(THREE, tracker, H, mats, { phase: bs.phase });
    b.group.position.set(bs.x, 0, bs.z);
    b.group.rotation.y = bs.ry;
    group.add(b.group);
    return b;
  });

  // 地面散落星霜雪堆、寒晶石屑与战术手札纸页（严格环绕外围与道具旁，绝不遮盖中央八芒霜星法阵）
  const scatters = [];
  const snowScatterSpecs = [
    { x: -10.8, z: -4.2, count: 10, radius: 1.45, scale: 0.68, seed: 311 },
    { x: 10.8,  z: -4.2, count: 10, radius: 1.45, scale: 0.68, seed: 317 },
    { x: -11.2, z: 3.6,  count: 10, radius: 1.50, scale: 0.72, seed: 331 },
    { x: 11.2,  z: 3.6,  count: 10, radius: 1.50, scale: 0.72, seed: 337 },
  ];
  for (let i = 0; i < snowScatterSpecs.length; i++) {
    const sp = snowScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      seed: sp.seed,
      color: 0xe6f4ff,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  const crystalPebbleSpecs = [
    { x: -6.1, z: -3.5, count: 14, radius: 2.1, scale: 0.72, seed: 401 },
    { x: 6.0,  z: -3.6, count: 12, radius: 1.9, scale: 0.70, seed: 419 },
  ];
  for (let i = 0; i < crystalPebbleSpecs.length; i++) {
    const cp = crystalPebbleSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'stones',
      count: cp.count,
      radius: cp.radius,
      scale: cp.scale,
      seed: cp.seed,
      color: 0xbfe8ff,
    });
    sc.position.set(cp.x, 0, cp.z);
    group.add(sc);
    scatters.push(sc);
  }

  const tacticalPapers = H.createGroundScatterCluster(tracker, {
    type: 'papers',
    count: 6,
    width: 1.85,
    depth: 1.25,
    scale: 0.88,
    color: 0x1658eb,
    seed: 509,
    y: 0.015,
  });
  tacticalPapers.position.set(6.75, 0, 2.05);
  group.add(tacticalPapers);
  scatters.push(tacticalPapers);

  // 单批次 InstancedMesh：外圈地面 48 枚微光冰晶碎屑与星霜片
  const FLECK_COUNT = isSoftware ? 24 : 48;
  const fleckGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.82,
    roughness: 0.14,
    metalness: 0.28,
  }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, FLECK_COUNT);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const fleckPalette = [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xe5c16b];
  let fSeed = 6151;
  const fRnd = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };
  for (let i = 0; i < FLECK_COUNT; i++) {
    const a = (i / FLECK_COUNT) * Math.PI * 2 + fRnd() * 0.2;
    const rad = 10.6 + fRnd() * 5.2;
    const sc = 0.55 + fRnd() * 0.95;
    tmpDummy.position.set(Math.cos(a) * rad, 0.025 + fRnd() * 0.04, Math.sin(a) * rad);
    tmpDummy.rotation.set(fRnd() * 0.6, fRnd() * Math.PI * 2, fRnd() * 0.6);
    tmpDummy.scale.set(sc * 1.1, sc * 0.42, sc * 0.85);
    tmpDummy.updateMatrix();
    fleckInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(fleckPalette[i % fleckPalette.length]);
    fleckInst.setColorAt(i, tmpCol);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  if (fleckInst.instanceColor) fleckInst.instanceColor.needsUpdate = true;
  group.add(fleckInst);

  // ==========================================================================
  // 6. R7 局部螺旋晶尘流光（法杖陈列柱群 + 铭镜台上空）
  // ==========================================================================
  const staffMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 56,
    width: 4.2,
    height: 3.4,
    depth: 2.2,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b, 0xbae6fd],
    size: 18,
    opacity: 0.68,
    speed: 0.28,
    seed: 811,
  });
  staffMotes.position.set(-5.85, 2.35, -3.75);
  group.add(staffMotes);

  const mirrorMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 22 : 44,
    width: 3.0,
    height: 2.8,
    depth: 1.8,
    colors: [0xeef6ff, 0x7dd3fc, 0xe5c16b],
    size: 16,
    opacity: 0.60,
    speed: 0.24,
    seed: 827,
  });
  mirrorMotes.position.set(5.95, 2.25, -3.65);
  group.add(mirrorMotes);

  // ==========================================================================
  // 7. R8 3 处原著感 [E] 微交互（严格在 walkBounds 内，距所有既有出口/交互 >= 3.14m）
  // ==========================================================================
  const staffLore = [
    '极北圣晶杖静静悬在双金环间，杖首冰棱清澈得像冬晨初雪。在梦里握起它时，魔力流转比平日轻快许多，仿佛连增幅后的余韵也柔和了半分。',
    '左侧的晦轮杖泛着沉静的暮金微光。纵使杖名带着日蚀的旧典，落到希尔维亚手中却只余澄澈安稳的魔力回路——不必惊涛骇浪，够护住身边人便好。',
    '右侧的冰晶演武杖还留着圣阿斯拉结界场上的细微霜痕。从最初笨拙凝出第一颗水球，到能在梦境里从容接下众人的剑与风，原来已经走了这么远。',
  ];

  const chronicleLore = [
    '鎏金镜面上浮着几行细碎星纹：贝阿特丽丝的火凤剑锋总爱抢先半拍，爱丽丝的疾风步会在第三息绕向身侧——梦里的切磋，倒把她们的小习惯记得一清二楚。',
    '镜框下角记着几句短短的批注：诺艾儿的星辉护壁最怕沉不住气，艾诺导师的六棱寒枪讲究澄明借力。比起硬碰硬，留一分余地反而看得更真切。',
    '星霜谱录末页留着半幅空白，像是在等下一次心血来潮的夜半演武。毕竟切磋归切磋，打完这一场，醒来还是得好好睡个懒觉。',
  ];

  const teaTableLore = [
    '雪瓷茶壶里的伯爵红茶还冒着细细热气，三层茶点架摆得一丝不苟。就算身在梦境决斗场，希尔维亚也绝不肯亏待中场歇脚的下午茶。',
    '摊开的魔导战术手札上画着魔战循环的拍点记号，旁夹一枚寒晶镇纸：“一阶盈溢顺手就好，非到紧要关头，不必次次拉满星霜极限——省些魔力，才算悠闲。”',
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
        const pulseCol = idx === 1 ? 0xe5c16b : idx === 2 ? 0x93c5fd : 0x7dd3fc;
        staffTrio.focusStaff(idx);
        sfx('crystal');
        pulse({ color: pulseCol, intensity: 3.6, x: -5.85, y: 2.4, z: -3.65 });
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
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 5.95, y: 2.0, z: -3.75 });
        msg(chronicleLore[chronicleIdx % chronicleLore.length], 4800);
        chronicleIdx++;
      },
    },
    {
      id: 'dream_tactical_tea_table',
      label: '观战茶案上的战术批注',
      prompt: '按 [E] 翻看观战茶案上的战术手札与红茶',
      x: 6.45,
      z: 1.65,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        teaTable.triggerInspect();
        sfx('paper');
        pulse({ color: 0xe5c16b, intensity: 3.0, x: 7.25, y: 1.25, z: 2.58 });
        msg(teaTableLore[teaIdx % teaTableLore.length], 4800);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面星霜引导符印
  const markerColors = [0x7dd3fc, 0xe5c16b, 0x93c5fd];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.62,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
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
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeEl, env);
    }

    fleckMat.emissiveIntensity = 0.65 + nightF * 0.35 + 0.16 * Math.sin(safeEl * 2.4) + flash * 0.9;
    staffMotes.update(safeDt, safeEl, env);
    mirrorMotes.update(safeDt, safeEl, env);

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeEl);
    }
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
