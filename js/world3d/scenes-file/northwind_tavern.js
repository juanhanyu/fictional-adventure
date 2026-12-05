(function(global){
'use strict';
/**
 * northwind_tavern.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 赫兰前哨 · 北风堡炉火酒馆（致敬卷三第五章《炉火与雪》）
 *
 * 空间结构：开放式 HD-2D 石木舞台横截面（z > 3.2 零遮挡），
 * 以熊熊炽烈橘火的巨型中央石壁炉为暖光核心，对比双侧结满动态融化霜花的
 * 极北暴雪拱窗、右侧寒气渗缝的铁包木前线大门，配驯鹿角铁环烛火吊灯、
 * 原木吧台炖肉大铜锅、手绘赫兰北境布防作战图与 5 处高仪式感微交互。
 */

const SCENE_META = {
  id: 'northwind_tavern',
  walkBounds: { minX: -14.2, maxX: 14.2, minZ: -2.2, maxZ: 2.5 },
  camera: { height: 4.5, dist: 13.4, fov: 36, lookY: 2.2, minX: -7.5, maxX: 7.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['炉火与雪·添柴暖光暴涨与动态融霜窗', '赫兰北境战局沙盘全息推演'],
};

/* ============================================================================
 * 自定义高分辨率 Canvas 叙事纹理构建器（全量接入 tracker 防显存泄漏）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 赫兰北境布防作战图（1024x680 羊皮纸手绘等高线、冰封峡谷、风暴眼、安魂之地） */
function createHulanTacticalMapTex(THREE, tracker) {
  const w = 1024;
  const h = 680;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 羊皮纸泛黄底色与边缘做旧晕影
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, 620);
  bg.addColorStop(0, '#ead8b1');
  bg.addColorStop(0.68, '#d5b988');
  bg.addColorStop(1, '#9d7c4f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 羊皮纸纤细纸纹与折痕
  ctx.strokeStyle = 'rgba(84, 58, 30, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
  ctx.moveTo(0, h * 0.52); ctx.lineTo(w, h * 0.52);
  ctx.stroke();

  // 地图外装饰双框与经纬刻度
  ctx.strokeStyle = '#4a3219';
  ctx.lineWidth = 7;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // 极北冻原与山脉等高线（冰蓝墨绘出北境霜脉）
  ctx.strokeStyle = 'rgba(46, 86, 118, 0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const baseY = 120 + i * 52;
    ctx.moveTo(52, baseY);
    for (let x = 80; x <= w - 52; x += 48) {
      const wave = Math.sin(x * 0.011 + i * 0.9) * 24 + Math.cos(x * 0.025 - i) * 10;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.stroke();
  }

  // 手绘群山褶皱山脊图标
  const drawPeak = (px, py, s) => {
    ctx.fillStyle = 'rgba(72, 62, 54, 0.22)';
    ctx.beginPath();
    ctx.moveTo(px - s, py + s * 0.65);
    ctx.lineTo(px, py - s * 0.72);
    ctx.lineTo(px + s, py + s * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4d3a27';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, py - s * 0.72);
    ctx.lineTo(px + s * 0.16, py + s * 0.6);
    ctx.stroke();
  };
  [
    [220, 210, 32], [275, 185, 40], [335, 225, 28],
    [530, 150, 44], [600, 178, 36], [665, 145, 42],
    [760, 215, 48], [835, 190, 38], [875, 255, 34],
    [740, 395, 36], [820, 435, 42], [460, 470, 26],
  ].forEach(([x, y, s]) => drawPeak(x, y, s));

  // 冰封峡谷锯齿裂谷带（深靛蓝）
  ctx.strokeStyle = '#1e4e79';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(395, 465);
  ctx.lineTo(445, 390);
  ctx.lineTo(425, 330);
  ctx.lineTo(505, 275);
  ctx.lineTo(565, 240);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 云巅风暴眼螺旋气旋纹
  ctx.save();
  ctx.translate(648, 198);
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.65)';
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let t = 0; t < 3.8; t += 0.12) {
      const a = t * 2.2 + (arm * Math.PI * 2) / 3;
      const r = 8 + t * 14;
      const gx = Math.cos(a) * r;
      const gy = Math.sin(a) * r * 0.72;
      if (t === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 安魂之地（索尔希里奥多）盆地圆环与地脉矿纹
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.ellipse(815, 348, 78, 52, -0.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(124, 45, 18, 0.14)';
  ctx.fill();

  // 防线推进路线与红色战术箭头（北风堡 -> 冰封峡谷 -> 风暴眼 & 安魂之地）
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.moveTo(225, 455);
  ctx.quadraticCurveTo(350, 415, 488, 305);
  ctx.quadraticCurveTo(565, 240, 648, 198);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(488, 305);
  ctx.quadraticCurveTo(645, 325, 815, 348);
  ctx.stroke();
  ctx.setLineDash([]);

  // 四个关键据点印记
  const drawNode = (nx, ny, col, title, sub) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(nx, ny, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#2d1c0e';
    ctx.font = 'bold 26px "Microsoft YaHei", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, nx, ny + 38);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#5c3f24';
    ctx.fillText(sub, nx, ny + 60);
  };
  drawNode(225, 455, '#d97706', '北风堡前哨', 'Northwind Bastion');
  drawNode(488, 305, '#0284c7', '冰封峡谷', 'Ice Canyon Front');
  drawNode(648, 198, '#4f46e5', '云巅风暴眼', 'Wind God Altar');
  drawNode(815, 348, '#b91c1c', '安魂之地', 'Solshiriodo Basin');

  // 标题铭牌与罗盘玫瑰
  ctx.fillStyle = '#3b2412';
  ctx.font = 'bold 34px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('赫兰北境布防作战图', 64, 92);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#6b4726';
  ctx.fillText('HULAN NORTHERN FRONTIER · WINTER DEFENSE CHART', 64, 120);

  // 左下角精致罗盘玫瑰
  const rx = 118;
  const ry = 556;
  ctx.strokeStyle = '#4a3219';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(rx, ry, 44, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 48 : 28;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', rx, ry - 52);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tracker.tex(tex);
}

/** 2. 焦木金字酒馆招牌纹理 */
function createTavernSignTex(THREE, tracker) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, '#3a2315');
  g.addColorStop(0.5, '#2b180d');
  g.addColorStop(1, '#1e1109');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 124);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 42px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('北风堡 · 炉火酒馆', 256, 78);
  ctx.fillStyle = '#d9b56a';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('✦ HEARTH & SNOW · HULAN OUTPOST ✦', 256, 120);
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/** 3. 北境守军留言簿摊开双页（带干枯北极铃兰书签） */
function createLogbookPageTex(THREE, tracker) {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(0, 0, 512, 320);
  // 中缝折痕阴影
  const fold = ctx.createLinearGradient(236, 0, 276, 0);
  fold.addColorStop(0, 'rgba(70,45,20,0)');
  fold.addColorStop(0.5, 'rgba(60,36,15,0.42)');
  fold.addColorStop(1, 'rgba(70,45,20,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(236, 0, 40, 320);

  // 手写行线与文字笔记
  ctx.strokeStyle = 'rgba(110, 82, 50, 0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 44; y < 292; y += 26) {
    ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(234, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(278, y); ctx.lineTo(488, y); ctx.stroke();
  }
  ctx.fillStyle = '#3d2817';
  ctx.font = 'bold 20px "Microsoft YaHei", serif';
  ctx.fillText('北风堡炉火纪事', 36, 38);
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('· 霜月十七：暴雪封路，炖肉管够', 28, 70);
  ctx.fillText('· 霜月廿一：峡谷斥候借走三壶热酒', 28, 122);
  ctx.fillText('· 霜月廿六：西坡雪线又下压半里', 28, 174);
  ctx.fillText('  —— 愿推门而入者皆有暖火可依', 28, 252);

  ctx.fillStyle = '#243c5a';
  ctx.fillText('· 过客「渔」留：冰膜稳，前路清。', 286, 96);
  ctx.fillText('· 另注：炉边热红酒切忌加太多肉桂', 286, 148);
  // 压干的小小北极铃兰水彩印记
  ctx.strokeStyle = '#5c7c68';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(418, 274);
  ctx.quadraticCurveTo(405, 224, 434, 190);
  ctx.stroke();
  [
    [418, 220], [428, 204], [438, 212],
  ].forEach(([bx, by]) => {
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/** 4. 门口雪靴微融雪水湿润反光斑贴图 */
function createSnowMeltPuddleTex(THREE, tracker) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  g.addColorStop(0, 'rgba(186, 224, 255, 0.56)');
  g.addColorStop(0.55, 'rgba(148, 197, 240, 0.28)');
  g.addColorStop(1, 'rgba(148, 197, 240, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(128, 128, 112, 74, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // 零星融化雪粒点
  ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
  for (let i = 0; i < 18; i++) {
    const a = i * 2.17;
    const r = 18 + (i % 5) * 16;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.65, 3 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.tex(tex);
}

/* ============================================================================
 * 自定义 GLSL Shader 构建器（动态融霜暴雪窗 / 壁炉暖光晕 / 前线大门寒气缝光）
 * ============================================================================ */

/** GLSL ①：结满羽毛状霜花 + 窗外斜飞暴风雪 + 随壁炉火势实时动态融霜的观景窗 */
function createFrostedBlizzardWindowMat(THREE, tracker, seed = 0.0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFrostMelt: { value: 0.12 },     // 0=厚重结霜, 1=添柴火旺霜花大幅融退
      uHearthGlow: { value: 0.35 },    // 玻璃映出的壁炉暖金反射
      uWind: { value: 0.9 },
      uLightning: { value: 0.0 },
      uNightFactor: { value: 1.0 },
      uDuskFactor: { value: 0.0 },
      uSunFactor: { value: 0.0 },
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
      uniform float uSeed;
      uniform float uFrostMelt;
      uniform float uHearthGlow;
      uniform float uWind;
      uniform float uLightning;
      uniform float uNightFactor;
      uniform float uDuskFactor;
      uniform float uSunFactor;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.08 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        // 1. 窗外极北天空底色（随昼夜平滑响应 + 暴雪闪电）
        vec3 nightSky = mix(vec3(0.08, 0.16, 0.34), vec3(0.03, 0.06, 0.17), uv.y);
        vec3 duskSky  = mix(vec3(0.55, 0.32, 0.38), vec3(0.14, 0.16, 0.36), uv.y);
        vec3 dawnSky  = mix(vec3(0.58, 0.76, 0.94), vec3(0.26, 0.48, 0.78), uv.y);
        vec3 sky = nightSky * uNightFactor + duskSky * uDuskFactor + dawnSky * uSunFactor;
        sky += vec3(0.75, 0.88, 1.0) * uLightning * 0.85;

        // 窗外极光淡淡微脉
        float aurora = exp(-pow((uv.y - 0.72 + sin(uv.x * 5.0 + uTime * 0.45 + uSeed) * 0.07) * 5.5, 2.0));
        sky += vec3(0.14, 0.56, 0.68) * aurora * (0.28 + 0.35 * uNightFactor);

        // 2. 三层高速斜飞暴风雪条纹粒子
        float snowTotal = 0.0;
        float spd = 1.4 + uWind * 2.4;
        for (int layer = 0; layer < 3; layer++) {
          float fl = float(layer) + 1.0;
          vec2 suv = uv * vec2(10.0 + fl * 7.0, 6.0 + fl * 5.0);
          suv.x += uTime * spd * (1.25 + fl * 0.55) + uv.y * (2.6 + uWind * 1.8) + uSeed * 3.1;
          suv.y += uTime * (1.1 + fl * 0.45);
          vec2 cell = floor(suv);
          vec2 gv = fract(suv) - 0.5;
          float rnd = hash21(cell + fl * 19.3);
          vec2 offs = vec2(rnd - 0.5, fract(rnd * 37.1) - 0.5) * 0.55;
          // 细长风雪斜纹
          vec2 d = gv - offs;
          float streak = exp(-(d.x * d.x * 16.0 + d.y * d.y * 95.0));
          snowTotal += streak * (0.35 + 0.65 * step(0.42, rnd)) / fl;
        }
        vec3 col = sky + vec3(0.84, 0.94, 1.0) * snowTotal * (0.55 + uWind * 0.75);

        // 3. 窗角向中心延展的冰晶羽毛状霜花（随 uFrostMelt 实时融化退散！）
        vec2 edgeD = min(uv, 1.0 - uv);
        float borderDist = min(edgeD.x, edgeD.y);
        float cornerDist = length(uv - vec2(0.5));
        float crystalNoise = fbm(uv * 11.0 + vec2(uSeed * 4.0, 1.7));
        float feather = fbm(uv * 26.0 + vec2(crystalNoise * 2.2));
        float frostRadius = mix(0.24, 0.62, clamp(uFrostMelt, 0.0, 1.0));
        float frostMask = smoothstep(frostRadius, frostRadius - 0.34, cornerDist - crystalNoise * 0.24);
        float edgeFrost = smoothstep(0.18 - uFrostMelt * 0.11, 0.0, borderDist - feather * 0.07);
        float frost = clamp((1.0 - frostMask) * 0.85 + edgeFrost * 0.95, 0.0, 1.0);
        frost *= smoothstep(0.22, 0.78, crystalNoise * 0.65 + feather * 0.55);

        vec3 iceCol = mix(vec3(0.76, 0.91, 1.0), vec3(0.95, 0.98, 1.0), feather);
        // 添柴火旺时霜花边缘与玻璃泛出柔美暖金炉火反光
        vec3 warmRefl = vec3(1.0, 0.68, 0.32) * uHearthGlow * (0.35 + 0.65 * (1.0 - uv.y));
        col = mix(col, iceCol + warmRefl * 0.45, frost * 0.88);
        col += warmRefl * (0.28 + uFrostMelt * 0.42) * (0.45 + 0.55 * sin(uTime * 6.5 + uv.x * 4.0) * 0.12);

        // 窗棂角落淡淡融水微光
        float alpha = clamp(0.72 + frost * 0.24 + snowTotal * 0.14, 0.68, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** GLSL ②：壁炉炽烈橘火体积柔光幕（响应添柴增幅，与火焰跃动同步） */
function createHearthRadianceMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.75 },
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
        vec2 p = (vUv - vec2(0.5, 0.25)) * vec2(1.75, 1.35);
        float r = length(p);
        float flick = 0.9 + 0.1 * sin(uTime * 12.7) * cos(uTime * 7.9 + vUv.x * 5.0);
        float glow = exp(-r * r * 3.1) * flick;
        vec3 col = mix(vec3(1.0, 0.38, 0.08), vec3(1.0, 0.82, 0.42), exp(-r * 2.4));
        float alpha = clamp(glow * uIntensity * 0.56, 0.0, 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** GLSL ③：北境铁包木前线大门门缝渗入的冷冽蓝白风雪光晕 */
function createFrostDoorSeamMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.9 },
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
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        float seam = exp(-pow((vUv.x - 0.5) * 9.0, 2.0));
        float draft = 0.65 + 0.35 * sin(vUv.y * 12.0 - uTime * (4.0 + uWind * 5.0));
        float vFade = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        vec3 col = mix(vec3(0.32, 0.72, 1.0), vec3(0.88, 0.97, 1.0), seam);
        float alpha = seam * draft * vFade * (0.45 + uWind * 0.38);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/* ============================================================================
 * 精细 3D 道具与雕塑装配辅助函数
 * ============================================================================ */

/** 精致北境驯鹿角铁环烛火吊灯（6 组弯曲分叉鹿角 + 10 支滴蜡烛火 + 暖光 PointLight） */
function createAntlerChandelier(THREE, tracker, worldTex, { withLight = true, seed = 0 } = {}) {
  const g = new THREE.Group();
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.45, metalness: 0.82 }));
  const antlerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8cab2, roughness: 0.68, metalness: 0.04 }));
  const antlerTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1e8d8, roughness: 0.52 }));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.58 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7e }));

  // 悬链与顶铁钩
  const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.9, 6)), ironMat);
  chain.position.y = 1.55;
  g.add(chain);

  const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 8)), ironMat);
  hub.position.y = 0.08;
  g.add(hub);

  // 主熟铁圆环 + 4 根斜拉铁索
  const radius = 1.18;
  const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius, 0.055, 8, 28)), ironMat);
  ring.rotation.x = Math.PI * 0.5;
  g.add(ring);

  const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.56, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const strut = new THREE.Mesh(strutGeo, ironMat);
    strut.position.set(Math.cos(a) * radius * 0.5, 0.52, Math.sin(a) * radius * 0.5);
    strut.rotation.z = Math.cos(a) * 0.84;
    strut.rotation.x = -Math.sin(a) * 0.84;
    g.add(strut);
  }

  // 6 组立体多分支弯曲驯鹿角雕塑
  const beamGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.062, 0.88, 7));
  const tineGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.036, 0.48, 6));
  const tipGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.22, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const antlerGrp = new THREE.Group();
    antlerGrp.position.set(Math.cos(a) * (radius * 0.86), 0.04, Math.sin(a) * (radius * 0.86));
    antlerGrp.rotation.y = -a;

    const mainBeam = new THREE.Mesh(beamGeo, antlerMat);
    mainBeam.position.set(0.28, 0.16, 0);
    mainBeam.rotation.z = -1.02;
    antlerGrp.add(mainBeam);

    const tine1 = new THREE.Mesh(tineGeo, antlerMat);
    tine1.position.set(0.42, 0.42, 0.12);
    tine1.rotation.set(0.26, 0, -0.35);
    const tine2 = new THREE.Mesh(tineGeo, antlerMat);
    tine2.position.set(0.58, 0.38, -0.1);
    tine2.rotation.set(-0.28, 0, -0.68);
    const tip = new THREE.Mesh(tipGeo, antlerTipMat);
    tip.position.set(0.68, 0.58, -0.14);
    tip.rotation.z = -0.5;
    antlerGrp.add(tine1, tine2, tip);
    g.add(antlerGrp);
  }

  // 10 支滴蜡粗蜡烛与摇曳火焰
  const dishGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.065, 0.04, 8));
  const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.046, 0.28, 7));
  const flameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 6));
  const flames = [];
  const halos = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cx = Math.cos(a) * radius;
    const cz = Math.sin(a) * radius;
    const dish = new THREE.Mesh(dishGeo, ironMat);
    dish.position.set(cx, 0.05, cz);
    const waxH = 0.8 + (i % 3) * 0.18;
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.scale.y = waxH;
    wax.position.set(cx, 0.06 + 0.14 * waxH, cz);
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(cx, 0.09 + 0.28 * waxH + 0.06, cz);
    g.add(dish, wax, fl);
    flames.push(fl);

    if (i % 2 === 0) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffc66d,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(cx, fl.position.y + 0.04, cz);
      sp.scale.set(0.75, 0.75, 1);
      g.add(sp);
      halos.push(spMat);
    }
  }

  let light = null;
  if (withLight) {
    light = new THREE.PointLight(0xffbe68, 3.2, 16, 1.55);
    light.position.set(0, -0.25, 0);
    g.add(light);
  }

  return {
    group: g,
    update(elapsed, boost = 1.0, gustShake = 0.0) {
      const sway = 0.032 + gustShake * 0.18;
      g.rotation.z = Math.sin(elapsed * (1.2 + gustShake * 6.5) + seed) * sway;
      g.rotation.x = Math.cos(elapsed * (0.9 + gustShake * 5.2) + seed) * sway * 0.65;
      const flick = 0.92 + 0.08 * Math.sin(elapsed * 9.4 + seed) - gustShake * 0.22 * Math.abs(Math.sin(elapsed * 22.0));
      for (let i = 0; i < flames.length; i++) {
        flames[i].scale.y = Math.max(0.45, (0.88 + 0.24 * Math.sin(elapsed * 11.2 + i * 1.3 + seed)) * boost * flick);
        flames[i].rotation.z = gustShake * Math.sin(elapsed * 18.0 + i) * 0.65;
      }
      for (let i = 0; i < halos.length; i++) {
        halos[i].opacity = Math.min(0.92, (0.42 + 0.08 * Math.sin(elapsed * 8.1 + i)) * boost * flick);
      }
      if (light) light.intensity = Math.max(1.2, 3.1 * boost * flick);
    },
  };
}

