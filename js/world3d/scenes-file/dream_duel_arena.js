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
  camera: { height: 5.0, dist: 16.8, fov: 41, lookY: 3.35, minX: -9.5, maxX: 9.5 },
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

/** 3. 纯净雪瓷卡拉拉冰脉大理石纹理（512×512，纯自然矿物云纹与细腻冰脉，零竖条纹） */
function createFrostMarbleTexture(THREE, tracker) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  // 温润雪瓷冰白基底
  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0.0, '#f6faff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#e4effb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 柔和自然卡拉拉云雾石肌理（极淡柔雾过渡，绝无规则条栅）
  for (let i = 0; i < 18; i++) {
    const cx = rnd() * s;
    const cy = rnd() * s;
    const rad = 58 + rnd() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(196, 218, 244, 0.16)');
    g.addColorStop(1, 'rgba(236, 244, 252, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细腻斜向分叉卡拉拉冰蓝银灰与淡香槟金石脉
  for (let i = 0; i < 22; i++) {
    const isGold = i % 6 === 0;
    let x = rnd() * s;
    let y = rnd() * s * 0.35;
    const dir = rnd() > 0.5 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < s + 30) {
      y += 18 + rnd() * 26;
      x += dir * (8 + rnd() * 18) + (rnd() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.13)'
      : 'rgba(138, 170, 212, 0.14)';
    ctx.lineWidth = isGold ? 0.9 + rnd() * 1.1 : 1.0 + rnd() * 2.0;
    ctx.stroke();

    // 淡柔伴生次石脉
    ctx.strokeStyle = isGold
      ? 'rgba(244, 215, 142, 0.07)'
      : 'rgba(176, 202, 232, 0.09)';
    ctx.lineWidth = 4.2 + rnd() * 3.0;
    ctx.stroke();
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

        // 昼夜基底色调（均衡澄净深邃星海镜面，避免中心过曝死白）
        vec3 nightCore = vec3(0.22, 0.38, 0.62);
        vec3 nightMid  = vec3(0.09, 0.19, 0.40);
        vec3 nightEdge = vec3(0.05, 0.10, 0.25);

        vec3 duskCore  = vec3(0.46, 0.36, 0.50);
        vec3 duskMid   = vec3(0.22, 0.16, 0.34);
        vec3 duskEdge  = vec3(0.13, 0.09, 0.23);

        vec3 dawnCore  = vec3(0.56, 0.72, 0.88);
        vec3 dawnMid   = vec3(0.30, 0.48, 0.74);
        vec3 dawnEdge  = vec3(0.18, 0.34, 0.60);

        vec3 cCore = nightCore * uNightFactor + duskCore * uDuskFactor + dawnCore * uSunFactor;
        vec3 cMid  = nightMid  * uNightFactor + duskMid  * uDuskFactor + dawnMid  * uSunFactor;
        vec3 cEdge = nightEdge * uNightFactor + duskEdge * uDuskFactor + dawnEdge * uSunFactor;
        float wSum = max(0.001, uNightFactor + uDuskFactor + uSunFactor);
        cCore /= wSum; cMid /= wSum; cEdge /= wSum;

        // 冰瓷镜面基底径向融合
        vec3 col = mix(cCore, cMid, smoothstep(0.06, 0.56, normR));
        col = mix(col, cEdge, smoothstep(0.50, 0.96, normR));

        // 精细霜花几何冰裂纹理（三轴正弦干涉）
        float f1 = sin(localXZ.x * 1.45 + localXZ.y * 0.82);
        float f2 = sin(-localXZ.x * 0.82 + localXZ.y * 1.45);
        float f3 = sin((localXZ.x - localXZ.y) * 1.12 + 0.7);
        float frostLines = smoothstep(0.94, 0.995, abs(f1 * f2 * f3) + 0.18 * sin(distR * 2.2 - uFlowTime * 0.4));
        col += vec3(0.56, 0.82, 0.98) * frostLines * 0.14;

        // 镜面银河星屑倒影（随流逝时间柔和闪烁）
        vec2 starGrid = localXZ * 1.35 + vec2(uFlowTime * 0.08, -uFlowTime * 0.05);
        vec2 cell = floor(starGrid);
        vec2 sub = fract(starGrid) - 0.5;
        float rnd = hash21(cell);
        float starMask = step(0.84, rnd);
        float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 31.4);
        float starDot = exp(-dot(sub, sub) * 46.0) * starMask * twinkle;
        vec3 starTint = mix(vec3(0.64, 0.88, 1.0), vec3(0.96, 0.85, 0.58), fract(rnd * 13.7));
        col += starTint * starDot * (0.34 + 0.36 * uNightFactor + 0.24 * uDuskFactor);

        // 银河带状柔光倒影
        float milky = exp(-pow((centered.y * 1.35 - centered.x * 0.38 + sin(centered.x * 3.5 + uFlowTime * 0.14) * 0.14), 2.0) * 6.5);
        col += mix(vec3(0.24, 0.52, 0.86), vec3(0.86, 0.56, 0.50), uDuskFactor * 0.65) * milky * 0.16;

        // 双层反向慢旋魔法几何刻度法阵贴图（柔和清晰，绝不溢出死白）
        vec2 uvOuter = rot2(centered, uFlowTime * 0.045) * 0.5 + 0.5;
        vec2 uvInner = rot2(centered, -uFlowTime * 0.09) * 0.62 + 0.5;
        vec4 runeOut = texture2D(uRuneMap, clamp(uvOuter, 0.0, 1.0));
        vec4 runeIn  = texture2D(uRuneMap, clamp(uvInner, 0.0, 1.0));
        float innerMask = 1.0 - smoothstep(0.42, 0.54, normR);
        float runeBoost = 0.44 + uResonance * 0.34 + 0.08 * sin(uTime * 2.4 - normR * 9.0);
        col += runeOut.rgb * runeOut.a * runeBoost * 0.52;
        col += runeIn.rgb * runeIn.a * innerMask * (0.34 + uResonance * 0.28);

        // 擂台中央宿敌全息法阵镜面倒影（中心在 0.0, -0.6）
        float dCenter = length(localXZ - vec2(0.0, -0.6));
        float centerRing = smoothstep(0.16, 0.0, abs(dCenter - 2.35)) + smoothstep(0.11, 0.0, abs(dCenter - 1.42));
        float centerGlow = exp(-dCenter * dCenter * 0.22);
        col += uRivalColor * (centerGlow * 0.24 + centerRing * 0.42) * uRivalStrength;

        // 实时响应玩家坐标的冰青星光足迹波纹（env.playerX, env.playerZ）
        float dPlayer = length(localXZ - uPlayerPos);
        float pAura = exp(-dPlayer * dPlayer * 1.15) * (0.20 + uPlayerSpeed * 0.28);
        float r1 = fract(uTime * 0.85);
        float r2 = fract(uTime * 0.85 + 0.5);
        float wave1 = smoothstep(0.15, 0.0, abs(dPlayer - (0.35 + r1 * 2.1))) * (1.0 - r1);
        float wave2 = smoothstep(0.13, 0.0, abs(dPlayer - (0.35 + r2 * 2.1))) * (1.0 - r2);
        float speedGain = 0.45 + uPlayerSpeed * 0.72;
        col += vec3(0.42, 0.84, 0.96) * (pAura + (wave1 + wave2) * 0.38 * speedGain);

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
          col += mix(uPulseColor, vec3(0.96, 0.88, 0.65), 0.35) * (ringA * 0.72 + ringB * 0.52) * fade * sparkle;
        }

        // 「慢镜缩圈·星霜极限共振」全场激荡能量环纹
        if (uResonance > 0.01) {
          float pulseW = sin(normR * 28.0 - uTime * 5.2) * 0.5 + 0.5;
          float sharpRing = pow(pulseW, 5.0) * smoothstep(0.15, 0.95, normR);
          vec3 resCol = mix(vec3(0.36, 0.86, 0.98), vec3(0.96, 0.82, 0.48), clamp(uResonance - 1.0, 0.0, 1.0));
          col += resCol * sharpRing * 0.38 * min(uResonance, 1.6);
        }

        // 雨天星雨落点涟漪
        if (uRain > 0.04) {
          vec2 rg = localXZ * 0.85;
          vec2 rc = floor(rg);
          vec2 rf = fract(rg) - 0.5;
          float rr = hash21(rc + 7.1);
          float ph = fract(uTime * 1.35 + rr * 5.0);
          float rRing = smoothstep(0.045, 0.0, abs(length(rf) - ph * 0.44)) * (1.0 - ph);
          col += vec3(0.70, 0.88, 0.98) * rRing * uRain * 0.42;
        }

        // 擂台边缘冰霜发光倒角与香槟金结界外圈
        float rimGlow = smoothstep(0.86, 0.985, normR);
        float rimGold = smoothstep(0.955, 0.995, normR);
        col += vec3(0.30, 0.78, 0.96) * rimGlow * (0.34 + uResonance * 0.28);
        col += vec3(0.94, 0.80, 0.46) * rimGold * 0.52;

        // 闪电镜面映射
        col += vec3(0.68, 0.84, 0.96) * uFlash * 0.42;

        // 柔和高光压缩，彻底杜绝星雪地板中心溢出死白
        col = col / (vec3(1.0) + max(col - vec3(0.68), vec3(0.0)) * 0.95);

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

/** 3. 中央「记忆晶门」内部旋转星漩门幕着色器（NormalBlending 皇家蓝 -> 冰青 -> 淡金星漩，彻底杜绝纯白核爆） */
function createMemoryPortalMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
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

      float hashP(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.12);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 p = (vUv - vec2(0.5, 0.48)) * vec2(2.05, 2.15);
        float r = length(p);
        float a = atan(p.y, p.x + 1e-5);

        // 双螺旋星海星流（皇家蓝 -> 冰青 -> 香槟淡金层次分明）
        float armA = sin(a * 3.0 - log(r + 0.14) * 5.6 + uFlowTime * 1.15) * 0.5 + 0.5;
        float armB = cos(a * 5.0 + r * 7.2 - uFlowTime * 0.85) * 0.5 + 0.5;
        float vortex = smoothstep(0.18, 0.92, armA * 0.62 + armB * 0.38);
        float filament = pow(smoothstep(0.45, 0.98, armA * armB * 1.35), 1.6);

        // 细密微星尘闪烁点缀
        vec2 sg = floor(vUv * vec2(22.0, 36.0) + vec2(0.0, -uFlowTime * 0.25));
        vec2 sf = fract(vUv * vec2(22.0, 36.0) + vec2(0.0, -uFlowTime * 0.25)) - 0.5;
        float sr = hashP(sg);
        float starTw = 0.5 + 0.5 * sin(uTime * (2.5 + sr * 4.0) + sr * 31.4);
        float starPin = step(0.86, sr) * exp(-dot(sf, sf) * 42.0) * starTw;

        // 克制紧凑的中心星眼与边缘香槟金细光带
        float core = exp(-r * r * 14.0);
        float goldSwirl = smoothstep(0.52, 0.92, armB) * smoothstep(0.28, 0.86, r) * (1.0 - smoothstep(0.86, 1.04, r));
        float rim = smoothstep(0.68, 0.92, r) * (1.0 - smoothstep(0.92, 1.05, r));

        vec3 deepSapphire = vec3(0.05, 0.12, 0.34);
        vec3 royalBlue    = mix(vec3(0.09, 0.34, 0.88), vec3(0.32, 0.26, 0.68), uDuskFactor * 0.40);
        vec3 iceCyan      = mix(vec3(0.34, 0.76, 0.96), vec3(0.68, 0.56, 0.88), uDuskFactor * 0.35);
        vec3 paleGold     = vec3(0.90, 0.77, 0.45);

        vec3 col = mix(deepSapphire, royalBlue, smoothstep(0.12, 0.78, vortex));
        col = mix(col, iceCyan, filament * 0.68);
        col += paleGold * (goldSwirl * 0.42 + rim * 0.52);
        col += vec3(0.76, 0.90, 0.98) * core * (0.34 + uResonance * 0.14 + uFlash * 0.18);
        col += mix(iceCyan, paleGold, step(0.93, sr)) * starPin * 0.62;

        // 严控峰值色值在泛光阈值之下，彻底杜绝纯白核爆
        col = min(col, vec3(0.86, 0.91, 0.96));

        float edgeFade = 1.0 - smoothstep(0.86, 1.04, r);
        float alpha = clamp((0.38 + vortex * 0.16 + filament * 0.10 + rim * 0.14 + core * 0.12) * edgeFade, 0.0, 0.62);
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
    color: 0xf0d288,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.64,
  };
  if (metalNormal) {
    brassMatCfg.normalMap = metalNormal;
    brassMatCfg.normalScale = new THREE.Vector2(0.55, 0.55);
  }
  if (metalRough) brassMatCfg.roughnessMap = metalRough;
  const brassBeamMat = tracker.mat(new THREE.MeshStandardMaterial(brassMatCfg));

  const bandMatCfg = {
    color: primaryHex,
    map: trackTex,
    emissive: new THREE.Color(primaryHex),
    emissiveIntensity: 0.54,
    roughness: 0.26,
    metalness: 0.62,
    side: THREE.DoubleSide,
  };
  if (metalNormal) {
    bandMatCfg.normalMap = metalNormal;
    bandMatCfg.normalScale = new THREE.Vector2(0.45, 0.45);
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
    color: 0xf4d892,
    emissive: 0x8e6b24,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.64,
  };
  if (metalNormal) {
    goldCfg.normalMap = metalNormal;
    goldCfg.normalScale = new THREE.Vector2(0.55, 0.55);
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
  // 将拱壁挤出 UV 缩放至建筑尺度，使卡拉拉大理石脉络自然舒展
  const aUv = archExtrudeGeo.attributes.uv;
  if (aUv) {
    for (let i = 0; i < aUv.count; i++) {
      aUv.setXY(i, aUv.getX(i) * 0.24, aUv.getY(i) * 0.24);
    }
    aUv.needsUpdate = true;
  }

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

  // 冲天属性光柱（高 14 单位，待机态彻底隐藏，仅唤醒宿敌幻影时优雅升起）
  const pillarMat = createAttributePillarMaterial(THREE, tracker);
  pillarMat.uniforms.uIntensity.value = 0.0;
  const pillarMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.05, 2.05, 14.0, 28, 1, true)),
    pillarMat
  );
  pillarMesh.position.y = 7.0;
  pillarMesh.visible = false;
  root.add(pillarMesh);

  // 地面双层旋转投影全息星环（待机态轻柔贴地，不抢镜头）
  const baseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const baseRingOut = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.95, 2.15, 48)), baseRingMat);
  baseRingOut.rotation.x = -Math.PI * 0.5;
  baseRingOut.position.y = 0.03;
  const baseRingIn = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.18, 1.28, 36)), baseRingMat);
  baseRingIn.rotation.x = -Math.PI * 0.5;
  baseRingIn.position.y = 0.045;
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

  // 待机态贴地星霜法印（紧贴地面的休眠星阵，绝不浮在希尔维亚头顶后方穿模，激活后升起宿敌全息）
  const standbyGroup = new THREE.Group();
  const standbyMat = createHologramMaterial(THREE, tracker, { primary: 0x67e8f9, accent: 0xf5d07a, opacity: 0.42 });
  const standbyCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), standbyMat);
  standbyCore.position.y = 0.16;
  standbyCore.scale.set(0.85, 1.20, 0.85);
  const standbyOrbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.022, 8, 40)), standbyMat);
  standbyOrbit.position.y = 0.06;
  standbyOrbit.rotation.x = Math.PI * 0.5;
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
      pillarMesh.visible = true;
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
      const isActive = activeIndex >= 0;
      pillarMesh.visible = isActive;
      pillarMat.uniforms.uIntensity.value = isActive ? (0.34 + switchFlash * 0.36 + resonanceLevel * 0.12) : 0.0;

      baseRingOut.rotation.z = flowTime * 0.35;
      baseRingIn.rotation.z = -flowTime * 0.58;
      baseRingMat.opacity = (isActive ? 0.58 : 0.24) + switchFlash * 0.24;

      // 扫描重塑光环升腾
      if (revealProg < 0.99) {
        scanRing.visible = true;
        scanRing.position.y = revealProg * 3.85;
        scanRingMat.opacity = Math.sin(revealProg * Math.PI) * 0.92;
        scanRing.scale.setScalar(1.0 + (1.0 - revealProg) * 0.35);
      } else {
        scanRing.visible = false;
      }

      if (!isActive) {
        standbyMat.uniforms.uTime.value = elapsed;
        standbyCore.rotation.y = flowTime * 0.65;
        standbyCore.position.y = 0.16 + Math.sin(elapsed * 2.1) * 0.03;
        standbyOrbit.rotation.z = -flowTime * 0.72;
        standbyOrbit.position.y = 0.06;
        holoLight.intensity = 0.72 + Math.sin(elapsed * 2.4) * 0.16;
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

        holoLight.intensity = 2.2 + switchFlash * 2.8 + resonanceLevel * 0.65;
      }
    },
  };
}

