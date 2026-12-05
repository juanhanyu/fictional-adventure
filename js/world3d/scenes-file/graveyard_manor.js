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
 * 精细几何与组件构建器（只增不减：建筑线脚、荆棘、天使、寒鸦、白花）
 * ============================================================================ */

/** 构建带刺暗绿黑紫荆棘灌木丛（含真实扭曲枝干与锐利荆棘刺） */
function buildThornyBramblePatch(THREE, tracker, { x, z, scale = 1.0, seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const bushDark = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x162620, roughness: 0.92, flatShading: true }));
  const bushPurple = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x24182b, roughness: 0.88, flatShading: true }));
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1f1722, roughness: 0.84 }));
  const thornMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2638, roughness: 0.65, metalness: 0.15 }));

  // 底层纠缠深色灌木团块
  const blobs = [
    [0, 0.42, 0, 0.78],
    [-0.62, 0.34, 0.24, 0.56],
    [0.64, 0.36, -0.18, 0.6],
    [0.14, 0.68, -0.22, 0.52],
    [-0.32, 0.58, -0.34, 0.48],
  ];
  blobs.forEach(([bx, by, bz, r], i) => {
    const m = new THREE.Mesh(
      tracker.geo(new THREE.DodecahedronGeometry(r * scale, 1)),
      (i + seed) % 2 === 0 ? bushDark : bushPurple
    );
    m.position.set(bx * scale, by * scale, bz * scale);
    m.scale.set(1.22, 0.78, 1.05);
    m.castShadow = true;
    g.add(m);
  });

  // 扭曲拱起的黑紫荆棘蔓枝
  const thornGeo = tracker.geo(new THREE.ConeGeometry(0.032 * scale, 0.16 * scale, 4));
  const thornInst = new THREE.InstancedMesh(thornGeo, thornMat, 36);
  const dummy = new THREE.Object3D();
  let tIdx = 0;

  for (let v = 0; v < 5; v++) {
    const ang = (v / 5) * Math.PI * 2 + seed * 0.7;
    const vine = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry((0.55 + (v % 3) * 0.18) * scale, 0.034 * scale, 6, 16, Math.PI * 1.15)),
      vineMat
    );
    vine.position.set(Math.cos(ang) * 0.25 * scale, 0.22 * scale, Math.sin(ang) * 0.22 * scale);
    vine.rotation.set(0.28 * (v % 2 ? 1 : -1), ang, 0.18);
    g.add(vine);

    for (let k = 0; k < 7 && tIdx < 36; k++) {
      const a = 0.25 + k * 0.42;
      const rad = (0.55 + (v % 3) * 0.18) * scale;
      dummy.position.set(
        vine.position.x + Math.cos(a) * rad * Math.cos(ang),
        0.24 * scale + Math.sin(a) * rad * 0.9,
        vine.position.z + Math.cos(a) * rad * Math.sin(ang)
      );
      dummy.rotation.set(a * 1.3, ang + k, 0.85);
      dummy.updateMatrix();
      thornInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  thornInst.count = tIdx;
  thornInst.instanceMatrix.needsUpdate = true;
  g.add(thornInst);

  return g;
}

