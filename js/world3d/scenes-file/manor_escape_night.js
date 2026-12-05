(function(global){
'use strict';
/**
 * manor_escape_night.js
 * 转折点 · 逃亡雪夜与火光庄园（卷二终幕史诗级高潮场景）
 *
 * 三层冰火对撞构图：
 *   近景：起伏厚雪坡、凌乱打滑的逃生马车双辙、覆雪寒松密林、倾倒黑铁提灯与留信木桩、
 *         崩断马车残轮与皮箱、风雪中轻颤的维斯特利亚蓝银家族缎带
 *   中景：左侧峭壁幽蓝密道暗门（secret）、中后覆雪石路标西林荒径（graveyard_manor）、
 *         右侧风雪木桩与北境远行雪道（road）
 *   远景：火光冲天的维斯特利亚公爵府哥特主堡剪影、GLSL 红染雪夜天穹与体积冲天烈焰、
 *         翻滚升腾的炭黑烟云以及 160 颗随夜风横扫全场的炽热火星余烬
 */

const SCENE_META = {
  id: 'manor_escape_night',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0 },
  camera: { height: 5.3, dist: 15.6, fov: 38, lookY: 2.6, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['回望火光庄园·漫天火星与霜盾誓言', '雪地提灯与留信木桩·扶灯照痕'],
};

/* ============================================================================
 * 本地确定性伪随机工具（保证地形、树木与纹理每次加载完全一致）
 * ============================================================================ */
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* ============================================================================
 * Pass 3 · 高质量化：本场景定制程序化 CanvasTexture 套件
 * 均交由 tracker.tex() 追踪销毁，绝不污染共享 worldTex / texLib
 * ============================================================================ */
function createCustomTextures(THREE, tracker) {
  function wrapTex(canvas, { repeat = true, rx = 1, ry = 1, srgb = true } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 1. 寒夜厚雪地貌贴图（雪白高光 + 冷蓝风蚀雪沟 + 冰晶微粒）
  const snowC = makeCanvas(512, 512);
  const sCtx = snowC.getContext('2d');
  const snowRC = makeCanvas(512, 512);
  const srCtx = snowRC.getContext('2d');
  const rngS = makeRng(202604);
  sCtx.fillStyle = '#d4e4f7';
  sCtx.fillRect(0, 0, 512, 512);
  srCtx.fillStyle = '#c8c8c8';
  srCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 42; i++) {
    const x = rngS() * 512;
    const y = rngS() * 512;
    const rx = 55 + rngS() * 115;
    const ry = 18 + rngS() * 36;
    const bright = rngS() > 0.42;
    const grad = sCtx.createRadialGradient(x, y, 4, x, y, rx);
    grad.addColorStop(0, bright ? 'rgba(244,250,255,0.42)' : 'rgba(130,162,204,0.34)');
    grad.addColorStop(1, 'rgba(212,228,247,0)');
    sCtx.save();
    sCtx.translate(x, y);
    sCtx.scale(1, ry / rx);
    sCtx.fillStyle = grad;
    sCtx.beginPath();
    sCtx.arc(0, 0, rx, 0, Math.PI * 2);
    sCtx.fill();
    sCtx.restore();
  }
  // 细碎冰晶高光闪烁点
  for (let i = 0; i < 1100; i++) {
    const px = rngS() * 512;
    const py = rngS() * 512;
    const sz = 1 + rngS() * 2.2;
    sCtx.fillStyle = rngS() > 0.3 ? 'rgba(255,255,255,0.65)' : 'rgba(165,212,255,0.45)';
    sCtx.fillRect(px, py, sz, sz);
    const rv = rngS() > 0.72 ? 42 : 168 + Math.floor(rngS() * 50);
    srCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    srCtx.fillRect(px, py, sz + 1, sz + 1);
  }
  const snowMap = wrapTex(snowC, { repeat: true, rx: 10, ry: 5, srgb: true });
  const snowRough = wrapTex(snowRC, { repeat: true, rx: 10, ry: 5, srgb: false });

  // 2. 仓促凌乱的逃生马车双辙 + 急促脚印透明贴花
  const rutC = makeCanvas(1024, 256);
  const rCtx = rutC.getContext('2d');
  rCtx.clearRect(0, 0, 1024, 256);
  const drawRutBand = (baseY, wobbleAmp, phase) => {
    rCtx.save();
    // 外侧压雪隆起冷白雪脊
    rCtx.strokeStyle = 'rgba(232,244,255,0.34)';
    rCtx.lineWidth = 34;
    rCtx.lineCap = 'round';
    rCtx.beginPath();
    for (let x = 0; x <= 1024; x += 16) {
      const y = baseY + Math.sin(x * 0.011 + phase) * wobbleAmp + Math.cos(x * 0.027) * 5;
      if (x === 0) rCtx.moveTo(x, y);
      else rCtx.lineTo(x, y);
    }
    rCtx.stroke();
    // 中央深陷冰泥暗沟
    rCtx.strokeStyle = 'rgba(42,58,86,0.74)';
    rCtx.lineWidth = 17;
    rCtx.stroke();
    rCtx.strokeStyle = 'rgba(26,34,48,0.62)';
    rCtx.lineWidth = 7;
    rCtx.stroke();
    rCtx.restore();
  };
  drawRutBand(78, 12, 0.2);
  drawRutBand(178, 14, 0.45);
  // 杂乱马蹄坑与逃亡足印
  const rngR = makeRng(88412);
  for (let i = 0; i < 64; i++) {
    const fx = 18 + i * 15.5 + (rngR() - 0.5) * 9;
    const fy = 128 + (i % 2 === 0 ? -18 : 18) + Math.sin(fx * 0.012) * 14 + (rngR() - 0.5) * 14;
    rCtx.fillStyle = 'rgba(34,48,74,0.58)';
    rCtx.beginPath();
    rCtx.ellipse(fx, fy, 7.5 + rngR() * 3.5, 4.2 + rngR() * 2, (rngR() - 0.5) * 0.5, 0, Math.PI * 2);
    rCtx.fill();
  }
  const wagonRutMap = wrapTex(rutC, { repeat: false, srgb: true });

  // 3. 贝阿特丽丝留信木桩削面纹理 + 发光刻痕箭标掩膜
  const signC = makeCanvas(256, 256);
  const sgCtx = signC.getContext('2d');
  const signEC = makeCanvas(256, 256);
  const sgeCtx = signEC.getContext('2d');
  sgCtx.fillStyle = '#8b6848';
  sgCtx.fillRect(0, 0, 256, 256);
  const rngW = makeRng(9123);
  for (let i = 0; i < 42; i++) {
    sgCtx.fillStyle = i % 2 === 0 ? 'rgba(60,38,22,0.22)' : 'rgba(215,180,140,0.16)';
    sgCtx.fillRect(rngW() * 256, 0, 3 + rngW() * 7, 256);
  }
  sgCtx.strokeStyle = '#3b2414';
  sgCtx.lineWidth = 10;
  sgCtx.strokeRect(5, 5, 246, 246);
  sgeCtx.fillStyle = '#000000';
  sgeCtx.fillRect(0, 0, 256, 256);
  const drawCarving = (ctx2d, strokeCol, widthMul) => {
    ctx2d.strokeStyle = strokeCol;
    ctx2d.fillStyle = strokeCol;
    ctx2d.lineWidth = 7 * widthMul;
    ctx2d.lineCap = 'round';
    ctx2d.lineJoin = 'round';
    // 指向东侧官道的大箭标
    ctx2d.beginPath();
    ctx2d.moveTo(42, 84);
    ctx2d.lineTo(206, 84);
    ctx2d.moveTo(166, 52);
    ctx2d.lineTo(210, 84);
    ctx2d.lineTo(166, 116);
    ctx2d.stroke();
    // 贝阿特丽丝短剑急刻的维斯特利亚暗语记号（三道剑痕与双星标）
    ctx2d.lineWidth = 4.5 * widthMul;
    ctx2d.beginPath();
    ctx2d.moveTo(56, 152);
    ctx2d.lineTo(198, 152);
    ctx2d.moveTo(74, 184);
    ctx2d.lineTo(182, 184);
    ctx2d.moveTo(128, 132);
    ctx2d.lineTo(128, 212);
    ctx2d.moveTo(106, 206);
    ctx2d.lineTo(128, 224);
    ctx2d.lineTo(150, 206);
    ctx2d.stroke();
  };
  drawCarving(sgCtx, '#2f1c0e', 1.15);
  drawCarving(sgeCtx, '#ffcc66', 1.0);
  const stakeCarveMap = wrapTex(signC, { repeat: false, srgb: true });
  const stakeCarveEmissive = wrapTex(signEC, { repeat: false, srgb: true });

  // 4. 维斯特利亚家族皇家蓝银丝绒缎带纹理
  const ribC = makeCanvas(256, 64);
  const rbCtx = ribC.getContext('2d');
  const rbGrad = rbCtx.createLinearGradient(0, 0, 0, 64);
  rbGrad.addColorStop(0, '#122b66');
  rbGrad.addColorStop(0.5, '#1e4db7');
  rbGrad.addColorStop(1, '#0f2354');
  rbCtx.fillStyle = rbGrad;
  rbCtx.fillRect(0, 0, 256, 64);
  // 银白霜线滚边
  rbCtx.fillStyle = '#dbeafe';
  rbCtx.fillRect(0, 5, 256, 5);
  rbCtx.fillRect(0, 54, 256, 5);
  rbCtx.fillStyle = 'rgba(186,230,253,0.7)';
  for (let x = 22; x < 248; x += 38) {
    rbCtx.beginPath();
    rbCtx.moveTo(x, 20);
    rbCtx.lineTo(x + 9, 32);
    rbCtx.lineTo(x, 44);
    rbCtx.lineTo(x - 9, 32);
    rbCtx.closePath();
    rbCtx.fill();
  }
  const ribbonMap = wrapTex(ribC, { repeat: false, srgb: true });

  // 5. 远景燃烧的维斯特利亚公爵府哥特焦黑立面与喷火高窗纹理
  const mC = makeCanvas(512, 256);
  const mCtx = mC.getContext('2d');
  const mEC = makeCanvas(512, 256);
  const meCtx = mEC.getContext('2d');
  mCtx.fillStyle = '#12151f';
  mCtx.fillRect(0, 0, 512, 256);
  meCtx.fillStyle = '#000000';
  meCtx.fillRect(0, 0, 512, 256);
  const rngM = makeRng(6651);
  // 两排哥特尖拱高窗（炽黄火芯 + 赤橙火舌外溢）
  const winRows = [68, 168];
  winRows.forEach((wy, rIdx) => {
    for (let c = 0; c < 11; c++) {
      const wx = 26 + c * 44;
      const lit = rngM() > 0.12;
      if (!lit) continue;
      const intensity = 0.72 + rngM() * 0.28;
      const wg = meCtx.createRadialGradient(wx + 12, wy + 22, 2, wx + 12, wy + 22, 30);
      wg.addColorStop(0, '#fff7cc');
      wg.addColorStop(0.35, '#ff981a');
      wg.addColorStop(0.75, `rgba(235,52,16,${intensity})`);
      wg.addColorStop(1, 'rgba(120,16,8,0)');
      meCtx.fillStyle = wg;
      meCtx.beginPath();
      meCtx.moveTo(wx, wy + 44);
      meCtx.lineTo(wx, wy + 12);
      meCtx.quadraticCurveTo(wx + 12, wy - 10, wx + 24, wy + 12);
      meCtx.lineTo(wx + 24, wy + 44);
      meCtx.closePath();
      meCtx.fill();
      mCtx.fillStyle = '#ff7b24';
      mCtx.fillRect(wx + 2, wy + 8, 20, 34);
      // 破碎窗棂黑影
      meCtx.strokeStyle = '#1a0a06';
      meCtx.lineWidth = rIdx === 0 ? 2.5 : 3;
      meCtx.beginPath();
      meCtx.moveTo(wx + 12, wy);
      meCtx.lineTo(wx + 12, wy + 44);
      meCtx.moveTo(wx, wy + 24);
      meCtx.lineTo(wx + 24, wy + 24);
      meCtx.stroke();
    }
  });
  const manorFacadeMap = wrapTex(mC, { repeat: false, srgb: true });
  const manorFacadeEmissive = wrapTex(mEC, { repeat: false, srgb: true });

  // 6. 翻滚浓烟云团柔边贴图
  const smkC = makeCanvas(128, 128);
  const skCtx = smkC.getContext('2d');
  const rngK = makeRng(4419);
  for (let i = 0; i < 8; i++) {
    const cx = 64 + (rngK() - 0.5) * 34;
    const cy = 64 + (rngK() - 0.5) * 30;
    const rr = 28 + rngK() * 26;
    const g = skCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    g.addColorStop(0, 'rgba(42,36,44,0.68)');
    g.addColorStop(0.55, 'rgba(28,24,32,0.34)');
    g.addColorStop(1, 'rgba(20,18,26,0)');
    skCtx.fillStyle = g;
    skCtx.beginPath();
    skCtx.arc(cx, cy, rr, 0, Math.PI * 2);
    skCtx.fill();
  }
  const smokePuffMap = wrapTex(smkC, { repeat: false, srgb: true });

  return {
    snowMap,
    snowRough,
    wagonRutMap,
    stakeCarveMap,
    stakeCarveEmissive,
    ribbonMap,
    manorFacadeMap,
    manorFacadeEmissive,
    smokePuffMap,
  };
}

/* ============================================================================
 * Pass 3 · 自定义 GLSL 着色器构建器（火海天穹 + 冲天烈焰 + 六芒霜纹冰盾）
 * ============================================================================ */
function createFireSkyShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uWind: { value: 0.65 },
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
      uniform float uWind;
      varying vec2 vUv;
      float waveNoise(vec2 p) {
        return sin(p.x * 3.1 + uTime * 0.7) * cos(p.y * 2.7 - uTime * 0.9) * 0.5
             + sin(p.x * 7.4 - uTime * 1.4 + p.y * 4.2) * 0.25
             + cos(p.x * 13.0 + p.y * 8.5 - uTime * 2.1) * 0.15;
      }
      void main() {
        vec2 c = vUv - vec2(0.52, 0.06);
        float radial = length(vec2(c.x * 1.22, c.y * 1.45));
        float n = waveNoise(vec2(vUv.x * 3.2 - uTime * 0.14 * uWind, vUv.y * 2.8 - uTime * 0.28));
        float glow = exp(-radial * radial * (3.1 - n * 0.55));
        float horizFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float topFade = smoothstep(1.0, 0.18, vUv.y);
        float pulse = 0.88 + 0.12 * sin(uTime * 3.7 + n * 2.5);
        vec3 colDeep = vec3(0.75, 0.11, 0.04);
        vec3 colMid  = vec3(1.00, 0.36, 0.07);
        vec3 colCore = vec3(1.00, 0.78, 0.32);
        vec3 col = mix(colDeep, colMid, smoothstep(0.12, 0.58, glow));
        col = mix(col, colCore, smoothstep(0.58, 0.95, glow));
        float alpha = clamp(glow * horizFade * topFade * pulse * 0.88 * uIntensity, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

function createVolumetricFlameShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uWind: { value: 0.65 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = pow(uv.y, 1.55);
        p.x += sin(uTime * 3.4 + position.y * 0.45) * 0.65 * sway + uWind * 1.35 * sway;
        p.z += cos(uTime * 2.9 + position.x * 0.5) * 0.25 * sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float turb = sin(x * 7.5 + y * 9.0 - uTime * 6.2) * 0.16
                   + cos(x * 13.0 - y * 14.0 + uTime * 8.4) * 0.09;
        float width = mix(0.86, 0.12, pow(y, 0.78));
        float shape = 1.0 - smoothstep(width * 0.45, width, abs(x + turb * (0.35 + y)));
        float vMask = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.52, 1.0, y + turb * 0.4));
        float licks = 0.65 + 0.35 * sin(y * 16.0 - uTime * 9.5 + x * 6.0);
        float core = shape * vMask * licks;
        vec3 cRed = vec3(0.95, 0.18, 0.03);
        vec3 cOrg = vec3(1.00, 0.52, 0.10);
        vec3 cHot = vec3(1.00, 0.92, 0.62);
        vec3 col = mix(cRed, cOrg, smoothstep(0.15, 0.55, core));
        col = mix(col, cHot, smoothstep(0.62, 0.96, core * (1.15 - y * 0.65)));
        float alpha = clamp(core * 0.92 * uIntensity, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

function createFrostShieldShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uPower: { value: 1.0 },
      uImpact0: { value: new THREE.Vector4(0, 1.5, -2.5, -10) },
      uImpact1: { value: new THREE.Vector4(1.4, 2.0, -2.0, -10) },
      uImpact2: { value: new THREE.Vector4(-1.3, 1.8, -2.1, -10) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPower;
      uniform vec4 uImpact0;
      uniform vec4 uImpact1;
      uniform vec4 uImpact2;
      varying vec3 vLocalPos;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      // 精确六边形蜂窝距离场
      float hexDist(vec2 p) {
        p = abs(p);
        return max(dot(p, normalize(vec2(1.0, 1.73205))), p.x);
      }
      float hexGrid(vec2 uv) {
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = 0.5 - hexDist(gv);
        return smoothstep(0.08, 0.015, d);
      }
      float impactWave(vec3 p, vec4 imp) {
        float age = uTime - imp.w;
        if (age < 0.0 || age > 1.35) return 0.0;
        float dist = distance(p, imp.xyz);
        float radius = age * 2.6;
        float ring = smoothstep(0.26, 0.0, abs(dist - radius));
        float flash = exp(-dist * dist * 3.8) * max(0.0, 1.0 - age * 2.6);
        return (ring * (1.0 - age / 1.35) + flash * 1.4);
      }

      void main() {
        if (uOpacity <= 0.004) discard;
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.15);

        // 球面展开六角冰晶网格坐标
        float ang = atan(vLocalPos.x, vLocalPos.z);
        vec2 hexUv = vec2(ang * 3.6 + uTime * 0.14, vLocalPos.y * 2.55);
        float hexEdge = hexGrid(hexUv);
        float scan = 0.72 + 0.28 * sin(vLocalPos.y * 5.0 - uTime * 4.2);

        // 火星撞击激发的炽金-冰蓝冲击涟漪
        float imp = impactWave(vLocalPos, uImpact0)
                  + impactWave(vLocalPos, uImpact1)
                  + impactWave(vLocalPos, uImpact2);

        vec3 iceBase = vec3(0.24, 0.76, 1.00);
        vec3 iceHot  = vec3(0.84, 0.97, 1.00);
        vec3 goldHit = vec3(1.00, 0.72, 0.28);

        vec3 col = mix(iceBase, iceHot, clamp(fresnel * 0.8 + hexEdge * 0.65, 0.0, 1.0));
        col = mix(col, goldHit, clamp(imp * 0.72, 0.0, 0.85));
        col *= (0.95 + 0.28 * uPower);

        float baseFade = smoothstep(-0.05, 0.38, vLocalPos.y);
        float alpha = (fresnel * 0.72 + hexEdge * 0.42 * scan + 0.1 + imp * 0.78) * baseFade * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  }));
}

/* ============================================================================
 * 场景主体构建入口
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(40927);

  const tex = createCustomTextures(THREE, tracker);
  const glowTex = worldTex?.glowDisc?.() || null; // 共享贴图：绝不传入 tracker.tex()

  // 安全读取共享 PBR 纹理通道（可选链兜底，共享贴图绝不写入 tracker.tex）
  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const ashlarPbr = safePbr('ashlar');
  const cobblePbr = safePbr('cobble');
  const walnutPbr = safePbr('walnut');
  const ironPbr = safePbr('iron');
  const stoneNormFallback = texLib?.courtyardStone?.normalMap || null;

  const pbrProps = (pbr, { normalScale = 0.55, useRoughness = true, fallbackNorm = null } = {}) => {
    const out = {};
    const nm = pbr?.normalMap || fallbackNorm;
    if (nm) {
      out.normalMap = nm;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (useRoughness && pbr?.roughnessMap) {
      out.roughnessMap = pbr.roughnessMap;
    }
    return out;
  };

  // 通用 PBR 材质（均经 tracker.mat 追踪）
  const snowTerrainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0fc,
    map: tex.snowMap,
    roughnessMap: tex.snowRough,
    roughness: 0.72,
    metalness: 0.08,
  }));
  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35435b,
    ...pbrProps(cobblePbr, { normalScale: 0.65, fallbackNorm: stoneNormFallback }),
    roughness: 0.84,
    metalness: 0.1,
    flatShading: true,
  }));
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8f3ff,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const gateStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea2be,
    map: worldTex?.stoneWall?.('porcelain') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.68, fallbackNorm: stoneNormFallback }),
    roughness: 0.66,
    metalness: 0.09,
  }));
  const gateTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbdcee4,
    ...pbrProps(ashlarPbr, { normalScale: 0.45 }),
    roughness: 0.54,
    metalness: 0.12,
  }));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281d,
    ...pbrProps(walnutPbr, { normalScale: 0.52 }),
    roughness: 0.84,
  }));
  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221916,
    ...pbrProps(walnutPbr, { normalScale: 0.65 }),
    roughness: 0.92,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    ...pbrProps(ironPbr, { normalScale: 0.48 }),
    roughness: 0.38,
    metalness: 0.86,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    ...pbrProps(ironPbr, { normalScale: 0.25 }),
    roughness: 0.32,
    metalness: 0.86,
  }));

  // 戏剧电影级雪夜冷月主光（与远景冲天火海形成强烈冷暖明暗 Chiaroscuro 对撞）
  const moonHemiLight = new THREE.HemisphereLight(0x5282c8, 0x0b1020, 0.58);
  const moonDirLight = new THREE.DirectionalLight(0x9bc5ff, 0.86);
  moonDirLight.position.set(-14, 18, 16);
  group.add(moonHemiLight, moonDirLight);

  /* --------------------------------------------------------------------------
   * Pass 1 · 精制：起伏厚雪地貌、马车双辙、三层寒松密林与悬崖视野布局
   * -------------------------------------------------------------------------- */
  // 统一世界坐标雪坡高度采样函数：确保 walkBounds [-20..20, -2.4..3.0] 平整可走，
  // 同时让松林、巨石与悬崖观望台精准贴合起伏地貌
  const GROUND_Z_OFFSET = -3.0;
  function sampleGroundY(wx, wz) {
    let y = 0;
    if (wz < -2.65) {
      const d = -2.65 - wz;
      // 正中悬崖观望窗口 (x in [-4, 8]) 略微下切形成观望崖沿，两侧高起为寒松雪岭
      const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
      y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
      if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
    } else if (wz > 3.25) {
      y += Math.min(1.4, (wz - 3.25) * 0.22);
    }
    if (wx < -19.6) {
      y += Math.min(3.8, (-19.6 - wx) * 0.42);
    }
    // 步行主径内抑制起伏防止遮挡脚面与地面光环
    const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
    y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
    return y;
  }

  const groundGeo = tracker.geo(new THREE.PlaneGeometry(66, 30, 76, 30));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const wx = gPos.getX(i);
    const wz = gPos.getZ(i) + GROUND_Z_OFFSET;
    gPos.setY(i, sampleGroundY(wx, wz));
  }
  groundGeo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(groundGeo, snowTerrainMat);
  groundMesh.position.set(0, -0.02, GROUND_Z_OFFSET);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // 逃生马车双辙与急促逃亡脚印（自左暗门方向蜿蜒冲向右侧官道）
  const rutMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.wagonRutMap,
    transparent: true,
    opacity: 0.92,
    roughness: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const rutSegs = [
    { x: -13.2, z: 0.15, w: 12.2, d: 2.35, ry: -0.05 },
    { x: -1.6, z: 0.55, w: 13.0, d: 2.45, ry: -0.02 },
    { x: 10.6, z: 0.48, w: 13.8, d: 2.4, ry: 0.04 },
  ];
  rutSegs.forEach((s) => {
    const plane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(s.w, s.d)), rutMat);
    plane.rotation.x = -Math.PI * 0.5;
    plane.rotation.z = s.ry;
    plane.position.set(s.x, 0.025, s.z);
    group.add(plane);
  });

  // 22 棵错落高精覆雪寒松（全部采用多层羽状交叉针叶枝卡 + 覆雪根盘，彻底零 6 边圆锥路障！）
  const pineTrees = [];
  const pineSpecs = [
    [-21.5, -3.4, 1.25], [-17.8, -5.2, 1.15], [-14.2, -4.4, 1.32],
    [-11.4, -6.8, 1.18], [-8.2, -5.4, 1.05], [-5.4, -6.2, 0.96],
    [-15.6, 4.4, 0.92], [-7.4, 4.9, 0.86], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [8.8, -5.6, 1.12], [11.6, -4.5, 1.28],
    [14.8, -6.4, 1.16], [17.6, -4.6, 1.3], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -8.8, 1.35], [10.4, -9.2, 1.1],
    [-13.5, -11.4, 1.48], [-8.6, -12.6, 1.42], [14.2, -11.8, 1.45], [18.8, -11.0, 1.5],
  ];
  const pineMoundGeo = tracker.geo(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52));
  pineSpecs.forEach(([tx, tz, sc], idx) => {
    const gy = sampleGroundY(tx, tz);
    const tree = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: idx + 7 });
    tree.group.position.set(tx, gy - 0.12, tz);
    // 树根覆雪隆丘与低矮侧伸枯松枝，增强林下自然厚重感
    const rootDrift = new THREE.Mesh(pineMoundGeo, snowCapMat);
    rootDrift.position.set(tx, gy - 0.08, tz);
    rootDrift.scale.set(sc * 0.92, sc * 0.34, sc * 0.88);
    group.add(tree.group, rootDrift);
    pineTrees.push(tree);
  });

  // 散落覆雪巨石、风蚀雪丘与折断树枝（Pass 2 再精细化层次）
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(1, 0));
  const rockSpecs = [
    [-16.4, 0.35, -3.4, 1.4, 0.9, 1.1], [-12.2, 0.25, -3.8, 1.1, 0.72, 0.95],
    [-6.2, 0.22, -3.4, 0.95, 0.62, 0.85], [4.6, 0.28, -3.5, 1.25, 0.7, 0.95],
    [9.8, 0.3, -3.4, 1.35, 0.82, 1.05], [15.4, 0.25, -3.2, 1.2, 0.74, 0.92],
    [-13.8, 0.18, 3.6, 0.9, 0.55, 0.8], [3.2, 0.2, 3.8, 0.82, 0.5, 0.75],
    [16.2, 0.22, 3.7, 1.05, 0.6, 0.85],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const baseY = sampleGroundY(rx, rz) + ry - 0.12;
    const rock = new THREE.Mesh(rockGeo, cliffRockMat);
    rock.position.set(rx, baseY, rz);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.88, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55)), snowCapMat);
    cap.position.set(rx, baseY + sy * 0.32, rz);
    cap.scale.set(sx * 0.92, sy * 0.52, sz * 0.88);
    group.add(rock, cap);
  });

  // 折断的枯松枝与悬崖观望矮石桩、残破木栅
  const branchSpecs = [
    [-14.5, 0.08, -1.9, 0.35], [-5.2, 0.08, 2.35, -0.52],
    [5.8, 0.08, 2.25, 0.78], [14.2, 0.08, -1.85, -0.25],
  ];
  branchSpecs.forEach(([bx, by, bz, rot]) => {
    const bGroup = new THREE.Group();
    const main = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.08, 1.45, 6)), darkWoodMat);
    main.rotation.z = Math.PI * 0.48;
    const fork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.045, 0.62, 5)), darkWoodMat);
    fork.position.set(0.28, 0.14, 0.12);
    fork.rotation.set(0.3, 0.2, 0.9);
    bGroup.add(main, fork);
    bGroup.position.set(bx, by, bz);
    bGroup.rotation.y = rot;
    group.add(bGroup);
  });

  // 观望悬崖边缘的旧石护桩与覆雪木栏残段（x: -0.2 ~ 4.4, z: -2.95）
  for (let i = 0; i < 4; i++) {
    const px = -0.1 + i * 1.45;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.92, 0.22)), cliffRockMat);
    post.position.set(px, 0.44, -2.95);
    const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.1, 0.26)), snowCapMat);
    pCap.position.set(px, 0.94, -2.95);
    group.add(post, pCap);
    if (i < 3 && i !== 1) {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.08, 0.09)), darkWoodMat);
      rail.position.set(px + 0.72, 0.68, -2.95);
      rail.rotation.z = i === 2 ? -0.16 : 0.03;
      group.add(rail);
    }
  }

  // 三处幽蓝寒冰晶簇（呼应希尔维亚冰系魔力）
  const crystalPositions = [[-17.2, -1.9, 0.72], [0.2, -2.55, 0.62], [3.5, -2.6, 0.58]];
  crystalPositions.forEach(([cx, cz, sc]) => {
    const cr = H.createCrystalCluster(tracker, { scale: sc, color: 0x7dd3fc, emissive: 0x0284c7 });
    cr.group.position.set(cx, 0.02, cz);
    group.add(cr.group);
  });

  /* --------------------------------------------------------------------------
   * 3 个权威出口实体建筑（与 H.buildPortalsFromMeta 坐标 100% 精准对齐）
   * -------------------------------------------------------------------------- */
  const portalOverrides = {
    secret: { x: -18.8, z: -0.6, spawnX: -16.6, spawnZ: 0.2, color: 0x7dd3fc, radius: 2.3 },
    graveyard_manor: { x: -1.8, z: -2.1, spawnX: -1.8, spawnZ: -0.5, color: 0xa5b4fc, radius: 2.3 },
    road: { x: 18.8, z: 0.5, spawnX: 16.4, spawnZ: 0.7, color: 0xfbbf24, radius: 2.3 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // 首次加载时站于中央偏左雪径，一眼直击远方燃烧公爵府、左侧提灯与右侧雪辙
  spawns.default = [-4.2, 0.8];

  // 出口 1 实体：左侧半山岩崖被厚雪与垂藤半遮的隐秘石暗门（secret）
  const secretDoorGroup = new THREE.Group();
  secretDoorGroup.position.set(-20.4, 0, -0.75);
  secretDoorGroup.rotation.y = Math.PI * 0.42;
  const cliffBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 5.8, 3.4)), cliffRockMat);
  cliffBlock.position.set(0, 2.7, -1.2);
  const cliffSnowTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.8, 0.65, 3.6)), snowCapMat);
  cliffSnowTop.position.set(0, 5.65, -1.15);
  const archFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.34, 8, 18, Math.PI)), cliffRockMat);
  archFrame.position.set(0, 2.15, 0.45);
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.46, 2.3, 0.65));
  const jL = new THREE.Mesh(jambGeo, cliffRockMat);
  jL.position.set(-1.38, 1.15, 0.45);
  const jR = jL.clone();
  jR.position.x = 1.38;
  // 半推开的厚重石门扉
  const stoneDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 2.75, 0.28)), cliffRockMat);
  stoneDoorLeaf.position.set(-0.28, 1.45, 0.52);
  stoneDoorLeaf.rotation.y = 0.26;
  // 门缝中透出的地下魔晶幽蓝冷光
  const secretGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 2.65)), secretGlowMat);
  crackPlane.position.set(0.74, 1.42, 0.38);
  const secretHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x5fd4ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const secretHalo = new THREE.Sprite(secretHaloMat);
  secretHalo.position.set(0.74, 1.5, 0.72);
  secretHalo.scale.set(3.2, 3.6, 1);
  const secretLight = new THREE.PointLight(0x5fd4ff, 2.6, 10, 1.6);
  secretLight.position.set(0.7, 1.6, 1.1);
  // 门楣垂落覆霜藤蔓
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a454d, roughness: 0.86 }));
  for (let v = 0; v < 5; v++) {
    const vine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.015, 1.0 + (v % 3) * 0.45, 5)), vineMat);
    vine.position.set(-1.1 + v * 0.52, 3.15 - (v % 2) * 0.25, 0.72);
    vine.rotation.z = (v - 2) * 0.08;
    secretDoorGroup.add(vine);
  }
  // 门缝溢出飘浮的幽蓝魔晶微尘（呼应地下暗河秘道）
  const secretMotes = [];
  const secretMoteMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let m = 0; m < 10; m++) {
    const sp = new THREE.Sprite(secretMoteMat);
    const sc = 0.22 + (m % 3) * 0.1;
    sp.scale.set(sc, sc, 1);
    secretDoorGroup.add(sp);
    secretMotes.push({ sp, phase: m / 10, seed: m * 1.73 });
  }
  secretDoorGroup.add(cliffBlock, cliffSnowTop, archFrame, jL, jR, stoneDoorLeaf, crackPlane, secretHalo, secretLight);
  group.add(secretDoorGroup);

  // 出口 2 实体：中后西林荒径岔口 + 覆雪斑驳旧石路标（graveyard_manor）
  const westPathGroup = new THREE.Group();
  westPathGroup.position.set(-1.8, 0, -2.55);
  // 踏脚青石径延伸进寒雾深处
  for (let s = 0; s < 5; s++) {
    const stepStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.55 - s * 0.04, 0.62 - s * 0.04, 0.1, 7)), cliffRockMat);
    stepStone.position.set(Math.sin(s * 0.7) * 0.35, 0.04, -s * 1.15);
    westPathGroup.add(stepStone);
  }
  // 覆雪斑驳旧石路标
  const obeliskBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.34, 0.68)), cliffRockMat);
  obeliskBase.position.set(-1.15, 0.17, -0.35);
  const obeliskShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 2.05, 0.32)), cliffRockMat);
  obeliskShaft.position.set(-1.15, 1.32, -0.35);
  obeliskShaft.rotation.z = 0.05;
  const obeliskCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.38, 0.42, 4)), snowCapMat);
  obeliskCap.position.set(-1.2, 2.52, -0.35);
  obeliskCap.rotation.y = Math.PI * 0.25;
  // 指向西林引水渠与墓园的木箭牌
  const arrowSign = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.26, 0.08)), darkWoodMat);
  arrowSign.position.set(-0.68, 1.85, -0.18);
  arrowSign.rotation.y = -0.32;
  const westLantern = H.createStoneLantern(tracker, { height: 1.45, color: 0xa5b4fc, withLight: true });
  westLantern.group.position.set(1.22, 0, -0.45);
  westPathGroup.add(obeliskBase, obeliskShaft, obeliskCap, arrowSign, westLantern.group);
  group.add(westPathGroup);

  // 出口 3 实体：右侧远行雪道 + 两盏被风吹斜的木路桩与倔强风灯（road）
  const roadExitGroup = new THREE.Group();
  roadExitGroup.position.set(19.6, 0, 0.45);
  const roadRibbons = [];
  [
    { x: -0.3, z: -1.55, tiltZ: -0.16, h: 2.85, lamp: true },
    { x: 0.35, z: 1.65, tiltZ: -0.22, h: 2.55, lamp: false },
  ].forEach((cfg) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(cfg.x, 0, cfg.z);
    pGrp.rotation.z = cfg.tiltZ;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, cfg.h, 7)), darkWoodMat);
    pole.position.y = cfg.h * 0.5;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.08, 0.08)), darkWoodMat);
    arm.position.set(0.32, cfg.h - 0.35, 0);
    pGrp.add(pole, arm);
    // 随狂风猎猎摆动的指引麻布条
    const cloth = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.75, 0.18, 6, 1)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.9, side: THREE.DoubleSide }))
    );
    cloth.position.set(-0.36, cfg.h - 0.58, 0);
    pGrp.add(cloth);
    roadRibbons.push(cloth);
    if (cfg.lamp) {
      const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 2.2,
      }));
      const lCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 6)), lampGlassMat);
      lCage.position.set(0.62, cfg.h - 0.62, 0);
      const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), wroughtIronMat);
      lCap.position.set(0.62, cfg.h - 0.4, 0);
      const lLight = new THREE.PointLight(0xfbbf24, 2.8, 12, 1.6);
      lLight.position.set(0.62, cfg.h - 0.62, 0.25);
      const lHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      lHalo.position.set(0.62, cfg.h - 0.62, 0);
      lHalo.scale.set(2.4, 2.4, 1);
      pGrp.add(lCage, lCap, lLight, lHalo);
      roadExitGroup.userData.roadLight = lLight;
      roadExitGroup.userData.roadHalo = lHalo;
      roadExitGroup.userData.lampGlassMat = lampGlassMat;
    }
    roadExitGroup.add(pGrp);
  });
  group.add(roadExitGroup);

  /* --------------------------------------------------------------------------
   * 中景戏剧取景框：维斯特利亚公爵府锻铁庄园大门（卷草铁艺矛头 + 石雕门柱 + 残垣围墙）
   * 选址 x: 2.4, z: -7.6（完美避开左侧 x: -1.8 西林踏石与前景全部通行区，将燃烧主堡框于门洞中央）
   * -------------------------------------------------------------------------- */
  const manorGateGroup = new THREE.Group();
  const gateBaseY = Math.min(sampleGroundY(-0.8, -7.6), sampleGroundY(5.6, -7.6));
  manorGateGroup.position.set(2.4, gateBaseY, -7.6);
  group.add(manorGateGroup);

  const gateLanterns = [];
  const gateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.032, 6, 5));
  const gateScrollGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.026, 6, 14, Math.PI * 1.48));
  const gateSmallScrollGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.02, 6, 12, Math.PI * 1.35));

  // 构建高大 4.4m 哥特石雕门柱（阶梯底座 + 交错隅石 + 家徽浮雕盾 + 挑出雕花檐帽 + 覆雪尖塔顶饰 + 侧挂壁灯）
  const buildCarvedGatePier = (px, sideSign) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, 0);
    // 深扎雪坡的承台底座（向下延伸 2.2m 绝对不悬空）
    const subFooting = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 2.2, 1.56)), cliffRockMat);
    subFooting.position.y = -1.1;
    const baseStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 1.48)), cliffRockMat);
    baseStep1.position.y = 0.21;
    const baseStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.34, 1.26)), gateTrimMat);
    baseStep2.position.y = 0.58;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 3.05, 1.04)), gateStoneMat);
    shaft.position.y = 2.22;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pier.add(subFooting, baseStep1, baseStep2, shaft);

    // 门柱四角交错立体隅石（Quoins）
    for (let qi = 0; qi < 6; qi++) {
      const qy = 0.94 + qi * 0.48;
      const wideX = qi % 2 === 0;
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        const qb = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(wideX ? 0.38 : 0.24, 0.34, wideX ? 0.24 : 0.38)),
          gateTrimMat
        );
        qb.position.set(sx * 0.44, qy, sz * 0.44);
        pier.add(qb);
      });
    }

    // 门柱正面凹框与维斯特利亚雪花纹章石雕盾牌
    const panelRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 1.55, 0.08)), cliffRockMat);
    panelRecess.position.set(0, 2.25, 0.51);
    const shieldMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.2, 0.1, 6)), gateTrimMat);
    shieldMedallion.rotation.x = Math.PI * 0.5;
    shieldMedallion.position.set(0, 2.38, 0.56);
    const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.028, 6, 12)), brassMat);
    shieldRim.position.set(0, 2.38, 0.6);
    pier.add(panelRecess, shieldMedallion, shieldRim);

    // 多层挑出雕花檐口帽石 + 覆雪哥特四棱石雕顶饰
    const neck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.18, 1.18)), gateTrimMat);
    neck.position.y = 3.78;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 1.42)), gateTrimMat);
    cornice.position.y = 3.98;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.22, 1.06)), gateStoneMat);
    plinthCap.position.y = 4.2;
    const finialBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.38, 8)), gateTrimMat);
    finialBase.position.y = 4.5;
    const finialSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.36, 0)), gateTrimMat);
    finialSpire.scale.set(0.82, 1.45, 0.82);
    finialSpire.position.y = 4.98;
    const pierSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.14, 1.36)), snowCapMat);
    pierSnow.position.y = 4.14;
    pier.add(neck, cornice, plinthCap, finialBase, finialSpire, pierSnow);

    // 门柱前侧锻铁挂钩壁灯（左冷右暖或双余火微颤）
    const lBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.58)), wroughtIronMat);
    lBracket.position.set(0, 3.32, 0.74);
    const lScroll = new THREE.Mesh(gateSmallScrollGeo, wroughtIronMat);
    lScroll.rotation.y = Math.PI * 0.5;
    lScroll.position.set(0, 3.16, 0.68);
    const lampPivot = new THREE.Group();
    lampPivot.position.set(0, 3.28, 0.98);
    const lampColorHex = sideSign < 0 ? 0xff9b38 : 0x7dd3fc;
    const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: sideSign < 0 ? 0xffedd5 : 0xe0f2fe,
      emissive: new THREE.Color(lampColorHex),
      emissiveIntensity: sideSign < 0 ? 2.2 : 1.5,
      roughness: 0.2,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.36, 6)), lampGlassMat);
    lBody.position.y = -0.24;
    const lRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.18, 6)), wroughtIronMat);
    lRoof.position.y = -0.02;
    const lGlow = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: lampColorHex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    lGlow.position.y = -0.24;
    lGlow.scale.set(2.1, 2.1, 1);
    lampPivot.add(lBody, lRoof, lGlow);
    pier.add(lBracket, lScroll, lampPivot);
    gateLanterns.push({ pivot: lampPivot, glassMat: lampGlassMat, glow: lGlow, isWarm: sideSign < 0 });

    manorGateGroup.add(pier);
  };
  buildCarvedGatePier(-3.4, -1);
  buildCarvedGatePier(3.4, 1);

  // 构建精雕锻铁庄园门扇（厚铁外框 + 9根竖栏 + 鸢尾花立体矛头 + 对称卷草铁艺涡纹 + 中央铸铁家徽环）
  const buildIronGateLeaf = (width = 3.05, height = 3.55, hingeSide = -1) => {
    const pivot = new THREE.Group();
    const dir = -hingeSide; // 从铰链指向门中缝的方向 (+1 左扇, -1 右扇)
    const cx = dir * (width * 0.5);

    // 外框立柱与三道横梁
    const stileHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, height, 0.1)), wroughtIronMat);
    stileHinge.position.set(dir * 0.05, height * 0.5 + 0.12, 0);
    const stileMeet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, height + 0.28, 0.1)), wroughtIronMat);
    stileMeet.position.set(dir * (width - 0.05), height * 0.5 + 0.26, 0);
    pivot.add(stileHinge, stileMeet);

    [0.26, 1.38, 2.96, height + 0.08].forEach((ry, idx) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, idx === 3 ? 0.09 : 0.075, 0.08)), wroughtIronMat);
      rail.position.set(cx, ry, 0);
      pivot.add(rail);
      for (let rv = 1; rv <= 4; rv++) {
        const rivet = new THREE.Mesh(gateRivetGeo, brassMat);
        rivet.position.set(dir * (width * (rv / 5)), ry, 0.045);
        pivot.add(rivet);
      }
    });

    // 9 根立杆 + 顶部弧升高度的锻铁鸢尾花矛头（Fleur-de-lis spearheads）
    const barCount = 9;
    for (let i = 1; i < barCount; i++) {
      const t = i / barCount;
      const bx = dir * (t * width);
      const archLift = t * 0.36; // 靠近门中缝逐渐抬高呈哥特拱势
      const barH = height + archLift;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, barH, 6)), wroughtIronMat);
      bar.position.set(bx, barH * 0.5 + 0.12, 0);
      // 立体鸢尾矛头：中央矛尖 + 双侧外撇锻铁倒刺花瓣 + 铜环颈箍
      const spearY = barH + 0.22;
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.28, 4)), wroughtIronMat);
      tip.position.set(bx, spearY, 0);
      const petalL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.16, 4)), wroughtIronMat);
      petalL.position.set(bx - 0.055, spearY - 0.08, 0);
      petalL.rotation.z = 0.62;
      const petalR = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.16, 4)), wroughtIronMat);
      petalR.position.set(bx + 0.055, spearY - 0.08, 0);
      petalR.rotation.z = -0.62;
      const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.012, 5, 10)), brassMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.set(bx, spearY - 0.15, 0);
      pivot.add(bar, tip, petalL, petalR, neckRing);
    }

    // 中部与上部的对称锻铁卷草铁艺涡纹（C/S Scrolls）+ 中心圆形铸铁花环纹章
    [0.82, 2.18, 3.25].forEach((sy, rowIdx) => {
      for (let s = 0; s < 4; s++) {
        const sx = dir * (0.45 + s * 0.72);
        const scA = new THREE.Mesh(rowIdx === 1 ? gateScrollGeo : gateSmallScrollGeo, wroughtIronMat);
        scA.position.set(sx, sy, 0);
        scA.rotation.z = (s % 2 === 0 ? 0.45 : -2.55);
        pivot.add(scA);
      }
    });
    const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.038, 8, 22)), wroughtIronMat);
    crestRing.position.set(cx, 2.18, 0.02);
    const crestInner = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), brassMat);
    crestInner.position.set(cx, 2.18, 0.03);
    crestInner.scale.set(0.95, 1.3, 0.35);
    pivot.add(crestRing, crestInner);

    return pivot;
  };

  // 左扇仓促撞开大敞，右扇半掩微晃（在 update 中随寒风微微咯吱摆动）
  const gateLeafL = buildIronGateLeaf(2.92, 3.45, -1);
  gateLeafL.position.set(-2.82, 0.12, 0);
  gateLeafL.rotation.y = 1.08;
  const gateLeafR = buildIronGateLeaf(2.92, 3.45, 1);
  gateLeafR.position.set(2.82, 0.12, 0);
  gateLeafR.rotation.y = -0.68;
  manorGateGroup.add(gateLeafL, gateLeafR);

  // 门柱顶跨越门洞的宏伟锻铁卷草门额拱顶（Overthrow Arch，右侧因火夜震荡略微倾裂）
  const overthrowArch = new THREE.Group();
  overthrowArch.position.set(0, 4.18, 0);
  const ovCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-3.0, 0, 0),
    new THREE.Vector3(0, 1.85, 0),
    new THREE.Vector3(3.0, -0.08, 0)
  );
  const ovMain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ovCurve, 26, 0.065, 8, false)), wroughtIronMat);
  const ovSubCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.75, -0.22, 0),
    new THREE.Vector3(0, 1.38, 0),
    new THREE.Vector3(2.75, -0.28, 0)
  );
  const ovSub = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ovSubCurve, 24, 0.04, 6, false)), wroughtIronMat);
  overthrowArch.add(ovMain, ovSub);
  for (let i = -3; i <= 3; i++) {
    const t = (i + 3.5) / 7;
    const pt = ovSubCurve.getPoint(t);
    const sc = new THREE.Mesh(gateScrollGeo, wroughtIronMat);
    sc.position.set(pt.x, pt.y + 0.16, 0);
    sc.rotation.z = i * 0.65;
    overthrowArch.add(sc);
  }
  // 门额顶心维斯特利亚锻铁皇冠盾饰
  const ovCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.055, 8, 20)), wroughtIronMat);
  ovCrestRing.position.set(0, 1.35, 0);
  const ovCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.28, 0)), brassMat);
  ovCrown.position.set(0, 1.98, 0);
  ovCrown.scale.set(0.85, 1.35, 0.4);
  overthrowArch.add(ovCrestRing, ovCrown);
  manorGateGroup.add(overthrowArch);

  // 右侧衔接庄园矮石围墙与锻铁矛头栅栏（x: +4.1 .. +10.4）+ 崩塌缺口碎石块
  const buildEstateWallSpan = (startX, spanLen, damaged = false) => {
    const wg = new THREE.Group();
    wg.position.set(startX + spanLen * 0.5, 0, 0);
    const wallH = damaged ? 1.12 : 1.48;
    const wallBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, wallH + 1.4, 0.66)), gateStoneMat);
    wallBody.position.y = (wallH - 1.4) * 0.5;
    const wallCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen + 0.1, 0.18, 0.82)), gateTrimMat);
    wallCap.position.y = wallH + 0.06;
    const wallSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.1, 0.72)), snowCapMat);
    wallSnow.position.y = wallH + 0.18;
    wg.add(wallBody, wallCap, wallSnow);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.06, 0.06)), wroughtIronMat);
    railTop.position.y = wallH + 1.32;
    if (damaged) railTop.rotation.z = -0.14;
    wg.add(railTop);
    const cnt = Math.max(4, Math.floor(spanLen * 2.1));
    for (let i = 0; i < cnt; i++) {
      const fx = -spanLen * 0.45 + (i / Math.max(1, cnt - 1)) * (spanLen * 0.9);
      if (damaged && i > cnt - 3) continue;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 6)), wroughtIronMat);
      bar.position.set(fx, wallH + 0.72, 0);
      const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.044, 0.18, 4)), wroughtIronMat);
      sp.position.set(fx, wallH + 1.44, 0);
      wg.add(bar, sp);
    }
    manorGateGroup.add(wg);
  };
  buildEstateWallSpan(4.0, 5.4, false);
  buildEstateWallSpan(9.4, 4.2, true);
  // 左侧远段庄园围墙（严格绕开 x = -1.8 的西林荒径出口，起于 local x = -7.8 即 world x = -5.4 以西）
  buildEstateWallSpan(-13.4, 5.4, true);

  // 庄园大门与围墙断口处的倾斜碎裂石块（Shattered Tilted Masonry Blocks）
  [
    [-4.3, 0.25, 0.65, 0.95, 0.56, 0.68, 0.22, 0.48, -0.35],
    [-4.95, 0.18, -0.45, 0.72, 0.44, 0.54, -0.3, -0.2, 0.42],
    [11.4, 0.28, 0.72, 1.15, 0.62, 0.78, 0.18, -0.62, 0.28],
    [12.3, 0.2, -0.32, 0.84, 0.5, 0.64, -0.25, 0.34, -0.46],
    [13.0, 0.16, 0.55, 0.66, 0.42, 0.58, 0.32, 0.85, 0.22],
  ].forEach(([bx, by, bz, sx, sy, sz, rx, ry, rz]) => {
    const blk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sx, sy, sz)), gateStoneMat);
    blk.position.set(bx, by, bz);
    blk.rotation.set(rx, ry, rz);
    blk.castShadow = true;
    blk.receiveShadow = true;
    manorGateGroup.add(blk);
  });

  // 门洞前雪地的红橙火光漫反射晕染层（强化雪夜冰火冷暖层次）
  const snowFireBounceMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowFireBounce = new THREE.Sprite(snowFireBounceMat);
  snowFireBounce.position.set(2.4, 0.85, -5.8);
  snowFireBounce.scale.set(16.5, 4.8, 1);
  group.add(snowFireBounce);

  /* --------------------------------------------------------------------------
   * 远景天际线核心奇观：连续起伏雪山脉（零 6 边圆锥！）+ 燃烧公爵府哥特立体建筑立面 + 红染天穹
   * -------------------------------------------------------------------------- */
  const backdropGroup = new THREE.Group();
  group.add(backdropGroup);

  // 连续程序化多峰雪山脊构建器（高细分起伏地形 + 冰蓝/火红冷暖顶点色渐变，彻底消灭 5/6 边圆锥路障！）
  const createAlpineRidgeMesh = ({
    width = 112,
    depth = 20,
    segX = 96,
    segZ = 16,
    baseY = -1.2,
    zPos = -32.5,
    peakScale = 12.5,
    seedOff = 0,
    fireBias = 1.0,
  }) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cValley = new THREE.Color(0x0c1324);
    const cSlope = new THREE.Color(0x1d2b48);
    const cSnowMoon = new THREE.Color(0x88b4e8);
    const cFireGlow = new THREE.Color(0xc93b1a);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nz = (z + depth * 0.5) / depth; // 0(后) .. 1(前)
      const ridgeEnv = Math.sin(Math.min(1, Math.max(0, nz)) * Math.PI);
      // 正中公爵府视野位置略成优雅鞍部，左右高耸雄伟阿尔卑斯式锯齿峰峦
      const valleyDip = 1.0 - 0.56 * Math.exp(-Math.pow((x - 1.5) / 14.5, 2));
      const h1 = Math.abs(Math.sin(x * 0.085 + seedOff) * 0.62 + Math.cos(x * 0.175 - seedOff * 0.7) * 0.38);
      const h2 = Math.abs(Math.sin(x * 0.31 + z * 0.14 + seedOff * 1.4)) * 0.26;
      const h3 = (Math.cos(x * 0.64 - z * 0.28 + seedOff * 2.1) * 0.5 + 0.5) * 0.11;
      const elev = Math.pow(h1 + h2 + h3, 1.28) * peakScale * ridgeEnv * valleyDip;
      pos.setY(i, elev);

      // 冷暖明暗层次顶点色：山脚深靛黑蓝 → 山腰冷岩 → 雪顶月白冰蓝，朝向中心火海侧映染炽橙绯红
      const hNorm = Math.min(1, elev / (peakScale * 0.92));
      cTmp.copy(cValley).lerp(cSlope, Math.min(1, hNorm * 1.65));
      if (hNorm > 0.45) {
        cTmp.lerp(cSnowMoon, (hNorm - 0.45) * 1.35);
      }
      const fireProximity = Math.exp(-Math.pow((x - 1.5) / 23.0, 2)) * (0.28 + 0.72 * hNorm) * fireBias;
      cTmp.lerp(cFireGlow, Math.min(0.68, fireProximity * 0.72));
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, baseY, zPos);
    return mesh;
  };

  // 双层连绵雪山脉（远峰高耸宏阔 + 近岭低伏过渡）
  const farAlpineRidge = createAlpineRidgeMesh({
    width: 118, depth: 22, segX: 100, segZ: 16, baseY: -0.8, zPos: -32.8, peakScale: 13.8, seedOff: 0.6, fireBias: 1.0,
  });
  const midAlpineRidge = createAlpineRidgeMesh({
    width: 96, depth: 14, segX: 76, segZ: 12, baseY: -1.4, zPos: -27.5, peakScale: 7.4, seedOff: 2.35, fireBias: 0.85,
  });
  backdropGroup.add(farAlpineRidge, midAlpineRidge);

  // 1. 红染雪夜天穹幕布（定制 GLSL ShaderMaterial）
  const fireSkyMat = createFireSkyShader(THREE, tracker);
  const fireSkyCurved = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(78, 36)), fireSkyMat);
  fireSkyCurved.position.set(1.5, 13.5, -36.5);
  backdropGroup.add(fireSkyCurved);

  // 2. 火光冲天的维斯特利亚公爵府立体哥特建筑群（深凹尖拱窗 + 隅石 + 雕花檐口 + 烧穿坡顶 + 碎裂斜石块）
  const manorGroup = new THREE.Group();
  manorGroup.position.set(1.5, 1.5, -26);

  const manorSilhouetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161926,
    map: worldTex?.stoneWall?.('dark') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.72, fallbackNorm: stoneNormFallback }),
    emissive: new THREE.Color(0x4a1208),
    emissiveIntensity: 0.34,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const manorTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d3245,
    ...pbrProps(ashlarPbr, { normalScale: 0.5 }),
    emissive: new THREE.Color(0x6b1d0c),
    emissiveIntensity: 0.36,
    roughness: 0.74,
    metalness: 0.12,
  }));
  const manorRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b0a10,
    roughness: 0.96,
  }));
  const manorFacadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c1b24,
    map: tex.manorFacadeMap,
    emissiveMap: tex.manorFacadeEmissive,
    emissive: new THREE.Color(0xff7722),
    emissiveIntensity: 2.35,
    roughness: 0.7,
  }));
  const windowFireCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd280,
    emissive: new THREE.Color(0xff6b1a),
    emissiveIntensity: 3.1,
    roughness: 0.22,
  }));
  const scorchedRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a2b,
    map: worldTex?.slateRoof?.('#1d2a44') || null,
    emissive: new THREE.Color(0x3b0f06),
    emissiveIntensity: 0.26,
    roughness: 0.78,
    metalness: 0.16,
  }));

  // 庄园自然起伏覆雪岩石山坡高台（替代呆板圆柱）
  const hillGeo = tracker.geo(new THREE.PlaneGeometry(36, 18, 36, 16));
  hillGeo.rotateX(-Math.PI * 0.5);
  const hPos = hillGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const hx = hPos.getX(i);
    const hz = hPos.getZ(i);
    const radial = Math.hypot(hx / 17.0, hz / 8.8);
    const mound = Math.max(0, 1.0 - radial * radial);
    const crag = Math.sin(hx * 0.45 + hz * 0.55) * 0.42 + Math.cos(hx * 0.95 - hz * 0.7) * 0.22;
    hPos.setY(i, -3.6 + mound * 3.85 + crag * mound);
  }
  hillGeo.computeVertexNormals();
  const manorHill = new THREE.Mesh(hillGeo, cliffRockMat);
  manorGroup.add(manorHill);

  // 辅助函数：公爵府立面深凹立体哥特尖拱窗（外挑石框 + 深凹壁 + 尖拱眉檐 + 锁心石 + 立体Y窗棂 + 灼烧火芯）
  const addGothicRecessedWindow = (parent, x, y, z, w = 1.45, h = 2.65, broken = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    // 深凹暗壁与内嵌炽烈火芯（严格分层：背板 0.02 → 火芯 0.08 → 窗棂 0.22 → 外挑石框 0.0..0.48）
    const recessBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.14, h + 0.18, 0.08)), manorRecessMat);
    recessBack.position.z = 0.02;
    const fireCore = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w * 0.9, h * 0.88)), windowFireCoreMat);
    fireCore.position.set(0, -0.02, 0.08);
    // 左右深凹石框壁与外凸附柱
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, h + 0.16, 0.48));
    const jL = new THREE.Mesh(jambGeo, manorTrimMat);
    jL.position.set(-w * 0.5 - 0.1, 0, 0.24);
    const jR = new THREE.Mesh(jambGeo, manorTrimMat);
    jR.position.set(w * 0.5 + 0.1, 0, 0.24);
    // 凸出石窗台与雕花托座
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.62, 0.24, 0.56)), manorTrimMat);
    sill.position.set(0, -h * 0.5 - 0.12, 0.28);
    // 哥特双斜弧尖拱眉檐（Pointed Arch Hood-Mould）+ 锁心石
    const archSpan = w * 0.68;
    const archL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archSpan, 0.22, 0.52)), manorTrimMat);
    archL.position.set(-w * 0.26, h * 0.5 + 0.28, 0.26);
    archL.rotation.z = 0.64;
    const archR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archSpan, 0.22, 0.52)), manorTrimMat);
    archR.position.set(w * 0.26, h * 0.5 + 0.28, 0.26);
    archR.rotation.z = -0.64;
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.44, 0.56)), manorTrimMat);
    keystone.position.set(0, h * 0.5 + 0.48, 0.3);
    // 立体哥特石窗棂（悬于火芯前方、石框内部，若被烈火炸裂则部分扭断缺失）
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, broken ? h * 0.62 : h, 0.14)), manorSilhouetteMat);
    mullion.position.set(0, broken ? -h * 0.18 : 0, 0.22);
    if (broken) mullion.rotation.z = 0.12;
    const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.96, 0.1, 0.14)), manorSilhouetteMat);
    transom.position.set(0, h * 0.12, 0.22);
    if (broken) transom.rotation.z = -0.18;
    wg.add(recessBack, fireCore, jL, jR, sill, archL, archR, keystone, mullion, transom);
    parent.add(wg);
  };

  // 辅助函数：立面立体交错隅石列（Alternating Ashlar Quoins）
  const addManorQuoins = (parent, x, z, y0, y1, sx, sz) => {
    const step = 0.68;
    const n = Math.floor((y1 - y0) / step);
    for (let i = 0; i < n; i++) {
      const wide = i % 2 === 0;
      const qw = wide ? 0.64 : 0.38;
      const qd = wide ? 0.38 : 0.64;
      const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.52, qd)), manorTrimMat);
      q.position.set(x + sx * (0.12 - qw * 0.5), y0 + i * step + 0.28, z + sz * (0.12 - qd * 0.5));
      parent.add(q);
    }
  };

  // (A) 主殿宏阔体量 + 勒脚底座 + 前凸中心礼仪主廊 + 雕花檐口 + 密集托座 + 崩缺雉堞
  const mainPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(15.2, 1.35, 5.2)), cliffRockMat);
  mainPlinth.position.set(0, 0.68, 0);
  const mainKeep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.2, 6.8, 4.6)), manorSilhouetteMat);
  mainKeep.position.set(0, 4.0, 0);
  const mainFacade = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(13.6, 5.9)), manorFacadeMat);
  mainFacade.position.set(0, 3.8, 2.315);
  // 水平层间雕花腰线 + 多层外挑雕花檐口
  const mainBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.8, 0.28, 5.05)), manorTrimMat);
  mainBelt.position.set(0, 3.75, 0);
  const mainCorniceLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.8, 0.24, 5.1)), manorTrimMat);
  mainCorniceLower.position.set(0, 7.22, 0);
  const mainCorniceUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(15.4, 0.38, 5.5)), manorTrimMat);
  mainCorniceUpper.position.set(0, 7.52, 0);
  manorGroup.add(mainPlinth, mainKeep, mainFacade, mainBelt, mainCorniceLower, mainCorniceUpper);

  // 密集檐口石托座（Corbel Frieze）与残破哥特雉堞垛口（中段被火炸崩）
  for (let cx = -6.8; cx <= 6.8; cx += 0.85) {
    const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.4)), manorTrimMat);
    corb.position.set(cx, 7.05, 2.48);
    manorGroup.add(corb);
    // 跳过中段已炸塌的 3 块雉堞，并在边缘做出微倾崩裂感
    if (Math.abs(cx - 0.8) > 1.4 && Math.round((cx + 6.8) / 0.85) % 2 === 0) {
      const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.72, 0.42)), manorTrimMat);
      merlon.position.set(cx, 8.02, 2.45);
      if (Math.abs(cx - 0.8) < 2.4) merlon.rotation.z = cx > 0 ? -0.22 : 0.18;
      manorGroup.add(merlon);
    }
  }

  // 主殿深凹尖拱窗阵列（上下两排，部分窗棂炸断喷火）+ 阶梯扶壁柱 + 四角交错隅石
  [-4.6, -2.2, 0, 2.2, 4.6].forEach((wx, wi) => {
    addGothicRecessedWindow(manorGroup, wx, 5.45, 2.34, 1.38, 2.45, wi === 2 || wi === 3);
    if (wx !== 0) addGothicRecessedWindow(manorGroup, wx, 2.05, 2.34, 1.25, 2.05, wi === 1);
  });
  // 墙面阶梯哥特扶壁柱
  [-6.8, -3.4, 3.4, 6.8].forEach((bx) => {
    const btLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 4.2, 0.9)), manorTrimMat);
    btLow.position.set(bx, 2.1, 2.48);
    const btHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 3.1, 0.56)), manorTrimMat);
    btHigh.position.set(bx, 5.65, 2.36);
    manorGroup.add(btLow, btHigh);
  });
  addManorQuoins(manorGroup, -7.1, 2.3, 1.2, 7.1, -1, 1);
  addManorQuoins(manorGroup, 7.1, 2.3, 1.2, 7.1, 1, 1);

  // (B) 真正双坡石板瓦屋顶（东西两段尚存，中段烧穿坍塌裸露焦黑倾斜屋架椽木！）
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.65, 0);
  gableShape.lineTo(2.65, 0);
  gableShape.lineTo(0, 3.65);
  gableShape.closePath();
  const buildRoofSegment = (xStart, segLen) => {
    const rg = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
      depth: segLen,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2,
    }));
    rg.rotateY(Math.PI * 0.5);
    rg.translate(xStart, 7.62, 0);
    manorGroup.add(new THREE.Mesh(rg, scorchedRoofMat));
  };
  buildRoofSegment(-7.2, 5.2);
  buildRoofSegment(2.6, 4.6);
  // 中段烧穿缺口处裸露的 6 根焦黑断裂椽木（Rafters）
  for (let r = 0; r < 6; r++) {
    const rx = -1.6 + r * 0.78;
    const rafterL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 3.4, 0.22)), charredWoodMat);
    rafterL.position.set(rx, 9.15, 1.05);
    rafterL.rotation.set(-0.62, 0, (r % 2 === 0 ? 0.14 : -0.18));
    const rafterR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 3.1, 0.22)), charredWoodMat);
    rafterR.position.set(rx + 0.12, 9.0, -1.0);
    rafterR.rotation.set(0.64, 0, (r % 2 === 0 ? -0.12 : 0.2));
    manorGroup.add(rafterL, rafterR);
  }

  // (C) 左右侧翼哥特建筑立面（深凹尖拱窗 + 交错隅石 + 雕花檐口 + 斜坡瓦顶）
  [-9.8, 9.8].forEach((wx, wIdx) => {
    const side = wx < 0 ? -1 : 1;
    const wingPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.0, 1.15, 4.2)), cliffRockMat);
    wingPlinth.position.set(wx, 0.58, 0.2);
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 5.4, 3.8)), manorSilhouetteMat);
    wing.position.set(wx, 3.25, 0.2);
    const wCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.1, 0.34, 4.35)), manorTrimMat);
    wCornice.position.set(wx, 6.02, 0.2);
    const wBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.9, 0.22, 4.1)), manorTrimMat);
    wBelt.position.set(wx, 3.15, 0.2);
    manorGroup.add(wingPlinth, wing, wCornice, wBelt);

    // 侧翼双坡石板瓦屋顶（右翼半边焦裂歪斜）
    const wRoofShape = new THREE.Shape();
    wRoofShape.moveTo(-2.2, 0);
    wRoofShape.lineTo(2.2, 0);
    wRoofShape.lineTo(0, 2.55);
    wRoofShape.closePath();
    const wRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(wRoofShape, {
      depth: 5.8,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 2,
    }));
    wRoofGeo.rotateY(Math.PI * 0.5);
    const wRoofMesh = new THREE.Mesh(wRoofGeo, scorchedRoofMat);
    wRoofMesh.position.set(wx - 2.9, 6.18, 0.2);
    if (wIdx === 1) wRoofMesh.rotation.z = -0.05;
    manorGroup.add(wRoofMesh);

    // 侧翼深凹尖拱高窗 + 外角交错隅石
    addGothicRecessedWindow(manorGroup, wx - 1.25, 4.42, 2.12, 1.22, 2.15, wIdx === 1);
    addGothicRecessedWindow(manorGroup, wx + 1.25, 4.42, 2.12, 1.22, 2.15, wIdx === 0);
    addGothicRecessedWindow(manorGroup, wx, 1.85, 2.12, 1.32, 1.75, true);
    addManorQuoins(manorGroup, wx + side * 2.8, 2.1, 1.1, 5.8, side, 1);
  });

  // (D) 三座哥特八角高塔（带石腰线、挑檐雉堞回廊、深凹钟楼尖拱窗与歪斜焦黑瓦尖）
  const towerSpecs = [
    { x: 0, h: 12.6, r: 1.55, spireH: 5.6, tilt: 0.04 },
    { x: -6.8, h: 9.6, r: 1.22, spireH: 4.3, tilt: -0.025 },
    { x: 6.8, h: 10.0, r: 1.22, spireH: 4.5, tilt: 0.05 },
  ];
  towerSpecs.forEach((tw) => {
    const tBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 0.94, tw.r * 1.1, tw.h, 8)), manorSilhouetteMat);
    tBody.position.set(tw.x, tw.h * 0.5, -0.35);
    const tBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 1.12, tw.r * 1.12, 0.3, 8)), manorTrimMat);
    tBelt.position.set(tw.x, tw.h * 0.55, -0.35);
    const tGallery = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 1.24, tw.r * 0.98, 0.85, 8)), manorTrimMat);
    tGallery.position.set(tw.x, tw.h - 0.15, -0.35);
    const tSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(tw.r * 1.22, tw.spireH, 8)), scorchedRoofMat);
    tSpire.position.set(tw.x, tw.h + tw.spireH * 0.5 + 0.18, -0.35);
    tSpire.rotation.z = tw.tilt;
    manorGroup.add(tBody, tBelt, tGallery, tSpire);
    addGothicRecessedWindow(manorGroup, tw.x, tw.h * 0.72, tw.r * 0.9 - 0.35, tw.r * 0.72, tw.h * 0.24, true);
  });

  // (E) 公爵府外墙脚下崩塌碎裂斜石块、半截断柱与余烬瓦砾群
  [
    [-11.8, 0.45, 2.75, 1.5, 0.85, 1.1, 0.24, 0.42, -0.38],
    [-8.6, 0.35, 2.95, 1.25, 0.72, 0.95, -0.18, -0.55, 0.32],
    [-3.6, 0.4, 3.25, 1.65, 0.78, 1.15, 0.16, 0.28, -0.26],
    [1.4, 0.5, 3.35, 1.8, 0.92, 1.2, -0.28, 0.65, 0.34],
    [4.9, 0.38, 3.1, 1.4, 0.76, 0.98, 0.32, -0.4, -0.28],
    [8.8, 0.42, 2.85, 1.55, 0.82, 1.05, -0.22, 0.35, 0.44],
    [11.6, 0.36, 2.65, 1.35, 0.7, 0.92, 0.26, -0.7, -0.32],
  ].forEach(([rx, ry, rz, sx, sy, sz, ax, ay, az]) => {
    const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sx, sy, sz)), manorTrimMat);
    slab.position.set(rx, ry, rz);
    slab.rotation.set(ax, ay, az);
    manorGroup.add(slab);
  });

  // 3. 多道冲天体积烈焰光柱（自定义 GLSL ShaderMaterial）
  const flameMat = createVolumetricFlameShader(THREE, tracker);
  const flameSpecs = [
    [0, 8.8, -1.8, 12.5, 16.5, 0],
    [-4.8, 7.6, -1.2, 8.6, 13.5, 0.25],
    [5.2, 7.9, -1.4, 9.2, 14.2, -0.22],
    [-1.8, 6.8, 1.4, 7.4, 10.6, 0.15],
    [3.1, 6.5, 1.5, 6.8, 9.8, -0.18],
    [8.2, 5.8, -0.4, 6.2, 9.5, 0.1],
    [-9.6, 5.6, 0.4, 5.6, 8.4, -0.15],
  ];
  flameSpecs.forEach(([fx, fy, fz, fw, fh, ry]) => {
    const fl = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fw, fh, 6, 14)), flameMat);
    fl.position.set(fx, fy, fz);
    fl.rotation.y = ry;
    manorGroup.add(fl);
  });

  // 4. 18 团翻滚升腾的炭黑浓烟云团（底部泛红反光）
  const smokePuffs = [];
  for (let i = 0; i < 18; i++) {
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: tex.smokePuffMap,
      color: i % 3 === 0 ? 0x5c2b22 : 0x26212a,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const phase = i / 18;
    const baseX = (rng() - 0.5) * 16;
    sp.position.set(baseX, 6.5 + phase * 18, -2.5 - (i % 4) * 1.1);
    const sc = 7.5 + phase * 11;
    sp.scale.set(sc, sc * 0.72, 1);
    manorGroup.add(sp);
    smokePuffs.push({ sp, mat: smMat, baseX, phase, speed: 0.042 + rng() * 0.025, baseScale: 7 + rng() * 4 });
  }
  // 5. 两道冲天火光体积光束（自燃烧公爵府后方斜刺雪夜天穹）
  const fireShaftL = H.createVolumetricShaft(tracker, { topR: 3.4, botR: 7.2, height: 28, color: 0xff6b2b, opacity: 0.24 });
  fireShaftL.mesh.position.set(-3.2, 13.5, -2.5);
  fireShaftL.mesh.rotation.set(0.08, 0, -0.22);
  const fireShaftR = H.createVolumetricShaft(tracker, { topR: 3.0, botR: 6.4, height: 26, color: 0xff9a3c, opacity: 0.22 });
  fireShaftR.mesh.position.set(4.6, 13.0, -2.8);
  fireShaftR.mesh.rotation.set(0.06, 0, 0.18);
  manorGroup.add(fireShaftL.mesh, fireShaftR.mesh);
  backdropGroup.add(manorGroup);

  // 赤红远景动态呼吸火光 + 穿透庄园大门的跃动暖红反射补光（与前方冷月光构建极端冰火层次）
  const manorFireLightFar = new THREE.PointLight(0xff521b, 8.2, 72, 1.32);
  manorFireLightFar.position.set(1.5, 11.5, -16);
  const manorFireRimLight = new THREE.DirectionalLight(0xff6b2c, 1.32);
  manorFireRimLight.position.set(2.5, 9.5, -24);
  const gateFireBounceLight = new THREE.PointLight(0xff5b1f, 4.4, 24, 1.55);
  gateFireBounceLight.position.set(2.4, 3.2, -9.8);
  group.add(manorFireLightFar, manorFireRimLight, gateFireBounceLight);

  /* --------------------------------------------------------------------------
   * 160 颗随夜风横扫全场的滚烫炽热火星余烬（InstancedMesh）
   * -------------------------------------------------------------------------- */
  const EMBER_COUNT = 160;
  const emberGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const emberMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  emberMesh.frustumCulled = false;
  const emberData = [];
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const emberPalette = [0xff4500, 0xff7b1a, 0xffb347, 0xffe082];
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberData.push({
      x: (rng() - 0.5) * 44,
      y: 0.6 + rng() * 14,
      z: -24 + rng() * 29,
      vx: 1.8 + rng() * 3.6,
      vy: -0.25 + rng() * 1.1,
      vz: 2.2 + rng() * 3.8,
      scale: 0.55 + rng() * 1.25,
      phase: rng() * Math.PI * 2,
      targetShield: i < 76, // 霜盾开启时约半数火星直冲护盾表面激射碰撞
    });
    tmpCol.setHex(emberPalette[i % emberPalette.length]);
    emberMesh.setColorAt(i, tmpCol);
  }
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  group.add(emberMesh);

  /* --------------------------------------------------------------------------
   * Pass 4 · 创意化：4 个高完成度微交互实体 & 2 项独创视觉奇观
   * -------------------------------------------------------------------------- */
  const interMarkers = [];

  // ==== 【创意亮点 1】回望火光庄园 · 漫天火星与霜盾誓言 (x: 1.8, z: -1.1) ====
  const oathPos = new THREE.Vector3(1.8, 0, -1.1);
  const oathGroup = new THREE.Group();
  oathGroup.position.copy(oathPos);
  group.add(oathGroup);

  // 悬崖观望石板与暗刻六芒霜纹阵
  const oathStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.32, 0.1, 6)), cliffRockMat);
  oathStone.position.y = 0.04;
  oathGroup.add(oathStone);

  // 定制 GLSL 蜂窝六角冰晶护盾穹罩
  const shieldShaderMat = createFrostShieldShader(THREE, tracker);
  const shieldDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(3.15, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    shieldShaderMat
  );
  shieldDome.position.y = -0.15;
  shieldDome.visible = false;
  oathGroup.add(shieldDome);

  // 内外双层旋转六芒冰符环 + 地面扩散霜花冰棱阵列
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.65, 2.95, 6)), runeRingMat);
  runeOuter.rotation.x = -Math.PI * 0.5;
  runeOuter.position.y = 0.09;
  const runeInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.65, 1.88, 6)), runeRingMat);
  runeInner.rotation.x = -Math.PI * 0.5;
  runeInner.position.y = 0.11;
  const frostPillarGroup = new THREE.Group();
  const frostSpikeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.1,
    transparent: true,
    opacity: 0,
    clearcoat: 1.0,
  }));
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 1.45, 5)), frostSpikeMat);
    spike.position.set(Math.cos(ang) * 2.55, 0.55, Math.sin(ang) * 2.55);
    spike.rotation.set(Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35);
    frostPillarGroup.add(spike);
  }
  const shieldLight = new THREE.PointLight(0x5fd4ff, 0, 16, 1.4);
  shieldLight.position.set(0, 1.9, 0.2);
  oathGroup.add(runeOuter, runeInner, frostPillarGroup, shieldLight);

  // 96 颗冰蓝与炽金交织的护盾撞击火花爆裂粒子（InstancedMesh）
  const SPARK_COUNT = 96;
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.075, 0));
  const sparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;
  const sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65, size: 1 });
    tmpCol.setHex(i % 2 === 0 ? 0x7dd3fc : 0xffb347);
    sparkMesh.setColorAt(i, tmpCol);
  }
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  oathGroup.add(sparkMesh);

  let sparkCursor = 0;
  let impactSlot = 0;
  function spawnShieldImpact(localX, localY, localZ, nowTime) {
    // 写入 GLSL 护盾 3 通道涟漪（折算至 shieldDome 自身局部坐标系以精准对齐火花）
    const uniformName = impactSlot === 0 ? 'uImpact0' : impactSlot === 1 ? 'uImpact1' : 'uImpact2';
    shieldShaderMat.uniforms[uniformName].value.set(localX, localY - shieldDome.position.y, localZ, nowTime);
    impactSlot = (impactSlot + 1) % 3;
    // 溅射 12 颗冰蓝+炽金双色爆裂火花
    const nx = localX / 3.15;
    const ny = localY / 3.15;
    const nz = localZ / 3.15;
    for (let k = 0; k < 12; k++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
      sp.x = localX;
      sp.y = localY;
      sp.z = localZ;
      const spd = 2.0 + rng() * 3.8;
      sp.vx = nx * spd + (rng() - 0.5) * 3.4;
      sp.vy = ny * spd + 0.8 + rng() * 2.4;
      sp.vz = nz * spd + (rng() - 0.5) * 3.4;
      sp.maxLife = 0.42 + rng() * 0.45;
      sp.life = sp.maxLife;
      sp.size = 0.7 + rng() * 1.15;
    }
  }

  let shieldStage = 0; // 0: 休眠, 1: 霜纹守护, 2: 冰穹绝誓
  let shieldTimer = 0;
  let shieldOpacity = 0;
  let lastElapsed = 0;

  const oathMarker = H.createFloorMarker(tracker, { color: 0x5fd4ff, radius: 0.72, isPortal: false });
  oathMarker.group.position.set(1.8, 0.02, -1.1);
  group.add(oathMarker.group);
  interMarkers.push(oathMarker);

  // ==== 【创意亮点 2】雪地提灯与留信木桩 · 扶灯照痕 (x: -9.2, z: -0.9) ====
  const stakeGroup = new THREE.Group();
  stakeGroup.position.set(-9.2, 0, -0.9);
  group.add(stakeGroup);

  // 削平树皮的松木桩与刻痕牌面
  const stakeTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.23, 1.75, 8)), darkWoodMat);
  stakeTrunk.position.y = 0.86;
  stakeTrunk.castShadow = true;
  const stakeSnowTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.21, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)), snowCapMat);
  stakeSnowTop.position.y = 1.72;
  const carveMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.stakeCarveMap,
    emissiveMap: tex.stakeCarveEmissive,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 0.04,
    roughness: 0.82,
  }));
  const carvePlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.36, 0.62)), carveMat);
  carvePlate.position.set(0, 1.02, 0.195);
  // 侧面铁艺挂钩
  const ironHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.05, 0.05)), wroughtIronMat);
  ironHook.position.set(0.34, 1.54, 0.02);
  const hookTip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI)), wroughtIronMat);
  hookTip.position.set(0.58, 1.48, 0.02);
  hookTip.rotation.z = Math.PI;
  stakeGroup.add(stakeTrunk, stakeSnowTop, carvePlate, ironHook, hookTip);

  // 黄铜黑铁提灯（初始倾倒半埋积雪，交互后平滑扶正悬上挂钩并点亮琥珀暖火！）
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0.68, 0.18, 0.32);
  lanternPivot.rotation.set(0.35, 0.4, 1.38);
  const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 6)), wroughtIronMat);
  const lGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    emissive: new THREE.Color(0xffae38),
    emissiveIntensity: 0.0,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88,
  }));
  const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 6)), lGlassMat);
  lGlass.position.y = 0.21;
  const lCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.16, 6)), brassMat);
  lCrown.position.y = 0.45;
  const lRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.018, 6, 12)), brassMat);
  lRing.position.y = 0.56;
  const lFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0 }));
  const lFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.15, 6)), lFlameMat);
  lFlame.position.y = 0.2;
  const lHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb84d,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lHalo = new THREE.Sprite(lHaloMat);
  lHalo.position.y = 0.22;
  lHalo.scale.set(2.4, 2.4, 1);
  const lanternLight = new THREE.PointLight(0xffb84d, 0, 12.5, 1.5);
  lanternLight.position.set(0, 0.24, 0.15);
  lanternPivot.add(lBase, lGlass, lCrown, lRing, lFlame, lHalo, lanternLight);
  stakeGroup.add(lanternPivot);

  // 提灯周围的寒雾云团（点亮提灯后暖光驱散寒雾）
  const stakeMistMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x8fb4dc,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const stakeMists = [];
  for (let m = 0; m < 4; m++) {
    const sp = new THREE.Sprite(stakeMistMat);
    sp.position.set((m - 1.5) * 0.9, 0.55 + (m % 2) * 0.35, 0.3 + (m % 2) * 0.45);
    sp.scale.set(3.2, 1.6, 1);
    stakeGroup.add(sp);
    stakeMists.push(sp);
  }

  let lanternLit = false;
  let lanternAnim = 0; // 0 = 倾倒熄灭, 1 = 扶正挂钩燃亮
  let lanternReads = 0;

  const stakeMarker = H.createFloorMarker(tracker, { color: 0xffb84d, radius: 0.68, isPortal: false });
  stakeMarker.group.position.set(-9.2, 0.02, 0.2);
  group.add(stakeMarker.group);
  interMarkers.push(stakeMarker);

  // ==== 微交互 3：倾覆的半只马车残轮与散落行李箱角 (x: 7.4, z: -1.4) ====
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(7.4, 0, -1.4);
  group.add(wheelGroup);

  const wheelAssembly = new THREE.Group();
  wheelAssembly.position.set(-0.2, 0.42, 0);
  wheelAssembly.rotation.set(0.72, 0.38, 0.45);
  const rimWood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.075, 8, 22, Math.PI * 1.62)), darkWoodMat);
  const rimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.032, 6, 22, Math.PI * 1.62)), wroughtIronMat);
  const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 8)), wroughtIronMat);
  wheelHub.rotation.x = Math.PI * 0.5;
  wheelAssembly.add(rimWood, rimIron, wheelHub);
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const len = (s === 6 || s === 7) ? 0.36 : 0.7;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, len, 6)), s === 6 ? charredWoodMat : darkWoodMat);
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelAssembly.add(spoke);
  }
  // 滚落的旧皮行李箱与断辕木
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.76 }));
  const luggage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.52, 0.58)), trunkMat);
  luggage.position.set(0.88, 0.24, 0.28);
  luggage.rotation.set(0.18, -0.52, -0.22);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.07, 0.61)), brassMat);
  buckle.position.copy(luggage.position);
  buckle.rotation.copy(luggage.rotation);
  const brokenShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.6, 0.1, 0.12)), charredWoodMat);
  brokenShaft.position.set(-0.65, 0.1, 0.52);
  brokenShaft.rotation.y = 0.42;
  // 勘查时浮现的冷蓝洞察光环与指向官道的线索光带
  const inspectRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inspectRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.25, 1.48, 28)), inspectRingMat);
  inspectRing.rotation.x = -Math.PI * 0.5;
  inspectRing.position.set(0.1, 0.08, 0.35);
  const clueTrail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 0.32)), inspectRingMat);
  clueTrail.rotation.x = -Math.PI * 0.5;
  clueTrail.rotation.z = -0.18;
  clueTrail.position.set(2.5, 0.07, 0.85);
  wheelGroup.add(wheelAssembly, luggage, buckle, brokenShaft, inspectRing, clueTrail);

  let inspectPulse = 0;
  let inspectCount = 0;

  const wheelMarker = H.createFloorMarker(tracker, { color: 0x93c5fd, radius: 0.68, isPortal: false });
  wheelMarker.group.position.set(7.4, 0.02, -0.2);
  group.add(wheelMarker.group);
  interMarkers.push(wheelMarker);

  // ==== 微交互 4：雪中蓝银缎带 · 拾起家族遗物 (x: 12.6, z: 0.9) ====
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(12.6, 0, 0.9);
  group.add(ribbonGroup);

  const snowMound = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.56, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)), snowCapMat);
  snowMound.scale.set(1.25, 0.52, 1.0);
  ribbonGroup.add(snowMound);

  // 多细分缎带条（用于实时顶点风曳飘动动画）
  const ribbonGeo = tracker.geo(new THREE.PlaneGeometry(1.48, 0.24, 18, 2));
  ribbonGeo.translate(0.74, 0, 0);
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.ribbonMap,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.36,
    roughness: 0.45,
    metalness: 0.28,
    side: THREE.DoubleSide,
  }));
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.position.set(-0.08, 0.32, 0);
  ribbonMesh.rotation.y = 0.24;
  ribbonGroup.add(ribbonMesh);

  // 拾起后展开绕身收拢的淡蓝光带与永恒雪花微光印记
  const swirlBandMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swirlBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.055, 8, 32)), swirlBandMat);
  swirlBand.rotation.x = Math.PI * 0.42;
  swirlBand.position.y = 0.6;
  const sigilMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostSigil = new THREE.Group();
  frostSigil.position.y = 0.06;
  const sigilRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.56, 6)), sigilMat);
  sigilRing.rotation.x = -Math.PI * 0.5;
  frostSigil.add(sigilRing);
  for (let arm = 0; arm < 3; arm++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 0.055)), sigilMat);
    bar.rotation.x = -Math.PI * 0.5;
    bar.rotation.z = (arm * Math.PI) / 3;
    frostSigil.add(bar);
  }
  ribbonGroup.add(swirlBand, frostSigil);

  let ribbonCollected = false;
  let ribbonSwirlTimer = 0;

  const ribbonMarker = H.createFloorMarker(tracker, { color: 0x60a5fa, radius: 0.66, isPortal: false });
  ribbonMarker.group.position.set(12.6, 0.02, 1.3);
  group.add(ribbonMarker.group);
  interMarkers.push(ribbonMarker);

  /* --------------------------------------------------------------------------
   * 微交互注册表（全部坐标均严格位于 walkBounds 内）
   * -------------------------------------------------------------------------- */
  const interactables = [
    {
      id: 'manor_fire_oath',
      label: '回望火光庄园 · 展开霜盾誓言',
      prompt: '按 [E] 回望火光庄园 · 展开冰蓝霜纹护盾',
      x: 1.8,
      z: -1.1,
      radius: 2.6,
      onInteract(api) {
        shieldStage = (shieldStage + 1) % 3;
        if (shieldStage === 1) {
          shieldTimer = 14.0;
          api.playSfx('crystal');
          api.playSfx('fire');
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 7.2, x: 1.8, y: 3.0, z: -1.1 });
          spawnShieldImpact(0.2, 1.9, -2.5, lastElapsed);
          api.notify(
            '璀璨的冰蓝六芒霜盾迎着漫天火星轰然展开，火星撞碎在冰壁上迸出冰金流萤。希尔维亚望着远方火海轻声立誓：「别回头太久……总有一天，我会把维斯特利亚失去的一切亲手讨回来。」',
            5600
          );
        } else if (shieldStage === 2) {
          shieldTimer = 16.0;
          api.playSfx('crystal');
          api.playSfx('magic');
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 8.6, x: 1.8, y: 3.4, z: -1.1 });
          spawnShieldImpact(-1.2, 2.1, -2.1, lastElapsed);
          spawnShieldImpact(1.3, 1.7, -2.2, lastElapsed);
          api.notify(
            '二重冰穹绝誓共鸣绽放！旋转的双层霜符将滚烫余烬尽数挡在风雪之外。希尔维亚敛去眼角微涩的寒意：「哭泣换不来明天。既然这双手能护住此刻，就一定能护住姐妹们走过北境漫冬。」',
            5600
          );
        } else {
          shieldTimer = 0;
          api.playSfx('wind');
          api.playSfx('chime');
          api.notify(
            '六芒霜盾化作细碎冰尘缓缓收敛，火光映亮她沉静的银发。希尔维亚收回视线：「该动身了，不能让姐姐们在官道上等太久。」',
            4400
          );
        }
      },
    },
    {
      id: 'snow_lantern_stake',
      label: '雪地提灯与留信木桩 · 扶灯照痕',
      prompt: '按 [E] 扶正雪中黑铁提灯 · 照亮木桩留信刻痕',
      x: -9.2,
      z: 0.2,
      radius: 2.3,
      onInteract(api) {
        lanternLit = !lanternLit;
        lanternReads += 1;
        if (lanternLit) {
          api.playSfx('wood');
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffb84d, intensity: 5.0, x: -9.2, y: 1.9, z: -0.9 });
          api.notify(
            '你扶正倾倒在雪里的黑铁提灯挂回木桩，暖琥珀火光驱散周遭寒雾，照亮被短剑削平树皮上的发光箭标与急切刻痕——那是贝阿特丽丝留下的暗号：「往北境官道汇合，切勿回头。」',
            5400
          );
        } else {
          api.playSfx('wood');
          api.playSfx('wind');
          api.notify(
            lanternReads > 2
              ? '希尔维亚将灯焰暂时掩息藏入雪影，免得火光引来后方追骑：「暗号已经记牢，往东直行便是北境官道。」'
              : '暖光暂歇，提灯轻轻垂落回木桩旁。雪夜寒风中，你把姐姐留下的暗号深深铭记在心。',
            4200
          );
        }
      },
    },
    {
      id: 'overturned_wheel',
      label: '倾覆车轮与凌乱雪辙 · 勘查逃亡痕迹',
      prompt: '按 [E] 勘查崩断车轮与凌乱逃亡雪辙',
      x: 7.4,
      z: -0.2,
      radius: 2.3,
      onInteract(api) {
        inspectCount += 1;
        inspectPulse = 5.5;
        api.playSfx('step');
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 7.4, y: 1.4, z: -1.0 });
        if (inspectCount % 2 === 1) {
          api.notify(
            '冷蓝洞察微光沿雪辙蔓延——残轮虽崩断在雪沟边，但轻装车马急转后迅速向东疾驰，未留血迹。「家人与仆从应当已在追兵合围前先一步突围了。」',
            5000
          );
        } else {
          api.notify(
            '你在旧皮箱角下拂去积雪，细辨马蹄压痕的新旧与风向：「追骑尚在庄园南侧被火势牵制，至少落后半刻钟。顺着右侧雪道加速北上，还能拉开安全距离。」',
            5000
          );
        }
      },
    },
    {
      id: 'family_ribbon',
      label: '雪中蓝银缎带 · 拾起家族遗物',
      prompt: '按 [E] 拾起雪中维斯特利亚蓝银家族缎带',
      x: 12.6,
      z: 1.3,
      radius: 2.2,
      onInteract(api) {
        ribbonSwirlTimer = 2.8;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 12.6, y: 1.6, z: 0.9 });
        if (!ribbonCollected) {
          ribbonCollected = true;
          api.notify(
            '覆霜的皇家蓝银丝绒缎带化作轻柔光带收进袖中，雪面留下一枚微光雪花印记。希尔维亚指尖轻攥丝绒：「府邸可以化作焦土，可维斯特利亚的名字与羁绊，还握在我们手里。」',
            5400
          );
        } else {
          api.notify(
            '永恒的银蓝雪花印记在夜风与红光间静静旋亮。袖中那截带着旧日暖香的家族缎带，提醒着这场孤旅绝非终点。',
            4500
          );
        }
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 每帧实时动画与昼夜/天气/冰火对撞动态联动
   * -------------------------------------------------------------------------- */
  const ribbonBasePos = new Float32Array(ribbonGeo.attributes.position.array);

  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    const wind = env.windStrength || 0.62;
    const nightBoost = 0.55 + (env.nightFactor || 0) * 0.55 + (env.duskFactor || 0) * 0.25;
    const flicker = 0.86 + 0.14 * Math.sin(elapsed * 7.8) * Math.cos(elapsed * 4.3);

    // 1. 更新所有传送阵与微交互地面光环
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interMarkers.length; i++) interMarkers[i].update(elapsed);

    // 2. 寒松摇曳 & 西林石灯 & 秘道幽蓝门缝 & 右侧风灯摇曳
    for (let i = 0; i < pineTrees.length; i++) pineTrees[i].update(elapsed, env);
    westLantern.update(elapsed, env);

    const secretPulse = 0.72 + 0.28 * Math.sin(elapsed * 2.4);
    secretGlowMat.opacity = 0.65 + 0.25 * secretPulse;
    secretHaloMat.opacity = 0.42 + 0.25 * secretPulse;
    secretLight.intensity = (2.1 + 0.8 * secretPulse) * nightBoost;
    secretMoteMat.opacity = 0.48 + 0.3 * secretPulse;
    for (let m = 0; m < secretMotes.length; m++) {
      const mt = secretMotes[m];
      const p = (mt.phase + elapsed * 0.26) % 1.0;
      mt.sp.position.set(
        0.65 + Math.sin(elapsed * 1.9 + mt.seed) * 0.32 + p * 0.45,
        0.35 + p * 2.6,
        0.52 + p * 1.15
      );
    }

    for (let i = 0; i < roadRibbons.length; i++) {
      roadRibbons[i].rotation.y = Math.sin(elapsed * (5.2 + wind * 4.0) + i) * (0.28 + wind * 0.35);
      roadRibbons[i].rotation.z = -0.18 + Math.cos(elapsed * 6.5 + i) * 0.14;
    }
    if (roadExitGroup.userData.roadLight) {
      const rFl = 0.88 + 0.12 * Math.sin(elapsed * 9.1);
      roadExitGroup.userData.roadLight.intensity = 2.6 * nightBoost * rFl;
      roadExitGroup.userData.roadHalo.material.opacity = 0.58 * nightBoost * rFl;
      roadExitGroup.userData.lampGlassMat.emissiveIntensity = 1.9 * nightBoost * rFl;
    }

    // 3. 远景燃烧公爵府、红染天穹、冲天火焰、大门火光反弹与冷暖明暗层次联动
    const fireInt = (0.68 + (env.nightFactor || 0) * 0.45 + (env.duskFactor || 0) * 0.22) * flicker;
    fireSkyMat.uniforms.uTime.value = elapsed;
    fireSkyMat.uniforms.uIntensity.value = fireInt;
    fireSkyMat.uniforms.uWind.value = wind;
    flameMat.uniforms.uTime.value = elapsed;
    flameMat.uniforms.uIntensity.value = fireInt * 1.08;
    flameMat.uniforms.uWind.value = wind;
    fireShaftL.setState(0xff6b2b, 0.24 * fireInt, elapsed);
    fireShaftR.setState(0xff9a3c, 0.21 * fireInt, elapsed + 1.4);
    manorFacadeMat.emissiveIntensity = (2.1 + 0.55 * Math.sin(elapsed * 9.4)) * fireInt + (env.lightningFlash || 0) * 1.2;
    windowFireCoreMat.emissiveIntensity = (2.8 + 0.72 * Math.sin(elapsed * 10.6 + 0.8)) * fireInt;
    manorFireLightFar.intensity = (7.4 + 1.9 * Math.sin(elapsed * 5.6)) * fireInt;
    manorFireRimLight.intensity = (1.12 + 0.35 * Math.cos(elapsed * 6.4)) * fireInt;
    gateFireBounceLight.intensity = (3.8 + 1.25 * Math.sin(elapsed * 7.2 + 1.1)) * fireInt;
    snowFireBounceMat.opacity = (0.18 + 0.08 * Math.sin(elapsed * 6.8)) * fireInt;
    moonDirLight.intensity = 0.65 + (env.nightFactor || 0) * 0.45;
    // 锻铁庄园右门扇与石柱壁灯随雪夜寒风轻晃
    gateLeafR.rotation.y = -0.68 + Math.sin(elapsed * (1.5 + wind * 1.6)) * (0.03 + wind * 0.035);
    for (let i = 0; i < gateLanterns.length; i++) {
      const gl = gateLanterns[i];
      gl.pivot.rotation.z = Math.sin(elapsed * (2.6 + wind * 2.1) + i * 1.8) * (0.07 + wind * 0.08);
      const lf = 0.82 + 0.18 * Math.sin(elapsed * (gl.isWarm ? 11.4 : 4.2) + i);
      gl.glassMat.emissiveIntensity = (gl.isWarm ? 2.2 : 1.55) * nightBoost * lf;
      gl.glow.material.opacity = (gl.isWarm ? 0.62 : 0.48) * nightBoost * lf;
    }

    for (let i = 0; i < smokePuffs.length; i++) {
      const sm = smokePuffs[i];
      sm.phase = (sm.phase + dt * sm.speed * (0.8 + wind * 0.6)) % 1.0;
      const p = sm.phase;
      sm.sp.position.set(
        sm.baseX + p * (5.5 + wind * 7.5) + Math.sin(elapsed * 0.9 + i) * 1.1,
        5.8 + p * 19.5,
        -2.5 - (i % 4) * 1.1 + p * 2.2
      );
      const sc = sm.baseScale + p * 12.5;
      sm.sp.scale.set(sc, sc * 0.72, 1);
      sm.mat.opacity = Math.sin(p * Math.PI) * 0.48 * (0.75 + (env.nightFactor || 0) * 0.3);
    }

    // 4. 创意亮点 1：霜纹护盾穹罩动画 + 火星撞击判定 + 双色爆裂火花
    if (shieldStage > 0) {
      shieldTimer = Math.max(0, shieldTimer - dt);
      if (shieldTimer <= 0) shieldStage = 0;
    }
    const targetShieldOp = shieldStage === 2 ? 1.0 : shieldStage === 1 ? 0.82 : 0.0;
    shieldOpacity += (targetShieldOp - shieldOpacity) * Math.min(1, dt * 4.2);
    shieldDome.visible = shieldOpacity > 0.01;
    shieldShaderMat.uniforms.uTime.value = elapsed;
    shieldShaderMat.uniforms.uOpacity.value = shieldOpacity;
    shieldShaderMat.uniforms.uPower.value = shieldStage === 2 ? 1.65 : 1.0;

    runeRingMat.opacity = shieldOpacity * 0.78;
    runeOuter.rotation.z = elapsed * (shieldStage === 2 ? 0.95 : 0.48);
    runeInner.rotation.z = -elapsed * (shieldStage === 2 ? 1.35 : 0.72);
    frostSpikeMat.opacity = shieldOpacity * 0.82;
    frostPillarGroup.scale.setScalar(0.35 + shieldOpacity * 0.65);
    frostPillarGroup.rotation.y = elapsed * 0.22;
    shieldLight.intensity = shieldOpacity * (shieldStage === 2 ? 5.8 : 3.8);

    // 5. 160 颗滚烫火星余烬随夜风横扫全场，并在霜盾展开时激射撞击冰壁！
    const shieldActive = shieldOpacity > 0.35;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = emberData[i];
      if (shieldActive && e.targetShield) {
        // 导向霜盾正面高速掠射
        const dx = oathPos.x - e.x;
        const dy = 1.6 + Math.sin(e.phase + elapsed) * 0.9 - e.y;
        const dz = oathPos.z - e.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const pull = 7.4;
        e.x += (dx / dist) * pull * dt;
        e.y += (dy / dist) * pull * dt;
        e.z += (dz / dist) * pull * dt;
        if (dist < 3.22) {
          // 命中冰盾表面：触发 GLSL 涟漪与双色爆裂火花，并重置火星回后景火海
          spawnShieldImpact(e.x - oathPos.x, Math.max(0.25, e.y), e.z - oathPos.z, elapsed);
          e.x = 1.5 + (rng() - 0.5) * 20;
          e.y = 2.0 + rng() * 9.5;
          e.z = -23 - rng() * 4;
        }
      } else {
        e.x += (e.vx * (0.65 + wind * 0.95)) * dt + Math.sin(elapsed * 2.2 + e.phase) * 0.55 * dt;
        e.y += (e.vy + Math.sin(elapsed * 1.9 + e.phase) * 0.55) * dt;
        e.z += e.vz * dt;
        if (e.z > 5.5 || e.x > 25 || e.y < -0.4 || e.y > 17.5) {
          e.x = -12 + rng() * 28;
          e.y = 1.5 + rng() * 11.0;
          e.z = -25 + rng() * 6;
        }
      }
      const emberPulse = (0.72 + 0.28 * Math.sin(elapsed * 11.0 + e.phase)) * e.scale;
      tmpDummy.position.set(e.x, e.y, e.z);
      tmpDummy.rotation.set(elapsed * 2.4 + e.phase, elapsed * 3.1, e.phase);
      tmpDummy.scale.set(emberPulse * 1.45, emberPulse * 0.72, emberPulse * 0.72);
      tmpDummy.updateMatrix();
      emberMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    emberMesh.instanceMatrix.needsUpdate = true;

    // 更新霜盾撞击爆裂火花粒子
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      if (sp.life > 0) {
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        sp.vy -= 5.8 * dt;
        const frac = Math.max(0, sp.life / sp.maxLife);
        tmpDummy.position.set(sp.x, sp.y, sp.z);
        tmpDummy.rotation.set(elapsed * 6 + i, elapsed * 5, i);
        tmpDummy.scale.setScalar(sp.size * frac);
      } else {
        tmpDummy.position.set(0, -30, 0);
        tmpDummy.scale.setScalar(0.001);
      }
      tmpDummy.updateMatrix();
      sparkMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    // 6. 创意亮点 2：雪地提灯扶正挂载平滑动画 + 暖火驱雾 + 木桩刻痕发光
    const targetLantern = lanternLit ? 1 : 0;
    lanternAnim += (targetLantern - lanternAnim) * Math.min(1, dt * 3.8);
    const ease = lanternAnim * lanternAnim * (3 - 2 * lanternAnim);
    lanternPivot.position.set(
      0.68 + (0.58 - 0.68) * ease,
      0.18 + (0.94 - 0.18) * ease,
      0.32 + (0.02 - 0.32) * ease
    );
    const swing = lanternAnim > 0.5 ? Math.sin(elapsed * 2.6) * (0.05 + wind * 0.08) * ease : 0;
    lanternPivot.rotation.set(
      0.35 * (1 - ease),
      0.4 * (1 - ease),
      1.38 * (1 - ease) + swing
    );
    const lFlicker = 0.9 + 0.1 * Math.sin(elapsed * 10.5);
    lGlassMat.emissiveIntensity = ease * 2.4 * lFlicker;
    lFlameMat.opacity = ease * 0.95;
    lFlame.scale.set(1, 0.85 + 0.25 * Math.sin(elapsed * 13.5), 1);
    lHaloMat.opacity = ease * 0.72 * lFlicker;
    lanternLight.intensity = ease * 4.4 * lFlicker;
    carveMat.emissiveIntensity = 0.04 + ease * 1.45 * lFlicker;
    // 暖光照亮后周遭寒雾缓缓退散
    stakeMistMat.opacity = (1 - ease * 0.86) * 0.34;
    for (let m = 0; m < stakeMists.length; m++) {
      stakeMists[m].position.x = (m - 1.5) * (0.9 + ease * 0.85) + Math.sin(elapsed * 0.7 + m) * 0.28;
    }

    // 7. 车轮残骸冷蓝洞察微光衰减动画
    if (inspectPulse > 0) {
      inspectPulse = Math.max(0, inspectPulse - dt);
      const frac = Math.min(1, inspectPulse / 1.2);
      inspectRingMat.opacity = frac * (0.42 + 0.22 * Math.sin(elapsed * 5.2));
      inspectRing.rotation.z = elapsed * 1.1;
    } else {
      inspectRingMat.opacity = 0;
    }

    // 8. 家族蓝银缎带实时风曳飘动 & 拾起收拢光带/永恒雪花印记
    if (!ribbonCollected) {
      const rPos = ribbonGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const bx = ribbonBasePos[i * 3];
        const by = ribbonBasePos[i * 3 + 1];
        const t = Math.max(0, bx / 1.48);
        const waveZ = Math.sin(elapsed * (4.4 + wind * 3.5) - bx * 3.2) * 0.22 * t;
        const waveY = Math.cos(elapsed * 3.2 - bx * 2.4) * 0.09 * t;
        rPos.setY(i, by + waveY);
        rPos.setZ(i, waveZ);
      }
      rPos.needsUpdate = true;
      ribbonMesh.visible = true;
    } else {
      ribbonMesh.visible = false;
      sigilMat.opacity = 0.45 + 0.22 * Math.sin(elapsed * 2.8);
      frostSigil.rotation.y = elapsed * 0.45;
    }
    if (ribbonSwirlTimer > 0) {
      ribbonSwirlTimer = Math.max(0, ribbonSwirlTimer - dt);
      const p = 1 - ribbonSwirlTimer / 2.8;
      swirlBandMat.opacity = Math.sin(p * Math.PI) * 0.85;
      swirlBand.position.y = 0.35 + p * 1.55;
      swirlBand.scale.setScalar(1.25 - p * 0.72);
      swirlBand.rotation.z = elapsed * 4.8;
    } else {
      swirlBandMat.opacity = 0;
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
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["manor_escape_night"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["manor_escape_night"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/manor_escape_night/far.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 远景精修层（R1 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   1. 可逆掩隐原场景 backdropGroup 中 z <= -24 的低模圆锥山体、粗糙占位主堡方块与错位火幕，
 *      dispose() 时 100% 复原，绝不触碰中景雪松、出口、微交互、动态火光光源与前景火星。
 *   2. 挂载 GPT 高清手绘全景远景弧幕 assets/world3d/backdrops/manor_escape_night_far.webp，
 *      共享同心弧心（ARC_CENTER_Z = 21.2），精准对齐暴雪蓝夜、左侧冲天火光庄园与右上银月地平线；
 *      使用极细外缘柔化遮罩，完整保留左翼火海、主殿灯火与右上满月壮阔可见度。
 *   3. 叠加同心多层远景纵深：火映雪岭谷雾层 + 谷底飘行暴雪雾带 + 被下层烈焰染成琥珀绯红的双层暴雪浓烟云带。
 *   4. 叠加对齐原画左翼火场的动态呼吸火光晕、公爵府远窗与火焰星点微闪、右上冷月光晕，
 *      以及 GPU 驱动的高空斜飞暖橙余烬与暴雪雪沫双色微粒流。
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
 * 构建与全景弧幕共享同心弧心（Z_center = zPos + radius）的弧面几何，
 * 确保各远景层次在任意横移与视角下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 极细四周柔边遮罩：仅在最外 5.5% 左右边缘与最顶 6.5% 天顶微羽化，
 * 确保左翼火场（u≈0.13..0.35）、滚滚烟柱与右上银月（u≈0.885, v≈0.90）100% 清晰可见。
 */
function createGentleVistaAlphaMask(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // 左右极窄柔边，平滑融进夜空
  const lg = ctx.createLinearGradient(0, 0, w * 0.055, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.055, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.945, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.945, 0, w * 0.055, h);

  // 顶部极薄天际羽化（保留满月与浓烟顶部轮廓）
  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.065);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.065);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制火映浓烟远岭与雪谷柔雾贴图（左侧受火海映成暗橙红，右侧保冷月钴蓝雪松脊）
 */
function createFirelitSnowRidgeTex(THREE, tracker, seed = 317) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 连续山脊线（中央微微下凹，为公爵府主堡留出完整景窗）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + 0.5) * 0.16 +
      Math.sin(u * Math.PI * 8.0 + 1.4) * 0.09 +
      Math.cos(u * Math.PI * 19.0) * 0.035;
    // 左右山岭微起，中间河谷下沉让出庄园台基
    const valleyDip = Math.exp(-Math.pow((u - 0.50) / 0.28, 2)) * 0.34;
    const leftSlope = Math.exp(-Math.pow((u - 0.14) / 0.16, 2)) * 0.28;
    const rightSlope = Math.exp(-Math.pow((u - 0.87) / 0.16, 2)) * 0.32;
    elev += leftSlope + rightSlope - valleyDip;
    const y = h * (0.58 - Math.max(-0.22, Math.min(0.38, elev * 0.48)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 1. 山体暗夜剪影 + 冷蓝/火橙左右双色渐变
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) ctx.lineTo(x, ridgeYs[x]);
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.20, 0, h);
  bodyGrad.addColorStop(0.0, 'rgba(18, 28, 52, 0.78)');
  bodyGrad.addColorStop(0.55, 'rgba(14, 24, 48, 0.62)');
  bodyGrad.addColorStop(0.86, 'rgba(42, 68, 114, 0.28)');
  bodyGrad.addColorStop(1.0, 'rgba(42, 68, 114, 0.0)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 锯齿状远方寒松林冠剪影点缀
  ctx.fillStyle = 'rgba(12, 20, 38, 0.72)';
  for (let x = 24; x < w - 24; x += 9) {
    const u = x / w;
    if (u > 0.34 && u < 0.68 && rng() > 0.35) continue; // 中央保持通透
    const base = ridgeYs[x] + 4;
    const th = 10 + rng() * 18;
    const tw = 4 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(x - tw, base + 6);
    ctx.lineTo(x, base - th);
    ctx.lineTo(x + tw, base + 6);
    ctx.closePath();
    ctx.fill();
  }

  // 2. 山脊天际双色边缘光（左段琥珀火橙，右段冷月霜青）
  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(255, 116, 46, 0.42)');
  rimGrad.addColorStop(0.24, 'rgba(255, 148, 68, 0.68)');
  rimGrad.addColorStop(0.45, 'rgba(235, 112, 62, 0.34)');
  rimGrad.addColorStop(0.65, 'rgba(147, 197, 253, 0.32)');
  rimGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.48)');
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底半透明霜雾团（左映暖橙、右泛冷蓝）
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const u = cx / w;
    const idx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[idx] + h * (0.04 + rng() * 0.30);
    const rx = 68 + rng() * 140;
    const ry = 16 + rng() * 32;
    const fireMix = Math.exp(-Math.pow((u - 0.24) / 0.22, 2));
    const r = Math.round(92 + fireMix * 158);
    const gCol = Math.round(132 - fireMix * 36);
    const b = Math.round(196 - fireMix * 144);
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, `rgba(${r},${gCol},${b},${(0.24 + rng() * 0.18).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${r},${gCol},${b},${(0.11 + rng() * 0.10).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${r},${gCol},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边消隐
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.09, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.91, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.84, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的暴雪浓烟云带贴图（供 GLSL 着色器按左右分区染红火与冷月）
 */
function createSeamlessStormSmokeTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const bx = (cl / clusters) * w + (rng() - 0.5) * 60;
    const by = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((bx + (rng() - 0.5) * 130) % w + w) % w,
        cy: by + (rng() - 0.5) * 46,
        rx: 46 + rng() * 88,
        ry: 18 + rng() * 34,
        alpha: 0.16 + rng() * 0.24,
        underGlow: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 浓烟/暴雪云体主密度层（冷灰白灰度编码，便于着色器精细双色着色）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(218, 226, 240, ${(p.alpha * 1.05).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(148, 164, 194, ${(p.alpha * 0.58).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(148, 164, 194, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底受火光/月光散射高亮腹缘
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.34);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 242, 224, ${(p.alpha * p.underGlow * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.62, `rgba(240, 214, 196, ${(p.alpha * p.underGlow * 0.30).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(240, 214, 196, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边消隐（左右保持无缝循环）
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
 * 构建对齐原画左翼冲天烈焰的动态呼吸火光晕 Shader（零额外光源）
 */
function createFirePulseGlowMesh(THREE, tracker, { width, height, radius, centerU = 0.24, centerV = 0.38 }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 24, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.72 },
      uWind: { value: 0.65 },
      uCenter: { value: new THREE.Vector2(centerU, centerV) },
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
      uniform float uWind;
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        vec2 d = vUv - uCenter;
        // 烈焰随北风微微向右上方倾斜拉长
        d.x -= max(0.0, d.y) * (0.28 + uWind * 0.16);
        float dist = length(vec2(d.x * 2.35, d.y * 1.48));
        float turb = sin(vUv.x * 16.0 - uTime * 3.1 + vUv.y * 9.0) * 0.14
                   + cos(vUv.y * 14.0 - uTime * 4.8) * 0.10;
        float glow = exp(-dist * dist * (4.6 - turb * 0.85));
        float flicker = 0.82 + 0.11 * sin(uTime * 5.7) + 0.07 * cos(uTime * 11.3 + vUv.x * 6.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

        vec3 cCrimson = vec3(0.86, 0.16, 0.04);
        vec3 cAmber   = vec3(1.00, 0.44, 0.08);
        vec3 cGold    = vec3(1.00, 0.82, 0.36);

        vec3 col = mix(cCrimson, cAmber, smoothstep(0.14, 0.56, glow));
        col = mix(col, cGold, smoothstep(0.62, 0.96, glow));

        float alpha = clamp(glow * edge * flicker * uIntensity * 0.58, 0.0, 0.78);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return { mesh, mat };
}

/**
 * 构建远处燃烧公爵府火焰跃动星点 + 未陷落主殿暖窗微光（GLSL Shader Points）
 */
function createDistantManorLightStars(THREE, tracker, rng, { baseX, zBase }) {
  const clusters = [
    // 左翼烈焰塔楼与火舌跳动光芯（对齐原画 u = 0.13..0.34）
    { cx: baseX - 24.5, cy: 7.4, cz: zBase + 3.2, sx: 6.2, sy: 4.8, sz: 1.6, count: 34, mode: 'fire' },
    { cx: baseX - 16.0, cy: 6.0, cz: zBase + 1.8, sx: 5.4, sy: 3.6, sz: 1.4, count: 28, mode: 'fire' },
    // 主殿正面暖窗与露台守夜灯火（对齐原画 u = 0.38..0.82）
    { cx: baseX - 3.5, cy: 4.8, cz: zBase + 0.6, sx: 7.8, sy: 2.2, sz: 1.0, count: 24, mode: 'window' },
    { cx: baseX + 10.5, cy: 5.2, cz: zBase + 1.2, sx: 8.6, sy: 2.6, sz: 1.2, count: 26, mode: 'window' },
    { cx: baseX + 24.0, cy: 4.4, cz: zBase + 3.4, sx: 6.4, sy: 2.0, sz: 1.4, count: 16, mode: 'window' },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cFireHot = new THREE.Color(0xffe082);
  const cFireOrg = new THREE.Color(0xff7824);
  const cFireRed = new THREE.Color(0xf43f1c);
  const cWinGold = new THREE.Color(0xffd584);
  const cWinIce = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2 * cl.sz;

      const pick = rng();
      if (cl.mode === 'fire') {
        if (pick < 0.34) tmpCol.copy(cFireRed);
        else if (pick < 0.72) tmpCol.copy(cFireOrg);
        else tmpCol.copy(cFireHot);
        sizes[idx] = 7.5 + rng() * 12.5;
        speeds[idx] = 4.2 + rng() * 5.8;
      } else {
        tmpCol.copy(pick > 0.88 ? cWinIce : cWinGold);
        sizes[idx] = 4.8 + rng() * 7.2;
        speeds[idx] = 1.2 + rng() * 2.1;
      }

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;
      phases[idx] = rng() * Math.PI * 2;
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
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.30 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.88 + 0.22 * vTwinkle), 2.0, 28.0);
        gl_Position = projectionMatrix * mv;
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
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.03, d) * 0.45;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.84), core * 0.48);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -4;
  return { points, material: mat };
}