/** 构建 6 道主电弧 + 6 道副分支的 3D 动态冰蓝雷电弧系统（共振与暴风雨触发） */
function buildDynamicLightningSystem(THREE, tracker) {
  const group = new THREE.Group();
  const mainSegs = 16;
  const branchSegs = 8;

  // 6 组环绕擂台的立体起止锚点（精准连结哥特柱廊尖顶、记忆晶门霜星王冠与外翼）
  const spans = [
    { a: new THREE.Vector3(-17.8, 7.6, -6.2), b: new THREE.Vector3(-9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(-9.6, 8.2, -14.8), b: new THREE.Vector3(0.0, 8.6, -5.5) },
    { a: new THREE.Vector3(0.0, 8.6, -5.5),   b: new THREE.Vector3(9.6, 8.2, -14.8) },
    { a: new THREE.Vector3(9.6, 8.2, -14.8),  b: new THREE.Vector3(17.8, 7.6, -6.2) },
    { a: new THREE.Vector3(-12.2, 0.4, 4.2),  b: new THREE.Vector3(-4.5, 6.4, -3.8) },
    { a: new THREE.Vector3(12.2, 0.4, 4.2),   b: new THREE.Vector3(4.5, 6.4, -3.8) },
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
    color: 0xf6daa0,
    emissive: 0x947028,
    emissiveIntensity: 0.40,
    roughness: 0.28,
    metalness: 0.62,
  }, {
    normalMap: metalNorm,
    normalScale: 0.48,
    roughnessMap: metalRough,
  })));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xebd08c,
    emissive: 0x826020,
    emissiveIntensity: 0.34,
    roughness: 0.30,
    metalness: 0.64,
  }, {
    normalMap: metalNorm,
    normalScale: 0.56,
    roughnessMap: metalRough,
  })));
  const iceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial(pbrParams({
    color: 0xbbe8ff,
    emissive: 0x1d7ed8,
    emissiveIntensity: 0.54,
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
    { y: -7.5,  r: 86, seed: 1.1, spin: 0.042, op: 0.64 },
    { y: -13.5, r: 108, seed: 2.7, spin: -0.028, op: 0.52 },
    { y: 19.5,  r: 96, seed: 4.3, spin: 0.022, op: 0.22 },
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

  // 镶金魔法阵大理石立体嵌条（同心香槟金魔法圆环，平贴星雪镜面无水洼遮挡）
  [6.35, 11.45, 16.55].forEach((rInlay, idx) => {
    const goldInlayRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rInlay, idx === 2 ? 0.072 : 0.040, 12, 96)),
      champagneMat
    );
    goldInlayRing.rotation.x = Math.PI * 0.5;
    goldInlayRing.position.y = 0.012;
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
  // 3. 3 道高穹巨型黄铜星象浑天仪环 + 左右两座悬浮副浑天仪（全环最低点 >= 10.78m，严守凌驾柱廊檐口之上）
  // ==========================================================================
  const orbitRingConfigs = [
    {
      radius: 30.8,
      baseY: 14.2,
      tubeWidth: 0.78,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x67e8f9,
      trackTex: goldTrackTex,
      nodeCount: 18,
      tiltX: THREE.MathUtils.degToRad(6.0),
      tiltZ: THREE.MathUtils.degToRad(2.2),
      spinSpeed: 0.12,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 28.8,
      baseY: 15.0,
      tubeWidth: 0.64,
      primaryHex: 0x67e8f9,
      secondaryHex: 0xf5d07a,
      trackTex: cyanTrackTex,
      nodeCount: 16,
      tiltX: THREE.MathUtils.degToRad(-5.8),
      tiltZ: THREE.MathUtils.degToRad(-2.6),
      spinSpeed: -0.17,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
    {
      radius: 27.2,
      baseY: 16.0,
      tubeWidth: 0.56,
      primaryHex: 0xf5d07a,
      secondaryHex: 0x93c5fd,
      trackTex: goldTrackTex,
      nodeCount: 14,
      tiltX: THREE.MathUtils.degToRad(7.2),
      tiltZ: THREE.MathUtils.degToRad(2.4),
      spinSpeed: 0.22,
      metalNormal: metalNorm,
      metalRough: metalRough,
    },
  ];
  const orbitalRings = orbitRingConfigs.map((cfg) => {
    const rObj = buildOrbitalRing(THREE, tracker, cfg);
    rObj.baseY = cfg.baseY;
    rObj.pivot.position.set(0, cfg.baseY, -1.2);
    group.add(rObj.pivot);
    return rObj;
  });

  // 左右两翼悬浮黄铜星象副浑天仪（对称构图，外拓避开柱廊与浮柱）
  const satelliteArmillaries = [
    { x: -23.6, y: 12.6, z: -14.8, scale: 1.08, dir: 1 },
    { x: 23.6,  y: 12.6, z: -14.8, scale: 1.08, dir: -1 },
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
  // 4b. 外圈凌空 8 根切面星霜浮柱（外拓至 R = 27.0 且精准错开哥特柱廊尖塔，彻底移除 1px 线框连弧）
  // ==========================================================================
  const pillarAnglesDeg = [-162.5, -136.5, -110.5, -96.5, -83.5, -69.5, -43.5, -17.5];
  const pillars = pillarAnglesDeg.map((deg, idx) => {
    const rad = THREE.MathUtils.degToRad(deg);
    const dist = 27.0;
    const h = 5.4 + (idx % 3) * 1.05 + (idx === 3 || idx === 4 ? 1.25 : 0);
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

  // ==========================================================================
  // 5. 正后方宏伟「记忆晶门」（x: 0, z: -5.5，拱顶 y ≈ 8.02、霜星王冠 y ≈ 8.60，1080p 完整取景留空）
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
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.72, 0.26),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.50, 0.60),
  ];
  const gateBaseGeo = tracker.geo(new THREE.LatheGeometry(gateBasePts, 16));
  const gateCapPts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.58, 0.16),
    new THREE.Vector2(0.70, 0.32),
    new THREE.Vector2(0.72, 0.44),
  ];
  const gateCapGeo = tracker.geo(new THREE.LatheGeometry(gateCapPts, 16));
  [-2.20, 2.20].forEach((px) => {
    const colBase = new THREE.Mesh(gateBaseGeo, marbleMat);
    colBase.position.set(px, 0.48, 0);
    const colBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 16)), royalBlueMarbleMat);
    colBlueBand.position.set(px, 0.76, 0);
    const colShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.42, 4.30, 16)), marbleMat);
    colShaft.position.set(px, 3.17, 0);
    // 四周纤细半圆附柱组成圣殿哥特簇柱
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2;
      const subCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.145, 4.30, 12)), marbleMat);
      subCol.position.set(px + Math.cos(ca) * 0.35, 3.17, Math.sin(ca) * 0.35);
      memoryGate.add(subCol);
    }
    const midBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.50, 0.050, 10, 28)), champagneMat);
    midBand.rotation.x = Math.PI * 0.5;
    midBand.position.set(px, 3.18, 0);
    const colCap = new THREE.Mesh(gateCapGeo, marbleMat);
    colCap.position.set(px, 5.24, 0);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.16, 0.98)), champagneMat);
    colGold.position.set(px, 5.68, 0);
    memoryGate.add(colBase, colBlueBand, colShaft, midBand, colCap, colGold);

    // 侧翼护卫冰晶集群（x ≈ ±3.26, z = -5.25 世界坐标）
    const wingCrystal = H.createCrystalCluster(tracker, { scale: 1.18, color: 0x93c5fd, emissive: 0x0ea5e9 });
    wingCrystal.group.position.set(px * 1.48, 0.35, 0.25);
    wingCrystal.group.rotation.z = px < 0 ? 0.18 : -0.18;
    memoryGate.add(wingCrystal.group);
  });

  // 双重尖拱圆弧（精确三角函数解：左右从 ±2.20 柱顶严丝合缝交汇于 (0, 8.025) 尖顶 + 雕花锁石）
  const springY = 5.25;
  const archOffset = 0.65;
  const archR = 2.85;
  const archArc = Math.acos(THREE.MathUtils.clamp(archOffset / archR, -1, 1));
  const archOuterL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.26, 12, 36, archArc)), marbleMat);
  archOuterL.position.set(archOffset, springY, 0);
  archOuterL.rotation.z = Math.PI - archArc;
  const archOuterR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR, 0.26, 12, 36, archArc)), marbleMat);
  archOuterR.position.set(-archOffset, springY, 0);
  archOuterR.rotation.z = 0.0;
  // 皇家蓝外拱肋 + 内层尖拱冰晶光肋 + 同源尖拱香槟金内肋（严丝合缝无穿插）
  const blueArchL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR + 0.18, 0.075, 10, 32, archArc)), royalBlueMarbleMat);
  blueArchL.position.set(archOffset, springY, 0.10);
  blueArchL.rotation.z = Math.PI - archArc;
  const blueArchR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(archR + 0.18, 0.075, 10, 32, archArc)), royalBlueMarbleMat);
  blueArchR.position.set(-archOffset, springY, 0.10);
  blueArchR.rotation.z = 0.0;
  const innerR = 2.58;
  const innerArc = Math.acos(THREE.MathUtils.clamp(archOffset / innerR, -1, 1));
  const archIceL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.085, 10, 32, innerArc)), iceGlassMat);
  archIceL.position.set(archOffset, springY, 0.15);
  archIceL.rotation.z = Math.PI - innerArc;
  const archIceR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(innerR, 0.085, 10, 32, innerArc)), iceGlassMat);
  archIceR.position.set(-archOffset, springY, 0.15);
  archIceR.rotation.z = 0.0;
  const goldR = 2.44;
  const goldArc = Math.acos(THREE.MathUtils.clamp(archOffset / goldR, -1, 1));
  const archGoldL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(goldR, 0.052, 10, 32, goldArc)), champagneMat);
  archGoldL.position.set(archOffset, springY, 0.20);
  archGoldL.rotation.z = Math.PI - goldArc;
  const archGoldR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(goldR, 0.052, 10, 32, goldArc)), champagneMat);
  archGoldR.position.set(-archOffset, springY, 0.20);
  archGoldR.rotation.z = 0.0;
  const gateKeystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.20, 0.56, 8)), marbleMat);
  gateKeystone.position.set(0, 8.02, 0.06);
  memoryGate.add(archOuterL, archOuterR, blueArchL, blueArchR, archIceL, archIceR, archGoldL, archGoldR, gateKeystone);

  // 顶部宏伟「霜星王冠」（落位 y = 8.60，尖端 y ≈ 9.56，1080p 顶部留有充裕星海天穹余白）
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 8.60, 0.10);
  memoryGate.add(crownGroup);
  const crownGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceGlassMat);
  crownGem.scale.set(0.80, 1.48, 0.80);
  const crownHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.032, 10, 32)), champagneMat);
  crownGroup.add(crownGem, crownHalo);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.082, i % 2 === 0 ? 0.86 : 0.54, 4)), champagneMat);
    ray.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    crownGroup.add(ray);
  }

  // 记忆晶门内部旋转星漩门幕 Shader（严丝合缝贴合尖拱内廓，柔和 NormalBlending 绝不过曝）
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-1.86, 0.48);
  portalShape.lineTo(-1.86, 5.25);
  portalShape.quadraticCurveTo(-1.74, 7.12, 0, 7.82);
  portalShape.quadraticCurveTo(1.74, 7.12, 1.86, 5.25);
  portalShape.lineTo(1.86, 0.48);
  portalShape.closePath();
  const portalGeo = tracker.geo(new THREE.ShapeGeometry(portalShape, 24));
  // 归一化 ShapeGeometry 的 UV 至 [0, 1]
  const pPos = portalGeo.attributes.position;
  const pUv = portalGeo.attributes.uv;
  for (let i = 0; i < pPos.count; i++) {
    pUv.setXY(i, (pPos.getX(i) + 1.86) / 3.72, (pPos.getY(i) - 0.48) / 7.34);
  }
  pUv.needsUpdate = true;
  const memoryPortalMat = createMemoryPortalMaterial(THREE, tracker);
  const memoryPortalMesh = new THREE.Mesh(portalGeo, memoryPortalMat);
  memoryPortalMesh.position.z = -0.05;
  memoryGate.add(memoryPortalMesh);

  // 记忆晶门轻柔圣光点光源（总 5 盏中的第 3 盏）+ 极柔月华轻纱光束（绝不冲白门幕）
  const gateLight = new THREE.PointLight(0x7dd3fc, 1.45, 14, 1.6);
  gateLight.position.set(0, 4.2, 1.2);
  memoryGate.add(gateLight);

  const gateShaft = H.createVolumetricShaft(tracker, {
    topR: 1.1,
    botR: 2.6,
    height: 11.5,
    color: 0x60a5fa,
    opacity: 0.048,
  });
  gateShaft.mesh.position.set(0, 4.6, 0.9);
  gateShaft.mesh.rotation.set(0.22, 0, 0);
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

  // --- 7a. 创意亮点①：宿敌幻影投影台 (法坛 x: -3.2, z: 0.9；32段雪瓷柱台 + 皇家蓝镶槽 + 鎏金弯爪 + 多瓣星晶核) ---
  const rivalHologram = buildRivalHologramSet(THREE, tracker, worldTex);
  group.add(rivalHologram.group);

  const projectorAltar = new THREE.Group();
  projectorAltar.position.set(-3.2, 0, 0.9);

  const altarProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.82, 0.10),
    new THREE.Vector2(0.72, 0.18),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.36, 0.38),
    new THREE.Vector2(0.27, 0.54),
    new THREE.Vector2(0.25, 0.84),
    new THREE.Vector2(0.32, 0.98),
    new THREE.Vector2(0.50, 1.12),
    new THREE.Vector2(0.60, 1.22),
    new THREE.Vector2(0.52, 1.26),
    new THREE.Vector2(0.005, 1.18),
  ];
  const altarPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(altarProfile, 32)), marbleMat);
  altarPedestal.castShadow = true;
  altarPedestal.receiveShadow = true;
  projectorAltar.add(altarPedestal);

  // 8 道细腻雪瓷竖棱 + 4 道皇家蓝镶槽 + 3 道香槟金车削箍环
  const altarFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.56, 8));
  const altarChannelGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.52, 0.055));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(altarFluteGeo, marbleMat);
    rib.position.set(Math.cos(a) * 0.268, 0.70, Math.sin(a) * 0.268);
    projectorAltar.add(rib);
    if (i % 2 === 0) {
      const ch = new THREE.Mesh(altarChannelGeo, royalBlueMarbleMat);
      ch.position.set(Math.cos(a + Math.PI / 8) * 0.255, 0.70, Math.sin(a + Math.PI / 8) * 0.255);
      ch.rotation.y = -(a + Math.PI / 8);
      projectorAltar.add(ch);
    }
  }
  const altarBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.73, 0.77, 0.09, 32)), royalBlueMarbleMat);
  altarBlueBand.position.y = 0.14;
  const altarGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.024, 10, 32)), champagneMat);
  altarGoldBase.rotation.x = Math.PI * 0.5;
  altarGoldBase.position.y = 0.28;
  const altarGoldNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 10, 32)), champagneMat);
  altarGoldNeck.rotation.x = Math.PI * 0.5;
  altarGoldNeck.position.y = 0.98;
  const altarTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.032, 12, 36)), champagneMat);
  altarTrayRim.rotation.x = Math.PI * 0.5;
  altarTrayRim.position.y = 1.23;
  const altarWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.40, 0.04, 32)), royalBlueMarbleMat);
  altarWell.position.y = 1.21;
  projectorAltar.add(altarBlueBand, altarGoldBase, altarGoldNeck, altarTrayRim, altarWell);

  // 4 支优雅弧形香槟金托爪（TubeGeometry）承托悬浮多面星晶核
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.44, 1.18, sa * 0.44),
      new THREE.Vector3(ca * 0.52, 1.38, sa * 0.52),
      new THREE.Vector3(ca * 0.42, 1.58, sa * 0.42),
      new THREE.Vector3(ca * 0.30, 1.68, sa * 0.30),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 16, 0.022, 10, false)), champagneMat);
    projectorAltar.add(claw);
  }

  // 多瓣切面星晶核心组（altarGem）+ 精细鎏金游标星环（altarDial）
  const altarGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const altarGem = new THREE.Group();
  altarGem.position.y = 1.66;
  const altarCoreSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.28),
    new THREE.Vector2(0.145, -0.04),
    new THREE.Vector2(0.125, 0.12),
    new THREE.Vector2(0.004, 0.34),
  ], 6)), altarGemMat);
  altarGem.add(altarCoreSpire);
  const altarSubShardGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.14),
    new THREE.Vector2(0.055, -0.01),
    new THREE.Vector2(0.045, 0.06),
    new THREE.Vector2(0.003, 0.18),
  ], 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sub = new THREE.Mesh(altarSubShardGeo, i % 2 === 0 ? altarGemMat : iceGlassMat);
    sub.position.set(Math.cos(a) * 0.19, -0.04 + (i % 2) * 0.07, Math.sin(a) * 0.19);
    sub.rotation.set(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35);
    altarGem.add(sub);
  }
  const altarDial = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.024, 10, 36)), champagneMat);
  altarDial.rotation.x = Math.PI * 0.5;
  altarDial.position.y = 1.58;
  projectorAltar.add(altarGem, altarDial);
  group.add(projectorAltar);
  addInteractiveMarker(-3.2, 0.9, 0x67e8f9);

  // 左侧柔光点光源（总 5 盏中的第 4 盏）
  const leftAltarLight = new THREE.PointLight(0x7dd3fc, 1.55, 12, 1.7);
  leftAltarLight.position.set(-3.2, 2.2, 1.1);
  group.add(leftAltarLight);

  // --- 7b. 创意亮点②：慢镜缩圈·星霜极限共振中枢晶柱 (x: 3.4, z: 0.9；32段雪瓷柱台 + 皇家蓝镶槽 + 鎏金弯爪 + 多瓣星晶陀螺核) ---
  const resonancePylon = new THREE.Group();
  resonancePylon.position.set(3.4, 0, 0.9);

  const pylonProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(0.83, 0.11),
    new THREE.Vector2(0.70, 0.21),
    new THREE.Vector2(0.52, 0.32),
    new THREE.Vector2(0.32, 0.44),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.42, 1.20),
    new THREE.Vector2(0.54, 1.32),
    new THREE.Vector2(0.46, 1.36),
    new THREE.Vector2(0.005, 1.28),
  ];
  const pyPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pylonProfile, 32)), marbleMat);
  pyPedestal.castShadow = true;
  pyPedestal.receiveShadow = true;
  resonancePylon.add(pyPedestal);

  const pyFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.024, 0.68, 8));
  const pyChannelGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.64, 0.052));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(pyFluteGeo, marbleMat);
    rib.position.set(Math.cos(a) * 0.268, 0.80, Math.sin(a) * 0.268);
    resonancePylon.add(rib);
    if (i % 2 === 0) {
      const ch = new THREE.Mesh(pyChannelGeo, royalBlueMarbleMat);
      ch.position.set(Math.cos(a + Math.PI / 8) * 0.256, 0.80, Math.sin(a + Math.PI / 8) * 0.256);
      ch.rotation.y = -(a + Math.PI / 8);
      resonancePylon.add(ch);
    }
  }
  const pyBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.71, 0.76, 0.09, 32)), royalBlueMarbleMat);
  pyBlueBand.position.y = 0.16;
  const pyGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.53, 0.025, 10, 32)), champagneMat);
  pyGoldBase.rotation.x = Math.PI * 0.5;
  pyGoldBase.position.y = 0.32;
  const pyGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.022, 10, 32)), champagneMat);
  pyGoldWaist.rotation.x = Math.PI * 0.5;
  pyGoldWaist.position.y = 1.04;
  const pyGoldCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.52, 0.030, 12, 36)), champagneMat);
  pyGoldCrown.rotation.x = Math.PI * 0.5;
  pyGoldCrown.position.y = 1.33;
  const pyWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.36, 0.04, 32)), royalBlueMarbleMat);
  pyWell.position.y = 1.31;
  resonancePylon.add(pyBlueBand, pyGoldBase, pyGoldWaist, pyGoldCrown, pyWell);

  // 4 支高扬弧形香槟金共振星爪（TubeGeometry）环抱陀螺晶核
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.42, 1.30, sa * 0.42),
      new THREE.Vector3(ca * 0.62, 1.56, sa * 0.62),
      new THREE.Vector3(ca * 0.64, 1.82, sa * 0.64),
      new THREE.Vector3(ca * 0.50, 1.98, sa * 0.50),
    ]);
    const claw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 18, 0.024, 10, false)), champagneMat);
    resonancePylon.add(claw);
  }

  // 多瓣切面星晶核心组（pyCore）+ 双轴精密陀螺星环（pyGyroA / pyGyroB）
  const pyCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff6dc,
    emissive: 0xf5d07a,
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
  }));
  const pyCore = new THREE.Group();
  pyCore.position.y = 1.92;
  const pyCenterSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.34),
    new THREE.Vector2(0.165, -0.05),
    new THREE.Vector2(0.145, 0.14),
    new THREE.Vector2(0.004, 0.38),
  ], 6)), pyCoreMat);
  pyCore.add(pyCenterSpire);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const shard = new THREE.Mesh(altarSubShardGeo, i % 2 === 0 ? pyCoreMat : iceGlassMat);
    shard.position.set(Math.cos(a) * 0.20, (i % 2 === 0 ? 0.04 : -0.05), Math.sin(a) * 0.20);
    shard.rotation.set(Math.sin(a) * 0.42, a, -Math.cos(a) * 0.42);
    pyCore.add(shard);
  }
  const pyGyroA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.032, 12, 40)), champagneMat);
  pyGyroA.position.y = 1.92;
  const pyGyroB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.024, 10, 36)), tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9be7ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.24,
    clearcoat: 1.0,
  })));
  pyGyroB.position.y = 1.92;
  resonancePylon.add(pyCore, pyGyroA, pyGyroB);
  group.add(resonancePylon);
  addInteractiveMarker(3.4, 0.9, 0xf5d07a);

  // 右侧共振中枢点光源（总 5 盏中的第 5 盏，也是最后一盏点光源）
  const resonanceLight = new THREE.PointLight(0xf5d07a, 1.7, 15, 1.5);
  resonanceLight.position.set(3.4, 2.4, 1.1);
  group.add(resonanceLight);

  // 6 道主 + 6 道副实时动态 3D 冰蓝雷电弧系统
  const lightningSystem = buildDynamicLightningSystem(THREE, tracker);
  group.add(lightningSystem.group);

  // --- 7c. 微交互③：星轨时流仪 (x: 9.2, z: -0.9；28段车削雕花黄铜底座柱台 + 双弯摇篮臂 + 镂空星象指针) ---
  const chronoStand = new THREE.Group();
  chronoStand.position.set(9.2, 0, -0.9);

  // 28 段雪瓷阶梯基座 + 皇家蓝镶带
  const chBaseProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.82, 0.0),
    new THREE.Vector2(0.80, 0.09),
    new THREE.Vector2(0.68, 0.18),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.44, 0.36),
    new THREE.Vector2(0.005, 0.38),
  ];
  const chBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(chBaseProfile, 28)), marbleMat);
  chBase.castShadow = true;
  chBase.receiveShadow = true;
  const chBaseBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.69, 0.74, 0.08, 28)), royalBlueMarbleMat);
  chBaseBlue.position.y = 0.14;
  const chBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.022, 10, 28)), champagneMat);
  chBaseGold.rotation.x = Math.PI * 0.5;
  chBaseGold.position.y = 0.28;

  // 28 段经典宝瓶形车削黄铜仪柱
  const chColProfile = [
    new THREE.Vector2(0.005, 0.36),
    new THREE.Vector2(0.36, 0.36),
    new THREE.Vector2(0.26, 0.48),
    new THREE.Vector2(0.18, 0.60),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.16, 0.90),
    new THREE.Vector2(0.22, 1.04),
    new THREE.Vector2(0.30, 1.14),
    new THREE.Vector2(0.18, 1.20),
    new THREE.Vector2(0.005, 1.22),
  ];
  const chCol = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(chColProfile, 28)), brassMat);
  chCol.castShadow = true;
  const chWaistBlue = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.024, 10, 28)), royalBlueMarbleMat);
  chWaistBlue.rotation.x = Math.PI * 0.5;
  chWaistBlue.position.y = 0.74;
  const chCapGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.022, 10, 28)), champagneMat);
  chCapGold.rotation.x = Math.PI * 0.5;
  chCapGold.position.y = 1.14;
  chronoStand.add(chBase, chBaseBlue, chBaseGold, chCol, chWaistBlue, chCapGold);

  // 左右双弯雕花黄铜摇篮支臂（TubeGeometry 托举倾斜浑天罗马星盘两侧耳轴）
  for (const sgn of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.16, 1.08, 0.0),
      new THREE.Vector3(sgn * 0.58, 1.12, 0.02),
      new THREE.Vector3(sgn * 0.84, 1.38, 0.01),
      new THREE.Vector3(sgn * 0.82, 1.72, 0.0),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 20, 0.032, 10, false)), brassMat);
    const trunnion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 14)), champagneMat);
    trunnion.rotation.z = Math.PI * 0.5;
    trunnion.position.set(sgn * 0.82, 1.72, 0.0);
    chronoStand.add(arm, trunnion);
  }

  // 倾斜罗马星盘表盘 + 双重黄铜表圈 + 雕花背壳 + 顶冠吊环
  const chDial = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.72, 36)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: chronoTex, emissiveMap: chronoTex, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.28, side: THREE.DoubleSide,
    }))
  );
  chDial.position.y = 1.72;
  chDial.rotation.x = -0.35;
  const chBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.74, 0.72, 0.04, 36)), brassMat);
  chBack.position.set(0, 1.72, -0.025);
  chBack.rotation.x = Math.PI * 0.5 - 0.35;
  const chRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.056, 12, 40)), champagneMat);
  chRim.position.copy(chDial.position);
  chRim.rotation.copy(chDial.rotation);
  const chInnerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.020, 10, 36)), brassMat);
  chInnerRim.position.set(0, 1.72, 0.022);
  chInnerRim.rotation.copy(chDial.rotation);
  const chTopCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 8, 24)), champagneMat);
  chTopCrown.position.set(0, 1.72 + Math.cos(-0.35) * 0.88, Math.sin(-0.35) * 0.88);
  chTopCrown.rotation.x = -0.35;

  // 镂空星象天体仪指针组（chHand：锥尖金针 + 镂空星月圆环 + 冰青流光中脊 + 平衡尾翼 + 中心晶枢）
  const chHand = new THREE.Group();
  chHand.position.set(0, 1.72, 0.055);
  chHand.rotation.x = -0.35;
  const handSpear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.42, 4)), champagneMat);
  handSpear.position.y = 0.36;
  const handGlowSpine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.014, 0.36, 0.018)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }))
  );
  handGlowSpine.position.set(0, 0.28, 0.012);
  const handPiercedLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 8, 20)), champagneMat);
  handPiercedLoop.position.y = 0.22;
  const handCrossbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.018, 0.016)), champagneMat);
  handCrossbar.position.y = 0.14;
  const handTail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.22, 4)), brassMat);
  handTail.rotation.z = Math.PI;
  handTail.position.y = -0.14;
  const handHub = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.058, 0)), iceGlassMat);
  handHub.position.z = 0.014;
  chHand.add(handSpear, handGlowSpine, handPiercedLoop, handCrossbar, handTail, handHub);

  chronoStand.add(chDial, chBack, chRim, chInnerRim, chTopCrown, chHand);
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
  // 8. 两翼通透微光冰晶（100 枚半透物理折光 InstancedMesh，严格避开前机位锥区 z > 4.5 与中央门轴 |x| < 4.5）
  // ==========================================================================
  const SHARD_COUNT = 100;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.36,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardMeta = [];
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const shardPalette = [0xe0f2fe, 0x7dd3fc, 0x93c5fd, 0xf4d78e, 0xeef6ff];

  let sRnd = 9421;
  const rand = () => { sRnd = (sRnd * 16807) % 2147483647; return (sRnd - 1) / 2147483646; };

  for (let i = 0; i < SHARD_COUNT; i++) {
    // 严格落位于左右两翼外围星海（|x| >= 5.2, z <= 3.4），绝不飞越前镜头锥区或中央记忆晶门
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = side * (6.2 + rand() * 14.2);
    const baseZ = -15.0 + rand() * 17.6; // [-15.0, +2.6]
    const y = 1.6 + rand() * 9.8;
    const sc = 0.30 + rand() * 0.42;
    const orbitRx = 0.45 + rand() * 0.95;
    const orbitRz = 0.45 + rand() * 0.95;
    const speed = (0.28 + rand() * 0.44) * (rand() > 0.35 ? 1 : -1);
    const bobAmp = 0.20 + rand() * 0.42;
    const bobSpd = 0.75 + rand() * 1.35;
    const phase = rand() * Math.PI * 2;
    shardMeta.push({ side, baseX, baseZ, y, sc, orbitRx, orbitRz, speed, bobAmp, bobSpd, phase });

    tmpCol.setHex(shardPalette[i % shardPalette.length]);
    shardInst.setColorAt(i, tmpCol);

    dummy.position.set(baseX, y, baseZ);
    dummy.scale.set(sc * 0.62, sc * 1.42, sc * 0.62);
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

    // 2. 共振状态与慢镜缩圈平滑过渡（严控缩圈后三道星环依然高悬于柱廊檐口之上）
    const targetRes = resonanceStage;
    resonanceBlend += (targetRes - resonanceBlend) * (1 - Math.exp(-dt * 4.2));
    const targetShrink = resonanceStage === 0 ? 1.0 : resonanceStage === 1 ? 0.76 : 0.64;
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

    // 6. 更新 3 道高穹黄铜星象浑天仪环 + 2 座侧翼悬浮副浑天仪 + 柱廊小尖塔冰晶微浮
    for (let i = 0; i < orbitalRings.length; i++) {
      const r = orbitalRings[i];
      r.pivot.scale.setScalar(ringShrinkScale);
      r.rotor.rotation.y = flowTime * r.spinSpeed;
      r.pivot.position.y = r.baseY - (1.0 - ringShrinkScale) * 0.85 + Math.sin(elapsed * 0.65 + i * 1.4) * 0.14;
      r.bandMat.emissiveIntensity = 0.52 + resonanceBlend * 0.62 + flash * 0.65;
      r.nodeMat.emissiveIntensity = 1.25 + resonanceBlend * 1.15 + flash * 0.95;
      r.dashMat.opacity = Math.min(0.95, 0.56 + resonanceBlend * 0.25);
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

    // 7. 更新 8 根悬浮断柱水晶碑（含玩家临近微亮与残响星碑涌亮波浪，已彻底移除 1px 线框蜘蛛网）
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
      p.crystalMat.emissiveIntensity = 0.72 + resonanceBlend * 0.68 + echoWave * 1.65 + prox + flash * 0.9;
      p.haloMat.opacity = Math.min(0.88, 0.42 + resonanceBlend * 0.22 + echoWave * 0.42);
    }

    // 8. 更新中央「记忆晶门」星漩与轻柔体积光纱（克制亮度绝不过曝）
    memoryPortalMat.uniforms.uTime.value = elapsed;
    memoryPortalMat.uniforms.uFlowTime.value = flowTime;
    memoryPortalMat.uniforms.uResonance.value = resonanceBlend;
    memoryPortalMat.uniforms.uDuskFactor.value = duskF;
    memoryPortalMat.uniforms.uFlash.value = flash;
    crownGroup.rotation.z = Math.sin(flowTime * 0.45) * 0.12;
    crownGem.rotation.y = flowTime * 0.9;
    gateLight.intensity = 1.35 + resonanceBlend * 0.65 + Math.sin(elapsed * 2.2) * 0.18 + flash * 0.9;
    const shaftCol = duskF > 0.45 ? 0xfbbf77 : resonanceStage === 2 ? 0xf5d07a : 0x60a5fa;
    gateShaft.setState(shaftCol, 0.038 + nightF * 0.018 + resonanceBlend * 0.032 + flash * 0.05, elapsed);

    // 9. 更新宿敌全息投影台与中央幻影
    rivalHologram.update(dt, elapsed, flowTime, resonanceBlend);
    altarGem.rotation.y = flowTime * 1.25;
    altarGem.position.y = 1.66 + Math.sin(elapsed * 2.8) * 0.06;
    altarDial.rotation.z = -flowTime * 0.8;

    // 10. 更新共振中枢晶柱与 6 道动态 3D 冰蓝雷电弧
    pyCore.rotation.y = flowTime * (1.2 + resonanceBlend * 1.8);
    pyCore.position.y = 1.92 + Math.sin(elapsed * (2.6 + resonanceBlend * 2.5)) * 0.08;
    pyGyroA.rotation.x = flowTime * (0.9 + resonanceBlend * 1.4);
    pyGyroA.rotation.y = flowTime * 0.7;
    pyGyroB.rotation.z = -flowTime * (1.3 + resonanceBlend * 1.8);
    pyGyroB.rotation.y = -flowTime * 0.9;
    pyCoreMat.emissiveIntensity = 1.05 + resonanceBlend * 1.35;
    resonanceLight.intensity = 1.55 + resonanceBlend * 2.2 + flash * 1.6;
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

    // 12. 更新 100 枚两翼半透折光微晶（每帧严守 |x| >= 4.7 且 z <= 4.1，绝不遮挡前镜头与中央记忆晶门）
    const shardRadiusFactor = 0.88 + ringShrinkScale * 0.12;
    for (let i = 0; i < SHARD_COUNT; i++) {
      const m = shardMeta[i];
      const a = m.phase + flowTime * m.speed;
      let wx = m.baseX * shardRadiusFactor + Math.cos(a) * m.orbitRx;
      if (Math.abs(wx) < 4.75) wx = m.side * 4.75;
      const wz = Math.min(4.1, m.baseZ * shardRadiusFactor + Math.sin(a) * m.orbitRz);
      const wy = m.y + Math.sin(flowTime * m.bobSpd + m.phase) * m.bobAmp;
      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(flowTime * 0.8 + m.phase, flowTime * 1.2 + m.phase, m.phase * 0.5);
      const pulseSc = m.sc * (1.0 + resonanceBlend * 0.14);
      dummy.scale.set(pulseSc * 0.60, pulseSc * 1.42, pulseSc * 0.60);
      dummy.updateMatrix();
      shardInst.setMatrixAt(i, dummy.matrix);
    }
    shardInst.instanceMatrix.needsUpdate = true;
    shardMat.emissiveIntensity = 0.36 + resonanceBlend * 0.42 + flash * 0.55;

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
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithHalo = new THREE.Sprite(zenithHaloMat);
    zenithHalo.position.set(0, 23.0, -51.5);
    zenithHalo.scale.set(44, 24, 1);
    zenithHalo.renderOrder = -8;
    group.add(zenithHalo);
  }

  // 3. 远域浮空冰棱尖碑剪影（仅点缀左右深空，绝不遮挡记忆晶门）
  const monoliths = buildDistantIceMonoliths(THREE, tracker, glowTex);
  group.add(monoliths.group);

  // 4. 外穹双层星海棱晶星环（主穹双环 + 苍穹星冠高环）
  const runeBandTex = createStarfrostGlyphBandTexture(THREE, tracker);

  const primaryDomeRings = buildOuterStarPrismRings(THREE, tracker, {
    outerRadius: 20.8,
    innerRadius: 15.8,
    innerOffsetY: 1.15,
    outerTube: 0.080,
    innerTube: 0.058,
    outerPrismCount: 16,
    innerGemCount: 10,
    sparkCount: isSoftware ? 24 : 48,
    withRuneBand: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.052,
    innerSpeed: -0.078,
    tiltX: 0.20,
    tiltZ: 0.05,
  });
  primaryDomeRings.group.position.set(0, 22.8, -46.8);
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
    primaryDomeRings.group.position.y = 22.8 + Math.sin(safeEl * 0.48) * 0.26;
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
 * 秘境 · 梦境虚拟决斗场 — 近景折光棱晶与全场接地阴影精修层（Near Layer）
 *
 * 设计铁律（严格零 import、零额外 PointLight、纯 LF、全量 tracker 释放）：
 *   1. 可逆替换粗糙占位：仅精准定位并可逆隐藏 built.group 中 8 枚低模单八面体前景浮晶
 *      （z >= 5.0, |x| >= 7.5, y >= 0.35, r < 16.5），不动宿敌投影台、记忆晶门、3 道星环、
 *      8 根浮柱、星轨时流仪及全部出口/交互，原位替换为高精多面切面折光棱晶簇，dispose() 100% 还原。
 *   2. 零视线遮挡与零冗余护栏：彻底移除阻挡茶案/鼓凳/时流仪的前景巨拱、碰撞翼屏及与外圈
 *      古典哥特柱廊重复的内圈护栏墩，保持中央决斗台、星雪镜面与两翼观景 100% 通透。
 *   3. 零浑浊水洼：彻底移除切割镶金魔法阵的暗灰水洼，完整呈现原生星雪镜面浮空擂台倒影。
 *   4. 全场记忆晶门、侧翼出口与核心交互法坛遍铺柔和 H.createContactShadowDecal，稳固接地。
 *   5. 色彩严守：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 香槟淡金 (#f4d78e)。
 */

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

/** 构建高精切面折光棱晶簇（替代单八面体占位：六角双尖主棱晶 + 伴生斜晶 + 香槟金悬戒环 + 折光星芒） */
function buildRefractivePrismCluster(THREE, tracker, sharedGeos, mats, glowTex, {
  scale = 1.0,
  phase = 0,
} = {}) {
  const root = new THREE.Group();

  // 主切面六角双尖冰晶 + 内部柔和冰核
  const mainBody = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrism);
  mainBody.scale.setScalar(scale);
  const innerCore = new THREE.Mesh(sharedGeos.hexSpire, mats.iceCore);
  innerCore.scale.set(scale * 0.42, scale * 0.68, scale * 0.42);
  root.add(mainBody, innerCore);

  // 两枚错落斜插伴生切面副晶
  const subA = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subA.scale.set(scale * 0.44, scale * 0.54, scale * 0.44);
  subA.position.set(0.24 * scale, -0.18 * scale, 0.10 * scale);
  subA.rotation.set(0.22, 0.6, -0.44);

  const subB = new THREE.Mesh(sharedGeos.hexSpire, mats.icePrismSub);
  subB.scale.set(scale * 0.36, scale * 0.46, scale * 0.36);
  subB.position.set(-0.22 * scale, -0.24 * scale, -0.12 * scale);
  subB.rotation.set(-0.26, -0.7, 0.38);
  root.add(subA, subB);

  // 香槟金斜向浮空细戒环（外径宽松清晰，零穿模）
  const ring = new THREE.Mesh(sharedGeos.collarRing, mats.gold);
  ring.scale.setScalar(scale);
  ring.rotation.set(Math.PI * 0.38, 0.25, 0.32);
  root.add(ring);

  let glintMat = null;
  let glintSp = null;
  if (glowTex) {
    glintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glintSp = new THREE.Sprite(glintMat);
    glintSp.scale.set(1.25 * scale, 1.65 * scale, 1);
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

/* ============================================================================
 * 近景与中景精修主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dream_duel_arena_near_layer';

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2ecff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.48,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.72,
    })),
    icePrismSub: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.36,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.64,
    })),
    iceCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 共享复用几何体（低 draw-call 友好 + 精雕切面轮廓）
  const sharedGeos = {
    hexSpire: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.78),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.004, 0.96),
    ], 6)),
    collarRing: tracker.geo(new THREE.TorusGeometry(0.46, 0.020, 10, 32)),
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

    const clusterScale = Math.max(0.42, Math.min(0.80, item.scaleY * 0.40));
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
  // 二、全场基底装置、记忆晶门脚与出口地标柔和接触阴影（彻底去悬浮，无水洼无冗余护栏）
  // ==========================================================================
  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'dream_duel_arena_contact_shadows';
  group.add(shadowGroup);

  const shadowColor = 0x0b1630;
  const shadowSpecs = [
    // 记忆晶门台阶、双主柱（±2.20）与两侧冰晶翼（z = -5.5）
    { x: 0.0,   z: -4.05, w: 7.4,  d: 4.1,  op: 0.40, y: 0.009, shape: 'rect' },
    { x: -2.20, z: -5.50, w: 1.85, d: 1.85, op: 0.46, y: 0.011, shape: 'rect' },
    { x: 2.20,  z: -5.50, w: 1.85, d: 1.85, op: 0.46, y: 0.011, shape: 'rect' },
    { x: -3.26, z: -5.25, w: 1.80, d: 1.80, op: 0.36, y: 0.010, shape: 'oval' },
    { x: 3.26,  z: -5.25, w: 1.80, d: 1.80, op: 0.36, y: 0.010, shape: 'oval' },
    // 3 处侧翼出口地标脚（星光残柱门 / 梦境光镜 / 星辉裂隙）
    { x: -14.2, z: -1.45, w: 3.1,  d: 1.65, op: 0.40, y: 0.009, shape: 'rect', ry: Math.PI * 0.42 },
    { x: -14.2, z: 1.55,  w: 1.95, d: 1.95, op: 0.42, y: 0.009, shape: 'oval' },
    { x: 14.2,  z: 0.20,  w: 2.25, d: 1.85, op: 0.34, y: 0.009, shape: 'oval' },
    // 5 处基底核心微交互法坛/晶柱/时流仪/观景栏/星碑基座
    { x: -3.2,  z: 0.90,  w: 2.15, d: 2.15, op: 0.44, y: 0.010, shape: 'oval' },
    { x: 3.4,   z: 0.90,  w: 2.15, d: 2.15, op: 0.44, y: 0.010, shape: 'oval' },
    { x: 9.2,   z: -0.90, w: 2.05, d: 2.05, op: 0.43, y: 0.010, shape: 'oval' },
    { x: -8.6,  z: 1.60,  w: 2.45, d: 1.55, op: 0.38, y: 0.009, shape: 'oval' },
    { x: -9.4,  z: -1.10, w: 1.65, d: 1.35, op: 0.42, y: 0.010, shape: 'rect', ry: 0.35 },
  ];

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
    shadowGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // 三、每帧动态联动 update(dt, elapsed, env) 与 100% 可逆释放 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeEl = elapsed || 0;
    const sunF = env.sunFactor ?? 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const duskF = env.duskFactor ?? 0;
    const flash = env.lightningFlash ?? 0;

    // 1. 替换后的高精折光棱晶簇缓转、呼吸与折射闪耀
    const prismGlow = 0.42 + nightF * 0.22 + duskF * 0.12 + flash * 0.85;
    mats.icePrism.emissiveIntensity = prismGlow;
    mats.icePrismSub.emissiveIntensity = prismGlow * 0.78;

    for (let i = 0; i < replacedPrisms.length; i++) {
      const rp = replacedPrisms[i];
      rp.prism.group.position.y = rp.baseY + Math.sin(safeEl * 1.15 + rp.phase) * 0.16;
      rp.prism.group.rotation.y = safeEl * 0.38 * rp.spinDir + rp.phase;
      rp.prism.ring.rotation.z = -safeEl * 0.65 * rp.spinDir + rp.phase;
      if (rp.prism.glintMat && rp.prism.glintSp) {
        const tw = 0.78 + 0.22 * Math.sin(safeEl * 2.6 + rp.phase);
        rp.prism.glintMat.opacity = Math.min(0.56, (0.20 + nightF * 0.12 + flash * 0.20) * tw);
        const sc = rp.prism.baseScale * (1.20 + 0.12 * tw);
        rp.prism.glintSp.scale.set(sc, sc * 1.32, 1);
      }
    }

    // 2. 接触阴影随昼夜亮度微调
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
 *         修长八棱凹槽雪瓷立柱 + 香槟金雕花柱颈 + 3 支轮廓鲜明的原著多部件法杖模型
 *         （「极北圣晶杖」「晦轮杖」「冰晶演武杖」），缓慢自转与呼吸悬浮；
 *      ② 圣殿哥特星穹谱录鎏金星镜碑（x=+5.95, z=-3.75）：
 *         竖构图哥特尖拱雕塑石框 + 鎏金三叶草花格窗棂 + 古典四象限纹章星盘彩绘星镜
 *         （贝阿特丽丝 / 爱丽丝 / 诺艾儿 / 艾诺四徽记古典纹章，零现代 UI 卡片）；
 *      ③ 星瓷观战茶案与魔导战术手札（x=+7.25, z=+2.58）：
 *         雕花雪瓷金边观战小案 + 伴生鼓凳 + H.createTeaServiceSet + H.createDetailedBookstack +
 *         整齐叠放桌面的战术羊皮手札散页与寒晶镇纸；
 *      ④ 4 盏对称银蓝棱镜晶柱灯（H.createCarvedLanternPost, withLight: false）+ 悬浮多面棱晶顶。
 *   2. R6 次级微细节（全底配 H.createContactShadowDecal，严守与柱台/镜碑/冰晶翼 >= 1.8m 净距）：
 *      6 尊雕花高足雪瓷霜花宝瓶（洁白冰青晶莹霜花）、4 面皇家蓝金流苏短旗
 *      （H.createDrapedFabricBanner）、外缘微光星霜晶屑（中央星雪镜面 100% 澄澈无杂物）。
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
 * 程序化古典彩绘星镜贴图（512×768 竖向哥特尖拱构图）：
 *   纯粹西幻古典纹章学与天体星盘雕刻——顶部八芒霜星徽印、中央圆形四象限宿敌纹章玫瑰盘
 *   （绯金火凤剑 / 翠青疾风翼 / 圣银双羽星轮 / 极寒六棱冰枪）、底部星月盈亏天球仪刻度。
 *   严禁任何现代矩形卡片、进度条或现代 UI 英文标语。
 */
function createDuelChronicleTexture(THREE, tracker) {
  const w = 512;
  const h = 768;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = w * 0.5;

  // 1. 深邃蓝宝石星海镜面底色（由拱顶星辉渐变至深海靛蓝）
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102454');
  bg.addColorStop(0.32, '#132d6e');
  bg.addColorStop(0.68, '#0d1e4c');
  bg.addColorStop(1.0, '#091434');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 柔和星云釉彩与镜面月华微光
  const upperMist = ctx.createRadialGradient(cx, 175, 16, cx, 175, 220);
  upperMist.addColorStop(0.0, 'rgba(125, 211, 252, 0.30)');
  upperMist.addColorStop(0.5, 'rgba(22, 88, 235, 0.16)');
  upperMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = upperMist;
  ctx.fillRect(0, 0, w, h);

  const roseMist = ctx.createRadialGradient(cx, 412, 24, cx, 412, 225);
  roseMist.addColorStop(0.0, 'rgba(229, 193, 107, 0.22)');
  roseMist.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
  roseMist.addColorStop(1.0, 'rgba(9, 20, 52, 0)');
  ctx.fillStyle = roseMist;
  ctx.fillRect(0, 0, w, h);

  // 细腻星辰光点与纤细星座连丝
  let s = 2713;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 86; i++) {
    const sx = 28 + rnd() * (w - 56);
    const sy = 36 + rnd() * (h - 72);
    const sr = rnd() > 0.86 ? 2.2 : 1.0 + rnd() * 0.8;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(244, 215, 142, 0.78)' : 'rgba(232, 244, 255, 0.70)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 沿哥特尖拱剪影绘制双层鎏金与冰银卷草描边
  function strokeLancetOutline(inset, strokeStyle, lineWidth) {
    const lx = inset;
    const rx = w - inset;
    const by = h - inset;
    const sy = h * 0.36;
    const topY = inset + 12;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(lx, by);
    ctx.lineTo(lx, sy);
    ctx.quadraticCurveTo(lx + 10, topY + (sy - topY) * 0.34, cx, topY);
    ctx.quadraticCurveTo(rx - 10, topY + (sy - topY) * 0.34, rx, sy);
    ctx.lineTo(rx, by);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  strokeLancetOutline(18, 'rgba(244, 215, 142, 0.90)', 4.0);
  strokeLancetOutline(30, 'rgba(125, 211, 252, 0.56)', 1.8);

  // 3. 尖拱上部：维斯特利亚八芒霜星圣徽与鎏金月桂星环
  const crestY = 178;
  ctx.save();
  ctx.translate(cx, crestY);
  // 外双层星盘金环 + 24 放射细芒
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.84)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 50 : 57;
    const r1 = i % 3 === 0 ? 74 : 66;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(244, 215, 142, 0.85)' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // 精致八芒雪星雕刻
  const starGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
  starGrad.addColorStop(0.0, '#f4fbff');
  starGrad.addColorStop(0.55, '#bae6fd');
  starGrad.addColorStop(1.0, '#e5c16b');
  ctx.fillStyle = starGrad;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 48 : 34) : 13;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.92)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 上方古典纤细新月冠弧
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -82, 20, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  // 4. 中央核心：古典四象限纹章玫瑰星盘（零方框！纯圆形星盘与雕刻十字象限）
  const roseY = 420;
  const roseR = 166;
  ctx.save();
  ctx.translate(cx, roseY);

  // 深蓝琉璃底圆 + 多层同心天体仪金环
  const dialFill = ctx.createRadialGradient(0, 0, 14, 0, 0, roseR);
  dialFill.addColorStop(0.0, 'rgba(24, 56, 128, 0.72)');
  dialFill.addColorStop(0.65, 'rgba(13, 30, 74, 0.82)');
  dialFill.addColorStop(1.0, 'rgba(8, 18, 46, 0.92)');
  ctx.fillStyle = dialFill;
  ctx.beginPath();
  ctx.arc(0, 0, roseR, 0, Math.PI * 2);
  ctx.fill();

  [roseR, roseR - 12, roseR - 22, 46].forEach((rr, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(244, 215, 142, 0.88)' : 'rgba(125, 211, 252, 0.56)';
    ctx.lineWidth = idx === 0 ? 3.2 : idx === 3 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 36 等分古典星盘刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMaj = i % 9 === 0;
    const r0 = isMaj ? roseR - 22 : roseR - 12;
    ctx.strokeStyle = isMaj ? 'rgba(244, 215, 142, 0.95)' : 'rgba(186, 230, 253, 0.50)';
    ctx.lineWidth = isMaj ? 2.6 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * roseR, Math.sin(a) * roseR);
    ctx.stroke();
  }

  // 古典鎏金十字星轴（温柔分割四象限纹章）
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-roseR + 18, 0); ctx.lineTo(roseR - 18, 0);
  ctx.moveTo(0, -roseR + 18); ctx.lineTo(0, roseR - 18);
  ctx.stroke();

  // 对角细星芒辅助线
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 1.2;
  const diag = (roseR - 26) * 0.707;
  ctx.beginPath();
  ctx.moveTo(-diag, -diag); ctx.lineTo(diag, diag);
  ctx.moveTo(diag, -diag); ctx.lineTo(-diag, diag);
  ctx.stroke();

  // --- 第一象限（左上 · 贝阿特丽丝：绯金火凤与皇家双剑纹章） ---
  ctx.save();
  ctx.translate(-70, -68);
  const q1Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q1Glow.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
  q1Glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = q1Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  // 交叉细剑与绯金凰羽弧
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, 26); ctx.lineTo(26, -26);
  ctx.moveTo(-19, 10); ctx.lineTo(-10, 19);
  ctx.moveTo(26, 26); ctx.lineTo(-26, -26);
  ctx.moveTo(19, 10); ctx.lineTo(10, 19);
  ctx.stroke();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, -2, 22, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.quadraticCurveTo(0, -34, 16, -8);
  ctx.stroke();
  ctx.restore();

  // --- 第二象限（右上 · 爱丽丝：翠青疾风螺旋与羽翼纹章） ---
  ctx.save();
  ctx.translate(70, -68);
  const q2Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q2Glow.addColorStop(0, 'rgba(52, 211, 153, 0.32)');
  q2Glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = q2Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.4;
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    ctx.beginPath();
    ctx.moveTo(-24 + wIdx * 5, 18 - wIdx * 7);
    ctx.quadraticCurveTo(-2, -26 + wIdx * 6, 28 - wIdx * 3, -16 + wIdx * 10);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(2, 4, 14, 0, Math.PI * 1.55);
  ctx.stroke();
  ctx.restore();

  // --- 第三象限（左下 · 诺艾儿：圣银双翼光羽与星辰圣环） ---
  ctx.save();
  ctx.translate(-70, 68);
  const q3Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q3Glow.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
  q3Glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = q3Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -14, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.2;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 4, 4);
    ctx.quadraticCurveTo(sgn * 28, -14, sgn * 30, 14);
    ctx.moveTo(sgn * 4, 10);
    ctx.quadraticCurveTo(sgn * 22, 0, sgn * 22, 22);
    ctx.stroke();
  }
  ctx.restore();

  // --- 第四象限（右下 · 艾诺：极寒六棱霜星与双寒枪纹章） ---
  ctx.save();
  ctx.translate(70, 68);
  const q4Glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  q4Glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  q4Glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = q4Glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const rx = Math.cos(a) * 16;
    const ry = Math.sin(a) * 16;
    if (k === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.stroke();
  ctx.restore();

  // 中心剑与雪晶交汇小纹章
  ctx.fillStyle = '#0e2252';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4d78e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#eef8ff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 22 : 8;
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. 下部古典月相盈亏星轨弧与古典罗马序数（I · II · III · IV）
  const footY = 666;
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 150, Math.PI * 1.22, Math.PI * 1.78);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, footY + 56, 134, Math.PI * 1.24, Math.PI * 1.76);
  ctx.stroke();

  // 五相月轮雕饰
  const phases = [-110, -56, 0, 56, 110];
  phases.forEach((dx, idx) => {
    const py = footY - 12 + Math.abs(dx) * 0.14;
    const rad = idx === 2 ? 12 : 8.5;
    ctx.strokeStyle = 'rgba(244, 215, 142, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + dx, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    if (idx === 2) {
      ctx.fillStyle = 'rgba(244, 215, 142, 0.85)';
      ctx.fill();
    } else if (idx === 1 || idx === 3) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + dx, py, rad * 0.72, idx === 1 ? Math.PI * 0.5 : -Math.PI * 0.5, idx === 1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.fill();
    }
  });

  ctx.fillStyle = 'rgba(244, 215, 142, 0.86)';
  ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('I   ·   II   ·   III   ·   IV', cx, 712);
  ctx.restore();

  return createCanvasTex(THREE, tracker, canvas);
}