/** 构造厚橡木长方酒桌 + 两条长凳 + 桌上油灯、锡酒壶与麦酒杯 */
function createTavernTableSet(THREE, tracker, worldTex, { seed = 1, withLantern = true, withGuidebook = false } = {}) {
  const g = new THREE.Group();
  const oakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 }));
  const darkOak = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2415, roughness: 0.78 }));
  const pewterMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.35, metalness: 0.78 }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.8 }));

  // 桌面与四腿横撑
  const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.12, 1.15)), oakMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const legGeo = tracker.geo(new THREE.BoxGeometry(0.13, 0.76, 0.13));
  [[-0.96, -0.42], [0.96, -0.42], [-0.96, 0.42], [0.96, 0.42]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkOak);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.08, 0.1)), darkOak);
  stretcher.position.y = 0.22;
  g.add(stretcher);

  // 南北两侧长条木凳
  const benchTopGeo = tracker.geo(new THREE.BoxGeometry(2.1, 0.08, 0.34));
  const benchLegGeo = tracker.geo(new THREE.BoxGeometry(0.1, 0.44, 0.28));
  [-0.84, 0.84].forEach((bz) => {
    const bt = new THREE.Mesh(benchTopGeo, oakMat);
    bt.position.set(0, 0.45, bz);
    bt.receiveShadow = true;
    g.add(bt);
    [-0.78, 0.78].forEach((lx) => {
      const bl = new THREE.Mesh(benchLegGeo, darkOak);
      bl.position.set(lx, 0.22, bz);
      g.add(bl);
    });
  });

  // 桌上锡酒壶 + 两只木麦酒杯
  const jug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.095, 0.28, 9)), pewterMat);
  jug.position.set(-0.55, 0.98, -0.14);
  const mug1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.055, 0.16, 8)), oakMat);
  mug1.position.set(-0.22, 0.92, 0.18);
  const mug2 = mug1.clone();
  mug2.position.set(0.46, 0.92, -0.2);
  g.add(jug, mug1, mug2);

  // 可选彩蛋：霍尔的《赫兰雪地温泉一百选》闲书 + 赫兰旅人皮囊
  if (withGuidebook) {
    const book = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.36)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 }))
    );
    book.position.set(0.68, 0.87, 0.16);
    book.rotation.y = 0.28;
    const satchel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 0.24)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.82 }))
    );
    satchel.position.set(-0.88, 0.64, 0.84);
    satchel.rotation.y = -0.35;
    g.add(book, satchel);
  }

  let lanternGlow = null;
  if (withLantern) {
    const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.08, 8)), brassMat);
    lBase.position.set(0.1, 0.88, -0.02);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 2.1,
      roughness: 0.18,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.068, 0.2, 8)), glassMat);
    glass.position.set(0.1, 1.02, -0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.1, 8)), brassMat);
    cap.position.set(0.1, 1.16, -0.02);
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(0.1, 1.04, -0.02);
    sp.scale.set(1.2, 1.2, 1);
    g.add(lBase, glass, cap, sp);
    lanternGlow = { glassMat, spMat, seed };
  }

  return {
    group: g,
    update(elapsed, boost = 1.0, gustShake = 0.0) {
      if (!lanternGlow) return;
      const fl = 0.9 + 0.1 * Math.sin(elapsed * 10.5 + lanternGlow.seed * 2.3)
        - gustShake * 0.3 * Math.abs(Math.sin(elapsed * 24.0 + lanternGlow.seed));
      lanternGlow.glassMat.emissiveIntensity = Math.max(0.8, 2.0 * boost * fl);
      lanternGlow.spMat.opacity = Math.min(0.85, Math.max(0.2, 0.48 * boost * fl));
    },
  };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { H, worldTex, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 共享核心材质（clone 独立 repeat 避免污染 worldTex 全局缓存，全量受 tracker 管理）
  const woodFloorTex = tracker.tex(worldTex.woodPlanks('dark').map.clone());
  woodFloorTex.repeat.set(6, 3);
  woodFloorTex.needsUpdate = true;
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa47c5b,
    map: woodFloorTex,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const stoneTex = tracker.tex(worldTex.stoneWall('dark').clone());
  stoneTex.repeat.set(4, 2);
  stoneTex.needsUpdate = true;
  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e95a3,
    map: stoneTex,
    roughness: 0.88,
    metalness: 0.05,
  }));

  const chimneyStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x777e8c,
    map: stoneTex,
    roughness: 0.86,
  }));

  const timberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1d,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b4428,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202630,
    roughness: 0.44,
    metalness: 0.82,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc97343,
    roughness: 0.3,
    metalness: 0.84,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9ad4e,
    roughness: 0.34,
    metalness: 0.78,
  }));

  /* ==========================================================================
   * 阶段 1 · 精制：开放式石木酒馆空间骨架、地板地毯、分段镂空后墙与窗外雪景
   * ========================================================================== */

  // 1.1 厚实暖木地板（y = 0, z ∈ [-4.2, 4.8]）
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 9.2)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.3);
  floor.receiveShadow = true;
  group.add(floor);

  // 壁炉前手工编织深红鎏金毛绒地毯 + 金色流苏滚边
  const carpetTex = worldTex.royalCarpet('#6e1d24', '#eab308');
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.92,
    metalness: 0.04,
  }));
  const carpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.6, 3.45)), carpetMat);
  carpet.rotation.x = -Math.PI * 0.5;
  carpet.position.set(-0.6, 0.014, 0.35);
  carpet.receiveShadow = true;
  group.add(carpet);

  const fringeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcb45a, roughness: 0.86 }));
  [-3.95, 2.75].forEach((fx) => {
    const fringe = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.16, 3.42)), fringeMat);
    fringe.rotation.x = -Math.PI * 0.5;
    fringe.position.set(fx, 0.016, 0.35);
    group.add(fringe);
  });

  // 门槛微融雪水湿润反光斑 + 粗麻门垫（南门与东前线大门内侧）
  const puddleTex = createSnowMeltPuddleTex(THREE, tracker);
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: puddleTex,
    transparent: true,
    opacity: 0.82,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    depthWrite: false,
  }));
  const matMeshMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f5539, roughness: 0.96 }));
  [
    [-13.8, 0.9, 0.1],
    [13.7, 0.4, -0.15],
  ].forEach(([px, pz, rot]) => {
    const rug = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.03, 1.85)), matMeshMat);
    rug.position.set(px + (px < 0 ? -0.45 : 0.45), 0.015, pz);
    group.add(rug);
    const pd = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 1.5)), puddleMat);
    pd.rotation.x = -Math.PI * 0.5;
    pd.rotation.z = rot;
    pd.position.set(px, 0.018, pz + 0.15);
    group.add(pd);
  });

  // 1.2 分段式后石墙（在 x=-6.8 与 x=9.8 处留出真实镂空窗洞，不遮挡窗外暴雪！）
  const backZ = -3.85;
  const wallH = 8.8;
  const addBackWallBlock = (x1, x2, y1, y2) => {
    const bw = x2 - x1;
    const bh = y2 - y1;
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, 0.48)), stoneWallMat);
    m.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, backZ);
    m.receiveShadow = true;
    group.add(m);
  };
  // 窗洞范围：左窗 x ∈ [-8.25, -5.35], y ∈ [1.45, 4.75]；右窗 x ∈ [8.35, 11.25], y ∈ [1.45, 4.75]
  addBackWallBlock(-15.5, -8.25, 0, wallH);
  addBackWallBlock(-8.25, -5.35, 0, 1.45);
  addBackWallBlock(-8.25, -5.35, 4.75, wallH);
  addBackWallBlock(-5.35, 8.35, 0, wallH);
  addBackWallBlock(8.35, 11.25, 0, 1.45);
  addBackWallBlock(8.35, 11.25, 4.75, wallH);
  addBackWallBlock(11.25, 15.5, 0, wallH);

  // 厚橡木底部护墙板（wainscoting y = 0..1.35）
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 1.32, 0.12)), timberMat);
  wainscot.position.set(0, 0.66, backZ + 0.28);
  wainscot.receiveShadow = true;
  group.add(wainscot);
  const wainscotCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.9, 0.1, 0.2)), warmOakMat);
  wainscotCap.position.set(0, 1.34, backZ + 0.3);
  group.add(wainscotCap);

  // 左右侧山墙（z ∈ [-4.0, 2.95]，严格停在 z < 3.0 绝不遮挡摄像机！）
  [-15.35, 15.35].forEach((sx) => {
    const sw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, wallH, 7.0)), stoneWallMat);
    sw.position.set(sx, wallH * 0.5, -0.5);
    sw.receiveShadow = true;
    group.add(sw);
    const sideWain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.32, 6.8)), timberMat);
    sideWain.position.set(sx + (sx < 0 ? 0.28 : -0.28), 0.66, -0.5);
    group.add(sideWain);
    // 前剖面装饰收口厚柱（停在 z = 2.72，maxZ = 3.00 严格 < 3.2 绝不挡镜头）
    const endPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, wallH, 0.56)), timberMat);
    endPillar.position.set(sx + (sx < 0 ? 0.12 : -0.12), wallH * 0.5, 2.72);
    group.add(endPillar);
  });

  // 1.3 厚重原木立柱、45°斜撑梁木与人字木屋架（只延伸至 z = 2.0，绝不挡镜头）
  const pillarXs = [-14.8, -10.5, -5.25, -2.55, 1.35, 5.15, 11.4, 14.8];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.38, 7.2, 0.42));
  const braceGeo = tracker.geo(new THREE.BoxGeometry(0.22, 1.55, 0.24));
  pillarXs.forEach((px) => {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(px, 3.6, backZ + 0.34);
    post.castShadow = true;
    group.add(post);
    // 左右斜撑角木
    [-1, 1].forEach((dir) => {
      if ((px < -14 && dir < 0) || (px > 14 && dir > 0)) return;
      const brace = new THREE.Mesh(braceGeo, timberMat);
      brace.position.set(px + dir * 0.55, 6.18, backZ + 0.34);
      brace.rotation.z = dir * 0.72;
      group.add(brace);
    });
  });

  // 横贯酒馆的顶横梁、纵檩木与坡屋顶骨架
  const topGirder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.46, 0.52)), timberMat);
  topGirder.position.set(0, 6.9, backZ + 0.35);
  group.add(topGirder);

  const trussXs = [-11.5, -4.2, 4.8, 11.8];
  trussXs.forEach((tx) => {
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.42, 6.4)), timberMat);
    crossBeam.position.set(tx, 6.82, -0.8);
    crossBeam.castShadow = true;
    group.add(crossBeam);

    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 1.85, 0.28)), timberMat);
    kingPost.position.set(tx, 7.85, -1.2);
    group.add(kingPost);

    [-1, 1].forEach((s) => {
      const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.3, 4.2)), timberMat);
      rafter.position.set(tx, 7.72, -1.2 + s * 1.45);
      rafter.rotation.x = s * 0.46;
      group.add(rafter);
    });
  });

  // 暗暖木板坡顶背板（仅罩住后半部 z ∈ [-4.2, 1.4]）
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.9 }));
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 6.6)), roofMat);
  roofBack.position.set(0, 8.2, -1.2);
  roofBack.rotation.x = Math.PI * 0.5 + 0.24;
  group.add(roofBack);

  // 1.4 窗外立体暴雪极北远景（z = -7.2..-16.5，透过两扇霜花大窗真实可见！）
  const exteriorGroup = new THREE.Group();
  const extSkyMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0c1a36 }));
  const extBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(38, 16)), extSkyMat);
  extBackdrop.position.set(0, 5.2, -14.5);
  exteriorGroup.add(extBackdrop);

  // 窗外雪脊轮廓与雪松剪影
  const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x162b4f }));
  [
    [-8.5, 2.2, -11.8, 7.5, 4.8],
    [-4.2, 2.8, -12.6, 8.2, 5.6],
    [8.2, 2.4, -12.2, 7.8, 5.2],
    [12.4, 2.1, -11.4, 6.8, 4.5],
  ].forEach(([rx, ry, rz, rw, rh]) => {
    const peak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rw * 0.5, rh, 4)), ridgeMat);
    peak.position.set(rx, ry, rz);
    peak.rotation.y = Math.PI * 0.25;
    exteriorGroup.add(peak);
  });

  const extTrees = [];
  [
    [-8.8, -6.8, 0.72], [-5.8, -7.8, 0.85], [-7.2, -9.2, 0.95],
    [8.6, -7.2, 0.78], [10.9, -6.9, 0.82], [9.8, -9.1, 0.92],
  ].forEach(([tx, tz, sc], idx) => {
    const pine = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: idx + 11 });
    pine.group.position.set(tx, -0.4, tz);
    exteriorGroup.add(pine.group);
    extTrees.push(pine);
  });
  group.add(exteriorGroup);

  /* ==========================================================================
   * 阶段 2 · 再精细化：巨型中央石壁炉、三扇差异化出口门扉、霜花暴雪窗、
   *                    鹿角吊灯、原木吧台铜锅列阵、赫兰布防作战图与酒桌
   * ========================================================================== */

  // 2.1 巨型中央石壁炉（x = -0.6, z = -3.25，在 H.createFireplace 上大幅扩容加建）
  const hearthX = -0.6;
  const hearthZ = -3.22;
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(hearthX, 0, hearthZ);

  const fireplace = H.createFireplace(tracker, { width: 3.15, height: 2.55, color: 0x9c968d });
  hearthGroup.add(fireplace.group);

  // 扩容粗石炉台基座（石阶宽台，稍微向前突出，暖光反射）
  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.15, 0.22, 1.55)), chimneyStoneMat);
  hearthPad.position.set(0, 0.11, 0.25);
  hearthPad.receiveShadow = true;
  hearthGroup.add(hearthPad);

  // 拔高至屋顶的粗石渐收烟囱胸墙 + 熟铁箍带 + 北境驯鹿盾徽
  const chimneyLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.25, 2.1, 1.05)), chimneyStoneMat);
  chimneyLower.position.set(0, 3.65, -0.05);
  chimneyLower.castShadow = true;
  const chimneyUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 3.6, 0.92)), chimneyStoneMat);
  chimneyUpper.position.set(0, 6.45, -0.1);
  hearthGroup.add(chimneyLower, chimneyUpper);

  [2.72, 4.72].forEach((by, idx) => {
    const band = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(idx === 0 ? 3.38 : 2.5, 0.11, 1.12)),
      ironMat
    );
    band.position.set(0, by, -0.04);
    hearthGroup.add(band);
  });

  // 粗厚焦木壁炉架（mantel）
  const woodMantel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.85, 0.22, 1.08)), timberMat);
  woodMantel.position.set(0, 2.66, 0.08);
  woodMantel.castShadow = true;
  hearthGroup.add(woodMantel);

  // 烟囱胸墙悬挂北境护卫铁圆盾 + 交叉战戟装饰
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 16)), ironMat);
  crestShield.rotation.x = Math.PI * 0.5;
  crestShield.position.set(0, 3.85, 0.52);
  const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 10, 10)), goldMat);
  shieldBoss.position.set(0, 3.85, 0.56);
  hearthGroup.add(crestShield, shieldBoss);
  [-1, 1].forEach((dir) => {
    const spear = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 6)), timberMat);
    spear.position.set(0, 3.85, 0.48);
    spear.rotation.z = dir * 0.68;
    hearthGroup.add(spear);
  });

  // 炉膛内炽热余烬炭床 + 熟铁护火栅栏
  const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff5a18),
    emissiveIntensity: 2.2,
    roughness: 0.9,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.05, 0.16, 0.65)), emberBedMat);
  emberBed.position.set(0, 0.18, 0.04);
  hearthGroup.add(emberBed);

  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6)), ironMat);
    bar.position.set(i * 0.28, 0.45, 0.44);
    hearthGroup.add(bar);
  }
  const grateRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.04, 0.04)), ironMat);
  grateRail.position.set(0, 0.64, 0.44);
  hearthGroup.add(grateRail);

  // 壁炉台架上的暖心生活道具：陶瓷盐罐、铜水壶、风干腊肉与香草束、烤暖的羊毛手套
  const ceramicMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.42 }));
  const saltJar1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10)), ceramicMat);
  saltJar1.position.set(-1.35, 2.89, 0.22);
  const saltJar2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.09, 0.19, 10)), ceramicMat);
  saltJar2.position.set(-1.08, 2.86, 0.28);
  const kettle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 10)), copperMat);
  kettle.scale.set(1.05, 0.86, 1.05);
  kettle.position.set(1.18, 2.9, 0.22);
  const kettleHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI)), ironMat);
  kettleHandle.position.set(1.18, 3.01, 0.22);
  hearthGroup.add(saltJar1, saltJar2, kettle, kettleHandle);

  // 挂在炉架下缘的风干腊肉串与烤干草药束
  const curedMeatMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c2d23, roughness: 0.66 }));
  const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.9 }));
  [-1.32, -1.04].forEach((mx, i) => {
    const sausage = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.06, 0.28, 5, 8)), curedMeatMat);
    sausage.position.set(mx, 2.25 - i * 0.06, 0.46);
    hearthGroup.add(sausage);
  });
  [1.08, 1.32].forEach((hx, i) => {
    const herb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.34, 6)), herbMat);
    herb.rotation.x = Math.PI;
    herb.position.set(hx, 2.26 - i * 0.05, 0.46);
    hearthGroup.add(herb);
  });

  // 壁炉右侧高高码放的干松木柴垛 + 熟铁火钳架
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x563722, roughness: 0.9 }));
  const logCutMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a976, roughness: 0.8 }));
  const woodLogGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.72, 8));
  woodLogGeo.rotateX(Math.PI * 0.5);
  const logStackCoords = [
    [2.38, 0.11], [2.6, 0.11], [2.82, 0.11], [3.04, 0.11],
    [2.49, 0.29], [2.71, 0.29], [2.93, 0.29],
    [2.6, 0.47], [2.82, 0.47],
    [2.71, 0.65],
  ];
  logStackCoords.forEach(([lx, ly]) => {
    const lg = new THREE.Mesh(woodLogGeo, [barkMat, logCutMat, logCutMat]);
    lg.position.set(lx, ly, 0.15);
    lg.castShadow = true;
    hearthGroup.add(lg);
  });
  // 铁火钳与火铲架
  const pokerStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 8)), ironMat);
  pokerStand.position.set(-2.32, 0.03, 0.42);
  const pokerRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.08, 6)), ironMat);
  pokerRod.position.set(-2.32, 0.56, 0.42);
  const tongsRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.96, 6)), ironMat);
  tongsRod.position.set(-2.22, 0.5, 0.44);
  tongsRod.rotation.z = -0.09;
  hearthGroup.add(pokerStand, pokerRod, tongsRod);

  // 添柴时动态投入炉膛的两根松木（平时隐藏，按 [E] 添柴时抛落入火！）
  const thrownLogs = [];
  for (let i = 0; i < 2; i++) {
    const tLog = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 0.76, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x613b22,
        emissive: new THREE.Color(0xff5e1a),
        emissiveIntensity: 0.4,
        roughness: 0.82,
      }))
    );
    tLog.visible = false;
    hearthGroup.add(tLog);
    thrownLogs.push(tLog);
  }

  // 壁炉炽烈暖橙体积光晕幕（GLSL ②）+ 地板红毯摇曳暖光斑 + 铜水壶热气 + 广域主火光
  const hearthGlowMat = createHearthRadianceMat(THREE, tracker);
  const hearthGlowPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 4.2)), hearthGlowMat);
  hearthGlowPlane.position.set(0, 1.35, 0.56);
  hearthGroup.add(hearthGlowPlane);

  const hearthFloorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xff8a30,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthFloorGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.2, 4.0)), hearthFloorGlowMat);
  hearthFloorGlow.rotation.x = -Math.PI * 0.5;
  hearthFloorGlow.position.set(0, 0.024, 2.25);
  hearthGroup.add(hearthFloorGlow);

  const kettleSteamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5e4,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));
  const kettleSteam = new THREE.Sprite(kettleSteamMat);
  kettleSteam.position.set(1.18, 3.28, 0.22);
  kettleSteam.scale.set(0.55, 0.72, 1);
  hearthGroup.add(kettleSteam);

  const hearthWarmFill = new THREE.PointLight(0xff842b, 4.2, 22, 1.45);
  hearthWarmFill.position.set(0, 1.75, 1.65);
  hearthGroup.add(hearthWarmFill);

  group.add(hearthGroup);

  // 2.2 左右两扇结满霜花的北境暴雪观景窗（左窗可被风推开一扇！）
  const frostWindowMats = [];
  let leftCasementPivot = null;

  const buildBlizzardWindow = (wx, seed, isLeft) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.1, backZ + 0.16);

    // 粗石窗框与厚实木窗台
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.25, 0.22, 0.58)), timberMat);
    sill.position.set(0, -1.68, 0.14);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 0.28, 0.52)), timberMat);
    lintel.position.set(0, 1.68, 0.12);
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.22, 3.4, 0.46));
    const jL = new THREE.Mesh(jambGeo, timberMat);
    jL.position.set(-1.48, 0, 0.1);
    const jR = jL.clone();
    jR.position.x = 1.48;
    wg.add(sill, lintel, jL, jR);

    // 顶部拱形木框装饰
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.48, 0.11, 8, 22, Math.PI)), timberMat);
    archTrim.position.set(0, 1.56, 0.18);
    wg.add(archTrim);

    // GLSL 动态融霜暴雪玻璃（左窗拆成固定右扇 + 可被暴雪吹开的左窗扇！）
    const glassMat = createFrostedBlizzardWindowMat(THREE, tracker, seed);
    frostWindowMats.push(glassMat);

    if (isLeft) {
      // 右半固定窗扇
      const rightPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.42, 3.18)), glassMat);
      rightPane.position.set(0.71, 0, -0.02);
      wg.add(rightPane);

      // 左半可旋转窗扇（带铁窗栓与木窗棂，绕左铰链旋转推入室内！）
      const pivot = new THREE.Group();
      pivot.position.set(-1.42, 0, 0.04);
      const sashGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.4, 3.16)), glassMat);
      sashGlass.position.set(0.7, 0, 0);
      const sashV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 3.18, 0.1)), timberMat);
      sashV.position.set(1.38, 0, 0.04);
      const sashMidH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.4, 0.08, 0.1)), timberMat);
      sashMidH.position.set(0.7, 0.12, 0.04);
      const sashTopH = sashMidH.clone();
      sashTopH.position.y = 0.92;
      const sashBotH = sashMidH.clone();
      sashBotH.position.y = -0.78;
      const latch = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.08, 0.14)), ironMat);
      latch.position.set(1.32, -0.18, 0.09);
      pivot.add(sashGlass, sashV, sashMidH, sashTopH, sashBotH, latch);
      wg.add(pivot);
      leftCasementPivot = pivot;

      // 右半窗棂横条
      [-0.78, 0.12, 0.92].forEach((hy) => {
        const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.08, 0.1)), timberMat);
        bar.position.set(0.72, hy, 0.05);
        wg.add(bar);
      });
    } else {
      const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 3.18)), glassMat);
      pane.position.set(0, 0, -0.02);
      wg.add(pane);
      // 十字与六格木窗棂
      const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 3.22, 0.12)), timberMat);
      vBar.position.z = 0.05;
      wg.add(vBar);
      [-0.78, 0.12, 0.92].forEach((hy) => {
        const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.08, 0.1)), timberMat);
        hBar.position.set(0, hy, 0.05);
        wg.add(hBar);
      });
    }

    // 窗外斜射进室内的极北冷蓝微光束（与炉火暖橙绝妙反差）
    const coldShaft = H.createVolumetricShaft(tracker, {
      topR: 0.72,
      botR: 1.85,
      height: 6.4,
      color: 0x7dd3fc,
      opacity: 0.11,
    });
    coldShaft.mesh.position.set(isLeft ? 0.35 : -0.35, -1.25, 2.15);
    coldShaft.mesh.rotation.set(0.58, 0, isLeft ? -0.14 : 0.14);
    wg.add(coldShaft.mesh);

    // 窗台淡淡的蓝白冷色补光 + 窗台冬青松枝与红果生活小景
    const winLight = new THREE.PointLight(0x7cc8ff, 1.35, 8.5, 1.8);
    winLight.position.set(0, 0.1, 0.8);
    wg.add(winLight);

    const hollyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.86 }));
    const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc82333, roughness: 0.45 }));
    const sprig = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.08, 0.16)), hollyMat);
    sprig.position.set(isLeft ? 0.65 : -0.65, -1.53, 0.28);
    wg.add(sprig);
    [-0.24, 0, 0.24].forEach((bx) => {
      const berry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 7, 7)), berryMat);
      berry.position.set((isLeft ? 0.65 : -0.65) + bx, -1.49, 0.34);
      wg.add(berry);
    });

    group.add(wg);
    return { shaft: coldShaft, light: winLight };
  };

  const leftWinRig = buildBlizzardWindow(-6.8, 0.0, true);
  const rightWinRig = buildBlizzardWindow(9.8, 3.7, false);

  // 2.3 赫兰北境布防作战图 + 立体战术小旗 + 下方战情案几 + 3D 全息推演装置（x = -4.2, z = -3.45）
  const mapGroup = new THREE.Group();
  mapGroup.position.set(-4.0, 2.75, backZ + 0.33);

  const mapTex = createHulanTacticalMapTex(THREE, tracker);
  const mapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mapTex,
    emissive: new THREE.Color(0x1f3554),
    emissiveIntensity: 0.12,
    roughness: 0.72,
  }));
  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.72, 1.86, 0.12)), timberMat);
  const mapBoard = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 1.66)), mapMat);
  mapBoard.position.z = 0.068;
  mapGroup.add(mapFrame, mapBoard);

  // 8 枚黄铜图钉 + 5 枚插在地图上的立体红蓝 3D 战术小旗
  const pinGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
  [
    [-1.18, 0.76], [1.18, 0.76], [-1.18, -0.76], [1.18, -0.76],
    [0, 0.76], [0, -0.76], [-1.18, 0], [1.18, 0],
  ].forEach(([px, py]) => {
    const pin = new THREE.Mesh(pinGeo, goldMat);
    pin.position.set(px, py, 0.085);
    mapGroup.add(pin);
  });

  const flagSpecs = [
    { x: -0.68, y: -0.26, col: 0xf59e0b }, // 北风堡
    { x: -0.04, y: 0.09, col: 0x38bdf8 },  // 冰封峡谷
    { x: 0.36, y: 0.35, col: 0x818cf8 },   // 云巅风暴眼
    { x: 0.78, y: -0.02, col: 0xef4444 },  // 安魂之地
    { x: -0.35, y: 0.22, col: 0x22d3ee },  // 斥候哨点
  ];
  flagSpecs.forEach((fs) => {
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6)), ironMat);
    pole.rotation.x = Math.PI * 0.5;
    pole.position.set(fs.x, fs.y, 0.18);
    const cloth = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.065, 0.15, 3)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: fs.col,
        emissive: new THREE.Color(fs.col),
        emissiveIntensity: 0.45,
        roughness: 0.45,
      }))
    );
    cloth.rotation.z = -Math.PI * 0.5;
    cloth.position.set(fs.x + 0.06, fs.y + 0.02, 0.27);
    mapGroup.add(pole, cloth);
  });

  // 创意亮点 ②：地图前方 3D 魔法战术全息坐标光环与脉冲航线（平时微弱待机，按 [E] 依次逐点点亮！）
  const holoGroup = new THREE.Group();
  holoGroup.position.z = 0.22;
  const holoNodes = [
    { name: '冰封峡谷', x: -0.04, y: 0.09, color: 0x38bdf8 },
    { name: '云巅风暴眼', x: 0.36, y: 0.35, color: 0x818cf8 },
    { name: '安魂之地', x: 0.78, y: -0.02, color: 0xf59e0b },
  ].map((n) => {
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: n.color,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.14, 0.19, 24)), ringMat);
    outerRing.position.set(n.x, n.y, 0.08);
    const innerRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.06, 0.09, 18)), ringMat);
    innerRing.position.set(n.x, n.y, 0.16);
    const gem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.055, 0)),
      tracker.mat(new THREE.MeshBasicMaterial({
        color: n.color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      }))
    );
    gem.position.set(n.x, n.y, 0.24);
    holoGroup.add(outerRing, innerRing, gem);
    return { ...n, outerRing, innerRing, gem, ringMat, gemMat: gem.material };
  });

  // 脉冲战术航线连线
  const linePts = [
    new THREE.Vector3(-0.68, -0.26, 0.12),
    new THREE.Vector3(-0.04, 0.09, 0.16),
    new THREE.Vector3(0.36, 0.35, 0.18),
    new THREE.Vector3(-0.04, 0.09, 0.16),
    new THREE.Vector3(0.78, -0.02, 0.18),
  ];
  const holoLineGeo = tracker.geo(new THREE.BufferGeometry().setFromPoints(linePts));
  const holoLineMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  }));
  const holoLines = new THREE.Line(holoLineGeo, holoLineMat);
  holoGroup.add(holoLines);

  const holoLight = new THREE.PointLight(0x38bdf8, 0.0, 7.5, 1.8);
  holoLight.position.set(0.2, 0.1, 0.9);
  holoGroup.add(holoLight);
  mapGroup.add(holoGroup);
  group.add(mapGroup);

  // 作战图正下方战情木案几（摊开卷轴、蜡烛、铜罗盘）
  const mapDesk = new THREE.Group();
  mapDesk.position.set(-4.0, 0, -2.95);
  const deskTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.1, 0.92)), warmOakMat);
  deskTop.position.y = 0.82;
  deskTop.castShadow = true;
  mapDesk.add(deskTop);
  [[-0.95, -0.34], [0.95, -0.34], [-0.95, 0.34], [0.95, 0.34]].forEach(([dx, dz]) => {
    const dl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.8, 0.11)), timberMat);
    dl.position.set(dx, 0.4, dz);
    mapDesk.add(dl);
  });
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe9d8b0, roughness: 0.8 }));
  const scrollRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 10)), scrollMat);
  scrollRoll.rotation.z = Math.PI * 0.5;
  scrollRoll.position.set(-0.48, 0.92, 0.08);
  const compass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 12)), goldMat);
  compass.position.set(0.42, 0.89, 0.12);
  mapDesk.add(scrollRoll, compass);
  group.add(mapDesk);

  // 2.4 右中区厚橡木长吧台 + 酒架墙 + 热气腾腾炖肉大铜锅 + 高脚吧台凳（x = 4.2..9.6, z = -2.45..-1.4）
  const barGroup = new THREE.Group();
  barGroup.position.set(6.4, 0, -2.1);

  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 1.08, 0.86)), timberMat);
  barCounter.position.set(0, 0.54, 0.52);
  barCounter.castShadow = true;
  barCounter.receiveShadow = true;
  const barTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.46, 0.12, 1.06)), warmOakMat);
  barTop.position.set(0, 1.12, 0.52);
  barTop.castShadow = true;
  const footRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 8)), goldMat);
  footRail.rotation.z = Math.PI * 0.5;
  footRail.position.set(0, 0.22, 1.08);
  barGroup.add(barCounter, barTop, footRail);

  // 背后三层酒架墙 + 琥珀红酒瓶矩阵 + 倾斜橡木麦酒桶
  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.6, 3.25, 0.42)), timberMat);
  rackBack.position.set(-0.1, 1.62, -1.28);
  barGroup.add(rackBack);
  const bottleColors = [0x991b1b, 0xb45309, 0x166534, 0xd97706, 0x7c2d12];
  const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.068, 0.34, 8));
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 1.18 + shelf * 0.68;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.35, 0.07, 0.38)), warmOakMat);
    plank.position.set(-0.1, sy, -1.04);
    barGroup.add(plank);
    for (let b = 0; b < 9; b++) {
      if (shelf === 0 && b > 5) continue;
      const bMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: bottleColors[(b + shelf * 2) % bottleColors.length],
        emissive: new THREE.Color(bottleColors[(b + shelf * 2) % bottleColors.length]),
        emissiveIntensity: 0.22,
        roughness: 0.16,
        metalness: 0.08,
      }));
      const bottle = new THREE.Mesh(bottleGeo, bMat);
      bottle.position.set(-1.95 + b * 0.44, sy + 0.2, -1.02);
      barGroup.add(bottle);
    }
  }

  // 两只厚重卧式橡木啤酒大桶 + 黄铜酒龙头
  [-1.95, 1.78].forEach((bx) => {
    const keg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.88, 14)), warmOakMat);
    keg.rotation.x = Math.PI * 0.5;
    keg.position.set(bx, 1.56, -0.82);
    const hoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.022, 6, 16)), ironMat);
    hoop1.position.set(bx, 1.56, -0.54);
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6)), goldMat);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(bx, 1.48, -0.32);
    barGroup.add(keg, hoop1, tap);
  });

  // 吧台热气腾腾的铸铁炖肉大铜锅 + 暖红热香料酒铜壶
  const stoveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 0.26, 12)), ironMat);
  stoveBase.position.set(-0.62, 1.28, 0.48);
  const cauldron = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42, 14, 12)), copperMat);
  cauldron.scale.set(1.05, 0.84, 1.05);
  cauldron.position.set(-0.62, 1.52, 0.48);
  const stewSurfaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd96b27,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.72,
    roughness: 0.2,
  }));
  const stewTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 16)), stewSurfaceMat);
  stewTop.rotation.x = -Math.PI * 0.5;
  stewTop.position.set(-0.62, 1.76, 0.48);
  const ladle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.54, 6)), warmOakMat);
  ladle.position.set(-0.46, 1.9, 0.52);
  ladle.rotation.z = -0.38;
  barGroup.add(stoveBase, cauldron, stewTop, ladle);

  // 热香料葡萄酒铜壶与成排泛着暖红/琥珀流光的酒杯
  const mulledPitcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.36, 10)), copperMat);
  mulledPitcher.position.set(0.22, 1.36, 0.44);
  barGroup.add(mulledPitcher);

  const spicedWineLiquidMats = [];
  for (let m = 0; m < 4; m++) {
    const mx = 0.65 + m * 0.34;
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.058, 0.18, 8)), warmOakMat);
    cup.position.set(mx, 1.27, 0.62 - (m % 2) * 0.16);
    const wineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: m < 2 ? 0xdc2626 : 0xf59e0b,
      emissive: new THREE.Color(m < 2 ? 0xef4444 : 0xf59e0b),
      emissiveIntensity: 0.55,
      roughness: 0.18,
    }));
    const wineTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.058, 10)), wineMat);
    wineTop.rotation.x = -Math.PI * 0.5;
    wineTop.position.set(mx, 1.362, cup.position.z);
    barGroup.add(cup, wineTop);
    spicedWineLiquidMats.push(wineMat);
  }

  // 切开的黑麦面包与金黄奶酪木砧板
  const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.04, 0.38)), warmOakMat);
  board.position.set(-1.72, 1.2, 0.54);
  const loaf = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.16, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c622e, roughness: 0.85 }))
  );
  loaf.scale.set(1.35, 0.68, 0.88);
  loaf.position.set(-1.82, 1.29, 0.52);
  const cheese = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 3)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.58 }))
  );
  cheese.position.set(-1.52, 1.27, 0.56);
  barGroup.add(board, loaf, cheese);

  // 吧台上方招牌与暖黄灯光源
  const barSignTex = createTavernSignTex(THREE, tracker);
  const barSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.2, 1.0)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: barSignTex, roughness: 0.55 }))
  );
  barSign.position.set(-0.1, 3.85, -1.02);
  barGroup.add(barSign);

  const barLight = new THREE.PointLight(0xffb45c, 2.5, 12, 1.65);
  barLight.position.set(-0.2, 2.75, 0.45);
  barGroup.add(barLight);

  // 三张高脚原木吧台凳
  [-1.35, 0.05, 1.45].forEach((sx) => {
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.07, 12)), warmOakMat);
    seat.position.set(sx, 0.78, 1.38);
    barGroup.add(seat);
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.78, 6)), timberMat);
      leg.position.set(sx + Math.cos(a) * 0.16, 0.39, 1.38 + Math.sin(a) * 0.16);
      leg.rotation.z = Math.cos(a) * 0.09;
      leg.rotation.x = -Math.sin(a) * 0.09;
      barGroup.add(leg);
    }
  });
  group.add(barGroup);

  // 2.5 两盏北境驯鹿角铁环烛火吊灯（分别挂在左右中轴横梁下方）
  const leftChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 1.1 });
  leftChandelier.group.position.set(-4.2, 4.95, -0.35);
  const rightChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 4.3 });
  rightChandelier.group.position.set(4.8, 4.95, -0.35);
  group.add(leftChandelier.group, rightChandelier.group);

  // 2.6 左右两侧前景边缘厚橡木酒桌组合（留出宽敞畅通的中央横向主通廊！）
  const tableSet1 = createTavernTableSet(THREE, tracker, worldTex, { seed: 1.7, withLantern: true, withGuidebook: true });
  tableSet1.group.position.set(-9.1, 0, 1.55);
  tableSet1.group.rotation.y = 0.06;
  const tableSet2 = createTavernTableSet(THREE, tracker, worldTex, { seed: 5.2, withLantern: true, withGuidebook: false });
  tableSet2.group.position.set(10.2, 0, 1.55);
  tableSet2.group.rotation.y = -0.08;
  group.add(tableSet1.group, tableSet2.group);

  // 2.7 炉畔暖心小圆木桌（微交互 ⑤：北境守军留言簿 + 木架烘烤中的羊毛手套，x = 2.4, z = 0.5）
  const nookGroup = new THREE.Group();
  nookGroup.position.set(2.45, 0, -0.25);
  const nookTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.54, 0.08, 16)), warmOakMat);
  nookTop.position.y = 0.76;
  nookTop.castShadow = true;
  const nookStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.16, 0.74, 8)), timberMat);
  nookStem.position.y = 0.37;
  const nookBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 12)), timberMat);
  nookBase.position.y = 0.04;
  nookGroup.add(nookTop, nookStem, nookBase);

  // 摊开的守军留言簿
  const logbookTex = createLogbookPageTex(THREE, tracker);
  const logbookMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: logbookTex,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.14,
    roughness: 0.75,
  }));
  const logbookCover = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.52, 0.035, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4a2511, roughness: 0.85 }))
  );
  logbookCover.position.set(-0.1, 0.82, 0.06);
  logbookCover.rotation.y = -0.24;
  const logbookPages = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.32)), logbookMat);
  logbookPages.rotation.x = -Math.PI * 0.5;
  logbookPages.rotation.z = 0.24;
  logbookPages.position.set(-0.1, 0.842, 0.06);
  nookGroup.add(logbookCover, logbookPages);

  // 木架烘暖中的米白羊毛手套（交互时轻柔翻面！）
  const mittenRack = new THREE.Group();
  mittenRack.position.set(0.28, 0.8, -0.14);
  const rackPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 6)), timberMat);
  rackPost.position.y = 0.18;
  const rackCross = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6)), timberMat);
  rackCross.rotation.z = Math.PI * 0.5;
  rackCross.position.y = 0.34;
  const woolMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf2e9da, roughness: 0.94 }));
  const mittenPivot = new THREE.Group();
  mittenPivot.position.y = 0.34;
  [-0.1, 0.1].forEach((mx) => {
    const mit = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.055, 0.11, 4, 8)), woolMat);
    mit.position.set(mx, -0.09, 0);
    const cuff = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88 }))
    );
    cuff.position.set(mx, -0.01, 0);
    mittenPivot.add(mit, cuff);
  });
  mittenRack.add(rackPost, rackCross, mittenPivot);
  nookGroup.add(mittenRack);
  group.add(nookGroup);

  // 2.8 墙柱极北风味挂饰：绒毛厚斗篷、雪地皮靴、弯角酒筒与原木角桶
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2c3c54, roughness: 0.92 }));
  const furMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6cab8, roughness: 0.95 }));
  [[-10.5, 2.3], [1.35, 2.25], [11.4, 2.3]].forEach(([cx, cy]) => {
    const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.35, 7)), cloakMat);
    cloak.position.set(cx, cy, backZ + 0.62);
    cloak.scale.set(0.9, 1.0, 0.42);
    const furCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.065, 6, 12)), furMat);
    furCollar.rotation.x = Math.PI * 0.5;
    furCollar.position.set(cx, cy + 0.54, backZ + 0.62);
    group.add(cloak, furCollar);
  });

  // 放在后墙墙脚的两双雪地皮靴与角落原木酒桶（低矮靠边缘，绝不挡视角）
  const bootMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 }));
  [[-10.7, -3.15], [-10.42, -3.12], [1.22, -3.15], [1.5, -3.12]].forEach(([bx, bz]) => {
    const boot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 0.38, 8)), bootMat);
    boot.position.set(bx, 0.19, bz);
    const furTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.09, 0.08, 8)), furMat);
    furTop.position.set(bx, 0.37, bz);
    group.add(boot, furTop);
  });

  // 左右最外缘前景低矮原木角桶（x = ±14.6, z = 2.65，低矮装点景框不挡视线）
  [-14.55, 14.55].forEach((kx) => {
    const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.4, 0.86, 12)), warmOakMat);
    barrel.position.set(kx, 0.43, 2.62);
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.02, 6, 14)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(kx, 0.62, 2.62);
    group.add(barrel, hoop);
  });

  /* ==========================================================================
   * 2.9 三扇精准对准权威出口的建筑门扉
   * ========================================================================== */

  // 出口 ① 左墙南侧厚橡木大门 -> road (-13.2, 0.9)
  const southDoor = new THREE.Group();
  southDoor.position.set(-15.05, 0, 0.9);
  const sFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 3.25, 2.15)), timberMat);
  sFrame.position.y = 1.62;
  const sLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 2.95, 1.72)), warmOakMat);
  sLeaf.position.set(0.08, 1.48, 0);
  for (let i = 0; i < 3; i++) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 1.68)), ironMat);
    strap.position.set(0.09, 0.65 + i * 0.85, 0);
    southDoor.add(strap);
  }
  const sRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 6, 12)), goldMat);
  sRing.rotation.y = Math.PI * 0.5;
  sRing.position.set(0.22, 1.38, 0.56);
  // 南门暖黄风灯 + 门楣焦木金字小招牌
  const sLanternLight = new THREE.PointLight(0xffcb74, 1.7, 8, 1.7);
  sLanternLight.position.set(0.65, 3.1, 0);
  const sLanternOrb = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.14, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49e }))
  );
  sLanternOrb.position.set(0.42, 3.05, 0);
  const sDoorSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.75, 0.54)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: barSignTex, roughness: 0.55 }))
  );
  sDoorSign.rotation.y = Math.PI * 0.5;
  sDoorSign.position.set(0.24, 3.62, 0);
  southDoor.add(sFrame, sLeaf, sRing, sLanternLight, sLanternOrb, sDoorSign);
  group.add(southDoor);

  // 出口 ② 左后霜窗观景侧门 -> glow_sheep_hill (-11.4, -1.7)
  const hillDoor = new THREE.Group();
  hillDoor.position.set(-12.2, 0, backZ + 0.3);
  const hFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 3.15, 0.34)), timberMat);
  hFrame.position.y = 1.57;
  const hLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 2.86, 0.18)), warmOakMat);
  hLeaf.position.set(0, 1.44, 0.08);
  // 侧门上半部星绿微光观景窗（遥望南坡萤尾羊山丘！）
  const hillGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.72,
    roughness: 0.18,
  }));
  const hGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 1.15)), hillGlassMat);
  hGlass.position.set(0, 2.04, 0.19);
  const hillLantern = new THREE.PointLight(0x86efac, 1.25, 7.5, 1.8);
  hillLantern.position.set(0, 2.3, 0.8);
  hillDoor.add(hFrame, hLeaf, hGlass, hillLantern);
  group.add(hillDoor);

  // 出口 ③ 右侧极厚重防风铁包木前线大门 -> ice_canyon (13.2, 0.4)
  const frontDoor = new THREE.Group();
  frontDoor.position.set(15.05, 0, 0.4);
  const fFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 3.55, 2.48)), timberMat);
  fFrame.position.y = 1.78;
  const fLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.22, 2.02)), timberMat);
  fLeaf.position.set(-0.08, 1.62, 0);
  // 3 道重型熟铁包箍 + 粗大横插橡木防风门栓
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.18, 2.04)), ironMat);
    band.position.set(-0.1, 0.58 + i * 1.02, 0);
    frontDoor.add(band);
  }
  const boltBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 2.32)), warmOakMat);
  boltBar.position.set(-0.24, 1.52, 0);
  frontDoor.add(fFrame, fLeaf, boltBar);

  // 门缝透入的冷冽蓝白风雪光晕（GLSL ③ + 冰蓝冷光束 + 冷色 PointLight）
  const frostSeamMat = createFrostDoorSeamMat(THREE, tracker);
  const seamPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 3.2)), frostSeamMat);
  seamPlane.rotation.y = -Math.PI * 0.5;
  seamPlane.position.set(-0.22, 1.62, 0.98);
  const seamPlane2 = seamPlane.clone();
  seamPlane2.position.z = -0.98;
  frontDoor.add(seamPlane, seamPlane2);

  const frontColdShaft = H.createVolumetricShaft(tracker, {
    topR: 0.45,
    botR: 1.55,
    height: 4.8,
    color: 0x93c5fd,
    opacity: 0.17,
  });
  frontColdShaft.mesh.position.set(-1.65, 1.45, 0);
  frontColdShaft.mesh.rotation.z = -1.28;
  frontDoor.add(frontColdShaft.mesh);

  const frontDoorLight = new THREE.PointLight(0x60a5fa, 2.1, 10, 1.6);
  frontDoorLight.position.set(-1.1, 1.8, 0);
  frontDoor.add(frontDoorLight);
  group.add(frontDoor);

  /* ==========================================================================
   * 阶段 3 · 高质量化：3 套物理感零垃圾粒子系统（壁炉火星 / 铜锅白雾 / 窗隙暴雪）
   * ========================================================================== */

  // 3.1 壁炉上升螺旋火星粒子（90 颗，添柴时剧烈喷涌）
  const EMBER_CNT = 90;
  const emberPos = new Float32Array(EMBER_CNT * 3);
  const emberMeta = [];
  for (let i = 0; i < EMBER_CNT; i++) {
    emberMeta.push({
      x: hearthX + (Math.random() - 0.5) * 1.8,
      y: 0.25 + Math.random() * 4.2,
      z: hearthZ + 0.15 + Math.random() * 0.95,
      vy: 0.55 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2,
      drift: 0.35 + Math.random() * 0.65,
    });
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffb347,
    size: 0.28,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  group.add(emberPoints);

  // 3.2 吧台炖肉大铜锅 & 热红酒半透明温暖白雾粒子（48 颗，斟酒时加倍浓密飘香）
  const STEAM_CNT = 48;
  const steamGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.62));
  const steamMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff3e0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const steamInst = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_CNT);
  const steamData = [];
  for (let i = 0; i < STEAM_CNT; i++) {
    const fromWine = i >= 30;
    steamData.push({
      baseX: fromWine ? 6.95 + (Math.random() - 0.5) * 0.75 : 5.78 + (Math.random() - 0.5) * 0.45,
      baseZ: fromWine ? -1.52 + (Math.random() - 0.5) * 0.3 : -1.62 + (Math.random() - 0.5) * 0.35,
      h: Math.random() * 2.4,
      speed: 0.38 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 0.85,
    });
  }
  group.add(steamInst);

  // 3.3 推开左窗栓瞬间卷入室内的凛冽蓝白暴雪漩涡粒子（80 颗）
  const GUST_CNT = 80;
  const gustPos = new Float32Array(GUST_CNT * 3);
  const gustMeta = [];
  for (let i = 0; i < GUST_CNT; i++) {
    gustMeta.push({
      x: -6.8,
      y: 2.8,
      z: -3.5,
      vx: 0.6 + Math.random() * 3.8,
      vy: -1.4 + Math.random() * 1.1,
      vz: 2.2 + Math.random() * 4.5,
      life: Math.random(),
    });
  }
  const gustGeo = tracker.geo(new THREE.BufferGeometry());
  gustGeo.setAttribute('position', new THREE.BufferAttribute(gustPos, 3));
  const gustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xdbf4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gustPoints = new THREE.Points(gustGeo, gustMat);
  group.add(gustPoints);

  /* ==========================================================================
   * 阶段 4 · 创意化：权威出口锚点 + 5 处高仪式感微交互（含 2 项震撼创意亮点）
   * ========================================================================== */

  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      road: { x: -13.2, z: 0.9, spawnX: -11.4, spawnZ: 1.0, radius: 2.0, color: 0xfbbf24 },
      glow_sheep_hill: { x: -11.4, z: -1.7, spawnX: -9.8, spawnZ: -1.1, radius: 1.95, color: 0x86efac },
      ice_canyon: { x: 13.2, z: 0.4, spawnX: 11.4, spawnZ: 0.6, radius: 2.05, color: 0x38bdf8 },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [0.5, 1.35];

  // 实时交互动态状态机
  const state = {
    hearthHeat: 0.2,          // 壁炉暖力 [0..1]，添柴飙升至 1.0 并动态融化双窗霜花
    hearthSurge: 0.0,         // 火星喷涌强度
    logThrowT: 0.0,           // 新添松木抛入炉膛动画进度
    stokeCount: 0,

    mapActive: 0.0,           // 战术全息投影亮度
    mapBriefIdx: 0,           // 轮播 3 条赫兰前线军情纪要

    wineBoost: 0.0,           // 热香料红酒与炖肉蒸气增益
    wineCount: 0,

    windowGustTimer: 0.0,     // 左窗被暴雪吹开倒计时（1.85 秒后重重合拢上栓）
    windowOpenRatio: 0.0,

    mittenFlipT: 0.0,         // 烤暖手套翻面与留言簿微光
    logbookIdx: 0,
  };

  const interMarkers = [];
  const registerInteractable = (cfg) => {
    const fm = H.createFloorMarker(tracker, {
      color: cfg.markerColor || 0xfbbf24,
      radius: 0.65,
      isPortal: false,
    });
    fm.group.position.set(cfg.x, 0, cfg.z);
    group.add(fm.group);
    interMarkers.push(fm);
    return {
      id: cfg.id,
      label: cfg.label,
      prompt: cfg.prompt,
      x: cfg.x,
      z: cfg.z,
      radius: cfg.radius || 1.95,
      onInteract: cfg.onInteract,
    };
  };

  const stokeLines = [
    '两根干松木投入炽烈炭火！噼啪火星腾空旋转，暖橙光浪涌满整座北风堡，两侧拱窗的冰霜正寸寸融化……',
    '松脂在橘红烈焰里滋滋作响，炉温骤然攀升！窗玻璃映出柔美暖金倒影，把零下数十度的极北风雪隔在了门外。',
    '炉火与雪——哪怕前线山雨欲来，这一刻手心里捧着的松木暖意，便足以让人重新积蓄奔赴风雪的勇气。',
  ];

  const mapBriefings = [
    '【赫兰战报 · 壹 · 冰封峡谷】魔法光环锁定峡谷防线：风雪线三日内南移七里，各方佣兵与斥候正在峡谷北口汇集。',
    '【赫兰战报 · 贰 · 云巅风暴眼】靛蓝符文环急速旋转：高空风崖魔力乱流异常飙升，唯有破开疾风之壁方可窥见真相。',
    '【赫兰战报 · 叁 · 安魂之地】深红星标亮起于群山褶皱深处：「索尔希里奥多」的地脉魔晶矿脉正传来沉闷的古龙残响……',
  ];

  const wineLines = [
    '从铜锅里舀起一勺滚烫的肉桂热香料葡萄酒！醇厚果香与炖肉暖雾扑面而来，冻僵的指尖立刻回暖。',
    '热红酒在橡木杯中泛起琥珀红流光——据说连霍尔老师那本《赫兰美食指南》都给北风堡的炖肉打过五星。',
    '窗外风雪呼啸，吧台铜锅却咕嘟作响。轻抿一口温热香料酒，再切一块烤脆的黑麦面包，整个人都活了过来。',
  ];

  const logbookLines = [
    '把壁炉旁木架上烤得蓬松暖和的羊毛手套翻了个面，翻开留言簿：「暴雪封路，炖肉管够——北风堡永不熄炉。」',
    '留言簿夹着一朵压干的淡蓝北极铃兰，旁边一行克制字迹写着：「过客『渔』留：冰膜稳，前路清。」',
    '守军斥候在页脚歪歪扭扭留下一句：「给下一位推开铁包木大门的同行者——记得多穿一层护手，峡谷的风会咬人。」',
  ];

  const interactables = [
    // 创意亮点 ① · 炉火与雪 · 添柴暖光暴涨
    registerInteractable({
      id: 'stoke_hearth_fire',
      label: '往壁炉添柴·暖光暴涨',
      prompt: '按 [E] 往中央壁炉投入干松木',
      x: -0.6,
      z: -1.4,
      radius: 2.0,
      markerColor: 0xff8a3d,
      onInteract(actCtx) {
        actCtx.playSfx('fire');
        actCtx.playSfx('wood');
        actCtx.triggerAtmospherePulse({ color: 0xff9234, intensity: 7.4, x: -0.6, y: 2.3, z: -1.8 });
        fireplace.stoke(2.45);
        state.hearthHeat = 1.0;
        state.hearthSurge = 1.0;
        state.logThrowT = 1.0;
        const msg = stokeLines[state.stokeCount % stokeLines.length];
        state.stokeCount++;
        actCtx.notify(msg, 4600);
      },
    }),

    // 创意亮点 ② · 赫兰北境战局沙盘图
    registerInteractable({
      id: 'inspect_hulan_map',
      label: '检视赫兰北境布防图',
      prompt: '按 [E] 点亮赫兰北境战局沙盘图',
      x: -4.4,
      z: -1.6,
      radius: 1.95,
      markerColor: 0x38bdf8,
      onInteract(actCtx) {
        actCtx.playSfx('magic');
        actCtx.playSfx('paper');
        actCtx.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.2, x: -4.1, y: 2.7, z: -2.6 });
        state.mapActive = 1.0;
        const msg = mapBriefings[state.mapBriefIdx % mapBriefings.length];
        state.mapBriefIdx++;
        actCtx.notify(msg, 4800);
      },
    }),

    // 微交互 ③ · 吧台斟满热香料葡萄酒
    registerInteractable({
      id: 'pour_spiced_wine',
      label: '斟满热香料葡萄酒与炖肉',
      prompt: '按 [E] 在吧台铜锅前斟一杯热香料红酒',
      x: 5.8,
      z: -0.35,
      radius: 2.05,
      markerColor: 0xf43f5e,
      onInteract(actCtx) {
        actCtx.playSfx('water');
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0xfb7185, intensity: 4.5, x: 6.2, y: 2.1, z: -1.3 });
        state.wineBoost = 1.0;
        const msg = wineLines[state.wineCount % wineLines.length];
        state.wineCount++;
        actCtx.notify(msg, 4400);
      },
    }),

    // 微交互 ④ · 推开防雪窗栓感受暴雪反差
    registerInteractable({
      id: 'peek_blizzard_window',
      label: '推开防雪窗栓感受极北暴雪',
      prompt: '按 [E] 试着推开防雪窗栓看一眼窗外暴雪',
      x: -7.2,
      z: -1.6,
      radius: 1.95,
      markerColor: 0x93c5fd,
      onInteract(actCtx) {
        actCtx.playSfx('wind');
        actCtx.playSfx('door');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 5.6, x: -6.8, y: 2.8, z: -2.4 });
        state.windowGustTimer = 1.85;
        state.hearthHeat = Math.max(0.0, state.hearthHeat - 0.35);
        actCtx.notify('木窗栓刚一松开，狂风便卷着凛冽冰雪猛灌进屋！烛火剧烈摇曳，你连忙用力重新合拢上栓——室内的壁炉暖光显得愈发珍贵！', 4600);
      },
    }),

    // 微交互 ⑤（暖心彩蛋） · 炉畔翻烤羊毛手套 & 守军留言簿
    registerInteractable({
      id: 'hearth_logbook_mittens',
      label: '翻烤羊毛手套·阅北境留言簿',
      prompt: '按 [E] 给烤暖的羊毛手套翻面并翻阅守军留言簿',
      x: 2.4,
      z: 0.5,
      radius: 1.9,
      markerColor: 0xfde68a,
      onInteract(actCtx) {
        actCtx.playSfx('paper');
        actCtx.playSfx('fire');
        actCtx.triggerAtmospherePulse({ color: 0xfde047, intensity: 3.6, x: 2.4, y: 1.8, z: -0.2 });
        state.mittenFlipT = 1.0;
        const msg = logbookLines[state.logbookIdx % logbookLines.length];
        state.logbookIdx++;
        actCtx.notify(msg, 4600);
      },
    }),
  ];

  /* ==========================================================================
   * 实时驱动 update(dt, elapsed, env) —— 零逐帧垃圾对象分配，全动态光影联动
   * ========================================================================== */

  const dummyObj = new THREE.Object3D();
  const tmpSteamCol = new THREE.Color();
  const baseSteamCol = new THREE.Color(0xfff3e0);
  const wineSteamCol = new THREE.Color(0xffc9be);

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const wind = env.windStrength !== undefined ? env.windStrength : 0.85;
    const lightning = env.lightningFlash || 0;

    // 1. 衰减交互状态机
    state.hearthHeat = Math.max(0.14, state.hearthHeat - safeDt * 0.055);
    state.hearthSurge = Math.max(0.0, state.hearthSurge - safeDt * 0.24);
    state.wineBoost = Math.max(0.0, state.wineBoost - safeDt * 0.16);
    state.mapActive = Math.max(0.0, state.mapActive - safeDt * 0.075);
    state.mittenFlipT = Math.max(0.0, state.mittenFlipT - safeDt * 0.65);

    // 暴雪吹开窗扇逻辑（前 1.45s 保持吹开灌风，末尾 0.4s 砰地合拢）
    let gustActive = 0.0;
    if (state.windowGustTimer > 0) {
      state.windowGustTimer = Math.max(0, state.windowGustTimer - safeDt);
      const targetOpen = state.windowGustTimer > 0.35 ? 1.0 : 0.0;
      state.windowOpenRatio += (targetOpen - state.windowOpenRatio) * (1 - Math.exp(-safeDt * 12));
      gustActive = state.windowOpenRatio;
    } else {
      state.windowOpenRatio *= Math.exp(-safeDt * 10);
    }
    if (leftCasementPivot) {
      const flutter = gustActive * Math.sin(elapsed * 26.0) * 0.06;
      leftCasementPivot.rotation.y = state.windowOpenRatio * 0.66 + flutter;
    }

    // 2. 添柴抛木动画（两根松木弧线落入火堆后淡出）
    if (state.logThrowT > 0) {
      state.logThrowT = Math.max(0, state.logThrowT - safeDt * 1.45);
      const p = 1.0 - state.logThrowT;
      for (let i = 0; i < thrownLogs.length; i++) {
        const lg = thrownLogs[i];
        lg.visible = state.logThrowT > 0.02;
        const side = i === 0 ? -1 : 1;
        lg.position.set(side * (0.65 - p * 0.42), 0.32 + Math.sin(p * Math.PI) * 1.05, 1.05 - p * 0.96);
        lg.rotation.set(p * 3.2, side * 0.4, Math.PI * 0.5 + side * 0.22);
      }
    } else if (thrownLogs[0].visible) {
      thrownLogs[0].visible = false;
      thrownLogs[1].visible = false;
    }

    // 3. 更新壁炉火势、暖光、地毯反射光斑、铜水壶热气与体积光晕
    fireplace.update(elapsed);
    const heatBoost = 1.0 + state.hearthHeat * 0.95 + state.hearthSurge * 0.7;
    const flick = 0.92 + 0.08 * Math.sin(elapsed * 12.1) + 0.04 * Math.cos(elapsed * 19.3);
    emberBedMat.emissiveIntensity = (1.8 + state.hearthHeat * 2.2) * flick;
    hearthGlowMat.uniforms.uTime.value = elapsed;
    hearthGlowMat.uniforms.uIntensity.value = (0.65 + state.hearthHeat * 0.95 + state.hearthSurge * 0.55) * flick;
    hearthWarmFill.intensity = 3.8 * heatBoost * flick;
    hearthFloorGlowMat.opacity = Math.min(0.68, 0.24 * heatBoost * flick);
    hearthFloorGlow.scale.setScalar(0.95 + state.hearthHeat * 0.22 + 0.04 * Math.sin(elapsed * 9.6));
    kettleSteamMat.opacity = Math.min(0.55, (0.14 + state.hearthHeat * 0.34) * (0.8 + 0.2 * Math.sin(elapsed * 3.1)));
    kettleSteam.position.y = 3.24 + (elapsed * 0.16 % 0.28);
    kettleSteam.scale.set(0.45 + state.hearthHeat * 0.25, 0.58 + state.hearthHeat * 0.36, 1);
    barLight.intensity = 2.3 + state.wineBoost * 1.1 + state.hearthHeat * 0.45;

    // 4. 更新双侧结霜暴雪窗 GLSL（实时融霜 + 暴雪速度 + 昼夜天空 + 闪电）
    for (let i = 0; i < frostWindowMats.length; i++) {
      const u = frostWindowMats[i].uniforms;
      u.uTime.value = elapsed;
      u.uFrostMelt.value = Math.min(1.0, Math.max(0.04, state.hearthHeat - (i === 0 ? gustActive * 0.45 : 0)));
      u.uHearthGlow.value = 0.25 + state.hearthHeat * 0.85 + state.hearthSurge * 0.45;
      u.uWind.value = wind + gustActive * 0.8;
      u.uLightning.value = lightning;
      u.uNightFactor.value = env.nightFactor ?? 1.0;
      u.uDuskFactor.value = env.duskFactor ?? 0.0;
      u.uSunFactor.value = env.sunFactor ?? 0.0;
    }
    const winShaftCol = lightning > 0.25 ? 0xe0f2fe : (env.duskFactor > 0.45 ? 0x93c5fd : 0x7dd3fc);
    leftWinRig.shaft.setState(winShaftCol, 0.1 + gustActive * 0.22 + lightning * 0.2, elapsed);
    rightWinRig.shaft.setState(winShaftCol, 0.1 + lightning * 0.18, elapsed);
    leftWinRig.light.intensity = 1.2 + gustActive * 2.4 + lightning * 3.0;
    rightWinRig.light.intensity = 1.2 + lightning * 2.8;

    // 右侧冰封峡谷铁包木大门门缝冷光脉动
    frostSeamMat.uniforms.uTime.value = elapsed;
    frostSeamMat.uniforms.uWind.value = wind;
    frontColdShaft.setState(0x93c5fd, 0.14 + wind * 0.09 + lightning * 0.16, elapsed);
    frontDoorLight.intensity = 1.9 + wind * 0.65 + lightning * 2.2;

    // 5. 更新驯鹿角吊灯与酒桌油灯（受添柴暖光增益 & 左窗暴雪灌风摇晃）
    const roomLightBoost = 0.96 + state.hearthHeat * 0.34;
    leftChandelier.update(elapsed, roomLightBoost, gustActive);
    rightChandelier.update(elapsed, roomLightBoost, gustActive * 0.35);
    tableSet1.update(elapsed, roomLightBoost, gustActive * 0.9);
    tableSet2.update(elapsed, roomLightBoost, gustActive * 0.2);

    // 6. 更新窗外雪松摇摆
    for (let i = 0; i < extTrees.length; i++) {
      extTrees[i].update(elapsed, env);
    }

    // 7. 赫兰北境战局沙盘全息推演动画（三个核心坐标错峰脉冲旋转！）
    const activeMap = Math.max(0.12, state.mapActive);
    mapMat.emissiveIntensity = 0.1 + state.mapActive * 0.38;
    holoLineMat.opacity = state.mapActive * (0.58 + 0.25 * Math.sin(elapsed * 4.5));
    holoLight.intensity = state.mapActive * 2.8;
    const focusIdx = (state.mapBriefIdx + 2) % 3;
    for (let i = 0; i < holoNodes.length; i++) {
      const hn = holoNodes[i];
      const isFocus = state.mapActive > 0.05 && i === focusIdx;
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.8 + i * 2.1);
      const sc = isFocus ? (1.28 + 0.18 * Math.sin(elapsed * 6.5)) : 0.92;
      hn.outerRing.scale.setScalar(sc);
      hn.outerRing.rotation.z = elapsed * (isFocus ? 1.8 : 0.7) * (i % 2 === 0 ? 1 : -1);
      hn.innerRing.rotation.z = -elapsed * 1.4;
      hn.gem.rotation.y = elapsed * 2.4 + i;
      hn.gem.position.z = 0.22 + Math.sin(elapsed * 3.4 + i) * 0.05;
      hn.ringMat.opacity = state.mapActive > 0.02 ? (isFocus ? 0.92 : 0.56) * pulse : activeMap * 0.22;
      hn.gemMat.opacity = state.mapActive > 0.02 ? (isFocus ? 0.96 : 0.62) : 0.0;
    }

    // 8. 炉畔烘烤羊毛手套翻面与留言簿微光
    if (state.mittenFlipT > 0) {
      mittenPivot.rotation.y = (1.0 - state.mittenFlipT) * Math.PI * 2.0;
    } else {
      mittenPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
    }
    logbookMat.emissiveIntensity = 0.12 + state.mittenFlipT * 0.55;

    // 9. 吧台热红酒流光与炖肉白雾粒子（InstancedMesh 零分配）
    const wineGlow = 0.55 + state.wineBoost * 1.65;
    for (let i = 0; i < spicedWineLiquidMats.length; i++) {
      spicedWineLiquidMats[i].emissiveIntensity = wineGlow * (0.9 + 0.1 * Math.sin(elapsed * 5.0 + i));
    }
    stewSurfaceMat.emissiveIntensity = 0.68 + state.wineBoost * 0.75 + 0.12 * Math.sin(elapsed * 4.2);
    tmpSteamCol.copy(baseSteamCol).lerp(wineSteamCol, state.wineBoost * 0.75);
    steamMat.color.copy(tmpSteamCol);
    steamMat.opacity = 0.24 + state.wineBoost * 0.34;

    const steamSpdMult = 1.0 + state.wineBoost * 1.25;
    for (let i = 0; i < STEAM_CNT; i++) {
      const sd = steamData[i];
      sd.h += sd.speed * steamSpdMult * safeDt;
      if (sd.h > 2.45) sd.h -= 2.45;
      const frac = sd.h / 2.45;
      const fade = Math.sin(frac * Math.PI);
      const swayX = Math.sin(elapsed * 1.4 + sd.phase + frac * 3.0) * (0.14 + frac * 0.25);
      dummyObj.position.set(sd.baseX + swayX, 1.55 + sd.h, sd.baseZ);
      dummyObj.rotation.set(0, 0, elapsed * 0.25 + sd.phase);
      const sc = sd.scale * (0.55 + frac * 1.05) * fade * (1.0 + state.wineBoost * 0.45);
      dummyObj.scale.set(sc, sc, sc);
      dummyObj.updateMatrix();
      steamInst.setMatrixAt(i, dummyObj.matrix);
    }
    steamInst.instanceMatrix.needsUpdate = true;

    // 10. 壁炉螺旋升腾火星粒子（BufferGeometry 原地更新）
    const eArr = emberGeo.attributes.position.array;
    const emberSpd = 1.0 + state.hearthSurge * 2.2 + state.hearthHeat * 0.65;
    emberMat.size = 0.24 + state.hearthSurge * 0.2 + state.hearthHeat * 0.08;
    emberMat.opacity = Math.min(1.0, 0.72 + state.hearthSurge * 0.28);
    for (let i = 0; i < EMBER_CNT; i++) {
      const em = emberMeta[i];
      em.y += em.vy * emberSpd * safeDt;
      if (em.y > 4.9) {
        em.y = 0.28 + Math.random() * 0.4;
        em.x = hearthX + (Math.random() - 0.5) * (1.4 + state.hearthSurge * 1.4);
        em.z = hearthZ + 0.15 + Math.random() * (0.7 + state.hearthSurge * 1.1);
      }
      const spiralX = Math.sin(elapsed * 3.1 + em.phase + em.y * 1.4) * em.drift * (0.35 + state.hearthSurge * 0.9);
      const spiralZ = Math.cos(elapsed * 2.4 + em.phase) * 0.24;
      eArr[i * 3] = em.x + spiralX;
      eArr[i * 3 + 1] = em.y;
      eArr[i * 3 + 2] = em.z + spiralZ;
    }
    emberGeo.attributes.position.needsUpdate = true;

    // 11. 窗扇推开瞬间灌入室内的暴雪涡流粒子
    gustMat.opacity = gustActive * 0.92;
    gustPoints.visible = gustActive > 0.02;
    if (gustPoints.visible) {
      const gArr = gustGeo.attributes.position.array;
      for (let i = 0; i < GUST_CNT; i++) {
        const gm = gustMeta[i];
        gm.life += safeDt * (1.2 + Math.random() * 0.4);
        if (gm.life > 1.0) {
          gm.life = 0.0;
          gm.x = -7.5 + Math.random() * 1.2;
          gm.y = 1.7 + Math.random() * 2.8;
          gm.z = -3.65;
        }
        gm.x += gm.vx * safeDt;
        gm.y += gm.vy * safeDt;
        gm.z += gm.vz * safeDt;
        gArr[i * 3] = gm.x;
        gArr[i * 3 + 1] = Math.max(0.08, gm.y);
        gArr[i * 3 + 2] = gm.z;
      }
      gustGeo.attributes.position.needsUpdate = true;
    }

    // 12. 驱动所有权威出口光环与 5 处地面微交互光环
    for (let i = 0; i < markers.length; i++) markers[i].update(elapsed);
    for (let i = 0; i < interMarkers.length; i++) interMarkers[i].update(elapsed);
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["northwind_tavern"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