/**
 * 构建 GPU 驱动的高空斜飞火星余烬 + 暴雪飞雪双色微粒流（零每帧 CPU 循环与零 GC）
 */
function createFarEmberAndSnowStream(THREE, tracker, rng, count = 220) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3); // x: phase, y: speed, z: kind (0=snow, 1=ember)

  const cEmberA = new THREE.Color(0xff5a1a);
  const cEmberB = new THREE.Color(0xff9c38);
  const cEmberC = new THREE.Color(0xffe082);
  const cSnowA = new THREE.Color(0xe0f2fe);
  const cSnowB = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.56);
    positions[i * 3] = (rng() - 0.5) * 84;
    positions[i * 3 + 1] = 1.5 + rng() * 24;
    positions[i * 3 + 2] = -33.5 + rng() * 14.0;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmberA : p < 0.76 ? cEmberB : cEmberC);
      sizes[i] = 5.5 + rng() * 9.5;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnowA : cSnowB);
      sizes[i] = 4.0 + rng() * 6.5;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.65 + rng() * 0.95;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uEmberIntensity: { value: 0.95 },
      uSnowIntensity: { value: 0.72 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float kind = aSeed.z;
        vKind = kind;
        vColor = aColor;

        vec3 p = position;
        float w = 0.65 + uWind * 1.15;
        if (kind > 0.5) {
          // 火星余烬：自左翼火场向右上方随风斜飞
          float cycle = fract(phase + uTime * 0.065 * spd * w);
          p.x = mix(-36.0, 38.0, fract(phase * 1.37 + cycle * 0.85)) + sin(uTime * 1.9 + phase * 18.0) * 1.6;
          p.y = 2.0 + cycle * 22.5 + cos(uTime * 2.3 + phase * 12.0) * 0.9;
          vAlpha = sin(cycle * 3.14159) * (0.65 + 0.35 * sin(uTime * 9.5 + phase * 30.0));
        } else {
          // 暴雪雪沫：自右上方斜掠向左下方
          float cycle = fract(phase + uTime * 0.095 * spd * w);
          p.x = mix(42.0, -42.0, fract(phase * 1.71 + cycle * 0.72)) + sin(uTime * 1.4 + phase * 15.0) * 1.2;
          p.y = 26.0 - cycle * 24.5;
          vAlpha = sin(cycle * 3.14159) * 0.78;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / dist), 1.8, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uEmberIntensity;
      uniform float uSnowIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.04, d);
        float hot = exp(-d * d * 26.0);
        float mult = vKind > 0.5 ? uEmberIntensity : uSnowIntensity;
        float alpha = clamp((core * 0.65 + hot * 0.65) * vAlpha * mult, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.97, 0.92), hot * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -3;
  return { points, material: mat };
}

