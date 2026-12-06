/**
 * graveyard_manor.js
 * 场景 5：白昼里的夜 · 西林引水渠与公爵墓园（间章悬疑推理核心场景）
 *
 * 空间结构：
 * - 左半区（x: -19..-1）：湿润泥径、新建石砌西林引水渠、青石拱桥、带刺荆棘丛与案发线索
 * - 中景后径（x: -1..1）：通往庄园后山雪林的幽暗松林夹道与铁艺小边门
 * - 右半区（x: 1..19）：墨黑铁艺矛尖围栏、维斯特利亚公爵雕花主碑、哀悼天使石雕、群碑与寒鸦
 * - 天穹异象：墓园上空隐现可触发的自定义 GLSL 银紫静止日蚀与月影迟滞光柱
 */

export const SCENE_META = {
  id: 'graveyard_manor',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0 },
  camera: { height: 5.1, dist: 15.2, fov: 37, lookY: 2.3, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['冰晶宫殿·案发现场时间凝滞复盘', '静止日蚀·月影迟滞异象'],
};

/* ============================================================================
 * 本场景专属程序化 CanvasTexture 生成器（均由 tracker.tex 独立托管释放）
 * ============================================================================ */

/** 生成维斯特利亚公爵家族主碑碑文与雪花百合浮雕纹理 */
function createMainSteleTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const g = c.getContext('2d');

  // 风化苍白大理石底色与竖向雨渍渐变
  const bg = g.createLinearGradient(0, 0, 0, 768);
  bg.addColorStop(0, '#cfd7e3');
  bg.addColorStop(0.55, '#bac5d6');
  bg.addColorStop(1, '#8c99ad');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 768);

  // 石材风化颗粒与青苔斑点
  for (let i = 0; i < 900; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 768;
    g.fillStyle = py > 560 ? 'rgba(54,78,66,0.16)' : 'rgba(42,54,72,0.09)';
    g.fillRect(px, py, 4 + (i % 6), 3 + (i % 5));
  }

  // 哥特尖拱雕花内框
  g.strokeStyle = '#6c7a90';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(44, 720);
  g.lineTo(44, 210);
  g.quadraticCurveTo(44, 70, 256, 36);
  g.quadraticCurveTo(468, 70, 468, 210);
  g.lineTo(468, 720);
  g.closePath();
  g.stroke();

  g.strokeStyle = 'rgba(241,245,249,0.55)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(58, 706);
  g.lineTo(58, 218);
  g.quadraticCurveTo(58, 88, 256, 56);
  g.quadraticCurveTo(454, 88, 454, 218);
  g.lineTo(454, 706);
  g.closePath();
  g.stroke();

  // 顶部雪花百合家族纹章浮雕
  const cx = 256;
  const cy = 195;
  g.strokeStyle = '#526075';
  g.lineWidth = 4;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
    g.stroke();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38, 12, 5, a, 0, Math.PI * 2);
    g.fillStyle = 'rgba(235,242,252,0.72)';
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 13, 0, Math.PI * 2);
  g.fillStyle = '#dbeafe';
  g.fill();
  g.stroke();

  // 刻蚀拉丁家族铭文与年代线脚
  g.fillStyle = '#3b485c';
  g.textAlign = 'center';
  g.font = 'bold 34px Georgia, serif';
  g.fillText('DOMUS VESTERIA', 256, 336);
  g.font = 'italic 22px Georgia, serif';
  g.fillText('IN PACE ET SILENTIO', 256, 378);

  g.strokeStyle = '#607089';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(116, 408);
  g.lineTo(396, 408);
  g.stroke();

  g.font = '21px Georgia, serif';
  const lines = [
    'LILIUM NIVIS SUB UMBRA',
    'QUI IN NOCTE VIGILAT',
    'ANNO DOMINI DCCXIV',
    '— VESTERIA —',
  ];
  lines.forEach((txt, idx) => {
    g.fillText(txt, 256, 464 + idx * 46);
  });

  // 岁月裂纹
  g.strokeStyle = 'rgba(30,41,59,0.45)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(392, 130);
  g.lineTo(364, 185);
  g.lineTo(378, 232);
  g.lineTo(346, 286);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 生成左侧利维莫尔镇旧石柱界碑铭文纹理（高对比度阴刻石碑铭文） */
function createBoundaryMarkerTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');

  // 明润风化石灰岩底色（提升暗夜雾景下碑文可读性）
  const bg = g.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0.0, '#c6d1df');
  bg.addColorStop(0.62, '#aebbc9');
  bg.addColorStop(1.0, '#7d8c9d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 384);

  for (let i = 0; i < 420; i++) {
    const px = Math.abs((Math.sin(i * 41.3) * 9871) % 1) * 256;
    const py = Math.abs((Math.cos(i * 17.9) * 4321) % 1) * 384;
    g.fillStyle = py > 290 ? 'rgba(42,74,58,0.22)' : 'rgba(28,38,54,0.09)';
    g.fillRect(px, py, 5, 4);
  }

  // 双重阴刻石框（明暗斜面高光）
  g.strokeStyle = '#2b384c';
  g.lineWidth = 6;
  g.strokeRect(16, 16, 224, 352);
  g.strokeStyle = 'rgba(241, 246, 252, 0.72)';
  g.lineWidth = 2;
  g.strokeRect(24, 24, 208, 336);

  // 顶部雕花分隔线
  g.strokeStyle = '#334155';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(46, 146);
  g.lineTo(210, 146);
  g.moveTo(64, 250);
  g.lineTo(192, 250);
  g.stroke();

  const drawChiseled = (text, x, y, font) => {
    g.font = font;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(240, 247, 255, 0.78)';
    g.fillText(text, x + 1.5, y + 1.5);
    g.fillStyle = '#0f172a';
    g.fillText(text, x, y);
  };

  drawChiseled('← 利维莫尔', 128, 114, 'bold 31px Georgia, serif');
  drawChiseled('西林引水渠', 128, 188, 'bold 21px Georgia, serif');
  drawChiseled('公爵府旧界', 128, 226, 'bold 21px Georgia, serif');
  drawChiseled('LIVIMOR · WEST', 128, 290, 'bold italic 17px Georgia, serif');

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 生成提灯铅框玻璃柔光纹理（中心暖琥珀/月蓝烛芯渐变，外缘铅格暗框，杜绝过曝纯白） */
function createLanternGlassTexture(THREE, tracker, { warm = true } = {}) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');

  // 柔和径向芯光渐变（从内芯暖金/冷冰渐变至外框深琥珀/深蓝）
  const rad = g.createRadialGradient(64, 102, 8, 64, 96, 92);
  if (warm) {
    rad.addColorStop(0.0, '#fff2c6');
    rad.addColorStop(0.32, '#f5ba58');
    rad.addColorStop(0.70, '#b5631e');
    rad.addColorStop(1.0, '#5a2e0e');
  } else {
    rad.addColorStop(0.0, '#e6f6ff');
    rad.addColorStop(0.34, '#8cc8f5');
    rad.addColorStop(0.72, '#3d6ea3');
    rad.addColorStop(1.0, '#1e3554');
  }
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 192);

  // 顶部与底部熏暗渐晕
  const vGrad = g.createLinearGradient(0, 0, 0, 192);
  vGrad.addColorStop(0.0, 'rgba(18, 22, 32, 0.56)');
  vGrad.addColorStop(0.18, 'rgba(18, 22, 32, 0.0)');
  vGrad.addColorStop(0.82, 'rgba(18, 22, 32, 0.0)');
  vGrad.addColorStop(1.0, 'rgba(18, 22, 32, 0.52)');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, 128, 192);

  // 欧式细铅框菱格窗棂
  g.strokeStyle = 'rgba(20, 24, 34, 0.72)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 124, 188);
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(0, 96);
  g.lineTo(128, 96);
  g.moveTo(64, 0);
  g.lineTo(64, 192);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 静谧月夜引水渠专属 GLSL 水面（深邃靛蓝冷月倒影 + 柔羽化顺流暗纹 + 互动涟漪，零橙铬过曝与白条块） */
