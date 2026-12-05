(function(global){
'use strict';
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

const SCENE_META = {
  id: 'capital_belltower',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.2, fov: 37, lookY: 2.4, minX: -14.5, maxX: 14.5 },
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
 * 专属纹理 3：旧书报亭墨绿铁皮镶金招牌
 */
function createNewsstandSignTexture(THREE, tracker) {
  const w = 512;
  const h = 192;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#12312a');
  bg.addColorStop(0.5, '#194037');
  bg.addColorStop(1, '#0d221d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 雨渍斑驳质感
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = 'rgba(8,14,16,0.18)';
    ctx.fillRect((i * 47) % w, 0, 3 + (i % 4), 45 + (i % 6) * 20);
  }

  // 鎏金双边框
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(245,215,120,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.fillStyle = '#f8e3a3';
  ctx.font = 'bold 46px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('暮钟旧书报亭', w * 0.5, h * 0.43);

  ctx.fillStyle = '#a7d8c9';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('CAPITAL CHRONICLES · EST. 412', w * 0.5, h * 0.76);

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
 * 专属纹理 5：维多利亚蓝黑搪瓷路牌
 */
function createAlleySignTexture(THREE, tracker, line1, line2) {
  const w = 320;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#131d31';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // 边角锈迹
  ctx.fillStyle = 'rgba(146,64,14,0.38)';
  ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w - 16, h - 16, 16, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 30px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, w * 0.5, h * 0.42);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(line2, w * 0.5, h * 0.75);

  const tex = new THREE.CanvasTexture(c);
  return tracker.tex(configureTex(THREE, tex, { repeat: false, srgb: true }));
}

/* ============================================================================
 * 自定义 GLSL Shader：镜面雨洼（支持暗语浮现 / 路灯拉长倒影 / 雨滴涟漪）
 * ============================================================================ */

function createMirrorPuddle(THREE, tracker, {
  radiusX = 2.6,
  radiusZ = 1.35,
  cipherTex = null,
  seed = 1.0,
  isHero = false,
} = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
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
        // 有机不规则水洼轮廓，摆脱僵硬椭圆感
        float edgeMod = 0.84
          + 0.09 * sin(ang * 3.0 + uSeed * 1.7)
          + 0.06 * cos(ang * 5.0 - uSeed * 2.3)
          + 0.03 * sin(ang * 8.0 + uSeed);
        float dist = length(p) / edgeMod;
        float mask = 1.0 - smoothstep(0.76, 1.0, dist);
        if (mask <= 0.005) discard;

        // 微波畸变
        vec2 waveOff = vec2(
          sin(vUv.y * 28.0 + uTime * 2.6 + uSeed) * 0.008,
          cos(vUv.x * 24.0 - uTime * 2.1) * 0.008
        ) * (0.45 + uRain * 0.9);

        // 冷深夜空镜面底色
        vec3 skyRefl = mix(vec3(0.24, 0.34, 0.50), vec3(0.05, 0.10, 0.20), uNight);
        vec3 deepEdge = vec3(0.02, 0.04, 0.09);
        vec3 col = mix(deepEdge, skyRefl, smoothstep(1.0, 0.15, dist));

        // 暖黄瓦斯路灯拉长波光倒影
        float lx = abs(p.x + sin(p.y * 12.0 + uTime * 3.2 + uSeed) * 0.08);
        float lampColumn = exp(-lx * lx * 9.5) * exp(-p.y * p.y * 1.6);
        float lampShimmer = 0.72 + 0.28 * sin(p.y * 34.0 - uTime * 4.2 + p.x * 8.0);
        vec3 warmLamp = vec3(1.0, 0.76, 0.38) * lampColumn * lampShimmer * (0.48 * uLampBoost);
        col += warmLamp;

        // 闪电划过水洼
        col += vec3(0.72, 0.86, 1.0) * uLightning * 0.85 * mask;

        // 随机雨滴同心圆涟漪
        float rainAmt = clamp(uRain, 0.0, 1.0);
        if (rainAmt > 0.04) {
          vec2 gridUv = vUv * (5.5 + uSeed * 0.4);
          vec2 cell = floor(gridUv);
          vec2 f = fract(gridUv) - 0.5;
          float h = hash21(cell + uSeed);
          float phase = fract(uTime * (0.85 + rainAmt * 0.75) + h * 6.283);
          float r = length(f);
          float ring = smoothstep(0.038, 0.0, abs(r - phase * 0.46)) * (1.0 - phase);
          col += vec3(0.68, 0.86, 1.0) * ring * rainAmt * 0.62;
        }

        // 探测交互扩散银蓝波纹
        float dt = uTime - uPulseTime;
        if (dt >= 0.0 && dt < 4.2) {
          float rad1 = dt * 0.34;
          float rad2 = max(0.0, dt - 0.45) * 0.32;
          float rLen = length(p) * 0.55;
          float w1 = smoothstep(0.032, 0.0, abs(rLen - rad1)) * (1.0 - dt / 4.2);
          float w2 = smoothstep(0.026, 0.0, abs(rLen - rad2)) * max(0.0, 1.0 - (dt - 0.45) / 3.75);
          col += vec3(0.55, 0.90, 1.0) * (w1 * 1.15 + w2 * 0.85);
        }

        // 暗语铭文镜面浮现层（核心大水洼专属）
        if (uHasCipher > 0.5 && uCipherReveal > 0.01) {
          vec2 cuv = clamp(vUv + waveOff * 1.35, 0.0, 1.0);
          vec4 cSample = texture2D(uCipherTex, cuv);
          float glowBreath = 0.86 + 0.14 * sin(uTime * 5.2);
          vec3 cipherCol = mix(vec3(0.35, 0.84, 1.0), vec3(0.95, 0.98, 1.0), cSample.r);
          col += cipherCol * cSample.a * uCipherReveal * 1.45 * glowBreath;
        }

        // 水洼边缘柔和湿润过渡与菲涅尔亮边
        float rim = smoothstep(0.55, 0.86, dist) * mask;
        col += vec3(0.35, 0.48, 0.68) * rim * 0.16;

        float alpha = mask * (0.78 + uRain * 0.16 + uCipherReveal * 0.12);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return { mesh, mat };
}

/* ============================================================================
 * 场景核心构建入口
 * ============================================================================ */

function buildScene(THREE, ctx) {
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
   * 共享基础材质（全套 PBR 法线 + 粗糙度可选链挂装，绝不将 worldTex 共享贴图塞入 tracker.tex）
   * -------------------------------------------------------------------------- */
  const cobbleRaw = worldTex?.wetCobble?.() || {};
  const cobbleMap = cloneTex(THREE, tracker, cobbleRaw?.map, 16, 4.4, true);
  const cobbleRoughMap = cloneTex(THREE, tracker, cobbleRaw?.roughnessMap, 16, 4.4, false);

  // 湿润鹅卵石路面：挂装全套 cobble PBR 法线 + 粗糙度 + 颜色贴图
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cobbleMap,
    roughnessMap: cobbleRoughMap,
    color: 0x62738c,
    roughness: 0.24,
    metalness: 0.16,
  }, 'cobble', 16, 4.4, { normalStrength: 1.18, useRoughness: false })));
  wetStoneMaterials.push({ mat: groundMat, dryRough: 0.42, wetRough: 0.11 });

  const darkStoneTexA = cloneTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 2.4, 3.6, true);
  const darkStoneTexB = cloneTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 1.8, 5.2, true);
  const timberDarkTex = cloneTex(THREE, tracker, worldTex?.halfTimberWall?.('#8c8882', '#221d1a'), 2.0, 2.2, true);
  const slateTex = cloneTex(THREE, tracker, worldTex?.slateRoof?.('#1b2944'), 3.0, 2.0, true);
  const woodDarkTex = cloneTex(THREE, tracker, worldTex?.woodPlanks?.('dark')?.map, 1.5, 1.5, true);

  const stoneFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexA,
    color: 0x6d7788,
    roughness: 0.78,
    metalness: 0.08,
  }, 'ashlar', 2.4, 3.6, { normalStrength: 0.95 })));
  wetStoneMaterials.push({ mat: stoneFacadeMat, dryRough: 0.82, wetRough: 0.44 });

  const belltowerStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: darkStoneTexB,
    color: 0x626c80,
    roughness: 0.74,
    metalness: 0.1,
  }, 'ashlar', 2.2, 4.8, { normalStrength: 1.02 })));
  wetStoneMaterials.push({ mat: belltowerStoneMat, dryRough: 0.78, wetRough: 0.4 });

  const timberFacadeMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: timberDarkTex,
    color: 0x8e939b,
    roughness: 0.82,
    metalness: 0.05,
  }, 'plaster', 2.2, 2.4, { normalStrength: 0.68 })));

  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4b5568,
    roughness: 0.68,
    metalness: 0.12,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.78 })));
  wetStoneMaterials.push({ mat: trimStoneMat, dryRough: 0.72, wetRough: 0.34 });

  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x5c677d,
    roughness: 0.64,
    metalness: 0.12,
  }, 'ashlar', 1.5, 1.5, { normalStrength: 0.88 })));
  wetStoneMaterials.push({ mat: quoinStoneMat, dryRough: 0.7, wetRough: 0.32 });

  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: slateTex,
    color: 0x4c5d78,
    roughness: 0.52,
    metalness: 0.18,
  }, 'ashlar', 6.0, 4.0, { normalStrength: 0.82 })));
  wetStoneMaterials.push({ mat: slateRoofMat, dryRough: 0.62, wetRough: 0.22 });

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1a202c,
    roughness: 0.4,
    metalness: 0.84,
  }, 'ashlar', 2.5, 2.5, { normalStrength: 0.48 })));
  wetStoneMaterials.push({ mat: darkIronMat, dryRough: 0.44, wetRough: 0.18 });

  const rustCopperMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3b635a,
    roughness: 0.56,
    metalness: 0.58,
  }, 'ashlar', 2.0, 4.0, { normalStrength: 0.55 })));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd4a94e,
    roughness: 0.3,
    metalness: 0.88,
  }, 'marble', 2.0, 2.0, { normalStrength: 0.24, useRoughness: false })));

  // 大铜钟古旧青铜材质（带锤击古铜 PBR 法线与湿润光泽）
  const castBronzeBellMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x5c4a32,
    roughness: 0.38,
    metalness: 0.82,
  }, 'ashlar', 3.0, 2.0, { normalStrength: 0.52 })));

  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: woodDarkTex,
    color: 0x5c4030,
    roughness: 0.76,
  }, 'walnut', 1.6, 1.6, { normalStrength: 0.82 })));

  const recessDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.94,
    metalness: 0.04,
  }));

  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true),
    emissiveMap: worldTex?.windowPanes?.(true),
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.95,
    roughness: 0.18,
  }));

  const coldWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(false),
    emissiveMap: worldTex?.windowPanes?.(false),
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.52,
    roughness: 0.18,
  }));

  const darkGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.14,
    metalness: 0.35,
  }));

  // 专属纹理实例化
  const thirteenClockTex = createThirteenClockTexture(THREE, tracker);
  const cipherTex = createPuddleCipherTexture(THREE, tracker);
  const newsstandSignTex = createNewsstandSignTexture(THREE, tracker);
  const newspaperTex = createNewspaperTexture(THREE, tracker);
  const laneSignTex = createAlleySignTexture(THREE, tracker, '钟楼雨巷', 'OLD BELLTOWER LANE');
  const plazaSignTex = createAlleySignTexture(THREE, tracker, '星辰祭广场 ↑', 'STAR FESTIVAL PLAZA');

  /* ==========================================================================
   * 阶段一（精制）：湿滑青石板主暗巷、路缘暗沟、5 处积水洼与出口传送点
   * ========================================================================== */

  // 1. 主暗巷地面与后延广场基底
  const mainRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 15.5)), groundMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.position.set(0, 0, -1.8);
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

  // 4. 5 处形态各异的镜面积水洼（含路灯下核心暗语大水洼 x: -5.2, z: 0.4）
  const puddles = [];
  const puddleSpecs = [
    { x: -15.4, z: 0.9, rx: 1.9, rz: 0.95, seed: 1.3, isHero: false },
    { x: -5.2, z: 0.4, rx: 2.75, rz: 1.48, seed: 2.7, isHero: true },
    { x: 0.6, z: 1.35, rx: 1.65, rz: 0.85, seed: 4.1, isHero: false },
    { x: 7.4, z: 0.7, rx: 2.15, rz: 1.05, seed: 5.8, isHero: false },
    { x: 13.8, z: 1.15, rx: 1.85, rz: 0.92, seed: 7.2, isHero: false },
  ];
  let heroPuddle = null;
  puddleSpecs.forEach((sp) => {
    const pd = createMirrorPuddle(THREE, tracker, {
      radiusX: sp.rx,
      radiusZ: sp.rz,
      cipherTex,
      seed: sp.seed,
      isHero: sp.isHero,
    });
    pd.mesh.position.set(sp.x, 0.024, sp.z);
    group.add(pd.mesh);
    puddles.push(pd);
    if (sp.isHero) heroPuddle = pd;
  });

  // 核心大水洼专用全息水光星图投影组 + 探测冰蓝点光源（PointLight #7）
  const cipherHoloGroup = new THREE.Group();
  cipherHoloGroup.position.set(-5.2, 0.05, 0.4);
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
  puddleCipherLight.position.set(-5.2, 1.15, 0.4);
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
      // 中央哥特石竖棂 + 尖拱 Y 形分叉窗花 + 上部玫瑰小环
      const mulH = Math.max(0.4, sH + (aH - sH) * 0.45);
      const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, mulH, depth * 0.45)), mat);
      mullion.position.set(0, mulH * 0.5, depth * 0.45);
      const trans = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ihw * 1.94, 0.075, depth * 0.42)), mat);
      trans.position.set(0, sH * 0.62, depth * 0.45);
      const rosetteR = Math.max(0.11, Math.min(ihw * 0.44, (aH - sH) * 0.32));
      const rosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rosetteR, 0.038, 6, 16)), mat);
      rosette.position.set(0, sH + (aH - sH) * 0.48, depth * 0.48);
      fg.add(mullion, trans, rosette);

      [-1, 1].forEach((side) => {
        const yStrut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, Math.max(0.35, (aH - sH) * 0.72), depth * 0.4)), mat);
        yStrut.position.set(side * ihw * 0.36, sH + (aH - sH) * 0.2, depth * 0.45);
        yStrut.rotation.z = side * -0.45;
        fg.add(yStrut);
      });
    }

    return fg;
  }

  /** 哥特构件②：深凹尖拱窗（深邃石框凹龛 + 尖拱玻璃窗 + 滴水石台 + 铁艺花栏） */
  function buildGothicPointedWindow({ width = 1.0, height = 1.72, glassMat = darkGlassMat, hasIronRail = false }) {
    const wg = new THREE.Group();
    const outerW = width + 0.34;
    const springH = height * 0.62;
    const apexH = height;

    // 1. 深凹暗影退台与尖拱形状发光玻璃
    const archGlassShape = new THREE.Shape();
    const ghw = width * 0.48;
    archGlassShape.moveTo(-ghw, 0);
    archGlassShape.lineTo(ghw, 0);
    archGlassShape.lineTo(ghw, springH);
    archGlassShape.quadraticCurveTo(ghw * 0.94, apexH - 0.08, 0, apexH);
    archGlassShape.quadraticCurveTo(-ghw * 0.94, apexH - 0.08, -ghw, springH);
    archGlassShape.closePath();

    const recessBack = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(archGlassShape, { depth: 0.06, bevelEnabled: false })),
      recessDarkMat
    );
    recessBack.position.z = -0.02;
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(archGlassShape)), glassMat);
    glassMesh.position.z = 0.055;
    wg.add(recessBack, glassMesh);

    // 2. 外凸深凹尖拱石框 + 滴水眉线 + 哥特窗花石棂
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
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(outerW + 0.18, 0.16, 0.4)), quoinStoneMat);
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
        bar.position.set(b * (width * 0.2), 0.3, 0.3);
        const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.09, 4)), darkIronMat);
        spear.position.set(b * (width * 0.2), 0.62, 0.3);
        wg.add(bar, spear);
      }
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.036, 0.04)), darkIronMat);
      topRail.position.set(0, 0.56, 0.3);
      wg.add(topRail);
    }

    return wg;
  }

  /** 哥特构件③：深凹两层套叠尖拱石门（深邃石券门洞 + 包铁橡木双开门 + 石阶） */
  function buildGothicPointedDoor({ width = 1.48, height = 2.65 }) {
    const dg = new THREE.Group();
    // 外层尖拱石框（深 0.34m）+ 内层退进尖拱石框（形成真正深凹哥特门龛！）
    const outerArch = buildPointedGothicArchFrame({
      outerW: width + 0.56,
      outerH: height + 0.26,
      innerW: width + 0.14,
      springH: height * 0.62,
      apexH: height + 0.04,
      depth: 0.36,
      mat: quoinStoneMat,
      withHood: true,
      withTracery: false,
    });
    const innerArch = buildPointedGothicArchFrame({
      outerW: width + 0.22,
      outerH: height + 0.06,
      innerW: width - 0.14,
      springH: height * 0.6,
      apexH: height - 0.14,
      depth: 0.2,
      mat: trimStoneMat,
      withHood: false,
      withTracery: false,
    });
    innerArch.position.z = 0.02;
    dg.add(outerArch, innerArch);

    // 退进暗木大门板 + 锻铁长折页铰链 + 黄铜门环
    const doorShape = new THREE.Shape();
    const dhw = (width - 0.1) * 0.5;
    doorShape.moveTo(-dhw, 0);
    doorShape.lineTo(dhw, 0);
    doorShape.lineTo(dhw, height * 0.6);
    doorShape.quadraticCurveTo(dhw * 0.94, height - 0.18, 0, height - 0.1);
    doorShape.quadraticCurveTo(-dhw * 0.94, height - 0.18, -dhw, height * 0.6);
    doorShape.closePath();
    const doorMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(doorShape, { depth: 0.09, bevelEnabled: false })),
      darkWoodMat
    );
    doorMesh.position.z = 0.03;
    dg.add(doorMesh);

    // 门缝竖铁条与上下横铁铰链带
    const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, height * 0.85, 0.04)), darkIronMat);
    seam.position.set(0, height * 0.44, 0.125);
    dg.add(seam);
    [height * 0.24, height * 0.52].forEach((hy) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.24, 0.06, 0.035)), darkIronMat);
      strap.position.set(0, hy, 0.13);
      dg.add(strap);
    });
    [-0.16, 0.16].forEach((rx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.015, 6, 12)), brassMat);
      ring.position.set(rx, 1.15, 0.15);
      dg.add(ring);
    });

    // 双层石阶
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.66, 0.2, 0.72)), trimStoneMat);
    step1.position.set(0, 0.1, 0.34);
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
    x: -16.8, z: -6.2, w: 6.4, h: 11.4, d: 4.8,
    useHalfTimber: true, floors: 3, cols: 3,
    warmMask: ['dark', 'warm', 'dark', 'cold', 'dark', 'warm'],
    hasBalcony: false, hasChimney: true,
  });

  // 西端石砌街口哥特尖拱门框（导向王都中央材料市场）
  const westArchGroup = new THREE.Group();
  westArchGroup.position.set(-19.8, 0, -0.2);
  const wPillarN = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 5.2, 0.95)), trimStoneMat);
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
    x: -10.0, z: -6.3, w: 6.8, h: 12.6, d: 5.0,
    useHalfTimber: false, floors: 4, cols: 3,
    warmMask: ['warm', 'dark', 'cold', 'dark', 'warm', 'dark', 'cold', 'dark', 'warm'],
    hasBalcony: true, hasChimney: true,
  });

  // 3 号老宅：跨街哥特尖拱过街楼（底层中空通往星辰祭广场 x: -2.0）
  const archHouse = new THREE.Group();
  archHouse.position.set(-2.0, 0, -6.2);
  const leftPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 4.8, 5.4)), stoneFacadeMat);
  leftPier.position.set(-2.65, 2.4, 0);
  const rightPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 4.8, 5.4)), stoneFacadeMat);
  rightPier.position.set(2.65, 2.4, 0);
  // 跨楼上层主体 + 隅石 + 三层檐口 + 排水石兽
  const archUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.4, 8.4, 5.4)), timberFacadeMat);
  archUpper.position.set(0, 4.8 + 4.2, 0);
  archUpper.castShadow = true;
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.0, 0.38, 5.9)), quoinStoneMat);
  archCornice.position.set(0, 13.3, 0);
  const archRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(5.6, 2.8, 4)), slateRoofMat);
  archRoof.rotation.y = Math.PI * 0.25;
  archRoof.scale.set(1.15, 1, 0.85);
  archRoof.position.set(0, 14.8, 0);
  archHouse.add(leftPier, rightPier, archUpper, archCornice, archRoof);

  // 跨楼转角石隅石 + 屋檐排水石兽
  [-1, 1].forEach((side) => {
    for (let q = 0; q < 16; q++) {
      const qw = q % 2 === 0 ? 0.48 : 0.28;
      const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.54, 0.34)), quoinStoneMat);
      quoin.position.set(side * (3.7 - qw * 0.3), 0.7 + q * 0.76, 2.66);
      archHouse.add(quoin);
    }
    const garg = buildGargoyleSpout(0.95, quoinStoneMat);
    garg.position.set(side * 3.55, 13.22, 2.85);
    garg.rotation.y = side * 0.34;
    archHouse.add(garg);
  });

  // 通道正面与内侧立体尖拱石框 + 3 道哥特拱肋 + 拱心石
  const frontPointedPortal = buildPointedGothicArchFrame({
    outerW: 4.15, outerH: 5.05, innerW: 3.16, springH: 3.1, apexH: 4.68,
    depth: 0.44, mat: quoinStoneMat, withHood: true, withTracery: false,
  });
  frontPointedPortal.position.set(0, 0.0, 2.48);
  archHouse.add(frontPointedPortal);

  for (let r = 0; r < 3; r++) {
    const rz = 2.1 - r * 2.1;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.24, 10, 24, Math.PI)), trimStoneMat);
    rib.position.set(0, 3.25, rz);
    archHouse.add(rib);
  }
  const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.62, 0.44)), quoinStoneMat);
  keystone.position.set(0, 4.92, 2.74);
  archHouse.add(keystone);

  // 通道深处通往星辰祭广场的微暖深巷与遥远节庆灯火
  const tunnelFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 11.5)), groundMat);
  tunnelFloor.rotation.x = -Math.PI * 0.5;
  tunnelFloor.position.set(0, 0.012, -3.5);
  archHouse.add(tunnelFloor);

  // 拱顶悬挂的随风轻晃铁链风灯
  const archLanternPivot = new THREE.Group();
  archLanternPivot.position.set(0, 4.7, 1.55);
  const alChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6)), darkIronMat);
  alChain.position.y = -0.47;
  const alGlassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xffedd5,
    emissive: new THREE.Color(0xf472b6),
    emissiveIntensity: 2.0,
    roughness: 0.15,
  }, 'marble', 1, 1, { normalStrength: 0.25 })));
  const alHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.13, 0.36, 6)), alGlassMat);
  alHead.position.y = -1.06;
  const alCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.2, 6)), darkIronMat);
  alCap.position.y = -0.82;
  const alHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xf472b6,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const alHalo = new THREE.Sprite(alHaloMat);
  alHalo.position.y = -1.06;
  alHalo.scale.set(2.4, 2.4, 1);
  archLanternPivot.add(alChain, alHead, alCap, alHalo);
  archHouse.add(archLanternPivot);

  // 跨楼二三层深凹尖拱窗与搪瓷指示牌
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const pMat = (row === 0 && col === 0) ? warmWinMat : (col === 1 ? coldWinMat : darkGlassMat);
      const aWin = buildGothicPointedWindow({
        width: 1.0,
        height: 1.65,
        glassMat: pMat,
        hasIronRail: row === 0,
      });
      aWin.position.set(col * 2.15, 6.15 + row * 3.15, 2.66);
      archHouse.add(aWin);
    }
  }
  const plazaSignBoard = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.65, 0.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: plazaSignTex, roughness: 0.45, metalness: 0.2 }))
  );
  plazaSignBoard.position.set(0, 5.42, 2.82);
  archHouse.add(plazaSignBoard);

  // 拱洞入口两侧黑铁维多利亚系马防撞柱（引导玩家穿过拱洞前往星辰祭广场）
  [-1.78, 1.78].forEach((bx) => {
    const bolShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.13, 0.92, 10)), darkIronMat);
    bolShaft.position.set(bx, 0.46, 3.02);
    const bolCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
    bolCap.position.set(bx, 0.96, 3.02);
    archHouse.add(bolShaft, bolCap);
  });
  group.add(archHouse);

  // 4 号老宅（紧贴旧钟楼西侧的斑驳阴暗石宅，隐藏密信砖洞与铸铁信箱）
  buildVictorianHouse({
    x: 4.1, z: -6.1, w: 5.2, h: 11.8, d: 4.6,
    useHalfTimber: false, floors: 3, cols: 2,
    warmMask: ['dark', 'cold', 'warm', 'dark'],
    hasBalcony: false, hasChimney: true,
  });

  // 5 号老宅（东侧高宅，附着 Z 字形铸铁消防爬梯与生锈排水铜管）
  buildVictorianHouse({
    x: 16.4, z: -6.2, w: 7.2, h: 12.8, d: 5.0,
    useHalfTimber: true, floors: 4, cols: 3,
    warmMask: ['cold', 'dark', 'warm', 'dark', 'dark', 'warm', 'cold', 'dark', 'dark'],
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

  // --- A. 西段绿色铁皮斜檐旧书报亭（x: -11.6, z: -3.1）---
  const newsstand = new THREE.Group();
  newsstand.position.set(-11.6, 0, -3.15);

  const greenIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e473c,
    roughness: 0.46,
    metalness: 0.48,
  }));
  wetStoneMaterials.push({ mat: greenIronMat, dryRough: 0.52, wetRough: 0.22 });

  const boothBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 1.05, 1.55)), greenIronMat);
  boothBase.position.y = 0.525;
  const boothBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 2.85, 0.16)), greenIronMat);
  boothBack.position.set(0, 1.425, -0.72);
  const boothSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.8, 1.5)), greenIronMat);
  boothSideL.position.set(-1.64, 1.4, 0);
  const boothSideR = boothSideL.clone();
  boothSideR.position.x = 1.64;

  // 斜伸防雨绿铁皮屋檐
  const awning = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.95, 0.12, 2.35)), greenIronMat);
  awning.position.set(0, 2.95, 0.22);
  awning.rotation.x = 0.22;
  const awningTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.98, 0.18, 0.08)), brassMat);
  awningTrim.position.set(0, 2.68, 1.36);

  // 书报亭温暖内光背板与招牌
  const boothGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.05,
    roughness: 0.3,
  }));
  const boothWindow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.96, 1.48)), boothGlowMat);
  boothWindow.position.set(0, 1.85, -0.6);

  const newsSignMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.15, 0.88)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: newsstandSignTex, roughness: 0.42, metalness: 0.25 }))
  );
  newsSignMesh.position.set(0, 3.42, 0.42);
  newsstand.add(boothBase, boothBack, boothSideL, boothSideR, awning, awningTrim, boothWindow, newsSignMesh);

  // 书报亭台面三叠泛黄《王都晚报》与杂志架
  const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: newspaperTex,
    roughness: 0.84,
  }));
  [-1.05, -0.15, 0.82].forEach((px, idx) => {
    const stackH = 0.14 + idx * 0.05;
    const stack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, stackH, 0.44)), paperMat);
    stack.position.set(px, 1.05 + stackH * 0.5, 0.34);
    stack.rotation.y = (idx - 1) * 0.12;
    newsstand.add(stack);
  });

  // 亭外地面两张被雨打湿的散落报纸 + 躲雨木长凳
  const wetPaper1 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.38)), paperMat);
  wetPaper1.rotation.set(-Math.PI * 0.5, 0, 0.42);
  wetPaper1.position.set(-10.1, 0.025, -1.65);
  const wetPaper2 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 0.34)), paperMat);
  wetPaper2.rotation.set(-Math.PI * 0.5, 0, -0.68);
  wetPaper2.position.set(-9.55, 0.025, -1.35);
  group.add(wetPaper1, wetPaper2);

  const shelterBench = H.createWoodenBench(tracker, { scale: 0.92 });
  shelterBench.position.set(-8.6, 0, -2.55);
  group.add(shelterBench);

  // 书报亭旁斜靠着的一把湿润维多利亚长柄黑伞（充满雨夜千金悬疑电影氛围）
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(-9.72, 0.36, -2.42);
  umbrellaGroup.rotation.set(0.32, 0.45, -0.58);
  const umbCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.22,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));
  wetStoneMaterials.push({ mat: umbCanopyMat, dryRough: 0.38, wetRough: 0.14 });
  const umbCanopy = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.56, 0.24, 10, 1, true)), umbCanopyMat);
  umbCanopy.position.y = 0.24;
  const umbShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.88, 6)), brassMat);
  umbShaft.position.y = -0.06;
  const umbHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI)), darkWoodMat);
  umbHandle.position.set(0.055, -0.5, 0);
  umbHandle.rotation.z = Math.PI;
  umbrellaGroup.add(umbCanopy, umbShaft, umbHandle);
  group.add(umbrellaGroup);

  // 书报亭西侧壁：黄铜瓦斯街灯总闸箱（微交互 #4 的 3D 机关组件）
  const valveBox = new THREE.Group();
  valveBox.position.set(-1.76, 1.38, 0.35);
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
  const vLeverKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb91c1c, roughness: 0.35,
  })));
  vLeverKnob.position.y = 0.32;
  vLeverPivot.add(vLeverArm, vLeverKnob);

  const vStatusMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  }));
  const vStatusBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 8)), vStatusMat);
  vStatusBulb.position.set(0, 0.26, 0.17);
  valveBox.add(vBoxBody, vWheelGroup, vLeverPivot, vStatusBulb);
  newsstand.add(valveBox);
  group.add(newsstand);

  // 书报亭旁墙上的蓝黑搪瓷街道牌
  const laneSignMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.5, 0.6)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: laneSignTex, roughness: 0.45 }))
  );
  laneSignMesh.position.set(-14.6, 3.65, -3.76);
  group.add(laneSignMesh);

  // --- B. 暗巷铸铁旧信箱 & 松动砖石墙洞（微交互 #3，x: 2.8, z: -3.5）---
  const mailCorner = new THREE.Group();
  mailCorner.position.set(2.8, 0, -3.52);

  // 维多利亚暗红铸铁立式旧信箱
  const postboxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b1d24,
    roughness: 0.48,
    metalness: 0.56,
  }));
  const pbBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.3, 12)), darkIronMat);
  pbBase.position.set(-0.62, 0.15, 0.25);
  const pbBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.26, 1.15, 12)), postboxMat);
  pbBody.position.set(-0.62, 0.86, 0.25);
  const pbCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.31, 0.26, 12)), postboxMat);
  pbCap.position.set(-0.62, 1.56, 0.25);
  const pbSlot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.06, 0.08)), darkIronMat);
  pbSlot.position.set(-0.62, 1.24, 0.5);
  mailCorner.add(pbBase, pbBody, pbCap, pbSlot);

  // 墙面松动砖石暗格（交互时滑移并泄出琥珀微光）
  const brickHoleBackMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0b0d14,
  }));
  const brickHoleBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 0.36)), brickHoleBackMat);
  brickHoleBack.position.set(0.32, 1.24, -0.25);
  const looseBrick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.32, 0.26)), trimStoneMat);
  looseBrick.position.set(0.32, 1.24, -0.14);

  const holeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const holeGlow = new THREE.Sprite(holeGlowMat);
  holeGlow.position.set(0.32, 1.24, 0.06);
  holeGlow.scale.set(1.2, 1.2, 1);
  mailCorner.add(brickHoleBack, looseBrick, holeGlow);

  // 密信火漆蜡屑粒子（交互时飘旋飞落）
  const waxShards = [];
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    roughness: 0.38,
  }));
  for (let i = 0; i < 8; i++) {
    const sh = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), waxMat);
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
  letterGhost.position.set(0.32, 1.35, 0.22);
  mailCorner.add(letterGhost);
  group.add(mailCorner);

  // 4 号老宅与旧钟楼塔基石缝间的潮湿常春藤蔓（InstancedMesh 零额外渲染压力）
  const ivyCount = 110;
  const ivyGeo = tracker.geo(new THREE.IcosahedronGeometry(0.14, 0));
  const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x163829,
    roughness: 0.34,
    metalness: 0.08,
    flatShading: true,
  }));
  wetStoneMaterials.push({ mat: ivyMat, dryRough: 0.62, wetRough: 0.24 });
  const ivyInst = new THREE.InstancedMesh(ivyGeo, ivyMat, ivyCount);
  const ivyDummy = new THREE.Object3D();
  for (let i = 0; i < ivyCount; i++) {
    const onTower = i >= 58;
    const t = onTower ? (i - 58) / 52 : i / 58;
    const ix = onTower
      ? (7.15 + Math.sin(t * 14.0) * 0.45 + (i % 2 === 0 ? 0 : 4.85))
      : (1.9 + t * 4.5 + Math.sin(i * 1.9) * 0.35);
    const iy = onTower
      ? (0.6 + t * 8.2)
      : (1.2 + Math.abs(Math.sin(t * 7.2)) * 6.4);
    const iz = onTower ? (-3.45 + Math.cos(i) * 0.1) : (-3.76 + Math.sin(i) * 0.08);
    ivyDummy.position.set(ix, iy, iz);
    ivyDummy.rotation.set(i * 0.5, i * 0.8, i * 0.3);
    const sc = 0.75 + ((i * 37) % 10) * 0.08;
    ivyDummy.scale.set(sc * 1.25, sc * 0.78, sc * 0.55);
    ivyDummy.updateMatrix();
    ivyInst.setMatrixAt(i, ivyDummy.matrix);
  }
  ivyInst.instanceMatrix.needsUpdate = true;
  group.add(ivyInst);

  // --- C. 东侧 5 号老宅外墙：铸铁消防爬梯 & 生锈铜质排水管（微交互 #5，x: 15.2）---
  const pipeLadderGroup = new THREE.Group();
  pipeLadderGroup.position.set(15.2, 0, -3.65);

  // 生锈铜质排水主管道、屋檐雨水斗、墙箍与底部弯头
  const drainPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 11.4, 10)), rustCopperMat);
  drainPipe.position.set(0, 5.95, 0.08);
  const rainHopper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.12, 0.42, 6)), rustCopperMat);
  rainHopper.position.set(0, 11.75, 0.12);
  const bottomSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 8)), rustCopperMat);
  bottomSpout.rotation.x = 0.72;
  bottomSpout.position.set(0, 0.34, 0.26);
  pipeLadderGroup.add(drainPipe, rainHopper, bottomSpout);

  for (let y = 1.4; y <= 10.6; y += 2.2) {
    const clamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.025, 6, 14)), darkIronMat);
    clamp.rotation.x = Math.PI * 0.5;
    clamp.position.set(0, y, 0.08);
    pipeLadderGroup.add(clamp);
  }

  // Z 字形铸铁消防爬梯（两段直梯 + 铁艺休憩平台）
  const ladderX = 1.25;
  [-0.28, 0.28].forEach((ox) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 9.6, 6)), darkIronMat);
    rail.position.set(ladderX + ox, 6.2, 0.22);
    pipeLadderGroup.add(rail);
  });
  for (let r = 0; r < 22; r++) {
    const rung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 5)), darkIronMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(ladderX, 1.7 + r * 0.42, 0.22);
    pipeLadderGroup.add(rung);
  }
  // 中层消防铁平台
  const firePlatform = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.09, 0.95)), darkIronMat);
  firePlatform.position.set(ladderX + 0.4, 5.2, 0.46);
  const fireGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.04, 0.04)), darkIronMat);
  fireGuard.position.set(ladderX + 0.4, 6.1, 0.92);
  pipeLadderGroup.add(firePlatform, fireGuard);
  for (let p = -3; p <= 3; p++) {
    const gPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 5)), darkIronMat);
    gPost.position.set(ladderX + 0.4 + p * 0.32, 5.65, 0.92);
    pipeLadderGroup.add(gPost);
  }
  group.add(pipeLadderGroup);

  /* ==========================================================================
   * 阶段一 ~ 三（核心地标）：哥特四面镂空钟室旧钟楼（x: 9.8, z: -6.2）
   * 尖拱石框 + 悬荡大铜钟 + 雕花石栏 + 四面立体金针钟盘 + 八角石板瓦尖顶
   * ========================================================================== */

  const belltower = new THREE.Group();
  belltower.position.set(9.8, 0, -6.2);
  group.add(belltower);

  // 1. 厚重深灰石砌底座（y: 0 ~ 5.8）+ 四角哥特阶梯扶壁与石隅石 + 飞扶壁
  const btBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.4, 5.8, 5.4)), belltowerStoneMat);
  btBase.position.y = 2.9;
  btBase.castShadow = true;
  btBase.receiveShadow = true;
  belltower.add(btBase);

  const btPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.0, 0.76, 6.0)), trimStoneMat);
  btPlinth.position.y = 0.38;
  const btPlinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.76, 0.16, 5.76)), quoinStoneMat);
  btPlinthCap.position.y = 0.82;
  belltower.add(btPlinth, btPlinthCap);

  // 四角阶梯石扶壁 + 飞扶壁拱肋支撑中段塔身
  [[-2.78, 2.78], [2.78, 2.78], [-2.78, -2.78], [2.78, -2.78]].forEach(([bx, bz]) => {
    const b1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 5.6, 0.92)), trimStoneMat);
    b1.position.set(bx, 2.8, bz);
    const b1Slope = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 0.72, 4)), quoinStoneMat);
    b1Slope.rotation.y = Math.PI * 0.25;
    b1Slope.position.set(bx, 5.95, bz);
    const b2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 5.5, 0.68)), trimStoneMat);
    b2.position.set(bx * 0.92, 8.5, bz * 0.92);
    const b2Pin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 1.35, 4)), quoinStoneMat);
    b2Pin.rotation.y = Math.PI * 0.25;
    b2Pin.position.set(bx * 0.92, 11.9, bz * 0.92);
    belltower.add(b1, b1Slope, b2, b2Pin);

    // 塔身四角向上收束飞扶壁弧肋
    const flyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * 0.92, 10.6, bz * 0.92),
      new THREE.Vector3(bx * 0.78, 12.15, bz * 0.78),
      new THREE.Vector3(bx * 0.68, 13.0, bz * 0.68),
    ]);
    const flyArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(flyCurve, 10, 0.14, 6, false)), quoinStoneMat);
    belltower.add(flyArch);
  });

  // 塔基正面套叠【深凹尖拱哥特大门】+ 包铁橡木双开门
  const btPortal = buildGothicPointedDoor({ width: 2.15, height: 3.65 });
  btPortal.position.set(0, 0.0, 2.52);
  belltower.add(btPortal);

  // 垂挂塔底左侧的暗铃拉索（创意亮点① 的实体可交互铁链与黄铜拉环）
  const bellRopeGroup = new THREE.Group();
  bellRopeGroup.position.set(-1.72, 0, 2.95);
  const ropeChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 13.2, 6)), darkIronMat);
  ropeChain.position.y = 8.0;
  const ropeGuide = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.12, 0.03, 6, 14)), darkIronMat);
  ropeGuide.position.set(0, 2.55, -0.08);
  const ropeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.034, 8, 18)), brassMat);
  ropeRing.position.y = 1.32;
  const ropeGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ropeGlow = new THREE.Sprite(ropeGlowMat);
  ropeGlow.position.y = 1.32;
  ropeGlow.scale.set(1.15, 1.15, 1);
  bellRopeGroup.add(ropeChain, ropeGuide, ropeRing, ropeGlow);
  belltower.add(bellRopeGroup);

  // 2. 中段塔身（y: 5.8 ~ 11.2）+ 冰霜主题哥特尖拱彩窗与斜射体积光
  const btMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.65, 5.4, 4.65)), belltowerStoneMat);
  btMid.position.y = 8.5;
  btMid.castShadow = true;
  belltower.add(btMid);

  const btBelt1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.28, 0.36, 5.28)), quoinStoneMat);
  btBelt1.position.y = 5.85;
  const btBelt2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.32, 0.42, 5.32)), quoinStoneMat);
  btBelt2.position.y = 11.22;
  belltower.add(btBelt1, btBelt2);

  const btGothicWin = H.createGothicWindow(tracker, {
    width: 1.75,
    height: 4.15,
    theme: 'frost',
    shaft: true,
    shaftAngleX: 0.56,
    shaftAngleZ: -0.18,
    frameColor: 0x5d6a82,
  });
  btGothicWin.group.position.set(0, 8.55, 2.38);
  belltower.add(btGothicWin.group);

  // 3. 四面立体金针钟盘段（y: 11.2 ~ 14.9）+ 哥特尖顶钟眉 + 雕花金针 + 十三响蓝金星环
  const btClockDrum = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.86, 3.7, 4.86)), belltowerStoneMat);
  btClockDrum.position.y = 13.05;
  btClockDrum.castShadow = true;
  belltower.add(btClockDrum);

  // 钟盘层四角交替石隅石 + 上檐连拱线脚
  [[-2.42, 2.42], [2.42, 2.42], [-2.42, -2.42], [2.42, -2.42]].forEach(([qx, qz]) => {
    for (let q = 0; q < 5; q++) {
      const sz = q % 2 === 0 ? 0.44 : 0.3;
      const quoin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sz, 0.54, sz)), quoinStoneMat);
      quoin.position.set(qx, 11.65 + q * 0.68, qz);
      belltower.add(quoin);
    }
  });
  const btBelfrySill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.48, 0.42, 5.48)), quoinStoneMat);
  btBelfrySill.position.y = 14.92;
  belltower.add(btBelfrySill);

  const clockFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: thirteenClockTex,
    emissiveMap: thirteenClockTex,
    emissive: new THREE.Color(0xffe9b5),
    emissiveIntensity: 0.78,
    roughness: 0.24,
  }));

  // 四面巨型发光立体金针钟盘（正面为主交互盘 + 左右后三面立体同步装点）
  const clockSpecs = [
    { pos: [0, 13.08, 2.48], rotY: 0, main: true },
    { pos: [-2.48, 13.08, 0], rotY: -Math.PI * 0.5, main: false },
    { pos: [2.48, 13.08, 0], rotY: Math.PI * 0.5, main: false },
    { pos: [0, 13.08, -2.48], rotY: Math.PI, main: false },
  ];

  const clockRimStarMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  let hourHandPivot = null;
  let minHandPivot = null;
  let mainStarRing = null;

  /** 构造立体鎏金镂空雕花钟表指针（零扁平黑棍！） */
  function createFiligreeGoldHand(length, width, isMinute) {
    const hg = new THREE.Group();
    // 主金针杆 + 尾部平衡菱形配重
    const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.85, length * 0.24, 4)), brassMat);
    tail.rotation.z = Math.PI;
    tail.position.y = -length * 0.14;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, length * 0.84, 0.048)), brassMat);
    shaft.position.y = length * 0.4;
    // 中段镂空鎏金雕花菱环
    const filigreeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 1.15, 0.024, 6, 12)), brassMat);
    filigreeRing.position.y = length * (isMinute ? 0.62 : 0.54);
    // 锋锐金矛尖端
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.95, length * 0.28, 4)), brassMat);
    tip.position.y = length * 0.92;
    hg.add(tail, shaft, filigreeRing, tip);
    return hg;
  }

  const studGoldGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  clockSpecs.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
    cg.rotation.y = cs.rotY;

    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.54, 40)), clockFaceMat);
    const ironBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.62, 0.14, 10, 36)), darkIronMat);
    const brassOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.5, 0.052, 8, 36)), brassMat);
    brassOuterRing.position.z = 0.045;
    const brassInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.025, 6, 32)), brassMat);
    brassInnerRing.position.z = 0.045;
    cg.add(disc, ironBezel, brassOuterRing, brassInnerRing);

    // 12 枚立体鎏金罗马时刻铆钉 + 神秘 XIII 冰蓝晶钉
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const st = new THREE.Mesh(studGoldGeo, brassMat);
      st.position.set(Math.sin(a) * 1.36, Math.cos(a) * 1.36, 0.06);
      cg.add(st);
    }

    // 钟盘上方哥特尖顶山花钟眉（Gablet Hood）
    [-1, 1].forEach((side) => {
      const rake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.65, 0.16, 0.24)), quoinStoneMat);
      rake.position.set(side * 0.72, 1.48, 0.08);
      rake.rotation.z = side * -0.58;
      cg.add(rake);
    });
    const gableFin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), brassMat);
    gableFin.scale.set(0.8, 1.5, 0.8);
    gableFin.position.set(0, 2.02, 0.1);
    cg.add(gableFin);

    if (cs.main) {
      // 发光蓝金十三响星环
      mainStarRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.74, 1.98, 48)), clockRimStarMat);
      mainStarRing.position.z = 0.05;
      cg.add(mainStarRing);

      // 立体雕花鎏金时针与分针（平时停在子夜 11:58，十三响时旋转指入 XIII！）
      hourHandPivot = new THREE.Group();
      hourHandPivot.position.z = 0.095;
      hourHandPivot.add(createFiligreeGoldHand(0.96, 0.095, false));
      hourHandPivot.rotation.z = 0.06;

      minHandPivot = new THREE.Group();
      minHandPivot.position.z = 0.14;
      minHandPivot.add(createFiligreeGoldHand(1.32, 0.068, true));
      minHandPivot.rotation.z = 0.16;

      const centerBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.15, 0.19, 12)), brassMat);
      centerBoss.rotation.x = Math.PI * 0.5;
      centerBoss.position.z = 0.12;
      cg.add(hourHandPivot, minHandPivot, centerBoss);
    } else {
      // 侧钟盘同步装设立体雕花金针
      const sideH = createFiligreeGoldHand(0.92, 0.085, false);
      sideH.position.z = 0.09;
      sideH.rotation.z = 0.06;
      const sideM = createFiligreeGoldHand(1.26, 0.062, true);
      sideM.position.z = 0.13;
      sideM.rotation.z = 0.16;
      cg.add(sideH, sideM);
    }

    belltower.add(cg);
  });

  // 4. 【哥特四面镂空钟室】（y: 15.1 ~ 19.35）：四角簇柱石墩 + 四面镂空尖拱石框 + 雕花石栏 + 悬荡巨型大铜钟！
  const belfryFloorY = 15.12;
  const belfryH = 4.22;
  const belfryFloorSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.6, 0.24, 4.6)), trimStoneMat);
  belfryFloorSlab.position.y = belfryFloorY;
  belltower.add(belfryFloorSlab);

  // 四角哥特簇柱石墩（中间完全通透镂空！）
  [[-1.96, 1.96], [1.96, 1.96], [-1.96, -1.96], [1.96, -1.96]].forEach(([px, pz]) => {
    const corePier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, belfryH, 0.84)), belltowerStoneMat);
    corePier.position.set(px, belfryFloorY + belfryH * 0.5, pz);
    corePier.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.28, 1.04)), quoinStoneMat);
    cap.position.set(px, belfryFloorY + belfryH - 0.14, pz);
    belltower.add(corePier, cap);
    // 簇柱四周附着 4 根细长哥特石小柱
    [[-0.38, 0.38], [0.38, 0.38], [-0.38, -0.38], [0.38, -0.38]].forEach(([ox, oz]) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, belfryH - 0.3, 8)), quoinStoneMat);
      col.position.set(px + ox, belfryFloorY + belfryH * 0.5, pz + oz);
      belltower.add(col);
    });
  });

  // 四面通透【镂空尖拱石框 + 下沿雕花石栏 + 上方尖拱花窗棂】
  const belfryFaces = [
    { pos: [0, belfryFloorY, 2.02], rotY: 0 },
    { pos: [0, belfryFloorY, -2.02], rotY: Math.PI },
    { pos: [-2.02, belfryFloorY, 0], rotY: -Math.PI * 0.5 },
    { pos: [2.02, belfryFloorY, 0], rotY: Math.PI * 0.5 },
  ];
  const stoneBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.055, 0.0), new THREE.Vector2(0.058, 0.08), new THREE.Vector2(0.036, 0.18),
    new THREE.Vector2(0.068, 0.34), new THREE.Vector2(0.044, 0.52), new THREE.Vector2(0.06, 0.64),
    new THREE.Vector2(0.062, 0.72),
  ], 10));

  belfryFaces.forEach((bf) => {
    const fg = new THREE.Group();
    fg.position.set(bf.pos[0], bf.pos[1], bf.pos[2]);
    fg.rotation.y = bf.rotY;

    // 镂空尖拱石框（中空直视大铜钟！）
    const openArch = buildPointedGothicArchFrame({
      outerW: 3.16,
      outerH: belfryH - 0.14,
      innerW: 2.42,
      springH: 2.38,
      apexH: 3.74,
      depth: 0.44,
      mat: quoinStoneMat,
      withHood: true,
      withTracery: false,
    });
    openArch.position.z = -0.22;
    fg.add(openArch);

    // 尖拱顶冠玫瑰镂空石圈（不遮挡中央大铜钟！）
    const topRose = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 6, 16)), quoinStoneMat);
    topRose.position.set(0, 3.16, 0.0);
    fg.add(topRose);

    // 钟室开口底部【雕花石栏杆】（7 根宝瓶石栏柱 + 雕花扶手）
    const balRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.12, 0.24)), quoinStoneMat);
    balRail.position.set(0, 0.84, 0.0);
    fg.add(balRail);
    for (let b = -3; b <= 3; b++) {
      const bal = new THREE.Mesh(stoneBalusterGeo, trimStoneMat);
      bal.position.set(b * 0.34, 0.08, 0.0);
      fg.add(bal);
    }

    // 钟室顶冠外挑廊道【雕花哥特石护栏】
    const crownRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.14, 0.22)), quoinStoneMat);
    crownRail.position.set(0, belfryH + 0.96, 0.42);
    fg.add(crownRail);
    for (let b = -5; b <= 5; b++) {
      const cBal = new THREE.Mesh(stoneBalusterGeo, trimStoneMat);
      cBal.position.set(b * 0.4, belfryH + 0.22, 0.42);
      fg.add(cBal);
    }

    belltower.add(fg);
  });

  // 钟室内部承重交叉黑橡木大梁 + 巨型可摆动铸铜大钟（LatheGeometry 教堂古钟 + 鎏金铭文环 + 钟锤 + 驱动轮）
  const bellBeamA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 0.26, 0.28)), darkWoodMat);
  bellBeamA.position.set(0, belfryFloorY + 3.18, 0);
  const bellBeamB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.26, 4.2)), darkWoodMat);
  bellBeamB.position.set(0, belfryFloorY + 3.18, 0);
  belltower.add(bellBeamA, bellBeamB);

  const greatBellPivot = new THREE.Group();
  greatBellPivot.position.set(0, belfryFloorY + 3.05, 0);
  // 木质钟轭（Headstock）与铸铁拉钟大轮
  const yoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.3, 0.36)), darkWoodMat);
  const ringWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.045, 6, 20)), darkIronMat);
  ringWheel.rotation.y = Math.PI * 0.5;
  ringWheel.position.x = -0.82;
  for (let sp = 0; sp < 4; sp++) {
    const wSpoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.66, 5)), darkWoodMat);
    wSpoke.rotation.x = (sp / 4) * Math.PI;
    wSpoke.position.x = -0.82;
    greatBellPivot.add(wSpoke);
  }
  // 真实中世纪大铜钟廓形（LatheGeometry 喇叭钟唇 + 钟腰 + 钟肩）
  const bellProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.32, -0.04),
    new THREE.Vector2(0.46, -0.22),
    new THREE.Vector2(0.54, -0.58),
    new THREE.Vector2(0.64, -1.04),
    new THREE.Vector2(0.84, -1.44),
    new THREE.Vector2(0.94, -1.62),
    new THREE.Vector2(0.86, -1.65),
    new THREE.Vector2(0.76, -1.46),
  ];
  const greatBellMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bellProfile, 20)), castBronzeBellMat);
  greatBellMesh.position.y = -0.14;
  greatBellMesh.castShadow = true;
  // 大铜钟外壁三道浮雕鎏金铭文环
  const bellBand1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.026, 6, 24)), brassMat);
  bellBand1.rotation.x = Math.PI * 0.5;
  bellBand1.position.y = -0.44;
  const bellBand2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.64, 0.028, 6, 24)), brassMat);
  bellBand2.rotation.x = Math.PI * 0.5;
  bellBand2.position.y = -1.16;
  const bellBand3 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.89, 0.032, 6, 24)), brassMat);
  bellBand3.rotation.x = Math.PI * 0.5;
  bellBand3.position.y = -1.68;
  // 钟内铜锤杆与钟舌圆锤
  const clapperRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.042, 1.56, 8)), darkIronMat);
  clapperRod.position.y = -0.96;
  const clapperBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.145, 10, 10)), brassMat);
  clapperBall.position.y = -1.78;
  greatBellPivot.add(yoke, ringWheel, greatBellMesh, bellBand1, bellBand2, bellBand3, clapperRod, clapperBall);
  belltower.add(greatBellPivot);

  // 钟室内部柔和轮廓背光晕（零 PointLight，纯 Sprite 让大铜钟与四面镂空尖拱在雨雾夜色下轮廓清晰！）
  const belfryInnerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0xffd28a,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const belfryInnerGlow = new THREE.Sprite(belfryInnerGlowMat);
  belfryInnerGlow.position.set(0, belfryFloorY + 2.15, 0);
  belfryInnerGlow.scale.set(4.6, 4.6, 1);
  belltower.add(belfryInnerGlow);

  // 钟室顶冠大挑檐 + 四角精雕飞翼排水石兽
  const btCrownCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.68, 0.46, 5.68)), quoinStoneMat);
  btCrownCornice.position.y = belfryFloorY + belfryH + 0.12;
  belltower.add(btCrownCornice);

  [[-2.68, 2.68], [2.68, 2.68], [-2.68, -2.68], [2.68, -2.68]].forEach(([gx, gz]) => {
    const garg = buildGargoyleSpout(1.08, quoinStoneMat);
    garg.position.set(gx, belfryFloorY + belfryH - 0.04, gz);
    garg.rotation.y = Math.atan2(gx, gz);
    belltower.add(garg);
  });

  // 钟盘星辉光晕 Sprite + PointLight #6（钟楼核心辉光灯）
  const clockHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.(),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clockHalo = new THREE.Sprite(clockHaloMat);
  clockHalo.position.set(0, 13.08, 3.15);
  clockHalo.scale.set(6.4, 6.4, 1);
  belltower.add(clockHalo);

  // PointLight #6：旧钟楼塔顶蓝金星辉主灯
  const belltowerLight = new THREE.PointLight(0x93c5fd, 1.6, 22, 1.5);
  belltowerLight.position.set(0, 13.2, 3.8);
  belltower.add(belltowerLight);

  // 十三响爆发专属：穿透雨夜浓雾的蓝金星辉体积光柱 + 横扫冲击雾环
  const thirteenShaft = H.createVolumetricShaft(tracker, {
    topR: 1.15,
    botR: 4.4,
    height: 19.5,
    color: 0x7dd3fc,
    opacity: 0.0,
  });
  thirteenShaft.mesh.position.set(-1.3, 8.2, 7.2);
  thirteenShaft.mesh.rotation.set(0.62, 0, 0.18);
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
  shockRing.position.set(0, 13.08, 2.85);
  belltower.add(shockRing);

  // 5. 【八角石板瓦尖顶冠冕】（y: 19.5 ~ 26.8）：八角石鼓座 + 四面尖顶气窗 + 八角石板瓦尖顶 + 八道鎏金脊肋 + 四角小尖塔
  const spireBaseY = belfryFloorY + belfryH + 0.35;
  const octDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.26, 2.42, 0.96, 8)), quoinStoneMat);
  octDrum.position.y = spireBaseY + 0.48;
  belltower.add(octDrum);

  const spireH = 6.35;
  const spireR = 2.44;
  const mainSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(spireR, spireH, 8)), slateRoofMat);
  mainSpire.position.y = spireBaseY + 0.96 + spireH * 0.5;
  mainSpire.castShadow = true;
  belltower.add(mainSpire);

  // 八角石板瓦尖顶的 8 道立体金属屋脊肋 + 哥特卷叶饰点（Crockets）
  const spireApexY = spireBaseY + 0.96 + spireH;
  const ribLen = Math.hypot(spireR, spireH);
  const ribTilt = Math.atan2(spireR, spireH);
  const crocketGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
    const midR = spireR * 0.5;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.055, ribLen, 5)), brassMat);
    rib.position.set(Math.sin(a) * midR, spireBaseY + 0.96 + spireH * 0.5, Math.cos(a) * midR);
    rib.rotation.order = 'YXZ';
    rib.rotation.y = a;
    rib.rotation.x = -ribTilt;
    belltower.add(rib);

    for (let c = 1; c <= 4; c++) {
      const t = c / 5;
      const cr = spireR * (1 - t) + 0.04;
      const ck = new THREE.Mesh(crocketGeo, quoinStoneMat);
      ck.position.set(Math.sin(a) * cr, spireBaseY + 0.96 + spireH * t, Math.cos(a) * cr);
      belltower.add(ck);
    }
  }

  // 八角尖顶下缘四面哥特尖顶气窗（Spire Lucarnes）
  [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5].forEach((rotY) => {
    const luc = new THREE.Group();
    luc.position.y = spireBaseY + 1.02;
    luc.rotation.y = rotY;
    const lBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.15, 0.85)), trimStoneMat);
    lBox.position.set(0, 0.58, 1.78);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.62, 0.88, 4)), slateRoofMat);
    lCap.rotation.y = Math.PI * 0.25;
    lCap.position.set(0, 1.56, 1.78);
    const lSlit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, 0.72)), coldWinMat);
    lSlit.position.set(0, 0.56, 2.22);
    luc.add(lBox, lCap, lSlit);
    belltower.add(luc);
  });

  // 顶冠铸铁鎏金哥特十字与星月风向标
  const finialOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 10, 8)), brassMat);
  finialOrb.position.y = spireApexY + 0.12;
  const finialPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.075, 1.85, 6)), darkIronMat);
  finialPole.position.y = spireApexY + 1.05;
  const finialCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.075, 0.075)), brassMat);
  finialCross.position.y = spireApexY + 1.48;
  belltower.add(finialOrb, finialPole, finialCross);

  // 四角雕花石尖小塔（Corner Pinnacle Spirelets）
  [[-2.28, 2.28], [2.28, 2.28], [-2.28, -2.28], [2.28, -2.28]].forEach(([px, pz]) => {
    const pinBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.55, 0.76)), quoinStoneMat);
    pinBase.position.set(px, spireBaseY + 0.72, pz);
    const pinCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.56, 2.55, 4)), slateRoofMat);
    pinCone.rotation.y = Math.PI * 0.25;
    pinCone.position.set(px, spireBaseY + 2.72, pz);
    const pinTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 6, 6)), brassMat);
    pinTip.position.set(px, spireBaseY + 4.04, pz);
    belltower.add(pinBase, pinCone, pinTip);
  });

  // 缠绕钟楼的缓慢飘浮淡蓝冷雾带
  const towerMistSprites = [];
  const towerMistMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7aa2d4,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(towerMistMat);
    sp.position.set((i - 2.5) * 2.2, 12.2 + (i % 3) * 3.1, 2.6 + (i % 2) * 1.4);
    sp.scale.set(8.8, 2.8, 1);
    belltower.add(sp);
    towerMistSprites.push({ sp, baseX: sp.position.x, speed: 0.28 + i * 0.07 });
  }

  /* ==========================================================================
   * 阶段三（高质量化）：6 盏暖黄铁艺瓦斯路灯（仅 5 盏含 PointLight）+ 双层雾晕 + 3 档调光
   * ========================================================================== */

  const gasLampConfigs = [
    { x: -18.2, z: -2.6, withLight: false, height: 4.1 },
    { x: -13.0, z: -2.6, withLight: true, height: 4.35 },  // PointLight #1
    { x: -5.2, z: -2.55, withLight: true, height: 4.45 },  // PointLight #2（核心大水洼正上方）
    { x: 2.6, z: -2.55, withLight: true, height: 4.35 },   // PointLight #3（旧信箱旁）
    { x: 8.0, z: -2.65, withLight: true, height: 4.45 },   // PointLight #4（钟楼塔底前）
    { x: 15.8, z: -2.55, withLight: true, height: 4.35 },  // PointLight #5（东侧排水管旁）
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

    // 额外叠加外层宽幅雨雾光晕 Sprite，增强潮湿雨夜氤氲感
    const outerFogHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffbe5c,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerFogHalo = new THREE.Sprite(outerFogHaloMat);
    outerFogHalo.position.set(0, cfg.height + 0.14, 0.1);
    outerFogHalo.scale.set(4.5, 4.5, 1);
    lamp.group.add(outerFogHalo);

    // 路灯正下方湿滑青石板上的暖黄椭圆形光晕反光片
    const groundPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc46b,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const groundPool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 3.6)), groundPoolMat);
    groundPool.rotation.x = -Math.PI * 0.5;
    groundPool.position.set(0, 0.02, 1.25);
    lamp.group.add(groundPool);

    // 提取灯组内建 PointLight、发光玻璃罩材质与内层光晕以完整支持 3 档瓦斯阀调节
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
      groundPoolMat,
      innerPointLight,
      innerGlassMats,
      innerHaloMats,
    });
  });

  // 墙面 4 盏【全套 PBR 法线】维多利亚哥特锻铁雨夜壁灯（零 PointLight，雕花卷草臂 + 六棱铅框灯笼 + 雨雾光晕）
  const wallLanternHalos = [];
  const wallLanternIronMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1e2534,
    roughness: 0.36,
    metalness: 0.86,
  }, 'ashlar', 2.0, 2.0, { normalStrength: 0.65 })));
  wetStoneMaterials.push({ mat: wallLanternIronMat, dryRough: 0.42, wetRough: 0.16 });

  const wallLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffb854),
    emissiveIntensity: 1.75,
    roughness: 0.18,
    metalness: 0.08,
  }, 'marble', 2.0, 2.0, { normalStrength: 0.48 })));

  const wallArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, 0.0),
    new THREE.Vector3(0, 0.28, 0.26),
    new THREE.Vector3(0, 0.08, 0.5),
  ]);
  const wallArmGeo = tracker.geo(new THREE.TubeGeometry(wallArmCurve, 12, 0.026, 6, false));
  const wallScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0.02),
    new THREE.Vector3(0, -0.04, 0.18),
    new THREE.Vector3(0, 0.18, 0.34),
  ]);
  const wallScrollGeo = tracker.geo(new THREE.TubeGeometry(wallScrollCurve, 10, 0.018, 6, false));

  [-15.2, -7.8, 0.8, 13.4].forEach((wx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.12, -3.72);
    // 雕花石质墙座与锻铁护盾底板（挂全套 PBR 法线）
    const backStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.64, 0.08)), quoinStoneMat);
    const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.52, 0.06)), wallLanternIronMat);
    backPlate.position.z = 0.04;
    const arm = new THREE.Mesh(wallArmGeo, wallLanternIronMat);
    const scrollBrace = new THREE.Mesh(wallScrollGeo, wallLanternIronMat);

    // 六棱锥形复古哥特玻璃灯笼 + 6 根铅框铁骨 + 宝塔防雨帽 + 鎏金尖顶
    const cage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.105, 0.38, 6)), wallLanternGlassMat);
    cage.position.set(0, -0.18, 0.5);
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.23, 0.22, 6)), wallLanternIronMat);
    hood.position.set(0, 0.09, 0.5);
    const hoodFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.14, 6)), brassMat);
    hoodFinial.position.set(0, 0.25, 0.5);
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.12, 6)), wallLanternIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.set(0, -0.43, 0.5);
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.4, 4)), wallLanternIronMat);
      rib.position.set(Math.cos(a) * 0.145, -0.18, 0.5 + Math.sin(a) * 0.145);
      wg.add(rib);
    }

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: 0xffb854,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hSp = new THREE.Sprite(hMat);
    hSp.position.set(0, -0.18, 0.54);
    hSp.scale.set(2.2, 2.2, 1);
    wg.add(backStone, backPlate, arm, scrollBrace, cage, hood, hoodFinial, bottomCap, hSp);
    group.add(wg);
    wallLanternHalos.push(hMat);
  });

  /* ==========================================================================
   * 阶段一 & 三：远景旧城区尖顶天际线剪影 + 星辰祭遥远灯火 + 前景侦探片构图（躲雨黑猫）
   * ========================================================================== */

  // 远景王都旧城尖塔与烟囱剪影层（z: -16 ~ -34）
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

  // 透过中段石拱洞可见的远方星辰祭广场温暖灯火（冷暗雨巷中的暖色希望点）
  const distantFestivalLights = [];
  const festColors = [0xf472b6, 0xfbbf24, 0xc084fc, 0xfda4af, 0xfde047];
  for (let i = 0; i < 7; i++) {
    const fMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.(),
      color: festColors[i % festColors.length],
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fMat);
    sp.position.set(-2.0 + (i - 3) * 0.52, 1.35 + (i % 3) * 0.62, -13.2 - (i % 2) * 2.4);
    sp.scale.set(1.1 + (i % 3) * 0.35, 1.1 + (i % 3) * 0.35, 1);
    group.add(sp);
    distantFestivalLights.push({ sp, fMat, baseY: sp.position.y, phase: i * 1.1 });
  }

  // 前景电影构图（z: +3.5 ~ +4.6）：哥特隅石矮墙与铸铁矛尖围栏、旧木雨桶与静静躲雨的立体黑猫
  const fgFencePositions = [-16.2, -11.4, -3.2, 11.2, 16.4];
  fgFencePositions.forEach((fx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, 3.85);
    const lowWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 0.56, 0.38)), trimStoneMat);
    lowWall.position.y = 0.28;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.52, 0.1, 0.46)), quoinStoneMat);
    coping.position.y = 0.6;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.06, 0.06)), darkIronMat);
    topBar.position.y = 1.56;
    fg.add(lowWall, coping, topBar);
    // 围栏两端小型哥特石垛墩（带锥帽）
    [-1.72, 1.72].forEach((px) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.56, 0.46)), quoinStoneMat);
      pier.position.set(px, 0.78, 0);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.34, 4)), trimStoneMat);
      pCap.rotation.y = Math.PI * 0.25;
      pCap.position.set(px, 1.72, 0);
      fg.add(pier, pCap);
    });
    for (let i = -5; i <= 5; i++) {
      const spike = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 5)), darkIronMat);
      spike.position.set(i * 0.28, 1.08, 0);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.14, 4)), darkIronMat);
      tip.position.set(i * 0.28, 1.64, 0);
      fg.add(spike, tip);
    }
    group.add(fg);
  });

  // 前景旧橡木雨桶与潮湿货箱
  const barrelMat = tracker.mat(new THREE.MeshStandardMaterial({ map: woodDarkTex, color: 0x453022, roughness: 0.72 }));
  [[-14.2, 3.55], [4.2, 3.55], [14.0, 3.6]].forEach(([bx, bz]) => {
    const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.92, 10)), barrelMat);
    barrel.position.set(bx, 0.46, bz);
    const hoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.022, 6, 16)), darkIronMat);
    hoop1.rotation.x = Math.PI * 0.5;
    hoop1.position.set(bx, 0.28, bz);
    const hoop2 = hoop1.clone();
    hoop2.position.y = 0.68;
    group.add(barrel, hoop1, hoop2);
  });

  // 前景右下角干爽石阶上静静躲雨的立体黑猫（会呼吸、甩尾巴、双眸发幽绿微光）
  const catGroup = new THREE.Group();
  catGroup.position.set(5.45, 0.16, 3.32);
  catGroup.rotation.y = -2.45;
  const catMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.75 }));
  const catBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 10, 10)), catMat);
  catBody.scale.set(0.95, 0.85, 1.35);
  catBody.position.set(0, 0.22, 0);
  const catHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.15, 10, 10)), catMat);
  catHead.position.set(0, 0.44, 0.22);
  const earL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.13, 4)), catMat);
  earL.position.set(-0.08, 0.58, 0.2);
  const earR = earL.clone();
  earR.position.x = 0.08;
  const catEyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x86efac }));
  const eyeL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 6, 6)), catEyeMat);
  eyeL.position.set(-0.055, 0.46, 0.345);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.055;
  const catTailPivot = new THREE.Group();
  catTailPivot.position.set(0, 0.2, -0.28);
  const catTail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.03, 0.48, 6)), catMat);
  catTail.rotation.x = -0.85;
  catTail.position.set(0, 0.16, -0.18);
  catTailPivot.add(catTail);
  catGroup.add(catBody, catHead, earL, earR, eyeL, eyeR, catTailPivot);
  group.add(catGroup);

  /* ==========================================================================
   * 阶段三：檐下 3D 动态雨珠坠落 & 落地水花系统 + 钟楼十三响冰蓝星屑粒子
   * ========================================================================== */

  // 1. 檐下雨珠瀑布粒子（常态细滴 + 交互 #5 爆发密集发光雨幕）
  const dropCount = 96;
  const dropGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.018, 0.24, 4));
  const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcbe8ff,
    transparent: true,
    opacity: 0.72,
  }));
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dropData = [];
  const dummy = new THREE.Object3D();

  // 52 颗常规沿街屋檐滴水 + 44 颗专属东侧排水管/屋檐爆发雨幕
  for (let i = 0; i < dropCount; i++) {
    const isBurstDrop = i >= 52;
    dropData.push({
      isBurstDrop,
      x: isBurstDrop ? (13.4 + ((i - 52) / 44) * 3.8) : (-17.5 + (i / 52) * 35.0),
      y: Math.random() * 6.5,
      z: isBurstDrop ? (-3.25 + (Math.random() - 0.5) * 0.65) : (-3.35 + (Math.random() - 0.5) * 0.32),
      vy: 4.8 + Math.random() * 3.6,
      maxY: isBurstDrop ? (5.2 + Math.random() * 4.2) : (3.4 + Math.random() * 3.8),
      active: !isBurstDrop,
    });
  }
  group.add(dropInst);

  // 排水管落地水花环（6 枚，交互 #5 时绽放银白水圈）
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
    const sMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.12, 0.22, 20)), sMat);
    sMesh.rotation.x = -Math.PI * 0.5;
    sMesh.position.set(14.5 + (i % 3) * 0.75, 0.03, -2.55 + Math.floor(i / 3) * 0.55);
    group.add(sMesh);
    splashRings.push({ mesh: sMesh, mat: sMat, phase: i * 0.35 });
  }

  // 2. 钟楼十三响飘散的蓝金星屑粒子
  const starShardCount = 48;
  const starShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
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
      x: 9.8, y: 15.2, z: -3.5,
      vx: (Math.random() - 0.5) * 4.5,
      vy: -0.8 - Math.random() * 2.2,
      vz: 0.6 + Math.random() * 2.8,
      spin: Math.random() * 6,
    });
  }
  group.add(starShardInst);

  /* ==========================================================================
   * 阶段一：权威出口传送门（严格对齐 meta.connections）
   * ========================================================================== */

  const positionOverrides = {
    market: { x: -18.8, z: 0.4, spawnX: -16.5, spawnZ: 0.4, color: 0xfbbf24 },
    star_festival_plaza: { x: -2.0, z: -2.0, spawnX: -2.0, spawnZ: -0.4, color: 0xf472b6 },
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
  portalMarkers.forEach((m) => floorMarkers.push(m));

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

  // 注册 5 个微交互热点及其美观地面提示符
  const interactableDefs = [
    {
      id: 'belltower_thirteen',
      label: '旧钟楼深夜十三响',
      prompt: '按 [E] 拉动旧钟楼暗铃铁索 · 敲响深夜十三响',
      x: 9.8,
      z: -1.4,
      radius: 2.35,
      markerColor: 0x60a5fa,
      onInteract() {
        bellState.activeTimer = 7.5;
        bellState.shockProgress = 0.001;
        bellState.ropePull = 1.0;
        // 指针反常越过 XII 锁定神秘的第十三刻度（顺时针偏移 15° => -Math.PI / 12）
        bellState.targetHourZ = -Math.PI / 12;
        bellState.targetMinZ = -Math.PI / 12 - Math.PI * 2;

        // 重置飘散星屑位置
        for (let i = 0; i < starShardCount; i++) {
          const s = starShards[i];
          const ang = (i / starShardCount) * Math.PI * 2;
          s.x = 9.8 + Math.cos(ang) * (0.8 + Math.random() * 1.4);
          s.y = 15.2 + (Math.random() - 0.5) * 2.2;
          s.z = -3.4 + Math.random() * 0.8;
          s.vx = Math.cos(ang) * (1.2 + Math.random() * 2.6);
          s.vy = -0.6 - Math.random() * 2.2;
          s.vz = 1.1 + Math.random() * 2.4;
        }

        playSfx('bell');
        playSfx('thunder');
        scheduleTimer(() => playSfx('bell'), 580);
        scheduleTimer(() => playSfx('crystal'), 1120);
        triggerAtmospherePulse({ color: 0x60a5fa, intensity: 8.5, x: 9.8, y: 12, z: -5 });

        const msg = thirteenWhispers[bellState.ringCount % thirteenWhispers.length];
        bellState.ringCount++;
        notify(msg, 4600);
      },
    },
    {
      id: 'puddle_cipher',
      label: '雨洼镜面暗语探测',
      prompt: '按 [E] 俯身凝视路灯雨洼 · 探测镜面暗语',
      x: -5.2,
      z: 0.8,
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
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.8, x: -5.2, y: 1.5, z: 0.4 });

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
          w.mesh.position.set(0.32 + (Math.random() - 0.5) * 0.2, 1.28, 0.05);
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
          x: -13.0,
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
          dropData[i].y = dropData[i].maxY - Math.random() * 2.4;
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

  const interactables = interactableDefs.map((def) => {
    const marker = H.createFloorMarker(tracker, {
      color: def.markerColor,
      radius: 0.72,
      isPortal: false,
    });
    marker.group.position.set(def.x, 0, def.z);
    group.add(marker.group);
    floorMarkers.push(marker);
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

    // 1. 地面与建筑 PBR 雨湿粗糙度实时响应
    for (let i = 0; i < wetStoneMaterials.length; i++) {
      const item = wetStoneMaterials[i];
      item.mat.roughness = THREE.MathUtils.lerp(item.dryRough, item.wetRough, Math.min(1, 0.35 + rain * 0.75));
    }

    // 2. 地面传送符与微交互提示符律动更新
    for (let i = 0; i < floorMarkers.length; i++) {
      floorMarkers[i].update(elapsed);
    }

    // 3. 瓦斯路灯 3 档调光丝滑插值 + 雾晕氤氲放大 + 墙面灯笼与拱洞风灯摇曳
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
        gl.innerPointLight.intensity = envLightLevel * 2.85 * effMult;
      }
      for (let g = 0; g < gl.innerGlassMats.length; g++) {
        gl.innerGlassMats[g].emissiveIntensity = envLightLevel * 2.1 * effMult;
      }
      for (let h = 0; h < gl.innerHaloMats.length; h++) {
        gl.innerHaloMats[h].opacity = Math.min(0.95, envLightLevel * 0.58 * effMult);
      }
      const fogScale = (4.2 + fog * 2.6) * targetLamp.haloScale;
      gl.outerFogHalo.scale.set(fogScale, fogScale, 1);
      gl.outerFogHaloMat.opacity = Math.min(0.88, (0.24 + fog * 0.32) * envLightLevel * effMult);
      gl.groundPoolMat.opacity = Math.min(0.65, (0.18 + rain * 0.24) * envLightLevel * effMult);
    }

    for (let i = 0; i < wallLanternHalos.length; i++) {
      wallLanternHalos[i].opacity = Math.min(0.82, (0.28 + fog * 0.25) * envLightLevel * lampState.currentMult);
    }

    // 拱顶吊灯随夜风摇摆
    archLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.04 + wind * 0.08);
    alHaloMat.opacity = 0.45 + 0.2 * Math.sin(elapsed * 3.1) + fog * 0.2;

    // 窗户与书报亭夜间暖灯联动
    warmWinMat.emissiveIntensity = 0.35 + night * 0.85 + dusk * 0.65 + flash * 0.4;
    coldWinMat.emissiveIntensity = 0.22 + night * 0.55 + flash * 1.1;
    boothGlowMat.emissiveIntensity = (0.45 + night * 0.72 + dusk * 0.5) * (0.65 + lampState.currentMult * 0.35);

    // 4. 远方星辰祭浮空星火轻缓漂浮
    for (let i = 0; i < distantFestivalLights.length; i++) {
      const fl = distantFestivalLights[i];
      fl.sp.position.y = fl.baseY + Math.sin(elapsed * 1.4 + fl.phase) * 0.26;
      fl.fMat.opacity = (0.38 + night * 0.38 + dusk * 0.25) * (0.78 + 0.22 * Math.sin(elapsed * 2.8 + fl.phase));
    }

    // 5. 5 处镜面雨洼 Shader 更新 & 创意亮点②（雨洼镜面暗语探测）演出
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

    // 核心大水洼半空水光全息投影动画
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
    towerMistMat.opacity = 0.14 + fog * 0.26 + night * 0.1;
    for (let i = 0; i < towerMistSprites.length; i++) {
      const tm = towerMistSprites[i];
      tm.sp.position.x = tm.baseX + Math.sin(elapsed * tm.speed * (1 + wind) + i) * 2.4;
    }

    if (bellState.activeTimer > 0) {
      bellState.activeTimer = Math.max(0, bellState.activeTimer - clampDt);
      if (bellState.activeTimer <= 0) {
        // 演出落幕后缓慢回归子夜 11:58
        bellState.targetHourZ = 0.06;
        bellState.targetMinZ = 0.16;
      }
    }
    const bellGlow = Math.min(1, bellState.activeTimer / 3.2);

    // 暗铃铁索上下抽动回弹
    if (bellState.ropePull > 0.005) {
      bellState.ropePull = Math.max(0, bellState.ropePull - clampDt * 1.45);
      bellRopeGroup.position.y = -Math.sin(bellState.ropePull * Math.PI * 3.0) * 0.42 * bellState.ropePull;
    } else {
      bellRopeGroup.position.y = 0;
    }
    ropeGlowMat.opacity = 0.28 + 0.16 * Math.sin(elapsed * 3.2) + bellGlow * 0.55;

    // 指针插值转动 + 平时轻微抖动
    if (hourHandPivot && minHandPivot) {
      const tremor = bellState.activeTimer > 0 ? Math.sin(elapsed * 26) * 0.018 : Math.sin(elapsed * 2.2) * 0.008;
      hourHandPivot.rotation.z += (bellState.targetHourZ - hourHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.6)) + tremor * 0.15;
      minHandPivot.rotation.z += (bellState.targetMinZ - minHandPivot.rotation.z) * (1 - Math.exp(-clampDt * 2.1));
    }

    // 钟室大铜钟微风轻晃 + 深夜十三响剧烈钟鸣摆荡与钟室内光涌动！
    if (greatBellPivot) {
      const swingAmp = 0.025 * (0.4 + wind) + bellGlow * 0.56;
      const swingFreq = bellGlow > 0.02 ? 3.8 : 1.15;
      greatBellPivot.rotation.z = Math.sin(elapsed * swingFreq) * swingAmp;
    }
    if (belfryInnerGlowMat) {
      belfryInnerGlowMat.opacity = 0.24 + night * 0.22 + bellGlow * 0.45;
      belfryInnerGlowMat.color.setHex(bellGlow > 0.1 ? 0x93c5fd : 0xffd28a);
    }

    // 钟盘发光、星环旋转与蓝金体积光柱爆发
    clockFaceMat.emissiveIntensity = 0.58 + night * 0.42 + flash * 1.4 + bellGlow * 1.55;
    clockHaloMat.opacity = 0.34 + night * 0.22 + fog * 0.15 + bellGlow * 0.55;
    const haloSz = 6.2 + bellGlow * 4.8 + fog * 1.6;
    clockHalo.scale.set(haloSz, haloSz, 1);
    belltowerLight.intensity = 1.35 + night * 1.1 + flash * 3.2 + bellGlow * 5.8;

    if (mainStarRing) {
      mainStarRing.rotation.z += clampDt * (0.25 + bellGlow * 2.6);
      const rSc = 1.0 + bellGlow * 0.16;
      mainStarRing.scale.set(rSc, rSc, 1);
    }
    clockRimStarMat.opacity = 0.22 + night * 0.18 + bellGlow * 0.72;
    thirteenShaft.setState(0x7dd3fc, bellGlow * 0.42, elapsed);

    // 实体冲击雾环横扫雨巷
    if (bellState.shockProgress > 0) {
      bellState.shockProgress += clampDt * 0.62;
      if (bellState.shockProgress >= 1.0) {
        bellState.shockProgress = 0;
        shockRingMat.uniforms.uOpacity.value = 0;
        shockRing.scale.setScalar(1);
      } else {
        const p = bellState.shockProgress;
        shockRing.scale.setScalar(1.8 + p * 22.0);
        shockRingMat.uniforms.uOpacity.value = (1.0 - p) * 0.85;
      }
    }

    // 十三响蓝金星屑飘落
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
    looseBrick.position.z = -0.14 + openAmt * 0.14;
    holeGlowMat.opacity = 0.14 + 0.06 * Math.sin(elapsed * 2.5) + openAmt * 0.72;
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

    // 8. 檐下 3D 雨珠坠落 + 轻叩排水管雨幕爆发 + 前景躲雨黑猫动态（微交互 #5）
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
      dropMat.opacity = Math.min(0.92, 0.35 + rain * 0.45 + (pipeState.burstTimer > 0 ? 0.35 : 0));
      for (let i = 0; i < dropCount; i++) {
        const d = dropData[i];
        const showThis = d.isBurstDrop ? (pipeState.burstTimer > 0) : (rain > 0.06);
        if (!showThis) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          const speedBoost = d.isBurstDrop ? 1.55 : (0.85 + rain * 0.6);
          d.y -= d.vy * speedBoost * clampDt;
          if (d.y < 0.05) {
            d.y = d.maxY;
          }
          dummy.position.set(d.x, d.y, d.z);
          dummy.rotation.set(0, 0, -0.06 - wind * 0.12);
          dummy.scale.set(1, d.isBurstDrop ? 1.45 : 1.0, 1);
        }
        dummy.updateMatrix();
        dropInst.setMatrixAt(i, dummy.matrix);
      }
      dropInst.instanceMatrix.needsUpdate = true;
    }

    // 落地水花涟漪环
    for (let i = 0; i < splashRings.length; i++) {
      const sr = splashRings[i];
      if (pipeState.burstTimer > 0 || rain > 0.35) {
        const cyc = (elapsed * (pipeState.burstTimer > 0 ? 2.4 : 1.1) + sr.phase) % 1.0;
        sr.mesh.scale.setScalar(0.4 + cyc * 2.4);
        sr.mat.opacity = (1.0 - cyc) * (pipeState.burstTimer > 0 ? 0.72 : 0.25 * rain);
      } else {
        sr.mat.opacity = 0;
      }
    }

    // 前景躲雨黑猫呼吸与尾巴轻摆（敲响排水管或钟鸣时警觉加速）
    const catAlert = (pipeState.burstTimer > 0 || bellState.activeTimer > 0) ? 2.4 : 1.0;
    catBody.scale.y = 0.85 + Math.sin(elapsed * 2.2) * 0.035;
    catTailPivot.rotation.z = Math.sin(elapsed * 2.1 * catAlert) * (0.28 + (catAlert - 1) * 0.15);
    catHead.rotation.y = Math.sin(elapsed * 0.65) * 0.18;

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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["capital_belltower"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["capital_belltower"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/capital_belltower/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 远景增强层
 *
 * 规范铁律：
 *   - 零 import / export ... from 语句；经 enhanceFar(THREE, ctx, built) 注入全部依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/capital_belltower_far.webp
 *     （充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼遮挡关系，抬高弧幕中心 y=18.8、
 *      放宽至 116×48 同心弧幕，令远方哥特大钟楼、雾中山顶教堂群与雨夜雷云在屋脊上方与拱洞深处完整展露）
 *   - 精确特征可逆掩隐 scenes/capital_belltower.js 中 z <= -20 的 8 处低模暗蓝方块+锥体占位天际线，
 *     dispose() 原样恢复可见性
 *   - 叠加 2 层深蓝灰雨夜翻涌低云带（闪电瞬态点亮云缘）、低对比哥特尖顶与屋脊雾岚带、
 *     远处阁楼暖琥珀/微冰蓝闪烁灯窗星点（GLSL Shader Points）
 *   - 零新增 PointLight、每帧 update 零 GC 分配、无 document 环境安全降级、全量 tracker.dispose()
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
 * 构建与全景弧幕共享弧心（ARC_CENTER_Z = zPos + radius）的同心圆柱弧面，
 * 确保任意视角与水平横移下多层远景永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制无缝水平循环的雨夜翻涌低云带贴图
 * R/B 编码深蓝灰厚重云腹，G/亮部编码受闪电或月光勾勒的云脊银蓝亮缘
 */
function createStormCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 10;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 68;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 6 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 140) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 44,
        rx: 48 + rng() * 88,
        ry: 18 + rng() * 30,
        alpha: 0.20 + rng() * 0.28,
        rim: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 厚重暗蓝灰雨云主体
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(28, 46, 82, ${(p.alpha * 1.15).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(20, 34, 64, ${(p.alpha * 0.68).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(16, 28, 54, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云顶冷银蓝亮脊（闪电来袭时被 shader 重点提亮）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.62) / (p.rx * 0.88));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.88);
      gRim.addColorStop(0.0, `rgba(176, 212, 255, ${(p.alpha * p.rim * 0.82).toFixed(3)})`);
      gRim.addColorStop(0.52, `rgba(98, 138, 198, ${(p.alpha * p.rim * 0.38).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(98, 138, 198, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持无缝循环）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制低对比哥特尖顶与屋脊雨夜雾岚层贴图（柔和过渡中景老宅与远景大钟楼弧幕）
 */
function createGothicMistSkylineTex(THREE, tracker, {
  seed = 733,
  silhouetteHex = '#233558',
  mistHex = '#6d8fc2',
  rimHex = '#a8c8f0',
  withSpires = true,
  mistOpacity = 0.72,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 柔和屋脊与隐约哥特尖塔低对比剪影（克制不透明度，不盖住手绘大钟楼与山顶教堂）
  if (withSpires) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    let x = 0;
    while (x <= w) {
      const segW = 24 + rng() * 44;
      const roofY = h * (0.58 + (rng() - 0.5) * 0.16);
      const peakX = x + segW * (0.35 + rng() * 0.30);
      const peakY = roofY - (16 + rng() * 28);
      ctx.lineTo(x, roofY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(Math.min(w, x + segW), roofY + 6);
      x += segW;
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, h * 0.30, 0, h);
    grad.addColorStop(0.0, silhouetteHex);
    grad.addColorStop(0.55, silhouetteHex);
    grad.addColorStop(0.88, mistHex);
    grad.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.globalAlpha = 0.44;
    ctx.fillStyle = grad;
    ctx.fill();

    // 稀疏远处哥特针塔轮廓（避开中央 0.45~0.55 与右钟楼 0.72~0.84 视线）
    const spireUs = [0.09, 0.17, 0.31, 0.40, 0.60, 0.66, 0.90, 0.95];
    ctx.fillStyle = silhouetteHex;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < spireUs.length; i++) {
      const sx = spireUs[i] * w;
      const base = h * 0.62;
      const sh = 42 + (i % 3) * 18;
      const sw = 7 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx - sw, base + 18);
      ctx.lineTo(sx - sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx, base - sh);
      ctx.lineTo(sx + sw * 0.68, base - sh * 0.42);
      ctx.lineTo(sx + sw, base + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. 绵延翻卷的雨夜冷蓝银色雾岚团
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const cy = h * (0.34 + rng() * 0.46);
    const rx = 68 + rng() * 142;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.08, cx, cy, rx);
    g.addColorStop(0.0, i % 3 === 0 ? rimHex : mistHex);
    g.addColorStop(0.55, mistHex);
    g.addColorStop(1.0, 'rgba(109, 143, 194, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.20);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 四周柔和羽化遮罩（无生硬矩形边界）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.88, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建远处旧城阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
 * 精准分布于手绘弧幕中左远山教堂露台、中央拱洞深处屋脊与右远旧城尖塔阁楼
 */
function createDistantAtticWindowStars(THREE, tracker, rng) {
  const clusters = [
    // 左侧高地哥特大教堂与石拱高架灯窗（far 机位屋脊上方完整可见）
    { cx: -28.0, cy: 23.2, cz: -23.6, sx: 8.5, sy: 3.4, sz: 1.6, count: 22, warmBias: 0.90 },
    { cx: -15.5, cy: 25.4, cz: -24.4, sx: 7.5, sy: 3.4, sz: 1.4, count: 24, warmBias: 0.88 },
    // 中央远山阶梯阁楼（屋脊缝隙与 far 仰视可见）
    { cx: -3.2, cy: 23.8, cz: -24.2, sx: 7.2, sy: 2.8, sz: 1.4, count: 18, warmBias: 0.86 },
    { cx: 5.5, cy: 24.2, cz: -24.0, sx: 6.4, sy: 2.8, sz: 1.4, count: 16, warmBias: 0.85 },
    // 右侧大钟楼群与旧城区高阁零星灯火
    { cx: 19.5, cy: 24.6, cz: -23.8, sx: 8.0, sy: 3.6, sz: 1.6, count: 22, warmBias: 0.84 },
    { cx: 31.0, cy: 22.8, cz: -22.2, sx: 7.0, sy: 3.2, sz: 1.6, count: 16, warmBias: 0.88 },
    // 透过中央过街拱洞（x: -3.6 ~ -0.4, y: 0 ~ 4.8）远眺的湿润屋檐阁楼微灯
    { cx: -2.0, cy: 2.9, cz: -21.8, sx: 3.4, sy: 1.4, sz: 1.8, count: 16, warmBias: 0.92 },
    // 东西街端雨巷纵深远处阁楼灯点
    { cx: -23.5, cy: 7.2, cz: -21.2, sx: 6.0, sy: 3.0, sz: 1.6, count: 14, warmBias: 0.90 },
    { cx: 24.0, cy: 7.6, cz: -21.0, sx: 6.2, sy: 3.0, sz: 1.6, count: 14, warmBias: 0.88 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmAmber = new THREE.Color(0xffb44c);
  const warmCandle = new THREE.Color(0xffd682);
  const paleTallow = new THREE.Color(0xffeec2);
  const coldArcane = new THREE.Color(0x88d2ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick > cl.warmBias) {
        tmpCol.copy(coldArcane);
      } else if (pick < 0.42) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.78) {
        tmpCol.copy(warmCandle);
      } else {
        tmpCol.copy(paleTallow);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 4.6 + rng() * 8.2;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.9 + rng() * 2.3;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.92 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        // 细雨掠过阁楼窗火的微弱抖动与呼吸感
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 2.13) + aPhase * 1.9);
        vTwinkle = 0.56 + 0.28 * w1 + 0.16 * w2;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(10.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist) * (0.88 + 0.18 * vTwinkle), 2.0, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.40;
        float flare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.5) +
                       exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.5)) * 0.22;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.86), core * 0.52);
        gl_FragColor = vec4(col * (0.92 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 王都旧钟楼与雨夜暗巷 — 远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_far_layer';

  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -20 处与手绘弧幕穿模/冲突的 8 处低模占位方块+尖锥天际线
   *    精确特征匹配（skylineMat 暗蓝 0x162033 + BoxGeometry(depth=4.2) / ConeGeometry(h=6.8, seg=5)），
   *    绝不触碰 z = -13.2..-15.6 的星辰祭灯火或任何中景老宅与旧钟楼，dispose() 原样恢复。
   * ========================================================================== */
  const maskedSkylineMeshes = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry || !obj.position) continue;
      if (obj.position.z > -20) continue;

      const matHex = (obj.material && obj.material.color && typeof obj.material.color.getHex === 'function')
        ? obj.material.color.getHex()
        : -1;
      if (matHex !== 0x162033) continue;

      const gType = obj.geometry.type;
      const gParams = obj.geometry.parameters || {};
      const isPlaceholderBox = gType === 'BoxGeometry' && Math.abs((gParams.depth || 0) - 4.2) < 0.05;
      const isPlaceholderSpire = gType === 'ConeGeometry' && Math.abs((gParams.height || 0) - 6.8) < 0.05;

      if (isPlaceholderBox || isPlaceholderSpire) {
        maskedSkylineMeshes.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景远景弧幕（assets/world3d/backdrops/capital_belltower_far.webp）
   *    充分核算暗巷 11.4–13.3m 高墙与 24.5m 旧钟楼的立体仰角遮挡：
   *    - 弧幕基底定位 z = -26.5、同心弧半径 68（弧心 ARC_CENTER_Z = +41.5，弧缘永不侵入房屋或星辰祭灯火）
   *    - 抬高中心 y = 18.8、放宽至 width = 116 × height = 48（纵向覆盖 y = -5.2 ~ +42.8）：
   *        * 下部湿润屋脊与暖灯窗（v ≈ 0.11–0.21 → y = 0 ~ 4.8m）透过中央过街拱洞与巷隙清晰展露；
   *        * 中上部山顶哥特大教堂群、右侧巨型发光大钟楼金盘与悬挂铜钟（v ≈ 0.60–0.74 → y = 23.6 ~ 30.3m）
   *          极具压迫感地耸立于 13.3m 暗巷高墙与屋脊之上，在 far 广角仰拍机位中完整呈现，绝不被中景建筑挡死！
   * ========================================================================== */
  const ARC_CENTER_Z = 41.5;
  const BACKDROP_Z = -26.5;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 18.8, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/capital_belltower_far.webp',
    fallbackType: 'capital_belltower',
    width: 116,
    height: 48,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.62,
    parallax: 0.11,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层深蓝灰雨夜翻涌低云带（同心弧幕 GLSL，闪电时瞬态照亮云缘）
   * ========================================================================== */
  const stormCloudTexA = createStormCloudBandTex(THREE, tracker, 613);
  const stormCloudTexB = createStormCloudBandTex(THREE, tracker, 947);

  function buildStormCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, parallaxFactor }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uCloudTint: { value: new THREE.Color(0x3a527a) },
        uRimTint: { value: new THREE.Color(0x7fa4dc) },
        uLightning: { value: 0.0 },
        uOpacity: { value: baseOpacity },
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
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uCloudTint;
        uniform vec3 uRimTint;
        uniform float uLightning;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          // 亮部权重提取云脊与底缘，闪电瞬态照亮翻涌云缘
          float edgeLum = smoothstep(0.28, 0.78, texel.b);
          vec3 col = mix(texel.rgb * uCloudTint, uRimTint * (0.85 + uLightning * 1.45), edgeLum * (0.42 + uLightning * 0.58));
          col += vec3(0.72, 0.86, 1.0) * edgeLum * uLightning * 0.85;
          float alpha = texel.a * sideFade * vertFade * (uOpacity + uLightning * 0.18);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, parallaxFactor, offset: rng() };
  }

  const stormClouds = [];
  if (stormCloudTexA) {
    stormClouds.push(buildStormCloudBand({
      zPos: -24.2,
      yPos: 29.2,
      width: 110,
      height: 13.8,
      tex: stormCloudTexA,
      repeatX: 1.50,
      speed: 0.0072,
      baseOpacity: 0.44,
      parallaxFactor: 0.22,
    }));
  }
  if (stormCloudTexB) {
    stormClouds.push(buildStormCloudBand({
      zPos: -22.5,
      yPos: 25.0,
      width: 104,
      height: 10.6,
      tex: stormCloudTexB,
      repeatX: 1.85,
      speed: 0.0112,
      baseOpacity: 0.36,
      parallaxFactor: 0.16,
    }));
  }

  /* ==========================================================================
   * 4. 低对比哥特钟楼尖顶与湿润屋脊雾岚带（2 层同心弧幕，衔接中景高墙与远景画幕）
   * ========================================================================== */
  const mistLayerConfigs = [
    {
      zPos: -20.8,
      yPos: 21.8,
      width: 98,
      height: 13.8,
      baseOpacity: 0.28,
      parallaxFactor: 0.14,
      dayHex: 0x8ea8cf,
      duskHex: 0x6f6e99,
      nightHex: 0x3b588c,
      texOpts: {
        seed: 733,
        silhouetteHex: '#1f3154',
        mistHex: '#7395c8',
        rimHex: '#b4d0f5',
        withSpires: true,
        mistOpacity: 0.68,
      },
    },
    {
      zPos: -19.2,
      yPos: 4.2,
      width: 86,
      height: 8.6,
      baseOpacity: 0.24,
      parallaxFactor: 0.08,
      dayHex: 0xa4bce0,
      duskHex: 0x7b78a4,
      nightHex: 0x45669c,
      texOpts: {
        seed: 881,
        silhouetteHex: '#25385c',
        mistHex: '#82a4d6',
        rimHex: '#c6defa',
        withSpires: false,
        mistOpacity: 0.78,
      },
    },
  ];

  const mistLayers = [];
  for (let i = 0; i < mistLayerConfigs.length; i++) {
    const mc = mistLayerConfigs[i];
    const tex = createGothicMistSkylineTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.nightHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistLayers.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.15,
    });
  }

  /* ==========================================================================
   * 5. 远处阁楼零星闪烁暖黄微弱灯窗星点（GLSL Shader Points）
   * ========================================================================== */
  const atticWindowStars = createDistantAtticWindowStars(THREE, tracker, rng);
  group.add(atticWindowStars.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env) — 严守零 GC 分配
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（每帧零 new）
  const cDayBackdrop = new THREE.Color(0xd2e0f5);
  const cDuskBackdrop = new THREE.Color(0xcfaec8);
  const cNightBackdrop = new THREE.Color(0x98b4e0);
  const cFogDay = new THREE.Color(0x9cb4d6);
  const cFogDusk = new THREE.Color(0x6d6992);
  const cFogNight = new THREE.Color(0x1b2d52);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0x7c92b6);
  const cCloudDusk = new THREE.Color(0x56547e);
  const cCloudNight = new THREE.Color(0x283e68);
  const cRimDay = new THREE.Color(0xcfe0f7);
  const cRimDusk = new THREE.Color(0xa69cc8);
  const cRimNight = new THREE.Color(0x6e98d6);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 同步相机横移，平滑驱动弧幕与云雾深度视差
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕昼夜/雨雾/闪电色彩与明度联动（雨夜保持通透蓝金层次，闪电骤亮远方尖塔）
    backdropPivot.position.x = smoothCamX * 0.22;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.74);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.88);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

      const hazeMix = Math.min(0.38, fog * 0.28 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持雨夜默认下画幕大钟楼金盘与蓝青屋脊饱满可读（不闷黑、不过曝）
      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.66;
      const nightLit = 0.56;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.62;
    }

    // 2. 2 层翻涌雨云带滚动 + 闪电照亮云缘
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.88);

    tmpColB.copy(cRimDay);
    if (dusk > 0.01) tmpColB.lerp(cRimDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cRimNight, night * 0.88);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.75);

    for (let i = 0; i < stormClouds.length; i++) {
      const cb = stormClouds[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.55 + rain * 0.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uCloudTint.value.copy(tmpColA);
      cb.mat.uniforms.uRimTint.value.copy(tmpColB);
      cb.mat.uniforms.uLightning.value = lightning;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.85 + rain * 0.28 + fog * 0.26)
      );
      cb.mesh.position.x = smoothCamX * cb.parallaxFactor;
    }

    // 3. 哥特尖顶与屋脊雾岚带缓动呼吸
    for (let i = 0; i < mistLayers.length; i++) {
      const ml = mistLayers[i];
      tmpColA.copy(ml.dayCol);
      if (dusk > 0.01) tmpColA.lerp(ml.duskCol, dusk * 0.85);
      if (night > 0.01) tmpColA.lerp(ml.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);
      ml.mat.color.copy(tmpColA);

      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.42 + ml.phase);
      ml.mat.opacity = Math.min(0.58, ml.baseOpacity * (0.82 + fog * 0.76 + rain * 0.24) * breathe);
      ml.mesh.position.x = smoothCamX * ml.parallaxFactor + Math.sin(elapsed * 0.16 + ml.phase) * 0.55;
      ml.mesh.position.y = ml.baseY + Math.cos(elapsed * 0.24 + ml.phase) * 0.10;
    }

    // 4. 远处阁楼暖黄灯窗星点微闪烁
    atticWindowStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.20 + dusk * 0.68 + night * 1.05) * (1.0 - fog * 0.36) * (1.0 - rain * 0.12);
    atticWindowStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.16, 1.30);
    atticWindowStars.points.position.x = smoothCamX * 0.16;
  }

  function dispose() {
    for (let i = 0; i < maskedSkylineMeshes.length; i++) {
      try {
        maskedSkylineMeshes[i].obj.visible = maskedSkylineMeshes[i].prevVisible;
      } catch (_) {}
    }
    maskedSkylineMeshes.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/capital_belltower/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 前景雨帘框景、中景立面精修与高反光雨洼层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡步行区与 hero/near/props/far 四机位、全量 tracker 释放铁律：
 *   1. 清剿低模绿球：精确特征可逆隐藏原场景墙面/钟楼 110 枚 Icosahedron 扁平绿色藤球，
 *      原位换装多层手绘暗湿常春藤垂蔓（H.createLayeredFoliageCluster），dispose() 完整还原；
 *   2. R2 电影级前景雨帘石拱框景（z >= walkBounds.maxZ + 2.4，严守视野外侧边缘）：
 *      - 左右对称潮湿暗青石哥特雨拱翼（H.createExtrudedGothicArch）+ 斜挑铸铁滴水檐槽
 *      - 动态下落的前景檐下雨帘细水丝/水滴（InstancedMesh 144 缕轻盈垂直循环落雨，吃进移轴景深）
 *      - 攀附潮湿拱角的暗湿常春藤垂蔓与暖琥珀铁艺壁灯（零 PointLight）
 *   3. R3 中景旧钟楼与暗巷砖墙解积木化：
 *      - H.createExtrudedGothicArch 强化钟楼拱门/冰霜彩窗、过街尖拱洞与两侧维多利亚门窗
 *      - 湿青石扶壁石肋（PBR bumps.ashlar / roughness.ashlar 动态压低粗糙度表现雨水包浆）
 *      - 6 面雨湿沉重的旧城区深靛暗金旗帘（H.createDrapedFabricBanner）
 *   4. R4 高反光雨水积洼与全员接触阴影：
 *      - 6 处有机高反光雨水积洼（H.createWetPuddleMirror，alwaysRipple: true + 踏水波纹 + 煤气灯暖金水面微晕，
 *        精确错开原场景 5 处水洼坐标与高度，零重叠、零 Z-fighting）
 *      - 全面铺设墙根、扶壁、钟楼台基、书报亭、木箱、雨水桶、围栏、黑猫与路灯脚接触阴影贴花
 *   5. R7 雾气煤气灯体积光晕罩与 5 处冷银雨雾/暖琥珀气灯光尘（H.createSunbeamDustMotes）
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_near_layer';

  const rng = makeSeededRng(20261206);
  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 2.65; // 5.25（远离步行区与南栏杆，严守移轴前景虚化带）

  // 共享 PBR 凹凸与粗糙度贴图引用（绝不传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 新建材质（全部由 tracker.mat 统一释放）
  const wetBluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x434f64,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.42,
    metalness: 0.12,
  }));

  const darkTrimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x526078,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.38,
    metalness: 0.14,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c26,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.34,
    metalness: 0.86,
  }));

  const tarnishedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8964e,
    roughness: 0.34,
    metalness: 0.84,
  }));

  const fgSconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: new THREE.Color(0xffb852),
    emissiveIntensity: 1.75,
    roughness: 0.16,
  }));

  // 需随雨势动态调节雨水包浆粗糙度的石材列表
  const wetStoneEntries = [
    { mat: wetBluestoneMat, dryRough: 0.68, wetRough: 0.24 },
    { mat: darkTrimStoneMat, dryRough: 0.64, wetRough: 0.22 },
  ];

  const foliageAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const fgHaloMats = [];
  const fogConeEntries = [];

  /* ==========================================================================
   * 【零】清剿低模绿球：可逆掩隐原场景墙面与钟楼的 110 枚 Icosahedron 扁平绿球藤蔓，
   *       原位替换为通透柔和的多层手绘暗湿常春藤垂蔓（H.createLayeredFoliageCluster）
   * ========================================================================== */
  const maskedLowPolyIvy = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'IcosahedronGeometry' &&
        obj.material &&
        obj.material.color &&
        typeof obj.material.color.getHex === 'function' &&
        obj.material.color.getHex() === 0x163829
      ) {
        maskedLowPolyIvy.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  // 原位换装细腻暗湿常春藤垂蔓（4 号老宅石墙 + 旧钟楼左右扶壁 + 巷角檐壁）
  const wallIvyConfigs = [
    { x: 2.05, y: 6.15, z: -3.70, w: 1.55, h: 3.10, d: 0.34, layers: 6, seed: 301 },
    { x: 3.55, y: 5.55, z: -3.70, w: 1.75, h: 2.45, d: 0.34, layers: 6, seed: 302 },
    { x: 5.55, y: 6.75, z: -3.70, w: 1.65, h: 3.35, d: 0.36, layers: 6, seed: 303 },
    { x: 7.18, y: 7.85, z: -3.38, w: 1.32, h: 3.60, d: 0.38, layers: 6, seed: 304 },
    { x: 7.22, y: 4.35, z: -3.38, w: 1.24, h: 3.15, d: 0.36, layers: 5, seed: 305 },
    { x: 12.42, y: 7.65, z: -3.38, w: 1.32, h: 3.55, d: 0.38, layers: 6, seed: 306 },
    { x: 12.38, y: 4.15, z: -3.38, w: 1.22, h: 2.95, d: 0.36, layers: 5, seed: 307 },
    { x: -6.45, y: 5.65, z: -3.72, w: 1.38, h: 2.85, d: 0.34, layers: 5, seed: 308 },
    { x: -13.35, y: 6.10, z: -3.72, w: 1.42, h: 3.05, d: 0.34, layers: 5, seed: 309 },
  ];
  for (let i = 0; i < wallIvyConfigs.length; i++) {
    const ic = wallIvyConfigs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: ic.w,
      height: ic.h,
      depth: ic.d,
      layers: ic.layers,
      color: 0x6f967d,
      swayAmp: 0.036,
      seed: ic.seed,
      withShadow: false,
    });
    vine.position.set(ic.x, ic.y, ic.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景雨帘石拱与滴水檐槽框景（z >= 5.0，严禁遮挡中央暗巷与 4 机位）
   * ========================================================================== */

  // 收集前缀滴水檐槽的世界空间锚点，用于精确定位动态下落的檐下雨帘水丝
  const rainEaveZones = [];

  function addForegroundRainArchWing({
    x,
    z,
    rotY,
    width = 2.1,
    height = 6.2,
    frameWidth = 0.36,
    depth = 0.48,
    hasSconce = true,
    seedBase = 100,
  }) {
    const innerSign = x < 0 ? 1 : -1;
    const wing = new THREE.Group();
    wing.position.set(x, -0.10, z);
    wing.rotation.y = rotY;

    // 1. 潮湿暗青石哥特尖拱边翼（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0x455168,
      accentColor: 0xb8964e,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    if (arch.stoneMat) {
      wetStoneEntries.push({ mat: arch.stoneMat, dryRough: 0.72, wetRough: 0.25 });
    }
    wing.add(arch);

    // 实心湿青石底座墩台（深扎路面之下消除任何悬空缝）
    const spanW = width + frameWidth * 2 + 0.45;
    const plinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.56, depth + 0.42)),
      wetBluestoneMat
    );
    plinth.position.set(0, -0.18, 0);
    plinth.receiveShadow = true;
    wing.add(plinth);

    // 2. 斜挑铸铁滴水檐槽（Trough + 弧形锻铁撑托 + 滴水嘴）
    const eaveLen = width + frameWidth * 2 + 1.05;
    const eaveY = height - 0.36;
    const eaveGroup = new THREE.Group();
    eaveGroup.position.set(innerSign * 0.36, eaveY, -0.18);
    eaveGroup.rotation.z = -innerSign * 0.09; // 轻微向巷内倾斜导水

    const roofSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen, 0.10, 0.86)),
      forgedIronMat
    );
    roofSlab.rotation.x = 0.28;
    roofSlab.position.set(0, 0.16, 0.08);
    eaveGroup.add(roofSlab);

    // U 型铸铁滴水槽与铆钉压边
    const troughBack = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.15, 0.045)),
      forgedIronMat
    );
    troughBack.position.set(0, 0.0, -0.26);
    const troughBottom = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.045, 0.22)),
      forgedIronMat
    );
    troughBottom.position.set(0, -0.06, -0.34);
    const troughFront = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.12, 0.12, 0.04)),
      forgedIronMat
    );
    troughFront.position.set(0, -0.01, -0.44);
    const brassBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(eaveLen + 0.14, 0.032, 0.048)),
      tarnishedBrassMat
    );
    brassBead.position.set(0, 0.055, -0.445);
    eaveGroup.add(troughBack, troughBottom, troughFront, brassBead);

    // 向内探出的铸铁滴水檐嘴（Spout）
    const spout = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 0.56, 8)),
      forgedIronMat
    );
    spout.rotation.z = innerSign * (Math.PI * 0.5 - 0.14);
    spout.position.set(innerSign * (eaveLen * 0.5 + 0.18), -0.04, -0.34);
    eaveGroup.add(spout);

    // 三道锻铁斜撑牛腿托架
    for (let b = -1; b <= 1; b++) {
      const bx = b * (eaveLen * 0.32);
      const brace = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, 0.52, 0.07)),
        forgedIronMat
      );
      brace.position.set(bx, -0.24, -0.18);
      brace.rotation.x = 0.62;
      eaveGroup.add(brace);
    }
    wing.add(eaveGroup);

    // 3. 攀附潮湿拱肩与滴水檐角的深绿常春藤（H.createLayeredFoliageCluster ivy）
    const ivyShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.48,
      height: 2.45,
      depth: 0.44,
      layers: 6,
      color: 0x628b72,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    ivyShoulder.position.set(innerSign * (width * 0.36 + frameWidth * 0.5), height - 0.65, -0.34);
    wing.add(ivyShoulder);
    foliageAnimators.push(ivyShoulder);

    const ivyLower = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.05,
      height: 1.75,
      depth: 0.36,
      layers: 5,
      color: 0x587d68,
      swayAmp: 0.048,
      seed: seedBase + 2,
      withShadow: false,
    });
    ivyLower.position.set(-innerSign * (width * 0.32), height * 0.62, -0.26);
    wing.add(ivyLower);
    foliageAnimators.push(ivyLower);

    // 4. 内侧柱身精致锻铁暖琥珀壁灯（零 PointLight，营造电影景深暖色散景）
    if (hasSconce) {
      const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.32, 0.05, 0.05)),
        forgedIronMat
      );
      arm.position.set(jambX - innerSign * 0.28, 3.08, -depth * 0.32);
      const hood = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.16, 0.18, 6)),
        forgedIronMat
      );
      hood.position.set(jambX - innerSign * 0.42, 3.26, -depth * 0.32);
      const lampCore = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 6)),
        fgSconceGlowMat
      );
      lampCore.position.set(jambX - innerSign * 0.42, 3.04, -depth * 0.32);

      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffb852,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.set(jambX - innerSign * 0.42, 3.04, -depth * 0.36);
      halo.scale.set(2.3, 2.3, 1);
      wing.add(arm, hood, lampCore, halo);
      fgHaloMats.push(hMat);
    }

    group.add(wing);

    // 登记此拱翼滴水檐沿对应的世界坐标雨帘带
    rainEaveZones.push({
      cx: x + innerSign * 0.55,
      cz: z - 0.45,
      spanX: 1.95,
      spanZ: 1.15,
      topY: height - 0.45,
    });
    return wing;
  }

  // 主画面左右对称前景哥特雨拱翼（hero/far 两侧优雅框景，near/props 零遮挡）
  addForegroundRainArchWing({
    x: -6.85,
    z: fgEdgeZ,
    rotY: 0.50,
    width: 2.1,
    height: 6.2,
    frameWidth: 0.36,
    depth: 0.48,
    hasSconce: true,
    seedBase: 110,
  });
  addForegroundRainArchWing({
    x: 6.85,
    z: fgEdgeZ,
    rotY: -0.50,
    width: 2.1,
    height: 6.2,
    frameWidth: 0.36,
    depth: 0.48,
    hasSconce: true,
    seedBase: 120,
  });

  // 街区东西两端收边前景雨拱翼（横移探索至街尾仍延续雨帘哥特框景）
  addForegroundRainArchWing({
    x: -19.1,
    z: fgEdgeZ - 0.25,
    rotY: 0.48,
    width: 2.0,
    height: 5.9,
    frameWidth: 0.34,
    depth: 0.44,
    hasSconce: false,
    seedBase: 130,
  });
  addForegroundRainArchWing({
    x: 19.1,
    z: fgEdgeZ - 0.25,
    rotY: -0.48,
    width: 2.0,
    height: 5.9,
    frameWidth: 0.34,
    depth: 0.44,
    hasSconce: false,
    seedBase: 140,
  });

  // 2. 动态下落的前景檐下雨帘细水丝 / 水滴（InstancedMesh 144 缕垂直循环落雨，吃进移轴景深）
  const rainCurtainCount = 144;
  const rainThreadGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.011, 0.52, 4));
  const rainThreadMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcbe4ff,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const rainCurtainInst = new THREE.InstancedMesh(rainThreadGeo, rainThreadMat, rainCurtainCount);
  rainCurtainInst.frustumCulled = false;

  const rainThreads = [];
  for (let i = 0; i < rainCurtainCount; i++) {
    // 104 缕密集挂在 4 处前景哥特雨拱滴水檐槽下；40 缕轻盈垂于左右高檐余缘营造移轴电影感
    const isOuterHigh = i >= 104;
    let rx, rz, maxY;
    if (!isOuterHigh) {
      const zone = rainEaveZones[i % rainEaveZones.length];
      rx = zone.cx + (rng() - 0.5) * zone.spanX;
      rz = zone.cz + (rng() - 0.5) * zone.spanZ;
      maxY = zone.topY + (rng() - 0.5) * 0.35;
    } else {
      const side = (i % 2 === 0) ? -1 : 1;
      rx = side * (4.8 + rng() * 10.5);
      rz = fgEdgeZ - 0.75 + (rng() - 0.5) * 0.9;
      maxY = 5.6 + rng() * 1.4;
    }
    rainThreads.push({
      x: rx,
      y: rng() * maxY,
      z: rz,
      maxY,
      vy: 4.8 + rng() * 4.2,
      lenScale: 0.65 + rng() * 0.95,
      thickScale: 0.75 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(rainCurtainInst);

  /* ==========================================================================
   * 【二】R3 中景旧钟楼与暗巷砖墙解积木化（斜角哥特尖拱、扶壁石肋、滴水檐与深靛暗金旗帘）
   * ========================================================================== */

  // 1. 哥特斜角尖拱大门与窗套（全部精确对齐立面 z，零遮挡既有门牌/拉索/爬梯）
  const facadeArches = [
    // (a) 旧钟楼底层主门深邃哥特尖拱门套（外宽 3.20 → 左缘 x = 8.20，精准避开 x = 8.08 的暗铃拉索）
    {
      x: 9.8, y: 0.02, z: -3.44, ry: 0,
      opts: { width: 2.60, height: 4.68, frameWidth: 0.30, depth: 0.44, springRatio: 0.58, tracery: false, pillarBases: true, withShadow: false, color: 0x4b5870, accentColor: 0xb8964e },
    },
    // (b) 旧钟楼中段冰霜彩窗外重斜角哥特石拱框（外包既有 btGothicWin）
    {
      x: 9.8, y: 7.42, z: -3.80, ry: 0,
      opts: { width: 2.02, height: 4.55, frameWidth: 0.24, depth: 0.34, springRatio: 0.64, tracery: false, pillarBases: true, withShadow: false, color: 0x4e5c75, accentColor: 0xc2a058 },
    },
    // (c) 3 号跨街过街楼哥特尖拱洞门套（拱顶 y = 5.02 精准收于星辰祭搪瓷牌 y = 5.42 下缘）
    {
      x: -2.0, y: 0.0, z: -3.44, ry: 0,
      opts: { width: 3.24, height: 5.02, frameWidth: 0.32, depth: 0.42, springRatio: 0.62, tracery: false, pillarBases: true, withShadow: false, color: 0x49566e, accentColor: 0xb8964e },
    },
    // (d) 3 号过街楼二层中窗花饰哥特尖拱套
    {
      x: -2.0, y: 6.08, z: -3.46, ry: 0,
      opts: { width: 1.24, height: 1.92, frameWidth: 0.14, depth: 0.20, springRatio: 0.62, tracery: true, pillarBases: false, color: 0x526078, accentColor: 0xb8964e },
    },
    // (e) 1 号老宅底层尖拱木门套 + 二层中窗花饰尖拱
    {
      x: -16.8, y: 0.12, z: -3.72, ry: 0,
      opts: { width: 1.56, height: 2.86, frameWidth: 0.18, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0x49566e, accentColor: 0xb2904c },
    },
    {
      x: -16.8, y: 4.62, z: -3.75, ry: 0,
      opts: { width: 1.12, height: 1.82, frameWidth: 0.14, depth: 0.18, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x526078, accentColor: 0xb2904c },
    },
    // (f) 2 号老宅二层铁艺阳台上方中窗哥特尖拱
    {
      x: -10.0, y: 4.02, z: -3.76, ry: 0,
      opts: { width: 1.18, height: 1.92, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x505e76, accentColor: 0xb2904c },
    },
    // (g) 4 号老宅底层尖拱木门套（精准避开西侧旧信箱/砖洞 x = 2.8）
    {
      x: 4.1, y: 0.12, z: -3.72, ry: 0,
      opts: { width: 1.54, height: 2.86, frameWidth: 0.18, depth: 0.26, springRatio: 0.64, tracery: false, pillarBases: true, color: 0x48556c, accentColor: 0xb2904c },
    },
    // (h) 5 号老宅东跨二层窗哥特尖拱（避开 x = 15.2~17.4 的铜质排水管与消防铁梯）
    {
      x: 18.6, y: 4.10, z: -3.66, ry: 0,
      opts: { width: 1.15, height: 1.82, frameWidth: 0.14, depth: 0.20, springRatio: 0.60, tracery: true, pillarBases: false, color: 0x505e76, accentColor: 0xb2904c },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    if (archObj.stoneMat) {
      wetStoneEntries.push({ mat: archObj.stoneMat, dryRough: 0.72, wetRough: 0.26 });
    }
    group.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 2. 暗巷立面阶梯式湿青石扶壁石肋与铸铁滴水腰檐（破除方盒建筑硬角，体现维多利亚石砌立体感）
  const pilasterSpecs = [
    { x: -13.45, z: -3.68, h: 11.2, w: 0.56, d: 0.44 },
    { x: -6.55, z: -3.68, h: 12.2, w: 0.58, d: 0.46 },
    { x: -5.60, z: -3.42, h: 12.6, w: 0.62, d: 0.52 },
    { x: 1.62, z: -3.42, h: 11.6, w: 0.60, d: 0.50 },
    { x: 6.58, z: -3.66, h: 11.4, w: 0.56, d: 0.44 },
    { x: 7.04, z: -3.38, h: 13.4, w: 0.72, d: 0.64 },
    { x: 12.56, z: -3.38, h: 13.4, w: 0.72, d: 0.64 },
    { x: 12.96, z: -3.62, h: 12.4, w: 0.58, d: 0.46 },
  ];
  const capGeo = tracker.geo(new THREE.ConeGeometry(0.46, 0.76, 4));
  const dripBandGeo = tracker.geo(new THREE.BoxGeometry(1.0, 0.14, 0.22));

  for (let i = 0; i < pilasterSpecs.length; i++) {
    const ps = pilasterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(ps.x, 0, ps.z);

    // 底层宽石基 + 主立柱 + 中段斜收线脚 + 哥特四棱尖帽
    const base = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.18, 3.2, ps.d + 0.16)),
      wetBluestoneMat
    );
    base.position.y = 1.6;
    base.receiveShadow = true;

    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w, ps.h - 3.2, ps.d)),
      darkTrimStoneMat
    );
    shaft.position.y = 3.2 + (ps.h - 3.2) * 0.5;
    shaft.castShadow = true;

    const belt = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(ps.w + 0.22, 0.22, ps.d + 0.22)),
      darkTrimStoneMat
    );
    belt.position.y = 3.25;

    const cap = new THREE.Mesh(capGeo, wetBluestoneMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.scale.set(ps.w * 1.1, 1.0, ps.d * 1.1);
    cap.position.y = ps.h + 0.36;

    pg.add(base, shaft, belt, cap);
    group.add(pg);
  }

  // 沿街商宅底层出挑锻铁斜檐滴水条（强化雨夜水平明暗高光边缘）
  [
    { x: -16.8, z: -3.62, len: 5.8, y: 3.42 },
    { x: 4.1, z: -3.62, len: 4.6, y: 3.42 },
    { x: 16.4, z: -3.52, len: 6.4, y: 3.45 },
  ].forEach((eave) => {
    const strip = new THREE.Mesh(dripBandGeo, forgedIronMat);
    strip.position.set(eave.x, eave.y, eave.z);
    strip.scale.set(eave.len, 1, 1);
    strip.rotation.x = 0.24;
    group.add(strip);
  });

  // 3. 悬垂雨湿沉重的旧城区深靛暗金旗帘（H.createDrapedFabricBanner）
  const bannerConfigs = [
    // 3 号过街楼拱洞两侧石墩（深靛蓝 + 暗金市政盾徽）
    { x: -4.55, y: 4.62, z: -3.32, ry: 0, w: 0.72, h: 2.18, p: '#18274c', a: '#bfa054', emblem: 'crest', fringe: true },
    { x: 0.55, y: 4.62, z: -3.32, ry: 0, w: 0.72, h: 2.18, p: '#18274c', a: '#bfa054', emblem: 'crest', fringe: true },
    // 旧钟楼高段扶壁左右深蓝冰晶长旗（呼应十三响霜蓝主题）
    { x: 7.42, y: 11.55, z: -3.32, ry: 0, w: 0.84, h: 2.95, p: '#162954', a: '#c6a75e', emblem: 'crystal', fringe: true },
    { x: 12.18, y: 11.55, z: -3.32, ry: 0, w: 0.84, h: 2.95, p: '#162954', a: '#c6a75e', emblem: 'crystal', fringe: true },
    // 西段 2 号宅角与东段 5 号宅角旧城区深靛鸢尾挂旗
    { x: -13.15, y: 6.15, z: -3.64, ry: 0, w: 0.70, h: 2.15, p: '#1d2d52', a: '#b89850', emblem: 'fleur', fringe: false },
    { x: 19.22, y: 6.20, z: -3.54, ry: 0, w: 0.70, h: 2.15, p: '#1d2d52', a: '#b89850', emblem: 'fleur', fringe: false },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.fringe,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.15 });
  }

  /* ==========================================================================
   * 【三】R4 6 处高反光有机雨水积洼（严避原场景 5 处水洼，零重叠/零 Z-fighting）+ 全员接触阴影
   * ========================================================================== */

  const puddleConfigs = [
    // 精确落于既有 5 处水洼 (-15.4, -5.2[英雄暗语], 0.6, 7.4, 13.8) 的空白青石段之间
    { x: -11.4, z: 0.95, rx: 1.62, rz: 0.86, col: 0x5c80b6, warmCol: 0xffbe5c, baseOp: 0.78, seed: 109 },
    { x: -2.15, z: -0.58, rx: 1.54, rz: 0.80, col: 0x6788be, warmCol: 0xf4a8c0, baseOp: 0.80, seed: 211 },
    { x: 3.35, z: -0.35, rx: 1.58, rz: 0.82, col: 0x5d82b8, warmCol: 0xffc060, baseOp: 0.78, seed: 317 },
    { x: 10.45, z: -0.15, rx: 1.70, rz: 0.84, col: 0x6290cc, warmCol: 0x93c5fd, baseOp: 0.80, seed: 421 },
    { x: -8.45, z: 1.55, rx: 1.36, rz: 0.70, col: 0x597cb0, warmCol: 0xffbe5c, baseOp: 0.74, seed: 523 },
    { x: 16.65, z: 0.25, rx: 1.48, rz: 0.76, col: 0x5d84ba, warmCol: 0xffc062, baseOp: 0.76, seed: 631 },
  ];

  const reflDiscGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  reflDiscGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: true,
      y: 0.015, // 严格错开既有水洼的 y=0.024，且高于路面与阴影贴花 0.009，零 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);

    // 水面暖琥珀煤气灯/钟楼蓝金柔光倒影薄晕片
    const reflMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: pc.warmCol,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const reflMesh = new THREE.Mesh(reflDiscGeo, reflMat);
    reflMesh.scale.set(pc.rx * 0.86, 1, pc.rz * 0.74);
    reflMesh.position.set(pc.x, 0.018, pc.z);
    group.add(reflMesh);

    puddleEntries.push({
      puddle,
      reflMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      phase: i * 1.37,
      lastStepRipple: -10,
    });
  }

  // 全员深沉接触阴影贴花（H.createContactShadowDecal，彻底消除雨巷所有建筑与道具悬浮感）
  function addShadow(x, z, w, d, opacity = 0.46, shape = 'oval', y = 0.009) {
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y,
      shape,
      color: 0x060a14,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 北侧建筑墙根与扶壁底座接触阴影
  addShadow(-16.8, -3.55, 6.8, 1.45, 0.48, 'rect'); // 1 号老宅墙根
  addShadow(-10.0, -3.55, 7.0, 1.45, 0.46, 'rect'); // 2 号老宅墙根
  addShadow(-4.65, -3.32, 2.55, 1.55, 0.50, 'rect'); // 3 号过街楼左墩
  addShadow(0.65, -3.32, 2.55, 1.55, 0.50, 'rect');  // 3 号过街楼右墩
  addShadow(4.1, -3.55, 5.5, 1.45, 0.48, 'rect');    // 4 号老宅墙根
  addShadow(9.8, -3.18, 6.2, 2.15, 0.54, 'rect');    // 旧钟楼塔基与门阶
  addShadow(16.4, -3.48, 7.4, 1.50, 0.48, 'rect');   // 5 号老宅墙根

  // 街景固定物件接触阴影：书报亭、避雨长椅、黑伞、旧信箱、排水管、防撞柱
  addShadow(-11.6, -2.95, 4.15, 2.10, 0.52, 'rect'); // 暮钟旧书报亭
  addShadow(-8.6, -2.55, 2.35, 1.08, 0.44, 'rect');  // 避雨木长椅
  addShadow(-9.72, -2.42, 0.85, 0.85, 0.36, 'oval'); // 斜靠长柄黑伞
  addShadow(2.18, -3.27, 0.96, 0.96, 0.46, 'oval');  // 维多利亚暗红铸铁信箱
  addShadow(-3.78, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞左防撞柱
  addShadow(-0.22, -3.18, 0.62, 0.62, 0.42, 'oval'); // 过街拱洞右防撞柱
  addShadow(15.2, -3.38, 1.15, 0.95, 0.44, 'oval');  // 东侧排水铜管底弯

  // 既有 6 盏铁艺瓦斯路灯底座接触阴影
  [
    [-18.2, -2.60], [-13.0, -2.60], [-5.2, -2.55],
    [2.6, -2.55], [8.0, -2.65], [15.8, -2.55],
  ].forEach(([lx, lz]) => addShadow(lx, lz, 1.08, 1.08, 0.46, 'oval'));

  // 东西两端街口门墩接触阴影
  addShadow(-19.8, -2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(-19.8, 2.9, 1.48, 1.48, 0.48, 'rect');
  addShadow(19.7, -2.6, 1.38, 1.38, 0.48, 'rect');
  addShadow(19.7, 2.6, 1.38, 1.38, 0.48, 'rect');

  // 南侧前景围栏、3 只橡木雨桶、黑猫石阶与前景哥特雨拱接触阴影
  [-16.2, -11.4, -3.2, 11.2, 16.4].forEach((fx) => addShadow(fx, 3.85, 3.75, 0.92, 0.46, 'rect'));
  [[-14.2, 3.55], [4.2, 3.55], [14.0, 3.60]].forEach(([bx, bz]) => addShadow(bx, bz, 1.18, 1.18, 0.48, 'oval'));
  addShadow(5.45, 3.32, 0.88, 0.88, 0.42, 'oval', 0.168); // 黑猫坐于南路缘石顶面 y = 0.16

  /* ==========================================================================
   * 【四】R7 雾气煤气灯体积光晕锥与雨夜悬浮细水雾尘（零新增 PointLight）
   * ========================================================================== */

  // 1. 6 盏既有瓦斯路灯下方柔和体积雾光锥（薄透叠加，雨雾越浓光锥越氤氲）
  const fogConeGeo = tracker.geo(new THREE.ConeGeometry(1.75, 3.9, 18, 1, true));
  const gasLampLightSites = [
    { x: -18.2, z: -2.60, h: 4.10 },
    { x: -13.0, z: -2.60, h: 4.35 },
    { x: -5.2, z: -2.55, h: 4.45 },
    { x: 2.6, z: -2.55, h: 4.35 },
    { x: 8.0, z: -2.65, h: 4.45 },
    { x: 15.8, z: -2.55, h: 4.35 },
  ];
  for (let i = 0; i < gasLampLightSites.length; i++) {
    const ls = gasLampLightSites[i];
    const cMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc670,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const cone = new THREE.Mesh(fogConeGeo, cMat);
    cone.position.set(ls.x, ls.h - 1.98, ls.z + 0.16);
    group.add(cone);
    fogConeEntries.push({ mat: cMat, phase: i * 1.42 });
  }

  // 2. 5 处冷银雨雾 + 暖琥珀气灯光尘（H.createSunbeamDustMotes）
  const dustConfigs = [
    // 西段书报亭与瓦斯路灯暖冷交织雾尘
    {
      x: -12.4, y: 2.55, z: -1.15, rz: -0.10,
      opts: { count: 64, width: 7.2, height: 4.6, depth: 3.8, colors: [0xffcc70, 0xffe8b0, 0x93c5fd, 0xcbe8ff], size: 19, opacity: 0.62, speed: 0.26, seed: 701 },
    },
    // 中央过街拱洞与核心雨洼雾气细尘
    {
      x: -3.2, y: 2.75, z: -0.85, rz: -0.08,
      opts: { count: 82, width: 8.4, height: 5.0, depth: 4.2, colors: [0xcbe8ff, 0x93c5fd, 0xffcc74, 0xf8b4d9], size: 20, opacity: 0.66, speed: 0.28, seed: 702 },
    },
    // 暗巷中东段信箱与告示栏煤气灯光尘
    {
      x: 3.6, y: 2.65, z: -1.05, rz: -0.06,
      opts: { count: 68, width: 7.4, height: 4.8, depth: 3.8, colors: [0xffcc70, 0xffe4a8, 0xbae6fd, 0x93c5fd], size: 19, opacity: 0.62, speed: 0.25, seed: 703 },
    },
    // 旧钟楼下蓝银霜辉与雨雾悬浮尘
    {
      x: 9.8, y: 4.45, z: -1.65, rz: 0.10,
      opts: { count: 84, width: 7.8, height: 6.4, depth: 4.4, colors: [0x93c5fd, 0xcbe8ff, 0x7dd3fc, 0xffe5a8], size: 21, opacity: 0.68, speed: 0.30, seed: 704 },
    },
    // 东段排水管与学院门墩雨雾微尘
    {
      x: 16.2, y: 2.75, z: -0.95, rz: 0.08,
      opts: { count: 58, width: 6.6, height: 4.8, depth: 3.6, colors: [0xcbe8ff, 0x93c5fd, 0xffca6e], size: 18, opacity: 0.60, speed: 0.28, seed: 705 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) — 零 GC 分配
   * ========================================================================== */
  const tmpObj = new THREE.Object3D();
  const cRainNormal = new THREE.Color(0xcbe4ff);
  const cRainFlash = new THREE.Color(0xf0f9ff);
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.38;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 湿青石与哥特石拱 PBR 雨水包浆粗糙度联动
    const wetMix = Math.min(1, 0.40 + rain * 0.60);
    for (let i = 0; i < wetStoneEntries.length; i++) {
      const ws = wetStoneEntries[i];
      ws.mat.roughness = THREE.MathUtils.lerp(ws.dryRough, ws.wetRough, wetMix);
    }

    // 2. 前景暖琥珀壁灯与雾气光锥呼吸
    const nightBoost = 0.36 + dusk * 0.68 + night * 1.12 + fog * 0.36;
    fgSconceGlowMat.emissiveIntensity = nightBoost * 1.45 + lightning * 0.75 + Math.sin(elapsed * 3.1) * 0.14;
    for (let i = 0; i < fgHaloMats.length; i++) {
      fgHaloMats[i].opacity = Math.min(0.84, (0.28 + fog * 0.28) * nightBoost * (0.92 + 0.08 * Math.sin(elapsed * 4.2 + i * 1.7)));
    }
    for (let i = 0; i < fogConeEntries.length; i++) {
      const fc = fogConeEntries[i];
      const pulse = 0.90 + 0.10 * Math.sin(elapsed * 2.8 + fc.phase);
      fc.mat.opacity = Math.min(0.18, (0.042 + fog * 0.068 + rain * 0.025) * nightBoost * pulse);
    }

    // 3. 动态下落的前景檐下雨帘细水丝（吃进移轴景深，雨停时转为细碎檐滴）
    const activeRain = Math.max(0.28, rain);
    const windSlant = -0.04 - wind * 0.11;
    rainThreadMat.opacity = Math.min(0.76, 0.26 + activeRain * 0.42 + lightning * 0.24);
    rainThreadMat.color.copy(cRainNormal);
    if (lightning > 0.01) rainThreadMat.color.lerp(cRainFlash, lightning * 0.75);

    const speedMult = 0.72 + activeRain * 0.85;
    for (let i = 0; i < rainCurtainCount; i++) {
      const rt = rainThreads[i];
      rt.y -= rt.vy * speedMult * safeDt;
      if (rt.y < 0.06) {
        rt.y = rt.maxY;
      }
      const swayX = Math.sin(elapsed * 1.6 + rt.phase) * 0.03 * (1 + wind);
      tmpObj.position.set(rt.x + swayX, rt.y, rt.z);
      tmpObj.rotation.set(0, 0, windSlant);
      tmpObj.scale.set(rt.thickScale, rt.lenScale * (0.82 + activeRain * 0.45), rt.thickScale);
      tmpObj.updateMatrix();
      rainCurtainInst.setMatrixAt(i, tmpObj.matrix);
    }
    rainCurtainInst.instanceMatrix.needsUpdate = true;

    // 4. 暗湿常春藤垂蔓与旧城区沉重旗帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const heavyBannerStrength = 0.34 + wind * 1.15; // 雨湿布料摆幅更沉稳
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, heavyBannerStrength);
    }

    // 5. 6 处高反光有机雨水积洼：联动雨滴涟漪 + 暖金水面倒影微颤 + 主角踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.74 + rain * 0.36));
      }
      const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 3.8 + pe.phase);
      pe.reflMat.opacity = Math.min(0.46, (0.14 + rain * 0.14 + night * 0.10 + dusk * 0.06) * shimmer);

      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 6. 冷银雨雾与暖琥珀气灯光尘更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 7. 哥特石拱动态联动
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyIvy.length; i++) {
      try {
        maskedLowPolyIvy[i].obj.visible = maskedLowPolyIvy[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyIvy.length = 0;
    wetStoneEntries.length = 0;
    foliageAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    fgHaloMats.length = 0;
    fogConeEntries.length = 0;
    rainThreads.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/capital_belltower/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 王都 · 旧钟楼与雨夜暗巷（capital_belltower）— 雾气煤气灯、侦探线索暗痕与克制推演微交互层
 *
 * 严格遵循零 import、零新增 PointLight、不与原场景 3 出口 / 5 交互重叠（间距均 >= 2.32m）、
 * 每帧零 GC 分配、无 document 安全降级、全量 tracker.dispose() 铁律：
 *   1. 英雄道具组 A【雾气铸铁煤气灯柱群】：4 盏 H.createCarvedLanternPost（withLight: false）
 *      + 双层圆锥雾气光晕罩 + 湿青石地面暖金反射池，随雨雾微颤；
 *   2. 英雄道具组 B【檐下侦探线索暗痕小景】（x=+0.55, z=-2.52）：定制 LatheGeometry 铁箍接雨水桶、
 *      半倾倒潮湿木箱、翻开旧记事册（H.createDetailedBookstack）、破损火漆印湿润信封、
 *      定制 LatheGeometry/ExtrudeGeometry 遗落黄铜怀表壳与八角袖扣、青石板淡冰蓝魔导残灰与泥靴暗痕贴花；
 *   3. 配套小景【雾中接水木桶倒影】（x=-2.35, z=+2.64）：紧邻弯臂煤气灯柱的接水木桶与动态滴水涟漪；
 *   4. 英雄道具组 C【旧城区宵禁与钟楼修缮告示栏】（x=+5.95, z=-2.85）：雨檐木框内嵌
 *      H.createOrnateFramePainting 夜景油画 + 手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》；
 *   5. 地面微细节（H.createGroundScatterCluster）：墙角湿苔藓、暗鹅卵石、风吹湿报残页与潮湿落叶；
 *   6. R8 新增 3 处克制冷静推演口吻的西幻轻小说 [E] 微交互（带 H.createFloorMarker）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》CanvasTexture（含怀表寻物暗线注记） */
function createCurfewNoticeTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 潮湿做旧羊皮纸底色
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#ebe0c8');
  bg.addColorStop(0.55, '#dfd0b0');
  bg.addColorStop(1, '#c8b58e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 雨渍边缘暗晕
  const edgeG = ctx.createRadialGradient(192, 256, 120, 192, 256, 300);
  edgeG.addColorStop(0, 'rgba(30, 41, 59, 0)');
  edgeG.addColorStop(1, 'rgba(38, 30, 22, 0.34)');
  ctx.fillStyle = edgeG;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部深靛市政纹章抬头
  const hdr = ctx.createLinearGradient(0, 14, 384, 134);
  hdr.addColorStop(0, '#13203d');
  hdr.addColorStop(0.5, '#1d325e');
  hdr.addColorStop(1, '#101b34');
  ctx.fillStyle = hdr;
  ctx.fillRect(16, 16, 352, 118);

  ctx.strokeStyle = '#bfa054';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 336, 102);

  // 简易王都钟楼齿轮星徽
  const cx = 192;
  const cy = 62;
  ctx.strokeStyle = '#e5c87a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
    ctx.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5e4b8';
  ctx.font = 'bold 19px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('王都旧城区市政署 · 巡防通告', 192, 108);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('夜间宵禁与钟楼修缮告示', 192, 166);

  ctx.strokeStyle = 'rgba(30, 50, 94, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(42, 186);
  ctx.lineTo(342, 186);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2c2620';
  ctx.font = '15px "Microsoft YaHei", "PingFang SC", serif';
  const lines = [
    '一、旧钟楼北翼齿轮修缮期间，子夜后偶有',
    '    余震误鸣，居民听闻钟响毋须惊慌。',
    '二、雨夜煤气路灯由书报亭侧闸统一调压，',
    '    行人切勿私自拨动黄铜总阀。',
    '三、星辰祭将近，拱洞直通夜市广场，旧巷',
    '    巡逻队自二更起每半刻巡检一次。',
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 34, 214 + i * 26);
  }

  // 右下角斜钉的一枚墨迹较新的泛黄寻物字条（与檐下遗落黄铜怀表壳形成暗线呼应）
  ctx.save();
  ctx.translate(202, 422);
  ctx.rotate(-0.055);
  ctx.fillStyle = '#f8f2e2';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 7;
  ctx.fillRect(-138, -50, 276, 100);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#b49e74';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-138, -50, 276, 100);

  // 黄铜图钉
  ctx.fillStyle = '#b8862d';
  ctx.beginPath();
  ctx.arc(0, -39, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5b2121';
  ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('【补记 · 遗失协寻】', -122, -16);
  ctx.fillStyle = '#334155';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('昨夜雨急，于拱洞檐下遗失旧黄铜怀表壳', -122, 10);
  ctx.fillText('一枚，内盖刻有旧院星纹。拾获请交档案处。', -122, 32);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 檐下带雨水洇痕与破损火漆印的湿润信封 CanvasTexture */
function createDampLetterTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 192);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#dfd3b8';
  ctx.fillRect(0, 0, 256, 192);

  // 雨水洇湿暗角
  const wet = ctx.createRadialGradient(210, 152, 10, 210, 152, 128);
  wet.addColorStop(0, 'rgba(72, 62, 48, 0.42)');
  wet.addColorStop(1, 'rgba(72, 62, 48, 0)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, 0, 256, 192);

  // 信封折痕三角形
  ctx.strokeStyle = 'rgba(92, 76, 56, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(6, 6, 244, 180);
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(128, 104);
  ctx.lineTo(248, 8);
  ctx.stroke();

  // 潦草墨水字迹与被雨水晕开的字行
  ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28, 118 + i * 14, 118 + ((i * 29) % 70), 3);
  }

  // 破损暗红火漆封蜡印（裂开一角）
  ctx.fillStyle = '#8f1d24';
  ctx.beginPath();
  ctx.arc(128, 100, 22, 0.25, Math.PI * 1.82);
  ctx.lineTo(128, 100);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5c0f15';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 淡冰蓝魔导残灰与雨夜泥靴暗痕地面贴花 CanvasTexture（优雅克制，零血腥惊悚） */
function createArcaneAshBootDecalTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, sz, sz);

  // 1. 若隐若现的淡冰蓝魔导残灰微光粉末带（呈风吹星尘状轻散于石缝）
  const ashGlow = ctx.createRadialGradient(246, 240, 12, 246, 240, 175);
  ashGlow.addColorStop(0.0, 'rgba(186, 230, 253, 0.42)');
  ashGlow.addColorStop(0.45, 'rgba(125, 211, 252, 0.20)');
  ashGlow.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = ashGlow;
  ctx.fillRect(0, 0, sz, sz);

  // 细碎晶灰点粒
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996;
    const rad = 18 + (i % 13) * 12;
    const px = 248 + Math.cos(a) * rad * 1.15;
    const py = 244 + Math.sin(a) * rad * 0.85;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(125, 211, 252, 0.52)';
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 4) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 三枚克制的湿泥长靴暗痕（檐下短暂停顿后折向东侧旧钟楼方向）
  function drawBootPrint(bx, by, rot, alpha) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(18, 22, 30, ${alpha})`;
    // 前掌
    ctx.beginPath();
    ctx.ellipse(0, -18, 17, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    // 后跟
    ctx.beginPath();
    ctx.ellipse(0, 24, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // 沾染鞋缘的一丝冰蓝魔导微灰边
    ctx.strokeStyle = `rgba(147, 215, 253, ${(alpha * 0.62).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -18, 19, 29, 0, -0.6, 1.3);
    ctx.stroke();
    ctx.restore();
  }

  drawBootPrint(148, 290, 0.42, 0.44);
  drawBootPrint(252, 246, 0.78, 0.48);
  drawBootPrint(362, 210, 1.24, 0.40);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 遗落黄铜怀表精致表盘 CanvasTexture */
function createPocketWatchDialTex(THREE, tracker) {
  const sz = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b241c';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
    ctx.stroke();
  }
  // 指针定格于子夜前后
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(69, 26);
  ctx.moveTo(64, 64);
  ctx.lineTo(54, 34);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'capital_belltower_layer_props';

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

  // 共享 PBR 凹凸/粗糙度贴图引用（严禁传给 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.6, 1.6)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  const wetOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const crateWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x573c28,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.016,
    roughnessMap: woodRough,
    roughness: 0.66,
    metalness: 0.05,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c26,
    bumpMap: ironBump,
    bumpScale: 0.016,
    roughnessMap: ironRough,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const antiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a34e,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const wetSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26354d,
    bumpMap: ashlarBump,
    bumpScale: 0.018,
    roughness: 0.44,
    metalness: 0.18,
  }));

  const plinthStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b576b,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.56,
    metalness: 0.10,
  }));

  const waxRedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b24,
    roughness: 0.36,
    metalness: 0.08,
  }));

  const darkCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const rainWetMats = [
    { mat: wetOakMat, base: 0.62 },
    { mat: crateWoodMat, base: 0.66 },
    { mat: wetSlateMat, base: 0.44 },
    { mat: plinthStoneMat, base: 0.56 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainBarrels = [];

  /* ==========================================================================
   * 【一】英雄道具组 A：雾气铸铁煤气灯柱群（4 盏 H.createCarvedLanternPost，零 PointLight）
   *       深黑锻铁 + 暖琥珀雾感玻璃罩 + 双层柔和圆锥雾光晕罩 + 湿石地面暖金反射池
   * ========================================================================== */
  const lanternSpecs = [
    { x: -4.68, z: 2.92, style: 'curved', height: 3.05, ry: -0.14, tag: 'barrel' },
    { x: 3.15, z: 2.88, style: 'standing', height: 3.12, ry: 0.0, tag: 'lane_mid' },
    { x: 5.02, z: -2.76, style: 'curved', height: 2.95, ry: 0.14, tag: 'notice' },
    { x: 11.95, z: 2.88, style: 'standing', height: 3.20, ry: 0.0, tag: 'bell_east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.48, 24));
  poolGeo.rotateX(-Math.PI * 0.5);
  const innerConeGeo = tracker.geo(new THREE.ConeGeometry(0.92, 2.35, 16, 1, true));
  const outerConeGeo = tracker.geo(new THREE.ConeGeometry(1.58, 2.95, 18, 1, true));

  for (let i = 0; i < lanternSpecs.length; i++) {
    const spec = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffbe5c,
      ironColor: 0x151b26,
      goldTrim: true,
      withLight: false, // 严格守住零新增 PointLight 红线
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 计算灯笼玻璃罩在世界空间的中心位置，精确对齐多层雾气光晕锥与地面反光池
    const armOut = spec.style === 'curved' ? 0.68 : 0.0;
    const headX = spec.x + Math.cos(spec.ry) * armOut;
    const headZ = spec.z - Math.sin(spec.ry) * armOut;
    const headY = spec.style === 'curved' ? (spec.height + 0.08) : (spec.height + 0.34);

    // 内外双层柔和圆锥雾气光晕罩（零 PointLight 表达潮湿煤气灯氤氲感）
    const innerConeMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc668,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const innerCone = new THREE.Mesh(innerConeGeo, innerConeMat);
    innerCone.position.set(headX, headY - 1.16, headZ);

    const outerConeMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb854,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const outerCone = new THREE.Mesh(outerConeGeo, outerConeMat);
    outerCone.position.set(headX, headY - 1.46, headZ);

    // 湿石路面暖金反射池
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc466,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(headX, 0.013, headZ);

    group.add(innerCone, outerCone, pool);
    carvedLanterns.push({
      post,
      innerConeMat,
      outerConeMat,
      poolMat,
      phase: i * 1.52,
      tag: spec.tag,
    });
  }

  /* ==========================================================================
   * 辅助构件：定制 LatheGeometry 铁箍接雨水桶（含波光水面、动态滴水珠与扩散涟漪环）
   * ========================================================================== */
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.355, 0.44),
    new THREE.Vector2(0.335, 0.68),
    new THREE.Vector2(0.30, 0.86),
    new THREE.Vector2(0.275, 0.86),
    new THREE.Vector2(0.275, 0.78),
  ];
  const barrelBodyGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 18));
  const barrelHoopGeoA = tracker.geo(new THREE.TorusGeometry(0.326, 0.016, 6, 20));
  const barrelHoopGeoB = tracker.geo(new THREE.TorusGeometry(0.354, 0.016, 6, 20));
  const barrelHoopGeoC = tracker.geo(new THREE.TorusGeometry(0.312, 0.015, 6, 20));
  const barrelWaterGeo = tracker.geo(new THREE.CircleGeometry(0.276, 20));
  barrelWaterGeo.rotateX(-Math.PI * 0.5);
  const barrelRippleGeo = tracker.geo(new THREE.RingGeometry(0.04, 0.068, 20));
  barrelRippleGeo.rotateX(-Math.PI * 0.5);
  const dripDropGeo = tracker.geo(new THREE.SphereGeometry(0.018, 8, 8));
  dripDropGeo.scale(0.85, 1.65, 0.85);

  function buildIronHoopedRainBarrel({ x, z, warmReflect = false, phase = 0 }) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);

    const body = new THREE.Mesh(barrelBodyGeo, wetOakMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);

    const h1 = new THREE.Mesh(barrelHoopGeoA, forgedIronMat);
    h1.rotation.x = Math.PI * 0.5;
    h1.position.y = 0.16;
    const h2 = new THREE.Mesh(barrelHoopGeoB, forgedIronMat);
    h2.rotation.x = Math.PI * 0.5;
    h2.position.y = 0.46;
    const h3 = new THREE.Mesh(barrelHoopGeoC, forgedIronMat);
    h3.rotation.x = Math.PI * 0.5;
    h3.position.y = 0.76;
    bg.add(h1, h2, h3);

    // 桶内高反光雨水面
    const waterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: warmReflect ? 0x3b4d6e : 0x263f64,
      emissive: new THREE.Color(warmReflect ? 0xffb852 : 0x5c9be0),
      emissiveIntensity: warmReflect ? 0.34 : 0.22,
      roughness: 0.05,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }));
    const waterMesh = new THREE.Mesh(barrelWaterGeo, waterMat);
    waterMesh.position.y = 0.79;
    bg.add(waterMesh);

    // 桶内暖光或冷银倒影柔和光片
    const sheenMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: warmReflect ? 0xffcb74 : 0x93c5fd,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sheen = new THREE.Mesh(barrelWaterGeo, sheenMat);
    sheen.scale.setScalar(0.84);
    sheen.position.y = 0.796;
    bg.add(sheen);

    // 桶内雨滴扩散涟漪环 + 檐下落水滴
    const rippleMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: warmReflect ? 0xffe4ad : 0xcbe8ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ripple = new THREE.Mesh(barrelRippleGeo, rippleMat);
    ripple.position.y = 0.802;
    bg.add(ripple);

    const dropMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.75,
    }));
    const drop = new THREE.Mesh(dripDropGeo, dropMat);
    drop.position.set(0.02, 1.8, -0.02);
    bg.add(drop);

    // 底部深接触阴影贴花
    bg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.48, color: 0x060a14 }));
    group.add(bg);

    const entry = {
      group: bg,
      waterMat,
      sheenMat,
      ripple,
      rippleMat,
      drop,
      phase,
      boostTimer: 0,
      warmReflect,
    };
    rainBarrels.push(entry);
    return entry;
  }

  /* ==========================================================================
   * 【二】英雄道具组 B：檐下侦探线索暗痕小景（x = +0.55, z = -2.52）
   *       紧靠 3 号过街楼东石墩雨檐下，正落于 hero / near / props 三机位黄金景窗，
   *       严避过街拱洞出口(-2.0,-2.0)与旧信箱交互(+2.8,-1.7)
   * ========================================================================== */
  const clueVignette = new THREE.Group();
  clueVignette.name = 'capital_alley_clue_vignette';
  group.add(clueVignette);

  // 1. 铁箍接雨水桶（贴靠拱楼石墩右侧滴水线）
  const northClueBarrel = buildIronHoopedRainBarrel({ x: 1.16, z: -2.66, warmReflect: false, phase: 0.4 });

  // 2. 檐下干爽旧货木箱（立放底座箱 + 半倾倒潮湿木箱，带铸铁包角条与深接触阴影）
  const uprightCrate = new THREE.Group();
  uprightCrate.position.set(0.06, 0, -2.84);
  uprightCrate.rotation.y = 0.12;
  const ucBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.42, 0.52)), wetOakMat);
  ucBody.position.y = 0.21;
  ucBody.castShadow = true;
  ucBody.receiveShadow = true;
  const ucLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.04, 0.56)), crateWoodMat);
  ucLid.position.y = 0.43;
  const ucStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.04, 0.54)), forgedIronMat);
  ucStrap.position.y = 0.12;
  uprightCrate.add(
    ucBody,
    ucLid,
    ucStrap,
    H.createContactShadowDecal(tracker, { w: 0.94, d: 0.78, opacity: 0.48, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(uprightCrate);

  const tiltedCrate = new THREE.Group();
  tiltedCrate.position.set(0.46, 0, -2.52);
  tiltedCrate.rotation.y = -0.34;
  const tcInner = new THREE.Group();
  tcInner.position.set(0, 0.22, 0);
  tcInner.rotation.z = -0.34;
  tcInner.rotation.x = 0.14;
  const tcBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.36, 0.44)), crateWoodMat);
  tcBox.castShadow = true;
  tcBox.receiveShadow = true;
  const tcFrameA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.045, 0.46)), forgedIronMat);
  tcFrameA.position.y = 0.14;
  const tcFrameB = tcFrameA.clone();
  tcFrameB.position.y = -0.14;
  tcInner.add(tcBox, tcFrameA, tcFrameB);
  tiltedCrate.add(
    tcInner,
    H.createContactShadowDecal(tracker, { w: 0.88, d: 0.72, opacity: 0.46, shape: 'rect', color: 0x060a14 })
  );
  clueVignette.add(tiltedCrate);

  // 3. 檐下翻开的旧记事册与卷宗书堆（H.createDetailedBookstack）
  const clueNotebook = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 29,
    withShadow: true,
  });
  clueNotebook.position.set(0.04, 0.452, -2.82);
  clueNotebook.rotation.y = 0.24;
  clueVignette.add(clueNotebook);

  // 4. 散落带破损火漆印的湿润信封 + 碎红封蜡屑
  const dampLetterTex = createDampLetterTex(THREE, tracker);
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dampLetterTex,
    color: 0xf4ecd8,
    roughness: 0.76,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const letterPlacements = [
    { x: 0.38, y: 0.022, z: -2.18, ry: 0.42, rx: -Math.PI * 0.5 },
    { x: 0.74, y: 0.023, z: -2.28, ry: -0.68, rx: -Math.PI * 0.5 },
    { x: 0.42, y: 0.42, z: -2.48, ry: 0.18, rx: -Math.PI * 0.5 + 0.16 },
  ];
  const envGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.17));
  const waxSealGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.008, 9));
  const waxChipGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  for (let i = 0; i < letterPlacements.length; i++) {
    const lp = letterPlacements[i];
    const envMesh = new THREE.Mesh(envGeo, letterMat);
    envMesh.position.set(lp.x, lp.y, lp.z);
    envMesh.rotation.set(lp.rx, 0, lp.ry);
    clueVignette.add(envMesh);

    // 立体半裂火漆印
    const seal = new THREE.Mesh(waxSealGeo, waxRedMat);
    seal.position.set(lp.x + 0.01, lp.y + 0.005, lp.z);
    clueVignette.add(seal);
  }
  // 零星散落暗红碎封蜡片
  [[0.48, -2.14], [0.54, -2.20], [0.68, -2.24]].forEach(([wx, wz], idx) => {
    const chip = new THREE.Mesh(waxChipGeo, waxRedMat);
    chip.position.set(wx, 0.014, wz);
    chip.rotation.set(idx * 0.8, idx * 1.3, 0.4);
    clueVignette.add(chip);
  });

  // 5. 定制 LatheGeometry + ExtrudeGeometry 遗落黄铜怀表壳与八角雕纹袖扣（x = 0.62, z = -2.12）
  const watchGroup = new THREE.Group();
  watchGroup.position.set(0.62, 0.012, -2.12);
  watchGroup.rotation.y = 0.52;

  // 车床旋削怀表外金壳体
  const watchCaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.002),
    new THREE.Vector2(0.078, 0.014),
    new THREE.Vector2(0.078, 0.028),
    new THREE.Vector2(0.066, 0.032),
    new THREE.Vector2(0.058, 0.026),
  ], 18));
  const watchCase = new THREE.Mesh(watchCaseGeo, antiqueBrassMat);
  const dialTex = createPocketWatchDialTex(THREE, tracker);
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: new THREE.Color(0xffe6a8),
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.12,
  }));
  const watchDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.058, 18)), dialMat);
  watchDial.rotation.x = -Math.PI * 0.5;
  watchDial.position.y = 0.027;

  // 微微弹开的铰链黄铜表盖 + 表冠挂环
  const watchLidPivot = new THREE.Group();
  watchLidPivot.position.set(0, 0.030, -0.074);
  watchLidPivot.rotation.x = -1.12;
  const watchLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.075, 0.012, 18)), antiqueBrassMat);
  watchLid.position.set(0, 0.006, 0.074);
  watchLidPivot.add(watchLid);

  const crownBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.0045, 6, 14)), antiqueBrassMat);
  crownBow.rotation.x = Math.PI * 0.5;
  crownBow.position.set(0, 0.018, 0.092);

  // 旁边一枚 ExtrudeGeometry 八角雕纹黄铜袖扣
  const cuffShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 0.034;
    const cy = Math.sin(a) * 0.034;
    if (i === 0) cuffShape.moveTo(cx, cy);
    else cuffShape.lineTo(cx, cy);
  }
  cuffShape.closePath();
  const cuffGeo = tracker.geo(new THREE.ExtrudeGeometry(cuffShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  cuffGeo.rotateX(-Math.PI * 0.5);
  const cufflink = new THREE.Mesh(cuffGeo, antiqueBrassMat);
  cufflink.position.set(0.14, 0.004, 0.06);
  const cuffGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.25,
  }));
  const cuffGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.014, 0)), cuffGemMat);
  cuffGem.position.set(0.14, 0.020, 0.06);

  watchGroup.add(watchCase, watchDial, watchLidPivot, crownBow, cufflink, cuffGem);
  clueVignette.add(watchGroup);

  // 6. 青石板淡冰蓝魔导残灰与湿泥靴暗痕贴花 + 18 粒细微悬浮残灰晶屑
  const arcaneAshDecalTex = createArcaneAshBootDecalTex(THREE, tracker);
  const arcaneAshDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: arcaneAshDecalTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const arcaneAshDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 1.35)), arcaneAshDecalMat);
  arcaneAshDecal.rotation.x = -Math.PI * 0.5;
  arcaneAshDecal.position.set(0.62, 0.016, -2.02);
  arcaneAshDecal.renderOrder = 3;
  clueVignette.add(arcaneAshDecal);

  // 细微飘散的淡冰蓝魔导残灰晶点（18 粒，冷静克制不夸张）
  const ashCount = 18;
  const ashPos = new Float32Array(ashCount * 3);
  const ashBaseY = new Float32Array(ashCount);
  for (let i = 0; i < ashCount; i++) {
    const a = i * 2.39996;
    const r = 0.14 + (i % 6) * 0.11;
    ashPos[i * 3] = 0.58 + Math.cos(a) * r;
    ashBaseY[i] = 0.08 + (i % 5) * 0.14;
    ashPos[i * 3 + 1] = ashBaseY[i];
    ashPos[i * 3 + 2] = -2.08 + Math.sin(a) * r * 0.78;
  }
  const ashGeo = tracker.geo(new THREE.BufferGeometry());
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
  const ashPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0x9ee2ff,
    size: 0.11,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  const ashPoints = new THREE.Points(ashGeo, ashPointsMat);
  clueVignette.add(ashPoints);

  /* ==========================================================================
   * 【三】南侧路缘配套小景：雾中嗡鸣煤气灯旁的铁箍接水木桶与潮湿雨具箱（x = -2.35, z = +2.64）
   * ========================================================================== */
  const southMistBarrel = buildIronHoopedRainBarrel({ x: -2.35, z: 2.64, warmReflect: true, phase: 2.1 });

  // 紧邻接水木桶的矮式维多利亚铸铁煤气柱灯（高 1.12m，不挡 hero/near/props 视野，零 PointLight）
  const bollardLamp = new THREE.Group();
  bollardLamp.position.set(-2.90, 0, 2.68);
  const bolPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.15, 0.09),
    new THREE.Vector2(0.10, 0.22),
    new THREE.Vector2(0.085, 0.62),
    new THREE.Vector2(0.125, 0.72),
    new THREE.Vector2(0.09, 0.76),
  ], 12));
  const bolPed = new THREE.Mesh(bolPedGeo, forgedIronMat);
  bolPed.castShadow = true;
  const bollardGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffbe5c),
    emissiveIntensity: 1.85,
    roughness: 0.16,
  }));
  const bolCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.082, 0.26, 6)), bollardGlassMat);
  bolCage.position.y = 0.88;
  const bolCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.16, 6)), forgedIronMat);
  bolCap.position.y = 1.08;
  const bolFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), antiqueBrassMat);
  bolFinial.position.y = 1.18;
  const bollardHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffc062,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bolHalo = new THREE.Sprite(bollardHaloMat);
  bolHalo.position.y = 0.89;
  bolHalo.scale.set(1.75, 1.75, 1);
  bollardLamp.add(
    bolPed,
    bolCage,
    bolCap,
    bolFinial,
    bolHalo,
    H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.44, color: 0x060a14 })
  );
  group.add(bollardLamp);

  // 紧邻接水木桶的小木箱与束带卷叠的暗蓝防水斗篷包袱（杜绝原始球体占位）
  const southCrate = new THREE.Group();
  southCrate.position.set(-1.74, 0, 2.74);
  southCrate.rotation.y = -0.22;
  const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.38, 0.44)), wetOakMat);
  scBody.position.y = 0.19;
  scBody.castShadow = true;
  const cloakRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.092, 0.44, 12)), darkCloakMat);
  cloakRoll.rotation.z = Math.PI * 0.5;
  cloakRoll.rotation.y = 0.18;
  cloakRoll.position.set(0, 0.465, -0.02);
  const cloakFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.026, 0.24)), darkCloakMat);
  cloakFlap.position.set(0.02, 0.395, 0.05);
  cloakFlap.rotation.y = 0.12;
  const strapGeo = tracker.geo(new THREE.TorusGeometry(0.094, 0.011, 6, 16));
  const strapL = new THREE.Mesh(strapGeo, crateWoodMat);
  strapL.rotation.y = Math.PI * 0.5 + 0.18;
  strapL.position.set(-0.12, 0.465, -0.02);
  const strapR = strapL.clone();
  strapR.position.set(0.12, 0.465, -0.02);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.026, 0.032)), antiqueBrassMat);
  buckle.position.set(-0.12, 0.555, -0.01);
  southCrate.add(
    scBody,
    cloakRoll,
    cloakFlap,
    strapL,
    strapR,
    buckle,
    H.createContactShadowDecal(tracker, { w: 0.80, d: 0.68, opacity: 0.44, shape: 'rect', color: 0x060a14 })
  );
  group.add(southCrate);

  /* ==========================================================================
   * 【四】英雄道具组 C：旧城区宵禁与钟楼修缮告示栏（x = +5.95, z = -2.85）
   *       紧靠 4 号老宅东段湿青石墙，避开门洞(x=4.1)与钟楼扶壁(x=7.05)
   * ========================================================================== */
  const noticeGroup = new THREE.Group();
  noticeGroup.name = 'capital_curfew_noticeboard_prop';
  noticeGroup.position.set(5.95, 0, -2.85);
  noticeGroup.rotation.y = -0.06;
  group.add(noticeGroup);

  noticeGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.48, d: 1.18, opacity: 0.50, shape: 'rect', color: 0x060a14 })
  );

  // 左右湿青石柱础 + 深橡木立柱 + 锻铁抱箍斜撑
  [-0.96, 0.96].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.30)), plinthStoneMat);
    plinth.position.set(px, 0.12, 0);
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.26, 0.13)), wetOakMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.055, 0.17)), forgedIronMat);
    collar.position.set(px, 2.30, 0);
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.40, 0.38)), wetOakMat);
    brace.position.set(px, 0.22, 0);
    noticeGroup.add(plinth, post, collar, brace);
  });

  // 背板、压条与倾斜青石板挡雨小檐
  const boardBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 1.24, 0.085)), wetOakMat);
  boardBack.position.set(0, 1.44, 0);
  boardBack.castShadow = true;
  boardBack.receiveShadow = true;
  const boardLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.02, 0.075, 0.20)), crateWoodMat);
  boardLedge.position.set(0, 0.80, 0.05);
  const boardBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.10, 0.22)), wetOakMat);
  boardBeam.position.set(0, 2.16, 0);

  const eaveFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.075, 0.56)), wetSlateMat);
  eaveFront.position.set(0, 2.40, 0.20);
  eaveFront.rotation.x = 0.46;
  const eaveBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.075, 0.48)), wetSlateMat);
  eaveBack.position.set(0, 2.40, -0.16);
  eaveBack.rotation.x = -0.46;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.06, 0.08)), antiqueBrassMat);
  eaveRidge.position.set(0, 2.54, 0.02);
  const eaveFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), antiqueBrassMat);
  eaveFinial.position.set(0, 2.66, 0.02);
  noticeGroup.add(boardBack, boardLedge, boardBeam, eaveFront, eaveBack, eaveRidge, eaveFinial);

  // 左展格：H.createOrnateFramePainting 复古星夜王都油画（withPointLight: false 守预算）
  const nightPainting = H.createOrnateFramePainting(tracker, {
    width: 0.92,
    height: 0.82,
    frameWidth: 0.078,
    subject: 'starry',
    seed: 13,
    frameColor: 0xb89648,
    withLightBar: true,
    withPointLight: false,
    scale: 1.0,
  });
  nightPainting.position.set(-0.38, 1.44, 0.06);
  noticeGroup.add(nightPainting);

  // 右展格：手绘羊皮纸《旧城区夜间巡防与钟楼报时修缮告示》
  const curfewTex = createCurfewNoticeTex(THREE, tracker);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.042)), antiqueBrassMat);
  noticeFrame.position.set(0.50, 1.44, 0.062);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.66, 0.88)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: curfewTex,
      roughness: 0.72,
      metalness: 0.04,
    }))
  );
  noticePlane.position.set(0.50, 1.44, 0.086);
  noticeGroup.add(noticeFrame, noticePlane);

  // 告示栏底前矮青石苔藓常春藤槽
  const troughBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.32)), plinthStoneMat);
  troughBox.position.set(0, 0.12, 0.22);
  const troughIvy = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 1.24,
    height: 0.38,
    depth: 0.22,
    layers: 4,
    color: 0x5c846b,
    swayAmp: 0.038,
    seed: 88,
    withShadow: false,
  });
  troughIvy.position.set(0, 0.28, 0.34);
  noticeGroup.add(troughBox, troughIvy);
  foliageItems.push(troughIvy);

  /* ==========================================================================
   * 【五】R6 次级地面生活烟火气微细节（H.createGroundScatterCluster）
   *       墙角湿苔藓、暗鹅卵石边、风吹湿报残页与卷边秋叶，打破规则地面平面感
   * ========================================================================== */
  const scatterSpecs = [
    // 墙角与路缘湿润深绿苔藓团
    { x: -13.2, z: -2.92, opts: { type: 'moss', count: 14, width: 3.6, depth: 0.44, scale: 0.82, color: 0x21442e, seed: 501 } },
    { x: 6.8, z: -2.92, opts: { type: 'moss', count: 16, width: 4.2, depth: 0.46, scale: 0.84, color: 0x1e3f2b, seed: 502 } },
    { x: 14.4, z: -2.92, opts: { type: 'moss', count: 14, width: 3.4, depth: 0.44, scale: 0.78, color: 0x224630, seed: 503 } },
    // 沿南北湿石路缘缝隙的暗青鹅卵石
    { x: -6.5, z: -2.84, opts: { type: 'pebbles', count: 24, width: 10.5, depth: 0.44, scale: 0.74, color: 0x4b586d, seed: 511 } },
    { x: 8.6, z: -2.84, opts: { type: 'pebbles', count: 24, width: 10.5, depth: 0.44, scale: 0.74, color: 0x4b586d, seed: 512 } },
    { x: 0.4, z: 2.86, opts: { type: 'pebbles', count: 28, width: 19.0, depth: 0.42, scale: 0.72, color: 0x445166, seed: 513 } },
    // 风吹散落的潮湿晚报残页与告示纸片（错开既有积水洼）
    { x: 0.82, z: -1.72, opts: { type: 'papers', count: 5, radius: 0.88, scale: 0.82, color: 0x8f1d24, y: 0.020, seed: 521 } },
    { x: 5.55, z: -2.02, opts: { type: 'papers', count: 5, radius: 0.92, scale: 0.84, color: 0x1d325e, y: 0.020, seed: 522 } },
    { x: -9.8, z: -1.78, opts: { type: 'papers', count: 5, radius: 1.05, scale: 0.82, color: 0x4b5563, y: 0.020, seed: 523 } },
    // 沿南路缘与雨桶旁堆积的湿润秋叶
    { x: -2.6, z: 2.28, opts: { type: 'leaves', count: 18, width: 6.2, depth: 0.92, scale: 0.84, color: 0xc29258, seed: 531 } },
    { x: 8.8, z: 2.26, opts: { type: 'leaves', count: 16, width: 6.4, depth: 0.92, scale: 0.82, color: 0xb88650, seed: 532 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  /* ==========================================================================
   * 【六】R8 新增 3 处冷静推演口吻的西幻轻小说 [E] 微交互
   *       坐标经全量距离核验：距原场景 3 出口 / 5 交互与彼此间距均 >= 2.32m
   *       1. capital_alley_clue_traces    @ ( 0.50, -1.40) r = 1.75
   *       2. capital_curfew_noticeboard   @ ( 5.95, -1.55) r = 1.75
   *       3. capital_mist_lantern_barrel  @ (-2.35,  1.78) r = 1.75
   * ========================================================================== */
  const fxState = {
    clueTimer: 0,
    clueTotal: 4.4,
    clueIdx: 0,

    noticeTimer: 0,
    noticeTotal: 4.2,
    noticeIdx: 0,

    barrelTimer: 0,
    barrelTotal: 4.2,
    barrelIdx: 0,
  };

  const clueLines = [
    '信封的火漆被匆忙掰开了一角，蜡面上没有贵族家徽，只留着一道极浅的细划痕。雨下得这么密，信纸折痕里却还干着——落在这里最多不过半刻钟。',
    '半倾的木箱边躺着一枚黄铜怀表壳，内盖的铰链还松着，表针停在子夜前后。旁边那枚八角袖扣嵌着淡蓝晶石，倒不像是普通信使会戴的物件。',
    '青石板缝里残留着极淡的冰蓝魔导微灰，连雨水都没立刻冲散。……能留下这种纯度的冷属性魔力余烬，绝不是寻常街头戏法。',
    '三枚湿泥靴印在拱洞檐下顿了半步，随后干脆地转向东侧旧钟楼。看来今晚在这条雨巷里绕路的人，不止我一个。',
  ];

  const noticeLines = [
    '市政署的通告写得很体面：「旧钟楼北翼齿轮修缮，子夜后偶有余震误鸣，居民毋须惊慌。」……若真是齿轮松动，钟盘上怎么会多出一道冰蓝刻度。',
    '告示右下角斜钉着一张新墨写就的寻物纸条，说昨夜遗失了一枚刻有旧院星纹的黄铜怀表壳。墨迹比主告示新上许多，倒像是天黑之后才补钉上去的。',
    '木框左侧挂着一幅王都雨夜旧城油画，拱桥与钟楼画得规整，却偏偏省去了运河下层的旧水闸口。画师要么是偷懒，要么是被嘱咐过什么。',
    '通告里写着巡逻队每半刻巡巷一次，可自打踏进这条青石暗巷，连半个提灯哨兵的影子都没见着。……星辰祭前夕的旧城区，规矩果然都留在纸面上。',
  ];

  const barrelLines = [
    '铸铁灯罩里的煤气火苗发出极轻的嘶嘶声，被水汽裹着，连三步之外的石墙都只剩一层模糊剪影。雨夜里的旧城区，最省心的藏身处反而就在灯下。',
    '屋檐积水一滴一滴落进铁箍木桶，把水面上的暖金灯影敲碎，又在两息之后重新合拢。看着倒影发一会儿呆，倒比在礼堂听客套话清净得多。',
    '木桶边塞着一只旧木箱和叠得整整齐齐的暗蓝防水斗篷，像是谁原本打算在这里等雨小些，结果却没来得及带走。',
    '暖琥珀色的煤气雾光铺在湿漉漉的青石板上，远处拱洞那头隐约透出星辰祭的暖灯。趁雨还没下大，顺手把刚才留意的几条线索理一理吧。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(0.50, -1.40, 0x7dd3fc);
  addPropMarker(5.95, -1.55, 0xe5c16b);
  addPropMarker(-2.35, 1.78, 0xffc86b);

  const interactables = [
    {
      id: 'capital_alley_clue_traces',
      label: '细察檐下火漆残信与魔导残灰暗痕',
      prompt: '按 [E] 蹲身细察檐下火漆残信、怀表壳与魔导残灰',
      x: 0.50,
      z: -1.40,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clueTimer = fxState.clueTotal;
        northClueBarrel.boostTimer = 3.2;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.6, x: 0.58, y: 1.15, z: -2.15 });

        const msg = clueLines[fxState.clueIdx % clueLines.length];
        fxState.clueIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'capital_curfew_noticeboard',
      label: '细读旧城区宵禁与钟楼修缮告示栏',
      prompt: '按 [E] 细读雨檐下的旧城宵禁与钟楼修缮告示栏',
      x: 5.95,
      z: -1.55,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.noticeTimer = fxState.noticeTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.4, x: 5.95, y: 1.95, z: -2.75 });

        const msg = noticeLines[fxState.noticeIdx % noticeLines.length];
        fxState.noticeIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'capital_mist_lantern_barrel',
      label: '驻足聆听雾中煤气灯与接水木桶倒影',
      prompt: '按 [E] 靠近雾中煤气灯柱 · 俯瞰接水木桶灯影',
      x: -2.35,
      z: 1.78,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.barrelTimer = fxState.barrelTotal;
        southMistBarrel.boostTimer = 3.8;
        playSfx('water');
        scheduleEvent(0.20, () => playSfx('fire'));
        triggerAtmospherePulse({ color: 0xffc86b, intensity: 3.6, x: -2.65, y: 1.65, z: 2.65 });

        const msg = barrelLines[fxState.barrelIdx % barrelLines.length];
        fxState.barrelIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【七】每帧动态更新循环 update(dt, elapsed, env) — 严守零 GC 分配
   * ========================================================================== */
  const reusableFlutterEnv = { windStrength: 0.35 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.10);
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0.42;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.36;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减计算
    let clueBoost = 0;
    if (fxState.clueTimer > 0) {
      fxState.clueTimer = Math.max(0, fxState.clueTimer - safeDt);
      clueBoost = Math.sin((1 - fxState.clueTimer / fxState.clueTotal) * Math.PI);
    }
    let noticeBoost = 0;
    if (fxState.noticeTimer > 0) {
      fxState.noticeTimer = Math.max(0, fxState.noticeTimer - safeDt);
      noticeBoost = Math.sin((1 - fxState.noticeTimer / fxState.noticeTotal) * Math.PI);
    }
    let barrelBoost = 0;
    if (fxState.barrelTimer > 0) {
      fxState.barrelTimer = Math.max(0, fxState.barrelTimer - safeDt);
      barrelBoost = Math.sin((1 - fxState.barrelTimer / fxState.barrelTotal) * Math.PI);
    }

    // 3. 雨湿材质粗糙度实时响应
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.base, rw.base * 0.44, Math.min(1, 0.35 + rain * 0.65));
    }

    // 4. 4 盏雾气铸铁煤气灯柱呼吸微颤 + 双层雾光锥 + 地面暖金反光池
    const nightWarm = 0.32 + dusk * 0.68 + night * 1.10 + fog * 0.34;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'barrel' ? barrelBoost : (cl.tag === 'notice' ? noticeBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.10);
      cl.post.update(elapsed, safeEnv);

      const tremble = 0.88 + 0.08 * Math.sin(elapsed * 5.8 + cl.phase) + 0.04 * Math.cos(elapsed * 13.4 + cl.phase);
      const mistFactor = 0.85 + fog * 0.65;
      cl.innerConeMat.opacity = Math.min(0.22, (0.065 + fog * 0.055 + tagBoost * 0.06) * nightWarm * tremble);
      cl.outerConeMat.opacity = Math.min(0.13, (0.032 + fog * 0.042 + tagBoost * 0.035) * nightWarm * mistFactor * tremble);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.12 + nightWarm * 0.16 + rain * 0.14 + tagBoost * 0.18) * tremble
      );
    }

    // 4b. 南路缘接水木桶旁矮式煤气柱灯呼吸微颤
    const bolTremble = 0.90 + 0.07 * Math.sin(elapsed * 6.4 + 0.8) + 0.03 * Math.cos(elapsed * 14.2);
    bollardGlassMat.emissiveIntensity = (1.35 + nightWarm * 0.85 + barrelBoost * 1.45) * bolTremble;
    bollardHaloMat.opacity = Math.min(0.86, (0.34 + fog * 0.24 + barrelBoost * 0.30) * nightWarm * bolTremble);

    // 5. 铁箍接雨水桶动态滴水、桶内涟漪扩散与灯影倒影微颤
    const dropRate = 0.62 + Math.max(0.25, rain) * 0.58;
    for (let i = 0; i < rainBarrels.length; i++) {
      const rb = rainBarrels[i];
      if (rb.boostTimer > 0) {
        rb.boostTimer = Math.max(0, rb.boostTimer - safeDt);
      }
      const boost = rb.boostTimer > 0 ? Math.min(1, rb.boostTimer / 1.5) : 0;
      const cyc = (elapsed * (dropRate + boost * 0.45) + rb.phase) % 1.0;

      // 0..0.38 水滴由屋檐坠落至桶面；0.38..1.0 水面激起同心涟漪
      if (cyc < 0.38) {
        const t = cyc / 0.38;
        rb.drop.visible = true;
        rb.drop.position.y = 2.05 - t * t * 1.25;
      } else {
        rb.drop.visible = false;
      }

      const rT = cyc >= 0.38 ? (cyc - 0.38) / 0.62 : (cyc + 0.62) / 0.62;
      const clampedRT = Math.min(1, rT);
      rb.ripple.scale.setScalar(0.55 + clampedRT * 3.15);
      rb.rippleMat.opacity = Math.pow(1.0 - clampedRT, 1.8) * (0.48 + boost * 0.36);

      const shimmer = 0.86 + 0.14 * Math.sin(elapsed * 4.4 + rb.phase);
      rb.sheenMat.opacity = Math.min(0.68, (rb.warmReflect ? 0.34 : 0.24) * shimmer + boost * 0.24 + lightning * 0.22);
      rb.waterMat.emissiveIntensity = (rb.warmReflect ? 0.32 : 0.20) * shimmer + boost * 0.26 + lightning * 0.35;
    }

    // 6. 檐下侦探线索微细节动态：怀表/袖扣微反光、淡冰蓝魔导残灰微颤与旧记事册书签
    clueNotebook.update(elapsed);
    dialMat.emissiveIntensity = 0.14 + night * 0.14 + clueBoost * 0.45 + lightning * 0.25;
    cuffGemMat.emissiveIntensity = 0.55 + 0.22 * Math.sin(elapsed * 2.8) + clueBoost * 1.15;
    arcaneAshDecalMat.opacity = 0.70 + 0.08 * Math.sin(elapsed * 2.1) + clueBoost * 0.22;

    const ashAttr = ashGeo.attributes.position;
    for (let i = 0; i < ashCount; i++) {
      const lift = ((elapsed * (0.12 + clueBoost * 0.16) + i * 0.19) % 1.0);
      ashAttr.setY(i, ashBaseY[i] + lift * 0.34);
    }
    ashAttr.needsUpdate = true;
    ashPointsMat.opacity = 0.30 + 0.12 * Math.sin(elapsed * 2.6) + clueBoost * 0.44;

    // 7. 告示栏夜景油画顶灯条、苔藓常春藤与散落湿页随风微动（零 GC 复用 flutterEnv）
    nightPainting.update(elapsed, safeEnv);
    if (nightPainting.lampMat && noticeBoost > 0.02) {
      nightPainting.lampMat.emissiveIntensity += noticeBoost * 1.5;
    }
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }

    reusableFlutterEnv.windStrength = (clueBoost > 0.05 || noticeBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 微交互地面提示符律动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    carvedLanterns.length = 0;
    rainBarrels.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    rainWetMats.length = 0;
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