/**
 * 可逆掩隐原场景 backdropGroup 中 z <= -24 的低模远山圆锥、粗糙占位主堡与错位火幕，
 * 释放高清手绘全景弧幕 manor_escape_night_far.webp 的壮阔视野。
 */
function maskClashingFarPlaceholders(built) {
  const masked = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return masked;

  const rootChildren = built.group.children;
  for (let i = 0; i < rootChildren.length; i++) {
    const child = rootChildren[i];
    if (!child || !child.isGroup || !Array.isArray(child.children)) continue;

    // 精确识别原场景远景 backdropGroup：含 z <= -28 的远山圆锥或 z <= -24 的占位主堡组
    let looksLikeFarBackdropGroup = false;
    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      if (sub.isGroup && sub.position.z <= -24) {
        looksLikeFarBackdropGroup = true;
        break;
      }
      if (sub.isMesh && sub.geometry && sub.geometry.type === 'ConeGeometry' && sub.position.z <= -28) {
        looksLikeFarBackdropGroup = true;
        break;
      }
    }

    if (!looksLikeFarBackdropGroup) continue;

    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      const isFarCone = sub.isMesh && sub.geometry && sub.geometry.type === 'ConeGeometry' && sub.position.z <= -28;
      const isFarFireSky = sub.isMesh && sub.geometry && sub.geometry.type === 'PlaneGeometry' && sub.position.z <= -33;
      const isFarManorGroup = sub.isGroup && sub.position.z <= -24;
      if (isFarCone || isFarFireSky || isFarManorGroup) {
        masked.push({ obj: sub, prevVisible: sub.visible });
        sub.visible = false;
      }
    }
  }

  return masked;
}

