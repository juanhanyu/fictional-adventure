(function(global){
'use strict';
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

const SCENE_META = {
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

/** 生成左侧利维莫尔镇旧石柱界碑铭文纹理 */
function createBoundaryMarkerTexture(THREE, tracker) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');

  g.fillStyle = '#8b95a5';
  g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 420; i++) {
    const px = Math.abs((Math.sin(i * 41.3) * 9871) % 1) * 256;
    const py = Math.abs((Math.cos(i * 17.9) * 4321) % 1) * 384;
    g.fillStyle = py > 280 ? 'rgba(45,74,58,0.22)' : 'rgba(28,36,48,0.12)';
    g.fillRect(px, py, 5, 4);
  }
  g.strokeStyle = '#475569';
  g.lineWidth = 6;
  g.strokeRect(18, 18, 220, 348);

  g.fillStyle = '#253142';
  g.textAlign = 'center';
  g.font = 'bold 28px Georgia, serif';
  g.fillText('← 利维莫尔', 128, 118);
  g.font = '20px Georgia, serif';
  g.fillText('西林引水渠', 128, 178);
  g.fillText('公爵府旧界', 128, 218);
  g.font = 'italic 16px Georgia, serif';
  g.fillText('LIVIMOR · WEST', 128, 276);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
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
      uActive: { value: 0.14 },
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

/** 光滑有机青苔风化石块（无缝方向噪声，告别硬棱十二面体） */
function createOrganicBoulderGeo(THREE, tracker, { radius = 0.44, segW = 16, segH = 12, seed = 1 } = {}) {
  const geo = new THREE.SphereGeometry(radius, segW, segH);
  const pos = geo.attributes.position;
  const s1 = seed * 1.93;
  const s2 = seed * 3.17;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const disp = 1.0 + (
      Math.sin(nx * 2.9 + s1) * Math.cos(nz * 2.7 - s2) * 0.11 +
      Math.sin((nx * 2.1 - ny * 2.5 + nz * 1.8) * 2.0 + s2) * 0.06
    );
    let oy = y * disp;
    if (ny < -0.2) {
      const ft = Math.min(1, (-ny - 0.2) / 0.8);
      oy = oy * (1 - ft * 0.42) - radius * 0.48 * ft * 0.42;
    }
    pos.setXYZ(i, x * disp, oy, z * disp);
  }
  pos.needsUpdate = true;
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

/** 欧式古典棱纹石瓮（LatheGeometry，用于墓园石柱墩与灵堂屋角顶饰） */
function createStoneUrnGeo(THREE, tracker, scale = 1.0) {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.19, 0.06),
    new THREE.Vector2(0.11, 0.11),
    new THREE.Vector2(0.09, 0.18),
    new THREE.Vector2(0.21, 0.29),
    new THREE.Vector2(0.26, 0.42),
    new THREE.Vector2(0.22, 0.54),
    new THREE.Vector2(0.14, 0.60),
    new THREE.Vector2(0.19, 0.65),
    new THREE.Vector2(0.16, 0.68),
    new THREE.Vector2(0.09, 0.72),
    new THREE.Vector2(0.05, 0.80),
    new THREE.Vector2(0.004, 0.86),
  ].map((p) => new THREE.Vector2(p.x * scale, p.y * scale));
  const geo = new THREE.LatheGeometry(pts, 14);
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
  const foot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.26, width + 0.24, 0.036), pbr.darkStoneMat);
  foot.position.y = 0.13;
  foot.receiveShadow = true;
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.12, 0.24, width + 0.12, 0.03), pbr.stoneMat);
  plinth.position.y = 0.36;

  // 2. 主柱身与四面立体雕槽框边
  const shaftH = Math.max(1.2, height - 0.82);
  const shaft = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width, shaftH, width, 0.036), pbr.stoneMat);
  shaft.position.y = 0.48 + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // 四面内嵌雕花阴槽石板（制造真实建筑层次阴影）
  const insetW = width * 0.58;
  const insetH = shaftH * 0.68;
  const panelGeo = createChamferedBlockGeo(THREE, tracker, insetW, insetH, 0.05, 0.015);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) * 0.5;
    const panel = new THREE.Mesh(panelGeo, pbr.darkStoneMat);
    panel.position.set(Math.sin(a) * (width * 0.49), shaft.position.y, Math.cos(a) * (width * 0.49));
    panel.rotation.y = a;
    g.add(panel);
  }

  // 3. 多级线脚柱头檐口与四坡倒角压顶
  const neckY = 0.48 + shaftH;
  const neck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.10, 0.14, width + 0.10, 0.025), pbr.darkStoneMat);
  neck.position.y = neckY + 0.07;
  const cornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.18, width + 0.24, 0.035), pbr.paleStoneMat);
  cornice.position.y = neckY + 0.22;
  const cap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.04, 0.12, width + 0.04, 0.03), pbr.stoneMat);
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
    const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.18, 0.24, 0.78, 0.036), pbr.darkStoneMat);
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
    const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.022, 8, 22)), pbr.darkStoneMat);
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
    const b1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.16, 0.24, 1.16, 0.036), pbr.darkStoneMat);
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
    const plaque = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.54, 0.38, 0.06, 0.015), pbr.darkStoneMat);
    plaque.position.set(0, 0.54, 0.44);
    tg.add(b1, dado, cornice, shaft, collar, tip, plaque);
    return tg;
  }

  if (spec.type === 'sarcophagus') {
    // 哥特盲拱雕花石棺台座（阶台 + 侧面四联哥特尖拱雕槽 + 人字斜坡倒角棺盖 + 顶面浮雕长十字）
    const dais = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.48, 0.22, 1.38, 0.04), pbr.darkStoneMat);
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
          const rec = new THREE.Mesh(recessGeo, pbr.darkStoneMat);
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
  const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.42, 0.22, 0.68, 0.036), pbr.darkStoneMat);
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
    { outW: doorHalfW + 0.22, inW: doorHalfW + 0.02, apexOut: doorApexY + 0.20, apexIn: doorApexY + 0.02, depth: 0.26, zOff: -0.06, mat: pbr.stoneMat },
    { outW: doorHalfW + 0.04, inW: doorHalfW - 0.12, apexOut: doorApexY + 0.02, apexIn: doorApexY - 0.14, depth: 0.28, zOff: -0.26, mat: pbr.darkStoneMat },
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
  const architrave = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.28, 0.24, bodyD + porticoD + 0.18, 0.03), pbr.stoneMat);
  architrave.position.set(0, entabY + 0.12, 0.10);
  const frieze = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.16, 0.34, bodyD + porticoD + 0.06, 0.028), pbr.darkStoneMat);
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
  g.add(new THREE.Mesh(tympGeo, pbr.darkStoneMat));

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
  const darkStone = pbr.darkStoneMat;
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

