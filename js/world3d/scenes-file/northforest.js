(function(global){
'use strict';
/**
 * northforest.js
 * 区域 8 · 澄岚镇与北境旅途 · 第 5 场景：澄岚北林 · 雪松魔兽幽林
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制（Architecture, Sculpted Terrain, River & Spatial Composition）
 *   Pass 2 · 再精细化（Artisan Props, Instanced Flora & Storytelling Micro-Details）
 *   Pass 3 · 高质量化（Cinema Lighting, Volumetric Moonlight, Ground Fog Shader & Live Fireflies）
 *   Pass 4 · 创意化（4 个深度 [E] 微交互 + 2 项招牌 3D 动态视觉演出创意亮点）
 *   Pass 5 · 检查（资源追踪零泄漏、严守 worldTex 所有权铁律、语法与边界全检）
 */

const SCENE_META = Object.freeze({
  id: 'northforest',
  name: '澄岚北林 · 雪松魔兽幽林',
  subtitle: '参天针叶松林、古根溪桥、石灯雾径与寒霜爪痕碑',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'night',
  defaultWeather: 'fog',
  leafType: 'firefly',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.0, dist: 14.8, fov: 37, lookY: 2.2, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '寒息感知·冰蓝雷达脉冲与暗影兽影热源现形',
    '霜爪界碑净雪·猎人警戒符文驱雾唤萤',
  ],
});

/* ============================================================================
 * 内部确定性伪随机数与专属程序化 CanvasTexture 工坊（仅在 buildScene 内调用）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createForestFloorTextures(THREE, tracker) {
  const sz = 1024;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');

  const rcv = document.createElement('canvas');
  rcv.width = 512;
  rcv.height = 512;
  const rctx = rcv.getContext('2d');
  const rng = makeRng(8052026);

  // 深青黑冻苔林地基底
  const bg = ctx.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0, '#101d22');
  bg.addColorStop(0.5, '#16262a');
  bg.addColorStop(1, '#121d24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 512, 512);

  // 苔藓斑块与潮湿泥土层
  for (let i = 0; i < 420; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rad = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const kind = rng();
    if (kind < 0.48) {
      g.addColorStop(0, 'rgba(26, 56, 48, 0.55)');
      g.addColorStop(1, 'rgba(18, 34, 34, 0)');
    } else if (kind < 0.78) {
      g.addColorStop(0, 'rgba(46, 39, 32, 0.42)');
      g.addColorStop(1, 'rgba(30, 26, 22, 0)');
    } else {
      // 寒霜残雪薄斑
      g.addColorStop(0, 'rgba(186, 212, 232, 0.38)');
      g.addColorStop(0.55, 'rgba(138, 174, 200, 0.18)');
      g.addColorStop(1, 'rgba(120, 150, 180, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密落松针纹理
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 6 + rng() * 14;
    ctx.strokeStyle = rng() > 0.45 ? 'rgba(64, 52, 36, 0.46)' : 'rgba(30, 62, 52, 0.42)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 湿润冻霜砾石与低粗糙度反光斑
  for (let i = 0; i < 650; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.5 + rng() * 4.2;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(110, 134, 152, 0.35)' : 'rgba(205, 226, 244, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i < 160) {
      const rx = (x / sz) * 512;
      const ry = (y / sz) * 512;
      const rg = rctx.createRadialGradient(rx, ry, 2, rx, ry, 14 + rng() * 24);
      rg.addColorStop(0, 'rgba(64,64,64,0.72)');
      rg.addColorStop(1, 'rgba(200,200,200,0)');
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.arc(rx, ry, 34, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 6);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rcv));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 6);

  return { map, roughnessMap };
}

function createBoundarySteleTextures(THREE, tracker) {
  const w = 512;
  const h = 768;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');

  const ecv = document.createElement('canvas');
  ecv.width = w;
  ecv.height = h;
  const ectx = ecv.getContext('2d');
  const rng = makeRng(4419);

  // 风化青石基底
  const sg = ctx.createLinearGradient(0, 0, 0, h);
  sg.addColorStop(0, '#5a6878');
  sg.addColorStop(0.55, '#3e4c5c');
  sg.addColorStop(1, '#273541');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  // 石纹斑驳、冻苔与冰裂
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.6 ? 'rgba(20, 44, 38, 0.24)' : 'rgba(180, 206, 228, 0.11)';
    ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 18, 4 + rng() * 14);
  }
  ctx.strokeStyle = 'rgba(18, 24, 34, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(148, 184, 212, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // 发光贴图清黑
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 猎人公会警戒符文（环形星阵 + 古典警戒字纹）
  const drawRunes = (target, strokeCol, glowCol) => {
    target.save();
    target.strokeStyle = strokeCol;
    target.fillStyle = strokeCol;
    if (glowCol) {
      target.shadowColor = glowCol;
      target.shadowBlur = 18;
    }
    target.lineWidth = 5;
    // 上方猎人三角星戒阵
    target.beginPath();
    target.arc(256, 154, 72, 0, Math.PI * 2);
    target.stroke();
    target.beginPath();
    target.arc(256, 154, 52, 0, Math.PI * 2);
    target.stroke();
    target.beginPath();
    target.moveTo(256, 92);
    target.lineTo(312, 188);
    target.lineTo(200, 188);
    target.closePath();
    target.stroke();
    target.beginPath();
    target.moveTo(256, 214);
    target.lineTo(212, 128);
    target.lineTo(300, 128);
    target.closePath();
    target.stroke();

    // 竖排警戒古碑铭文
    target.font = 'bold 42px "Microsoft YaHei", serif';
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    const chars = ['澄', '岚', '北', '界', '·', '霜', '狼', '慎', '入'];
    chars.forEach((ch, idx) => {
      const col = idx < 4 ? 132 : idx === 4 ? 256 : 380;
      const row = idx < 4 ? 320 + idx * 82 : idx === 4 ? 280 : 320 + (idx - 5) * 82;
      target.fillText(ch, col, row);
    });

    // 底部防线符印线
    target.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const rx = 86 + i * 68;
      target.beginPath();
      target.moveTo(rx, 668);
      target.lineTo(rx + 14, 694);
      target.lineTo(rx, 720);
      target.lineTo(rx - 14, 694);
      target.closePath();
      target.stroke();
    }
    target.restore();
  };

  drawRunes(ctx, 'rgba(218, 206, 162, 0.72)', null);
  drawRunes(ectx, '#facc15', '#fef08a');

  // 三道斜劈深邃魔兽巨爪抓痕（泛着微寒冰青光）
  const claws = [
    [[84, 242], [238, 372], [430, 502]],
    [[64, 316], [224, 444], [412, 578]],
    [[96, 394], [250, 514], [434, 636]],
  ];
  claws.forEach((pts) => {
    // 漫反射深裂沟壑
    ctx.save();
    ctx.strokeStyle = '#0c1522';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // 寒霜青光发光沟壑
    ectx.save();
    ectx.strokeStyle = '#38bdf8';
    ectx.shadowColor = '#7dd3fc';
    ectx.shadowBlur = 22;
    ectx.lineWidth = 10;
    ectx.lineCap = 'round';
    ectx.beginPath();
    ectx.moveTo(pts[0][0], pts[0][1]);
    ectx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ectx.stroke();
    ectx.strokeStyle = '#e0f2fe';
    ectx.lineWidth = 3.5;
    ectx.stroke();
    ectx.restore();
  });

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(ecv));
  if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function createSignpostTexture(THREE, tracker, title, sub, accentHex = '#fde68a') {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 192;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#322217';
  ctx.fillRect(0, 0, 512, 192);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,175,0.06)' : 'rgba(12,8,4,0.14)';
    ctx.fillRect(0, i * 11, 512, 5);
  }
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 168);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 46px "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 76);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText(sub, 256, 136);
  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWolfTrackTexture(THREE, tracker) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 68, 6, 64, 64, 58);
  g.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
  g.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // 狼爪掌垫与四趾尖爪印
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(64, 82, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [34, 54, -0.35],
    [52, 38, -0.12],
    [76, 38, 0.12],
    [94, 54, 0.35],
  ];
  toes.forEach(([tx, ty, rot]) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // 细尖爪痕
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-3, -24);
    ctx.lineTo(3, -24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 辅助复合模型构造器：盘曲古树、潜伏魔兽热源剪影、路标门廊
 * ============================================================================ */
function buildAncientRootTree(THREE, tracker, { scale = 1.0, hasClawMarks = false } = {}) {
  const g = new THREE.Group();
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d211a, roughness: 0.92 }));
  const pineMatA = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x163132, roughness: 0.84 }));
  const pineMatB = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x204244, roughness: 0.82 }));
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6f2ff, roughness: 0.72 }));

  // 苍老主树干
  const trunk = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.46 * scale, 0.88 * scale, 7.6 * scale, 10)),
    barkMat
  );
  trunk.position.y = 3.8 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  // 5 条扭曲盘曲的巨型古树根
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.42 * scale, 1.35 * scale, Math.sin(a) * 0.42 * scale),
      new THREE.Vector3(Math.cos(a + 0.14) * 1.45 * scale, 0.58 * scale, Math.sin(a + 0.14) * 1.45 * scale),
      new THREE.Vector3(Math.cos(a - 0.1) * 2.55 * scale, 0.18 * scale, Math.sin(a - 0.1) * 2.55 * scale),
      new THREE.Vector3(Math.cos(a) * 3.35 * scale, -0.18 * scale, Math.sin(a) * 3.35 * scale),
    ]);
    const rootMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 14, 0.22 * scale, 7, false)),
      barkMat
    );
    rootMesh.castShadow = true;
    g.add(rootMesh);
  }

  // 厚重挂雪古松冠层
  const canopy = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const rad = (3.1 - i * 0.52) * scale;
    const h = (2.6 - i * 0.28) * scale;
    const tier = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(rad, h, 9)),
      i % 2 === 0 ? pineMatA : pineMatB
    );
    tier.position.y = (3.8 + i * 1.65) * scale;
    tier.castShadow = true;
    canopy.add(tier);

    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rad * 0.8, h * 0.42, 9)), snowMat);
    cap.position.y = tier.position.y + h * 0.3;
    canopy.add(cap);
  }
  g.add(canopy);

  // 界碑旁古树干上的三道冰寒巨爪抓痕
  let clawGlowMat = null;
  if (hasClawMarks) {
    clawGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    for (let c = 0; c < 3; c++) {
      const slash = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065 * scale, 1.35 * scale, 0.06)), clawGlowMat);
      slash.position.set((-0.18 + c * 0.18) * scale, 2.25 * scale, 0.68 * scale);
      slash.rotation.z = -0.36;
      g.add(slash);
    }
  }
  return { group: g, canopy, clawGlowMat };
}