/**
 * 逃亡雪夜与火光庄园 — 远景精修入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆隐藏原场景粗糙低模占位远山/主堡方块（dispose 100% 复原）
   * ========================================================================== */
  const maskedObjects = maskClashingFarPlaceholders(built);

  /* ==========================================================================
   * 2. 挂载 GPT 高清手绘全景远景弧幕（manor_escape_night_far.webp）
   *    同心弧心 ARC_CENTER_Z = 21.2，z = -40.8, curveRadius = 62.0
   *    width = 104, height = 39, baseX = 6.5, baseY = 6.8：
   *    - 庄园石台基线（v≈0.32）精准贴合悬崖观望地平线
   *    - 左翼冲天火海与主殿在前景松冠上方壮阔呈现，far 广角仰拍完整收入右上冷月与浓烟天际
   * ========================================================================== */
  const ARC_CENTER_Z = 21.2;
  const BACKDROP_BASE_X = 6.5;
  const BACKDROP_BASE_Y = 6.8;
  const BACKDROP_Z = -40.8;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, BACKDROP_BASE_Y, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/manor_escape_night_far.webp',
    fallbackType: 'night',
    width: 104,
    height: 39,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.12,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });

  // 应用极细四周羽化遮罩（绝不削弱左翼火场与右上满月）
  const gentleMask = createGentleVistaAlphaMask(THREE, tracker);
  if (gentleMask && backdrop.material) {
    backdrop.material.alphaMap = gentleMask;
    backdrop.material.transparent = true;
    backdrop.material.needsUpdate = true;
  }
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 同心火映雪岭层 & 谷底暴雪飘雾带（z = -34.2 / -28.5）
   * ========================================================================== */
  const ridgeTex = createFirelitSnowRidgeTex(THREE, tracker, 317);
  let firelitRidge = null;
  if (ridgeTex) {
    const ridgeGeo = createConcentricArcGeo(THREE, tracker, 94, 11.4, ARC_CENTER_Z - (-34.2), 34, 2);
    const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: ridgeTex,
      color: new THREE.Color(0xc8daf4),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      fog: false,
    }));
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.position.set(2.0, 1.35, -34.2);
    ridgeMesh.renderOrder = -8;
    group.add(ridgeMesh);
    firelitRidge = { mesh: ridgeMesh, mat: ridgeMat, baseX: 2.0, baseY: 1.35 };
  }

  /* ==========================================================================
   * 4. 被下层火光染成琥珀绯红的双层暴雪浓烟云带 + 谷底飘雪雾带（GLSL 无缝卷动）
   * ========================================================================== */
  const smokeTexA = createSeamlessStormSmokeTex(THREE, tracker, 613);
  const smokeTexB = createSeamlessStormSmokeTex(THREE, tracker, 947);
  const cloudBands = [];

  function buildFirelitCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, fireBias, renderOrder }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: rng() },
        uRepeatX: { value: repeatX },
        uColdTint: { value: new THREE.Color(0x2d4e8a) },
        uFireTint: { value: new THREE.Color(0xff5b22) },
        uFireCore: { value: new THREE.Color(0xffb454) },
        uFireStrength: { value: fireBias },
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
        uniform vec3 uColdTint;
        uniform vec3 uFireTint;
        uniform vec3 uFireCore;
        uniform float uFireStrength;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.80, vUv.y);

          // 左侧火场（u≈0.14..0.48）下腹被火海染成琥珀绯红，右侧回归冷蓝月夜风暴云
          float fireZone = exp(-pow((vUv.x - 0.30) / 0.22, 2.0));
          float underLit = (1.0 - vUv.y * 0.72) * fireZone * uFireStrength;
          vec3 col = texel.rgb * uColdTint;
          col = mix(col, texel.rgb * uFireTint, clamp(underLit * 0.92, 0.0, 0.92));
          col += uFireCore * pow(clamp(underLit, 0.0, 1.0), 2.0) * texel.a * 0.45;

          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(2.5, yPos, zPos);
    mesh.renderOrder = renderOrder;
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, fireBias, baseX: 2.5, offset: rng() };
  }

  if (smokeTexA) {
    // 高空翻滚火映浓烟云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -36.8,
      yPos: 18.4,
      width: 96,
      height: 12.2,
      tex: smokeTexA,
      repeatX: 1.5,
      speed: -0.012,
      baseOpacity: 0.44,
      fireBias: 1.05,
      renderOrder: -7,
    }));
  }
  if (smokeTexB) {
    // 中高空绯红烟缕 + 右侧寒云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -35.2,
      yPos: 13.6,
      width: 92,
      height: 9.2,
      tex: smokeTexB,
      repeatX: 1.8,
      speed: -0.017,
      baseOpacity: 0.34,
      fireBias: 1.15,
      renderOrder: -6,
    }));
    // 谷底冷雾与火光微映飘带（衔接悬崖与远方庄园山坡）
    cloudBands.push(buildFirelitCloudBand({
      zPos: -28.6,
      yPos: 0.65,
      width: 84,
      height: 6.4,
      tex: smokeTexB,
      repeatX: 2.1,
      speed: 0.014,
      baseOpacity: 0.24,
      fireBias: 0.68,
      renderOrder: -5,
    }));
  }

  /* ==========================================================================
   * 5. 左翼冲天火光呼吸脉动晕 + 远方公爵府灯火/焰芯星点 + 右上银月微晕
   * ========================================================================== */
  const firePulseGlow = createFirePulseGlowMesh(THREE, tracker, {
    width: 92,
    height: 32,
    radius: ARC_CENTER_Z - (-36.0),
    centerU: 0.24,
    centerV: 0.42,
  });
  firePulseGlow.mesh.position.set(BACKDROP_BASE_X, 9.2, -36.0);
  group.add(firePulseGlow.mesh);

  const manorLightStars = createDistantManorLightStars(THREE, tracker, rng, {
    baseX: BACKDROP_BASE_X,
    zBase: -35.6,
  });
  group.add(manorLightStars.points);

  // 右上冷银满月柔和光环（使用共享 glowDisc，绝不传入 tracker.tex）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let moonHalo = null;
  if (glowTex) {
    const moonMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const moonSp = new THREE.Sprite(moonMat);
    moonSp.position.set(BACKDROP_BASE_X + 33.8, 21.8, -32.2);
    moonSp.scale.set(14.5, 14.5, 1);
    moonSp.renderOrder = -5;
    group.add(moonSp);
    moonHalo = { sprite: moonSp, mat: moonMat, baseX: BACKDROP_BASE_X + 33.8 };
  }

  /* ==========================================================================
   * 6. 高空随风斜飞火星余烬与暴雪飞雪双色微粒流（R7）
   * ========================================================================== */
  const emberSnowStream = createFarEmberAndSnowStream(THREE, tracker, rng, 220);
  group.add(emberSnowStream.points);

  /* ==========================================================================
   * 7. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候兼容）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色彩（热循环零 GC）
  const cNightTint = new THREE.Color(0xf6f9ff);
  const cDuskTint = new THREE.Color(0xffe6d2);
  const cDawnTint = new THREE.Color(0xdce8fa);
  const cFogTint = new THREE.Color(0x283e66);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudColdNight = new THREE.Color(0x284982);
  const cCloudColdDusk = new THREE.Color(0x464b7c);
  const cCloudColdDawn = new THREE.Color(0x5d7eb2);
  const cCloudFireNight = new THREE.Color(0xff5a1f);
  const cCloudFireDusk = new THREE.Color(0xff7434);
  const cCloudFireDawn = new THREE.Color(0xd9683b);

  const cRidgeNight = new THREE.Color(0xa6c4ec);
  const cRidgeDusk = new THREE.Color(0xc8a4a6);
  const cRidgeDawn = new THREE.Color(0xcde0f8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0.85, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.15, e.windStrength ?? 0.68);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 相机水平视差平滑跟踪
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    const fireBreath = 0.86 + 0.10 * Math.sin(elapsed * 4.9) + 0.04 * Math.cos(elapsed * 11.7);
    const nightWeight = Math.max(0.35, night * 0.9 + dusk * 0.45);

    // 1. 主手绘全景弧幕动态融合（暴雪蓝夜 × 冲天火光高清晰度常亮）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cNightTint);
      if (sun > 0.01) tmpColA.lerp(cDawnTint, sun * 0.28);
      if (dusk > 0.01) tmpColA.lerp(cDuskTint, dusk * 0.34);
      const hazeMix = Math.min(0.32, fog * 0.26 + rain * 0.06);
      tmpColA.lerp(cFogTint, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持暴雪夜全景庄园与火光壮阔可见度，随火势微颤呼吸
      const baseEmit = 0.82 + night * 0.14 + dusk * 0.08 - fog * 0.14;
      backdrop.material.emissiveIntensity = baseEmit * (0.96 + 0.04 * fireBreath) + lightning * 0.42;
    }

    // 2. 同心火映雪岭层
    if (firelitRidge) {
      tmpColA.copy(cRidgeNight);
      if (dusk > 0.01) tmpColA.lerp(cRidgeDusk, dusk * 0.65);
      if (sun > 0.01) tmpColA.lerp(cRidgeDawn, sun * 0.55);
      firelitRidge.mat.color.copy(tmpColA);
      firelitRidge.mat.opacity = THREE.MathUtils.clamp(
        (0.34 + fog * 0.24 + rain * 0.08) * (0.94 + 0.06 * Math.sin(elapsed * 0.55)),
        0.18,
        0.58
      );
      firelitRidge.mesh.position.x = firelitRidge.baseX + smoothCamX * 0.20;
      firelitRidge.mesh.position.y = firelitRidge.baseY + Math.sin(elapsed * 0.28) * 0.06;
    }

    // 3. 火染暴雪浓烟云带 & 谷底雪雾卷动
    tmpColA.copy(cCloudColdNight);
    if (dusk > 0.01) tmpColA.lerp(cCloudColdDusk, dusk * 0.65);
    if (sun > 0.01) tmpColA.lerp(cCloudColdDawn, sun * 0.52);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudFireNight);
    if (dusk > 0.01) tmpColB.lerp(cCloudFireDusk, dusk * 0.55);
    if (sun > 0.01) tmpColB.lerp(cCloudFireDawn, sun * 0.45);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.35)) % 1.0;
      if (cb.offset < 0) cb.offset += 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uColdTint.value.copy(tmpColA);
      cb.mat.uniforms.uFireTint.value.copy(tmpColB);
      cb.mat.uniforms.uFireStrength.value = cb.fireBias * fireBreath * (0.72 + nightWeight * 0.38);
      cb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.16) + lightning * 0.12,
        0.12,
        0.68
      );
      cb.mesh.position.x = cb.baseX + smoothCamX * (0.22 - i * 0.04);
    }

    // 4. 左翼火海呼吸光晕 + 远景灯火/焰芯星点 + 冷月光晕（视差紧贴全景弧幕总移速，杜绝漫游漂移）
    firePulseGlow.mat.uniforms.uTime.value = elapsed;
    firePulseGlow.mat.uniforms.uWind.value = wind;
    firePulseGlow.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.66 + night * 0.34 + dusk * 0.18) * fireBreath * (1.0 - fog * 0.24),
      0.32,
      1.15
    );
    firePulseGlow.mesh.position.x = BACKDROP_BASE_X + smoothCamX * 0.35;

    manorLightStars.material.uniforms.uTime.value = elapsed;
    manorLightStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.58 + night * 0.48 + dusk * 0.24) * fireBreath * (1.0 - fog * 0.32),
      0.24,
      1.28
    );
    manorLightStars.points.position.x = smoothCamX * 0.34;

    if (moonHalo) {
      const moonPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.85);
      moonHalo.mat.opacity = THREE.MathUtils.clamp(
        (0.18 + night * 0.24) * (1.0 - fog * 0.50) * moonPulse + lightning * 0.22,
        0.04,
        0.52
      );
      moonHalo.sprite.position.x = moonHalo.baseX + smoothCamX * 0.36;
    }

    // 5. 高空斜飞火星余烬与暴雪雪沫双色流
    emberSnowStream.material.uniforms.uTime.value = elapsed;
    emberSnowStream.material.uniforms.uWind.value = wind;
    emberSnowStream.material.uniforms.uEmberIntensity.value = THREE.MathUtils.clamp(
      (0.76 + night * 0.30 + dusk * 0.14) * fireBreath,
      0.35,
      1.25
    );
    emberSnowStream.material.uniforms.uSnowIntensity.value = THREE.MathUtils.clamp(
      0.56 + rain * 0.42 + fog * 0.22,
      0.30,
      1.05
    );
  }

  function dispose() {
    for (let i = 0; i < maskedObjects.length; i++) {
      try {
        maskedObjects[i].obj.visible = maskedObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedObjects.length = 0;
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
 * js/world3d/layers/manor_escape_night/near.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 前景框景与中景地貌精修层（R2 + R3 + R4 + R6 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与四机位零遮挡铁律：
 *   - R2 前景电影级框景（z > walkBounds.maxZ = 3.0）：左右对称暴雪压折断枝雪松、锯齿挂雪枯枝、
 *        低矮残损雪地木栅栏（InstancedMesh 合批）、前景斜掠暖橙火星与风雪丝带；严留中央雪径与四机位视野。
 *   - R3 中景石构解积木化：为密道岩门与庄园外围断壁叠加风化哥特尖拱石框（H.createExtrudedGothicArch）、
 *        PBR ashlar 凹凸/粗糙度贴图、积雪压檐与半透明冰凌，中轴火光庄园视野完全畅通。
 *   - R4 地坪、半冻黑冰水洼与接触阴影：4 处黑冰融雪水洼（H.createWetPuddleMirror，冷月蓝与远火橙双色微映 +
 *        踏水涟漪）、雪辙路缘石修边，以及全场景松树/巨石/石碑/断木/出口接触阴影彻底去悬浮。
 *   - R6 & R7 猎猎作响的深蓝残旗、低矮覆雪冷杉灌丛、双色雪沫/火星体积光尘。
 */

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建前景深度带斜飞的暖橙火星余烬 + 暴雪寒风雪丝（GPU 驱动，零每帧 GC）
 */