/** 微型战术羊皮纸批注贴图（整齐叠放观战茶案桌面，零地面散纸） */
function createParchmentNoteTexture(THREE, tracker) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(212, 175, 92, 0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // 皇家蓝手绘星霜法阵草图与细密手写线
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.62)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 108, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.moveTo(128, 108);
    ctx.lineTo(128 + Math.cos(a) * 42, 108 + Math.sin(a) * 42);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 58, 138, 0.45)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    const y = 182 + row * 19;
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(row === 5 ? 168 : 222, y);
    ctx.stroke();
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建三支轮廓鲜明的原著多部件法杖模型（加粗雕花主杆与标志性杖首，清晰可辨）：
 *   'polar'   — 极北圣晶杖（雪银雕杖 + 粗实双弯金银弧爪 + 极北六棱圣晶核 + 晶翼）
 *   'umbral'  — 晦轮杖（深邃蓝金转轴 + 醒目香槟金晦轮大环 + 皇家蓝弦月 + 8 道金针 + 暮金星核）
 *   'sparring'— 冰晶演武杖（皇家蓝雪瓷演武杖 + 四瓣鎏金护萼 + 硕长八面寒晶枪首）
 */
function buildCanonicalStaffModel(THREE, tracker, mats, kind) {
  const root = new THREE.Group();

  // 加粗车削雕花法杖主杆（LatheGeometry 16 段光滑流线 + 握柄浮雕）
  const shaftProfile = [
    new THREE.Vector2(0.005, -0.88),
    new THREE.Vector2(0.044, -0.78),
    new THREE.Vector2(0.028, -0.64),
    new THREE.Vector2(0.032, -0.10),
    new THREE.Vector2(0.040, 0.06),
    new THREE.Vector2(0.030, 0.20),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.058, 0.68),
    new THREE.Vector2(0.038, 0.76),
  ];
  const shaftGeo = tracker.geo(new THREE.LatheGeometry(shaftProfile, 16));
  const shaftMat = kind === 'umbral' ? mats.midnightMetal : kind === 'sparring' ? mats.royalBlueLacquer : mats.silverPorcelain;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  root.add(shaft);

  // 握柄香槟金装饰箍环与底端冰晶配重锤
  [-0.64, -0.06, 0.18, 0.66].forEach((ry, idx) => {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(idx === 3 ? 0.060 : 0.038, 0.011, 8, 20)),
      mats.gold
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  });
  const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.iceCoreSoft);
  pommel.scale.set(0.84, 1.48, 0.84);
  pommel.position.y = -0.94;
  root.add(pommel);

  let coreMat = null;
  let accentRing = null;

  if (kind === 'polar') {
    // 极北圣晶杖：左右双弯粗实香槟金弧月抱爪 + 双侧切面冰翼 + 硕大六棱极北圣晶
    for (const side of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.72, 0),
        new THREE.Vector3(side * 0.19, 0.84, 0),
        new THREE.Vector3(side * 0.26, 1.12, 0),
        new THREE.Vector3(side * 0.11, 1.36, 0),
      ]);
      const prong = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 18, 0.024, 10, false)), mats.gold);
      root.add(prong);

      const iceBlade = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.34, 6)), mats.icePrism);
      iceBlade.position.set(side * 0.25, 1.04, 0);
      iceBlade.rotation.z = -side * 0.28;
      root.add(iceBlade);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8f3ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.92,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.24),
      new THREE.Vector2(0.132, -0.03),
      new THREE.Vector2(0.108, 0.14),
      new THREE.Vector2(0.004, 0.30),
    ], 6)), coreMat);
    core.position.y = 1.08;
    root.add(core);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 32)), mats.gold);
    accentRing.position.y = 1.08;
    accentRing.rotation.set(0.45, 0.2, 0.32);
    root.add(accentRing);
  } else if (kind === 'umbral') {
    // 晦轮杖：厚实醒目香槟金日蚀晦轮 + 深皇家蓝弦月内环 + 8 道放射金针 + 暮金星核
    const outerWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.028, 12, 36)), mats.gold);
    outerWheel.position.y = 1.06;
    const innerCrescent = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 10, 28, Math.PI * 1.48)),
      mats.royalBlueLacquer
    );
    innerCrescent.position.y = 1.06;
    innerCrescent.rotation.z = 0.45;
    root.add(outerWheel, innerCrescent);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.015, 0.18, 4)), mats.gold);
      spoke.position.set(Math.cos(a) * 0.33, 1.06 + Math.sin(a) * 0.33, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      root.add(spoke);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xe5c16b),
      emissiveIntensity: 0.88,
      roughness: 0.12,
      metalness: 0.28,
      clearcoat: 1.0,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.102, 0)), coreMat);
    core.position.y = 1.06;
    root.add(core);

    accentRing = outerWheel;
  } else {
    // 冰晶演武杖：四瓣鎏金雕花护萼 + 硕长八面寒晶演武矛尖
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const petal = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.26, 4)), mats.gold);
      petal.position.set(Math.cos(a) * 0.095, 0.84, Math.sin(a) * 0.095);
      petal.rotation.z = -Math.cos(a) * 0.44;
      petal.rotation.x = Math.sin(a) * 0.44;
      root.add(petal);
    }

    coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.84,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.90,
    }));
    const spear = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.112, 0)), coreMat);
    spear.scale.set(0.84, 2.55, 0.84);
    spear.position.y = 1.08;
    root.add(spear);

    accentRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.014, 8, 24)), mats.gold);
    accentRing.rotation.x = Math.PI * 0.5;
    accentRing.position.y = 0.88;
    root.add(accentRing);
  }

  return { group: root, coreMat, accentRing };
}