function createMoonlitCanalWater(THREE, tracker, { width = 6.3, depth = 33.5 } = {}) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 36, 64));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: new THREE.Vector2(width, depth) },
      uDeepColor: { value: new THREE.Color(0x050d1c) },
      uShallowColor: { value: new THREE.Color(0x102744) },
      uSkyTint: { value: new THREE.Color(0x284776) },
      uMoonColor: { value: new THREE.Color(0xaed2f8) },
      uFogColor: { value: new THREE.Color(0x21355e) },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uRain: { value: 0.0 },
      uFogDensity: { value: 0.45 },
      uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRippleTime: { value: -10.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vLocalXZ;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        vLocalXZ = p.xz;
        float w1 = sin(p.z * 0.95 - uTime * 2.1 + p.x * 0.65) * 0.016;
        float w2 = cos(p.z * 1.85 - uTime * 2.8 - p.x * 1.15) * 0.010;
        p.y += w1 + w2;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uSize;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyTint;
      uniform vec3 uMoonColor;
      uniform vec3 uFogColor;
      uniform float uNight;
      uniform float uDusk;
      uniform float uRain;
      uniform float uFogDensity;
      uniform vec2 uRippleCenter;
      uniform float uRippleTime;
      varying vec2 vUv;
      varying vec2 vLocalXZ;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 p = vLocalXZ;
        float t = uTime;

        // 1. 渠壁两侧深水接触暗部（真实浸石 AO）
        float distBank = min(vUv.x, 1.0 - vUv.x) * uSize.x;
        float bankAO = mix(0.28, 1.0, smoothstep(0.0, 1.35, distBank));
        float centerMask = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

        vec3 waterBody = mix(uDeepColor, uShallowColor, 0.35 + 0.35 * centerMask);
        waterBody *= bankAO * mix(1.0, 0.68, clamp(uNight + uDusk * 0.4, 0.0, 1.0));

        // 2. 顺渠南下（+Z）流动的多重细密波纹法线
        float flowZ = p.y - t * 1.45;
        float ph1 = p.x * 1.65 + flowZ * 1.15;
        float ph2 = -p.x * 1.10 + flowZ * 2.35 - t * 0.45;
        float ph3 = p.x * 3.20 + flowZ * 4.10 + sin(p.y * 0.7) * 0.8;
        float dHx = 1.65 * cos(ph1) - 1.10 * sin(ph2) * 0.6 + 3.20 * cos(ph3) * 0.35;
        float dHz = 1.15 * cos(ph1) + 2.35 * sin(ph2) * 0.6 + 4.10 * cos(ph3) * 0.35;
        float bumpAmp = mix(0.045, 0.085, uRain);
        vec3 N = normalize(vec3(-dHx * bumpAmp, 1.0, -dHz * bumpAmp));

        // 3. 柔和月夜天空菲涅尔反射（无刺目亮斑，无橙铬条纹）
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.05 + 0.46 * pow(1.0 - ndotv, 3.2);
        vec3 col = mix(waterBody, uSkyTint * 0.68, fresnel * (0.45 + 0.45 * centerMask));

        // 4. 纤细克制的银月倒影碎波与极柔顺流暗纹（零硬矩形白块）
        float dx = abs(vUv.x - 0.50 + N.x * 0.22 + sin(flowZ * 0.85) * 0.035);
        float moonBeam = exp(-dx * dx * 38.0);
        float glintNoise = vnoise(vec2(p.x * 2.4, flowZ * 1.8));
        float waveSpark = smoothstep(0.46, 0.92, glintNoise) * (0.45 + 0.55 * sin(flowZ * 4.6 + p.x * 2.1));
        col += uMoonColor * moonBeam * (0.14 + 0.22 * waveSpark) * (0.55 + 0.45 * uNight) * centerMask;

        // 极柔有机水流丝纹（受 noise 柔化羽化，涵洞口与水心微显流动感）
        float streakN = vnoise(vec2(p.x * 1.45, p.y * 0.42 - t * 0.85)) * vnoise(vec2(p.x * 2.9 + 3.1, p.y * 0.85 - t * 1.35));
        float softCurrent = smoothstep(0.32, 0.72, streakN) * centerMask * 0.14;
        col += mix(uSkyTint, uMoonColor, 0.5) * softCurrent;

        // 渠壁水际极细微冷光边
        float bankLip = exp(-distBank * 3.8) * smoothstep(0.0, 0.08, distBank) * (0.5 + 0.5 * sin(flowZ * 3.2));
        col += uSkyTint * bankLip * 0.10;

        // 5. 雨滴涟漪
        if (uRain > 0.05) {
          vec2 cellUv = p * 0.72;
          vec2 cellId = floor(cellUv);
          vec2 g = fract(cellUv) - 0.5;
          float phase = fract(t * 1.2 + hash21(cellId));
          float ring = smoothstep(0.038, 0.0, abs(length(g) - phase * 0.42)) * (1.0 - phase);
          col += uMoonColor * ring * uRain * 0.30;
        }

        // 6. 投叶测速交互水波涟漪
        float dt = t - uRippleTime;
        if (dt > 0.0 && dt < 3.2) {
          vec2 deltaM = (vUv - uRippleCenter) * uSize;
          float d = length(deltaM) / 3.4;
          float rad = dt * 0.26;
          float fade = 1.0 - dt / 3.2;
          float r1 = smoothstep(0.036, 0.0, abs(d - rad)) * fade;
          float r2 = smoothstep(0.026, 0.0, abs(d - rad * 0.65)) * fade * 0.55;
          col += uMoonColor * (r1 + r2) * 0.62;
        }

        // 7. 与场景指数雾自然融合（消除上游远端边界突变）
        float camDist = length(cameraPosition - vWorldPos);
        float fogEff = 0.015 + uFogDensity * 0.022;
        float fogAmt = 1.0 - exp(-pow(camDist * fogEff, 2.0));
        col = mix(col, uFogColor, clamp(fogAmt * 0.85, 0.0, 0.88));

        float farFade = smoothstep(1.0, 0.86, vUv.y);
        float alpha = clamp((0.88 + 0.08 * centerMask) * (0.45 + 0.55 * farFade), 0.38, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  let lastTime = 0;
  const cSkyDay = new THREE.Color(0x5278a8);
  const cSkyDusk = new THREE.Color(0x595e8a);
  const cSkyNight = new THREE.Color(0x233d68);
  const cFogDay = new THREE.Color(0xc5daf2);
  const cFogDusk = new THREE.Color(0x8892be);
  const cFogNight = new THREE.Color(0x21355e);
  const tmpSky = new THREE.Color();
  const tmpFog = new THREE.Color();

  return {
    mesh,
    triggerRipple(u = 0.5, v = 0.5) {
      mat.uniforms.uRippleCenter.value.set(u, v);
      mat.uniforms.uRippleTime.value = lastTime;
    },
    update(elapsed, env) {
      lastTime = elapsed;
      const e = env || {};
      const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.0;
      const night = e.nightFactor !== undefined ? e.nightFactor : 1.0;
      const fog = e.fogDensity !== undefined ? e.fogDensity : 0.45;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uDusk.value = dusk;
      mat.uniforms.uNight.value = night;
      mat.uniforms.uRain.value = e.rainIntensity || 0;
      mat.uniforms.uFogDensity.value = fog;

      tmpSky.copy(cSkyDay).lerp(cSkyDusk, Math.min(1, dusk)).lerp(cSkyNight, Math.min(1, night));
      mat.uniforms.uSkyTint.value.copy(tmpSky);
      tmpFog.copy(cFogDay).lerp(cFogDusk, Math.min(1, dusk)).lerp(cFogNight, Math.min(1, night));
      mat.uniforms.uFogColor.value.copy(tmpFog);
    },
  };
}

/** 生成案发现场湿泥径与隐约靴痕贴花纹理 */
function createMudTrailTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 256);

  const mud = g.createRadialGradient(256, 128, 20, 256, 128, 240);
  mud.addColorStop(0, 'rgba(34,28,24,0.82)');
  mud.addColorStop(0.65, 'rgba(42,36,30,0.48)');
  mud.addColorStop(1, 'rgba(30,28,26,0.0)');
  g.fillStyle = mud;
  g.fillRect(0, 0, 512, 256);

  // 隐约湿泥车辙与凌乱浅泥印
  g.strokeStyle = 'rgba(18,16,15,0.42)';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(24, 152);
  g.quadraticCurveTo(230, 124, 488, 146);
  g.moveTo(32, 192);
  g.quadraticCurveTo(240, 166, 482, 188);
  g.stroke();

  for (let i = 0; i < 6; i++) {
    const px = 86 + i * 62;
    const py = 104 + (i % 2) * 26;
    g.fillStyle = 'rgba(20,24,32,0.34)';
    g.beginPath();
    g.ellipse(px, py, 14, 7, -0.14, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 自定义 GLSL ShaderMaterial 构建器（Pass 3 高质量化核心）
 * ============================================================================ */

/** 冰晶宫殿 · 时间凝滞旋转时钟刻盘着色器 */
function createDeductionClockMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0.0 },
      uStage: { value: 0.0 },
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
      uniform float uActive;
      uniform float uStage;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // 双层反向旋转刻度环
        float ringOuter = smoothstep(0.025, 0.0, abs(r - 0.92));
        float ringMid = smoothstep(0.022, 0.0, abs(r - 0.68));
        float ringInner = smoothstep(0.018, 0.0, abs(r - 0.36));

        float ticks12 = smoothstep(0.92, 0.99, cos((ang + uTime * 0.22) * 12.0)) * step(0.70, r) * step(r, 0.90);
        float ticks36 = smoothstep(0.88, 0.98, cos((ang - uTime * 0.45) * 36.0)) * step(0.58, r) * step(r, 0.66);

        // 六芒冰晶几何连线与凝滞扫描针
        float hex = smoothstep(0.94, 0.995, abs(cos((ang + uTime * 0.14) * 3.0))) * step(0.14, r) * step(r, 0.67);
        float hand = exp(-pow(abs(sin(ang - uTime * (0.5 + uStage * 0.35))), 2.0) * 120.0) * step(0.05, r) * step(r, 0.88);
        float pulse = smoothstep(0.06, 0.0, abs(r - fract(uTime * 0.28) * 0.95)) * (0.4 + 0.6 * uStage);

        float pattern = ringOuter + ringMid * 0.85 + ringInner * 0.7 + ticks12 * 0.95 + ticks36 * 0.65 + hex * 0.45 + hand * 0.75 + pulse * 0.8;
        float coreGlow = exp(-r * r * 5.2) * 0.32;
        float edgeFade = 1.0 - smoothstep(0.90, 1.0, r);

        vec3 iceCol = mix(vec3(0.22, 0.74, 0.97), vec3(0.85, 0.96, 1.0), clamp(pattern * 0.7 + uStage * 0.25, 0.0, 1.0));
        float alpha = clamp((pattern + coreGlow) * edgeFade * uActive, 0.0, 0.95);
        gl_FragColor = vec4(iceCol * (1.25 + uStage * 0.45), alpha);
      }
    `,
  }));
}

/** 静止日蚀 · 银紫黑日内核与迟滞重影月晕着色器 */
function createStaticEclipseMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.22 },
      uPulse: { value: 0.0 },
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
      uniform float uIntensity;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // 吞噬天光的漆黑日蚀内核
        float blackCore = 1.0 - smoothstep(0.26, 0.30, r);
        // 旋转银紫日冕与放射针芒
        float turb = sin(ang * 9.0 + uTime * 0.9) * 0.025 + cos(ang * 17.0 - uTime * 1.4) * 0.015;
        float corona = exp(-pow((r - (0.31 + turb)) * 10.5, 2.0)) * (1.15 + 0.25 * sin(uTime * 2.4 + ang * 3.0));
        float rays = pow(max(0.0, cos(ang * 6.0 - uTime * 0.35)), 8.0) * exp(-abs(r - 0.46) * 5.2) * 0.65;

        // 标志性「月影迟滞」错位重影月晕
        vec2 lagP = p - vec2(0.055 * cos(uTime * 0.65), 0.045 * sin(uTime * 0.65));
        float lagR = length(lagP);
        float lagRing = exp(-pow((lagR - 0.41) * 22.0, 2.0)) * (0.7 + 0.3 * sin(uTime * 3.0));
        float shock = exp(-pow((r - (0.34 + uPulse * 0.62)) * 16.0, 2.0)) * (1.0 - uPulse) * 1.2;

        float outerHalo = exp(-r * r * 3.4) * 0.42;
        vec3 violet = vec3(0.66, 0.34, 0.97);
        vec3 silver = vec3(0.89, 0.93, 0.98);
        vec3 col = mix(violet, silver, clamp(corona * 0.85 + rays, 0.0, 1.0)) * (corona * 1.55 + rays + lagRing * 0.95 + outerHalo + shock);
        // 内核保持深渊墨黑以凸显日蚀吞噬感
        col = mix(col, vec3(0.02, 0.02, 0.05), blackCore);

        float alpha = clamp((blackCore * 0.96 + corona + rays + lagRing + outerHalo + shock) * uIntensity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/* ============================================================================
 * 精细几何与欧式哥特建筑/墓雕工坊（全石铁 PBR、零纯灰方砖墓碑、零 NaN）
 * ============================================================================ */

/** 生成风化哥特墓碑铭文与尖拱雕花纹理 */
function createHeadstoneEpitaphTexture(THREE, tracker, variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, variant % 2 === 0 ? '#aebac9' : '#8a96a8');
  bg.addColorStop(0.65, variant % 2 === 0 ? '#8c99ab' : '#6c788a');
  bg.addColorStop(1, '#55656b');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 384);

  // 风化颗粒、雨渍与青苔斑点
  for (let i = 0; i < 480; i++) {
    const px = Math.abs((Math.sin(i * 19.7 + variant * 7.3) * 43758.5) % 1) * 256;
    const py = Math.abs((Math.cos(i * 41.3 + variant * 3.1) * 19341.2) % 1) * 384;
    g.fillStyle = py > 270 ? 'rgba(42,72,58,0.22)' : 'rgba(26,34,48,0.12)';
    g.fillRect(px, py, 3 + (i % 5), 2 + (i % 4));
  }

  // 内刻哥特三叶尖拱装饰框
  g.strokeStyle = 'rgba(38,48,64,0.68)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(26, 356);
  g.lineTo(26, 124);
  g.quadraticCurveTo(26, 46, 128, 22);
  g.quadraticCurveTo(230, 46, 230, 124);
  g.lineTo(230, 356);
  g.closePath();
  g.stroke();

  // 顶饰小型十字或蔷薇纹章
  g.strokeStyle = '#334155';
  g.lineWidth = 3.5;
  if (variant % 2 === 0) {
    g.beginPath();
    g.moveTo(128, 62);
    g.lineTo(128, 126);
    g.moveTo(102, 86);
    g.lineTo(154, 86);
    g.stroke();
    g.beginPath();
    g.arc(128, 86, 16, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.beginPath();
    g.arc(128, 92, 24, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath();
      g.moveTo(128, 92);
      g.lineTo(128 + Math.cos(a) * 22, 92 + Math.sin(a) * 22);
      g.stroke();
    }
  }

  // 岁月刻蚀碑文
  g.fillStyle = 'rgba(34,44,58,0.82)';
  g.textAlign = 'center';
  const titles = ['HIC IACET', 'IN MEMORIAM', 'REQUIESCAT'];
  const subs = ['VESTERIA', 'SUB NIVE', 'PAX AETERNA'];
  g.font = 'bold 21px Georgia, serif';
  g.fillText(titles[variant % titles.length], 128, 178);
  g.font = 'italic 16px Georgia, serif';
  g.fillText(subs[variant % subs.length], 128, 212);

  g.strokeStyle = 'rgba(48,58,76,0.52)';
  g.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const ry = 248 + row * 22;
    const hw = row === 3 ? 34 : 58 - (row % 2) * 12;
    g.beginPath();
    g.moveTo(128 - hw, ry);
    g.lineTo(128 + hw, ry);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 生成石雕家族灵堂门楣拉丁铭文纹理 */
function createMausoleumFriezeTexture(THREE, tracker, inscription = 'MAUSOLEUM DOMUS VESTERIA') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#a8b4c4';
  g.fillRect(0, 0, 512, 96);
  for (let i = 0; i < 320; i++) {
    const px = Math.abs((Math.sin(i * 17.1) * 9187) % 1) * 512;
    const py = Math.abs((Math.cos(i * 31.7) * 6543) % 1) * 96;
    g.fillStyle = i % 3 === 0 ? 'rgba(38,56,50,0.16)' : 'rgba(30,41,59,0.10)';
    g.fillRect(px, py, 6, 4);
  }
  g.strokeStyle = '#526074';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 496, 80);
  g.fillStyle = '#263347';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 25px Georgia, serif';
  g.fillText(inscription, 256, 50);
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 倒角条石几何（ExtrudeGeometry 真实斜面倒角，自动归一化 UV） */
function createChamferedBlockGeo(THREE, tracker, w, h, d, bevel = 0.036) {
  const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
  const hw = Math.max(0.015, w * 0.5 - bv);
  const hh = Math.max(0.015, h * 0.5 - bv);
  const innerD = Math.max(0.015, d - bv * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, -hh);
  sh.lineTo(hw, -hh);
  sh.lineTo(hw, hh);
  sh.lineTo(-hw, hh);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -innerD * 0.5);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invW = 1 / Math.max(0.05, w);
  const invH = 1 / Math.max(0.05, h);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w * 0.5) * invW, (pos.getY(i) + h * 0.5) * invH);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 欧式石墙双坡倒角压顶石几何（五边形马鞍脊截面沿 Z 挤出） */
function createSaddleCopingGeo(THREE, tracker, width, height, length, bevel = 0.022) {
  const hw = width * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(hw, 0);
  sh.lineTo(hw, height * 0.52);
  sh.lineTo(0, height);
  sh.lineTo(-hw, height * 0.52);
  sh.closePath();
  const bv = Math.min(bevel, width * 0.12, height * 0.2, length * 0.05);
  const innerL = Math.max(0.05, length - bv * 2);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerL,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv * 0.75,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.translate(0, 0, -innerL * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 沿 CatmullRomCurve3 扫掠光滑变径管道（零 NaN 防护，用于锻铁卷草、荆棘与枯柳） */
function createTaperedTubeGeo(THREE, tracker, curve, {
  tubularSegs = 18,
  radialSegs = 8,
  rStart = 0.14,
  rEnd = 0.04,
  baseFlare = 0.0,
  fluteAmp = 0.0,
  fluteFreq = 5,
  uvRepeatU = 1.5,
  uvRepeatV = 3.0,
  capStart = false,
  capEnd = false,
} = {}) {
  const segT = Math.max(4, Math.floor(tubularSegs));
  const segR = Math.max(5, Math.floor(radialSegs));
  const frames = curve.computeFrenetFrames(segT, false);
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const safeN = new THREE.Vector3(1, 0, 0);
  const safeB = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const pt = curve.getPointAt(t);
    const nRaw = frames.normals[i];
    const bRaw = frames.binormals[i];
    const N = (nRaw && Number.isFinite(nRaw.x) && nRaw.lengthSq() > 1e-6) ? nRaw : safeN;
    const B = (bRaw && Number.isFinite(bRaw.x) && bRaw.lengthSq() > 1e-6) ? bRaw : safeB;

    const rawR = (rStart + (rEnd - rStart) * t) + baseFlare * Math.pow(Math.max(0, 1 - t * 3.0), 2.0);
    const safeR = Math.max(0.005, Number.isFinite(rawR) ? rawR : 0.03);
    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const ang = u * Math.PI * 2;
      const flute = fluteAmp > 0 ? (1 + fluteAmp * Math.sin(ang * fluteFreq + t * 3.6)) : 1;
      const r = safeR * flute;
      const cx = -Math.cos(ang);
      const sy = Math.sin(ang);
      positions.push(
        pt.x + r * (cx * N.x + sy * B.x),
        pt.y + r * (cx * N.y + sy * B.y),
        pt.z + r * (cx * N.z + sy * B.z)
      );
      uvs.push(u * uvRepeatU, t * uvRepeatV);
    }
  }
  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  if (capStart) {
    const cIdx = positions.length / 3;
    const p0 = curve.getPointAt(0);
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) indices.push(cIdx, j + 1, j);
  }
  if (capEnd) {
    const cIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    const baseRing = segT * ringVerts;
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) indices.push(cIdx, baseRing + j, baseRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 自然风化哑光青苔石块（带方向性岩面起伏与底部扎根削平 + 顶苔顶点色，告别油亮冰壶饼） */
function createOrganicBoulderGeo(THREE, tracker, { radius = 0.42, segW = 14, segH = 10, seed = 1 } = {}) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const s1 = seed * 1.93;
  const s2 = seed * 3.17;
  const s3 = seed * 5.41;
  const cBase = new THREE.Color(0x46525a);
  const cMid = new THREE.Color(0x5c6970);
  const cMoss = new THREE.Color(0x5a7364);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const ridge = Math.abs(Math.sin(nx * 2.6 + nz * 1.9 + s1)) * 0.16;
    const facet = Math.sin(nx * 4.2 - ny * 3.1 + s2) * Math.cos(nz * 3.7 + s3) * 0.09;
    const disp = 0.90 + ridge + facet;
    let ox = x * disp;
    let oy = y * disp;
    let oz = z * disp;
    // 自然斜切岩顶（避免规则球面镜反射）
    if (ny > 0.35) {
      oy -= (ny - 0.35) * radius * 0.18;
    }
    // 底部稳固贴地压平
    if (ny < -0.18) {
      const ft = Math.min(1, (-ny - 0.18) / 0.82);
      oy = oy * (1 - ft * 0.56) - radius * 0.34 * ft;
    }
    pos.setXYZ(i, ox, oy, oz);

    const mossMask = THREE.MathUtils.clamp((ny - 0.12) * 1.4 + Math.sin(nx * 5.0 + s2) * 0.22, 0, 1);
    const heightMask = THREE.MathUtils.clamp((ny + 0.5) * 0.8, 0, 1);
    tmpC.copy(cBase).lerp(cMid, heightMask).lerp(cMoss, mossMask * 0.65);
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 柔和雾谷远山山脊曲面（零圆锥，克制高度不遮远景银月与高架引水渠） */
function createMistyRidgeGeo(THREE, tracker, { width = 92, depth = 12, maxHeight = 5.2, seed = 1 } = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, 68, 12);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = x / (width * 0.5);
    const v = z / (depth * 0.5);
    const cross = Math.pow(Math.max(0, Math.cos(v * Math.PI * 0.5)), 1.3);
    const h = 0.5 + 0.34 * Math.sin(x * 0.09 + seed * 1.7) + 0.16 * Math.cos(x * 0.21 - seed * 2.4 + z * 0.15);
    const edge = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.48)), 0.45);
    pos.setY(i, -0.8 + maxHeight * Math.max(0, h) * cross * edge);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 欧式古典修长棱纹花瓮（LatheGeometry，优雅细颈+敞口卷沿，告别大蒜球廓形） */
function createStoneUrnGeo(THREE, tracker, scale = 1.0) {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.150, 0.045),
    new THREE.Vector2(0.115, 0.085),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.062, 0.245),
    new THREE.Vector2(0.092, 0.305),
    new THREE.Vector2(0.148, 0.415),
    new THREE.Vector2(0.164, 0.525),
    new THREE.Vector2(0.138, 0.615),
    new THREE.Vector2(0.095, 0.680),
    new THREE.Vector2(0.132, 0.745),
    new THREE.Vector2(0.172, 0.790),
    new THREE.Vector2(0.152, 0.815),
    new THREE.Vector2(0.115, 0.775),
    new THREE.Vector2(0.004, 0.755),
  ].map((p) => new THREE.Vector2(p.x * scale, p.y * scale));
  const geo = new THREE.LatheGeometry(pts, 16);
  // 细微古典竖向棱槽起伏
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.03 * scale && y > 0.28 * scale && y < 0.66 * scale) {
      const a = Math.atan2(z, x);
      const flute = 1.0 + 0.038 * Math.cos(a * 12.0);
      pos.setX(i, x * flute);
      pos.setZ(i, z * flute);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 锻铁哥特鸢尾花/菱形矛头（ExtrudeGeometry，挂 InstancedMesh） */
function createFleurSpearGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.30);
  sh.quadraticCurveTo(0.045, 0.20, 0.036, 0.11);
  // 右卷翅
  sh.quadraticCurveTo(0.098, 0.16, 0.105, 0.10);
  sh.quadraticCurveTo(0.088, 0.04, 0.034, 0.06);
  sh.lineTo(0.042, 0.015);
  sh.lineTo(0.022, 0.0);
  sh.lineTo(-0.022, 0.0);
  sh.lineTo(-0.042, 0.015);
  sh.lineTo(-0.034, 0.06);
  // 左卷翅
  sh.quadraticCurveTo(-0.088, 0.04, -0.105, 0.10);
  sh.quadraticCurveTo(-0.098, 0.16, -0.036, 0.11);
  sh.quadraticCurveTo(-0.045, 0.20, 0, 0.30);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.014);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 锻铁对生 S 卷草花饰（一对对称优雅卷涡曲线） */
function createIronScrollworkGeo(THREE, tracker, span = 0.44, height = 0.34) {
  const hw = span * 0.48;
  const hh = height * 0.44;
  const sCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-hw * 0.65, -hh * 0.35, 0),
    new THREE.Vector3(-hw, -hh * 0.88, 0),
    new THREE.Vector3(-hw * 0.42, -hh, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(hw * 0.42, hh, 0),
    new THREE.Vector3(hw, hh * 0.88, 0),
    new THREE.Vector3(hw * 0.65, hh * 0.35, 0),
  ]);
  return tracker.geo(new THREE.TubeGeometry(sCurve, 18, 0.017, 6, false));
}

/** 倒角三叶端哥特石十字架组件 */
function buildBeveledGothicCross(THREE, tracker, mat, { height = 0.72, armSpan = 0.48, thickness = 0.11 } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, thickness * 2.4, thickness * 0.9, thickness * 2.4, 0.02), mat);
  base.position.y = thickness * 0.45;
  const stem = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, thickness, height, thickness, 0.022), mat);
  stem.position.y = thickness * 0.8 + height * 0.5;
  const arm = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, armSpan, thickness * 0.92, thickness * 0.96, 0.022), mat);
  arm.position.y = thickness * 0.8 + height * 0.68;
  // 三叶端装饰石球
  const budGeo = tracker.geo(new THREE.OctahedronGeometry(thickness * 0.56, 1));
  const budTop = new THREE.Mesh(budGeo, mat);
  budTop.position.y = thickness * 0.8 + height + thickness * 0.25;
  const budL = new THREE.Mesh(budGeo, mat);
  budL.position.set(-armSpan * 0.5 - thickness * 0.2, arm.position.y, 0);
  const budR = new THREE.Mesh(budGeo, mat);
  budR.position.set(armSpan * 0.5 + thickness * 0.2, arm.position.y, 0);
  g.add(base, stem, arm, budTop, budL, budR);
  return g;
}

/** 雕刻哥特石柱墩（倒角阶台 + 四面内凹线脚石墩 + 檐口压顶 + 顶饰石瓮或石十字） */
function buildCarvedStonePier(THREE, tracker, pbr, {
  width = 0.62,
  height = 2.75,
  finial = 'urn', // 'urn' | 'cross' | 'none'
  urnGeo = null,
} = {}) {
  const g = new THREE.Group();
  // 1. 双层倒角底座
  const foot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.26, width + 0.24, 0.036), pbr.carvedDarkMat);
  foot.position.y = 0.13;
  foot.receiveShadow = true;
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.12, 0.24, width + 0.12, 0.03), pbr.carvedLimestoneMat);
  plinth.position.y = 0.36;

  // 2. 主柱身与四面立体雕槽框边
  const shaftH = Math.max(1.2, height - 0.82);
  const shaft = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width, shaftH, width, 0.036), pbr.carvedLimestoneMat);
  shaft.position.y = 0.48 + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // 四面内嵌雕花阴槽石板（制造真实建筑层次阴影）
  const insetW = width * 0.58;
  const insetH = shaftH * 0.68;
  const panelGeo = createChamferedBlockGeo(THREE, tracker, insetW, insetH, 0.05, 0.015);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) * 0.5;
    const panel = new THREE.Mesh(panelGeo, pbr.carvedDarkMat);
    panel.position.set(Math.sin(a) * (width * 0.49), shaft.position.y, Math.cos(a) * (width * 0.49));
    panel.rotation.y = a;
    g.add(panel);
  }

  // 3. 多级线脚柱头檐口与四坡倒角压顶
  const neckY = 0.48 + shaftH;
  const neck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.10, 0.14, width + 0.10, 0.025), pbr.carvedDarkMat);
  neck.position.y = neckY + 0.07;
  const cornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.18, width + 0.24, 0.035), pbr.paleStoneMat);
  cornice.position.y = neckY + 0.22;
  const cap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.04, 0.12, width + 0.04, 0.03), pbr.carvedLimestoneMat);
  cap.position.y = neckY + 0.36;
  g.add(foot, plinth, shaft, neck, cornice, cap);

  // 4. 顶饰雕刻石瓮或哥特石十字
  const topY = neckY + 0.41;
  if (finial === 'urn') {
    const uGeo = urnGeo || createStoneUrnGeo(THREE, tracker, 0.92);
    const urn = new THREE.Mesh(uGeo, pbr.paleStoneMat);
    urn.position.y = topY;
    urn.castShadow = true;
    g.add(urn);
  } else if (finial === 'cross') {
    const cross = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, { height: 0.72, armSpan: 0.46, thickness: 0.10 });
    cross.position.y = topY;
    g.add(cross);
  }
  return g;
}

/** 欧式哥特精细锻铁门扇（拱起弧形上横梁 + 鸢尾矛头 + 双层 S 卷草花饰 + 门环） */
function buildWroughtIronGateLeaf(THREE, tracker, pbr, {
  width = 1.42,
  minHeight = 2.08,
  maxHeight = 2.58,
  axis = 'z', // 'z' 沿 +dir*Z 延伸，或 'x' 沿 +dir*X 延伸
  dir = 1,
  spearGeo = null,
  scrollGeo = null,
} = {}) {
  const leaf = new THREE.Group();
  const sGeo = spearGeo || createFleurSpearGeo(THREE, tracker);
  const scGeo = scrollGeo || createIronScrollworkGeo(THREE, tracker, 0.36, 0.32);

  const toPt = (u, y) => (axis === 'z' ? new THREE.Vector3(0, y, dir * u) : new THREE.Vector3(dir * u, y, 0));
  const rotScrollY = axis === 'z' ? Math.PI * 0.5 : 0;

  // 铰链立柱与门闩立柱
  const hingeStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, minHeight, 0.065)), pbr.ironMat);
  hingeStile.position.copy(toPt(0.04, minHeight * 0.5 + 0.16));
  const latchStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, maxHeight, 0.065)), pbr.ironMat);
  latchStile.position.copy(toPt(width, maxHeight * 0.5 + 0.16));
  leaf.add(hingeStile, latchStile);

  // 优雅上扬的弧形顶栏（从铰链端拱升至中缝）
  const topCurve = new THREE.CatmullRomCurve3([
    toPt(0.04, minHeight + 0.14),
    toPt(width * 0.45, minHeight + (maxHeight - minHeight) * 0.36 + 0.14),
    toPt(width, maxHeight + 0.14),
  ]);
  const topArcBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topCurve, 16, 0.036, 6, false)), pbr.ironMat);
  const subTopCurve = new THREE.CatmullRomCurve3([
    toPt(0.04, minHeight - 0.24),
    toPt(width * 0.45, minHeight - 0.24 + (maxHeight - minHeight) * 0.36),
    toPt(width, maxHeight - 0.24),
  ]);
  const subTopBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subTopCurve, 16, 0.026, 6, false)), pbr.ironMat);
  leaf.add(topArcBar, subTopBar);

  // 下横梁与中横梁
  [0.34, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(
      tracker.geo(axis === 'z' ? new THREE.BoxGeometry(0.06, 0.055, width) : new THREE.BoxGeometry(width, 0.055, 0.06)),
      pbr.ironMat
    );
    rail.position.copy(toPt(width * 0.52, ry));
    leaf.add(rail);
  });

  // 垂直锻铁栅条、鸢尾花矛头与上下 S 卷草花饰
  const picketCount = Math.max(4, Math.round(width / 0.23));
  for (let k = 1; k < picketCount; k++) {
    const t = k / picketCount;
    const u = 0.04 + t * (width - 0.08);
    const topY = minHeight + Math.pow(t, 1.25) * (maxHeight - minHeight) + 0.14;
    const rodH = topY - 0.24;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, rodH, 6)), pbr.ironMat);
    rod.position.copy(toPt(u, 0.24 + rodH * 0.5));
    const spear = new THREE.Mesh(sGeo, pbr.ironHighlightMat);
    spear.position.copy(toPt(u, topY + 0.02));
    spear.rotation.y = rotScrollY;
    leaf.add(rod, spear);

    if (k % 2 === 1 && k < picketCount) {
      const scTop = new THREE.Mesh(scGeo, pbr.ironMat);
      scTop.position.copy(toPt(u, topY - 0.19));
      scTop.rotation.y = rotScrollY;
      scTop.scale.set(0.68, 0.72, 1);
      const scBot = new THREE.Mesh(scGeo, pbr.ironMat);
      scBot.position.copy(toPt(u, 0.56));
      scBot.rotation.y = rotScrollY;
      scBot.scale.set(0.68, 0.85, 1);
      leaf.add(scTop, scBot);
    }
  }

  // 门扇中央哥特蔷薇锻铁环与圆门环
  const rosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.020, 7, 16)), pbr.ironHighlightMat);
  rosette.position.copy(toPt(width * 0.54, 1.38));
  rosette.rotation.y = rotScrollY;
  const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.017, 6, 14)), pbr.ironHighlightMat);
  handleRing.position.copy(toPt(width - 0.12, 1.22));
  if (axis === 'z') handleRing.position.x = 0.055;
  else handleRing.position.z = 0.055;
  leaf.add(rosette, handleRing);

  return leaf;
}

/** 欧式哥特全套精雕墓碑工厂（尖拱雕花碑 / 凯尔特环十字碑 / 盲拱石棺 / 倒角方尖碑 / 哥特献花石龛） */
function buildCarvedTombstone(THREE, tracker, pbr, epitaphTextures, urnGeo, spec, idx) {
  const tg = new THREE.Group();
  tg.position.set(spec.x, 0, spec.z);
  tg.rotation.z = spec.tilt || 0;
  if (spec.yaw) tg.rotation.y = spec.yaw;

  const mainMat = idx % 2 === 0 ? pbr.tombPaleMat : pbr.tombAgedMat;
  const trimMat = idx % 2 === 0 ? pbr.tombAgedMat : pbr.paleStoneMat;
  const epitaphTex = epitaphTextures[idx % epitaphTextures.length];

  if (spec.type === 'cross') {
    // 凯尔特高十字碑（双阶倒角石基 + 渐变倒角十字碑身 + 雕刻凯尔特光轮环 + 五枚石雕凸饰）
    const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.18, 0.24, 0.78, 0.036), pbr.carvedDarkMat);
    base1.position.y = 0.12;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.84, 0.30, 0.56, 0.032), mainMat);
    base2.position.y = 0.37;

    // 渐变收束的哥特倒角十字立柱
    const shaftH = spec.h;
    const shaftShape = new THREE.Shape();
    shaftShape.moveTo(-0.18, 0);
    shaftShape.lineTo(0.18, 0);
    shaftShape.lineTo(0.13, shaftH);
    shaftShape.lineTo(-0.13, shaftH);
    shaftShape.closePath();
    const shaftGeo = tracker.geo(new THREE.ExtrudeGeometry(shaftShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    }));
    shaftGeo.translate(0, 0.50, -0.09);
    const shaft = new THREE.Mesh(shaftGeo, mainMat);
    shaft.castShadow = true;

    // 端部微展的凯尔特横臂
    const armY = 0.50 + shaftH * 0.71;
    const armShape = new THREE.Shape();
    armShape.moveTo(-0.62, -0.14);
    armShape.lineTo(-0.22, -0.105);
    armShape.lineTo(0.22, -0.105);
    armShape.lineTo(0.62, -0.14);
    armShape.lineTo(0.62, 0.14);
    armShape.lineTo(0.22, 0.105);
    armShape.lineTo(-0.22, 0.105);
    armShape.lineTo(-0.62, 0.14);
    armShape.closePath();
    const armGeo = tracker.geo(new THREE.ExtrudeGeometry(armShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
    }));
    armGeo.translate(0, armY, -0.08);
    const arm = new THREE.Mesh(armGeo, mainMat);
    arm.castShadow = true;

    // 雕刻凯尔特穿插石环（Nimbus Ring）+ 中央与四象限浮雕圆钉
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.062, 10, 24)), trimMat);
    ring.position.set(0, armY, 0);
    const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.022, 8, 22)), pbr.carvedDarkMat);
    innerRing.position.set(0, armY, 0.02);
    const bossGeo = tracker.geo(new THREE.SphereGeometry(0.082, 10, 8));
    const centerBoss = new THREE.Mesh(bossGeo, trimMat);
    centerBoss.position.set(0, armY, 0.10);
    centerBoss.scale.set(1.1, 1.1, 0.55);
    tg.add(base1, base2, shaft, arm, ring, innerRing, centerBoss);
    for (let q = 0; q < 4; q++) {
      const a = (q / 4) * Math.PI * 2 + Math.PI * 0.25;
      const qb = new THREE.Mesh(bossGeo, mainMat);
      qb.position.set(Math.cos(a) * 0.37, armY + Math.sin(a) * 0.37, 0.05);
      qb.scale.set(0.55, 0.55, 0.42);
      tg.add(qb);
    }
    return tg;
  }

  if (spec.type === 'obelisk') {
    // 欧式倒角方尖碑 / 垂幔石瓮纪念碑
    const b1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.16, 0.24, 1.16, 0.036), pbr.carvedDarkMat);
    b1.position.y = 0.12;
    const dado = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.88, 0.62, 0.88, 0.034), mainMat);
    dado.position.y = 0.54;
    const cornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.02, 0.16, 1.02, 0.032), trimMat);
    cornice.position.y = 0.92;

    // 渐变八角倒角方尖碑身（LatheGeometry 4 边带倒角或八角锥柱）
    const obH = spec.h;
    const obGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.35, obH, 4));
    obGeo.rotateY(Math.PI * 0.25);
    const shaft = new THREE.Mesh(obGeo, mainMat);
    shaft.position.y = 0.98 + obH * 0.5;
    shaft.castShadow = true;

    const collar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.42, 0.10, 0.42, 0.02), trimMat);
    collar.position.y = 0.98 + obH * 0.18;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.42, 4)), trimMat);
    tip.rotation.y = Math.PI * 0.25;
    tip.position.y = 0.98 + obH + 0.21;

    // 基座铭文框
    const plaque = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.54, 0.38, 0.06, 0.015), pbr.carvedDarkMat);
    plaque.position.set(0, 0.54, 0.44);
    tg.add(b1, dado, cornice, shaft, collar, tip, plaque);
    return tg;
  }

  if (spec.type === 'sarcophagus') {
    // 哥特盲拱雕花石棺台座（阶台 + 侧面四联哥特尖拱雕槽 + 人字斜坡倒角棺盖 + 顶面浮雕长十字）
    const dais = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.48, 0.22, 1.38, 0.04), pbr.carvedDarkMat);
    dais.position.y = 0.11;
    dais.receiveShadow = true;
    const bodyH = spec.h * 0.68;
    const chest = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.12, bodyH, 1.04, 0.036), mainMat);
    chest.position.y = 0.22 + bodyH * 0.5;
    chest.castShadow = true;
    tg.add(dais, chest);

    // 棺身前后两侧哥特小附柱与盲拱凹槽
    const miniColGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, bodyH * 0.86, 7));
    const recessGeo = createChamferedBlockGeo(THREE, tracker, 0.34, bodyH * 0.64, 0.06, 0.014);
    [-0.52, 0.52].forEach((sz) => {
      for (let c = 0; c < 5; c++) {
        const cx = -0.92 + c * 0.46;
        const mc = new THREE.Mesh(miniColGeo, trimMat);
        mc.position.set(cx, 0.22 + bodyH * 0.5, sz);
        tg.add(mc);
        if (c < 4) {
          const rec = new THREE.Mesh(recessGeo, pbr.carvedDarkMat);
          rec.position.set(cx + 0.23, 0.22 + bodyH * 0.5, sz * 0.99);
          tg.add(rec);
        }
      }
    });

    // 双坡倒角人字石棺盖（SaddleCoping 旋转 90° 沿 X 轴延展）
    const lid = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 1.24, 0.34, 2.34, 0.03), pbr.paleStoneMat);
    lid.rotation.y = Math.PI * 0.5;
    lid.position.y = 0.22 + bodyH - 0.02;
    lid.castShadow = true;

    // 棺盖脊背浮雕长十字
    const crossLong = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.65, 0.07, 0.14, 0.016), trimMat);
    crossLong.position.y = 0.22 + bodyH + 0.32;
    const crossBar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.14, 0.07, 0.62, 0.016), trimMat);
    crossBar.position.set(-0.34, 0.22 + bodyH + 0.31, 0);
    tg.add(lid, crossLong, crossBar);
    return tg;
  }

  // 真正的哥特尖拱雕花墓碑（arch 与 shrine）
  const isShrine = spec.type === 'shrine';
  const slabW = isShrine ? 1.18 : 0.98;
  const slabH = spec.h;
  const springY = slabH * 0.62;
  const halfW = slabW * 0.5;

  // 双层倒角石座
  const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.42, 0.22, 0.68, 0.036), pbr.carvedDarkMat);
  base1.position.y = 0.11;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.20, 0.20, 0.50, 0.03), trimMat);
  base2.position.y = 0.30;
  tg.add(base1, base2);

  // 外层哥特尖拱倒角碑体
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-halfW, 0);
  outerShape.lineTo(halfW, 0);
  outerShape.lineTo(halfW, springY);
  outerShape.quadraticCurveTo(halfW * 0.96, springY + (slabH - springY) * 0.68, 0, slabH);
  outerShape.quadraticCurveTo(-halfW * 0.96, springY + (slabH - springY) * 0.68, -halfW, springY);
  outerShape.closePath();
  const slabGeo = tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  slabGeo.translate(0, 0.38, -0.11);
  const slab = new THREE.Mesh(slabGeo, mainMat);
  slab.castShadow = true;
  slab.receiveShadow = true;
  tg.add(slab);

  // 前立面凸起哥特尖拱券眉框（形成真实深凹碑面层次）
  const fw = 0.11;
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-halfW, 0);
  frameShape.lineTo(-halfW, springY);
  frameShape.quadraticCurveTo(-halfW * 0.96, springY + (slabH - springY) * 0.68, 0, slabH);
  frameShape.quadraticCurveTo(halfW * 0.96, springY + (slabH - springY) * 0.68, halfW, springY);
  frameShape.lineTo(halfW, 0);
  frameShape.lineTo(halfW - fw, 0);
  frameShape.lineTo(halfW - fw, springY);
  frameShape.quadraticCurveTo((halfW - fw) * 0.95, springY + (slabH - fw - springY) * 0.66, 0, slabH - fw * 1.15);
  frameShape.quadraticCurveTo(-(halfW - fw) * 0.95, springY + (slabH - fw - springY) * 0.66, -(halfW - fw), springY);
  frameShape.lineTo(-(halfW - fw), 0);
  frameShape.closePath();
  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  frameGeo.translate(0, 0.38, 0.115);
  const archFrame = new THREE.Mesh(frameGeo, trimMat);
  tg.add(archFrame);

  // 内嵌风化拉丁铭文与哥特雕花浮雕面（ShapeGeometry 精确裁切尖拱轮廓）
  const insetW = halfW - fw - 0.015;
  const insetShape = new THREE.Shape();
  insetShape.moveTo(-insetW, 0.04);
  insetShape.lineTo(insetW, 0.04);
  insetShape.lineTo(insetW, springY);
  insetShape.quadraticCurveTo(insetW * 0.95, springY + (slabH - fw - springY) * 0.65, 0, slabH - fw * 1.2);
  insetShape.quadraticCurveTo(-insetW * 0.95, springY + (slabH - fw - springY) * 0.65, -insetW, springY);
  insetShape.closePath();
  const insetGeo = tracker.geo(new THREE.ShapeGeometry(insetShape, 16));
  const iPos = insetGeo.attributes.position;
  const iUv = insetGeo.attributes.uv;
  for (let k = 0; k < iPos.count; k++) {
    iUv.setXY(k, (iPos.getX(k) + insetW) / (insetW * 2), iPos.getY(k) / Math.max(0.2, slabH - fw));
  }
  iUv.needsUpdate = true;
  const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: epitaphTex,
    roughness: 0.80,
    metalness: 0.04,
  }));
  const insetFace = new THREE.Mesh(insetGeo, faceMat);
  insetFace.position.set(0, 0.38, 0.152);
  tg.add(insetFace);

  // 哥特小尖顶十字/三叶顶饰 + 侧翼小石柱
  const topFinial = buildBeveledGothicCross(THREE, tracker, trimMat, {
    height: isShrine ? 0.44 : 0.32,
    armSpan: isShrine ? 0.30 : 0.22,
    thickness: 0.062,
  });
  topFinial.position.set(0, 0.38 + slabH - 0.02, 0);
  tg.add(topFinial);

  if (isShrine) {
    // 献花石龛专属：两侧大理石小廊柱 + 哥特双坡庇护顶 + 精准对齐花束的倒角献花石台
    [-halfW - 0.08, halfW + 0.08].forEach((cx) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, springY + 0.18, 9)), pbr.paleStoneMat);
      col.position.set(cx, 0.38 + (springY + 0.18) * 0.5, 0.14);
      const miniUrn = new THREE.Mesh(urnGeo, pbr.paleStoneMat);
      miniUrn.position.set(cx, 0.38 + springY + 0.18, 0.14);
      miniUrn.scale.setScalar(0.42);
      tg.add(col, miniUrn);
    });
    const altar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.44, 0.18, 0.82, 0.032), pbr.paleStoneMat);
    altar.position.set(0, 0.09, 0.62);
    altar.receiveShadow = true;
    tg.add(altar);
  }
  return tg;
}

/** 石雕哥特家族灵堂（带深凹尖拱石门、锻铁卷草墓室铁栅、四柱廊、三角山花与雕刻纹章） */
function buildFamilyMausoleum(THREE, tracker, pbr, urnGeo, {
  x,
  z,
  rotY = 0,
  scale = 1.0,
  inscription = 'DOMUS VESTERIA',
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const bodyW = 4.25;
  const bodyH = 3.75;
  const bodyD = 3.85;
  const porticoD = 1.05;

  // 1. 三级倒角条石祭台与正前入口石阶
  const stepSpecs = [
    [bodyW + 1.15, 0.22, bodyD + porticoD + 0.95, 0.11, 0.25],
    [bodyW + 0.72, 0.22, bodyD + porticoD + 0.52, 0.33, 0.18],
    [bodyW + 0.34, 0.22, bodyD + porticoD + 0.12, 0.55, 0.12],
  ];
  stepSpecs.forEach(([sw, sh, sd, sy, sz], i) => {
    const step = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, sw, sh, sd, 0.04), i === 0 ? pbr.darkStoneMat : pbr.stoneMat);
    step.position.set(0, sy, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  });
  const baseY = 0.66;

  // 2. 灵堂厚重石砌殿体（两侧墙、后墙与带深凹尖拱门洞的前墙）
  const wallT = 0.44;
  const sideWallGeo = createChamferedBlockGeo(THREE, tracker, wallT, bodyH, bodyD, 0.045);
  [-bodyW * 0.5 + wallT * 0.5, bodyW * 0.5 - wallT * 0.5].forEach((wx) => {
    const sw = new THREE.Mesh(sideWallGeo, pbr.stoneMat);
    sw.position.set(wx, baseY + bodyH * 0.5, -porticoD * 0.42);
    sw.castShadow = true;
    sw.receiveShadow = true;
    g.add(sw);

    // 侧墙哥特扶壁柱与内凹条窗
    [-0.95, 0.65].forEach((bz) => {
      const pilaster = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.22, bodyH + 0.08, 0.36, 0.03), pbr.paleStoneMat);
      pilaster.position.set(wx + (wx > 0 ? 0.22 : -0.22), baseY + bodyH * 0.5, bz - porticoD * 0.42);
      g.add(pilaster);
    });
    const sideRecess = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.08, 1.85, 0.66, 0.02), pbr.cryptVoidMat);
    sideRecess.position.set(wx + (wx > 0 ? 0.20 : -0.20), baseY + bodyH * 0.55, -0.15 - porticoD * 0.42);
    g.add(sideRecess);
  });

  const backWall = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW, bodyH, wallT, 0.045), pbr.darkStoneMat);
  backWall.position.set(0, baseY + bodyH * 0.5, -bodyD * 0.5 - porticoD * 0.42 + wallT * 0.5);
  backWall.castShadow = true;
  g.add(backWall);

  // 前立面实心石墙体（带尖拱开口的 ExtrudeGeometry）
  const frontZ = bodyD * 0.5 - porticoD * 0.42;
  const doorHalfW = 0.88;
  const doorSpringY = 1.92;
  const doorApexY = 2.98;

  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-bodyW * 0.5, 0);
  frontWallShape.lineTo(bodyW * 0.5, 0);
  frontWallShape.lineTo(bodyW * 0.5, bodyH);
  frontWallShape.lineTo(-bodyW * 0.5, bodyH);
  frontWallShape.closePath();

  const doorHole = new THREE.Path();
  doorHole.moveTo(-doorHalfW, 0.01);
  doorHole.lineTo(-doorHalfW, doorSpringY);
  doorHole.quadraticCurveTo(-doorHalfW, doorSpringY + 0.68, 0, doorApexY);
  doorHole.quadraticCurveTo(doorHalfW, doorSpringY + 0.68, doorHalfW, doorSpringY);
  doorHole.lineTo(doorHalfW, 0.01);
  doorHole.closePath();
  frontWallShape.holes.push(doorHole);

  const frontWallGeo = tracker.geo(new THREE.ExtrudeGeometry(frontWallShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  frontWallGeo.translate(0, baseY, frontZ - 0.48);
  const frontWall = new THREE.Mesh(frontWallGeo, pbr.stoneMat);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  g.add(frontWall);

  // 3. 深凹三重阶梯哥特尖拱石门券（Stepped Pointed Archivolts + 拱心石 + 深邃墓室与锻铁花栅）
  const orderSpecs = [
    { outW: doorHalfW + 0.44, inW: doorHalfW + 0.20, apexOut: doorApexY + 0.42, apexIn: doorApexY + 0.18, depth: 0.24, zOff: 0.12, mat: pbr.paleStoneMat },
    { outW: doorHalfW + 0.22, inW: doorHalfW + 0.02, apexOut: doorApexY + 0.20, apexIn: doorApexY + 0.02, depth: 0.26, zOff: -0.06, mat: pbr.carvedLimestoneMat },
    { outW: doorHalfW + 0.04, inW: doorHalfW - 0.12, apexOut: doorApexY + 0.02, apexIn: doorApexY - 0.14, depth: 0.28, zOff: -0.26, mat: pbr.carvedDarkMat },
  ];
  orderSpecs.forEach((od) => {
    const sh = new THREE.Shape();
    sh.moveTo(-od.outW, 0);
    sh.lineTo(-od.outW, doorSpringY);
    sh.quadraticCurveTo(-od.outW, doorSpringY + (od.apexOut - doorSpringY) * 0.64, 0, od.apexOut);
    sh.quadraticCurveTo(od.outW, doorSpringY + (od.apexOut - doorSpringY) * 0.64, od.outW, doorSpringY);
    sh.lineTo(od.outW, 0);
    sh.lineTo(od.inW, 0);
    sh.lineTo(od.inW, doorSpringY);
    sh.quadraticCurveTo(od.inW, doorSpringY + (od.apexIn - doorSpringY) * 0.64, 0, od.apexIn);
    sh.quadraticCurveTo(-od.inW, doorSpringY + (od.apexIn - doorSpringY) * 0.64, -od.inW, doorSpringY);
    sh.lineTo(-od.inW, 0);
    sh.closePath();

    const oGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: od.depth,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 18,
    }));
    oGeo.translate(0, baseY, frontZ + od.zOff - od.depth * 0.5);
    g.add(new THREE.Mesh(oGeo, od.mat));
  });

  // 雕花拱心石
  const keystone = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.34, 0.46, 0.34, 0.032), pbr.paleStoneMat);
  keystone.position.set(0, baseY + doorApexY + 0.24, frontZ + 0.14);
  g.add(keystone);

  // 灵堂内部幽暗墓室背板与微弱长明烛影（零新增 PointLight，纯材质暖辉）
  const cryptInterior = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bodyW - 0.9, bodyH - 0.3, bodyD - 0.9)), pbr.cryptVoidMat);
  cryptInterior.position.set(0, baseY + (bodyH - 0.3) * 0.5, -porticoD * 0.42 - 0.12);
  g.add(cryptInterior);

  const vigilEmberMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0.68,
  }));
  const vigilGlow = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.42, 16)), vigilEmberMat);
  vigilGlow.position.set(0, baseY + 1.35, frontZ - 1.15);
  g.add(vigilGlow);

  // 深凹石门内的锻铁栅门与卷草纹饰
  const cryptGrilleZ = frontZ - 0.32;
  for (let bx = -0.68; bx <= 0.69; bx += 0.17) {
    const barH = Math.min(doorApexY - 0.12, doorSpringY + (1 - Math.abs(bx) / doorHalfW) * (doorApexY - doorSpringY));
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, barH, 6)), pbr.ironMat);
    bar.position.set(bx, baseY + barH * 0.5, cryptGrilleZ);
    g.add(bar);
  }
  [0.75, 1.88].forEach((ry) => {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorHalfW * 1.9, 0.055, 0.055)), pbr.ironMat);
    hBar.position.set(0, baseY + ry, cryptGrilleZ);
    g.add(hBar);
  });
  const doorMedallion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 7, 18)), pbr.ironHighlightMat);
  doorMedallion.position.set(0, baseY + 1.32, cryptGrilleZ + 0.02);
  g.add(doorMedallion);

  // 4. 古典-哥特前柱廊（4 根车削柱础+棱柱身+柱头石柱，围合庄严前廊）
  const colZ = frontZ + porticoD - 0.24;
  const colProfile = [
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.20, 0.24),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.145, bodyH - 0.42),
    new THREE.Vector2(0.19, bodyH - 0.26),
    new THREE.Vector2(0.25, bodyH - 0.12),
    new THREE.Vector2(0.25, bodyH),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  [-1.88, -1.16, 1.16, 1.88].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, pbr.paleStoneMat);
    col.position.set(cx, baseY, colZ);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  });

  // 5. 檐部额枋、齿饰（Dentils）、铭文匾额与厚重檐口
  const entabY = baseY + bodyH;
  const architrave = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.28, 0.24, bodyD + porticoD + 0.18, 0.03), pbr.carvedLimestoneMat);
  architrave.position.set(0, entabY + 0.12, 0.10);
  const frieze = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.16, 0.34, bodyD + porticoD + 0.06, 0.028), pbr.carvedDarkMat);
  frieze.position.set(0, entabY + 0.38, 0.10);
  const corniceMain = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.56, 0.22, bodyD + porticoD + 0.42, 0.038), pbr.paleStoneMat);
  corniceMain.position.set(0, entabY + 0.64, 0.12);
  g.add(architrave, frieze, corniceMain);

  // 铭文石匾（贴于柱廊正中额枋）
  const friezeTex = createMausoleumFriezeTexture(THREE, tracker, inscription);
  const plaqueMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.75, 0.30)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: friezeTex, roughness: 0.72 }))
  );
  plaqueMesh.position.set(0, entabY + 0.38, colZ + 0.28);
  g.add(plaqueMesh);

  // 檐口下方雕刻齿饰
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.10, 0.12));
  for (let dx = -bodyW * 0.48; dx <= bodyW * 0.49; dx += 0.24) {
    const den = new THREE.Mesh(dentilGeo, pbr.paleStoneMat);
    den.position.set(dx, entabY + 0.52, colZ + 0.32);
    g.add(den);
  }

  // 6. 雕刻三角山花（Triangular Pediment + 深凹三角山花芯 + 雪花百合石雕玫瑰纹章 + 双坡石脊屋顶）
  const pedY = entabY + 0.74;
  const pedHalfW = bodyW * 0.5 + 0.28;
  const pedH = 1.48;
  const roofDepth = bodyD + porticoD + 0.28;

  const pedShape = new THREE.Shape();
  pedShape.moveTo(-pedHalfW, 0);
  pedShape.lineTo(pedHalfW, 0);
  pedShape.lineTo(0, pedH);
  pedShape.closePath();
  const roofGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
    depth: roofDepth,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
  }));
  roofGeo.translate(0, pedY, -roofDepth * 0.5 + 0.12);
  const roofMesh = new THREE.Mesh(roofGeo, pbr.stoneMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // 正立面深凹三角山花芯（Tympanum）与凸起斜檐线脚
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-(pedHalfW - 0.34), 0.12);
  tympShape.lineTo(pedHalfW - 0.34, 0.12);
  tympShape.lineTo(0, pedH - 0.26);
  tympShape.closePath();
  const tympGeo = tracker.geo(new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  const pedFrontZ = roofDepth * 0.5 + 0.12;
  tympGeo.translate(0, pedY, pedFrontZ - 0.03);
  g.add(new THREE.Mesh(tympGeo, pbr.carvedDarkMat));

  // 山花中心立体雕刻玫瑰花窗纹章
  const medRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 10, 24)), pbr.paleStoneMat);
  medRing.position.set(0, pedY + 0.54, pedFrontZ + 0.08);
  g.add(medRing);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.52, 0.05)), pbr.paleStoneMat);
    spoke.position.set(0, pedY + 0.54, pedFrontZ + 0.07);
    spoke.rotation.z = a;
    g.add(spoke);
  }

  // 山花两角古典石瓮与山花顶哥特石十字
  [-pedHalfW + 0.14, pedHalfW - 0.14].forEach((ux) => {
    const cUrn = new THREE.Mesh(urnGeo, pbr.paleStoneMat);
    cUrn.position.set(ux, pedY + 0.04, pedFrontZ - 0.10);
    cUrn.scale.setScalar(0.76);
    g.add(cUrn);
  });
  const apexCross = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, { height: 0.94, armSpan: 0.62, thickness: 0.12 });
  apexCross.position.set(0, pedY + pedH - 0.02, pedFrontZ - 0.14);
  g.add(apexCross);

  return { group: g, vigilEmberMat };
}

/** 构建带刺暗绿黑紫荆棘灌木丛（曲线纠缠荆棘蔓枝 + 尖刺 + 分层灌木叶丛，告别多面体球块） */
function buildThornyBramblePatch(THREE, tracker, H, pbr, { x, z, scale = 1.0, seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const vineMat = pbr.brambleVineMat;
  const thornMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2638, roughness: 0.65, metalness: 0.15 }));

  // 分层暗青黑紫植物灌丛（自然通透，零粗糙十二面体）
  let foliage = null;
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 1.75 * scale,
      height: 0.96 * scale,
      depth: 1.48 * scale,
      layers: 6,
      color: 0x26393b,
      swayAmp: 0.028,
      seed: 420 + seed * 19,
      withShadow: false,
    });
    g.add(foliage);
  }

  // 扭曲拱起的黑紫荆棘曲线蔓枝与合批锐刺
  const thornGeo = tracker.geo(new THREE.ConeGeometry(0.030 * scale, 0.16 * scale, 4));
  const thornInst = new THREE.InstancedMesh(thornGeo, thornMat, 42);
  const dummy = new THREE.Object3D();
  let tIdx = 0;

  for (let v = 0; v < 6; v++) {
    const ang = (v / 6) * Math.PI * 2 + seed * 0.72;
    const rad = (0.58 + (v % 3) * 0.20) * scale;
    const archH = (0.48 + (v % 2) * 0.26) * scale;
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.12 * scale, 0.02, Math.sin(ang) * 0.12 * scale),
      new THREE.Vector3(Math.cos(ang + 0.16) * rad * 0.52, archH, Math.sin(ang + 0.16) * rad * 0.52),
      new THREE.Vector3(Math.cos(ang - 0.12) * rad * 0.95, archH * 0.56, Math.sin(ang - 0.12) * rad * 0.95),
      new THREE.Vector3(Math.cos(ang) * rad * 1.18, 0.04, Math.sin(ang) * rad * 1.18),
    ]);
    const vine = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, cCurve, {
        tubularSegs: 14,
        radialSegs: 6,
        rStart: 0.042 * scale,
        rEnd: 0.016 * scale,
        capEnd: true,
      }),
      vineMat
    );
    vine.castShadow = true;
    g.add(vine);

    for (let k = 0; k < 7 && tIdx < 42; k++) {
      const pt = cCurve.getPointAt(0.15 + k * 0.11);
      dummy.position.copy(pt);
      dummy.rotation.set(k * 1.1, ang + k * 0.7, 0.85);
      dummy.updateMatrix();
      thornInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  thornInst.count = tIdx;
  thornInst.instanceMatrix.needsUpdate = true;
  g.add(thornInst);

  return { group: g, foliage };
}

/** 构建维斯特利亚公爵墓园哥特石龛主碑与展开石质羽翼的哀悼天使雕像（全倒角大理石 PBR） */
function buildGrandMonumentAndAngel(THREE, tracker, steleTex, pbr, urnGeo) {
  const g = new THREE.Group();
  const paleMarble = pbr.marbleMat;
  const darkStone = pbr.carvedDarkMat;
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex,
    normalMap: pbr.marbleMat.normalMap || null,
    roughness: 0.72,
    metalness: 0.04,
  }));

  // 三级倒角哥特祭台台阶
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      createChamferedBlockGeo(THREE, tracker, 5.3 - i * 0.68, 0.24, 3.35 - i * 0.44, 0.042),
      i === 0 ? darkStone : paleMarble
    );
    step.position.y = 0.12 + i * 0.24;
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  }

  // 主碑厚重倒角基座与线脚
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.22, 0.86, 1.42, 0.045), paleMarble);
  plinth.position.set(0, 1.15, -0.15);
  plinth.castShadow = true;
  const molding = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.52, 0.18, 1.62, 0.036), darkStone);
  molding.position.set(0, 1.62, -0.15);
  g.add(plinth, molding);

  // 高耸哥特尖拱倒角大理石主碑身（Shape + ExtrudeGeometry，告别直盒+四棱锥帽）
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.34, 0);
  bodyShape.lineTo(1.34, 0);
  bodyShape.lineTo(1.34, 3.45);
  bodyShape.quadraticCurveTo(1.30, 4.45, 0, 5.15);
  bodyShape.quadraticCurveTo(-1.30, 4.45, -1.34, 3.45);
  bodyShape.closePath();
  const bodyGeo = tracker.geo(new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  bodyGeo.translate(0, 1.70, -0.53);
  const body = new THREE.Mesh(bodyGeo, paleMarble);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 主碑前立面凸起哥特尖拱边框线脚
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-1.32, 0);
  frameShape.lineTo(-1.32, 3.45);
  frameShape.quadraticCurveTo(-1.28, 4.45, 0, 5.12);
  frameShape.quadraticCurveTo(1.28, 4.45, 1.32, 3.45);
  frameShape.lineTo(1.32, 0);
  frameShape.lineTo(1.16, 0);
  frameShape.lineTo(1.16, 3.42);
  frameShape.quadraticCurveTo(1.12, 4.30, 0, 4.92);
  frameShape.quadraticCurveTo(-1.12, 4.30, -1.16, 3.42);
  frameShape.lineTo(-1.16, 0);
  frameShape.closePath();
  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  frameGeo.translate(0, 1.70, 0.11);
  g.add(new THREE.Mesh(frameGeo, darkStone));

  const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.36, 3.52)), steleFaceMat);
  face.position.set(0, 3.55, 0.155);
  g.add(face);

  // 两侧车削大理石束柱与哥特小尖塔（Pinnacles + 雕花石瓮）
  const colProfile = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.17, 3.72),
    new THREE.Vector2(0.24, 3.92),
    new THREE.Vector2(0.26, 4.08),
  ];
  const sideColGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  [-1.56, 1.56].forEach((px) => {
    const col = new THREE.Mesh(sideColGeo, paleMarble);
    col.position.set(px, 1.66, -0.10);
    col.castShadow = true;
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.23, 1.05, 8)), paleMarble);
    spire.position.set(px, 6.26, -0.10);
    const finUrn = new THREE.Mesh(urnGeo, darkStone);
    finUrn.position.set(px, 6.72, -0.10);
    finUrn.scale.setScalar(0.38);
    g.add(col, spire, finUrn);
  });

  // 顶部倒角三叶哥特石十字尖饰
  const apexCross = buildBeveledGothicCross(THREE, tracker, paleMarble, { height: 0.96, armSpan: 0.62, thickness: 0.125 });
  apexCross.position.set(0, 6.80, -0.22);
  g.add(apexCross);

  // 立体哥特哀悼天使雕像（立于主碑前上方基座，垂首合十、双翼舒展）
  const angel = new THREE.Group();
  angel.position.set(0, 1.72, 0.42);
  g.add(angel);

  // 垂褶长袍（车削曲线衣褶轮廓）与胸肩
  const robeProfile = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.48, 0.28),
    new THREE.Vector2(0.36, 0.85),
    new THREE.Vector2(0.26, 1.48),
    new THREE.Vector2(0.28, 1.78),
    new THREE.Vector2(0.22, 2.22),
  ];
  const robe = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(robeProfile, 14)), paleMarble);
  robe.castShadow = true;
  const hood = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.25, 14, 12)), paleMarble);
  hood.position.set(0, 2.48, 0.04);
  hood.rotation.x = 0.28; // 哀悼垂首姿态
  const halo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.030, 8, 24)), darkStone);
  halo.position.set(0, 2.62, -0.12);
  halo.rotation.x = 0.18;
  angel.add(robe, hood, halo);

  // 胸前合十祷告双臂
  [-1, 1].forEach((side) => {
    const upper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 0.54, 8)), paleMarble);
    upper.position.set(side * 0.26, 1.92, 0.16);
    upper.rotation.set(0.75, 0, side * 0.36);
    const forearm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.07, 0.42, 8)), paleMarble);
    forearm.position.set(side * 0.1, 1.84, 0.36);
    forearm.rotation.set(-0.35, 0, -side * 0.58);
    angel.add(upper, forearm);
  });

  // 左右对称展开的 7 羽片雕刻石质哥特大羽翼（倒角弧形羽片）
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.22, 2.18, -0.12);
    for (let f = 0; f < 7; f++) {
      const len = 1.88 - f * 0.18;
      const w = 0.24 - f * 0.018;
      const feather = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, len, w, 0.09, 0.025), paleMarble);
      const a = 0.58 - f * 0.21;
      feather.position.set(side * (0.35 + len * 0.42), 0.38 - f * 0.23, -0.06 - f * 0.03);
      feather.rotation.set(0.08, -side * (0.24 + f * 0.03), side * a);
      feather.castShadow = true;
      wing.add(feather);
    }
    angel.add(wing);
  });

  return { group: g, angel };
}

/** 构建可振翅惊飞并回巢的立体 3D 寒鸦 */
function buildCrowActor(THREE, tracker, { perchX, perchY, perchZ, phase = 0 }) {
  const g = new THREE.Group();
  g.position.set(perchX, perchY, perchZ);

  const blackMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d111a, roughness: 0.55, metalness: 0.25 }));
  const wingMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x161c2b, roughness: 0.62, side: THREE.DoubleSide }));
  const eyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: phase % 2 === 0 ? 0xf87171 : 0xe2e8f0 }));

  const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 8, 8)), blackMat);
  body.scale.set(0.9, 0.85, 1.55);
  body.position.y = 0.14;
  const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.28, 4)), blackMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.12, -0.26);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, 0.16);
  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 8, 8)), blackMat);
  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.16, 5)), blackMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, -0.01, 0.13);
  const eyeL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), eyeMat);
  eyeL.position.set(-0.065, 0.025, 0.055);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  headGroup.add(head, beak, eyeL, eyeR);

  const wingGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.22));
  wingGeo.translate(0.23, 0, 0);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.06, 0.18, 0.02);
  const wingGeoL = tracker.geo(new THREE.PlaneGeometry(0.46, 0.22));
  wingGeoL.translate(-0.23, 0, 0);
  const wingL = new THREE.Mesh(wingGeoL, wingMat);
  wingL.position.set(-0.06, 0.18, 0.02);

  g.add(body, tail, headGroup, wingL, wingR);

  return {
    group: g,
    headGroup,
    wingL,
    wingR,
    perch: new THREE.Vector3(perchX, perchY, perchZ),
    phase,
    flightT: -1, // >=0 表示被静止日蚀惊起盘旋
    orbitRadius: 2.8 + (phase % 3) * 1.15,
    orbitHeight: 3.6 + (phase % 4) * 0.85,
  };
}

/** 构建雾中垂丝枯柳（曲线渐变苍老树干 + 树皮 PBR + 弧垂枝臂与低垂枝帘） */
function buildWeepingWillow(THREE, tracker, worldTex, pbr, { x, z, scale = 1.0, seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const barkMat = pbr.barkMat;
  const leafTex = worldTex?.foliageCluster?.('oak') || null;
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafTex,
    color: 0x5c777e,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.86,
    side: THREE.DoubleSide,
  }));

  const lean = (seed % 2 ? 1 : -1) * 0.34 * scale;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(lean * 0.45, 1.55 * scale, 0.08 * scale),
    new THREE.Vector3(lean, 3.25 * scale, -0.06 * scale),
    new THREE.Vector3(lean * 0.72, 4.35 * scale, 0.04 * scale),
  ]);
  const trunk = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, trunkCurve, {
      tubularSegs: 16,
      radialSegs: 9,
      rStart: 0.42 * scale,
      rEnd: 0.18 * scale,
      baseFlare: 0.18 * scale,
      fluteAmp: 0.10,
      fluteFreq: 5,
      capEnd: true,
    }),
    barkMat
  );
  trunk.castShadow = true;
  g.add(trunk);

  const crownTop = trunkCurve.getPointAt(0.95);
  const strands = [];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2 + seed;
    const armCurve = new THREE.CatmullRomCurve3([
      crownTop.clone().add(new THREE.Vector3(0, -0.25 * scale, 0)),
      crownTop.clone().add(new THREE.Vector3(Math.cos(a) * 1.05 * scale, 0.42 * scale, Math.sin(a) * 1.05 * scale)),
      crownTop.clone().add(new THREE.Vector3(Math.cos(a) * 2.05 * scale, -0.15 * scale, Math.sin(a) * 2.05 * scale)),
    ]);
    const arm = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, armCurve, {
        tubularSegs: 10,
        radialSegs: 6,
        rStart: 0.13 * scale,
        rEnd: 0.032 * scale,
        capEnd: true,
      }),
      barkMat
    );
    g.add(arm);

    for (let s = 0; s < 3; s++) {
      const len = (2.15 + (s % 2) * 0.75) * scale;
      const anchor = armCurve.getPointAt(0.48 + s * 0.24);
      const strand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56 * scale, len)), curtainMat);
      strand.position.set(anchor.x, anchor.y - len * 0.46, anchor.z);
      strand.rotation.y = a + s * 0.7;
      g.add(strand);
      strands.push({ mesh: strand, baseZ: strand.rotation.z, idx: b * 3 + s });
    }
  }
  return { group: g, strands };
}

/** 构建欧式哥特石灰岩墓园灯柱（倒角哥特石座 + 雕槽石柱 + 锻铁铅格灯笼室 + 尖顶石罩与小十字，彻底替换日式石灯笼） */
function buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, glassTex, {
  height = 1.84,
  color = 0xffe0a3,
  withLight = false,
  phase = 0,
} = {}) {
  const g = new THREE.Group();
  const s = Math.max(0.7, height / 1.84);

  // 1. 双层倒角哥特石基座
  const foot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.56 * s, 0.18 * s, 0.56 * s, 0.028 * s), pbr.carvedDarkMat);
  foot.position.y = 0.09 * s;
  foot.receiveShadow = true;
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.44 * s, 0.20 * s, 0.44 * s, 0.025 * s), pbr.carvedLimestoneMat);
  plinth.position.y = 0.27 * s;

  // 2. 倒角石灰岩柱身与四面阴槽饰板
  const shaftH = 0.82 * s;
  const shaft = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.28 * s, shaftH, 0.28 * s, 0.024 * s), pbr.carvedLimestoneMat);
  shaft.position.y = 0.37 * s + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const panelGeo = createChamferedBlockGeo(THREE, tracker, 0.14 * s, shaftH * 0.68, 0.03 * s, 0.008 * s);
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    const pMesh = new THREE.Mesh(panelGeo, pbr.carvedDarkMat);
    pMesh.position.set(Math.sin(a) * 0.14 * s, shaft.position.y, Math.cos(a) * 0.14 * s);
    pMesh.rotation.y = a;
    g.add(pMesh);
  }

  // 3. 雕花托盘檐口
  const neckY = 0.37 * s + shaftH;
  const neck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.38 * s, 0.10 * s, 0.38 * s, 0.02 * s), pbr.carvedDarkMat);
  neck.position.y = neckY + 0.05 * s;
  const corbel = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.46 * s, 0.09 * s, 0.46 * s, 0.022 * s), pbr.paleStoneMat);
  corbel.position.y = neckY + 0.14 * s;
  g.add(foot, plinth, shaft, neck, corbel);

  // 4. 锻铁铅格灯笼玻璃室（带柔和径向芯光纹理 + 内部摇曳烛焰）
  const chamberBaseY = neckY + 0.185 * s;
  const chamberH = 0.36 * s;
  const chamberW = 0.28 * s;

  const colObj = new THREE.Color(color);
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: glassTex,
    color: 0xffffff,
    emissive: colObj.clone(),
    emissiveMap: glassTex,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.06,
    transparent: true,
    opacity: 0.90,
  }));
  const glassPane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(chamberW, chamberH, chamberW)), glassMat);
  glassPane.position.y = chamberBaseY + chamberH * 0.5;
  g.add(glassPane);

  // 4 根锻铁立棱 + 上下铁艺压框
  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.014 * s, 0.016 * s, chamberH + 0.04 * s, 6));
  const halfC = chamberW * 0.51;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    const m = new THREE.Mesh(mullionGeo, pbr.ironMat);
    m.position.set(sx * halfC, chamberBaseY + chamberH * 0.5, sz * halfC);
    g.add(m);
  });
  const ironCollarGeo = createChamferedBlockGeo(THREE, tracker, chamberW + 0.06 * s, 0.036 * s, chamberW + 0.06 * s, 0.008 * s);
  const ironBot = new THREE.Mesh(ironCollarGeo, pbr.ironMat);
  ironBot.position.y = chamberBaseY + 0.015 * s;
  const ironTop = new THREE.Mesh(ironCollarGeo, pbr.ironMat);
  ironTop.position.y = chamberBaseY + chamberH - 0.01 * s;
  g.add(ironBot, ironTop);

  // 5. 欧式哥特四坡尖石顶罩 + 顶饰石十字
  const hoodBaseY = chamberBaseY + chamberH;
  const eaves = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.48 * s, 0.08 * s, 0.48 * s, 0.02 * s), pbr.carvedDarkMat);
  eaves.position.y = hoodBaseY + 0.04 * s;
  const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32 * s, 0.42 * s, 4)), pbr.carvedLimestoneMat);
  hood.rotation.y = Math.PI * 0.25;
  hood.position.y = hoodBaseY + 0.29 * s;
  hood.castShadow = true;
  const finial = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, {
    height: 0.20 * s,
    armSpan: 0.14 * s,
    thickness: 0.036 * s,
  });
  finial.position.y = hoodBaseY + 0.48 * s;
  g.add(eaves, hood, finial);

  // 柔和发光光晕精灵与可选点光
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: colObj.clone(),
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, chamberBaseY + chamberH * 0.5, 0);
  halo.scale.set(1.45 * s, 1.45 * s, 1);
  g.add(halo);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight(color, 1.45, 9.5, 1.8);
    light.position.set(0, chamberBaseY + chamberH * 0.55, 0.24 * s);
    g.add(light);
  }

  return {
    group: g,
    update(elapsed, env) {
      const e = env || {};
      const night = e.nightFactor || 0;
      const dusk = e.duskFactor || 0;
      const fog = e.fogDensity || 0;
      const lvl = 0.40 + night * 0.72 + dusk * 0.48 + fog * 0.20;
      const flick = 0.93 + 0.07 * Math.sin(elapsed * 5.6 + phase);
      glassMat.emissiveIntensity = Math.min(1.22, lvl * 0.88 * flick);
      haloMat.opacity = Math.min(0.46, lvl * 0.32 * flick);
      if (light) light.intensity = lvl * 1.35 * flick;
    },
  };
}

/** 构建倾倒的 6 棱铜艺手提灯（车削油壶底 + 6 棱铜柱 + 烟熏玻璃室 + 残蜡 + 铜顶罩 + 锻铁提环） */
function buildDetailedDroppedLantern(THREE, tracker, copperMat, ironMat, glassTex) {
  const g = new THREE.Group();

  // 车削古铜底座油壶
  const baseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.036),
    new THREE.Vector2(0.090, 0.068),
    new THREE.Vector2(0.104, 0.088),
    new THREE.Vector2(0.084, 0.102),
  ], 12));
  const base = new THREE.Mesh(baseGeo, copperMat);
  base.castShadow = true;

  // 略带烟熏水雾的六角玻璃罩 + 内部熄灭短蜡烛
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0x8f9ba8,
    emissive: new THREE.Color(0x523418),
    emissiveIntensity: 0.18,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.55,
    transparent: true,
    opacity: 0.72,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.074, 0.21, 6)), glassMat);
  glass.position.y = 0.205;

  const stubMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 0.72 }));
  const candleStub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.085, 8)), stubMat);
  candleStub.position.y = 0.145;
  const wick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.025, 5)), ironMat);
  wick.position.y = 0.196;

  // 6 根古铜角棱与上下六角压环
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.225, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, copperMat);
    rib.position.set(Math.cos(a) * 0.086, 0.205, Math.sin(a) * 0.086);
    g.add(rib);
  }
  const galleryGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.011, 6, 6));
  const botRing = new THREE.Mesh(galleryGeo, copperMat);
  botRing.rotation.x = Math.PI * 0.5;
  botRing.position.y = 0.105;
  const topRing = new THREE.Mesh(galleryGeo, copperMat);
  topRing.rotation.x = Math.PI * 0.5;
  topRing.position.y = 0.312;

  // 阶梯弧面铜帽与排烟顶盖 + 弧形锻铁提环
  const hoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.102, 0.042),
    new THREE.Vector2(0.056, 0.095),
    new THREE.Vector2(0.036, 0.128),
    new THREE.Vector2(0.048, 0.142),
    new THREE.Vector2(0.003, 0.160),
  ], 10));
  const hood = new THREE.Mesh(hoodGeo, copperMat);
  hood.position.y = 0.310;
  hood.castShadow = true;

  const bail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.009, 6, 16, Math.PI)), ironMat);
  bail.position.y = 0.36;
  bail.rotation.x = 0.42;

  g.add(base, glass, candleStub, wick, botRing, topRing, hood, bail);
  return g;
}

/* ============================================================================
 * 场景主构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  /** 安全克隆共享贴图以自定义 repeat，绝不修改或误销毁共享纹理 */
  const cloneTex = (tex, rx = 1, ry = 1) => {
    if (!tex) return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  };

  // ==========================================================================
  // Pass 1 · 精制：全石铁 PBR 材质库、三层景深地形、西林引水渠、拱桥与墓园地坪
  // ==========================================================================
  const foliageSwayers = [];
  const mausoleumEmbers = [];

  const cobblePair = worldTex?.wetCobble?.() || null;
  const cobbleMap = cloneTex(cobblePair?.map, 10, 4);
  const cobbleRough = cloneTex(cobblePair?.roughnessMap, 10, 4);
  const stoneWallDark = cloneTex(worldTex?.stoneWall?.('dark'), 6, 2);
  const stoneWallPale = cloneTex(worldTex?.stoneWall?.('porcelain'), 3, 2);
  const courtyardMap = cloneTex(texLib?.courtyardStone?.map, 8, 3);
  const courtyardNorm = cloneTex(texLib?.courtyardStone?.normalMap, 8, 3);
  const barkMapTex = cloneTex(texLib?.darkBark?.map, 1, 2);
  const barkNormTex = cloneTex(texLib?.darkBark?.normalMap, 1, 2);
  const barkRoughTex = cloneTex(texLib?.darkBark?.roughnessMap, 1, 2);

  // 安全可选链提取共享 PBR 通道（未克隆引用严禁入 tracker.tex）
  const ashlarPbr = worldTex?.pbrMaps?.('ashlar') || null;
  const cobblePbr = worldTex?.pbrMaps?.('cobble') || null;
  const ironPbr = worldTex?.pbrMaps?.('iron') || null;
  const marblePbr = worldTex?.pbrMaps?.('marble') || null;
  const plasterPbr = worldTex?.pbrMaps?.('plaster') || null;
  const walnutPbr = worldTex?.pbrMaps?.('walnut') || null;

  const resolveCarvedStoneSuite = (raw, fallbackPbr, rx = 1.5, ry = 1.5) => {
    const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
    const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || fallbackPbr?.normalMap || null;
    const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || fallbackPbr?.roughnessMap || null;
    return {
      map: diffuseRaw ? cloneTex(diffuseRaw, rx, ry) : null,
      normalMap: normRaw ? cloneTex(normRaw, rx, ry) : null,
      roughnessMap: roughRaw ? cloneTex(roughRaw, rx, ry) : null,
    };
  };
  const carvedMarbleSuite = resolveCarvedStoneSuite(worldTex?.carvedMarble?.(), marblePbr, 1.5, 1.5);
  const carvedLimestoneSuite = resolveCarvedStoneSuite(worldTex?.carvedLimestone?.(), plasterPbr || marblePbr, 1.5, 1.5);

  const wetGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262e39,
    map: courtyardMap || cobbleMap || null,
    normalMap: courtyardNorm || cobblePbr?.normalMap || null,
    roughnessMap: cobblePbr?.roughnessMap || null,
    roughness: 0.88,
    metalness: 0.05,
  }));
  const pathStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627086,
    map: cobbleMap || null,
    normalMap: cobblePbr?.normalMap || null,
    roughnessMap: cobbleRough || cobblePbr?.roughnessMap || null,
    roughness: 0.66,
    metalness: 0.08,
  }));
  const canalWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b586d,
    map: stoneWallDark || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.032,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c28,
    normalMap: ironPbr?.normalMap || null,
    bumpMap: ironPbr?.bumpMap || null,
    bumpScale: 0.022,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.36,
    metalness: 0.88,
  }));
  const ironHighlightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    normalMap: ironPbr?.normalMap || null,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.30,
    metalness: 0.90,
  }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    map: stoneWallPale || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.028,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.78,
    metalness: 0.06,
  }));
  const carvedLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa0acbE,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.76,
    metalness: 0.05,
  }));
  const carvedDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x56647a,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.82,
    metalness: 0.06,
  }));
  const tombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbec9da,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.74,
    metalness: 0.05,
  }));
  const oldTombMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e8a9c,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.84,
    metalness: 0.06,
  }));
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8dfe9,
    map: carvedMarbleSuite.map || texLib?.marble?.map || null,
    normalMap: carvedMarbleSuite.normalMap || texLib?.marble?.normalMap || marblePbr?.normalMap || null,
    roughnessMap: carvedMarbleSuite.roughnessMap || texLib?.marble?.roughnessMap || marblePbr?.roughnessMap || null,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkMapTex ? 0x52484d : 0x26242b,
    map: barkMapTex || null,
    normalMap: barkNormTex || walnutPbr?.normalMap || null,
    bumpMap: !barkNormTex ? (walnutPbr?.bumpMap || null) : null,
    bumpScale: 0.03,
    roughnessMap: barkRoughTex || walnutPbr?.roughnessMap || null,
    roughness: 0.92,
    metalness: 0.03,
  }));
  const brambleVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x231a29,
    normalMap: barkNormTex || walnutPbr?.normalMap || null,
    roughness: 0.84,
    metalness: 0.06,
  }));
  const cryptVoidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x060912,
    roughness: 0.98,
    metalness: 0.02,
  }));

  const pbr = {
    stoneMat: weatheredStoneMat,
    darkStoneMat: canalWallMat,
    carvedLimestoneMat,
    carvedDarkMat: carvedDarkStoneMat,
    paleStoneMat: marbleMat,
    tombPaleMat: tombStoneMat,
    tombAgedMat: oldTombMat,
    marbleMat,
    ironMat,
    ironHighlightMat,
    barkMat,
    brambleVineMat,
    cryptVoidMat,
  };

  // 共用精雕石瓮、鸢尾花矛头、S 卷草花饰几何与提灯铅格柔光贴图
  const sharedUrnGeo = createStoneUrnGeo(THREE, tracker, 0.92);
  const sharedSpearGeo = createFleurSpearGeo(THREE, tracker);
  const sharedScrollGeo = createIronScrollworkGeo(THREE, tracker, 0.44, 0.34);
  const warmGlassTex = createLanternGlassTexture(THREE, tracker, { warm: true });
  const coolGlassTex = createLanternGlassTexture(THREE, tracker, { warm: false });

  // 左岸（x: -30..-11.2）与右岸墓园区（x: -4.8..30）分离地面，中间留出真实下沉引水渠槽
  const leftGround = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20, 1.4, 34)), wetGroundMat);
  leftGround.position.set(-21.2, -0.7, -4.0);
  leftGround.receiveShadow = true;
  const rightGround = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36, 1.4, 34)), wetGroundMat);
  rightGround.position.set(13.2, -0.7, -4.0);
  rightGround.receiveShadow = true;
  const canalBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.4, 36)), canalWallMat);
  canalBed.position.set(-8.0, -1.25, -4.0);
  group.add(leftGround, rightGround, canalBed);

  // 北缘起伏青苔土坡护堤（z: -11.6..-20.8，彻底消灭 z=-21 刀切平直地平线！）
  const embankmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x203036,
    map: courtyardMap || null,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const buildRollingEmbankment = (xCenter, width, seed) => {
    const eGeo = tracker.geo(new THREE.PlaneGeometry(width, 9.6, 28, 10));
    eGeo.rotateX(-Math.PI * 0.5);
    const pos = eGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i); // +4.8 (near z=-11.6) to -4.8 (far z=-21.2)
      const backT = THREE.MathUtils.clamp((4.8 - lz) / 9.6, 0, 1);
      const sideT = 1.0 - Math.pow(Math.abs(lx) / (width * 0.5), 4.0);
      const undul = 0.65 + 0.35 * Math.sin((lx + xCenter) * 0.24 + seed) + 0.22 * Math.cos((lx + xCenter) * 0.55 - lz * 0.35 + seed * 1.7);
      const rise = Math.sin(backT * Math.PI * 0.88) * (1.25 + 0.55 * undul) * Math.max(0.15, sideT);
      pos.setY(i, -0.18 + rise);
    }
    pos.needsUpdate = true;
    eGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(eGeo, embankmentMat);
    mesh.position.set(xCenter, 0, -16.2);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  buildRollingEmbankment(-21.2, 19.6, 1.3);
  buildRollingEmbankment(13.2, 35.4, 3.7);

  // 贯穿左右的主步道青石板（左段与右段，中间与拱桥衔接）
  const leftRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.5, 4.4)), pathStoneMat);
  leftRoad.rotation.x = -Math.PI * 0.5;
  leftRoad.position.set(-16.2, 0.015, 0.4);
  leftRoad.receiveShadow = true;
  const rightRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(24.8, 4.4)), pathStoneMat);
  rightRoad.rotation.x = -Math.PI * 0.5;
  rightRoad.position.set(7.4, 0.015, 0.4);
  rightRoad.receiveShadow = true;
  group.add(leftRoad, rightRoad);

  // 案发现场潮湿深色泥径贴花
  const mudTex = createMudTrailTexture(THREE, tracker);
  const mudPatch = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(5.8, 3.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: mudTex, transparent: true, roughness: 0.42, depthWrite: false }))
  );
  mudPatch.rotation.x = -Math.PI * 0.5;
  mudPatch.position.set(-12.6, 0.025, 0.55);
  group.add(mudPatch);

  // 西林引水渠：厚重 PBR 条石渠壁、倒角双坡压顶石与斜坡收束砌石扶壁（紧贴渠壁承托压顶，绝不生硬外凸）
  const canalCopingGeo = createSaddleCopingGeo(THREE, tracker, 0.90, 0.24, 34, 0.032);
  const buttressShape = new THREE.Shape();
  buttressShape.moveTo(-0.26, -1.10);
  buttressShape.lineTo(0.18, -1.10);
  buttressShape.lineTo(0.06, 0.14);
  buttressShape.lineTo(-0.26, 0.14);
  buttressShape.closePath();
  const canalButtressGeo = tracker.geo(new THREE.ExtrudeGeometry(buttressShape, {
    depth: 0.40,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  canalButtressGeo.translate(0, 0, -0.20);
  canalButtressGeo.computeVertexNormals();

  [-11.35, -4.65].forEach((wx) => {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.55, 34)), canalWallMat);
    wall.position.set(wx, -0.58, -4.0);
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(canalCopingGeo, weatheredStoneMat);
    coping.position.set(wx, 0.16, -4.0);
    coping.receiveShadow = true;
    group.add(wall, coping);

    const isWest = wx < -8;
    for (let z = -10.8; z <= 6.2; z += 3.2) {
      if (Math.abs(z - 0.2) < 2.3) continue;
      // 避开东壁内嵌水位标尺位置（z ≈ -3.55）
      if (!isWest && Math.abs(z - (-3.55)) < 1.35) continue;
      const buttress = new THREE.Mesh(canalButtressGeo, canalWallMat);
      buttress.position.set(wx + (isWest ? 0.34 : -0.34), 0, z);
      if (!isWest) buttress.rotation.y = Math.PI;
      buttress.receiveShadow = true;
      group.add(buttress);
    }
  });

  // 上游单券欧式风化石拱引水涵洞（统一弧券 + 13 块放射楔形拱石 + 雕花拱心石 + 深凹筒形暗拱洞 + 贴合铁栅）
  const culvertGroup = new THREE.Group();
  culvertGroup.position.set(-8.0, 0, -12.6);

  const archR = 2.52;
  const spandrelH = 2.96;
  const spandrelHalfW = 4.25;
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-spandrelHalfW, -0.95);
  spandrelShape.lineTo(-archR, -0.95);
  spandrelShape.lineTo(-archR, 0.0);
  spandrelShape.absarc(0, 0, archR, Math.PI, 0, true);
  spandrelShape.lineTo(archR, -0.95);
  spandrelShape.lineTo(spandrelHalfW, -0.95);
  spandrelShape.lineTo(spandrelHalfW, spandrelH);
  spandrelShape.lineTo(-spandrelHalfW, spandrelH);
  spandrelShape.closePath();

  const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 1.90,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 2,
    curveSegments: 28,
  }));
  spandrelGeo.translate(0, 0, -0.95);
  spandrelGeo.computeVertexNormals();
  const spandrelWall = new THREE.Mesh(spandrelGeo, canalWallMat);
  spandrelWall.castShadow = true;
  spandrelWall.receiveShadow = true;
  culvertGroup.add(spandrelWall);

  // 13 块阶梯风化放射拱券楔石（Voussoirs）+ 中央突出梯形拱心石（Keystone）
  const voussoirCount = 13;
  const voussoirGeo = createChamferedBlockGeo(THREE, tracker, 0.44, 0.42, 0.42, 0.028);
  for (let vi = 0; vi < voussoirCount; vi++) {
    const t = (vi + 0.5) / voussoirCount;
    const ang = Math.PI - t * Math.PI;
    const isKeystone = vi === Math.floor(voussoirCount / 2);
    const vRad = archR + (isKeystone ? 0.24 : 0.19);
    const vMat = isKeystone ? marbleMat : (vi % 2 === 0 ? carvedLimestoneMat : weatheredStoneMat);
    const vMesh = new THREE.Mesh(
      isKeystone ? createChamferedBlockGeo(THREE, tracker, 0.54, 0.62, 0.52, 0.032) : voussoirGeo,
      vMat
    );
    vMesh.position.set(Math.cos(ang) * vRad, Math.sin(ang) * vRad, 0.90);
    vMesh.rotation.z = ang - Math.PI * 0.5;
    vMesh.castShadow = true;
    culvertGroup.add(vMesh);
  }

  // 真实深凹筒形拱腹（Barrel Vault）与暗邃水道背板
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(archR - 0.02, archR - 0.02, 3.8, 24, 1, true, -Math.PI * 0.5, Math.PI));
  vaultGeo.rotateX(-Math.PI * 0.5);
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x101824,
    roughness: 0.95,
    metalness: 0.04,
    side: THREE.BackSide,
  }));
  const vaultMesh = new THREE.Mesh(vaultGeo, vaultMat);
  vaultMesh.position.set(0, 0, -0.95);
  culvertGroup.add(vaultMesh);

  const tunnelBack = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(archR * 2.15, archR + 1.15)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x04070f }))
  );
  tunnelBack.position.set(0, 0.82, -2.72);
  culvertGroup.add(tunnelBack);

  // 退入拱券内侧的锻铁水闸栅条（按半圆拱精确裁切高度，绝不穿石而出）
  for (let bx = -2.0; bx <= 2.01; bx += 0.5) {
    const topY = Math.sqrt(Math.max(0.08, (archR - 0.06) * (archR - 0.06) - bx * bx));
    const botY = -0.68;
    const hBar = Math.max(0.4, topY - botY);
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, hBar, 6)), ironMat);
    bar.position.set(bx, botY + hBar * 0.5, 0.42);
    culvertGroup.add(bar);
  }
  [0.52, 1.32].forEach((hy) => {
    const spanW = Math.sqrt(Math.max(0.1, (archR - 0.08) * (archR - 0.08) - hy * hy)) * 2;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.065, 0.065)), ironMat);
    crossBar.position.set(0, hy, 0.42);
    culvertGroup.add(crossBar);
  });

  // 涵洞顶风化石砌女儿墙与双坡压顶石 + 左右收束阶梯翼墩（柔和融入背景古高架引水渠）
  const culvertNeck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 8.72, 0.16, 2.12, 0.03), carvedDarkStoneMat);
  culvertNeck.position.set(0, spandrelH + 0.06, 0);
  const culvertCoping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 1.18, 0.24, 8.84, 0.028), weatheredStoneMat);
  culvertCoping.rotation.y = Math.PI * 0.5;
  culvertCoping.position.set(0, spandrelH + 0.13, 0);
  culvertGroup.add(culvertNeck, culvertCoping);

  [-3.85, 3.85].forEach((wx) => {
    const wingPier = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.88, 2.75, 1.42, 0.04), weatheredStoneMat);
    wingPier.position.set(wx, 1.18, 0.42);
    const wingCap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.02, 0.16, 1.56, 0.03), carvedDarkStoneMat);
    wingCap.position.set(wx, 2.60, 0.42);
    culvertGroup.add(wingPier, wingCap);
  });
  group.add(culvertGroup);

  // 引水渠静谧月夜水面（深邃冷靛倒影 + 柔羽化顺流水纹，零白色矩形泡沫条）
  const water = createMoonlitCanalWater(THREE, tracker, { width: 6.3, depth: 33.5 });
  water.mesh.position.set(-8.0, -0.58, -4.0);
  group.add(water.mesh);

  // 跨渠青石拱桥（H.createArchedBridge 自带 17 块精雕石拱券与古典石栏 + 雕刻倒角桥头墩与修长古典花瓮）
  const bridge = H.createArchedBridge(tracker, { length: 7.4, width: 3.2, archHeight: 0.92, style: 'stone' });
  bridge.position.set(-8.0, -0.02, 0.2);
  group.add(bridge);

  [[-11.55, -1.3], [-11.55, 1.7], [-4.45, -1.3], [-4.45, 1.7]].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.52, 1.08, 0.52, 0.032), carvedLimestoneMat);
    pier.position.set(px, 0.54, pz);
    const cap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.64, 0.12, 0.64, 0.024), carvedDarkStoneMat);
    cap.position.set(px, 1.12, pz);
    const finial = new THREE.Mesh(sharedUrnGeo, marbleMat);
    finial.position.set(px, 1.17, pz);
    finial.scale.setScalar(0.58);
    group.add(pier, cap, finial);
  });

  // ==========================================================================
  // Pass 2 · 再精细化：3 处哥特入口、锻铁卷草围栏大门、石雕家族灵堂、精雕群碑与寒鸦
  // ==========================================================================

  // 出口 1 实体（town · 左侧利维莫尔镇旧界碑雕刻石墩 + 鹅颈卷草锻铁悬灯与六棱铅框提灯）
  const townGate = new THREE.Group();
  townGate.position.set(-19.1, 0, -1.35);
  const boundTex = createBoundaryMarkerTexture(THREE, tracker);
  const boundFoot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.14, 0.28, 1.04, 0.04), carvedDarkStoneMat);
  boundFoot.position.y = 0.14;
  const boundPillar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.90, 2.38, 0.80, 0.042), carvedLimestoneMat);
  boundPillar.position.y = 1.44;
  boundPillar.castShadow = true;
  const boundFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.76, 1.55)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: boundTex, roughness: 0.72 }))
  );
  boundFace.position.set(0, 1.42, 0.415);
  const boundCornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.08, 0.18, 0.98, 0.035), carvedDarkStoneMat);
  boundCornice.position.y = 2.68;
  const boundUrn = new THREE.Mesh(sharedUrnGeo, marbleMat);
  boundUrn.position.y = 2.76;
  boundUrn.scale.setScalar(0.74);

  // 锻铁壁板 + 优雅鹅颈弧形悬臂 + 下部 S 卷草斜撑（告别僵硬方棒）
  const townMountPlate = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.06, 0.56, 0.16, 0.012), ironMat);
  townMountPlate.position.set(0.45, 2.28, 0);
  const townBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 2.34, 0),
    new THREE.Vector3(0.68, 2.54, 0),
    new THREE.Vector3(0.92, 2.60, 0),
    new THREE.Vector3(1.04, 2.48, 0),
    new THREE.Vector3(0.98, 2.38, 0),
  ]);
  const townArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(townBracketCurve, 18, 0.024, 8, false)), ironMat);
  const townStrutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 2.04, 0),
    new THREE.Vector3(0.64, 2.12, 0),
    new THREE.Vector3(0.76, 2.34, 0),
    new THREE.Vector3(0.86, 2.54, 0),
  ]);
  const townStrut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(townStrutCurve, 14, 0.016, 6, false)), ironMat);
  const townScroll = new THREE.Mesh(sharedScrollGeo, ironMat);
  townScroll.position.set(0.64, 2.26, 0);
  townScroll.scale.set(0.72, 0.68, 1);

  // 精雕六棱锻铁悬灯（吊环 + 6 根铁角棱 + 上下压环 + 柔和暖琥珀径向芯光玻璃 + 阶梯顶帽）
  const townLanternHead = new THREE.Group();
  townLanternHead.position.set(0.98, 2.08, 0);
  const townHangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 12)), ironMat);
  townHangRing.position.y = 0.28;
  const townCradle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.24),
    new THREE.Vector2(0.055, -0.21),
    new THREE.Vector2(0.118, -0.16),
    new THREE.Vector2(0.105, -0.14),
  ], 6)), ironMat);
  const townBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmGlassTex,
    color: 0xffffff,
    emissive: new THREE.Color(0xf4aa42),
    emissiveMap: warmGlassTex,
    emissiveIntensity: 1.05,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  }));
  const townLanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.148, 0.102, 0.34, 6)), townBulbMat);
  townLanternGlass.position.y = 0.03;
  const townRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.36, 5));
  for (let ri = 0; ri < 6; ri++) {
    const a = (ri / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(townRibGeo, ironMat);
    rib.position.set(Math.sin(a) * 0.128, 0.03, Math.cos(a) * 0.128);
    rib.rotation.z = -Math.sin(a) * 0.13;
    rib.rotation.x = Math.cos(a) * 0.13;
    townLanternHead.add(rib);
  }
  const townTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.150, 0.013, 6, 6)), ironMat);
  townTopRim.rotation.x = Math.PI * 0.5;
  townTopRim.position.y = 0.195;
  const townLanternCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.16, 0.06),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.025, 0.20),
    new THREE.Vector2(0.003, 0.24),
  ], 6)), ironMat);
  townLanternCap.position.y = 0.19;
  townLanternHead.add(townHangRing, townCradle, townLanternGlass, townTopRim, townLanternCap);

  const townLight = new THREE.PointLight(0xf6b952, 2.2, 12, 1.65);
  townLight.position.set(0.98, 2.05, 0.3);
  const townHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xf6b952, transparent: true, opacity: 0.44, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const townHalo = new THREE.Sprite(townHaloMat);
  townHalo.position.set(0.98, 2.11, 0);
  townHalo.scale.set(1.85, 1.85, 1);
  townGate.add(boundFoot, boundPillar, boundFace, boundCornice, boundUrn, townMountPlate, townArm, townStrut, townScroll, townLanternHead, townLight, townHalo);
  group.add(townGate);

  // 出口 2 实体（manor_escape_night · 中景后方松林夹道雕刻石墩与哥特卷草锻铁小边门）
  const sideGate = new THREE.Group();
  sideGate.position.set(-0.6, 0, -2.95);
  [-1.38, 1.38].forEach((px, idx) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.58,
      height: 3.18,
      finial: idx === 0 ? 'urn' : 'urn',
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(px, 0, 0);
    sideGate.add(pier);
  });
  // 锻铁双弧门楣与中央卷草十字冠饰
  const sideArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.062, 8, 26, Math.PI)), ironMat);
  sideArchOuter.position.set(0, 3.16, 0);
  const sideArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.036, 8, 24, Math.PI)), ironHighlightMat);
  sideArchInner.position.set(0, 3.16, 0);
  const sideOverScrollL = new THREE.Mesh(sharedScrollGeo, ironMat);
  sideOverScrollL.position.set(-0.65, 4.24, 0);
  sideOverScrollL.rotation.z = 0.42;
  const sideOverScrollR = new THREE.Mesh(sharedScrollGeo, ironMat);
  sideOverScrollR.position.set(0.65, 4.24, 0);
  sideOverScrollR.rotation.z = -0.42;
  const sideArchCross = buildBeveledGothicCross(THREE, tracker, ironHighlightMat, { height: 0.46, armSpan: 0.30, thickness: 0.052 });
  sideArchCross.position.set(0, 4.54, 0);
  sideGate.add(sideArchOuter, sideArchInner, sideOverScrollL, sideOverScrollR, sideArchCross);

  // 两扇微敞的精细卷草锻铁门扉（向右后与左后半开，引导视线通往雪松后径）
  [-1, 1].forEach((dir) => {
    const leaf = buildWroughtIronGateLeaf(THREE, tracker, pbr, {
      width: 1.06,
      minHeight: 2.15,
      maxHeight: 2.52,
      axis: 'x',
      dir: -dir,
      spearGeo: sharedSpearGeo,
      scrollGeo: sharedScrollGeo,
    });
    leaf.position.set(dir * 1.08, 0, 0);
    leaf.rotation.y = dir * 0.72;
    sideGate.add(leaf);
  });

  // 后方雪松林夹道霜径与欧式哥特石灰岩引路灯柱（替换日式石灯笼）
  const escapeTrail = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.5, 11.5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x52657c, roughness: 0.88 }))
  );
  escapeTrail.rotation.x = -Math.PI * 0.5;
  escapeTrail.position.set(0, 0.02, -5.8);
  const escapeLamp = buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, coolGlassTex, {
    height: 1.56,
    color: 0x93c5fd,
    withLight: false,
    phase: 0.4,
  });
  escapeLamp.group.position.set(1.48, 0, -4.4);
  sideGate.add(escapeTrail, escapeLamp.group);
  group.add(sideGate);

  // 出口 3 实体（road · 右侧雾锁哥特石拱牌门，倒角石墩 + 顶饰石十字 + 卷草悬灯）
  const roadGate = new THREE.Group();
  roadGate.position.set(19.25, 0, 0.4);
  roadGate.rotation.y = Math.PI * 0.5;
  [-1.95, 1.95].forEach((px, idx) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.92,
      height: 4.18,
      finial: 'urn',
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(px, 0, 0);
    roadGate.add(pier);
    if (H && typeof H.createLayeredFoliageCluster === 'function') {
      const iv = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.78,
        height: 2.25,
        depth: 0.35,
        layers: 4,
        color: 0x2c4b42,
        swayAmp: 0.036,
        seed: 551 + idx * 17,
        withShadow: false,
      });
      iv.position.set(px * 0.84, 3.95, 0.48);
      roadGate.add(iv);
      foliageSwayers.push(iv);
    }
  });
  const roadArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.34, 10, 26, Math.PI)), carvedLimestoneMat);
  roadArch.position.set(0, 3.85, 0);
  const roadLintel = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 5.2, 0.48, 0.92, 0.048), carvedDarkStoneMat);
  roadLintel.position.set(0, 5.75, 0);
  const roadCrest = buildBeveledGothicCross(THREE, tracker, marbleMat, { height: 0.76, armSpan: 0.48, thickness: 0.11 });
  roadCrest.position.set(0, 5.96, 0.04);
  const roadChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6)), ironMat);
  roadChain.position.set(0, 5.18, 0);
  const roadBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: coolGlassTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x8fa8f8),
    emissiveMap: coolGlassTex,
    emissiveIntensity: 1.05,
    roughness: 0.22,
    transparent: true,
    opacity: 0.92,
  }));
  const roadGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 6)), roadBulbMat);
  roadGlass.position.set(0, 4.68, 0);
  const roadCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.2, 6)), ironMat);
  roadCap.position.set(0, 4.94, 0);
  const roadHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0x9db4fc, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const roadHalo = new THREE.Sprite(roadHaloMat);
  roadHalo.position.set(0, 4.68, 0);
  roadHalo.scale.set(2.0, 2.0, 1);
  const roadLight = new THREE.PointLight(0xa5b4fc, 2.0, 11, 1.7);
  roadLight.position.set(0, 4.9, 0.4);
  roadGate.add(roadArch, roadLintel, roadCrest, roadChain, roadGlass, roadCap, roadHalo, roadLight);
  group.add(roadGate);

  // 前景自然风化哑光青苔石块（roughness: 0.95 零镜面反光，多形态雕刻自然棱角与顶苔，彻底告别油亮黑冰壶饼）
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0dad8,
    vertexColors: true,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.036,
    roughness: 0.95,
    metalness: 0.0,
  }));
  const fgRockGeos = [
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.40, seed: 13 }),
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.38, seed: 29 }),
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.42, seed: 47 }),
  ];
  [
    [-16.2, 3.85, 0.92, 1.18, 0.72, 0.94],
    [-12.1, 4.10, 0.78, 1.10, 0.80, 0.88],
    [-3.8, 4.05, 0.84, 1.22, 0.74, 0.92],
    [0.8, 4.20, 0.72, 1.08, 0.78, 0.90],
    [8.8, 4.35, 0.88, 1.26, 0.70, 0.96],
    [16.6, 4.15, 0.82, 1.14, 0.76, 0.86],
  ].forEach(([rx, rz, rs, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(fgRockGeos[i % fgRockGeos.length], mossRockMat);
    rock.position.set(rx, 0.09 * rs, rz);
    rock.scale.set(sx * rs, sy * rs, sz * rs);
    rock.rotation.set(((i % 3) - 1) * 0.08, i * 1.17, (((i + 1) % 3) - 1) * 0.06);
    rock.receiveShadow = true;
    group.add(rock);
  });

  // 案发现场细节：带刺暗绿黑紫荆棘丛（5 簇精确原坐标）与倾倒 6 棱铜艺手提灯
  [
    { x: -13.6, z: -1.45, scale: 1.25, seed: 1 },
    { x: -15.4, z: -2.25, scale: 1.12, seed: 2 },
    { x: -12.4, z: -2.65, scale: 0.95, seed: 3 },
    { x: -16.8, z: -1.1, scale: 0.92, seed: 4 },
    { x: -14.8, z: 2.85, scale: 0.85, seed: 5 },
  ].forEach((b) => {
    const br = buildThornyBramblePatch(THREE, tracker, H, pbr, b);
    group.add(br.group);
    if (br.foliage) foliageSwayers.push(br.foliage);
  });

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x855e40,
    normalMap: ironPbr?.normalMap || null,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.44,
    metalness: 0.76,
  }));
  const droppedLantern = buildDetailedDroppedLantern(THREE, tracker, copperMat, ironMat, warmGlassTex);
  droppedLantern.position.set(-12.8, 0.11, -0.45);
  droppedLantern.rotation.set(0.18, 0.72, 1.42);
  group.add(droppedLantern);

  // 右半区 · 公爵墓园倒角压顶石墙 + 精致鸢尾花矛头卷草锻铁围栏（全石铁挂 PBR）
  const spearBarGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.027, 1.88, 6));
  const barEntries = [];
  const scrollEntries = [];

  const addFenceSegment = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const rotY = Math.atan2(x1 - x0, z1 - z0);

    // 阶梯石墙基脚 + 砌石墙体 + 双坡倒角压顶石
    const baseFoot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.46, 0.16, len, 0.025), canalWallMat);
    baseFoot.position.set(cx, 0.08, cz);
    baseFoot.rotation.y = rotY;
    baseFoot.receiveShadow = true;

    const baseWall = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.34, 0.40, len, 0.028), canalWallMat);
    baseWall.position.set(cx, 0.32, cz);
    baseWall.rotation.y = rotY;
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;

    const stoneCoping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 0.46, 0.18, len, 0.024), weatheredStoneMat);
    stoneCoping.position.set(cx, 0.50, cz);
    stoneCoping.rotation.y = rotY;
    stoneCoping.castShadow = true;

    // 锻铁顶栏双横梁（夹嵌卷草花饰带）、中横梁与底栏
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.065, len)), ironMat);
    topRail.position.set(cx, 2.22, cz);
    topRail.rotation.y = rotY;
    const friezeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.052, len)), ironMat);
    friezeRail.position.set(cx, 1.84, cz);
    friezeRail.rotation.y = rotY;
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.05, len)), ironMat);
    midRail.position.set(cx, 0.96, cz);
    midRail.rotation.y = rotY;
    group.add(baseFoot, baseWall, stoneCoping, topRail, friezeRail, midRail);

    const steps = Math.max(2, Math.floor(len / 0.26));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      barEntries.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, rotY });
    }
    // 顶部花饰带精雕对生 S 卷草铁艺（InstancedMesh 合批）
    const scrollCount = Math.max(1, Math.floor(len / 0.56));
    for (let r = 0; r < scrollCount; r++) {
      const t = (r + 0.5) / scrollCount;
      scrollEntries.push({
        x: x0 + (x1 - x0) * t,
        y: 2.03,
        z: z0 + (z1 - z0) * t,
        rotY: rotY + Math.PI * 0.5,
      });
    }
  };

  // 后围栏与西/南围栏（保留主碑视野豁口与通道畅通）
  addFenceSegment(1.6, -3.35, 6.2, -3.35);
  addFenceSegment(13.4, -3.35, 18.6, -3.35);
  addFenceSegment(1.6, -3.35, 1.6, -1.35);
  addFenceSegment(1.6, 2.35, 1.6, 3.85);
  addFenceSegment(1.6, 3.85, 7.6, 3.85);
  addFenceSegment(11.8, 3.85, 18.6, 3.85);

  const barInst = new THREE.InstancedMesh(spearBarGeo, ironMat, barEntries.length);
  const tipInst = new THREE.InstancedMesh(sharedSpearGeo, ironHighlightMat, barEntries.length);
  const scrollInst = new THREE.InstancedMesh(sharedScrollGeo, ironMat, Math.max(1, scrollEntries.length));
  const dummyObj = new THREE.Object3D();
  barEntries.forEach(({ x: bx, z: bz, rotY }, i) => {
    dummyObj.position.set(bx, 1.44, bz);
    dummyObj.rotation.set(0, rotY + Math.PI * 0.5, 0);
    dummyObj.scale.set(1, 1, 1);
    dummyObj.updateMatrix();
    barInst.setMatrixAt(i, dummyObj.matrix);
    dummyObj.position.set(bx, 2.26, bz);
    dummyObj.updateMatrix();
    tipInst.setMatrixAt(i, dummyObj.matrix);
  });
  scrollEntries.forEach(({ x: sx, y: sy, z: sz, rotY }, i) => {
    dummyObj.position.set(sx, sy, sz);
    dummyObj.rotation.set(0, rotY, 0);
    dummyObj.scale.set(0.92, 0.82, 1);
    dummyObj.updateMatrix();
    scrollInst.setMatrixAt(i, dummyObj.matrix);
  });
  barInst.instanceMatrix.needsUpdate = true;
  tipInst.instanceMatrix.needsUpdate = true;
  scrollInst.instanceMatrix.needsUpdate = true;
  group.add(barInst, tipInst, scrollInst);

  // 8 座墓园雕刻石柱墩（倒角基座 + 四面阴槽雕板 + 交替顶饰古典石瓮/哥特石十字）
  const pillarSpecs = [
    { x: 1.6, z: -3.35, finial: 'cross' },
    { x: 6.2, z: -3.35, finial: 'urn' },
    { x: 13.4, z: -3.35, finial: 'urn' },
    { x: 18.6, z: -3.35, finial: 'cross' },
    { x: 1.6, z: -1.35, finial: 'urn' },   // 西入口大门北柱墩
    { x: 1.6, z: 2.35, finial: 'urn' },    // 西入口大门南柱墩
    { x: 7.6, z: 3.85, finial: 'cross' },
    { x: 11.8, z: 3.85, finial: 'cross' },
  ];
  pillarSpecs.forEach((ps) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.62,
      height: 2.75,
      finial: ps.finial,
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(ps.x, 0, ps.z);
    group.add(pier);
  });

  // 墓园西入口高架卷草锻铁拱冠门楣（横跨北柱 z=-1.35 至南柱 z=+2.35，净高 > 3.1m 无遮挡）
  const gateOverthrow = new THREE.Group();
  gateOverthrow.position.set(1.6, 2.98, 0.50);
  gateOverthrow.rotation.y = Math.PI * 0.5;
  const overArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.86, 0.055, 8, 28, Math.PI)), ironMat);
  const overArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.58, 0.036, 8, 26, Math.PI)), ironHighlightMat);
  const overCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.032, 8, 20)), ironHighlightMat);
  overCrestRing.position.set(0, 1.72, 0);
  const overCrestCross = buildBeveledGothicCross(THREE, tracker, ironHighlightMat, { height: 0.62, armSpan: 0.40, thickness: 0.06 });
  overCrestCross.position.set(0, 2.02, 0);
  gateOverthrow.add(overArchOuter, overArchInner, overCrestRing, overCrestCross);
  [-1.08, -0.58, 0.58, 1.08].forEach((ox) => {
    const sc = new THREE.Mesh(sharedScrollGeo, ironMat);
    const yOnArch = Math.sqrt(Math.max(0.04, 1.72 * 1.72 - ox * ox));
    sc.position.set(ox, yOnArch, 0);
    sc.rotation.z = -ox * 0.55;
    sc.scale.set(0.75, 0.68, 1);
    gateOverthrow.add(sc);
  });
  group.add(gateOverthrow);

  // 墓园西入口半敞哥特卷草锻铁双门扇（向内敞开不阻拦通行）
  [-1.25, 2.25].forEach((mz, idx) => {
    const gateLeaf = buildWroughtIronGateLeaf(THREE, tracker, pbr, {
      width: 1.56,
      minHeight: 2.05,
      maxHeight: 2.58,
      axis: 'z',
      dir: idx === 0 ? 1 : -1,
      spearGeo: sharedSpearGeo,
      scrollGeo: sharedScrollGeo,
    });
    gateLeaf.position.set(1.6, 0, mz);
    gateLeaf.rotation.y = idx === 0 ? -0.95 : 0.85;
    group.add(gateLeaf);
  });

  // 墓园中心主碑与立体哥特哀悼天使雕像（x: 9.8, z: -4.2，倒角大理石哥特尖拱主碑）
  const mainSteleTex = createMainSteleTexture(THREE, tracker);
  const monument = buildGrandMonumentAndAngel(THREE, tracker, mainSteleTex, pbr, sharedUrnGeo);
  monument.group.position.set(9.8, 0, -4.2);
  group.add(monument.group);

  // 石雕哥特家族灵堂（Mausoleum）双殿布局：东侧宏伟公爵家族灵堂 + 西侧哥特柱廊墓室
  const eastMausoleum = buildFamilyMausoleum(THREE, tracker, pbr, sharedUrnGeo, {
    x: 16.0,
    z: -6.2,
    rotY: -0.18,
    scale: 1.0,
    inscription: 'MAUSOLEUM DOMUS VESTERIA',
  });
  group.add(eastMausoleum.group);
  mausoleumEmbers.push(eastMausoleum.vigilEmberMat);

  const westMausoleum = buildFamilyMausoleum(THREE, tracker, pbr, sharedUrnGeo, {
    x: 4.1,
    z: -9.8,
    rotY: 0.22,
    scale: 0.78,
    inscription: 'CAPELLA REQUIEM',
  });
  group.add(westMausoleum.group);
  mausoleumEmbers.push(westMausoleum.vigilEmberMat);

  // 错落林立的 16 座精雕欧式哥特尖拱碑、凯尔特环十字碑、盲拱石棺与倒角方尖碑
  // （含 4 座位于开场西岸与桥东台地的风化主视觉墓碑，令公爵墓园身份在默认机位一目了然！）
  const epitaphTextures = [
    createHeadstoneEpitaphTexture(THREE, tracker, 0),
    createHeadstoneEpitaphTexture(THREE, tracker, 1),
    createHeadstoneEpitaphTexture(THREE, tracker, 2),
  ];
  const tombSpecs = [
    // 开场机位（hero camX=-13.5）直接可见的西岸旧墓地与桥东古十字墓碑群
    { x: -15.0, z: -5.4, type: 'cross', h: 2.02, tilt: 0.04, yaw: 0.12 },
    { x: -13.1, z: -4.8, type: 'arch', h: 1.76, tilt: -0.05, yaw: 0.08 },
    { x: -17.6, z: -8.2, type: 'arch', h: 1.84, tilt: 0.03, yaw: 0.18 },
    { x: -3.4, z: -4.4, type: 'cross', h: 2.05, tilt: -0.03, yaw: -0.22 },
    // 东半区公爵墓园主群碑
    { x: 4.1, z: -4.8, type: 'arch', h: 1.92, tilt: 0.05, yaw: 0.06 },
    { x: 5.8, z: -6.4, type: 'cross', h: 2.15, tilt: -0.03, yaw: 0.04 },
    { x: 7.1, z: -4.5, type: 'sarcophagus', h: 1.05, tilt: 0, yaw: 0.02 },
    { x: 2.8, z: -7.2, type: 'obelisk', h: 2.35, tilt: 0.02, yaw: 0.12 },
    { x: 12.6, z: -4.9, type: 'cross', h: 1.92, tilt: 0.05, yaw: -0.05 },
    { x: 13.4, z: -8.6, type: 'arch', h: 2.02, tilt: -0.04, yaw: -0.08 },
    { x: 18.2, z: -4.2, type: 'obelisk', h: 2.25, tilt: 0.02, yaw: -0.10 },
    { x: 11.1, z: -8.1, type: 'sarcophagus', h: 1.12, tilt: 0, yaw: -0.04 },
    { x: 8.3, z: -8.4, type: 'arch', h: 1.85, tilt: -0.06, yaw: 0.05 },
    { x: 17.8, z: -8.8, type: 'cross', h: 2.05, tilt: 0.04, yaw: -0.14 },
    { x: 4.9, z: -2.95, type: 'arch', h: 1.56, tilt: -0.05, yaw: 0.08 },
    { x: 13.8, z: -2.45, type: 'shrine', h: 1.95, tilt: 0.01, yaw: 0 }, // 献花互动专属哥特石龛碑
  ];
  tombSpecs.forEach((t, idx) => {
    group.add(buildCarvedTombstone(THREE, tracker, pbr, epitaphTextures, sharedUrnGeo, t, idx));
  });

  // 西岸墓坪风化矮石残墙 + 北界连续残石护墙与铁艺矛尖栏（z = -12.6，自然衔接涵洞与北坡雾林，消除地平线断层）
  const addLowRuinedStoneWall = (x0, x1, z, wallH = 0.88, withIronRail = false) => {
    const len = Math.abs(x1 - x0);
    const cx = (x0 + x1) * 0.5;
    const base = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, len, wallH, 0.44, 0.035), canalWallMat);
    base.position.set(cx, wallH * 0.5 - 0.04, z);
    base.receiveShadow = true;
    base.castShadow = true;
    const coping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 0.56, 0.16, len + 0.08, 0.024), weatheredStoneMat);
    coping.rotation.y = Math.PI * 0.5;
    coping.position.set(cx, wallH - 0.04, z);
    group.add(base, coping);

    if (withIronRail) {
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.05, 0.055)), ironMat);
      railTop.position.set(cx, wallH + 0.95, z);
      const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.05)), ironMat);
      railMid.position.set(cx, wallH + 0.38, z);
      group.add(railTop, railMid);

      const nP = Math.max(4, Math.floor(len / 0.36));
      const picketG = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.98, 5));
      const pInst = new THREE.InstancedMesh(picketG, ironMat, nP);
      const spInst = new THREE.InstancedMesh(sharedSpearGeo, ironHighlightMat, nP);
      const dm = new THREE.Object3D();
      for (let i = 0; i < nP; i++) {
        const px = x0 + ((i + 0.5) / nP) * (x1 - x0);
        dm.position.set(px, wallH + 0.56, z);
        dm.rotation.set(0, 0, 0);
        dm.scale.set(1, 1, 1);
        dm.updateMatrix();
        pInst.setMatrixAt(i, dm.matrix);
        dm.position.set(px, wallH + 1.02, z);
        dm.scale.setScalar(0.82);
        dm.updateMatrix();
        spInst.setMatrixAt(i, dm.matrix);
      }
      pInst.instanceMatrix.needsUpdate = true;
      spInst.instanceMatrix.needsUpdate = true;
      group.add(pInst, spInst);
    }
  };

  // 西岸旧墓地矮青苔围墙（框出开场视觉墓地层次）
  addLowRuinedStoneWall(-18.6, -15.6, -6.5, 0.78, false);
  addLowRuinedStoneWall(-14.3, -12.0, -6.5, 0.68, false);
  // 北缘连绵墓园石护墙 + 锻铁围栏（z = -12.6，紧贴涵洞两翼并绕开雪林小径 x = -2.2..+1.0）
  addLowRuinedStoneWall(-26.5, -12.1, -12.6, 1.02, true);
  addLowRuinedStoneWall(-4.1, -2.1, -12.6, 1.02, true);
  addLowRuinedStoneWall(1.0, 23.8, -12.6, 1.02, true);

  [[-19.2, -12.6], [-12.1, -12.6], [-4.1, -12.6], [-2.1, -12.6], [1.0, -12.6], [9.8, -12.6], [18.5, -12.6]].forEach(([px, pz], idx) => {
    const p = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.54,
      height: 2.28,
      finial: idx % 2 === 0 ? 'urn' : 'cross',
      urnGeo: sharedUrnGeo,
    });
    p.position.set(px, 0, pz);
    group.add(p);
  });

  // 北缘浓密冷雾灌篱与暗青松柏林剪影（z = -14.2..-19.2，彻底柔化地平线并留出涵洞上方高架引水渠视野）
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const mistHedgeSpecs = [
      { x: -24.5, z: -15.4, w: 6.2, h: 3.8, d: 3.4, style: 'snowPine', col: 0x263e52, seed: 801 },
      { x: -19.2, z: -15.8, w: 6.6, h: 4.1, d: 3.6, style: 'snowPine', col: 0x243b4e, seed: 802 },
      { x: -14.4, z: -15.2, w: 5.2, h: 3.5, d: 3.0, style: 'ivy', col: 0x223846, seed: 803 },
      { x: -3.1, z: -15.4, w: 4.8, h: 3.6, d: 3.2, style: 'snowPine', col: 0x263f54, seed: 804 },
      { x: 3.2, z: -15.6, w: 6.8, h: 4.2, d: 3.6, style: 'snowPine', col: 0x233a4e, seed: 805 },
      { x: 9.6, z: -16.4, w: 7.4, h: 4.4, d: 3.8, style: 'snowPine', col: 0x253c52, seed: 806 },
      { x: 16.2, z: -15.8, w: 7.0, h: 4.2, d: 3.6, style: 'snowPine', col: 0x23384c, seed: 807 },
      { x: 22.8, z: -15.5, w: 6.4, h: 4.0, d: 3.4, style: 'snowPine', col: 0x22364a, seed: 808 },
    ];
    mistHedgeSpecs.forEach((hs) => {
      const hedge = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: hs.style,
        width: hs.w,
        height: hs.h,
        depth: hs.d,
        layers: 6,
        color: hs.col,
        swayAmp: 0.025,
        seed: hs.seed,
        withShadow: false,
      });
      hedge.position.set(hs.x, 1.55, hs.z);
      group.add(hedge);
      foliageSwayers.push(hedge);
    });
  }

  // 枯柳（精确原坐标与 near.js 对齐）、深色红蓝枫与饱满针叶林（修复旗杆雪松与漂浮枫冠孤岛）
  const trees = [];
  const willows = [];
  [
    { x: 6.4, z: -8.6, scale: 1.18, seed: 2 },
    { x: 15.6, z: -8.9, scale: 1.24, seed: 5 },
    { x: 2.3, z: -6.2, scale: 0.96, seed: 8 },
  ].forEach((w) => {
    const wil = buildWeepingWillow(THREE, tracker, worldTex, pbr, w);
    group.add(wil.group);
    willows.push(wil);
  });

  const treeSpecs = [
    { style: 'mapleRed', x: -16.8, z: -5.2, scale: 1.12, seed: 1 },
    { style: 'mapleBlue', x: -13.2, z: -7.8, scale: 1.04, seed: 11 },
    { style: 'snowPine', x: -2.5, z: -6.4, scale: 1.14, seed: 3 },
    { style: 'snowPine', x: 1.4, z: -5.8, scale: 1.18, seed: 4 },
    { style: 'snowPine', x: -1.6, z: -9.5, scale: 1.28, seed: 5 },
    { style: 'snowPine', x: 0.8, z: -10.2, scale: 1.24, seed: 6 },
    { style: 'mapleRed', x: 19.6, z: -7.8, scale: 1.12, seed: 7 },
    { style: 'mapleBlue', x: 11.8, z: -11.4, scale: 1.22, seed: 8 },
    { style: 'cedar', x: -18.5, z: -9.6, scale: 1.14, seed: 14 },
    // 北缘远端尖柏剪影（破除水平线）
    { style: 'cypress', x: -21.8, z: -14.8, scale: 1.12, seed: 21 },
    { style: 'cypress', x: -15.2, z: -15.4, scale: 1.06, seed: 22 },
    { style: 'cypress', x: 5.4, z: -15.2, scale: 1.16, seed: 23 },
    { style: 'cypress', x: 14.8, z: -15.0, scale: 1.18, seed: 24 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 为左侧雪松(-18.5,-9.6)与蓝枫(-13.2,-7.8)增补中下层衔接叶簇，彻底杜绝光杆旗杆与孤岛悬浮冠
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const cedarSkirt = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 3.85,
      height: 2.95,
      depth: 3.45,
      layers: 6,
      color: 0x3b5968,
      swayAmp: 0.032,
      seed: 914,
      withShadow: false,
    });
    cedarSkirt.position.set(-18.5, 2.65, -9.6);
    group.add(cedarSkirt);
    foliageSwayers.push(cedarSkirt);

    const mapleBridge = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 3.25,
      height: 2.25,
      depth: 2.95,
      layers: 6,
      color: 0x6282a8,
      swayAmp: 0.035,
      seed: 915,
      withShadow: false,
    });
    mapleBridge.position.set(-13.2, 3.65, -7.8);
    group.add(mapleBridge);
    foliageSwayers.push(mapleBridge);
  }

  // 欧式哥特石灰岩墓园灯柱（共 4 盏 + 后径 1 盏；彻底移除日式石灯笼及 (-3.9,-1.8) 碰撞灯！）
  const stoneLanterns = [escapeLamp];
  [
    { x: 2.4, z: -2.6, color: 0xaad8ff, withLight: true, warm: false },
    { x: 7.4, z: -3.1, color: 0xbae6fd, withLight: true, warm: false },
    { x: 12.2, z: -3.1, color: 0xbae6fd, withLight: false, warm: false },
    { x: 16.2, z: -2.5, color: 0xaad8ff, withLight: true, warm: false },
  ].forEach((lc, idx) => {
    const sl = buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, lc.warm ? warmGlassTex : coolGlassTex, {
      height: 1.84,
      color: lc.color,
      withLight: lc.withLight,
      phase: idx * 1.4,
    });
    sl.group.position.set(lc.x, 0, lc.z);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 本场景专属低空流动青灰冷雾层（强化水渠与墓园之间的幽冷悬疑景深）
  const localFogMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x4b5f7a,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));
  const fogBanks = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(localFogMat);
    const bx = -15 + i * 6.2;
    sp.position.set(bx, 0.72 + (i % 2) * 0.42, -3.2 + (i % 3) * 1.65);
    sp.scale.set(11.5, 3.1, 1);
    group.add(sp);
    fogBanks.push({ sp, baseX: bx, speed: 0.28 + (i % 3) * 0.14 });
  }

  // 6 只栖息于雕刻石柱墩、枯柳与凯尔特十字碑顶的 3D 寒鸦
  const crows = [
    { perchX: 1.6, perchY: 3.45, perchZ: -1.35, phase: 0 },
    { perchX: 6.2, perchY: 3.45, perchZ: -3.35, phase: 1 },
    { perchX: 13.4, perchY: 3.45, perchZ: -3.35, phase: 2 },
    { perchX: 5.8, perchY: 2.66, perchZ: -6.4, phase: 3 },
    { perchX: 12.6, perchY: 2.44, perchZ: -4.9, phase: 4 },
    { perchX: 15.6, perchY: 4.55, perchZ: -8.6, phase: 5 },
  ].map((cfg) => {
    const crow = buildCrowActor(THREE, tracker, cfg);
    group.add(crow.group);
    return crow;
  });

  // 冷雾野草甸（排除引水渠、主步道以及 z > 3.05 前景铸铁矮围栏区，彻底杜绝野花穿刺铁栏）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -19.5,
    maxX: 19.5,
    minZ: -9.5,
    maxZ: 3.05,
    count: 420,
    grassColor: 0x243b36,
    flowerColors: [0xdbeafe, 0xc4b5fd, 0x94a3b8],
    excludePath: (x, z) => (x > -12.0 && x < -4.2) || (z > -1.4 && z < 2.2) || z > 3.05,
  });
  group.add(meadow.group);

  // 远景天际线：光滑柔美暗青雾谷远山（零圆锥！）+ 远方哥特公爵府钟楼剪影
  const ridgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x152036, roughness: 0.96 }));
  const farHillA = new THREE.Mesh(createMistyRidgeGeo(THREE, tracker, { width: 96, depth: 12, maxHeight: 4.6, seed: 5 }), ridgeMat);
  farHillA.position.set(0, 0, -31.8);
  const farHillB = new THREE.Mesh(createMistyRidgeGeo(THREE, tracker, { width: 108, depth: 14, maxHeight: 5.6, seed: 13 }), ridgeMat);
  farHillB.position.set(0, 0, -37.2);
  group.add(farHillA, farHillB);

  const distantSpire = new THREE.Group();
  distantSpire.position.set(-2.5, 0, -29);
  const towerBody = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.2, 11.8, 2.4, 0.14), ridgeMat);
  towerBody.position.y = 5.9;
  const towerRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.55, 5.4, 8)), ridgeMat);
  towerRoof.position.y = 14.5;
  distantSpire.add(towerBody, towerRoof);
  group.add(distantSpire);

  // ==========================================================================
  // Pass 3 & 4 · 高质量化 & 创意化：两大独创视觉奇观 + 4 个高完成度微交互
  // ==========================================================================

  // --- 创意亮点 1：冰晶宫殿 · 案发现场时间凝滞复盘系统（待机完全隐藏，仅 [E] 激活时显影且半径不越界 z > 2.6） ---
  const deductionGroup = new THREE.Group();
  group.add(deductionGroup);

  const clockMat = createDeductionClockMaterial(THREE, tracker);
  const clockDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 4.4)), clockMat);
  clockDisc.rotation.x = -Math.PI * 0.5;
  clockDisc.position.set(-13.0, 0.045, 0.25);
  clockDisc.visible = false;
  deductionGroup.add(clockDisc);

  // ① 干净靴底幽蓝全息足印链（6 枚发光立体鞋印 + 扫描光柱）
  const footprintsGroup = new THREE.Group();
  footprintsGroup.visible = false;
  const bootPrintMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  const bootBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  const bootCoords = [
    [-14.6, 1.35, -0.35], [-13.9, 0.92, -0.22], [-13.3, 0.72, -0.18],
    [-12.6, 0.44, -0.12], [-12.1, 0.12, -0.05], [-11.8, -0.32, 0.08],
  ];
  const bootMeshes = [];
  bootCoords.forEach(([bx, bz, rot], idx) => {
    const fg = new THREE.Group();
    fg.position.set(bx, 0.06, bz);
    fg.rotation.y = rot;
    const sole = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.46, 0.22)), bootPrintMat);
    sole.rotation.x = -Math.PI * 0.5;
    const heel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.18, 0.2)), bootPrintMat);
    heel.rotation.x = -Math.PI * 0.5;
    heel.position.x = -0.32;
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.18, 1.45, 8, 1, true)), bootBeamMat);
    beam.position.y = 0.72;
    fg.add(sole, heel, beam);
    footprintsGroup.add(fg);
    bootMeshes.push({ group: fg, idx });
  });
  deductionGroup.add(footprintsGroup);

  // ② 指向完好荆棘丛的 3D 发光激光推理连线、移尸抛物弧线与悬浮疑点棱镜
  const laserGroup = new THREE.Group();
  laserGroup.visible = false;
  const laserMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending,
  }));
  const addLaserLink = (p1, p2) => {
    const geo = tracker.geo(new THREE.BufferGeometry().setFromPoints([p1, p2]));
    laserGroup.add(new THREE.Line(geo, laserMat));
  };
  const prismAnchor = new THREE.Vector3(-12.7, 2.35, -0.55);
  addLaserLink(prismAnchor, new THREE.Vector3(-13.6, 0.85, -1.45));
  addLaserLink(prismAnchor, new THREE.Vector3(-15.2, 0.75, -2.1));
  addLaserLink(prismAnchor, new THREE.Vector3(-12.1, 0.2, 0.12));
  addLaserLink(prismAnchor, new THREE.Vector3(-11.8, 0.18, -0.32));

  // 空中搬运移尸抛物虚影弧线
  const arcPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    arcPts.push(new THREE.Vector3(-15.6 + t * 3.8, 0.25 + Math.sin(t * Math.PI) * 1.95, 1.4 - t * 1.95));
  }
  const arcLine = new THREE.Line(
    tracker.geo(new THREE.BufferGeometry().setFromPoints(arcPts)),
    tracker.mat(new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }))
  );
  laserGroup.add(arcLine);

  // 悬浮双层冰晶疑点棱镜与荆棘圈选光环
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, emissive: new THREE.Color(0x0284c7), emissiveIntensity: 1.4, roughness: 0.08, transparent: true, opacity: 0.88,
  }));
  const suspectPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), prismMat);
  suspectPrism.position.copy(prismAnchor);
  const prismRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 8, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }))
  );
  prismRing.position.copy(prismAnchor);
  const thornCircle = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.95, 1.14, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  thornCircle.rotation.x = -Math.PI * 0.5;
  thornCircle.position.set(-13.6, 0.08, -1.45);
  laserGroup.add(suspectPrism, prismRing, thornCircle);
  deductionGroup.add(laserGroup);

  // 悬浮冰晶时间微粒系统（130 颗）
  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  const moteBaseY = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const ang = (i / moteCount) * Math.PI * 2 * 5;
    const rad = 0.4 + ((i * 73) % 100) / 100 * 3.8;
    motePos[i * 3] = -12.4 + Math.cos(ang) * rad;
    moteBaseY[i] = 0.25 + ((i * 37) % 100) / 100 * 3.4;
    motePos[i * 3 + 1] = moteBaseY[i];
    motePos[i * 3 + 2] = 0.2 + Math.sin(ang) * rad * 0.78;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const iceMotes = new THREE.Points(moteGeo, moteMat);
  deductionGroup.add(iceMotes);

  let deductionStage = 0; // 0: 待机, 1: 展开全息靴印, 2: 深入锁定荆棘破绽
  let clockActiveCur = 0.0;

  // --- 创意亮点 2：静止日蚀 · 月影迟滞天穹异象系统 ---
  const eclipseMat = createStaticEclipseMaterial(THREE, tracker);
  const eclipseDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.6, 11.6)), eclipseMat);
  eclipseDisc.position.set(9.8, 12.2, -20.5);
  group.add(eclipseDisc);

  const eclipseShaft = H.createVolumetricShaft(tracker, {
    topR: 1.5, botR: 4.4, height: 18, color: 0xa855f7, opacity: 0.04,
  });
  eclipseShaft.mesh.position.set(9.8, 6.4, -4.4);
  eclipseShaft.mesh.rotation.set(0.14, 0, -0.06);
  group.add(eclipseShaft.mesh);

  // 主碑脚下「迟滞重影」暗紫光环
  const lagShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7e22ce, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const lagShadowRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.7, 2.75, 32)), lagShadowMat);
  lagShadowRing.rotation.x = -Math.PI * 0.5;
  lagShadowRing.position.set(9.8, 0.05, -2.5);
  group.add(lagShadowRing);

  let eclipseState = 0; // 0: 潜伏微影, 1: 静止日蚀降临, 2: 深层月影迟滞共鸣
  let eclipseIntensityCur = 0.22;
  let eclipsePulseT = 1.0;

  // --- 微交互 3：古墓献花 · 拂去枯叶敬献白花与悼念烛火 ---
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(13.8, 0.18, -1.85);
  group.add(shrineGroup);

  // 初始覆盖石台的枯败落叶
  const dryLeaves = [];
  const dryLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b2c26, roughness: 0.9, side: THREE.DoubleSide }));
  for (let i = 0; i < 12; i++) {
    const lf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.18, 0.14)), dryLeafMat);
    lf.rotation.set(-Math.PI * 0.5, 0, i * 0.8);
    const ox = -0.45 + (i % 4) * 0.28;
    const oz = -0.18 + Math.floor(i / 4) * 0.18;
    lf.position.set(ox, 0.02 + (i % 2) * 0.01, oz);
    shrineGroup.add(lf);
    dryLeaves.push({ mesh: lf, ox, oz, fly: 0 });
  }

  // 敬献绽放的白玫瑰与北极铃兰花束 + 双盏悼念白蜡烛
  const bouquetGroup = new THREE.Group();
  bouquetGroup.scale.setScalar(0.001);
  bouquetGroup.visible = false;
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.7 }));
  const whiteRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fafc, emissive: new THREE.Color(0xe0f2fe), emissiveIntensity: 0.55, roughness: 0.32,
  }));
  const wrapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 }));
  const wrap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.42, 8)), wrapMat);
  wrap.rotation.x = Math.PI * 0.58;
  wrap.position.set(0, 0.12, 0.08);
  bouquetGroup.add(wrap);
  const roseCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.036, 0.018),
    new THREE.Vector2(0.068, 0.056),
    new THREE.Vector2(0.082, 0.098),
    new THREE.Vector2(0.058, 0.112),
    new THREE.Vector2(0.022, 0.084),
  ], 10));
  [[-0.12, 0.24, -0.05], [0, 0.28, -0.08], [0.13, 0.23, -0.03], [-0.06, 0.2, 0.04], [0.08, 0.21, 0.03]].forEach(([fx, fy, fz], i) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5)), stemMat);
    stem.position.set(fx * 0.7, fy - 0.1, fz);
    const bloom = new THREE.Mesh(roseCupGeo, whiteRoseMat);
    bloom.position.set(fx, fy - 0.04, fz);
    bloom.scale.setScalar(i < 3 ? 1.05 : 0.78);
    bouquetGroup.add(stem, bloom);
  });
  shrineGroup.add(bouquetGroup);

  const candleFlames = [];
  const candleLight = new THREE.PointLight(0xffe4b5, 0.0, 7.5, 1.8);
  candleLight.position.set(0, 0.52, 0.1);
  shrineGroup.add(candleLight);
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.6 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  [-0.44, 0.44].forEach((cx) => {
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 7)), waxMat);
    wax.position.set(cx, 0.13, 0.08);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.12, 6)), flameMat);
    fl.position.set(cx, 0.31, 0.08);
    fl.visible = false;
    shrineGroup.add(wax, fl);
    candleFlames.push(fl);
  });
  let flowersOffered = false;
  let flowerGrow = 0;

  // 献花后缓缓升腾的暖白悼念光尘粒子（28 颗）
  const dustCount = 28;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const a = (i / dustCount) * Math.PI * 2;
    const rad = 0.15 + ((i * 29) % 100) / 100 * 0.55;
    dustPos[i * 3] = Math.cos(a) * rad;
    dustPos[i * 3 + 1] = ((i * 41) % 100) / 100 * 1.4;
    dustPos[i * 3 + 2] = Math.sin(a) * rad;
    dustSeed[i] = ((i * 53) % 100) / 100;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    color: 0xfef3c7, size: 0.11, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const flowerDust = new THREE.Points(dustGeo, dustMat);
  flowerDust.position.y = 0.18;
  shrineGroup.add(flowerDust);

  // --- 微交互 4：引水渠石桥 · 投放鲜红枫叶测算水流速度 ---
  const floatingLeaves = [];
  const mapleLeafMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('maple'), transparent: true, side: THREE.DoubleSide, depthWrite: false,
  }));
  const mapleLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.46));
  let leafDropCount = 0;

  function spawnFloatingMapleLeaf() {
    const mesh = new THREE.Mesh(mapleLeafGeo, mapleLeafMat);
    mesh.position.set(-8.0 + (Math.random() - 0.5) * 0.8, 1.25, 0.65);
    mesh.rotation.set(-Math.PI * 0.45, Math.random() * Math.PI, 0);
    group.add(mesh);
    floatingLeaves.push({
      mesh,
      phase: 'fall',
      vy: 0,
      driftX: (Math.random() - 0.5) * 0.18,
      age: 0,
      rippled: false,
    });
  }

  // ==========================================================================
  // 权威出口与交互点注册（全部落在 walkBounds 内，并配地面动态引导标）
  // ==========================================================================
  const portalOverrides = {
    town: { x: -18.8, z: 0.4, spawnX: -16.6, spawnZ: 0.6, color: 0xfbbf24, radius: 2.2 },
    manor_escape_night: { x: -0.6, z: -2.1, spawnX: -0.6, spawnZ: -0.5, color: 0x93c5fd, radius: 2.2 },
    road: { x: 18.8, z: 0.4, spawnX: 16.4, spawnZ: 0.6, color: 0xa5b4fc, radius: 2.2 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [-13.5, 0.8];

  // 隐藏浮空八面体钻石并启用近距渐隐，避免待机地环与浮空菱形遮挡界碑与拱桥石栏
  const prepCleanMarker = (mk, x, z, fadeDist) => {
    let ringMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
        }
      }
      mk.group.visible = false;
    }
    return { mk, x, z, fadeDist, ringMesh };
  };

  const portalMarkerEntries = markers.map((mk, idx) => {
    const pt = portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    return prepCleanMarker(mk, pt.x, pt.z, 3.0);
  });

  const interMarkers = [];
  const addInterMarker = (x, y, z, color, activeKey = null) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    const entry = prepCleanMarker(mk, x, z, 1.15);
    entry.activeKey = activeKey;
    interMarkers.push(entry);
  };

  addInterMarker(-11.8, 0.0, 0.8, 0x38bdf8, 'deduction');
  addInterMarker(9.8, 0.0, -1.4, 0xa855f7, 'eclipse');
  addInterMarker(13.8, 0.0, -0.9, 0xfef3c7, 'flowers');
  // 拱桥测流交互标抬升至桥面高度 y = 0.92，严禁埋入桥底 y = 0！
  addInterMarker(-8.0, 0.92, 0.5, 0x60a5fa, null);

  const interactables = [
    {
      id: 'ice_palace_deduction',
      label: '冰晶宫殿 · 案发现场时间凝滞复盘',
      prompt: '按 [E] 展开冰晶宫殿 · 复盘引水渠案发现场',
      x: -11.8,
      z: 0.8,
      radius: 2.5,
      onInteract(api) {
        deductionStage = (deductionStage + 1) % 3;
        if (deductionStage === 1) {
          footprintsGroup.visible = true;
          laserGroup.visible = false;
          this.prompt = '按 [E] 深入冰晶宫殿推演 · 锁定荆棘与移尸破绽';
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.0, x: -11.8, y: 3.2, z: 0.8 });
          api.notify(
            '【冰晶宫殿 · 时间凝滞】昨夜整晚落雨，林道尽是湿泥；可重构出的靴印干干净净，竟不带半分泥渍——死者绝不是自己走进灌木后的。',
            5200
          );
        } else if (deductionStage === 2) {
          footprintsGroup.visible = true;
          laserGroup.visible = true;
          this.prompt = '按 [E] 收束冰晶宫殿思维空间';
          api.playSfx('magic');
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: -12.7, y: 3.8, z: -0.6 });
          api.notify(
            '【推演加深 · 荆棘破绽】另一侧全是密刺荆棘，他的裤脚却完好无损。尸体是被人从别处搬来伪装兽袭的……而身侧那名深褐发色的侍卫，听完只极轻地笑了一下。',
            5600
          );
        } else {
          footprintsGroup.visible = false;
          laserGroup.visible = false;
          this.prompt = '按 [E] 展开冰晶宫殿 · 复盘引水渠案发现场';
          api.playSfx('chime');
          api.notify(
            '【收束冰晶宫殿】六岁的公爵千金，本不该对一具尸体流露出过多兴致。先把这帧画面封存进意识长廊的最深处吧。',
            4400
          );
        }
      },
    },
    {
      id: 'static_eclipse_omen',
      label: '静止日蚀 · 凝视月影迟滞异象',
      prompt: '按 [E] 仰望墓园夜空 · 窥视静止日蚀异象',
      x: 9.8,
      z: -1.4,
      radius: 2.5,
      onInteract(api) {
        eclipseState = (eclipseState + 1) % 3;
        eclipsePulseT = 0.0;
        api.playSfx('bell');
        api.playSfx('wind');
        if (eclipseState > 0) {
          crows.forEach((c) => { c.flightT = 0.001; });
          api.triggerAtmospherePulse({ color: 0xa855f7, intensity: 6.2, x: 9.8, y: 7.5, z: -4.2 });
          if (eclipseState === 1) {
            this.prompt = '按 [E] 深入凝视静止日蚀 · 映现月影迟滞破绽';
            api.notify(
              '【静止日蚀 · 白昼里的夜】墨黑日轮骤然吞没银月，群鸦惊起！「借月影者，月影亦借其身，其影迟于其身半拍，直至下一次月升。」',
              5600
            );
          } else {
            this.prompt = '按 [E] 移开视线 · 令日蚀异象隐入浓雾';
            api.notify(
              '【月影迟滞 · 破绽重现】银紫日冕脉冲穿透冷雾——正午长街阳光回落的那一瞬，他的手已离开剑柄，地面的影手却慢了整整半拍！',
              5600
            );
          }
        } else {
          this.prompt = '按 [E] 仰望墓园夜空 · 窥视静止日蚀异象';
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.2, x: 9.8, y: 5.2, z: -4.2 });
          api.notify(
            '银紫日冕渐渐隐入浓雾，群鸦重归碑顶寂静。影子不会站上证人席，能定夺结局的，从来只有冷静与准备。',
            4600
          );
        }
      },
    },
    {
      id: 'grave_white_flowers',
      label: '古墓献花 · 拂叶敬献白花',
      prompt: '按 [E] 拂去碑前枯叶 · 敬献白玫瑰与铃兰',
      x: 13.8,
      z: -0.9,
      radius: 2.3,
      onInteract(api) {
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfef3c7, intensity: 3.4, x: 13.8, y: 1.6, z: -1.6 });
        if (!flowersOffered) {
          flowersOffered = true;
          bouquetGroup.visible = true;
          candleFlames.forEach((f) => { f.visible = true; });
          dryLeaves.forEach((dl) => { dl.fly = 0.001; });
          this.prompt = '按 [E] 轻拂碑前霜叶 · 静默致哀';
          api.notify(
            '轻拂去碑前湿冷的枯叶，一束晶莹的白玫瑰与北极铃兰悄然绽放，暖白烛火映亮了风化碑文。愿长眠之人今夜安宁。',
            4800
          );
        } else {
          api.notify(
            '你再次拢起袖口拂去飘落的霜叶，白花微微颤动，烛火在冷雾中平稳摇曳。无须多言，心意已足够清晰。',
            4200
          );
        }
      },
    },
    {
      id: 'canal_leaf_flow_test',
      label: '引水渠石桥 · 投叶测算流速',
      prompt: '按 [E] 从石桥投下枫叶 · 测算引水渠流速',
      x: -8.0,
      z: 0.5,
      radius: 2.3,
      onInteract(api) {
        leafDropCount++;
        spawnFloatingMapleLeaf();
        api.playSfx('water');
        if (leafDropCount === 1) {
          api.notify(
            '鲜红枫叶自石桥坠入深渠，顺流平稳漂向下游。你在心中默数：流速约 1.15 米/秒——足以冲淡落雨痕迹，却抹不掉搬移尸体的破绽。',
            5200
          );
        } else if (leafDropCount === 2) {
          api.notify(
            '第二片枫叶掠过桥洞水流。父亲曾答应等西林引水渠修好，就把南花园那块半死不活的草地重种一遍……可先来到这里的，却是暗涌。',
            5200
          );
        } else {
          api.notify(
            `第 ${leafDropCount} 次投叶复核：水流自北侧石拱涵洞稳定南下，昨夜涉水过渠的可能已可彻底排除。`,
            4400
          );
        }
      },
    },
  ];

  // NPC 彩蛋：罗文侍卫（驻守引水渠东岸，神色安静克制）
  const npcs = [
    {
      spriteId: 'rowan',
      name: '罗文侍卫',
      x: -3.2,
      z: 0.7,
      facing: -1,
      height: 2.4,
      greeting: '二小姐，西林引水渠刚修好，夜里雾重路滑，还是别在灌木和墓园一带久留。……您的记性一向好得惊人，但有些影子，不妨当作雾气晃了眼。',
    },
  ];

  // ==========================================================================
  // 实时帧动画更新循环 update(dt, elapsed, env)
  // ==========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.25;

    // 1. 出口标与交互引导标近距柔和渐隐（待机零浮空菱形、零满地调试圈）
    const pX = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];
    for (let i = 0; i < portalMarkerEntries.length; i++) {
      const pe = portalMarkerEntries[i];
      const d = Math.hypot(pX - pe.x, pZ - pe.z);
      const vis = THREE.MathUtils.clamp(1.0 - (d - 1.4) / Math.max(0.6, pe.fadeDist - 1.4), 0, 1);
      pe.mk.group.visible = vis > 0.02;
      if (pe.mk.group.visible) {
        pe.mk.update(elapsed);
        if (pe.ringMesh) pe.ringMesh.material.uniforms.uOpacity.value *= vis * 0.85;
      }
    }
    for (let i = 0; i < interMarkers.length; i++) {
      const ie = interMarkers[i];
      const forced = (ie.activeKey === 'deduction' && deductionStage > 0)
        || (ie.activeKey === 'eclipse' && eclipseState > 0);
      const d = Math.hypot(pX - ie.x, pZ - ie.z);
      const prox = THREE.MathUtils.clamp(1.0 - (d - 0.45) / Math.max(0.45, ie.fadeDist - 0.45), 0, 1);
      const vis = forced ? 0.85 : prox;
      ie.mk.group.visible = vis > 0.02;
      if (ie.mk.group.visible) {
        ie.mk.update(elapsed);
        if (ie.ringMesh) ie.ringMesh.material.uniforms.uOpacity.value *= vis * 0.78;
      }
    }

    // 2. 引水渠月夜水面与投叶流速物理漂流（已彻底移除 foamStrips 白色矩形块）
    water.update(elapsed, env);

    for (let i = floatingLeaves.length - 1; i >= 0; i--) {
      const fl = floatingLeaves[i];
      fl.age += safeDt;
      if (fl.phase === 'fall') {
        fl.vy -= 4.8 * safeDt;
        fl.mesh.position.y += fl.vy * safeDt;
        fl.mesh.position.x += Math.sin(fl.age * 5.0) * 0.35 * safeDt;
        fl.mesh.rotation.z += safeDt * 2.1;
        if (fl.mesh.position.y <= -0.52) {
          fl.mesh.position.y = -0.52;
          fl.phase = 'float';
          fl.mesh.rotation.x = -Math.PI * 0.5;
          if (!fl.rippled) {
            fl.rippled = true;
            water.triggerRipple(0.5, 0.48);
          }
        }
      } else {
        fl.mesh.position.z += 1.48 * safeDt;
        fl.mesh.position.x += Math.sin(elapsed * 2.4 + i) * 0.14 * safeDt + fl.driftX * safeDt;
        fl.mesh.position.y = -0.52 + Math.sin(elapsed * 3.5 + fl.mesh.position.z) * 0.025;
        fl.mesh.rotation.z += safeDt * 0.55;
        if (fl.mesh.position.z > 11.2 || fl.age > 14) {
          group.remove(fl.mesh);
          floatingLeaves.splice(i, 1);
        }
      }
    }

    // 3. 植被、枯柳垂丝、藤蔓灌丛、灵堂长明烛影与哥特石灯联动昼夜天气
    for (const tr of trees) tr.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const fs of foliageSwayers) {
      if (fs && typeof fs.update === 'function') fs.update(elapsed, env);
    }
    for (let mi = 0; mi < mausoleumEmbers.length; mi++) {
      mausoleumEmbers[mi].opacity = 0.45 + 0.26 * (env.nightFactor || 0.5) + 0.12 * Math.sin(elapsed * 5.2 + mi * 2.3);
    }
    meadow.update(elapsed, env);
    for (const wil of willows) {
      for (const st of wil.strands) {
        st.mesh.rotation.z = st.baseZ + Math.sin(elapsed * (1.3 + wind * 2.0) + st.idx * 0.7) * (0.05 + wind * 0.09);
      }
    }
    const townFlicker = 0.94 + 0.06 * Math.sin(elapsed * 6.8);
    const lanternLvl = 0.42 + (env.nightFactor || 0) * 0.75 + (env.duskFactor || 0) * 0.52 + (env.fogDensity || 0) * 0.22;
    townBulbMat.emissiveIntensity = Math.min(1.25, lanternLvl * 0.92 * townFlicker);
    townLight.intensity = lanternLvl * 2.0 * townFlicker;
    townHaloMat.opacity = Math.min(0.48, lanternLvl * 0.34 * townFlicker);
    roadBulbMat.emissiveIntensity = Math.min(1.20, lanternLvl * 0.88 * townFlicker);
    roadLight.intensity = lanternLvl * 1.85 * townFlicker;
    roadHaloMat.opacity = Math.min(0.46, lanternLvl * 0.32 * townFlicker);

    localFogMat.opacity = 0.12 + (env.fogDensity || 0.35) * 0.24 + (env.nightFactor || 0) * 0.06;
    for (const fb of fogBanks) {
      fb.sp.position.x = fb.baseX + Math.sin(elapsed * fb.speed * (0.6 + wind) + fb.baseX) * 2.4;
    }

    // 4. 创意亮点 1：冰晶宫殿旋转时钟刻盘（待机 uActive = 0 完全隐形，[E] 激活时绽放）
    const targetClock = deductionStage === 0 ? 0.0 : deductionStage === 1 ? 0.82 : 1.0;
    clockActiveCur += (targetClock - clockActiveCur) * (1 - Math.exp(-safeDt * 4.5));
    clockDisc.visible = clockActiveCur > 0.01;
    if (clockDisc.visible) {
      clockMat.uniforms.uTime.value = elapsed;
      clockMat.uniforms.uActive.value = clockActiveCur;
      clockMat.uniforms.uStage.value = deductionStage === 2 ? 1.0 : deductionStage === 1 ? 0.5 : 0.0;
    }

    const targetMoteOp = deductionStage === 0 ? 0.0 : deductionStage === 1 ? 0.72 : 0.95;
    moteMat.opacity += (targetMoteOp - moteMat.opacity) * (1 - Math.exp(-safeDt * 4.0));
    if (moteMat.opacity > 0.02) {
      const posAttr = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        const yOff = Math.sin(elapsed * (deductionStage === 2 ? 0.35 : 0.6) + i * 0.9) * 0.22;
        posAttr.array[i * 3 + 1] = moteBaseY[i] + yOff;
      }
      posAttr.needsUpdate = true;
      iceMotes.rotation.y = elapsed * (deductionStage === 2 ? 0.04 : 0.08);
    }
    if (footprintsGroup.visible) {
      bootMeshes.forEach(({ group: bg, idx }) => {
        bg.position.y = 0.06 + Math.sin(elapsed * 2.8 - idx * 0.55) * 0.02;
      });
    }
    if (laserGroup.visible) {
      suspectPrism.rotation.y = elapsed * 1.35;
      suspectPrism.position.y = 2.35 + Math.sin(elapsed * 2.1) * 0.14;
      prismRing.rotation.x = Math.PI * 0.4 + Math.sin(elapsed * 1.1) * 0.25;
      prismRing.rotation.y = -elapsed * 0.9;
      prismRing.position.y = suspectPrism.position.y;
      thornCircle.scale.setScalar(1.0 + Math.sin(elapsed * 3.2) * 0.07);
    }

    // 5. 创意亮点 2：静止日蚀、银紫光柱、月影迟滞环与 6 只寒鸦惊飞回巢
    const targetEc = eclipseState === 0 ? 0.24 : eclipseState === 1 ? 0.92 : 1.0;
    eclipseIntensityCur += (targetEc - eclipseIntensityCur) * (1 - Math.exp(-safeDt * 3.2));
    eclipsePulseT = Math.min(1.0, eclipsePulseT + safeDt * 0.55);
    eclipseMat.uniforms.uTime.value = elapsed;
    eclipseMat.uniforms.uIntensity.value = eclipseIntensityCur;
    eclipseMat.uniforms.uPulse.value = eclipsePulseT;
    eclipseDisc.scale.setScalar(eclipseState === 0 ? 0.88 : 1.0 + Math.sin(elapsed * 1.6) * 0.03);

    const shaftOp = eclipseState === 0
      ? 0.04 + (env.nightFactor || 0) * 0.05
      : (eclipseState === 1 ? 0.24 : 0.34) + Math.sin(elapsed * 2.2) * 0.04;
    eclipseShaft.setState(eclipseState === 2 ? 0xc084fc : 0xa855f7, shaftOp, elapsed);

    const targetLagOp = eclipseState === 0 ? 0.0 : eclipseState === 1 ? 0.42 : 0.65;
    lagShadowMat.opacity += (targetLagOp - lagShadowMat.opacity) * (1 - Math.exp(-safeDt * 3.6));
    // 刻意制造「迟于其身半拍」的迟滞摆动投影
    lagShadowRing.position.x = 9.8 + Math.sin(elapsed * 0.9 - 0.55) * 0.45;
    lagShadowRing.scale.setScalar(1.0 + Math.sin(elapsed * 2.1) * 0.08);

    // 寒鸦日常微动 / 日蚀惊飞旋绕一圈再落回原枝
    for (const c of crows) {
      if (c.flightT >= 0) {
        c.flightT += safeDt * 0.24;
        if (c.flightT >= 1.0) {
          c.flightT = -1;
          c.group.position.copy(c.perch);
          c.group.rotation.set(0, 0, 0);
          c.wingL.rotation.z = -0.35;
          c.wingR.rotation.z = 0.35;
        } else {
          const arc = Math.sin(c.flightT * Math.PI);
          const ang = c.flightT * Math.PI * 2 + c.phase * 1.05;
          c.group.position.set(
            c.perch.x + Math.sin(ang) * c.orbitRadius * arc,
            c.perch.y + arc * c.orbitHeight,
            c.perch.z + (Math.cos(ang) - 1) * c.orbitRadius * 0.65 * arc
          );
          c.group.rotation.y = Math.atan2(Math.cos(ang), -Math.sin(ang));
          const flap = Math.sin(elapsed * 18.0 + c.phase * 2.0) * 0.85;
          c.wingL.rotation.z = flap;
          c.wingR.rotation.z = -flap;
        }
      } else {
        c.headGroup.rotation.y = Math.sin(elapsed * 0.9 + c.phase * 2.1) * 0.42;
        c.headGroup.rotation.z = Math.cos(elapsed * 0.65 + c.phase) * 0.12;
        const twitch = Math.pow(Math.max(0, Math.sin(elapsed * 0.55 + c.phase * 1.7)), 14) * 0.32;
        c.wingL.rotation.z = -0.36 + twitch;
        c.wingR.rotation.z = 0.36 - twitch;
      }
    }

    // 6. 微交互 3：枯叶被拂散动画、白花束生长绽放、暖白光尘升腾与悼念烛火摇曳
    if (flowersOffered) {
      flowerGrow = Math.min(1.0, flowerGrow + safeDt * 2.4);
      bouquetGroup.scale.setScalar(0.001 + flowerGrow * 0.999);
      bouquetGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.06;
      candleLight.intensity = 1.65 + Math.sin(elapsed * 9.2) * 0.25;
      candleFlames.forEach((f, idx) => {
        f.scale.set(1, 0.88 + 0.24 * Math.sin(elapsed * 11.5 + idx * 1.8), 1);
      });
      dustMat.opacity = Math.min(0.82, flowerGrow * 0.78);
      const dAttr = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        dAttr.array[i * 3 + 1] = ((elapsed * 0.36 + dustSeed[i]) % 1.0) * 1.65;
      }
      dAttr.needsUpdate = true;
      flowerDust.rotation.y = elapsed * 0.35;
    }
    for (const dl of dryLeaves) {
      if (dl.fly > 0 && dl.fly < 1.6) {
        dl.fly += safeDt;
        dl.mesh.position.x = dl.ox + dl.fly * (dl.ox >= 0 ? 0.9 : -0.9);
        dl.mesh.position.y = 0.02 + Math.sin(Math.min(1, dl.fly) * Math.PI) * 0.55;
        dl.mesh.position.z = dl.oz + dl.fly * 0.45;
        dl.mesh.rotation.z += safeDt * 5.0;
        dl.mesh.visible = dl.fly < 1.35;
      }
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