function createForegroundEmberSnowSweep(THREE, tracker, rng, count = 110) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3);

  const cEmber1 = new THREE.Color(0xff5e1a);
  const cEmber2 = new THREE.Color(0xff9f38);
  const cEmber3 = new THREE.Color(0xffe082);
  const cSnow1 = new THREE.Color(0xe0f2fe);
  const cSnow2 = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.52);
    positions[i * 3] = (rng() - 0.5) * 32;
    positions[i * 3 + 1] = 0.4 + rng() * 5.8;
    positions[i * 3 + 2] = 3.55 + rng() * 4.4;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmber1 : p < 0.78 ? cEmber2 : cEmber3);
      sizes[i] = 9.0 + rng() * 14.0;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnow1 : cSnow2);
      sizes[i] = 6.0 + rng() * 10.0;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.75 + rng() * 0.9;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uIntensity: { value: 0.86 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float isEmber = aSeed.z;
        vColor = aColor;

        vec3 p = position;
        float w = 0.6 + uWind * 1.3;
        if (isEmber > 0.5) {
          float cyc = fract(phase + uTime * 0.11 * spd * w);
          p.x = mix(-18.0, 18.0, cyc);
          p.y = 0.45 + fract(phase * 1.7 + cyc * 0.55) * 5.2 + sin(uTime * 3.2 + phase * 19.0) * 0.35;
          vAlpha = sin(cyc * 3.14159) * (0.68 + 0.32 * sin(uTime * 10.5 + phase * 24.0));
        } else {
          float cyc = fract(phase + uTime * 0.16 * spd * w);
          p.x = mix(19.0, -19.0, cyc);
          p.y = 6.4 - fract(phase * 1.3 + cyc * 0.85) * 6.0;
          vAlpha = sin(cyc * 3.14159) * 0.62;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(2.5, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / dist), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float halo = smoothstep(0.5, 0.04, d);
        float hot = exp(-d * d * 24.0);
        float a = clamp((halo * 0.58 + hot * 0.62) * vAlpha * uIntensity, 0.0, 0.96);
        gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.42), a);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_near_layer';
  const rng = makeSeededRng(20260491);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.54; // 3.54（贴合南侧雪坡前沿，不侵占步行区）

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x332218,
    bumpMap: bumpWood,
    bumpScale: 0.028,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b4b32,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5f6e86,
    bumpMap: bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f4c63,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.86,
    metalness: 0.08,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.56,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.44,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f1ff,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.16,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  // 辅助函数：挂一排长短错落的冰凌
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.038, 1.0, 5));
  icicleGeo.rotateX(Math.PI);
  function addIcicleRow(parent, x0, x1, y, z, count, lenMin = 0.22, lenMax = 0.56) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const len = lenMin + rng() * (lenMax - lenMin);
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04, y - len * 0.48, z + (rng() - 0.5) * 0.04);
      ic.scale.set(0.75 + rng() * 0.55, len, 0.75 + rng() * 0.55);
      parent.add(ic);
    }
  }

  /* ==========================================================================
   * 【一】R2 前景电影级框景（z > walkBounds.maxZ，严格避开中央雪径与四机位视线）
   *   1. 左右对称暴雪压折断枝雪松主干 + 锯齿挂雪枯枝 + snowPine 叶簇
   *   2. 南坡残损低矮木栅栏分段（InstancedMesh 合批）
   *   3. 前景斜飞暖橙余烬与暴雪飞雪丝带
   * ========================================================================== */

  function addBrokenSnowPineWing({ x, z, dirSign, trunkH = 6.2, reach = 2.45, seedBase = 101 }) {
    const gy = sampleGroundY(x, z);
    const wing = new THREE.Group();
    wing.position.set(x, gy - 0.15, z);

    // 1. 暴雪压倾的粗壮深棕松干（微微向画面内侧倾斜，顶端撕裂折断茬口）
    const trunkTilt = -dirSign * 0.16;
    const trunkGroup = new THREE.Group();
    trunkGroup.rotation.z = trunkTilt;

    const lowerTrunk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, trunkH * 0.65, 9)),
      barkMat
    );
    lowerTrunk.position.y = trunkH * 0.325;
    lowerTrunk.castShadow = true;

    const upperTrunk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.16, 0.24, trunkH * 0.38, 8)),
      barkMat
    );
    upperTrunk.position.set(dirSign * 0.08, trunkH * 0.80, -0.05);
    upperTrunk.rotation.z = -dirSign * 0.08;
    trunkGroup.add(lowerTrunk, upperTrunk);

    // 锯齿状折断木茬（3 根错落参差的断裂木刺 + 积雪堆盖）
    for (let s = 0; s < 3; s++) {
      const sh = 0.42 + s * 0.16;
      const splinter = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.055, sh, 5)),
        s === 1 ? splinterWoodMat : barkMat
      );
      splinter.position.set(
        dirSign * 0.12 + (s - 1) * 0.07,
        trunkH * 0.98 + sh * 0.35,
        -0.06 + (s % 2) * 0.05
      );
      splinter.rotation.z = (s - 1) * 0.22;
      trunkGroup.add(splinter);
    }

    // 根部半埋厚雪堆与接触阴影
    const rootSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.76, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      snowMat
    );
    rootSnow.scale.set(1.25, 0.48, 1.12);
    rootSnow.position.y = 0.05;
    wing.add(trunkGroup, rootSnow);

    const sh = H.createContactShadowDecal(tracker, { w: 2.35, d: 2.15, opacity: 0.48, y: 0.16 });
    wing.add(sh);

    // 2. 两条向画面上角斜探的锯齿挂雪断枝（带白雪脊层，吃足移轴前景虚化，绝不挡中央火光庄园）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(dirSign * 0.22, trunkH * 0.78, -0.18);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.24, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.04, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.26, -0.22),
      new THREE.Vector3(dirSign * reach, -0.44, -0.34),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.088, 7, false)),
      barkMat
    );
    // 挂雪厚白顶脊（略向上偏移贴合树枝上背）
    const snowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.31, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.11, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.19, -0.22),
      new THREE.Vector3(dirSign * reach * 0.94, -0.35, -0.32),
    ]);
    const boughSnow = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowCurve, 12, 0.068, 6, false)),
      snowMat
    );

    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.0, -0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.52, -0.26),
      new THREE.Vector3(dirSign * reach * 0.78, -0.84, -0.38),
    ]);
    const forkBough = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(forkCurve, 10, 0.048, 6, false)),
      barkMat
    );
    boughPivot.add(mainBough, boughSnow, forkBough);

    // 挂雪断枝冰凌点缀
    addIcicleRow(boughPivot, dirSign * reach * 0.24, dirSign * reach * 0.80, -0.16, -0.18, 4, 0.18, 0.38);

    // 3. 覆雪寒松多层手绘叶簇（H.createLayeredFoliageCluster snowPine）
    const pineClusterA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.72,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.065,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineClusterA.position.set(dirSign * reach * 0.62, -0.18, -0.18);

    const pineClusterB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.072,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineClusterB.position.set(dirSign * reach * 0.25, -0.85, -0.30);

    boughPivot.add(pineClusterA, pineClusterB);
    foliageAnimators.push(pineClusterA, pineClusterB);
    wing.add(boughPivot);
    group.add(wing);

    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左右对称前景断枝雪松（严格守在 hero/far 极左右 bokeh 画框边角，四机位中央 60% 视野 100% 零遮挡）
  addBrokenSnowPineWing({ x: -8.45, z: 5.95, dirSign: 1, trunkH: 6.1, reach: 2.15, seedBase: 111 });
  addBrokenSnowPineWing({ x: 8.65, z: 5.95, dirSign: -1, trunkH: 6.2, reach: 2.15, seedBase: 211 });
  // 东西远端漫游框景雪松
  addBrokenSnowPineWing({ x: -19.2, z: 5.45, dirSign: 1, trunkH: 5.8, reach: 2.10, seedBase: 311 });
  addBrokenSnowPineWing({ x: 18.9, z: 5.35, dirSign: -1, trunkH: 5.9, reach: 2.10, seedBase: 411 });

  // 2. 南坡低矮残损雪地木栅栏分段（InstancedMesh 高效合批，高度 <= 0.88m 绝不遮挡任何机位）
  const fenceBays = [
    [-18.6, -14.8],
    [-12.6, -8.4],
    [-4.8, -2.0],
    [4.4, 9.0],
    [11.4, 15.6],
  ];
  const postList = [];
  const railList = [];
  const snowCapList = [];
  const bracketList = [];

  for (let b = 0; b < fenceBays.length; b++) {
    const [x0, x1] = fenceBays[b];
    const span = x1 - x0;
    const postCount = Math.max(3, Math.round(span / 1.35) + 1);
    const step = span / (postCount - 1);

    for (let i = 0; i < postCount; i++) {
      const px = x0 + i * step;
      const pz = fgEdgeZ + (rng() - 0.5) * 0.14;
      const gy = sampleGroundY(px, pz);
      const broken = (i === 1 && b % 2 === 0);
      const h = broken ? 0.54 + rng() * 0.14 : 0.78 + rng() * 0.14;
      const tiltZ = (rng() - 0.5) * 0.22 + (broken ? 0.18 : 0);
      const tiltX = (rng() - 0.5) * 0.12;
      postList.push({ x: px, y: gy + h * 0.44, z: pz, h, rx: tiltX, rz: tiltZ });
      snowCapList.push({ x: px - Math.sin(tiltZ) * h * 0.46, y: gy + h * 0.90, z: pz, sx: 0.16, sy: 0.08, sz: 0.16, rz: tiltZ });

      if (i < postCount - 1) {
        const nx = x0 + (i + 1) * step;
        const midX = (px + nx) * 0.5;
        const midY = sampleGroundY(midX, fgEdgeZ);
        const dropTop = (b === 2 && i === 1) || (b === 3 && i === 2);
        // 上横梁（部分被雪压折斜垂）
        railList.push({
          x: midX,
          y: midY + (dropTop ? 0.46 : 0.68),
          z: fgEdgeZ + 0.03,
          len: step * 1.04,
          rz: dropTop ? -0.24 : (rng() - 0.5) * 0.06,
        });
        if (!dropTop) {
          snowCapList.push({
            x: midX,
            y: midY + 0.745,
            z: fgEdgeZ + 0.03,
            sx: step * 0.92,
            sy: 0.065,
            sz: 0.095,
            rz: 0,
          });
        }
        // 下横梁
        railList.push({
          x: midX,
          y: midY + 0.32,
          z: fgEdgeZ + 0.02,
          len: step * 1.02,
          rz: (rng() - 0.5) * 0.05,
        });
        bracketList.push({ x: px, y: midY + 0.68, z: fgEdgeZ + 0.065 });
      }
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInst(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInst(new THREE.CylinderGeometry(0.052, 0.068, 1.0, 7), barkMat, postList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(1, it.h, 1);
  });
  buildInst(new THREE.BoxGeometry(1.0, 0.072, 0.055), splinterWoodMat, railList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.len, 1, 1);
  });
  buildInst(new THREE.SphereGeometry(0.5, 7, 5), snowMat, snowCapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(new THREE.BoxGeometry(0.08, 0.04, 0.03), ironMat, bracketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 前景斜飞火星余烬与风雪丝带
  const fgSweep = createForegroundEmberSnowSweep(THREE, tracker, rng, 110);
  group.add(fgSweep.points);

  /* ==========================================================================
   * 【二】R3 中景石墙残构与密道古石界门解积木化（H.createExtrudedGothicArch + PBR 凹凸 + 积雪冰凌）
   * ========================================================================== */

  // 1. 左侧密道石暗门外覆斜角风化哥特拱框与积雪压檐（对齐 secretDoorGroup @ (-20.4, 0, -0.75), ry=0.42π）
  const secretArchWrap = new THREE.Group();
  secretArchWrap.position.set(-20.4, 0, -0.75);
  secretArchWrap.rotation.y = Math.PI * 0.42;

  const secretGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 3.10,
    height: 4.45,
    frameWidth: 0.36,
    depth: 0.56,
    springRatio: 0.58,
    color: 0x62738c,
    accentColor: 0x94a3b8,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  secretGothicArch.position.set(0, 0, 0.68);
  secretArchWrap.add(secretGothicArch);

  // 两侧风化扶壁石墩 + 积雪厚压檐 + 冰凌
  [-2.25, 2.25].forEach((bx) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 4.95, 1.05)), weatheredStoneMat);
    buttress.position.set(bx, 2.42, 0.36);
    buttress.castShadow = true;
    const bCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.24, 1.22)), snowMat);
    bCap.position.set(bx, 4.98, 0.36);
    secretArchWrap.add(buttress, bCap);
  });
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.32, 0.95)), darkStoneMat);
  archCornice.position.set(0, 4.78, 0.55);
  const archSnowDrift = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.35, 0.26, 1.06)), snowMat);
  archSnowDrift.position.set(0, 5.04, 0.56);
  secretArchWrap.add(archCornice, archSnowDrift);
  addIcicleRow(secretArchWrap, -2.1, 2.1, 4.62, 0.92, 9, 0.24, 0.62);
  group.add(secretArchWrap);

  // 2. 庄园外围界墙残构：左右分列于悬崖观望台外侧（x = -5.1 和 x = +5.7，z = -3.35）
  //    中央 [-3.7, +4.3] 完全留空，保证远景燃烧公爵府壮阔全景 100% 畅通！
  function buildRuinedEstateGatePier({ x, z, sideSign }) {
    const gy = sampleGroundY(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy - 0.08, z);

    // 侧翼风化哥特尖拱残窗（向山林外侧延展）
    const ruinArch = H.createExtrudedGothicArch(tracker, {
      width: 1.62,
      height: 3.35,
      frameWidth: 0.26,
      depth: 0.44,
      springRatio: 0.60,
      color: 0x677790,
      accentColor: 0x94a3b8,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ruinArch.position.set(sideSign * 1.15, 0, 0);
    ruinArch.rotation.y = sideSign * -0.14;
    pg.add(ruinArch);

    // 内侧主石界柱（阶梯底座 + 凹凸石身 + 崩缺柱冠 + 厚雪盖）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.44, 1.08)), darkStoneMat);
    plinth.position.y = 0.22;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 2.95, 0.80)), weatheredStoneMat);
    shaft.position.y = 1.88;
    shaft.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.22, 0.96)), darkStoneMat);
    collar.position.y = 3.42;
    const capSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.56, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      snowMat
    );
    capSnow.scale.set(1.05, 0.48, 1.02);
    capSnow.position.y = 3.52;

    // 残断矮石界墙向外侧衔接（高度渐低至 1.25m）
    const lowWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 1.28, 0.46)), weatheredStoneMat);
    lowWall.position.set(sideSign * 3.15, 0.62, -0.18);
    lowWall.rotation.y = sideSign * -0.18;
    const wallSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.72, 0.20, 0.54)), snowMat);
    wallSnow.position.set(sideSign * 3.15, 1.32, -0.18);
    wallSnow.rotation.y = sideSign * -0.18;

    // 墙头两根弯折铁矛尖
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.52, 6)), ironMat);
      sp.position.set(sideSign * (2.3 + k * 0.72), 1.56, -0.18);
      sp.rotation.z = (k - 1) * 0.14;
      pg.add(sp);
    }

    addIcicleRow(pg, -0.40, 0.40, 3.30, 0.46, 4, 0.18, 0.44);
    addIcicleRow(pg, sideSign * 0.45, sideSign * 1.85, 3.10, 0.26, 4, 0.16, 0.38);

    pg.add(
      plinth, shaft, collar, capSnow, lowWall, wallSnow,
      H.createContactShadowDecal(tracker, { w: 2.8, d: 1.85, opacity: 0.46, y: 0.10, shape: 'rect' })
    );
    group.add(pg);
  }

  buildRuinedEstateGatePier({ x: -5.10, z: -3.35, sideSign: -1 });
  buildRuinedEstateGatePier({ x: 5.70, z: -3.35, sideSign: 1 });

  // 3. 观望悬崖旧石护桩底座线脚升级（贴合原场景 x = -0.1..4.25, z = -2.95 的 4 根矮石桩）
  for (let i = 0; i < 4; i++) {
    const px = -0.1 + i * 1.45;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.18, 0.36)), darkStoneMat);
    collar.position.set(px, 0.09, -2.95);
    const frostDrift = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.24, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowMat
    );
    frostDrift.scale.set(1.2, 0.42, 1.0);
    frostDrift.position.set(px, 0.02, -2.85);
    group.add(collar, frostDrift);
  }

  /* ==========================================================================
   * 【三】R4 地坪修边、4 处半冻结黑冰融雪水洼与全场景接触阴影扎根
   * ========================================================================== */

  // 1. 4 处半冻结黑冰融雪水洼（H.createWetPuddleMirror + 冷月蓝/远火橙双色反光 + 薄冰冻边）
  const puddleSpecs = [
    { x: -5.60, z: 0.85, rx: 1.58, rz: 0.78, baseOp: 0.78, fireBias: 0.46, seed: 19 },
    { x: -0.85, z: 1.65, rx: 1.82, rz: 0.88, baseOp: 0.82, fireBias: 0.54, seed: 37 }, // 英雄主水洼（联动 R8 交互）
    { x: 4.65, z: 0.95, rx: 1.52, rz: 0.74, baseOp: 0.76, fireBias: 0.42, seed: 53 },
    { x: 10.20, z: -0.65, rx: 1.44, rz: 0.72, baseOp: 0.74, fireBias: 0.38, seed: 71 },
  ];

  const iceRimGeo = tracker.geo(new THREE.RingGeometry(0.84, 1.06, 28));
  iceRimGeo.rotateX(-Math.PI * 0.5);
  const fireSheenGeo = tracker.geo(new THREE.CircleGeometry(0.76, 20));
  fireSheenGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: 0x3b5882, // 寒夜深黑冰蓝基底
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: true, // 暴雪微风持续吹起极细冰面微澜
      y: 0.029, // 严格高于原车辙贴花 0.025，零 Z-fighting
    });
    puddle.position.set(ps.x, 0, ps.z);

    // 边缘结霜薄冰壳环
    const rimMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.38,
      metalness: 0.08,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }));
    const rim = new THREE.Mesh(iceRimGeo, rimMat);
    rim.scale.set(ps.rx * 0.98, 1, ps.rz * 0.98);
    rim.position.y = 0.031;
    puddle.add(rim);

    // 远方燃烧庄园投在黑冰左半面的琥珀橙红倒影微光（随火光呼吸，零额外光源）
    let fireSheenMat = null;
    if (glowTex) {
      fireSheenMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xff7b2c,
        transparent: true,
        opacity: 0.28 * ps.fireBias,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const fireSheen = new THREE.Mesh(fireSheenGeo, fireSheenMat);
      fireSheen.scale.set(ps.rx * 0.85, 1, ps.rz * 0.72);
      fireSheen.position.set(-ps.rx * 0.24, 0.034, -ps.rz * 0.08);
      puddle.add(fireSheen);
    }

    group.add(puddle);
    puddleEntries.push({
      puddle,
      fireSheenMat,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      fireBias: ps.fireBias,
      phase: i * 1.65,
      lastStepRipple: -10,
    });
  }

  // 2. 雪辙道路两侧风化界石修边（InstancedMesh 单批绘制，勾勒逃亡雪径边界）
  const curbList = [];
  for (let x = -17.5; x <= 17.5; x += 2.35) {
    // 北沿避开西林出口(-1.8)与观望台(1.8)
    if (Math.abs(x + 1.8) > 2.2 && Math.abs(x - 1.8) > 2.6) {
      const nz = -2.42 + (rng() - 0.5) * 0.16;
      curbList.push({ x, y: sampleGroundY(x, nz) + 0.05, z: nz, sx: 0.38 + rng() * 0.24, sy: 0.14 + rng() * 0.08, sz: 0.24 + rng() * 0.12, ry: (rng() - 0.5) * 0.4 });
    }
    // 南沿错落覆雪路缘石
    const sz = 2.94 + (rng() - 0.5) * 0.18;
    curbList.push({ x: x + 0.65, y: sampleGroundY(x + 0.65, sz) + 0.05, z: sz, sx: 0.34 + rng() * 0.26, sy: 0.13 + rng() * 0.08, sz: 0.22 + rng() * 0.12, ry: (rng() - 0.5) * 0.5 });
  }
  buildInst(new THREE.DodecahedronGeometry(0.5, 0), darkStoneMat, curbList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, it.ry, 0);
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 3. 全场景接触阴影扎根（彻底消除雪松、巨石、石碑、木桩、残轮与灯柱的悬浮感）
  function addGroundedShadow(x, z, w, d, opacity = 0.42, shape = 'oval') {
    const gy = sampleGroundY(x, z);
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y: gy + 0.015,
      shape,
      color: 0x0b1224,
    });
    sh.position.set(x, gy + 0.015, z);
    group.add(sh);
  }

  // 原场景 18 棵雪松树根接触阴影
  const basePineCoords = [
    [-21.5, -3.4, 1.25], [-17.8, -5.2, 1.15], [-14.2, -4.4, 1.32],
    [-11.4, -6.8, 1.18], [-8.2, -5.4, 1.05], [-5.4, -6.2, 0.96],
    [-15.6, 4.4, 0.92], [-7.4, 4.9, 0.86], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [8.8, -5.6, 1.12], [11.6, -4.5, 1.28],
    [14.8, -6.4, 1.16], [17.6, -4.6, 1.3], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -8.8, 1.35], [10.4, -9.2, 1.1],
  ];
  for (let i = 0; i < basePineCoords.length; i++) {
    const [tx, tz, sc] = basePineCoords[i];
    addGroundedShadow(tx, tz, 2.35 * sc, 2.15 * sc, 0.40, 'oval');
  }

  // 原场景 9 块覆雪巨石接触阴影
  const baseRockCoords = [
    [-16.4, -3.4, 1.4], [-12.2, -3.8, 1.1], [-6.2, -3.4, 0.95],
    [4.6, -3.5, 1.25], [9.8, -3.4, 1.35], [15.4, -3.2, 1.2],
    [-13.8, 3.6, 0.9], [3.2, 3.8, 0.82], [16.2, 3.7, 1.05],
  ];
  for (let i = 0; i < baseRockCoords.length; i++) {
    const [rx, rz, sc] = baseRockCoords[i];
    addGroundedShadow(rx, rz, 2.2 * sc, 1.85 * sc, 0.42, 'oval');
  }

  // 原场景既有石碑、石灯、提灯木桩、马车残轮、霜盾观望石板、蓝银缎带与北境木桩阴影
  addGroundedShadow(-2.95, -2.90, 1.35, 1.15, 0.44, 'rect');  // 西林旧石路标
  addGroundedShadow(-0.58, -3.00, 1.10, 1.10, 0.42, 'oval');  // 西林石灯笼
  addGroundedShadow(1.80, -1.10, 2.75, 2.75, 0.36, 'oval');   // 观望石板
  addGroundedShadow(-9.20, -0.90, 1.45, 1.35, 0.44, 'oval');  // 留信木桩与提灯
  addGroundedShadow(7.40, -1.40, 2.65, 2.05, 0.46, 'oval');   // 倾覆残轮与皮箱
  addGroundedShadow(12.60, 0.90, 1.42, 1.18, 0.36, 'oval');   // 雪丘缎带
  addGroundedShadow(19.30, -1.10, 1.15, 1.15, 0.40, 'oval');  // 右侧路桩风灯
  addGroundedShadow(19.95, 2.10, 1.05, 1.05, 0.38, 'oval');   // 右侧南路桩

  /* ==========================================================================
   * 【四】R6 & R7 寒风残破深蓝旅旗 + 低矮覆雪冷杉灌丛 + 双色雪沫/火星光尘
   * ========================================================================== */

  // 1. 寒风中猎猎作响的残破深蓝威斯特利亚旅旗与路标布条（H.createDrapedFabricBanner）
  const bannerSpecs = [
    { x: -5.10, y: 3.12, z: -2.90, ry: 0.14, w: 0.72, h: 1.92, p: '#163a8a', a: '#cbd5e1', emblem: 'crystal', fringe: false },
    { x: 5.70, y: 3.12, z: -2.90, ry: -0.14, w: 0.72, h: 1.92, p: '#163a8a', a: '#cbd5e1', emblem: 'crest', fringe: false },
    { x: 16.55, y: 2.38, z: -2.15, ry: -0.28, w: 0.54, h: 1.48, p: '#1e3a8a', a: '#e2c57e', emblem: 'fleur', fringe: false },
  ];
  // 为东侧路标残旗立一根微斜铁木旗杆
  const eastFlagPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.055, 2.65, 7)), barkMat);
  eastFlagPole.position.set(16.55, 1.25, -2.28);
  eastFlagPole.rotation.z = -0.10;
  group.add(eastFlagPole);
  addGroundedShadow(16.55, -2.28, 0.85, 0.85, 0.38, 'oval');

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.15 });
  }

  // 2. 低矮覆雪冷杉灌丛（H.createLayeredFoliageCluster bush + snowPine，柔和衔接石墙与雪丘）
  const bushCoords = [
    [-14.8, -3.15, 1.65, 1.05],
    [-6.6, -3.25, 1.55, 0.96],
    [6.9, -3.25, 1.60, 0.98],
    [13.4, -3.10, 1.68, 1.04],
    [-11.6, 3.85, 1.55, 0.95],
    [-5.8, 4.35, 1.48, 0.92],
    [6.1, 4.25, 1.52, 0.94],
    [14.6, 3.85, 1.62, 0.98],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, bw, bh] = bushCoords[i];
    const gy = sampleGroundY(bx, bz);
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.78,
      layers: 6,
      swayAmp: 0.055,
      seed: 601 + i * 17,
      withShadow: true,
    });
    bush.position.set(bx, gy - 0.05, bz);
    group.add(bush);
    foliageAnimators.push(bush);
  }

  // 3. 双色体积光尘体系（H.createSunbeamDustMotes：冷蓝斜吹雪沫 + 炽橙飘摇余烬）
  const dustConfigs = [
    // 斜吹暴雪雪沫（左中 + 右中）
    {
      x: -6.2, y: 2.85, z: -0.6, rz: -0.34,
      opts: { count: 78, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 17, opacity: 0.62, speed: 0.46, seed: 801 },
    },
    {
      x: 7.4, y: 2.95, z: -0.5, rz: -0.32,
      opts: { count: 74, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 17, opacity: 0.60, speed: 0.44, seed: 802 },
    },
    // 飘摇明灭的琥珀橙余烬微粒（集中于中央观望窗与西林岔口）
    {
      x: 0.6, y: 2.65, z: -1.65, rz: 0.24,
      opts: { count: 68, width: 9.8, height: 5.2, depth: 4.8, colors: [0xff5a1f, 0xff8c2b, 0xffc15e, 0xffe4a0], size: 19, opacity: 0.74, speed: 0.40, seed: 803 },
    },
    {
      x: -11.4, y: 2.55, z: -1.25, rz: 0.20,
      opts: { count: 52, width: 8.4, height: 4.8, depth: 4.2, colors: [0xff6b26, 0xff9e3c, 0xffd27a], size: 18, opacity: 0.68, speed: 0.36, seed: 804 },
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
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()（零每帧 GC）
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const rain = THREE.MathUtils.clamp(safeEnv.rainIntensity || 0, 0, 1);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(safeEnv.lightningFlash || 0, 0, 1);
    const fireFlicker = 0.84 + 0.12 * Math.sin(elapsed * 6.3) + 0.04 * Math.cos(elapsed * 13.1);

    // 1. 前景与中景覆雪冷杉叶簇迎风剧烈摇摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.022 + wind * 0.044;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.9) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 1.25 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 寒风残破深蓝旅旗剧烈猎猎作响
    const bannerWind = 1.25 + wind * 2.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.35 + ba.phase, bannerWind);
    }

    // 3. 4 处半冻结黑冰水洼：火光微映呼吸 + 风雪与踏水微澜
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
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.76 + rain * 0.24));
      }
      if (pe.fireSheenMat) {
        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.8 + pe.phase);
        pe.fireSheenMat.opacity = Math.min(
          0.56,
          pe.fireBias * (0.28 + night * 0.24 + dusk * 0.14) * fireFlicker * pulse + lightning * 0.12
        );
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.86) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 4. 前景斜飞余烬雪丝 + 双色体积光尘
    fgSweep.material.uniforms.uTime.value = elapsed;
    fgSweep.material.uniforms.uWind.value = wind;
    fgSweep.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.68 + night * 0.28 + rain * 0.14) * fireFlicker,
      0.38,
      1.12
    );

    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 5. 冰凌冷蓝与雷电微折射
    icicleMat.emissiveIntensity = 0.12 + night * 0.14 + lightning * 0.55;
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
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
 * js/world3d/layers/manor_escape_night/props.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 英雄道具小景与原著微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   - R5 英雄级核心细致物品景：
 *       1) 仓促逃亡行囊遗迹组（-5.75, -1.68）：倒伏雪松断木、半埋皮质行囊、滑落雪面的威斯特利亚银质斗篷扣、
 *          倾倒微亮黄铜防风提灯（withLight: false，残焰颤动 + 雪面暖晕）、火漆折地图、匆忙捆扎的账簿契据；
 *       2) 风雪界碑与倾斜守夜灯柱（-4.15, 2.18）：定制 ExtrudeGeometry 哥特斜角刻字里程界碑配高清 CanvasTexture
 *          刻铭「威斯特利亚公爵领 · 往北境官道」+ 微倾 H.createCarvedLanternPost({ withLight: false }) 挂冰凌灯柱；
 *       3) 深雪车辙与断辕木轮残痕（2.72, 2.12）：半埋雪堆的铁箍马车木轮碎片、青铜轮毂、折断枯桩与残破挽具。
 *   - R6 次级微细节：焦黑飘灰羊皮纸残片、积雪块、断松枝、冻土碎石与覆雪矮冷杉灌丛。
 *   - R8 3 处克制催泪的原著转折点 [E] 微交互（与全部 3 出口及 4 原交互零重叠）。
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

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