/**
 * R5 ①：悬浮法杖陈列柱群（3 座修长八棱凹槽雪瓷立柱 + 香槟金雕花柱箍 + 3 支原著悬浮法杖）
 *        已去除杂乱的双线框悬环，令极北圣晶杖/晦轮杖/演武杖剪影清晰挺拔
 */
function buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 修长优雅的八棱大理石古典柱台轮廓（纤细底座 + 挺拔八角柱身 + 利落柱头）
  const colProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.34, 0.09),
    new THREE.Vector2(0.28, 0.17),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.150, 1.12),
    new THREE.Vector2(0.20, 1.22),
    new THREE.Vector2(0.27, 1.32),
    new THREE.Vector2(0.24, 1.37),
    new THREE.Vector2(0.005, 1.38),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 8));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.74, 6));
  const blueCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.174, 0.174, 0.12, 8));
  const baseGoldGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.016, 8, 24));
  const neckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.255, 0.017, 8, 24));
  const cradleRingGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.012, 8, 28));

  const specs = [
    { kind: 'polar',    x: -5.85, z: -3.65, hScale: 1.08, ry: 0.12, haloCol: 0x7dd3fc },
    { kind: 'umbral',   x: -7.25, z: -4.10, hScale: 0.94, ry: 0.34, haloCol: 0xe5c16b },
    { kind: 'sparring', x: -4.50, z: -4.10, hScale: 0.94, ry: -0.14, haloCol: 0x93c5fd },
  ];

  const entries = specs.map((sp, idx) => {
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0, sp.z);
    pg.rotation.y = sp.ry;

    // 必配接地接触阴影
    pg.add(H.createContactShadowDecal(tracker, {
      w: 1.18,
      d: 1.18,
      opacity: 0.44,
      y: 0.009,
      color: 0x0b1630,
      shape: 'oval',
    }));

    const col = new THREE.Mesh(colGeo, mats.porcelainMarble);
    col.scale.set(1, sp.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    // 8 道纤细竖向八棱柱肋（立体凹槽阴影）
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, mats.porcelainMarble);
      rib.position.set(Math.cos(a) * 0.156, 0.73 * sp.hScale, Math.sin(a) * 0.156);
      rib.scale.set(1, sp.hScale, 1);
      pg.add(rib);
    }

    const blueBelt = new THREE.Mesh(blueCollarGeo, mats.royalBlue);
    blueBelt.position.y = 0.74 * sp.hScale;
    const goldBase = new THREE.Mesh(baseGoldGeo, mats.gold);
    goldBase.rotation.x = Math.PI * 0.5;
    goldBase.position.y = 0.17 * sp.hScale;
    const goldNeck = new THREE.Mesh(neckGoldGeo, mats.gold);
    goldNeck.rotation.x = Math.PI * 0.5;
    goldNeck.position.y = 1.32 * sp.hScale;
    pg.add(blueBelt, goldBase, goldNeck);

    // 柱顶纤巧水平托环（紧贴柱头上方，绝不遮挡法杖本体）
    const cradleRing = new THREE.Mesh(cradleRingGeo, mats.gold);
    cradleRing.rotation.x = Math.PI * 0.5;
    cradleRing.position.y = 1.44 * sp.hScale;
    pg.add(cradleRing);

    // 悬浮法杖容器
    const hoverBaseY = 1.38 * sp.hScale + 1.12;
    const hoverRig = new THREE.Group();
    hoverRig.position.y = hoverBaseY;

    const staff = buildCanonicalStaffModel(THREE, tracker, mats, sp.kind);
    staff.group.rotation.z = 0.10 * (idx === 1 ? 1 : idx === 2 ? -1 : 0.4);
    hoverRig.add(staff.group);

    let haloMat = null;
    let haloSp = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: sp.haloCol,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      haloSp = new THREE.Sprite(haloMat);
      haloSp.position.y = 0.65;
      haloSp.scale.set(1.35, 1.75, 1);
      hoverRig.add(haloSp);
    }

    pg.add(hoverRig);
    root.add(pg);

    return {
      spec: sp,
      hoverRig,
      hoverBaseY,
      staff,
      cradleRing,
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
        const spinGain = 1.0 + boost * 2.2;

        e.hoverRig.position.y = e.hoverBaseY + Math.sin(elapsed * 1.65 + e.phase) * 0.08 + boost * 0.20;
        e.staff.group.rotation.y = elapsed * 0.56 * spinGain + e.phase;
        if (e.staff.accentRing) {
          e.staff.accentRing.rotation.z = -elapsed * 0.85 * spinGain + e.phase;
        }
        e.cradleRing.rotation.z = elapsed * 0.52 * spinGain + e.phase;

        if (e.staff.coreMat) {
          e.staff.coreMat.emissiveIntensity = 0.78 + nightF * 0.26 + boost * 0.95 + flash * 0.75;
        }
        if (e.haloMat && e.haloSp) {
          const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.2 + e.phase);
          e.haloMat.opacity = Math.min(0.64, (0.22 + nightF * 0.10 + boost * 0.30) * breath);
          const hs = 1.30 + boost * 0.52;
          e.haloSp.scale.set(hs, hs * 1.30, 1);
        }
      }
    },
  };
}

