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