/**
 * 绘制高清风化刻字里程界碑贴图：「威斯特利亚公爵领 · 往北境官道」
 */
function createMilestoneInscriptionTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7741);

  // 风化花岗青灰石面底色
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0.0, '#6e7c94');
  bg.addColorStop(0.45, '#59677e');
  bg.addColorStop(1.0, '#3e4a5e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 石材风化斑驳颗粒与裂纹
  for (let i = 0; i < 650; i++) {
    const px = rng() * 384;
    const py = rng() * 512;
    const sz = 1.5 + rng() * 4.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(218,232,250,0.08)' : 'rgba(18,24,38,0.12)';
    ctx.fillRect(px, py, sz, sz);
  }

  // 凿刻石框线
  ctx.strokeStyle = 'rgba(22, 30, 46, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 22, 344, 468);
  ctx.strokeStyle = 'rgba(214, 232, 255, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 30, 328, 452);

  // 顶部威斯特利亚八芒冰晶纹章浮雕
  const cx = 192;
  const cy = 104;
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 48 : 28;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  // 石刻阴影 + 雪霜嵌字：「威斯特利亚公爵领」「往北境官道」
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  function drawChiseledText(text, x, y, font) {
    ctx.font = font;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillText(text, x - 2, y - 2);
    ctx.fillStyle = '#e8f3ff';
    ctx.fillText(text, x, y);
  }

  drawChiseledText('威斯特利亚公爵领', 192, 198, 'bold 31px "Microsoft YaHei", "PingFang SC", Georgia, serif');

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(54, 234);
  ctx.lineTo(330, 234);
  ctx.stroke();

  drawChiseledText('往北境官道', 192, 286, 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif');
  drawChiseledText('NORTHERN HIGHWAY →', 192, 336, 'bold 17px Georgia, serif');

  // 指向东侧官道的深凿石箭标
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 392);
  ctx.lineTo(286, 392);
  ctx.moveTo(246, 366);
  ctx.lineTo(290, 392);
  ctx.lineTo(246, 418);
  ctx.stroke();

  drawChiseledText('距澄岚驿 · 十二里', 192, 446, '18px "Microsoft YaHei", "PingFang SC", serif');

  // 顶部积雪挂霜覆盖与石缝雪痕
  const frostTop = ctx.createLinearGradient(0, 0, 0, 74);
  frostTop.addColorStop(0.0, 'rgba(236, 246, 255, 0.86)');
  frostTop.addColorStop(0.55, 'rgba(220, 238, 255, 0.34)');
  frostTop.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, 384, 74);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制散开一角的火漆折地图贴图（公爵府、西林引水渠与北境官道炭笔急圈路线）
 */
function createEscapeMapTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 旧羊皮纸折痕基底
  const bg = ctx.createLinearGradient(0, 0, 384, 256);
  bg.addColorStop(0.0, '#efe3c6');
  bg.addColorStop(0.5, '#e2d1ae');
  bg.addColorStop(1.0, '#cab58d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 256);

  // 纸边火燎焦黑痕
  const charGrad = ctx.createRadialGradient(34, 28, 4, 34, 28, 72);
  charGrad.addColorStop(0.0, 'rgba(24, 14, 10, 0.82)');
  charGrad.addColorStop(0.55, 'rgba(92, 42, 18, 0.35)');
  charGrad.addColorStop(1.0, 'rgba(92, 42, 18, 0)');
  ctx.fillStyle = charGrad;
  ctx.fillRect(0, 0, 120, 110);

  // 十字折痕阴影
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(192, 0); ctx.lineTo(192, 256);
  ctx.moveTo(0, 128); ctx.lineTo(384, 128);
  ctx.stroke();

  // 手绘等高线、河谷与北境官道路线
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 178);
  ctx.bezierCurveTo(118, 160, 176, 112, 246, 108);
  ctx.bezierCurveTo(290, 104, 326, 78, 356, 58);
  ctx.stroke();

  // 炭笔匆忙画出的双圈与逃亡虚线
  ctx.strokeStyle = '#8b1e24';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(74, 168);
  ctx.quadraticCurveTo(190, 144, 322, 74);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(322, 74, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(322, 74, 16, 0, Math.PI * 2);
  ctx.stroke();

  // 右下角裂开的绯红威斯特利亚火漆印
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(324, 206, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(324, 206, 15, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  group.name = 'manor_escape_night_props_layer';
  const rng = makeSeededRng(20261255);

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 精制材质库
  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x36241a,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.88,
  }));

  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x201816,
    bumpMap: bumpWood,
    bumpScale: 0.02,
    roughness: 0.94,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2a19,
    bumpMap: bumpWood,
    bumpScale: 0.012,
    roughness: 0.66,
    metalness: 0.08,
  }));

  const leatherDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b170e,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const silverMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.24,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
  }));

  const royalEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 1.0,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a652,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughness: 0.30,
    metalness: 0.88,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627189,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.08,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.56,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f1ff,
    emissive: new THREE.Color(0x1e40af),
    emissiveIntensity: 0.14,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const watchLanterns = [];

  /* ==========================================================================
   * 【一】R5 英雄景 1：仓促逃亡行囊遗迹组（x: -5.75, z: -1.68）
   *   倒伏雪松旁半埋雪中的皮质行囊、威斯特利亚银质斗篷扣、倾倒微亮黄铜防风提灯(withLight: false)、
   *   散开一角的火漆折地图、匆忙捆扎的账簿契据（H.createDetailedBookstack）
   * ========================================================================== */
  const satchelGroup = new THREE.Group();
  satchelGroup.name = 'escape_satchel_vignette';
  const satchelY = sampleGroundY(-5.75, -1.68);
  satchelGroup.position.set(-5.75, satchelY, -1.68);
  group.add(satchelGroup);

  satchelGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 2.05, opacity: 0.46, y: 0.016 }));

  // 1. 倒伏雪松残干（斜卧在遗迹后缘，带断茬与顶雪层）
  const logGroup = new THREE.Group();
  logGroup.position.set(-0.22, 0.20, -0.36);
  logGroup.rotation.set(0.06, 0.26, Math.PI * 0.48);
  const logBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 2.35, 9)), darkBarkMat);
  logBody.castShadow = true;
  const logSnow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.19, 2.05, 7, 1, false, -0.9, 1.8)), snowMat);
  logSnow.position.set(-0.06, 0, 0.03);
  logGroup.add(logBody, logSnow);
  satchelGroup.add(logGroup);

  // 2. 半埋积雪的皮质逃亡行囊（ExtrudeGeometry 圆角皮袋 + 敞开皮盖 + 黄铜搭扣 + 垂落背带）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.28, 0.04, 0.14);
  bagGroup.rotation.set(0.12, 0.42, -0.18);

  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.28, 0);
  bagShape.lineTo(0.28, 0);
  bagShape.quadraticCurveTo(0.34, 0.02, 0.33, 0.12);
  bagShape.lineTo(0.30, 0.34);
  bagShape.quadraticCurveTo(0.28, 0.42, 0.20, 0.43);
  bagShape.lineTo(-0.20, 0.43);
  bagShape.quadraticCurveTo(-0.28, 0.42, -0.30, 0.34);
  bagShape.lineTo(-0.33, 0.12);
  bagShape.quadraticCurveTo(-0.34, 0.02, -0.28, 0);
  const bagGeo = tracker.geo(new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  bagGeo.translate(0, 0, -0.12);
  const bagBody = new THREE.Mesh(bagGeo, leatherMat);
  bagBody.castShadow = true;

  // 敞开半掀的皮质翻盖与双道皮扣带
  const bagFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.032, 0.30)), leatherDarkMat);
  bagFlap.position.set(0, 0.44, 0.08);
  bagFlap.rotation.x = 0.52;
  for (const sx of [-0.16, 0.16]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.32, 0.022)), leatherDarkMat);
    strap.position.set(sx, 0.22, 0.145);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), brassMat);
    buckle.position.set(sx, 0.18, 0.16);
    bagGroup.add(strap, buckle);
  }
  // 拖曳在雪地上的皮肩带
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, 0.32, 0),
    new THREE.Vector3(-0.48, 0.16, 0.18),
    new THREE.Vector3(-0.62, 0.03, 0.34),
    new THREE.Vector3(-0.42, 0.02, 0.56),
  ]);
  const shoulderStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 14, 0.016, 6, false)), leatherDarkMat);
  const bagSnowPile = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.34, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    snowMat
  );
  bagSnowPile.scale.set(1.25, 0.42, 1.05);
  bagSnowPile.position.set(-0.22, -0.02, -0.06);
  bagGroup.add(bagBody, bagFlap, shoulderStrap, bagSnowPile);
  satchelGroup.add(bagGroup);

  // 3. 滑落雪面的威斯特利亚银质斗篷扣（八角银徽 + 皇家蓝冰晶珐琅芯 + 冷银微闪）
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0.32, 0.042, 0.52);
  claspGroup.rotation.set(0.14, -0.35, 0.08);
  const claspRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 8)), silverMat);
  const claspGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), royalEnamelMat);
  claspGem.scale.set(1.0, 0.42, 1.0);
  claspGem.position.y = 0.018;
  const claspPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), silverMat);
  claspPin.rotation.z = Math.PI * 0.5;
  claspPin.position.set(0.02, 0.005, 0.04);
  claspGroup.add(claspRim, claspGem, claspPin);
  satchelGroup.add(claspGroup);

  // 4. 倾倒微亮的黄铜防风提灯（零 PointLight！纯自发光残焰 + 地面暖橙微晕）
  const tippedLantern = new THREE.Group();
  tippedLantern.position.set(0.68, 0.14, 0.12);
  tippedLantern.rotation.set(0.24, -0.45, 1.34);

  const tlBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.13, 0.04),
    new THREE.Vector2(0.095, 0.08),
  ], 8)), brassMat);
  const tlGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffeacc,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 1.55,
    roughness: 0.14,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.78,
  }));
  const tlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.088, 0.26, 6)), tlGlassMat);
  tlGlass.position.y = 0.20;
  const tlHood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.10, 0.07),
    new THREE.Vector2(0.035, 0.15),
    new THREE.Vector2(0.002, 0.18),
  ], 6)), brassMat);
  tlHood.position.y = 0.33;
  const tlFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.92 }));
  const tlFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.095, 6)), tlFlameMat);
  tlFlame.position.y = 0.19;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.28, 5)), ironMat);
    rib.position.set(Math.cos(a) * 0.10, 0.20, Math.sin(a) * 0.10);
    tippedLantern.add(rib);
  }
  tippedLantern.add(tlBase, tlGlass, tlHood, tlFlame);
  satchelGroup.add(tippedLantern);

  // 倒地提灯雪面暖橙晕（零光源，供 Bloom 渲染）
  let tippedGlowMat = null;
  if (glowTex) {
    tippedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffa43b,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPlane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.15, 22)), tippedGlowMat);
    glowPlane.rotation.x = -Math.PI * 0.5;
    glowPlane.position.set(0.54, 0.022, 0.24);
    satchelGroup.add(glowPlane);
  }

  // 5. 散开一角的火漆折地图（带轻微风掀弧度）
  const escapeMapTex = createEscapeMapTex(THREE, tracker);
  const mapGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.44, 8, 6));
  mapGeo.rotateX(-Math.PI * 0.5);
  const mPos = mapGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const mz = mPos.getZ(i);
    mPos.setY(i, 0.015 + Math.max(0, mx * 0.12) + Math.abs(mz) * 0.05);
  }
  mPos.needsUpdate = true;
  mapGeo.computeVertexNormals();
  const mapMesh = new THREE.Mesh(mapGeo, tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    roughness: 0.86,
    side: THREE.DoubleSide,
  })));
  mapMesh.position.set(-0.02, 0.022, 0.56);
  mapMesh.rotation.y = 0.28;
  satchelGroup.add(mapMesh);

  // 6. 匆忙捆扎的账簿契据（H.createDetailedBookstack）
  const deedBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  deedBooks.position.set(0.32, 0.015, -0.08);
  deedBooks.rotation.y = -0.38;
  satchelGroup.add(deedBooks);

  /* ==========================================================================
   * 【二】R5 英雄景 2：风雪里程界碑与倾斜守夜灯柱（x: -4.15, z: 2.18）
   *   定制 ExtrudeGeometry 哥特尖顶刻字界碑 + 挂冰凌倾斜守夜灯柱（withLight: false）
   * ========================================================================== */
  const milestoneGroup = new THREE.Group();
  milestoneGroup.name = 'northern_milestone_vignette';
  const mileY = sampleGroundY(-4.15, 2.18);
  milestoneGroup.position.set(-4.15, mileY, 2.18);
  milestoneGroup.rotation.y = 0.24;
  group.add(milestoneGroup);

  milestoneGroup.add(H.createContactShadowDecal(tracker, { w: 1.55, d: 1.25, opacity: 0.46, y: 0.014, shape: 'rect' }));

  // 阶梯风化基座
  const steleBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.62)), stoneMat);
  steleBase1.position.y = 0.11;
  const steleBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.16, 0.48)), stoneMat);
  steleBase2.position.y = 0.29;
  milestoneGroup.add(steleBase1, steleBase2);

  // 定制 ExtrudeGeometry 哥特尖顶风化界碑石身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.34, 0);
  steleShape.lineTo(0.34, 0);
  steleShape.lineTo(0.32, 0.92);
  steleShape.quadraticCurveTo(0.28, 1.18, 0, 1.32);
  steleShape.quadraticCurveTo(-0.28, 1.18, -0.32, 0.92);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  steleGeo.translate(0, 0.34, -0.12);
  const steleBody = new THREE.Mesh(steleGeo, stoneMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  milestoneGroup.add(steleBody);

  // 高清 CanvasTexture 石刻铭文面（「威斯特利亚公爵领 · 往北境官道」）
  const mileTex = createMilestoneInscriptionTex(THREE, tracker);
  const milePlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mileTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.014,
    roughness: 0.74,
    metalness: 0.05,
  }));
  const mileFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileFront.position.set(0, 0.88, 0.156);
  const mileBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileBack.position.set(0, 0.88, -0.156);
  mileBack.rotation.y = Math.PI;
  milestoneGroup.add(mileFront, mileBack);

  // 碑顶积雪厚帽 + 细长冰凌挂檐
  const steleSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    snowMat
  );
  steleSnow.scale.set(1.02, 0.52, 0.88);
  steleSnow.position.set(0, 1.56, 0);
  milestoneGroup.add(steleSnow);

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.024, 1.0, 5));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 5; i++) {
    const len = 0.14 + rng() * 0.24;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    ic.position.set(-0.24 + i * 0.12, 1.46 - len * 0.45, 0.15);
    ic.scale.set(0.8, len, 0.8);
    milestoneGroup.add(ic);
  }

  // 倾斜守夜灯柱（H.createCarvedLanternPost withLight: false + 挂冰凌 + 雪面暖橙反光池）
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  function addWatchmanLanternPost(x, z, ry, tiltZ, height = 2.55, tag = 'mile') {
    const gy = sampleGroundY(x, z);
    const post = H.createCarvedLanternPost(tracker, {
      height,
      style: 'curved',
      color: 0xffb347,
      ironColor: 0x1b2230,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(x, gy, z);
    post.rotation.set(0.04, ry, tiltZ);

    // 灯罩外沿挂 3 根迷你冰凌
    for (let k = 0; k < 3; k++) {
      const len = 0.14 + k * 0.05;
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(0.56 + (k - 1) * 0.12, height - 0.28 - len * 0.4, 0.08);
      ic.scale.set(0.75, len, 0.75);
      post.add(ic);
    }
    group.add(post);

    let poolMat = null;
    if (glowTex) {
      poolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffb454,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.position.set(x + Math.cos(ry) * 0.52, gy + 0.018, z - Math.sin(ry) * 0.52);
      group.add(pool);
    }
    watchLanterns.push({ post, poolMat, baseTiltZ: tiltZ, phase: x * 0.37, tag });
  }

  // 主界碑旁微倾守夜灯柱 + 东侧北境官道入口呼应守夜灯柱
  addWatchmanLanternPost(-4.92, 2.34, -0.35, -0.11, 2.55, 'mile');
  addWatchmanLanternPost(16.10, -1.68, -2.55, 0.10, 2.75, 'east');

  /* ==========================================================================
   * 【三】R5 英雄景 3：深雪车辙与断辕木轮残痕（x: 2.72, z: 2.12，正面切入 props/hero 视角）
   * ========================================================================== */
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'snow_wheel_debris_vignette';
  const debY = sampleGroundY(2.72, 2.12);
  debrisGroup.position.set(2.72, debY, 2.12);
  debrisGroup.rotation.y = -0.32;
  group.add(debrisGroup);

  debrisGroup.add(H.createContactShadowDecal(tracker, { w: 2.45, d: 1.75, opacity: 0.44, y: 0.015 }));

  // 半掩雪堆
  const debSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.50)),
    snowMat
  );
  debSnow.scale.set(1.28, 0.34, 0.88);
  debSnow.position.set(0.15, -0.02, 0.10);
  debrisGroup.add(debSnow);

  // 崩断的铁箍马车木轮碎片
  const wheelFrag = new THREE.Group();
  wheelFrag.position.set(-0.26, 0.22, -0.08);
  wheelFrag.rotation.set(1.18, 0.24, -0.36);
  const wWoodRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.056, 8, 20, Math.PI * 1.18)), darkBarkMat);
  const wIronTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.595, 0.022, 6, 20, Math.PI * 1.18)), ironMat);
  const wHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.22, 10)), ironMat);
  wHub.rotation.x = Math.PI * 0.5;
  const wHubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 6, 14)), brassMat);
  wheelFrag.add(wWoodRim, wIronTire, wHub, wHubBand);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 1.25;
    const len = k === 5 ? 0.26 : 0.54;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, len, 6)), k === 5 ? charredWoodMat : darkBarkMat);
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelFrag.add(spoke);
  }
  debrisGroup.add(wheelFrag);

  // 折断马车辕木与雪中枯桩
  const snappedShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.085, 0.095)), charredWoodMat);
  snappedShaft.position.set(0.42, 0.14, -0.18);
  snappedShaft.rotation.set(0.08, 0.52, -0.14);
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.56, 8)), darkBarkMat);
  stump.position.set(0.76, 0.26, 0.22);
  stump.rotation.z = 0.14;
  const stumpSnow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.18, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    snowMat
  );
  stumpSnow.position.set(0.72, 0.52, 0.22);
  debrisGroup.add(snappedShaft, stump, stumpSnow);

  /* ==========================================================================
   * 【四】黑冰水洼边沿互动视觉点缀（-0.85, 1.65）+ R6 次级微细节与散落物
   * ========================================================================== */
  const puddleFxGroup = new THREE.Group();
  puddleFxGroup.position.set(-0.85, 0.032, 1.65);
  const iceBurstRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb454,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.86, 28)), iceBurstRingMat);
  iceBurstRing.rotation.x = -Math.PI * 0.5;
  const iceBurstBlueMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstBlue = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.54, 24)), iceBurstBlueMat);
  iceBurstBlue.rotation.x = -Math.PI * 0.5;

  // 英雄黑冰水洼边沿的薄霜冰晶碎棱与半冻残信角（强化 props 近景特写细节）
  const rimShardGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 5));
  [
    [-1.42, 0.06, 0.38, 0.28, -0.35],
    [-1.24, 0.05, 0.52, -0.22, 0.42],
    [1.36, 0.05, -0.34, 0.32, 0.24],
  ].forEach(([sx, sy, sz, rx, rz]) => {
    const sh = new THREE.Mesh(rimShardGeo, icicleMat);
    sh.position.set(sx, sy, sz);
    sh.rotation.set(rx, sx * 2.1, rz);
    puddleFxGroup.add(sh);
  });
  const wetScrap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: escapeMapTex, color: 0xb8c4d8, roughness: 0.42, side: THREE.DoubleSide }))
  );
  wetScrap.rotation.set(-Math.PI * 0.5, 0.48, 0);
  wetScrap.position.set(-0.92, 0.008, 0.62);
  puddleFxGroup.add(iceBurstRing, iceBurstBlue, wetScrap);
  group.add(puddleFxGroup);

  // R6 散落物集群（焦黑飘灰羊皮纸残片、风吹雪堆块、冻土碎石）
  const scatterSpecs = [
    { x: -5.35, z: -1.15, opts: { type: 'papers', count: 7, radius: 1.25, scale: 0.88, color: 0x7f1d1d, y: 0.028, seed: 501 } },
    { x: 2.65, z: 1.75, opts: { type: 'papers', count: 5, radius: 1.10, scale: 0.82, color: 0x3b2316, y: 0.028, seed: 502 } },
    { x: -0.95, z: 2.25, opts: { type: 'snow', count: 14, width: 6.8, depth: 1.15, scale: 0.82, seed: 503 } },
    { x: -10.5, z: -1.95, opts: { type: 'snow', count: 16, width: 9.5, depth: 1.25, scale: 0.90, seed: 504 } },
    { x: 9.6, z: 2.20, opts: { type: 'snow', count: 16, width: 10.0, depth: 1.25, scale: 0.88, seed: 505 } },
    { x: 0.5, z: -2.15, opts: { type: 'pebbles', count: 24, width: 14.0, depth: 0.72, scale: 0.74, color: 0x52627a, seed: 506 } },
    { x: -3.2, z: 2.55, opts: { type: 'pebbles', count: 22, width: 12.5, depth: 0.65, scale: 0.72, color: 0x4d5d75, seed: 507 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // R6 合批断松枝散落（InstancedMesh，增添暴雪林间狼藉感）
  const twigCount = 26;
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.028, 0.68, 5));
  twigGeo.rotateZ(Math.PI * 0.5);
  const twigInst = new THREE.InstancedMesh(twigGeo, darkBarkMat, twigCount);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < twigCount; i++) {
    const tx = -16.5 + rng() * 33.0;
    const tz = (i % 2 === 0) ? (-2.25 + rng() * 0.85) : (1.85 + rng() * 1.10);
    tmpDummy.position.set(tx, sampleGroundY(tx, tz) + 0.025, tz);
    tmpDummy.rotation.set((rng() - 0.5) * 0.15, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    const sc = 0.65 + rng() * 0.9;
    tmpDummy.scale.set(sc, sc, sc);
    tmpDummy.updateMatrix();
    twigInst.setMatrixAt(i, tmpDummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  group.add(twigInst);

  // R6 道具旁低矮覆雪冷杉灌丛点缀
  [
    [-6.65, -2.05, 1.32, 0.82, 701],
    [-4.68, 2.55, 1.24, 0.78, 702],
    [3.55, 2.45, 1.28, 0.80, 703],
  ].forEach(([bx, bz, bw, bh, sd]) => {
    const b = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.8,
      layers: 5,
      swayAmp: 0.05,
      seed: sd,
      withShadow: true,
    });
    b.position.set(bx, sampleGroundY(bx, bz) - 0.04, bz);
    group.add(b);
    foliageItems.push(b);
  });

  /* ==========================================================================
   * 【五】R8 3 处克制催泪的原著转折点 [E] 微交互（与既有出口/交互严格零重叠）
   *   1. escape_satchel_clasp       @ (-5.55, -1.05) r=1.45
   *   2. northern_milestone_stele   @ (-3.95,  1.68) r=1.35
   *   3. black_ice_fire_reflection  @ (-0.92,  1.98) r=1.32
   * ========================================================================== */
  const fxState = {
    satchelTimer: 0,
    satchelIdx: 0,
    mileTimer: 0,
    mileIdx: 0,
    iceTimer: 0,
    iceIdx: 0,
  };

  const satchelLines = [
    '半埋在积雪里的皮行囊没来得及系紧，敞开的夹层滚出几册捆得匆忙的领地契据。旁边落着一枚磨亮的威斯特利亚银扣，扣背还沾着一点没来得及擦净的炉灰。',
    '倒在雪里的黄铜风灯只剩一点将熄未熄的灯芯。大概是有人匆忙换马时绊到了树根，连捡起斗篷扣的半息工夫都没敢耽搁。',
    '折开一角的羊皮地图上，通往北境官道的驿站被炭笔急急圈了两道。火漆压得歪斜，却把每一处能避开大路追骑的岔口都标了出来。',
  ];

  const milestoneLines = [
    '指尖扫去石槽里的冻雪，「威斯特利亚公爵领 · 往北境官道」的刻字在远火微光里显出轮廓。往常坐马车出远门时，这块界碑总是在打盹间一晃而过。',
    '碑顶结了一排细长冰凌，在夜风里被远处火光映得发红。跨过这条界线，身后便不再是能安心喝茶看书的领地，而是一路向北的漫长冬途。',
    '倾斜的铁艺灯柱在暴雪里咯吱作响，灯罩结着薄霜却仍稳稳亮着微光。希尔维亚把领口拢紧了些：「至少风雪还没把北上的路彻底封死。」',
  ];

  const blackIceLines = [
    '车辙碾出的浅洼结了半层薄黑冰，冰下残水里同时映着两片天——左侧是吞没公爵府西翼的赤红火云，右侧却悬着一轮冷得发白的圆月。',
    '一枚飘落的余烬坠在黑冰边缘，「嗤」地化开一小圈水汽便熄了。冰面微微颤动，把火光与雪影揉成细碎的橘蓝波纹。',
    '水洼映出她被冷风吹乱的银发。希尔维亚站起身，没有再多看那片摇晃的红光：「等走过这个冬天，总会有重新安稳下来的一天。」',
  ];

  function addInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0.02, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addInteractMarker(-5.55, -1.05, 0xfbbf24);
  addInteractMarker(-3.95, 1.68, 0x93c5fd);
  addInteractMarker(-0.92, 1.98, 0x7dd3fc);

  const interactables = [
    {
      id: 'escape_satchel_clasp',
      label: '雪中遗落的银扣与皮行囊',
      prompt: '按 [E] 拾看雪中银质斗篷扣与散落行囊',
      x: -5.55,
      z: -1.05,
      radius: 1.45,
      onInteract(api) {
        fxState.satchelTimer = 4.2;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          scheduleEvent(0.24, () => api.playSfx('chime'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb454, intensity: 4.0, x: -5.75, y: 1.3, z: -1.68 });
        }
        const msg = satchelLines[fxState.satchelIdx % satchelLines.length];
        fxState.satchelIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'northern_milestone_stele',
      label: '映着远火的北境里程界碑',
      prompt: '按 [E] 拂去界碑积雪 · 辨认刻铭与路标',
      x: -3.95,
      z: 1.68,
      radius: 1.35,
      onInteract(api) {
        fxState.mileTimer = 4.4;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('step');
          scheduleEvent(0.22, () => api.playSfx('wind'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: -4.15, y: 1.7, z: 2.18 });
        }
        const msg = milestoneLines[fxState.mileIdx % milestoneLines.length];
        fxState.mileIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'black_ice_fire_reflection',
      label: '半冻黑冰水洼中的火光倒影',
      prompt: '按 [E] 俯看半冻黑冰水洼 · 映照火光与月影',
      x: -0.92,
      z: 1.98,
      radius: 1.32,
      onInteract(api) {
        fxState.iceTimer = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          scheduleEvent(0.20, () => api.playSfx('fire'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 4.2, x: -0.85, y: 0.9, z: 1.65 });
        }
        const msg = blackIceLines[fxState.iceIdx % blackIceLines.length];
        fxState.iceIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧实时动画与资源回收（零每帧 GC）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互视觉脉冲衰减
    let satchelBoost = 0;
    if (fxState.satchelTimer > 0) {
      fxState.satchelTimer = Math.max(0, fxState.satchelTimer - safeDt);
      satchelBoost = Math.sin((1 - fxState.satchelTimer / 4.2) * Math.PI);
    }
    let mileBoost = 0;
    if (fxState.mileTimer > 0) {
      fxState.mileTimer = Math.max(0, fxState.mileTimer - safeDt);
      mileBoost = Math.sin((1 - fxState.mileTimer / 4.4) * Math.PI);
    }
    if (fxState.iceTimer > 0) {
      fxState.iceTimer = Math.max(0, fxState.iceTimer - safeDt);
      const p = 1 - fxState.iceTimer / 3.8;
      const envFade = Math.sin(p * Math.PI);
      iceBurstRingMat.opacity = envFade * 0.62;
      iceBurstRing.scale.setScalar(0.65 + p * 1.15);
      iceBurstBlueMat.opacity = envFade * 0.56;
      iceBurstBlue.scale.setScalar(0.55 + p * 1.35);
    } else {
      iceBurstRingMat.opacity = 0;
      iceBurstBlueMat.opacity = 0;
    }

    // 3. 倒地黄铜风灯残焰颤动 + 威斯特利亚银扣微闪
    const wickJitter = 0.76 + 0.16 * Math.sin(elapsed * 12.6) + 0.08 * Math.cos(elapsed * 21.3);
    const warmBase = 0.55 + night * 0.55 + dusk * 0.25 + satchelBoost * 0.85;
    tlGlassMat.emissiveIntensity = 1.25 * warmBase * wickJitter;
    tlFlame.scale.set(0.9 + 0.16 * Math.sin(elapsed * 15.0), (0.78 + 0.34 * wickJitter) * (1 + satchelBoost * 0.45), 0.9);
    tlFlameMat.opacity = Math.min(0.98, 0.82 * wickJitter + satchelBoost * 0.2);
    if (tippedGlowMat) {
      tippedGlowMat.opacity = Math.min(0.72, (0.28 + night * 0.16 + satchelBoost * 0.26) * wickJitter);
    }
    silverMat.emissiveIntensity = 0.22 + 0.14 * Math.sin(elapsed * 2.9) + satchelBoost * 0.75;
    royalEnamelMat.emissiveIntensity = 0.40 + 0.18 * Math.cos(elapsed * 2.4) + satchelBoost * 0.85;

    // 4. 倾斜守夜灯柱随暴雪微晃 + 暖晕呼吸
    for (let i = 0; i < watchLanterns.length; i++) {
      const wl = watchLanterns[i];
      const boost = wl.tag === 'mile' ? mileBoost : 0;
      wl.post.setForcedOn(boost > 0.12);
      wl.post.update(elapsed, safeEnv);
      wl.post.rotation.z = wl.baseTiltZ + Math.sin(elapsed * (2.2 + wind * 1.8) + wl.phase) * (0.012 + wind * 0.016);
      if (wl.poolMat) {
        const br = 0.86 + 0.14 * Math.sin(elapsed * 5.8 + wl.phase);
        wl.poolMat.opacity = Math.min(0.62, (0.22 + night * 0.18 + dusk * 0.10 + boost * 0.24) * br);
      }
    }

    // 5. 账簿铜书签微动、覆雪灌丛与散落纸页风拂、交互地标呼吸
    deedBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) foliageItems[i].update(elapsed, safeEnv);
    for (let i = 0; i < scatterClusters.length; i++) scatterClusters[i].update(elapsed, safeEnv);
    for (let i = 0; i < interactMarkers.length; i++) interactMarkers[i].update(elapsed);
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    watchLanterns.length = 0;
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