/**
 * R5 ②：圣殿哥特星穹谱录鎏金星镜碑（竖构图哥特尖拱雕塑石框 + 鎏金窗棂花饰 + 古典四象限星盘星镜）
 *        彻底替代旧矩形电视框 UI 看板，纯古典哥特高魔雕像质感
 */
function buildDuelChronicleMirrorStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.48,
    opacity: 0.44,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  // 1. 阶梯雕花八角/切角雪瓷底座 + 皇家蓝腰带 + 香槟金线脚
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.96, 0.16, 8)), mats.porcelainMarble);
  plinthA.scale.set(1.12, 1.0, 0.70);
  plinthA.position.y = 0.08;
  plinthA.receiveShadow = true;

  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.80, 0.08, 8)), mats.royalBlue);
  plinthBlue.scale.set(1.10, 1.0, 0.68);
  plinthBlue.position.y = 0.20;

  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.75, 0.56, 8)), mats.porcelainMarble);
  plinthB.scale.set(1.08, 1.0, 0.62);
  plinthB.position.y = 0.52;
  plinthB.castShadow = true;
  plinthB.receiveShadow = true;

  const plinthTopCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.78, 0.72, 0.10, 8)), mats.porcelainMarble);
  plinthTopCap.scale.set(1.10, 1.0, 0.66);
  plinthTopCap.position.y = 0.85;

  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.022, 8, 28)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.scale.set(1.08, 0.64, 1.0);
  plinthGold.position.y = 0.90;

  root.add(plinthA, plinthBlue, plinthB, plinthTopCap, plinthGold);

  // 2. 竖向哥特尖拱雕塑框体（3D 倒角 ExtrudeGeometry 雪瓷拱壁 + 内圈鎏金线脚）
  const baseArchY = 0.90;
  const innerHW = 0.56;
  const outerHW = 0.72;
  const springH = 1.38;
  const innerApex = 2.12;
  const outerApex = 2.34;

  const frameShape = new THREE.Shape();
  frameShape.moveTo(-outerHW, 0);
  frameShape.lineTo(-outerHW, springH);
  frameShape.quadraticCurveTo(-outerHW, springH + (outerApex - springH) * 0.62, 0, outerApex);
  frameShape.quadraticCurveTo(outerHW, springH + (outerApex - springH) * 0.62, outerHW, springH);
  frameShape.lineTo(outerHW, 0);
  frameShape.lineTo(innerHW, 0);
  frameShape.lineTo(innerHW, springH);
  frameShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  frameShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, -innerHW, springH);
  frameShape.lineTo(-innerHW, 0);
  frameShape.closePath();

  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 24,
  }));
  frameGeo.translate(0, 0, -0.11);
  const frameMesh = new THREE.Mesh(frameGeo, mats.porcelainMarble);
  frameMesh.position.y = baseArchY;
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  root.add(frameMesh);

  // 拱壁两侧纤细哥特附柱与香槟金小尖塔
  const sideColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, springH + 0.16, 12));
  const sidePinGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.36, 8));
  [-outerHW - 0.04, outerHW + 0.04].forEach((sx) => {
    const col = new THREE.Mesh(sideColGeo, mats.porcelainMarble);
    col.position.set(sx, baseArchY + (springH + 0.16) * 0.5, 0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)), mats.gold);
    cap.rotation.x = Math.PI * 0.5;
    cap.position.set(sx, baseArchY + springH + 0.16, 0.02);
    const pin = new THREE.Mesh(sidePinGeo, mats.gold);
    pin.position.set(sx, baseArchY + springH + 0.36, 0.02);
    root.add(col, cap, pin);
  });

  // 内层鎏金哥特尖拱曲线描边 + 拱顶三叶草玫瑰花格窗棂（TubeGeometry 曲线雕塑）
  for (const sgn of [-1, 1]) {
    const archCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW, baseArchY + 0.04, 0.095),
      new THREE.Vector3(sgn * innerHW, baseArchY + springH + (innerApex - springH) * 0.60, 0.095),
      new THREE.Vector3(0, baseArchY + innerApex, 0.095)
    );
    const goldRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 22, 0.024, 8, false)), mats.gold);
    root.add(goldRib);

    // 拱顶内侧双弧鎏金哥特窗花翼
    const cuspCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sgn * innerHW * 0.92, baseArchY + springH + 0.04, 0.092),
      new THREE.Vector3(sgn * innerHW * 0.42, baseArchY + springH + 0.36, 0.092),
      new THREE.Vector3(0, baseArchY + springH + 0.22, 0.092)
    );
    const cuspMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cuspCurve, 14, 0.015, 6, false)), mats.gold);
    root.add(cuspMesh);
  }

  // 拱顶锁石 + 雕塑鎏金八芒星冠顶饰
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 8, 24)), mats.gold);
  apexRing.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  const apexStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), mats.icePrism);
  apexStar.scale.set(0.80, 1.55, 0.80);
  apexStar.position.set(0, baseArchY + outerApex + 0.16, 0.02);
  root.add(apexRing, apexStar);

  // 3. 竖向尖拱星镜镜面（ShapeGeometry 精确贴合哥特尖拱内腔 + 深蓝大理石背板）
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-innerHW, 0);
  mirrorShape.lineTo(-innerHW, springH);
  mirrorShape.quadraticCurveTo(-innerHW, springH + (innerApex - springH) * 0.62, 0, innerApex);
  mirrorShape.quadraticCurveTo(innerHW, springH + (innerApex - springH) * 0.62, innerHW, springH);
  mirrorShape.lineTo(innerHW, 0);
  mirrorShape.closePath();

  const backGeo = tracker.geo(new THREE.ExtrudeGeometry(mirrorShape, {
    depth: 0.10,
    bevelEnabled: false,
    curveSegments: 22,
  }));
  backGeo.translate(0, 0, -0.09);
  const backMesh = new THREE.Mesh(backGeo, mats.midnightMetal);
  backMesh.position.y = baseArchY;
  root.add(backMesh);

  const faceGeo = tracker.geo(new THREE.ShapeGeometry(mirrorShape, 24));
  const fPos = faceGeo.attributes.position;
  const fUv = faceGeo.attributes.uv;
  for (let i = 0; i < fPos.count; i++) {
    fUv.setXY(i, (fPos.getX(i) + innerHW) / (innerHW * 2), fPos.getY(i) / innerApex);
  }
  fUv.needsUpdate = true;

  const chronicleTex = createDuelChronicleTexture(THREE, tracker);
  let faceMat = null;
  if (chronicleTex) {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chronicleTex,
      emissiveMap: chronicleTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.18,
    }));
  } else {
    faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x132c6b,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.22,
    }));
  }
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.set(0, baseArchY, 0.042);
  root.add(faceMesh);

  // 4. 前侧半月雕花星瓷托台与悬浮冰晶录笔
  const ledge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.56, 0.44, 0.08, 20, 1, false, -Math.PI * 0.5, Math.PI)),
    mats.porcelainMarble
  );
  ledge.position.set(0, 0.90, 0.08);
  const ledgeGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.55, 0.018, 8, 24, Math.PI)),
    mats.gold
  );
  ledgeGold.rotation.x = Math.PI * 0.5;
  ledgeGold.position.set(0, 0.94, 0.08);
  const stylus = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), mats.icePrism);
  stylus.scale.set(0.62, 2.05, 0.62);
  stylus.position.set(0.32, 1.16, 0.28);
  root.add(ledge, ledgeGold, stylus);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let auraMat = null;
  if (glowTex) {
    auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 2.08, 0.22);
    aura.scale.set(1.65, 2.15, 1);
    root.add(aura);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      if (inspectPulse > 0) inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.20;
      if (faceMat) {
        faceMat.emissiveIntensity = 0.20 + nightBoost + inspectPulse * 0.48;
      }
      apexStar.rotation.y = elapsed * 0.85;
      stylus.position.y = 1.16 + Math.sin(elapsed * 2.4) * 0.042 + inspectPulse * 0.12;
      stylus.rotation.y = elapsed * (1.1 + inspectPulse * 4.2);
      if (auraMat) {
        auraMat.opacity = Math.min(0.58, 0.12 + nightBoost * 0.22 + inspectPulse * 0.36);
      }
    },
  };
}

