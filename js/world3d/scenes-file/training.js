(function(global){
'use strict';
/**
 * scenes/training.js
 * 场景 2：公爵府 · 砂地练武场（Vesteria Manor Sand Training Ground）
 *
 * 五阶段打磨记录：
 * - Pass 1 精制：搭建三层景深空间（近景条石与碎石苔带 / 中景白沙演武场、靶场、兵器架、测力墩、长椅与三处精确实体出口 / 远景红蓝枫林与公爵府高塔剪影）
 * - Pass 2 再精细化：雕琢雪瓷矮墙线脚与铁艺卷纹、包铁木桩与稻草人护肩、长椅磨刀石与擦剑布、墙角铁艺火盆与路灯昼夜雨雾联动
 * - Pass 3 高质量化：定制 4 套高清程序化 CanvasTexture（耙沙法阵地面、蓝银雪花剑徽军旗、雷纳德剑术手札、靶心木牌）、3 套 GLSL ShaderMaterial（迎风猎猎军旗、凝神晶碑呼吸符文光柱、弯月风压剑气）与 70 枚 InstancedMesh 红枫旋涡
 * - Pass 4 创意化：实现 4 项高完成度微交互（含「魔力冰靶试炼机关」连击与十连三靶齐发彩蛋、「木剑架拔剑挥斩·风压落叶」剑气沙浪枫涡奇观、「水冰测力石墩」三阶点亮、「雷纳德剑术手札」翻页回忆）与贝阿特丽丝 NPC 彩蛋
 * - Pass 5 检查：完整语法、出口/交互可达性、共享贴图零污染与资源回收自检
 */

const SCENE_META = {
  id: 'training',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.6, maxZ: 3.0 },
  camera: { height: 5.0, dist: 14.8, fov: 36, lookY: 2.2, minX: -13.0, maxX: 13.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔力冰靶试炼机关', '木剑架拔剑挥斩·风压落叶'],
};

/* ============================================================================
 * 场景专属程序化 CanvasTexture 工具集（均由场景 tracker 独占管理与回收）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 1. 定制细白演武沙地贴图（细腻耙沙纹 + 演武双圆阵边界 + 霜蓝法阵刻痕 + 沙砾颗粒） */
function createSandArenaTexture(THREE, tracker) {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeRng(202605);

  // 细白演武沙渐变基底
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.56);
  bg.addColorStop(0, '#f2ede3');
  bg.addColorStop(0.55, '#e7dfd2');
  bg.addColorStop(1, '#d8cebc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 细腻耙沙横纹与微弧肌理
  ctx.strokeStyle = 'rgba(165, 150, 128, 0.22)';
  ctx.lineWidth = 1.6;
  for (let y = 10; y < h; y += 9) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const wy = y + Math.sin(x * 0.018 + y * 0.07) * 2.2;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // 细沙砾颗粒与浅色石屑
  for (let i = 0; i < 4200; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const r = 0.7 + rng() * 1.9;
    ctx.fillStyle = rng() > 0.48
      ? `rgba(255, 252, 245, ${0.14 + rng() * 0.22})`
      : `rgba(142, 126, 105, ${0.10 + rng() * 0.18})`;
    ctx.fillRect(px, py, r, r);
  }

  // 外围长方形白灰演武边线
  ctx.strokeStyle = 'rgba(223, 231, 242, 0.78)';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 34, w - 84, h - 68);
  ctx.strokeStyle = 'rgba(95, 212, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 44, w - 104, h - 88);

  // 中央大型演武双圆阵与四向步法刻度
  const cx = w * 0.5;
  const cy = h * 0.52;
  const drawCircle = (rad, color, lw, dash = []) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawCircle(178, 'rgba(130, 152, 185, 0.36)', 4);
  drawCircle(164, 'rgba(95, 212, 255, 0.30)', 2, [14, 10]);
  drawCircle(104, 'rgba(186, 168, 138, 0.42)', 2.5);
  drawCircle(46, 'rgba(95, 212, 255, 0.38)', 2);

  // 演武阵内六芒冰霜魔法阵刻痕
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(95, 212, 255, 0.26)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + (k * Math.PI) / 3 - Math.PI * 0.5;
      const vx = Math.cos(a) * 152;
      const vy = Math.sin(a) * 152;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
  }
  // 12 方位步法短刻度线
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 165, Math.sin(a) * 165);
    ctx.lineTo(Math.cos(a) * 178, Math.sin(a) * 178);
    ctx.stroke();
  }
  ctx.restore();

  // 左右两侧演武练步弧痕与沙地踏印
  ctx.strokeStyle = 'rgba(155, 138, 114, 0.24)';
  ctx.lineWidth = 3;
  [210, 814].forEach((ox) => {
    ctx.beginPath();
    ctx.arc(ox, cy, 82, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, cy, 62, Math.PI - 0.65, Math.PI + 0.65);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 维斯特利亚家族蓝银雪花剑徽军旗贴图 */
function createBannerTexture(THREE, tracker) {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 皇家深蓝到维斯特利亚冰蓝垂直织锦渐变
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#103b9c');
  grad.addColorStop(0.45, '#1658eb');
  grad.addColorStop(0.85, '#1d4ed8');
  grad.addColorStop(1, '#0f2c75');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 微妙织物细斜纹
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  for (let y = -w; y < h + w; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.45);
    ctx.stroke();
  }

  // 银白与淡金双道边饰
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 34);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 58);

  // 顶部三棱银冠饰带
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(18, 18, w - 36, 18);

  // 中央雪花与交叉长剑纹章
  const cx = w * 0.5;
  const cy = h * 0.44;
  ctx.save();
  ctx.translate(cx, cy);

  // 银色外盾环
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5fd4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();

  // 交叉双剑
  [-0.58, 0.58].forEach((ang) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.lineTo(7, -64);
    ctx.lineTo(5, 42);
    ctx.lineTo(-5, 42);
    ctx.lineTo(-7, -64);
    ctx.closePath();
    ctx.fill();
    // 剑格与剑柄
    ctx.fillStyle = '#e8c776';
    ctx.fillRect(-20, 40, 40, 7);
    ctx.fillRect(-4, 47, 8, 24);
    ctx.beginPath();
    ctx.arc(0, 75, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 中心六瓣霜晶雪花
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 4.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
    ctx.stroke();
    const bx = Math.cos(a) * 30;
    const by = Math.sin(a) * 30;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a + 0.65) * 14, by + Math.sin(a + 0.65) * 14);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - 0.65) * 14, by + Math.sin(a - 0.65) * 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 底部银线菱形垂坠装饰
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const dx = 64 + i * 64;
    const dy = h - 76;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 18);
    ctx.lineTo(dx + 14, dy);
    ctx.lineTo(dx, dy + 18);
    ctx.lineTo(dx - 14, dy);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 雷纳德叔叔留下的摊开羊皮剑术手札贴图 */
