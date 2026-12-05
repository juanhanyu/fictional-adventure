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

export const SCENE_META = {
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
export function buildScene(THREE, ctx) {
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