/**
 * R5 ③：星瓷观战茶案、伴生鼓凳、下午茶具（H.createTeaServiceSet）与魔导战术手札（H.createDetailedBookstack）
 *        战术批注羊皮纸整齐收拢于茶案桌面，零地面散纸
 */
function buildViewingTeaTableSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 桌底接触阴影
  root.add(H.createContactShadowDecal(tracker, {
    w: 2.08,
    d: 1.48,
    opacity: 0.44,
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
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(legProfile, 20)), mats.porcelainMarble);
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
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 12, 0.018, 8, false)), mats.gold);
    root.add(strut);
  }

  // 椭圆雪瓷桌面 + 皇家蓝与香槟金双层包边
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.72, 0.065, 32)), mats.porcelainMarble);
  tableTop.scale.set(1.18, 1.0, 0.82);
  tableTop.position.y = 0.725;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.018, 10, 40)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.scale.set(1.18, 0.82, 1.0);
  rimGold.position.y = 0.745;

  const apronBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.68, 0.045, 28)), mats.royalBlue);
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
  tacticsStack.position.set(0.30, surfaceY, -0.05);
  tacticsStack.rotation.y = -0.42;
  root.add(tacticsStack);

  // 整齐叠放于茶案桌面的战术羊皮纸批注散页（压在寒晶镇纸之下，绝不散落镜面地板）
  const noteTex = createParchmentNoteTexture(THREE, tracker);
  const noteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf6ea,
    ...(noteTex ? { map: noteTex } : {}),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const noteGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30));
  noteGeo.rotateX(-Math.PI * 0.5);
  const tableNotes = [
    { x: 0.48, y: surfaceY + 0.004, z: 0.14, ry: 0.24 },
    { x: 0.50, y: surfaceY + 0.008, z: 0.13, ry: -0.14 },
    { x: 0.52, y: surfaceY + 0.012, z: 0.12, ry: 0.08 },
  ];
  for (let i = 0; i < tableNotes.length; i++) {
    const tn = tableNotes[i];
    const sheet = new THREE.Mesh(noteGeo, noteMat);
    sheet.position.set(tn.x, tn.y, tn.z);
    sheet.rotation.y = tn.ry;
    root.add(sheet);
  }

  // 寒晶镇纸与微光符印（交互响应主体，压在桌面羊皮手札上）
  const weightMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8eeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.054, 0)), weightMat);
  paperweight.scale.set(0.95, 1.35, 0.95);
  paperweight.position.set(0.51, surfaceY + 0.088, 0.12);
  root.add(paperweight);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let noteGlintMat = null;
  let noteGlint = null;
  if (glowTex) {
    noteGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    noteGlint = new THREE.Sprite(noteGlintMat);
    noteGlint.position.set(0.50, surfaceY + 0.19, 0.12);
    noteGlint.scale.set(0.48, 0.48, 1);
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
  const stoolBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stoolProfile, 20)), mats.porcelainMarble);
  const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.055, 20)), mats.royalBlue);
  cushion.position.y = 0.465;
  const stoolGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.012, 8, 24)), mats.gold);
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
      const nightBoost = ((env && env.nightFactor !== undefined) ? env.nightFactor : 1) * 0.24;

      paperweight.position.y = surfaceY + 0.088 + lift * 0.14 + Math.sin(elapsed * 2.2) * 0.012;
      paperweight.rotation.y = elapsed * (0.95 + lift * 3.8);
      weightMat.emissiveIntensity = 0.52 + nightBoost + lift * 1.05;

      if (noteGlintMat && noteGlint) {
        noteGlintMat.opacity = Math.min(0.72, 0.18 + nightBoost * 0.28 + lift * 0.44);
        const sc = 0.46 + lift * 0.44 + 0.05 * Math.sin(elapsed * 3.0);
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
    w: 1.44,
    d: 1.44,
    opacity: 0.42,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const plinthProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.42, 0.08),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.32, 0.24),
    new THREE.Vector2(0.005, 0.25),
  ];
  const plinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProfile, 16)), mats.porcelainMarble);
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.39, 0.06, 16)), mats.royalBlue);
  plinthBlue.position.y = 0.15;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 24)), mats.gold);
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
    emissiveIntensity: 0.82,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.140, 0)), crystalMat);
  crystal.scale.set(0.82, 1.56, 0.82);
  const orbit = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 28)), mats.gold);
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
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.45, 1.45, 1);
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
      crystalMat.emissiveIntensity = (0.64 + nightF * 0.42 + duskF * 0.20) * breath + flash * 0.95;
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.68, (0.26 + nightF * 0.18 + duskF * 0.10) * breath);
        const hs = 1.38 + nightF * 0.22 + 0.08 * breath;
        halo.scale.set(hs, hs, 1);
      }
    },
  };
}