/* ============================================================================
 * 场景主构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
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
  const walnutPbr = worldTex?.pbrMaps?.('walnut') || null;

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
  const tombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8c3d4,
    map: stoneWallPale || null,
    normalMap: ashlarPbr?.normalMap || marblePbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.024,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.76,
    metalness: 0.05,
  }));
  const oldTombMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8799,
    map: stoneWallDark || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.030,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.86,
    metalness: 0.06,
  }));
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8dfe9,
    map: texLib?.marble?.map || stoneWallPale || null,
    normalMap: texLib?.marble?.normalMap || marblePbr?.normalMap || null,
    roughnessMap: texLib?.marble?.roughnessMap || marblePbr?.roughnessMap || null,
    roughness: 0.56,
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

  // 共用精雕石瓮、鸢尾花矛头与 S 卷草花饰几何
  const sharedUrnGeo = createStoneUrnGeo(THREE, tracker, 0.92);
  const sharedSpearGeo = createFleurSpearGeo(THREE, tracker);
  const sharedScrollGeo = createIronScrollworkGeo(THREE, tracker, 0.44, 0.34);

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

  // 西林引水渠：厚重 PBR 条石渠壁、倒角双坡压顶石、扶壁垛与上游拱券涵洞
  const canalCopingGeo = createSaddleCopingGeo(THREE, tracker, 0.90, 0.24, 34, 0.032);
  const canalButtressGeo = createChamferedBlockGeo(THREE, tracker, 0.44, 0.74, 0.54, 0.035);
  [-11.35, -4.65].forEach((wx) => {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.55, 34)), canalWallMat);
    wall.position.set(wx, -0.58, -4.0);
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(canalCopingGeo, weatheredStoneMat);
    coping.position.set(wx, 0.16, -4.0);
    coping.receiveShadow = true;
    group.add(wall, coping);

    for (let z = -14; z <= 6; z += 3.2) {
      if (Math.abs(z - 0.2) < 2.2) continue;
      const buttress = new THREE.Mesh(canalButtressGeo, weatheredStoneMat);
      buttress.position.set(wx + (wx < -8 ? 0.32 : -0.32), 0.16, z);
      group.add(buttress);
    }
  });

  // 上游引水涵洞（水渠来水处：倒角石砌涵洞 + 锻铁阻栏 + PBR）
  const culvertGroup = new THREE.Group();
  culvertGroup.position.set(-8.0, 0, -12.6);
  const culvertWall = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 8.6, 4.4, 1.8, 0.06), canalWallMat);
  culvertWall.position.y = 1.6;
  const culvertArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.85, 0.42, 10, 24, Math.PI)), weatheredStoneMat);
  culvertArch.position.set(0, 0.15, 0.92);
  const culvertVoid = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(2.65, 22, 0, Math.PI)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050912 }))
  );
  culvertVoid.position.set(0, 0.1, 0.95);
  culvertGroup.add(culvertWall, culvertArch, culvertVoid);
  for (let b = -2.0; b <= 2.0; b += 0.5) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6)), ironMat);
    bar.position.set(b, 1.1, 0.98);
    culvertGroup.add(bar);
  }
  const culvertCrossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.07, 0.07)), ironMat);
  culvertCrossBar.position.set(0, 1.45, 0.98);
  culvertGroup.add(culvertCrossBar);
  group.add(culvertGroup);

  // 引水渠流动水面（H.createWaterPlane）+ 动态白色水花泡沫条
  const water = H.createWaterPlane(tracker, {
    width: 6.3,
    depth: 33.5,
    deepColor: 0x091b2e,
    shallowColor: 0x1b445e,
    moonPath: true,
  });
  water.mesh.position.set(-8.0, -0.58, -4.0);
  group.add(water.mesh);

  const foamStrips = [];
  const foamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  for (let i = 0; i < 10; i++) {
    const fMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.45 + (i % 3) * 0.28, 2.2)), foamMat);
    fMesh.rotation.x = -Math.PI * 0.5;
    const fx = -10.3 + (i % 5) * 1.15;
    const fz = -11.5 + i * 2.1;
    fMesh.position.set(fx, -0.51, fz);
    group.add(fMesh);
    foamStrips.push({ mesh: fMesh, speed: 1.45 + (i % 3) * 0.35, baseX: fx });
  }

  // 跨渠青石拱桥（H.createArchedBridge + 雕刻倒角桥头墩与古典石瓮）
  const bridge = H.createArchedBridge(tracker, { length: 7.4, width: 3.2, archHeight: 0.92, style: 'stone' });
  bridge.position.set(-8.0, -0.02, 0.2);
  group.add(bridge);

  const bridgeArchTrim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(3.45, 0.16, 8, 26, Math.PI)),
    weatheredStoneMat
  );
  bridgeArchTrim.position.set(-8.0, -1.65, 1.8);
  bridgeArchTrim.scale.set(1.06, 0.72, 1);
  const bridgeArchBack = bridgeArchTrim.clone();
  bridgeArchBack.position.z = -1.4;
  group.add(bridgeArchTrim, bridgeArchBack);

  [[-11.55, -1.3], [-11.55, 1.7], [-4.45, -1.3], [-4.45, 1.7]].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.52, 1.08, 0.52, 0.032), weatheredStoneMat);
    pier.position.set(px, 0.54, pz);
    const cap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.64, 0.12, 0.64, 0.024), canalWallMat);
    cap.position.set(px, 1.12, pz);
    const finial = new THREE.Mesh(sharedUrnGeo, marbleMat);
    finial.position.set(px, 1.17, pz);
    finial.scale.setScalar(0.56);
    group.add(pier, cap, finial);
  });

  // ==========================================================================
  // Pass 2 · 再精细化：3 处哥特入口、锻铁卷草围栏大门、石雕家族灵堂、精雕群碑与寒鸦
  // ==========================================================================

  // 出口 1 实体（town · 左侧利维莫尔镇旧界碑雕刻石墩 + 卷草锻铁挂灯）
  const townGate = new THREE.Group();
  townGate.position.set(-19.1, 0, -1.35);
  const boundTex = createBoundaryMarkerTexture(THREE, tracker);
  const boundFoot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.14, 0.28, 1.04, 0.04), canalWallMat);
  boundFoot.position.y = 0.14;
  const boundPillar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.90, 2.38, 0.80, 0.042), weatheredStoneMat);
  boundPillar.position.y = 1.44;
  boundPillar.castShadow = true;
  const boundFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.76, 1.55)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: boundTex, roughness: 0.78 }))
  );
  boundFace.position.set(0, 1.42, 0.415);
  const boundCornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.08, 0.18, 0.98, 0.035), canalWallMat);
  boundCornice.position.y = 2.68;
  const boundUrn = new THREE.Mesh(sharedUrnGeo, marbleMat);
  boundUrn.position.y = 2.76;
  boundUrn.scale.setScalar(0.74);

  const townArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), ironMat);
  townArm.position.set(0.58, 2.38, 0);
  const townScroll = new THREE.Mesh(sharedScrollGeo, ironMat);
  townScroll.position.set(0.58, 2.20, 0);
  townScroll.scale.set(0.85, 0.75, 1);
  const townBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffbeb, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 2.3, roughness: 0.15,
  }));
  const townLanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.1, 0.36, 6)), townBulbMat);
  townLanternGlass.position.set(0.96, 2.12, 0);
  const townLanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.18, 6)), ironMat);
  townLanternCap.position.set(0.96, 2.36, 0);
  const townLight = new THREE.PointLight(0xfbbf24, 2.6, 12, 1.6);
  townLight.position.set(0.96, 2.05, 0.3);
  const townHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xfbbf24, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const townHalo = new THREE.Sprite(townHaloMat);
  townHalo.position.set(0.96, 2.12, 0);
  townHalo.scale.set(2.2, 2.2, 1);
  townGate.add(boundFoot, boundPillar, boundFace, boundCornice, boundUrn, townArm, townScroll, townLanternGlass, townLanternCap, townLight, townHalo);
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

  // 后方雪松林夹道霜径与冷蓝引路石桩灯
  const escapeTrail = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.5, 11.5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x52657c, roughness: 0.88 }))
  );
  escapeTrail.rotation.x = -Math.PI * 0.5;
  escapeTrail.position.set(0, 0.02, -5.8);
  const escapeLamp = H.createStoneLantern(tracker, { height: 1.38, color: 0x93c5fd, withLight: false });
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
  const roadArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.34, 10, 26, Math.PI)), weatheredStoneMat);
  roadArch.position.set(0, 3.85, 0);
  const roadLintel = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 5.2, 0.48, 0.92, 0.048), canalWallMat);
  roadLintel.position.set(0, 5.75, 0);
  const roadCrest = buildBeveledGothicCross(THREE, tracker, marbleMat, { height: 0.76, armSpan: 0.48, thickness: 0.11 });
  roadCrest.position.set(0, 5.96, 0.04);
  const roadChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6)), ironMat);
  roadChain.position.set(0, 5.18, 0);
  const roadBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef2ff, emissive: new THREE.Color(0xa5b4fc), emissiveIntensity: 2.0, roughness: 0.16,
  }));
  const roadGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 6)), roadBulbMat);
  roadGlass.position.set(0, 4.68, 0);
  const roadCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.2, 6)), ironMat);
  roadCap.position.set(0, 4.94, 0);
  const roadHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xa5b4fc, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const roadHalo = new THREE.Sprite(roadHaloMat);
  roadHalo.position.set(0, 4.68, 0);
  roadHalo.scale.set(2.3, 2.3, 1);
  const roadLight = new THREE.PointLight(0xa5b4fc, 2.2, 11, 1.7);
  roadLight.position.set(0, 4.9, 0.4);
  roadGate.add(roadArch, roadLintel, roadCrest, roadChain, roadGlass, roadCap, roadHalo, roadLight);
  group.add(roadGate);

  // 前景低矮光滑青苔石块（z > 3.5，高度 < 0.45，告别尖锐十二面体 + 挂 PBR）
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x354b47,
    normalMap: cobblePbr?.normalMap || ashlarPbr?.normalMap || null,
    bumpMap: cobblePbr?.bumpMap || null,
    bumpScale: 0.03,
    roughnessMap: cobblePbr?.roughnessMap || null,
    roughness: 0.90,
  }));
  const fgRockGeo = createOrganicBoulderGeo(THREE, tracker, { radius: 0.44, segW: 16, segH: 12, seed: 13 });
  [
    [-16.2, 3.85, 0.92], [-12.1, 4.1, 0.78], [-3.8, 4.05, 0.84],
    [0.8, 4.2, 0.72], [8.8, 4.35, 0.88], [16.6, 4.15, 0.82],
  ].forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(fgRockGeo, mossRockMat);
    rock.position.set(rx, 0.14 * rs, rz);
    rock.scale.set(1.5 * rs, 0.56 * rs, 1.08 * rs);
    rock.rotation.y = i * 1.1;
    group.add(rock);
  });

  // 案发现场细节：带刺暗绿黑紫荆棘丛（5 簇精确原坐标）与倾倒车夫旧铜提灯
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

  const droppedLantern = new THREE.Group();
  droppedLantern.position.set(-12.8, 0.14, -0.45);
  droppedLantern.rotation.set(0.25, 0.7, 1.38);
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7a563b,
    normalMap: ironPbr?.normalMap || null,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.44,
    metalness: 0.78,
  }));
  const dlBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8)), copperMat);
  const dlCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.12, 8)), copperMat);
  dlCap.position.y = 0.2;
  droppedLantern.add(dlBody, dlCap);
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

  // 错落林立的 12 座精雕哥特尖拱雕花碑、凯尔特环十字碑、盲拱石棺与倒角方尖碑（彻底消灭纯灰方砖！）
  const epitaphTextures = [
    createHeadstoneEpitaphTexture(THREE, tracker, 0),
    createHeadstoneEpitaphTexture(THREE, tracker, 1),
    createHeadstoneEpitaphTexture(THREE, tracker, 2),
  ];
  const tombSpecs = [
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

  // 枯柳（精确原坐标与 near.js 对齐）、深色红蓝枫与雪松林（保留调用已全局升维的 H.createStylizedTree）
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
    { style: 'mapleRed', x: -16.8, z: -5.2, scale: 1.15, seed: 1 },
    { style: 'mapleBlue', x: -13.2, z: -7.8, scale: 1.25, seed: 2 },
    { style: 'snowPine', x: -2.8, z: -5.4, scale: 1.18, seed: 3 },
    { style: 'snowPine', x: 1.4, z: -5.8, scale: 1.22, seed: 4 },
    { style: 'snowPine', x: -1.6, z: -9.5, scale: 1.35, seed: 5 },
    { style: 'snowPine', x: 0.8, z: -10.2, scale: 1.28, seed: 6 },
    { style: 'mapleRed', x: 19.6, z: -7.8, scale: 1.12, seed: 7 },
    { style: 'mapleBlue', x: 11.8, z: -11.4, scale: 1.3, seed: 8 },
    { style: 'snowPine', x: -18.5, z: -9.6, scale: 1.4, seed: 9 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 墓园与西林 4 盏冷青白石灯笼 + 罗文旁冷幽石灯 + 后山松林引路灯
  const stoneLanterns = [escapeLamp];
  [
    { x: 3.1, z: -2.4, color: 0xa5f3fc, withLight: true },
    { x: 7.4, z: -3.1, color: 0xbae6fd, withLight: true },
    { x: 12.2, z: -3.1, color: 0xbae6fd, withLight: false },
    { x: 16.2, z: -2.5, color: 0xa5f3fc, withLight: true },
    { x: -3.9, z: -1.8, color: 0x93c5fd, withLight: false },
  ].forEach((lc) => {
    const sl = H.createStoneLantern(tracker, { height: 1.72, color: lc.color, withLight: lc.withLight });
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

  // 冷雾野草甸（排除引水渠与主步道）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -19.5,
    maxX: 19.5,
    minZ: -9.5,
    maxZ: 3.6,
    count: 460,
    grassColor: 0x243b36,
    flowerColors: [0xdbeafe, 0xc4b5fd, 0x94a3b8],
    excludePath: (x, z) => (x > -12.0 && x < -4.2) || (z > -1.4 && z < 2.2),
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

  // --- 创意亮点 1：冰晶宫殿 · 案发现场时间凝滞复盘系统 ---
  const deductionGroup = new THREE.Group();
  group.add(deductionGroup);

  const clockMat = createDeductionClockMaterial(THREE, tracker);
  const clockDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.6, 7.6)), clockMat);
  clockDisc.rotation.x = -Math.PI * 0.5;
  clockDisc.position.set(-12.4, 0.045, 0.2);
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
  let clockActiveCur = 0.14;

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

  const interMarkers = [];
  const addInterMarker = (x, z, color) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interMarkers.push(mk);
  };

  addInterMarker(-11.8, 0.8, 0x38bdf8);
  addInterMarker(9.8, -1.4, 0xa855f7);
  addInterMarker(13.8, -0.9, 0xfef3c7);
  addInterMarker(-8.0, 0.5, 0x60a5fa);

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

    // 1. 出口标与交互引导标动画
    for (const m of markers) m.update(elapsed);
    for (const im of interMarkers) im.update(elapsed);

    // 2. 引水渠水面、奔流泡沫带与投叶流速物理漂流
    water.update(elapsed, env);
    for (const fs of foamStrips) {
      fs.mesh.position.z += safeDt * fs.speed;
      fs.mesh.position.x = fs.baseX + Math.sin(elapsed * 2.2 + fs.baseX) * 0.09;
      if (fs.mesh.position.z > 10.5) fs.mesh.position.z = -11.8;
    }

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

    // 3. 植被、枯柳垂丝、藤蔓灌丛、灵堂长明烛影与石灯笼联动昼夜天气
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
    const townFlicker = 0.93 + 0.07 * Math.sin(elapsed * 6.8);
    const lanternLvl = 0.45 + (env.nightFactor || 0) * 0.95 + (env.duskFactor || 0) * 0.65 + (env.fogDensity || 0) * 0.35;
    townBulbMat.emissiveIntensity = lanternLvl * 2.2 * townFlicker;
    townLight.intensity = lanternLvl * 2.5 * townFlicker;
    townHaloMat.opacity = Math.min(0.92, lanternLvl * 0.58 * townFlicker);
    roadBulbMat.emissiveIntensity = lanternLvl * 1.9 * townFlicker;
    roadLight.intensity = lanternLvl * 2.2 * townFlicker;
    roadHaloMat.opacity = Math.min(0.88, lanternLvl * 0.52 * townFlicker);

    localFogMat.opacity = 0.12 + (env.fogDensity || 0.35) * 0.24 + (env.nightFactor || 0) * 0.06;
    for (const fb of fogBanks) {
      fb.sp.position.x = fb.baseX + Math.sin(elapsed * fb.speed * (0.6 + wind) + fb.baseX) * 2.4;
    }

    // 4. 创意亮点 1：冰晶宫殿旋转时钟刻盘、靴印扫描与时间凝滞微粒
    const targetClock = deductionStage === 0 ? 0.14 : deductionStage === 1 ? 0.82 : 1.0;
    clockActiveCur += (targetClock - clockActiveCur) * (1 - Math.exp(-safeDt * 4.5));
    clockMat.uniforms.uTime.value = elapsed;
    clockMat.uniforms.uActive.value = clockActiveCur;
    clockMat.uniforms.uStage.value = deductionStage === 2 ? 1.0 : deductionStage === 1 ? 0.5 : 0.0;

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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["graveyard_manor"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["graveyard_manor"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/graveyard_manor/far.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - R1: 挂载手绘全景弧幕 assets/world3d/backdrops/graveyard_manor_far.webp（银月高架古引水渠与薄雾墓林）
 *         精准校准地平线与仰角，使满银月、双层石拱高架引水渠与大理石墓殿在树冠与石碑上方壮阔呈现
 *   - R1: 可逆掩隐原场景 z <= -28 处与弧幕硬穿模的低模圆锥远山与粗糙尖塔占位（绝不触碰静止日蚀盘/中景建筑/出口/交互，dispose 100% 复原）
 *   - R1/R7: 同心弧面银蓝幽雾林岭 + 远处连绵古引水渠石拱剪影 + 慢速漂移苍蓝月雾云带 + 远方水渠银月反光细带 + 远空银蓝幽雾微尘与月光斜柱
 *   - 零新增 PointLight；update() 零每帧 GC；无 DOM 时 makeSafeCanvas 优雅退化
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
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意视角与相机横移下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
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
 * 绘制银蓝幽雾墓林山脊与连绵石拱引水渠剪影贴图（四周柔边羽化，绝无硬矩形边）
 */