/** 构建维斯特利亚公爵墓园主碑与展开石质羽翼的哥特哀悼天使雕像 */
function buildGrandMonumentAndAngel(THREE, tracker, steleTex, marbleTex) {
  const g = new THREE.Group();
  const paleMarble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6dce6,
    map: marbleTex?.map || null,
    normalMap: marbleTex?.normalMap || null,
    roughness: 0.62,
    metalness: 0.06,
  }));
  const darkStone = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b778a, roughness: 0.84, metalness: 0.08 }));
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex,
    roughness: 0.74,
    metalness: 0.04,
  }));

  // 三级哥特祭台台阶
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(5.2 - i * 0.68, 0.24, 3.3 - i * 0.44)),
      i === 0 ? darkStone : paleMarble
    );
    step.position.y = 0.12 + i * 0.24;
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  }

  // 主碑厚重基座与哥特线脚
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.86, 1.38)), paleMarble);
  plinth.position.set(0, 1.15, -0.15);
  plinth.castShadow = true;
  g.add(plinth);

  const molding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.16, 1.56)), darkStone);
  molding.position.set(0, 1.62, -0.15);
  g.add(molding);

  // 高耸主碑身与定制碑文浮雕面板
  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 3.7, 0.68)), paleMarble);
  body.position.set(0, 3.55, -0.22);
  body.castShadow = true;
  g.add(body);

  const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.38, 3.52)), steleFaceMat);
  face.position.set(0, 3.55, 0.13);
  g.add(face);

  // 哥特尖顶山花与两侧小尖塔（Pinnacles）
  const gable = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.82, 1.48, 4)), paleMarble);
  gable.rotation.y = Math.PI * 0.25;
  gable.position.set(0, 6.12, -0.22);
  gable.castShadow = true;
  g.add(gable);

  [-1.52, 1.52].forEach((px) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 3.9, 8)), paleMarble);
    col.position.set(px, 3.6, -0.12);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 1.05, 6)), paleMarble);
    spire.position.set(px, 6.05, -0.12);
    const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 8, 8)), darkStone);
    orb.position.set(px, 6.62, -0.12);
    g.add(col, spire, orb);
  });

  // 顶部十字尖饰
  const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.92, 0.14)), paleMarble);
  crossV.position.set(0, 7.12, -0.22);
  const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.14)), paleMarble);
  crossH.position.set(0, 7.28, -0.22);
  g.add(crossV, crossH);

  // 立体哥特哀悼天使雕像（立于主碑前上方基座，垂首合十、双翼舒展）
  const angel = new THREE.Group();
  angel.position.set(0, 1.72, 0.42);
  g.add(angel);

  // 垂褶长袍与胸肩
  const robe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.56, 1.72, 12)), paleMarble);
  robe.position.y = 0.86;
  robe.castShadow = true;
  const torso = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.64, 10)), paleMarble);
  torso.position.y = 1.98;
  const hood = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 12, 10)), paleMarble);
  hood.position.set(0, 2.48, 0.04);
  hood.rotation.x = 0.28; // 哀悼垂首姿态
  const halo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.028, 8, 22)), darkStone);
  halo.position.set(0, 2.62, -0.12);
  halo.rotation.x = 0.18;
  angel.add(robe, torso, hood, halo);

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

  // 左右对称展开的 7 羽片石质哥特大羽翼
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.22, 2.18, -0.12);
    for (let f = 0; f < 7; f++) {
      const len = 1.85 - f * 0.18;
      const w = 0.24 - f * 0.018;
      const feather = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, w, 0.09)), paleMarble);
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