function createSwordNotesTexture(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 羊皮纸底色与中缝折影
  const paper = ctx.createLinearGradient(0, 0, w, 0);
  paper.addColorStop(0, '#ebd8b2');
  paper.addColorStop(0.47, '#f5e7c8');
  paper.addColorStop(0.5, '#bda174');
  paper.addColorStop(0.53, '#f4e5c4');
  paper.addColorStop(1, '#e6d0a6');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#8b6a42';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 左页：剑招弧线与步法方位示意
  ctx.strokeStyle = '#3e2b1d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(124, 128, 66, -2.3, 0.85);
  ctx.stroke();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(74, 178);
  ctx.quadraticCurveTo(132, 92, 198, 72);
  ctx.stroke();
  // 步法圆点
  ctx.fillStyle = '#991b1b';
  [[92, 186], [134, 152], [176, 126]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 右页：手写墨迹行与红墨批注圈
  ctx.fillStyle = '#3a271a';
  for (let r = 0; r < 9; r++) {
    const ry = 36 + r * 20;
    const len = r % 3 === 2 ? 128 : 176 - (r % 2) * 18;
    ctx.fillRect(286, ry, len, 3.2);
  }
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(358, 98, 44, 14, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  // 雷纳德落款印章
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(422, 188, 34, 34);
  ctx.beginPath();
  ctx.moveTo(428, 216);
  ctx.lineTo(450, 194);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 包铁木桩靶心圆牌贴图 */
function createTargetDiscTexture(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c8ab84';
  ctx.fillRect(0, 0, sz, sz);
  const rings = [
    [120, '#3e2b1d'],
    [106, '#e2e8f0'],
    [82, '#1e40af'],
    [56, '#f8fafc'],
    [30, '#dc2626'],
    [11, '#fde68a'],
  ];
  rings.forEach(([r, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
  // 真实木靶砍痕
  ctx.strokeStyle = 'rgba(42, 24, 12, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 86); ctx.lineTo(154, 134);
  ctx.moveTo(148, 72); ctx.lineTo(108, 166);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 场景定制 GLSL ShaderMaterial 构建器（3 套高规格自定义着色器）
 * ============================================================================ */

/** GLSL 1：迎风猎猎作响的维斯特利亚蓝银旗帜（顶点波浪 + 随风速实时摆动） */
function createWindFlagMaterial(THREE, tracker, bannerTex, phaseOffset = 0) {
  return tracker.mat(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: bannerTex },
      uTime: { value: 0 },
      uWind: { value: 0.35 },
      uPhase: { value: phaseOffset },
      uLightTint: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      uniform float uPhase;
      varying vec2 vUv;
      varying float vShade;
      void main() {
        vUv = uv;
        vec3 p = position;
        // 顶部挂杆固定，越靠旗尾(uv.y 越小)摆动与涟漪越剧烈
        float droop = clamp(1.0 - uv.y, 0.0, 1.0);
        float amp = (0.06 + uWind * 0.24) * pow(droop, 1.35);
        float speed = 3.2 + uWind * 5.8;
        float w1 = sin(uv.y * 7.5 - uTime * speed + uPhase);
        float w2 = cos(uv.x * 5.2 + uv.y * 4.4 - uTime * (speed * 1.25) + uPhase * 1.7) * 0.45;
        p.z += (w1 + w2) * amp;
        p.x += (0.08 + uWind * 0.26) * droop * droop + sin(uTime * 2.2 + uPhase) * 0.04 * droop;
        vShade = 0.88 + (w1 * 0.14 + w2 * 0.08);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uLightTint;
      varying vec2 vUv;
      varying float vShade;
      void main() {
        // 旗尾双燕尾剪裁
        float tailCut = 0.14 * (1.0 - abs(vUv.x - 0.5) * 2.0);
        if (vUv.y < tailCut) discard;
        vec4 tex = texture2D(uMap, vUv);
        vec3 col = tex.rgb * vShade * uLightTint;
        gl_FragColor = vec4(col, tex.a);
      }
    `,
  }));
}

/** GLSL 2：右侧「演武凝神晶碑」呼吸符文光柱（旋转符文带 + Fresnel 柔边 + 靠近感应） */
function createMonolithBeamMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform float uProximity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 V = normalize(vViewPos);
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), V)), 1.45);
        float core = pow(abs(dot(normalize(vNormalV), V)), 1.2);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float helixA = smoothstep(0.76, 0.96, sin(vUv.x * 18.8495 + vUv.y * 16.0 - uTime * (2.6 + uProximity * 2.2)));
        float helixB = smoothstep(0.82, 0.98, sin(vUv.x * 12.5663 - vUv.y * 22.0 + uTime * 2.0));
        float pulse = 0.72 + 0.28 * sin(uTime * (2.2 + uProximity * 2.5) - vUv.y * 6.0);
        float energy = (core * 0.36 + rim * 0.55 + helixA * 0.65 + helixB * 0.45) * vFade * pulse;
        float boost = 0.48 + uProximity * 0.58;
        vec3 col = mix(uColorA, uColorB, clamp(helixA * 0.7 + rim * 0.4, 0.0, 1.0));
        gl_FragColor = vec4(col * (1.0 + uProximity * 0.45), clamp(energy * boost, 0.0, 0.92));
      }
    `,
  }));
}

/** GLSL 3：拔剑挥斩「弯月风压剑气光弧」着色器 */
function createSwordSlashMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 1.0 },
      uTime: { value: 0.0 },
      uEdgeColor: { value: new THREE.Color(0xf0f9ff) },
      uWindColor: { value: new THREE.Color(0x5fd4ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uEdgeColor;
      uniform vec3 uWindColor;
      varying vec2 vUv;
      void main() {
        // 弯月形状遮罩：外缘锋利、内缘渐柔、两端尖削
        float radial = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.48, vUv.y);
        float tipFade = sin(vUv.x * 3.14159265);
        float streaks = 0.72 + 0.28 * sin(vUv.x * 28.0 - uTime * 18.0) * sin(vUv.y * 16.0);
        float sweep = smoothstep(uProgress - 0.55, uProgress + 0.08, vUv.x + 0.35);
        float fadeOut = 1.0 - smoothstep(0.55, 1.0, uProgress);
        float alpha = radial * pow(max(tipFade, 0.0), 0.7) * streaks * sweep * fadeOut;
        vec3 col = mix(uWindColor, uEdgeColor, smoothstep(0.35, 0.92, vUv.y));
        gl_FragColor = vec4(col * 1.45, clamp(alpha * 1.25, 0.0, 0.96));
      }
    `,
  }));
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { H, worldTex, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 共享通用材质（全由 tracker 托管回收）
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfe7f2,
    map: worldTex.stoneWall('porcelain'),
    roughness: 0.68,
    metalness: 0.06,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    roughness: 0.52,
    metalness: 0.1,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5a3b25,
    map: worldTex.woodPlanks('dark').map,
    roughness: 0.76,
    metalness: 0.05,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b623f,
    map: worldTex.woodPlanks('warm').map,
    roughness: 0.72,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f2733,
    roughness: 0.38,
    metalness: 0.86,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.45,
    metalness: 0.18,
  }));
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a4069,
    map: worldTex.slateRoof('#243b67'),
    roughness: 0.62,
    metalness: 0.14,
  }));

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 地面三层铺装：细白演武沙地 + 雪瓷条石地边 + 外围草坡青苔碎石带
   * -------------------------------------------------------------------------- */
  const sandTex = createSandArenaTexture(THREE, tracker);
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sandTex,
    color: 0xf7f2e8,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const sandGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 10.6)), sandMat);
  sandGround.rotation.x = -Math.PI * 0.5;
  sandGround.position.set(0, 0, -0.4);
  sandGround.receiveShadow = true;
  group.add(sandGround);

  // 外围大草地基座（承载远景红蓝枫林与公爵府主堡）
  const lawnMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35583a,
    roughness: 0.92,
  }));
  const outerGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(130, 88)), lawnMat);
  outerGround.rotation.x = -Math.PI * 0.5;
  outerGround.position.set(0, -0.05, -16);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 演武场四边雪瓷条石地边 + 青苔碎石带
  const curbFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(40.8, 0.16, 0.52)), porcelainTrimMat);
  curbFront.position.set(0, 0.06, 4.95);
  curbFront.receiveShadow = true;
  const curbBack = curbFront.clone();
  curbBack.position.set(0, 0.08, -5.65);
  group.add(curbFront, curbBack);

  const gravelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b897c,
    map: worldTex.wetCobble().map,
    roughness: 0.88,
  }));
  const mossStripFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(44, 2.2)), gravelMat);
  mossStripFront.rotation.x = -Math.PI * 0.5;
  mossStripFront.position.set(0, -0.01, 6.2);
  const mossStripBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 2.6)), gravelMat);
  mossStripBack.rotation.x = -Math.PI * 0.5;
  mossStripBack.position.set(0, -0.01, -6.9);
  group.add(mossStripFront, mossStripBack);

  // 近景两侧低矮演武木桩与垂坠护绳（增强前景景深框架）
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa68a64, roughness: 0.92 }));
  const frontPostXs = [-13.5, -9.2, -4.8, 4.8, 9.2, 13.5];
  frontPostXs.forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.72, 8)), darkWalnutMat);
    post.position.set(px, 0.36, 4.65);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 8)), ironMat);
    cap.position.set(px, 0.72, 4.65);
    group.add(post, cap);
  });
  // 左右两侧木桩间自然垂坠的弧形麻绳（中间留出开阔视觉入口）
  [[-13.5, -9.2], [-9.2, -4.8], [4.8, 9.2], [9.2, 13.5]].forEach(([x0, x1]) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, 0.58, 4.65),
      new THREE.Vector3((x0 + x1) * 0.5, 0.34, 4.68),
      new THREE.Vector3(x1, 0.58, 4.65)
    );
    const rope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.026, 6, false)), ropeMat);
    group.add(rope);
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 雪瓷雕花矮墙、方柱与铁艺卷纹护栏
   * -------------------------------------------------------------------------- */
  const wallGroup = new THREE.Group();
  const backWallBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 1.35, 0.48)), porcelainMat);
  backWallBase.position.set(0, 0.675, -5.55);
  backWallBase.castShadow = true;
  backWallBase.receiveShadow = true;
  const backWallCoping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.2, 0.16, 0.64)), porcelainTrimMat);
  backWallCoping.position.set(0, 1.42, -5.55);
  wallGroup.add(backWallBase, backWallCoping);

  // 后墙方柱 + 石球顶饰 + 铁艺栏栅段
  const pillarXs = [-18.2, -13.2, -8.2, -3.2, 1.8, 6.8, 11.8, 16.8];
  const pillarBodyGeo = tracker.geo(new THREE.BoxGeometry(0.68, 1.92, 0.68));
  const pillarCapGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.16, 0.84));
  const finialGeo = tracker.geo(new THREE.SphereGeometry(0.18, 12, 10));
  const fenceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6));

  pillarXs.forEach((px, idx) => {
    const pBody = new THREE.Mesh(pillarBodyGeo, porcelainMat);
    pBody.position.set(px, 0.96, -5.55);
    pBody.castShadow = true;
    const pCap = new THREE.Mesh(pillarCapGeo, porcelainTrimMat);
    pCap.position.set(px, 1.98, -5.55);
    const fin = new THREE.Mesh(finialGeo, porcelainTrimMat);
    fin.position.set(px, 2.22, -5.55);
    wallGroup.add(pBody, pCap, fin);

    // 柱间铁艺护栏（高质感卷纹细铁栏）
    if (idx < pillarXs.length - 1) {
      const nextX = pillarXs[idx + 1];
      const midX = (px + nextX) * 0.5;
      const span = nextX - px - 0.7;
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.05, 0.05)), ironMat);
      topRail.position.set(midX, 2.15, -5.55);
      wallGroup.add(topRail);
      for (let b = -3; b <= 3; b++) {
        const bar = new THREE.Mesh(fenceBarGeo, ironMat);
        bar.position.set(midX + b * (span / 7.5), 1.8, -5.55);
        wallGroup.add(bar);
      }
      // 中央铁艺菱形花纹饰件
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 6, 12)), ironMat);
      scroll.position.set(midX, 1.82, -5.55);
      wallGroup.add(scroll);
    }
  });
  group.add(wallGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 三处权威出口实体建筑/地标 + buildPortalsFromMeta 精准衔接
   * -------------------------------------------------------------------------- */
  const portalOverrides = {
    hallway: { x: -16.8, z: -1.4, spawnX: -14.8, spawnZ: -0.6, color: 0x93c5fd },
    garden: { x: -16.6, z: 1.4, spawnX: -14.6, spawnZ: 1.2, color: 0xf472b6 },
    dream_duel_arena: { x: 16.4, z: 0.0, spawnX: 14.2, spawnZ: 0.4, color: 0x7dd3fc },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );

  // [出口实体 1] 左侧雪瓷拱门连廊入口（hallway，位于 x: -18.2, z: -1.4，带铁艺挂灯与遮雨石檐）
  const hallwayGate = new THREE.Group();
  hallwayGate.position.set(-18.2, 0, -1.4);
  hallwayGate.rotation.y = Math.PI * 0.5;
  const hgColGeo = tracker.geo(new THREE.BoxGeometry(0.56, 3.8, 0.82));
  [-1.25, 1.25].forEach((ox) => {
    const col = new THREE.Mesh(hgColGeo, porcelainMat);
    col.position.set(ox, 1.9, 0);
    col.castShadow = true;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.34, 0.96)), porcelainTrimMat);
    base.position.set(ox, 0.17, 0);
    hallwayGate.add(col, base);
  });
  const hgArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.25, 0.24, 10, 24, Math.PI)), porcelainTrimMat);
  hgArch.position.set(0, 3.55, 0);
  const hgKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.56, 0.46)), porcelainTrimMat);
  hgKeystone.position.set(0, 4.82, 0.06);
  // 遮雨青瓦斜檐
  const hgRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 0.22, 1.85)), slateRoofMat);
  hgRoof.position.set(0, 5.15, 0.22);
  hgRoof.rotation.x = 0.24;
  hgRoof.castShadow = true;
  // 深木镶铜双开门扉
  const hgDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.0, 3.45, 0.16)), darkWalnutMat);
  hgDoor.position.set(0, 1.72, -0.22);
  const hgDoorGlow = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe8b6,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  }));
  const hgTransom = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.95, 20, 0, Math.PI)), hgDoorGlow);
  hgTransom.position.set(0, 3.55, -0.1);
  // 拱顶中央铁艺挂灯
  const hgLampChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6)), ironMat);
  hgLampChain.position.set(0, 4.45, 0.48);
  const hgLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc864,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  }));
  const hgLampGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.34, 6)), hgLampGlassMat);
  hgLampGlass.position.set(0, 4.02, 0.48);
  const hgLampLight = new THREE.PointLight(0xffcb78, 2.0, 11, 1.7);
  hgLampLight.position.set(0, 3.9, 0.65);
  hallwayGate.add(hgArch, hgKeystone, hgRoof, hgDoor, hgTransom, hgLampChain, hgLampGlass, hgLampLight);
  group.add(hallwayGate);

  // [出口实体 2] 左前蔷薇攀援石拱门（garden，位于 x: -18.0, z: 1.4）
  const gardenArch = new THREE.Group();
  gardenArch.position.set(-18.0, 0, 1.4);
  gardenArch.rotation.y = Math.PI * 0.5;
  [-1.08, 1.08].forEach((ox) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 2.95, 0.46)), porcelainMat);
    post.position.set(ox, 1.475, 0);
    post.castShadow = true;
    gardenArch.add(post);
  });
  const gaTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.08, 0.18, 10, 22, Math.PI)), porcelainTrimMat);
  gaTorus.position.set(0, 2.95, 0);
  gardenArch.add(gaTorus);

  // 蜿蜒攀援蔷薇藤蔓与绯红/粉白月季花簇
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265c33, roughness: 0.82 }));
  const roseRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52 }));
  const rosePinkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.52 }));
  const leafClumpGeo = tracker.geo(new THREE.IcosahedronGeometry(0.24, 0));
  const roseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const ang = t * Math.PI;
    const vx = Math.cos(ang) * 1.12;
    const vy = 2.95 + Math.sin(ang) * 1.12;
    const cl = new THREE.Mesh(leafClumpGeo, vineMat);
    cl.position.set(vx, vy, (i % 2 === 0 ? 0.18 : -0.14));
    cl.scale.set(1.1, 0.78, 0.9);
    gardenArch.add(cl);
    if (i % 2 === 0) {
      const rose = new THREE.Mesh(roseBudGeo, i % 4 === 0 ? roseRedMat : rosePinkMat);
      rose.position.set(vx * 1.04, vy + 0.06, 0.28);
      gardenArch.add(rose);
    }
  }
  [-1.08, 1.08].forEach((sideX) => {
    for (let j = 0; j < 4; j++) {
      const cl = new THREE.Mesh(leafClumpGeo, vineMat);
      cl.position.set(sideX + (sideX < 0 ? -0.14 : 0.14), 0.75 + j * 0.58, 0.2);
      gardenArch.add(cl);
      const rose = new THREE.Mesh(roseBudGeo, j % 2 === 0 ? roseRedMat : rosePinkMat);
      rose.position.set(sideX + (sideX < 0 ? -0.18 : 0.18), 0.82 + j * 0.58, 0.34);
      gardenArch.add(rose);
    }
  });
  group.add(gardenArch);

  // [出口实体 3] 右侧宏伟「演武凝神晶碑」（dream_duel_arena，位于 x: 17.5, z: -0.2）
  const monolithGroup = new THREE.Group();
  monolithGroup.position.set(17.5, 0, -0.2);

  // 双层八角雪瓷阶座
  const monoStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.95, 2.25, 0.28, 8)), porcelainMat);
  monoStep1.position.y = 0.14;
  monoStep1.receiveShadow = true;
  const monoStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.42, 1.65, 0.28, 8)), porcelainTrimMat);
  monoStep2.position.y = 0.42;
  // 中心铭文石柱基座
  const monoPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.82, 1.35, 6)), porcelainMat);
  monoPlinth.position.y = 1.22;
  monoPlinth.castShadow = true;
  const monoTrimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.055, 8, 24)), silverMat);
  monoTrimRing.rotation.x = Math.PI * 0.5;
  monoTrimRing.position.y = 1.88;
  monolithGroup.add(monoStep1, monoStep2, monoPlinth, monoTrimRing);

  // 高耸蓝冰晶簇（调用 H.createCrystalCluster）
  const monolithCrystal = H.createCrystalCluster(tracker, { scale: 1.55, color: 0x7dd3fc, emissive: 0x0284c7 });
  monolithCrystal.group.position.set(0, 1.72, 0);
  monolithGroup.add(monolithCrystal.group);

  // 悬浮双层斜倾符文星环
  const starRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.72,
  }));
  const outerStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.045, 10, 40)), starRingMat);
  outerStarRing.position.y = 3.15;
  outerStarRing.rotation.set(0.52, 0.2, 0.35);
  const innerStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.036, 10, 32)), starRingMat);
  innerStarRing.position.y = 3.15;
  innerStarRing.rotation.set(-0.62, 0.4, -0.45);
  monolithGroup.add(outerStarRing, innerStarRing);

  // 定制 GLSL 呼吸符文光柱
  const monolithBeamMat = createMonolithBeamMaterial(THREE, tracker);
  const monolithBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.95, 1.28, 7.6, 28, 1, true)),
    monolithBeamMat
  );
  monolithBeam.position.y = 4.1;
  monolithGroup.add(monolithBeam);

  const monolithLight = new THREE.PointLight(0x5fd4ff, 2.8, 15, 1.5);
  monolithLight.position.set(-0.6, 3.0, 0.5);
  monolithGroup.add(monolithLight);
  group.add(monolithGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 1：木桩靶场 + 稻草人 + 3 面可再生悬浮六角冰霜魔力靶
   * -------------------------------------------------------------------------- */
  const targetDiscTex = createTargetDiscTexture(THREE, tracker);
  const targetDiscMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: targetDiscTex,
    roughness: 0.74,
  }));

  // 3 座包铁木桩靶座（x: 5.8, 7.6, 9.4, z: -3.75）
  const stakePositions = [5.8, 7.6, 9.4];
  stakePositions.forEach((sx, idx) => {
    const st = new THREE.Group();
    st.position.set(sx, 0, -3.75);

    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 1.68, 10)), darkWalnutMat);
    post.position.y = 0.84;
    post.castShadow = true;
    // 包铁箍与铆钉环
    [0.42, 1.28, 1.62].forEach((by) => {
      const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 12)), ironMat);
      band.position.y = by;
      st.add(band);
    });
    // 三脚斜撑底座
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2 + 0.4;
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.78, 0.11)), warmWoodMat);
      brace.position.set(Math.cos(a) * 0.3, 0.28, Math.sin(a) * 0.3);
      brace.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      st.add(brace);
    }
    // 圆形木靶牌
    const board = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 20)), targetDiscMat);
    board.rotation.x = Math.PI * 0.5;
    board.position.set(0, 1.15 + (idx === 1 ? 0.12 : 0), 0.24);
    board.castShadow = true;
    st.add(post, board);
    group.add(st);
  });

  // 稻草人靶（绑着粗麻与破旧护肩，位于 x: 11.2, z: -3.45）
  const scarecrow = new THREE.Group();
  scarecrow.position.set(11.2, 0, -3.45);
  const strawMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.92 }));
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f7454, roughness: 0.88 }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.65, metalness: 0.15 }));

  const scPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 8)), darkWalnutMat);
  scPole.position.y = 1.12;
  const scCross = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 1.48, 8)), darkWalnutMat);
  scCross.rotation.z = Math.PI * 0.5;
  scCross.position.y = 1.68;
  const scTorso = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.23, 0.92, 10)), burlapMat);
  scTorso.position.y = 1.46;
  scTorso.castShadow = true;
  const scHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 10, 8)), strawMat);
  scHead.position.y = 2.15;
  const scBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.04, 6, 16)), darkWalnutMat);
  scBelt.rotation.x = Math.PI * 0.5;
  scBelt.position.y = 1.32;
  // 破旧皮革护肩
  const scPauldronL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), leatherMat);
  scPauldronL.position.set(-0.34, 1.76, 0);
  scPauldronL.rotation.z = 0.45;
  const scPauldronR = scPauldronL.clone();
  scPauldronR.position.x = 0.34;
  scPauldronR.rotation.z = -0.45;
  scarecrow.add(scPole, scCross, scTorso, scHead, scBelt, scPauldronL, scPauldronR);
  group.add(scarecrow);

  // 3 面悬浮半空的六角冰霜魔力标靶（支持碎裂飞溅与 1.8 秒逐片重构再生！）
  const iceTargets = [];
  const iceTargetFrameGeo = tracker.geo(new THREE.TorusGeometry(0.56, 0.055, 6, 6));
  const iceTargetInnerGeo = tracker.geo(new THREE.CircleGeometry(0.49, 6));
  const iceTargetCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.17, 0));
  const iceRingRegenGeo = tracker.geo(new THREE.RingGeometry(0.45, 0.68, 24));

  const targetSpecs = [
    { x: 5.8, y: 2.38, z: -3.28, phase: 0.0 },
    { x: 7.6, y: 2.66, z: -3.18, phase: 2.1 },
    { x: 9.4, y: 2.36, z: -3.28, phase: 4.2 },
  ];

  targetSpecs.forEach((spec, idx) => {
    const tg = new THREE.Group();
    tg.position.set(spec.x, spec.y, spec.z);

    const frameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    }));
    const paneMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      side: THREE.DoubleSide,
    }));
    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf0f9ff }));

    const body = new THREE.Group();
    const frame = new THREE.Mesh(iceTargetFrameGeo, frameMat);
    const pane = new THREE.Mesh(iceTargetInnerGeo, paneMat);
    const core = new THREE.Mesh(iceTargetCoreGeo, coreMat);
    body.add(frame, pane, core);
    tg.add(body);

    // 底部再生法阵流光环（碎裂重构期间闪烁）
    const regenMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x5fd4ff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const regenRing = new THREE.Mesh(iceRingRegenGeo, regenMat);
    regenRing.rotation.x = -Math.PI * 0.5;
    regenRing.position.set(spec.x, 0.06, spec.z);
    group.add(regenRing);
    group.add(tg);

    iceTargets.push({
      idx,
      group: tg,
      body,
      frameMat,
      paneMat,
      regenRing,
      regenMat,
      baseX: spec.x,
      baseY: spec.y,
      baseZ: spec.z,
      phase: spec.phase,
      state: 'alive', // 'alive' | 'shattered' | 'regen'
      timer: 0,
    });
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 2：精致双层兵器架阵列（x: -7.8, z: -3.6）
   * -------------------------------------------------------------------------- */
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-7.8, 0, -3.6);

  // 橡木双层主架
  [-1.25, 1.25].forEach((rx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.05, 0.54)), darkWalnutMat);
    leg.position.set(rx, 1.02, 0);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.92)), darkWalnutMat);
    foot.position.set(rx, 0.07, 0);
    rackGroup.add(leg, foot);
  });
  [0.52, 1.24, 1.92].forEach((ry) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.11, 0.14)), warmWoodMat);
    bar.position.set(0, ry, 0);
    rackGroup.add(bar);
  });

  // 构建练习木剑小函数（架上 4 柄，其中最前 1 柄为可拔出挥斩交互剑）
  function buildPracticeSword(len = 1.28) {
    const sw = new THREE.Group();
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.032)), warmWoodMat);
    blade.position.x = len * 0.34;
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.24, 0.065)), ironMat);
    guard.position.x = -len * 0.16;
    const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.03, 0.26, 8)), royalBlueMat);
    hilt.rotation.z = Math.PI * 0.5;
    hilt.position.x = -len * 0.31;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), silverMat);
    pommel.position.x = -len * 0.44;
    sw.add(blade, guard, hilt, pommel);
    return sw;
  }

  const rackSwords = [];
  [[0.78, 0.12, 1.32], [1.02, 0.14, 1.18], [1.48, 0.12, 1.38], [1.72, 0.14, 1.22]].forEach(([sy, sz, sl]) => {
    const sw = buildPracticeSword(sl);
    sw.position.set(-0.08, sy, sz);
    rackGroup.add(sw);
    rackSwords.push(sw);
  });
  // 第 2 柄作为挥斩互动时隐藏/抽出的主角木剑
  const heroRackSword = rackSwords[2];

  // 两柄斜立银饰长枪
  [-1.55, 1.56].forEach((sx, i) => {
    const spear = new THREE.Group();
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 2.85, 8)), darkWalnutMat);
    shaft.position.y = 1.42;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.36, 4)), silverMat);
    tip.position.y = 2.98;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.02, 0.24, 6)), royalBlueMat);
    tassel.position.y = 2.72;
    spear.add(shaft, tip, tassel);
    spear.position.set(sx, 0, -0.15);
    spear.rotation.z = i === 0 ? 0.12 : -0.11;
    rackGroup.add(spear);
  });

  // 左侧两面维斯特利亚包铁圆木护盾
  [-2.05, -1.78].forEach((shx, idx) => {
    const shield = new THREE.Group();
    const disc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 18)), royalBlueMat);
    disc.rotation.x = Math.PI * 0.5;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.045, 8, 20)), ironMat);
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), silverMat);
    boss.position.z = 0.04;
    shield.add(disc, rim, boss);
    shield.position.set(shx, 0.45, 0.32 + idx * 0.14);
    shield.rotation.set(-0.26, 0.32 - idx * 0.18, 0);
    rackGroup.add(shield);
  });

  // 右侧木制剑鞘桶与练武沙袋
  const bucket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 12)), darkWalnutMat);
  bucket.position.set(2.05, 0.36, 0.24);
  const bucketBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 12)), ironMat);
  bucketBand.position.set(2.05, 0.54, 0.24);
  rackGroup.add(bucket, bucketBand);
  for (let k = 0; k < 3; k++) {
    const spareBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.05, 0.03)), warmWoodMat);
    spareBlade.position.set(1.96 + k * 0.09, 0.82, 0.22 + (k % 2) * 0.08);
    spareBlade.rotation.z = (k - 1) * 0.14;
    rackGroup.add(spareBlade);
  }
  const sandbag = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.76, 10)), burlapMat);
  sandbag.position.set(2.65, 0.38, 0.12);
  sandbag.rotation.z = 0.12;
  rackGroup.add(sandbag);
  group.add(rackGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 3：三座魔力测力符文石墩（x: -0.6, 1.4, 3.4, z: -4.2）
   * -------------------------------------------------------------------------- */
  const manaPillars = [];
  const pillarConfigs = [
    { x: -0.6, h: 1.15, tierName: '初级·碧水微澜', col: 0x38bdf8, em: 0x0284c7 },
    { x: 1.4, h: 1.52, tierName: '中阶·霜晶共鸣', col: 0x5fd4ff, em: 0x0ea5e9 },
    { x: 3.4, h: 1.92, tierName: '大魔导·冰蓝圣域', col: 0xbae6fd, em: 0x38bdf8 },
  ];

  pillarConfigs.forEach((cfg, idx) => {
    const pg = new THREE.Group();
    pg.position.set(cfg.x, 0, -4.2);

    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.66, 0.24, 8)), porcelainTrimMat);
    base.position.y = 0.12;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.44, cfg.h, 8)), porcelainMat);
    shaft.position.y = 0.24 + cfg.h * 0.5;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.4, 0.18, 8)), porcelainTrimMat);
    crown.position.y = 0.24 + cfg.h + 0.08;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.03, 6, 16)), silverMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.24 + cfg.h * 0.72;

    // 顶面水冰魔晶核心
    const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: cfg.col,
      emissive: new THREE.Color(cfg.em),
      emissiveIntensity: 0.28,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
    }));
    const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.25 + idx * 0.03, 0)), crystalMat);
    crystal.position.y = 0.24 + cfg.h + 0.46;

    // 激活时亮起的垂直符文光柱与双层旋转魔力环
    const haloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloRing1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.48, 0.62, 24)), haloRingMat);
    haloRing1.rotation.x = -Math.PI * 0.5;
    haloRing1.position.y = 0.24 + cfg.h + 0.36;

    const haloRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54 + idx * 0.08, 0.025, 8, 28)), haloRingMat);
    haloRing2.position.y = 0.24 + cfg.h + 0.56;

    const beamMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const beamH = 2.4 + idx * 1.15;
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.42, beamH, 16, 1, true)), beamMat);
    beam.position.y = 0.24 + cfg.h + beamH * 0.5;

    const pLight = new THREE.PointLight(cfg.col, 0, 9.5, 1.6);
    pLight.position.y = 0.24 + cfg.h + 0.72;

    pg.add(base, shaft, crown, band, crystal, haloRing1, haloRing2, beam, pLight);
    group.add(pg);

    manaPillars.push({
      idx,
      cfg,
      crystal,
      crystalMat,
      haloRing1,
      haloRing2,
      haloRingMat,
      beam,
      beamMat,
      pLight,
      baseY: 0.24 + cfg.h + 0.46,
      level: 0,
      targetLevel: 0,
    });
  });

  // 测力石墩间的霜晶共鸣连桥光束（阶位 2 与 阶位 3 激活时依次连通）
  const manaBridgeLinks = [];
  for (let bi = 0; bi < 2; bi++) {
    const a = pillarConfigs[bi];
    const b = pillarConfigs[bi + 1];
    const pA = new THREE.Vector3(a.x, 0.24 + a.h + 0.46, -4.2);
    const pB = new THREE.Vector3(b.x, 0.24 + b.h + 0.46, -4.2);
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y += 0.28;
    const linkCurve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const linkMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: bi === 0 ? 0x5fd4ff : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const linkMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(linkCurve, 18, 0.036, 6, false)), linkMat);
    group.add(linkMesh);
    manaBridgeLinks.push({ mesh: linkMesh, mat: linkMat, requireIdx: bi + 1 });
  }

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 4：4 面高杆迎风维斯特利亚蓝银旗帜（定制 GLSL 波浪）
   * -------------------------------------------------------------------------- */
  const bannerTex = createBannerTexture(THREE, tracker);
  const flagMaterials = [];
  const flagPositions = [-12.6, -4.4, 4.4, 12.6];

  flagPositions.forEach((fx, idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, -5.2);

    const poleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 0.52, 8)), porcelainTrimMat);
    poleBase.position.y = 0.26;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 6.2, 8)), ironMat);
    pole.position.y = 3.1;
    pole.castShadow = true;
    const spearFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.34, 6)), silverMat);
    spearFinial.position.y = 6.32;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 8)), silverMat);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, 5.75, 0.14);

    // 高细分旗面以支撑 GLSL 丝滑顶点波浪
    const flagGeo = tracker.geo(new THREE.PlaneGeometry(1.24, 2.75, 10, 22));
    const flagMat = createWindFlagMaterial(THREE, tracker, bannerTex, idx * 1.55);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0, 4.36, 0.18);
    flagMaterials.push(flagMat);

    fg.add(poleBase, pole, spearFinial, crossBar, flagMesh);
    group.add(fg);
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 5：雷纳德叔叔留下的长椅、旧木剑、擦剑布与羊皮手札
   * -------------------------------------------------------------------------- */
  const benchArea = new THREE.Group();
  benchArea.position.set(-11.6, 0, -2.2);

  const bench = H.createWoodenBench(tracker, { scale: 1.08 });
  benchArea.add(bench);

  // 斜倚在长椅右侧的雷纳德旧木剑
  const reynardSword = buildPracticeSword(1.34);
  reynardSword.position.set(0.95, 0.62, 0.16);
  reynardSword.rotation.set(0.15, -0.35, 1.28);
  benchArea.add(reynardSword);

  // 折好的亚麻擦剑布（置在长椅左端）
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.9 }));
  const cloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.045, 0.26)), clothMat);
  cloth.position.set(-0.62, 0.535, 0.04);
  cloth.rotation.y = 0.22;
  benchArea.add(cloth);

  // 长椅旁低木矮凳 + 磨刀石 + 清水铜碗
  const stool = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.34, 0.42)), darkWalnutMat);
  stool.position.set(-1.35, 0.17, 0.15);
  const whetstoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.85 }));
  const whetstone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.07, 0.11)), whetstoneMat);
  whetstone.position.set(-1.42, 0.375, 0.14);
  whetstone.rotation.y = 0.18;
  const waterBowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.09, 12)), silverMat);
  waterBowl.position.set(-1.18, 0.385, 0.18);
  benchArea.add(stool, whetstone, waterBowl);

  // 摊开在长椅中央偏右的羊皮剑术手札（含独立翻页动画书页 + 暖黄聚焦微光）
  const notesTex = createSwordNotesTexture(THREE, tracker);
  const notesMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: notesTex,
    roughness: 0.78,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.12,
  }));
  const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.032, 0.34)), leatherMat);
  bookCover.position.set(0.14, 0.525, 0.02);
  bookCover.rotation.y = -0.14;
  const bookPages = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.30)), notesMat);
  bookPages.rotation.set(-Math.PI * 0.5, 0, -0.14);
  bookPages.position.set(0.14, 0.545, 0.02);

  // 翻页动画叶（轴心位于书脊处）
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0.14, 0.548, 0.02);
  flipPivot.rotation.y = -0.14;
  const flipLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.23, 0.29));
  flipLeafGeo.translate(0.115, 0, 0);
  const flipLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e4c1,
    roughness: 0.76,
    side: THREE.DoubleSide,
  }));
  const flipLeaf = new THREE.Mesh(flipLeafGeo, flipLeafMat);
  flipLeaf.rotation.x = -Math.PI * 0.5;
  flipLeaf.visible = false;
  flipPivot.add(flipLeaf);

  const notesFocusLight = new THREE.PointLight(0xffd685, 0.25, 4.8, 1.8);
  notesFocusLight.position.set(0.14, 1.05, 0.15);
  benchArea.add(bookCover, bookPages, flipPivot, notesFocusLight);
  group.add(benchArea);

  /* --------------------------------------------------------------------------
   * PASS 2 · 演武路灯、铁艺燃火火盆与远景红蓝枫林、公爵府主堡剪影
   * -------------------------------------------------------------------------- */
  const lamps = [];
  [[-14.4, -4.7], [-5.6, -4.7], [5.0, -4.7], [13.8, -4.7]].forEach(([lx, lz], i) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 4.15,
      doubleHead: i === 1 || i === 2,
      color: 0xffcf7d,
      withLight: i === 0 || i === 2,
    });
    lamp.group.position.set(lx, 0, lz);
    group.add(lamp.group);
    lamps.push(lamp);
  });

  // 两座铁艺演武火盆（墙角烘托暖冷对比层次）
  const braziers = [];
  [[-15.4, -4.5], [14.8, -4.5]].forEach(([bx, bz]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const stand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.42, 1.05, 8)), ironMat);
    stand.position.y = 0.52;
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.3, 0.36, 10)), ironMat);
    bowl.position.y = 1.18;
    const embers = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.44, 0.38, 0.12, 10)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b180b, emissive: 0xea580c, emissiveIntensity: 1.4 }))
    );
    embers.position.y = 1.32;

    const flameCones = [];
    [0xff5722, 0xf59e0b, 0xfef08a].forEach((fc, idx) => {
      const fMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: fc,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.26 - idx * 0.06, 0.72 - idx * 0.12, 7)), fMat);
      cone.position.set((idx - 1) * 0.09, 1.62, (idx - 1) * 0.04);
      bg.add(cone);
      flameCones.push(cone);
    });
    const bLight = new THREE.PointLight(0xff8c38, 2.0, 13, 1.6);
    bLight.position.y = 1.9;
    bg.add(stand, bowl, embers, bLight);
    group.add(bg);
    braziers.push({ flames: flameCones, light: bLight, x: bx });
  });

  // 墙外成排随风摇曳的红枫树（mapleRed）与蓝霜枫（mapleBlue）
  const trees = [];
  const treeSpecs = [
    { x: -20.5, z: -8.2, style: 'mapleRed', scale: 1.25, seed: 11 },
    { x: -16.2, z: -9.8, style: 'mapleBlue', scale: 1.15, seed: 23 },
    { x: -11.4, z: -8.6, style: 'mapleRed', scale: 1.35, seed: 37 },
    { x: -6.2, z: -10.4, style: 'mapleRed', scale: 1.18, seed: 51 },
    { x: -1.4, z: -11.6, style: 'mapleBlue', scale: 1.28, seed: 67 },
    { x: 3.8, z: -10.0, style: 'mapleRed', scale: 1.32, seed: 79 },
    { x: 8.8, z: -9.2, style: 'mapleRed', scale: 1.24, seed: 93 },
    { x: 13.6, z: -10.8, style: 'mapleBlue', scale: 1.38, seed: 109 },
    { x: 18.4, z: -8.8, style: 'mapleRed', scale: 1.28, seed: 127 },
    { x: 22.0, z: -7.4, style: 'mapleBlue', scale: 1.12, seed: 141 },
    { x: -21.2, z: 3.4, style: 'mapleRed', scale: 1.02, seed: 157 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 远景外围野花草带（沿矮墙外侧自然生长）
  const outerMeadow = H.createWildflowerMeadow(tracker, {
    minX: -22,
    maxX: 22,
    minZ: -11.2,
    maxZ: -6.4,
    count: 260,
    grassColor: 0x3b6e3c,
    flowerColors: [0xfca5a5, 0x93c5fd, 0xffffff, 0xfde68a],
  });
  group.add(outerMeadow.group);

  // 远景：维斯特利亚公爵府主堡与哥特高塔尖顶剪影（z: -24）
  const manorSilhouette = new THREE.Group();
  manorSilhouette.position.set(-4.5, 0, -24.5);
  const distWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ea,
    roughness: 0.78,
    metalness: 0.06,
  }));
  const distWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  }));
  // 主堡长翼 + 三座高低错落哥特尖顶塔楼
  const mainWing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22, 9.2, 5.2)), distWallMat);
  mainWing.position.set(0, 4.6, 0);
  const mainRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(14.5, 4.4, 4)), slateRoofMat);
  mainRoof.rotation.y = Math.PI * 0.25;
  mainRoof.position.set(0, 11.4, 0);
  manorSilhouette.add(mainWing, mainRoof);

  [[-10.2, 13.8, 2.3], [0.6, 17.5, 2.7], [10.4, 12.6, 2.1]].forEach(([tx, th, tr]) => {
    const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 0.85, tr, th, 8)), distWallMat);
    tower.position.set(tx, th * 0.5, -0.6);
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(tr * 1.08, tr * 2.6, 8)), slateRoofMat);
    spire.position.set(tx, th + tr * 1.25, -0.6);
    const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.1, 2.2)), distWindowMat);
    win.position.set(tx, th * 0.66, tr * 0.88 - 0.5);
    manorSilhouette.add(tower, spire, win);
  });
  for (let wi = -3; wi <= 3; wi++) {
    const wPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.05, 1.85)), distWindowMat);
    wPane.position.set(wi * 2.65, 5.4, 2.64);
    manorSilhouette.add(wPane);
  }
  group.add(manorSilhouette);

  /* --------------------------------------------------------------------------
   * PASS 3 & 4 · 创意亮点 1 系统：3D 冰晶光锥箭矢 + 24 块飞溅弹跳冰屑 + 冲击冰环
   * -------------------------------------------------------------------------- */
  const iceArrowPool = [];
  const iceShardPool = [];
  const iceMistPool = [];

  const arrowConeGeo = tracker.geo(new THREE.ConeGeometry(0.14, 1.05, 6));
  arrowConeGeo.rotateX(Math.PI * 0.5);
  const arrowRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.025, 6, 16));
  const arrowTrailGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.13, 1.35, 8, 1, true));
  arrowTrailGeo.rotateX(Math.PI * 0.5);
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.12, 0));
  const mistSparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  const impactRingGeo = tracker.geo(new THREE.RingGeometry(0.18, 0.38, 24));

  const iceArrowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  }));
  const iceTrailMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5fd4ff,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.92,
  }));
  const mistSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 预分配 6 槽位冲击冰环池（长期连射零材质堆积）
  const impactWavePool = [];
  let impactWaveCursor = 0;
  for (let wi = 0; wi < 6; wi++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(impactRingGeo, wMat);
    wMesh.visible = false;
    group.add(wMesh);
    impactWavePool.push({ mesh: wMesh, mat: wMat, active: false, life: 0, maxLife: 0.55 });
  }

  function spawnIceImpactBurst(tx, ty, tz) {
    // 24 块飞溅弹跳的 3D 晶棱碎片
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      m.position.set(tx + (Math.random() - 0.5) * 0.25, ty + (Math.random() - 0.5) * 0.25, tz);
      const sc = 0.55 + Math.random() * 1.05;
      m.scale.set(sc * 0.7, sc * 1.45, sc * 0.7);
      group.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.4;
      iceShardPool.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd * 0.8 + 1.4,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.45,
      });
    }
    // 命中点爆开的霜蓝冲击冰环（从预分配对象池复用）
    const slot = impactWavePool[impactWaveCursor % impactWavePool.length];
    impactWaveCursor += 1;
    slot.active = true;
    slot.life = 0;
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(1);
    slot.mesh.position.set(tx, ty, tz + 0.12);
    slot.mat.opacity = 0.92;
  }

  function launchIceArrow(startX, startY, startZ, targetObj, onHit) {
    const ag = new THREE.Group();
    const cone = new THREE.Mesh(arrowConeGeo, iceArrowMat);
    const finRing = new THREE.Mesh(arrowRingGeo, iceArrowMat);
    finRing.position.z = -0.25;
    const trail = new THREE.Mesh(arrowTrailGeo, iceTrailMat);
    trail.position.z = -0.95;
    ag.add(cone, finRing, trail);
    ag.position.set(startX, startY, startZ);
    group.add(ag);

    iceArrowPool.push({
      mesh: ag,
      start: new THREE.Vector3(startX, startY, startZ),
      end: new THREE.Vector3(targetObj.baseX, targetObj.baseY, targetObj.baseZ),
      targetObj,
      t: 0,
      dur: 0.24,
      onHit,
    });
  }

  /* --------------------------------------------------------------------------
   * PASS 3 & 4 · 创意亮点 2 系统：凌空拔剑弧线 + GLSL 弯月剑气 + 白沙尘浪 + 70 枚红枫旋涡
   * -------------------------------------------------------------------------- */
  const slashSword = buildPracticeSword(1.42);
  slashSword.visible = false;
  group.add(slashSword);

  // 弯月剑气几何（双层立体风压弧）
  const slashMatMain = createSwordSlashMaterial(THREE, tracker);
  const slashGeo = tracker.geo(new THREE.RingGeometry(1.15, 2.55, 32, 1, -Math.PI * 0.42, Math.PI * 0.84));
  const slashMeshMain = new THREE.Mesh(slashGeo, slashMatMain);
  slashMeshMain.visible = false;
  group.add(slashMeshMain);

  const slashMeshEcho = new THREE.Mesh(slashGeo, slashMatMain);
  slashMeshEcho.visible = false;
  group.add(slashMeshEcho);

  // 地面扩张环形白沙尘浪（双环叠加）
  const dustRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xefe7d6,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const dustRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 1.38, 36)), dustRingMat);
  dustRingMesh.rotation.x = -Math.PI * 0.5;
  dustRingMesh.position.set(-7.8, 0.06, -1.2);
  dustRingMesh.visible = false;
  group.add(dustRingMesh);

  // 70 枚急速旋转升腾的红枫落叶旋涡（InstancedMesh）
  const VORTEX_LEAVES = 70;
  const vortexLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.42));
  const vortexLeafMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('maple'),
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const vortexLeafInst = new THREE.InstancedMesh(vortexLeafGeo, vortexLeafMat, VORTEX_LEAVES);
  vortexLeafInst.visible = false;
  group.add(vortexLeafInst);

  const vortexLeafSeeds = [];
  for (let i = 0; i < VORTEX_LEAVES; i++) {
    vortexLeafSeeds.push({
      ang: (i / VORTEX_LEAVES) * Math.PI * 2 + Math.random() * 0.4,
      rad: 0.45 + Math.random() * 1.9,
      rise: 1.6 + Math.random() * 3.1,
      spin: 5.5 + Math.random() * 6.0,
      scale: 0.6 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const leafDummy = new THREE.Object3D();

  const slashFxState = {
    active: false,
    timer: 0,
    dur: 2.35,
    originX: -7.8,
    originZ: -1.2,
    count: 0,
  };

  /* --------------------------------------------------------------------------
   * PASS 4 · 4 项高完成度微交互与地面光环指引（严格落在 walkBounds 内）
   * -------------------------------------------------------------------------- */
  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    fm.group.position.set(x, 0, z);
    group.add(fm.group);
    interactMarkers.push(fm);
    return fm;
  }

  addInteractMarker(5.2, 0.4, 0x5fd4ff);    // 魔力冰靶试炼机关
  addInteractMarker(-7.8, -1.2, 0xfbbf24);  // 木剑架拔剑挥斩
  addInteractMarker(1.4, -1.6, 0x7dd3fc);   // 水冰测力石墩
  addInteractMarker(-11.6, -0.6, 0xfde68a); // 雷纳德剑术手札

  // 交互状态寄存器
  let iceCombo = 0;
  let lastIceShotAt = -99;
  let nextTargetCursor = 0;
  let manaTier = 0;
  let noteIdx = 0;
  let noteFlipAnim = 0;

  const REYNARD_NOTES = [
    '手札残页（一）：「挥剑不在蛮力，而在吐息与足底的沉静。小希尔，若是手臂酸了，就先停下来喝口温茶，切莫勉强。」',
    '手札残页（二）：「维斯特利亚流的收势要如霜雪落阶——轻盈、利落、不留破绽。你的水冰魔力世所罕见，但剑在手时，心要更稳。」',
    '手札残页（三）：「今天贝阿特丽丝又偷偷在矮墙边替你准备了手帕。有家人守望的练武场，连秋日的红枫也显得温柔许多。」',
  ];

  const SLASH_STYLES = [
    '正手直劈 · 拂砂！练习木剑破空而出，霜蓝风压掀起一圈细白沙浪，数十枚红枫落叶随剑势盘旋升空。',
    '逆风斜斩 · 卷枫！剑锋顺势挑起凌厉弯月气弧，满地秋枫被无形风眼卷作绯红旋涡，久久不散。',
    '维斯特利亚流 · 断流圆月斩！希尔维亚轻盈收剑入架，清冽风压掠过砂地，连远处的蓝银军旗都为之一振。',
  ];

  const interactables = [
    {
      id: 'ice_target_trial',
      label: '凝结冰晶箭矢·试射悬浮冰靶',
      prompt: '按 [E] 凝结冰晶箭矢 · 试射魔力冰靶',
      x: 5.2,
      z: 0.4,
      radius: 2.5,
      onInteract(api) {
        const now = currentElapsed;
        if (now - lastIceShotAt > 10.5) iceCombo = 0;
        lastIceShotAt = now;
        iceCombo += 1;

        const px = api.playerPos ? api.playerPos.x : 5.2;
        const pz = api.playerPos ? api.playerPos.z : 0.4;

        // 10 连击彩蛋：冰棱连珠·瞬发无咏唱，三靶齐发！
        if (iceCombo >= 10) {
          iceTargets.forEach((tg) => {
            tg.state = 'alive';
            tg.body.visible = true;
            tg.body.scale.setScalar(1);
            launchIceArrow(px + (tg.idx - 1) * 0.45, 1.55, pz, tg, () => {
              tg.state = 'shattered';
              tg.timer = 0;
              tg.body.visible = false;
              spawnIceImpactBurst(tg.baseX, tg.baseY, tg.baseZ);
            });
          });
          api.playSfx('crystal');
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 7.5, x: 7.6, y: 2.8, z: -2.8 });
          api.notify(`✦ Combo ${iceCombo} · 「冰棱连珠 · 瞬发无咏唱！」三道冰晶光锥齐发贯碎三靶，漫天霜屑如星雨纷落！`, 4400);
          return;
        }

        // 寻找下一个可用冰靶（若全碎则立刻急冻重构当前指针靶，保证连击流畅不断档）
        let chosen = null;
        for (let k = 0; k < iceTargets.length; k++) {
          const cand = iceTargets[(nextTargetCursor + k) % iceTargets.length];
          if (cand.state === 'alive') {
            chosen = cand;
            nextTargetCursor = (cand.idx + 1) % iceTargets.length;
            break;
          }
        }
        if (!chosen) {
          chosen = iceTargets[nextTargetCursor];
          chosen.state = 'alive';
          chosen.body.visible = true;
          chosen.body.scale.setScalar(1);
          nextTargetCursor = (chosen.idx + 1) % iceTargets.length;
        }

        const fireTarget = (tg, delayOffset = 0) => {
          launchIceArrow(px + delayOffset, 1.52, pz, tg, () => {
            tg.state = 'shattered';
            tg.timer = 0;
            tg.body.visible = false;
            spawnIceImpactBurst(tg.baseX, tg.baseY, tg.baseZ);
            api.playSfx('crystal');
            api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 5.8, x: tg.baseX, y: tg.baseY, z: -3.0 });
          });
        };

        fireTarget(chosen, 0);

        // Combo 5–9：额外折射一道副冰箭攻击邻靶
        if (iceCombo >= 5) {
          const bonus = iceTargets.find((t) => t !== chosen && t.state === 'alive');
          if (bonus) fireTarget(bonus, 0.32);
        }

        if (iceCombo === 1) {
          api.notify('✦ Combo 1 · 冰晶光锥精准贯碎六角冰靶，碎屑四溅，1.8 秒后将在法阵中重新凝结。', 3400);
        } else if (iceCombo < 3) {
          api.notify(`✦ Combo ${iceCombo} · 准度与凝冰速度都很理想，保持呼吸继续连击。`, 3200);
        } else if (iceCombo < 5) {
          api.notify(`✦ Combo ${iceCombo} · 霜语连击！冰箭轨迹干脆利落，距离双箭折射近在咫尺。`, 3400);
        } else {
          api.notify(`✦ Combo ${iceCombo} · 「霜语连奏」触发折射双箭！冲向 10 连击即可解放瞬发无咏唱三靶齐发！`, 3800);
        }
      },
    },
    {
      id: 'sword_rack_slash',
      label: '拔出练习木剑·挥斩卷起风压落叶',
      prompt: '按 [E] 拔剑挥斩 · 卷起风压剑气与红枫旋涡',
      x: -7.8,
      z: -1.2,
      radius: 2.3,
      onInteract(api) {
        slashFxState.active = true;
        slashFxState.timer = 0;
        slashFxState.originX = api.playerPos ? api.playerPos.x : -7.8;
        slashFxState.originZ = api.playerPos ? api.playerPos.z : -1.2;
        const msg = SLASH_STYLES[slashFxState.count % SLASH_STYLES.length];
        slashFxState.count += 1;

        heroRackSword.visible = false;
        slashSword.visible = true;
        slashMeshMain.visible = true;
        slashMeshEcho.visible = true;
        dustRingMesh.visible = true;
        vortexLeafInst.visible = true;

        api.playSfx('wind');
        api.playSfx('wood');
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.8, x: slashFxState.originX + 1.2, y: 2.2, z: slashFxState.originZ });
        api.notify(msg, 4000);
      },
    },
    {
      id: 'mana_pillars_test',
      label: '向测力符文石墩注入水冰魔力',
      prompt: '按 [E] 注入水冰魔力 · 点亮试炼石墩阶位',
      x: 1.4,
      z: -1.6,
      radius: 2.4,
      onInteract(api) {
        manaTier = (manaTier + 1) % 4;
        manaPillars.forEach((p, idx) => {
          p.targetLevel = idx < manaTier ? 1.0 : 0.0;
        });

        if (manaTier === 1) {
          api.playSfx('water');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 3.6, x: -0.6, y: 2.0, z: -4.0 });
          api.notify('「第一阶 · 碧水微澜」点亮。水系魔力如晨露般温顺，用来热身恰到好处。', 3600);
        } else if (manaTier === 2) {
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 5.2, x: 1.4, y: 2.6, z: -4.0 });
          api.notify('「第二阶 · 霜晶共鸣」双墩同辉！冰蓝魔力在石墩间共振，已远超寻常中阶水准。', 3800);
        } else if (manaTier === 3) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 7.4, x: 3.4, y: 3.5, z: -3.8 });
          api.notify('「第三阶 · 大魔导冰蓝圣域」全阶冲天亮起！希尔维亚轻呼一口气：这般魔力在人前还是妥善藏锋为妙。', 4400);
        } else {
          api.playSfx('water');
          api.notify('希尔维亚缓缓收敛魔力，三座测力石墩的霜环渐归沉寂。', 3000);
        }
      },
    },
    {
      id: 'reynard_notes',
      label: '翻阅雷纳德叔叔留下的剑术笔记',
      prompt: '按 [E] 翻阅长椅上的雷纳德叔叔剑术笔记',
      x: -11.6,
      z: -0.6,
      radius: 2.2,
      onInteract(api) {
        const text = REYNARD_NOTES[noteIdx % REYNARD_NOTES.length];
        noteIdx += 1;
        noteFlipAnim = 1.0;
        flipLeaf.visible = true;
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.2, x: -11.6, y: 1.4, z: -2.0 });
        api.notify(text, 4600);
      },
    },
  ];

  // NPC 彩蛋：贝阿特丽丝（温和守望妹妹练剑）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -3.6,
      z: -0.8,
      facing: 1,
      height: 2.42,
      greeting: '希尔维亚，雷纳德叔叔常说练剑要懂得劳逸结合呢。等会儿别练得太晚，姐姐在长椅旁替你准备了擦汗的亚麻巾和热红茶哦。',
    },
  ];

  /* --------------------------------------------------------------------------
   * 帧更新循环 update(dt, elapsed, env)
   * -------------------------------------------------------------------------- */
  let currentElapsed = 0;
  const flagTintTmp = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    currentElapsed = elapsed;
    const wind = env.windStrength !== undefined ? env.windStrength : 0.3;
    const rain = env.rainIntensity || 0;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;

    // 1. 更新全部出口光环与微交互地面指引标
    for (const m of markers) m.update(elapsed);
    for (const im of interactMarkers) im.update(elapsed);

    // 2. 更新远景红蓝枫树与草带、演武路灯、火盆、雨湿砂地联动
    for (const tr of trees) tr.update(elapsed, env);
    outerMeadow.update(elapsed, env);
    for (const lp of lamps) lp.update(elapsed, env);

    // 细雨打湿演武白沙时降低粗糙度，呈现清润微反光
    sandMat.roughness = 0.86 - rain * 0.42;
    sandMat.metalness = 0.04 + rain * 0.14;

    // 连廊挂灯与远景公爵府窗灯随昼夜自动点亮
    const warmNight = 0.35 + dusk * 0.65 + night * 1.15;
    hgLampGlassMat.emissiveIntensity = warmNight * 1.9;
    hgLampLight.intensity = warmNight * 2.2;
    distWindowMat.emissiveIntensity = 0.22 + dusk * 0.85 + night * 1.55;

    // 铁艺火盆火焰跃动
    for (const br of braziers) {
      const fl = 0.92 + 0.12 * Math.sin(elapsed * 11.4 + br.x);
      br.flames.forEach((f, idx) => {
        f.scale.set(
          0.9 + 0.16 * Math.sin(elapsed * 10.5 + idx * 1.9 + br.x),
          (0.85 + 0.32 * Math.sin(elapsed * 13.8 + idx * 1.4)) * (0.75 + warmNight * 0.32),
          0.9 + 0.14 * Math.cos(elapsed * 9.8 + idx)
        );
      });
      br.light.intensity = (1.5 + warmNight * 1.9) * fl;
    }

    // 稻草人随风轻微摆动
    scarecrow.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.5)) * (0.02 + wind * 0.055);

    // 3. 迎风猎猎军旗 GLSL 着色器实时同步风力与天光色调
    flagTintTmp.setHex(dusk > 0.45 ? 0xffdfc2 : night > 0.5 ? 0x9ab8e8 : 0xffffff);
    for (const fm of flagMaterials) {
      fm.uniforms.uTime.value = elapsed;
      fm.uniforms.uWind.value = wind;
      fm.uniforms.uLightTint.value.copy(flagTintTmp);
    }

    // 4. 右侧「演武凝神晶碑」星环自转与靠近魔力共鸣
    const px = env.playerX !== undefined ? env.playerX : 0;
    const pz = env.playerZ !== undefined ? env.playerZ : 0;
    const distMono = Math.hypot(px - 16.4, pz - 0.0);
    const monoProx = THREE.MathUtils.clamp(1.0 - distMono / 7.5, 0, 1);
    const ringSpd = 0.65 + monoProx * 1.9;
    outerStarRing.rotation.y += dt * ringSpd;
    outerStarRing.rotation.z += dt * ringSpd * 0.45;
    innerStarRing.rotation.y -= dt * ringSpd * 1.35;
    innerStarRing.rotation.x += dt * ringSpd * 0.35;
    monolithCrystal.mat.emissiveIntensity = 0.58 + monoProx * 1.05 + Math.sin(elapsed * 3.1) * 0.16;
    monolithBeamMat.uniforms.uTime.value = elapsed;
    monolithBeamMat.uniforms.uProximity.value = monoProx;
    monolithLight.intensity = 2.2 + monoProx * 3.4 + night * 1.1;

    // 5. 三座魔力测力石墩动态阶位动画 + 石墩间霜晶共鸣连桥
    for (const p of manaPillars) {
      p.level += (p.targetLevel - p.level) * (1 - Math.exp(-dt * 4.8));
      p.crystal.position.y = p.baseY + Math.sin(elapsed * 2.6 + p.idx) * (0.04 + p.level * 0.09);
      p.crystal.rotation.y = elapsed * (0.9 + p.level * 2.4) + p.idx;
      p.crystalMat.emissiveIntensity = 0.25 + p.level * 1.65;
      p.haloRingMat.opacity = p.level * (0.68 + 0.22 * Math.sin(elapsed * 4.2 + p.idx));
      p.haloRing1.rotation.z = elapsed * (1.2 + p.idx * 0.35);
      p.haloRing2.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 1.9 + p.idx) * 0.25;
      p.haloRing2.rotation.y = -elapsed * (1.6 + p.idx * 0.3);
      p.beamMat.opacity = p.level * (0.34 + 0.1 * Math.sin(elapsed * 5.0 + p.idx));
      p.pLight.intensity = p.level * (2.6 + p.idx * 0.85);
    }
    for (const lk of manaBridgeLinks) {
      const lv = manaPillars[lk.requireIdx].level;
      lk.mat.opacity = lv * (0.58 + 0.24 * Math.sin(elapsed * 6.2 + lk.requireIdx));
    }

    // 6. 悬浮六角冰霜标靶（悬停微旋 + 碎裂 1.8 秒后炫酷重构）
    for (const tg of iceTargets) {
      if (tg.state === 'alive') {
        tg.group.position.y = tg.baseY + Math.sin(elapsed * 2.3 + tg.phase) * 0.11;
        tg.body.rotation.z = Math.sin(elapsed * 1.2 + tg.phase) * 0.12;
        tg.frameMat.emissiveIntensity = 0.85 + 0.25 * Math.sin(elapsed * 3.6 + tg.phase);
        tg.regenMat.opacity = Math.max(0, tg.regenMat.opacity - dt * 2.5);
      } else if (tg.state === 'shattered') {
        tg.timer += dt;
        // 碎裂期间底部法阵流光蓄能
        const charge = THREE.MathUtils.clamp(tg.timer / 1.8, 0, 1);
        tg.regenMat.opacity = 0.22 + charge * 0.65;
        tg.regenRing.rotation.z = elapsed * 3.8;
        if (tg.timer >= 1.8) {
          tg.state = 'regen';
          tg.timer = 0;
          tg.body.visible = true;
          tg.body.scale.setScalar(0.08);
        }
      } else if (tg.state === 'regen') {
        tg.timer += dt;
        const p = THREE.MathUtils.clamp(tg.timer / 0.38, 0, 1);
        const elastic = 1 - Math.pow(1 - p, 3);
        tg.body.scale.setScalar(0.08 + elastic * 0.92);
        tg.body.rotation.z = (1 - elastic) * Math.PI * 1.5;
        tg.regenMat.opacity = (1 - p) * 0.85;
        if (p >= 1) {
          tg.state = 'alive';
          tg.body.scale.setScalar(1);
        }
      }
    }

    // 7. 飞行中的 3D 冰晶光锥箭矢与尾迹寒雾星点更新
    for (let i = iceArrowPool.length - 1; i >= 0; i--) {
      const ar = iceArrowPool[i];
      ar.t += dt / ar.dur;
      const frac = Math.min(ar.t, 1);
      ar.mesh.position.lerpVectors(ar.start, ar.end, frac);
      ar.mesh.position.y += Math.sin(frac * Math.PI) * 0.38;
      ar.mesh.lookAt(ar.end);
      ar.mesh.rotateZ(elapsed * 22);
      // 沿箭迹播撒微光寒雾晶点
      if (iceMistPool.length < 48) {
        const spark = new THREE.Mesh(mistSparkGeo, mistSparkMat);
        spark.position.copy(ar.mesh.position);
        spark.position.x += (Math.random() - 0.5) * 0.18;
        spark.position.y += (Math.random() - 0.5) * 0.18;
        group.add(spark);
        iceMistPool.push({ mesh: spark, life: 0, maxLife: 0.36 });
      }
      if (ar.t >= 1) {
        group.remove(ar.mesh);
        iceArrowPool.splice(i, 1);
        if (typeof ar.onHit === 'function') ar.onHit();
      }
    }
    for (let i = iceMistPool.length - 1; i >= 0; i--) {
      const ms = iceMistPool[i];
      ms.life += dt;
      const p = ms.life / ms.maxLife;
      ms.mesh.position.y += dt * 0.55;
      ms.mesh.rotation.y += dt * 7;
      ms.mesh.scale.setScalar(Math.max(0.01, (1 - p) * 1.15));
      if (p >= 1) {
        group.remove(ms.mesh);
        iceMistPool.splice(i, 1);
      }
    }

    // 8. 飞溅弹跳的 24 块 3D 冰屑更新
    for (let i = iceShardPool.length - 1; i >= 0; i--) {
      const sh = iceShardPool[i];
      sh.life += dt;
      sh.vy -= 11.8 * dt;
      sh.mesh.position.x += sh.vx * dt;
      sh.mesh.position.y += sh.vy * dt;
      sh.mesh.position.z += sh.vz * dt;
      if (sh.mesh.position.y < 0.08) {
        sh.mesh.position.y = 0.08;
        sh.vy = Math.abs(sh.vy) * 0.42;
        sh.vx *= 0.68;
        sh.vz *= 0.68;
      }
      sh.mesh.rotation.x += sh.rx * dt;
      sh.mesh.rotation.y += sh.ry * dt;
      const remain = 1 - sh.life / sh.maxLife;
      sh.mesh.scale.setScalar(Math.max(0.01, remain * 0.95));
      if (sh.life >= sh.maxLife) {
        group.remove(sh.mesh);
        iceShardPool.splice(i, 1);
      }
    }

    // 9. 命中冰环波扩散更新（预分配 6 槽位复用池）
    for (const rw of impactWavePool) {
      if (!rw.active) continue;
      rw.life += dt;
      const p = rw.life / rw.maxLife;
      rw.mesh.scale.setScalar(1 + p * 3.8);
      rw.mat.opacity = Math.max(0, (1 - p) * 0.9);
      if (p >= 1) {
        rw.active = false;
        rw.mesh.visible = false;
      }
    }

    // 10. 创意亮点 2：拔剑挥斩 + 弯月风压剑气 + 环形沙尘浪 + 70 枚红枫旋涡动画
    if (slashFxState.active) {
      slashFxState.timer += dt;
      const t = slashFxState.timer;
      const ox = slashFxState.originX;
      const oz = slashFxState.originZ;

      // 练习木剑 0.48s 凌厉挥弧后归架
      if (t < 0.52) {
        const sp = t / 0.52;
        const ang = -1.35 + sp * 2.75;
        slashSword.visible = true;
        slashSword.position.set(ox + 0.55 + Math.cos(ang) * 0.85, 1.38 + Math.sin(ang) * 0.25, oz + Math.sin(ang) * 0.72);
        slashSword.rotation.set(0.18, -ang, 0.24 - sp * 0.45);
      } else {
        slashSword.visible = false;
        heroRackSword.visible = true;
      }

      // 弯月风压剑气（0.08s..0.95s 向前掠出扩散）
      if (t >= 0.06 && t < 0.98) {
        const kp = (t - 0.06) / 0.92;
        slashMatMain.uniforms.uProgress.value = kp;
        slashMatMain.uniforms.uTime.value = elapsed;
        const flyDist = kp * 6.8;
        slashMeshMain.visible = true;
        slashMeshMain.position.set(ox + 1.15 + flyDist, 1.42 + kp * 0.22, oz - 0.25);
        slashMeshMain.rotation.set(0.32, 0.28, -0.25);
        slashMeshMain.scale.setScalar(0.75 + kp * 0.85);

        slashMeshEcho.visible = true;
        slashMeshEcho.position.set(ox + 0.65 + flyDist * 0.82, 1.32 + kp * 0.14, oz - 0.12);
        slashMeshEcho.rotation.set(0.45, 0.22, -0.18);
        slashMeshEcho.scale.setScalar(0.62 + kp * 0.72);
      } else {
        slashMeshMain.visible = false;
        slashMeshEcho.visible = false;
      }

      // 地面扩张环形白沙尘浪（0..1.25s）
      if (t < 1.25) {
        const dp = t / 1.25;
        dustRingMesh.visible = true;
        dustRingMesh.position.set(ox + 0.8 + dp * 1.4, 0.06, oz);
        dustRingMesh.scale.setScalar(0.6 + dp * 4.4);
        dustRingMat.opacity = Math.sin(dp * Math.PI) * 0.62;
      } else {
        dustRingMesh.visible = false;
      }

      // 70 枚红枫落叶旋涡（螺旋升腾扩散后优雅飘落）
      const vp = THREE.MathUtils.clamp(t / slashFxState.dur, 0, 1);
      vortexLeafMat.opacity = Math.sin(vp * Math.PI) * 0.95;
      for (let i = 0; i < VORTEX_LEAVES; i++) {
        const s = vortexLeafSeeds[i];
        const swirl = s.ang + t * s.spin;
        const r = s.rad + vp * 3.4 + Math.sin(t * 3.0 + s.phase) * 0.3;
        const y = Math.max(0.12, Math.sin(vp * Math.PI) * s.rise + Math.cos(t * 2.4 + s.phase) * 0.22);
        leafDummy.position.set(ox + 0.9 + vp * 2.2 + Math.cos(swirl) * r, y, oz + Math.sin(swirl) * r * 0.72);
        leafDummy.rotation.set(t * 4.5 + s.phase, swirl, Math.sin(t * 3.2 + s.phase));
        leafDummy.scale.setScalar(s.scale * (0.65 + Math.sin(vp * Math.PI) * 0.55));
        leafDummy.updateMatrix();
        vortexLeafInst.setMatrixAt(i, leafDummy.matrix);
      }
      vortexLeafInst.instanceMatrix.needsUpdate = true;

      if (t >= slashFxState.dur) {
        slashFxState.active = false;
        slashSword.visible = false;
        heroRackSword.visible = true;
        slashMeshMain.visible = false;
        slashMeshEcho.visible = false;
        dustRingMesh.visible = false;
        vortexLeafInst.visible = false;
      }
    }

    // 11. 雷纳德长椅手札翻页微动画与聚焦暖光
    if (noteFlipAnim > 0) {
      noteFlipAnim = Math.max(0, noteFlipAnim - dt * 1.45);
      const flipProgress = 1 - noteFlipAnim;
      flipPivot.rotation.z = flipProgress * Math.PI;
      notesFocusLight.intensity = 0.25 + Math.sin(flipProgress * Math.PI) * 2.4;
      notesMat.emissiveIntensity = 0.12 + Math.sin(flipProgress * Math.PI) * 0.65;
      if (noteFlipAnim <= 0.001) {
        flipLeaf.visible = false;
        flipPivot.rotation.z = 0;
        notesFocusLight.intensity = 0.25;
        notesMat.emissiveIntensity = 0.12;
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
global.__WORLD3D_SCENES__["training"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