function createAqueductMistRidgeTex(THREE, tracker, {
  seed = 203,
  baseYRatio = 0.60,
  ridgeAmp = 0.24,
  ridgeColor = '#2a3d66',
  mistColor = '#8fb6e8',
  rimColor = '#d4e8ff',
  mistOpacity = 0.78,
  drawAqueduct = false,
  drawCypressAndObelisks = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 连续起伏的远山林岭轮廓 y(x)（中央略低让出全景高架渠与银月视野，两侧抬升包裹墓林）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 2.5 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 6.5 + seed * 1.19) * 0.12 +
      Math.cos(u * Math.PI * 13.0 + seed * 2.31) * 0.05;
    // 左右翼林岭略高，中左河谷微陷以呼应引水渠峡谷地形
    const valleyDip = -0.32 * Math.exp(-Math.pow((u - 0.36) / 0.18, 2));
    const rightHill = 0.42 * Math.exp(-Math.pow((u - 0.80) / 0.20, 2));
    const leftHill = 0.30 * Math.exp(-Math.pow((u - 0.14) / 0.16, 2));
    elev += valleyDip + rightHill + leftHill;

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.44, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 山岭主剪影体
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.50, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 银月空气散射山脊微光轮廓边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.30;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 2. 可选：远处连绵石拱古引水渠低对比剪影（横贯左侧至中谷，呼应西林引水渠上游延伸）
  if (drawAqueduct) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.54;
    const deckStartX = w * 0.08;
    const deckEndX = w * 0.62;
    const spanCount = 9;
    const spanW = (deckEndX - deckStartX) / spanCount;

    // 倾斜递远的渡槽顶梁
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.lineTo(deckEndX, h * 0.59);
    ctx.lineTo(deckStartX, h * 0.49);
    ctx.closePath();
    ctx.fill();

    // 连绵桥墩与石拱券
    for (let i = 0; i <= spanCount; i++) {
      const t = i / spanCount;
      const px = deckStartX + t * (deckEndX - deckStartX);
      const topY = h * (0.48 + t * 0.10);
      const pierW = (11 - t * 4.2);
      ctx.fillRect(px - pierW * 0.5, topY, pierW, h - topY);

      if (i < spanCount) {
        const nextTopY = h * (0.48 + ((i + 1) / spanCount) * 0.10);
        const midX = px + spanW * 0.5;
        const archR = spanW * 0.40;
        const archY = (topY + nextTopY) * 0.5 + archR * 0.25;
        ctx.beginPath();
        ctx.moveTo(px + pierW * 0.4, topY);
        ctx.lineTo(px + spanW - pierW * 0.4, nextTopY);
        ctx.lineTo(px + spanW - pierW * 0.4, archY + archR * 0.72);
        ctx.arc(midX, archY + archR * 0.72, archR, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 渡槽顶部极淡银月边缘高光
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 3. 可选：远方尖柏林与墓园方尖碑微剪影（右侧与谷缘点缀，冷冽克制）
  if (drawCypressAndObelisks) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.58;
    const spireCoords = [
      { u: 0.11, h: 30, w: 6, kind: 'cypress' },
      { u: 0.16, h: 38, w: 7, kind: 'cypress' },
      { u: 0.22, h: 26, w: 5, kind: 'cypress' },
      { u: 0.56, h: 24, w: 5, kind: 'cypress' },
      { u: 0.64, h: 34, w: 6, kind: 'cypress' },
      { u: 0.71, h: 42, w: 6, kind: 'obelisk' },
      { u: 0.77, h: 36, w: 7, kind: 'cypress' },
      { u: 0.84, h: 46, w: 7, kind: 'obelisk' },
      { u: 0.90, h: 32, w: 6, kind: 'cypress' },
    ];
    for (let i = 0; i < spireCoords.length; i++) {
      const sc = spireCoords[i];
      const sx = Math.floor(sc.u * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 10;
      ctx.beginPath();
      if (sc.kind === 'obelisk') {
        ctx.moveTo(sx - sc.w * 0.7, base + 14);
        ctx.lineTo(sx - sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx, base - sc.h);
        ctx.lineTo(sx + sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx + sc.w * 0.7, base + 14);
      } else {
        ctx.moveTo(sx - sc.w, base + 14);
        ctx.quadraticCurveTo(sx - sc.w * 0.85, base - sc.h * 0.48, sx, base - sc.h);
        ctx.quadraticCurveTo(sx + sc.w * 0.85, base - sc.h * 0.48, sx + sc.w, base + 14);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. 绵软飘散的苍蓝谷底柔雾带（多层横向椭圆软雾）
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.34);
    const rx = 74 + rng() * 148;
    const ry = 18 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.52, mistColor);
    g.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边遮罩（destination-in 确保绝无生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.11, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.89, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的苍蓝月雾云带贴图（供高空月雾与低空谷雾漫游使用）
 */
function createSeamlessMoonMistTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 60;
    const baseCy = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        silver: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 冷蓝幽雾主体层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.15);
      ctx.scale(1, p.ry / p.rx);
      const gMain = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gMain.addColorStop(0.0, `rgba(218, 236, 255, ${(p.alpha * 1.0).toFixed(3)})`);
      gMain.addColorStop(0.55, `rgba(130, 172, 224, ${(p.alpha * 0.56).toFixed(3)})`);
      gMain.addColorStop(1.0, 'rgba(130, 172, 224, 0)');
      ctx.fillStyle = gMain;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 银月受光底缘细镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.28);
      ctx.scale(1, (p.ry * 0.65) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(232, 244, 255, ${(p.alpha * p.silver * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(165, 200, 245, ${(p.alpha * p.silver * 0.26).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(165, 200, 245, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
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
 * 构建远方水渠银月反光细带（GLSL Shader）
 * 沿西林引水渠上游（x = -8.0, z: -13.2 ~ -34.2, y = -0.525）向谷底延伸，
 * 在涵洞拱门背后映出冷冽起伏的银月水光，无缝衔接远景高架古引水渠。
 */
function createFarAqueductSilverBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(7.2, 21.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uMoonStrength: { value: 0.92 },
      uWaterDeep: { value: new THREE.Color(0x07182c) },
      uMoonReflect: { value: new THREE.Color(0xcde6ff) },
      uMistTint: { value: new THREE.Color(0x6d98cf) },
      uOpacity: { value: 0.82 },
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
      uniform float uWind;
      uniform float uMoonStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uMoonReflect;
      uniform vec3 uMistTint;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float distFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float sideFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

        float spd = 0.72 + uWind * 1.1;
        float flow = vWorldPos.z * 2.4 - uTime * (2.6 * spd);
        float rippleA = sin(flow + sin(vWorldPos.x * 1.1) * 1.2);
        float rippleB = cos(vWorldPos.z * 4.8 - uTime * (3.4 * spd) + vWorldPos.x * 1.6);
        float wave = 0.5 + 0.3 * rippleA + 0.2 * rippleB;

        // 渠心纤细蜿蜒的银月反光丝带
        float cx = (vUv.x - 0.5) + rippleA * 0.035;
        float silverRibbon = exp(-cx * cx * 26.0) * smoothstep(0.44, 0.94, wave);
        float microGlint = exp(-cx * cx * 62.0) * smoothstep(0.70, 0.98, 0.5 + 0.5 * sin(vWorldPos.z * 6.2 - uTime * 3.8));
        float mistBand = exp(-pow((vUv.y - 0.28) * 3.2, 2.0));

        vec3 col = mix(uWaterDeep, uMistTint, 0.25 + 0.38 * (1.0 - vUv.y));
        col += uMoonReflect * (silverRibbon * 0.88 + microGlint * 0.65) * uMoonStrength;
        col += uMistTint * mistBand * 0.24;

        float alpha = distFade * sideFade * clamp(uOpacity * (0.50 + silverRibbon * 0.42 + mistBand * 0.16), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(-8.0, -0.525, -23.7);
  return { mesh, material: mat };
}

/**
 * 构建远空与谷雾上方的苍蓝幽雾微尘/月光星尘（GLSL Points，零每帧 GC）
 */
function createDistantMoonSporeMotes(THREE, tracker, rng) {
  const clusters = [
    // 左远方高架引水渠拱下冷雾灵尘
    { cx: -22.0, cy: 5.5, cz: -31.0, sx: 9.0, sy: 4.5, sz: 2.8, count: 28 },
    // 中央引水渠上游峡谷与月光斜射带
    { cx: -4.5, cy: 6.2, cz: -32.2, sx: 10.5, sy: 5.0, sz: 2.6, count: 32 },
    // 右远方大理石墓林与方尖碑冷月雾光
    { cx: 16.5, cy: 6.4, cz: -31.4, sx: 11.0, sy: 4.8, sz: 2.8, count: 30 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cSilver = new THREE.Color(0xe6f2ff);
  const cIce = new THREE.Color(0x93c5fd);
  const cPaleCyan = new THREE.Color(0xbae6fd);
  const cMoonViolet = new THREE.Color(0xc7d2fe);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < 0.35) tmpCol.copy(cSilver);
      else if (pick < 0.65) tmpCol.copy(cIce);
      else if (pick < 0.88) tmpCol.copy(cPaleCyan);
      else tmpCol.copy(cMoonViolet);

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 8.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.75 + rng() * 1.45;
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
      uIntensity: { value: 0.72 },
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
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.65;
        p.y += cos(uTime * 0.34 + aPhase * 1.3) * 0.38;
        vTwinkle = 0.50 + 0.36 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist), 2.0, 22.0);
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
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 0.92);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 公爵墓园与西林引水渠远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_far_layer';

  const rng = makeSeededRng(20260505);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -28 处与高清弧幕硬穿模的低模占位物
   *    - 9 座 5 边形 ConeGeometry 远山（radius >= 8, z <= -32）
   *    - 1 座 (-2.5, 0, -29) 处双构件粗糙尖塔占位组（Box + Cone）
   *    绝不触碰静止日蚀盘 (9.8, 12.2, -20.5) 及任何中景建筑、出口、交互！
   * ========================================================================== */
  const maskedFarObjects = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      const isLowPolyMountain =
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.position &&
        obj.position.z <= -28 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 8;

      const isLowPolySpireGroup =
        obj.isGroup &&
        obj.position &&
        Math.abs(obj.position.x - (-2.5)) < 0.8 &&
        Math.abs(obj.position.z - (-29.0)) < 1.2 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2;

      if (isLowPolyMountain || isLowPolySpireGroup) {
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/graveyard_manor_far.webp · 1600x900）
   *    同心弧心 ARC_CENTER_Z = 20.0，弧幕坐落 z = -41.0, curveRadius = 61.0
   *    height = 29.2, y = -0.1 → yBot = -14.7, yTop = +14.5：
   *      - 满银月（图 v ≈ 0.88）精确悬于 y ≈ +11.0m（稳稳高于一切树冠与主碑，且 hero 1080p 顶缘 y≈13.1m 内完整展现整轮银月）
   *      - 双层石拱高架古引水渠（v ≈ 0.45..0.82）横贯 y ≈ -1.5m..+9.2m，从涵洞与树隙后壮阔腾起
   *      - 右侧大理石墓园神殿与方尖碑（v ≈ 0.50..0.84）巍然耸立于雾林之上
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 0.35, -41.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/graveyard_manor_far.webp',
    fallbackType: 'night',
    width: 88,
    height: 28.6,
    curveRadius: ARC_CENTER_Z - (-41.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.74,
    parallax: 0.14,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 慢速漂移苍蓝月雾云带（2 层同心弧幕 GLSL，高空薄云 + 谷顶冷雾带）
   * ========================================================================== */
  const mistTexA = createSeamlessMoonMistTex(THREE, tracker, 613);
  const mistTexB = createSeamlessMoonMistTex(THREE, tracker, 947);

  function buildMistCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x9bc0ee) },
        uGlowTint: { value: new THREE.Color(0xe0f2fe) },
        uGlowMix: { value: 0.42 },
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
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const mistBands = [];
  if (mistTexA) {
    // 高空银月薄云（轻盈掠过银月边缘，不遮盖圆月主体）
    mistBands.push(buildMistCloudBand({
      zPos: -36.8,
      yPos: 12.6,
      width: 84,
      height: 7.4,
      tex: mistTexA,
      repeatX: 1.65,
      speed: 0.0042,
      baseOpacity: 0.26,
    }));
  }
  if (mistTexB) {
    // 中低空苍蓝月雾带（萦绕在高架引水渠下部拱洞与墓林腰际，增强空气纵深）
    mistBands.push(buildMistCloudBand({
      zPos: -32.4,
      yPos: 2.35,
      width: 80,
      height: 6.4,
      tex: mistTexB,
      repeatX: 1.90,
      speed: 0.0068,
      baseOpacity: 0.34,
    }));
  }

  /* ==========================================================================
   * 4. 同心弧面银蓝幽雾林岭 & 远处连绵石拱引水渠剪影（z: -34.8 / -29.2）
   *    克制低透明度，使远景弧幕的银月与宏伟双层引水渠始终清朗壮阔
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -34.8,
      yPos: 1.45,
      width: 82,
      height: 9.2,
      baseOpacity: 0.25,
      parallaxFactor: 0.28,
      dayHex: 0x9bbce6,
      duskHex: 0x7c86b8,
      nightHex: 0x3b588e,
      texOpts: {
        seed: 211,
        baseYRatio: 0.62,
        ridgeAmp: 0.22,
        ridgeColor: '#2c416b',
        mistColor: '#8fb8ea',
        rimColor: '#dceeff',
        mistOpacity: 0.76,
        drawAqueduct: true,
        drawCypressAndObelisks: false,
      },
    },
    {
      zPos: -29.2,
      yPos: 0.55,
      width: 76,
      height: 6.8,
      baseOpacity: 0.24,
      parallaxFactor: 0.16,
      dayHex: 0x8eb0dc,
      duskHex: 0x6f7aa8,
      nightHex: 0x2c4574,
      texOpts: {
        seed: 547,
        baseYRatio: 0.65,
        ridgeAmp: 0.20,
        ridgeColor: '#1f3254',
        mistColor: '#7ea8dc',
        rimColor: '#cce6ff',
        mistOpacity: 0.84,
        drawAqueduct: false,
        drawCypressAndObelisks: true,
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createAqueductMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.nightHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远方水渠银月反光细带 + 远景银月斜射柔雾光柱 + 远空幽雾灵尘
   * ========================================================================== */
  const farSilverCanal = createFarAqueductSilverBand(THREE, tracker);
  group.add(farSilverCanal.mesh);

  const farMoonMotes = createDistantMoonSporeMotes(THREE, tracker, rng);
  group.add(farMoonMotes.points);

  // 2 道自银月方向斜穿高架引水渠拱隙的极柔和银蓝月光柱（远距 z=-27，零喧宾夺主）
  const farMoonShaftA = H.createVolumetricShaft(tracker, {
    topR: 1.4,
    botR: 4.8,
    height: 19.5,
    color: 0xbfe2ff,
    opacity: 0.11,
  });
  farMoonShaftA.mesh.position.set(-1.5, 6.4, -27.5);
  farMoonShaftA.mesh.rotation.set(0.08, 0, -0.44);
  group.add(farMoonShaftA.mesh);

  const farMoonShaftB = H.createVolumetricShaft(tracker, {
    topR: 1.1,
    botR: 3.8,
    height: 17.5,
    color: 0x93c5fd,
    opacity: 0.09,
  });
  farMoonShaftB.mesh.position.set(5.2, 6.2, -26.2);
  farMoonShaftB.mesh.rotation.set(0.08, 0, -0.34);
  group.add(farMoonShaftB.mesh);

  /* ==========================================================================
   * 6. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候平滑响应）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零 GC）
  const cDayBackdrop = new THREE.Color(0xeaf4ff);
  const cDuskBackdrop = new THREE.Color(0xd5d2f2);
  const cNightBackdrop = new THREE.Color(0xd8e8ff); // 保持「白昼里的夜」冷冽高辨识度银月全景
  const cFogDay = new THREE.Color(0xc5daf2);
  const cFogDusk = new THREE.Color(0x8892be);
  const cFogNight = new THREE.Color(0x283f6c);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cMistDay = new THREE.Color(0xd8ebff);
  const cMistDusk = new THREE.Color(0xa6b0da);
  const cMistNight = new THREE.Color(0x7ca4da);
  const cMistGlowDay = new THREE.Color(0xf0f8ff);
  const cMistGlowDusk = new THREE.Color(0xd4d8f8);
  const cMistGlowNight = new THREE.Color(0xcce6ff);

  const cWaterDeepDay = new THREE.Color(0x12325a);
  const cWaterDeepDusk = new THREE.Color(0x0c2142);
  const cWaterDeepNight = new THREE.Color(0x07152a);
  const cWaterMistDay = new THREE.Color(0x82b2e6);
  const cWaterMistDusk = new THREE.Color(0x6b84be);
  const cWaterMistNight = new THREE.Color(0x5282be);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.28);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景弧幕视差跟踪与气候融合（确保夜雾中银月与高架古引水渠依然清晰壮阔）
    backdropPivot.position.x = smoothCamX * 0.44;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.85);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.86);

      // 克制雾融上限，防止 graveyard_manor 默认 fog 档把高架引水渠与银月糊没
      const hazeMix = Math.min(0.24, fog * 0.18 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.76 + sun * 0.12;
      const duskLit = 0.72;
      const nightLit = 0.78; // 银月全景夜景专属提亮，保证 1080p 壮阔可见
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.08);
      backdrop.material.emissiveIntensity = emit + lightning * 0.44;
    }

    // 2. 慢速漂移苍蓝月雾云带
    tmpColA.copy(cMistDay);
    if (dusk > 0.01) tmpColA.lerp(cMistDusk, dusk * 0.75);
    if (night > 0.01) tmpColA.lerp(cMistNight, night * 0.82);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

    tmpColB.copy(cMistGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cMistGlowDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cMistGlowNight, night * 0.84);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.65 + wind * 1.4)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      mb.mat.uniforms.uGlowMix.value = 0.34 + night * 0.28 + dusk * 0.16;
      mb.mat.uniforms.uOpacity.value = Math.min(
        0.58,
        mb.baseOpacity * (0.85 + fog * 0.45 + rain * 0.16) + lightning * 0.14
      );
      mb.mesh.position.x = smoothCamX * (0.34 - i * 0.08);
    }

    // 3. 同心银蓝幽雾林岭与引水渠剪影呼吸视差
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.80);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.46, mr.baseOpacity * (0.86 + fog * 0.56 + rain * 0.16) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.19 + mr.phase) * 0.06;
    }

    // 4. 远方水渠银月反光细带
    const uCan = farSilverCanal.material.uniforms;
    uCan.uTime.value = elapsed;
    uCan.uWind.value = wind;
    uCan.uMoonStrength.value = THREE.MathUtils.clamp(0.48 + dusk * 0.36 + night * 0.62 + lightning * 0.45, 0.35, 1.35);

    tmpColA.copy(cWaterDeepDay);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.88);
    uCan.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cWaterMistDay);
    if (dusk > 0.01) tmpColB.lerp(cWaterMistDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cWaterMistNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.55);
    uCan.uMistTint.value.copy(tmpColB);
    uCan.uOpacity.value = THREE.MathUtils.clamp(0.84 - fog * 0.16, 0.50, 0.90);

    // 5. 远空苍蓝幽雾灵尘 & 斜射银月柔光柱
    farMoonMotes.material.uniforms.uTime.value = elapsed;
    farMoonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.42 + dusk * 0.28 + night * 0.56 + fog * 0.22) * (1.0 - rain * 0.25),
      0.22,
      1.05
    );

    const shaftCol = dusk > 0.45 ? 0xc7d2fe : (night > 0.35 ? 0xbfe2ff : 0xdbeafe);
    const shaftOpA = (0.07 + night * 0.07 + fog * 0.05 + lightning * 0.12) * (0.92 + 0.08 * Math.sin(elapsed * 0.45));
    const shaftOpB = (0.055 + night * 0.055 + fog * 0.04 + lightning * 0.10) * (0.92 + 0.08 * Math.cos(elapsed * 0.38));
    farMoonShaftA.setState(shaftCol, shaftOpA, elapsed);
    farMoonShaftB.setState(shaftCol, shaftOpB, elapsed);
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjects.length; i++) {
      try {
        maskedFarObjects[i].obj.visible = maskedFarObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjects.length = 0;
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
 * js/world3d/layers/graveyard_manor/near.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 前景框景与中景建筑精修层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央步行通道与 hero/near/props/far 四机位铁律：
 *   - 纠偏替换：可逆隐藏原场景粗糙低模荆棘多面体球块与枯柳硬纸条，原位升级为暗青常春藤与雾柳垂帘（dispose 100% 复原）
 *   - R2 前景框景（z > walkBounds.maxZ）：4 座对称风化哥特残拱石柱 + 扭曲枯藤与暗青常春藤 + InstancedMesh 铸铁矛尖矮围栏
 *   - R3 中景解积木化：引水渠涵洞/青石拱桥/雪林小边门/东石拱牌门/主碑侧翼斜角哥特石拱（PBR ashlar bump/roughness）+ 悼念织带挂幡
 *   - R4 地坪与扎根：4 处清冷月映积水镜滩（联动踏水涟漪）+ 苔石墓道修边 + 全场石柱/墓碑/石灯/门墩接触阴影贴花
 *   - R7 体积光尘与低空缓行苍蓝幽雾带（update 零每帧 GC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成贴地低空缓行苍蓝幽雾带的柔边羽化贴图 */
function createGroundMistVeilTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 512, 256);

  const puffs = [
    [130, 128, 125, 62, 0.34],
    [256, 118, 165, 72, 0.42],
    [382, 134, 120, 58, 0.32],
    [205, 148, 115, 52, 0.28],
    [315, 112, 110, 48, 0.26],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [cx, cy, rx, ry, al] = puffs[i];
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0.0, `rgba(186, 218, 252, ${al})`);
    grad.addColorStop(0.55, `rgba(116, 158, 212, ${(al * 0.55).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(116, 158, 212, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.55（步行区外缘）

  // 共享 PBR 凹凸与粗糙度贴图（严禁放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f7f94,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const paleTombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cedd,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const wetMossCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x455b5a,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughness: 0.86,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a24,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.86,
  }));

  const coldSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9eb0c7,
    roughness: 0.36,
    metalness: 0.74,
  }));

  const deadVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26292e,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffc773),
    emissiveIntensity: 1.25,
    roughness: 0.16,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const mistVeils = [];
  const maskedItems = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位物（dispose 100% 复原，绝不碰交互/出口/NPC）
   *   1) 5 簇荆棘丛内的多面体球块 (DodecahedronGeometry) → 暗青墨绿密叶灌丛
   *   2) 3 棵雾中枯柳的硬直矩形纸条 (PlaneGeometry) → 柔美多层雾柳垂帘
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const brambleCenters = [
      [-13.6, -1.45, 1.25], [-15.4, -2.25, 1.12], [-12.4, -2.65, 0.95],
      [-16.8, -1.10, 0.92], [-14.8, 2.85, 0.85],
    ];
    const willowCenters = [
      [6.4, -8.6, 1.18], [15.6, -8.9, 1.24], [2.3, -6.2, 0.96],
    ];

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const grp = children[i];
      if (!grp || !grp.isGroup || !Array.isArray(grp.children)) continue;

      // 匹配 5 簇荆棘丛：仅隐藏内部 5 个低模 Dodecahedron 球块，保留荆棘藤环与尖刺
      for (let b = 0; b < brambleCenters.length; b++) {
        const [bx, bz, bs] = brambleCenters[b];
        if (Math.abs(grp.position.x - bx) < 0.25 && Math.abs(grp.position.z - bz) < 0.25) {
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'DodecahedronGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
            }
          }
          const bush = H.createLayeredFoliageCluster(tracker, {
            variant: 'bush',
            style: 'ivy',
            width: 1.85 * bs,
            height: 1.02 * bs,
            depth: 1.55 * bs,
            layers: 7,
            color: 0x4b686a,
            swayAmp: 0.032,
            seed: 710 + b * 17,
            withShadow: true,
          });
          bush.position.set(bx, 0, bz);
          group.add(bush);
          foliageAnimators.push(bush);
          break;
        }
      }

      // 匹配 3 棵雾中枯柳：仅隐藏硬直矩形 PlaneGeometry 垂片，保留苍老树干与枝臂，换上雾柳垂帘
      for (let w = 0; w < willowCenters.length; w++) {
        const [wx, wz, ws] = willowCenters[w];
        if (Math.abs(grp.position.x - wx) < 0.3 && Math.abs(grp.position.z - wz) < 0.3) {
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'PlaneGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
            }
          }
          for (let cIdx = 0; cIdx < 3; cIdx++) {
            const ang = (cIdx / 3) * Math.PI * 2 + w * 0.9;
            const drape = H.createLayeredFoliageCluster(tracker, {
              variant: 'vine',
              style: 'ivy',
              width: 1.85 * ws,
              height: 3.15 * ws,
              depth: 0.85 * ws,
              layers: 6,
              color: 0x6f8d9c,
              swayAmp: 0.062,
              seed: 810 + w * 29 + cIdx,
              withShadow: false,
            });
            drape.position.set(wx + Math.cos(ang) * 1.05 * ws, 4.15 * ws, wz + Math.sin(ang) * 0.95 * ws);
            drape.rotation.y = ang;
            group.add(drape);
            foliageAnimators.push(drape);
          }
          break;
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ = 3.0，绝对留空中央通道与四机位视线）
   *   - 4 座对称风化哥特墓园残拱石柱（左中 -6.15 水下古渠墩台 + 右中 +6.15 + 东西两端 ±19.75）
   *   - 缠绕石柱的扭曲枯藤与暗青常春藤叶簇 + 极左右上方探枝垂藤（严禁亮粉）
   *   - InstancedMesh 合批铸铁矛尖墓园矮围栏分段
   * ========================================================================== */

  function addForegroundRuinPillarWing(x, z, rotY, opts = {}) {
    const {
      width = 2.25,
      height = 5.95,
      frameWidth = 0.38,
      depth = 0.48,
      inCanal = false,
      hasSconce = true,
      seed = 101,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.10, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0x8d9cb0,
      accentColor: 0x6f829c,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 实心石砌基墩：若位于引水渠槽内则下探至 y = -1.25 直达渠底，彻底杜绝悬浮
    const spanW = width + frameWidth * 2 + 0.52;
    const pierH = inCanal ? 1.48 : 0.72;
    const pierBody = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, pierH, depth + 0.52)),
      mossStoneMat
    );
    pierBody.position.set(0, -pierH * 0.5 + 0.08, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.16, 0.15, depth + 0.64)),
      wetMossCapMat
    );
    pierCap.position.set(0, 0.12, 0);
    wing.add(pierBody, pierCap);

    // 拱角底部低矮铸铁矛尖栏栅点缀（高度 <= 0.78m）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.055, 0.07)), ironMat);
    railTop.position.set(0, 0.76, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.045, 0.06)), ironMat);
    railBot.position.set(0, 0.22, 0);
    wing.add(railTop, railBot);

    const pGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.56, 6));
    const spGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 4));
    for (let i = 0; i < 5; i++) {
      const fx = -width * 0.38 + (i / 4) * width * 0.76;
      const pk = new THREE.Mesh(pGeo, ironMat);
      pk.position.set(fx, 0.50, 0);
      const sp = new THREE.Mesh(spGeo, ironMat);
      sp.position.set(fx, 0.84, 0);
      wing.add(pk, sp);
    }

    // 缠绕柱身的扭曲黑枯藤（TubeGeometry）+ 垂落暗青常春藤叶簇
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(jambX + innerSign * 0.18, 0.25, 0.26),
      new THREE.Vector3(jambX - innerSign * 0.20, 1.55, 0.30),
      new THREE.Vector3(jambX + innerSign * 0.22, 2.95, 0.16),
      new THREE.Vector3(jambX - innerSign * 0.14, 4.35, 0.28),
      new THREE.Vector3(0, height - 0.38, 0.22),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.045, 6, false)),
      deadVineMat
    );
    wing.add(vineStem);

    const pillarIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.28,
      height: 2.45,
      depth: 0.42,
      layers: 6,
      color: 0x5c7c79,
      swayAmp: 0.055,
      seed,
      withShadow: false,
    });
    pillarIvy.position.set(jambX * 0.72, height * 0.78, 0.26);
    wing.add(pillarIvy);
    foliageAnimators.push(pillarIvy);

    // 内侧柱身暗铁壁灯（零 PointLight，纯自发光供 Bloom 前景虚化暖点缀）
    if (hasSconce) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.045, 0.045)), ironMat);
      arm.position.set(jambX - innerSign * 0.24, 2.55, depth * 0.36);
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.15, 6)), ironMat);
      cap.position.set(jambX - innerSign * 0.36, 2.74, depth * 0.36);
      const flameCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), sconceGlowMat);
      flameCore.position.set(jambX - innerSign * 0.36, 2.58, depth * 0.36);
      wing.add(arm, cap, flameCore);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残拱柱（严格守在中央外侧极边缘，确保 camX = -13.5 / 0 / +9.8 全 4 机位零遮挡）
  addForegroundRuinPillarWing(-6.05, fgEdgeZ + 1.85, 0.52, { width: 1.92, height: 5.75, inCanal: true, seed: 111 });
  addForegroundRuinPillarWing(5.55, fgEdgeZ + 1.85, -0.52, { width: 1.92, height: 5.75, inCanal: false, seed: 121 });

  // 东西两端对称收边残拱柱（护住默认出生点 x=-13.5 左侧与墓园东端右侧，4 机位零遮挡）
  addForegroundRuinPillarWing(-19.85, fgEdgeZ + 1.75, 0.50, { width: 1.95, height: 5.65, hasSconce: false, seed: 131 });
  addForegroundRuinPillarWing(19.65, fgEdgeZ + 1.75, -0.50, { width: 1.95, height: 5.65, hasSconce: false, seed: 141 });

  // 极左右上方斜探入角的风化枯枝 + 暗青冷杉/常春藤垂藤（纯冷冽暗青与霜白，绝无亮粉）
  function addOverhangingDeadBough({ rootX, rootY, rootZ, dirSign, seedBase, reach = 3.25 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.24, -0.16),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const mainB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.085, 6, false)), deadVineMat);
    pivot.add(mainB);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.48,
      layers: 7,
      color: 0x6b8aa0,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopy.position.set(dirSign * reach * 0.74, -0.22, -0.18);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.55,
      height: 2.45,
      depth: 0.44,
      layers: 6,
      color: 0x5c7d7a,
      swayAmp: 0.068,
      seed: seedBase + 2,
      withShadow: false,
    });
    vine.position.set(dirSign * reach * 0.86, -0.24, -0.30);
    pivot.add(vine);
    foliageAnimators.push(vine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  addOverhangingDeadBough({ rootX: -7.95, rootY: 6.55, rootZ: fgEdgeZ + 3.10, dirSign: 1, seedBase: 201, reach: 3.15 });
  addOverhangingDeadBough({ rootX: 7.35, rootY: 6.65, rootZ: fgEdgeZ + 3.10, dirSign: -1, seedBase: 211, reach: 3.05 });
  addOverhangingDeadBough({ rootX: -21.8, rootY: 6.15, rootZ: fgEdgeZ + 2.40, dirSign: 1, seedBase: 221, reach: 2.80 });
  addOverhangingDeadBough({ rootX: 21.6, rootY: 6.15, rootZ: fgEdgeZ + 2.40, dirSign: -1, seedBase: 231, reach: 2.80 });

  // 前景铸铁矛尖墓园矮围栏分段（InstancedMesh 合批，沿 z = 3.56，高度 0.84m 不遮主角与视线）
  const lowFenceBays = [
    [-18.6, -15.3],
    [-14.5, -11.9],
    [-4.25, -1.65],
    [-1.15, 1.35],
  ];
  const barList = [];
  const picketList = [];
  const spearList = [];
  const ringList = [];
  const railZ = fgEdgeZ + 0.02;

  for (let b = 0; b < lowFenceBays.length; b++) {
    const [x0, x1] = lowFenceBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;
    barList.push({ x: mid, y: 0.72, z: railZ, sx: len, sy: 0.05, sz: 0.065 });
    barList.push({ x: mid, y: 0.18, z: railZ, sx: len, sy: 0.045, sz: 0.06 });

    const count = Math.max(5, Math.round(len / 0.34));
    const step = (len - 0.2) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.1 + i * step;
      picketList.push({ x: px, y: 0.45, z: railZ });
      spearList.push({ x: px, y: 0.81, z: railZ });
      if (i < count - 1 && i % 2 === 0) {
        ringList.push({ x: px + step * 0.5, y: 0.62, z: railZ });
      }
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInstanced(geo, mat, list, applyFn) {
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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), ironMat, barList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.CylinderGeometry(0.015, 0.017, 0.58, 6), ironMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.ConeGeometry(0.036, 0.13, 4), coldSilverMat, spearList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.TorusGeometry(0.095, 0.015, 6, 12), ironMat, ringList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  /* ==========================================================================
   * 【二】R3 中景建筑与引水渠结构解积木化（斜角哥特石拱、扶壁、风化檐口、悼念挂幡）
   * ========================================================================== */

  // 1. 西林引水渠上游涵洞解积木化（(-8.0, 0, -12.6) 正立面叠加斜角双层哥特拱券、扶壁、风化檐口与湿藤）
  const culvertFacade = new THREE.Group();
  culvertFacade.position.set(-8.0, 0, -11.58);

  const culvertGothic = H.createExtrudedGothicArch(tracker, {
    width: 5.55,
    height: 3.95,
    frameWidth: 0.44,
    depth: 0.54,
    springRatio: 0.36,
    color: 0x8696ac,
    accentColor: 0x62748f,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  culvertGothic.position.set(0, -0.45, 0);
  culvertFacade.add(culvertGothic);

  // 涵洞上方风化多层石檐口 + 两侧厚重斜坡扶壁
  const culvertCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.2, 0.34, 2.25)), wetMossCapMat);
  culvertCornice.position.set(0, 3.88, -1.0);
  const culvertSubCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.85, 0.18, 2.08)), paleTombStoneMat);
  culvertSubCornice.position.set(0, 3.64, -1.0);
  culvertFacade.add(culvertCornice, culvertSubCornice);

  [-3.85, 3.85].forEach((bx) => {
    const butt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 3.4, 1.05)), mossStoneMat);
    butt.position.set(bx, 1.35, -0.32);
    butt.rotation.x = -0.14;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.20, 1.18)), wetMossCapMat);
    cap.position.set(bx, 3.02, -0.56);
    culvertFacade.add(butt, cap);
  });

  // 涵洞檐下垂落暗青湿藤
  [-2.6, 0.2, 2.7].forEach((vx, idx) => {
    const cv = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.55,
      height: 2.35 + (idx % 2) * 0.55,
      depth: 0.36,
      layers: 5,
      color: 0x4b6e6a,
      swayAmp: 0.048,
      seed: 310 + idx * 13,
      withShadow: false,
    });
    cv.position.set(vx, 3.72, 0.18);
    culvertFacade.add(cv);
    foliageAnimators.push(cv);
  });
  group.add(culvertFacade);

  // 2. 跨渠青石拱桥南北桥腹斜角石拱肋 + 桥头雕花柱盘（(-8.0, z=0.2)）
  [1.76, -1.36].forEach((bz) => {
    const bArch = H.createExtrudedGothicArch(tracker, {
      width: 6.2,
      height: 1.52,
      frameWidth: 0.28,
      depth: 0.30,
      springRatio: 0.35,
      color: 0x9aa8bd,
      accentColor: 0x6f7e94,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    bArch.position.set(-8.0, -0.68, bz);
    group.add(bArch);
  });

  // 3. 中景雪林小边门（manor_escape_night @ (-0.6, 0, -2.95)）与东侧雾锁石拱牌门（road @ (19.25, 0, 0.4)）斜角哥特券额
  const sideGateArch = H.createExtrudedGothicArch(tracker, {
    width: 2.78,
    height: 4.55,
    frameWidth: 0.28,
    depth: 0.48,
    springRatio: 0.68,
    color: 0x94a3b8,
    accentColor: 0x64748b,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  sideGateArch.position.set(-0.6, 0.0, -2.95);
  group.add(sideGateArch);

  const roadGateArch = H.createExtrudedGothicArch(tracker, {
    width: 3.92,
    height: 5.85,
    frameWidth: 0.36,
    depth: 0.62,
    springRatio: 0.64,
    color: 0x8e9eb4,
    accentColor: 0x667792,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: false,
  });
  roadGateArch.position.set(19.25, 0.0, 0.4);
  roadGateArch.rotation.y = Math.PI * 0.5;
  group.add(roadGateArch);

  // 4. 公爵墓园主碑 (9.8, 0, -4.2) 两侧风化哥特残拱护廊翼（框托哀悼天使雕像，消灭孤立积木感）
  [-3.35, 3.35].forEach((ox, idx) => {
    const flankArch = H.createExtrudedGothicArch(tracker, {
      width: 1.78,
      height: 4.35,
      frameWidth: 0.24,
      depth: 0.36,
      springRatio: 0.64,
      color: 0xbac7d8,
      accentColor: 0x6b7c96,
      tracery: true,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    flankArch.position.set(9.8 + ox, 0.0, -4.48);
    flankArch.rotation.y = idx === 0 ? 0.16 : -0.16;
    group.add(flankArch);
  });

  // 5. R6 苍白与深蓝悼念织带挂幡（H.createDrapedFabricBanner，冷冽葬仪配色）
  const mourningBanners = [
    // 主碑两侧哥特护翼（深午夜蓝 + 银白冰晶纹章）
    { x: 7.75, y: 3.85, z: -4.18, ry: 0.16, w: 0.56, h: 1.95, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    { x: 11.85, y: 3.85, z: -4.18, ry: -0.16, w: 0.56, h: 1.95, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    // 墓园入口双柱与后围栏双柱（苍白悼念织带 + 暗银蓝边）
    { x: 6.20, y: 2.68, z: -3.02, ry: 0.0, w: 0.44, h: 1.55, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    { x: 13.40, y: 2.68, z: -3.02, ry: 0.0, w: 0.44, h: 1.55, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    // 雪林小边门双柱外侧深蓝悼带
    { x: -2.02, y: 3.05, z: -2.62, ry: 0.08, w: 0.46, h: 1.62, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
    { x: 0.82, y: 3.05, z: -2.62, ry: -0.08, w: 0.46, h: 1.62, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
  ];
  for (let i = 0; i < mourningBanners.length; i++) {
    const bc = mourningBanners[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.w >= 0.50,
      withRod: true,
      anchor: 'top',
    });
    bn.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) bn.rotation.y = bc.ry;
    group.add(bn);
    bannerAnimators.push({ banner: bn, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【三】R4 月映积水镜滩、苔石墓道修边与全场接触阴影扎根
   * ========================================================================== */

  // 1. 4 处清冷月光积水镜滩（映照苍蓝月雾与提灯微光，联动踏水涟漪，严避时钟与出口）
  const puddleConfigs = [
    { x: -15.10, z: 1.62, rx: 1.55, rz: 0.78, col: 0x7ba4d8, baseOp: 0.74, seed: 41 },
    { x: -2.35, z: 1.65, rx: 1.65, rz: 0.84, col: 0x86b2e6, baseOp: 0.76, seed: 53 },
    { x: 6.35, z: 0.92, rx: 1.78, rz: 0.88, col: 0x8eb8ec, baseOp: 0.78, seed: 67 },
    { x: 15.65, z: 1.18, rx: 1.52, rz: 0.76, col: 0x7ca6dc, baseOp: 0.72, seed: 79 },
  ];
  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.026,
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 苔石墓道修边条石（InstancedMesh 合批，沿主步道南北缘打破生硬石板平面边）
  const curbBlocks = [];
  const addCurbRun = (x0, x1, z) => {
    const count = Math.max(2, Math.floor((x1 - x0) / 1.15));
    const step = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      curbBlocks.push({
        x: x0 + (i + 0.5) * step,
        z: z + (((i * 19) % 5) - 2) * 0.015,
        sx: step * 0.92,
        sy: 0.10 + (i % 3) * 0.018,
        sz: 0.24 + (i % 2) * 0.03,
        ry: (((i * 7) % 5) - 2) * 0.025,
      });
    }
  };
  addCurbRun(-19.2, -11.9, -1.78);
  addCurbRun(-19.2, -11.9, 2.58);
  addCurbRun(-4.2, -2.1, -1.78);
  addCurbRun(0.9, 18.6, -1.78);
  addCurbRun(-4.2, 18.6, 2.58);

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), mossStoneMat, curbBlocks, (o, it) => {
    o.position.set(it.x, it.sy * 0.5, it.z);
    o.rotation.y = it.ry;
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 3. 全场关键石柱/墓碑/石灯/门墩/枯柳/苔石接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity = 0.44, shape = 'oval', y = 0.011) {
    const sh = H.createContactShadowDecal(tracker, { width: w, depth: d, opacity, y, shape, color: 0x0b1220 });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 主碑三级石阶底
  addShadow(9.8, -4.2, 6.2, 4.1, 0.52, 'rect', 0.014);
  // 12 座原场景古墓碑与石棺底
  [
    [4.1, -4.8, 1.5, 0.9], [5.8, -6.4, 1.4, 1.0], [7.1, -4.5, 2.6, 1.5], [3.4, -7.5, 1.4, 1.4],
    [12.6, -4.9, 1.4, 1.0], [14.9, -6.8, 1.5, 0.9], [16.5, -4.6, 1.4, 1.4], [11.4, -7.8, 2.6, 1.5],
    [8.2, -8.2, 1.5, 0.9], [17.2, -7.6, 1.4, 1.0], [4.9, -2.95, 1.45, 0.9], [13.8, -2.45, 1.8, 1.65],
  ].forEach(([tx, tz, tw, td]) => addShadow(tx, tz, tw, td, 0.44, 'rect'));

  // 8 座墓园围栏石柱 + 3 处出口门墩 + 4 座桥头石墩
  [
    [1.6, -3.35], [6.2, -3.35], [13.4, -3.35], [18.6, -3.35],
    [1.6, -1.35], [1.6, 2.35], [7.6, 3.85], [11.8, 3.85],
    [-19.1, -1.35], [-1.95, -2.95], [0.75, -2.95], [19.25, -1.55], [19.25, 2.35],
    [-11.55, -1.3], [-11.55, 1.7], [-4.45, -1.3], [-4.45, 1.7],
  ].forEach(([px, pz]) => addShadow(px, pz, 1.18, 1.18, 0.44, 'rect'));

  // 5 盏既有石灯笼 + 3 棵枯柳 + 6 块前景苔石底
  [[3.1, -2.4], [7.4, -3.1], [12.2, -3.1], [16.2, -2.5], [-3.9, -1.8]].forEach(([lx, lz]) => {
    addShadow(lx, lz, 1.05, 1.05, 0.40, 'oval');
  });
  [[6.4, -8.6], [15.6, -8.9], [2.3, -6.2]].forEach(([wx, wz]) => addShadow(wx, wz, 2.2, 2.2, 0.42, 'oval'));
  [[-16.2, 3.85], [-12.1, 4.1], [-3.8, 4.05], [0.8, 4.2], [8.8, 4.35], [16.6, 4.15]].forEach(([rx, rz]) => {
    addShadow(rx, rz, 1.45, 1.15, 0.36, 'oval');
  });

  /* ==========================================================================
   * 【四】R7 苍蓝幽雾微尘、银月光斑与低空缓行墓园地面幽雾带
   * ========================================================================== */

  const dustConfigs = [
    // 西林引水渠桥洞与案发泥径苍蓝微尘
    {
      x: -10.5, y: 2.55, z: -1.15, rz: -0.18,
      opts: { count: 72, width: 8.6, height: 4.8, depth: 4.4, colors: [0xbae6fd, 0xdbeafe, 0x93c5fd, 0xc7d2fe], size: 20, opacity: 0.66, speed: 0.24, seed: 901 },
    },
    // 中央雪林小边门与罗文东岸冷月微尘
    {
      x: -1.2, y: 2.75, z: -1.85, rz: -0.14,
      opts: { count: 56, width: 6.4, height: 4.6, depth: 3.8, colors: [0x93c5fd, 0xe0f2fe, 0xbae6fd, 0xdbeafe], size: 19, opacity: 0.62, speed: 0.22, seed: 902 },
    },
    // 公爵主碑与哀悼天使上方银蓝光尘
    {
      x: 9.8, y: 3.65, z: -3.25, rz: -0.12,
      opts: { count: 78, width: 7.8, height: 5.8, depth: 4.2, colors: [0xe0f2fe, 0xbae6fd, 0xc4b5fd, 0x93c5fd], size: 22, opacity: 0.72, speed: 0.26, seed: 903 },
    },
    // 墓园东段献花碑与古墓林冷雾尘
    {
      x: 15.2, y: 2.65, z: -2.25, rz: 0.14,
      opts: { count: 48, width: 5.8, height: 4.4, depth: 3.6, colors: [0xdbeafe, 0xbae6fd, 0xfef3c7, 0x93c5fd], size: 18, opacity: 0.60, speed: 0.22, seed: 904 },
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

  // 低空缓行墓园地面苍蓝幽雾带（3 层柔边水平漂移雾纱，贴地 y = 0.16..0.34）
  const veilTex = createGroundMistVeilTex(THREE, tracker);
  if (veilTex) {
    const veilGeo = tracker.geo(new THREE.PlaneGeometry(14.5, 5.2));
    veilGeo.rotateX(-Math.PI * 0.5);
    [
      { x: -12.5, y: 0.16, z: -1.35, speed: 0.22, amp: 2.2, baseOp: 0.26 },
      { x: 1.8, y: 0.22, z: -2.15, speed: 0.18, amp: 2.6, baseOp: 0.28 },
      { x: 11.4, y: 0.28, z: -3.05, speed: 0.16, amp: 2.4, baseOp: 0.30 },
    ].forEach((vc, idx) => {
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: veilTex,
        color: 0x8bb6e8,
        transparent: true,
        opacity: vc.baseOp,
        depthWrite: false,
      }));
      const mesh = new THREE.Mesh(veilGeo, mat);
      mesh.position.set(vc.x, vc.y, vc.z);
      group.add(mesh);
      mistVeils.push({ mesh, mat, baseX: vc.x, speed: vc.speed, amp: vc.amp, baseOp: vc.baseOp, phase: idx * 2.1 });
    });
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const fog = safeEnv.fogDensity || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景壁灯暖琥珀微光呼吸
    sconceGlowMat.emissiveIntensity = 0.65 + dusk * 0.72 + night * 1.25 + lightning * 0.7
      + Math.sin(elapsed * 3.1) * 0.14;

    // 2. 暗青常春藤、冷杉枯枝与雾柳垂帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.2) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 苍白与深蓝悼念织带挂幡微风摇曳
    const bannerStr = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 4 处清冷月映积水镜滩：联动雨势与主角踏水涟漪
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
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + rain * 0.45 + night * 0.12));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 苍蓝幽雾微尘粒子与低空缓行地面幽雾带
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      mv.mesh.position.x = mv.baseX + Math.sin(elapsed * mv.speed * (0.65 + wind) + mv.phase) * mv.amp;
      mv.mat.opacity = Math.min(0.52, mv.baseOp * (0.72 + fog * 0.72 + night * 0.24));
    }
  }

  function dispose() {
    for (let i = 0; i < maskedItems.length; i++) {
      try {
        maskedItems[i].obj.visible = maskedItems[i].prevVisible;
      } catch (_) {}
    }
    maskedItems.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    mistVeils.length = 0;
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
 * js/world3d/layers/graveyard_manor/props.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 英雄级细致物品景与原著悬疑微交互层
 *
 * 严格遵循零 import、零新增 PointLight、update 零每帧 GC、无 DOM 安全退化铁律：
 *   - R5 英雄景 1（x: 6.65, z: -1.92）：精雕白色雪瓷大理石家族纪念碑（斜角 ExtrudeGeometry + 手绘威斯特利亚碑铭冰晶浮雕）
 *                                      + 一对 LatheGeometry 雕花白石花瓮 + 麻绳系扎百合与风铃草鲜花束 + 三支微颤白蜡烛
 *   - R5 英雄景 2（x: -14.85, z: -0.78）：守墓铸铁提灯柱（withLight:false）+ 青石案墩 + 贴地古铜提灯 + 潮湿墓园名册簿
 *                                       + 沾泥暗红漆封残函 + 漆黑寒鸦羽
 *   - R5 英雄景 3（x: -4.74, z: -2.18 & x: 2.95, z: -1.65）：古引水渠 LatheGeometry 雕花水位石标（水渍刻度）
 *                                       + 精雕苔石弧腿长椅 + 微颤守墓铜提灯与翻开巡夜名册 + 铸铁灯柱
 *   - R6 次级微细节：冷杉矮灌丛、暗青垂藤、散落冷白百合花瓣（严禁亮粉）、湿枯叶、深青苔藓、风化碎石与残页
 *   - R8 3 处原著悬疑静谧质感 [E] 微交互（严格避开既有 4 交互 / 3 出口 / 罗文 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 白色雪瓷大理石家族纪念碑高清碑铭与雪花百合冰晶浮雕 CanvasTexture */
function createMemorialInscriptionTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 576);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, 576);
  bg.addColorStop(0, '#eef3fa');
  bg.addColorStop(0.60, '#dce5f2');
  bg.addColorStop(1, '#b8c6d8');
  g.fillStyle = bg;
  g.fillRect(0, 0, 384, 576);

  // 细腻大理石冷灰脉纹与底部微湿苔迹
  for (let i = 0; i < 420; i++) {
    const px = Math.abs((Math.sin(i * 19.7) * 8191) % 1) * 384;
    const py = Math.abs((Math.cos(i * 43.1) * 6133) % 1) * 576;
    g.fillStyle = py > 460 ? 'rgba(54, 82, 76, 0.14)' : 'rgba(100, 118, 144, 0.08)';
    g.fillRect(px, py, 3 + (i % 5), 2 + (i % 4));
  }

  // 尖拱内框浮雕双线
  g.strokeStyle = '#6c7e98';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(32, 540);
  g.lineTo(32, 165);
  g.quadraticCurveTo(32, 54, 192, 28);
  g.quadraticCurveTo(352, 54, 352, 165);
  g.lineTo(352, 540);
  g.closePath();
  g.stroke();

  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(44, 528);
  g.lineTo(44, 172);
  g.quadraticCurveTo(44, 70, 192, 46);
  g.quadraticCurveTo(340, 70, 340, 172);
  g.lineTo(340, 528);
  g.closePath();
  g.stroke();

  // 威斯特利亚六瓣冰晶雪花百合浮雕徽记
  const cx = 192;
  const cy = 148;
  g.strokeStyle = '#506480';
  g.lineWidth = 3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
    g.stroke();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 10, 4.5, a, 0, Math.PI * 2);
    g.fillStyle = 'rgba(240, 248, 255, 0.85)';
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 10, 0, Math.PI * 2);
  g.fillStyle = '#dbeafe';
  g.fill();
  g.stroke();

  // 拉丁与西幻手刻铭文
  g.fillStyle = '#334155';
  g.textAlign = 'center';
  g.font = 'bold 26px Georgia, serif';
  g.fillText('VESTERIA', 192, 254);
  g.font = 'italic 17px Georgia, serif';
  g.fillText('SUB LUNA ARGENTEA', 192, 286);

  g.strokeStyle = '#7c8ea8';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(84, 310);
  g.lineTo(300, 310);
  g.stroke();

  g.font = '16px Georgia, serif';
  g.fillStyle = '#3e4f68';
  const lines = [
    'IN MEMORIAM SILENTII',
    'LILIA ALBA IN NEBULA',
    'QUI UMBRAM OBSERVAT',
    'NON OBLIVISCITUR',
  ];
  for (let i = 0; i < lines.length; i++) {
    g.fillText(lines[i], 192, 354 + i * 36);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 沾泥暗红漆封残函 CanvasTexture */
function createMuddyLetterTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 320);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 256, 320);
  bg.addColorStop(0, '#e9dfc9');
  bg.addColorStop(1, '#cfc0a2');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 320);

  // 潮湿水渍与冷褐泥点
  const stain = g.createRadialGradient(196, 245, 8, 196, 245, 78);
  stain.addColorStop(0, 'rgba(62, 50, 40, 0.65)');
  stain.addColorStop(0.65, 'rgba(84, 72, 58, 0.28)');
  stain.addColorStop(1, 'rgba(84, 72, 58, 0)');
  g.fillStyle = stain;
  g.fillRect(0, 0, 256, 320);

  g.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(14, 14, 228, 292);

  g.fillStyle = '#293548';
  g.font = 'italic 16px Georgia, serif';
  const rows = [
    'West Aqueduct Log —',
    'Rain ceased at XI.',
    'Gate latch unbroken,',
    'yet boots left no',
    'clay upon the verge...',
  ];
  for (let i = 0; i < rows.length; i++) {
    g.fillText(rows[i], 26, 62 + i * 32);
  }
  // 细手写涂改线
  g.strokeStyle = 'rgba(41, 53, 72, 0.55)';
  g.beginPath();
  g.moveTo(26, 194);
  g.lineTo(168, 192);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 漆黑寒鸦羽冷蓝光泽羽片 CanvasTexture */
function createCrowFeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 128, 256);

  // 羽片廓形（墨黑偏冷靛金属光泽）
  const grad = g.createLinearGradient(24, 12, 104, 236);
  grad.addColorStop(0.0, '#101624');
  grad.addColorStop(0.45, '#1d2b45');
  grad.addColorStop(0.82, '#0d111a');
  grad.addColorStop(1.0, '#1c2436');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(64, 14);
  g.quadraticCurveTo(106, 64, 94, 176);
  g.quadraticCurveTo(80, 212, 64, 224);
  g.quadraticCurveTo(46, 212, 34, 174);
  g.quadraticCurveTo(22, 68, 64, 14);
  g.closePath();
  g.fill();

  // 细密羽枝纹理与羽轴
  g.strokeStyle = 'rgba(148, 184, 232, 0.22)';
  g.lineWidth = 1.2;
  for (let y = 32; y < 210; y += 9) {
    g.beginPath();
    g.moveTo(64, y);
    g.lineTo(92, y - 10);
    g.moveTo(64, y);
    g.lineTo(36, y - 10);
    g.stroke();
  }
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(64, 20);
  g.lineTo(64, 248);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 古引水渠石雕水位标尺 CanvasTexture（水渍刻度 + 罗马水位标 + 冰晶水纹） */
function createWaterGaugeTex(THREE, tracker) {
  const c = makeSafeCanvas(192, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 上部风化青灰石 -> 下部潮湿青苔水渍渐变
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0.0, '#a6b3c4');
  bg.addColorStop(0.55, '#7c8b9f');
  bg.addColorStop(0.76, '#465e5d');
  bg.addColorStop(1.0, '#263b3e');
  g.fillStyle = bg;
  g.fillRect(0, 0, 192, 512);

  // 边框与刻度槽
  g.strokeStyle = '#3b4a5e';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 172, 492);

  // 顶部冰晶水波徽记
  g.strokeStyle = '#dbeafe';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(96, 30);
  g.lineTo(116, 56);
  g.lineTo(96, 82);
  g.lineTo(76, 56);
  g.closePath();
  g.stroke();

  // 罗马数字水位刻度线（IV -> I）
  const marks = ['IV', 'III', 'II', 'I'];
  g.fillStyle = '#1e293b';
  g.strokeStyle = '#1e293b';
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'right';
  for (let i = 0; i < marks.length; i++) {
    const y = 136 + i * 92;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(22, y);
    g.lineTo(96, y);
    g.stroke();
    // 细半刻度
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(22, y + 46);
    g.lineTo(66, y + 46);
    g.stroke();
    g.fillText(marks[i], 164, y + 9);
  }

  // 明显湿润高水位横渍线
  g.fillStyle = 'rgba(20, 42, 52, 0.44)';
  g.fillRect(12, 342, 168, 14);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 5. 翻开的守墓巡夜名册簿内页 CanvasTexture */
function createNightLedgerTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#ebe1cc';
  g.fillRect(0, 0, 384, 256);
  // 中缝折影
  const crease = g.createLinearGradient(178, 0, 206, 0);
  crease.addColorStop(0, 'rgba(30,41,59,0)');
  crease.addColorStop(0.5, 'rgba(30,41,59,0.28)');
  crease.addColorStop(1, 'rgba(30,41,59,0)');
  g.fillStyle = crease;
  g.fillRect(178, 0, 28, 256);

  // 左页表格与巡夜时刻
  g.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  g.lineWidth = 1.5;
  for (let y = 44; y <= 212; y += 28) {
    g.beginPath();
    g.moveTo(20, y);
    g.lineTo(174, y);
    g.moveTo(210, y);
    g.lineTo(364, y);
    g.stroke();
  }
  g.fillStyle = '#253247';
  g.font = 'bold 14px Georgia, serif';
  g.fillText('VIGIL LEDGER', 34, 34);
  g.fillText('AQUEDUCT MARK', 220, 34);

  g.font = '13px Georgia, serif';
  g.fillText('21:00  Gate Sealed', 24, 66);
  g.fillText('22:00  Heavy Fog', 24, 94);
  g.fillText('23:00  [  — — —  ]', 24, 122);
  g.fillText('00:15  Crow Alarm', 24, 150);

  g.fillText('Mark II+  Steady', 214, 66);
  g.fillText('Rain eased 23:10', 214, 94);
  g.fillStyle = '#7f1d1d';
  g.fillText('Note: Cold wax', 214, 150);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造精致古铜手提守墓提灯（零 PointLight，返回 flame/glassMat 供微颤呼吸） */
function buildHandCopperLantern(THREE, tracker, copperMat, ironMat, glowColor = 0xffcf78) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.105, 0.045),
      new THREE.Vector2(0.085, 0.075),
      new THREE.Vector2(0.095, 0.09),
    ], 10)),
    copperMat
  );
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff8e2,
    emissive: new THREE.Color(glowColor),
    emissiveIntensity: 1.55,
    roughness: 0.16,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.78,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.20, 6)), glassMat);
  glass.position.y = 0.185;
  const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.11, 6)), copperMat);
  hood.position.y = 0.335;
  const bail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.009, 6, 14, Math.PI)), ironMat);
  bail.position.y = 0.37;

  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2 }));
  const flame = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.022, 0.024),
      new THREE.Vector2(0.016, 0.056),
      new THREE.Vector2(0.002, 0.092),
    ], 8)),
    flameMat
  );
  flame.position.y = 0.135;

  // 4 根铜角棱
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, copperMat);
    rib.position.set(Math.cos(a) * 0.084, 0.185, Math.sin(a) * 0.084);
    g.add(rib);
  }
  g.add(base, glass, hood, bail, flame);
  return { group: g, flame, glassMat };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_props_layer';

  // 安全延迟事件队列（update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 贴图（严禁塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const snowMarbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xecf2fa,
    bumpMap: bumpAshlar,
    bumpScale: 0.012,
    roughnessMap: roughAshlar,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7a899e,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c7072,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x181f2c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.86,
  }));

  const agedCopperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6746,
    roughness: 0.42,
    metalness: 0.78,
  }));

  const silverAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9cce2,
    roughness: 0.32,
    metalness: 0.76,
  }));

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf5e6, roughness: 0.56 }));
  const lilyPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.24,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const bluebellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264d42, roughness: 0.76 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb59c76, roughness: 0.88 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8c1d2c, roughness: 0.36, metalness: 0.10 }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const carvedLanterns = [];
  const handLanterns = [];
  const candleFlames = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.32, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  /* ==========================================================================
   * 【一】R5 英雄级物品景 1：精雕白色大理石家族纪念碑与鲜花束祭台
   *       位置：(6.65, 0, -1.92) — 墓园西前庭开阔石坪，避开主碑交互(9.8,-1.4)与所有古碑
   * ========================================================================== */
  const memorialGroup = new THREE.Group();
  memorialGroup.name = 'graveyard_white_memorial';
  memorialGroup.position.set(6.65, 0, -1.92);
  memorialGroup.rotation.y = -0.06;
  group.add(memorialGroup);

  memorialGroup.add(H.createContactShadowDecal(tracker, { w: 2.95, d: 1.72, opacity: 0.48, shape: 'rect' }));

  // 两级带倒角白色雪瓷大理石祭坛基座
  const baseTier1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.20, 1.24)), weatheredStoneMat);
  baseTier1.position.y = 0.10;
  baseTier1.receiveShadow = true;
  const baseTier2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.22, 0.88)), snowMarbleMat);
  baseTier2.position.set(0, 0.31, -0.08);
  baseTier2.castShadow = true;
  baseTier2.receiveShadow = true;
  memorialGroup.add(baseTier1, baseTier2);

  // 多部件斜角 ExtrudeGeometry 哥特白色大理石碑身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.58, 0);
  steleShape.lineTo(-0.58, 1.32);
  steleShape.quadraticCurveTo(-0.58, 1.88, 0, 2.12);
  steleShape.quadraticCurveTo(0.58, 1.88, 0.58, 1.32);
  steleShape.lineTo(0.58, 0);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  steleGeo.translate(0, 0, -0.13);
  const steleBody = new THREE.Mesh(steleGeo, snowMarbleMat);
  steleBody.position.set(0, 0.42, -0.14);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  memorialGroup.add(steleBody);

  // 碑面高清威斯特利亚碑铭与冰晶浮雕纹理面板
  const memorialTex = createMemorialInscriptionTex(THREE, tracker);
  const steleFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.96, 1.48)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: memorialTex, roughness: 0.56, metalness: 0.04 }))
  );
  steleFace.position.set(0, 1.24, 0.036);
  memorialGroup.add(steleFace);

  // 顶部冰晶菱十字饰件
  const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.48, 0.08)), snowMarbleMat);
  crossV.position.set(0, 2.74, -0.14);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.075, 0.08)), snowMarbleMat);
  crossH.position.set(0, 2.82, -0.14);
  const crossGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), silverAccentMat);
  crossGem.position.set(0, 2.82, -0.09);
  memorialGroup.add(crossV, crossH, crossGem);

  // 一对 LatheGeometry 雕花白色大理石高脚花瓮（立于碑侧）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.07, 0.14),
    new THREE.Vector2(0.095, 0.24),
    new THREE.Vector2(0.185, 0.36),
    new THREE.Vector2(0.20, 0.48),
    new THREE.Vector2(0.155, 0.54),
    new THREE.Vector2(0.21, 0.60),
    new THREE.Vector2(0.17, 0.61),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 16));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.012, 6, 18));
  [-0.96, 0.96].forEach((ux, uIdx) => {
    const ug = new THREE.Group();
    ug.position.set(ux, 0.20, 0.08);
    const urnMesh = new THREE.Mesh(urnGeo, snowMarbleMat);
    urnMesh.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, silverAccentMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.44;
    const urnBloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.52,
      height: 0.44,
      depth: 0.52,
      layers: 5,
      color: 0xe6f2ff,
      swayAmp: 0.036,
      seed: 105 + uIdx * 11,
      withShadow: false,
    });
    urnBloom.position.y = 0.56;
    ug.add(urnMesh, band, urnBloom);
    foliageItems.push(urnBloom);
    memorialGroup.add(ug);
  });

  // 碑前石案上麻绳系扎的洁白百合与风铃草鲜花束（多瓣精雕）
  const bouquet = new THREE.Group();
  bouquet.position.set(0.02, 0.22, 0.36);
  const twineKnot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.014, 6, 14)), twineMat);
  twineKnot.rotation.x = Math.PI * 0.42;
  twineKnot.position.set(0, 0.08, 0.09);
  bouquet.add(twineKnot);

  const lilyOffsets = [
    [-0.14, 0.20, -0.05, 0.22, -0.35],
    [0.0, 0.25, -0.08, 0.14, 0.04],
    [0.14, 0.20, -0.04, 0.24, 0.38],
    [-0.07, 0.16, 0.04, 0.34, -0.22],
    [0.08, 0.17, 0.04, 0.32, 0.26],
  ];
  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.115, 5));
  lilyOffsets.forEach(([lx, ly, lz, rx, rz], idx) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.32, 5)), stemMat);
    stem.position.set(lx * 0.65, ly - 0.10, lz + 0.05);
    stem.rotation.set(rx + 0.45, 0, rz * 0.5);
    bouquet.add(stem);

    const head = new THREE.Group();
    head.position.set(lx, ly, lz);
    head.rotation.set(rx, idx * 0.6, rz);
    const isBluebell = idx >= 3;
    const mat = isBluebell ? bluebellMat : lilyPetalMat;
    const pCount = isBluebell ? 4 : 6;
    for (let p = 0; p < pCount; p++) {
      const a = (p / pCount) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, mat);
      pet.position.set(Math.cos(a) * 0.032, 0.02, Math.sin(a) * 0.032);
      pet.rotation.set(Math.sin(a) * 0.65, a, -Math.cos(a) * 0.65);
      if (isBluebell) pet.scale.setScalar(0.76);
      head.add(pet);
    }
    bouquet.add(head);
  });
  memorialGroup.add(bouquet);

  // 三支微颤白蜡烛（零 PointLight，配暖白自发光焰心与贴地柔光晕）
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.020, 0.022),
    new THREE.Vector2(0.015, 0.058),
    new THREE.Vector2(0.002, 0.095),
  ], 8));
  const cFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  [[-0.48, 0.24, 0.38], [-0.36, 0.16, 0.44], [0.46, 0.20, 0.40]].forEach(([cx, ch, cz], idx) => {
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, ch, 8)), waxMat);
    wax.position.set(cx, 0.20 + ch * 0.5, cz);
    const fl = new THREE.Mesh(flameGeo, cFlameMat);
    fl.position.set(cx, 0.20 + ch + 0.01, cz);
    memorialGroup.add(wax, fl);
    candleFlames.push({ mesh: fl, baseScale: 1.0, phase: idx * 1.9, tag: 'memorial' });
  });

  const memorialPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memorialPool = new THREE.Mesh(poolGeo, memorialPoolMat);
  memorialPool.position.set(0, 0.016, 0.46);
  memorialGroup.add(memorialPool);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 2：守墓铸铁提灯与血案推理线索角
   *       位置：(-14.85, 0, -0.78) — 默认出生点左前方黄金位置，离时钟交互(-11.8,0.8) 3.43m
   * ========================================================================== */
  const clueGroup = new THREE.Group();
  clueGroup.name = 'graveyard_clue_corner';
  clueGroup.position.set(-14.85, 0, -0.78);
  group.add(clueGroup);

  // 1. 车床雕花守墓铸铁弯臂提灯柱（withLight: false，零新增 PointLight）
  const clueLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.68,
    style: 'curved',
    color: 0xffcf7a,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  clueLanternPost.position.set(-0.62, 0, -0.22);
  clueLanternPost.rotation.y = -0.35;
  clueGroup.add(clueLanternPost);

  const cluePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cluePool = new THREE.Mesh(poolGeo, cluePoolMat);
  cluePool.position.set(-0.08, 0.015, 0.05);
  clueGroup.add(cluePool);
  carvedLanterns.push({ post: clueLanternPost, poolMat: cluePoolMat, phase: 0.5, tag: 'clue' });

  // 2. 风化青石方墩案几（承载古铜提灯、潮湿名册簿、沾泥漆封残函与漆黑寒鸦羽）
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0.24, 0, 0.08);
  plinthGroup.rotation.y = 0.22;
  plinthGroup.add(H.createContactShadowDecal(tracker, { w: 1.24, d: 1.02, opacity: 0.46, shape: 'rect' }));

  const plinthFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.14, 0.78)), mossStoneMat);
  plinthFoot.position.y = 0.07;
  const plinthShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.52, 0.66)), weatheredStoneMat);
  plinthShaft.position.y = 0.40;
  plinthShaft.castShadow = true;
  plinthShaft.receiveShadow = true;
  const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.80)), snowMarbleMat);
  plinthCap.position.y = 0.705;
  plinthCap.receiveShadow = true;
  plinthGroup.add(plinthFoot, plinthShaft, plinthCap);

  // 墩上潮湿墓园名册簿与旧书堆（H.createDetailedBookstack）
  const clueBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 29,
    withShadow: false,
  });
  clueBooks.position.set(-0.22, 0.752, -0.06);
  clueBooks.rotation.y = 0.18;
  plinthGroup.add(clueBooks);

  // 墩上贴地古铜守墓提灯
  const clueCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffcc70);
  clueCopperLantern.group.position.set(0.28, 0.752, -0.18);
  clueCopperLantern.group.rotation.y = -0.4;
  plinthGroup.add(clueCopperLantern.group);
  handLanterns.push({ ...clueCopperLantern, phase: 1.2, tag: 'clue' });

  // 墩前沾泥的暗红漆封残函（带立体朱红火漆印）
  const letterGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.34, 4, 4));
  letterGeo.rotateX(-Math.PI * 0.5);
  const lPos = letterGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const px = lPos.getX(i);
    const pz = lPos.getZ(i);
    lPos.setY(i, (px * px + pz * pz) * 0.32);
  }
  lPos.needsUpdate = true;
  letterGeo.computeVertexNormals();
  const muddyLetterTex = createMuddyLetterTex(THREE, tracker);
  const letterMesh = new THREE.Mesh(
    letterGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ map: muddyLetterTex, roughness: 0.82, side: THREE.DoubleSide }))
  );
  letterMesh.position.set(0.20, 0.758, 0.18);
  letterMesh.rotation.y = -0.32;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 10)), waxSealMat);
  waxSeal.position.set(0.23, 0.768, 0.24);
  plinthGroup.add(letterMesh, waxSeal);

  // 压在残函一角的遗落漆黑寒鸦羽（微拱弯折羽片）
  const featherTex = createCrowFeatherTex(THREE, tracker);
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.14, 0.32, 2, 6));
  featherGeo.rotateX(-Math.PI * 0.5);
  const fPos = featherGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const pz = fPos.getZ(i);
    fPos.setY(i, Math.sin((pz + 0.16) / 0.32 * Math.PI) * 0.018);
  }
  fPos.needsUpdate = true;
  featherGeo.computeVertexNormals();
  const crowFeather = new THREE.Mesh(
    featherGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: featherTex,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.42,
      metalness: 0.24,
      side: THREE.DoubleSide,
    }))
  );
  crowFeather.position.set(0.12, 0.772, 0.14);
  crowFeather.rotation.y = 0.65;
  plinthGroup.add(crowFeather);

  clueGroup.add(plinthGroup);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 3：古引水渠石雕水标 + 苔石弧腿长椅与守墓提灯名册角
   * ========================================================================== */

  // 3A. 古引水渠石雕水位标尺（紧贴东渠壁 (-4.76, -0.64, -2.18)，下端直入水面下）
  const gaugeGroup = new THREE.Group();
  gaugeGroup.name = 'graveyard_aqueduct_water_gauge';
  gaugeGroup.position.set(-4.76, -0.64, -2.18);
  group.add(gaugeGroup);

  const gaugePedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.22, 0.32),
    new THREE.Vector2(0.24, 0.54),
    new THREE.Vector2(0.18, 0.66),
    new THREE.Vector2(0.22, 0.80),
  ];
  const gaugePedestal = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(gaugePedestalProfile, 12)),
    mossStoneMat
  );
  gaugeGroup.add(gaugePedestal);

  const gaugeSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 1.88, 0.28)), weatheredStoneMat);
  gaugeSlab.position.y = 1.62;
  gaugeSlab.castShadow = true;
  const gaugeCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.34, 4)), snowMarbleMat);
  gaugeCap.rotation.y = Math.PI * 0.25;
  gaugeCap.position.y = 2.72;
  const gaugeOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 0)), silverAccentMat);
  gaugeOrb.position.y = 2.96;
  const gaugeTex = createWaterGaugeTex(THREE, tracker);
  const gaugeFaceMat = tracker.mat(new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.70, metalness: 0.06 }));
  const gaugeFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, 1.72)), gaugeFaceMat);
  gaugeFront.position.set(0, 1.62, 0.145);
  const gaugeSide = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 1.72)), gaugeFaceMat);
  gaugeSide.rotation.y = -Math.PI * 0.5;
  gaugeSide.position.set(-0.195, 1.62, 0);
  gaugeGroup.add(gaugeSlab, gaugeCap, gaugeOrb, gaugeFront, gaugeSide);

  // 水位石标旁东岸弯臂守墓灯柱（(-3.88, 0, -2.18)，照亮水标刻度与渠面）
  const gaugeLantern = H.createCarvedLanternPost(tracker, {
    height: 2.75,
    style: 'curved',
    color: 0xaad4ff,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  gaugeLantern.position.set(-3.88, 0, -2.18);
  gaugeLantern.rotation.y = Math.PI;
  group.add(gaugeLantern);

  const gaugePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gaugePool = new THREE.Mesh(poolGeo, gaugePoolMat);
  gaugePool.position.set(-4.22, 0.016, -2.18);
  group.add(gaugePool);
  carvedLanterns.push({ post: gaugeLantern, poolMat: gaugePoolMat, phase: 2.4, tag: 'keeper' });

  // 3B. 精雕苔石弧腿长椅 + 微颤守墓古铜提灯与翻开巡夜名册（(2.95, 0, -1.65)）
  const benchCorner = new THREE.Group();
  benchCorner.name = 'graveyard_moss_bench_corner';
  benchCorner.position.set(2.95, 0, -1.65);
  benchCorner.rotation.y = 0.08;
  group.add(benchCorner);

  benchCorner.add(H.createContactShadowDecal(tracker, { w: 2.38, d: 1.12, opacity: 0.46, shape: 'rect' }));

  // 定制 ExtrudeGeometry 哥特涡卷雕花苔石椅腿（左右对称）
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.26, 0);
  legShape.lineTo(0.26, 0);
  legShape.lineTo(0.22, 0.12);
  legShape.quadraticCurveTo(0.14, 0.26, 0.24, 0.44);
  legShape.lineTo(-0.24, 0.44);
  legShape.quadraticCurveTo(-0.14, 0.26, -0.22, 0.12);
  legShape.closePath();

  const legGeo = tracker.geo(new THREE.ExtrudeGeometry(legShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  legGeo.translate(0, 0, -0.07);
  legGeo.rotateY(Math.PI * 0.5);
  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, mossStoneMat);
    leg.position.set(lx, 0, 0);
    leg.castShadow = true;
    benchCorner.add(leg);
  });

  // 倒角风化白石座板 + 雕花边饰
  const seatSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.12, 0.58)), snowMarbleMat);
  seatSlab.position.set(0, 0.50, 0);
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;
  const seatMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.05, 0.50)), weatheredStoneMat);
  seatMold.position.set(0, 0.42, 0);
  benchCorner.add(seatSlab, seatMold);

  // 长椅左端：微颤守墓古铜提灯 + 翻开的潮湿守墓巡夜名册簿
  const keeperCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffd280);
  keeperCopperLantern.group.position.set(-0.62, 0.562, 0.04);
  keeperCopperLantern.group.rotation.y = 0.35;
  benchCorner.add(keeperCopperLantern.group);
  handLanterns.push({ ...keeperCopperLantern, phase: 3.1, tag: 'keeper' });

  const ledgerCover = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.46, 0.022, 0.32)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d2d44, roughness: 0.68 }))
  );
  ledgerCover.position.set(-0.08, 0.572, 0.02);
  ledgerCover.rotation.y = -0.14;
  const ledgerTex = createNightLedgerTex(THREE, tracker);
  const ledgerPages = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.43, 0.29)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.80 }))
  );
  ledgerPages.rotation.x = -Math.PI * 0.5;
  ledgerPages.rotation.z = 0.14;
  ledgerPages.position.set(-0.08, 0.586, 0.02);
  benchCorner.add(ledgerCover, ledgerPages);

  // 长椅右侧配 1 盏立式守墓铸铁提灯柱（withLight: false）
  const keeperLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.92,
    style: 'standing',
    color: 0xffd282,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  keeperLanternPost.position.set(3.98, 0, -2.02);
  group.add(keeperLanternPost);

  const keeperPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd282,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const keeperPool = new THREE.Mesh(poolGeo, keeperPoolMat);
  keeperPool.position.set(3.45, 0.015, -1.78);
  group.add(keeperPool);
  carvedLanterns.push({ post: keeperLanternPost, poolMat: keeperPoolMat, phase: 4.2, tag: 'keeper' });

  /* ==========================================================================
   * 【四】R6 次级微细节：冷杉矮灌丛、暗青垂藤、散落冷白百合瓣、湿枯叶、苔藓与碎石
   * ========================================================================== */
  [
    { x: 5.15, z: -2.05, variant: 'bush', style: 'snowPine', w: 1.15, h: 0.88, d: 0.95, col: 0x5c7c8c, seed: 501 },
    { x: 8.15, z: -2.25, variant: 'bush', style: 'ivy', w: 1.18, h: 0.82, d: 0.96, col: 0x4b6b68, seed: 502 },
    { x: 1.92, z: -2.05, variant: 'bush', style: 'snowPine', w: 1.08, h: 0.85, d: 0.88, col: 0x567686, seed: 503 },
    { x: -15.85, z: -0.92, variant: 'bush', style: 'ivy', w: 1.25, h: 0.90, d: 1.02, col: 0x486464, seed: 504 },
    { x: 12.65, z: -2.35, variant: 'flowerbed', style: 'frostBloom', w: 1.10, h: 0.56, d: 0.68, col: 0xe2f0ff, seed: 505 },
  ].forEach((fg) => {
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fg.variant,
      style: fg.style,
      width: fg.w,
      height: fg.h,
      depth: fg.d,
      layers: 6,
      color: fg.col,
      swayAmp: 0.04,
      seed: fg.seed,
      withShadow: true,
    });
    cl.position.set(fg.x, 0, fg.z);
    group.add(cl);
    foliageItems.push(cl);
  });

  // 地面自然散落：冷白花瓣（严格重写实例色为纯白/冰蓝，绝无亮粉）、湿褐枯叶、青苔、碎石、线索残页
  const coldPetalHexes = [0xf8fafc, 0xe8f3ff, 0xdbeafe, 0xcbd5e1];
  const tmpColor = new THREE.Color();

  const scatterSpecs = [
    { x: 6.65, z: -1.15, recolorColdPetals: true, opts: { type: 'petals', count: 26, radius: 1.9, scale: 0.96, seed: 601 } },
    { x: 13.75, z: -1.35, recolorColdPetals: true, opts: { type: 'petals', count: 22, radius: 1.8, scale: 0.92, seed: 602 } },
    { x: -14.2, z: 0.35, opts: { type: 'leaves', count: 24, width: 5.8, depth: 2.2, scale: 0.86, color: 0x6b5a4e, seed: 603 } },
    { x: 3.4, z: -0.95, opts: { type: 'leaves', count: 20, width: 5.2, depth: 1.8, scale: 0.84, color: 0x625348, seed: 604 } },
    { x: 9.8, z: -2.25, opts: { type: 'moss', count: 18, width: 6.8, depth: 1.8, scale: 0.88, color: 0x2a4e46, seed: 605 } },
    { x: -4.2, z: -1.65, opts: { type: 'moss', count: 14, width: 2.2, depth: 2.6, scale: 0.82, color: 0x264840, seed: 606 } },
    { x: -15.5, z: 2.25, opts: { type: 'pebbles', count: 26, width: 7.4, depth: 0.8, scale: 0.82, color: 0x5c697d, seed: 607 } },
    { x: 5.8, z: 2.35, opts: { type: 'pebbles', count: 32, width: 16.0, depth: 0.75, scale: 0.78, color: 0x637185, seed: 608 } },
    { x: -14.55, z: -0.22, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.82, color: 0x475569, y: 0.024, seed: 609 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    if (sc.recolorColdPetals && cluster.mesh && cluster.mesh.instanceColor) {
      for (let i = 0; i < cluster.mesh.count; i++) {
        tmpColor.setHex(coldPetalHexes[i % coldPetalHexes.length]);
        cluster.mesh.setColorAt(i, tmpColor);
      }
      cluster.mesh.instanceColor.needsUpdate = true;
    }
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著悬疑静谧质感 [E] 微交互（零 AI 模板腔，严格避开既有交互/出口/NPC）
   *   1. graveyard_lily_memorial      @ (6.65, -0.92)  r = 1.75
   *   2. graveyard_crow_feather_clue  @ (-14.65, 0.12) r = 1.75
   *   3. graveyard_keeper_lantern     @ (2.95, -0.78)  r = 1.70
   * ========================================================================== */
  const fxState = {
    memorialTimer: 0,
    memorialTotal: 4.0,
    memorialIdx: 0,

    clueTimer: 0,
    clueTotal: 4.2,
    clueIdx: 0,

    keeperTimer: 0,
    keeperTotal: 4.0,
    keeperIdx: 0,
  };

  const memorialLines = [
    '碑前那束白百合的茎口还渗着清水，麻绳系法是公爵府花房惯用的双扣。……奇怪，今夜并未安排祭扫，是谁赶在大雾起前走过这里？',
    '三支白蜡的蜡泪顺着雪瓷石案凝出半寸长，烛芯余温未散。碑铭刻着威斯特利亚家的旧训：「守夜者不眠于暗影」。',
    '冷风拂过风铃草花瓣，石瓮边缘沾着一点极细的河沙——与西林引水渠岸边新砌的垫石同出一处。',
  ];

  const clueLines = [
    '石墩上的残函火漆已经裂开，边缘溅着几粒偏白的石灰湿泥。可西林道的泥土分明发黑，这封信是在别处落过地，才被人顺手丢在渠边的。',
    '压在残函一角的寒鸦尾羽根部整齐平滑，像是惊飞时擦过利刃削断的。昨夜林间若是单纯的野兽袭人，可不会留下这么利落的切口。',
    '潮湿名册簿的铜书签停在雨停前的那一页，字迹被夜露洇开了半寸。你轻轻合上书角——有些答案，不必急着在侍卫眼皮底下说破。',
  ];

  const keeperLines = [
    '苔石长椅上的守墓提灯还剩半截灯油，铜罩发凉，火苗却被刻意拨得很小，恰好只够照清脚下两步石板。',
    '翻开防潮皮面的巡夜名册：二十二时记着「大雾封渠」，零时一刻记着「寒鸦惊起」，中间整整七十五分钟留着一片刺眼的空白。',
    '借着微光望向引水渠东壁的水位石标，水渍高过刻度「II」半掌——昨夜雨势停得比镇上人以为的更早，留给某人从容行事的时间也更长。',
  ];

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addInteractMarker(6.65, -0.92, 0xe0f2fe);
  addInteractMarker(-14.65, 0.12, 0x93c5fd);
  addInteractMarker(2.95, -0.78, 0xfde68a);

  const interactables = [
    {
      id: 'graveyard_lily_memorial',
      label: '白色石碑前的百合花束',
      prompt: '按 [E] 俯身端详白石碑前的百合花束与未燃尽的白蜡',
      x: 6.65,
      z: -0.92,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.memorialTimer = fxState.memorialTotal;
        if (typeof playSfx === 'function') playSfx('chime');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 3.4, x: 6.65, y: 1.8, z: -1.92 });
        }
        const msg = memorialLines[fxState.memorialIdx % memorialLines.length];
        fxState.memorialIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'graveyard_crow_feather_clue',
      label: '引水渠墩旁的寒鸦羽与湿泥线索',
      prompt: '按 [E] 检视石墩上的沾泥漆封残函与漆黑寒鸦羽',
      x: -14.65,
      z: 0.12,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clueTimer = fxState.clueTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.26, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -14.65, y: 1.5, z: -0.78 });
        }
        const msg = clueLines[fxState.clueIdx % clueLines.length];
        fxState.clueIdx++;
        if (typeof notify === 'function') notify(msg, 5000);
      },
    },
    {
      id: 'graveyard_keeper_lantern',
      label: '微颤的守墓提灯与巡夜名册',
      prompt: '按 [E] 借守墓提灯微光 · 翻阅潮湿的墓园巡夜名册',
      x: 2.95,
      z: -0.78,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.keeperTimer = fxState.keeperTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('bell');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.95, y: 1.6, z: -1.65 });
        }
        const msg = keeperLines[fxState.keeperIdx % keeperLines.length];
        fxState.keeperIdx++;
        if (typeof notify === 'function') notify(msg, 4900);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnvScratch = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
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

    // 2. 三处微交互高亮衰减
    let memorialBoost = 0;
    if (fxState.memorialTimer > 0) {
      fxState.memorialTimer = Math.max(0, fxState.memorialTimer - safeDt);
      memorialBoost = Math.sin((1 - fxState.memorialTimer / fxState.memorialTotal) * Math.PI);
    }
    let clueBoost = 0;
    if (fxState.clueTimer > 0) {
      fxState.clueTimer = Math.max(0, fxState.clueTimer - safeDt);
      clueBoost = Math.sin((1 - fxState.clueTimer / fxState.clueTotal) * Math.PI);
    }
    let keeperBoost = 0;
    if (fxState.keeperTimer > 0) {
      fxState.keeperTimer = Math.max(0, fxState.keeperTimer - safeDt);
      keeperBoost = Math.sin((1 - fxState.keeperTimer / fxState.keeperTotal) * Math.PI);
    }

    // 3. 守墓铸铁灯柱与地面反光光晕呼吸
    const nightWarm = 0.32 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const boost = cl.tag === 'clue' ? clueBoost : cl.tag === 'keeper' ? keeperBoost : 0;
      cl.post.setForcedOn(boost > 0.10);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.10 + nightWarm * 0.15 + rain * 0.12 + boost * 0.22) * breath);
    }

    // 4. 古铜手提守墓提灯与纪念碑白蜡烛火摇曳
    for (let i = 0; i < handLanterns.length; i++) {
      const hl = handLanterns[i];
      const boost = hl.tag === 'clue' ? clueBoost : keeperBoost;
      const flick = 0.90 + 0.10 * Math.sin(elapsed * 7.8 + hl.phase) + 0.05 * Math.cos(elapsed * 13.5 + hl.phase);
      hl.flame.scale.set(0.94 + 0.06 * flick, (0.86 + 0.24 * flick) * (1.0 + boost * 0.35), 0.94 + 0.06 * flick);
      hl.glassMat.emissiveIntensity = (0.75 + nightWarm * 0.95 + boost * 1.2) * flick;
    }

    for (let i = 0; i < candleFlames.length; i++) {
      const cf = candleFlames[i];
      const fl = 0.88 + 0.18 * Math.sin(elapsed * 9.2 + cf.phase) + 0.06 * Math.sin(elapsed * 15.1 + cf.phase);
      cf.mesh.scale.set(0.95, fl * (1.0 + memorialBoost * 0.35), 0.95);
    }
    memorialPoolMat.opacity = Math.min(
      0.52,
      (0.14 + nightWarm * 0.12 + memorialBoost * 0.24) * (0.92 + 0.08 * Math.sin(elapsed * 5.2))
    );

    // 5. 名册书签微动、灌丛与花束微风轻摆、散落叶片呼吸（零每帧对象分配）
    clueBooks.update(elapsed);
    bouquet.rotation.y = Math.sin(elapsed * 1.15) * (0.015 + wind * 0.02 + memorialBoost * 0.04);
    crowFeather.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.015 + wind * 0.04 + clueBoost * 0.06);

    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }

    flutterEnvScratch.windStrength = (memorialBoost > 0.05 || clueBoost > 0.05 || keeperBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnvScratch);
    }

    // 6. 微交互地面引导标动画
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    handLanterns.length = 0;
    candleFlames.length = 0;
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