/**
 * R6：雕花高足雪瓷霜花宝瓶（24 段古典高足花瓶 LatheGeometry + 皇家蓝釉带 + 双弯鎏金卷耳 + 洁白冰青晶莹霜花）
 */
function buildFrostBloomPlanter(THREE, tracker, H, mats, { seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 1.24,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  // 古典高足雕花雪瓷宝瓶轮廓（高 0.78m，告别低矮平底盆感）
  const urnProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.06),
    new THREE.Vector2(0.22, 0.13),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.16, 0.30),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.38, 0.54),
    new THREE.Vector2(0.36, 0.65),
    new THREE.Vector2(0.43, 0.74),
    new THREE.Vector2(0.39, 0.78),
    new THREE.Vector2(0.33, 0.74),
    new THREE.Vector2(0.005, 0.66),
  ];
  const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 24)), mats.porcelainMarble);
  urn.castShadow = true;
  urn.receiveShadow = true;

  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.016, 8, 24)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.065;

  const waistBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.388, 0.368, 0.085, 24)), mats.royalBlue);
  waistBlue.position.y = 0.55;

  const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.019, 8, 28)), mats.gold);
  rimGold.rotation.x = Math.PI * 0.5;
  rimGold.position.y = 0.755;

  root.add(urn, footGold, waistBlue, rimGold);

  // 左右对称古典鎏金卷草花瓶耳
  for (const sgn of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.34, 0.46, 0),
      new THREE.Vector3(sgn * 0.48, 0.52, 0),
      new THREE.Vector3(sgn * 0.47, 0.66, 0),
      new THREE.Vector3(sgn * 0.37, 0.70, 0),
    ]);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 14, 0.016, 8, false)), mats.gold);
    root.add(ear);
  }

  // 洁白冰青晶莹霜花簇
  const foliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.92,
    height: 0.62,
    depth: 0.92,
    layers: 7,
    seed: seed * 31 + 7,
    color: 0xf4faff,
    swayAmp: 0.036,
    withShadow: false,
  });
  foliage.position.y = 0.68;
  root.add(foliage);

  // 5 朵立体雕琢雪白冰青霜花与淡金花蕊（近景亦晶莹清透）
  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.052, 0.14, 5));
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
  const bloomSpots = [
    { x: 0.0,   y: 1.04, z: 0.0,   sc: 1.15 },
    { x: 0.20,  y: 0.94, z: 0.10,  sc: 0.92 },
    { x: -0.20, y: 0.93, z: 0.12,  sc: 0.90 },
    { x: 0.12,  y: 0.92, z: -0.20, sc: 0.88 },
    { x: -0.14, y: 0.95, z: -0.17, sc: 0.94 },
  ];
  const blooms = [];
  for (let b = 0; b < bloomSpots.length; b++) {
    const bs = bloomSpots[b];
    const bg = new THREE.Group();
    bg.position.set(bs.x, bs.y, bs.z);
    bg.scale.setScalar(bs.sc);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + seed * 0.5 + b;
      const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? mats.frostPetalWhite : mats.frostPetalCyan);
      pet.position.set(Math.cos(a) * 0.058, 0.01, Math.sin(a) * 0.058);
      pet.rotation.z = -Math.cos(a) * 0.95;
      pet.rotation.x = Math.sin(a) * 0.95;
      bg.add(pet);
    }
    const stamen = new THREE.Mesh(stamenGeo, mats.gold);
    stamen.position.y = 0.03;
    bg.add(stamen);
    root.add(bg);
    blooms.push({ group: bg, baseY: bs.y, phase: seed + b * 1.1 });
  }

  return {
    group: root,
    update(elapsed, env) {
      foliage.update(elapsed, env);
      for (let i = 0; i < blooms.length; i++) {
        const bl = blooms[i];
        bl.group.rotation.y = Math.sin(elapsed * 1.1 + bl.phase) * 0.14;
      }
    },
  };
}