function buildLurkingBeastThermal(THREE, tracker, {
  x,
  z,
  yaw = 0,
  eyeColor = 0x38bdf8,
  scale = 1.0,
  phase = 0,
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  // 自定义 Fresnel 暖红-琥珀热源成像 ShaderMaterial（平时透明隐藏，雷达扫过现形！）
  const thermalMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uReveal: { value: 0.0 },
      uTime: { value: 0.0 },
      uCoreColor: { value: new THREE.Color(0xff4d1a) },
      uEdgeColor: { value: new THREE.Color(0xfbbf24) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vY;
      void main() {
        vY = position.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewV = normalize(-mv.xyz);
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uEdgeColor;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vY;
      void main() {
        if (uReveal <= 0.005) discard;
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewV))), 1.75);
        float scan = 0.78 + 0.22 * sin(vY * 14.0 - uTime * 8.0);
        vec3 col = mix(uCoreColor, uEdgeColor, clamp(rim * 1.15, 0.0, 1.0));
        float alpha = (0.28 + rim * 0.85) * scan * uReveal;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 3D 低多边形潜伏魔狼轮廓
  const body = new THREE.Group();
  const torso = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.62, 0.56)), thermalMat);
  torso.position.set(0, 0.86, 0);
  const chest = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.42, 0)), thermalMat);
  chest.position.set(0.55, 0.96, 0);
  const head = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.72, 6)), thermalMat);
  head.rotation.z = -Math.PI * 0.42;
  head.position.set(1.06, 1.12, 0);
  const earL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.28, 4)), thermalMat);
  earL.position.set(0.86, 1.44, 0.15);
  const earR = earL.clone();
  earR.position.z = -0.15;
  const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.86, 5)), thermalMat);
  tail.rotation.z = 1.05;
  tail.position.set(-1.02, 0.84, 0);
  body.add(torso, chest, head, earL, earR, tail);

  [
    [0.52, 0.42, 0.22],
    [0.52, 0.42, -0.22],
    [-0.56, 0.42, 0.2],
    [-0.56, 0.42, -0.2],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.06, 0.82, 6)), thermalMat);
    leg.position.set(lx, ly, lz);
    body.add(leg);
  });
  body.scale.setScalar(scale);
  g.add(body);

  // 头顶警戒菱形标记（现形时浮现）
  const alertMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff6b35,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const alertRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.48, 4)), alertMat);
  alertRing.position.set(0.25 * scale, 2.35 * scale, 0);
  g.add(alertRing);

  // 平时若隐若现的成对暗影魔兽狼眸（始终朝向林道方向）
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(1.02 * scale, 1.2 * scale, 0);
  const eyeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: eyeColor,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const eyeL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068 * scale, 8, 8)), eyeMat);
  eyeL.position.set(0.12 * scale, 0, 0.14 * scale);
  eyeL.scale.set(0.65, 0.72, 1.25);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.14 * scale;
  eyeGroup.add(eyeL, eyeR);
  g.add(eyeGroup);

  return {
    group: g,
    body,
    eyeGroup,
    eyeMat,
    thermalMat,
    alertRing,
    alertMat,
    x,
    z,
    phase,
    revealTimer: 0,
  };
}