/** 构建雾中垂丝枯柳（低垂枝帘随风摆动） */
function buildWeepingWillow(THREE, tracker, { x, z, scale = 1.0, seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26242b, roughness: 0.92 }));
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d4f,
    roughness: 0.86,
    side: THREE.DoubleSide,
  }));

  const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18 * scale, 0.42 * scale, 4.4 * scale, 8)), barkMat);
  trunk.position.y = 2.15 * scale;
  trunk.rotation.z = (seed % 2 ? 1 : -1) * 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  const strands = [];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2 + seed;
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06 * scale, 0.13 * scale, 2.2 * scale, 6)), barkMat);
    arm.position.set(Math.cos(a) * 0.85 * scale, 4.15 * scale, Math.sin(a) * 0.85 * scale);
    arm.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
    g.add(arm);

    for (let s = 0; s < 3; s++) {
      const len = (2.1 + (s % 2) * 0.75) * scale;
      const strand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28 * scale, len)), curtainMat);
      strand.position.set(
        Math.cos(a) * (1.25 + s * 0.42) * scale,
        (3.85 - len * 0.42) * scale,
        Math.sin(a) * (1.25 + s * 0.42) * scale
      );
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
  // Pass 1 · 精制：三层景深地形、西林引水渠、拱桥、墓园地坪与远景天际线
  // ==========================================================================
  const cobbleMap = cloneTex(worldTex.wetCobble().map, 10, 4);
  const cobbleRough = cloneTex(worldTex.wetCobble().roughnessMap, 10, 4);
  const stoneWallDark = cloneTex(worldTex.stoneWall('dark'), 6, 2);
  const stoneWallPale = cloneTex(worldTex.stoneWall('porcelain'), 3, 2);
  const courtyardMap = cloneTex(texLib?.courtyardStone?.map, 8, 3);
  const courtyardNorm = cloneTex(texLib?.courtyardStone?.normalMap, 8, 3);

  const wetGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262e39,
    map: courtyardMap || cobbleMap,
    normalMap: courtyardNorm || null,
    roughness: 0.88,
    metalness: 0.05,
  }));
  const pathStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627086,
    map: cobbleMap,
    roughnessMap: cobbleRough,
    roughness: 0.66,
    metalness: 0.08,
  }));
  const canalWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b586d,
    map: stoneWallDark,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141822,
    roughness: 0.38,
    metalness: 0.86,
  }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    map: stoneWallPale,
    roughness: 0.78,
    metalness: 0.06,
  }));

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

  // 西林引水渠：厚重条石渠壁、压顶石、扶壁垛与上游拱券涵洞
  [-11.35, -4.65].forEach((wx) => {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.55, 34)), canalWallMat);
    wall.position.set(wx, -0.58, -4.0);
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.18, 34)), weatheredStoneMat);
    coping.position.set(wx, 0.24, -4.0);
    group.add(wall, coping);

    for (let z = -14; z <= 6; z += 3.2) {
      if (Math.abs(z - 0.2) < 2.2) continue;
      const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.72, 0.52)), weatheredStoneMat);
      buttress.position.set(wx + (wx < -8 ? 0.32 : -0.32), 0.16, z);
      group.add(buttress);
    }
  });

  // 上游引水涵洞（水渠来水处）
  const culvertGroup = new THREE.Group();
  culvertGroup.position.set(-8.0, 0, -12.6);
  const culvertWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 4.4, 1.8)), canalWallMat);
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

  // 跨渠青石拱桥（H.createArchedBridge + 雕花桥头石球墩与桥侧拱券）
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
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 1.12, 0.48)), weatheredStoneMat);
    pier.position.set(px, 0.56, pz);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 10, 10)), weatheredStoneMat);
    finial.position.set(px, 1.24, pz);
    group.add(pier, finial);
  });

  // ==========================================================================
  // Pass 2 · 再精细化：3 处专属出口实体地标、哥特围栏、主碑天使、群碑、枯柳与寒鸦
  // ==========================================================================

  // 出口 1 实体（town · 左侧利维莫尔镇碎石林道旧石柱界碑 + 暖黄冷雾石灯）
  const townGate = new THREE.Group();
  townGate.position.set(-19.1, 0, -1.35);
  const boundTex = createBoundaryMarkerTexture(THREE, tracker);
  const boundPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 2.55, 0.78)), weatheredStoneMat);
  boundPillar.position.y = 1.28;
  boundPillar.castShadow = true;
  const boundFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.76, 1.55)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: boundTex, roughness: 0.78 }))
  );
  boundFace.position.set(0, 1.38, 0.4);
  const boundCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 0.48, 4)), weatheredStoneMat);
  boundCap.rotation.y = Math.PI * 0.25;
  boundCap.position.y = 2.78;
  const townArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), ironMat);
  townArm.position.set(0.58, 2.38, 0);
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
  townGate.add(boundPillar, boundFace, boundCap, townArm, townLanternGlass, townLanternCap, townLight, townHalo);
  group.add(townGate);

  // 出口 2 实体（manor_escape_night · 中景后方松林夹道与铁艺小边门）
  const sideGate = new THREE.Group();
  sideGate.position.set(-0.6, 0, -2.95);
  [-1.35, 1.35].forEach((px) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 3.2, 0.56)), canalWallMat);
    col.position.set(px, 1.6, 0);
    col.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.18, 0.72)), weatheredStoneMat);
    cap.position.set(px, 3.28, 0);
    const urn = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.44, 6)), weatheredStoneMat);
    urn.position.set(px, 3.58, 0);
    sideGate.add(col, cap, urn);
  });
  const sideArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.075, 8, 24, Math.PI)), ironMat);
  sideArch.position.set(0, 3.18, 0);
  sideGate.add(sideArch);

  // 两扇微敞的黑铁小门扉（向右后与左后半开，引导视线通往雪松后径）
  [-1, 1].forEach((dir) => {
    const leaf = new THREE.Group();
    leaf.position.set(dir * 1.05, 0, 0);
    leaf.rotation.y = dir * 0.72;
    const hingeStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.42, 0.06)), ironMat);
    hingeStile.position.set(-dir * 0.04, 1.38, 0);
    const latchStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.42, 0.06)), ironMat);
    latchStile.position.set(-dir * 0.94, 1.38, 0);
    const doorRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 6, 12)), ironMat);
    doorRing.position.set(-dir * 0.84, 1.24, 0.05);
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.07, 0.07)), ironMat);
    topBar.position.set(-dir * 0.48, 2.38, 0);
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.07, 0.07)), ironMat);
    botBar.position.set(-dir * 0.48, 0.35, 0);
    leaf.add(hingeStile, latchStile, doorRing, topBar, botBar);
    for (let k = 0; k < 5; k++) {
      const bx = -dir * (0.1 + k * 0.2);
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 2.35, 6)), ironMat);
      rod.position.set(bx, 1.38, 0);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.18, 4)), ironMat);
      tip.position.set(bx, 2.62, 0);
      leaf.add(rod, tip);
    }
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

  // 出口 3 实体（road · 右侧雾锁石拱牌门，汇入北境官道）
  const roadGate = new THREE.Group();
  roadGate.position.set(19.25, 0, 0.4);
  roadGate.rotation.y = Math.PI * 0.5;
  const ivyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1c342b, roughness: 0.9, side: THREE.DoubleSide }));
  [-1.95, 1.95].forEach((px) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 4.1, 0.96)), canalWallMat);
    pier.position.set(px, 2.05, 0);
    pier.castShadow = true;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.24, 1.14)), weatheredStoneMat);
    cornice.position.set(px, 4.18, 0);
    const ivy = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 2.35)), ivyMat);
    ivy.position.set(px * 0.84, 3.0, 0.5);
    ivy.rotation.z = px > 0 ? -0.08 : 0.08;
    roadGate.add(pier, cornice, ivy);
  });
  const roadArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.34, 10, 24, Math.PI)), weatheredStoneMat);
  roadArch.position.set(0, 3.85, 0);
  const roadLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 0.46, 0.82)), canalWallMat);
  roadLintel.position.set(0, 5.75, 0);
  const roadCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.36, 0)), weatheredStoneMat);
  roadCrest.position.set(0, 6.26, 0.1);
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

  // 前景低矮青苔石坎与碎石框景（z > 3.5，高度 < 0.45 增强前景层次且不遮挡视线）
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c3e3b, roughness: 0.92, flatShading: true }));
  [
    [-16.2, 3.85, 0.92], [-12.1, 4.1, 0.78], [-3.8, 4.05, 0.84],
    [0.8, 4.2, 0.72], [8.8, 4.35, 0.88], [16.6, 4.15, 0.82],
  ].forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.42 * rs, 0)), mossRockMat);
    rock.position.set(rx, 0.16 * rs, rz);
    rock.scale.set(1.5, 0.58, 1.05);
    rock.rotation.y = i * 1.1;
    group.add(rock);
  });

  // 案发现场细节：带刺暗绿黑紫荆棘丛（5 簇）与倾倒车夫旧铜提灯
  [
    { x: -13.6, z: -1.45, scale: 1.25, seed: 1 },
    { x: -15.4, z: -2.25, scale: 1.12, seed: 2 },
    { x: -12.4, z: -2.65, scale: 0.95, seed: 3 },
    { x: -16.8, z: -1.1, scale: 0.92, seed: 4 },
    { x: -14.8, z: 2.85, scale: 0.85, seed: 5 },
  ].forEach((b) => group.add(buildThornyBramblePatch(THREE, tracker, b)));

  const droppedLantern = new THREE.Group();
  droppedLantern.position.set(-12.8, 0.14, -0.45);
  droppedLantern.rotation.set(0.25, 0.7, 1.38);
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.48, metalness: 0.75 }));
  const dlBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 6)), copperMat);
  const dlCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.12, 6)), copperMat);
  dlCap.position.y = 0.2;
  droppedLantern.add(dlBody, dlCap);
  group.add(droppedLantern);

  // 右半区 · 公爵墓园墨黑铁艺矛尖围栏（InstancedMesh 精密锻铁栏杆 + 雕花石柱）
  const fenceBaseMat = canalWallMat;
  const spearBarGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 1.95, 5));
  const spearTipGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 4));
  const barPositions = [];

  // 后排围栏（z = -3.35，x: 1.6..18.4）与墓园西侧分界围栏（x = 1.6，分段留出口）
  const addFenceSegment = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const rotY = Math.atan2(x1 - x0, z1 - z0);
    const baseWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.48, len)), fenceBaseMat);
    baseWall.position.set(cx, 0.24, cz);
    baseWall.rotation.y = rotY;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.07, len)), ironMat);
    topRail.position.set(cx, 2.08, cz);
    topRail.rotation.y = rotY;
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.06, len)), ironMat);
    midRail.position.set(cx, 0.92, cz);
    midRail.rotation.y = rotY;
    group.add(baseWall, topRail, midRail);

    const steps = Math.max(2, Math.floor(len / 0.28));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      barPositions.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
    // 铁艺卷纹装饰环
    const ringCount = Math.max(1, Math.floor(len / 1.1));
    for (let r = 0; r < ringCount; r++) {
      const t = (r + 0.5) / ringCount;
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.022, 6, 12)), ironMat);
      scroll.position.set(x0 + (x1 - x0) * t, 1.92, z0 + (z1 - z0) * t);
      scroll.rotation.y = rotY + Math.PI * 0.5;
      group.add(scroll);
    }
  };

  // 后围栏分 4 跨，中间在主碑正前留出视野豁口并由石柱收边
  addFenceSegment(1.6, -3.35, 6.2, -3.35);
  addFenceSegment(13.4, -3.35, 18.6, -3.35);
  addFenceSegment(1.6, -3.35, 1.6, -1.35);
  addFenceSegment(1.6, 2.35, 1.6, 3.85);
  addFenceSegment(1.6, 3.85, 7.6, 3.85);
  addFenceSegment(11.8, 3.85, 18.6, 3.85);

  const barInst = new THREE.InstancedMesh(spearBarGeo, ironMat, barPositions.length);
  const tipInst = new THREE.InstancedMesh(spearTipGeo, ironMat, barPositions.length);
  const dummyObj = new THREE.Object3D();
  barPositions.forEach(([bx, bz], i) => {
    dummyObj.position.set(bx, 1.35, bz);
    dummyObj.rotation.set(0, 0, 0);
    dummyObj.updateMatrix();
    barInst.setMatrixAt(i, dummyObj.matrix);
    dummyObj.position.set(bx, 2.42, bz);
    dummyObj.updateMatrix();
    tipInst.setMatrixAt(i, dummyObj.matrix);
  });
  barInst.instanceMatrix.needsUpdate = true;
  tipInst.instanceMatrix.needsUpdate = true;
  group.add(barInst, tipInst);

  // 墓园雕花石柱（含中央敞开大门双柱）
  const pillarCoords = [
    [1.6, -3.35], [6.2, -3.35], [13.4, -3.35], [18.6, -3.35],
    [1.6, -1.35], [1.6, 2.35], [7.6, 3.85], [11.8, 3.85],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 2.75, 0.58)), weatheredStoneMat);
    p.position.set(px, 1.38, pz);
    p.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.16, 0.74)), canalWallMat);
    cap.position.set(px, 2.82, pz);
    const pyr = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.38, 0.42, 4)), weatheredStoneMat);
    pyr.rotation.y = Math.PI * 0.25;
    pyr.position.set(px, 3.1, pz);
    group.add(p, cap, pyr);
  });

  // 墓园西入口半敞雕花铁艺门扇（向内敞开不阻拦通行）
  [-1.25, 2.25].forEach((mz, idx) => {
    const gateLeaf = new THREE.Group();
    gateLeaf.position.set(1.6, 0, mz);
    gateLeaf.rotation.y = idx === 0 ? -0.95 : 0.85;
    for (let k = 0; k < 5; k++) {
      const zOff = (idx === 0 ? 1 : -1) * (0.18 + k * 0.26);
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 2.15, 6)), ironMat);
      rod.position.set(0, 1.2, zOff);
      const spear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.2, 4)), ironMat);
      spear.position.set(0, 2.36, zOff);
      gateLeaf.add(rod, spear);
    }
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.08, 1.32)), ironMat);
    bar.position.set(0, 1.95, idx === 0 ? 0.68 : -0.68);
    gateLeaf.add(bar);
    group.add(gateLeaf);
  });

  // 墓园中心主碑与立体哥特哀悼天使雕像（x: 9.8, z: -4.2）
  const mainSteleTex = createMainSteleTexture(THREE, tracker);
  const monument = buildGrandMonumentAndAngel(THREE, tracker, mainSteleTex, texLib?.marble);
  monument.group.position.set(9.8, 0, -4.2);
  group.add(monument.group);

  // 错落林立的 12 座风化古墓碑、十字架碑与石棺台座
  const tombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb8c3d4, roughness: 0.84 }));
  const oldTombMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7b8799, roughness: 0.9 }));
  const tombSpecs = [
    { x: 4.1, z: -4.8, type: 'arch', h: 1.85, tilt: 0.06 },
    { x: 5.8, z: -6.4, type: 'cross', h: 2.35, tilt: -0.04 },
    { x: 7.1, z: -4.5, type: 'sarcophagus', h: 1.05, tilt: 0 },
    { x: 3.4, z: -7.5, type: 'obelisk', h: 2.8, tilt: 0.03 },
    { x: 12.6, z: -4.9, type: 'cross', h: 2.1, tilt: 0.07 },
    { x: 14.9, z: -6.8, type: 'arch', h: 1.95, tilt: -0.05 },
    { x: 16.5, z: -4.6, type: 'obelisk', h: 2.55, tilt: 0.02 },
    { x: 11.4, z: -7.8, type: 'sarcophagus', h: 1.12, tilt: 0 },
    { x: 8.2, z: -8.2, type: 'arch', h: 1.75, tilt: -0.08 },
    { x: 17.2, z: -7.6, type: 'cross', h: 2.25, tilt: 0.05 },
    { x: 4.9, z: -2.95, type: 'arch', h: 1.48, tilt: -0.06 },
    { x: 13.8, z: -2.45, type: 'shrine', h: 1.92, tilt: 0.02 }, // 献花互动专属风化老石碑
  ];
  tombSpecs.forEach((t, idx) => {
    const tg = new THREE.Group();
    tg.position.set(t.x, 0, t.z);
    tg.rotation.z = t.tilt;
    const mat = idx % 2 === 0 ? tombStoneMat : oldTombMat;
    if (t.type === 'cross') {
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.34, 0.62)), mat);
      base.position.y = 0.17;
      const stem = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, t.h, 0.24)), mat);
      stem.position.y = t.h * 0.5 + 0.25;
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.05, 0.24, 0.22)), mat);
      arm.position.y = t.h * 0.72 + 0.25;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 6, 16)), mat);
      ring.position.y = t.h * 0.72 + 0.25;
      tg.add(base, stem, arm, ring);
    } else if (t.type === 'obelisk') {
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.45, 0.88)), mat);
      base.position.y = 0.22;
      const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.36, t.h, 4)), mat);
      shaft.rotation.y = Math.PI * 0.25;
      shaft.position.y = 0.45 + t.h * 0.5;
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.38, 4)), mat);
      tip.rotation.y = Math.PI * 0.25;
      tip.position.y = 0.45 + t.h + 0.19;
      tg.add(base, shaft, tip);
    } else if (t.type === 'sarcophagus') {
      const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, t.h * 0.72, 1.05)), mat);
      box.position.y = t.h * 0.36;
      const lid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.24, 1.18)), tombStoneMat);
      lid.position.y = t.h * 0.82;
      tg.add(box, lid);
    } else {
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.3, 0.56)), mat);
      base.position.y = 0.15;
      const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, t.h, 0.28)), mat);
      slab.position.y = 0.3 + t.h * 0.5;
      const crown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12, 1, false, 0, Math.PI)), mat);
      crown.rotation.z = Math.PI * 0.5;
      crown.rotation.y = Math.PI * 0.5;
      crown.position.y = 0.3 + t.h;
      tg.add(base, slab, crown);
      if (t.type === 'shrine') {
        const altar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.18, 0.78)), tombStoneMat);
        altar.position.set(0, 0.09, 0.62);
        tg.add(altar);
      }
    }
    group.add(tg);
  });

  // 枯柳、深色红蓝枫与雪松林（中景与远景多层次）
  const trees = [];
  const willows = [];
  [
    { x: 6.4, z: -8.6, scale: 1.18, seed: 2 },
    { x: 15.6, z: -8.9, scale: 1.24, seed: 5 },
    { x: 2.3, z: -6.2, scale: 0.96, seed: 8 },
  ].forEach((w) => {
    const wil = buildWeepingWillow(THREE, tracker, w);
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
    { style: 'mapleRed', x: 18.2, z: -6.5, scale: 1.1, seed: 7 },
    { style: 'mapleBlue', x: 12.1, z: -10.8, scale: 1.3, seed: 8 },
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

  // 6 只栖息于铁门柱、枯柳与碑顶的 3D 寒鸦
  const crows = [
    { perchX: 1.6, perchY: 3.28, perchZ: -1.35, phase: 0 },
    { perchX: 6.2, perchY: 3.28, perchZ: -3.35, phase: 1 },
    { perchX: 13.4, perchY: 3.28, perchZ: -3.35, phase: 2 },
    { perchX: 5.8, perchY: 2.68, perchZ: -6.4, phase: 3 },
    { perchX: 12.6, perchY: 2.42, perchZ: -4.9, phase: 4 },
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

  // 远景天际线：暗青雾山轮廓与公爵府远塔剪影
  const ridgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x152036, roughness: 0.96 }));
  for (let i = 0; i < 9; i++) {
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(8.5 + (i % 3) * 3.8, 12 + (i % 4) * 4.5, 5)), ridgeMat);
    peak.position.set(-34 + i * 9.2, 4.2, -32 - (i % 2) * 7);
    group.add(peak);
  }
  const distantSpire = new THREE.Group();
  distantSpire.position.set(-2.5, 0, -29);
  const towerBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 12.5, 2.4)), ridgeMat);
  towerBody.position.y = 6.2;
  const towerRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.6, 5.8, 4)), ridgeMat);
  towerRoof.rotation.y = Math.PI * 0.25;
  towerRoof.position.y = 15.2;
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
  [[-0.12, 0.24, -0.05], [0, 0.28, -0.08], [0.13, 0.23, -0.03], [-0.06, 0.2, 0.04], [0.08, 0.21, 0.03]].forEach(([fx, fy, fz], i) => {
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5)), stemMat);
    stem.position.set(fx * 0.7, fy - 0.1, fz);
    const bloom = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(i < 3 ? 0.085 : 0.062, 1)), whiteRoseMat);
    bloom.position.set(fx, fy, fz);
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

    // 3. 植被、枯柳垂丝与石灯笼联动昼夜天气
    for (const tr of trees) tr.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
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
})(window);
