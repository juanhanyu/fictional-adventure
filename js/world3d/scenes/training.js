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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全读取共享 PBR 纹理通道（可选链兜底，共享贴图绝不写入 tracker.tex）
  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const ashlarPbr = safePbr('ashlar');
  const marblePbr = safePbr('marble');
  const walnutPbr = safePbr('walnut');
  const cobblePbr = safePbr('cobble');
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

  // 共享通用材质（全由 tracker 托管回收）
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfe7f2,
    map: worldTex?.stoneWall?.('porcelain') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.62, fallbackNorm: stoneNormFallback }),
    roughness: 0.66,
    metalness: 0.06,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    ...pbrProps(marblePbr, { normalScale: 0.36 }),
    roughness: 0.48,
    metalness: 0.1,
  }));
  const nicheRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8da6,
    map: worldTex?.stoneWall?.('porcelain') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.72, fallbackNorm: stoneNormFallback }),
    roughness: 0.84,
    metalness: 0.05,
  }));
  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2deee,
    ...pbrProps(ashlarPbr, { normalScale: 0.54, fallbackNorm: stoneNormFallback }),
    roughness: 0.58,
    metalness: 0.08,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5a3b25,
    map: worldTex?.woodPlanks?.('dark')?.map || null,
    ...pbrProps(walnutPbr, { normalScale: 0.58 }),
    roughness: 0.74,
    metalness: 0.05,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b623f,
    map: worldTex?.woodPlanks?.('warm')?.map || null,
    ...pbrProps(walnutPbr, { normalScale: 0.48 }),
    roughness: 0.68,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f2733,
    ...pbrProps(ironPbr, { normalScale: 0.42 }),
    roughness: 0.36,
    metalness: 0.86,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b263,
    ...pbrProps(ironPbr, { normalScale: 0.25 }),
    roughness: 0.3,
    metalness: 0.86,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    ...pbrProps(ironPbr, { normalScale: 0.2 }),
    roughness: 0.22,
    metalness: 0.88,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.42,
    metalness: 0.2,
  }));
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263c66,
    map: worldTex?.slateRoof?.('#243b67') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.48 }),
    roughness: 0.58,
    metalness: 0.16,
  }));
  const hempRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb69567,
    ...pbrProps(walnutPbr, { normalScale: 0.68 }),
    roughness: 0.94,
    metalness: 0.02,
  }));
  const leatherWrapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.62,
    metalness: 0.12,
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
    map: worldTex?.wetCobble?.()?.map || null,
    ...pbrProps(cobblePbr, { normalScale: 0.58 }),
    roughness: 0.86,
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
   * PASS 1 & 2 · 环场雪瓷校场石墙：倒角石压顶 + 石拱壁龛 + 哥特立柱墩 + 铁艺卷草矛头护栏
   * -------------------------------------------------------------------------- */
  const wallGroup = new THREE.Group();
  // 主墙阶梯式花岗岩勒脚与墙体主体
  const backWallPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.4, 0.28, 0.72)), quoinStoneMat);
  backWallPlinth.position.set(0, 0.14, -5.55);
  backWallPlinth.receiveShadow = true;
  const backWallBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 1.38, 0.54)), porcelainMat);
  backWallBase.position.set(0, 0.82, -5.55);
  backWallBase.castShadow = true;
  backWallBase.receiveShadow = true;

  // 真正倒角斜面石压顶（五边形双坡截面倒角压顶，带下方滴水线凹槽）
  const copingShape = new THREE.Shape();
  copingShape.moveTo(-0.38, 0);
  copingShape.lineTo(0.38, 0);
  copingShape.lineTo(0.38, 0.08);
  copingShape.lineTo(0.24, 0.21);
  copingShape.lineTo(-0.24, 0.21);
  copingShape.lineTo(-0.38, 0.08);
  copingShape.closePath();
  const copingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 37.4,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  }));
  copingGeo.rotateY(Math.PI * 0.5);
  copingGeo.translate(-18.7, 1.5, -5.55);
  const backWallCoping = new THREE.Mesh(copingGeo, porcelainTrimMat);
  backWallCoping.castShadow = true;
  backWallCoping.receiveShadow = true;

  const dripCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.1, 0.06, 0.64)), quoinStoneMat);
  dripCourse.position.set(0, 1.46, -5.55);
  wallGroup.add(backWallPlinth, backWallBase, dripCourse, backWallCoping);

  // 哥特立柱墩（带阶梯底座、扶壁翼、束柱棱边、檐口帽与四棱尖塔顶饰）
  const pillarXs = [-18.2, -13.2, -8.2, -3.2, 1.8, 6.8, 11.8, 16.8];
  const pierBaseLowerGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 1.14));
  const pierBaseUpperGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.22, 0.96));
  const pierCoreGeo = tracker.geo(new THREE.BoxGeometry(0.76, 1.82, 0.78));
  const pierShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 1.78, 8));
  const pierButtressGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.32, 0.28));
  const pierButtressCapGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.12, 0.34));
  const pierNeckGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.12, 0.9));
  const pierCorniceGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.18, 1.08));
  const pierPinnacleGeo = tracker.geo(new THREE.ConeGeometry(0.28, 0.62, 4));
  const pierFinialOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));

  // 壁龛与铁艺复用几何体
  const nicheBackGeo = tracker.geo(new THREE.BoxGeometry(1.16, 0.94, 0.1));
  const nicheJambGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 0.78, 8));
  const nicheArchGeo = tracker.geo(new THREE.TorusGeometry(0.56, 0.075, 8, 18, Math.PI));
  const nicheKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.24, 0.16));
  const nicheSillGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.11, 0.22));
  const nicheCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.16, 0.16));
  const nicheCrestGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.15, 0.06, 6));

  const fenceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.82, 6));
  const spearHeadGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.15, 4));
  const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.02, 6, 14, Math.PI * 1.45));
  const centerDiamondGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  pillarXs.forEach((px, idx) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, -5.55);

    const pBase1 = new THREE.Mesh(pierBaseLowerGeo, quoinStoneMat);
    pBase1.position.y = 0.12;
    pBase1.receiveShadow = true;
    const pBase2 = new THREE.Mesh(pierBaseUpperGeo, porcelainTrimMat);
    pBase2.position.y = 0.34;
    const pCore = new THREE.Mesh(pierCoreGeo, porcelainMat);
    pCore.position.y = 1.24;
    pCore.castShadow = true;
    pCore.receiveShadow = true;

    // 柱身四角哥特附柱（形成精致束柱轮廓）
    [[-0.34, 0.34], [0.34, 0.34], [-0.34, -0.34], [0.34, -0.34]].forEach(([cx, cz]) => {
      const sh = new THREE.Mesh(pierShaftGeo, porcelainTrimMat);
      sh.position.set(cx, 1.24, cz);
      pier.add(sh);
    });

    // 正面阶梯扶壁翼墩（面向演武场形成厚重光影进深）
    const buttress = new THREE.Mesh(pierButtressGeo, quoinStoneMat);
    buttress.position.set(0, 0.72, 0.44);
    buttress.castShadow = true;
    const buttressSlope = new THREE.Mesh(pierButtressCapGeo, porcelainTrimMat);
    buttressSlope.position.set(0, 1.4, 0.44);
    buttressSlope.rotation.x = 0.42;

    // 檐口颈线、外挑倒角帽盖与哥特四棱尖塔顶饰
    const pNeck = new THREE.Mesh(pierNeckGeo, quoinStoneMat);
    pNeck.position.y = 2.18;
    const pCornice = new THREE.Mesh(pierCorniceGeo, porcelainTrimMat);
    pCornice.position.y = 2.32;
    pCornice.castShadow = true;
    const pCapSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.14, 0.84)), quoinStoneMat);
    pCapSlope.position.y = 2.46;
    const pinnacle = new THREE.Mesh(pierPinnacleGeo, porcelainTrimMat);
    pinnacle.position.y = 2.82;
    pinnacle.rotation.y = Math.PI * 0.25;
    pinnacle.castShadow = true;
    const orb = new THREE.Mesh(pierFinialOrbGeo, brassMat);
    orb.position.y = 3.16;

    pier.add(pBase1, pBase2, pCore, buttress, buttressSlope, pNeck, pCornice, pCapSlope, pinnacle, orb);
    wallGroup.add(pier);

    // 柱间：石拱壁龛 + 精雕卷草矛头铁艺护栏
    if (idx < pillarXs.length - 1) {
      const nextX = pillarXs[idx + 1];
      const midX = (px + nextX) * 0.5;
      const span = nextX - px - 0.82;

      // (A) 墙体正面石拱壁龛（凹框 + 双侧石柱 + 半圆石拱券 + 锁心石 + 凸出石窗台 + 家族纹章盾）
      const niche = new THREE.Group();
      niche.position.set(midX, 0, -5.28);
      const nBack = new THREE.Mesh(nicheBackGeo, nicheRecessMat);
      nBack.position.set(0, 0.82, -0.02);
      const nSill = new THREE.Mesh(nicheSillGeo, porcelainTrimMat);
      nSill.position.set(0, 0.34, 0.08);
      const nCorbelL = new THREE.Mesh(nicheCorbelGeo, quoinStoneMat);
      nCorbelL.position.set(-0.48, 0.22, 0.06);
      const nCorbelR = new THREE.Mesh(nicheCorbelGeo, quoinStoneMat);
      nCorbelR.position.set(0.48, 0.22, 0.06);
      const nJambL = new THREE.Mesh(nicheJambGeo, porcelainTrimMat);
      nJambL.position.set(-0.56, 0.76, 0.05);
      const nJambR = new THREE.Mesh(nicheJambGeo, porcelainTrimMat);
      nJambR.position.set(0.56, 0.76, 0.05);
      const nArch = new THREE.Mesh(nicheArchGeo, porcelainTrimMat);
      nArch.position.set(0, 1.12, 0.06);
      const nKey = new THREE.Mesh(nicheKeystoneGeo, quoinStoneMat);
      nKey.position.set(0, 1.66, 0.09);
      const nCrest = new THREE.Mesh(nicheCrestGeo, idx % 2 === 0 ? royalBlueMat : brassMat);
      nCrest.rotation.x = Math.PI * 0.5;
      nCrest.position.set(0, 0.86, 0.04);
      const nCrestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.022, 6, 12)), brassMat);
      nCrestRim.position.set(0, 0.86, 0.06);
      niche.add(nBack, nSill, nCorbelL, nCorbelR, nJambL, nJambR, nArch, nKey, nCrest, nCrestRim);
      wallGroup.add(niche);

      // (B) 柱间哥特铁艺护栏（上下横轨 + 9 根立杆 + 矛头 + 对称卷草涡纹 + 中心蓝金菱结）
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.055, 0.055)), ironMat);
      topRail.position.set(midX, 2.38, -5.55);
      const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.04, 0.045)), ironMat);
      midRail.position.set(midX, 1.76, -5.55);
      wallGroup.add(topRail, midRail);

      for (let b = -4; b <= 4; b++) {
        const bx = midX + b * (span / 9.2);
        const bar = new THREE.Mesh(fenceBarGeo, ironMat);
        bar.position.set(bx, 2.04, -5.55);
        const spear = new THREE.Mesh(spearHeadGeo, b === 0 ? brassMat : ironMat);
        spear.position.set(bx, 2.52, -5.55);
        wallGroup.add(bar, spear);
      }
      // 中央对称锻铁卷草与菱形铜徽
      [-0.22, 0.22].forEach((sx) => {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(midX + sx, 2.08, -5.55);
        sc.rotation.z = sx < 0 ? 0.55 : -2.6;
        wallGroup.add(sc);
      });
      const cDiamond = new THREE.Mesh(centerDiamondGeo, brassMat);
      cDiamond.position.set(midX, 2.08, -5.55);
      cDiamond.scale.set(0.85, 1.25, 0.5);
      wallGroup.add(cDiamond);
    }
  });

  // 东西两侧转角矮石墙翼段（围合校场两翼边界，严格避让出口通道与晶碑）
  [
    { x: -18.2, z: -4.25, len: 2.6 },
    { x: 16.8, z: -4.0, len: 3.1 },
    { x: 18.6, z: 3.55, len: 2.8 },
  ].forEach((sw) => {
    const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 1.34, sw.len)), porcelainMat);
    seg.position.set(sw.x, 0.67, sw.z);
    seg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.18, sw.len + 0.16)), porcelainTrimMat);
    cap.position.set(sw.x, 1.43, sw.z);
    wallGroup.add(seg, cap);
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

  // 3 座包铁缠绳木桩靶台（x: 5.8, 7.6, 9.4, z: -3.75）
  const stakePositions = [5.8, 7.6, 9.4];
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 5));
  const ropeCoilGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.025, 6, 16));
  const ropeCoilUpperGeo = tracker.geo(new THREE.TorusGeometry(0.196, 0.024, 6, 16));

  stakePositions.forEach((sx, idx) => {
    const st = new THREE.Group();
    st.position.set(sx, 0, -3.75);

    // 十字厚重方木底座 + 四端锻铁铆钉角码
    const baseBeamX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.12, 0.24)), darkWalnutMat);
    baseBeamX.position.y = 0.06;
    baseBeamX.receiveShadow = true;
    const baseBeamZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.96)), darkWalnutMat);
    baseBeamZ.position.y = 0.06;
    baseBeamZ.receiveShadow = true;
    st.add(baseBeamX, baseBeamZ);

    // 主木桩体 + 顶部包铁防裂帽箍
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.215, 1.72, 12)), darkWalnutMat);
    post.position.y = 0.88;
    post.castShadow = true;
    const postTopCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.05, 12)), ironMat);
    postTopCap.position.y = 1.74;
    st.add(post, postTopCap);

    // 多圈紧密螺旋缠绕粗麻护绳段（中下段打击缓冲带）
    for (let r = 0; r < 7; r++) {
      const coil = new THREE.Mesh(r < 4 ? ropeCoilGeo : ropeCoilUpperGeo, hempRopeMat);
      coil.rotation.x = Math.PI * 0.5 + 0.05;
      coil.position.y = 0.52 + r * 0.044;
      st.add(coil);
    }
    // 顶部收束麻绳三圈
    for (let r = 0; r < 3; r++) {
      const coilTop = new THREE.Mesh(ropeCoilUpperGeo, hempRopeMat);
      coilTop.rotation.x = Math.PI * 0.5 - 0.04;
      coilTop.position.y = 1.44 + r * 0.042;
      st.add(coilTop);
    }

    // 三道带立体锻铁铆钉的厚重包铁箍
    [0.44, 0.88, 1.36, 1.66].forEach((by, bIdx) => {
      const bandR = bIdx === 0 ? 0.222 : 0.212;
      const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bandR, bandR, 0.075, 14)), ironMat);
      band.position.y = by;
      st.add(band);
      for (let rv = 0; rv < 8; rv++) {
        const ra = (rv / 8) * Math.PI * 2;
        const rivet = new THREE.Mesh(rivetGeo, silverMat);
        rivet.position.set(Math.cos(ra) * (bandR + 0.008), by, Math.sin(ra) * (bandR + 0.008));
        st.add(rivet);
      }
    });

    // 四向斜撑木条 + 铁箍固定片
    for (let leg = 0; leg < 4; leg++) {
      const a = (leg / 4) * Math.PI * 2;
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.72, 0.1)), warmWoodMat);
      brace.position.set(Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3);
      brace.rotation.set(Math.sin(a) * 0.58, 0, -Math.cos(a) * 0.58);
      brace.castShadow = true;
      const shoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.05, 0.14)), ironMat);
      shoe.position.set(Math.cos(a) * 0.43, 0.13, Math.sin(a) * 0.43);
      st.add(brace, shoe);
    }

    // 圆形木靶牌 + 背面加固木衬与包铁外环
    const boardY = 1.15 + (idx === 1 ? 0.12 : 0);
    const board = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.085, 22)), targetDiscMat);
    board.rotation.x = Math.PI * 0.5;
    board.position.set(0, boardY, 0.25);
    board.castShadow = true;
    const boardRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.465, 0.026, 8, 24)), ironMat);
    boardRim.position.set(0, boardY, 0.25);
    const boardBackCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.11, 0.06)), darkWalnutMat);
    boardBackCross.position.set(0, boardY, 0.19);
    st.add(board, boardRim, boardBackCross);
    group.add(st);
  });

  // 中世纪骑士缠绳练剑木人桩（Pell / 击打桩，位于 x: 12.6, z: -3.55）
  const pellDummy = new THREE.Group();
  pellDummy.position.set(12.6, 0, -3.55);
  const pellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.56, 0.18, 8)), porcelainTrimMat);
  pellBase.position.y = 0.09;
  const pellCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.21, 1.98, 12)), darkWalnutMat);
  pellCore.position.y = 1.06;
  pellCore.castShadow = true;
  const pellCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), ironMat);
  pellCap.position.y = 2.02;
  pellDummy.add(pellBase, pellCore, pellCap);
  // 双段厚实麻绳缠绕击打区 + 铆钉包铁箍
  [0.72, 1.32].forEach((baseY) => {
    for (let r = 0; r < 6; r++) {
      const rc = new THREE.Mesh(ropeCoilUpperGeo, hempRopeMat);
      rc.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.05 : -0.04);
      rc.position.y = baseY + r * 0.043;
      pellDummy.add(rc);
    }
  });
  [0.58, 1.08, 1.66, 1.96].forEach((by) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.205, 0.205, 0.065, 12)), ironMat);
    band.position.y = by;
    pellDummy.add(band);
  });
  // 斜插格挡训练木臂（两根短击打臂 + 端头包铁帽）
  [[-0.36, 1.52, 0.16, 0.42, 0.25], [0.36, 1.24, 0.18, -0.35, -0.3]].forEach(([ax, ay, az, rz, rx]) => {
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.058, 0.72, 8)), warmWoodMat);
    arm.position.set(ax, ay, az);
    arm.rotation.set(rx, 0, rz + Math.PI * 0.5);
    arm.castShadow = true;
    pellDummy.add(arm);
  });
  group.add(pellDummy);

  // 稻草人靶（绑着多层粗麻绳与铆钉皮革护肩，位于 x: 11.2, z: -3.45）
  const scarecrow = new THREE.Group();
  scarecrow.position.set(11.2, 0, -3.45);
  const strawMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.92 }));
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f7454, roughness: 0.88 }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.65, metalness: 0.15 }));

  const scPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 2.28, 8)), darkWalnutMat);
  scPole.position.y = 1.14;
  const scPoleBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 10)), ironMat);
  scPoleBand.position.y = 0.48;
  const scCross = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 1.54, 8)), darkWalnutMat);
  scCross.rotation.z = Math.PI * 0.5;
  scCross.position.y = 1.68;
  const scTorso = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.23, 0.94, 10)), burlapMat);
  scTorso.position.y = 1.46;
  scTorso.castShadow = true;
  const scHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 10, 8)), strawMat);
  scHead.position.y = 2.15;
  // 腰部与颈部多圈粗麻绳捆束 + 胸前训练木靶牌
  [1.24, 1.32, 1.4, 1.94].forEach((ry, ri) => {
    const rBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ri === 3 ? 0.14 : 0.275, 0.028, 6, 16)), hempRopeMat);
    rBand.rotation.x = Math.PI * 0.5;
    rBand.position.y = ry;
    scarecrow.add(rBand);
  });
  const scChestPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.36, 0.06)), warmWoodMat);
  scChestPlate.position.set(0, 1.54, 0.27);
  // 袖口探出的金色麦秸束
  [-0.74, 0.74].forEach((sx) => {
    const tuft = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.28, 6)), strawMat);
    tuft.position.set(sx, 1.68, 0);
    tuft.rotation.z = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    scarecrow.add(tuft);
  });
  // 破旧铆钉皮革护肩
  const scPauldronL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), leatherMat);
  scPauldronL.position.set(-0.34, 1.76, 0);
  scPauldronL.rotation.z = 0.45;
  const scPauldronR = scPauldronL.clone();
  scPauldronR.position.x = 0.34;
  scPauldronR.rotation.z = -0.45;
  const scStudL = new THREE.Mesh(rivetGeo, brassMat);
  scStudL.position.set(-0.38, 1.84, 0.16);
  const scStudR = new THREE.Mesh(rivetGeo, brassMat);
  scStudR.position.set(0.38, 1.84, 0.16);
  scarecrow.add(scPole, scPoleBand, scCross, scTorso, scHead, scChestPlate, scPauldronL, scPauldronR, scStudL, scStudR);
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
   * PASS 1 & 2 · 中景核心设施 2：精雕榫卯木质兵器架阵列（横梁斜撑 + 立体训练剑盾，x: -7.8, z: -3.6）
   * -------------------------------------------------------------------------- */
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-7.8, 0, -3.6);

  // 橡木榫卯双层主架（A字双腿 + 底部承板 + 45°角斜撑 + 背面交叉X斜撑 + 包铁角码 + 剑托齿条）
  [-1.26, 1.26].forEach((rx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 1.06)), darkWalnutMat);
    foot.position.set(rx, 0.07, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    // 前后微倾 A 字形立柱腿
    const legFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.08, 0.14)), darkWalnutMat);
    legFront.position.set(rx, 1.04, 0.18);
    legFront.rotation.x = -0.09;
    legFront.castShadow = true;
    const legBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.08, 0.14)), darkWalnutMat);
    legBack.position.set(rx, 1.04, -0.18);
    legBack.rotation.x = 0.09;
    legBack.castShadow = true;
    // 侧面木横档与角斜撑
    const sideTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.1, 0.56)), warmWoodMat);
    sideTie.position.set(rx, 1.08, 0);
    const kneeFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.48, 0.09)), warmWoodMat);
    kneeFront.position.set(rx, 0.3, 0.34);
    kneeFront.rotation.x = 0.68;
    const kneeBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.48, 0.09)), warmWoodMat);
    kneeBack.position.set(rx, 0.3, -0.34);
    kneeBack.rotation.x = -0.68;
    // 顶部包铁加固箍与立柱帽
    const capBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.12, 0.36)), darkWalnutMat);
    capBlock.position.set(rx, 2.09, 0);
    const ironBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.38)), ironMat);
    ironBracket.position.set(rx, 1.92, 0);
    rackGroup.add(foot, legFront, legBack, sideTie, kneeFront, kneeBack, capBlock, ironBracket);
  });

  // 三道主横梁 + 顶部雕花檐梁 + 底部兵器承托板
  const bottomTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.08, 0.62)), darkWalnutMat);
  bottomTray.position.set(0, 0.2, 0);
  bottomTray.receiveShadow = true;
  rackGroup.add(bottomTray);

  [0.54, 1.24, 1.94].forEach((ry, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.12, 0.15)), warmWoodMat);
    bar.position.set(0, ry, 0);
    bar.castShadow = true;
    rackGroup.add(bar);
    // 横梁两端角斜撑（knee braces）
    if (idx > 0) {
      [-1.02, 1.02].forEach((bx) => {
        const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.08, 0.08)), darkWalnutMat);
        brace.position.set(bx, ry - 0.18, 0);
        brace.rotation.z = bx < 0 ? 0.72 : -0.72;
        rackGroup.add(brace);
      });
    }
  });
  // 顶部雕花檐板与中央维斯特利亚锻铁小盾徽
  const crestBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.16, 0.2)), darkWalnutMat);
  crestBeam.position.set(0, 2.12, 0);
  const rackEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.06, 6)), royalBlueMat);
  rackEmblem.rotation.x = Math.PI * 0.5;
  rackEmblem.position.set(0, 2.12, 0.11);
  const rackEmblemRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.02, 6, 12)), brassMat);
  rackEmblemRim.position.set(0, 2.12, 0.12);
  rackGroup.add(crestBeam, rackEmblem, rackEmblemRim);

  // 背面交叉 X 型稳固木斜撑 + 中心铁铆钉压板
  [-0.56, 0.56].forEach((rotZ) => {
    const xBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.085, 0.065)), darkWalnutMat);
    xBrace.position.set(0, 1.24, -0.14);
    xBrace.rotation.z = rotZ;
    rackGroup.add(xBrace);
  });
  const xPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.2, 0.09)), ironMat);
  xPlate.position.set(0, 1.24, -0.14);
  rackGroup.add(xPlate);

  // 左右剑托木钩齿（精准承托 4 柄水平训练剑）
  [-0.46, 0.52].forEach((cx) => {
    [0.74, 0.98, 1.44, 1.68].forEach((cy) => {
      const hook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.06, 0.22)), warmWoodMat);
      hook.position.set(cx, cy, 0.12);
      const lip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.05)), ironMat);
      lip.position.set(cx, cy + 0.03, 0.22);
      rackGroup.add(hook, lip);
    });
  });

  // 构建精雕立体训练剑（菱形脊线锥尖剑刃 + 弧翼护手 + 护手铜徽 + 缠革棱柄 + 多面配重球）
  function buildPracticeSword(len = 1.28) {
    const sw = new THREE.Group();
    const bladeLen = len * 0.78;
    // 剑刃主体（双棱面菱形脊线感：主刃体 + 脊线加强棱 + 锥化剑尖）
    const bladeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bladeLen * 0.84, 0.064, 0.022)), warmWoodMat);
    bladeBody.position.x = bladeLen * 0.34;
    const bladeSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bladeLen * 0.78, 0.026, 0.034)), darkWalnutMat);
    bladeSpine.position.x = bladeLen * 0.31;
    const bladeTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, bladeLen * 0.22, 4)), warmWoodMat);
    bladeTip.rotation.z = -Math.PI * 0.5;
    bladeTip.rotation.x = Math.PI * 0.25;
    bladeTip.scale.set(1, 1, 0.45);
    bladeTip.position.x = bladeLen * 0.85;
    // 训练安全钝头银包帽
    const safetyTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.02, 6, 6)), leatherWrapMat);
    safetyTip.position.x = bladeLen * 0.96;

    // 弧形翼状锻铁护手（主体横档 + 两侧微翘翼端 + 端球 + 中央护手雨挡铜徽）
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.12, 0.072)), ironMat);
    guardCenter.position.x = -len * 0.12;
    const guardWingUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.13, 0.046)), ironMat);
    guardWingUp.position.set(-len * 0.105, 0.105, 0);
    guardWingUp.rotation.z = -0.24;
    const guardWingDn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.13, 0.046)), ironMat);
    guardWingDn.position.set(-len * 0.105, -0.105, 0);
    guardWingDn.rotation.z = 0.24;
    const guardKnobUp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
    guardKnobUp.position.set(-len * 0.088, 0.172, 0);
    const guardKnobDn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), brassMat);
    guardKnobDn.position.set(-len * 0.088, -0.172, 0);
    const ecusson = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
    ecusson.position.set(-len * 0.115, 0, 0);
    ecusson.scale.set(0.6, 1.0, 1.15);

    // 梭形缠革剑柄 + 4 道缠皮凸棱环
    const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.03, 0.27, 8)), royalBlueMat);
    hilt.rotation.z = Math.PI * 0.5;
    hilt.position.x = -len * 0.275;
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.029, 0.007, 6, 10)), leatherWrapMat);
      rib.rotation.y = Math.PI * 0.5;
      rib.position.x = -len * 0.195 - r * 0.056;
      sw.add(rib);
    }

    // 多面菱形银铜配重球（faceted pommel）+ 尾部铆钉珠
    const pommelCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.024, 0.035, 8)), brassMat);
    pommelCollar.rotation.z = Math.PI * 0.5;
    pommelCollar.position.x = -len * 0.39;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 1)), silverMat);
    pommel.position.x = -len * 0.435;
    pommel.scale.set(1.18, 0.92, 0.85);
    const peen = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), brassMat);
    peen.position.x = -len * 0.495;

    sw.add(
      bladeBody, bladeSpine, bladeTip, safetyTip,
      guardCenter, guardWingUp, guardWingDn, guardKnobUp, guardKnobDn, ecusson,
      hilt, pommelCollar, pommel, peen
    );
    return sw;
  }

  const rackSwords = [];
  [[0.78, 0.15, 1.32], [1.02, 0.16, 1.18], [1.48, 0.15, 1.38], [1.72, 0.16, 1.22]].forEach(([sy, sz, sl]) => {
    const sw = buildPracticeSword(sl);
    sw.position.set(-0.08, sy, sz);
    rackGroup.add(sw);
    rackSwords.push(sw);
  });
  // 第 2 柄作为挥斩互动时隐藏/抽出的主角木剑
  const heroRackSword = rackSwords[2];

  // 两柄斜立银饰长枪（带铜箍、矛翼、皇家蓝穗饰与包铁枪镦）
  [-1.55, 1.56].forEach((sx, i) => {
    const spear = new THREE.Group();
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 2.85, 8)), darkWalnutMat);
    shaft.position.y = 1.42;
    const buttCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.16, 6)), ironMat);
    buttCap.rotation.x = Math.PI;
    buttCap.position.y = 0.08;
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.1, 8)), brassMat);
    collar.position.y = 2.82;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.4, 4)), silverMat);
    tip.position.y = 3.04;
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.04, 0.03)), ironMat);
    wing.position.y = 2.85;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.022, 0.24, 6)), royalBlueMat);
    tassel.position.y = 2.7;
    spear.add(shaft, buttCap, collar, tip, wing, tassel);
    spear.position.set(sx, 0, -0.15);
    spear.rotation.z = i === 0 ? 0.12 : -0.11;
    rackGroup.add(spear);
  });

  // 左侧两面精雕立体骑士训练盾（一面中世纪熨斗形骑士盾 Heater Shield + 一面放射铁肋包铁圆盾 Buckler）
  const heaterShape = new THREE.Shape();
  heaterShape.moveTo(-0.36, 0.46);
  heaterShape.lineTo(0.36, 0.46);
  heaterShape.lineTo(0.36, 0.08);
  heaterShape.quadraticCurveTo(0.32, -0.28, 0, -0.5);
  heaterShape.quadraticCurveTo(-0.32, -0.28, -0.36, 0.08);
  heaterShape.closePath();
  const heaterGeo = tracker.geo(new THREE.ExtrudeGeometry(heaterShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  const heaterShield = new THREE.Group();
  const hBody = new THREE.Mesh(heaterGeo, royalBlueMat);
  hBody.castShadow = true;
  const hCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.88, 0.025)), silverMat);
  hCrossV.position.set(0, 0.0, 0.075);
  const hCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.08, 0.025)), silverMat);
  hCrossH.position.set(0, 0.16, 0.075);
  const hBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 1)), brassMat);
  hBoss.position.set(0, 0.16, 0.105);
  hBoss.scale.set(1, 1, 0.55);
  const hTrimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.05, 0.08)), ironMat);
  hTrimTop.position.set(0, 0.46, 0.03);
  heaterShield.add(hBody, hCrossV, hCrossH, hBoss, hTrimTop);
  heaterShield.position.set(-2.12, 0.52, 0.28);
  heaterShield.rotation.set(-0.24, 0.36, 0.04);
  rackGroup.add(heaterShield);

  const buckler = new THREE.Group();
  const bDisc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.065, 20)), darkWalnutMat);
  bDisc.rotation.x = Math.PI * 0.5;
  bDisc.castShadow = true;
  const bFace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.015, 20)), royalBlueMat);
  bFace.rotation.x = Math.PI * 0.5;
  bFace.position.z = 0.035;
  const bRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.042, 8, 22)), ironMat);
  const bBoss = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.11, 10)), silverMat);
  bBoss.rotation.x = Math.PI * 0.5;
  bBoss.position.z = 0.068;
  buckler.add(bDisc, bFace, bRim, bBoss);
  // 放射铁肋与外圈黄铜铆钉
  for (let ri = 0; ri < 4; ri++) {
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.034, 0.02)), ironMat);
    spoke.rotation.z = (ri / 4) * Math.PI;
    spoke.position.z = 0.042;
    buckler.add(spoke);
  }
  for (let rv = 0; rv < 8; rv++) {
    const ra = (rv / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(rivetGeo, brassMat);
    stud.position.set(Math.cos(ra) * 0.37, Math.sin(ra) * 0.37, 0.046);
    buckler.add(stud);
  }
  buckler.position.set(-1.74, 0.44, 0.52);
  buckler.rotation.set(-0.28, 0.12, 0);
  rackGroup.add(buckler);

  // 右侧双箍木制剑鞘桶（内插带护手与配重球的备用练习剑）与束口练武沙袋
  const bucket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 14)), darkWalnutMat);
  bucket.position.set(2.05, 0.36, 0.24);
  bucket.castShadow = true;
  [0.2, 0.56].forEach((by, bi) => {
    const br = bi === 0 ? 0.285 : 0.312;
    const bBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(br, br, 0.055, 14)), ironMat);
    bBand.position.set(2.05, by, 0.24);
    rackGroup.add(bBand);
  });
  rackGroup.add(bucket);
  for (let k = 0; k < 3; k++) {
    const spareSw = buildPracticeSword(1.06);
    spareSw.position.set(1.96 + k * 0.09, 0.72, 0.22 + (k % 2) * 0.08);
    spareSw.rotation.set(0.08 * (k - 1), k * 0.55, -Math.PI * 0.5 + (k - 1) * 0.14);
    rackGroup.add(spareSw);
  }
  const sandbag = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.76, 10)), burlapMat);
  sandbag.position.set(2.65, 0.38, 0.12);
  sandbag.rotation.z = 0.12;
  const sandbagTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.026, 6, 14)), hempRopeMat);
  sandbagTie.rotation.x = Math.PI * 0.5;
  sandbagTie.position.set(2.61, 0.66, 0.12);
  rackGroup.add(sandbag, sandbagTie);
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

  // 远景：维斯特利亚公爵府哥特主堡立体建筑立面（窗套 + 交错隅石 + 曼萨德石板瓦屋顶 + 老虎窗，z: -24.5）
  const manorSilhouette = new THREE.Group();
  manorSilhouette.position.set(-4.5, 0, -24.5);
  const distWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd3dfef,
    map: worldTex?.stoneWall?.('porcelain') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.52, fallbackNorm: stoneNormFallback }),
    roughness: 0.72,
    metalness: 0.06,
  }));
  const distTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    ...pbrProps(marblePbr, { normalScale: 0.3 }),
    roughness: 0.54,
    metalness: 0.1,
  }));
  const distPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aaec7,
    ...pbrProps(ashlarPbr, { normalScale: 0.6 }),
    roughness: 0.8,
    metalness: 0.06,
  }));
  const distWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  }));

  // 辅助函数：立面立体交错隅石列（alternating long-and-short ashlar quoins）
  const addQuoinColumn = (parent, x, z, yStart, yEnd, sideX = 1, sideZ = 1) => {
    const step = 0.78;
    const count = Math.floor((yEnd - yStart) / step);
    for (let i = 0; i < count; i++) {
      const longX = i % 2 === 0;
      const qW = longX ? 0.62 : 0.38;
      const qD = longX ? 0.38 : 0.62;
      const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qW, 0.58, qD)), distTrimMat);
      q.position.set(x + sideX * (0.08 - qW * 0.5), yStart + i * step + 0.32, z + sideZ * (0.08 - qD * 0.5));
      parent.add(q);
    }
  };

  // 辅助函数：带深凹窗洞、石窗台、双侧窗套柱、尖拱眉檐与十字窗棂的立体哥特窗
  const addManorWindow = (parent, x, y, z, w = 1.25, h = 2.25) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    // 深嵌玻璃窗格
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w, h)), distWindowMat);
    pane.position.z = -0.06;
    // 立体石窗框与双侧附柱
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.18, h + 0.14, 0.26));
    const jL = new THREE.Mesh(jambGeo, distTrimMat);
    jL.position.set(-w * 0.5 - 0.08, 0, 0.04);
    const jR = new THREE.Mesh(jambGeo, distTrimMat);
    jR.position.set(w * 0.5 + 0.08, 0, 0.04);
    // 凸出窗台与双托座
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.48, 0.18, 0.34)), distTrimMat);
    sill.position.set(0, -h * 0.5 - 0.1, 0.1);
    [-w * 0.38, w * 0.38].forEach((bx) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 0.22)), distPlinthMat);
      br.position.set(bx, -h * 0.5 - 0.26, 0.08);
      wg.add(br);
    });
    // 顶部石过梁 + 尖拱滴水眉檐 + 锁心石
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.44, 0.2, 0.3)), distTrimMat);
    lintel.position.set(0, h * 0.5 + 0.1, 0.08);
    const hoodL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.68, 0.14, 0.24)), distTrimMat);
    hoodL.position.set(-w * 0.26, h * 0.5 + 0.34, 0.1);
    hoodL.rotation.z = 0.46;
    const hoodR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.68, 0.14, 0.24)), distTrimMat);
    hoodR.position.set(w * 0.26, h * 0.5 + 0.34, 0.1);
    hoodR.rotation.z = -0.46;
    const key = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.3, 0.26)), distTrimMat);
    key.position.set(0, h * 0.5 + 0.42, 0.12);
    // 立体十字石窗棂
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, h, 0.12)), distTrimMat);
    mullion.position.z = 0.02;
    const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.08, 0.12)), distTrimMat);
    transom.position.set(0, h * 0.14, 0.02);
    wg.add(pane, jL, jR, sill, lintel, hoodL, hoodR, key, mullion, transom);
    parent.add(wg);
  };

  // (1) 主堡长翼底座勒脚 + 墙体 + 水平层间腰线 + 多层挑出雕花檐口
  const mainPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.2, 1.45, 5.8)), distPlinthMat);
  mainPlinth.position.set(0, 0.72, 0);
  const mainWing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.4, 8.6, 5.4)), distWallMat);
  mainWing.position.set(0, 5.4, 0);
  const mainStringcourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.9, 0.28, 5.8)), distTrimMat);
  mainStringcourse.position.set(0, 5.35, 0);
  const mainCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.4, 0.42, 6.1)), distTrimMat);
  mainCornice.position.set(0, 9.78, 0);
  manorSilhouette.add(mainPlinth, mainWing, mainStringcourse, mainCornice);

  // 檐口下密集石托座（corbel table）
  const corbelUnitGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.36));
  for (let cx = -10.8; cx <= 10.8; cx += 0.9) {
    const cb = new THREE.Mesh(corbelUnitGeo, distPlinthMat);
    cb.position.set(cx, 9.42, 2.84);
    manorSilhouette.add(cb);
  }

  // (2) 中心前凸礼仪主廊（Avant-corps pavilion）+ 三角雕花山墙 + 玫瑰花窗
  const centerPavilion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.6, 10.6, 6.5)), distWallMat);
  centerPavilion.position.set(0, 5.3, 0.55);
  const centerCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.38, 7.0)), distTrimMat);
  centerCornice.position.set(0, 10.65, 0.55);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-4.0, 0);
  pedimentShape.lineTo(4.0, 0);
  pedimentShape.lineTo(0, 3.1);
  pedimentShape.closePath();
  const pedimentGeo = tracker.geo(new THREE.ExtrudeGeometry(pedimentShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  }));
  const pediment = new THREE.Mesh(pedimentGeo, distTrimMat);
  pediment.position.set(0, 10.75, 2.45);
  // 山墙中央哥特玫瑰窗
  const roseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.14, 10, 24)), distTrimMat);
  roseRing.position.set(0, 12.05, 3.92);
  const roseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.86, 20)), distWindowMat);
  roseGlass.position.set(0, 12.05, 3.88);
  const roseCrossA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.09, 0.12)), distTrimMat);
  roseCrossA.position.set(0, 12.05, 3.94);
  const roseCrossB = roseCrossA.clone();
  roseCrossB.rotation.z = Math.PI * 0.5;
  manorSilhouette.add(centerPavilion, centerCornice, pediment, roseRing, roseGlass, roseCrossA, roseCrossB);

  // 主翼与前凸主廊四角立体交错隅石
  addQuoinColumn(manorSilhouette, -11.2, 2.7, 1.4, 9.5, -1, 1);
  addQuoinColumn(manorSilhouette, 11.2, 2.7, 1.4, 9.5, 1, 1);
  addQuoinColumn(manorSilhouette, -3.8, 3.8, 1.4, 10.5, -1, 1);
  addQuoinColumn(manorSilhouette, 3.8, 3.8, 1.4, 10.5, 1, 1);

  // (3) 真正多层坡面曼萨德石板瓦屋顶（告别大圆锥！）+ 屋脊铁艺脊饰 + 5 座老虎窗 + 石砌烟囱
  const mansardProfile = new THREE.Shape();
  mansardProfile.moveTo(-3.2, 0);
  mansardProfile.lineTo(3.2, 0);
  mansardProfile.lineTo(2.15, 2.85);
  mansardProfile.lineTo(0, 4.15);
  mansardProfile.lineTo(-2.15, 2.85);
  mansardProfile.closePath();
  const mainRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(mansardProfile, {
    depth: 22.8,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.12,
    bevelSegments: 2,
  }));
  mainRoofGeo.rotateY(Math.PI * 0.5);
  mainRoofGeo.translate(-11.4, 9.92, 0);
  const mainRoof = new THREE.Mesh(mainRoofGeo, slateRoofMat);
  const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.6, 0.24, 0.34)), distTrimMat);
  ridgeCap.position.set(0, 14.12, 0);
  const ridgeCrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.2, 0.42, 0.08)), ironMat);
  ridgeCrest.position.set(0, 14.42, 0);
  manorSilhouette.add(mainRoof, ridgeCap, ridgeCrest);

  // 坡面 4 座对称哥特老虎窗（Dormers）+ 2 座高耸石砌雕花烟囱
  [-8.6, -5.8, 5.8, 8.6].forEach((dx) => {
    const dorm = new THREE.Group();
    dorm.position.set(dx, 10.75, 2.48);
    const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 1.72, 1.55)), distWallMat);
    const dRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.12, 1.25, 4)), slateRoofMat);
    dRoof.rotation.y = Math.PI * 0.25;
    dRoof.position.set(0, 1.46, 0);
    const dWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 1.12)), distWindowMat);
    dWin.position.set(0, -0.05, 0.79);
    const dFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.32, 0.12)), distTrimMat);
    dFrame.position.set(0, -0.05, 0.72);
    dorm.add(dBody, dRoof, dFrame, dWin);
    manorSilhouette.add(dorm);
  });
  [-7.2, 7.2].forEach((chx) => {
    const chim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 3.6, 1.15)), distPlinthMat);
    chim.position.set(chx, 14.2, -0.6);
    const chimCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 1.42)), distTrimMat);
    chimCap.position.set(chx, 16.05, -0.6);
    manorSilhouette.add(chim, chimCap);
  });

  // (4) 三座精雕八角哥特塔楼（带腰线、挑檐石托雉堞、立体窗套、石板瓦尖顶与银风标）
  [[-11.8, 14.4, 2.35], [0.4, 18.2, 2.75], [11.8, 13.4, 2.2]].forEach(([tx, th, tr]) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, 0, -0.75);
    const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.08, tr * 1.18, 2.0, 8)), distPlinthMat);
    tBase.position.y = 1.0;
    const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 0.9, tr * 1.04, th, 8)), distWallMat);
    tower.position.y = th * 0.5;
    const tBand1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.04, tr * 1.04, 0.26, 8)), distTrimMat);
    tBand1.position.y = th * 0.48;
    const tCorbelRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.12, tr * 0.94, 0.78, 8)), distTrimMat);
    tCorbelRim.position.y = th - 0.15;
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(tr * 1.18, tr * 2.85, 8)), slateRoofMat);
    spire.position.y = th + tr * 1.42 + 0.15;
    const finialRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.08, 1.45, 6)), silverMat);
    finialRod.position.y = th + tr * 2.85 + 0.68;
    const finialOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), brassMat);
    finialOrb.position.y = th + tr * 2.85 + 0.42;
    tGrp.add(tBase, tower, tBand1, tCorbelRim, spire, finialRod, finialOrb);
    addManorWindow(tGrp, 0, th * 0.68, tr * 0.92, 1.1, 2.2);
    manorSilhouette.add(tGrp);
  });

  // (5) 两层主翼与前凸主廊立体石窗套阵列
  [-8.6, -5.8, 5.8, 8.6].forEach((wx) => {
    addManorWindow(manorSilhouette, wx, 3.25, 2.74, 1.18, 2.05);
    addManorWindow(manorSilhouette, wx, 7.45, 2.74, 1.18, 2.25);
  });
  [-2.0, 0, 2.0].forEach((wx) => {
    addManorWindow(manorSilhouette, wx, 7.65, 3.84, 1.18, 2.35);
    if (wx !== 0) addManorWindow(manorSilhouette, wx, 3.3, 3.84, 1.12, 2.05);
  });
  // 中央礼仪石拱大门洞
  const manorDoorArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.1, 0.24, 8, 18, Math.PI)), distTrimMat);
  manorDoorArch.position.set(0, 3.25, 3.86);
  const manorDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 3.3, 0.2)), darkWalnutMat);
  manorDoorLeaf.position.set(0, 1.65, 3.74);
  manorSilhouette.add(manorDoorArch, manorDoorLeaf);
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