/* ============================================================================
 * buildScene(THREE, ctx) 主构建入口
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  const rng = makeRng(20260805);

  // ==========================================================================
  // Pass 1 · 精制（Architecture, Sculpted Terrain, River & Spatial Composition）
  // ==========================================================================

  // 1.1 雕刻覆霜苔藓松针林地（宽 86 深 52，绝不露底，x = 2.2 平滑下凹形成溪谷河床）
  const floorTex = createForestFloorTextures(THREE, tracker);
  const groundGeo = tracker.geo(new THREE.PlaneGeometry(86, 52, 72, 34));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    // 蜿蜒溪涧中线（随 z 微弯）
    const riverCx = 2.2 + Math.sin(gz * 0.13) * 0.65;
    const distRiver = Math.abs(gx - riverCx);
    let y = 0;
    if (distRiver < 4.5) {
      const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
      y -= t * t * 0.74;
    }
    // 后方森林缓坡隆起与前方浅丘（保持可走带 z ∈ [-2.6, 3.0] 平坦）
    if (gz < -4.2) {
      const backH = Math.min(1, (-gz - 4.2) / 20);
      y += backH * backH * 2.6 + Math.sin(gx * 0.22 + gz * 0.18) * 0.28 * backH;
    } else if (gz > 4.2) {
      y += Math.min(0.6, (gz - 4.2) * 0.08) + Math.sin(gx * 0.35) * 0.1;
    }
    gPos.setY(i, y);
  }
  groundGeo.computeVertexNormals();
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.06,
  }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -6);
  ground.receiveShadow = true;
  root.add(ground);

  // 覆霜林道踩踏泥径带（清晰引导行走动线，左右自然衔接传送门）
  const trailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    roughness: 0.82,
    transparent: true,
    opacity: 0.72,
  }));
  const trailLeft = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(21.5, 3.6)), trailMat);
  trailLeft.rotation.x = -Math.PI * 0.5;
  trailLeft.position.set(-11.2, 0.02, 0.15);
  trailLeft.receiveShadow = true;
  const trailRight = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18.5, 3.4)), trailMat);
  trailRight.rotation.x = -Math.PI * 0.5;
  trailRight.position.set(14.5, 0.02, 0.3);
  trailRight.receiveShadow = true;
  root.add(trailLeft, trailRight);

  // 1.2 幽蓝冰冽溪涧与古根木拱桥
  const water = H.createWaterPlane(tracker, {
    width: 9.5,
    depth: 24,
    deepColor: 0x091e3a,
    shallowColor: 0x164e63,
    moonPath: true,
  });
  water.mesh.position.set(2.2, -0.22, -3.5);
  root.add(water.mesh);

  const bridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 3.1,
    archHeight: 0.85,
    style: 'timber',
  });
  bridge.position.set(2.2, -0.14, 0.15);
  root.add(bridge);

  // 桥旁盘曲古树根拱架与垂挂微霜苔藤
  const rootArchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f2118, roughness: 0.9 }));
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f5f53,
    emissive: 0x134e4a,
    emissiveIntensity: 0.25,
    roughness: 0.82,
  }));
  [-1.65, 1.65].forEach((sideZ) => {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8, -0.2, sideZ),
      new THREE.Vector3(-0.3, 2.35, sideZ * 1.04),
      new THREE.Vector3(2.2, 3.15, sideZ * 0.96),
      new THREE.Vector3(4.7, 2.25, sideZ * 1.04),
      new THREE.Vector3(6.1, -0.2, sideZ),
    ]);
    const archRoot = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archCurve, 24, 0.16, 7, false)), rootArchMat);
    archRoot.castShadow = true;
    root.add(archRoot);

    // 垂挂苔藤
    for (let v = 0; v < 5; v++) {
      const vt = 0.2 + v * 0.15;
      const vp = archCurve.getPoint(vt);
      const vLen = 0.55 + (v % 3) * 0.28;
      const vine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, vLen, 5)), vineMat);
      vine.position.set(vp.x, vp.y - vLen * 0.5, vp.z);
      root.add(vine);
    }
  });

  // 1.3 远景雪岭山脉与连绵针叶林海天际线（宽 116，杜绝穿帮）
  const mountainMatFar = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x101c34, roughness: 0.96, flatShading: true }));
  const mountainMatMid = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x15273e, roughness: 0.92, flatShading: true }));
  const snowPeakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8fb4d8, roughness: 0.78, flatShading: true }));
  for (let i = 0; i < 11; i++) {
    const mx = -54 + i * 10.8 + (rng() - 0.5) * 3;
    const mh = i >= 8 ? 7.5 + rng() * 3.5 : 12.5 + rng() * 9.0; // 右侧渐低过渡到萤尾羊山丘
    const mr = 9.5 + rng() * 5.2;
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(mr, mh, 6)), i % 2 === 0 ? mountainMatFar : mountainMatMid);
    peak.position.set(mx, mh * 0.44 - 0.8, -32 - (i % 3) * 4.5);
    root.add(peak);
    if (mh > 13.5) {
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(mr * 0.36, mh * 0.32, 6)), snowPeakMat);
      cap.position.set(mx, mh * 0.78 - 0.8, peak.position.z);
      root.add(cap);
    }
  }
  // 远景 36 棵 InstancedMesh 暗影松林剪影带
  const silPineGeo = tracker.geo(new THREE.ConeGeometry(2.1, 10.5, 6));
  silPineGeo.translate(0, 5.25, 0);
  const silPineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d1c27, roughness: 0.95 }));
  const silPines = new THREE.InstancedMesh(silPineGeo, silPineMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const sx = -46 + i * 2.55 + (rng() - 0.5) * 1.4;
    const openGap = sx > 15.5 && sx < 26.5 ? 0.52 : 1.0;
    const sc = (0.78 + rng() * 0.65) * openGap;
    dummy.position.set(sx, 0.2, -19.5 - rng() * 9.5);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(sc * 0.95, sc, sc * 0.95);
    dummy.updateMatrix();
    silPines.setMatrixAt(i, dummy.matrix);
  }
  silPines.instanceMatrix.needsUpdate = true;
  root.add(silPines);

  // 1.4 参天覆雪雪松密林（22 棵 StylizedTree + 4 棵盘根古树，右端渐开露秘境萤雾）
  const swayTrees = [];
  const pineSpecs = [
    // 左翼与左后深林
    [-25.5, -6.5, 1.38], [-22.8, -11.5, 1.48], [-19.8, -6.8, 1.18], [-16.6, -12.8, 1.52],
    [-14.2, -5.8, 1.12], [-11.8, -10.5, 1.36], [-9.2, -13.6, 1.46], [-5.2, -11.2, 1.34],
    [-3.1, -6.4, 1.06], [0.4, -12.6, 1.44], [5.8, -11.8, 1.38], [8.8, -7.2, 1.24],
    [11.6, -12.4, 1.42], [13.8, -6.6, 1.16], [15.4, -10.2, 1.1],
    // 右侧秘境林隙两翼门廊树（x: 16..22 中间留白！）
    [16.2, -4.4, 1.02], [22.4, -5.2, 1.14], [24.8, -10.4, 1.35],
    // 前后边翼压景树
    [-24.2, 3.6, 1.18], [-14.5, 5.4, 0.92], [10.4, 5.6, 0.88], [23.8, 4.2, 1.08],
  ];
  pineSpecs.forEach(([tx, tz, sc], idx) => {
    const t = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: 31 + idx * 7 });
    t.group.position.set(tx, 0, tz);
    root.add(t.group);
    swayTrees.push(t);
  });

  // 4 棵巨型盘根苍老古树（包含界碑旁刻有魔兽抓痕的古树 & 溪桥西岸寒雾草巨根古树）
  const ancientSpecs = [
    { x: -9.4, z: -4.8, scale: 1.05, yaw: 0.4, hasClawMarks: true }, // 寒霜界碑旁爪痕古树
    { x: -2.4, z: -4.4, scale: 1.12, yaw: -0.35, hasClawMarks: false }, // 溪桥西岸寒雾草护卫古树
    { x: 11.4, z: -4.5, scale: 0.96, yaw: 0.75, hasClawMarks: false }, // 东林盘根古树
    { x: -16.8, z: -4.8, scale: 1.0, yaw: -0.5, hasClawMarks: false }, // 西林古门柱树
  ];
  const ancientTrees = ancientSpecs.map((sp) => {
    const at = buildAncientRootTree(THREE, tracker, sp);
    at.group.position.set(sp.x, 0, sp.z);
    at.group.rotation.y = sp.yaw;
    root.add(at.group);
    return at;
  });

  // 1.5 核心地标①：寒霜爪痕界碑（x: -6.8, z: -4.2）含可交互清除的积雪块 + 发光猎人符文
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-6.8, 0, -4.2);
  const steleTex = createBoundarySteleTextures(THREE, tracker);
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.86 }));
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.42,
    roughness: 0.78,
  }));
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.5, 0.36, 1.45)), darkStoneMat);
  plinthA.position.y = 0.18;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.05, 0.28, 1.15)), darkStoneMat);
  plinthB.position.y = 0.48;
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 3.15, 0.56)), darkStoneMat);
  steleBody.position.y = 2.15;
  steleBody.castShadow = true;
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 2.95)), steleFaceMat);
  steleFace.position.set(0, 2.15, 0.29);
  const steleCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 1.12, 0.62, 4)), darkStoneMat);
  steleCap.rotation.y = Math.PI * 0.25;
  steleCap.position.y = 4.02;
  steleGroup.add(plinthA, plinthB, steleBody, steleFace, steleCap);

  // 可被交互拂去飘散的厚积雪盖层
  const steleSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    roughness: 0.68,
    transparent: true,
    opacity: 0.96,
  }));
  const steleSnowChunks = [];
  const snowLayout = [
    [0, 4.18, 0.04, 1.35, 0.36, 0.72],
    [-0.36, 3.45, 0.32, 0.72, 0.48, 0.18],
    [0.34, 2.85, 0.33, 0.78, 0.55, 0.16],
    [-0.12, 1.65, 0.32, 1.15, 0.52, 0.18],
    [0.05, 0.74, 0.54, 1.65, 0.32, 0.46],
  ];
  snowLayout.forEach(([sx, sy, sz, w, h, d]) => {
    const chunk = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.5, 1)), steleSnowMat);
    chunk.position.set(sx, sy, sz);
    chunk.scale.set(w, h, d);
    steleGroup.add(chunk);
    steleSnowChunks.push({ mesh: chunk, basePos: new THREE.Vector3(sx, sy, sz), baseScale: new THREE.Vector3(w, h, d) });
  });

  // 界碑净雪后绽放的苍金符文光柱环
  const steleAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const steleAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.15, 1.75, 32)), steleAuraMat);
  steleAuraRing.rotation.x = -Math.PI * 0.5;
  steleAuraRing.position.y = 0.08;
  steleGroup.add(steleAuraRing);

  const steleLight = new THREE.PointLight(0x7dd3fc, 1.35, 12, 1.7);
  steleLight.position.set(0, 2.4, 1.0);
  steleGroup.add(steleLight);
  root.add(steleGroup);

  // 1.6 核心地标②：沿途 5 座古旧苔藓石灯笼
  const stoneLanterns = [];
  const lanternSpecs = [
    { x: -14.8, z: -2.6, color: 0xf59e0b, height: 1.75, withLight: true }, // 暖琥珀指归澄岚
    { x: -8.9, z: -2.8, color: 0x5eead4, height: 1.62, withLight: false }, // 界碑西侧幽青灯
    { x: -3.2, z: -2.3, color: 0x6ee7b7, height: 1.68, withLight: true },  // 溪桥西头幽绿灯
    { x: 7.4, z: -2.6, color: 0x7dd3fc, height: 1.72, withLight: true },   // 溪桥东侧冰青灯
    { x: 15.6, z: -2.5, color: 0x34d399, height: 1.78, withLight: true },  // 右侧秘境萤光灯
  ];
  const snowHatMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: 0.72 }));
  lanternSpecs.forEach((ls) => {
    const sl = H.createStoneLantern(tracker, ls);
    sl.group.position.set(ls.x, 0, ls.z);
    // 灯顶添一小撮积雪
    const hat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.16, 4)), snowHatMat);
    hat.rotation.y = Math.PI * 0.25;
    hat.position.y = ls.height * 1.15;
    sl.group.add(hat);
    root.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 1.7 核心地标③：深林暗影 4 处潜伏魔兽狼眸 + 3D 暖红/琥珀热源剪影
  const lurkingBeasts = [
    buildLurkingBeastThermal(THREE, tracker, { x: -13.6, z: -8.6, yaw: -1.15, eyeColor: 0x38bdf8, scale: 1.08, phase: 0.4 }),
    buildLurkingBeastThermal(THREE, tracker, { x: -4.2, z: -10.8, yaw: -1.65, eyeColor: 0xfbbf24, scale: 1.16, phase: 2.1 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 4.8, z: -9.4, yaw: -1.85, eyeColor: 0x38bdf8, scale: 1.02, phase: 3.7 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 11.4, z: -8.2, yaw: -2.15, eyeColor: 0xf59e0b, scale: 1.12, phase: 5.0 }),
  ];
  lurkingBeasts.forEach((b) => root.add(b.group));

  // 1.8 核心地标④：溪桥西岸松树巨根旁的「发光寒雾草」与微型霜晶簇（x: -1.6, z: -2.9）
  const herbGroup = new THREE.Group();
  herbGroup.position.set(-1.6, 0, -2.9);
  const herbCrystal = H.createCrystalCluster(tracker, { scale: 0.56, color: 0xa5f3fc, emissive: 0x0284c7 });
  herbCrystal.group.position.set(-0.42, 0, -0.25);
  herbGroup.add(herbCrystal.group);

  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  }));
  const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.75,
    roughness: 0.15,
  }));
  const herbStalks = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const r = 0.22 + (i % 2) * 0.26;
    const stalk = new THREE.Group();
    stalk.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    const h = 0.62 + (i % 3) * 0.18;
    const stem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.03, h, 5)), stemMat);
    stem.position.y = h * 0.5;
    stem.rotation.z = Math.cos(ang) * 0.22;
    const bell = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.24, 6)), bloomMat);
    bell.position.set(Math.sin(stem.rotation.z) * h * 0.4, h + 0.05, 0);
    bell.rotation.x = Math.PI;
    stalk.add(stem, bell);
    herbGroup.add(stalk);
    herbStalks.push({ group: stalk, baseRotX: 0, phase: i * 1.05 });
  }
  const herbLight = new THREE.PointLight(0x7dd3fc, 1.3, 6.5, 1.8);
  herbLight.position.set(0, 0.85, 0.15);
  herbGroup.add(herbLight);
  root.add(herbGroup);

  // 1.9 核心地标⑤：溪桥东侧泥雪地面发光狼群足迹 + 追踪虚线光弧
  const trackTex = createWolfTrackTexture(THREE, tracker);
  const wolfTrackMats = [];
  const trackPoints = [
    [5.6, -1.25, -0.3], [6.25, -1.65, -0.45], [6.8, -2.2, -0.38], [7.45, -2.75, -0.52],
    [8.0, -3.45, -0.42], [8.65, -4.1, -0.55], [9.15, -4.85, -0.48], [9.75, -5.6, -0.6],
    [10.2, -6.35, -0.52], [10.65, -7.1, -0.62], [11.05, -7.75, -0.55], [11.35, -8.35, -0.6],
  ];
  const trackCurvePts = [];
  trackPoints.forEach(([tx, tz, rot], idx) => {
    const tMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: trackTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: idx < 4 ? 0.52 : 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const decal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.58)), tMat);
    decal.rotation.x = -Math.PI * 0.5;
    decal.rotation.z = rot;
    decal.position.set(tx, 0.045, tz);
    root.add(decal);
    wolfTrackMats.push(tMat);
    trackCurvePts.push(new THREE.Vector3(tx, 0.28 + Math.sin(idx * 0.6) * 0.08, tz));
  });
  // 交互后显现的追踪冰蓝光弧
  const trailArcMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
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
      varying vec2 vUv;
      void main() {
        if (uIntensity <= 0.01) discard;
        float dash = smoothstep(0.15, 0.65, sin(vUv.x * 46.0 - uTime * 9.0));
        float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        vec3 col = mix(vec3(0.22, 0.74, 0.97), vec3(0.88, 0.96, 1.0), dash);
        gl_FragColor = vec4(col, dash * endFade * uIntensity * 0.9);
      }
    `,
  }));
  const trailArcGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trackCurvePts), 48, 0.045, 6, false));
  root.add(new THREE.Mesh(trailArcGeo, trailArcMat));

  // 1.10 4 个出口传送门 + 真实 3D 幽林道口/秘境门廊呼应
  const portalOverrides = {
    chenglan_town: { x: -18.8, z: 1.5, spawnX: -16.5, spawnZ: 1.3, color: 0xf59e0b, radius: 1.75 },
    jikan: { x: -18.6, z: -0.3, spawnX: -16.4, spawnZ: -0.2, color: 0x7dd3fc, radius: 1.75 },
    chenglan_guild: { x: -17.4, z: -2.0, spawnX: -15.6, spawnZ: -1.0, color: 0xfbbf24, radius: 1.75 },
    glow_sheep_hill: { x: 18.8, z: 0.4, spawnX: 16.5, spawnZ: 0.4, color: 0x6ee7b7, radius: 2.2 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [-12.6, 0.85];

  // 为 3 个左侧撤出林道口制作木桩门柱、灯笼与题字牌
  const postMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.86 }));
  const buildSignPost = (x, z, rotY, title, sub, accentHex, lampColor) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.12, 2.65, 7)), postMat);
    pole.position.y = 1.32;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.1, 0.1)), postMat);
    arm.position.set(0.36, 2.38, 0);
    const boardMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: createSignpostTexture(THREE, tracker, title, sub, accentHex),
      roughness: 0.72,
    }));
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.56, 0.08)), boardMat);
    board.position.set(0.12, 1.86, 0.12);
    const lMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(lampColor),
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }));
    const lantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6)), lMat);
    lantern.position.set(0.74, 2.12, 0);
    sg.add(pole, arm, board, lantern);
    root.add(sg);
    return lMat;
  };
  const exitLampMats = [
    buildSignPost(-20.0, 2.1, 0.35, '← 澄岚水街', '南归林道', '#f59e0b', 0xf59e0b),
    buildSignPost(-20.0, -0.45, 0.15, '← 霁馆后院', '雪梅小径', '#7dd3fc', 0x7dd3fc),
    buildSignPost(-18.6, -2.95, -0.22, '← 冒险者公会', '悬赏归途', '#fbbf24', 0xfbbf24),
  ];

  // 公会猎人林道口额外配一盏暖黄铸铁挂灯
  const guildLamp = H.createWroughtIronLamp(tracker, { height: 3.6, doubleHead: false, color: 0xfbbf24, withLight: true });
  guildLamp.group.position.set(-16.6, -0.02, -3.1);
  root.add(guildLamp.group);

  // 霁馆雪梅小径点缀一株寒梅小红花树枝
  const plumTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.15, 2.5, 6)), postMat);
  plumTrunk.position.set(-19.5, 1.2, -1.35);
  plumTrunk.rotation.z = -0.24;
  root.add(plumTrunk);
  const plumBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xbe123c,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  }));
  for (let p = 0; p < 7; p++) {
    const fl = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.24 + (p % 2) * 0.1, 0)), plumBlossomMat);
    fl.position.set(-19.2 + (p - 3) * 0.25, 2.15 + Math.sin(p) * 0.35, -1.3 + (p % 3 - 1) * 0.22);
    root.add(fl);
  }

  // 右侧秘境林隙门廊（通往萤尾羊山丘：青绿星辉雾幕 + 天然松枝拱门 + 界石）
  const gladeGlowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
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
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - vec2(0.5, 0.45);
        float radial = exp(-dot(p * vec2(1.45, 1.1), p * vec2(1.45, 1.1)) * 4.2);
        float ribbon = 0.72 + 0.28 * sin(vUv.y * 12.0 - uTime * 1.6 + sin(vUv.x * 8.0));
        vec3 col = mix(vec3(0.16, 0.84, 0.62), vec3(0.75, 0.98, 0.9), radial);
        gl_FragColor = vec4(col, radial * ribbon * 0.42 * uIntensity);
      }
    `,
  }));
  const gladeVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.5, 8.2)), gladeGlowMat);
  gladeVeil.position.set(20.6, 3.6, -1.4);
  gladeVeil.rotation.y = -0.38;
  root.add(gladeVeil);

  buildSignPost(17.9, -2.55, -0.32, '萤尾羊山丘 →', '翠绿萤光林隙', '#6ee7b7', 0x6ee7b7);

  // ==========================================================================
  // Pass 2 · 再精细化（Artisan Props, Instanced Flora & Storytelling Micro-Details）
  // ==========================================================================

  // 2.1 高密度 InstancedMesh 林地植物与地表细节（270+ 实例）
  // (a) 100 丛覆霜冻蕨与寒苔灌丛
  const fernGeo = tracker.geo(new THREE.ConeGeometry(0.28, 0.76, 5));
  fernGeo.translate(0, 0.38, 0);
  const fernMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, flatShading: true }));
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, 100);
  const colTmp = new THREE.Color();
  const fernPalette = [0x1c453a, 0x265448, 0x163834, 0x456e78, 0x2f5e4e];
  let placed = 0;
  for (let i = 0; i < 240 && placed < 100; i++) {
    const fx = -23 + rng() * 46;
    const fz = -12 + rng() * 17.5;
    if (Math.abs(fz - 0.15) < 2.25 && fx > -19 && fx < 19) continue; // 留出主路
    if (Math.abs(fx - 2.2) < 3.4) continue; // 避开河心
    const sc = 0.65 + rng() * 1.1;
    dummy.position.set(fx, 0, fz);
    dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
    dummy.scale.set(sc * 1.25, sc * 0.85, sc * 1.25);
    dummy.updateMatrix();
    fernInst.setMatrixAt(placed, dummy.matrix);
    colTmp.setHex(fernPalette[Math.floor(rng() * fernPalette.length)]);
    fernInst.setColorAt(placed, colTmp);
    placed++;
  }
  fernInst.count = placed;
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  root.add(fernInst);

  // (b) 72 朵发光荧光蓝蘑菇（树根与溪岸微光叙事点缀）
  const shroomCapGeo = tracker.geo(new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58));
  shroomCapGeo.translate(0, 0.18, 0);
  const shroomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  const shroomInst = new THREE.InstancedMesh(shroomCapGeo, shroomMat, 72);
  const shroomCenters = [
    [-9.2, -3.9], [-6.2, -3.5], [-2.0, -3.3], [-1.1, -3.6], [6.2, -2.9],
    [10.8, -3.8], [15.5, -3.2], [-15.2, -3.5], [0.1, 3.2], [4.6, 3.4],
  ];
  for (let i = 0; i < 72; i++) {
    const base = shroomCenters[i % shroomCenters.length];
    const ang = rng() * Math.PI * 2;
    const dist = 0.25 + rng() * 1.55;
    const sc = 0.55 + rng() * 0.95;
    dummy.position.set(base[0] + Math.cos(ang) * dist, 0.02, base[1] + Math.sin(ang) * dist);
    dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI, (rng() - 0.5) * 0.25);
    dummy.scale.set(sc, sc * (0.8 + rng() * 0.6), sc);
    dummy.updateMatrix();
    shroomInst.setMatrixAt(i, dummy.matrix);
  }
  shroomInst.instanceMatrix.needsUpdate = true;
  root.add(shroomInst);

  // (c) 64 块覆霜溪滩鹅卵石与林地风化青砾石
  const rockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.42, 0));
  const rockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true }));
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 64);
  for (let i = 0; i < 64; i++) {
    const alongBank = i < 34;
    const rx = alongBank
      ? (i % 2 === 0 ? -1.4 : 5.7) + (rng() - 0.5) * 1.6
      : -21 + rng() * 42;
    const rz = alongBank
      ? -13 + rng() * 19
      : (rng() > 0.5 ? -3.4 - rng() * 7.5 : 3.2 + rng() * 3.5);
    const sx = 0.55 + rng() * 1.45;
    const sy = 0.35 + rng() * 0.72;
    const sz = 0.55 + rng() * 1.3;
    dummy.position.set(rx, sy * 0.22 - (alongBank ? 0.12 : 0), rz);
    dummy.rotation.set(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    colTmp.setHex(rng() > 0.38 ? 0x5c6d7e : 0x9ab3c8);
    rockInst.setColorAt(i, colTmp);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  root.add(rockInst);

  // (d) 42 截碎木桩与积雪矮墩
  const stumpGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.32, 0.58, 7));
  stumpGeo.translate(0, 0.29, 0);
  const stumpMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a2a1f, roughness: 0.92 }));
  const stumpInst = new THREE.InstancedMesh(stumpGeo, stumpMat, 42);
  let sPlaced = 0;
  for (let i = 0; i < 90 && sPlaced < 42; i++) {
    const sx = -22 + rng() * 44;
    const sz = rng() > 0.35 ? -3.4 - rng() * 9.5 : 3.4 + rng() * 2.8;
    if (Math.abs(sx - 2.2) < 4.0) continue;
    dummy.position.set(sx, 0, sz);
    dummy.rotation.set((rng() - 0.5) * 0.16, rng() * Math.PI * 2, (rng() - 0.5) * 0.16);
    const sc = 0.6 + rng() * 1.05;
    dummy.scale.set(sc, sc * (0.7 + rng() * 0.8), sc);
    dummy.updateMatrix();
    stumpInst.setMatrixAt(sPlaced, dummy.matrix);
    sPlaced++;
  }
  stumpInst.count = sPlaced;
  stumpInst.instanceMatrix.needsUpdate = true;
  root.add(stumpInst);

  // 2.2 溪岸倾倒空心古树干 & 寒霜断木
  const fallenLog = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.48, 0.56, 4.4, 9, 1, true)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c1f17, roughness: 0.94, side: THREE.DoubleSide }))
  );
  fallenLog.rotation.set(0.08, 0.48, Math.PI * 0.48);
  fallenLog.position.set(-0.6, 0.32, -6.2);
  root.add(fallenLog);

  // 2.3 侦察石墩（寒息感知地标：x = -10.8, z = -2.25，面向主林道）
  const scoutCairn = new THREE.Group();
  scoutCairn.position.set(-10.8, 0, -2.35);
  const cairnBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.88, 0.82, 8)), darkStoneMat);
  cairnBase.position.y = 0.41;
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const cairnCompass = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.32, 0.54, 16)), runeRingMat);
  cairnCompass.rotation.x = -Math.PI * 0.5;
  cairnCompass.position.y = 0.84;
  // 斜插猎人红布条标杆
  const scoutPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 2.25, 6)), postMat);
  scoutPole.position.set(-0.52, 1.1, -0.2);
  scoutPole.rotation.z = 0.14;
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.78, side: THREE.DoubleSide }));
  const scoutCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.24)), clothMat);
  scoutCloth.position.set(-0.32, 1.98, -0.2);
  scoutCairn.add(cairnBase, cairnCompass, scoutPole, scoutCloth);
  root.add(scoutCairn);

  // 2.4 右侧萤光林隙微光风铃草草甸（衔接 glow_sheep_hill）
  const gladeMeadow = H.createWildflowerMeadow(tracker, {
    minX: 13.5,
    maxX: 24.5,
    minZ: -6.5,
    maxZ: 4.2,
    count: 340,
    grassColor: 0x225a4c,
    flowerColors: [0x6ee7b7, 0xa7f3d0, 0x93c5fd, 0xfef08a],
    excludePath: (x, z) => Math.abs(z - 0.35) < 1.65 && x < 19.5,
  });
  root.add(gladeMeadow.group);

  // 2.5 前景遮挡暗影松枝（强化 HD-2D 移轴纵深框架）
  [-17.2, 15.8].forEach((px, idx) => {
    const fgBush = new THREE.Mesh(
      tracker.geo(new THREE.DodecahedronGeometry(1.45, 0)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x102226, roughness: 0.92, flatShading: true }))
    );
    fgBush.position.set(px, 0.55, 6.4 + idx * 0.3);
    fgBush.scale.set(1.6, 0.85, 1.1);
    root.add(fgBush);
  });

  // ==========================================================================
  // Pass 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // ==========================================================================

  // 3.1 四道斜射林隙的清冷月光体积柱
  const moonShaftSpecs = [
    { x: -11.4, y: 6.4, z: -2.2, topR: 0.85, botR: 3.1, height: 15.5, rx: 0.24, rz: -0.22, col: 0xbae6fd },
    { x: -6.2, y: 6.8, z: -4.2, topR: 0.9, botR: 3.4, height: 16.0, rx: 0.2, rz: -0.18, col: 0xa5f3fc },
    { x: 2.6, y: 6.6, z: -2.5, topR: 1.0, botR: 3.6, height: 15.8, rx: 0.22, rz: -0.16, col: 0xdbeafe },
    { x: 18.4, y: 6.5, z: -1.8, topR: 1.15, botR: 3.9, height: 16.2, rx: 0.18, rz: -0.14, col: 0x6ee7b7 },
  ];
  const moonShafts = moonShaftSpecs.map((ms) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: ms.topR,
      botR: ms.botR,
      height: ms.height,
      color: ms.col,
      opacity: 0.22,
    });
    sh.mesh.position.set(ms.x, ms.y, ms.z);
    sh.mesh.rotation.set(ms.rx, 0, ms.rz);
    root.add(sh.mesh);
    return { handle: sh, spec: ms };
  });

  // 3.2 自定义 GLSL 林底幽蓝流雾层（支持界碑净雪驱雾实时退散！）
  const groundFogMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFogLevel: { value: 0.85 },
      uColor: { value: new THREE.Color(0x527aa6) },
      uClearCenter: { value: new THREE.Vector2(-6.8, -4.2) },
      uClearRadius: { value: 0.0 },
      uClearStrength: { value: 0.0 },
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
      uniform float uFogLevel;
      uniform vec3 uColor;
      uniform vec2 uClearCenter;
      uniform float uClearRadius;
      uniform float uClearStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float w1 = sin(vWorldPos.x * 0.28 + uTime * 0.42 + sin(vWorldPos.z * 0.35));
        float w2 = cos(vWorldPos.x * 0.16 - uTime * 0.26 + vWorldPos.z * 0.24);
        float wisp = smoothstep(-0.35, 0.85, w1 * 0.55 + w2 * 0.45);
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                   * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float distClear = length(vWorldPos.xz - uClearCenter);
        float clearMask = 1.0 - (1.0 - smoothstep(uClearRadius * 0.45, max(0.2, uClearRadius), distClear)) * uClearStrength;
        float alpha = wisp * edge * (0.14 + uFogLevel * 0.26) * clearMask;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const fogPlaneGeo = tracker.geo(new THREE.PlaneGeometry(66, 26));
  fogPlaneGeo.rotateX(-Math.PI * 0.5);
  [0.42, 1.05].forEach((fy, idx) => {
    const fMesh = new THREE.Mesh(fogPlaneGeo, groundFogMat);
    fMesh.position.set(0, fy, -4.5 + idx * 1.4);
    root.add(fMesh);
  });

  // 3.3 场景层次点光源：右侧萤光林隙青绿光 + 溪面月影冷光 + 左侧暖灯补光
  const gladeLight = new THREE.PointLight(0x34d399, 2.8, 18, 1.5);
  gladeLight.position.set(19.2, 3.2, -0.6);
  const creekLight = new THREE.PointLight(0x60a5fa, 1.9, 14, 1.6);
  creekLight.position.set(2.2, 2.6, -1.2);
  const exitWarmLight = new THREE.PointLight(0xf59e0b, 1.8, 13, 1.6);
  exitWarmLight.position.set(-18.2, 2.6, 0.8);
  root.add(gladeLight, creekLight, exitWarmLight);

  // 3.4 满林 56 只自主飞舞萤火虫（界碑净雪唤醒时会加速聚拢绕碑盘旋升腾！）
  const fireflyCount = 56;
  const ffGeo = tracker.geo(new THREE.SphereGeometry(0.062, 6, 6));
  const ffMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbef264,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireflyInst = new THREE.InstancedMesh(ffGeo, ffMat, fireflyCount);
  const fireflyData = [];
  for (let i = 0; i < fireflyCount; i++) {
    // 偏向右侧秘境林隙与中景溪畔分布
    const biasedRight = i >= 34;
    fireflyData.push({
      bx: biasedRight ? 12.5 + rng() * 11.0 : -17.5 + rng() * 32.0,
      by: 0.65 + rng() * 3.6,
      bz: -9.0 + rng() * 12.0,
      phase: rng() * Math.PI * 2,
      speed: 0.65 + rng() * 0.9,
      orbitAngle: (i / fireflyCount) * Math.PI * 2,
      orbitRad: 1.3 + (i % 7) * 0.42,
      orbitH: 0.6 + (i % 9) * 0.48,
    });
  }
  root.add(fireflyInst);

  // ==========================================================================
  // Pass 4 · 创意化（4 个深度 [E] 微交互 + 2 项招牌 3D 动态视觉演出亮点）
  // ==========================================================================

  // 4.1 【创意亮点① 3D 特效】寒息感知·冰蓝 3D 环形雷达脉冲（贴地扩散环 + 立体光幕波）
  const radarGroup = new THREE.Group();
  radarGroup.position.set(-10.8, 0.08, -1.2);
  radarGroup.visible = false;

  const radarRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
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
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float front = uProgress;
        float ringMain = smoothstep(0.08, 0.0, abs(r - front));
        float ringEcho = smoothstep(0.06, 0.0, abs(r - max(0.0, front - 0.14))) * 0.55;
        float grid = (0.5 + 0.5 * sin(atan(p.y, p.x) * 24.0 + uTime * 3.0)) * smoothstep(front, front - 0.25, r) * step(r, front);
        float fade = (1.0 - smoothstep(0.75, 1.0, uProgress)) * smoothstep(0.0, 0.06, r);
        vec3 col = mix(vec3(0.08, 0.68, 0.98), vec3(0.84, 0.97, 1.0), ringMain);
        float alpha = (ringMain * 0.95 + ringEcho + grid * 0.22) * fade;
        if (alpha <= 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const radarDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 54)), radarRingMat);
  radarDisc.rotation.x = -Math.PI * 0.5;
  radarGroup.add(radarDisc);

  // 垂直寒息扫描光幕环
  const radarWallMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const radarWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1, 1, 2.2, 48, 1, true)), radarWallMat);
  radarWall.position.y = 1.1;
  radarGroup.add(radarWall);
  root.add(radarGroup);

  // 4.2 【创意亮点② 3D 粒子】界碑净雪飘散雪雾粒子（48 颗雪晶随风飞散）
  const snowBurstCount = 48;
  const snowBurstGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  const snowBurstMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowBurstInst = new THREE.InstancedMesh(snowBurstGeo, snowBurstMat, snowBurstCount);
  const snowBurstData = [];
  for (let i = 0; i < snowBurstCount; i++) {
    snowBurstData.push({
      ox: (rng() - 0.5) * 1.6,
      oy: 0.9 + rng() * 3.3,
      oz: (rng() - 0.5) * 0.7,
      vx: (rng() - 0.4) * 3.4,
      vy: 0.9 + rng() * 2.4,
      vz: 0.5 + rng() * 2.2,
      rot: rng() * Math.PI,
    });
  }
  snowBurstInst.position.set(-6.8, 0, -4.2);
  snowBurstInst.visible = false;
  root.add(snowBurstInst);

  // 4.3 采摘寒雾草冰蓝星粉粒子（32 颗上升孢子）
  const sporeCount = 32;
  const sporeGeo = tracker.geo(new THREE.SphereGeometry(0.045, 6, 6));
  const sporeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sporeInst = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  const sporeData = [];
  for (let i = 0; i < sporeCount; i++) {
    sporeData.push({
      ang: rng() * Math.PI * 2,
      rad: 0.15 + rng() * 0.7,
      spd: 0.8 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
    });
  }
  sporeInst.position.set(-1.6, 0.25, -2.9);
  sporeInst.visible = false;
  root.add(sporeInst);

  // 交互实时动态状态机
  const fxState = {
    radarActive: false,
    radarProgress: 0,
    radarOriginX: -10.8,
    radarOriginZ: -1.2,
    radarCount: 0,

    steleCleared: false,
    steleClearProgress: 0,
    snowBurstTimer: 0,
    fireflySwarmTimer: 0,

    trackRevealTimer: 0,
    herbHarvestTimer: 0,
    herbCount: 0,
  };

  // 为 4 个微交互安放地面微光指引标（均严格位于 walkBounds 可达范围内）
  const interMarkers = [
    { x: -10.8, z: -1.2, color: 0x38bdf8 },
    { x: -6.8, z: -1.6, color: 0x6ee7b7 },
    { x: 5.8, z: -1.2, color: 0x60a5fa },
    { x: -1.6, z: -1.4, color: 0x7dd3fc },
  ].map((m) => {
    const mk = H.createFloorMarker(tracker, { color: m.color, radius: 0.72, isPortal: false });
    mk.group.position.set(m.x, 0, m.z);
    root.add(mk.group);
    return mk;
  });

  // 4 个深度微交互定义
  const interactables = [
    {
      id: 'frost_sense_pulse',
      label: '展开寒息感知·热源侦测脉冲',
      prompt: '按 [E] 展开「寒息感知」侦测密林暗影魔兽',
      x: -10.8,
      z: -1.2,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse, playerPos }) {
        fxState.radarActive = true;
        fxState.radarProgress = 0.001;
        fxState.radarOriginX = playerPos ? playerPos.x : -10.8;
        fxState.radarOriginZ = playerPos ? playerPos.z : -1.2;
        fxState.radarCount += 1;
        radarGroup.position.set(fxState.radarOriginX, 0.08, fxState.radarOriginZ);
        radarGroup.visible = true;

        playSfx('magic');
        triggerAtmospherePulse({
          color: 0x38bdf8,
          intensity: 6.4,
          x: fxState.radarOriginX,
          y: 3.0,
          z: fxState.radarOriginZ,
        });

        const lines = [
          '「寒息感知展开——左后雪松影下两头、溪谷北坡一头、东侧树丛还有一头……共四头寒霜魔狼，正借着雾气观察林道。」',
          '「冰蓝魔力波横扫林海，暗影里的四团琥珀热源无所遁形。只要不贸然踩入北坡领地，它们还不敢先动手。」',
        ];
        notify(lines[(fxState.radarCount - 1) % lines.length], 4600);
      },
    },
    {
      id: 'clear_claw_stele',
      label: '拂去寒霜界碑积雪',
      prompt: '按 [E] 拂去寒霜界碑积雪 · 唤醒猎人警戒符文',
      x: -6.8,
      z: -1.6,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const firstClear = !fxState.steleCleared;
        fxState.steleCleared = true;
        fxState.snowBurstTimer = 2.4;
        fxState.fireflySwarmTimer = 8.0;
        snowBurstInst.visible = true;

        playSfx('chime');
        triggerAtmospherePulse({
          color: 0x6ee7b7,
          intensity: 6.2,
          x: -6.8,
          y: 3.4,
          z: -3.6,
        });

        if (firstClear) {
          notify('拂去厚重积雪的刹那，碑上三道巨爪痕寒气微敛，澄岚猎人警戒符文骤然绽放苍金光芒！低雾退散，满林萤火绕碑升腾。', 4800);
        } else {
          notify('轻触界碑再度共鸣警戒符文，苍金清辉荡开周遭浓雾，成群翠绿萤火循光盘旋起舞。', 4200);
        }
      },
    },
    {
      id: 'inspect_wolf_tracks',
      label: '检查溪桥狼群足迹',
      prompt: '按 [E] 检查溪涧木桥东侧的发光狼群足迹',
      x: 5.8,
      z: -1.2,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.trackRevealTimer = 7.5;
        water.triggerRipple(0.62, 0.56);
        playSfx('crystal');
        triggerAtmospherePulse({
          color: 0x60a5fa,
          intensity: 4.5,
          x: 5.8,
          y: 1.8,
          z: -1.2,
        });
        notify('「爪印边缘的冻雪尚未板结，最多不过半刻钟前经过……步距匀称、爪痕收拢，是领头雪狼带着族群退往东北高坡了。」', 4600);
      },
    },
    {
      id: 'harvest_frostmist_herb',
      label: '采摘发光寒雾草',
      prompt: '按 [E] 采摘古松巨根旁的发光寒雾草',
      x: -1.6,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.herbHarvestTimer = 4.2;
        fxState.herbCount += 1;
        sporeInst.visible = true;
        water.triggerRipple(0.28, 0.52);
        playSfx('water');
        triggerAtmospherePulse({
          color: 0x7dd3fc,
          intensity: 4.8,
          x: -1.6,
          y: 1.6,
          z: -2.6,
        });
        const msg = fxState.herbCount === 1
          ? '指尖掠过冰凉晶莹的花穗，淡蓝寒雾星粉簌簌飘起——「品相极佳的发光寒雾草，带回澄岚公会交委托正好够买两份热肉饼。」'
          : `又细心折下一支霜露饱满的寒雾草（已采得 ${fxState.herbCount} 份），留足根茎好让来年继续抽芽。`;
        notify(msg, 4400);
      },
    },
  ];

  // ==========================================================================
  // 实时渲染更新循环（全面响应昼夜、天气、风力与 4 项微交互动态演出）
  // ==========================================================================
  function update(dt, elapsed, env) {
    const cDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.25;
    const night = env.nightFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const sun = env.sunFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.85;
    const flash = env.lightningFlash || 0;

    // 1. 溪水、石灯、铸铁灯、草甸、雪松与地标传送门更新
    water.update(elapsed, env);
    gladeMeadow.update(elapsed, env);
    guildLamp.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interMarkers) im.update(elapsed);
    for (const t of swayTrees) t.update(elapsed, env);
    for (let i = 0; i < ancientTrees.length; i++) {
      const at = ancientTrees[i];
      at.canopy.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.8) + i * 1.7) * (0.012 + wind * 0.032);
      if (at.clawGlowMat) {
        at.clawGlowMat.opacity = 0.45 + 0.35 * Math.sin(elapsed * 2.4) + (fxState.steleCleared ? 0.2 : 0);
      }
    }

    // 侦察标杆红布条随风猎猎摆动 & 出口挂灯响应昼夜
    scoutCloth.rotation.y = Math.sin(elapsed * (3.2 + wind * 5.0)) * (0.2 + wind * 0.35);
    runeRingMat.opacity = 0.35 + 0.25 * Math.sin(elapsed * 2.8) + (fxState.radarActive ? 0.4 : 0);
    const lampBoost = 0.65 + night * 1.35 + dusk * 0.85 + fog * 0.35;
    for (const em of exitLampMats) em.emissiveIntensity = lampBoost;

    // 2. 月光体积柱 & 右侧萤光秘境薄雾随昼夜变化
    for (let i = 0; i < moonShafts.length; i++) {
      const { handle, spec } = moonShafts[i];
      const isGlade = i === 3;
      const col = isGlade
        ? (sun > 0.5 ? 0xa7f3d0 : 0x6ee7b7)
        : dusk > 0.45
          ? 0xffcf96
          : sun > 0.5
            ? 0xe0f2fe
            : spec.col;
      const baseOp = isGlade ? 0.26 : 0.19;
      const op = baseOp * (0.7 + night * 0.48 + dusk * 0.3 + fog * 0.28 + flash * 1.1);
      handle.setState(col, op, elapsed);
    }
    gladeGlowMat.uniforms.uTime.value = elapsed;
    gladeGlowMat.uniforms.uIntensity.value = 0.72 + night * 0.55 + dusk * 0.28;
    gladeLight.intensity = (2.1 + night * 1.45 + Math.sin(elapsed * 2.2) * 0.25);
    creekLight.intensity = 1.2 + night * 1.1 + flash * 1.6;
    exitWarmLight.intensity = 0.9 + night * 1.25 + dusk * 0.85;

    // 3. 界碑净雪与驱雾状态演进
    if (fxState.steleCleared && fxState.steleClearProgress < 1) {
      fxState.steleClearProgress = Math.min(1, fxState.steleClearProgress + cDt * 1.35);
    }
    const clearP = fxState.steleClearProgress;
    // 积雪层缩小溶解消失
    for (const sc of steleSnowChunks) {
      const rem = Math.max(0, 1 - clearP * 1.35);
      sc.mesh.visible = rem > 0.02;
      if (sc.mesh.visible) {
        sc.mesh.scale.copy(sc.baseScale).multiplyScalar(rem);
        sc.mesh.position.y = sc.basePos.y + clearP * 0.45;
      }
    }
    steleSnowMat.opacity = Math.max(0, 0.96 * (1 - clearP));

    // 碑身猎人符文发光与苍金光环脉动
    const runePulse = 0.88 + 0.12 * Math.sin(elapsed * 3.8);
    steleFaceMat.emissive.setHex(clearP > 0.2 ? 0xfde047 : 0x7dd3fc);
    steleFaceMat.emissiveIntensity = (0.38 + clearP * 1.85 + night * 0.32) * runePulse;
    steleLight.color.setHex(clearP > 0.2 ? 0x6ee7b7 : 0x7dd3fc);
    steleLight.intensity = (1.15 + clearP * 3.2 + night * 0.55) * runePulse;
    steleAuraMat.opacity = clearP * (0.42 + 0.22 * Math.sin(elapsed * 3.1));
    steleAuraRing.scale.setScalar(0.95 + clearP * 0.28 + Math.sin(elapsed * 2.4) * 0.06);

    // 界碑净雪雪雾飘散粒子动画
    if (fxState.snowBurstTimer > 0) {
      fxState.snowBurstTimer = Math.max(0, fxState.snowBurstTimer - cDt);
      const t = 1 - fxState.snowBurstTimer / 2.4;
      snowBurstMat.opacity = Math.sin(t * Math.PI) * 0.92;
      for (let i = 0; i < snowBurstCount; i++) {
        const d = snowBurstData[i];
        dummy.position.set(
          d.ox + d.vx * t * 1.45,
          d.oy + d.vy * t - 1.15 * t * t,
          d.oz + d.vz * t * 1.25
        );
        dummy.rotation.set(d.rot + elapsed * 3.5, d.rot + elapsed * 2.8, 0);
        dummy.scale.setScalar((1 - t * 0.65) * 1.15);
        dummy.updateMatrix();
        snowBurstInst.setMatrixAt(i, dummy.matrix);
      }
      snowBurstInst.instanceMatrix.needsUpdate = true;
      if (fxState.snowBurstTimer <= 0) snowBurstInst.visible = false;
    }

    // 4. 林底幽蓝流雾 Shader 更新（受界碑净雪驱雾半径控制！）
    groundFogMat.uniforms.uTime.value = elapsed * (0.7 + wind * 0.9);
    groundFogMat.uniforms.uFogLevel.value = fog;
    groundFogMat.uniforms.uColor.value.setHex(
      dusk > 0.45 ? 0x7a6378 : sun > 0.5 ? 0xb4cbe2 : 0x4b749f
    );
    groundFogMat.uniforms.uClearRadius.value = clearP * 14.8;
    groundFogMat.uniforms.uClearStrength.value = clearP * 0.88;

    // 5. 【创意亮点①】寒息感知雷达扩散波 + 4 头潜伏魔兽狼眸/热源现形联动
    let scanRadius = -1;
    if (fxState.radarActive) {
      fxState.radarProgress += cDt * 0.58;
      scanRadius = fxState.radarProgress * 27.0;
      radarRingMat.uniforms.uProgress.value = Math.min(1, fxState.radarProgress);
      radarRingMat.uniforms.uTime.value = elapsed;
      const wallScale = Math.max(0.2, scanRadius);
      radarWall.scale.set(wallScale, 1.0, wallScale);
      radarWallMat.opacity = Math.max(0, (1 - fxState.radarProgress) * 0.36);

      if (fxState.radarProgress >= 1.0) {
        fxState.radarActive = false;
        radarGroup.visible = false;
      }
    }

    for (const beast of lurkingBeasts) {
      // 雷达前沿扫过该魔兽时立刻点亮 5.6 秒热源轮廓
      if (scanRadius > 0) {
        const dist = Math.hypot(beast.x - fxState.radarOriginX, beast.z - fxState.radarOriginZ);
        if (Math.abs(dist - scanRadius) < 2.1 && beast.revealTimer < 4.5) {
          beast.revealTimer = 5.6;
        }
      }
      if (beast.revealTimer > 0) {
        beast.revealTimer = Math.max(0, beast.revealTimer - cDt);
      }
      const revealAlpha = beast.revealTimer > 1.2
        ? Math.min(1, (5.6 - beast.revealTimer) * 4.5)
        : beast.revealTimer / 1.2;

      beast.thermalMat.uniforms.uReveal.value = revealAlpha;
      beast.thermalMat.uniforms.uTime.value = elapsed;
      beast.alertMat.opacity = revealAlpha * (0.65 + 0.35 * Math.sin(elapsed * 8.0 + beast.phase));
      beast.alertRing.rotation.z = elapsed * 2.4 + beast.phase;
      beast.alertRing.position.y = 2.35 + Math.sin(elapsed * 4.2 + beast.phase) * 0.12;
      beast.body.position.y = Math.sin(elapsed * 2.1 + beast.phase) * 0.04;

      // 平时暗影中的魔兽狼眸周期性眨眼微闪
      const blinkCycle = (elapsed * 0.72 + beast.phase) % 4.6;
      const isBlinking = blinkCycle > 4.32 && blinkCycle < 4.48;
      const eyeBase = (0.35 + night * 0.55) * (isBlinking ? 0.06 : 1.0);
      beast.eyeMat.opacity = Math.min(1, eyeBase + revealAlpha * 0.45);
      beast.eyeGroup.scale.y = isBlinking ? 0.15 : 1.0;
    }

    // 6. 满林 56 只萤火虫自由飞舞 & 界碑唤萤盘旋升腾
    if (fxState.fireflySwarmTimer > 0) {
      fxState.fireflySwarmTimer = Math.max(0, fxState.fireflySwarmTimer - cDt);
    }
    const swarmBlend = Math.min(1, fxState.fireflySwarmTimer / 2.2);
    ffMat.color.setHex(swarmBlend > 0.15 ? 0x86efac : 0xbef264);
    ffMat.opacity = 0.52 + night * 0.42 + swarmBlend * 0.25;
    for (let i = 0; i < fireflyCount; i++) {
      const f = fireflyData[i];
      const freeX = f.bx + Math.sin(elapsed * f.speed + f.phase) * 1.45;
      const freeY = f.by + Math.cos(elapsed * (f.speed * 1.25) + f.phase) * 0.55;
      const freeZ = f.bz + Math.cos(elapsed * (f.speed * 0.8) + f.phase) * 1.1;

      // 绕寒霜界碑盘旋升腾目标轨迹
      const swirlAng = f.orbitAngle + elapsed * (1.25 + (i % 4) * 0.18);
      const swirlX = -6.8 + Math.cos(swirlAng) * (f.orbitRad + Math.sin(elapsed + i) * 0.25);
      const swirlY = 0.75 + ((f.orbitH + elapsed * 0.55) % 4.6);
      const swirlZ = -4.2 + Math.sin(swirlAng) * f.orbitRad;

      const fx = freeX + (swirlX - freeX) * swarmBlend;
      const fy = freeY + (swirlY - freeY) * swarmBlend;
      const fz = freeZ + (swirlZ - freeZ) * swarmBlend;
      const sc = (0.55 + 0.55 * Math.sin(elapsed * 4.2 + f.phase)) * (1 + swarmBlend * 0.55);
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      fireflyInst.setMatrixAt(i, dummy.matrix);
    }
    fireflyInst.instanceMatrix.needsUpdate = true;

    // 7. 狼群足迹逐一点亮追踪虚线
    if (fxState.trackRevealTimer > 0) {
      fxState.trackRevealTimer = Math.max(0, fxState.trackRevealTimer - cDt);
    }
    const trActive = fxState.trackRevealTimer > 0;
    const trElapsed = 7.5 - fxState.trackRevealTimer;
    const trFade = fxState.trackRevealTimer < 1.2 ? fxState.trackRevealTimer / 1.2 : 1.0;
    trailArcMat.uniforms.uTime.value = elapsed;
    trailArcMat.uniforms.uIntensity.value = trActive ? Math.min(1, trElapsed * 1.4) * trFade : 0;
    for (let i = 0; i < wolfTrackMats.length; i++) {
      const baseOp = i < 4 ? 0.44 + 0.14 * Math.sin(elapsed * 2.5 + i) : 0.12;
      if (trActive) {
        const wave = Math.max(0, Math.min(1, (trElapsed * 5.2 - i) * 0.9));
        wolfTrackMats[i].opacity = baseOp + wave * 0.78 * trFade;
      } else {
        wolfTrackMats[i].opacity = baseOp;
      }
    }

    // 8. 发光寒雾草低俯微颤与冰蓝星粉上升动画
    if (fxState.herbHarvestTimer > 0) {
      fxState.herbHarvestTimer = Math.max(0, fxState.herbHarvestTimer - cDt);
      const t = 1 - fxState.herbHarvestTimer / 4.2;
      const bow = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.36;
      for (const st of herbStalks) {
        st.group.rotation.x = bow + Math.sin(elapsed * 7.0 + st.phase) * 0.06 * (1 - t);
      }
      herbLight.intensity = 1.3 + Math.sin(t * Math.PI) * 2.8;
      sporeMat.opacity = Math.sin(t * Math.PI) * 0.95;
      for (let i = 0; i < sporeCount; i++) {
        const sp = sporeData[i];
        const a = sp.ang + elapsed * 1.6;
        const r = sp.rad * (1 + t * 0.9);
        dummy.position.set(Math.cos(a) * r, t * 2.6 * sp.spd, Math.sin(a) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((1 - t * 0.5) * (0.7 + 0.4 * Math.sin(elapsed * 6 + sp.phase)));
        dummy.updateMatrix();
        sporeInst.setMatrixAt(i, dummy.matrix);
      }
      sporeInst.instanceMatrix.needsUpdate = true;
      if (fxState.herbHarvestTimer <= 0) sporeInst.visible = false;
    } else {
      for (const st of herbStalks) {
        st.group.rotation.x = Math.sin(elapsed * (1.8 + wind * 2.0) + st.phase) * 0.05;
      }
      herbLight.intensity = 1.05 + night * 0.55 + Math.sin(elapsed * 2.8) * 0.2;
    }
  }

  // ==========================================================================
  // Pass 5 · 检查（完整无泄漏资源清理；绝不误销毁 worldTex 共享纹理）
  // ==========================================================================
  return {
    group: root,
    spawns,
    portals,
    interactables,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["northforest"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