/**
 * R6：圣阿斯拉战旗与王都皇家纹章立杆（精雕 20 段雪瓷柱础 + 银金立杆 + H.createHeraldicBannerMesh + 接触阴影）
 */
function buildStandingRoyalBanner(THREE, tracker, H, mats, {
  phase = 0,
  textureKey = 'banner_asra_combat',
  width = 0.72,
  height = 1.44,
} = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 0.96,
    d: 0.96,
    opacity: 0.40,
    y: 0.009,
    color: 0x0b1630,
    shape: 'oval',
  }));

  const footProfile = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.18, 0.13),
    new THREE.Vector2(0.10, 0.22),
    new THREE.Vector2(0.04, 0.28),
  ];
  const foot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(footProfile, 20)), mats.porcelainMarble);
  const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.014, 8, 20)), mats.gold);
  footGold.rotation.x = Math.PI * 0.5;
  footGold.position.y = 0.13;
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 2.55, 12)), mats.midnightMetal);
  pole.position.y = 1.42;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), mats.gold);
  finial.scale.set(0.85, 1.5, 0.85);
  finial.position.y = 2.78;
  root.add(foot, footGold, pole, finial);

  const banner = typeof H.createHeraldicBannerMesh === 'function'
    ? H.createHeraldicBannerMesh(tracker, {
        textureKey,
        width,
        height,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.052,
        withRod: true,
        withFringe: true,
        withBrackets: true,
        goldColor: 0xe5c16b,
        anchor: 'top',
      })
    : H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width,
        height,
        primaryColor: '#1658eb',
        accentColor: '#e5c16b',
        emblem: 'crystal',
        pleats: 3,
        foldDepth: 0.055,
        swallowtail: false,
        fringe: true,
        withRod: true,
        anchor: 'top',
      });
  if (banner.clothMat && banner.artTex) {
    banner.clothMat.emissiveMap = banner.artTex;
    banner.clothMat.emissive = new THREE.Color(0xdbeafe);
    banner.clothMat.emissiveIntensity = 0.12;
  }
  banner.position.set(0, 2.58, 0.06);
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

  // 严格统一色彩语言：雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#7dd3fc) · 均衡香槟金 (#f4d78e)
  const mats = {
    porcelainMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f8ff,
      ...(marblePbr ? {
        bumpMap: marblePbr.bumpMap,
        bumpScale: 0.012,
        normalMap: marblePbr.normalMap,
        roughnessMap: marblePbr.roughnessMap,
      } : {}),
      roughness: 0.34,
      metalness: 0.05,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.05,
    })),
    silverPorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.26,
      metalness: 0.44,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.08,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.34,
      metalness: 0.20,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.16,
    })),
    royalBlueLacquer: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a56e0,
      roughness: 0.26,
      metalness: 0.38,
      emissive: new THREE.Color(0x1658eb),
      emissiveIntensity: 0.14,
    })),
    midnightMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1f3666,
      roughness: 0.34,
      metalness: 0.56,
      emissive: new THREE.Color(0x0f1f44),
      emissiveIntensity: 0.14,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4d78e,
      roughness: 0.28,
      metalness: 0.62,
      emissive: new THREE.Color(0x8f6b24),
      emissiveIntensity: 0.28,
    })),
    icePrism: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.56,
      roughness: 0.08,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    })),
    iceCoreSoft: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.52,
      roughness: 0.14,
    })),
    frostPetalWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.40,
      roughness: 0.24,
      metalness: 0.04,
    })),
    frostPetalCyan: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4f1ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.46,
      roughness: 0.18,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 1. R5 ① 悬浮法杖陈列柱群（极北圣晶杖 / 晦轮杖 / 冰晶演武杖）
  // ==========================================================================
  const staffTrio = buildFloatingStaffPedestalTrio(THREE, tracker, H, worldTex, mats);
  group.add(staffTrio.group);

  // ==========================================================================
  // 2. R5 ② 圣殿哥特星穹谱录鎏金星镜碑（东后翼对称落位 x=+5.95, z=-3.75）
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
  // 5. R6 次级微细节：6 尊高足雪瓷霜花宝瓶 + 4 面皇家蓝金流苏短旗（全距 >= 1.84m，零杂物散落）
  // ==========================================================================
  const planterCoords = [
    [-6.45,  -7.25],
    [6.45,   -7.25],
    [-13.15, -3.65],
    [13.15,  -3.65],
    [-9.55,   3.95],
    [9.55,    3.95],
  ];
  const planters = planterCoords.map(([px, pz], idx) => {
    const pl = buildFrostBloomPlanter(THREE, tracker, H, mats, { seed: idx + 1 });
    pl.group.position.set(px, 0, pz);
    group.add(pl.group);
    return pl;
  });

  // 4 面交替织锦立旗（banner_asra_combat 1:2 与 crest_royal_capital 1:1 交替，外圈环侍保持中央对决场 100% 视野澄澈）
  const bannerSpecs = [
    { x: -9.35, z: -5.35, ry: 0.36,  phase: 0.0, key: 'banner_asra_combat',  w: 0.72, h: 1.44 },
    { x: -4.25, z: -6.80, ry: 0.14,  phase: 1.5, key: 'crest_royal_capital', w: 0.88, h: 0.90 },
    { x: 4.25,  z: -6.80, ry: -0.14, phase: 2.8, key: 'banner_asra_combat',  w: 0.72, h: 1.44 },
    { x: 9.35,  z: -5.35, ry: -0.36, phase: 4.1, key: 'crest_royal_capital', w: 0.88, h: 0.90 },
  ];
  const royalBanners = bannerSpecs.map((bs) => {
    const b = buildStandingRoyalBanner(THREE, tracker, H, mats, {
      phase: bs.phase,
      textureKey: bs.key,
      width: bs.w,
      height: bs.h,
    });
    b.group.position.set(bs.x, 0, bs.z);
    b.group.rotation.y = bs.ry;
    group.add(b.group);
    return b;
  });

  // 单批次 InstancedMesh：最外圈边沿 36 枚纤细星霜微晶星屑（中央星雪镜面 100% 澄澈无杂物）
  const FLECK_COUNT = isSoftware ? 18 : 36;
  const fleckGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.24,
  }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, FLECK_COUNT);
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const fleckPalette = [0xeef6ff, 0x7dd3fc, 0xbae6fd, 0xf4d78e];
  let fSeed = 6151;
  const fRnd = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };
  for (let i = 0; i < FLECK_COUNT; i++) {
    const a = (i / FLECK_COUNT) * Math.PI * 2 + fRnd() * 0.2;
    const rad = 13.8 + fRnd() * 2.4;
    const sc = 0.55 + fRnd() * 0.75;
    tmpDummy.position.set(Math.cos(a) * rad, 0.020 + fRnd() * 0.025, Math.sin(a) * rad);
    tmpDummy.rotation.set(fRnd() * 0.5, fRnd() * Math.PI * 2, fRnd() * 0.5);
    tmpDummy.scale.set(sc * 1.0, sc * 0.36, sc * 0.85);
    tmpDummy.updateMatrix();
    fleckInst.setMatrixAt(i, tmpDummy.matrix);
    tmpCol.setHex(fleckPalette[i % fleckPalette.length]);
    fleckInst.setColorAt(i, tmpCol);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  if (fleckInst.instanceColor) fleckInst.instanceColor.needsUpdate = true;
  group.add(fleckInst);

  // ==========================================================================
  // 6. R7 局部螺旋晶尘流光（法杖陈列柱群 + 星镜碑上空）
  // ==========================================================================
  const staffMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 24 : 48,
    width: 4.0,
    height: 3.2,
    depth: 2.0,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e, 0xbae6fd],
    size: 16,
    opacity: 0.56,
    speed: 0.26,
    seed: 811,
  });
  staffMotes.position.set(-5.85, 2.35, -3.75);
  group.add(staffMotes);

  const mirrorMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 20 : 38,
    width: 2.6,
    height: 2.8,
    depth: 1.6,
    colors: [0xeef6ff, 0x7dd3fc, 0xf4d78e],
    size: 15,
    opacity: 0.50,
    speed: 0.22,
    seed: 827,
  });
  mirrorMotes.position.set(5.95, 2.25, -3.65);
  group.add(mirrorMotes);

  // ==========================================================================
  // 7. R8 3 处原著感 [E] 微交互（严格在 walkBounds 内，距所有既有出口/交互 >= 3.14m）
  // ==========================================================================
  const staffLore = [
    '极北圣晶杖静静悬在雪瓷立柱之上，杖首冰棱清澈得像冬晨初雪。在梦里握起它时，魔力流转比平日轻快许多，仿佛连增幅后的余韵也柔和了半分。',
    '左侧的晦轮杖泛着沉静的暮金微光。纵使杖名带着日蚀的旧典，落到希尔维亚手中却只余澄澈安稳的魔力回路——不必惊涛骇浪，够护住身边人便好。',
    '右侧的冰晶演武杖还留着圣阿斯拉结界场上的细微霜痕。从最初笨拙凝出第一颗水球，到能在梦境里从容接下众人的剑与风，原来已经走了这么远。',
  ];

  const chronicleLore = [
    '鎏金哥特星镜上浮着四象限纹章星纹：贝阿特丽丝的火凤剑锋总爱抢先半拍，爱丽丝的疾风步会在第三息绕向身侧——梦里的切磋，倒把她们的小习惯记得一清二楚。',
    '星盘下弧刻着几枚月相与短注：诺艾儿的星辉护壁最怕沉不住气，艾诺导师的六棱寒枪讲究澄明借力。比起硬碰硬，留一分余地反而看得更真切。',
    '星霜谱录星镜深处尚留半泓空明，像是在等下一次心血来潮的夜半演武。毕竟切磋归切磋，打完这一场，醒来还是得好好睡个懒觉。',
  ];

  const teaTableLore = [
    '雪瓷茶壶里的伯爵红茶还冒着细细热气，三层茶点架摆得一丝不苟。就算身在梦境决斗场，希尔维亚也绝不肯亏待中场歇脚的下午茶。',
    '整齐压在寒晶镇纸下的战术手札画着魔战循环的拍点记号：“一阶盈溢顺手就好，非到紧要关头，不必次次拉满星霜极限——省些魔力，才算悠闲。”',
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
        const pulseCol = idx === 1 ? 0xf4d78e : idx === 2 ? 0x93c5fd : 0x7dd3fc;
        staffTrio.focusStaff(idx);
        sfx('crystal');
        pulse({ color: pulseCol, intensity: 3.4, x: -5.85, y: 2.4, z: -3.65 });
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
        pulse({ color: 0x7dd3fc, intensity: 3.2, x: 5.95, y: 2.1, z: -3.75 });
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
        pulse({ color: 0xf4d78e, intensity: 2.8, x: 7.25, y: 1.25, z: 2.58 });
        msg(teaTableLore[teaIdx % teaTableLore.length], 4800);
        teaIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置地面星霜引导符印
  const markerColors = [0x7dd3fc, 0xf4d78e, 0x93c5fd];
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

    fleckMat.emissiveIntensity = 0.52 + nightF * 0.28 + 0.14 * Math.sin(safeEl * 2.4) + flash * 0.75;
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
