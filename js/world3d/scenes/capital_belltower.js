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
